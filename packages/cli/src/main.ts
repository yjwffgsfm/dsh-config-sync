#!/usr/bin/env node
import { homedir, hostname } from 'node:os'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  DEFAULT_SYNC_POLICY, ENGINE_VERSION, LockError, acquireLock, applyPlan, createFsProbe, installProfileDependencies,
  lockDirPath, pathExists, planApply, preflightPlan, readLocalState, readRepoManifest, readSnapshot, readStoredPlan,
  rollbackJournal, scanConfig, verifyJournalFiles, writeSnapshot, writeStoredPlan, type PlanIssue, type RootMapping,
  type SyncPlan, type VerifyReport, type RollbackResult,
} from '@dsh-config-sync/core'

const USAGE = `dsh-config-sync ${ENGINE_VERSION}

Usage:
  dsh-config-sync status   [--dsh-home DIR] [--profile NAME] [--repo DIR] [--roots FILE] [--state-dir DIR] [--json]
  dsh-config-sync capture  --repo DIR [--snapshot-id ID] [--machine-id ID] [--profile NAME] [--dsh-home DIR] [--roots FILE] [--state-dir DIR] [--json]
  dsh-config-sync plan     --repo DIR [--plan-id ID] [--overwrite] [--profile NAME] [--dsh-home DIR] [--roots FILE] [--state-dir DIR] [--json]
  dsh-config-sync apply    --repo DIR --plan PLAN_ID --yes [--skip-install] [--profile NAME] [--dsh-home DIR] [--roots FILE] [--state-dir DIR] [--json]
  dsh-config-sync verify   --journal JOURNAL_ID [--roots FILE] [--profile NAME] [--dsh-home DIR] [--state-dir DIR] [--json]
  dsh-config-sync rollback --journal JOURNAL_ID [--force] [--roots FILE] [--profile NAME] [--dsh-home DIR] [--state-dir DIR] [--json]

Defaults:
  dshHome   $DSH_HOME or ~/.dsh
  profile   desktop
  stateDir  <dshHome>/state/dsh-config-sync (not synced)
  roots     dshHome, profileRoot, agentsHome

Exit codes:
  0 success, 1 business/check failure, 2 arguments or format, 3 lock conflict, 4 rollback failure
`

interface Parsed { command: string; flags: Map<string, string | true> }
class CliError extends Error {
  constructor(message: string, readonly exitCode: number) { super(message); this.name = 'CliError' }
}
function fail(message: string, exitCode = 2): never { throw new CliError(message, exitCode) }

const BOOLEAN_FLAGS = new Set(['json', 'yes', 'force', 'skip-install', 'overwrite'])
const COMMAND_FLAGS: Readonly<Record<string, ReadonlySet<string>>> = {
  status: new Set(['dsh-home', 'profile', 'repo', 'state-dir', 'roots', 'json']),
  capture: new Set(['repo', 'machine-id', 'snapshot-id', 'profile', 'dsh-home', 'roots', 'state-dir', 'json']),
  plan: new Set(['repo', 'overwrite', 'profile', 'dsh-home', 'roots', 'state-dir', 'plan-id', 'json']),
  apply: new Set(['repo', 'plan', 'yes', 'skip-install', 'profile', 'dsh-home', 'roots', 'state-dir', 'json']),
  verify: new Set(['journal', 'roots', 'profile', 'dsh-home', 'state-dir', 'json']),
  rollback: new Set(['journal', 'force', 'roots', 'profile', 'dsh-home', 'state-dir', 'json']),
}

function parse(argv: string[]): Parsed {
  const command = argv[0] ?? 'help'
  const allowed = COMMAND_FLAGS[command]
  if (allowed === undefined && !['help', '--help', '-h', '--version', '-v'].includes(command)) fail(`Unknown command: ${command}`)
  const flags = new Map<string, string | true>()
  for (let index = 1; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === undefined) continue
    if (!arg.startsWith('--')) fail(`Unexpected argument: ${arg}`)
    let key = arg.slice(2)
    let inline: string | undefined
    const equals = key.indexOf('=')
    if (equals >= 0) { inline = key.slice(equals + 1); key = key.slice(0, equals) }
    if (key.length === 0) fail('Empty option name')
    if (allowed !== undefined && !allowed.has(key)) fail(`Unknown option: --${key}`)
    if (BOOLEAN_FLAGS.has(key)) {
      if (inline !== undefined) fail(`Option --${key} does not take a value`)
      flags.set(key, true)
      continue
    }
    let value = inline
    if (value === undefined) {
      const next = argv[index + 1]
      if (next === undefined || next.startsWith('--')) fail(`Missing value for --${key}`)
      value = next
      index += 1
    }
    if (value.length === 0) fail(`Missing value for --${key}`)
    flags.set(key, value)
  }
  return { command, flags }
}

const stringFlag = (parsed: Parsed, key: string): string | undefined => {
  const value = parsed.flags.get(key)
  return typeof value === 'string' ? value : undefined
}
const boolFlag = (parsed: Parsed, key: string): boolean => parsed.flags.get(key) === true
function need(parsed: Parsed, key: string): string {
  const value = stringFlag(parsed, key)
  if (value === undefined || value.length === 0) fail(`Missing --${key}`)
  return value
}
function nonEmptyEnv(name: string): string | undefined {
  const value = process.env[name]
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

const ROOT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
function readRootArray(value: unknown): RootMapping[] {
  if (!Array.isArray(value)) fail('Roots file must contain an array or an object with a roots array')
  return value.map((item, index) => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.path !== 'string' || typeof item.confirmed !== 'boolean') {
      fail(`Root entry ${index} must be { id, path, confirmed }`)
    }
    if (!ROOT_ID_PATTERN.test(item.id)) fail(`Root entry ${index} has invalid id: ${item.id}`)
    return { id: item.id, path: item.path, confirmed: item.confirmed }
  })
}

async function loadRoots(options: { dshHome: string; profile: string; rootFile?: string }): Promise<RootMapping[]> {
  const home = homedir()
  const base = new Map<string, RootMapping>([
    ['dshHome', { id: 'dshHome', path: options.dshHome, confirmed: true }],
    ['profileRoot', { id: 'profileRoot', path: join(options.dshHome, 'profiles', options.profile), confirmed: true }],
    ['agentsHome', { id: 'agentsHome', path: nonEmptyEnv('DSH_AGENTS_HOME') ?? join(home, '.agents'), confirmed: true }],
  ])
  if (options.rootFile !== undefined) {
    const text = await readFile(options.rootFile, 'utf8')
    let parsed: unknown
    try { parsed = JSON.parse(text) } catch { fail(`Roots file is not valid JSON: ${options.rootFile}`) }
    let entries: RootMapping[]
    if (Array.isArray(parsed)) entries = readRootArray(parsed)
    else if (isRecord(parsed) && Array.isArray(parsed.roots)) entries = readRootArray(parsed.roots)
    else if (isRecord(parsed)) {
      entries = Object.entries(parsed).flatMap(([id, value]) => {
        if (!ROOT_ID_PATTERN.test(id)) fail(`Roots file has invalid root id: ${id}`)
        if (typeof value === 'string') return [{ id, path: value, confirmed: true }]
        if (isRecord(value) && typeof value.path === 'string') return [{ id, path: value.path, confirmed: value.confirmed === true }]
        return []
      })
      if (entries.length === 0) fail('Roots file contains no usable root mappings')
    } else fail('Roots file must contain an array or an object')
    for (const entry of entries) base.set(entry.id, entry)
  }
  return [...base.values()]
}

function commonOptions(parsed: Parsed): { dshHome: string; profile: string; stateDir: string } {
  const dshHome = stringFlag(parsed, 'dsh-home') ?? nonEmptyEnv('DSH_HOME') ?? join(homedir(), '.dsh')
  return {
    dshHome, profile: stringFlag(parsed, 'profile') ?? 'desktop',
    stateDir: stringFlag(parsed, 'state-dir') ?? join(dshHome, 'state', 'dsh-config-sync'),
  }
}
function assertPlanId(planId: string): void {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(planId)) fail(`Invalid plan id: ${planId}`)
}
function print(value: unknown, json: boolean): void {
  console.log(json || typeof value !== 'string' ? JSON.stringify(value, null, 2) : value)
}

async function commandStatus(parsed: Parsed): Promise<number> {
  const base = commonOptions(parsed)
  const roots = await loadRoots({ dshHome: base.dshHome, profile: base.profile, rootFile: stringFlag(parsed, 'roots') })
  const state = await readLocalState(base.stateDir)
  const repoDir = stringFlag(parsed, 'repo')
  let manifest: { snapshotId: string; mode: string; files: number } | undefined
  if (repoDir !== undefined) {
    const loaded = await readRepoManifest(repoDir)
    manifest = {
      snapshotId: loaded.snapshotId, mode: loaded.mode,
      files: Object.values(loaded.groups).reduce((total, group) => total + group.files.length, 0),
    }
  }
  print({
    ok: true, engineVersion: ENGINE_VERSION, roots, stateDir: base.stateDir,
    localState: { appliedSnapshotId: state.appliedSnapshotId, files: Object.keys(state.files).length },
    snapshot: manifest ?? null, lockHeld: await pathExists(lockDirPath(base.stateDir)),
  }, boolFlag(parsed, 'json'))
  return 0
}

async function commandCapture(parsed: Parsed): Promise<number> {
  const repoDir = need(parsed, 'repo')
  const base = commonOptions(parsed)
  const roots = await loadRoots({ dshHome: base.dshHome, profile: base.profile, rootFile: stringFlag(parsed, 'roots') })
  const snapshotId = stringFlag(parsed, 'snapshot-id') ?? `snap-${new Date().toISOString().replace(/[-:.TZ]/g, '')}`
  const machineId = stringFlag(parsed, 'machine-id') ?? nonEmptyEnv('DSH_MACHINE_ID') ?? hostname()
  let lock
  try { lock = await acquireLock(base.stateDir, { planId: 'capture' }) } catch (error) {
    if (error instanceof LockError) fail(error.message, 3)
    throw error
  }
  let result: Awaited<ReturnType<typeof scanConfig>>
  try {
    result = await scanConfig({ roots, policy: DEFAULT_SYNC_POLICY, engineVersion: ENGINE_VERSION, sourceMachineId: machineId, snapshotId })
    await writeSnapshot(repoDir, result.manifest, result.blobs)
  } finally { await lock.release().catch(() => undefined) }
  print({
    ok: true, repo: repoDir, snapshotId,
    files: Object.values(result.manifest.groups).reduce((total, group) => total + group.files.length, 0),
    blobs: result.blobs.size, groups: Object.keys(result.manifest.groups), warnings: result.warnings as readonly PlanIssue[],
  }, boolFlag(parsed, 'json'))
  return 0
}

async function commandPlan(parsed: Parsed): Promise<number> {
  const repoDir = need(parsed, 'repo')
  const base = commonOptions(parsed)
  const roots = await loadRoots({ dshHome: base.dshHome, profile: base.profile, rootFile: stringFlag(parsed, 'roots') })
  const snapshot = await readSnapshot(repoDir)
  const plan = await planApply({
    manifest: snapshot.manifest, roots, probe: createFsProbe(), state: await readLocalState(base.stateDir),
    planId: stringFlag(parsed, 'plan-id'), overwrite: boolFlag(parsed, 'overwrite'),
  })
  assertPlanId(plan.planId)
  const planFile = await writeStoredPlan(base.stateDir, plan)
  const preflight = preflightPlan(plan)
  print({ ok: preflight.ok, plan, planFile }, boolFlag(parsed, 'json'))
  return preflight.ok ? 0 : 1
}

async function commandApply(parsed: Parsed): Promise<number> {
  const repoDir = need(parsed, 'repo')
  const planId = need(parsed, 'plan')
  if (!boolFlag(parsed, 'yes')) fail('Refusing to write without --yes; review the plan first')
  const base = commonOptions(parsed)
  const roots = await loadRoots({ dshHome: base.dshHome, profile: base.profile, rootFile: stringFlag(parsed, 'roots') })
  let plan: SyncPlan
  try { plan = await readStoredPlan(base.stateDir, planId) } catch (error) {
    fail(error instanceof Error ? error.message : String(error), 2)
  }
  const snapshot = await readSnapshot(repoDir)
  if (plan.manifestSnapshotId !== snapshot.manifest.snapshotId) {
    fail(`Plan snapshot ${plan.manifestSnapshotId} does not match repository snapshot ${snapshot.manifest.snapshotId}`, 1)
  }
  const result = await applyPlan({
    plan, manifest: snapshot.manifest, roots, blobs: snapshot.blobs, stateDir: base.stateDir,
  })
  const pluginSelected = plan.entries.some((entry) => (
    (entry.group === 'profile' || entry.group === 'local-plugins')
    && entry.action !== 'blocked' && entry.action !== 'conflict' && entry.action !== 'delete'
  ))
  if (result.ok && snapshot.manifest.mode === 'config-and-plugins' && pluginSelected && !boolFlag(parsed, 'skip-install')) {
    const profileRoot = roots.find((root) => root.id === 'profileRoot' && root.confirmed)?.path ?? join(base.dshHome, 'profiles', base.profile)
    const install = await installProfileDependencies({ profileRoot })
    print({ ...result, install }, boolFlag(parsed, 'json'))
    return install.ok ? 0 : 1
  }
  print(result, boolFlag(parsed, 'json'))
  return result.ok ? 0 : result.errorCode === 'LOCKED' ? 3 : result.errorCode === 'ROLLBACK_FAILED' ? 4 : 1
}

async function commandVerify(parsed: Parsed): Promise<number> {
  const journalId = need(parsed, 'journal')
  const base = commonOptions(parsed)
  const roots = await loadRoots({ dshHome: base.dshHome, profile: base.profile, rootFile: stringFlag(parsed, 'roots') })
  const report: VerifyReport = await verifyJournalFiles(base.stateDir, journalId, roots)
  print(report, boolFlag(parsed, 'json'))
  return report.ok ? 0 : 1
}

async function commandRollback(parsed: Parsed): Promise<number> {
  const journalId = need(parsed, 'journal')
  const base = commonOptions(parsed)
  const rootFile = stringFlag(parsed, 'roots')
  const roots = rootFile === undefined ? undefined : await loadRoots({ dshHome: base.dshHome, profile: base.profile, rootFile })
  const result: RollbackResult = await rollbackJournal(base.stateDir, journalId, {
    force: boolFlag(parsed, 'force'), ...(roots === undefined ? {} : { roots }),
  })
  print(result, boolFlag(parsed, 'json'))
  return result.ok ? 0 : result.errorCode === 'LOCKED' ? 3 : 4
}

async function main(): Promise<number> {
  const argv = process.argv.slice(2)
  if (argv[0] === '--version' || argv[0] === '-v') { console.log(ENGINE_VERSION); return 0 }
  if (argv.includes('--help') || argv.includes('-h') || argv[0] === 'help') { console.log(USAGE); return 0 }
  const parsed = parse(argv)
  switch (parsed.command) {
    case 'status': return commandStatus(parsed)
    case 'capture': return commandCapture(parsed)
    case 'plan': return commandPlan(parsed)
    case 'apply': return commandApply(parsed)
    case 'verify': return commandVerify(parsed)
    case 'rollback': return commandRollback(parsed)
    default: fail(`Unknown command: ${parsed.command}`)
  }
}

try {
  process.exitCode = await main()
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = error instanceof CliError ? error.exitCode : 1
}
