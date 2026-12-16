import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { parseDocument } from 'yaml'
import { IO_CONCURRENCY, mapLimit } from './async.ts'
import { PathSafety } from './fs-safety.ts'
import { isErrno, readRegularFile } from './hash.ts'
import { RootResolver } from './path-mapper.ts'
import { readJournal } from './state.ts'
import { validateSyncPlan } from './planner.ts'
import type { RootMapping, SyncPlan } from './types.ts'

export interface VerifyCheck { readonly code: string; readonly ok: boolean; readonly target?: string; readonly message: string }
export interface VerifyReport { readonly ok: boolean; readonly checks: readonly VerifyCheck[] }
export interface PreflightResult { readonly ok: boolean; readonly reasons: readonly string[] }
const check = (code: string, ok: boolean, target: string, message: string): VerifyCheck => ({ code, ok, target, message })

export function preflightPlan(plan: SyncPlan): PreflightResult {
  const validation = validateSyncPlan(plan)
  if (!validation.ok) {
    const reasons = [`invalid-plan:${validation.errors[0] ?? 'malformed'}`]
    const rawBlockers = (plan as unknown as { blockers?: unknown } | null | undefined)?.blockers
    if (Array.isArray(rawBlockers) && rawBlockers.length > 0) reasons.push(`blockers:${rawBlockers.length}`)
    return { ok: false, reasons }
  }
  const normalized = validation.plan
  const reasons: string[] = []
  if (normalized.mode !== 'config-only' && normalized.mode !== 'config-and-plugins') reasons.push(`unsupported-mode:${normalized.mode}`)
  if (normalized.blockers.length > 0) reasons.push(`blockers:${normalized.blockers.length}`)
  if (normalized.summary.conflict > 0) reasons.push(`conflicts:${normalized.summary.conflict}`)
  if (normalized.summary.blocked > 0) reasons.push(`blocked:${normalized.summary.blocked}`)
  if (normalized.summary.delete > 0) reasons.push('deletes-disabled')
  return { ok: reasons.length === 0, reasons }
}

function safetyCode(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  for (const code of ['ROOT_NOT_FOUND', 'ROOT_NOT_A_DIRECTORY', 'SYMLINK_ESCAPE', 'NOT_A_DIRECTORY']) {
    if (message.startsWith(`${code}:`)) return code
  }
  return 'PATH_ESCAPE'
}

function verifyTextSyntax(relativePath: string, text: string, target: string): VerifyCheck[] {
  const ext = extname(relativePath).toLowerCase()
  if (ext === '.json') {
    try { JSON.parse(text.replace(/^\uFEFF/, '')); return [check('SYNTAX_OK', true, target, 'JSON parsed successfully.')] } catch (error) {
      return [check('SYNTAX_ERROR', false, target, `JSON parse failed: ${error instanceof Error ? error.message : String(error)}`)]
    }
  }
  if (ext !== '.yaml' && ext !== '.yml') return []
  try {
    const document = parseDocument(text)
    if (document.errors.length === 0) return [check('SYNTAX_OK', true, target, 'YAML parsed successfully.')]
    return [check('SYNTAX_ERROR', false, target, `YAML parse failed: ${document.errors.map((error) => error.message).join('; ')}`)]
  } catch (error) {
    return [check('SYNTAX_ERROR', false, target, `YAML parse failed: ${error instanceof Error ? error.message : String(error)}`)]
  }
}

export async function verifyFileSyntax(absolutePath: string, relativePath: string, target: string): Promise<VerifyCheck[]> {
  const ext = extname(relativePath).toLowerCase()
  return ext === '.json' || ext === '.yaml' || ext === '.yml'
    ? verifyTextSyntax(relativePath, await readFile(absolutePath, 'utf8'), target)
    : []
}

async function verifyOne(
  resolver: RootResolver, safety: PathSafety, rootId: string, relativePath: string,
  targetPath: string | undefined, hash: string | undefined, missingCode = 'MISSING_REMOTE_HASH',
): Promise<VerifyCheck[]> {
  const target = `${rootId}|${relativePath}`
  const resolved = resolver.resolve(rootId, relativePath)
  if (!resolved.ok) return [check(resolved.code, false, target, resolved.message)]
  if (hash === undefined) {
    return [check(missingCode, false, target, missingCode === 'HASH_MISMATCH' ? `Expected null, got file content.` : 'Plan entry has no remote hash.')]
  }
  const root = resolver.getRoot(rootId)
  if (root === undefined) return [check('ROOT_UNMAPPED', false, target, `Root "${rootId}" is not mapped.`)]
  try { await safety.assertParent(root.path, targetPath ?? resolved.absolutePath) } catch (error) {
    return [check(safetyCode(error), false, target, error instanceof Error ? error.message : String(error))]
  }
  if (targetPath !== undefined && targetPath !== resolved.absolutePath) {
    return [check('TARGET_PATH_CHANGED', false, target, 'Journal target path no longer matches the root map.')]
  }
  try {
    const file = await readRegularFile(resolved.absolutePath)
    if (file === undefined) return [check('FILE_MISSING', false, target, 'Target file does not exist.')]
    if (file.hash !== hash) return [check('HASH_MISMATCH', false, target, `Expected ${hash}, got ${file.hash}.`)]
    return [check('HASH_MATCH', true, target, 'File hash matches the manifest.'), ...verifyTextSyntax(relativePath, file.bytes.toString('utf8'), target)]
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return [check('FILE_MISSING', false, target, 'Target file does not exist.')]
    return [check('VERIFY_READ_FAILED', false, target, error instanceof Error ? error.message : String(error))]
  }
}

export async function verifyPlanFiles(plan: SyncPlan, roots: readonly RootMapping[]): Promise<VerifyReport> {
  const resolver = new RootResolver(roots)
  const safety = new PathSafety()
  const entries = plan.entries.filter((entry) => entry.action !== 'blocked' && entry.action !== 'conflict' && entry.action !== 'delete')
  const groups = await mapLimit(entries, IO_CONCURRENCY, (entry) => verifyOne(resolver, safety, entry.rootId, entry.relativePath, undefined, entry.remoteHash))
  const checks = groups.flat()
  return { ok: checks.every((item) => item.ok), checks }
}

export async function verifyJournalFiles(stateDir: string, journalId: string, roots: readonly RootMapping[]): Promise<VerifyReport> {
  const journal = await readJournal(stateDir, journalId)
  const resolver = new RootResolver(roots)
  const safety = new PathSafety()
  const checks: VerifyCheck[] = [journal.state === 'committed'
    ? check('JOURNAL_STATE', true, journalId, 'Journal is committed.')
    : check('JOURNAL_STATE', false, journalId, `Journal state is ${journal.state}, not committed.`)]
  const active = journal.records.filter((record) => {
    if (record.committed) return true
    if (journal.state === 'committed') {
      checks.push(check('RECORD_NOT_COMMITTED', false, `${record.rootId}|${record.relativePath}`, 'Journal is committed but this record was not committed.'))
    }
    return false
  })
  const groups = await mapLimit(active, IO_CONCURRENCY, (record) => verifyOne(
    resolver, safety, record.rootId, record.relativePath, record.targetPath,
    record.afterHash ?? undefined, record.afterHash === null ? 'HASH_MISMATCH' : 'MISSING_REMOTE_HASH',
  ))
  for (const group of groups) checks.push(...group)
  return { ok: checks.every((item) => item.ok), checks }
}
