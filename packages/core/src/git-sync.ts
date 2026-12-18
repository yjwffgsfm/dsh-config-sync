import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const GIT_TIMEOUT_MS = 15 * 60_000
const INVISIBLE_PATH_CHARS = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g

export interface GitSyncConfig { readonly repoPath: string; readonly remoteUrl: string; readonly branch?: string; readonly sshKeyPath?: string }
export type GitHistoryRelation = 'up-to-date' | 'ahead' | 'behind' | 'diverged' | 'unrelated' | 'unavailable'
export interface GitSyncStatus {
  readonly ok: true; readonly repoPath: string; readonly hasGit: boolean; readonly remoteUrl: string; readonly branch: string
  readonly currentBranch: string | null; readonly dirty: boolean; readonly ahead: number; readonly behind: number; readonly lastCommit: string | null
  readonly relation: GitHistoryRelation
}
export interface GitSyncResult {
  readonly ok: true; readonly action: 'push' | 'pull' | 'pull-push' | 'force-push'
  readonly remoteUrl: string; readonly branch: string; readonly changed: boolean; readonly output: string; readonly backupRef?: string
}
export class GitConflictError extends Error {
  constructor(message = 'remote contains commits not present locally') { super(message); this.name = 'GitConflictError' }
}
export class GitPullBlockedError extends Error {
  readonly relation: 'diverged' | 'unrelated'
  readonly localCommit: string
  readonly remoteCommit: string
  readonly localOnly: number
  readonly remoteOnly: number
  constructor(
    relation: 'diverged' | 'unrelated',
    localCommit: string, remoteCommit: string,
    localOnly: number, remoteOnly: number,
  ) {
    super(`Pull cannot fast-forward: local and remote snapshot histories are ${relation}`)
    this.name = 'GitPullBlockedError'
    this.relation = relation
    this.localCommit = localCommit
    this.remoteCommit = remoteCommit
    this.localOnly = localOnly
    this.remoteOnly = remoteOnly
  }
}
interface GitCommandResult { readonly exitCode: number; readonly stdout: string; readonly stderr: string }
interface PreparedRepository { readonly repoPath: string; readonly remoteUrl: string; readonly branch: string; readonly envKey: string }
interface GitHistoryInspection {
  readonly relation: GitHistoryRelation
  readonly localCommit?: string; readonly remoteCommit?: string
  readonly localOnly: number; readonly remoteOnly: number
}

export function validateGitBranch(branch: string): string {
  const segments = branch.split('/')
  if (
    branch.length === 0 || !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(branch) || branch.includes('..') || branch.includes('//')
    || branch.endsWith('/') || segments.some((s) => s.length === 0 || s.startsWith('.') || s.endsWith('.lock') || s.endsWith('.'))
  ) throw new Error(`Invalid branch name: ${branch}`)
  return branch
}

export function sanitizeSshKeyPath(input: string): string {
  let value = input.replace(INVISIBLE_PATH_CHARS, '').trim()
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1).trim()
  }
  return value.replace(INVISIBLE_PATH_CHARS, '')
}

export function normalizeGitRemoteUrl(input: string): string {
  const value = input.trim()
  const invalid = 'Git remote must be owner/repo, https://, ssh://, file:// or git@host:path'
  if (value.length === 0) throw new Error('GitHub repository URL is required')
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value)) return `https://github.com/${value}.git`
  if (/^https:\/\//i.test(value)) {
    let parsed: URL
    try { parsed = new URL(value) } catch { throw new Error(invalid) }
    if (parsed.username.length > 0 || parsed.password.length > 0) throw new Error('Git remote URL must not contain embedded credentials')
    return value
  }
  if (/^(ssh:\/\/|file:\/\/|git@[^:\s]+:)\S+$/i.test(value)) return value
  throw new Error(invalid)
}

async function isDirectory(path: string): Promise<boolean> {
  try { return (await stat(path)).isDirectory() } catch { return false }
}
async function isFile(path: string): Promise<boolean> {
  try { return (await stat(path)).isFile() } catch { return false }
}
async function samePath(a: string, b: string): Promise<boolean> {
  const normalize = async (path: string): Promise<string> => {
    const real = await realpath(path).catch(() => resolve(path))
    return process.platform === 'win32' ? real.toLowerCase() : real
  }
  return await normalize(a) === await normalize(b)
}
const shellQuote = (value: string): string => `'${value.replace(/'/g, "'\\''")}'`

function gitEnv(sshKeyPath?: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env }
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key]
  env.GIT_TERMINAL_PROMPT = '0'
  let sshCommand = 'ssh'
  if (process.platform === 'win32' && existsSync('C:/Windows/System32/OpenSSH/ssh.exe')) sshCommand = 'C:/Windows/System32/OpenSSH/ssh.exe'
  const key = sanitizeSshKeyPath(sshKeyPath ?? '')
  if (key.length > 0) {
    if (/[\u0000-\u001f]/.test(key)) throw new Error('SSH key path contains unsupported characters')
    sshCommand += ` -i ${shellQuote(resolve(key).replace(/\\/g, '/'))} -o IdentitiesOnly=yes`
  }
  env.GIT_SSH_COMMAND = sshCommand
  return env
}

async function runGit(repoPath: string, args: readonly string[], sshKeyPath?: string): Promise<GitCommandResult> {
  try {
    const result = await execFileAsync('git', ['-C', repoPath, '-c', 'core.autocrlf=false', '-c', 'core.safecrlf=false', ...args], {
      timeout: GIT_TIMEOUT_MS, windowsHide: true, maxBuffer: 8 * 1024 * 1024, env: gitEnv(sshKeyPath),
    })
    return { exitCode: 0, stdout: String(result.stdout ?? ''), stderr: String(result.stderr ?? '') }
  } catch (error) {
    const failure = error as { code?: number | string; stdout?: string; stderr?: string; message?: string; killed?: boolean }
    return {
      exitCode: typeof failure.code === 'number' ? failure.code : 1,
      stdout: String(failure.stdout ?? ''),
      stderr: failure.killed ? `Git command timed out after ${GIT_TIMEOUT_MS} ms` : String(failure.stderr ?? failure.message ?? error),
    }
  }
}

function gitFailure(action: string, result: GitCommandResult): Error {
  const detail = `${result.stderr}\n${result.stdout}`.trim().split(/\r?\n/).slice(-8).join('\n')
  return new Error(`${action} failed${result.exitCode ? ` (exit ${result.exitCode})` : ''}${detail ? `: ${detail}` : ''}`)
}
async function checkedGit(repoPath: string, args: readonly string[], action: string, sshKeyPath?: string): Promise<string> {
  const result = await runGit(repoPath, args, sshKeyPath)
  if (result.exitCode !== 0) throw gitFailure(action, result)
  return `${result.stdout}${result.stderr}`.trim()
}
async function isTopLevelRepository(repoPath: string): Promise<boolean> {
  const top = await runGit(repoPath, ['rev-parse', '--show-toplevel'])
  return top.exitCode === 0 && top.stdout.trim().length > 0 && await samePath(top.stdout.trim(), repoPath)
}

async function ensureRepository(config: GitSyncConfig): Promise<PreparedRepository> {
  if (config.repoPath.trim().length === 0) throw new Error('repoPath is not configured')
  const remoteUrl = normalizeGitRemoteUrl(config.remoteUrl)
  const branch = validateGitBranch(config.branch?.trim() || 'main')
  const sshKeyPath = sanitizeSshKeyPath(config.sshKeyPath ?? '')
  if (sshKeyPath.length > 0 && !(await isFile(resolve(sshKeyPath)))) throw new Error(`SSH key file not found: ${sshKeyPath}`)
  const repoPath = resolve(config.repoPath)
  if (!(await isDirectory(repoPath))) await mkdir(repoPath, { recursive: true })
  const top = await runGit(repoPath, ['rev-parse', '--show-toplevel'])
  if (top.exitCode === 0 && top.stdout.trim().length > 0) {
    if (!await samePath(top.stdout.trim(), repoPath)) throw new Error('repoPath is inside another Git repository; choose an independent directory')
  } else await checkedGit(repoPath, ['init'], 'git init')
  const head = await runGit(repoPath, ['rev-parse', '--verify', 'HEAD'])
  if (head.exitCode !== 0) await checkedGit(repoPath, ['symbolic-ref', 'HEAD', `refs/heads/${branch}`], 'set branch')
  else {
    const current = (await runGit(repoPath, ['rev-parse', '--abbrev-ref', 'HEAD'])).stdout.trim()
    if (current !== branch) throw new Error(`Current branch is "${current}", but configured branch is "${branch}"`)
  }
  const origin = await runGit(repoPath, ['remote', 'get-url', 'origin'])
  if (origin.exitCode === 0) {
    if (origin.stdout.trim() !== remoteUrl) await checkedGit(repoPath, ['remote', 'set-url', 'origin', remoteUrl], 'git remote set-url')
  } else await checkedGit(repoPath, ['remote', 'add', 'origin', remoteUrl], 'git remote add')
  return { repoPath, remoteUrl, branch, envKey: sshKeyPath }
}

async function hasLocalCommit(repoPath: string, envKey?: string): Promise<boolean> {
  return (await runGit(repoPath, ['rev-parse', '--verify', 'HEAD'], envKey)).exitCode === 0
}

async function inspectGitHistory(repoPath: string, remoteRef: string, envKey: string): Promise<GitHistoryInspection> {
  const local = await runGit(repoPath, ['rev-parse', '--verify', 'HEAD'], envKey)
  const remote = await runGit(repoPath, ['rev-parse', '--verify', remoteRef], envKey)
  const localCommit = local.stdout.trim()
  const remoteCommit = remote.stdout.trim()
  if (local.exitCode !== 0 || remote.exitCode !== 0 || localCommit.length === 0 || remoteCommit.length === 0) {
    return { relation: 'unavailable', localOnly: 0, remoteOnly: 0 }
  }
  const counts = await runGit(repoPath, ['rev-list', '--left-right', '--count', `HEAD...${remoteRef}`], envKey)
  const match = /^(\d+)\s+(\d+)$/.exec(counts.stdout.trim())
  if (counts.exitCode !== 0 || match === null) return { relation: 'unavailable', localCommit, remoteCommit, localOnly: 0, remoteOnly: 0 }
  const localOnly = Number(match[1])
  const remoteOnly = Number(match[2])
  let relation: GitHistoryRelation
  if (localOnly === 0 && remoteOnly === 0) relation = 'up-to-date'
  else if (remoteOnly === 0) relation = 'ahead'
  else if (localOnly === 0) relation = 'behind'
  else {
    const base = await runGit(repoPath, ['merge-base', 'HEAD', remoteRef], envKey)
    relation = base.exitCode === 0 && base.stdout.trim().length > 0 ? 'diverged' : base.exitCode === 1 ? 'unrelated' : 'unavailable'
  }
  return { relation, localCommit, remoteCommit, localOnly, remoteOnly }
}

export async function getGitSyncStatus(config: GitSyncConfig): Promise<GitSyncStatus> {
  const repoPath = config.repoPath.trim()
  const branch = validateGitBranch(config.branch?.trim() || 'main')
  const empty: GitSyncStatus = {
    ok: true, repoPath, hasGit: false, remoteUrl: config.remoteUrl.trim(), branch,
    currentBranch: null, dirty: false, ahead: 0, behind: 0, lastCommit: null, relation: 'unavailable',
  }
  if (repoPath.length === 0) return empty
  const absolute = resolve(repoPath)
  if (!await isDirectory(absolute) || !await isTopLevelRepository(absolute)) return empty
  const [origin, status, last] = await Promise.all([
    runGit(absolute, ['remote', 'get-url', 'origin']),
    runGit(absolute, ['status', '--porcelain=v2', '--branch']),
    runGit(absolute, ['log', '-1', '--format=%h %s']),
  ])
  let currentBranch: string | null = null
  let dirty = false
  let ahead = 0
  let behind = 0
  for (const line of status.stdout.split(/\r?\n/)) {
    if (line.length === 0) continue
    if (line.startsWith('# branch.head ')) {
      const value = line.slice('# branch.head '.length).trim()
      currentBranch = value === '(detached)' ? null : value
    } else if (line.startsWith('# branch.ab ')) {
      const match = /\+(\d+)\s+-(\d+)/.exec(line)
      if (match !== null) { ahead = Number(match[1]); behind = Number(match[2]) }
    } else if (!line.startsWith('# ')) dirty = true
  }
  const history = await inspectGitHistory(absolute, `refs/remotes/origin/${branch}`, '')
  if (history.relation !== 'unavailable') {
    ahead = history.localOnly
    behind = history.remoteOnly
  }
  return {
    ok: true, repoPath, hasGit: true,
    remoteUrl: origin.exitCode === 0 ? origin.stdout.trim() : config.remoteUrl.trim(),
    branch, currentBranch, dirty, ahead, behind, lastCommit: last.stdout.trim() || null, relation: history.relation,
  }
}

async function appendByteExactRule(filePath: string): Promise<void> {
  let current: string | undefined
  try { current = await readFile(filePath, 'utf8') } catch { current = undefined }
  if (current !== undefined && /(^|\n)\s*\*\s+-text\s*(\n|$)/.test(current)) return
  await mkdir(dirname(filePath), { recursive: true })
  await writeFile(filePath, current === undefined ? '* -text\n' : `${current.replace(/\s*$/, '')}\n* -text\n`, 'utf8')
}

async function ensureByteExactAttributes(repoPath: string, envKey: string): Promise<void> {
  await appendByteExactRule(join(repoPath, '.gitattributes'))
  const info = await runGit(repoPath, ['rev-parse', '--git-path', 'info/attributes'], envKey)
  if (info.exitCode === 0 && info.stdout.trim().length > 0) await appendByteExactRule(resolve(repoPath, info.stdout.trim()))
}

async function commitLocalSnapshot(repoPath: string, envKey: string): Promise<boolean> {
  await ensureByteExactAttributes(repoPath, envKey)
  await checkedGit(repoPath, ['add', '-A'], 'git add', envKey)
  const snapshotPaths = ['manifest.json', '.gitattributes']
  if (existsSync(join(repoPath, 'generations'))) snapshotPaths.push('generations')
  await checkedGit(repoPath, ['add', '-A', '-f', '--', ...snapshotPaths], 'git add snapshot files', envKey)
  await checkedGit(repoPath, ['add', '--renormalize', '-u'], 'git add --renormalize', envKey)
  if ((await runGit(repoPath, ['diff', '--cached', '--quiet'], envKey)).exitCode === 0) return false
  await checkedGit(repoPath, [
    '-c', 'user.name=dsh-config-sync', '-c', 'user.email=dsh-config-sync@localhost',
    'commit', '-m', `Update config snapshot ${new Date().toISOString()}`,
  ], 'git commit', envKey)
  return true
}

function isPushRejected(result: GitCommandResult): boolean {
  return /(non-fast-forward|fetch first|\[rejected\]|Updates were rejected|stale info)/i.test(`${result.stdout}\n${result.stderr}`)
}

async function pushBranch(repoPath: string, branch: string, envKey: string, force: boolean): Promise<string> {
  const result = await runGit(repoPath, ['push', ...(force ? ['--force'] : []), '-u', 'origin', branch], envKey)
  if (result.exitCode !== 0) throw isPushRejected(result) ? new GitConflictError() : gitFailure('git push', result)
  return `${result.stdout}${result.stderr}`.trim()
}

async function prepareCommit(config: GitSyncConfig): Promise<{ repo: PreparedRepository; changed: boolean }> {
  const repo = await ensureRepository(config)
  return { repo, changed: await commitLocalSnapshot(repo.repoPath, repo.envKey) }
}

async function fetchAndMerge(repo: PreparedRepository, commitChanged: boolean): Promise<GitSyncResult> {
  const { repoPath, branch, envKey, remoteUrl } = repo
  let changed = commitChanged
  const fetched = await runGit(repoPath, ['fetch', 'origin', branch], envKey)
  if (fetched.exitCode !== 0 && !/couldn't find remote ref|unknown revision/i.test(`${fetched.stdout}\n${fetched.stderr}`)) {
    throw gitFailure('git fetch', fetched)
  }
  const remoteRef = `refs/remotes/origin/${branch}`
  let mergeOutput = ''
  if (fetched.exitCode === 0 && (await runGit(repoPath, ['rev-parse', '--verify', remoteRef], envKey)).exitCode === 0) {
    const remoteOnly = await runGit(repoPath, ['rev-list', '--count', `HEAD..${remoteRef}`], envKey)
    if (remoteOnly.exitCode === 0 && Number.parseInt(remoteOnly.stdout.trim(), 10) > 0) {
      mergeOutput = await checkedGit(repoPath, [
        '-c', 'user.name=dsh-config-sync', '-c', 'user.email=dsh-config-sync@localhost',
        'merge', '-s', 'ours', '--allow-unrelated-histories', '--no-edit',
        '-m', 'Merge remote snapshot history into local snapshot', remoteRef,
      ], 'git merge', envKey)
      changed = true
    }
  }
  return { ok: true, action: 'pull-push', remoteUrl, branch, changed, output: mergeOutput.trim() }
}

export async function pushSnapshotToGit(config: GitSyncConfig): Promise<GitSyncResult> {
  const { repo, changed } = await prepareCommit(config)
  const output = await pushBranch(repo.repoPath, repo.branch, repo.envKey, false)
  return { ok: true, action: 'push', remoteUrl: repo.remoteUrl, branch: repo.branch, changed, output }
}

export async function preparePullThenPushSnapshot(config: GitSyncConfig): Promise<GitSyncResult> {
  const { repo, changed } = await prepareCommit(config)
  return fetchAndMerge(repo, changed)
}

export async function pullThenPushSnapshot(config: GitSyncConfig): Promise<GitSyncResult> {
  const { repo, changed } = await prepareCommit(config)
  const prepared = await fetchAndMerge(repo, changed)
  const output = await pushBranch(repo.repoPath, repo.branch, repo.envKey, false)
  return { ...prepared, changed: prepared.changed || changed, output: `${prepared.output}\n${output}`.trim() }
}

export async function forcePushSnapshot(config: GitSyncConfig): Promise<GitSyncResult> {
  const { repo, changed } = await prepareCommit(config)
  const output = await pushBranch(repo.repoPath, repo.branch, repo.envKey, true)
  return { ok: true, action: 'force-push', remoteUrl: repo.remoteUrl, branch: repo.branch, changed, output }
}

async function ensureCleanForPull(repo: PreparedRepository): Promise<void> {
  const status = await runGit(repo.repoPath, ['status', '--porcelain'], repo.envKey)
  if (status.exitCode === 0 && status.stdout.trim().length > 0) {
    throw new Error('Local snapshot repository has uncommitted changes; push or clean it before pulling')
  }
}

async function fetchRemoteSnapshot(repo: PreparedRepository): Promise<{ remoteRef: string; fetchOutput: string }> {
  const fetchOutput = await checkedGit(repo.repoPath, ['fetch', 'origin', repo.branch], 'git fetch', repo.envKey)
  const remoteRef = `refs/remotes/origin/${repo.branch}`
  if ((await runGit(repo.repoPath, ['rev-parse', '--verify', remoteRef], repo.envKey)).exitCode !== 0) {
    throw new Error(`Remote branch does not exist: ${repo.branch}`)
  }
  return { remoteRef, fetchOutput }
}

export async function pullSnapshotFromGit(config: GitSyncConfig): Promise<GitSyncResult> {
  const repo = await ensureRepository(config)
  await ensureCleanForPull(repo)
  const { remoteRef, fetchOutput } = await fetchRemoteSnapshot(repo)
  let mergeOutput: string
  if (await hasLocalCommit(repo.repoPath, repo.envKey)) {
    const history = await inspectGitHistory(repo.repoPath, remoteRef, repo.envKey)
    if ((history.relation === 'diverged' || history.relation === 'unrelated')
      && history.localCommit !== undefined && history.remoteCommit !== undefined) {
      throw new GitPullBlockedError(history.relation, history.localCommit, history.remoteCommit, history.localOnly, history.remoteOnly)
    }
    mergeOutput = await checkedGit(repo.repoPath, ['merge', '--ff-only', remoteRef], 'git merge --ff-only', repo.envKey)
  } else {
    mergeOutput = await checkedGit(repo.repoPath, ['checkout', '-B', repo.branch, remoteRef], 'git checkout', repo.envKey)
  }
  await checkedGit(repo.repoPath, ['checkout-index', '-a', '-f'], 'git checkout-index', repo.envKey)
  const changed = mergeOutput.trim().length > 0 && !/Already up[- ]to[- ]date/i.test(mergeOutput)
  return {
    ok: true, action: 'pull', remoteUrl: repo.remoteUrl, branch: repo.branch,
    changed, output: `${fetchOutput}\n${mergeOutput}`.trim(),
  }
}

export async function replaceLocalSnapshotFromGit(config: GitSyncConfig): Promise<GitSyncResult> {
  const repo = await ensureRepository(config)
  await ensureCleanForPull(repo)
  const { remoteRef, fetchOutput } = await fetchRemoteSnapshot(repo)
  if (!await hasLocalCommit(repo.repoPath, repo.envKey)) {
    const checkoutOutput = await checkedGit(repo.repoPath, ['checkout', '-B', repo.branch, remoteRef], 'git checkout', repo.envKey)
    await checkedGit(repo.repoPath, ['checkout-index', '-a', '-f'], 'git checkout-index', repo.envKey)
    return {
      ok: true, action: 'pull', remoteUrl: repo.remoteUrl, branch: repo.branch, changed: true,
      output: `${fetchOutput}\n${checkoutOutput}`.trim(),
    }
  }
  const history = await inspectGitHistory(repo.repoPath, remoteRef, repo.envKey)
  if (history.localCommit === undefined || history.remoteCommit === undefined || history.relation === 'unavailable') {
    throw new Error('Unable to compare local and remote snapshot histories')
  }
  if (history.relation === 'up-to-date') {
    return {
      ok: true, action: 'pull', remoteUrl: repo.remoteUrl, branch: repo.branch, changed: false,
      output: `${fetchOutput}\nAlready up to date.`.trim(),
    }
  }
  const stamp = new Date().toISOString().replace(/[-:.]/g, '')
  const backupRef = `refs/dsh-config-sync/backup/${stamp}-${history.localCommit.slice(0, 12)}`
  await checkedGit(repo.repoPath, ['update-ref', backupRef, history.localCommit], 'git update-ref', repo.envKey)
  const resetOutput = await checkedGit(repo.repoPath, ['reset', '--hard', remoteRef], 'git reset --hard', repo.envKey)
  await checkedGit(repo.repoPath, ['checkout-index', '-a', '-f'], 'git checkout-index', repo.envKey)
  return {
    ok: true, action: 'pull', remoteUrl: repo.remoteUrl, branch: repo.branch, changed: true, backupRef,
    output: `${fetchOutput}\n${resetOutput}`.trim(),
  }
}
