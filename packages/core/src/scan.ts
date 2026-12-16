import { lstat, readdir, readFile } from 'node:fs/promises'
import type { Dirent, Stats } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { isErrno, sha256 } from './hash.ts'
import { createFileEntry, createManifest } from './manifest.ts'
import { RootResolver } from './path-mapper.ts'
import { assertParentWithinRoot } from './fs-safety.ts'
import { targetKey } from './ids.ts'
import {
  DEFAULT_DENY_FILE_PATTERNS,
  DEFAULT_DENY_PATH_SEGMENTS,
  DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS,
  isPluginDataConfigFile,
  type ConfigSource,
  type SyncPolicy,
} from './policy.ts'
import { looksLikeSecretConfig } from './secret.ts'
import type {
  FileEntry,
  PlanIssue,
  RootMapping,
  SyncManifest,
} from './types.ts'

export interface ScanOptions {
  readonly roots: readonly RootMapping[]
  readonly policy: SyncPolicy
  readonly engineVersion: string
  readonly sourceMachineId: string
  readonly snapshotId: string
  readonly createdAt?: string
}

export interface ScanResult {
  readonly manifest: SyncManifest
  readonly blobs: ReadonlyMap<string, Uint8Array>
  readonly warnings: readonly PlanIssue[]
}

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

function isDeniedPath(
  relativePath: string,
  policy: SyncPolicy,
): string | undefined {
  const segments = relativePath.split('/')
  const deniedSegments = (policy.denyPathSegments ?? DEFAULT_DENY_PATH_SEGMENTS)
    .map((segment) => segment.toLowerCase())
  for (const segment of segments) {
    if (deniedSegments.includes(segment.toLowerCase())) {
      return `segment "${segment}" is on the denylist`
    }
  }
  const fileName = segments[segments.length - 1] ?? ''
  const patterns = policy.denyFilePatterns ?? DEFAULT_DENY_FILE_PATTERNS
  for (const pattern of patterns) {
    if (pattern.test(fileName)) return `file "${fileName}" is on the denylist`
  }
  return undefined
}

function issue(code: string, target: string, message: string): PlanIssue {
  return { code, target, message }
}

export async function scanConfig(options: ScanOptions): Promise<ScanResult> {
  const { policy } = options
  const resolver = new RootResolver(options.roots)
  const warnings: PlanIssue[] = []
  const blobs = new Map<string, Uint8Array>()
  const filesByGroup = new Map<string, FileEntry[]>()
  const seenTargets = new Set<string>()
  const maxFileBytes = policy.maxFileBytes

  const enabledGroups = [...new Set(policy.enabledGroups)]
  for (const group of enabledGroups) filesByGroup.set(group, [])

  if (policy.mode !== 'config-only' && policy.mode !== 'config-and-plugins') {
    warnings.push(issue(
      'UNSUPPORTED_MODE',
      'manifest',
      `Mode "${policy.mode}" is scanned for inspection, but only config-only and config-and-plugins manifests can be applied.`,
    ))
  }

  const contentOverrides = new Map<string, Uint8Array>()
  const linkedPlugins: Array<{ name: string; path: string }> = []

  const localPluginsEnabled = policy.captureLinkedPlugins !== false && enabledGroups.includes('local-plugins')
  if (localPluginsEnabled || policy.includePlugins !== undefined || policy.includeLocalPlugins !== undefined) {
    const packageResolved = resolver.resolve('profileRoot', 'package.json')
    if (packageResolved.ok) {
      try {
        const packageJson = JSON.parse(await readFile(packageResolved.absolutePath, 'utf8')) as {
          dependencies?: Record<string, unknown>
          dsh?: {
            profile?: {
              bundles?: unknown
            }
          }
        }
        const dependencies = packageJson.dependencies
        if (dependencies !== null && typeof dependencies === 'object' && !Array.isArray(dependencies)) {
          const originalNames = new Set(Object.keys(dependencies))
          const includePlugins = policy.includePlugins === undefined ? undefined : new Set(policy.includePlugins)
          const includeLocal = policy.includeLocalPlugins === undefined ? undefined : new Set(policy.includeLocalPlugins)
          let changed = false
          for (const [name, spec] of Object.entries(dependencies)) {
            if (includePlugins !== undefined && !includePlugins.has(name)) {
              delete dependencies[name]
              changed = true
              continue
            }
            if (typeof spec !== 'string' || !spec.startsWith('link:')) continue
            if (!localPluginsEnabled || (includeLocal !== undefined && !includeLocal.has(name))) {
              delete dependencies[name]
              changed = true
              continue
            }
            const target = spec.slice('link:'.length).trim()
            if (target.length === 0) continue
            const pluginPath = resolve(dirname(packageResolved.absolutePath), target)
            let info: Stats
            try {
              info = await lstat(pluginPath)
            } catch (error) {
              if (isErrno(error, 'ENOENT')) {
                warnings.push(issue(
                  'LINKED_PLUGIN_MISSING',
                  `local-plugins|dshHome|local-plugin-sources/${name}`,
                  `Linked plugin source does not exist: ${pluginPath}`,
                ))
                continue
              }
              throw error
            }
            if (info.isSymbolicLink() || !info.isDirectory()) {
              warnings.push(issue(
                'LINKED_PLUGIN_INVALID',
                `local-plugins|dshHome|local-plugin-sources/${name}`,
                `Linked plugin source is not a regular directory: ${pluginPath}`,
              ))
              continue
            }
            linkedPlugins.push({ name, path: pluginPath })
            const portable = `link:../../local-plugin-sources/${name}`
            if (spec !== portable) {
              dependencies[name] = portable
              changed = true
            }
          }
          const profile = packageJson.dsh?.profile
          if (profile !== undefined && Array.isArray(profile.bundles)) {
            const finalNames = new Set(Object.keys(dependencies))
            const filtered = profile.bundles.filter((bundle) => (
              typeof bundle !== 'string' || !originalNames.has(bundle) || finalNames.has(bundle)
            ))
            if (filtered.length !== profile.bundles.length) {
              profile.bundles = filtered
              changed = true
            }
          }
          if (changed) {
            contentOverrides.set(
              packageResolved.absolutePath,
              Buffer.from(`${JSON.stringify(packageJson, null, 2)}\n`, 'utf8'),
            )
          }
        }
      } catch (error) {
        if (!isErrno(error, 'ENOENT')) {
          warnings.push(issue(
            'PACKAGE_JSON_INVALID',
            'local-plugins|dshHome|local-plugin-sources',
            `Cannot inspect profile package.json for linked plugins: ${error instanceof Error ? error.message : String(error)}`,
          ))
        }
      }
    }
  }

  const warn = (source: ConfigSource, relativePath: string, code: string, message: string): void => {
    warnings.push(issue(code, `${source.group}|${source.rootId}|${relativePath}`, message))
  }

  const addFile = async (
    source: ConfigSource,
    relativePath: string,
    absolutePath: string,
  ): Promise<void> => {
    const denied = isDeniedPath(relativePath, policy)
    if (denied !== undefined) {
      warn(source, relativePath, 'DENIED_PATH', denied)
      return
    }

    let info: Stats
    try {
      info = await lstat(absolutePath)
    } catch (error) {
      if (isErrno(error, 'ENOENT')) {
        if (!source.optional) warn(source, relativePath, 'SOURCE_MISSING', 'Source disappeared during scan.')
        return
      }
      throw error
    }

    if (info.isSymbolicLink()) {
      warn(source, relativePath, 'SYMLINK_SKIPPED', 'Symbolic links are not followed.')
      return
    }
    if (!info.isFile()) {
      warn(source, relativePath, 'NOT_A_FILE', 'Source is not a regular file.')
      return
    }
    if (maxFileBytes !== undefined && info.size > maxFileBytes) {
      warn(source, relativePath, 'FILE_TOO_LARGE', `File size ${info.size} exceeds limit ${maxFileBytes}.`)
      return
    }

    const target = targetKey(source.rootId, relativePath)
    if (seenTargets.has(target)) {
      warn(source, relativePath, 'DUPLICATE_SOURCE', 'Another source already produced this target path.')
      return
    }

    const bytes = contentOverrides.get(absolutePath) ?? await readFile(absolutePath)
    if (policy.scanContentForSecrets !== false && looksLikeSecretConfig(relativePath, bytes)) {
      warn(source, relativePath, 'POSSIBLE_SECRET', 'Structured config appears to contain a literal credential; skipped.')
      return
    }
    if (maxFileBytes !== undefined && bytes.byteLength > maxFileBytes) {
      warn(source, relativePath, 'FILE_TOO_LARGE', `File size ${bytes.byteLength} exceeds limit ${maxFileBytes}.`)
      return
    }

    const hash = sha256(bytes)
    let entry: FileEntry
    try {
      entry = createFileEntry({
        group: source.group,
        rootId: source.rootId,
        relativePath,
        hash,
        size: bytes.byteLength,
      })
    } catch (error) {
      warn(source, relativePath, 'INVALID_PATH', error instanceof Error ? error.message : String(error))
      return
    }
    const groupFiles = filesByGroup.get(source.group)
    if (groupFiles === undefined) {
      warn(source, relativePath, 'GROUP_DISABLED', `Group "${source.group}" is not enabled.`)
      return
    }
    seenTargets.add(target)
    groupFiles.push(entry)
    blobs.set(hash, bytes)
  }

  const walkDirectory = async (
    source: ConfigSource,
    directoryAbs: string,
    relativePrefix: string,
  ): Promise<void> => {
    let entries: Dirent[]
    try {
      entries = await readdir(directoryAbs, { withFileTypes: true })
    } catch (error) {
      if (isErrno(error, 'ENOENT')) {
        if (!source.optional) warn(source, relativePrefix, 'SOURCE_MISSING', 'Directory does not exist.')
        return
      }
      throw error
    }

    entries.sort((a, b) => compareStrings(a.name, b.name))
    for (const entry of entries) {
      if (entry.name.includes('\\')) {
        warn(source, `${relativePrefix}/${entry.name}`, 'INVALID_PATH', 'Backslashes are not allowed in scanned file names.')
        continue
      }
      const relativePath = `${relativePrefix}/${entry.name}`
      const denied = isDeniedPath(relativePath, policy)
      if (denied !== undefined) {
        warn(source, relativePath, 'DENIED_PATH', denied)
        continue
      }
      const absolutePath = join(directoryAbs, entry.name)
      if (entry.isSymbolicLink()) {
        warn(source, relativePath, 'SYMLINK_SKIPPED', 'Symbolic links are not followed.')
        continue
      }
      if (entry.isDirectory()) {
        await walkDirectory(source, absolutePath, relativePath)
        continue
      }
      if (entry.isFile()) await addFile(source, relativePath, absolutePath)
    }
  }

  for (const source of policy.sources) {
    if (!enabledGroups.includes(source.group)) continue

    const resolved = resolver.resolve(source.rootId, source.relativePath)
    if (!resolved.ok) {
      // Mapping failures are always reported, even for optional sources:
      // silently skipping them would make a misconfigured root look empty.
      warnings.push(issue(
        resolved.code,
        `${source.group}|${source.rootId}|${resolved.relativePath}`,
        resolved.message,
      ))
      continue
    }

    let info: Stats
    try {
      info = await lstat(resolved.absolutePath)
    } catch (error) {
      if (isErrno(error, 'ENOENT')) {
        if (!source.optional) {
          warnings.push(issue(
            'SOURCE_MISSING',
            `${source.group}|${source.rootId}|${resolved.relativePath}`,
            'Configured source does not exist.',
          ))
        }
        continue
      }
      throw error
    }

    const root = resolver.getRoots().find((candidate) => candidate.id === source.rootId)
    if (root !== undefined) {
      try {
        await assertParentWithinRoot(root.path, resolved.absolutePath)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        warnings.push(issue(
          message.startsWith('SYMLINK_ESCAPE:') ? 'SYMLINK_ESCAPE' : 'PATH_ESCAPE',
          `${source.group}|${source.rootId}|${resolved.relativePath}`,
          message,
        ))
        continue
      }
    }

    if (source.kind === 'file') {
      await addFile(source, resolved.relativePath, resolved.absolutePath)
      continue
    }

    if (info.isSymbolicLink()) {
      warnings.push(issue(
        'SYMLINK_SKIPPED',
        `${source.group}|${source.rootId}|${resolved.relativePath}`,
        'Directory source is a symbolic link and is not followed.',
      ))
      continue
    }
    if (!info.isDirectory()) {
      warnings.push(issue(
        'NOT_A_DIRECTORY',
        `${source.group}|${source.rootId}|${resolved.relativePath}`,
        'Directory source is not a directory.',
      ))
      continue
    }
    await walkDirectory(source, resolved.absolutePath, resolved.relativePath)
  }

  if (enabledGroups.includes('local-plugins')) {
    for (const plugin of linkedPlugins) {
      const prefix = `local-plugin-sources/${plugin.name}`
      const source: ConfigSource = {
        group: 'local-plugins',
        rootId: 'dshHome',
        relativePath: prefix,
        kind: 'directory',
        optional: true,
      }
      await walkDirectory(source, plugin.path, prefix)
    }
  }

  if (policy.capturePluginData !== false && enabledGroups.includes('plugin-data')) {
    const homeRoot = resolver.getRoots().find((root) => root.id === 'dshHome' && root.confirmed && root.path.trim().length > 0)
    if (homeRoot !== undefined) {
      const homeAbs = resolve(homeRoot.path)
      try {
        const entries = await readdir(homeAbs, { withFileTypes: true })
        entries.sort((a, b) => compareStrings(a.name, b.name))
        const includePluginData = policy.includePluginData === undefined ? undefined : new Set(policy.includePluginData)
        for (const entry of entries) {
          if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue
          const isDirectory = entry.isDirectory()
          const isLooseConfig = entry.isFile() && isPluginDataConfigFile(entry.name)
          if (!isDirectory && !isLooseConfig) continue
          if (isDirectory && DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS.includes(entry.name)) continue
          if (policy.denyPathSegments?.includes(entry.name) === true) continue
          if (includePluginData !== undefined && !includePluginData.has(entry.name)) continue
          const targetAbs = join(homeAbs, entry.name)
          try {
            await assertParentWithinRoot(homeAbs, targetAbs)
          } catch (error) {
            warnings.push(issue(
              'SYMLINK_ESCAPE',
              `plugin-data|dshHome|${entry.name}`,
              error instanceof Error ? error.message : String(error),
            ))
            continue
          }
          if (isLooseConfig) {
            if (seenTargets.has(targetKey('dshHome', entry.name))) continue
            await addFile(
              { group: 'plugin-data', rootId: 'dshHome', relativePath: entry.name, kind: 'file', optional: true },
              entry.name,
              targetAbs,
            )
            continue
          }
          await walkDirectory(
            { group: 'plugin-data', rootId: 'dshHome', relativePath: entry.name, kind: 'directory', optional: true },
            targetAbs,
            entry.name,
          )
        }
        const storagesAbs = join(homeAbs, 'storages')
        let storageEntries: Dirent[] = []
        try {
          storageEntries = await readdir(storagesAbs, { withFileTypes: true })
        } catch (error) {
          if (!isErrno(error, 'ENOENT')) throw error
        }
        storageEntries.sort((a, b) => compareStrings(a.name, b.name))
        for (const entry of storageEntries) {
          if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue
          const isDirectory = entry.isDirectory()
          const isLooseConfig = entry.isFile() && isPluginDataConfigFile(entry.name)
          if (!isDirectory && !isLooseConfig) continue
          const relativePath = `storages/${entry.name}`
          if (policy.denyPathSegments?.some((segment) => relativePath.split('/').includes(segment)) === true) continue
          if (includePluginData !== undefined && !includePluginData.has(relativePath)) continue
          const targetAbs = join(storagesAbs, entry.name)
          try {
            await assertParentWithinRoot(homeAbs, targetAbs)
          } catch (error) {
            warnings.push(issue(
              'SYMLINK_ESCAPE',
              `plugin-data|dshHome|${relativePath}`,
              error instanceof Error ? error.message : String(error),
            ))
            continue
          }
          if (isLooseConfig) {
            if (seenTargets.has(targetKey('dshHome', relativePath))) continue
            await addFile(
              { group: 'plugin-data', rootId: 'dshHome', relativePath, kind: 'file', optional: true },
              relativePath,
              targetAbs,
            )
            continue
          }
          await walkDirectory(
            { group: 'plugin-data', rootId: 'dshHome', relativePath, kind: 'directory', optional: true },
            targetAbs,
            relativePath,
          )
        }
      } catch (error) {
        if (!isErrno(error, 'ENOENT')) {
          warnings.push(issue(
            'PLUGIN_DATA_SCAN_FAILED',
            'plugin-data|dshHome|',
            `Cannot enumerate DSH home plugin data: ${error instanceof Error ? error.message : String(error)}`,
          ))
        }
      }
    }
  }

  const groups: Record<string, { enabled: boolean; files: FileEntry[] }> = {}
  for (const group of enabledGroups) {
    groups[group] = { enabled: true, files: filesByGroup.get(group) ?? [] }
  }

  const manifest = createManifest({
    engineVersion: options.engineVersion,
    sourceMachineId: options.sourceMachineId,
    snapshotId: options.snapshotId,
    createdAt: options.createdAt ?? new Date().toISOString(),
    mode: policy.mode,
    groups,
    warnings,
  })

  return { manifest, blobs, warnings }
}
