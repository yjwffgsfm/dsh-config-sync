import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { atomicWriteFile, isErrno, sha256 } from './hash.ts'
import { collectManifestFiles, parseManifest, serializeManifest, validateManifest } from './manifest.ts'
import type { BlobSource, SyncManifest } from './types.ts'

export interface SnapshotRead {
  readonly manifest: SyncManifest
  readonly blobs: BlobSource
}

const SNAPSHOT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

function assertHash(hash: string): void {
  if (!/^[0-9a-f]{64}$/.test(hash)) throw new Error(`Invalid blob hash: ${hash}`)
}

function repoBlobPath(repoDir: string, hash: string): string {
  assertHash(hash)
  return join(repoDir, 'blobs', hash)
}

function repoManifestPath(repoDir: string): string {
  return join(repoDir, 'manifest.json')
}

function repoFilePath(repoDir: string, rootId: string, relativePath: string): string {
  return join(repoDir, encodeURIComponent(rootId), ...relativePath.split('/'))
}

function legacySnapshotFilePath(repoDir: string, snapshotId: string, rootId: string, relativePath: string): string | undefined {
  if (!SNAPSHOT_ID_PATTERN.test(snapshotId)) return undefined
  return join(repoDir, 'snapshots', snapshotId, encodeURIComponent(rootId), ...relativePath.split('/'))
}

async function readLegacyBlob(repoDir: string, hash: string): Promise<Uint8Array> {
  const bytes = await readFile(repoBlobPath(repoDir, hash))
  if (sha256(bytes) !== hash) throw new Error(`快照数据校验失败：${hash}`)
  return bytes
}

function createSnapshotBlobSource(
  repoDir: string,
  manifest: SyncManifest,
): BlobSource {
  const candidates = new Map<string, Array<{ path: string; label: string }>>()
  for (const file of collectManifestFiles(manifest)) {
    const label = `${file.rootId}/${file.relativePath}`
    const paths = [{ path: repoFilePath(repoDir, file.rootId, file.relativePath), label }]
    const legacy = legacySnapshotFilePath(repoDir, manifest.snapshotId, file.rootId, file.relativePath)
    if (legacy !== undefined) paths.push({ path: legacy, label })
    const list = candidates.get(file.hash)
    if (list === undefined) candidates.set(file.hash, paths)
    else list.push(...paths)
  }

  return {
    async read(hash) {
      assertHash(hash)
      for (const candidate of candidates.get(hash) ?? []) {
        let bytes: Buffer
        try {
          bytes = await readFile(candidate.path)
        } catch (error) {
          if (isErrno(error, 'ENOENT')) continue
          throw error
        }
        if (sha256(bytes) !== hash) throw new Error(`快照文件校验失败：${candidate.label}（可能被修改或换行转换）`)
        return bytes
      }
      return readLegacyBlob(repoDir, hash)
    },
  }
}

export async function readRepoManifest(repoDir: string): Promise<SyncManifest> {
  const text = await readFile(repoManifestPath(repoDir), 'utf8')
  const parsed = parseManifest(text)
  if (!parsed.ok) throw new Error(`Invalid manifest: ${parsed.errors.join('; ')}`)
  return parsed.manifest
}

export async function readSnapshot(repoDir: string): Promise<SnapshotRead> {
  const manifest = await readRepoManifest(repoDir)
  return {
    manifest,
    blobs: createSnapshotBlobSource(repoDir, manifest),
  }
}

/**
 * Writes the readable tree directly under repo/<rootId>/<relativePath>,
 * overwriting the previous capture. Manifest.json is written last. Legacy
 * snapshots/<id>/ and blobs/ directories are removed after a successful write.
 */
export async function writeSnapshot(
  repoDir: string,
  manifest: SyncManifest,
  blobs: ReadonlyMap<string, Uint8Array>,
): Promise<void> {
  const validation = validateManifest(manifest)
  if (!validation.ok) throw new Error(`Invalid manifest: ${validation.errors.join('; ')}`)

  let previous: SyncManifest | undefined
  try {
    previous = await readRepoManifest(repoDir)
  } catch (error) {
    if (!isErrno(error, 'ENOENT')) previous = undefined
  }

  const files = collectManifestFiles(manifest)
  const newKeys = new Set(files.map((file) => `${file.rootId}|${file.relativePath}`))
  for (const file of files) {
    const bytes = blobs.get(file.hash)
    if (bytes === undefined) throw new Error(`Missing content for ${file.rootId}|${file.relativePath}`)
    assertHash(file.hash)
    if (sha256(bytes) !== file.hash || bytes.byteLength !== file.size) {
      throw new Error(`Content does not match manifest: ${file.rootId}|${file.relativePath}`)
    }
    await atomicWriteFile(repoFilePath(repoDir, file.rootId, file.relativePath), bytes)
  }

  if (previous !== undefined) {
    for (const file of collectManifestFiles(previous)) {
      if (newKeys.has(`${file.rootId}|${file.relativePath}`)) continue
      await rm(repoFilePath(repoDir, file.rootId, file.relativePath), { force: true })
    }
  }

  await atomicWriteFile(repoManifestPath(repoDir), serializeManifest(manifest))
  await rm(join(repoDir, 'snapshots'), { recursive: true, force: true }).catch(() => undefined)
  await rm(join(repoDir, 'blobs'), { recursive: true, force: true }).catch(() => undefined)
}
