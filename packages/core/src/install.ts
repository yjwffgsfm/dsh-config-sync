import { execFile } from 'node:child_process'
import { access } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export interface InstallResult {
  readonly ok: boolean
  readonly skipped?: boolean
  readonly command?: string
  readonly error?: string
  readonly output?: string
}

export interface InstallOptions {
  readonly profileRoot: string
  readonly timeoutMs?: number
  readonly nodeExecutable?: string
  readonly pnpmCjs?: string
}

interface PnpmRunner {
  readonly node: string
  readonly pnpmCjs: string
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

function candidateRunners(): PnpmRunner[] {
  const candidates: PnpmRunner[] = []
  const nodeName = process.platform === 'win32' ? 'node.exe' : 'node'
  const resourcesPath = (process as { readonly resourcesPath?: string }).resourcesPath
  if (typeof resourcesPath === 'string' && resourcesPath.length > 0) {
    const deps = join(resourcesPath, 'runtime', 'primary-runtime', 'dependencies')
    candidates.push({
      node: join(deps, 'node', 'bin', nodeName),
      pnpmCjs: join(deps, 'pnpm', 'bin', 'pnpm.cjs'),
    })
  }
  const execDir = dirname(process.execPath)
  candidates.push({
    node: process.execPath,
    pnpmCjs: join(execDir, '..', '..', 'pnpm', 'bin', 'pnpm.cjs'),
  })
  return candidates
}

export async function resolvePnpmRunner(overrides: Pick<InstallOptions, 'nodeExecutable' | 'pnpmCjs'> = {}): Promise<PnpmRunner | undefined> {
  if (overrides.nodeExecutable !== undefined && overrides.pnpmCjs !== undefined) {
    if (await exists(overrides.nodeExecutable) && await exists(overrides.pnpmCjs)) {
      return { node: overrides.nodeExecutable, pnpmCjs: overrides.pnpmCjs }
    }
  }
  for (const candidate of candidateRunners()) {
    if (await exists(candidate.node) && await exists(candidate.pnpmCjs)) return candidate
  }
  return undefined
}

function failureText(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

export async function installProfileDependencies(options: InstallOptions): Promise<InstallResult> {
  const runner = await resolvePnpmRunner(options)
  if (runner === undefined) {
    return {
      ok: false,
      error: 'DSH bundled Node/pnpm runtime was not found; run pnpm install --no-frozen-lockfile in the profile directory manually',
    }
  }
  const command = `"${runner.node}" "${runner.pnpmCjs}" install --no-frozen-lockfile`
  try {
    const result = await execFileAsync(runner.node, [runner.pnpmCjs, 'install', '--no-frozen-lockfile'], {
      cwd: options.profileRoot,
      timeout: options.timeoutMs ?? 300_000,
      windowsHide: true,
      maxBuffer: 8 * 1024 * 1024,
      env: { ...process.env, npm_config_yes: 'true' },
    })
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim()
    return { ok: true, command, output: output.slice(-4000) }
  } catch (error) {
    const output = typeof error === 'object' && error !== null
      ? `${(error as { stdout?: unknown }).stdout ?? ''}${(error as { stderr?: unknown }).stderr ?? ''}`.trim()
      : ''
    return {
      ok: false,
      command,
      error: failureText(error),
      output: output.slice(-4000),
    }
  }
}
