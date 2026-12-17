import { randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { copyFile, lstat, mkdir, open, realpath, rename, rm, rmdir, stat } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { IO_CONCURRENCY, mapLimit } from './async.ts'
import { PathSafety, assertParentWithinRoot, isPathWithin } from './fs-safety.ts'
import { atomicWriteFile, hashRegularFile, isErrno, pathExists, sha256 } from './hash.ts'
import { collectManifestFiles, validateManifest } from './manifest.ts'
import { RootResolver } from './path-mapper.ts'
import { targetKey } from './ids.ts'
import { LockError, acquireLock, type LockHandle } from './lock.ts'
import { rollbackJournalObject } from './rollback.ts'
import { pruneHistory, readLocalState, stateFilePath, writeJournal, writeLocalState } from './state.ts'
import { preflightPlan, verifyPlanFiles, type VerifyReport } from './verify.ts'
import { validateSyncPlan } from './planner.ts'
import type { BlobSource, RootMapping, SyncManifest, SyncPlan } from './types.ts'

export type JournalState = 'prepared' | 'committing' | 'committed' | 'rolled-back'
export interface JournalRecord {
  targetPath: string; rootPath: string; rootId: string; relativePath: string; group: string
  action: 'create' | 'update' | 'delete'; beforeHash: string | null; afterHash: string | null
  backupFile: string | null; tempFile: string | null; committed: boolean
}
export interface ApplyJournal {
  schemaVersion: 1; journalId: string; planId: string; snapshotId: string; startedAt: string
  finishedAt: string | null; state: JournalState; records: JournalRecord[]; createdDirs: string[]
  previousStateFile: string | null; previousStateExisted: boolean
}
export interface ApplyOptions {
  readonly plan: SyncPlan; readonly manifest: SyncManifest; readonly roots: readonly RootMapping[]
  readonly blobs: BlobSource; readonly stateDir: string; readonly lockStaleAfterMs?: number; readonly now?: () => Date
}
export interface ApplyResult {
  readonly ok: boolean; readonly journalId: string; readonly applied: readonly string[]; readonly rolledBack: boolean
  readonly error?: string; readonly errorCode?: string; readonly verify?: VerifyReport
}

async function ensureDirWithinRoot(rootPath: string, dirPath: string, createdDirs: string[], safety: PathSafety): Promise<void> {
  const rootAbs = resolve(rootPath)
  const dirAbs = resolve(dirPath)
  if (safety.knowsDirectory(dirAbs)) return
  if (dirAbs !== rootAbs && !isPathWithin(rootAbs, dirAbs)) throw new Error(`SYMLINK_ESCAPE: ${dirPath} resolves outside ${rootPath}`)
  const rootReal = await safety.rootReal(rootAbs)
  const missing: string[] = []
  let cursor = dirAbs
  for (let depth = 0; depth < 256; depth += 1) {
    if (safety.knowsDirectory(cursor)) break
    try {
      const info = await stat(cursor)
      if (!info.isDirectory()) throw new Error(`NOT_A_DIRECTORY: ${cursor}`)
      break
    } catch (error) {
      if (!isErrno(error, 'ENOENT')) throw error
      missing.push(cursor)
      const parent = dirname(cursor)
      if (parent === cursor) throw new Error(`ROOT_NOT_FOUND: ${rootAbs}`)
      cursor = parent
    }
  }
  if (missing.length > 0) {
    const ancestorReal = await realpath(cursor)
    if (!isPathWithin(rootReal, ancestorReal)) throw new Error(`SYMLINK_ESCAPE: ${dirPath} resolves outside ${rootAbs}`)
    missing.reverse()
    for (const dir of missing) { await mkdir(dir); createdDirs.push(dir) }
  }
  const finalReal = await realpath(dirAbs)
  if (!isPathWithin(rootReal, finalReal)) throw new Error(`SYMLINK_ESCAPE: ${dirPath} resolves outside ${rootAbs}`)
  safety.remember(dirAbs, finalReal)
}

const NOFOLLOW = typeof (constants as { O_NOFOLLOW?: number }).O_NOFOLLOW === 'number'
  ? (constants as { O_NOFOLLOW: number }).O_NOFOLLOW
  : 0

async function writeTempFile(path: string, bytes: Uint8Array, mode: number): Promise<{ dev: number; ino: number }> {
  const handle = await open(path, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | NOFOLLOW, mode)
  try {
    await handle.writeFile(bytes)
    await handle.chmod(mode)
    await handle.sync()
    const info = await handle.stat()
    return { dev: info.dev, ino: info.ino }
  } finally { await handle.close() }
}

const failureMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error))

interface ManifestFileLike { readonly rootId: string; readonly relativePath: string; readonly hash: string }

/**
 * A selected profile package may point at the portable local-plugin-sources copy.
 * Refuse to write that pointer unless the plugin manifest and its exported English
 * locale are part of the same selection, otherwise DSH metadata resolution later
 * scans a directory that this transaction never created.
 */
async function assertLinkedLocalPluginsComplete(
  manifestFiles: readonly ManifestFileLike[],
  manifestByTarget: ReadonlyMap<string, ManifestFileLike>,
  blobByTarget: ReadonlyMap<string, Uint8Array>,
  blobs: BlobSource,
): Promise<void> {
  const profilePackages = manifestFiles.filter((file) => file.rootId === 'profileRoot' && file.relativePath === 'package.json')
  for (const profileFile of profilePackages) {
    const key = targetKey(profileFile.rootId, profileFile.relativePath)
    const bytes = blobByTarget.get(key) ?? await blobs.read(profileFile.hash)
    let parsed: unknown
    try { parsed = JSON.parse(Buffer.from(bytes).toString('utf8')) } catch { continue }
    const dependencies = parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as { dependencies?: unknown }).dependencies
      : undefined
    if (dependencies === null || typeof dependencies !== 'object' || Array.isArray(dependencies)) continue
    for (const [name, spec] of Object.entries(dependencies as Record<string, unknown>)) {
      if (typeof spec !== 'string') continue
      const match = /^link:\.\.\/\.\.\/local-plugin-sources\/(.+)$/.exec(spec.trim())
      if (match === null) continue
      const pluginName = match[1]!
      const packageRelative = `local-plugin-sources/${pluginName}/package.json`
      const packageKey = targetKey('dshHome', packageRelative)
      const packageEntry = manifestByTarget.get(packageKey)
      if (packageEntry === undefined) {
        throw new Error(`LINKED_PLUGIN_INCOMPLETE: profile dependency "${name}" links to local-plugin-sources/${pluginName}, but ${packageRelative} is not included in this apply selection`)
      }
      const packageBytes = blobByTarget.get(packageKey) ?? await blobs.read(packageEntry.hash)
      let pluginPackage: { exports?: unknown }
      try { pluginPackage = JSON.parse(Buffer.from(packageBytes).toString('utf8')) as { exports?: unknown } } catch { continue }
      const exportsField = pluginPackage.exports
      if (exportsField === null || typeof exportsField !== 'object' || Array.isArray(exportsField)) continue
      if (!Object.prototype.hasOwnProperty.call(exportsField, './locale/*.json')) continue
      const englishRelative = `local-plugin-sources/${pluginName}/locale/en.json`
      if (!manifestByTarget.has(targetKey('dshHome', englishRelative))) {
        throw new Error(`LINKED_PLUGIN_INCOMPLETE: profile dependency "${name}" links to local-plugin-sources/${pluginName}, but ${englishRelative} is not included in this apply selection; include the complete local plugin source`)
      }
    }
  }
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
      ok: false, journalId: '', applied: [], rolledBack: false, error: failureMessage(error),
      errorCode: error instanceof LockError ? 'LOCKED' : 'LOCK_FAILED',
    }
  }
  let journal: ApplyJournal | undefined
  let journalWritten = false
  let backupDir = ''
  try {
    const manifestValidation = validateManifest(options.manifest)
    if (!manifestValidation.ok) throw new Error(`MANIFEST_INVALID: ${manifestValidation.errors.join('; ')}`)
    const planValidation = validateSyncPlan(options.plan)
    if (!planValidation.ok) throw new Error(`PLAN_INVALID: ${planValidation.errors.join('; ')}`)
    const plan = planValidation.plan
    if (plan.manifestSnapshotId !== options.manifest.snapshotId) throw new Error('STALE_PLAN: plan snapshot does not match manifest')
    if (plan.mode !== options.manifest.mode) throw new Error('STALE_PLAN: plan mode does not match manifest')
    const preflight = preflightPlan(plan)
    if (!preflight.ok) throw new Error(`PLAN_BLOCKED: ${preflight.reasons.join(', ')}`)

    const resolver = new RootResolver(options.roots)
    const safety = new PathSafety()
    const baselineState = await readLocalState(options.stateDir)
    const previousStateExisted = await pathExists(stateFilePath(options.stateDir))
    const manifestFiles = collectManifestFiles(options.manifest)
    const manifestByTarget = new Map(manifestFiles.map((file) => [targetKey(file.rootId, file.relativePath), file]))
    const planByTarget = new Map(plan.entries.map((entry) => [targetKey(entry.rootId, entry.relativePath), entry]))
    if (planByTarget.size !== manifestFiles.length || manifestByTarget.size !== manifestFiles.length) {
      throw new Error('STALE_PLAN: plan entries do not match manifest files')
    }
    for (const [key, file] of manifestByTarget) {
      const entry = planByTarget.get(key)
      if (entry === undefined || entry.remoteHash !== file.hash || entry.group !== file.group
        || entry.id !== file.id || (entry.size !== undefined && entry.size !== file.size)) {
        throw new Error(`STALE_PLAN: plan entry mismatch for ${key}`)
      }
    }

    const rootsToCheck = new Set(plan.entries.filter((entry) => entry.action !== 'blocked').map((entry) => entry.rootId))
    await Promise.all([...rootsToCheck].map(async (rootId) => {
      const root = resolver.getRoot(rootId)
      if (root === undefined) throw new Error(`ROOT_UNMAPPED: ${rootId}`)
      await safety.rootReal(root.path)
    }))

    const targetEntries = plan.entries.filter((entry) => entry.action === 'create' || entry.action === 'update' || entry.action === 'unchanged')
    const blobByTarget = new Map<string, Uint8Array>()
    const prechecked = await mapLimit(targetEntries, IO_CONCURRENCY, async (entry) => {
      const key = targetKey(entry.rootId, entry.relativePath)
      const resolved = resolver.resolve(entry.rootId, entry.relativePath)
      if (!resolved.ok) throw new Error(`${resolved.code}: ${resolved.message}`)
      if (entry.remoteHash === undefined) throw new Error(`MISSING_REMOTE_HASH: ${key}`)
      const root = resolver.getRoot(entry.rootId)
      if (root === undefined) throw new Error(`ROOT_UNMAPPED: ${entry.rootId}`)
      if (entry.targetPath !== undefined && entry.targetPath !== resolved.absolutePath) throw new Error(`STALE_PLAN_TARGET: ${key}`)
      await safety.assertParent(root.path, resolved.absolutePath)
      const current = await hashRegularFile(resolved.absolutePath)
      if (entry.action === 'create') {
        if (current !== undefined) throw new Error(`STALE_PLAN_TARGET: ${key} appeared after planning`)
      } else if (entry.action === 'update') {
        const overwriteEntry = entry.reason === 'OVERWRITE_UNMANAGED' || entry.reason === 'OVERWRITE_MODIFIED'
        if (current === undefined || entry.localHash === undefined || current !== entry.localHash
          || (!overwriteEntry && baselineState.files[key]?.hash !== entry.localHash)) {
          throw new Error(`STALE_PLAN_TARGET: ${key} changed after planning`)
        }
      } else if (current !== entry.remoteHash) throw new Error(`STALE_PLAN_TARGET: ${key} changed after planning`)
      if (entry.action === 'unchanged') return { key, bytes: undefined as Uint8Array | undefined }
      const bytes = await options.blobs.read(entry.remoteHash)
      const manifestFile = manifestByTarget.get(key)
      if (manifestFile === undefined) throw new Error(`STALE_PLAN: missing manifest file for ${key}`)
      if (bytes.byteLength !== manifestFile.size) throw new Error(`BLOB_SIZE_MISMATCH: ${entry.remoteHash}`)
      if (sha256(bytes) !== entry.remoteHash) throw new Error(`BLOB_HASH_MISMATCH: ${entry.remoteHash}`)
      return { key, bytes }
    })
    for (const item of prechecked) if (item.bytes !== undefined) blobByTarget.set(item.key, item.bytes)
    await assertLinkedLocalPluginsComplete(manifestFiles, manifestByTarget, blobByTarget, options.blobs)

    const startedAt = now().toISOString()
    const journalId = `txn-${now().getTime()}-${randomUUID().slice(0, 8)}`
    backupDir = join(options.stateDir, 'backups', journalId)
    await mkdir(backupDir, { recursive: true })
    const previousStateFile = join(backupDir, 'state.before.json')
    await atomicWriteFile(previousStateFile, `${JSON.stringify(baselineState, null, 2)}\n`)
    const records: JournalRecord[] = []
    let index = 0
    for (const entry of plan.entries) {
      if (entry.action !== 'create' && entry.action !== 'update') continue
      const resolved = resolver.resolve(entry.rootId, entry.relativePath)
      if (!resolved.ok) throw new Error(`${resolved.code}: ${resolved.message}`)
      const root = resolver.getRoot(entry.rootId)
      if (root === undefined) throw new Error(`ROOT_UNMAPPED: ${entry.rootId}`)
      const targetPath = entry.targetPath ?? resolved.absolutePath
      records.push({
        targetPath, rootPath: resolve(root.path), rootId: entry.rootId, relativePath: entry.relativePath, group: entry.group,
        action: entry.action as 'create' | 'update',
        beforeHash: entry.action === 'update' ? (entry.localHash ?? null) : null,
        afterHash: entry.remoteHash ?? null,
        backupFile: entry.action === 'update' ? join(backupDir, `${index}-${basename(targetPath)}.bak`) : null,
        tempFile: join(dirname(targetPath), `.dsh-config-sync-${journalId}-${index}.tmp`),
        committed: false,
      })
      index += 1
    }
    journal = {
      schemaVersion: 1, journalId, planId: plan.planId, snapshotId: options.manifest.snapshotId, startedAt,
      finishedAt: null, state: 'committing', records, createdDirs: [], previousStateFile, previousStateExisted,
    }
    for (const record of records) {
      const root = resolver.getRoot(record.rootId)
      if (root === undefined) throw new Error(`ROOT_UNMAPPED: ${record.rootId}`)
      await ensureDirWithinRoot(root.path, dirname(record.targetPath), journal.createdDirs, safety)
    }
    const tempIdentity = new Map<string, { dev: number; ino: number }>()
    await mapLimit(records, IO_CONCURRENCY, async (record) => {
      const key = targetKey(record.rootId, record.relativePath)
      const bytes = blobByTarget.get(key)
      if (bytes === undefined) throw new Error(`INTERNAL: missing blob for ${key}`)
      await assertParentWithinRoot(record.rootPath, record.targetPath)
      const current = await hashRegularFile(record.targetPath)
      if (record.action === 'create') {
        if (current !== undefined) throw new Error(`STALE_PLAN_TARGET: ${key} appeared after planning`)
        await assertParentWithinRoot(record.rootPath, record.targetPath)
        tempIdentity.set(key, await writeTempFile(record.tempFile!, bytes, 0o666))
        return
      }
      if (current === undefined || record.beforeHash === null || current !== record.beforeHash) {
        throw new Error(`STALE_PLAN_TARGET: ${key} changed after planning`)
      }
      const backupFile = record.backupFile!
      await copyFile(record.targetPath, backupFile)
      if (await hashRegularFile(backupFile) !== record.beforeHash) throw new Error(`BACKUP_VERIFY_FAILED: ${key}`)
      const mode = (await stat(record.targetPath)).mode & 0o777
      await assertParentWithinRoot(record.rootPath, record.targetPath)
      tempIdentity.set(key, await writeTempFile(record.tempFile!, bytes, mode))
    })

    await writeJournal(options.stateDir, journal)
    journalWritten = true
    for (const record of records) {
      const key = targetKey(record.rootId, record.relativePath)
      await assertParentWithinRoot(record.rootPath, record.targetPath)
      const current = await hashRegularFile(record.targetPath)
      if (record.action === 'create') {
        if (current !== undefined) throw new Error(`STALE_PLAN_TARGET: ${key} appeared before rename`)
      } else if (current !== record.beforeHash) throw new Error(`STALE_PLAN_TARGET: ${key} changed before rename`)
      await rename(record.tempFile!, record.targetPath)
      const placed = await lstat(record.targetPath)
      const expected = tempIdentity.get(key)
      if (!placed.isFile() || expected === undefined || placed.dev !== expected.dev || placed.ino !== expected.ino) {
        throw new Error(`RENAME_PLACEMENT_MISMATCH: ${key}`)
      }
      await assertParentWithinRoot(record.rootPath, record.targetPath)
      record.tempFile = null
      record.committed = true
    }

    const verify = await verifyPlanFiles(plan, options.roots)
    if (!verify.ok) {
      const failed = verify.checks.filter((item) => !item.ok).map((item) => `${item.code}:${item.target ?? ''}`)
      throw new Error(`VERIFY_FAILED: ${failed.join(', ')}`)
    }
    const appliedAt = now().toISOString()
    const nextFiles: Record<string, { group: string; rootId: string; relativePath: string; hash: string; appliedAt: string }> = { ...baselineState.files }
    for (const file of manifestFiles) {
      nextFiles[targetKey(file.rootId, file.relativePath)] = {
        group: file.group, rootId: file.rootId, relativePath: file.relativePath, hash: file.hash, appliedAt,
      }
    }
    await writeLocalState(options.stateDir, { schemaVersion: 1, appliedSnapshotId: options.manifest.snapshotId, files: nextFiles })
    journal.state = 'committed'
    journal.finishedAt = now().toISOString()
    await writeJournal(options.stateDir, journal)
    await pruneHistory(options.stateDir).catch(() => undefined)
    return { ok: true, journalId, applied: journal.records.map((record) => record.targetPath), rolledBack: false, verify }
  } catch (error) {
    let rolledBack = false
    let rollbackError = ''
    if (journalWritten && journal !== undefined) {
      try {
        const result = await rollbackJournalObject(options.stateDir, journal, { now })
        rolledBack = result.ok
        if (!result.ok) rollbackError = result.error ?? 'rollback failed'
      } catch (rollbackFailure) { rollbackError = failureMessage(rollbackFailure) }
    } else if (journal !== undefined) {
      await Promise.all(journal.records.map((record) => (record.tempFile === null ? Promise.resolve() : rm(record.tempFile, { force: true }).catch(() => undefined))))
      for (const dir of [...journal.createdDirs].reverse()) await rmdir(dir).catch(() => undefined)
      if (backupDir !== '') await rm(backupDir, { recursive: true, force: true }).catch(() => undefined)
    }
    const message = failureMessage(error)
    return {
      ok: false, journalId: journal?.journalId ?? '', applied: [], rolledBack,
      error: rollbackError.length > 0 ? `${message}; rollback: ${rollbackError}` : message,
      ...(rollbackError.length > 0 ? { errorCode: 'ROLLBACK_FAILED' } : {}),
    }
  } finally {
    if (lock !== undefined) await lock.release().catch(() => undefined)
  }
}
