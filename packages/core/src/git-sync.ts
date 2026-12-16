import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const GIT_TIMEOUT_MS = 15 * 60_000

export interface GitSyncConfig {
  readonly repoPath: string
  readonly remoteUrl: string
  readonly branch?: string
  readonly sshKeyPath?: string
}

export interface GitSyncStatus {
  readonly ok: true
  readonly repoPath: string
  readonly hasGit: boolean
  readonly remoteUrl: string
  readonly branch: string
  readonly currentBranch: string | null
  readonly dirty: boolean
  readonly ahead: number
  readonly behind: number
  readonly lastCommit: string | null
}

export interface GitSyncResult {
  readonly ok: true
  readonly action: 'push' | 'pull' | 'pull-push' | 'force-push'
  readonly remoteUrl: string
  readonly branch: string
  readonly changed: boolean
  readonly output: string
}

export class GitConflictError extends Error {
  constructor(message = 'remote contains commits not present locally') {
    super(message)
    this.name = 'GitConflictError'
  }
}

interface GitCommandResult {
  readonly exitCode: number
  readonly stdout: string
  readonly stderr: string
}

export function validateGitBranch(branch: string): string {
  if (
    branch.length === 0
    || !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(branch)
    || branch.includes('..')
    || branch.includes('//')
    || branch.endsWith('/')
    || branch.endsWith('.lock')
  ) {
    throw new Error(`Invalid branch name: ${branch}`)
  }
  return branch
}

const INVISIBLE_PATH_CHARS = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g

export function sanitizeSshKeyPath(input: string): string {
  let value = input.replace(INVISIBLE_PATH_CHARS, '').trim()
  if (
    (value.startsWith('"') && value.endsWith('"'))
    || (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim()
  }
  return value.replace(INVISIBLE_PATH_CHARS, '')
}

export function normalizeGitRemoteUrl(input: string): string {
  const value = input.trim()
  if (value.length === 0) throw new Error('GitHub repository URL is required')
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value)) {
    return `https://github.com/${value}.git`
  }
  if (/^(https:\/\/|ssh:\/\/|file:\/\/|git@[^:\s]+:)\S+$/i.test(value)) {
    return value
  }
  throw new Error('Git remote must be owner/repo, https://, ssh://, file:// or git@host:path')
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

function gitEnv(sshKeyPath?: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_TERMINAL_PROMPT: '0' }
  let sshCommand = 'ssh'
  if (process.platform === 'win32') {
    const systemSsh = 'C:/Windows/System32/OpenSSH/ssh.exe'
    if (existsSync(systemSsh)) sshCommand = systemSsh
  }
  const key = sanitizeSshKeyPath(sshKeyPath ?? '')
  if (key.length > 0) {
    if (/[\r\n"]/.test(key)) throw new Error('SSH key path contains unsupported characters')
    sshCommand += ` -i "${resolve(key).replace(/\\/g, '/')}" -o IdentitiesOnly=yes`
  }
  env.GIT_SSH_COMMAND = sshCommand
  return env
}

async function runGit(repoPath: string, args: readonly string[], sshKeyPath?: string): Promise<GitCommandResult> {
  try {
    const result = await execFileAsync('git', ['-C', repoPath, '-c', 'core.autocrlf=false', '-c', 'core.safecrlf=false', ...args], {
      timeout: GIT_TIMEOUT_MS,
      windowsHide: true,
      maxBuffer: 8 * 1024 * 1024,
      env: gitEnv(sshKeyPath),
    })
    return { exitCode: 0, stdout: String(result.stdout ?? ''), stderr: String(result.stderr ?? '') }
  } catch (error) {
    const failure = error as { code?: number | string; stdout?: string; stderr?: string; message?: string; killed?: boolean }
    const exitCode = typeof failure.code === 'number' ? failure.code : 1
    return {
      exitCode,
      stdout: String(failure.stdout ?? ''),
      stderr: failure.killed
        ? `Git command timed out after ${GIT_TIMEOUT_MS} ms`
        : String(failure.stderr ?? failure.message ?? error),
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

async function ensureRepository(config: GitSyncConfig): Promise<{ remoteUrl: string; branch: string; envKey: string }> {
  if (config.repoPath.trim().length === 0) throw new Error('repoPath is not configured')
  const remoteUrl = normalizeGitRemoteUrl(config.remoteUrl)
  const branch = validateGitBranch(config.branch?.trim() || 'main')
  const sshKeyPath = sanitizeSshKeyPath(config.sshKeyPath ?? '')
  if (sshKeyPath.length > 0 && !(await isFile(resolve(sshKeyPath)))) {
    throw new Error(`SSH key file not found: ${sshKeyPath}`)
  }
  const repoPath = resolve(config.repoPath)
  if (!(await isDirectory(repoPath))) await mkdir(repoPath, { recursive: true })

  const inside = await runGit(repoPath, ['rev-parse', '--is-inside-work-tree'])
  if (inside.exitCode !== 0 || inside.stdout.trim() !== 'true') {
    await checkedGit(repoPath, ['init'], 'git init')
  }
  const head = await runGit(repoPath, ['rev-parse', '--verify', 'HEAD'])
  if (head.exitCode !== 0) {
    await checkedGit(repoPath, ['symbolic-ref', 'HEAD', `refs/heads/${branch}`], 'set branch')
  } else {
    const current = (await runGit(repoPath, ['rev-parse', '--abbrev-ref', 'HEAD'])).stdout.trim()
    if (current !== branch) {
      throw new Error(`Current branch is "${current}", but configured branch is "${branch}"`)
    }
  }

  const origin = await runGit(repoPath, ['remote', 'get-url', 'origin'])
  if (origin.exitCode === 0) {
    if (origin.stdout.trim() !== remoteUrl) {
      await checkedGit(repoPath, ['remote', 'set-url', 'origin', remoteUrl], 'git remote set-url')
    }
  } else {
    await checkedGit(repoPath, ['remote', 'add', 'origin', remoteUrl], 'git remote add')
  }
  return { remoteUrl, branch, envKey: sshKeyPath }
}

async function hasLocalCommit(repoPath: string): Promise<boolean> {
  return (await runGit(repoPath, ['rev-parse', '--verify', 'HEAD'])).exitCode === 0
}

export async function getGitSyncStatus(config: GitSyncConfig): Promise<GitSyncStatus> {
  const repoPath = config.repoPath.trim()
  const branch = validateGitBranch(config.branch?.trim() || 'main')
  if (repoPath.length === 0) {
    return {
      ok: true,
      repoPath: '',
      hasGit: false,
      remoteUrl: config.remoteUrl.trim(),
      branch,
      currentBranch: null,
      dirty: false,
      ahead: 0,
      behind: 0,
      lastCommit: null,
    }
  }
  const inside = await runGit(repoPath, ['rev-parse', '--is-inside-work-tree'])
  const hasGit = inside.exitCode === 0 && inside.stdout.trim() === 'true'
  if (!hasGit) {
    return {
      ok: true,
      repoPath,
      hasGit: false,
      remoteUrl: config.remoteUrl.trim(),
      branch,
      currentBranch: null,
      dirty: false,
      ahead: 0,
      behind: 0,
      lastCommit: null,
    }
  }
  const origin = await runGit(repoPath, ['remote', 'get-url', 'origin'])
  const remoteUrl = origin.exitCode === 0 ? origin.stdout.trim() : config.remoteUrl.trim()
  const currentBranch = (await runGit(repoPath, ['rev-parse', '--abbrev-ref', 'HEAD'])).stdout.trim() || null
  const status = await runGit(repoPath, ['status', '--porcelain'])
  const dirty = status.exitCode === 0 && status.stdout.trim().length > 0
  const lastRaw = (await runGit(repoPath, ['log', '-1', '--format=%h %s'])).stdout.trim()
  const lastCommit = lastRaw.length > 0 ? lastRaw : null
  let ahead = 0
  let behind = 0
  if (await hasLocalCommit(repoPath)) {
    const leftRight = await runGit(repoPath, ['rev-list', '--left-right', '--count', `HEAD...refs/remotes/origin/${branch}`])
    if (leftRight.exitCode === 0) {
      const [a, b] = leftRight.stdout.trim().split(/\s+/).map(Number)
      ahead = Number.isFinite(a) ? a ?? 0 : 0
      behind = Number.isFinite(b) ? b ?? 0 : 0
    }
  }
  return { ok: true, repoPath, hasGit, remoteUrl, branch, currentBranch, dirty, ahead, behind, lastCommit }
}

async function commitLocalSnapshot(repoPath: string, envKey: string): Promise<boolean> {
  await ensureByteExactAttributes(repoPath)
  await checkedGit(repoPath, ['add', '-A'], 'git add', envKey)
  await checkedGit(repoPath, ['add', '--renormalize', '-u'], 'git add --renormalize', envKey)
  const staged = await runGit(repoPath, ['diff', '--cached', '--quiet'], envKey)
  if (staged.exitCode === 0) return false
  await checkedGit(
    repoPath,
    ['-c', 'user.name=dsh-config-sync', '-c', 'user.email=dsh-config-sync@localhost', 'commit', '-m', `Update config snapshot ${new Date().toISOString()}`],
    'git commit',
    envKey,
  )
  return true
}

/** Snapshot hashes cover raw bytes, so git must not rewrite line endings. */
async function ensureByteExactAttributes(repoPath: string): Promise<void> {
  const attributesPath = join(repoPath, '.gitattributes')
  let current: string | undefined
  try {
    current = await readFile(attributesPath, 'utf8')
  } catch {
    current = undefined
  }
  if (current !== undefined && /(^|\n)\s*\*\s+-text\s*(\n|$)/.test(current)) return
  const next = current === undefined
    ? '* -text\n'
    : `${current.replace(/\s*$/, '')}\n* -text\n`
  await writeFile(attributesPath, next, 'utf8')
}

function isPushRejected(result: GitCommandResult): boolean {
  return /(non-fast-forward|fetch first|\[rejected\]|Updates were rejected|stale info)/i
    .test(`${result.stdout}\n${result.stderr}`)
}

async function pushBranch(repoPath: string, branch: string, envKey: string, force: boolean): Promise<string> {
  const args = ['push', ...(force ? ['--force'] : []), '-u', 'origin', branch]
  const result = await runGit(repoPath, args, envKey)
  if (result.exitCode !== 0) {
    if (isPushRejected(result)) throw new GitConflictError()
    throw gitFailure('git push', result)
  }
  return `${result.stdout}${result.stderr}`.trim()
}

export async function pushSnapshotToGit(config: GitSyncConfig): Promise<GitSyncResult> {
  const repoPath = resolve(config.repoPath)
  const { remoteUrl, branch, envKey } = await ensureRepository(config)
  const changed = await commitLocalSnapshot(repoPath, envKey)
  const output = await pushBranch(repoPath, branch, envKey, false)
  return { ok: true, action: 'push', remoteUrl, branch, changed, output }
}

export async function preparePullThenPushSnapshot(config: GitSyncConfig): Promise<GitSyncResult> {
  const repoPath = resolve(config.repoPath)
  const { remoteUrl, branch, envKey } = await ensureRepository(config)
  let changed = await commitLocalSnapshot(repoPath, envKey)
  const fetchResult = await runGit(repoPath, ['fetch', 'origin', branch], envKey)
  if (fetchResult.exitCode !== 0) {
    const detail = `${fetchResult.stdout}\n${fetchResult.stderr}`
    if (!/couldn't find remote ref|unknown revision/i.test(detail)) {
      throw gitFailure('git fetch', fetchResult)
    }
  }
  const remoteRef = `refs/remotes/origin/${branch}`
  const remoteExists = await runGit(repoPath, ['rev-parse', '--verify', remoteRef], envKey)
  let mergeOutput = ''
  if (fetchResult.exitCode === 0 && remoteExists.exitCode === 0) {
    const remoteOnly = await runGit(repoPath, ['rev-list', '--count', `HEAD..${remoteRef}`], envKey)
    if (remoteOnly.exitCode === 0 && Number.parseInt(remoteOnly.stdout.trim(), 10) > 0) {
      // The snapshot repository is machine-generated. Keep remote history as a
      // second parent, but make the current local snapshot tree authoritative.
      mergeOutput = await checkedGit(
        repoPath,
        [
          '-c', 'user.name=dsh-config-sync',
          '-c', 'user.email=dsh-config-sync@localhost',
          'merge', '-s', 'ours', '--allow-unrelated-histories', '--no-edit',
          '-m', 'Merge remote snapshot history into local snapshot',
          remoteRef,
        ],
        'git merge',
        envKey,
      )
      changed = true
    }
  }
  return { ok: true, action: 'pull-push', remoteUrl, branch, changed, output: mergeOutput.trim() }
}

export async function pullThenPushSnapshot(config: GitSyncConfig): Promise<GitSyncResult> {
  const prepared = await preparePullThenPushSnapshot(config)
  const pushed = await pushSnapshotToGit(config)
  return {
    ...prepared,
    changed: prepared.changed || pushed.changed,
    output: `${prepared.output}\n${pushed.output}`.trim(),
  }
}

export async function forcePushSnapshot(config: GitSyncConfig): Promise<GitSyncResult> {
  const repoPath = resolve(config.repoPath)
  const { remoteUrl, branch, envKey } = await ensureRepository(config)
  const changed = await commitLocalSnapshot(repoPath, envKey)
  const output = await pushBranch(repoPath, branch, envKey, true)
  return { ok: true, action: 'force-push', remoteUrl, branch, changed, output }
}

export async function pullSnapshotFromGit(config: GitSyncConfig): Promise<GitSyncResult> {
  const repoPath = resolve(config.repoPath)
  const { remoteUrl, branch, envKey } = await ensureRepository(config)
  const status = await runGit(repoPath, ['status', '--porcelain'], envKey)
  if (status.exitCode === 0 && status.stdout.trim().length > 0) {
    throw new Error('Local snapshot repository has uncommitted changes; push or clean it before pulling')
  }
  const fetchOutput = await checkedGit(repoPath, ['fetch', 'origin', branch], 'git fetch', envKey)
  const remoteRef = `refs/remotes/origin/${branch}`
  const verify = await runGit(repoPath, ['rev-parse', '--verify', remoteRef], envKey)
  if (verify.exitCode !== 0) throw new Error(`Remote branch does not exist: ${branch}`)
  let mergeOutput = ''
  if (await hasLocalCommit(repoPath)) {
    mergeOutput = await checkedGit(repoPath, ['merge', '--ff-only', remoteRef], 'git merge --ff-only', envKey)
  } else {
    mergeOutput = await checkedGit(repoPath, ['checkout', '-B', branch, remoteRef], 'git checkout', envKey)
  }
  await checkedGit(repoPath, ['checkout-index', '-a', '-f'], 'git checkout-index', envKey)
  return {
    ok: true,
    action: 'pull',
    remoteUrl,
    branch,
    changed: mergeOutput.trim().length > 0,
    output: `${fetchOutput}\n${mergeOutput}`.trim(),
  }
}
