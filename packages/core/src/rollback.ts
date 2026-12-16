import { readFile, rmdir, rm, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { IO_CONCURRENCY, mapLimit } from './async.ts'
import { PathSafety, assertParentWithinRoot, isPathWithin } from './fs-safety.ts'
import { atomicWriteFile, hashRegularFile, isErrno, pathExists, sha256 } from './hash.ts'
import { canonicalizeRelativePath } from './path-mapper.ts'
import { LockError, acquireLock, type LockHandle } from './lock.ts'
import { pruneHistory, readJournal, stateFilePath, writeJournal } from './state.ts'
import type { ApplyJournal, JournalRecord } from './apply.ts'
import type { RootMapping } from './types.ts'

export interface RollbackOptions { readonly force?: boolean; readonly now?: () => Date; readonly roots?: readonly RootMapping[] }
export interface RollbackResult {
  readonly ok: boolean; readonly journalId: string; readonly restored: readonly string[]; readonly removed: readonly string[]
  readonly error?: string; readonly errorCode?: string
}
type Disposition = 'skip' | 'restore-update' | 'remove-create'
interface PreparedWork { readonly record: JournalRecord; readonly disposition: Disposition; readonly backupBytes?: Uint8Array; readonly backupMode?: number }
const failureMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error))

function recordRootPath(record: JournalRecord): string {
  if (typeof record.rootPath !== 'string' || record.rootPath.length === 0) throw new Error(`JOURNAL_MALFORMED: record is missing rootPath (${record.targetPath})`)
  return resolve(record.rootPath)
}

async function readBackup(record: JournalRecord): Promise<Uint8Array> {
  if (record.backupFile === null) throw new Error(`MISSING_BACKUP: ${record.targetPath}`)
  const bytes = await readFile(record.backupFile)
  if (record.beforeHash === null) throw new Error(`MISSING_BEFORE_HASH: ${record.targetPath}`)
  if (sha256(bytes) !== record.beforeHash) throw new Error(`BACKUP_HASH_MISMATCH: ${record.backupFile}`)
  return bytes
}

async function classifyRecord(record: JournalRecord, force: boolean): Promise<Disposition> {
  const current = await hashRegularFile(record.targetPath)
  if (record.action === 'delete') {
    if (record.committed) throw new Error(`DELETE_ROLLBACK_NOT_SUPPORTED: ${record.targetPath}`)
    return 'skip'
  }
  let touchesTarget = record.committed
  if (!touchesTarget && record.tempFile !== null) {
    const tempStillExists = await pathExists(record.tempFile)
    if (record.afterHash !== null && current === record.afterHash) touchesTarget = true
    else if (!tempStillExists && current !== undefined) touchesTarget = true
  }
  if (!touchesTarget) return 'skip'
  if (record.action === 'update') {
    if (current === record.beforeHash) return 'skip'
    if (current === undefined || current === record.afterHash || force) return 'restore-update'
    throw new Error(`ROLLBACK_TARGET_MODIFIED: ${record.targetPath}`)
  }
  if (record.action === 'create') {
    if (current === undefined) return 'skip'
    if (current === record.afterHash || force) return 'remove-create'
    throw new Error(`ROLLBACK_TARGET_MODIFIED: ${record.targetPath}`)
  }
  throw new Error(`UNSUPPORTED_ROLLBACK_ACTION: ${String(record.action)}`)
}

function validateJournalPaths(stateDir: string, journal: ApplyJournal, roots: readonly RootMapping[] | undefined): Map<JournalRecord, string> {
  const backupRoot = resolve(join(stateDir, 'backups', journal.journalId))
  const rootPaths = new Map<JournalRecord, string>()
  const allowedRoots = new Map<string, string>()
  if (roots !== undefined) for (const root of roots) if (root.confirmed) allowedRoots.set(root.id, resolve(root.path))
  for (const record of journal.records) {
    const rootPath = recordRootPath(record)
    const rel = canonicalizeRelativePath(record.relativePath)
    if (!rel.ok || rel.path !== record.relativePath) throw new Error(`JOURNAL_MALFORMED: invalid relativePath (${record.relativePath})`)
    const expectedTarget = resolve(rootPath, ...rel.path.split('/'))
    if (resolve(record.targetPath) !== expectedTarget || expectedTarget === rootPath) {
      throw new Error(`JOURNAL_MALFORMED: targetPath does not match rootId/relativePath (${record.targetPath})`)
    }
    if (roots !== undefined && allowedRoots.get(record.rootId) !== rootPath) throw new Error(`JOURNAL_ROOT_MISMATCH: ${record.rootId}`)
    if (record.tempFile !== null) {
      const temp = resolve(record.tempFile)
      if (temp === rootPath || !isPathWithin(rootPath, temp)) throw new Error(`JOURNAL_MALFORMED: tempFile is outside its root (${record.tempFile})`)
    }
    if (record.backupFile !== null) {
      const backup = resolve(record.backupFile)
      if (backup === backupRoot || !isPathWithin(backupRoot, backup)) throw new Error(`JOURNAL_MALFORMED: backupFile is outside the journal backup directory (${record.backupFile})`)
    }
    rootPaths.set(record, rootPath)
  }
  const allowed = [...new Set(rootPaths.values())]
  for (const dir of journal.createdDirs) {
    const dirAbs = resolve(dir)
    if (!allowed.some((rootPath) => dirAbs !== rootPath && isPathWithin(rootPath, dirAbs))) {
      throw new Error(`JOURNAL_MALFORMED: created directory is outside its roots (${dir})`)
    }
  }
  if (journal.previousStateFile !== null) {
    const stateBackup = resolve(journal.previousStateFile)
    if (stateBackup === backupRoot || !isPathWithin(backupRoot, stateBackup)) {
      throw new Error('JOURNAL_MALFORMED: previousStateFile is outside the journal backup directory')
    }
  }
  return rootPaths
}

export async function rollbackJournalObject(stateDir: string, journal: ApplyJournal, options: RollbackOptions = {}): Promise<RollbackResult> {
  const now = options.now ?? (() => new Date())
  if (journal.state === 'rolled-back') return { ok: true, journalId: journal.journalId, restored: [], removed: [] }
  const force = options.force === true
  try {
    const rootPaths = validateJournalPaths(stateDir, journal, options.roots)
    const safety = new PathSafety()
    const work = await mapLimit([...journal.records].reverse(), IO_CONCURRENCY, async (record): Promise<PreparedWork> => {
      const disposition = await classifyRecord(record, force)
      const rootPath = rootPaths.get(record)!
      if (disposition !== 'skip') await safety.assertParent(rootPath, record.targetPath)
      if (disposition !== 'restore-update') return { record, disposition }
      if (record.backupFile === null) throw new Error(`MISSING_BACKUP: ${record.targetPath}`)
      const backupBytes = await readBackup(record)
      return { record, disposition, backupBytes, backupMode: (await stat(record.backupFile)).mode & 0o777 }
    })
    const restored: string[] = []
    const removed: string[] = []
    for (const item of work) {
      const record = item.record
      const rootPath = rootPaths.get(record)!
      if (item.disposition === 'restore-update') {
        if (await classifyRecord(record, force) === 'restore-update') {
          await assertParentWithinRoot(rootPath, record.targetPath)
          await atomicWriteFile(record.targetPath, item.backupBytes!, item.backupMode)
          if (await hashRegularFile(record.targetPath) !== record.beforeHash) throw new Error(`ROLLBACK_VERIFY_FAILED: ${record.targetPath}`)
          await assertParentWithinRoot(rootPath, record.targetPath)
          restored.push(record.targetPath)
        }
      } else if (item.disposition === 'remove-create') {
        if (await classifyRecord(record, force) === 'remove-create') {
          await assertParentWithinRoot(rootPath, record.targetPath)
          await rm(record.targetPath, { force: true })
          if (await pathExists(record.targetPath)) throw new Error(`ROLLBACK_REMOVE_FAILED: ${record.targetPath}`)
          await assertParentWithinRoot(rootPath, record.targetPath)
          removed.push(record.targetPath)
        }
      }
      if (record.tempFile !== null) {
        await assertParentWithinRoot(rootPath, record.tempFile)
        await rm(record.tempFile, { force: true }).catch(() => undefined)
        record.tempFile = null
      }
    }
    for (const dir of [...journal.createdDirs].reverse()) {
      try { await rmdir(dir) } catch (error) {
        if (!isErrno(error, 'ENOENT') && !isErrno(error, 'ENOTEMPTY') && !isErrno(error, 'EEXIST')) throw error
      }
    }
    if (journal.previousStateFile !== null) {
      if (journal.previousStateExisted) await atomicWriteFile(stateFilePath(stateDir), await readFile(journal.previousStateFile))
      else await rm(stateFilePath(stateDir), { force: true })
    }
    journal.state = 'rolled-back'
    journal.finishedAt = now().toISOString()
    await writeJournal(stateDir, journal)
    await pruneHistory(stateDir).catch(() => undefined)
    return { ok: true, journalId: journal.journalId, restored, removed }
  } catch (error) {
    return { ok: false, journalId: journal.journalId, restored: [], removed: [], error: failureMessage(error) }
  }
}

export async function rollbackJournal(stateDir: string, journalId: string, options: RollbackOptions = {}): Promise<RollbackResult> {
  let lock: LockHandle | undefined
  try {
    lock = await acquireLock(stateDir, { planId: `rollback:${journalId}` })
  } catch (error) {
    return {
      ok: false, journalId, restored: [], removed: [], error: failureMessage(error),
      errorCode: error instanceof LockError ? 'LOCKED' : 'LOCK_FAILED',
    }
  }
  try {
    return await rollbackJournalObject(stateDir, await readJournal(stateDir, journalId), options)
  } catch (error) {
    return { ok: false, journalId, restored: [], removed: [], error: failureMessage(error) }
  } finally {
    await lock.release().catch(() => undefined)
  }
}
