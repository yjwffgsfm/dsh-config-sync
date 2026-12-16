import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createFileEntry,
  createManifest,
  parseManifest,
  serializeManifest,
  validateManifest,
} from '../src/manifest.ts'

const hashA = 'a'.repeat(64)
const hashB = 'b'.repeat(64)

function file(group: string, rootId: string, relativePath: string, hash: string, size = 10) {
  return createFileEntry({ group, rootId, relativePath, hash, size })
}

test('createFileEntry builds a stable id and canonical path', () => {
  const entry = file('profile', 'profileRoot', 'profiles\\desktop\\package.json', hashA, 42)
  assert.equal(entry.id, 'profile|profileRoot|profiles/desktop/package.json')
  assert.equal(entry.relativePath, 'profiles/desktop/package.json')
  assert.equal(entry.hash, hashA)
  assert.equal(entry.size, 42)
})

test('createManifest sorts deterministically and derives rootsUsed', () => {
  const manifest = createManifest({
    engineVersion: '0.1.0',
    sourceMachineId: 'machine-a',
    snapshotId: 'snap-1',
    createdAt: '2026-12-15T00:00:00.000Z',
    mode: 'config-only',
    groups: {
      prompt: {
        enabled: true,
        files: [
          file('prompt', 'dshHome', 'AGENTS.md', hashB, 20),
          file('prompt', 'dshHome', 'prompt-inject.md', hashA, 10),
        ],
      },
      profile: {
        enabled: true,
        files: [file('profile', 'profileRoot', 'package.json', hashA, 30)],
      },
    },
  })

  assert.deepEqual(Object.keys(manifest.groups), ['profile', 'prompt'])
  assert.deepEqual(manifest.rootsUsed, ['dshHome', 'profileRoot'])
  assert.deepEqual(manifest.groups.prompt?.files.map((entry) => entry.relativePath), [
    'AGENTS.md',
    'prompt-inject.md',
  ])
})

test('manifest serializes, parses and validates as a round trip', () => {
  const manifest = createManifest({
    engineVersion: '0.1.0',
    sourceMachineId: 'machine-a',
    snapshotId: 'snap-1',
    createdAt: '2026-12-15T00:00:00.000Z',
    mode: 'config-only',
    groups: {
      profile: {
        enabled: true,
        files: [file('profile', 'profileRoot', 'package.json', hashA, 30)],
      },
    },
  })
  const text = serializeManifest(manifest)
  const parsed = parseManifest(text)
  assert.equal(parsed.ok, true)
  if (parsed.ok) assert.deepEqual(parsed.manifest, manifest)
})

test('createManifest rejects duplicate target paths across groups', () => {
  assert.throws(() => createManifest({
    engineVersion: '0.1.0',
    sourceMachineId: 'machine-a',
    snapshotId: 'snap-1',
    createdAt: '2026-12-15T00:00:00.000Z',
    mode: 'config-only',
    groups: {
      profile: {
        enabled: true,
        files: [file('profile', 'dshHome', 'same.json', hashA)],
      },
      settings: {
        enabled: true,
        files: [file('settings', 'dshHome', 'same.json', hashB)],
      },
    },
  }), /Duplicate target path/)
})

test('validateManifest reports malformed fields without throwing', () => {
  const base = {
    schemaVersion: 1,
    engineVersion: '0.1.0',
    sourceMachineId: 'machine-a',
    snapshotId: 'snap-1',
    createdAt: '2026-12-15T00:00:00.000Z',
    mode: 'config-only',
    rootsUsed: ['dshHome'],
    groups: {
      profile: {
        enabled: true,
        files: [file('profile', 'dshHome', 'package.json', hashA, 30)],
      },
    },
  }

  assert.equal(validateManifest(base).ok, true)

  const uppercase = structuredClone(base) as any
  uppercase.groups.profile.files[0].hash = 'A'.repeat(64)
  const uppercaseResult = validateManifest(uppercase)
  assert.equal(uppercaseResult.ok, false)
  if (!uppercaseResult.ok) assert.ok(uppercaseResult.errors.some((error) => error.includes('lowercase')))

  const missingRoot = structuredClone(base) as any
  missingRoot.rootsUsed = []
  const rootResult = validateManifest(missingRoot)
  assert.equal(rootResult.ok, false)
  if (!rootResult.ok) assert.ok(rootResult.errors.some((error) => error.includes('missing dshHome')))

  const wrongId = structuredClone(base) as any
  wrongId.groups.profile.files[0].id = 'wrong'
  const idResult = validateManifest(wrongId)
  assert.equal(idResult.ok, false)
  if (!idResult.ok) assert.ok(idResult.errors.some((error) => error.includes('.id does not match')))

  const badJson = parseManifest('{nope')
  assert.equal(badJson.ok, false)
  if (!badJson.ok) assert.ok(badJson.errors[0]?.includes('invalid JSON'))
})
