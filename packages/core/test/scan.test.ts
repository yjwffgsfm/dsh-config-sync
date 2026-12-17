import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { sha256 } from '../src/hash.ts'
import { collectManifestFiles, validateManifest } from '../src/manifest.ts'
import { DEFAULT_SYNC_POLICY, type ConfigSource, type SyncPolicy } from '../src/policy.ts'
import { scanConfig } from '../src/scan.ts'
import type { RootMapping } from '../src/types.ts'

async function put(root: string, relativePath: string, content: string): Promise<void> {
  const target = join(root, ...relativePath.split('/'))
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, content, 'utf8')
}

async function fixture(): Promise<{
  base: string
  dshHome: string
  profileRoot: string
  agentsHome: string
  roots: RootMapping[]
}> {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-scan-'))
  const dshHome = join(base, 'dsh-home')
  const profileRoot = join(dshHome, 'profiles', 'desktop')
  const agentsHome = join(base, 'agents-home')
  await mkdir(profileRoot, { recursive: true })
  await mkdir(agentsHome, { recursive: true })
  return {
    base,
    dshHome,
    profileRoot,
    agentsHome,
    roots: [
      { id: 'dshHome', path: dshHome, confirmed: true },
      { id: 'profileRoot', path: profileRoot, confirmed: true },
      { id: 'agentsHome', path: agentsHome, confirmed: true },
    ],
  }
}

test('scanConfig captures allow-listed config files and skips denied paths', async () => {
  const f = await fixture()
  try {
    const profileJson = '{"name":"dsh-profile"}\n'
    await put(f.profileRoot, 'package.json', profileJson)
    await put(f.profileRoot, 'cordis.yml', 'model: demo\n')
    await put(f.profileRoot, 'cordis.patch.yml', '- insert:\n    - id: demo\n      name: demo\n')
    await put(f.profileRoot, 'pnpm-workspace.yaml', 'packages:\n  - plugins/*\n')
    await put(f.dshHome, 'AGENTS.md', '# Global instructions\n')
    await put(f.dshHome, 'prompt-inject.md', '# Prompt\n')
    await put(f.agentsHome, 'AGENTS.md', '# Shared instructions\n')
    await put(f.dshHome, 'skills/demo/SKILL.md', '# Skill\n')
    await put(f.dshHome, 'skills/demo/node_modules/ignored.js', 'ignored\n')
    await put(f.dshHome, 'skills/demo/.git/ignored.txt', 'ignored\n')
    await put(f.dshHome, 'skills/demo/tokens.json', '{}\n')
    await put(f.dshHome, 'skills/demo/.npmrc', 'registry=https://example.invalid\n')
    await put(f.dshHome, '.agent-presets/demo.yml', 'name: demo\n')
    await put(f.dshHome, 'soul-md/persona.md', '# Persona\n')
    await put(f.dshHome, 'sessions/s.json', 'not config\n')

    const result = await scanConfig({
      roots: f.roots,
      policy: DEFAULT_SYNC_POLICY,
      engineVersion: '1.0.1',
      sourceMachineId: 'machine-a',
      snapshotId: 'snap-scan-1',
      createdAt: '2026-12-15T00:00:00.000Z',
    })

    assert.equal(validateManifest(result.manifest).ok, true)
    const files = collectManifestFiles(result.manifest)
    assert.equal(files.length, 10)
    assert.ok(files.some((entry) => entry.group === 'memory' && entry.relativePath === 'soul-md/persona.md'))
    assert.ok(files.some((entry) => entry.group === 'profile' && entry.relativePath === 'package.json'))
    assert.ok(!files.some((entry) => entry.relativePath.includes('node_modules')))
    assert.ok(!files.some((entry) => entry.relativePath.includes('.git')))
    assert.equal(result.blobs.size, 10)
    assert.equal(result.manifest.warnings?.length, result.warnings.length)

    const profileEntry = files.find((entry) => entry.relativePath === 'package.json')
    assert.ok(profileEntry)
    assert.equal(profileEntry?.hash, sha256(Buffer.from(profileJson, 'utf8')))
    assert.deepEqual(result.blobs.get(profileEntry!.hash), Buffer.from(profileJson, 'utf8'))
    assert.ok(result.warnings.some((warning) => warning.code === 'DENIED_PATH'))
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('scanConfig reports mapping failures even for optional sources', async () => {
  const f = await fixture()
  try {
    const policy: SyncPolicy = {
      ...DEFAULT_SYNC_POLICY,
      enabledGroups: ['prompt'],
      sources: [{
        group: 'prompt',
        rootId: 'missingRoot',
        relativePath: 'AGENTS.md',
        kind: 'file',
        optional: true,
      }],
    }
    const result = await scanConfig({
      roots: f.roots,
      policy,
      engineVersion: '1.0.1',
      sourceMachineId: 'machine-a',
      snapshotId: 'snap-scan-optional',
    })
    assert.ok(result.warnings.some((warning) => warning.code === 'ROOT_UNMAPPED'))
    assert.equal(collectManifestFiles(result.manifest).length, 0)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('scanConfig rejects a source reached through a symlinked parent outside the root', async (t) => {
  const f = await fixture()
  try {
    const outside = join(f.base, 'outside')
    await put(outside, 'plugin.json', '{"setting":"outside"}\n')
    try {
      await symlink(outside, join(f.dshHome, 'settings'), process.platform === 'win32' ? 'junction' : 'dir')
    } catch {
      t.skip('directory symlink/junction creation is not permitted on this machine')
      return
    }
    const policy: SyncPolicy = {
      ...DEFAULT_SYNC_POLICY,
      enabledGroups: ['plugin-settings'],
      sources: [{
        group: 'plugin-settings',
        rootId: 'dshHome',
        relativePath: 'settings/plugin.json',
        kind: 'file',
        optional: false,
      }],
    }
    const result = await scanConfig({
      roots: f.roots,
      policy,
      engineVersion: '1.0.1',
      sourceMachineId: 'machine-a',
      snapshotId: 'snap-scan-link',
    })
    assert.ok(result.warnings.some((warning) => warning.code === 'SYMLINK_ESCAPE'))
    assert.equal(collectManifestFiles(result.manifest).length, 0)
    assert.equal(result.blobs.size, 0)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('scanConfig skips likely secrets and credential files', async () => {
  const f = await fixture()
  try {
    await put(f.dshHome, 'settings/plugin.json', '{"apiKey":"sk-1234567890abcdef"}\n')
    await put(f.dshHome, '.credentials.yaml', 'token: abcdefghijklmnop\n')
    const settingsSource: ConfigSource = {
      group: 'plugin-settings',
      rootId: 'dshHome',
      relativePath: 'settings/plugin.json',
      kind: 'file',
      optional: true,
    }
    const credentialSource: ConfigSource = {
      group: 'plugin-settings',
      rootId: 'dshHome',
      relativePath: '.credentials.yaml',
      kind: 'file',
      optional: true,
    }
    const policy: SyncPolicy = {
      ...DEFAULT_SYNC_POLICY,
      mode: 'config-only',
      sources: [...DEFAULT_SYNC_POLICY.sources, settingsSource, credentialSource],
      scanContentForSecrets: true,
    }

    const result = await scanConfig({
      roots: f.roots,
      policy,
      engineVersion: '1.0.1',
      sourceMachineId: 'machine-a',
      snapshotId: 'snap-scan-2',
    })

    assert.ok(result.warnings.some((warning) => warning.code === 'POSSIBLE_SECRET'))
    assert.ok(result.warnings.some((warning) => warning.code === 'DENIED_PATH'))
    assert.equal(collectManifestFiles(result.manifest).length, 0)
    assert.equal(result.blobs.size, 0)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('scanConfig captures plugin data, plugin settings and linked local plugins', async () => {
  const f = await fixture()
  try {
    const linkDir = join(f.base, 'my-local-plugin')
    await put(linkDir, 'package.json', '{"name":"my-local-plugin","version":"1.0.0"}\n')
    await put(linkDir, 'dist/index.js', 'export default 1\n')
    await put(linkDir, 'node_modules/dep/index.js', 'ignored\n')
    await writeFile(join(f.profileRoot, 'package.json'), JSON.stringify({
      name: 'profile',
      dependencies: {
        'my-local-plugin': `link:${linkDir.replace(/\\/g, '/')}`,
        'npm-plugin': '1.2.3',
      },
    }, null, 2), 'utf8')
    await put(f.dshHome, 'knowledge/note.md', '# Knowledge\n')
    await put(f.dshHome, 'dsh-pet/main-config.jsonc', '{"pet":true}\n')
    await put(f.dshHome, 'sessions/s.json', 'ignored\n')
    await put(f.dshHome, 'storages/workspace.json', 'ignored\n')
    await put(f.dshHome, 'storages/mcp_connector.json', '{"servers":[]}\n')
    await put(f.dshHome, 'storages/dsh-model-benchmark/state.json', '{"benchmark":true}\n')
    await put(f.dshHome, 'dsh-windows-mcp.versions.json', '{}\n')
    await put(f.dshHome, 'dsh-startup.json', '{"enabled":true,"theme":"light"}\n')
    await put(f.dshHome, 'some-plugin-state.json', '{"order":["a","b"]}\n')
    await put(f.dshHome, 'plugin-debug.log', 'noise\n')
    await put(f.dshHome, '.hidden-plugin.json', '{"hidden":true}\n')
    await put(f.dshHome, 'credentials.json', '{"token":"x"}\n')
    await put(f.dshHome, 'storages/schedule.json', '{"tasks":[]}\n')
    await put(f.profileRoot, '.dsh-market/state.json', '{"ok":true}\n')
    await put(f.profileRoot, 'pnpm-lock.yaml', 'lockfileVersion: "9.0"\n')

    const result = await scanConfig({
      roots: f.roots,
      policy: DEFAULT_SYNC_POLICY,
      engineVersion: '1.0.1',
      sourceMachineId: 'machine-a',
      snapshotId: 'snap-plugin-migration',
    })

    const groups = result.manifest.groups
    assert.ok(groups.profile?.files.some((entry) => entry.relativePath === 'pnpm-lock.yaml'))
    const packageEntry = groups.profile?.files.find((entry) => entry.relativePath === 'package.json')
    assert.ok(packageEntry)
    const packageBlob = result.blobs.get(packageEntry!.hash)
    assert.ok(packageBlob)
    const savedPackage = JSON.parse(Buffer.from(packageBlob!).toString('utf8'))
    assert.equal(savedPackage.dependencies['my-local-plugin'], 'link:../../local-plugin-sources/my-local-plugin')
    assert.equal(savedPackage.dependencies['npm-plugin'], '1.2.3')

    const localPluginFiles = groups['local-plugins']?.files ?? []
    assert.ok(localPluginFiles.some((entry) => entry.relativePath === 'local-plugin-sources/my-local-plugin/dist/index.js'))
    assert.ok(localPluginFiles.every((entry) => !entry.relativePath.includes('node_modules')))

    const pluginDataFiles = groups['plugin-data']?.files ?? []
    assert.ok(pluginDataFiles.some((entry) => entry.relativePath === 'knowledge/note.md'))
    assert.ok(pluginDataFiles.some((entry) => entry.relativePath === 'dsh-pet/main-config.jsonc'))
    assert.ok(pluginDataFiles.some((entry) => entry.relativePath === 'storages/dsh-model-benchmark/state.json'))
    assert.ok(pluginDataFiles.some((entry) => entry.relativePath === 'some-plugin-state.json'))
    assert.ok(pluginDataFiles.some((entry) => entry.relativePath === 'storages/schedule.json'))
    assert.ok(pluginDataFiles.every((entry) => entry.relativePath !== 'plugin-debug.log'))
    assert.ok(pluginDataFiles.every((entry) => entry.relativePath !== '.hidden-plugin.json'))
    assert.ok(pluginDataFiles.every((entry) => entry.relativePath !== 'credentials.json'))
    assert.ok(pluginDataFiles.every((entry) => entry.relativePath !== 'storages/workspace.json'))
    assert.ok(pluginDataFiles.every((entry) => !entry.relativePath.startsWith('sessions/')))
    assert.ok(pluginDataFiles.every((entry) => entry.relativePath !== 'storages/mcp_connector.json'))

    const pluginSettingsFiles = groups['plugin-settings']?.files ?? []
    assert.ok(pluginSettingsFiles.some((entry) => entry.relativePath === 'storages/mcp_connector.json'))
    assert.ok(pluginSettingsFiles.some((entry) => entry.relativePath === 'dsh-windows-mcp.versions.json'))
    assert.ok(pluginSettingsFiles.some((entry) => entry.relativePath === 'dsh-startup.json'))
    assert.ok(pluginSettingsFiles.some((entry) => entry.relativePath === '.dsh-market/state.json'))
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('scanConfig rejects linked directories that are not the declared plugin package', async () => {
  const f = await fixture()
  try {
    const fakePlugin = join(f.base, 'not-the-plugin')
    await put(fakePlugin, 'package.json', '{"name":"some-other-package","version":"1.0.0"}\n')
    await put(fakePlugin, 'private.txt', 'must not be captured\n')
    await writeFile(join(f.profileRoot, 'package.json'), JSON.stringify({
      name: 'profile',
      dependencies: { 'expected-plugin': `link:${fakePlugin.replace(/\\/g, '/')}` },
    }, null, 2), 'utf8')
    const result = await scanConfig({
      roots: f.roots,
      policy: DEFAULT_SYNC_POLICY,
      engineVersion: '1.0.1',
      sourceMachineId: 'machine-a',
      snapshotId: 'snap-bad-link',
    })
    assert.ok(result.warnings.some((warning) => warning.code === 'LINKED_PLUGIN_INVALID'))
    const files = collectManifestFiles(result.manifest)
    assert.ok(files.every((file) => !file.relativePath.startsWith('local-plugin-sources/')))
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('scanConfig applies maxFileBytes only when explicitly configured', async () => {
  const f = await fixture()
  try {
    await put(f.dshHome, 'prompt-inject.md', '01234567890123456789\n')
    const base: SyncPolicy = {
      ...DEFAULT_SYNC_POLICY,
      mode: 'config-only',
      enabledGroups: ['prompt'],
      sources: [{
        group: 'prompt',
        rootId: 'dshHome',
        relativePath: 'prompt-inject.md',
        kind: 'file',
        optional: false,
      }],
      captureLinkedPlugins: false,
      capturePluginData: false,
    }
    const limited = await scanConfig({
      roots: f.roots,
      policy: { ...base, maxFileBytes: 5 },
      engineVersion: '1.0.1',
      sourceMachineId: 'machine-a',
      snapshotId: 'snap-limit-set',
    })
    assert.ok(limited.warnings.some((warning) => warning.code === 'FILE_TOO_LARGE'))
    assert.equal(collectManifestFiles(limited.manifest).length, 0)

    const unlimited = await scanConfig({
      roots: f.roots,
      policy: base,
      engineVersion: '1.0.1',
      sourceMachineId: 'machine-a',
      snapshotId: 'snap-limit-unset',
    })
    assert.ok(!unlimited.warnings.some((warning) => warning.code === 'FILE_TOO_LARGE'))
    assert.equal(collectManifestFiles(unlimited.manifest).length, 1)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})

test('scanConfig skips symlinked files when the platform allows creating them', async (t) => {
  const f = await fixture()
  try {
    await put(f.dshHome, 'outside-secret.txt', 'outside\n')
    await mkdir(join(f.dshHome, 'skills', 'demo'), { recursive: true })
    try {
      await symlink(
        join(f.dshHome, 'outside-secret.txt'),
        join(f.dshHome, 'skills', 'demo', 'link.md'),
        'file',
      )
    } catch {
      t.skip('symlink creation is not permitted on this machine')
      return
    }
    const result = await scanConfig({
      roots: f.roots,
      policy: DEFAULT_SYNC_POLICY,
      engineVersion: '1.0.1',
      sourceMachineId: 'machine-a',
      snapshotId: 'snap-scan-3',
    })
    assert.ok(result.warnings.some((warning) => warning.code === 'SYMLINK_SKIPPED'))
    assert.equal(collectManifestFiles(result.manifest).length, 0)
  } finally {
    await rm(f.base, { recursive: true, force: true })
  }
})
