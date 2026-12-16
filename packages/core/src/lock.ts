import { hostname as currentHostname } from 'node:os'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { errorCode, isErrno } from './hash.ts'

export interface LockOwner { readonly pid: number; readonly hostname: string; readonly token: string; readonly planId: string; readonly startedAt: string }
export interface LockOptions { readonly planId?: string; readonly staleAfterMs?: number; readonly now?: () => number }
export interface LockHandle { readonly owner: LockOwner; release(): Promise<void> }
export class LockError extends Error {
  readonly code = 'LOCKED'
  constructor(message: string) { super(message); this.name = 'LockError' }
}

function processAlive(pid: number): boolean {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false
  try { process.kill(pid, 0); return true } catch (error) { return errorCode(error) !== 'ESRCH' }
}
export const lockDirPath = (stateDir: string): string => join(stateDir, 'sync.lock')
export const lockOwnerPath = (stateDir: string): string => join(lockDirPath(stateDir), 'owner.json')

async function readOwnerFrom(lockDir: string): Promise<LockOwner | undefined> {
  try {
    const value = JSON.parse(await readFile(join(lockDir, 'owner.json'), 'utf8')) as Partial<LockOwner>
    if (typeof value.pid !== 'number' || typeof value.token !== 'string' || typeof value.hostname !== 'string') return undefined
    return {
      pid: value.pid, hostname: value.hostname, token: value.token,
      planId: typeof value.planId === 'string' ? value.planId : '', startedAt: typeof value.startedAt === 'string' ? value.startedAt : '',
    }
  } catch { return undefined }
}

async function isStale(stateDir: string, owner: LockOwner | undefined, staleAfterMs: number, now: () => number): Promise<boolean> {
  let ageMs = 0
  try { ageMs = Math.max(0, now() - (await stat(lockDirPath(stateDir))).mtimeMs) } catch (error) {
    if (isErrno(error, 'ENOENT')) return false
    throw error
  }
  if (owner !== undefined && owner.hostname === currentHostname()) return !processAlive(owner.pid)
  return owner === undefined && ageMs > staleAfterMs
}

export async function acquireLock(stateDir: string, options: LockOptions = {}): Promise<LockHandle> {
  const staleAfterMs = options.staleAfterMs ?? 30 * 60 * 1000
  const now = options.now ?? (() => Date.now())
  await mkdir(stateDir, { recursive: true })
  const dir = lockDirPath(stateDir)
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await mkdir(dir)
      const owner: LockOwner = {
        pid: process.pid, hostname: currentHostname(), token: randomUUID(),
        planId: options.planId ?? '', startedAt: new Date(now()).toISOString(),
      }
      try { await writeFile(join(dir, 'owner.json'), `${JSON.stringify(owner, null, 2)}\n`, 'utf8') } catch (error) {
        await rm(dir, { recursive: true, force: true }).catch(() => undefined)
        throw error
      }
      return {
        owner,
        async release() {
          const quarantine = `${dir}.release-${randomUUID()}`
          try { await rename(dir, quarantine) } catch (error) {
            if (isErrno(error, 'ENOENT')) return
            throw error
          }
          if ((await readOwnerFrom(quarantine))?.token === owner.token) {
            await rm(quarantine, { recursive: true, force: true }).catch(() => undefined)
            return
          }
          await rename(quarantine, dir).catch(() => rm(quarantine, { recursive: true, force: true }).catch(() => undefined))
        },
      }
    } catch (error) {
      if (!isErrno(error, 'EEXIST')) throw error
      const owner = await readOwnerFrom(dir)
      if (attempt >= 2 || !await isStale(stateDir, owner, staleAfterMs, now)) throw new LockError(`Another sync operation holds the lock at ${dir}`)
      const quarantine = `${dir}.stale-${randomUUID()}`
      try { await rename(dir, quarantine) } catch (moveError) {
        if (isErrno(moveError, 'ENOENT')) continue
        throw new LockError(`Another sync operation holds the lock at ${dir}`)
      }
      if (((await readOwnerFrom(quarantine))?.token ?? null) !== (owner?.token ?? null)) {
        await rename(quarantine, dir).catch(() => undefined)
        throw new LockError(`Another sync operation holds the lock at ${dir}`)
      }
      await rm(quarantine, { recursive: true, force: true }).catch(() => undefined)
    }
  }
  throw new LockError(`Another sync operation holds the lock at ${dir}`)
}
