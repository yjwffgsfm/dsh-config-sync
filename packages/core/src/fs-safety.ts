import { realpath, stat } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { isErrno } from './hash.ts'

export function isPathWithin(rootPath: string, targetPath: string): boolean {
  const rel = relative(resolve(rootPath), resolve(targetPath))
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

function errnoMessage(code: string, path: string): Error {
  return new Error(`${code}: ${path}`)
}

export class PathSafety {
  readonly #rootReals = new Map<string, Promise<string>>()
  readonly #dirReals = new Map<string, Promise<string>>()
  readonly #existingDirs = new Set<string>()

  #cache(map: Map<string, Promise<string>>, key: string, load: () => Promise<string>): Promise<string> {
    const existing = map.get(key)
    if (existing !== undefined) return existing
    const value = load().catch((error: unknown) => {
      if (map.get(key) === value) map.delete(key)
      throw error
    })
    map.set(key, value)
    return value
  }

  rootReal(rootPath: string): Promise<string> {
    const rootAbs = resolve(rootPath)
    return this.#cache(this.#rootReals, rootAbs, async () => {
      try {
        const info = await stat(rootAbs)
        if (!info.isDirectory()) throw errnoMessage('ROOT_NOT_A_DIRECTORY', rootAbs)
        const real = await realpath(rootAbs)
        this.#dirReals.set(rootAbs, Promise.resolve(real))
        this.#existingDirs.add(rootAbs)
        return real
      } catch (error) {
        if (isErrno(error, 'ENOENT')) throw errnoMessage('ROOT_NOT_FOUND', rootAbs)
        throw error
      }
    })
  }

  #directoryReal(dir: string): Promise<string> {
    return this.#cache(this.#dirReals, dir, async () => {
      let cursor = dir
      for (let depth = 0; depth < 256; depth += 1) {
        try {
          const info = await stat(cursor)
          if (!info.isDirectory()) throw errnoMessage('NOT_A_DIRECTORY', cursor)
          if (cursor === dir) this.#existingDirs.add(dir)
          return await realpath(cursor)
        } catch (error) {
          if (!isErrno(error, 'ENOENT')) throw error
          const parent = dirname(cursor)
          if (parent === cursor) throw errnoMessage('ROOT_NOT_FOUND', cursor)
          cursor = parent
        }
      }
      throw errnoMessage('PATH_TOO_DEEP', dir)
    })
  }

  async assertParent(rootPath: string, targetPath: string): Promise<void> {
    const rootAbs = resolve(rootPath)
    const targetAbs = resolve(targetPath)
    if (targetAbs === rootAbs || !isPathWithin(rootAbs, targetAbs)) {
      throw new Error(`SYMLINK_ESCAPE: ${targetPath} is outside root ${rootPath}`)
    }
    const [rootReal, parentReal] = await Promise.all([
      this.rootReal(rootAbs),
      this.#directoryReal(dirname(targetAbs)),
    ])
    if (!isPathWithin(rootReal, parentReal)) {
      throw new Error(`SYMLINK_ESCAPE: ${targetPath} resolves outside ${rootAbs}`)
    }
  }

  remember(dir: string, realPath: string): void {
    const normalized = resolve(dir)
    this.#dirReals.set(normalized, Promise.resolve(realPath))
    this.#existingDirs.add(normalized)
  }

  knowsDirectory(dir: string): boolean {
    return this.#existingDirs.has(resolve(dir))
  }
}

export async function assertParentWithinRoot(rootPath: string, targetPath: string): Promise<void> {
  await new PathSafety().assertParent(rootPath, targetPath)
}
