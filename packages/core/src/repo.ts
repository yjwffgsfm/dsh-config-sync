import { randomUUID } from 'node:crypto'
import { mkdir, open, readdir, readFile, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { IO_CONCURRENCY, mapLimit } from './async.ts'
import { atomicWriteFile, isErrno, sha256 } from './hash.ts'
import { collectManifestFiles, parseManifest, serializeManifest, validateManifest } from './manifest.ts'
import type { BlobSource, SyncManifest } from './types.ts'

export interface SnapshotRead { readonly manifest: SyncManifest; readonly blobs: BlobSource }
const GENERATION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const HASH_PATTERN = /^[0-9a-f]{64}$/
const repoManifestPath = (repoDir: string): string => join(repoDir, 'manifest.json')
const generationRoot = (repoDir: string, generation: string): string => join(repoDir, 'generations', generation)
function repoFilePath(repoDir: string, generation: string, rootId: string, relativePath: string): string {
  return join(generationRoot(repoDir, generation), encodeURIComponent(rootId), ...relativePath.split('/'))
}
function assertHash(hash: string): void {
  if (!HASH_PATTERN.test(hash)) throw new Error(`Invalid blob hash: ${hash}`)
}

async function writeDurableFile(filePath: string, bytes: Uint8Array): Promise<void> {
  const handle = await open(filePath, 'wx', 0o600)
  try {
    await handle.writeFile(bytes)
    await handle.sync()
  } finally {
    await handle.close()
  }
}

async function syncDirectory(path: string): Promise<void> {
  let handle: Awaited<ReturnType<typeof open>> | undefined
  try {
    handle = await open(path, 'r')
    await handle.sync()
  } catch {
    // Directory fsync is unsupported on some platforms/filesystems.
  } finally {
    await handle?.close().catch(() => undefined)
  }
}

function readBlobSource(repoDir: string, manifest: SyncManifest, generation: string): BlobSource {
  const candidates = new Map<string, Array<{ path: string; label: string }>>()
  for (const file of collectManifestFiles(manifest)) {
    const label = `${file.rootId}/${file.relativePath}`
    const entry = { path: repoFilePath(repoDir, generation, file.rootId, file.relativePath), label }
    const list = candidates.get(file.hash)
    if (list === undefined) candidates.set(file.hash, [entry])
    else list.push(entry)
  }
  const cache = new Map<string, Uint8Array>()
  return {
    async read(hash) {
      assertHash(hash)
      const cached = cache.get(hash)
      if (cached !== undefined) return cached
      const list = candidates.get(hash)
      if (list === undefined) throw new Error(`Blob is not referenced by the manifest: ${hash}`)
      let mismatch: string | undefined
      for (const candidate of list) {
        try {
          const bytes = await readFile(candidate.path)
          if (sha256(bytes) === hash) {
            cache.set(hash, bytes)
            return bytes
          }
          mismatch = candidate.label
        } catch (error) {
          if (!isErrno(error, 'ENOENT')) throw error
        }
      }
      throw new Error(`快照文件校验失败：${mismatch ?? list[0]!.label}（可能被修改或换行转换）`)
    },
  }
}

export async function readRepoManifest(repoDir: string): Promise<SyncManifest> {
  const parsed = parseManifest(await readFile(repoManifestPath(repoDir), 'utf8'))
  if (!parsed.ok) throw new Error(`Invalid manifest: ${parsed.errors.join('; ')}`)
  return parsed.manifest
}

export async function readSnapshot(repoDir: string): Promise<SnapshotRead> {
  const manifest = await readRepoManifest(repoDir)
  if (manifest.generation === undefined || !GENERATION_PATTERN.test(manifest.generation)) {
    throw new Error('Snapshot repository layout is outdated; recapture the configuration to publish a versioned generation')
  }
  return { manifest, blobs: readBlobSource(repoDir, manifest, manifest.generation) }
}

export async function writeSnapshot(repoDir: string, manifest: SyncManifest, blobs: ReadonlyMap<string, Uint8Array>): Promise<void> {
  const validation = validateManifest(manifest)
  if (!validation.ok) throw new Error(`Invalid manifest: ${validation.errors.join('; ')}`)
  let previous: SyncManifest | undefined
  try { previous = await readRepoManifest(repoDir) } catch (error) {
    if (!isErrno(error, 'ENOENT')) throw error
  }
  const files = collectManifestFiles(manifest)
  const verified = new Set<string>()
  for (const file of files) {
    const bytes = blobs.get(file.hash)
    if (bytes === undefined) throw new Error(`Missing content for ${file.rootId}|${file.relativePath}`)
    assertHash(file.hash)
    if (verified.has(file.hash)) {
      if (bytes.byteLength !== file.size) throw new Error(`Content does not match manifest: ${file.rootId}|${file.relativePath}`)
      continue
    }
    if (sha256(bytes) !== file.hash || bytes.byteLength !== file.size) {
      throw new Error(`Content does not match manifest: ${file.rootId}|${file.relativePath}`)
    }
    verified.add(file.hash)
  }

  const generation = `gen-${Date.now()}-${randomUUID().slice(0, 12)}`
  const published: SyncManifest = { ...manifest, generation }
  const publishedValidation = validateManifest(published)
  if (!publishedValidation.ok) throw new Error(`Invalid generated manifest: ${publishedValidation.errors.join('; ')}`)
  const root = generationRoot(repoDir, generation)
  const dirs = [...new Set([root, ...files.map((file) => dirname(repoFilePath(repoDir, generation, file.rootId, file.relativePath)))])]
  await mapLimit(dirs, IO_CONCURRENCY, (dir) => mkdir(dir, { recursive: true }))
  await mapLimit(files, IO_CONCURRENCY, (file) => writeDurableFile(
    repoFilePath(repoDir, generation, file.rootId, file.relativePath),
    blobs.get(file.hash)!,
  ))
  for (const dir of [...dirs, join(repoDir, 'generations')].sort((a, b) => b.length - a.length)) {
    await syncDirectory(dir)
  }

  await atomicWriteFile(repoManifestPath(repoDir), serializeManifest(published))
  await syncDirectory(repoDir)

  const obsoleteRoots = previous === undefined ? [] : [...new Set(previous.rootsUsed)]
  if (previous !== undefined && previous.generation === undefined) {
    await mapLimit(obsoleteRoots, IO_CONCURRENCY, (rootId) => (
      rm(join(repoDir, encodeURIComponent(rootId)), { recursive: true, force: true })
    ))
  }
  await Promise.all([
    rm(join(repoDir, 'snapshots'), { recursive: true, force: true }).catch(() => undefined),
    rm(join(repoDir, 'blobs'), { recursive: true, force: true }).catch(() => undefined),
  ])
  const generationsDir = join(repoDir, 'generations')
  const entries = await readdir(generationsDir, { withFileTypes: true }).catch(() => [])
  const keep = new Set([generation, ...(previous?.generation === undefined ? [] : [previous.generation])])
  await mapLimit(entries.filter((entry) => entry.isDirectory() && !keep.has(entry.name)), IO_CONCURRENCY, (entry) => (
    rm(join(generationsDir, entry.name), { recursive: true, force: true }).catch(() => undefined)
  ))
}
