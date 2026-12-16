import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, open, realpath, rename, stat } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { atomicWriteFile, hashRegularFile, isErrno, pathExists, sha256 } from './hash.ts'
import { collectManifestFiles, validateManifest } from './manifest.ts'
import { RootResolver } from './path-mapper.ts'
import { targetKey } from './ids.ts'
import { LockError, acquireLock, type LockHandle } from './lock.ts'
import { rollbackJournalObject } from './rollback.ts'
import { readLocalState, stateFilePath, writeJournal, writeLocalState } from './state.ts'
import { preflightPlan, verifyPlanFiles, type VerifyReport } from './verify.ts'
import { validateSyncPlan } from './planner.ts'
import { assertParentWithinRoot, isPathWithin } from './fs-safety.ts'
import type {
  BlobSource,
  LocalSyncState,
  RootMapping,
  SyncManifest,
  SyncPlan,
} from './types.ts'

export type JournalState = 'prepared' | 'committing' | 'committed' | 'rolled-back'

export interface JournalRecord {
  targetPath: string
  rootPath: string
  rootId: string
  relativePath: string
  group: string
  action: 'create' | 'update' | 'delete'
  beforeHash: string | null
  afterHash: string | null
  backupFile: string | null
  tempFile: string | null
  committed: boolean
}

export interface ApplyJournal {
  schemaVersion: 1
  journalId: string
  planId: string
  snapshotId: string
  startedAt: string
  finishedAt: string | null
  state: JournalState
  records: JournalRecord[]
  createdDirs: string[]
  previousStateFile: string | null
  previousStateExisted: boolean
}

export interface ApplyOptions {
  readonly plan: SyncPlan
  readonly manifest: SyncManifest
  readonly roots: readonly RootMapping[]
  readonly blobs: BlobSource
  readonly stateDir: string
  readonly lockStaleAfterMs?: number
  readonly now?: () => Date
}

export interface ApplyResult {
  readonly ok: boolean
  readonly journalId: string
  readonly applied: readonly string[]
  readonly rolledBack: boolean
  readonly error?: string
  readonly errorCode?: string
  readonly verify?: VerifyReport
}

async function ensureDirWithinRoot(rootPath: string, dirPath: string, createdDirs: string[]): Promise<void> {
  const rootAbs = resolve(rootPath)
  let cursor = resolve(dirPath)
  const missing: string[] = []

  for (let depth = 0; depth < 256; depth += 1) {
    try {
      const info = await stat(cursor)
      if (!info.isDirectory()) throw new Error(`NOT_A_DIRECTORY: ${cursor}`)
      break
    } catch (error) {
      if (isErrno(error, 'ENOENT')) {
        missing.push(cursor)
        const parent = dirname(cursor)
        if (parent === cursor) throw new Error(`ROOT_NOT_FOUND: ${rootAbs}`)
        cursor = parent
        continue
      }
      throw error
    }
  }

  const rootReal = await realpath(rootAbs).catch(() => {
    throw new Error(`ROOT_NOT_FOUND: ${rootAbs}`)
  })
  const ancestorReal = await realpath(cursor)
  if (!isPathWithin(rootReal, ancestorReal)) {
    throw new Error(`SYMLINK_ESCAPE: ${dirPath} resolves outside ${rootAbs}`)
  }

  missing.reverse()
  for (const dir of missing) {
    await mkdir(dir)
    createdDirs.push(dir)
  }

  const finalReal = await realpath(dirPath)
  if (!isPathWithin(rootReal, finalReal)) {
    throw new Error(`SYMLINK_ESCAPE: ${dirPath} resolves outside ${rootAbs}`)
  }
}

async function writeTempFile(path: string, bytes: Uint8Array, mode: number): Promise<void> {
  const handle = await open(path, 'wx', mode)
  try {
    await handle.writeFile(bytes)
    await handle.sync()
  } finally {
    await handle.close()
  }
}

function failureMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export async function applyPlan(options: ApplyOptions): Promise<ApplyResult> {
  const now = options.now ?? (() => new Date())
  let lock: LockHandle | undefined
  try {
    lock = await acquireLock(options.stateDir, {
      planId: options.plan.planId,
      ...(options.lockStaleAfterMs === undefined ? {} : { staleAfterMs: options.lockStaleAfterMs }),
      now: () => now().getTime(),
    })
  } catch (error) {
    return {
      ok: false,
      journalId: '',
      applied: [],
      rolledBack: false,
      error: failureMessage(error),
      errorCode: error instanceof LockError ? 'LOCKED' : 'LOCK_FAILED',
    }
  }

  let journal: ApplyJournal | undefined
  let journalWritten = false
  let previousState: LocalSyncState | undefined

  try {
    const manifestValidation = validateManifest(options.manifest)
    if (!manifestValidation.ok) {
      throw new Error(`MANIFEST_INVALID: ${manifestValidation.errors.join('; ')}`)
    }
    const planValidation = validateSyncPlan(options.plan)
    if (!planValidation.ok) {
      throw new Error(`PLAN_INVALID: ${planValidation.errors.join('; ')}`)
    }
    const plan = planValidation.plan
    if (plan.manifestSnapshotId !== options.manifest.snapshotId) {
      throw new Error('STALE_PLAN: plan snapshot does not match manifest')
    }
    if (plan.mode !== options.manifest.mode) {
      throw new Error('STALE_PLAN: plan mode does not match manifest')
    }
    const preflight = preflightPlan(plan)
    if (!preflight.ok) throw new Error(`PLAN_BLOCKED: ${preflight.reasons.join(', ')}`)

    const resolver = new RootResolver(options.roots)
    const rootById = new Map(resolver.getRoots().map((root) => [root.id, root]))
    const baselineState = await readLocalState(options.stateDir)
    const manifestFiles = collectManifestFiles(options.manifest)
    const manifestByTarget = new Map(manifestFiles.map((file) => [targetKey(file.rootId, file.relativePath), file]))
    const planByTarget = new Map(plan.entries.map((entry) => [targetKey(entry.rootId, entry.relativePath), entry]))

    if (planByTarget.size !== manifestFiles.length || manifestByTarget.size !== manifestFiles.length) {
      throw new Error('STALE_PLAN: plan entries do not match manifest files')
    }
    for (const [key, file] of manifestByTarget) {
      const entry = planByTarget.get(key)
      if (
        entry === undefined
        || entry.remoteHash !== file.hash
        || entry.group !== file.group
        || entry.id !== file.id
        || (entry.size !== undefined && entry.size !== file.size)
      ) {
        throw new Error(`STALE_PLAN: plan entry mismatch for ${key}`)
      }
    }

    const rootsToCheck = new Set(plan.entries.filter((entry) => entry.action !== 'blocked').map((entry) => entry.rootId))
    for (const rootId of rootsToCheck) {
      const root = rootById.get(rootId)
      if (root === undefined) throw new Error(`ROOT_UNMAPPED: ${rootId}`)
      const info = await stat(root.path)
      if (!info.isDirectory()) throw new Error(`ROOT_NOT_A_DIRECTORY: ${root.path}`)
      await realpath(root.path)
    }

    const blobByTarget = new Map<string, Uint8Array>()
    for (const entry of plan.entries) {
      if (entry.action !== 'create' && entry.action !== 'update' && entry.action !== 'unchanged') continue
      const key = targetKey(entry.rootId, entry.relativePath)
      const resolved = resolver.resolve(entry.rootId, entry.relativePath)
      if (!resolved.ok) throw new Error(`${resolved.code}: ${resolved.message}`)
      if (entry.remoteHash === undefined) throw new Error(`MISSING_REMOTE_HASH: ${key}`)
      const root = rootById.get(entry.rootId)
      if (root === undefined) throw new Error(`ROOT_UNMAPPED: ${entry.rootId}`)
      if (entry.targetPath !== undefined && entry.targetPath !== resolved.absolutePath) {
        throw new Error(`STALE_PLAN_TARGET: ${key}`)
      }
      await assertParentWithinRoot(root.path, resolved.absolutePath)
      const current = await hashRegularFile(resolved.absolutePath)

      if (entry.action === 'create') {
        if (current !== undefined) throw new Error(`STALE_PLAN_TARGET: ${key} appeared after planning`)
      } else if (entry.action === 'update') {
        const overwriteEntry = entry.reason === 'OVERWRITE_UNMANAGED' || entry.reason === 'OVERWRITE_MODIFIED'
        if (
          current === undefined
          || entry.localHash === undefined
          || current !== entry.localHash
          || (!overwriteEntry && baselineState.files[key]?.hash !== entry.localHash)
        ) {
          throw new Error(`STALE_PLAN_TARGET: ${key} changed after planning`)
        }
      } else if (current !== entry.remoteHash) {
        throw new Error(`STALE_PLAN_TARGET: ${key} changed after planning`)
      }

      if (entry.action === 'create' || entry.action === 'update') {
        const bytes = await options.blobs.read(entry.remoteHash)
        const manifestFile = manifestByTarget.get(key)
        if (manifestFile === undefined) throw new Error(`STALE_PLAN: missing manifest file for ${key}`)
        if (bytes.byteLength !== manifestFile.size) {
          throw new Error(`BLOB_SIZE_MISMATCH: ${entry.remoteHash}`)
        }
        if (sha256(bytes) !== entry.remoteHash) {
          throw new Error(`BLOB_HASH_MISMATCH: ${entry.remoteHash}`)
        }
        blobByTarget.set(key, bytes)
      }
    }

    const startedAt = now().toISOString()
    const journalId = `txn-${now().getTime()}-${randomUUID().slice(0, 8)}`
    const records: JournalRecord[] = plan.entries
      .filter((entry) => entry.action === 'create' || entry.action === 'update')
      .map((entry) => {
        const resolved = resolver.resolve(entry.rootId, entry.relativePath)
        if (!resolved.ok) throw new Error(`${resolved.code}: ${resolved.message}`)
        const root = rootById.get(entry.rootId)
        if (root === undefined) throw new Error(`ROOT_UNMAPPED: ${entry.rootId}`)
        return {
          targetPath: entry.targetPath ?? resolved.absolutePath,
          rootPath: resolve(root.path),
          rootId: entry.rootId,
          relativePath: entry.relativePath,
          group: entry.group,
          action: entry.action as 'create' | 'update',
          beforeHash: entry.action === 'update' ? (entry.localHash ?? null) : null,
          afterHash: entry.remoteHash ?? null,
          backupFile: null,
          tempFile: null,
          committed: false,
        }
      })

    journal = {
      schemaVersion: 1,
      journalId,
      planId: plan.planId,
      snapshotId: options.manifest.snapshotId,
      startedAt,
      finishedAt: null,
      state: 'prepared',
      records,
      createdDirs: [],
      previousStateFile: null,
      previousStateExisted: false,
    }
    await writeJournal(options.stateDir, journal)
    journalWritten = true

    const backupDir = join(options.stateDir, 'backups', journalId)
    await mkdir(backupDir, { recursive: true })
    journal.state = 'committing'
    await writeJournal(options.stateDir, journal)

    const planEntriesByTarget = new Map(plan.entries.map((entry) => [targetKey(entry.rootId, entry.relativePath), entry]))
    for (let index = 0; index < journal.records.length; index += 1) {
      const record = journal.records[index]
      if (record === undefined) continue
      const key = targetKey(record.rootId, record.relativePath)
      const entry = planEntriesByTarget.get(key)
      if (entry === undefined) throw new Error(`INTERNAL: missing plan entry ${key}`)
      const resolved = resolver.resolve(record.rootId, record.relativePath)
      if (!resolved.ok) throw new Error(`${resolved.code}: ${resolved.message}`)
      const root = resolver.getRoots().find((candidate) => candidate.id === record.rootId)
      if (root === undefined) throw new Error(`ROOT_UNMAPPED: ${record.rootId}`)
      const bytes = blobByTarget.get(key)
      if (bytes === undefined) throw new Error(`INTERNAL: missing blob for ${key}`)

      await ensureDirWithinRoot(root.path, dirname(record.targetPath), journal.createdDirs)
      await writeJournal(options.stateDir, journal)

      if (record.action === 'update') {
        const current = await hashRegularFile(record.targetPath)
        if (current === undefined || record.beforeHash === null || current !== record.beforeHash) {
          throw new Error(`STALE_PLAN_TARGET: ${key} changed after planning`)
        }
        const backupFile = join(backupDir, `${index}-${basename(record.targetPath)}.bak`)
        await copyFile(record.targetPath, backupFile)
        if (await hashRegularFile(backupFile) !== record.beforeHash) {
          throw new Error(`BACKUP_VERIFY_FAILED: ${key}`)
        }
        record.backupFile = backupFile
        await writeJournal(options.stateDir, journal)
      } else {
        const current = await hashRegularFile(record.targetPath)
        if (current !== undefined) throw new Error(`STALE_PLAN_TARGET: ${key} appeared after planning`)
      }

      const tempFile = join(dirname(record.targetPath), `.dsh-config-sync-${journalId}-${index}.tmp`)
      record.tempFile = tempFile
      await writeJournal(options.stateDir, journal)
      const mode = record.action === 'update'
        ? (await stat(record.targetPath)).mode & 0o777
        : 0o666
      await writeTempFile(tempFile, bytes, mode)

      const currentBeforeRename = await hashRegularFile(record.targetPath)
      if (record.action === 'create') {
        if (currentBeforeRename !== undefined) throw new Error(`STALE_PLAN_TARGET: ${key} appeared before rename`)
      } else if (currentBeforeRename !== record.beforeHash) {
        throw new Error(`STALE_PLAN_TARGET: ${key} changed before rename`)
      }

      await rename(tempFile, record.targetPath)
      record.tempFile = null
      record.committed = true
      await writeJournal(options.stateDir, journal)
    }

    const verify = await verifyPlanFiles(plan, options.roots)
    if (!verify.ok) {
      const failed = verify.checks.filter((item) => !item.ok).map((item) => `${item.code}:${item.target ?? ''}`)
      throw new Error(`VERIFY_FAILED: ${failed.join(', ')}`)
    }

    previousState = await readLocalState(options.stateDir)
    const previousStateExisted = await pathExists(stateFilePath(options.stateDir))
    const previousStateFile = join(backupDir, 'state.before.json')
    await atomicWriteFile(previousStateFile, `${JSON.stringify(previousState, null, 2)}\n`)
    journal.previousStateFile = previousStateFile
    journal.previousStateExisted = previousStateExisted
    await writeJournal(options.stateDir, journal)

    const appliedAt = now().toISOString()
    const nextFiles: Record<string, {
      group: string
      rootId: string
      relativePath: string
      hash: string
      appliedAt: string
    }> = { ...previousState.files }
    for (const file of manifestFiles) {
      nextFiles[targetKey(file.rootId, file.relativePath)] = {
        group: file.group,
        rootId: file.rootId,
        relativePath: file.relativePath,
        hash: file.hash,
        appliedAt,
      }
    }
    await writeLocalState(options.stateDir, {
      schemaVersion: 1,
      appliedSnapshotId: options.manifest.snapshotId,
      files: nextFiles,
    })

    journal.state = 'committed'
    journal.finishedAt = now().toISOString()
    await writeJournal(options.stateDir, journal)

    return {
      ok: true,
      journalId,
      applied: journal.records.map((record) => record.targetPath),
      rolledBack: false,
      verify,
    }
  } catch (error) {
    let rolledBack = false
    let rollbackError = ''
    if (journalWritten && journal !== undefined) {
      try {
        const result = await rollbackJournalObject(options.stateDir, journal, { now })
        rolledBack = result.ok
        if (!result.ok) rollbackError = result.error ?? 'rollback failed'
      } catch (rollbackFailure) {
        rollbackError = failureMessage(rollbackFailure)
      }
    }
    const message = failureMessage(error)
    const errorCode = rollbackError.length > 0 ? 'ROLLBACK_FAILED' : undefined
    return {
      ok: false,
      journalId: journal?.journalId ?? '',
      applied: [],
      rolledBack,
      error: rollbackError.length > 0 ? `${message}; rollback: ${rollbackError}` : message,
      ...(errorCode === undefined ? {} : { errorCode }),
    }
  } finally {
    if (lock !== undefined) await lock.release().catch(() => undefined)
  }
}
