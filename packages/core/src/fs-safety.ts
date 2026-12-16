import { realpath, stat } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { isErrno } from './hash.ts'

/** True when targetPath is lexically equal to or below rootPath. */
export function isPathWithin(rootPath: string, targetPath: string): boolean {
  const rootAbs = resolve(rootPath)
  const targetAbs = resolve(targetPath)
  const rel = relative(rootAbs, targetAbs)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

/**
 * Rejects a target whose lexical path escapes its mapped root or whose nearest
 * existing parent resolves through a symlink/junction outside the real root.
 * This checks the parent chain only; callers still reject a symlink at the
 * target itself with lstat/hashRegularFile.
 */
export async function assertParentWithinRoot(rootPath: string, targetPath: string): Promise<void> {
  const rootAbs = resolve(rootPath)
  const targetAbs = resolve(targetPath)
  if (targetAbs === rootAbs || !isPathWithin(rootAbs, targetAbs)) {
    throw new Error(`SYMLINK_ESCAPE: ${targetPath} is outside root ${rootPath}`)
  }

  let rootReal: string
  try {
    const rootInfo = await stat(rootAbs)
    if (!rootInfo.isDirectory()) throw new Error(`ROOT_NOT_A_DIRECTORY: ${rootAbs}`)
    rootReal = await realpath(rootAbs)
  } catch (error) {
    if (isErrno(error, 'ENOENT')) throw new Error(`ROOT_NOT_FOUND: ${rootAbs}`)
    throw error
  }

  let cursor = dirname(targetAbs)
  for (let depth = 0; depth < 256; depth += 1) {
    try {
      const info = await stat(cursor)
      if (!info.isDirectory()) throw new Error(`NOT_A_DIRECTORY: ${cursor}`)
      break
    } catch (error) {
      if (isErrno(error, 'ENOENT')) {
        const parent = dirname(cursor)
        if (parent === cursor) throw new Error(`ROOT_NOT_FOUND: ${rootAbs}`)
        cursor = parent
        continue
      }
      throw error
    }
  }

  const ancestorReal = await realpath(cursor)
  if (!isPathWithin(rootReal, ancestorReal)) {
    throw new Error(`SYMLINK_ESCAPE: ${targetPath} resolves outside ${rootAbs}`)
  }
}
