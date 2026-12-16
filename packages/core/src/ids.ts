const PORTABLE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/

export function isValidPortableId(value: string): boolean {
  return PORTABLE_ID_PATTERN.test(value)
}

export function targetKey(rootId: string, relativePath: string): string {
  return `${rootId}|${relativePath}`
}

export function fileEntryId(group: string, rootId: string, relativePath: string): string {
  return `${group}|${rootId}|${relativePath}`
}
