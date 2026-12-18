import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import test from 'node:test'
import {
  forcePushSnapshot,
  getGitSyncStatus,
  GitConflictError,
  GitPullBlockedError,
  normalizeGitRemoteUrl,
  pullSnapshotFromGit,
  pullThenPushSnapshot,
  pushSnapshotToGit,
  replaceLocalSnapshotFromGit,
  sanitizeSshKeyPath,
} from '../src/git-sync.ts'

function git(repoPath: string, args: readonly string[]): string {
  return execFileSync('git', ['-C', repoPath, ...args], { encoding: 'utf8' }).trim()
}

test('normalizeGitRemoteUrl accepts owner/repo and git URLs', () => {
  assert.equal(normalizeGitRemoteUrl('owner/repo'), 'https://github.com/owner/repo.git')
  assert.equal(normalizeGitRemoteUrl('https://github.com/owner/repo.git'), 'https://github.com/owner/repo.git')
  assert.equal(normalizeGitRemoteUrl('git@github.com:owner/repo.git'), 'git@github.com:owner/repo.git')
  assert.throws(() => normalizeGitRemoteUrl('not a url'), /Git remote must be/)
  assert.throws(() => normalizeGitRemoteUrl('https://user:secret@github.com/owner/repo.git'), /embedded credentials/)
})

test('sanitizeSshKeyPath removes invisible direction characters and quotes', () => {
  assert.equal(sanitizeSshKeyPath('\u202aC:\\Users\\打歪\\.ssh\\github\u202c'), 'C:\\Users\\打歪\\.ssh\\github')
  assert.equal(sanitizeSshKeyPath(' "C:\\Users\\打歪\\.ssh\\github" '), 'C:\\Users\\打歪\\.ssh\\github')
})

test('push and pull a snapshot through a local bare Git repository', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-git-'))
  try {
    const repoA = join(base, 'repo-a')
    const repoB = join(base, 'repo-b')
    const bare = join(base, 'remote.git')
    await mkdir(repoA, { recursive: true })
    await mkdir(repoB, { recursive: true })
    execFileSync('git', ['init', '--bare', bare], { stdio: 'ignore' })
    await writeFile(join(repoA, 'manifest.json'), '{"snapshot":"git-test"}\n', 'utf8')
    const remoteUrl = pathToFileURL(bare).href

    const pushed = await pushSnapshotToGit({ repoPath: repoA, remoteUrl, branch: 'main' })
    assert.equal(pushed.ok, true)
    assert.equal(pushed.action, 'push')
    assert.equal(pushed.changed, true)

    const pulled = await pullSnapshotFromGit({ repoPath: repoB, remoteUrl, branch: 'main' })
    assert.equal(pulled.ok, true)
    assert.equal(pulled.action, 'pull')
    const manifest = JSON.parse(await readFile(join(repoB, 'manifest.json'), 'utf8'))
    assert.equal(manifest.snapshot, 'git-test')

    await writeFile(join(repoA, 'manifest.json'), '{"snapshot":"git-test-next"}\n', 'utf8')
    await pushSnapshotToGit({ repoPath: repoA, remoteUrl, branch: 'main' })
    const fastForwarded = await pullSnapshotFromGit({ repoPath: repoB, remoteUrl, branch: 'main' })
    assert.equal(fastForwarded.changed, true)
    assert.equal(fastForwarded.backupRef, undefined)
    assert.equal(JSON.parse(await readFile(join(repoB, 'manifest.json'), 'utf8')).snapshot, 'git-test-next')

    const status = await getGitSyncStatus({ repoPath: repoB, remoteUrl, branch: 'main' })
    assert.equal(status.hasGit, true)
    assert.equal(status.dirty, false)
    assert.equal(status.behind, 0)
    assert.equal(status.ahead, 0)
    assert.equal(status.relation, 'up-to-date')
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('push and pull preserve snapshot bytes when core.autocrlf is enabled', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-git-eol-'))
  try {
    const repoA = join(base, 'repo-a')
    const repoB = join(base, 'repo-b')
    const bare = join(base, 'remote.git')
    await mkdir(repoA, { recursive: true })
    await mkdir(repoB, { recursive: true })
    execFileSync('git', ['init', '--bare', bare], { stdio: 'ignore' })
    execFileSync('git', ['-C', repoA, 'init'], { stdio: 'ignore' })
    execFileSync('git', ['-C', repoA, 'config', 'core.autocrlf', 'true'])
    execFileSync('git', ['-C', repoB, 'init'], { stdio: 'ignore' })
    execFileSync('git', ['-C', repoB, 'config', 'core.autocrlf', 'true'])
    const crlf = 'first line\r\nsecond line\r\n'
    await writeFile(join(repoA, 'manifest.json'), crlf, 'utf8')
    const remoteUrl = pathToFileURL(bare).href

    await pushSnapshotToGit({ repoPath: repoA, remoteUrl, branch: 'main' })
    assert.equal(await readFile(join(repoA, 'manifest.json'), 'utf8'), crlf)
    assert.match(await readFile(join(repoA, '.gitattributes'), 'utf8'), /\*\s+-text/)

    await pullSnapshotFromGit({ repoPath: repoB, remoteUrl, branch: 'main' })
    assert.equal(await readFile(join(repoB, 'manifest.json'), 'utf8'), crlf)
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('pullThenPush merges remote history and keeps the local snapshot tree when histories diverge', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-git-'))
  try {
    const repoA = join(base, 'repo-a')
    const repoB = join(base, 'repo-b')
    const repoC = join(base, 'repo-c')
    const bare = join(base, 'remote.git')
    await mkdir(repoA, { recursive: true })
    await mkdir(repoB, { recursive: true })
    await mkdir(repoC, { recursive: true })
    execFileSync('git', ['init', '--bare', bare], { stdio: 'ignore' })
    const remoteUrl = pathToFileURL(bare).href
    await writeFile(join(repoA, 'manifest.json'), '{"snapshot":"base"}\n', 'utf8')
    await pushSnapshotToGit({ repoPath: repoA, remoteUrl, branch: 'main' })

    await pullSnapshotFromGit({ repoPath: repoB, remoteUrl, branch: 'main' })
    await writeFile(join(repoB, 'manifest.json'), '{"snapshot":"remote-update"}\n', 'utf8')
    await pushSnapshotToGit({ repoPath: repoB, remoteUrl, branch: 'main' })

    await writeFile(join(repoA, 'manifest.json'), '{"snapshot":"local-update"}\n', 'utf8')
    await assert.rejects(
      pushSnapshotToGit({ repoPath: repoA, remoteUrl, branch: 'main' }),
      (error: unknown) => error instanceof GitConflictError,
    )
    const pushed = await pullThenPushSnapshot({ repoPath: repoA, remoteUrl, branch: 'main' })
    assert.equal(pushed.ok, true)
    assert.equal(pushed.changed, true)
    assert.match(pushed.output, /ours/)

    await pullSnapshotFromGit({ repoPath: repoC, remoteUrl, branch: 'main' })
    const manifest = JSON.parse(await readFile(join(repoC, 'manifest.json'), 'utf8'))
    assert.equal(manifest.snapshot, 'local-update')
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('forcePush overwrites the remote snapshot tree', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-git-'))
  try {
    const repoA = join(base, 'repo-a')
    const repoB = join(base, 'repo-b')
    const bare = join(base, 'remote.git')
    await mkdir(repoA, { recursive: true })
    await mkdir(repoB, { recursive: true })
    execFileSync('git', ['init', '--bare', bare], { stdio: 'ignore' })
    const remoteUrl = pathToFileURL(bare).href
    await writeFile(join(repoA, 'manifest.json'), '{"snapshot":"base"}\n', 'utf8')
    await pushSnapshotToGit({ repoPath: repoA, remoteUrl, branch: 'main' })

    await pullSnapshotFromGit({ repoPath: repoB, remoteUrl, branch: 'main' })
    await writeFile(join(repoB, 'manifest.json'), '{"snapshot":"remote-update"}\n', 'utf8')
    await pushSnapshotToGit({ repoPath: repoB, remoteUrl, branch: 'main' })

    await writeFile(join(repoA, 'manifest.json'), '{"snapshot":"forced-local"}\n', 'utf8')
    await assert.rejects(
      pushSnapshotToGit({ repoPath: repoA, remoteUrl, branch: 'main' }),
      (error: unknown) => error instanceof GitConflictError,
    )
    const forced = await forcePushSnapshot({ repoPath: repoA, remoteUrl, branch: 'main' })
    assert.equal(forced.action, 'force-push')

    const repoC = join(base, 'repo-c')
    await mkdir(repoC, { recursive: true })
    await pullSnapshotFromGit({ repoPath: repoC, remoteUrl, branch: 'main' })
    const manifest = JSON.parse(await readFile(join(repoC, 'manifest.json'), 'utf8'))
    assert.equal(manifest.snapshot, 'forced-local')
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('git sync refuses a repoPath nested inside another work tree', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-git-nested-'))
  try {
    const parent = join(base, 'parent')
    const nested = join(parent, 'nested')
    const bare = join(base, 'remote.git')
    await mkdir(nested, { recursive: true })
    execFileSync('git', ['init', parent], { stdio: 'ignore' })
    execFileSync('git', ['init', '--bare', bare], { stdio: 'ignore' })
    await writeFile(join(nested, 'manifest.json'), '{}\n', 'utf8')
    await assert.rejects(
      () => pushSnapshotToGit({ repoPath: nested, remoteUrl: pathToFileURL(bare).href, branch: 'main' }),
      /inside another Git repository/,
    )
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('push and pull keep snapshot generation files ignored by a synced .gitignore', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-git-ignored-'))
  try {
    const repoA = join(base, 'repo-a')
    const repoB = join(base, 'repo-b')
    const bare = join(base, 'remote.git')
    const generation = join('generations', 'gen-1', 'dshHome', 'local-plugin-sources', 'demo-plugin')
    await mkdir(join(repoA, generation, 'packages', 'core', 'dist'), { recursive: true })
    await mkdir(join(repoA, generation, 'locale'), { recursive: true })
    await mkdir(repoB, { recursive: true })
    execFileSync('git', ['init', '--bare', bare], { stdio: 'ignore' })
    await writeFile(join(repoA, 'manifest.json'), '{"snapshot":"generation-ignored-files"}\n', 'utf8')
    await writeFile(join(repoA, generation, '.gitignore'), 'packages/*/dist/\n', 'utf8')
    await writeFile(join(repoA, generation, 'locale', 'en.json'), '{"meta":{"title":"Demo"}}\n', 'utf8')
    const built = 'export const ready = true\n'
    await writeFile(join(repoA, generation, 'packages', 'core', 'dist', 'index.js'), built, 'utf8')
    const remoteUrl = pathToFileURL(bare).href

    await pushSnapshotToGit({ repoPath: repoA, remoteUrl, branch: 'main' })
    await pullSnapshotFromGit({ repoPath: repoB, remoteUrl, branch: 'main' })

    assert.equal(await readFile(join(repoB, generation, 'locale', 'en.json'), 'utf8'), '{"meta":{"title":"Demo"}}\n')
    assert.equal(await readFile(join(repoB, generation, 'packages', 'core', 'dist', 'index.js'), 'utf8'), built)
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('pull distinguishes diverged histories without changing the local snapshot', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-git-diverged-'))
  try {
    const repoA = join(base, 'repo-a')
    const repoB = join(base, 'repo-b')
    const bare = join(base, 'remote.git')
    await mkdir(repoA, { recursive: true })
    await mkdir(repoB, { recursive: true })
    execFileSync('git', ['init', '--bare', bare], { stdio: 'ignore' })
    const remoteUrl = pathToFileURL(bare).href
    const config = { repoPath: repoA, remoteUrl, branch: 'main' }
    await writeFile(join(repoA, 'manifest.json'), '{"snapshot":"base"}\n', 'utf8')
    await pushSnapshotToGit(config)
    await pullSnapshotFromGit({ repoPath: repoB, remoteUrl, branch: 'main' })

    await writeFile(join(repoB, 'manifest.json'), '{"snapshot":"remote-update"}\n', 'utf8')
    await pushSnapshotToGit({ repoPath: repoB, remoteUrl, branch: 'main' })
    const remoteHead = git(bare, ['rev-parse', 'refs/heads/main'])
    await writeFile(join(repoA, 'manifest.json'), '{"snapshot":"local-update"}\n', 'utf8')
    await assert.rejects(pushSnapshotToGit(config), (error: unknown) => error instanceof GitConflictError)
    const localHead = git(repoA, ['rev-parse', 'HEAD'])

    await assert.rejects(pullSnapshotFromGit(config), (error: unknown) => {
      assert.ok(error instanceof GitPullBlockedError)
      assert.equal(error.relation, 'diverged')
      assert.equal(error.localCommit, localHead)
      assert.equal(error.remoteCommit, remoteHead)
      assert.equal(error.localOnly, 1)
      assert.equal(error.remoteOnly, 1)
      return true
    })
    assert.equal(git(repoA, ['rev-parse', 'HEAD']), localHead)
    assert.equal(JSON.parse(await readFile(join(repoA, 'manifest.json'), 'utf8')).snapshot, 'local-update')
    const status = await getGitSyncStatus(config)
    assert.equal(status.relation, 'diverged')
    assert.equal(status.ahead, 1)
    assert.equal(status.behind, 1)

    const replaced = await replaceLocalSnapshotFromGit(config)
    assert.equal(replaced.changed, true)
    assert.equal(git(repoA, ['rev-parse', 'HEAD']), remoteHead)
    assert.equal(git(repoA, ['rev-parse', replaced.backupRef!]), localHead)
    assert.equal(JSON.parse(await readFile(join(repoA, 'manifest.json'), 'utf8')).snapshot, 'remote-update')
    assert.equal(git(bare, ['rev-parse', 'refs/heads/main']), remoteHead)
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('unrelated histories are reported separately and replacement preserves local commits in a backup ref', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-git-unrelated-'))
  try {
    const source = join(base, 'source')
    const local = join(base, 'local')
    const bare = join(base, 'remote.git')
    const localOnlyRemote = join(base, 'local-only.git')
    await mkdir(source, { recursive: true })
    await mkdir(local, { recursive: true })
    execFileSync('git', ['init', '--bare', bare], { stdio: 'ignore' })
    execFileSync('git', ['init', '--bare', localOnlyRemote], { stdio: 'ignore' })
    const remoteUrl = pathToFileURL(bare).href
    const config = { repoPath: local, remoteUrl, branch: 'main' }

    await writeFile(join(source, 'manifest.json'), '{"snapshot":"remote-root"}\n', 'utf8')
    await pushSnapshotToGit({ repoPath: source, remoteUrl, branch: 'main' })
    const remoteHead = git(bare, ['rev-parse', 'refs/heads/main'])

    const localSeedUrl = pathToFileURL(localOnlyRemote).href
    await writeFile(join(local, 'manifest.json'), '{"snapshot":"local-first"}\n', 'utf8')
    await pushSnapshotToGit({ repoPath: local, remoteUrl: localSeedUrl, branch: 'main' })
    await writeFile(join(local, 'manifest.json'), '{"snapshot":"local-second"}\n', 'utf8')
    await pushSnapshotToGit({ repoPath: local, remoteUrl: localSeedUrl, branch: 'main' })
    const oldLocalHead = git(local, ['rev-parse', 'HEAD'])

    await assert.rejects(pullSnapshotFromGit(config), (error: unknown) => {
      assert.ok(error instanceof GitPullBlockedError)
      assert.equal(error.relation, 'unrelated')
      assert.equal(error.localCommit, oldLocalHead)
      assert.equal(error.remoteCommit, remoteHead)
      assert.equal(error.localOnly, 2)
      assert.equal(error.remoteOnly, 1)
      return true
    })
    assert.equal(git(local, ['rev-parse', 'HEAD']), oldLocalHead)
    assert.equal(JSON.parse(await readFile(join(local, 'manifest.json'), 'utf8')).snapshot, 'local-second')
    const status = await getGitSyncStatus(config)
    assert.equal(status.relation, 'unrelated')
    assert.equal(status.ahead, 2)
    assert.equal(status.behind, 1)

    const replaced = await replaceLocalSnapshotFromGit(config)
    assert.equal(replaced.changed, true)
    assert.ok(replaced.backupRef?.startsWith('refs/dsh-config-sync/backup/'))
    assert.equal(git(local, ['rev-parse', 'HEAD']), remoteHead)
    assert.equal(git(local, ['rev-parse', replaced.backupRef!]), oldLocalHead)
    assert.equal(git(local, ['show', `${replaced.backupRef}:manifest.json`]), '{"snapshot":"local-second"}')
    assert.equal(JSON.parse(await readFile(join(local, 'manifest.json'), 'utf8')).snapshot, 'remote-root')
    assert.equal(git(bare, ['rev-parse', 'refs/heads/main']), remoteHead)
    const after = await getGitSyncStatus(config)
    assert.equal(after.relation, 'up-to-date')
    assert.equal(after.ahead, 0)
    assert.equal(after.behind, 0)
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})
