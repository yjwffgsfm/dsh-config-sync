import { randomUUID } from 'node:crypto'
import { IO_CONCURRENCY, mapLimit } from './async.ts'
import { targetKey } from './ids.ts'
import { collectManifestFiles, createManifest } from './manifest.ts'
import { RootResolver, canonicalizeRelativePath } from './path-mapper.ts'
import type { FileEntry, LocalFileProbe, LocalSyncState, PlanAction, PlanEntry, PlanIssue, PlanSummary, RootMapping, SyncManifest, SyncMode, SyncPlan } from './types.ts'

export interface PlanApplyOptions {
  readonly manifest: SyncManifest; readonly roots: readonly RootMapping[]; readonly probe: LocalFileProbe
  readonly state?: LocalSyncState; readonly now?: string; readonly planId?: string; readonly overwrite?: boolean
}
export type PlanValidation = { readonly ok: true; readonly plan: SyncPlan } | { readonly ok: false; readonly errors: readonly string[] }
export interface PlanSelection { readonly plan: SyncPlan; readonly manifest: SyncManifest }
interface PlanWorkResult { readonly entry: PlanEntry; readonly blocker?: PlanIssue }

const PLAN_ACTIONS = new Set<PlanAction>(['create', 'update', 'unchanged', 'delete', 'conflict', 'blocked'])
const SYNC_MODES: readonly SyncMode[] = ['config-only', 'config-and-plugins', 'full-migration']
const SHA256_PATTERN = /^[0-9a-f]{64}$/
const SUMMARY_KEYS = ['create', 'update', 'unchanged', 'delete', 'conflict', 'blocked'] as const
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const nonEmpty = (value: unknown): value is string => typeof value === 'string' && value.length > 0
const isSha = (value: unknown): value is string => typeof value === 'string' && SHA256_PATTERN.test(value)

function validateIssue(value: unknown, where: string, errors: string[]): void {
  if (!isRecord(value)) { errors.push(`${where} must be an object`); return }
  if (!nonEmpty(value.code)) errors.push(`${where}.code must be a non-empty string`)
  if (typeof value.target !== 'string') errors.push(`${where}.target must be a string`)
  if (typeof value.message !== 'string') errors.push(`${where}.message must be a string`)
}

function validateEntry(raw: unknown, index: number, errors: string[]): PlanEntry | undefined {
  const where = `entries[${index}]`
  if (!isRecord(raw)) { errors.push(`${where} must be an object`); return undefined }
  let valid = true
  for (const field of ['id', 'group', 'rootId', 'relativePath'] as const) {
    if (!nonEmpty(raw[field])) { errors.push(`${where}.${field} must be a non-empty string`); valid = false }
  }
  if (nonEmpty(raw.relativePath)) {
    const rel = canonicalizeRelativePath(raw.relativePath)
    if (!rel.ok || rel.path !== raw.relativePath) { errors.push(`${where}.relativePath must be a canonical relative path`); valid = false }
  }
  if (typeof raw.action !== 'string' || !PLAN_ACTIONS.has(raw.action as PlanAction)) {
    errors.push(`${where}.action is not a valid plan action`); valid = false
  } else if ((raw.action === 'create' || raw.action === 'update' || raw.action === 'unchanged') && !isSha(raw.remoteHash)) {
    errors.push(`${where}.remoteHash must be a SHA-256 for ${raw.action} entries`); valid = false
  }
  for (const field of ['localHash', 'remoteHash'] as const) {
    if (raw[field] !== undefined && !isSha(raw[field])) { errors.push(`${where}.${field} must be a SHA-256 when present`); valid = false }
  }
  if (raw.size !== undefined && (!Number.isSafeInteger(raw.size) || (raw.size as number) < 0)) {
    errors.push(`${where}.size must be a non-negative safe integer when present`); valid = false
  }
  for (const field of ['targetPath', 'reason'] as const) {
    if (raw[field] !== undefined && typeof raw[field] !== 'string') { errors.push(`${where}.${field} must be a string when present`); valid = false }
  }
  return valid ? raw as unknown as PlanEntry : undefined
}

export function validateSyncPlan(value: unknown, expectedPlanId?: string): PlanValidation {
  const errors: string[] = []
  if (!isRecord(value)) return { ok: false, errors: ['plan must be an object'] }
  if (value.schemaVersion !== 1) errors.push('schemaVersion must be 1')
  if (!nonEmpty(value.planId)) errors.push('planId must be a non-empty string')
  else if (expectedPlanId !== undefined && value.planId !== expectedPlanId) errors.push(`planId ${value.planId} does not match expected ${expectedPlanId}`)
  if (!nonEmpty(value.manifestSnapshotId)) errors.push('manifestSnapshotId must be a non-empty string')
  if (!nonEmpty(value.createdAt)) errors.push('createdAt must be a non-empty string')
  if (value.direction !== 'apply') errors.push('direction must be "apply"')
  if (typeof value.mode !== 'string' || !SYNC_MODES.includes(value.mode as SyncMode)) errors.push(`mode must be one of: ${SYNC_MODES.join(', ')}`)
  let entries: PlanEntry[] | undefined
  if (!Array.isArray(value.entries)) errors.push('entries must be an array')
  else {
    const checked = value.entries.map((raw, index) => validateEntry(raw, index, errors))
    if (errors.length === 0) {
      entries = []
      const seen = new Set<string>()
      for (const entry of checked) {
        if (entry === undefined) continue
        const key = targetKey(entry.rootId, entry.relativePath)
        if (seen.has(key)) errors.push(`duplicate plan target: ${key}`)
        seen.add(key)
        entries.push(entry)
      }
    }
  }
  if (!isRecord(value.summary)) errors.push('summary must be an object')
  else {
    for (const key of SUMMARY_KEYS) {
      if (!Number.isSafeInteger(value.summary[key]) || (value.summary[key] as number) < 0) errors.push(`summary.${key} must be a non-negative safe integer`)
    }
    if (entries !== undefined && errors.length === 0) {
      const recomputed = summarizePlan(entries)
      for (const key of SUMMARY_KEYS) if (value.summary[key] !== recomputed[key]) errors.push(`summary.${key} does not match entries`)
    }
  }
  for (const field of ['warnings', 'blockers'] as const) {
    if (!Array.isArray(value[field])) { errors.push(`${field} must be an array`); continue }
    value[field].forEach((item, index) => validateIssue(item, `${field}[${index}]`, errors))
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, plan: value as unknown as SyncPlan }
}

export function summarizePlan(entries: readonly PlanEntry[]): PlanSummary {
  const summary: Record<keyof PlanSummary, number> = { create: 0, update: 0, unchanged: 0, delete: 0, conflict: 0, blocked: 0 }
  for (const entry of entries) summary[entry.action] += 1
  return summary
}

export function selectPlan(plan: SyncPlan, manifest: SyncManifest, selectedIds: readonly string[]): PlanSelection {
  const selected = new Set(selectedIds)
  const entries = plan.entries.filter((entry) => selected.has(entry.id))
  const selectedTargets = new Set(entries.map((entry) => targetKey(entry.rootId, entry.relativePath)))
  const groups: Record<string, { enabled: boolean; files: readonly FileEntry[] }> = {}
  for (const [groupName, group] of Object.entries(manifest.groups)) {
    groups[groupName] = { enabled: group.enabled, files: group.files.filter((file) => selected.has(file.id)) }
  }
  const subsetManifest = createManifest({
    engineVersion: manifest.engineVersion, sourceMachineId: manifest.sourceMachineId, snapshotId: manifest.snapshotId,
    createdAt: manifest.createdAt, mode: manifest.mode, groups,
    ...(manifest.workspaces === undefined ? {} : { workspaces: manifest.workspaces }),
    ...(manifest.warnings === undefined ? {} : { warnings: manifest.warnings }),
  })
  const related = (item: PlanIssue): boolean => item.target === 'manifest' || selectedTargets.has(item.target)
  return {
    manifest: subsetManifest,
    plan: { ...plan, entries, summary: summarizePlan(entries), blockers: plan.blockers.filter(related), warnings: plan.warnings.filter(related) },
  }
}

export async function planApply(options: PlanApplyOptions): Promise<SyncPlan> {
  const resolver = new RootResolver(options.roots)
  const warnings: PlanIssue[] = []
  const blockers: PlanIssue[] = []
  if (options.manifest.mode !== 'config-only' && options.manifest.mode !== 'config-and-plugins') {
    blockers.push({ code: 'UNSUPPORTED_MODE', target: 'manifest', message: 'Only config-only and config-and-plugins snapshots can be applied.' })
  }
  const files = collectManifestFiles(options.manifest)
  const desiredTargets = new Set(files.map((file) => targetKey(file.rootId, file.relativePath)))
  const results = await mapLimit(files, IO_CONCURRENCY, async (file): Promise<PlanWorkResult> => {
    const key = targetKey(file.rootId, file.relativePath)
    const base = { id: file.id, group: file.group, rootId: file.rootId, relativePath: file.relativePath }
    const resolved = resolver.resolve(file.rootId, file.relativePath)
    if (!resolved.ok) {
      return {
        entry: { ...base, action: 'blocked', remoteHash: file.hash, size: file.size, reason: resolved.code },
        blocker: { code: resolved.code, target: key, message: resolved.message },
      }
    }
    let localHash: string | undefined
    try {
      localHash = await options.probe.hashOf({ rootId: file.rootId, relativePath: file.relativePath, absolutePath: resolved.absolutePath })
    } catch (error) {
      return {
        entry: { ...base, targetPath: resolved.absolutePath, action: 'blocked', remoteHash: file.hash, size: file.size, reason: 'LOCAL_PROBE_FAILED' },
        blocker: { code: 'LOCAL_PROBE_FAILED', target: key, message: error instanceof Error ? error.message : String(error) },
      }
    }
    const baselineHash = options.state?.files[key]?.hash
    const managedUpdate = baselineHash !== undefined && baselineHash === localHash
    const overwrite = options.overwrite === true && localHash !== file.hash && localHash !== undefined
    const action: PlanAction = localHash === file.hash ? 'unchanged' : localHash === undefined ? 'create' : managedUpdate || overwrite ? 'update' : 'conflict'
    const reason = action === 'update' && overwrite && !managedUpdate
      ? baselineHash === undefined ? 'OVERWRITE_UNMANAGED' : 'OVERWRITE_MODIFIED'
      : action === 'conflict' ? baselineHash === undefined ? 'LOCAL_FILE_EXISTS_UNMANAGED' : 'LOCAL_FILE_MODIFIED' : undefined
    return {
      entry: {
        ...base, targetPath: resolved.absolutePath, action,
        ...(localHash === undefined ? {} : { localHash }), remoteHash: file.hash, size: file.size,
        ...(reason === undefined ? {} : { reason }),
      },
    }
  })
  const entries: PlanEntry[] = []
  for (const result of results) {
    entries.push(result.entry)
    if (result.blocker !== undefined) blockers.push(result.blocker)
  }
  if (options.state !== undefined) {
    for (const key of Object.keys(options.state.files)) {
      if (!desiredTargets.has(key)) {
        warnings.push({ code: 'ORPHANED_MANAGED_FILE', target: key, message: 'Managed locally but absent from the snapshot; deletion planning is disabled.' })
      }
    }
  }
  return {
    schemaVersion: 1, planId: options.planId ?? `plan-${randomUUID()}`, manifestSnapshotId: options.manifest.snapshotId,
    direction: 'apply', createdAt: options.now ?? new Date().toISOString(), mode: options.manifest.mode,
    entries, summary: summarizePlan(entries), warnings, blockers,
  }
}
