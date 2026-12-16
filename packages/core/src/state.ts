import { mkdir, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { atomicWriteFile, isErrno } from './hash.ts'
import type { LocalSyncState, SyncPlan } from './types.ts'
import type { ApplyJournal } from './apply.ts'
import { validateSyncPlan } from './planner.ts'

const SAFE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const JOURNAL_STATES = new Set(['prepared', 'committing', 'committed', 'rolled-back'])

function emptyLocalState(): LocalSyncState {
  return { schemaVersion: 1, appliedSnapshotId: null, files: {} }
}

export function stateFilePath(stateDir: string): string {
  return join(stateDir, 'state.json')
}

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
  await mkdir(join(stateDir, 'plans'), { recursive: true })
  await atomicWriteFile(path, `${JSON.stringify(plan, null, 2)}\n`)
  return path
}

export async function readStoredPlan(stateDir: string, planId: string): Promise<SyncPlan> {
  const path = storedPlanPath(stateDir, planId)
  let value: unknown
  try {
    value = JSON.parse(await readFile(path, 'utf8'))
  } catch {
    throw new Error(`Stored plan is missing or invalid: ${planId}`)
  }
  const validation = validateSyncPlan(value, planId)
  if (!validation.ok) {
    throw new Error(`Stored plan is malformed: ${validation.errors.join('; ')}`)
  }
  return validation.plan
}

export interface JournalSummary {
  readonly journalId: string
  readonly planId: string
  readonly snapshotId: string
  readonly state: ApplyJournal['state']
  readonly startedAt: string
  readonly finishedAt: string | null
  readonly records: number
  readonly committed: number
}

export async function listJournalSummaries(stateDir: string, limit = 20): Promise<JournalSummary[]> {
  let names: string[]
  try {
    names = await readdir(join(stateDir, 'journals'))
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return []
    throw error
  }
  const summaries: JournalSummary[] = []
  for (const name of names) {
    if (!name.endsWith('.json')) continue
    const journalId = name.slice(0, -'.json'.length)
    try {
      const journal = await readJournal(stateDir, journalId)
      summaries.push({
        journalId: journal.journalId,
        planId: journal.planId,
        snapshotId: journal.snapshotId,
        state: journal.state,
        startedAt: journal.startedAt,
        finishedAt: journal.finishedAt,
        records: journal.records.length,
        committed: journal.records.filter((record) => record.committed).length,
      })
    } catch {
      // Ignore partial files while another process is writing its journal.
    }
  }
  summaries.sort((a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0))
  return summaries.slice(0, limit)
}

export async function readLocalState(stateDir: string): Promise<LocalSyncState> {
  let text: string
  try {
    text = await readFile(stateFilePath(stateDir), 'utf8')
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return emptyLocalState()
    throw error
  }

  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('Local sync state is not valid JSON')
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Local sync state must be an object')
  }
  const state = value as Partial<LocalSyncState>
  if (state.schemaVersion !== 1) throw new Error('Local sync state schema is unsupported')
  if (state.files === null || typeof state.files !== 'object' || Array.isArray(state.files)) {
    throw new Error('Local sync state files must be an object')
  }
  return {
    schemaVersion: 1,
    appliedSnapshotId: typeof state.appliedSnapshotId === 'string' ? state.appliedSnapshotId : null,
    files: state.files,
  }
}

export async function writeLocalState(stateDir: string, state: LocalSyncState): Promise<void> {
  await mkdir(stateDir, { recursive: true })
  await atomicWriteFile(stateFilePath(stateDir), `${JSON.stringify(state, null, 2)}\n`)
}

export async function writeJournal(stateDir: string, journal: ApplyJournal): Promise<void> {
  await mkdir(join(stateDir, 'journals'), { recursive: true })
  await atomicWriteFile(journalPath(stateDir, journal.journalId), `${JSON.stringify(journal, null, 2)}\n`)
}

export async function readJournal(stateDir: string, journalId: string): Promise<ApplyJournal> {
  const text = await readFile(journalPath(stateDir, journalId), 'utf8')
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error(`Journal is not valid JSON: ${journalId}`)
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Journal is malformed: ${journalId}`)
  }
  const journal = value as Partial<ApplyJournal>
  if (
    journal.schemaVersion !== 1
    || journal.journalId !== journalId
    || typeof journal.state !== 'string'
    || !JOURNAL_STATES.has(journal.state)
    || !Array.isArray(journal.records)
    || journal.records.some((record) => (
      typeof record !== 'object'
      || record === null
      || typeof record.targetPath !== 'string'
      || typeof record.rootPath !== 'string'
      || typeof record.relativePath !== 'string'
    ))
  ) {
    throw new Error(`Journal is malformed: ${journalId}`)
  }
  return value as ApplyJournal
}
