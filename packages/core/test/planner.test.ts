import assert from 'node:assert/strict'
import test from 'node:test'
import { mapLimit } from '../src/async.ts'
import { createFileEntry, createManifest } from '../src/manifest.ts'
import { planApply, selectPlan } from '../src/planner.ts'
import type { LocalFileProbe, LocalSyncState, RootMapping, SyncManifest } from '../src/types.ts'

const hashA = '1'.repeat(64)
const hashB = '2'.repeat(64)
const hashC = '3'.repeat(64)
const hashD = '4'.repeat(64)
const hashE = '5'.repeat(64)
const hashF = '6'.repeat(64)

const roots: readonly RootMapping[] = [
  { id: 'dshHome', path: '/fixtures/dsh-home', confirmed: true },
  { id: 'profileRoot', path: '/fixtures/profile', confirmed: true },
]

function makeManifest(mode: SyncManifest['mode'] = 'config-only'): SyncManifest {
  return createManifest({
    engineVersion: '1.0.0',
    sourceMachineId: 'machine-a',
    snapshotId: 'snap-1',
    createdAt: '2026-12-15T00:00:00.000Z',
    mode,
    groups: {
      profile: {
        enabled: true,
        files: [
          createFileEntry({ group: 'profile', rootId: 'profileRoot', relativePath: 'package.json', hash: hashA, size: 1 }),
          createFileEntry({ group: 'profile', rootId: 'profileRoot', relativePath: 'cordis.yml', hash: hashB, size: 2 }),
          createFileEntry({ group: 'profile', rootId: 'profileRoot', relativePath: 'cordis.patch.yml', hash: hashC, size: 3 }),
        ],
      },
      prompt: {
        enabled: true,
        files: [
          createFileEntry({ group: 'prompt', rootId: 'dshHome', relativePath: 'AGENTS.md', hash: hashD, size: 4 }),
          createFileEntry({ group: 'prompt', rootId: 'dshHome', relativePath: 'prompt-inject.md', hash: hashE, size: 5 }),
        ],
      },
      skills: {
        enabled: true,
        files: [
          createFileEntry({ group: 'skills', rootId: 'missingRoot', relativePath: 'demo/SKILL.md', hash: hashF, size: 6 }),
        ],
      },
    },
  })
}

function probeFrom(map: Record<string, string | undefined>): LocalFileProbe {
  return {
    async hashOf(input) {
      if (input.relativePath === 'throws.json') throw new Error('probe failed')
      return map[`${input.rootId}|${input.relativePath}`]
    },
  }
}

test('planApply classifies create, update, unchanged and conflicts from baseline state', async () => {
  const manifest = makeManifest()
  const local = probeFrom({
    'profileRoot|package.json': undefined,
    'profileRoot|cordis.yml': hashB,
    'profileRoot|cordis.patch.yml': hashC,
    'dshHome|AGENTS.md': hashD,
    'dshHome|prompt-inject.md': hashF,
  })

  const state: LocalSyncState = {
    schemaVersion: 1,
    appliedSnapshotId: 'snap-0',
    files: {
      'dshHome|prompt-inject.md': {
        group: 'prompt',
        rootId: 'dshHome',
        relativePath: 'prompt-inject.md',
        hash: hashF,
        appliedAt: '2026-12-14T00:00:00.000Z',
      },
      'profileRoot|cordis.patch.yml': {
        group: 'profile',
        rootId: 'profileRoot',
        relativePath: 'cordis.patch.yml',
        hash: hashC,
        appliedAt: '2026-12-14T00:00:00.000Z',
      },
      'dshHome|orphan.md': {
        group: 'prompt',
        rootId: 'dshHome',
        relativePath: 'orphan.md',
        hash: hashA,
        appliedAt: '2026-12-14T00:00:00.000Z',
      },
    },
  }

  const plan = await planApply({
    manifest,
    roots,
    probe: local,
    state,
    now: '2026-12-15T00:00:00.000Z',
    planId: 'plan-test',
  })

  assert.equal(plan.summary.create, 1)
  assert.equal(plan.summary.unchanged, 3)
  assert.equal(plan.summary.update, 1)
  assert.equal(plan.summary.blocked, 1)
  assert.equal(plan.blockers[0]?.code, 'ROOT_UNMAPPED')
  assert.equal(plan.warnings[0]?.code, 'ORPHANED_MANAGED_FILE')

  const promptInject = plan.entries.find((entry) => entry.relativePath === 'prompt-inject.md')
  assert.equal(promptInject?.action, 'update')

  const unmanaged = await planApply({
    manifest,
    roots,
    probe: probeFrom({
      'profileRoot|package.json': hashF,
      'profileRoot|cordis.yml': hashB,
      'profileRoot|cordis.patch.yml': hashC,
      'dshHome|AGENTS.md': hashD,
      'dshHome|prompt-inject.md': hashE,
    }),
  })
  const conflict = unmanaged.entries.find((entry) => entry.relativePath === 'package.json')
  assert.equal(conflict?.action, 'conflict')
  assert.equal(conflict?.reason, 'LOCAL_FILE_EXISTS_UNMANAGED')
})

test('planApply blocks full-migration mode', async () => {
  const plan = await planApply({
    manifest: makeManifest('full-migration'),
    roots,
    probe: probeFrom({}),
  })
  assert.ok(plan.blockers.some((blocker) => blocker.code === 'UNSUPPORTED_MODE'))
})

test('planApply overwrite turns unmanaged and modified local files into updates', async () => {
  const manifest = makeManifest()
  const local = probeFrom({
    'profileRoot|package.json': hashF,
    'profileRoot|cordis.yml': hashB,
    'profileRoot|cordis.patch.yml': hashF,
    'dshHome|AGENTS.md': hashD,
    'dshHome|prompt-inject.md': hashE,
  })
  const state: LocalSyncState = {
    schemaVersion: 1,
    appliedSnapshotId: 'snap-0',
    files: {
      'profileRoot|cordis.patch.yml': {
        group: 'profile',
        rootId: 'profileRoot',
        relativePath: 'cordis.patch.yml',
        hash: hashC,
        appliedAt: '2026-12-14T00:00:00.000Z',
      },
    },
  }
  const plan = await planApply({
    manifest,
    roots,
    probe: local,
    state,
    overwrite: true,
  })
  const unmanaged = plan.entries.find((entry) => entry.relativePath === 'package.json')
  assert.equal(unmanaged?.action, 'update')
  assert.equal(unmanaged?.reason, 'OVERWRITE_UNMANAGED')
  const modified = plan.entries.find((entry) => entry.relativePath === 'cordis.patch.yml')
  assert.equal(modified?.action, 'update')
  assert.equal(modified?.reason, 'OVERWRITE_MODIFIED')
  assert.ok(plan.entries.every((entry) => entry.action !== 'conflict'))
})

test('selectPlan narrows entries, manifest files and unrelated blockers', async () => {
  const manifest = makeManifest()
  const plan = await planApply({
    manifest,
    roots,
    probe: probeFrom({}),
  })
  const packageEntry = plan.entries.find((entry) => entry.relativePath === 'package.json')
  assert.ok(packageEntry)
  const selection = selectPlan(plan, manifest, [packageEntry!.id])
  assert.equal(selection.plan.entries.length, 1)
  assert.equal(selection.plan.entries[0]?.id, packageEntry!.id)
  assert.equal(selection.plan.blockers.length, 0)
  const selectedFiles = Object.values(selection.manifest.groups).flatMap((group) => group.files)
  assert.equal(selectedFiles.length, 1)
  assert.equal(selectedFiles[0]?.relativePath, 'package.json')
})

test('planApply turns probe failures into blockers', async () => {
  const manifest = createManifest({
    engineVersion: '1.0.0',
    sourceMachineId: 'machine-a',
    snapshotId: 'snap-2',
    createdAt: '2026-12-15T00:00:00.000Z',
    mode: 'config-only',
    groups: {
      prompt: {
        enabled: true,
        files: [createFileEntry({
          group: 'prompt',
          rootId: 'dshHome',
          relativePath: 'throws.json',
          hash: hashA,
          size: 1,
        })],
      },
    },
  })
  const plan = await planApply({
    manifest,
    roots,
    probe: probeFrom({}),
  })
  assert.equal(plan.summary.blocked, 1)
  assert.equal(plan.blockers[0]?.code, 'LOCAL_PROBE_FAILED')
})

test('mapLimit waits for in-flight work before rejecting', async () => {
  let finished = 0
  await assert.rejects(() => mapLimit([10, 40, 5], 3, async (delay, index) => {
    await new Promise((resolve) => setTimeout(resolve, delay))
    finished += 1
    if (index === 2) throw new Error('boom')
    return index
  }), /boom/)
  assert.equal(finished, 3)
})
