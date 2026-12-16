import { canonicalizeRelativePath } from './path-mapper.ts'
import { fileEntryId, isValidPortableId, targetKey } from './ids.ts'
import { MANIFEST_SCHEMA_VERSION } from './version.ts'
import type {
  FileEntry,
  GroupId,
  GroupManifest,
  PlanIssue,
  SyncManifest,
  SyncMode,
  WorkspaceRecord,
} from './types.ts'

const SHA256_PATTERN = /^[0-9a-f]{64}$/
const SYNC_MODES: readonly SyncMode[] = ['config-only', 'config-and-plugins', 'full-migration']

export interface CreateFileEntryInput {
  readonly group: GroupId
  readonly rootId: string
  readonly relativePath: string
  readonly hash: string
  readonly size: number
}

export interface CreateManifestInput {
  readonly engineVersion: string
  readonly sourceMachineId: string
  readonly snapshotId: string
  readonly createdAt: string
  readonly mode: SyncMode
  readonly groups: Readonly<Record<GroupId, {
    readonly enabled: boolean
    readonly files: readonly FileEntry[]
  }>>
  readonly rootsUsed?: readonly string[]
  readonly workspaces?: readonly WorkspaceRecord[]
  readonly warnings?: readonly PlanIssue[]
}

export type ManifestValidation =
  | { readonly ok: true; readonly manifest: SyncManifest }
  | { readonly ok: false; readonly errors: readonly string[] }

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isSyncMode(value: unknown): value is SyncMode {
  return typeof value === 'string' && SYNC_MODES.includes(value as SyncMode)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

export function createFileEntry(input: CreateFileEntryInput): FileEntry {
  const rel = canonicalizeRelativePath(input.relativePath)
  if (!rel.ok) throw new Error(`Invalid relative path: ${rel.message}`)
  if (!isValidPortableId(input.group)) throw new Error(`Invalid group id: ${input.group}`)
  if (!isValidPortableId(input.rootId)) throw new Error(`Invalid root id: ${input.rootId}`)
  if (!SHA256_PATTERN.test(input.hash)) throw new Error('File hash must be 64 lowercase hex characters')
  if (!Number.isSafeInteger(input.size) || input.size < 0) {
    throw new Error('File size must be a non-negative safe integer')
  }

  return Object.freeze({
    id: fileEntryId(input.group, input.rootId, rel.path),
    group: input.group,
    rootId: input.rootId,
    relativePath: rel.path,
    hash: input.hash,
    size: input.size,
  })
}

export function collectManifestFiles(manifest: SyncManifest): readonly FileEntry[] {
  const files = Object.values(manifest.groups).flatMap((group) => group.files)
  return [...files].sort((a, b) => {
    return compareStrings(targetKey(a.rootId, a.relativePath), targetKey(b.rootId, b.relativePath))
  })
}

export function createManifest(input: CreateManifestInput): SyncManifest {
  if (!isNonEmptyString(input.engineVersion)) throw new Error('engineVersion is required')
  if (!isNonEmptyString(input.sourceMachineId)) throw new Error('sourceMachineId is required')
  if (!isNonEmptyString(input.snapshotId)) throw new Error('snapshotId is required')
  if (!isNonEmptyString(input.createdAt)) throw new Error('createdAt is required')
  if (!isSyncMode(input.mode)) throw new Error(`Unsupported sync mode: ${String(input.mode)}`)
  if (input.warnings !== undefined) {
    for (const warning of input.warnings) {
      if (
        !isNonEmptyString(warning.code)
        || typeof warning.target !== 'string'
        || typeof warning.message !== 'string'
      ) {
        throw new Error('warnings must contain { code, target, message } entries')
      }
    }
  }

  const seenTargets = new Set<string>()
  const usedRoots = new Set<string>()
  const groups: Record<GroupId, GroupManifest> = {}

  for (const groupName of Object.keys(input.groups).sort(compareStrings)) {
    if (!isValidPortableId(groupName)) throw new Error(`Invalid group id: ${groupName}`)
    const sourceGroup = input.groups[groupName]
    if (sourceGroup === undefined) continue

    const files = [...sourceGroup.files].map((file) => {
      if (file.group !== groupName) {
        throw new Error(`File ${file.id} belongs to ${file.group}, not ${groupName}`)
      }
      const normalized = createFileEntry({
        group: file.group,
        rootId: file.rootId,
        relativePath: file.relativePath,
        hash: file.hash,
        size: file.size,
      })
      if (normalized.id !== file.id) {
        throw new Error(`File id does not match its identity: ${file.id}`)
      }
      const key = targetKey(normalized.rootId, normalized.relativePath)
      if (seenTargets.has(key)) throw new Error(`Duplicate target path: ${key}`)
      seenTargets.add(key)
      usedRoots.add(normalized.rootId)
      return normalized
    }).sort((a, b) => {
      return compareStrings(targetKey(a.rootId, a.relativePath), targetKey(b.rootId, b.relativePath))
    })

    groups[groupName] = Object.freeze({
      enabled: sourceGroup.enabled,
      files: Object.freeze(files),
    })
  }

  const rootsUsed = [...new Set([...(input.rootsUsed ?? []), ...usedRoots])].sort(compareStrings)
  if (rootsUsed.some((rootId) => !isValidPortableId(rootId))) {
    throw new Error('rootsUsed contains an invalid root id')
  }

  const manifest: SyncManifest = {
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    engineVersion: input.engineVersion,
    sourceMachineId: input.sourceMachineId,
    snapshotId: input.snapshotId,
    createdAt: input.createdAt,
    mode: input.mode,
    rootsUsed,
    groups: Object.freeze(groups),
    ...(input.workspaces === undefined ? {} : { workspaces: [...input.workspaces] }),
    ...(input.warnings === undefined ? {} : { warnings: [...input.warnings] }),
  }
  return Object.freeze(manifest)
}

function readFileEntry(
  value: unknown,
  groupName: string,
  where: string,
  errors: string[],
): FileEntry | undefined {
  if (!isRecord(value)) {
    errors.push(`${where} must be an object`)
    return undefined
  }

  const { id, group, rootId, relativePath, hash, size } = value
  let valid = true

  if (!isNonEmptyString(id)) {
    errors.push(`${where}.id must be a non-empty string`)
    valid = false
  }
  if (!isNonEmptyString(group) || !isValidPortableId(group)) {
    errors.push(`${where}.group must be a valid portable id`)
    valid = false
  } else if (group !== groupName) {
    errors.push(`${where}.group must match its containing group "${groupName}"`)
    valid = false
  }
  if (!isNonEmptyString(rootId) || !isValidPortableId(rootId)) {
    errors.push(`${where}.rootId must be a valid portable id`)
    valid = false
  }
  if (!isNonEmptyString(relativePath)) {
    errors.push(`${where}.relativePath must be a non-empty string`)
    valid = false
  } else {
    const rel = canonicalizeRelativePath(relativePath)
    if (!rel.ok) {
      errors.push(`${where}.relativePath: ${rel.message}`)
      valid = false
    } else if (rel.path !== relativePath) {
      errors.push(`${where}.relativePath must already be canonical`)
      valid = false
    }
  }
  if (!isNonEmptyString(hash) || !SHA256_PATTERN.test(hash)) {
    errors.push(`${where}.hash must be 64 lowercase hex characters`)
    valid = false
  }
  if (!Number.isSafeInteger(size) || (size as number) < 0) {
    errors.push(`${where}.size must be a non-negative safe integer`)
    valid = false
  }

  if (!valid) return undefined
  if (id !== fileEntryId(group as string, rootId as string, relativePath as string)) {
    errors.push(`${where}.id does not match group/root/relativePath`)
    return undefined
  }
  return value as unknown as FileEntry
}

export function validateManifest(value: unknown): ManifestValidation {
  const errors: string[] = []
  if (!isRecord(value)) return { ok: false, errors: ['manifest must be an object'] }

  if (value.schemaVersion !== MANIFEST_SCHEMA_VERSION) {
    errors.push(`schemaVersion must be ${MANIFEST_SCHEMA_VERSION}`)
  }
  if (!isNonEmptyString(value.engineVersion)) errors.push('engineVersion must be a non-empty string')
  if (!isNonEmptyString(value.sourceMachineId)) errors.push('sourceMachineId must be a non-empty string')
  if (!isNonEmptyString(value.snapshotId)) errors.push('snapshotId must be a non-empty string')
  if (!isNonEmptyString(value.createdAt)) errors.push('createdAt must be a non-empty string')
  if (!isSyncMode(value.mode)) errors.push(`mode must be one of: ${SYNC_MODES.join(', ')}`)

  if (!Array.isArray(value.rootsUsed) || value.rootsUsed.some((rootId) => !isNonEmptyString(rootId) || !isValidPortableId(rootId))) {
    errors.push('rootsUsed must be an array of valid root ids')
  }

  const seenTargets = new Set<string>()
  const seenRoots = new Set<string>()

  if (!isRecord(value.groups)) {
    errors.push('groups must be an object')
  } else {
    for (const [groupName, groupValue] of Object.entries(value.groups)) {
      if (!isValidPortableId(groupName)) {
        errors.push(`groups.${groupName}: invalid group id`)
      }
      if (!isRecord(groupValue)) {
        errors.push(`groups.${groupName} must be an object`)
        continue
      }
      if (typeof groupValue.enabled !== 'boolean') {
        errors.push(`groups.${groupName}.enabled must be a boolean`)
      }
      if (!Array.isArray(groupValue.files)) {
        errors.push(`groups.${groupName}.files must be an array`)
        continue
      }
      groupValue.files.forEach((file, index) => {
        const where = `groups.${groupName}.files[${index}]`
        const checked = readFileEntry(file, groupName, where, errors)
        if (checked === undefined) return
        const key = targetKey(checked.rootId, checked.relativePath)
        if (seenTargets.has(key)) errors.push(`${where}: duplicate target path ${key}`)
        seenTargets.add(key)
        seenRoots.add(checked.rootId)
      })
    }
  }

  if (Array.isArray(value.rootsUsed)) {
    const declaredRoots = new Set(value.rootsUsed.filter(isNonEmptyString))
    for (const usedRoot of seenRoots) {
      if (!declaredRoots.has(usedRoot)) errors.push(`rootsUsed is missing ${usedRoot}`)
    }
  }

  if (value.workspaces !== undefined && !Array.isArray(value.workspaces)) {
    errors.push('workspaces must be an array when present')
  }
  if (value.warnings !== undefined) {
    if (!Array.isArray(value.warnings)) {
      errors.push('warnings must be an array when present')
    } else {
      value.warnings.forEach((warning, index) => {
        const where = `warnings[${index}]`
        if (!isRecord(warning)) {
          errors.push(`${where} must be an object`)
          return
        }
        if (!isNonEmptyString(warning.code)) errors.push(`${where}.code must be a non-empty string`)
        if (typeof warning.target !== 'string') errors.push(`${where}.target must be a string`)
        if (typeof warning.message !== 'string') errors.push(`${where}.message must be a string`)
      })
    }
  }

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, manifest: value as unknown as SyncManifest }
}

export function parseManifest(text: string): ManifestValidation {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch (error) {
    return { ok: false, errors: [`invalid JSON: ${error instanceof Error ? error.message : String(error)}`] }
  }
  return validateManifest(value)
}

export function serializeManifest(manifest: SyncManifest): string {
  const validation = validateManifest(manifest)
  if (!validation.ok) throw new Error(`Cannot serialize invalid manifest: ${validation.errors.join('; ')}`)
  return `${JSON.stringify(manifest, null, 2)}\n`
}
