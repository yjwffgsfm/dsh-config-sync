import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const clientPath = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'dist', 'client.js')
const pluginManifestPath = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'package.json')

test('client bundle registers the sidebar row and matching main page', async () => {
  const code = await readFile(clientPath, 'utf8')
  const pluginManifest = JSON.parse(await readFile(pluginManifestPath, 'utf8')) as {
    name: string
    exports: Record<string, string>
  }
  assert.equal(pluginManifest.exports['./client'], './dist/client.js')
  let loaded: { id: string; factory: (require: (name: string) => unknown) => any } | undefined
  const fakeWindow = {
    __ModuleLoader__: {
      load(spec: typeof loaded) {
        loaded = spec
      },
    },
  }
  new Function('window', code)(fakeWindow)
  assert.ok(loaded)
  assert.equal(loaded!.id, pluginManifest.name)

  const fakeReact = {
    createElement: () => null,
    Fragment: 'Fragment',
    useCallback: (callback: unknown) => callback,
    useEffect: () => undefined,
    useState: (initial: unknown) => [initial, () => undefined],
    useSyncExternalStore: (_subscribe: unknown, get: () => unknown) => get(),
  }
  const required: string[] = []
  const module = loaded!.factory((name: string) => {
    required.push(name)
    if (name === 'react') return fakeReact
    throw new Error(`Unexpected require: ${name}`)
  })
  assert.deepEqual(required, ['react'])
  assert.deepEqual(module.inject, ['slots'])
  assert.equal(typeof module.apply, 'function')

  const registrations: Array<{ options: any; component: unknown; dispose: () => void }> = []
  const injections: string[] = []
  const cleanups: Array<() => void> = []
  const disposed: string[] = []
  const ctx = {
    slots: {
      inject(name: string, callback: () => unknown) {
        injections.push(name)
        const result = callback()
        if (typeof result === 'function') {
          const cleanup = result as () => void
          cleanups.push(cleanup)
          return cleanup
        }
        return () => undefined
      },
      register(options: any, component: unknown) {
        const dispose = () => { disposed.push(options.name) }
        registrations.push({ options, component, dispose })
        return dispose
      },
    },
  }
  module.apply(ctx)
  assert.deepEqual(injections, ['main', 'sidebar.panellist'])
  assert.ok(registrations.some(({ options }) => options.name === 'main' && options.key === 'dsh-config-sync'))
  const row = registrations.find(({ options }) => options.name === 'sidebar.panellist')
  assert.ok(row)
  assert.equal(row!.options.id, 'dsh-config-sync')
  assert.equal(typeof row!.options.label, 'function')
  assert.equal(typeof row!.options.label(), 'string')
  assert.ok(row!.options.label().length > 0)

  const cleanup = cleanups[cleanups.length - 1]
  assert.ok(cleanup)
  cleanup!()
  assert.deepEqual(disposed, ['sidebar.panellist', 'main'])
})

test('client bundle keeps action columns aligned, group cells on one line, and handles blocked pulls explicitly', async () => {
  const code = await readFile(clientPath, 'utf8')
  assert.match(code, /\.cs-th\.cs-action-head\{padding-left:16px\}/)
  assert.match(code, /\.cs-th\.cs-nowrap,\.cs-td\.cs-nowrap\{white-space:nowrap;overflow-wrap:normal\}/)
  assert.ok(code.includes('GIT_PULL_BLOCKED'))
  assert.ok(code.includes('/dsh-config-sync/git/'))
  assert.ok(code.includes('replace-local'))
  assert.ok(code.includes('planActionLabel(entry.action, lang)'))
  assert.ok(code.includes('planGroupLabel(entry.group, lang)'))
})
