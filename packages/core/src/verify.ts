import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { parseDocument } from 'yaml'
import { createFsProbe, hashRegularFile, isErrno } from './hash.ts'
import { RootResolver } from './path-mapper.ts'
import { readJournal } from './state.ts'
import { assertParentWithinRoot } from './fs-safety.ts'
import { validateSyncPlan } from './planner.ts'
import type { RootMapping, SyncPlan } from './types.ts'

export interface VerifyCheck {
  readonly code: string
  readonly ok: boolean
  readonly target?: string
  readonly message: string
}

export interface VerifyReport {
  readonly ok: boolean
  readonly checks: readonly VerifyCheck[]
}

export interface PreflightResult {
  readonly ok: boolean
  readonly reasons: readonly string[]
}

/** Pure preflight over a plan; filesystem and parser checks run during apply/verify. */
export function preflightPlan(plan: SyncPlan): PreflightResult {
  const reasons: string[] = []
  const validation = validateSyncPlan(plan)
  if (!validation.ok) {
    reasons.push(`invalid-plan:${validation.errors[0] ?? 'malformed'}`)
    const rawBlockers = (plan as unknown as { blockers?: unknown } | null | undefined)?.blockers
    if (Array.isArray(rawBlockers) && rawBlockers.length > 0) {
      reasons.push(`blockers:${rawBlockers.length}`)
    }
    return { ok: false, reasons }
  }
  const normalized = validation.plan
  if (normalized.mode !== 'config-only' && normalized.mode !== 'config-and-plugins') {
    reasons.push(`unsupported-mode:${normalized.mode}`)
  }
  if (normalized.blockers.length > 0) reasons.push(`blockers:${normalized.blockers.length}`)
  if (normalized.summary.conflict > 0) reasons.push(`conflicts:${normalized.summary.conflict}`)
  if (normalized.summary.blocked > 0) reasons.push(`blocked:${normalized.summary.blocked}`)
  if (normalized.summary.delete > 0) reasons.push('deletes-disabled')
  return { ok: reasons.length === 0, reasons }
}

function check(code: string, ok: boolean, target: string, message: string): VerifyCheck {
  return { code, ok, target, message }
}

function safetyCode(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  for (const code of ['ROOT_NOT_FOUND', 'ROOT_NOT_A_DIRECTORY', 'SYMLINK_ESCAPE', 'NOT_A_DIRECTORY']) {
    if (message.startsWith(`${code}:`)) return code
  }
  return 'PATH_ESCAPE'
}

export async function verifyFileSyntax(
  absolutePath: string,
  relativePath: string,
  target: string,
): Promise<VerifyCheck[]> {
  const ext = extname(relativePath).toLowerCase()
  if (ext !== '.json' && ext !== '.yaml' && ext !== '.yml') return []
  const text = await readFile(absolutePath, 'utf8')
  if (ext === '.json') {
    try {
      JSON.parse(text.replace(/^\uFEFF/, ''))
      return [check('SYNTAX_OK', true, target, 'JSON parsed successfully.')]
    } catch (error) {
      return [check('SYNTAX_ERROR', false, target, `JSON parse failed: ${error instanceof Error ? error.message : String(error)}`)]
    }
  }
  try {
    const document = parseDocument(text)
    if (document.errors.length > 0) {
      return [check(
        'SYNTAX_ERROR',
        false,
        target,
        `YAML parse failed: ${document.errors.map((error) => error.message).join('; ')}`,
      )]
    }
    return [check('SYNTAX_OK', true, target, 'YAML parsed successfully.')]
  } catch (error) {
    return [check('SYNTAX_ERROR', false, target, `YAML parse failed: ${error instanceof Error ? error.message : String(error)}`)]
  }
}

export async function verifyPlanFiles(
  plan: SyncPlan,
  roots: readonly RootMapping[],
): Promise<VerifyReport> {
  const resolver = new RootResolver(roots)
  const probe = createFsProbe()
  const checks: VerifyCheck[] = []

  for (const entry of plan.entries) {
    if (entry.action === 'blocked' || entry.action === 'conflict' || entry.action === 'delete') continue
    const target = `${entry.rootId}|${entry.relativePath}`
    const resolved = resolver.resolve(entry.rootId, entry.relativePath)
    if (!resolved.ok) {
      checks.push(check(resolved.code, false, target, resolved.message))
      continue
    }
    if (entry.remoteHash === undefined) {
      checks.push(check('MISSING_REMOTE_HASH', false, target, 'Plan entry has no remote hash.'))
      continue
    }

    try {
      const root = resolver.getRoots().find((candidate) => candidate.id === entry.rootId)
      if (root === undefined) {
        checks.push(check('ROOT_UNMAPPED', false, target, `Root "${entry.rootId}" is not mapped.`))
        continue
      }
      try {
        await assertParentWithinRoot(root.path, resolved.absolutePath)
      } catch (error) {
        checks.push(check(
          safetyCode(error),
          false,
          target,
          error instanceof Error ? error.message : String(error),
        ))
        continue
      }
      const actual = await probe.hashOf({
        rootId: entry.rootId,
        relativePath: entry.relativePath,
        absolutePath: resolved.absolutePath,
      })
      if (actual === undefined) {
        checks.push(check('FILE_MISSING', false, target, 'Target file does not exist.'))
        continue
      }
      if (actual !== entry.remoteHash) {
        checks.push(check('HASH_MISMATCH', false, target, `Expected ${entry.remoteHash}, got ${actual}.`))
        continue
      }
      checks.push(check('HASH_MATCH', true, target, 'File hash matches the manifest.'))
      checks.push(...await verifyFileSyntax(resolved.absolutePath, entry.relativePath, target))
    } catch (error) {
      checks.push(check(
        'VERIFY_READ_FAILED',
        false,
        target,
        error instanceof Error ? error.message : String(error),
      ))
    }
  }

  return { ok: checks.every((item) => item.ok), checks }
}

export async function verifyJournalFiles(
  stateDir: string,
  journalId: string,
  roots: readonly RootMapping[],
): Promise<VerifyReport> {
  const journal = await readJournal(stateDir, journalId)
  const resolver = new RootResolver(roots)
  const checks: VerifyCheck[] = []

  if (journal.state !== 'committed') {
    checks.push(check('JOURNAL_STATE', false, journalId, `Journal state is ${journal.state}, not committed.`))
  } else {
    checks.push(check('JOURNAL_STATE', true, journalId, 'Journal is committed.'))
  }

  for (const record of journal.records) {
    const target = `${record.rootId}|${record.relativePath}`
    if (!record.committed) {
      if (journal.state === 'committed') {
        checks.push(check('RECORD_NOT_COMMITTED', false, target, 'Journal is committed but this record was not committed.'))
      }
      continue
    }
    const resolved = resolver.resolve(record.rootId, record.relativePath)
    if (!resolved.ok) {
      checks.push(check(resolved.code, false, target, resolved.message))
      continue
    }
    if (resolved.absolutePath !== record.targetPath) {
      checks.push(check('TARGET_PATH_CHANGED', false, target, 'Journal target path no longer matches the root map.'))
      continue
    }
    try {
      const root = resolver.getRoots().find((candidate) => candidate.id === record.rootId)
      if (root === undefined) {
        checks.push(check('ROOT_UNMAPPED', false, target, `Root "${record.rootId}" is not mapped.`))
        continue
      }
      try {
        await assertParentWithinRoot(root.path, record.targetPath)
      } catch (error) {
        checks.push(check(
          safetyCode(error),
          false,
          target,
          error instanceof Error ? error.message : String(error),
        ))
        continue
      }
      const actual = await hashRegularFile(record.targetPath)
      if (actual === undefined) {
        checks.push(check('FILE_MISSING', false, target, 'Journal target is missing.'))
        continue
      }
      if (record.afterHash === null || actual !== record.afterHash) {
        checks.push(check('HASH_MISMATCH', false, target, `Expected ${record.afterHash ?? 'null'}, got ${actual}.`))
        continue
      }
      checks.push(check('HASH_MATCH', true, target, 'Journal target matches afterHash.'))
      checks.push(...await verifyFileSyntax(record.targetPath, record.relativePath, target))
    } catch (error) {
      if (isErrno(error, 'ENOENT')) {
        checks.push(check('FILE_MISSING', false, target, 'Journal target is missing.'))
      } else {
        checks.push(check(
          'VERIFY_READ_FAILED',
          false,
          target,
          error instanceof Error ? error.message : String(error),
        ))
      }
    }
  }

  return { ok: checks.every((item) => item.ok), checks }
}
