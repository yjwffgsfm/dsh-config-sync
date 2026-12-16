import { readdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { IO_CONCURRENCY, mapLimit } from './async.ts'
import { atomicWriteFile, isErrno } from './hash.ts'
import type { AppliedFileState, LocalSyncState, SyncPlan } from './types.ts'
import type { ApplyJournal } from './apply.ts'
import { validateSyncPlan } from './planner.ts'

const SAFE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const JOURNAL_STATES = new Set(['prepared', 'committing', 'committed', 'rolled-back'])
const JOURNAL_ACTIONS = new Set(['create', 'update', 'delete'])
const TXN_NAME = /^txn-(\d+)-[A-Za-z0-9._-]+\.json$/
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const isNullableString = (value: unknown): value is string | null => value === null || typeof value === 'string'
const emptyLocalState = (): LocalSyncState => ({ schemaVersion: 1, appliedSnapshotId: null, files: {} })

export function stateFilePath(stateDir: string): string { return join(stateDir, 'state.json') }
function journalPath(stateDir: string, journalId: string): string {
  if (!SAFE_ID_PATTERN.test(journalId)) throw new Error(`Invalid journal id: ${journalId}`)
  return join(stateDir, 'journals', `${journalId}.json`)
}
function storedPlanPath(stateDir: string, planId: string): string {
  if (!SAFE_ID_PATTERN.test(planId)) throw new Error(`Invalid plan id: ${planId}`)
  return join(stateDir, 'plans', `${planId}.json`)
}

export async function writeStoredPlan(stateDir: string, plan: SyncPlan): Promise<string> {
  const validation = validateSyncPlan(plan, plan.planId)
  if (!validation.ok) throw new Error(`Invalid plan: ${validation.errors.join('; ')}`)
  const path = storedPlanPath(stateDir, plan.planId)
  await atomicWriteFile(path, `${JSON.stringify(plan, null, 2)}\n`)
  return path
}

export async function readStoredPlan(stateDir: string, planId: string): Promise<SyncPlan> {
  let value: unknown
  try { value = JSON.parse(await readFile(storedPlanPath(stateDir, planId), 'utf8')) } catch {
    throw new Error(`Stored plan is missing or invalid: ${planId}`)
  }
  const validation = validateSyncPlan(value, planId)
  if (!validation.ok) throw new Error(`Stored plan is malformed: ${validation.errors.join('; ')}`)
  return validation.plan
}

export interface JournalSummary {
  readonly journalId: string; readonly planId: string; readonly snapshotId: string; readonly state: ApplyJournal['state']
  readonly startedAt: string; readonly finishedAt: string | null; readonly records: number; readonly committed: number
}

export async function listJournalSummaries(stateDir: string, limit = 20): Promise<JournalSummary[]> {
  let names: string[]
  try { names = (await readdir(join(stateDir, 'journals'))).filter((name) => name.endsWith('.json')) } catch (error) {
    if (isErrno(error, 'ENOENT')) return []
    throw error
  }
  let selected = names
  if (names.every((name) => TXN_NAME.test(name))) {
    selected = names.map((name) => ({ name, stamp: Number(TXN_NAME.exec(name)![1]) }))
      .sort((a, b) => b.stamp - a.stamp || (a.name < b.name ? 1 : a.name > b.name ? -1 : 0))
      .slice(0, limit).map((item) => item.name)
  }
  const summaries = (await mapLimit(selected, IO_CONCURRENCY, async (name): Promise<JournalSummary | undefined> => {
    try {
      const journal = await readJournal(stateDir, name.slice(0, -'.json'.length))
      return {
        journalId: journal.journalId, planId: journal.planId, snapshotId: journal.snapshotId, state: journal.state,
        startedAt: journal.startedAt, finishedAt: journal.finishedAt,
        records: journal.records.length, committed: journal.records.filter((record) => record.committed).length,
      }
    } catch { return undefined }
  })).filter((item): item is JournalSummary => item !== undefined)
  summaries.sort((a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0))
  return summaries.slice(0, limit)
}

export async function readLocalState(stateDir: string): Promise<LocalSyncState> {
  let text: string
  try { text = await readFile(stateFilePath(stateDir), 'utf8') } catch (error) {
    if (isErrno(error, 'ENOENT')) return emptyLocalState()
    throw error
  }
  let value: unknown
  try { value = JSON.parse(text) } catch { throw new Error('Local sync state is not valid JSON') }
  if (!isRecord(value)) throw new Error('Local sync state must be an object')
  if (value.schemaVersion !== 1) throw new Error('Local sync state schema is unsupported')
  if (!isRecord(value.files)) throw new Error('Local sync state files must be an object')
  const files: Record<string, AppliedFileState> = {}
  for (const [key, entry] of Object.entries(value.files)) {
    if (!isRecord(entry) || typeof entry.group !== 'string' || typeof entry.rootId !== 'string'
      || typeof entry.relativePath !== 'string' || typeof entry.hash !== 'string' || !/^[0-9a-f]{64}$/.test(entry.hash)
      || typeof entry.appliedAt !== 'string') throw new Error(`Local sync state entry is malformed: ${key}`)
    files[key] = entry as unknown as AppliedFileState
  }
  return { schemaVersion: 1, appliedSnapshotId: isNullableString(value.appliedSnapshotId) ? value.appliedSnapshotId : null, files }
}

export async function writeLocalState(stateDir: string, state: LocalSyncState): Promise<void> {
  await atomicWriteFile(stateFilePath(stateDir), `${JSON.stringify(state, null, 2)}\n`)
}

export async function writeJournal(stateDir: string, journal: ApplyJournal): Promise<void> {
  await atomicWriteFile(journalPath(stateDir, journal.journalId), `${JSON.stringify(journal, null, 2)}\n`)
}

function validJournalRecord(value: unknown): boolean {
  return isRecord(value) && typeof value.targetPath === 'string' && typeof value.rootPath === 'string'
    && typeof value.rootId === 'string' && typeof value.relativePath === 'string' && typeof value.group === 'string'
    && typeof value.action === 'string' && JOURNAL_ACTIONS.has(value.action)
    && isNullableString(value.beforeHash) && isNullableString(value.afterHash)
    && isNullableString(value.backupFile) && isNullableString(value.tempFile) && typeof value.committed === 'boolean'
}

export async function readJournal(stateDir: string, journalId: string): Promise<ApplyJournal> {
  const text = await readFile(journalPath(stateDir, journalId), 'utf8')
  let value: unknown
  try { value = JSON.parse(text) } catch { throw new Error(`Journal is not valid JSON: ${journalId}`) }
  if (!isRecord(value) || value.schemaVersion !== 1 || value.journalId !== journalId
    || typeof value.planId !== 'string' || typeof value.snapshotId !== 'string' || typeof value.startedAt !== 'string'
    || !isNullableString(value.finishedAt) || typeof value.state !== 'string' || !JOURNAL_STATES.has(value.state)
    || !Array.isArray(value.records) || !value.records.every(validJournalRecord)
    || !Array.isArray(value.createdDirs) || !value.createdDirs.every((dir) => typeof dir === 'string')
    || !isNullableString(value.previousStateFile) || typeof value.previousStateExisted !== 'boolean') {
    throw new Error(`Journal is malformed: ${journalId}`)
  }
  return value as unknown as ApplyJournal
}

export async function pruneHistory(stateDir: string, keep = 50): Promise<string[]> {
  const journalsDir = join(stateDir, 'journals')
  let names: string[]
  try {
    names = (await readdir(journalsDir)).filter((name) => name.endsWith('.json'))
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return []
    throw error
  }
  const entries = await Promise.all(names.map(async (name) => {
    const id = name.slice(0, -'.json'.length)
    try {
      return { id, journal: await readJournal(stateDir, id) }
    } catch {
      return { id, journal: undefined }
    }
  }))
  const parsed = entries.flatMap((entry) => (entry.journal === undefined ? [] : [{ id: entry.id, journal: entry.journal }]))
    .sort((a, b) => (a.journal.startedAt < b.journal.startedAt ? 1 : a.journal.startedAt > b.journal.startedAt ? -1 : a.id < b.id ? 1 : a.id > b.id ? -1 : 0))
  const limit = Math.max(0, Math.floor(keep))
  const keepIds = new Set(entries.filter((entry) => entry.journal === undefined).map((entry) => entry.id))
  const removeIds: string[] = []
  let terminalKept = 0
  for (const { id, journal } of parsed) {
    const terminal = journal.state === 'committed' || journal.state === 'rolled-back'
    if (terminal) {
      terminalKept += 1
      if (terminalKept > limit) {
        removeIds.push(id)
        continue
      }
    }
    keepIds.add(id)
  }
  await mapLimit(removeIds, IO_CONCURRENCY, async (id) => {
    await Promise.all([
      rm(join(journalsDir, `${id}.json`), { force: true }),
      rm(join(stateDir, 'backups', id), { recursive: true, force: true }),
    ])
  })
  const backupsDir = join(stateDir, 'backups')
  const backups = await readdir(backupsDir, { withFileTypes: true }).catch(() => [])
  await mapLimit(backups.filter((entry) => entry.isDirectory() && !keepIds.has(entry.name)), IO_CONCURRENCY, (entry) => (
    rm(join(backupsDir, entry.name), { recursive: true, force: true }).catch(() => undefined)
  ))
  return removeIds
}
