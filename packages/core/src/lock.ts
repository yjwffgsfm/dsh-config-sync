import { hostname as currentHostname } from 'node:os'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { errorCode, isErrno } from './hash.ts'

export interface LockOwner {
  readonly pid: number
  readonly hostname: string
  readonly token: string
  readonly planId: string
  readonly startedAt: string
}

export interface LockOptions {
  readonly planId?: string
  readonly staleAfterMs?: number
  readonly now?: () => number
}

export interface LockHandle {
  readonly owner: LockOwner
  release(): Promise<void>
}

export class LockError extends Error {
  readonly code = 'LOCKED'
  constructor(message: string) {
    super(message)
    this.name = 'LockError'
  }
}

function processAlive(pid: number): boolean {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return errorCode(error) !== 'ESRCH'
  }
}

export function lockDirPath(stateDir: string): string {
  return join(stateDir, 'sync.lock')
}

export function lockOwnerPath(stateDir: string): string {
  return join(lockDirPath(stateDir), 'owner.json')
}

async function readOwner(stateDir: string): Promise<LockOwner | undefined> {
  try {
    const value = JSON.parse(await readFile(lockOwnerPath(stateDir), 'utf8')) as Partial<LockOwner>
    if (typeof value.pid !== 'number' || typeof value.token !== 'string' || typeof value.hostname !== 'string') {
      return undefined
    }
    return {
      pid: value.pid,
      hostname: value.hostname,
      token: value.token,
      planId: typeof value.planId === 'string' ? value.planId : '',
      startedAt: typeof value.startedAt === 'string' ? value.startedAt : '',
    }
  } catch {
    return undefined
  }
}

async function isStale(stateDir: string, owner: LockOwner | undefined, staleAfterMs: number, now: () => number): Promise<boolean> {
  let ageMs = 0
  try {
    const info = await stat(lockDirPath(stateDir))
    ageMs = Math.max(0, now() - info.mtimeMs)
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return false
    throw error
  }
  if (owner !== undefined && owner.hostname === currentHostname()) {
    // A live local owner keeps the lock regardless of age. Do not steal a
    // long-running apply just because it exceeded the stale timeout.
    return !processAlive(owner.pid)
  }
  return ageMs > staleAfterMs
}

export async function acquireLock(stateDir: string, options: LockOptions = {}): Promise<LockHandle> {
  const staleAfterMs = options.staleAfterMs ?? 30 * 60 * 1000
  const now = options.now ?? (() => Date.now())
  await mkdir(stateDir, { recursive: true })
  const dir = lockDirPath(stateDir)

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await mkdir(dir)
      const owner: LockOwner = {
        pid: process.pid,
        hostname: currentHostname(),
        token: randomUUID(),
        planId: options.planId ?? '',
        startedAt: new Date(now()).toISOString(),
      }
      try {
        await writeFile(lockOwnerPath(stateDir), `${JSON.stringify(owner, null, 2)}\n`, 'utf8')
      } catch (error) {
        await rm(dir, { recursive: true, force: true }).catch(() => undefined)
        throw error
      }
      return {
        owner,
        async release() {
          const current = await readOwner(stateDir)
          if (current?.token !== owner.token) return
          await rm(dir, { recursive: true, force: true })
        },
      }
    } catch (error) {
      if (!isErrno(error, 'EEXIST')) throw error
      const owner = await readOwner(stateDir)
      if (attempt === 0 && await isStale(stateDir, owner, staleAfterMs, now)) {
        // Re-read before removing so a just-created replacement lock is not
        // deleted merely because it replaced a stale owner in between.
        const latest = await readOwner(stateDir)
        if ((latest?.token ?? null) === (owner?.token ?? null)) {
          await rm(dir, { recursive: true, force: true }).catch(() => undefined)
          continue
        }
      }
      throw new LockError(`Another sync operation holds the lock at ${dir}`)
    }
  }
  throw new LockError(`Another sync operation holds the lock at ${dir}`)
}
