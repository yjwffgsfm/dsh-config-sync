import { isAbsolute, relative, resolve, sep } from 'node:path'
import { isValidPortableId } from './ids.ts'
import type { RootId, RootMapping } from './types.ts'

export type PathFailureCode =
  | 'ROOT_UNMAPPED'
  | 'ROOT_UNCONFIRMED'
  | 'INVALID_RELATIVE_PATH'
  | 'PATH_ESCAPE'

export type RelativePathResult =
  | { readonly ok: true; readonly path: string }
  | { readonly ok: false; readonly code: 'INVALID_RELATIVE_PATH'; readonly message: string }

export type ResolveResult =
  | {
    readonly ok: true
    readonly root: RootMapping
    readonly relativePath: string
    readonly absolutePath: string
  }
  | {
    readonly ok: false
    readonly code: PathFailureCode
    readonly message: string
    readonly rootId: RootId
    readonly relativePath: string
  }

const WINDOWS_DRIVE = /^[A-Za-z]:/
const INVALID_SEGMENT_CHAR = /[<>:"|?*\u0000-\u001f]/
const WINDOWS_RESERVED_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i

function invalid(message: string): RelativePathResult {
  return { ok: false, code: 'INVALID_RELATIVE_PATH', message }
}

/**
 * Canonicalizes a relative path without guessing where it belongs.
 * Absolute paths, drive-qualified paths, traversal segments and characters
 * that cannot be represented reliably on all three platforms are rejected.
 */
export function canonicalizeRelativePath(input: string): RelativePathResult {
  if (typeof input !== 'string' || input.length === 0) return invalid('path must be a non-empty string')

  const slashed = input.replace(/\\/g, '/')
  if (slashed.startsWith('/')) return invalid('absolute paths are not allowed')
  if (WINDOWS_DRIVE.test(slashed)) return invalid('drive-qualified paths are not allowed')

  const segments = slashed.split('/')
  for (const segment of segments) {
    if (segment.length === 0) return invalid('empty path segments are not allowed')
    if (segment === '.' || segment === '..') {
      return invalid('relative segments "." and ".." are not allowed')
    }
    if (INVALID_SEGMENT_CHAR.test(segment)) {
      return invalid('path contains characters unsupported across platforms')
    }
    if (segment.endsWith('.') || segment.endsWith(' ')) {
      return invalid('path segments must not end with a dot or a space')
    }
    if (WINDOWS_RESERVED_NAME.test(segment)) {
      return invalid('path contains a Windows reserved device name')
    }
  }

  return { ok: true, path: segments.join('/') }
}

export class RootResolver {
  readonly #roots = new Map<RootId, RootMapping>()

  constructor(mappings: readonly RootMapping[]) {
    for (const mapping of mappings) {
      if (!isValidPortableId(mapping.id)) {
        throw new Error(`Invalid root id: ${mapping.id}`)
      }
      if (this.#roots.has(mapping.id)) {
        throw new Error(`Duplicate root id: ${mapping.id}`)
      }
      this.#roots.set(mapping.id, mapping)
    }
  }

  resolve(rootId: RootId, relativePath: string): ResolveResult {
    const rel = canonicalizeRelativePath(relativePath)
    if (!rel.ok) {
      return {
        ok: false,
        code: rel.code,
        message: rel.message,
        rootId,
        relativePath,
      }
    }

    const root = this.#roots.get(rootId)
    if (root === undefined || root.path.trim().length === 0) {
      return {
        ok: false,
        code: 'ROOT_UNMAPPED',
        message: `Root "${rootId}" is not mapped on this machine.`,
        rootId,
        relativePath: rel.path,
      }
    }

    if (!root.confirmed) {
      return {
        ok: false,
        code: 'ROOT_UNCONFIRMED',
        message: `Root "${rootId}" is mapped but has not been confirmed.`,
        rootId,
        relativePath: rel.path,
      }
    }

    const rootAbs = resolve(root.path)
    const targetAbs = resolve(rootAbs, ...rel.path.split('/'))
    const back = relative(rootAbs, targetAbs)
    const escaped = back === '' || back === '..' || back.startsWith(`..${sep}`) || isAbsolute(back)
    if (escaped) {
      return {
        ok: false,
        code: 'PATH_ESCAPE',
        message: `Resolved path escapes root "${rootId}".`,
        rootId,
        relativePath: rel.path,
      }
    }

    return {
      ok: true,
      root,
      relativePath: rel.path,
      absolutePath: targetAbs,
    }
  }

  getRoots(): readonly RootMapping[] {
    return [...this.#roots.values()]
  }
}
