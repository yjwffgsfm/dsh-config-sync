import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { hostname, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const cli = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'main.js')

async function put(root: string, relativePath: string, content: string): Promise<void> {
  const target = join(root, ...relativePath.split('/'))
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, content, 'utf8')
}

function run(args: string[]): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  }
}

function jsonOut(stdout: string): any {
  try {
    return JSON.parse(stdout)
  } catch {
    throw new Error(`CLI did not emit JSON:\n${stdout}`)
  }
}

test('CLI captures, plans, applies, reports status and rolls back', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-cli-'))
  try {
    const source = join(base, 'source')
    const sourceDsh = join(source, 'dsh')
    const sourceProfile = join(sourceDsh, 'profiles', 'desktop')
    const sourceAgents = join(source, 'agents')
    await put(sourceProfile, 'package.json', '{"name":"source-profile"}\n')
    await put(sourceDsh, 'AGENTS.md', '# Source prompt\n')
    await put(sourceDsh, 'skills/demo/SKILL.md', '# Demo skill\n')
    await mkdir(sourceAgents, { recursive: true })

    const target = join(base, 'target')
    const targetDsh = join(target, 'dsh')
    const targetProfile = join(targetDsh, 'profiles', 'desktop')
    const targetAgents = join(target, 'agents')
    await mkdir(targetProfile, { recursive: true })
    await mkdir(targetAgents, { recursive: true })

    const rootsSource = join(base, 'roots-source.json')
    const rootsTarget = join(base, 'roots-target.json')
    await writeFile(rootsSource, JSON.stringify([
      { id: 'dshHome', path: sourceDsh, confirmed: true },
      { id: 'profileRoot', path: sourceProfile, confirmed: true },
      { id: 'agentsHome', path: sourceAgents, confirmed: true },
    ], null, 2), 'utf8')
    await writeFile(rootsTarget, JSON.stringify([
      { id: 'dshHome', path: targetDsh, confirmed: true },
      { id: 'profileRoot', path: targetProfile, confirmed: true },
      { id: 'agentsHome', path: targetAgents, confirmed: true },
    ], null, 2), 'utf8')

    const repo = join(base, 'repo')
    const stateDir = join(base, 'state')

    const captured = run([
      'capture', '--repo', repo,
      '--dsh-home', sourceDsh,
      '--profile', 'desktop',
      '--roots', rootsSource,
      '--snapshot-id', 'snap-cli',
      '--machine-id', 'machine-cli',
      '--json',
    ])
    assert.equal(captured.status, 0, captured.stderr)
    const captureJson = jsonOut(captured.stdout)
    assert.equal(captureJson.snapshotId, 'snap-cli')
    assert.equal(captureJson.files, 3)

    const planned = run([
      'plan', '--repo', repo,
      '--dsh-home', targetDsh,
      '--profile', 'desktop',
      '--roots', rootsTarget,
      '--state-dir', stateDir,
      '--plan-id', 'plan-cli',
      '--json',
    ])
    assert.equal(planned.status, 0, planned.stderr)
    const planJson = jsonOut(planned.stdout)
    assert.equal(planJson.plan.summary.create, 3)
    const planFile = planJson.planFile as string
    assert.ok(planFile.length > 0)

    const refused = run([
      'apply', '--repo', repo,
      '--plan', 'plan-cli',
      '--dsh-home', targetDsh,
      '--profile', 'desktop',
      '--roots', rootsTarget,
      '--state-dir', stateDir,
      '--json',
    ])
    assert.notEqual(refused.status, 0)
    assert.match(refused.stderr, /--yes/)

    await mkdir(join(stateDir, 'sync.lock'), { recursive: true })
    await writeFile(join(stateDir, 'sync.lock', 'owner.json'), JSON.stringify({
      pid: process.pid,
      hostname: hostname(),
      token: 'cli-lock-test',
      planId: 'other',
      startedAt: new Date().toISOString(),
    }), 'utf8')
    const locked = run([
      'apply', '--repo', repo,
      '--plan', 'plan-cli', '--yes',
      '--dsh-home', targetDsh,
      '--profile', 'desktop',
      '--roots', rootsTarget,
      '--state-dir', stateDir,
      '--json',
    ])
    assert.equal(locked.status, 3, locked.stderr)
    await rm(join(stateDir, 'sync.lock'), { recursive: true, force: true })

    const applied = run([
      'apply', '--repo', repo,
      '--plan', 'plan-cli', '--yes', '--skip-install',
      '--dsh-home', targetDsh,
      '--profile', 'desktop',
      '--roots', rootsTarget,
      '--state-dir', stateDir,
      '--json',
    ])
    assert.equal(applied.status, 0, applied.stderr)
    const appliedJson = jsonOut(applied.stdout)
    assert.equal(appliedJson.ok, true)
    assert.equal(await readFile(join(targetProfile, 'package.json'), 'utf8'), '{"name":"source-profile"}\n')
    assert.equal(await readFile(join(targetDsh, 'AGENTS.md'), 'utf8'), '# Source prompt\n')
    assert.equal(await readFile(join(targetDsh, 'skills', 'demo', 'SKILL.md'), 'utf8'), '# Demo skill\n')

    const status = run([
      'status', '--repo', repo,
      '--dsh-home', targetDsh,
      '--profile', 'desktop',
      '--roots', rootsTarget,
      '--state-dir', stateDir,
      '--json',
    ])
    assert.equal(status.status, 0, status.stderr)
    const statusJson = jsonOut(status.stdout)
    assert.equal(statusJson.ok, true)
    assert.equal(statusJson.localState.appliedSnapshotId, 'snap-cli')
    assert.equal(statusJson.snapshot.snapshotId, 'snap-cli')

    const journalId = appliedJson.journalId as string
    assert.ok(journalId.length > 0)
    const verified = run([
      'verify', '--journal', journalId,
      '--dsh-home', targetDsh,
      '--profile', 'desktop',
      '--roots', rootsTarget,
      '--state-dir', stateDir,
      '--json',
    ])
    assert.equal(verified.status, 0, verified.stderr)
    assert.equal(jsonOut(verified.stdout).ok, true)

    const rolledBack = run([
      'rollback', '--journal', journalId,
      '--json',
      '--state-dir', stateDir,
    ])
    assert.equal(rolledBack.status, 0, rolledBack.stderr)
    assert.equal(jsonOut(rolledBack.stdout).ok, true)
    assert.equal(await import('node:fs/promises').then((fs) => fs.stat(join(targetDsh, 'AGENTS.md')).then(() => true).catch(() => false)), false)
    assert.equal(await import('node:fs/promises').then((fs) => fs.stat(join(targetProfile, 'package.json')).then(() => true).catch(() => false)), false)

    const missingJournal = run([
      'rollback', '--journal', 'missing-journal',
      '--state-dir', stateDir,
      '--json',
    ])
    assert.equal(missingJournal.status, 4, missingJournal.stderr)
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('CLI rejects malformed arguments and boolean flag values with exit code 2', () => {
  const cases = [
    ['status', '--json', 'extra'],
    ['status', '--unknown'],
    ['plan', '--repo'],
    ['bogus'],
    ['apply', '--repo', 'x', '--plan', 'p', '--yes=false'],
  ]
  for (const args of cases) {
    const result = run(args)
    assert.equal(result.status, 2, `${args.join(' ')} => ${result.stderr}`)
  }
})

test('CLI plan exits non-zero when the plan has unresolved conflicts', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-cli-conflict-'))
  try {
    const source = join(base, 'source')
    const sourceDsh = join(source, 'dsh')
    const sourceProfile = join(sourceDsh, 'profiles', 'desktop')
    const sourceAgents = join(source, 'agents')
    await put(sourceProfile, 'package.json', '{"name":"source"}\n')
    await mkdir(sourceAgents, { recursive: true })

    const target = join(base, 'target')
    const targetDsh = join(target, 'dsh')
    const targetProfile = join(targetDsh, 'profiles', 'desktop')
    const targetAgents = join(target, 'agents')
    await put(targetProfile, 'package.json', '{"name":"local-only"}\n')
    await mkdir(targetAgents, { recursive: true })

    const rootsSource = join(base, 'roots-source.json')
    const rootsTarget = join(base, 'roots-target.json')
    await writeFile(rootsSource, JSON.stringify([
      { id: 'dshHome', path: sourceDsh, confirmed: true },
      { id: 'profileRoot', path: sourceProfile, confirmed: true },
      { id: 'agentsHome', path: sourceAgents, confirmed: true },
    ]), 'utf8')
    await writeFile(rootsTarget, JSON.stringify([
      { id: 'dshHome', path: targetDsh, confirmed: true },
      { id: 'profileRoot', path: targetProfile, confirmed: true },
      { id: 'agentsHome', path: targetAgents, confirmed: true },
    ]), 'utf8')

    const repo = join(base, 'repo')
    const stateDir = join(base, 'state')
    const captured = run([
      'capture', '--repo', repo,
      '--dsh-home', sourceDsh,
      '--roots', rootsSource,
      '--snapshot-id', 'snap-conflict',
      '--machine-id', 'machine-cli',
      '--json',
    ])
    assert.equal(captured.status, 0, captured.stderr)

    const planned = run([
      'plan', '--repo', repo,
      '--dsh-home', targetDsh,
      '--roots', rootsTarget,
      '--state-dir', stateDir,
      '--plan-id', 'plan-conflict',
      '--json',
    ])
    assert.equal(planned.status, 1, planned.stderr)
    const parsed = jsonOut(planned.stdout)
    assert.equal(parsed.ok, false)
    assert.equal(parsed.plan.summary.conflict, 1)
    assert.equal(await readFile(join(targetProfile, 'package.json'), 'utf8'), '{"name":"local-only"}\n')
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})
