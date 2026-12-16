import { createHash, randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, mkdir, open, rename, rm } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import type { LocalFileProbe } from './types.ts'

export function sha256(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex')
}

export function errorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined
  const code = (error as { code?: unknown }).code
  return typeof code === 'string' ? code : undefined
}

export function isErrno(error: unknown, code: string): boolean {
  return errorCode(error) === code
}

export async function pathExists(path: string): Promise<boolean> {
  try {
    await lstat(path)
    return true
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return false
    throw error
  }
}

export async function atomicWriteFile(filePath: string, data: Uint8Array | string, mode = 0o600, durable = true): Promise<void> {
  const bytes = typeof data === 'string' ? Buffer.from(data, 'utf8') : data
  const dir = dirname(filePath)
  await mkdir(dir, { recursive: true })
  const temp = join(dir, `.${basename(filePath)}.${process.pid}.${randomUUID()}.tmp`)
  let handle: Awaited<ReturnType<typeof open>> | undefined
  try {
    handle = await open(temp, 'wx', mode)
    await handle.writeFile(bytes)
    if (durable) await handle.sync()
    await handle.close()
    handle = undefined
    await rename(temp, filePath)
  } catch (error) {
    if (handle !== undefined) await handle.close().catch(() => undefined)
    await rm(temp, { force: true }).catch(() => undefined)
    throw error
  }
}

export interface RegularFileData { readonly bytes: Buffer; readonly hash: string }
const NOFOLLOW = typeof (constants as { O_NOFOLLOW?: number }).O_NOFOLLOW === 'number'
  ? (constants as { O_NOFOLLOW: number }).O_NOFOLLOW
  : 0

export async function readRegularFile(path: string): Promise<RegularFileData | undefined> {
  if (NOFOLLOW === 0) {
    let info: Awaited<ReturnType<typeof lstat>>
    try {
      info = await lstat(path)
    } catch (error) {
      if (isErrno(error, 'ENOENT')) return undefined
      throw error
    }
    if (info.isSymbolicLink()) throw new Error(`Symlink is not allowed: ${path}`)
    if (!info.isFile()) throw new Error(`Not a regular file: ${path}`)
  }
  let handle: Awaited<ReturnType<typeof open>> | undefined
  try {
    handle = await open(path, constants.O_RDONLY | NOFOLLOW)
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return undefined
    if (NOFOLLOW !== 0 && isErrno(error, 'ELOOP')) throw new Error(`Symlink is not allowed: ${path}`)
    throw error
  }
  try {
    const info = await handle.stat()
    if (!info.isFile()) throw new Error(`Not a regular file: ${path}`)
    const bytes = await handle.readFile()
    return { bytes, hash: sha256(bytes) }
  } finally {
    await handle.close()
  }
}

export async function hashRegularFile(path: string): Promise<string | undefined> {
  return (await readRegularFile(path))?.hash
}

export function createFsProbe(): LocalFileProbe {
  return { hashOf: (input) => hashRegularFile(input.absolutePath) }
}
