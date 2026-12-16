import { extname } from 'node:path'

const STRUCTURED_EXTENSIONS = new Set(['.json', '.jsonc', '.yml', '.yaml', '.toml', '.ini', '.conf'])

// Deliberately narrow: key name + a long literal value. Environment references
// and short placeholders do not match, and Markdown notes are never scanned.
const SECRET_LINE = /["']?(?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|password|passwd|private[_-]?key|authorization)["']?\s*[:=]\s*["']?(?:Bearer\s+)?[A-Za-z0-9_\-./+=]{12,}/i

function isStructuredConfigPath(relativePath: string): boolean {
  return STRUCTURED_EXTENSIONS.has(extname(relativePath).toLowerCase())
}

export function looksLikeSecretConfig(relativePath: string, bytes: Uint8Array): boolean {
  if (!isStructuredConfigPath(relativePath)) return false
  const text = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('utf8')
  return SECRET_LINE.test(text)
}
