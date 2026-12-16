import { randomUUID } from 'node:crypto'
import { targetKey } from './ids.ts'
import { collectManifestFiles, createManifest } from './manifest.ts'
import { RootResolver, canonicalizeRelativePath } from './path-mapper.ts'
import type {
  LocalFileProbe,
  LocalSyncState,
  PlanAction,
  PlanEntry,
  PlanIssue,
  PlanSummary,
  RootMapping,
  SyncMode,
  SyncManifest,
  SyncPlan,
} from './types.ts'

export interface PlanApplyOptions {
  readonly manifest: SyncManifest
  readonly roots: readonly RootMapping[]
  readonly probe: LocalFileProbe
  readonly state?: LocalSyncState
  readonly now?: string
  readonly planId?: string
  readonly overwrite?: boolean
}

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

const PLAN_ACTIONS: readonly PlanAction[] = ['create', 'update', 'unchanged', 'delete', 'conflict', 'blocked']
const SYNC_MODES: readonly SyncMode[] = ['config-only', 'config-and-plugins', 'full-migration']
const SHA256_PATTERN = /^[0-9a-f]{64}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

export type PlanValidation =
  | { readonly ok: true; readonly plan: SyncPlan }
  | { readonly ok: false; readonly errors: readonly string[] }

function validateIssue(value: unknown, where: string, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push(`${where} must be an object`)
    return
  }
  if (!isNonEmptyString(value.code)) errors.push(`${where}.code must be a non-empty string`)
  if (typeof value.target !== 'string') errors.push(`${where}.target must be a string`)
  if (typeof value.message !== 'string') errors.push(`${where}.message must be a string`)
}

export function validateSyncPlan(value: unknown, expectedPlanId?: string): PlanValidation {
  const errors: string[] = []
  if (!isRecord(value)) return { ok: false, errors: ['plan must be an object'] }

  if (value.schemaVersion !== 1) errors.push('schemaVersion must be 1')
  if (!isNonEmptyString(value.planId)) errors.push('planId must be a non-empty string')
  else if (expectedPlanId !== undefined && value.planId !== expectedPlanId) {
    errors.push(`planId ${value.planId} does not match expected ${expectedPlanId}`)
  }
  if (!isNonEmptyString(value.manifestSnapshotId)) errors.push('manifestSnapshotId must be a non-empty string')
  if (!isNonEmptyString(value.createdAt)) errors.push('createdAt must be a non-empty string')
  if (value.direction !== 'apply') errors.push('direction must be "apply"')
  if (typeof value.mode !== 'string' || !SYNC_MODES.includes(value.mode as SyncMode)) {
    errors.push(`mode must be one of: ${SYNC_MODES.join(', ')}`)
  }

  let entries: PlanEntry[] | undefined
  if (!Array.isArray(value.entries)) {
    errors.push('entries must be an array')
  } else {
    const checked: PlanEntry[] = []
    value.entries.forEach((raw, index) => {
      const where = `entries[${index}]`
      if (!isRecord(raw)) {
        errors.push(`${where} must be an object`)
        return
      }
      let valid = true
      if (!isNonEmptyString(raw.id)) {
        errors.push(`${where}.id must be a non-empty string`)
        valid = false
      }
      if (!isNonEmptyString(raw.group)) {
        errors.push(`${where}.group must be a non-empty string`)
        valid = false
      }
      if (!isNonEmptyString(raw.rootId)) {
        errors.push(`${where}.rootId must be a non-empty string`)
        valid = false
      }
      if (!isNonEmptyString(raw.relativePath)) {
        errors.push(`${where}.relativePath must be a non-empty string`)
        valid = false
      } else {
        const rel = canonicalizeRelativePath(raw.relativePath)
        if (!rel.ok || rel.path !== raw.relativePath) {
          errors.push(`${where}.relativePath must be a canonical relative path`)
          valid = false
        }
      }
      if (typeof raw.action !== 'string' || !PLAN_ACTIONS.includes(raw.action as PlanAction)) {
        errors.push(`${where}.action is not a valid plan action`)
        valid = false
      } else if (raw.action === 'create' || raw.action === 'update' || raw.action === 'unchanged') {
        if (typeof raw.remoteHash !== 'string' || !SHA256_PATTERN.test(raw.remoteHash)) {
          errors.push(`${where}.remoteHash must be a SHA-256 for ${raw.action} entries`)
          valid = false
        }
      }
      for (const field of ['localHash', 'remoteHash'] as const) {
        if (raw[field] !== undefined && (typeof raw[field] !== 'string' || !SHA256_PATTERN.test(raw[field] as string))) {
          errors.push(`${where}.${field} must be a SHA-256 when present`)
          valid = false
        }
      }
      if (raw.size !== undefined && (!Number.isSafeInteger(raw.size) || (raw.size as number) < 0)) {
        errors.push(`${where}.size must be a non-negative safe integer when present`)
        valid = false
      }
      if (raw.targetPath !== undefined && typeof raw.targetPath !== 'string') {
        errors.push(`${where}.targetPath must be a string when present`)
        valid = false
      }
      if (raw.reason !== undefined && typeof raw.reason !== 'string') {
        errors.push(`${where}.reason must be a string when present`)
        valid = false
      }
      if (valid) checked.push(raw as unknown as PlanEntry)
    })
    if (errors.length === 0) {
      const seen = new Set<string>()
      for (const entry of checked) {
        const key = targetKey(entry.rootId, entry.relativePath)
        if (seen.has(key)) errors.push(`duplicate plan target: ${key}`)
        seen.add(key)
      }
      entries = checked
    }
  }

  if (!isRecord(value.summary)) {
    errors.push('summary must be an object')
  } else {
    for (const key of ['create', 'update', 'unchanged', 'delete', 'conflict', 'blocked'] as const) {
      if (!Number.isSafeInteger(value.summary[key]) || (value.summary[key] as number) < 0) {
        errors.push(`summary.${key} must be a non-negative safe integer`)
      }
    }
    if (entries !== undefined && errors.length === 0) {
      const recomputed = summarizePlan(entries)
      for (const key of ['create', 'update', 'unchanged', 'delete', 'conflict', 'blocked'] as const) {
        if (value.summary[key] !== recomputed[key]) {
          errors.push(`summary.${key} does not match entries`)
        }
      }
    }
  }

  for (const field of ['warnings', 'blockers'] as const) {
    if (!Array.isArray(value[field])) {
      errors.push(`${field} must be an array`)
      continue
    }
    value[field].forEach((item, index) => validateIssue(item, `${field}[${index}]`, errors))
  }

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, plan: value as unknown as SyncPlan }
}

export function summarizePlan(entries: readonly PlanEntry[]): PlanSummary {
  const summary = {
    create: 0,
    update: 0,
    unchanged: 0,
    delete: 0,
    conflict: 0,
    blocked: 0,
  }
  for (const entry of entries) summary[entry.action] += 1
  return summary
}

export interface PlanSelection {
  readonly plan: SyncPlan
  readonly manifest: SyncManifest
}

export function selectPlan(
  plan: SyncPlan,
  manifest: SyncManifest,
  selectedIds: readonly string[],
): PlanSelection {
  const selected = new Set(selectedIds)
  const entries = plan.entries.filter((entry) => selected.has(entry.id))
  const selectedTargets = new Set(entries.map((entry) => targetKey(entry.rootId, entry.relativePath)))
  const groups: Record<string, { enabled: boolean; files: typeof manifest.groups[string]['files'] }> = {}
  for (const [groupName, group] of Object.entries(manifest.groups)) {
    groups[groupName] = {
      enabled: group.enabled,
      files: group.files.filter((file) => selected.has(file.id)),
    }
  }
  const subsetManifest = createManifest({
    engineVersion: manifest.engineVersion,
    sourceMachineId: manifest.sourceMachineId,
    snapshotId: manifest.snapshotId,
    createdAt: manifest.createdAt,
    mode: manifest.mode,
    groups,
    ...(manifest.workspaces === undefined ? {} : { workspaces: manifest.workspaces }),
    ...(manifest.warnings === undefined ? {} : { warnings: manifest.warnings }),
  })
  const blockers = plan.blockers.filter((blocker) => blocker.target === 'manifest' || selectedTargets.has(blocker.target))
  const warnings = plan.warnings.filter((warning) => warning.target === 'manifest' || selectedTargets.has(warning.target))
  const subsetPlan: SyncPlan = {
    ...plan,
    entries,
    summary: summarizePlan(entries),
    blockers,
    warnings,
  }
  return { plan: subsetPlan, manifest: subsetManifest }
}

export async function planApply(options: PlanApplyOptions): Promise<SyncPlan> {
  const resolver = new RootResolver(options.roots)
  const entries: PlanEntry[] = []
  const warnings: PlanIssue[] = []
  const blockers: PlanIssue[] = []
  const desiredTargets = new Set<string>()

  if (options.manifest.mode !== 'config-only' && options.manifest.mode !== 'config-and-plugins') {
    blockers.push({
      code: 'UNSUPPORTED_MODE',
      target: 'manifest',
      message: 'Only config-only and config-and-plugins snapshots can be applied.',
    })
  }

  for (const file of collectManifestFiles(options.manifest)) {
    const key = targetKey(file.rootId, file.relativePath)
    desiredTargets.add(key)
    const resolved = resolver.resolve(file.rootId, file.relativePath)

    if (!resolved.ok) {
      entries.push({
        id: file.id,
        group: file.group,
        rootId: file.rootId,
        relativePath: file.relativePath,
        action: 'blocked',
        remoteHash: file.hash,
        size: file.size,
        reason: resolved.code,
      })
      blockers.push({ code: resolved.code, target: key, message: resolved.message })
      continue
    }

    let localHash: string | undefined
    try {
      localHash = await options.probe.hashOf({
        rootId: file.rootId,
        relativePath: file.relativePath,
        absolutePath: resolved.absolutePath,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      entries.push({
        id: file.id,
        group: file.group,
        rootId: file.rootId,
        relativePath: file.relativePath,
        targetPath: resolved.absolutePath,
        action: 'blocked',
        remoteHash: file.hash,
        size: file.size,
        reason: 'LOCAL_PROBE_FAILED',
      })
      blockers.push({ code: 'LOCAL_PROBE_FAILED', target: key, message })
      continue
    }

    const baselineHash = options.state?.files[key]?.hash
    const managedUpdate = baselineHash !== undefined && baselineHash === localHash
    const overwrite = options.overwrite === true && localHash !== file.hash && localHash !== undefined
    const action: PlanEntry['action'] = localHash === file.hash
      ? 'unchanged'
      : localHash === undefined
        ? 'create'
        : managedUpdate || overwrite
          ? 'update'
          : 'conflict'

    const reason = action === 'update' && overwrite && !managedUpdate
      ? baselineHash === undefined ? 'OVERWRITE_UNMANAGED' : 'OVERWRITE_MODIFIED'
      : action === 'conflict'
        ? baselineHash === undefined ? 'LOCAL_FILE_EXISTS_UNMANAGED' : 'LOCAL_FILE_MODIFIED'
        : undefined

    entries.push({
      id: file.id,
      group: file.group,
      rootId: file.rootId,
      relativePath: file.relativePath,
      targetPath: resolved.absolutePath,
      action,
      ...(localHash === undefined ? {} : { localHash }),
      remoteHash: file.hash,
      size: file.size,
      ...(reason === undefined ? {} : { reason }),
    })
  }

  if (options.state !== undefined) {
    for (const key of Object.keys(options.state.files)) {
      if (desiredTargets.has(key)) continue
      warnings.push({
        code: 'ORPHANED_MANAGED_FILE',
        target: key,
        message: 'Managed locally but absent from the snapshot; deletion planning is disabled.',
      })
    }
  }

  entries.sort((a, b) => {
    return compareStrings(targetKey(a.rootId, a.relativePath), targetKey(b.rootId, b.relativePath))
  })

  return {
    schemaVersion: 1,
    planId: options.planId ?? `plan-${randomUUID()}`,
    manifestSnapshotId: options.manifest.snapshotId,
    direction: 'apply',
    createdAt: options.now ?? new Date().toISOString(),
    mode: options.manifest.mode,
    entries,
    summary: summarizePlan(entries),
    warnings,
    blockers,
  }
}
