import { readFile, rmdir, rm, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { atomicWriteFile, hashRegularFile, isErrno, pathExists, sha256 } from './hash.ts'
import { LockError, acquireLock, type LockHandle } from './lock.ts'
import { assertParentWithinRoot } from './fs-safety.ts'
import { readJournal, stateFilePath, writeJournal } from './state.ts'
import type { ApplyJournal, JournalRecord } from './apply.ts'

export interface RollbackOptions {
  readonly force?: boolean
  readonly now?: () => Date
}

export interface RollbackResult {
  readonly ok: boolean
  readonly journalId: string
  readonly restored: readonly string[]
  readonly removed: readonly string[]
  readonly error?: string
  readonly errorCode?: string
}

type Disposition = 'skip' | 'restore-update' | 'remove-create'

function failureMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function recordRootPath(record: JournalRecord): string {
  if (typeof record.rootPath !== 'string' || record.rootPath.length === 0) {
    throw new Error(`JOURNAL_MALFORMED: record is missing rootPath (${record.targetPath})`)
  }
  return resolve(record.rootPath)
}

async function readBackup(record: JournalRecord): Promise<Uint8Array> {
  if (record.backupFile === null) throw new Error(`MISSING_BACKUP: ${record.targetPath}`)
  const bytes = await readFile(record.backupFile)
  if (record.beforeHash === null) throw new Error(`MISSING_BEFORE_HASH: ${record.targetPath}`)
  if (sha256(bytes) !== record.beforeHash) throw new Error(`BACKUP_HASH_MISMATCH: ${record.backupFile}`)
  return bytes
}

/**
 * Classifies one record for rollback. Besides explicit committed records, this
 * also recognizes a crash after rename but before the post-rename journal write:
 * the temp file is recorded but the target already contains afterHash (or the
 * temp file was consumed by the rename).
 */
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
    // A previous rollback attempt may already have restored this file.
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

export async function rollbackJournalObject(
  stateDir: string,
  journal: ApplyJournal,
  options: RollbackOptions = {},
): Promise<RollbackResult> {
  const now = options.now ?? (() => new Date())
  if (journal.state === 'rolled-back') {
    return { ok: true, journalId: journal.journalId, restored: [], removed: [] }
  }

  const force = options.force === true

  try {
    // Preflight every record before touching anything: refuse to clobber files
    // that changed after this transaction, unless the caller explicitly forces it.
    const work: Array<{ record: JournalRecord; disposition: Disposition }> = []
    for (const record of [...journal.records].reverse()) {
      const disposition = await classifyRecord(record, force)
      if (disposition !== 'skip') {
        await assertParentWithinRoot(recordRootPath(record), record.targetPath)
      }
      if (disposition === 'restore-update') {
        if (record.backupFile === null) throw new Error(`MISSING_BACKUP: ${record.targetPath}`)
        await readBackup(record)
      }
      work.push({ record, disposition })
    }

    const restored: string[] = []
    const removed: string[] = []

    for (const item of work) {
      const record = item.record
      if (item.disposition === 'restore-update') {
        // Re-check immediately before writing; another writer may have changed it.
        if (await classifyRecord(record, force) === 'restore-update') {
          const bytes = await readBackup(record)
          await assertParentWithinRoot(recordRootPath(record), record.targetPath)
          const currentMode = await stat(record.targetPath).then((info) => info.mode & 0o777).catch((error) => {
            if (isErrno(error, 'ENOENT') && record.backupFile !== null) {
              return stat(record.backupFile).then((info) => info.mode & 0o777)
            }
            throw error
          })
          await atomicWriteFile(record.targetPath, bytes, currentMode)
          if (await hashRegularFile(record.targetPath) !== record.beforeHash) {
            throw new Error(`ROLLBACK_VERIFY_FAILED: ${record.targetPath}`)
          }
          restored.push(record.targetPath)
        }
      } else if (item.disposition === 'remove-create') {
        if (await classifyRecord(record, force) === 'remove-create') {
          await assertParentWithinRoot(recordRootPath(record), record.targetPath)
          await rm(record.targetPath, { force: true })
          if (await pathExists(record.targetPath)) {
            throw new Error(`ROLLBACK_REMOVE_FAILED: ${record.targetPath}`)
          }
          removed.push(record.targetPath)
        }
      }
      if (record.tempFile !== null) {
        await assertParentWithinRoot(recordRootPath(record), record.tempFile)
        await rm(record.tempFile, { force: true }).catch(() => undefined)
        record.tempFile = null
      }
    }

    for (const dir of [...journal.createdDirs].reverse()) {
      try {
        await rmdir(dir)
      } catch (error) {
        if (!isErrno(error, 'ENOENT') && !isErrno(error, 'ENOTEMPTY') && !isErrno(error, 'EEXIST')) throw error
      }
    }

    if (journal.previousStateFile !== null) {
      if (journal.previousStateExisted) {
        const bytes = await readFile(journal.previousStateFile)
        await atomicWriteFile(stateFilePath(stateDir), bytes)
      } else {
        await rm(stateFilePath(stateDir), { force: true })
      }
    }

    journal.state = 'rolled-back'
    journal.finishedAt = now().toISOString()
    await writeJournal(stateDir, journal)

    return { ok: true, journalId: journal.journalId, restored, removed }
  } catch (error) {
    return {
      ok: false,
      journalId: journal.journalId,
      restored: [],
      removed: [],
      error: failureMessage(error),
    }
  }
}

export async function rollbackJournal(
  stateDir: string,
  journalId: string,
  options: RollbackOptions = {},
): Promise<RollbackResult> {
  let lock: LockHandle | undefined
  try {
    lock = await acquireLock(stateDir, { planId: `rollback:${journalId}` })
  } catch (error) {
    return {
      ok: false,
      journalId,
      restored: [],
      removed: [],
      error: failureMessage(error),
      errorCode: error instanceof LockError ? 'LOCKED' : 'LOCK_FAILED',
    }
  }

  try {
    const journal = await readJournal(stateDir, journalId)
    return await rollbackJournalObject(stateDir, journal, options)
  } catch (error) {
    return {
      ok: false,
      journalId,
      restored: [],
      removed: [],
      error: failureMessage(error),
    }
  } finally {
    await lock.release().catch(() => undefined)
  }
}
