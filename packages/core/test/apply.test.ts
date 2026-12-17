import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rename, rm, symlink, writeFile } from 'node:fs/promises'
import { hostname, tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { applyPlan } from '../src/apply.ts'
import { createFsProbe, pathExists, sha256 } from '../src/hash.ts'
import { acquireLock, lockDirPath, lockOwnerPath } from '../src/lock.ts'
import { createFileEntry, createManifest, serializeManifest } from '../src/manifest.ts'
import { planApply, selectPlan, validateSyncPlan } from '../src/planner.ts'
import { readRepoManifest, readSnapshot, writeSnapshot } from '../src/repo.ts'
import { rollbackJournal } from '../src/rollback.ts'
import { listJournalSummaries, pruneHistory, readJournal, readLocalState, stateFilePath, writeJournal } from '../src/state.ts'
import { preflightPlan, verifyJournalFiles, verifyPlanFiles } from '../src/verify.ts'
import type { RootMapping, SyncManifest } from '../src/types.ts'

interface InputFile {
  relativePath: string
  content: string
  group?: string
  rootId?: string
}

function makeSnapshot(snapshotId: string, files: readonly InputFile[], mode: SyncManifest['mode'] = 'config-only'): {
  manifest: SyncManifest
  blobs: Map<string, Uint8Array>
} {
  const blobs = new Map<string, Uint8Array>()
  const groups: Record<string, { enabled: boolean; files: ReturnType<typeof createFileEntry>[] }> = {}
  for (const file of files) {
    const bytes = Buffer.from(file.content, 'utf8')
    const hash = sha256(bytes)
    const group = file.group ?? 'profile'
    const rootId = file.rootId ?? 'root'
    groups[group] ??= { enabled: true, files: [] }
    groups[group]!.files.push(createFileEntry({
      group,
      rootId,
      relativePath: file.relativePath,
      hash,
      size: bytes.byteLength,
    }))
    blobs.set(hash, bytes)
  }
  return {
    manifest: createManifest({
      engineVersion: '1.0.1',
      sourceMachineId: 'machine-a',
      snapshotId,
      createdAt: '2026-12-15T00:00:00.000Z',
      mode,
      groups,
    }),
    blobs,
  }
}

async function fixture(): Promise<{
  base: string
  root: string
  stateDir: string
  repoDir: string
  roots: RootMapping[]
}> {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-apply-'))
  const root = join(base, 'root')
  const stateDir = join(base, 'state')
  const repoDir = join(base, 'repo')
  await mkdir(root, { recursive: true })
  await mkdir(stateDir, { recursive: true })
  return {
    base,
    root,
    stateDir,
    repoDir,
    roots: [{ id: 'root', path: root, confirmed: true }],
  }
}

async function planAndApply(
  f: Awaited<ReturnType<typeof fixture>>,
  snapshotId: string,
  files: readonly InputFile[],
): Promise<{ journalId: string; applied: ReturnType<typeof applyPlan> }> {
  const snapshot = makeSnapshot(snapshotId, files)
  await writeSnapshot(f.repoDir, snapshot.manifest, snapshot.blobs)
  const read = await readSnapshot(f.repoDir)
  const state = await readLocalState(f.stateDir)
  const plan = await planApply({
    manifest: read.manifest,
    roots: f.roots,
    probe: createFsProbe(),
    state,
    planId: `plan-${snapshotId}`,
  })
  assert.equal(plan.blockers.length, 0)
  assert.equal(plan.summary.conflict, 0)
  const applied = applyPlan({
    plan,
    manifest: read.manifest,
    roots: f.roots,
    blobs: read.blobs,
    stateDir: f.stateDir,
  })
  const result = await applied
  return { journalId: result.journalId, applied }
}

async function makeDirLink(target: string, link: string): Promise<boolean> {
  try {
    await symlink(target, link, process.platform === 'win32' ? 'junction' : 'dir')
    return true
  } catch {
    return false
  }
}

test('applyPlan writes files, verifies them and rollback restores the previous snapshot', async () => {
  const f = await fixture()
  try {
    const first = await planAndApply(f, 'snap-1', [
      { relativePath: 'a.txt', content: 'v1\n' },
      { relativePath: 'dir/b.json', content: '{"ok":true}\n' },
    ])
    const result1 = await first.applied
    assert.equal(result1.ok, true, result1.error)
    assert.equal(result1.rolledBack, false)
    assert.equal(await readFile(join(f.root, 'a.txt'), 'utf8'), 'v1\n')
    assert.equal(await readFile(join(f.root, 'dir', 'b.json'), 'utf8'), '{"ok":true}\n')
    assert.equal((await readLocalState(f.stateDir)).appliedSnapshotId, 'snap-1')
    assert.equal((await readJournal(f.stateDir, result1.journalId)).state, 'committed')

    const second = await planAndApply(f, 'snap-2', [
      { relativePath: 'a.txt', content: 'v2\n' },
      { relativePath: 'dir/b.json', content: '{"ok":true}\n' },
      { relativePath: 'dir/c.yaml', content: 'a: 1\nb: 2\n' },
    ])
    const result2 = await second.applied
    assert.equal(result2.ok, true, result2.error)
    assert.equal(await readFile(join(f.root, 'a.txt'), 'utf8'), 'v2\n')
    assert.equal(await readFile(join(f.root, 'dir', 'c.yaml'), 'utf8'), 'a: 1\nb: 2\n')
    assert.equal((await readLocalState(f.stateDir)).appliedSnapshotId, 'snap-2')

    const rollback = await rollbackJournal(f.stateDir, result2.journalId)
    assert.equal(rollback.ok, true, rollback.error)
    assert.equal(await readFile(join(f.root, 'a.txt'), 'utf8'), 'v1\n')
    assert.equal(await pathExists(join(f.root, 'dir', 'c.yaml')), false)
    assert.equal(await readFile(join(f.root, 'dir', 'b.json'), 'utf8'), '{"ok":true}\n')
    const restoredState = await readLocalState(f.stateDir)
    assert.equal(restoredState.appliedSnapshotId, 'snap-1')
    assert.equal(Object.keys(restoredState.files).length, 2)
    assert.equal((await readJournal(f.stateDir, result2.journalId)).state, 'rolled-back')

    const secondRollback = await rollbackJournal(f.stateDir, result2.journalId)
    assert.equal(secondRollback.ok, true)
    assert.deepEqual(secondRollback.restored, [])
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('pruneHistory keeps the newest terminal journals and removes obsolete backups', async () => {
  const f = await fixture()
  try {
    const ids: string[] = []
    for (let index = 0; index < 3; index += 1) {
      const execution = await planAndApply(f, `snap-prune-${index}`, [
        { relativePath: `file-${index}.txt`, content: `value-${index}\n` },
      ])
      const result = await execution.applied
      assert.equal(result.ok, true, result.error)
      ids.push(result.journalId)
    }
    const removed = await pruneHistory(f.stateDir, 1)
    assert.deepEqual(removed.sort(), ids.slice(0, 2).sort())
    const summaries = await listJournalSummaries(f.stateDir, 10)
    assert.equal(summaries.length, 1)
    assert.equal(summaries[0]?.journalId, ids[2])
    assert.equal(await pathExists(join(f.stateDir, 'backups', ids[0]!)), false)
    assert.equal(await pathExists(join(f.stateDir, 'backups', ids[2]!)), true)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('applyPlan rolls back written files and state when post-write verification fails', async () => {
  const f = await fixture()
  try {
    const execution = await planAndApply(f, 'snap-bad', [
      { relativePath: 'good.txt', content: 'ok\n' },
      { relativePath: 'bad.json', content: '{invalid' },
    ])
    const result = await execution.applied
    assert.equal(result.ok, false)
    assert.equal(result.rolledBack, true, result.error)
    assert.match(result.error ?? '', /SYNTAX_ERROR|VERIFY_FAILED/)
    assert.equal(await pathExists(join(f.root, 'good.txt')), false)
    assert.equal(await pathExists(join(f.root, 'bad.json')), false)
    assert.equal(await pathExists(stateFilePath(f.stateDir)), false)
    assert.ok(result.journalId.length > 0)
    assert.equal((await readJournal(f.stateDir, result.journalId)).state, 'rolled-back')
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('writeSnapshot publishes a versioned generation and rejects legacy layouts', async () => {
  const f = await fixture()
  try {
    const readable = makeSnapshot('snap-readable', [
      { relativePath: 'dir/a.json', content: '{"ok":true}\n' },
    ])
    await writeSnapshot(f.repoDir, readable.manifest, readable.blobs)
    const published = await readRepoManifest(f.repoDir)
    assert.ok(published.generation)
    const readablePath = join(f.repoDir, 'generations', published.generation!, 'root', 'dir', 'a.json')
    assert.equal(await readFile(readablePath, 'utf8'), '{"ok":true}\n')
    assert.equal(await pathExists(join(f.repoDir, 'root')), false)

    const loaded = await readSnapshot(f.repoDir)
    const hash = [...readable.blobs.keys()][0]!
    assert.equal(Buffer.from(await loaded.blobs.read(hash)).toString('utf8'), '{"ok":true}\n')

    const legacyDir = join(f.base, 'legacy-repo')
    const legacy = makeSnapshot('snap-legacy', [
      { relativePath: 'legacy.txt', content: 'legacy\n' },
    ])
    await mkdir(join(legacyDir, 'root'), { recursive: true })
    await writeFile(join(legacyDir, 'root', 'legacy.txt'), 'legacy\n', 'utf8')
    await writeFile(join(legacyDir, 'manifest.json'), serializeManifest(legacy.manifest), 'utf8')
    await assert.rejects(() => readSnapshot(legacyDir), /layout is outdated/)
    await writeSnapshot(legacyDir, readable.manifest, readable.blobs)
    const migrated = await readSnapshot(legacyDir)
    assert.ok(migrated.manifest.generation)
    assert.equal(await pathExists(join(legacyDir, 'root')), false)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('applyPlan rejects a stale plan if a target changed after planning', async () => {
  const f = await fixture()
  try {
    const first = await planAndApply(f, 'snap-1', [{ relativePath: 'a.txt', content: 'v1\n' }])
    assert.equal((await first.applied).ok, true)

    const snapshot = makeSnapshot('snap-2', [{ relativePath: 'a.txt', content: 'v2\n' }])
    await writeSnapshot(f.repoDir, snapshot.manifest, snapshot.blobs)
    const read = await readSnapshot(f.repoDir)
    const plan = await planApply({
      manifest: read.manifest,
      roots: f.roots,
      probe: createFsProbe(),
      state: await readLocalState(f.stateDir),
      planId: 'plan-stale',
    })
    await writeFile(join(f.root, 'a.txt'), 'external\n', 'utf8')

    const result = await applyPlan({
      plan,
      manifest: read.manifest,
      roots: f.roots,
      blobs: read.blobs,
      stateDir: f.stateDir,
    })
    assert.equal(result.ok, false)
    assert.match(result.error ?? '', /STALE_PLAN_TARGET/)
    assert.equal(await readFile(join(f.root, 'a.txt'), 'utf8'), 'external\n')
    assert.equal(result.journalId, '')
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('applyPlan refuses to run while another lock is held', async () => {
  const f = await fixture()
  try {
    const snapshot = makeSnapshot('snap-lock', [{ relativePath: 'a.txt', content: 'v1\n' }])
    await writeSnapshot(f.repoDir, snapshot.manifest, snapshot.blobs)
    const read = await readSnapshot(f.repoDir)
    const plan = await planApply({
      manifest: read.manifest,
      roots: f.roots,
      probe: createFsProbe(),
      state: await readLocalState(f.stateDir),
    })
    const lock = await acquireLock(f.stateDir, { planId: 'other' })
    const result = await applyPlan({
      plan,
      manifest: read.manifest,
      roots: f.roots,
      blobs: read.blobs,
      stateDir: f.stateDir,
    })
    assert.equal(result.ok, false)
    assert.match(result.error ?? '', /lock/i)
    assert.equal(await pathExists(join(f.root, 'a.txt')), false)
    await lock.release()
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('rollback refuses to overwrite a target modified after apply unless forced', async () => {
  const f = await fixture()
  try {
    const execution = await planAndApply(f, 'snap-modified', [{ relativePath: 'a.txt', content: 'v1\n' }])
    const result = await execution.applied
    assert.equal(result.ok, true)
    await writeFile(join(f.root, 'a.txt'), 'external\n', 'utf8')

    const refused = await rollbackJournal(f.stateDir, result.journalId)
    assert.equal(refused.ok, false)
    assert.match(refused.error ?? '', /ROLLBACK_TARGET_MODIFIED/)
    assert.equal(await readFile(join(f.root, 'a.txt'), 'utf8'), 'external\n')

    const forced = await rollbackJournal(f.stateDir, result.journalId, { force: true })
    assert.equal(forced.ok, true, forced.error)
    assert.equal(await pathExists(join(f.root, 'a.txt')), false)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('verifyPlanFiles reports hash and syntax checks', async () => {
  const f = await fixture()
  try {
    const execution = await planAndApply(f, 'snap-verify', [
      { relativePath: 'a.json', content: '{"ok":true}\n' },
    ])
    const result = await execution.applied
    assert.equal(result.ok, true)
    const report = await verifyPlanFiles({
      schemaVersion: 1,
      planId: 'p',
      manifestSnapshotId: 'snap-verify',
      direction: 'apply',
      createdAt: '2026-12-15T00:00:00.000Z',
      mode: 'config-only',
      entries: [{
        id: 'profile|root|a.json',
        group: 'profile',
        rootId: 'root',
        relativePath: 'a.json',
        action: 'create',
        remoteHash: sha256(Buffer.from('{"ok":true}\n')),
        size: 12,
      }],
      summary: { create: 1, update: 0, unchanged: 0, delete: 0, conflict: 0, blocked: 0 },
      warnings: [],
      blockers: [],
    }, f.roots)
    assert.equal(report.ok, true)
    assert.ok(report.checks.some((item) => item.code === 'HASH_MATCH' && item.ok))
    assert.ok(report.checks.some((item) => item.code === 'SYNTAX_OK' && item.ok))
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('applyPlan rejects a tampered plan summary before writing anything', async () => {
  const f = await fixture()
  try {
    const snapshot = makeSnapshot('snap-tamper', [{ relativePath: 'a.txt', content: 'v1\n' }])
    await writeSnapshot(f.repoDir, snapshot.manifest, snapshot.blobs)
    const read = await readSnapshot(f.repoDir)
    const plan = await planApply({
      manifest: read.manifest,
      roots: f.roots,
      probe: createFsProbe(),
      state: await readLocalState(f.stateDir),
      planId: 'plan-tamper',
    })
    const tampered = structuredClone(plan)
    tampered.summary.create = 0
    tampered.summary.conflict = 1

    assert.equal(validateSyncPlan(tampered).ok, false)
    assert.equal(preflightPlan(tampered).ok, false)

    const result = await applyPlan({
      plan: tampered,
      manifest: read.manifest,
      roots: f.roots,
      blobs: read.blobs,
      stateDir: f.stateDir,
    })
    assert.equal(result.ok, false)
    assert.match(result.error ?? '', /PLAN_INVALID|PLAN_BLOCKED/)
    assert.equal(await pathExists(join(f.root, 'a.txt')), false)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('rollback retries cleanly after a partially completed rollback', async () => {
  const f = await fixture()
  try {
    const first = await planAndApply(f, 'snap-r1', [{ relativePath: 'a.txt', content: 'v1\n' }])
    assert.equal((await first.applied).ok, true)
    const second = await planAndApply(f, 'snap-r2', [
      { relativePath: 'a.txt', content: 'v2\n' },
      { relativePath: 'b.txt', content: 'new\n' },
    ])
    const result2 = await second.applied
    assert.equal(result2.ok, true, result2.error)

    // Simulate a crash after b.txt was removed but before the journal was marked rolled back.
    await rm(join(f.root, 'b.txt'))
    const rollback = await rollbackJournal(f.stateDir, result2.journalId)
    assert.equal(rollback.ok, true, rollback.error)
    assert.equal(await readFile(join(f.root, 'a.txt'), 'utf8'), 'v1\n')
    assert.equal(await pathExists(join(f.root, 'b.txt')), false)
    assert.ok(rollback.restored.includes(join(f.root, 'a.txt')))
    assert.equal(rollback.removed.length, 0)
    assert.equal((await readJournal(f.stateDir, result2.journalId)).state, 'rolled-back')
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('rollback recognizes a crash after rename but before the journal commit flag', async () => {
  const f = await fixture()
  try {
    const first = await planAndApply(f, 'snap-c1', [{ relativePath: 'a.txt', content: 'v1\n' }])
    assert.equal((await first.applied).ok, true)
    const second = await planAndApply(f, 'snap-c2', [
      { relativePath: 'a.txt', content: 'v2\n' },
      { relativePath: 'b.txt', content: 'new\n' },
    ])
    const result2 = await second.applied
    assert.equal(result2.ok, true, result2.error)

    const journal = await readJournal(f.stateDir, result2.journalId)
    for (const record of journal.records) {
      record.committed = false
      // Rename consumed the temp file; the journal still has the pre-commit record.
      record.tempFile = join(f.root, `.missing-${record.action}-${record.relativePath}.tmp`)
    }
    await writeJournal(f.stateDir, journal)

    const rollback = await rollbackJournal(f.stateDir, result2.journalId)
    assert.equal(rollback.ok, true, rollback.error)
    assert.equal(await readFile(join(f.root, 'a.txt'), 'utf8'), 'v1\n')
    assert.equal(await pathExists(join(f.root, 'b.txt')), false)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('lock is not stolen by age while its local owner process is alive', async () => {
  const f = await fixture()
  try {
    const lock = await acquireLock(f.stateDir, { planId: 'live-owner' })
    try {
      await assert.rejects(
        () => acquireLock(f.stateDir, {
          planId: 'age-thief',
          staleAfterMs: 1,
          now: () => Date.now() + 24 * 60 * 60 * 1000,
        }),
        /Another sync operation holds the lock/,
      )
    } finally {
      await lock.release()
    }
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('a dead local lock owner is recovered', async () => {
  const f = await fixture()
  try {
    await mkdir(lockDirPath(f.stateDir), { recursive: true })
    await writeFile(lockOwnerPath(f.stateDir), JSON.stringify({
      pid: 2147483647,
      hostname: hostname(),
      token: 'dead-owner',
      planId: 'dead',
      startedAt: new Date().toISOString(),
    }), 'utf8')
    const lock = await acquireLock(f.stateDir, { planId: 'recovered' })
    await lock.release()
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('applyPlan rejects a symlinked parent that escapes the root', async (t) => {
  const f = await fixture()
  try {
    const outside = join(f.base, 'outside')
    await mkdir(join(f.root, 'dir'), { recursive: true })
    await mkdir(outside, { recursive: true })
    const snapshot = makeSnapshot('snap-link-apply', [{ relativePath: 'dir/file.txt', content: 'v1\n' }])
    await writeSnapshot(f.repoDir, snapshot.manifest, snapshot.blobs)
    const read = await readSnapshot(f.repoDir)
    const plan = await planApply({
      manifest: read.manifest,
      roots: f.roots,
      probe: createFsProbe(),
      state: await readLocalState(f.stateDir),
      planId: 'plan-link-apply',
    })
    await rm(join(f.root, 'dir'), { recursive: true, force: true })
    if (!await makeDirLink(outside, join(f.root, 'dir'))) {
      t.skip('directory symlink/junction creation is not permitted on this machine')
      return
    }

    const result = await applyPlan({
      plan,
      manifest: read.manifest,
      roots: f.roots,
      blobs: read.blobs,
      stateDir: f.stateDir,
    })
    assert.equal(result.ok, false)
    assert.match(result.error ?? '', /SYMLINK_ESCAPE/)
    assert.equal(await pathExists(join(outside, 'file.txt')), false)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('rollback refuses to touch a target through a symlinked parent outside the root', async (t) => {
  const f = await fixture()
  try {
    const execution = await planAndApply(f, 'snap-link-rb', [{ relativePath: 'dir/file.txt', content: 'v1\n' }])
    const result = await execution.applied
    assert.equal(result.ok, true, result.error)
    const outside = join(f.base, 'outside-moved')
    await rename(join(f.root, 'dir'), outside)
    if (!await makeDirLink(outside, join(f.root, 'dir'))) {
      t.skip('directory symlink/junction creation is not permitted on this machine')
      return
    }

    const rollback = await rollbackJournal(f.stateDir, result.journalId)
    assert.equal(rollback.ok, false)
    assert.match(rollback.error ?? '', /SYMLINK_ESCAPE/)
    assert.equal(await readFile(join(outside, 'file.txt'), 'utf8'), 'v1\n')
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('verifyJournalFiles rejects a committed journal with an uncommitted record', async () => {
  const f = await fixture()
  try {
    const execution = await planAndApply(f, 'snap-journal', [{ relativePath: 'a.txt', content: 'v1\n' }])
    const result = await execution.applied
    assert.equal(result.ok, true, result.error)
    const journal = await readJournal(f.stateDir, result.journalId)
    journal.records[0]!.committed = false
    await writeJournal(f.stateDir, journal)
    const report = await verifyJournalFiles(f.stateDir, result.journalId, f.roots)
    assert.equal(report.ok, false)
    assert.ok(report.checks.some((item) => item.code === 'RECORD_NOT_COMMITTED' && !item.ok))
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('rollback rejects journal paths that escape their recorded roots', async () => {
  const f = await fixture()
  try {
    const execution = await planAndApply(f, 'snap-journal-escape', [{ relativePath: 'a.txt', content: 'v1\n' }])
    const result = await execution.applied
    assert.equal(result.ok, true, result.error)
    const journal = await readJournal(f.stateDir, result.journalId)
    const victim = join(f.base, 'victim.txt')
    await writeFile(victim, 'keep\n', 'utf8')
    journal.records[0]!.tempFile = victim
    await writeJournal(f.stateDir, journal)
    const refused = await rollbackJournal(f.stateDir, result.journalId)
    assert.equal(refused.ok, false)
    assert.match(refused.error ?? '', /JOURNAL_MALFORMED/)
    assert.equal(await readFile(victim, 'utf8'), 'keep\n')

    const journal2 = await readJournal(f.stateDir, result.journalId)
    journal2.records[0]!.tempFile = null
    await writeJournal(f.stateDir, journal2)
    const wrongRoots = await rollbackJournal(f.stateDir, result.journalId, {
      roots: [{ id: 'root', path: join(f.base, 'other-root'), confirmed: true }],
    })
    assert.equal(wrongRoots.ok, false)
    assert.match(wrongRoots.error ?? '', /JOURNAL_ROOT_MISMATCH/)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('applyPlan rejects a tampered update without a managed local baseline', async () => {
  const f = await fixture()
  try {
    await writeFile(join(f.root, 'a.txt'), 'external\n', 'utf8')
    const snapshot = makeSnapshot('snap-unmanaged-update', [{ relativePath: 'a.txt', content: 'v2\n' }])
    await writeSnapshot(f.repoDir, snapshot.manifest, snapshot.blobs)
    const read = await readSnapshot(f.repoDir)
    const plan = await planApply({
      manifest: read.manifest,
      roots: f.roots,
      probe: createFsProbe(),
      state: await readLocalState(f.stateDir),
      planId: 'plan-unmanaged-update',
    })
    const tampered = structuredClone(plan)
    const entry = tampered.entries[0]!
    entry.action = 'update'
    delete entry.reason
    tampered.blockers = []
    tampered.summary = { create: 0, update: 1, unchanged: 0, delete: 0, conflict: 0, blocked: 0 }
    assert.equal(validateSyncPlan(tampered).ok, true)

    const result = await applyPlan({
      plan: tampered,
      manifest: read.manifest,
      roots: f.roots,
      blobs: read.blobs,
      stateDir: f.stateDir,
    })
    assert.equal(result.ok, false)
    assert.match(result.error ?? '', /STALE_PLAN_TARGET/)
    assert.equal(await readFile(join(f.root, 'a.txt'), 'utf8'), 'external\n')
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('applyPlan refuses unsupported full-migration plans even when blockers are removed', async () => {
  const f = await fixture()
  try {
    const snapshot = makeSnapshot(
      'snap-mode',
      [{ relativePath: 'a.txt', content: 'v1\n' }],
      'full-migration',
    )
    await writeSnapshot(f.repoDir, snapshot.manifest, snapshot.blobs)
    const read = await readSnapshot(f.repoDir)
    const plan = await planApply({
      manifest: read.manifest,
      roots: f.roots,
      probe: createFsProbe(),
      state: await readLocalState(f.stateDir),
      planId: 'plan-mode',
    })
    const tampered = structuredClone(plan)
    tampered.blockers = []
    assert.equal(validateSyncPlan(tampered).ok, true)
    assert.equal(preflightPlan(tampered).ok, false)

    const result = await applyPlan({
      plan: tampered,
      manifest: read.manifest,
      roots: f.roots,
      blobs: read.blobs,
      stateDir: f.stateDir,
    })
    assert.equal(result.ok, false)
    assert.match(result.error ?? '', /PLAN_BLOCKED/)
    assert.equal(await pathExists(join(f.root, 'a.txt')), false)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('applyPlan refuses a selected profile link when its local plugin locale files are not selected', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-apply-linked-'))
  const dshHome = join(base, 'dshHome')
  const profileRoot = join(base, 'profileRoot')
  const stateDir = join(base, 'state')
  await mkdir(dshHome, { recursive: true })
  await mkdir(profileRoot, { recursive: true })
  const roots: RootMapping[] = [
    { id: 'dshHome', path: dshHome, confirmed: true },
    { id: 'profileRoot', path: profileRoot, confirmed: true },
  ]
  try {
    const snapshot = makeSnapshot('snap-linked', [
      {
        rootId: 'profileRoot', group: 'profile', relativePath: 'package.json',
        content: JSON.stringify({ dependencies: { '@scope/demo': 'link:../../local-plugin-sources/@scope/demo' } }),
      },
      {
        rootId: 'dshHome', group: 'local-plugins', relativePath: 'local-plugin-sources/@scope/demo/package.json',
        content: JSON.stringify({ name: '@scope/demo', exports: { './locale/*.json': './locale/*.json' } }),
      },
      {
        rootId: 'dshHome', group: 'local-plugins', relativePath: 'local-plugin-sources/@scope/demo/locale/en.json',
        content: '{"meta":{"title":"Demo"}}',
      },
      {
        rootId: 'dshHome', group: 'local-plugins', relativePath: 'local-plugin-sources/@scope/demo/dist/index.js',
        content: 'export {}\n',
      },
    ], 'config-and-plugins')
    await writeSnapshot(join(base, 'repo'), snapshot.manifest, snapshot.blobs)
    const read = await readSnapshot(join(base, 'repo'))
    const plan = await planApply({
      manifest: read.manifest, roots, probe: createFsProbe(), state: await readLocalState(stateDir), planId: 'plan-linked',
    })

    const partial = selectPlan(plan, read.manifest, plan.entries
      .filter((entry) => !entry.relativePath.endsWith('/locale/en.json'))
      .map((entry) => entry.id))
    const blocked = await applyPlan({
      plan: partial.plan, manifest: partial.manifest, roots, blobs: read.blobs, stateDir,
    })
    assert.equal(blocked.ok, false)
    assert.match(blocked.error ?? '', /LINKED_PLUGIN_INCOMPLETE/)
    assert.equal(await pathExists(join(profileRoot, 'package.json')), false)
    assert.equal(await pathExists(join(dshHome, 'local-plugin-sources', '@scope', 'demo', 'locale', 'en.json')), false)

    const complete = await applyPlan({
      plan, manifest: read.manifest, roots, blobs: read.blobs, stateDir,
    })
    assert.equal(complete.ok, true)
    assert.equal(await readFile(join(profileRoot, 'package.json'), 'utf8'), JSON.stringify({
      dependencies: { '@scope/demo': 'link:../../local-plugin-sources/@scope/demo' },
    }))
    assert.equal(await readFile(join(dshHome, 'local-plugin-sources', '@scope', 'demo', 'locale', 'en.json'), 'utf8'), '{"meta":{"title":"Demo"}}')
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})
