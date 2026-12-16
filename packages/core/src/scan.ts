import { lstat, readdir, readFile } from 'node:fs/promises'
import type { Dirent, Stats } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { IO_CONCURRENCY, mapLimit } from './async.ts'
import { PathSafety } from './fs-safety.ts'
import { isErrno, sha256 } from './hash.ts'
import { createFileEntry, createManifest } from './manifest.ts'
import { RootResolver } from './path-mapper.ts'
import { targetKey } from './ids.ts'
import { DEFAULT_DENY_FILE_PATTERNS, DEFAULT_DENY_PATH_SEGMENTS, DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS, isPluginDataConfigFile, type ConfigSource, type SyncPolicy } from './policy.ts'
import { looksLikeSecretConfig } from './secret.ts'
import type { FileEntry, PlanIssue, RootMapping, SyncManifest } from './types.ts'

export interface ScanOptions {
  readonly roots: readonly RootMapping[]; readonly policy: SyncPolicy; readonly engineVersion: string
  readonly sourceMachineId: string; readonly snapshotId: string; readonly createdAt?: string
}
export interface ScanResult { readonly manifest: SyncManifest; readonly blobs: ReadonlyMap<string, Uint8Array>; readonly warnings: readonly PlanIssue[] }
interface Candidate { readonly source: ConfigSource; readonly relativePath: string; readonly absolutePath: string }
interface WalkTask { readonly source: ConfigSource; readonly absolutePath: string; readonly prefix: string }
interface DependencyInspection {
  readonly name: string; readonly remove: boolean; readonly changed: boolean
  readonly warning?: PlanIssue; readonly linkedPath?: string; readonly portable?: string
}

const compareStrings = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)
const issue = (code: string, target: string, message: string): PlanIssue => ({ code, target, message })

function createDenyChecker(policy: SyncPolicy): (relativePath: string) => string | undefined {
  const segments = new Set((policy.denyPathSegments ?? DEFAULT_DENY_PATH_SEGMENTS).map((item) => item.toLowerCase()))
  const patterns = policy.denyFilePatterns ?? DEFAULT_DENY_FILE_PATTERNS
  return (relativePath) => {
    const parts = relativePath.split('/')
    for (const segment of parts) if (segments.has(segment.toLowerCase())) return `segment "${segment}" is on the denylist`
    const fileName = parts[parts.length - 1] ?? ''
    for (const pattern of patterns) if (pattern.test(fileName)) return `file "${fileName}" is on the denylist`
    return undefined
  }
}

export async function scanConfig(options: ScanOptions): Promise<ScanResult> {
  const { policy } = options
  const resolver = new RootResolver(options.roots)
  const safety = new PathSafety()
  const deny = createDenyChecker(policy)
  const warnings: PlanIssue[] = []
  const candidates: Candidate[] = []
  const directoryTasks: WalkTask[] = []
  const enabledGroups = [...new Set(policy.enabledGroups)]
  const filesByGroup = new Map<string, FileEntry[]>(enabledGroups.map((group) => [group, []]))
  const maxFileBytes = policy.maxFileBytes

  if (policy.mode !== 'config-only' && policy.mode !== 'config-and-plugins') {
    warnings.push(issue('UNSUPPORTED_MODE', 'manifest', `Mode "${policy.mode}" is scanned for inspection, but only config-only and config-and-plugins manifests can be applied.`))
  }
  const warn = (source: Pick<ConfigSource, 'group' | 'rootId'>, relativePath: string, code: string, message: string): void => {
    warnings.push(issue(code, `${source.group}|${source.rootId}|${relativePath}`, message))
  }

  const contentOverrides = new Map<string, Uint8Array>()
  const linkedPlugins: Array<{ name: string; path: string }> = []
  const localPluginsEnabled = policy.captureLinkedPlugins !== false && enabledGroups.includes('local-plugins')

  if (localPluginsEnabled || policy.includePlugins !== undefined || policy.includeLocalPlugins !== undefined) {
    const resolved = resolver.resolve('profileRoot', 'package.json')
    if (resolved.ok) {
      try {
        const packageJson = JSON.parse(await readFile(resolved.absolutePath, 'utf8')) as {
          dependencies?: Record<string, unknown>; dsh?: { profile?: { bundles?: unknown } }
        }
        const dependencies = packageJson.dependencies
        if (dependencies !== null && typeof dependencies === 'object' && !Array.isArray(dependencies)) {
          const originalNames = new Set(Object.keys(dependencies))
          const includePlugins = policy.includePlugins === undefined ? undefined : new Set(policy.includePlugins)
          const includeLocal = policy.includeLocalPlugins === undefined ? undefined : new Set(policy.includeLocalPlugins)
          let changed = false
          const inspected = await mapLimit(Object.entries(dependencies), IO_CONCURRENCY, async ([name, spec]): Promise<DependencyInspection> => {
            const invalid = (message: string): DependencyInspection => ({
              name, remove: false, changed: false,
              warning: issue('LINKED_PLUGIN_INVALID', `local-plugins|dshHome|local-plugin-sources/${name}`, message),
            })
            if (includePlugins !== undefined && !includePlugins.has(name)) return { name, remove: true, changed: true }
            if (typeof spec !== 'string' || !spec.startsWith('link:')) return { name, remove: false, changed: false }
            if (!localPluginsEnabled || (includeLocal !== undefined && !includeLocal.has(name))) return { name, remove: true, changed: true }
            const target = spec.slice('link:'.length).trim()
            if (target.length === 0) return { name, remove: false, changed: false }
            const pluginPath = resolve(dirname(resolved.absolutePath), target)
            let info: Stats
            try {
              info = await lstat(pluginPath)
            } catch (error) {
              if (!isErrno(error, 'ENOENT')) throw error
              return {
                name, remove: false, changed: false,
                warning: issue('LINKED_PLUGIN_MISSING', `local-plugins|dshHome|local-plugin-sources/${name}`, `Linked plugin source does not exist: ${pluginPath}`),
              }
            }
            if (info.isSymbolicLink() || !info.isDirectory()) return invalid(`Linked plugin source is not a regular directory: ${pluginPath}`)
            try {
              const pluginPackage = JSON.parse(await readFile(join(pluginPath, 'package.json'), 'utf8')) as { name?: unknown }
              if (pluginPackage.name !== name) return invalid(`Linked plugin package name does not match dependency "${name}": ${pluginPath}`)
            } catch (error) {
              if (error instanceof SyntaxError || isErrno(error, 'ENOENT')) return invalid(`Linked plugin source has no valid package.json: ${pluginPath}`)
              throw error
            }
            const portable = `link:../../local-plugin-sources/${name}`
            return { name, remove: false, changed: spec !== portable, linkedPath: pluginPath, portable }
          })
          for (const item of inspected) {
            if (item.remove) { delete dependencies[item.name]; changed = true }
            else if (item.linkedPath !== undefined) {
              dependencies[item.name] = item.portable!
              linkedPlugins.push({ name: item.name, path: item.linkedPath })
            }
            if (item.changed) changed = true
            if (item.warning !== undefined) warnings.push(item.warning)
          }
          const profile = packageJson.dsh?.profile
          if (profile !== undefined && Array.isArray(profile.bundles)) {
            const finalNames = new Set(Object.keys(dependencies))
            const filtered = profile.bundles.filter((bundle) => typeof bundle !== 'string' || !originalNames.has(bundle) || finalNames.has(bundle))
            if (filtered.length !== profile.bundles.length) { profile.bundles = filtered; changed = true }
          }
          if (changed) contentOverrides.set(resolved.absolutePath, Buffer.from(`${JSON.stringify(packageJson, null, 2)}\n`, 'utf8'))
        }
      } catch (error) {
        if (!isErrno(error, 'ENOENT')) {
          warnings.push(issue('PACKAGE_JSON_INVALID', 'local-plugins|dshHome|local-plugin-sources', `Cannot inspect profile package.json for linked plugins: ${error instanceof Error ? error.message : String(error)}`))
        }
      }
    }
  }

  const walkDirectories = async (initial: readonly WalkTask[]): Promise<void> => {
    let frontier = [...initial]
    while (frontier.length > 0) {
      const next: WalkTask[] = []
      await mapLimit(frontier, IO_CONCURRENCY, async (task) => {
        let entries: Dirent[]
        try {
          entries = await readdir(task.absolutePath, { withFileTypes: true })
        } catch (error) {
          if (isErrno(error, 'ENOENT')) {
            if (!task.source.optional) warn(task.source, task.prefix, 'SOURCE_MISSING', 'Directory does not exist.')
            return
          }
          throw error
        }
        entries.sort((a, b) => compareStrings(a.name, b.name))
        for (const entry of entries) {
          if (entry.name.includes('\\')) {
            warn(task.source, `${task.prefix}/${entry.name}`, 'INVALID_PATH', 'Backslashes are not allowed in scanned file names.')
            continue
          }
          const relativePath = `${task.prefix}/${entry.name}`
          const denied = deny(relativePath)
          if (denied !== undefined) { warn(task.source, relativePath, 'DENIED_PATH', denied); continue }
          const absolutePath = join(task.absolutePath, entry.name)
          if (entry.isSymbolicLink()) { warn(task.source, relativePath, 'SYMLINK_SKIPPED', 'Symbolic links are not followed.'); continue }
          if (entry.isDirectory()) next.push({ source: task.source, absolutePath, prefix: relativePath })
          else if (entry.isFile()) candidates.push({ source: task.source, relativePath, absolutePath })
        }
      })
      frontier = next
    }
  }

  for (const source of policy.sources) {
    if (!enabledGroups.includes(source.group)) continue
    const resolved = resolver.resolve(source.rootId, source.relativePath)
    if (!resolved.ok) { warnings.push(issue(resolved.code, `${source.group}|${source.rootId}|${resolved.relativePath}`, resolved.message)); continue }
    let info: Stats
    try {
      info = await lstat(resolved.absolutePath)
    } catch (error) {
      if (!isErrno(error, 'ENOENT')) throw error
      if (!source.optional) warnings.push(issue('SOURCE_MISSING', `${source.group}|${source.rootId}|${resolved.relativePath}`, 'Configured source does not exist.'))
      continue
    }
    const root = resolver.getRoot(source.rootId)
    if (root !== undefined) {
      try {
        await safety.assertParent(root.path, resolved.absolutePath)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        warnings.push(issue(message.startsWith('SYMLINK_ESCAPE:') ? 'SYMLINK_ESCAPE' : 'PATH_ESCAPE', `${source.group}|${source.rootId}|${resolved.relativePath}`, message))
        continue
      }
    }
    if (source.kind === 'file') { candidates.push({ source, relativePath: resolved.relativePath, absolutePath: resolved.absolutePath }); continue }
    if (info.isSymbolicLink()) { warnings.push(issue('SYMLINK_SKIPPED', `${source.group}|${source.rootId}|${resolved.relativePath}`, 'Directory source is a symbolic link and is not followed.')); continue }
    if (!info.isDirectory()) { warnings.push(issue('NOT_A_DIRECTORY', `${source.group}|${source.rootId}|${resolved.relativePath}`, 'Directory source is not a directory.')); continue }
    directoryTasks.push({ source, absolutePath: resolved.absolutePath, prefix: resolved.relativePath })
  }

  if (enabledGroups.includes('local-plugins')) {
    for (const plugin of linkedPlugins) {
      directoryTasks.push({
        source: { group: 'local-plugins', rootId: 'dshHome', relativePath: `local-plugin-sources/${plugin.name}`, kind: 'directory', optional: true },
        absolutePath: plugin.path, prefix: `local-plugin-sources/${plugin.name}`,
      })
    }
  }

  if (policy.capturePluginData !== false && enabledGroups.includes('plugin-data')) {
    const homeRoot = resolver.getRoot('dshHome')
    if (homeRoot !== undefined && homeRoot.confirmed && homeRoot.path.trim().length > 0) {
      const homeAbs = resolve(homeRoot.path)
      try {
        const include = policy.includePluginData === undefined ? undefined : new Set(policy.includePluginData)
        const [homeEntries, storageEntries] = await Promise.all([
          readdir(homeAbs, { withFileTypes: true }),
          readdir(join(homeAbs, 'storages'), { withFileTypes: true }).catch((error: unknown) => {
            if (isErrno(error, 'ENOENT')) return [] as Dirent[]
            throw error
          }),
        ])
        for (const [baseAbs, prefix, entries] of [[homeAbs, '', homeEntries], [join(homeAbs, 'storages'), 'storages/', storageEntries]] as const) {
          for (const entry of [...entries].sort((a, b) => compareStrings(a.name, b.name))) {
            if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue
            const isDirectory = entry.isDirectory()
            const isLooseConfig = entry.isFile() && isPluginDataConfigFile(entry.name)
            if (!isDirectory && !isLooseConfig) continue
            const relativePath = `${prefix}${entry.name}`
            if (isDirectory && prefix === '' && DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS.includes(entry.name)) continue
            if (policy.denyPathSegments?.some((segment) => relativePath.split('/').includes(segment)) === true) continue
            if (include !== undefined && !include.has(relativePath)) continue
            const targetAbs = join(baseAbs, entry.name)
            try {
              await safety.assertParent(homeAbs, targetAbs)
            } catch (error) {
              warnings.push(issue('SYMLINK_ESCAPE', `plugin-data|dshHome|${relativePath}`, error instanceof Error ? error.message : String(error)))
              continue
            }
            const source: ConfigSource = { group: 'plugin-data', rootId: 'dshHome', relativePath, kind: isLooseConfig ? 'file' : 'directory', optional: true }
            if (isLooseConfig) candidates.push({ source, relativePath, absolutePath: targetAbs })
            else directoryTasks.push({ source, absolutePath: targetAbs, prefix: relativePath })
          }
        }
      } catch (error) {
        if (!isErrno(error, 'ENOENT')) {
          warnings.push(issue('PLUGIN_DATA_SCAN_FAILED', 'plugin-data|dshHome|', `Cannot enumerate DSH home plugin data: ${error instanceof Error ? error.message : String(error)}`))
        }
      }
    }
  }

  await walkDirectories(directoryTasks)

  const seenTargets = new Set<string>()
  const uniqueCandidates: Array<Candidate | null> = candidates.map((candidate) => {
    const key = targetKey(candidate.source.rootId, candidate.relativePath)
    if (seenTargets.has(key)) {
      warn(candidate.source, candidate.relativePath, 'DUPLICATE_SOURCE', 'Another source already produced this target path.')
      return null
    }
    seenTargets.add(key)
    return candidate
  })

  const addFile = async (candidate: Candidate): Promise<{ entry?: FileEntry; bytes?: Uint8Array; issues: PlanIssue[] }> => {
    const issues: PlanIssue[] = []
    const localWarn = (code: string, message: string): void => {
      issues.push(issue(code, `${candidate.source.group}|${candidate.source.rootId}|${candidate.relativePath}`, message))
    }
    const denied = deny(candidate.relativePath)
    if (denied !== undefined) { localWarn('DENIED_PATH', denied); return { issues } }
    let info: Stats
    try {
      info = await lstat(candidate.absolutePath)
    } catch (error) {
      if (isErrno(error, 'ENOENT')) {
        if (!candidate.source.optional) localWarn('SOURCE_MISSING', 'Source disappeared during scan.')
        return { issues }
      }
      throw error
    }
    if (info.isSymbolicLink()) { localWarn('SYMLINK_SKIPPED', 'Symbolic links are not followed.'); return { issues } }
    if (!info.isFile()) { localWarn('NOT_A_FILE', 'Source is not a regular file.'); return { issues } }
    if (maxFileBytes !== undefined && info.size > maxFileBytes) {
      localWarn('FILE_TOO_LARGE', `File size ${info.size} exceeds limit ${maxFileBytes}.`)
      return { issues }
    }
    const bytes = contentOverrides.get(candidate.absolutePath) ?? await readFile(candidate.absolutePath)
    if (policy.scanContentForSecrets !== false && looksLikeSecretConfig(candidate.relativePath, bytes)) {
      localWarn('POSSIBLE_SECRET', 'Structured config appears to contain a literal credential; skipped.')
      return { issues }
    }
    if (maxFileBytes !== undefined && bytes.byteLength > maxFileBytes) {
      localWarn('FILE_TOO_LARGE', `File size ${bytes.byteLength} exceeds limit ${maxFileBytes}.`)
      return { issues }
    }
    if (!filesByGroup.has(candidate.source.group)) { localWarn('GROUP_DISABLED', `Group "${candidate.source.group}" is not enabled.`); return { issues } }
    try {
      const entry = createFileEntry({
        group: candidate.source.group, rootId: candidate.source.rootId, relativePath: candidate.relativePath,
        hash: sha256(bytes), size: bytes.byteLength,
      })
      return { entry, bytes, issues }
    } catch (error) {
      localWarn('INVALID_PATH', error instanceof Error ? error.message : String(error))
      return { issues }
    }
  }

  const blobs = new Map<string, Uint8Array>()
  const results = await mapLimit(uniqueCandidates, IO_CONCURRENCY, (candidate) => (candidate === null ? Promise.resolve(undefined) : addFile(candidate)))
  for (const result of results) {
    if (result === undefined) continue
    warnings.push(...result.issues)
    if (result.entry !== undefined && result.bytes !== undefined) {
      filesByGroup.get(result.entry.group)!.push(result.entry)
      blobs.set(result.entry.hash, result.bytes)
    }
  }
  warnings.sort((a, b) => compareStrings(a.target, b.target) || compareStrings(a.code, b.code) || compareStrings(a.message, b.message))
  const groups: Record<string, { enabled: boolean; files: FileEntry[] }> = {}
  for (const group of enabledGroups) groups[group] = { enabled: true, files: filesByGroup.get(group) ?? [] }
  const manifest = createManifest({
    engineVersion: options.engineVersion, sourceMachineId: options.sourceMachineId, snapshotId: options.snapshotId,
    createdAt: options.createdAt ?? new Date().toISOString(), mode: policy.mode, groups, warnings,
  })
  return { manifest, blobs, warnings }
}
