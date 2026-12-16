import { homedir, hostname } from 'node:os'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  DEFAULT_SYNC_POLICY,
  DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS,
  ENGINE_VERSION,
  applyPlan,
  createFsProbe,
  forcePushSnapshot,
  getGitSyncStatus,
  GitConflictError,
  installProfileDependencies,
  isErrno,
  isPluginDataConfigFile,
  listJournalSummaries,
  lockDirPath,
  pathExists,
  planApply,
  normalizeGitRemoteUrl,
  preflightPlan,
  preparePullThenPushSnapshot,
  pullSnapshotFromGit,
  pullThenPushSnapshot,
  pushSnapshotToGit,
  sanitizeSshKeyPath,
  readLocalState,
  readRepoManifest,
  readSnapshot,
  readStoredPlan,
  rollbackJournal,
  scanConfig,
  selectPlan,
  verifyJournalFiles,
  validateGitBranch,
  writeSnapshot,
  writeStoredPlan,
  type ApplyResult,
  type InstallResult,
  type JournalSummary,
  type PlanIssue,
  type RollbackResult,
  type RootMapping,
  type SyncManifest,
  type SyncPlan,
  type VerifyReport,
} from '@dsh-config-sync/core'

export interface PluginConfigInput {
  readonly repoPath?: string
  readonly profileName?: string
  readonly dshHome?: string
  readonly stateDir?: string
  readonly autoOverwrite?: boolean
  readonly remoteUrl?: string
  readonly branch?: string
  readonly sshKeyPath?: string
}

interface MutablePluginConfig {
  repoPath?: string
  profileName?: string
  dshHome?: string
  stateDir?: string
  autoOverwrite?: boolean
  remoteUrl?: string
  branch?: string
  sshKeyPath?: string
}

interface LoggerLike {
  warn?(message: string): void
}

interface WebPeerLike {
  readonly principal?: { readonly kind?: string }
  readonly signal?: { readonly aborted?: boolean }
}

interface WebRouteLike {
  readonly kind: 'exact'
  readonly path: string
  readonly auth: 'required'
  readonly handler: (req: IncomingMessage, res: ServerResponse, peer?: WebPeerLike) => void | Promise<void>
}

interface WebServerLike {
  register(route: WebRouteLike): () => void
}

interface ScopedCtxLike {
  readonly webServer: WebServerLike
  effect(callback: () => () => void): unknown
}

interface PluginCtxLike {
  inject(dependencies: readonly string[], callback: (scoped: ScopedCtxLike) => void): unknown
  readonly get?: (name: string, ...args: unknown[]) => unknown
  readonly fiber?: { readonly entry?: unknown }
  readonly logger?: LoggerLike
}

interface ResolvedConfig {
  readonly repoPath: string
  readonly profileName: string
  readonly dshHome: string
  readonly profileRoot: string
  readonly stateDir: string
  readonly autoOverwrite: boolean
  readonly remoteUrl: string
  readonly branch: string
  readonly sshKeyPath: string
  readonly roots: readonly RootMapping[]
  readonly machineId: string
}

interface CaptureSelection {
  readonly groups?: readonly string[]
  readonly plugins?: readonly string[]
  readonly localPlugins?: readonly string[]
  readonly pluginData?: readonly string[]
}

interface SnapshotSummary {
  readonly snapshotId: string
  readonly mode: SyncManifest['mode']
  readonly createdAt: string
  readonly sourceMachineId: string
  readonly files: number
  readonly groups: readonly string[]
  readonly warnings: readonly PlanIssue[]
}

interface StatusResult {
  readonly ok: true
  readonly engineVersion: string
  readonly repoPath: string
  readonly profileName: string
  readonly dshHome: string
  readonly stateDir: string
  readonly roots: readonly RootMapping[]
  readonly localState: {
    readonly appliedSnapshotId: string | null
    readonly files: number
  }
  readonly snapshot: SnapshotSummary | null
  readonly lockHeld: boolean
  readonly journals: readonly JournalSummary[]
  readonly scope: {
    readonly plugins: readonly string[]
    readonly localPlugins: readonly string[]
    readonly pluginData: readonly string[]
    readonly relatedDataByPlugin: Readonly<Record<string, readonly string[]>>
  }
  readonly repoProblem?: string
}

interface PlanResult {
  readonly ok: boolean
  readonly plan: SyncPlan
  readonly planFile: string
}

function nonEmpty(value: string | undefined): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function normalizeProfileName(value: string): string | undefined {
  if (value.length === 0) return undefined
  if (value === '.' || value === '..') return undefined
  if (value.includes('/') || value.includes('\\')) return undefined
  if (/[<>:"|?*\u0000-\u001f]/.test(value)) return undefined
  if (value.endsWith('.') || value.endsWith(' ')) return undefined
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(value)) return undefined
  return value
}

function failureMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function friendlyGitError(error: unknown, action: 'push' | 'pull' | 'pull-push' | 'force-push'): string {
  const message = failureMessage(error)
  if (error instanceof GitConflictError || /(non-fast-forward|fetch first|\[rejected\]|Updates were rejected|stale info)/i.test(message)) {
    return '远端仓库有新的提交，和本地快照历史冲突。请使用「先拉取再推送」或「强制推送」。'
  }
  if (/SSH key file not found/i.test(message)) return '找不到 SSH 私钥文件，请检查路径。'
  if (/Host key verification failed/i.test(message)) return 'SSH 主机密钥校验失败，请检查 ssh 配置或 known_hosts。'
  if (/(Permission denied|Authentication failed|publickey)/i.test(message)) return 'GitHub 认证失败，请检查 SSH 密钥或 HTTPS 凭据。'
  if (/Could not read from remote repository/i.test(message)) return '连接 GitHub 仓库失败，请检查地址、网络和访问权限。'
  if (/Local snapshot repository has uncommitted changes/i.test(message)) return '本地快照仓库有未提交的改动，请先推送或清理。'
  if (/Remote branch does not exist/i.test(message)) return '远端分支不存在，请检查分支和 GitHub 仓库。'
  if (/Current branch is .* but configured branch/i.test(message)) return '本地当前分支和设置里的分支不一致，请检查分支设置。'
  if (/repoPath is not configured/i.test(message)) return '请先在设置里填写快照仓库目录。'
  if (/(timed out|ETIMEDOUT|killed|SIGTERM)/i.test(message)) return 'Git 操作超时，请检查网络后重试。'
  if (action === 'pull') return '从 GitHub 拉取失败，请检查网络、仓库地址和本地快照仓库。'
  if (action === 'pull-push') return '先拉取再推送失败，请检查网络、仓库地址和本地快照仓库。'
  if (action === 'force-push') return '强制推送失败，请检查网络、仓库地址和本地快照仓库。'
  return '推送到 GitHub 失败，请检查网络、仓库地址和本地快照仓库。'
}

function resolveConfig(raw: PluginConfigInput): ResolvedConfig {
  const home = homedir()
  const expandHomePath = (value: string | undefined): string | undefined => {
    const expanded = nonEmpty(value)
    if (expanded === undefined) return undefined
    if (expanded === '~') return home
    if (expanded.startsWith('~/') || expanded.startsWith('~\\')) return join(home, expanded.slice(2))
    return expanded
  }
  const dshHome = expandHomePath(raw.dshHome) ?? expandHomePath(process.env.DSH_HOME) ?? join(home, '.dsh')
  const requestedProfileName = nonEmpty(raw.profileName) ?? nonEmpty(process.env.DSH_PROFILE) ?? 'desktop'
  const profileName = normalizeProfileName(requestedProfileName)
  if (profileName === undefined) throw new Error(`Invalid profile name: ${requestedProfileName}`)
  const profileRoot = join(dshHome, 'profiles', profileName)
  const agentsHome = expandHomePath(process.env.DSH_AGENTS_HOME) ?? join(home, '.agents')
  const stateDir = expandHomePath(raw.stateDir) ?? join(dshHome, 'state', 'dsh-config-sync')
  return {
    repoPath: expandHomePath(raw.repoPath) ?? '',
    profileName,
    dshHome,
    profileRoot,
    stateDir,
    autoOverwrite: raw.autoOverwrite === true,
    remoteUrl: nonEmpty(raw.remoteUrl) ?? '',
    branch: nonEmpty(raw.branch) ?? 'main',
    sshKeyPath: sanitizeSshKeyPath(nonEmpty(raw.sshKeyPath) ?? ''),
    roots: [
      { id: 'dshHome', path: dshHome, confirmed: true },
      { id: 'profileRoot', path: profileRoot, confirmed: true },
      { id: 'agentsHome', path: agentsHome, confirmed: true },
    ],
    machineId: nonEmpty(process.env.DSH_MACHINE_ID) ?? hostname(),
  }
}

const NORMAL_SKIP_WARNING_CODES = new Set([
  'DENIED_PATH',
  'SYMLINK_SKIPPED',
  'NOT_A_FILE',
  'FILE_TOO_LARGE',
  'DUPLICATE_SOURCE',
  'POSSIBLE_SECRET',
  'GROUP_DISABLED',
])

function reportableWarnings<T extends { readonly code: string }>(warnings: readonly T[] | undefined): T[] {
  return (warnings ?? []).filter((warning) => !NORMAL_SKIP_WARNING_CODES.has(warning.code))
}

function summarizeManifest(manifest: SyncManifest): SnapshotSummary {
  const files = Object.values(manifest.groups).reduce((total, group) => total + group.files.length, 0)
  return {
    snapshotId: manifest.snapshotId,
    mode: manifest.mode,
    createdAt: manifest.createdAt,
    sourceMachineId: manifest.sourceMachineId,
    files,
    groups: Object.keys(manifest.groups),
    warnings: reportableWarnings(manifest.warnings),
  }
}

export class ConfigSyncService {
  constructor(
    private readonly getConfig: () => PluginConfigInput,
    private readonly installer: (profileRoot: string) => Promise<InstallResult> = (profileRoot) => installProfileDependencies({ profileRoot }),
  ) {}

  resolve(): ResolvedConfig {
    return resolveConfig(this.getConfig())
  }

  private requireRepo(config: ResolvedConfig): string {
    if (config.repoPath.length === 0) {
      throw new HttpError(409, 'repoPath is not configured; open Settings and save a snapshot repository directory first')
    }
    return config.repoPath
  }

  async status(): Promise<StatusResult> {
    const config = this.resolve()
    const localState = await readLocalState(config.stateDir)
    let snapshot: SnapshotSummary | null = null
    let repoProblem: string | undefined
    if (config.repoPath.length > 0) {
      try {
        snapshot = summarizeManifest(await readRepoManifest(config.repoPath))
      } catch (error) {
        if (!isErrno(error, 'ENOENT')) repoProblem = failureMessage(error)
      }
    }
    return {
      ok: true,
      engineVersion: ENGINE_VERSION,
      repoPath: config.repoPath,
      profileName: config.profileName,
      dshHome: config.dshHome,
      stateDir: config.stateDir,
      roots: config.roots,
      localState: {
        appliedSnapshotId: localState.appliedSnapshotId,
        files: Object.keys(localState.files).length,
      },
      snapshot,
      lockHeld: await pathExists(lockDirPath(config.stateDir)),
      journals: await listJournalSummaries(config.stateDir, 10),
      scope: await this.scopeDetails(config),
      ...(repoProblem === undefined ? {} : { repoProblem }),
    }
  }

  private async scopeDetails(config: ResolvedConfig): Promise<StatusResult['scope']> {
    let plugins: string[] = []
    let localPlugins: string[] = []
    try {
      const packageJson = JSON.parse(await readFile(join(config.profileRoot, 'package.json'), 'utf8')) as {
        dependencies?: Record<string, unknown>
      }
      const dependencies = packageJson.dependencies
      if (dependencies !== null && typeof dependencies === 'object' && !Array.isArray(dependencies)) {
        plugins = Object.keys(dependencies).sort()
        localPlugins = Object.entries(dependencies)
          .filter(([, value]) => typeof value === 'string' && value.startsWith('link:'))
          .map(([name]) => name)
          .sort()
      }
    } catch {
      // Missing or malformed profile package.json: keep the lists empty.
    }
    let pluginData: string[] = []
    try {
      const entries = await readdir(config.dshHome, { withFileTypes: true })
      pluginData = entries
        .filter((entry) => !entry.isSymbolicLink() && !entry.name.startsWith('.') && (
          entry.isDirectory()
            ? !DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS.includes(entry.name)
            : entry.isFile() && isPluginDataConfigFile(entry.name)
        ))
        .map((entry) => entry.name)
        .sort()
    } catch {
      // Missing DSH home: keep the list empty.
    }
    try {
      const entries = await readdir(join(config.dshHome, 'storages'), { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.isSymbolicLink() && !entry.name.startsWith('.') && (
          entry.isDirectory() || (entry.isFile() && isPluginDataConfigFile(entry.name))
        )) {
          pluginData.push(`storages/${entry.name}`)
        }
      }
      pluginData.sort()
    } catch {
      // Missing storages directory: keep the list unchanged.
    }
    const aliases: Readonly<Record<string, readonly string[]>> = {
      'dsh-knowledge': ['knowledge'],
      'dsh-im': ['integrations'],
      'dsh-purge-community': ['dsh-purge', 'dsh-purge-community'],
      'dsh-context': ['startup-templates'],
      'dsh-desktop-restart': ['desktop-restart'],
    }
    const relatedDataByPlugin: Record<string, readonly string[]> = {}
    for (const plugin of plugins) {
      const shortName = plugin.includes('/') ? plugin.slice(plugin.lastIndexOf('/') + 1) : plugin
      const normalized = shortName.replace(/^dsh-/, '')
      const related = new Set<string>()
      for (const alias of aliases[shortName] ?? []) {
        if (pluginData.includes(alias)) related.add(alias)
      }
      for (const dataDir of pluginData) {
        const lastSegment = dataDir.includes('/') ? dataDir.slice(dataDir.lastIndexOf('/') + 1) : dataDir
        const normalizedDir = lastSegment.replace(/^dsh-/, '')
        if (normalizedDir === normalized || dataDir === shortName || dataDir === normalized || normalizedDir === shortName) {
          related.add(dataDir)
        }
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
    const selectedGroups = selection.groups === undefined
      ? DEFAULT_SYNC_POLICY.enabledGroups
      : [...new Set(selection.groups)]
    if (selectedGroups.length === 0) throw new HttpError(400, 'select at least one sync group')
    const unknown = selectedGroups.find((group) => !allowed.has(group))
    if (unknown !== undefined) throw new HttpError(400, `unknown sync group: ${unknown}`)
    const policy = {
      ...DEFAULT_SYNC_POLICY,
      enabledGroups: selectedGroups,
      ...(selection.plugins === undefined ? {} : { includePlugins: selection.plugins }),
      ...(selection.localPlugins === undefined ? {} : { includeLocalPlugins: selection.localPlugins }),
      ...(selection.pluginData === undefined ? {} : { includePluginData: selection.pluginData }),
    }
    const result = await scanConfig({
      roots: config.roots,
      policy,
      engineVersion: ENGINE_VERSION,
      sourceMachineId: config.machineId,
      snapshotId: id,
    })
    await writeSnapshot(repoPath, result.manifest, result.blobs)
    return {
      ok: true,
      repoPath,
      snapshotId: id,
      files: Object.values(result.manifest.groups).reduce((total, group) => total + group.files.length, 0),
      blobs: result.blobs.size,
      warnings: reportableWarnings(result.warnings),
    }
  }

  async plan(): Promise<PlanResult> {
    const config = this.resolve()
    const repoPath = this.requireRepo(config)
    let snapshot
    try {
      snapshot = await readSnapshot(repoPath)
    } catch (error) {
      if (isErrno(error, 'ENOENT')) {
        throw new HttpError(409, 'snapshot repository has no manifest; capture the current configuration first')
      }
      throw error
    }
    const state = await readLocalState(config.stateDir)
    const plan = await planApply({
      manifest: snapshot.manifest,
      roots: config.roots,
      probe: createFsProbe(),
      state,
      overwrite: config.autoOverwrite,
    })
    const planFile = await writeStoredPlan(config.stateDir, plan)
    return { ok: preflightPlan(plan).ok, plan, planFile }
  }

  async apply(planId: string, selectedIds?: readonly string[]): Promise<ApplyResult & { readonly install?: InstallResult }> {
    const config = this.resolve()
    const repoPath = this.requireRepo(config)
    if (planId.length === 0) throw new Error('planId is required')
    let plan
    try {
      plan = await readStoredPlan(config.stateDir, planId)
    } catch (error) {
      throw new HttpError(409, failureMessage(error))
    }
    let snapshot
    try {
      snapshot = await readSnapshot(repoPath)
    } catch (error) {
      if (isErrno(error, 'ENOENT')) {
        throw new HttpError(409, 'snapshot repository has no manifest; capture the current configuration first')
      }
      throw error
    }
    let scopedPlan = plan
    let scopedManifest = snapshot.manifest
    if (selectedIds !== undefined) {
      if (selectedIds.length === 0) throw new HttpError(400, 'select at least one plan entry')
      const selection = selectPlan(plan, snapshot.manifest, selectedIds)
      if (selection.plan.entries.length === 0) {
        throw new HttpError(400, 'selected plan entries were not found')
      }
      scopedPlan = selection.plan
      scopedManifest = selection.manifest
    }
    const result = await applyPlan({
      plan: scopedPlan,
      manifest: scopedManifest,
      roots: config.roots,
      blobs: snapshot.blobs,
      stateDir: config.stateDir,
    })
    if (!result.ok || snapshot.manifest.mode !== 'config-and-plugins') return result
    const pluginChanged = scopedPlan.entries.some((entry) => (
      (entry.group === 'profile' || entry.group === 'local-plugins')
      && (entry.action === 'create' || entry.action === 'update')
    ))
    if (!pluginChanged) return result
    const install = await this.installer(config.profileRoot)
    return { ...result, install }
  }

  async verify(journalId: string): Promise<VerifyReport> {
    const config = this.resolve()
    return verifyJournalFiles(config.stateDir, journalId, config.roots)
  }

  async rollback(journalId: string, force = false): Promise<RollbackResult> {
    const config = this.resolve()
    return rollbackJournal(config.stateDir, journalId, { force })
  }

  async journals(): Promise<readonly JournalSummary[]> {
    return listJournalSummaries(this.resolve().stateDir, 30)
  }

  async gitStatus(): Promise<unknown> {
    const config = this.resolve()
    return getGitSyncStatus({
      repoPath: config.repoPath,
      remoteUrl: config.remoteUrl,
      branch: config.branch,
      sshKeyPath: config.sshKeyPath,
    })
  }

  async gitPush(): Promise<unknown> {
    const config = this.resolve()
    try {
      return await pushSnapshotToGit({
        repoPath: config.repoPath,
        remoteUrl: config.remoteUrl,
        branch: config.branch,
        sshKeyPath: config.sshKeyPath,
      })
    } catch (error) {
      if (error instanceof GitConflictError) {
        throw new HttpError(409, friendlyGitError(error, 'push'), 'GIT_CONFLICT')
      }
      throw new HttpError(409, friendlyGitError(error, 'push'))
    }
  }

  async gitPull(): Promise<unknown> {
    const config = this.resolve()
    try {
      return await pullSnapshotFromGit({
        repoPath: config.repoPath,
        remoteUrl: config.remoteUrl,
        branch: config.branch,
        sshKeyPath: config.sshKeyPath,
      })
    } catch (error) {
      throw new HttpError(409, friendlyGitError(error, 'pull'))
    }
  }

  async gitPullThenPush(): Promise<unknown> {
    const config = this.resolve()
    try {
      return await pullThenPushSnapshot({
        repoPath: config.repoPath,
        remoteUrl: config.remoteUrl,
        branch: config.branch,
        sshKeyPath: config.sshKeyPath,
      })
    } catch (error) {
      throw new HttpError(409, friendlyGitError(error, 'pull-push'))
    }
  }

  async gitPullMerge(): Promise<unknown> {
    const config = this.resolve()
    try {
      return await preparePullThenPushSnapshot({
        repoPath: config.repoPath,
        remoteUrl: config.remoteUrl,
        branch: config.branch,
        sshKeyPath: config.sshKeyPath,
      })
    } catch (error) {
      throw new HttpError(409, friendlyGitError(error, 'pull-push'))
    }
  }

  async gitForcePush(): Promise<unknown> {
    const config = this.resolve()
    try {
      return await forcePushSnapshot({
        repoPath: config.repoPath,
        remoteUrl: config.remoteUrl,
        branch: config.branch,
        sshKeyPath: config.sshKeyPath,
      })
    } catch (error) {
      throw new HttpError(409, friendlyGitError(error, 'force-push'))
    }
  }
}

function originAllowed(req: IncomingMessage): boolean {
  const host = String(req.headers.host ?? '').toLowerCase()
  const hostLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)
  const site = String(req.headers['sec-fetch-site'] ?? '').toLowerCase()
  if (site === 'cross-site' || site === 'same-site') return false
  const origin = req.headers.origin
  if (origin === undefined || origin === '') return true
  if (origin === 'null') return hostLocal
  if (/^app:/i.test(String(origin))) return hostLocal
  try {
    return new URL(String(origin)).host.toLowerCase() === host
  } catch {
    return false
  }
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
  constructor(readonly status: number, message: string, readonly code?: string) {
    super(message)
    this.name = 'HttpError'
  }
}

function readJsonBody(req: IncomingMessage, limit = 64 * 1024): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const declared = req.headers['content-length']
    if (typeof declared === 'string') {
      const declaredBytes = Number(declared)
      if (Number.isFinite(declaredBytes) && declaredBytes > limit) {
        req.resume()
        reject(new HttpError(413, 'request body too large'))
        return
      }
    }

    const chunks: Buffer[] = []
    let total = 0
    let settled = false

    const cleanup = (): void => {
      req.off('data', onData)
      req.off('end', onEnd)
      req.off('error', onError)
      req.off('close', onClose)
    }
    const settle = (action: () => void): void => {
      if (settled) return
      settled = true
      cleanup()
      action()
    }
    const onData = (chunk: Buffer | string): void => {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      total += buffer.byteLength
      if (total > limit) {
        chunks.length = 0
        settle(() => {
          req.resume()
          reject(new HttpError(413, 'request body too large'))
        })
        return
      }
      chunks.push(buffer)
    }
    const onEnd = (): void => settle(() => {
      if (total === 0) {
        resolve({})
        return
      }
      let value: unknown
      try {
        value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      } catch {
        reject(new HttpError(400, 'request body is not valid JSON'))
        return
      }
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        reject(new HttpError(400, 'request body must be a JSON object'))
        return
      }
      resolve(value as Record<string, unknown>)
    })
    const onError = (error: Error): void => settle(() => {
      reject(new HttpError(400, failureMessage(error)))
    })
    const onClose = (): void => {
      if (!settled) settle(() => reject(new HttpError(400, 'request body ended early')))
    }

    req.on('data', onData)
    req.on('end', onEnd)
    req.on('error', onError)
    req.on('close', onClose)
  })
}

function requireString(body: Record<string, unknown>, key: string): string {
  const value = body[key]
  if (typeof value !== 'string' || value.length === 0) throw new HttpError(400, `${key} is required`)
  return value
}

function optionalStringArray(body: Record<string, unknown>, key: string): string[] | undefined {
  const value = body[key]
  if (value === undefined) return undefined
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new HttpError(400, `${key} must be an array of strings`)
  }
  return value as string[]
}

function requireIdentifier(body: Record<string, unknown>, key: string): string {
  const value = requireString(body, key)
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value)) throw new HttpError(400, `${key} is invalid`)
  return value
}

function guardedHandler(
  handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>,
): (req: IncomingMessage, res: ServerResponse, peer?: WebPeerLike) => Promise<void> {
  return async (req, res, admittedPeer) => {
    if (!originAllowed(req)) {
      sendJson(res, 403, { ok: false, error: 'cross-origin request rejected' })
      return
    }
    if (admittedPeer?.principal?.kind !== 'owner' || admittedPeer.signal?.aborted) {
      sendJson(res, 403, { ok: false, error: 'owner authentication required' })
      return
    }
    try {
      await handler(req, res)
    } catch (error) {
      if (res.headersSent || res.writableEnded) return
      sendJson(res, error instanceof HttpError ? error.status : 500, {
        ok: false,
        error: failureMessage(error),
        ...(error instanceof HttpError && error.code !== undefined ? { code: error.code } : {}),
      })
    }
  }
}

async function savePluginSettings(ctx: PluginCtxLike, patch: Record<string, unknown>): Promise<void> {
  const entry = ctx.fiber?.entry
  const editor = ctx.get?.('configEditor') as {
    edit?: (target: unknown, change: (current: Record<string, unknown>) => Record<string, unknown>) => Promise<void>
  } | undefined
  if (entry === undefined || editor?.edit === undefined) {
    throw new Error('configEditor is unavailable in this profile')
  }
  await editor.edit(entry, (current) => ({ ...current, ...patch }))
}

function methodNotAllowed(res: ServerResponse, allow: string): void {
  res.setHeader('allow', allow)
  sendJson(res, 405, { ok: false, error: 'method not allowed' })
}

export function createConfigSyncRoutes(
  ctx: PluginCtxLike,
  service: ConfigSyncService,
  configState: MutablePluginConfig,
): WebRouteLike[] {
  const route = (
    path: string,
    methods: Record<string, (req: IncomingMessage, res: ServerResponse) => void | Promise<void>>,
  ): WebRouteLike => ({
    kind: 'exact',
    path,
    auth: 'required',
    handler: guardedHandler(async (req, res) => {
      const method = req.method ?? 'GET'
      const handler = Object.prototype.hasOwnProperty.call(methods, method) ? methods[method] : undefined
      if (handler === undefined) {
        methodNotAllowed(res, Object.keys(methods).join(', '))
        return
      }
      await handler(req, res)
    }),
  })

  return [
    route('/dsh-config-sync/status', {
      GET: async (_req, res) => sendJson(res, 200, await service.status()),
    }),
    route('/dsh-config-sync/capture', {
      POST: async (req, res) => {
        const body = await readJsonBody(req)
        if (body.snapshotId !== undefined && typeof body.snapshotId !== 'string') {
          throw new HttpError(400, 'snapshotId must be a string')
        }
        const snapshotId = body.snapshotId
        sendJson(res, 200, await service.capture(snapshotId, {
          groups: optionalStringArray(body, 'groups'),
          plugins: optionalStringArray(body, 'plugins'),
          localPlugins: optionalStringArray(body, 'localPlugins'),
          pluginData: optionalStringArray(body, 'pluginData'),
        }))
      },
    }),
    route('/dsh-config-sync/plan', {
      POST: async (_req, res) => sendJson(res, 200, await service.plan()),
    }),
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
        sendJson(res, 200, await service.rollback(
          requireIdentifier(body, 'journalId'),
          body.force === true,
        ))
      },
    }),
    route('/dsh-config-sync/journals', {
      GET: async (_req, res) => sendJson(res, 200, { ok: true, journals: await service.journals() }),
    }),
    route('/dsh-config-sync/git/status', {
      GET: async (_req, res) => sendJson(res, 200, await service.gitStatus()),
    }),
    route('/dsh-config-sync/git/push', {
      POST: async (_req, res) => sendJson(res, 200, await service.gitPush()),
    }),
    route('/dsh-config-sync/git/pull', {
      POST: async (_req, res) => sendJson(res, 200, await service.gitPull()),
    }),
    route('/dsh-config-sync/git/pull-push', {
      POST: async (_req, res) => sendJson(res, 200, await service.gitPullThenPush()),
    }),
    route('/dsh-config-sync/git/pull-merge', {
      POST: async (_req, res) => sendJson(res, 200, await service.gitPullMerge()),
    }),
    route('/dsh-config-sync/git/force-push', {
      POST: async (_req, res) => sendJson(res, 200, await service.gitForcePush()),
    }),
    route('/dsh-config-sync/settings', {
      GET: async (_req, res) => {
        const config = service.resolve()
        sendJson(res, 200, {
          ok: true,
          settings: {
            repoPath: config.repoPath,
            profileName: config.profileName,
            dshHome: config.dshHome,
            stateDir: config.stateDir,
            autoOverwrite: config.autoOverwrite,
            remoteUrl: config.remoteUrl,
            branch: config.branch,
            sshKeyPath: config.sshKeyPath,
          },
        })
      },
      POST: async (req, res) => {
        const body = await readJsonBody(req)
        const patch: Record<string, unknown> = {}
        for (const key of ['repoPath', 'profileName', 'dshHome', 'stateDir', 'remoteUrl', 'branch', 'sshKeyPath'] as const) {
          if (key in body) {
            if (typeof body[key] !== 'string') throw new HttpError(400, `${key} must be a string`)
            const value = body[key]
            if (key === 'profileName' && nonEmpty(value) !== undefined) {
              const normalized = normalizeProfileName(value)
              if (normalized === undefined) throw new HttpError(400, 'profileName is invalid')
              patch[key] = normalized
            } else if (key === 'remoteUrl' && nonEmpty(value) !== undefined) {
              try {
                patch[key] = normalizeGitRemoteUrl(value)
              } catch (error) {
                throw new HttpError(400, failureMessage(error))
              }
            } else if (key === 'branch' && nonEmpty(value) !== undefined) {
              try {
                patch[key] = validateGitBranch(value.trim())
              } catch (error) {
                throw new HttpError(400, failureMessage(error))
              }
            } else if (key === 'sshKeyPath') {
              if (/[\r\n]/.test(value)) throw new HttpError(400, 'sshKeyPath contains invalid characters')
              patch.sshKeyPath = sanitizeSshKeyPath(value)
            } else {
              patch[key] = value
            }
          }
        }
        if ('autoOverwrite' in body) {
          if (typeof body.autoOverwrite !== 'boolean') {
            throw new HttpError(400, 'autoOverwrite must be a boolean')
          }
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
        const routes = createConfigSyncRoutes(ctx, service, configState)
        for (const route of routes) {
          scoped.effect(() => scoped.webServer.register(route))
        }
      } catch (error) {
        ctx.logger?.warn?.(`[dsh-config-sync] failed to register routes: ${failureMessage(error)}`)
      }
    })
  } catch (error) {
    ctx.logger?.warn?.(`[dsh-config-sync] failed to activate: ${failureMessage(error)}`)
  }
}
