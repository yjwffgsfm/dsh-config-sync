import { homedir, hostname } from 'node:os'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  DEFAULT_SYNC_POLICY, DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS, ENGINE_VERSION, GitConflictError, GitPullBlockedError, LockError, acquireLock,
  applyPlan, createFsProbe, forcePushSnapshot, getGitSyncStatus, installProfileDependencies, isErrno, isPluginDataConfigFile,
  listJournalSummaries, lockDirPath, normalizeGitRemoteUrl, pathExists, planApply, preflightPlan, preparePullThenPushSnapshot,
  pullSnapshotFromGit, pullThenPushSnapshot, pushSnapshotToGit, readLocalState, readRepoManifest, readSnapshot, readStoredPlan,
  replaceLocalSnapshotFromGit,
  rollbackJournal, sanitizeSshKeyPath, scanConfig, selectPlan, validateGitBranch, verifyJournalFiles, writeSnapshot,
  writeStoredPlan, type ApplyResult, type InstallResult, type JournalSummary, type PlanIssue, type RollbackResult,
  type RootMapping, type SyncManifest, type SyncPlan, type VerifyReport,
} from '@dsh-config-sync/core'

export interface PluginConfigInput {
  readonly repoPath?: string; readonly profileName?: string; readonly dshHome?: string; readonly stateDir?: string
  readonly autoOverwrite?: boolean; readonly remoteUrl?: string; readonly branch?: string; readonly sshKeyPath?: string
}
interface MutablePluginConfig {
  repoPath?: string; profileName?: string; dshHome?: string; stateDir?: string; autoOverwrite?: boolean
  remoteUrl?: string; branch?: string; sshKeyPath?: string
}
interface WebPeerLike { readonly principal?: { readonly kind?: string }; readonly signal?: { readonly aborted?: boolean } }
interface WebRouteLike {
  readonly kind: 'exact'; readonly path: string; readonly auth: 'required'
  readonly handler: (req: IncomingMessage, res: ServerResponse, peer?: WebPeerLike) => void | Promise<void>
}
interface WebServerLike { register(route: WebRouteLike): () => void }
interface ScopedCtxLike { readonly webServer: WebServerLike; effect(callback: () => () => void): unknown }
interface PluginCtxLike {
  inject(dependencies: readonly string[], callback: (scoped: ScopedCtxLike) => void): unknown
  readonly get?: (name: string, ...args: unknown[]) => unknown
  readonly fiber?: { readonly entry?: unknown }
  readonly logger?: { warn?(message: string): void }
}
interface ResolvedConfig {
  readonly repoPath: string; readonly profileName: string; readonly dshHome: string; readonly profileRoot: string
  readonly stateDir: string; readonly autoOverwrite: boolean; readonly remoteUrl: string; readonly branch: string
  readonly sshKeyPath: string; readonly roots: readonly RootMapping[]; readonly machineId: string
}
interface CaptureSelection {
  readonly groups?: readonly string[]; readonly plugins?: readonly string[]
  readonly localPlugins?: readonly string[]; readonly pluginData?: readonly string[]
}
interface SnapshotSummary {
  readonly snapshotId: string; readonly mode: SyncManifest['mode']; readonly createdAt: string
  readonly sourceMachineId: string; readonly files: number; readonly groups: readonly string[]; readonly warnings: readonly PlanIssue[]
}
interface StatusResult {
  readonly ok: true; readonly engineVersion: string; readonly repoPath: string; readonly profileName: string
  readonly dshHome: string; readonly stateDir: string; readonly roots: readonly RootMapping[]
  readonly localState: { readonly appliedSnapshotId: string | null; readonly files: number }
  readonly snapshot: SnapshotSummary | null; readonly lockHeld: boolean; readonly journals: readonly JournalSummary[]
  readonly scope: {
    readonly plugins: readonly string[]; readonly localPlugins: readonly string[]; readonly pluginData: readonly string[]
    readonly relatedDataByPlugin: Readonly<Record<string, readonly string[]>>
  }
  readonly repoProblem?: string
}
interface PlanResult { readonly ok: boolean; readonly plan: SyncPlan; readonly planFile: string }
type GitAction = 'push' | 'pull' | 'pull-push' | 'force-push'

function nonEmpty(value: string | undefined): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}
function normalizeProfileName(value: string): string | undefined {
  if (value.length === 0 || value === '.' || value === '..' || value.includes('/') || value.includes('\\')) return undefined
  if (/[<>:"|?*\u0000-\u001f]/.test(value) || value.endsWith('.') || value.endsWith(' ')) return undefined
  return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(value) ? undefined : value
}
const failureMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error))

function friendlyGitError(error: unknown, action: GitAction): string {
  const message = failureMessage(error)
  if (error instanceof GitPullBlockedError) {
    return error.relation === 'unrelated'
      ? '本地快照与远端没有共同历史，无法快进。未改动本地仓库；可选择用远端快照替换本地。'
      : '本地快照与远端历史已分叉，无法快进。未改动本地仓库；可选择用远端快照替换本地。'
  }
  if (error instanceof GitConflictError || /(non-fast-forward|fetch first|\[rejected\]|Updates were rejected|stale info)/i.test(message)) {
    return '远端仓库有新的提交，和本地快照历史冲突。请使用「先拉取再推送」或「强制推送」。'
  }
  const known: ReadonlyArray<readonly [RegExp, string]> = [
    [/SSH key file not found/i, '找不到 SSH 私钥文件，请检查路径。'],
    [/Host key verification failed/i, 'SSH 主机密钥校验失败，请检查 ssh 配置或 known_hosts。'],
    [/(Permission denied|Authentication failed|publickey)/i, 'GitHub 认证失败，请检查 SSH 密钥或 HTTPS 凭据。'],
    [/Could not read from remote repository/i, '连接 GitHub 仓库失败，请检查地址、网络和访问权限。'],
    [/Local snapshot repository has uncommitted changes/i, '本地快照仓库有未提交的改动，请先推送或清理。'],
    [/Remote branch does not exist/i, '远端分支不存在，请检查分支和 GitHub 仓库。'],
    [/(Not possible to fast-forward|divergent branches|have diverged)/i, '远端和本地快照历史已分叉，无法快进。未改动本地仓库；请使用「用远端快照替换本地」。'],
    [/Current branch is .* but configured branch/i, '本地当前分支和设置里的分支不一致，请检查分支设置。'],
    [/inside another Git repository/i, '快照仓库目录位于另一个 Git 仓库内部，请改选独立目录。'],
    [/embedded credentials/i, 'Git 地址中不要内嵌账号或密码，请改用凭据管理器或 SSH。'],
    [/repoPath is not configured/i, '请先在设置里填写快照仓库目录。'],
    [/(timed out|ETIMEDOUT|killed|SIGTERM)/i, 'Git 操作超时，请检查网络后重试。'],
  ]
  for (const [pattern, text] of known) if (pattern.test(message)) return text
  const fallback: Record<GitAction, string> = {
    pull: '从 GitHub 拉取失败，请检查网络、仓库地址和本地快照仓库。',
    'pull-push': '先拉取再推送失败，请检查网络、仓库地址和本地快照仓库。',
    'force-push': '强制推送失败，请检查网络、仓库地址和本地快照仓库。',
    push: '推送到 GitHub 失败，请检查网络、仓库地址和本地快照仓库。',
  }
  return fallback[action]
}

function resolveConfig(raw: PluginConfigInput): ResolvedConfig {
  const home = homedir()
  const expand = (value: string | undefined): string | undefined => {
    const expanded = nonEmpty(value)
    if (expanded === undefined) return undefined
    if (expanded === '~') return home
    return expanded.startsWith('~/') || expanded.startsWith('~\\') ? join(home, expanded.slice(2)) : expanded
  }
  const dshHome = expand(raw.dshHome) ?? expand(process.env.DSH_HOME) ?? join(home, '.dsh')
  const requested = nonEmpty(raw.profileName) ?? nonEmpty(process.env.DSH_PROFILE) ?? 'desktop'
  const profileName = normalizeProfileName(requested)
  if (profileName === undefined) throw new Error(`Invalid profile name: ${requested}`)
  const profileRoot = join(dshHome, 'profiles', profileName)
  return {
    repoPath: expand(raw.repoPath) ?? '', profileName, dshHome, profileRoot,
    stateDir: expand(raw.stateDir) ?? join(dshHome, 'state', 'dsh-config-sync'),
    autoOverwrite: raw.autoOverwrite === true, remoteUrl: nonEmpty(raw.remoteUrl) ?? '',
    branch: nonEmpty(raw.branch) ?? 'main', sshKeyPath: sanitizeSshKeyPath(nonEmpty(raw.sshKeyPath) ?? ''),
    roots: [
      { id: 'dshHome', path: dshHome, confirmed: true },
      { id: 'profileRoot', path: profileRoot, confirmed: true },
      { id: 'agentsHome', path: expand(process.env.DSH_AGENTS_HOME) ?? join(home, '.agents'), confirmed: true },
    ],
    machineId: nonEmpty(process.env.DSH_MACHINE_ID) ?? hostname(),
  }
}

const NORMAL_SKIP_WARNING_CODES = new Set([
  'DENIED_PATH', 'SYMLINK_SKIPPED', 'NOT_A_FILE', 'FILE_TOO_LARGE', 'DUPLICATE_SOURCE', 'POSSIBLE_SECRET', 'GROUP_DISABLED',
])
const reportableWarnings = <T extends { readonly code: string }>(warnings: readonly T[] | undefined): T[] =>
  (warnings ?? []).filter((warning) => !NORMAL_SKIP_WARNING_CODES.has(warning.code))

function summarizeManifest(manifest: SyncManifest): SnapshotSummary {
  return {
    snapshotId: manifest.snapshotId, mode: manifest.mode, createdAt: manifest.createdAt, sourceMachineId: manifest.sourceMachineId,
    files: Object.values(manifest.groups).reduce((total, group) => total + group.files.length, 0),
    groups: Object.keys(manifest.groups), warnings: reportableWarnings(manifest.warnings),
  }
}

export class ConfigSyncService {
  constructor(
    private readonly getConfig: () => PluginConfigInput,
    private readonly installer: (profileRoot: string) => Promise<InstallResult> = (profileRoot) => installProfileDependencies({ profileRoot }),
  ) {}

  resolve(): ResolvedConfig { return resolveConfig(this.getConfig()) }

  private requireRepo(config: ResolvedConfig): string {
    if (config.repoPath.length === 0) {
      throw new HttpError(409, 'repoPath is not configured; open Settings and save a snapshot repository directory first')
    }
    return config.repoPath
  }

  private async locked<T>(config: ResolvedConfig, label: string, task: () => Promise<T>): Promise<T> {
    let lock
    try {
      lock = await acquireLock(config.stateDir, { planId: label })
    } catch (error) {
      if (error instanceof LockError) throw new HttpError(409, error.message, 'LOCKED')
      throw error
    }
    try { return await task() } finally { await lock.release().catch(() => undefined) }
  }

  private gitConfig(config: ResolvedConfig) {
    return { repoPath: config.repoPath, remoteUrl: config.remoteUrl, branch: config.branch, sshKeyPath: config.sshKeyPath }
  }

  private gitOperation(config: ResolvedConfig, label: string, action: GitAction, task: () => Promise<unknown>): Promise<unknown> {
    return this.locked(config, label, async () => {
      try {
        return await task()
      } catch (error) {
        if (error instanceof GitPullBlockedError) {
          throw new HttpError(409, friendlyGitError(error, action), 'GIT_PULL_BLOCKED', {
            relation: error.relation,
            localCommit: error.localCommit.slice(0, 12),
            remoteCommit: error.remoteCommit.slice(0, 12),
            localOnly: error.localOnly,
            remoteOnly: error.remoteOnly,
          })
        }
        const code = action === 'push' && error instanceof GitConflictError ? 'GIT_CONFLICT' : undefined
        throw new HttpError(409, friendlyGitError(error, action), code)
      }
    })
  }

  async status(): Promise<StatusResult> {
    const config = this.resolve()
    const repoPromise = (async (): Promise<{ snapshot?: SnapshotSummary; repoProblem?: string }> => {
      if (config.repoPath.length === 0) return {}
      try { return { snapshot: summarizeManifest(await readRepoManifest(config.repoPath)) } } catch (error) {
        return isErrno(error, 'ENOENT') ? {} : { repoProblem: failureMessage(error) }
      }
    })()
    const [localState, lockHeld, journals, scope, repo] = await Promise.all([
      readLocalState(config.stateDir), pathExists(lockDirPath(config.stateDir)),
      listJournalSummaries(config.stateDir, 10), this.scopeDetails(config), repoPromise,
    ])
    return {
      ok: true, engineVersion: ENGINE_VERSION, repoPath: config.repoPath, profileName: config.profileName,
      dshHome: config.dshHome, stateDir: config.stateDir, roots: config.roots,
      localState: { appliedSnapshotId: localState.appliedSnapshotId, files: Object.keys(localState.files).length },
      snapshot: repo.snapshot ?? null, lockHeld, journals, scope,
      ...(repo.repoProblem === undefined ? {} : { repoProblem: repo.repoProblem }),
    }
  }

  private async scopeDetails(config: ResolvedConfig): Promise<StatusResult['scope']> {
    const [packageJson, homeEntries, storageEntries] = await Promise.all([
      readFile(join(config.profileRoot, 'package.json'), 'utf8').then((text) => JSON.parse(text) as { dependencies?: Record<string, unknown> }).catch(() => undefined),
      readdir(config.dshHome, { withFileTypes: true }).catch(() => []),
      readdir(join(config.dshHome, 'storages'), { withFileTypes: true }).catch(() => []),
    ])
    const dependencies = packageJson?.dependencies
    const validDeps = dependencies !== null && typeof dependencies === 'object' && !Array.isArray(dependencies) ? dependencies : {}
    const plugins = Object.keys(validDeps).sort()
    const localPlugins = Object.entries(validDeps)
      .filter(([, value]) => typeof value === 'string' && value.startsWith('link:')).map(([name]) => name).sort()
    const pluginData: string[] = []
    for (const entry of homeEntries) {
      if (entry.isSymbolicLink() || entry.name.startsWith('.')) continue
      const include = entry.isDirectory() ? !DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS.includes(entry.name) : entry.isFile() && isPluginDataConfigFile(entry.name)
      if (include) pluginData.push(entry.name)
    }
    for (const entry of storageEntries) {
      if (entry.isSymbolicLink() || entry.name.startsWith('.')) continue
      if (entry.isDirectory() || (entry.isFile() && isPluginDataConfigFile(entry.name))) pluginData.push(`storages/${entry.name}`)
    }
    pluginData.sort()
    const aliases: Readonly<Record<string, readonly string[]>> = {
      'dsh-knowledge': ['knowledge'], 'dsh-im': ['integrations'], 'dsh-purge-community': ['dsh-purge', 'dsh-purge-community'],
      'dsh-context': ['startup-templates'], 'dsh-desktop-restart': ['desktop-restart'],
    }
    const relatedDataByPlugin: Record<string, readonly string[]> = {}
    for (const plugin of plugins) {
      const shortName = plugin.slice(plugin.lastIndexOf('/') + 1)
      const normalized = shortName.replace(/^dsh-/, '')
      const related = new Set((aliases[shortName] ?? []).filter((alias) => pluginData.includes(alias)))
      for (const dataDir of pluginData) {
        const lastSegment = dataDir.slice(dataDir.lastIndexOf('/') + 1)
        const normalizedDir = lastSegment.replace(/^dsh-/, '')
        if (normalizedDir === normalized || dataDir === shortName || dataDir === normalized || normalizedDir === shortName) related.add(dataDir)
      }
      relatedDataByPlugin[plugin] = [...related].sort()
    }
    return { plugins, localPlugins, pluginData, relatedDataByPlugin }
  }

  async capture(snapshotId?: string, selection: CaptureSelection = {}): Promise<Record<string, unknown>> {
    const config = this.resolve()
    const repoPath = this.requireRepo(config)
    const id = nonEmpty(snapshotId) ?? `snap-${new Date().toISOString().replace(/[-:.TZ]/g, '')}`
    const allowed = new Set(DEFAULT_SYNC_POLICY.enabledGroups)
    const selectedGroups = selection.groups === undefined ? DEFAULT_SYNC_POLICY.enabledGroups : [...new Set(selection.groups)]
    if (selectedGroups.length === 0) throw new HttpError(400, 'select at least one sync group')
    const unknown = selectedGroups.find((group) => !allowed.has(group))
    if (unknown !== undefined) throw new HttpError(400, `unknown sync group: ${unknown}`)
    const policy = {
      ...DEFAULT_SYNC_POLICY, enabledGroups: selectedGroups,
      ...(selection.plugins === undefined ? {} : { includePlugins: selection.plugins }),
      ...(selection.localPlugins === undefined ? {} : { includeLocalPlugins: selection.localPlugins }),
      ...(selection.pluginData === undefined ? {} : { includePluginData: selection.pluginData }),
    }
    return this.locked(config, 'capture', async () => {
      const result = await scanConfig({ roots: config.roots, policy, engineVersion: ENGINE_VERSION, sourceMachineId: config.machineId, snapshotId: id })
      await writeSnapshot(repoPath, result.manifest, result.blobs)
      return {
        ok: true, repoPath, snapshotId: id,
        files: Object.values(result.manifest.groups).reduce((total, group) => total + group.files.length, 0),
        blobs: result.blobs.size, warnings: reportableWarnings(result.warnings),
      }
    })
  }

  async plan(): Promise<PlanResult> {
    const config = this.resolve()
    const repoPath = this.requireRepo(config)
    let snapshot
    try { snapshot = await readSnapshot(repoPath) } catch (error) {
      if (isErrno(error, 'ENOENT') || /layout is outdated/.test(failureMessage(error))) {
        throw new HttpError(409, 'snapshot repository is missing or uses an outdated layout; capture the current configuration first')
      }
      throw error
    }
    const plan = await planApply({
      manifest: snapshot.manifest, roots: config.roots, probe: createFsProbe(),
      state: await readLocalState(config.stateDir), overwrite: config.autoOverwrite,
    })
    return { ok: preflightPlan(plan).ok, plan, planFile: await writeStoredPlan(config.stateDir, plan) }
  }

  async apply(planId: string, selectedIds?: readonly string[]): Promise<ApplyResult & { readonly install?: InstallResult }> {
    const config = this.resolve()
    const repoPath = this.requireRepo(config)
    if (planId.length === 0) throw new Error('planId is required')
    let plan
    try { plan = await readStoredPlan(config.stateDir, planId) } catch (error) { throw new HttpError(409, failureMessage(error)) }
    let snapshot
    try { snapshot = await readSnapshot(repoPath) } catch (error) {
      if (isErrno(error, 'ENOENT') || /layout is outdated/.test(failureMessage(error))) {
        throw new HttpError(409, 'snapshot repository is missing or uses an outdated layout; capture the current configuration first')
      }
      throw error
    }
    let scopedPlan = plan
    let scopedManifest = snapshot.manifest
    if (selectedIds !== undefined) {
      if (selectedIds.length === 0) throw new HttpError(400, 'select at least one plan entry')
      const selection = selectPlan(plan, snapshot.manifest, selectedIds)
      if (selection.plan.entries.length === 0) throw new HttpError(400, 'selected plan entries were not found')
      scopedPlan = selection.plan
      scopedManifest = selection.manifest
    }
    const result = await applyPlan({
      plan: scopedPlan, manifest: scopedManifest, roots: config.roots, blobs: snapshot.blobs, stateDir: config.stateDir,
    })
    if (!result.ok || snapshot.manifest.mode !== 'config-and-plugins') return result
    const pluginSelected = scopedPlan.entries.some((entry) => (
      (entry.group === 'profile' || entry.group === 'local-plugins')
      && entry.action !== 'blocked' && entry.action !== 'conflict' && entry.action !== 'delete'
    ))
    return pluginSelected ? { ...result, install: await this.installer(config.profileRoot) } : result
  }

  async verify(journalId: string): Promise<VerifyReport> {
    const config = this.resolve()
    return verifyJournalFiles(config.stateDir, journalId, config.roots)
  }

  async rollback(journalId: string, force = false): Promise<RollbackResult> {
    const config = this.resolve()
    return rollbackJournal(config.stateDir, journalId, { force, roots: config.roots })
  }

  async journals(): Promise<readonly JournalSummary[]> {
    return listJournalSummaries(this.resolve().stateDir, 30)
  }

  async gitStatus(): Promise<unknown> { return getGitSyncStatus(this.gitConfig(this.resolve())) }
  async gitPush(): Promise<unknown> {
    const config = this.resolve()
    return this.gitOperation(config, 'git-push', 'push', () => pushSnapshotToGit(this.gitConfig(config)))
  }
  async gitPull(): Promise<unknown> {
    const config = this.resolve()
    return this.gitOperation(config, 'git-pull', 'pull', () => pullSnapshotFromGit(this.gitConfig(config)))
  }
  async gitReplaceLocal(): Promise<unknown> {
    const config = this.resolve()
    return this.gitOperation(config, 'git-replace-local', 'pull', () => replaceLocalSnapshotFromGit(this.gitConfig(config)))
  }
  async gitPullThenPush(): Promise<unknown> {
    const config = this.resolve()
    return this.gitOperation(config, 'git-pull-push', 'pull-push', () => pullThenPushSnapshot(this.gitConfig(config)))
  }
  async gitPullMerge(): Promise<unknown> {
    const config = this.resolve()
    return this.gitOperation(config, 'git-pull-merge', 'pull-push', () => preparePullThenPushSnapshot(this.gitConfig(config)))
  }
  async gitForcePush(): Promise<unknown> {
    const config = this.resolve()
    return this.gitOperation(config, 'git-force-push', 'force-push', () => forcePushSnapshot(this.gitConfig(config)))
  }
}

function originAllowed(req: IncomingMessage): boolean {
  const host = String(req.headers.host ?? '').toLowerCase()
  const hostLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)
  const site = String(req.headers['sec-fetch-site'] ?? '').toLowerCase()
  if (site === 'cross-site' || site === 'same-site') return false
  const origin = req.headers.origin
  if (origin === undefined || origin === '') return true
  if (origin === 'null' || /^app:/i.test(String(origin))) return hostLocal
  try { return new URL(String(origin)).host.toLowerCase() === host } catch { return false }
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body)
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('content-length', Buffer.byteLength(text))
  res.end(text)
}

class HttpError extends Error {
  constructor(readonly status: number, message: string, readonly code?: string, readonly details?: Readonly<Record<string, unknown>>) {
    super(message)
    this.name = 'HttpError'
  }
}

async function readJsonBody(req: IncomingMessage, limit = 64 * 1024): Promise<Record<string, unknown>> {
  const declared = req.headers['content-length']
  if (typeof declared === 'string' && Number.isFinite(Number(declared)) && Number(declared) > limit) {
    req.resume()
    throw new HttpError(413, 'request body too large')
  }
  const chunks: Buffer[] = []
  let total = 0
  try {
    for await (const chunk of req) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      total += buffer.byteLength
      if (total > limit) {
        req.resume()
        throw new HttpError(413, 'request body too large')
      }
      chunks.push(buffer)
    }
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(400, 'request body ended early')
  }
  if (total === 0) return {}
  let value: unknown
  try { value = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw new HttpError(400, 'request body is not valid JSON') }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new HttpError(400, 'request body must be a JSON object')
  return value as Record<string, unknown>
}

function requireString(body: Record<string, unknown>, key: string): string {
  const value = body[key]
  if (typeof value !== 'string' || value.length === 0) throw new HttpError(400, `${key} is required`)
  return value
}
function optionalStringArray(body: Record<string, unknown>, key: string): string[] | undefined {
  const value = body[key]
  if (value === undefined) return undefined
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) throw new HttpError(400, `${key} must be an array of strings`)
  return value as string[]
}
function requireIdentifier(body: Record<string, unknown>, key: string): string {
  const value = requireString(body, key)
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value)) throw new HttpError(400, `${key} is invalid`)
  return value
}

type MethodMap = Record<string, (req: IncomingMessage, res: ServerResponse) => void | Promise<void>>
function guardedHandler(handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>): WebRouteLike['handler'] {
  return async (req, res, admittedPeer) => {
    if (!originAllowed(req)) { sendJson(res, 403, { ok: false, error: 'cross-origin request rejected' }); return }
    if (admittedPeer?.principal?.kind !== 'owner' || admittedPeer.signal?.aborted) {
      sendJson(res, 403, { ok: false, error: 'owner authentication required' }); return
    }
    try { await handler(req, res) } catch (error) {
      if (res.headersSent || res.writableEnded) return
      sendJson(res, error instanceof HttpError ? error.status : 500, {
        ok: false, error: failureMessage(error),
        ...(error instanceof HttpError && error.code !== undefined ? { code: error.code } : {}),
        ...(error instanceof HttpError && error.details !== undefined ? { details: error.details } : {}),
      })
    }
  }
}

async function savePluginSettings(ctx: PluginCtxLike, patch: Record<string, unknown>): Promise<void> {
  const entry = ctx.fiber?.entry
  const editor = ctx.get?.('configEditor') as {
    edit?: (target: unknown, change: (current: Record<string, unknown>) => Record<string, unknown>) => Promise<void>
  } | undefined
  if (entry === undefined || editor?.edit === undefined) throw new Error('configEditor is unavailable in this profile')
  await editor.edit(entry, (current) => ({ ...current, ...patch }))
}

export function createConfigSyncRoutes(ctx: PluginCtxLike, service: ConfigSyncService, configState: MutablePluginConfig): WebRouteLike[] {
  const route = (path: string, methods: MethodMap): WebRouteLike => ({
    kind: 'exact', path, auth: 'required',
    handler: guardedHandler(async (req, res) => {
      const method = req.method ?? 'GET'
      const handler = Object.prototype.hasOwnProperty.call(methods, method) ? methods[method] : undefined
      if (handler === undefined) {
        res.setHeader('allow', Object.keys(methods).join(', '))
        sendJson(res, 405, { ok: false, error: 'method not allowed' })
        return
      }
      await handler(req, res)
    }),
  })
  const get = (path: string, handler: () => Promise<unknown>): WebRouteLike =>
    route(path, { GET: async (_req, res) => sendJson(res, 200, await handler()) })
  const post = (path: string, handler: () => Promise<unknown>): WebRouteLike =>
    route(path, { POST: async (_req, res) => sendJson(res, 200, await handler()) })

  return [
    get('/dsh-config-sync/status', () => service.status()),
    route('/dsh-config-sync/capture', {
      POST: async (req, res) => {
        const body = await readJsonBody(req)
        if (body.snapshotId !== undefined && typeof body.snapshotId !== 'string') throw new HttpError(400, 'snapshotId must be a string')
        sendJson(res, 200, await service.capture(body.snapshotId as string | undefined, {
          groups: optionalStringArray(body, 'groups'), plugins: optionalStringArray(body, 'plugins'),
          localPlugins: optionalStringArray(body, 'localPlugins'), pluginData: optionalStringArray(body, 'pluginData'),
        }))
      },
    }),
    post('/dsh-config-sync/plan', () => service.plan()),
    route('/dsh-config-sync/apply', {
      POST: async (req, res) => {
        const body = await readJsonBody(req, 1024 * 1024)
        let selectedIds: string[] | undefined
        if (body.selectedIds !== undefined) {
          if (!Array.isArray(body.selectedIds) || body.selectedIds.some((id) => typeof id !== 'string')) {
            throw new HttpError(400, 'selectedIds must be an array of strings')
          }
          selectedIds = body.selectedIds
        }
        sendJson(res, 200, await service.apply(requireIdentifier(body, 'planId'), selectedIds))
      },
    }),
    route('/dsh-config-sync/verify', {
      POST: async (req, res) => {
        const body = await readJsonBody(req)
        sendJson(res, 200, await service.verify(requireIdentifier(body, 'journalId')))
      },
    }),
    route('/dsh-config-sync/rollback', {
      POST: async (req, res) => {
        const body = await readJsonBody(req)
        sendJson(res, 200, await service.rollback(requireIdentifier(body, 'journalId'), body.force === true))
      },
    }),
    get('/dsh-config-sync/journals', async () => ({ ok: true, journals: await service.journals() })),
    get('/dsh-config-sync/git/status', () => service.gitStatus()),
    post('/dsh-config-sync/git/push', () => service.gitPush()),
    post('/dsh-config-sync/git/pull', () => service.gitPull()),
    post('/dsh-config-sync/git/replace-local', () => service.gitReplaceLocal()),
    post('/dsh-config-sync/git/pull-push', () => service.gitPullThenPush()),
    post('/dsh-config-sync/git/pull-merge', () => service.gitPullMerge()),
    post('/dsh-config-sync/git/force-push', () => service.gitForcePush()),
    route('/dsh-config-sync/settings', {
      GET: async (_req, res) => {
        const config = service.resolve()
        sendJson(res, 200, {
          ok: true,
          settings: {
            repoPath: config.repoPath, profileName: config.profileName, dshHome: config.dshHome, stateDir: config.stateDir,
            autoOverwrite: config.autoOverwrite, remoteUrl: config.remoteUrl, branch: config.branch, sshKeyPath: config.sshKeyPath,
          },
        })
      },
      POST: async (req, res) => {
        const body = await readJsonBody(req)
        const patch: Record<string, unknown> = {}
        for (const key of ['repoPath', 'profileName', 'dshHome', 'stateDir', 'remoteUrl', 'branch', 'sshKeyPath'] as const) {
          if (!(key in body)) continue
          if (typeof body[key] !== 'string') throw new HttpError(400, `${key} must be a string`)
          const value = body[key]
          if (key === 'profileName' && nonEmpty(value) !== undefined) {
            const normalized = normalizeProfileName(value)
            if (normalized === undefined) throw new HttpError(400, 'profileName is invalid')
            patch[key] = normalized
          } else if (key === 'remoteUrl' && nonEmpty(value) !== undefined) {
            try { patch[key] = normalizeGitRemoteUrl(value) } catch (error) { throw new HttpError(400, failureMessage(error)) }
          } else if (key === 'branch' && nonEmpty(value) !== undefined) {
            try { patch[key] = validateGitBranch(value.trim()) } catch (error) { throw new HttpError(400, failureMessage(error)) }
          } else if (key === 'sshKeyPath') {
            if (/[\r\n]/.test(value)) throw new HttpError(400, 'sshKeyPath contains invalid characters')
            patch.sshKeyPath = sanitizeSshKeyPath(value)
          } else patch[key] = value
        }
        if ('autoOverwrite' in body) {
          if (typeof body.autoOverwrite !== 'boolean') throw new HttpError(400, 'autoOverwrite must be a boolean')
          patch.autoOverwrite = body.autoOverwrite
        }
        await savePluginSettings(ctx, patch)
        Object.assign(configState, patch)
        sendJson(res, 200, { ok: true, saved: true, settings: patch })
      },
    }),
  ]
}

export function apply(ctx: PluginCtxLike, config: PluginConfigInput = {}): void {
  try {
    const configState: MutablePluginConfig = { ...config }
    const service = new ConfigSyncService(() => configState)
    ctx.inject(['webServer'], (scoped) => {
      try {
        for (const route of createConfigSyncRoutes(ctx, service, configState)) scoped.effect(() => scoped.webServer.register(route))
      } catch (error) {
        ctx.logger?.warn?.(`[dsh-config-sync] failed to register routes: ${failureMessage(error)}`)
      }
    })
  } catch (error) {
    ctx.logger?.warn?.(`[dsh-config-sync] failed to activate: ${failureMessage(error)}`)
  }
}
