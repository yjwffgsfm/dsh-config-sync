import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { RootResolver, canonicalizeRelativePath } from '../src/path-mapper.ts'

test('canonicalizeRelativePath accepts portable relative paths and normalizes separators', () => {
  assert.deepEqual(canonicalizeRelativePath('profiles/desktop/package.json'), {
    ok: true,
    path: 'profiles/desktop/package.json',
  })
  assert.deepEqual(canonicalizeRelativePath('skills\\My Skill\\SKILL.md'), {
    ok: true,
    path: 'skills/My Skill/SKILL.md',
  })
  assert.deepEqual(canonicalizeRelativePath('..not-traversal/file.json'), {
    ok: true,
    path: '..not-traversal/file.json',
  })
})

test('canonicalizeRelativePath rejects absolute, traversal and non-portable paths', () => {
  const rejected = [
    '',
    '/etc/passwd',
    '\\etc\\passwd',
    'C:\\Users\\demo\\.dsh',
    '\\\\server\\share\\file',
    '../outside.json',
    'a/../b.json',
    'a/./b.json',
    'a//b.json',
    'a/b/',
    'a|b.json',
    'a:b.json',
    'CON',
    'nested/lpt1.txt',
    'trailing-dot.',
    'trailing-space ',
  ]
  for (const input of rejected) {
    const result = canonicalizeRelativePath(input)
    assert.equal(result.ok, false, `expected rejection: ${JSON.stringify(input)}`)
    if (!result.ok) assert.equal(result.code, 'INVALID_RELATIVE_PATH')
  }
})

test('RootResolver resolves roots with spaces, non-ASCII names and multiple drives/roots', () => {
  const appRoot = resolve('fixtures', 'Program Files', 'DeepSeek Harness')
  const projectsRoot = resolve('fixtures', '项目')
  const homeRoot = resolve('fixtures', 'Users', '打歪')
  const resolver = new RootResolver([
    { id: 'appRoot', path: appRoot, confirmed: true },
    { id: 'workspaceHome', path: projectsRoot, confirmed: true },
    { id: 'ROOT:userHome', path: homeRoot, confirmed: true },
  ])

  const app = resolver.resolve('appRoot', 'resources/app.asar')
  assert.equal(app.ok, true)
  if (app.ok) assert.equal(app.absolutePath, join(appRoot, 'resources', 'app.asar'))

  const project = resolver.resolve('workspaceHome', '日常/session.json')
  assert.equal(project.ok, true)
  if (project.ok) assert.equal(project.absolutePath, join(projectsRoot, '日常', 'session.json'))

  const home = resolver.resolve('ROOT:userHome', '.dsh/profiles/desktop/package.json')
  assert.equal(home.ok, true)
  if (home.ok) assert.equal(home.absolutePath, join(homeRoot, '.dsh', 'profiles', 'desktop', 'package.json'))

  const nearDot = resolver.resolve('workspaceHome', '..not-traversal/file.json')
  assert.equal(nearDot.ok, true)
  if (nearDot.ok) assert.equal(nearDot.absolutePath, join(projectsRoot, '..not-traversal', 'file.json'))
})

test('RootResolver blocks unmapped, unconfirmed and invalid paths without guessing', () => {
  const resolver = new RootResolver([
    { id: 'dshHome', path: resolve('fixtures', 'dsh'), confirmed: false },
    { id: 'empty', path: '   ', confirmed: true },
    { id: 'projects', path: resolve('fixtures', 'projects'), confirmed: true },
  ])

  const unconfirmed = resolver.resolve('dshHome', 'AGENTS.md')
  assert.equal(unconfirmed.ok, false)
  if (!unconfirmed.ok) assert.equal(unconfirmed.code, 'ROOT_UNCONFIRMED')

  const unmapped = resolver.resolve('missing', 'AGENTS.md')
  assert.equal(unmapped.ok, false)
  if (!unmapped.ok) assert.equal(unmapped.code, 'ROOT_UNMAPPED')

  const empty = resolver.resolve('empty', 'AGENTS.md')
  assert.equal(empty.ok, false)
  if (!empty.ok) assert.equal(empty.code, 'ROOT_UNMAPPED')

  const traversal = resolver.resolve('projects', '../outside.json')
  assert.equal(traversal.ok, false)
  if (!traversal.ok) assert.equal(traversal.code, 'INVALID_RELATIVE_PATH')
})

test('RootResolver rejects duplicate and invalid root ids', () => {
  assert.throws(() => new RootResolver([
    { id: 'home', path: '/a', confirmed: true },
    { id: 'home', path: '/b', confirmed: true },
  ]), /Duplicate root id/)

  assert.throws(() => new RootResolver([
    { id: 'bad|id', path: '/a', confirmed: true },
  ]), /Invalid root id/)
})
