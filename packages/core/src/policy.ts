import type { GroupId, RootId, SyncMode } from './types.ts'

export interface ConfigSource {
  readonly group: GroupId
  readonly rootId: RootId
  /** File or directory path relative to the mapped root. */
  readonly relativePath: string
  readonly kind: 'file' | 'directory'
  readonly optional: boolean
}

export interface SyncPolicy {
  readonly mode: SyncMode
  readonly enabledGroups: readonly GroupId[]
  readonly sources: readonly ConfigSource[]
  readonly maxFileBytes?: number
  readonly denyPathSegments?: readonly string[]
  readonly denyFilePatterns?: readonly RegExp[]
  readonly scanContentForSecrets?: boolean
  readonly captureLinkedPlugins?: boolean
  readonly capturePluginData?: boolean
  readonly includePlugins?: readonly string[]
  readonly includeLocalPlugins?: readonly string[]
  readonly includePluginData?: readonly string[]
}

export const DEFAULT_CONFIG_SOURCES: readonly ConfigSource[] = [
  { group: 'profile', rootId: 'profileRoot', relativePath: 'package.json', kind: 'file', optional: true },
  { group: 'profile', rootId: 'profileRoot', relativePath: 'pnpm-lock.yaml', kind: 'file', optional: true },
  { group: 'profile', rootId: 'profileRoot', relativePath: 'cordis.yml', kind: 'file', optional: true },
  { group: 'profile', rootId: 'profileRoot', relativePath: 'cordis.patch.yml', kind: 'file', optional: true },
  { group: 'profile', rootId: 'profileRoot', relativePath: 'pnpm-workspace.yaml', kind: 'file', optional: true },

  { group: 'prompt', rootId: 'dshHome', relativePath: 'AGENTS.md', kind: 'file', optional: true },
  { group: 'prompt', rootId: 'dshHome', relativePath: 'prompt-inject.md', kind: 'file', optional: true },
  { group: 'prompt', rootId: 'agentsHome', relativePath: 'AGENTS.md', kind: 'file', optional: true },

  { group: 'skills', rootId: 'dshHome', relativePath: 'skills', kind: 'directory', optional: true },
  { group: 'skills', rootId: 'agentsHome', relativePath: 'skills', kind: 'directory', optional: true },

  { group: 'presets', rootId: 'dshHome', relativePath: '.agent-presets', kind: 'directory', optional: true },
  { group: 'memory', rootId: 'dshHome', relativePath: 'soul-md', kind: 'directory', optional: true },

  { group: 'plugin-settings', rootId: 'profileRoot', relativePath: '.dsh-market/state.json', kind: 'file', optional: true },
  { group: 'plugin-settings', rootId: 'dshHome', relativePath: 'storages/mcp_connector.json', kind: 'file', optional: true },
  { group: 'plugin-settings', rootId: 'dshHome', relativePath: 'dsh-windows-mcp.versions.json', kind: 'file', optional: true },
  { group: 'plugin-settings', rootId: 'dshHome', relativePath: 'dsh-startup.json', kind: 'file', optional: true },
]

export const DEFAULT_DENY_PATH_SEGMENTS: readonly string[] = [
  '.git',
  'node_modules',
  'sessions',
  'attachments',
  'local-plugins',
  'workspaces',
  'cache',
  'logs',
  'electron',
  'browser-profile',
  'browser-profiles',
]

export const DEFAULT_DENY_FILE_PATTERNS: readonly RegExp[] = [
  /^\.env(\..*)?$/i,
  /^\.credentials\.ya?ml$/i,
  /^\.(?:npmrc|pypirc|netrc)$/i,
  /.*credentials.*\.json$/i,
  /.*(?:token|secret|password|passwd)s?(?:[._-].*)?\.(?:json|jsonc|ya?ml|toml|ini|conf)$/i,
  /^relay.*\.json$/i,
  /^workspace(-registry)?\.json$/i,
  /^id_(?:rsa|ed25519|ecdsa)(?:\.pub)?$/i,
  /.*\.(db|sqlite|sqlite3|pem|key|pfx|p12)$/i,
]

export const DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS: readonly string[] = [
  'profiles',
  'skills',
  'sessions',
  'attachments',
  'backups',
  'dsh-runtimes',
  'electron',
  'logs',
  'ssh-ops-logs',
  'state',
  'storages',
  '.agent-presets',
  'soul-md',
  'local-plugin-sources',
  'dsh-market',
  'cloudflare-run',
  'cloudflared',
  'node_modules',
  'cache',
]

/** Config-like file extensions auto-discovered as plugin data at the DSH home root and under storages/. */
export const PLUGIN_DATA_CONFIG_EXTENSIONS: readonly string[] = [
  '.json',
  '.jsonc',
  '.yaml',
  '.yml',
  '.toml',
  '.ini',
  '.conf',
  '.cfg',
  '.xml',
  '.properties',
]

export function isPluginDataConfigFile(name: string): boolean {
  if (name.startsWith('.') || name.includes('\\')) return false
  const lower = name.toLowerCase()
  return PLUGIN_DATA_CONFIG_EXTENSIONS.some((extension) => lower.endsWith(extension))
}

/**
 * Default policy: migrate configuration plus plugins (profile dependencies and
 * lockfile, local linked plugin sources, plugin settings/data). Session logs
 * and workspace trees remain outside this policy.
 */
export const DEFAULT_SYNC_POLICY: SyncPolicy = {
  mode: 'config-and-plugins',
  enabledGroups: [
    'profile',
    'prompt',
    'skills',
    'presets',
    'memory',
    'plugin-settings',
    'plugin-data',
    'local-plugins',
  ],
  sources: DEFAULT_CONFIG_SOURCES,
  denyPathSegments: DEFAULT_DENY_PATH_SEGMENTS,
  denyFilePatterns: DEFAULT_DENY_FILE_PATTERNS,
  scanContentForSecrets: false,
  captureLinkedPlugins: true,
  capturePluginData: true,
}
