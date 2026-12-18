import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir, hostname, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { apply, ConfigSyncService, createConfigSyncRoutes } from '../dist/index.js'

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

const ownerPeer = { principal: { kind: 'owner' }, signal: { aborted: false } }
const otherPeer = { principal: { kind: 'member' }, signal: { aborted: false } }

function fakeReq(
  method: string,
  body?: Record<string, unknown>,
  headers: Record<string, string> = {},
): any {
  const payload = body === undefined ? undefined : Buffer.from(JSON.stringify(body), 'utf8')
  const req: any = Readable.from(payload === undefined ? [] : [payload])
  req.method = method
  req.headers = { host: '127.0.0.1:9562', ...headers }
  return req
}

function fakeRawReq(method: string, raw?: string, headers: Record<string, string> = {}): any {
  const req: any = Readable.from(raw === undefined ? [] : [Buffer.from(raw, 'utf8')])
  req.method = method
  req.headers = { host: '127.0.0.1:9562', ...headers }
  return req
}

function fakeRes(): any {
  return {
    statusCode: 0,
    headersSent: false,
    writableEnded: false,
    headers: {} as Record<string, string>,
    body: '',
    setHeader(name: string, value: string) {
      this.headers[name] = value
    },
    end(body: string) {
      this.body = body
      this.writableEnded = true
    },
  }
}

function restoreEnv(name: string, value: string | undefined): void {
  if (value === undefined) delete process.env[name]
  else process.env[name] = value
}

test('apply registers all authenticated config-sync routes through webServer', () => {
  const routes: any[] = []
  const ctx: any = {
    inject(dependencies: string[], callback: (scoped: any) => void) {
      assert.deepEqual(dependencies, ['webServer'])
      callback({
        webServer: {
          register(route: any) {
            routes.push(route)
            return () => undefined
          },
        },
        effect(callback: () => void) {
          callback()
        },
      })
    },
    get() {
      return undefined
    },
    logger: { warn() {} },
  }
  apply(ctx, {})
  const paths = routes.map((route) => route.path).sort()
  assert.deepEqual(paths, [
    '/dsh-config-sync/apply',
    '/dsh-config-sync/capture',
    '/dsh-config-sync/git/force-push',
    '/dsh-config-sync/git/pull',
    '/dsh-config-sync/git/pull-merge',
    '/dsh-config-sync/git/pull-push',
    '/dsh-config-sync/git/push',
    '/dsh-config-sync/git/replace-local',
    '/dsh-config-sync/git/status',
    '/dsh-config-sync/journals',
    '/dsh-config-sync/plan',
    '/dsh-config-sync/rollback',
    '/dsh-config-sync/settings',
    '/dsh-config-sync/status',
    '/dsh-config-sync/verify',
  ])
  assert.ok(routes.every((route) => route.kind === 'exact' && route.auth === 'required'))
})

test('status route requires an owner peer', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-host-'))
  try {
    const configState: any = {
      dshHome: join(base, 'dsh'),
      profileName: 'desktop',
      stateDir: join(base, 'state'),
      repoPath: '',
    }
    const service = new ConfigSyncService(() => configState)
    const routes = createConfigSyncRoutes({} as any, service, configState)
    const statusRoute = routes.find((route) => route.path === '/dsh-config-sync/status')
    assert.ok(statusRoute)

    const rejected = fakeRes()
    await statusRoute!.handler(fakeReq('GET'), rejected, otherPeer)
    assert.equal(rejected.statusCode, 403)

    const accepted = fakeRes()
    await statusRoute!.handler(fakeReq('GET'), accepted, ownerPeer)
    assert.equal(accepted.statusCode, 200)
    const body = JSON.parse(accepted.body)
    assert.equal(body.ok, true)
    assert.equal(body.stateDir, configState.stateDir)
    assert.equal(body.engineVersion, '1.0.2')
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('settings route saves through configEditor and updates in-memory config', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-host-settings-'))
  try {
    const configState: any = { dshHome: join(base, 'dsh'), profileName: 'desktop', stateDir: join(base, 'state'), repoPath: '' }
    const service = new ConfigSyncService(() => configState)
    let saved: Record<string, unknown> | undefined
    const ctx: any = {
      fiber: { entry: { id: 'config-sync' } },
      get(name: string) {
        if (name === 'configEditor') {
          return {
            async edit(_entry: unknown, change: (current: Record<string, unknown>) => Record<string, unknown>) {
              saved = change({ repoPath: '' })
            },
          }
        }
        return undefined
      },
    }
    const routes = createConfigSyncRoutes(ctx, service, configState)
    const settingsRoute = routes.find((route) => route.path === '/dsh-config-sync/settings')
    assert.ok(settingsRoute)
    const res = fakeRes()
    await settingsRoute!.handler(fakeReq('POST', { repoPath: join(base, 'repo'), autoOverwrite: true }), res, ownerPeer)
    assert.equal(res.statusCode, 200)
    assert.equal(saved?.repoPath, join(base, 'repo'))
    assert.equal(saved?.autoOverwrite, true)
    assert.equal(configState.repoPath, join(base, 'repo'))
    assert.equal(configState.autoOverwrite, true)
    assert.equal(configState.profileName, 'desktop')
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('routes enforce origin and owner peer', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-host-auth-'))
  try {
    const configState: any = {
      dshHome: join(base, 'dsh'),
      profileName: 'desktop',
      stateDir: join(base, 'state'),
      repoPath: '',
    }
    const service = new ConfigSyncService(() => configState)
    const statusRoute = createConfigSyncRoutes({} as any, service, configState)
      .find((route) => route.path === '/dsh-config-sync/status')
    assert.ok(statusRoute)

    let res = fakeRes()
    await statusRoute!.handler(fakeReq('GET', undefined, { 'sec-fetch-site': 'cross-site' }), res, ownerPeer)
    assert.equal(res.statusCode, 403)

    res = fakeRes()
    await statusRoute!.handler(fakeReq('GET', undefined, { origin: 'http://evil.example' }), res, ownerPeer)
    assert.equal(res.statusCode, 403)

    res = fakeRes()
    await statusRoute!.handler(fakeReq('GET', undefined, { origin: 'http://127.0.0.1:9562' }), res, ownerPeer)
    assert.equal(res.statusCode, 200)

    res = fakeRes()
    await statusRoute!.handler(fakeReq('GET'), res, undefined)
    assert.equal(res.statusCode, 403)
    assert.match(JSON.parse(res.body).error, /owner authentication required/)
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('unsupported HTTP methods including Object.prototype names return 405', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-host-method-'))
  try {
    const configState: any = {
      dshHome: join(base, 'dsh'),
      profileName: 'desktop',
      stateDir: join(base, 'state'),
      repoPath: '',
    }
    const service = new ConfigSyncService(() => configState)
    const routes = createConfigSyncRoutes({} as any, service, configState)
    const statusRoute = routes.find((route) => route.path === '/dsh-config-sync/status')
    const captureRoute = routes.find((route) => route.path === '/dsh-config-sync/capture')
    assert.ok(statusRoute && captureRoute)

    for (const method of ['POST', 'constructor', '__proto__', 'toString']) {
      const res = fakeRes()
      await statusRoute!.handler(fakeReq(method), res, ownerPeer)
      assert.equal(res.statusCode, 405, `method ${method}`)
      assert.equal(res.headers.allow, 'GET')
      assert.equal(JSON.parse(res.body).ok, false)
    }

    const res = fakeRes()
    await captureRoute!.handler(fakeReq('GET'), res, ownerPeer)
    assert.equal(res.statusCode, 405)
    assert.equal(res.headers.allow, 'POST')
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('invalid JSON, oversized bodies and bad identifiers return 400 or 413', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-host-body-'))
  try {
    const configState: any = {
      dshHome: join(base, 'dsh'),
      profileName: 'desktop',
      stateDir: join(base, 'state'),
      repoPath: '',
    }
    const service = new ConfigSyncService(() => configState)
    const routes = createConfigSyncRoutes({} as any, service, configState)
    const captureRoute = routes.find((route) => route.path === '/dsh-config-sync/capture')
    const applyRoute = routes.find((route) => route.path === '/dsh-config-sync/apply')
    assert.ok(captureRoute && applyRoute)

    let res = fakeRes()
    await captureRoute!.handler(fakeRawReq('POST', '{bad'), res, ownerPeer)
    assert.equal(res.statusCode, 400)
    assert.match(JSON.parse(res.body).error, /not valid JSON/)

    res = fakeRes()
    await captureRoute!.handler(fakeRawReq('POST', '[]'), res, ownerPeer)
    assert.equal(res.statusCode, 400)
    assert.match(JSON.parse(res.body).error, /JSON object/)

    res = fakeRes()
    await captureRoute!.handler(fakeRawReq('POST', `{"snapshotId":"${'a'.repeat(70 * 1024)}"}`), res, ownerPeer)
    assert.equal(res.statusCode, 413)
    assert.match(JSON.parse(res.body).error, /too large/)

    res = fakeRes()
    await captureRoute!.handler(fakeRawReq('POST', undefined, { 'content-length': String(70 * 1024) }), res, ownerPeer)
    assert.equal(res.statusCode, 413)
    assert.match(JSON.parse(res.body).error, /too large/)

    res = fakeRes()
    await captureRoute!.handler(fakeReq('POST', { snapshotId: 42 }), res, ownerPeer)
    assert.equal(res.statusCode, 400)
    assert.match(JSON.parse(res.body).error, /snapshotId must be a string/)

    res = fakeRes()
    await applyRoute!.handler(fakeReq('POST', {}), res, ownerPeer)
    assert.equal(res.statusCode, 400)
    assert.match(JSON.parse(res.body).error, /planId is required/)

    res = fakeRes()
    await applyRoute!.handler(fakeReq('POST', { planId: '../escape' }), res, ownerPeer)
    assert.equal(res.statusCode, 400)
    assert.match(JSON.parse(res.body).error, /planId is invalid/)
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('settings rejects bad values and unavailable or rejecting configEditor', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-host-settings-errors-'))
  try {
    const configState: any = {
      dshHome: join(base, 'dsh'),
      profileName: 'desktop',
      stateDir: join(base, 'state'),
      repoPath: '',
    }
    const service = new ConfigSyncService(() => configState)
    let ctx: any = {
      fiber: { entry: { id: 'config-sync' } },
      get: () => undefined,
    }
    let settingsRoute = createConfigSyncRoutes(ctx, service, configState)
      .find((route) => route.path === '/dsh-config-sync/settings')
    assert.ok(settingsRoute)

    let res = fakeRes()
    await settingsRoute!.handler(fakeReq('POST', { repoPath: 42 }), res, ownerPeer)
    assert.equal(res.statusCode, 400)
    assert.match(JSON.parse(res.body).error, /must be a string/)
    assert.equal(configState.repoPath, '')

    res = fakeRes()
    await settingsRoute!.handler(fakeReq('POST', { profileName: '../escape' }), res, ownerPeer)
    assert.equal(res.statusCode, 400)
    assert.match(JSON.parse(res.body).error, /profileName is invalid/)
    assert.equal(configState.profileName, 'desktop')

    res = fakeRes()
    await settingsRoute!.handler(fakeReq('POST', { repoPath: join(base, 'repo') }), res, ownerPeer)
    assert.equal(res.statusCode, 500)
    assert.match(JSON.parse(res.body).error, /configEditor/)
    assert.equal(configState.repoPath, '')

    ctx = {
      fiber: { entry: { id: 'config-sync' } },
      get: (name: string) => name === 'configEditor'
        ? { edit: async () => { throw new Error('overridden by a higher layer') } }
        : undefined,
    }
    settingsRoute = createConfigSyncRoutes(ctx, service, configState)
      .find((route) => route.path === '/dsh-config-sync/settings')
    res = fakeRes()
    await settingsRoute!.handler(fakeReq('POST', { repoPath: join(base, 'repo') }), res, ownerPeer)
    assert.equal(res.statusCode, 500)
    assert.match(JSON.parse(res.body).error, /higher layer/)
    assert.equal(configState.repoPath, '')
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('resolve expands tilde and ignores blank DSH environment overrides', () => {
  const saved = {
    DSH_HOME: process.env.DSH_HOME,
    DSH_PROFILE: process.env.DSH_PROFILE,
    DSH_AGENTS_HOME: process.env.DSH_AGENTS_HOME,
    DSH_MACHINE_ID: process.env.DSH_MACHINE_ID,
  }
  try {
    process.env.DSH_HOME = '   '
    process.env.DSH_PROFILE = '   '
    process.env.DSH_AGENTS_HOME = '   '
    process.env.DSH_MACHINE_ID = '   '
    const home = homedir()
    const service = new ConfigSyncService(() => ({
      dshHome: '~/dsh-home-test',
      repoPath: '~/repo-test',
      stateDir: '~/state-test',
      profileName: 'work',
    }))
    const resolved = service.resolve()
    assert.equal(resolved.dshHome, join(home, 'dsh-home-test'))
    assert.equal(resolved.repoPath, join(home, 'repo-test'))
    assert.equal(resolved.stateDir, join(home, 'state-test'))
    assert.equal(resolved.profileName, 'work')
    assert.equal(resolved.roots.find((root) => root.id === 'profileRoot')?.path, join(home, 'dsh-home-test', 'profiles', 'work'))
    assert.equal(resolved.roots.find((root) => root.id === 'agentsHome')?.path, join(home, '.agents'))

    const defaults = new ConfigSyncService(() => ({})).resolve()
    assert.equal(defaults.dshHome, join(home, '.dsh'))
    assert.equal(defaults.profileName, 'desktop')
    assert.equal(defaults.stateDir, join(home, '.dsh', 'state', 'dsh-config-sync'))
    assert.equal(defaults.machineId, hostname())
    assert.throws(
      () => new ConfigSyncService(() => ({ profileName: '../escape' })).resolve(),
      /Invalid profile name/,
    )
  } finally {
    restoreEnv('DSH_HOME', saved.DSH_HOME)
    restoreEnv('DSH_PROFILE', saved.DSH_PROFILE)
    restoreEnv('DSH_AGENTS_HOME', saved.DSH_AGENTS_HOME)
    restoreEnv('DSH_MACHINE_ID', saved.DSH_MACHINE_ID)
  }
})

test('capture and plan routes use core snapshots and block conflicting plans', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-host-e2e-'))
  const savedAgentsHome = process.env.DSH_AGENTS_HOME
  try {
    process.env.DSH_AGENTS_HOME = join(base, 'agents-empty')
    const repo = join(base, 'repo')

    const sourceDsh = join(base, 'source-dsh')
    const sourceProfile = join(sourceDsh, 'profiles', 'desktop')
    await mkdir(sourceProfile, { recursive: true })
    await writeFile(join(sourceProfile, 'package.json'), '{"name":"from-source"}\n', 'utf8')
    const sourceConfig: any = {
      dshHome: sourceDsh,
      profileName: 'desktop',
      stateDir: join(base, 'source-state'),
      repoPath: repo,
    }
    const sourceService = new ConfigSyncService(() => sourceConfig)
    const sourceRoutes = createConfigSyncRoutes({} as any, sourceService, sourceConfig)
    const captureRoute = sourceRoutes.find((route) => route.path === '/dsh-config-sync/capture')
    assert.ok(captureRoute)
    const captured = fakeRes()
    await captureRoute!.handler(fakeReq('POST', {}), captured, ownerPeer)
    assert.equal(captured.statusCode, 200)
    const captureBody = JSON.parse(captured.body)
    assert.equal(captureBody.ok, true)
    assert.ok(captureBody.files >= 1)

    const targetDsh = join(base, 'target-dsh')
    const targetProfile = join(targetDsh, 'profiles', 'desktop')
    await mkdir(targetProfile, { recursive: true })
    await writeFile(join(targetProfile, 'package.json'), '{"name":"local-different"}\n', 'utf8')
    const targetConfig: any = {
      dshHome: targetDsh,
      profileName: 'desktop',
      stateDir: join(base, 'target-state'),
      repoPath: repo,
    }
    const targetService = new ConfigSyncService(() => targetConfig)
    const targetRoutes = createConfigSyncRoutes({} as any, targetService, targetConfig)
    const planRoute = targetRoutes.find((route) => route.path === '/dsh-config-sync/plan')
    const applyRoute = targetRoutes.find((route) => route.path === '/dsh-config-sync/apply')
    assert.ok(planRoute && applyRoute)

    const planned = fakeRes()
    await planRoute!.handler(fakeReq('POST', {}), planned, ownerPeer)
    assert.equal(planned.statusCode, 200)
    const planBody = JSON.parse(planned.body)
    assert.equal(planBody.ok, false)
    assert.equal(planBody.plan.summary.conflict, 1)

    const applied = fakeRes()
    await applyRoute!.handler(fakeReq('POST', { planId: planBody.plan.planId }), applied, ownerPeer)
    assert.equal(applied.statusCode, 200)
    const applyBody = JSON.parse(applied.body)
    assert.equal(applyBody.ok, false)
    assert.match(String(applyBody.error), /PLAN_BLOCKED/)
    assert.equal(await readFile(join(targetProfile, 'package.json'), 'utf8'), '{"name":"local-different"}\n')
  } finally {
    restoreEnv('DSH_AGENTS_HOME', savedAgentsHome)
    await rm(base, { recursive: true, force: true })
  }
})

test('capture, plan and apply return 409 when repoPath is not configured', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-host-missing-repo-'))
  try {
    const configState: any = {
      dshHome: join(base, 'dsh'),
      profileName: 'desktop',
      stateDir: join(base, 'state'),
      repoPath: '',
    }
    const service = new ConfigSyncService(() => configState)
    const routes = createConfigSyncRoutes({} as any, service, configState)
    const checks: Array<[string, Record<string, unknown>]> = [
      ['/dsh-config-sync/capture', {}],
      ['/dsh-config-sync/plan', {}],
      ['/dsh-config-sync/apply', { planId: 'plan-missing-repo' }],
    ]
    for (const [path, body] of checks) {
      const route = routes.find((candidate) => candidate.path === path)
      assert.ok(route)
      const res = fakeRes()
      await route!.handler(fakeReq('POST', body), res, ownerPeer)
      assert.equal(res.statusCode, 409, path)
      assert.match(JSON.parse(res.body).error, /repoPath is not configured/)
    }
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('capture returns 409 LOCKED while another sync operation holds the lock', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-host-lock-'))
  try {
    const configState: any = {
      dshHome: join(base, 'dsh'), profileName: 'desktop', stateDir: join(base, 'state'), repoPath: join(base, 'repo'),
    }
    await mkdir(join(configState.stateDir, 'sync.lock'), { recursive: true })
    await writeFile(join(configState.stateDir, 'sync.lock', 'owner.json'), JSON.stringify({
      pid: process.pid, hostname: hostname(), token: 'test-owner', planId: 'other', startedAt: new Date().toISOString(),
    }), 'utf8')
    const service = new ConfigSyncService(() => configState)
    const captureRoute = createConfigSyncRoutes({} as any, service, configState)
      .find((route) => route.path === '/dsh-config-sync/capture')
    assert.ok(captureRoute)
    const res = fakeRes()
    await captureRoute!.handler(fakeReq('POST', {}), res, ownerPeer)
    assert.equal(res.statusCode, 409)
    assert.equal(JSON.parse(res.body).code, 'LOCKED')
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})

test('apply runs the profile installer for config-and-plugins snapshots', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-host-install-'))
  const savedAgentsHome = process.env.DSH_AGENTS_HOME
  try {
    process.env.DSH_AGENTS_HOME = join(base, 'agents-empty')
    const repo = join(base, 'repo')
    const sourceDsh = join(base, 'source-dsh')
    const sourceProfile = join(sourceDsh, 'profiles', 'desktop')
    await mkdir(sourceProfile, { recursive: true })
    await writeFile(join(sourceProfile, 'package.json'), '{"name":"from-source"}\n', 'utf8')
    const sourceConfig: any = { dshHome: sourceDsh, profileName: 'desktop', stateDir: join(base, 'source-state'), repoPath: repo }
    const sourceRoutes = createConfigSyncRoutes({} as any, new ConfigSyncService(() => sourceConfig), sourceConfig)
    const captured = fakeRes()
    await sourceRoutes.find((route) => route.path === '/dsh-config-sync/capture')!.handler(fakeReq('POST', {}), captured, ownerPeer)
    assert.equal(captured.statusCode, 200)

    const targetDsh = join(base, 'target-dsh')
    const targetProfile = join(targetDsh, 'profiles', 'desktop')
    await mkdir(targetProfile, { recursive: true })
    const targetConfig: any = { dshHome: targetDsh, profileName: 'desktop', stateDir: join(base, 'target-state'), repoPath: repo }
    let installProfileRoot = ''
    let installCount = 0
    const targetService = new ConfigSyncService(
      () => targetConfig,
      async (profileRoot: string) => {
        installProfileRoot = profileRoot
        installCount += 1
        return { ok: true, command: 'fake pnpm install' }
      },
    )
    const targetRoutes = createConfigSyncRoutes({} as any, targetService, targetConfig)
    const planned = fakeRes()
    await targetRoutes.find((route) => route.path === '/dsh-config-sync/plan')!.handler(fakeReq('POST', {}), planned, ownerPeer)
    assert.equal(planned.statusCode, 200)
    const planBody = JSON.parse(planned.body)
    assert.equal(planBody.ok, true)

    const applied = fakeRes()
    await targetRoutes.find((route) => route.path === '/dsh-config-sync/apply')!.handler(
      fakeReq('POST', { planId: planBody.plan.planId }),
      applied,
      ownerPeer,
    )
    assert.equal(applied.statusCode, 200)
    const applyBody = JSON.parse(applied.body)
    assert.equal(applyBody.ok, true)
    assert.equal(applyBody.install.ok, true)
    assert.equal(installProfileRoot, targetProfile)
    assert.equal(await readFile(join(targetProfile, 'package.json'), 'utf8'), '{"name":"from-source"}\n')

    const retryPlan = fakeRes()
    await targetRoutes.find((route) => route.path === '/dsh-config-sync/plan')!.handler(fakeReq('POST', {}), retryPlan, ownerPeer)
    const retryBody = JSON.parse(retryPlan.body)
    assert.equal(retryBody.ok, true)
    assert.equal(retryBody.plan.summary.unchanged >= 1, true)
    const retryApply = fakeRes()
    await targetRoutes.find((route) => route.path === '/dsh-config-sync/apply')!.handler(
      fakeReq('POST', { planId: retryBody.plan.planId }), retryApply, ownerPeer,
    )
    assert.equal(JSON.parse(retryApply.body).ok, true)
    assert.equal(installCount, 2)
  } finally {
    restoreEnv('DSH_AGENTS_HOME', savedAgentsHome)
    await rm(base, { recursive: true, force: true })
  }
})

test('package manifest declares the current DSH contract and packaged resources', async () => {
  const manifest = JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'))
  assert.equal(manifest.type, 'module')
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.2')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.deepEqual(manifest.dsh.client, { platform: 'web', inject: [] })
  assert.equal(manifest.exports['.'], './dist/index.js')
  assert.equal(manifest.exports['./client'], './dist/client.js')
  assert.equal(manifest.exports['./locale/*.json'], './locale/*.json')
  assert.equal(manifest.exports['./icon'], './icon.svg')
  assert.deepEqual(manifest.files, [
    'dist',
    'cordis.patch.yml',
    'locale',
    'docs',
    'icon.svg',
    'README.md',
  ])

  const patch = await readFile(join(packageRoot, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /id:\s*dsh-config-sync/)
  assert.match(patch, /name:\s*['"]@yjwffgsfm\/dsh-config-sync['"]/)

  const en = JSON.parse(await readFile(join(packageRoot, 'locale', 'en.json'), 'utf8'))
  const zh = JSON.parse(await readFile(join(packageRoot, 'locale', 'zh.json'), 'utf8'))
  for (const locale of [en, zh]) {
    assert.equal(typeof locale.meta.title, 'string')
    assert.ok(locale.meta.title.length > 0)
    assert.equal(typeof locale.meta.description, 'string')
    assert.equal(locale.meta.detail, undefined)
  }

  const icon = await readFile(join(packageRoot, 'icon.svg'), 'utf8')
  assert.match(icon, /^<svg\b/)
})

test('git pull route returns structured history details and the replace route updates only the local snapshot', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-config-sync-host-git-'))
  try {
    const bare = join(base, 'remote.git')
    const localOnlyRemote = join(base, 'local-only.git')
    const source = join(base, 'source')
    const local = join(base, 'local')
    await mkdir(source, { recursive: true })
    await mkdir(local, { recursive: true })
    execFileSync('git', ['init', '--bare', bare], { stdio: 'ignore' })
    execFileSync('git', ['init', '--bare', localOnlyRemote], { stdio: 'ignore' })

    const seed = async (repoPath: string, remoteUrl: string, snapshot: string): Promise<void> => {
      execFileSync('git', ['init', '-b', 'main', repoPath], { stdio: 'ignore' })
      await writeFile(join(repoPath, 'manifest.json'), `${JSON.stringify({ snapshot })}\n`, 'utf8')
      execFileSync('git', ['-C', repoPath, 'add', 'manifest.json'], { stdio: 'ignore' })
      execFileSync('git', ['-C', repoPath, '-c', 'user.name=test', '-c', 'user.email=test@localhost', 'commit', '-m', snapshot], { stdio: 'ignore' })
      execFileSync('git', ['-C', repoPath, 'remote', 'add', 'origin', remoteUrl], { stdio: 'ignore' })
      execFileSync('git', ['-C', repoPath, 'push', '-u', 'origin', 'main'], { stdio: 'ignore' })
    }

    const remoteUrl = pathToFileURL(bare).href
    await seed(source, remoteUrl, 'remote-root')
    await seed(local, pathToFileURL(localOnlyRemote).href, 'local-root')
    const oldLocalHead = execFileSync('git', ['-C', local, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
    const remoteHead = execFileSync('git', ['-C', bare, 'rev-parse', 'refs/heads/main'], { encoding: 'utf8' }).trim()
    const configState: any = {
      dshHome: join(base, 'dsh'), profileName: 'desktop', stateDir: join(base, 'state'),
      repoPath: local, remoteUrl, branch: 'main',
    }
    const service = new ConfigSyncService(() => configState)
    const routes = createConfigSyncRoutes({} as any, service, configState)
    const pullRoute = routes.find((route) => route.path === '/dsh-config-sync/git/pull')
    const replaceRoute = routes.find((route) => route.path === '/dsh-config-sync/git/replace-local')
    assert.ok(pullRoute)
    assert.ok(replaceRoute)

    const blocked = fakeRes()
    await pullRoute!.handler(fakeReq('POST', {}), blocked, ownerPeer)
    assert.equal(blocked.statusCode, 409)
    const blockedBody = JSON.parse(blocked.body)
    assert.equal(blockedBody.ok, false)
    assert.equal(blockedBody.code, 'GIT_PULL_BLOCKED')
    assert.match(blockedBody.error, /没有共同历史/)
    assert.equal(blockedBody.details.relation, 'unrelated')
    assert.equal(blockedBody.details.localCommit, oldLocalHead.slice(0, 12))
    assert.equal(blockedBody.details.remoteCommit, remoteHead.slice(0, 12))
    assert.equal(blockedBody.details.localOnly, 1)
    assert.equal(blockedBody.details.remoteOnly, 1)
    assert.equal(execFileSync('git', ['-C', local, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), oldLocalHead)

    const replaced = fakeRes()
    await replaceRoute!.handler(fakeReq('POST', {}), replaced, ownerPeer)
    assert.equal(replaced.statusCode, 200)
    const replacedBody = JSON.parse(replaced.body)
    assert.equal(replacedBody.ok, true)
    assert.equal(replacedBody.changed, true)
    assert.match(replacedBody.backupRef, /^refs\/dsh-config-sync\/backup\//)
    assert.equal(JSON.parse(await readFile(join(local, 'manifest.json'), 'utf8')).snapshot, 'remote-root')
    assert.equal(execFileSync('git', ['-C', local, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), remoteHead)
    assert.equal(execFileSync('git', ['-C', local, 'rev-parse', replacedBody.backupRef], { encoding: 'utf8' }).trim(), oldLocalHead)
  } finally {
    await rm(base, { recursive: true, force: true })
  }
})
