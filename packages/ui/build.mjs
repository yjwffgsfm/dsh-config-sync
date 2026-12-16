import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pluginDir = resolve(here, '..', 'dsh-plugin')
const pluginManifest = JSON.parse(await readFile(join(pluginDir, 'package.json'), 'utf8'))
const moduleId = pluginManifest?.name
const clientExport = pluginManifest?.exports?.['./client']

if (typeof moduleId !== 'string' || moduleId.length === 0) {
  throw new Error('dsh-plugin/package.json must declare a package name for the Client module id')
}
if (pluginManifest?.dsh?.client?.platform !== 'web') {
  throw new Error('dsh-plugin/package.json must declare dsh.client.platform as "web"')
}
if (typeof clientExport !== 'string' || clientExport.length === 0) {
  throw new Error('dsh-plugin/package.json must export "./client" as a bundle path')
}

const outfile = resolve(pluginDir, clientExport)
const withinPlugin = relative(pluginDir, outfile)
if (withinPlugin.length === 0 || withinPlugin.startsWith('..') || isAbsolute(withinPlugin)) {
  throw new Error(`dsh-plugin "./client" export must stay inside the plugin package: ${clientExport}`)
}
const outDir = dirname(outfile)

const result = await build({
  entryPoints: [join(here, 'src', 'client.ts')],
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  external: ['react'],
  write: false,
  sourcemap: false,
  legalComments: 'none',
})

const code = result.outputFiles[0].text
const wrapped = `window.__ModuleLoader__.load({
  id: ${JSON.stringify(moduleId)},
  factory: (require) => {
    const module = { exports: {} };
    const exports = module.exports;
${code}
    return module.exports;
  }
});
`

await mkdir(outDir, { recursive: true })
await writeFile(outfile, wrapped, 'utf8')
