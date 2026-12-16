import type { GroupId, RootId, SyncMode } from './types.ts'

export interface ConfigSource {
  readonly group: GroupId; readonly rootId: RootId; readonly relativePath: string
  readonly kind: 'file' | 'directory'; readonly optional: boolean
}
export interface SyncPolicy {
  readonly mode: SyncMode; readonly enabledGroups: readonly GroupId[]; readonly sources: readonly ConfigSource[]
  readonly maxFileBytes?: number; readonly denyPathSegments?: readonly string[]; readonly denyFilePatterns?: readonly RegExp[]
  readonly scanContentForSecrets?: boolean; readonly captureLinkedPlugins?: boolean; readonly capturePluginData?: boolean
  readonly includePlugins?: readonly string[]; readonly includeLocalPlugins?: readonly string[]; readonly includePluginData?: readonly string[]
}

const file = (group: string, rootId: string, relativePath: string): ConfigSource => ({ group, rootId, relativePath, kind: 'file', optional: true })
const dir = (group: string, rootId: string, relativePath: string): ConfigSource => ({ group, rootId, relativePath, kind: 'directory', optional: true })

export const DEFAULT_CONFIG_SOURCES: readonly ConfigSource[] = [
  file('profile', 'profileRoot', 'package.json'), file('profile', 'profileRoot', 'pnpm-lock.yaml'),
  file('profile', 'profileRoot', 'cordis.yml'), file('profile', 'profileRoot', 'cordis.patch.yml'),
  file('profile', 'profileRoot', 'pnpm-workspace.yaml'),
  file('prompt', 'dshHome', 'AGENTS.md'), file('prompt', 'dshHome', 'prompt-inject.md'),
  file('prompt', 'agentsHome', 'AGENTS.md'),
  dir('skills', 'dshHome', 'skills'), dir('skills', 'agentsHome', 'skills'),
  dir('presets', 'dshHome', '.agent-presets'), dir('memory', 'dshHome', 'soul-md'),
  file('plugin-settings', 'profileRoot', '.dsh-market/state.json'),
  file('plugin-settings', 'dshHome', 'storages/mcp_connector.json'),
  file('plugin-settings', 'dshHome', 'dsh-windows-mcp.versions.json'),
  file('plugin-settings', 'dshHome', 'dsh-startup.json'),
]

export const DEFAULT_DENY_PATH_SEGMENTS: readonly string[] = [
  '.git', 'node_modules', 'sessions', 'attachments', 'local-plugins', 'workspaces', 'cache', 'logs', 'electron',
  'browser-profile', 'browser-profiles', '.ssh', '.aws', '.gnupg', '.kube', '.docker', '.azure', '.config', 'secrets', 'credentials',
]

export const DEFAULT_DENY_FILE_PATTERNS: readonly RegExp[] = [
  /^\.env(\..*)?$/i, /^\.credentials\.ya?ml$/i, /^\.(?:npmrc|pypirc|netrc)$/i,
  /.*credentials.*\.json$/i, /.*(?:token|secret|password|passwd)s?(?:[._-].*)?\.(?:json|jsonc|ya?ml|toml|ini|conf)$/i,
  /^relay.*\.json$/i, /^workspace(-registry)?\.json$/i, /^id_(?:rsa|ed25519|ecdsa)(?:\.pub)?$/i,
  /.*\.(db|sqlite|sqlite3|pem|key|pfx|p12)$/i,
]

export const DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS: readonly string[] = [
  'profiles', 'skills', 'sessions', 'attachments', 'backups', 'dsh-runtimes', 'electron', 'logs', 'ssh-ops-logs',
  'state', 'storages', '.agent-presets', 'soul-md', 'local-plugin-sources', 'dsh-market', 'cloudflare-run',
  'cloudflared', 'node_modules', 'cache',
]

export const PLUGIN_DATA_CONFIG_EXTENSIONS: readonly string[] = [
  '.json', '.jsonc', '.yaml', '.yml', '.toml', '.ini', '.conf', '.cfg', '.xml', '.properties',
]
const PLUGIN_DATA_SUFFIXES = new Set(PLUGIN_DATA_CONFIG_EXTENSIONS)

export function isPluginDataConfigFile(name: string): boolean {
  const dot = name.lastIndexOf('.')
  return !name.startsWith('.') && !name.includes('\\') && dot >= 0 && PLUGIN_DATA_SUFFIXES.has(name.slice(dot).toLowerCase())
}

export const DEFAULT_SYNC_POLICY: SyncPolicy = {
  mode: 'config-and-plugins',
  enabledGroups: ['profile', 'prompt', 'skills', 'presets', 'memory', 'plugin-settings', 'plugin-data', 'local-plugins'],
  sources: DEFAULT_CONFIG_SOURCES,
  denyPathSegments: DEFAULT_DENY_PATH_SEGMENTS,
  denyFilePatterns: DEFAULT_DENY_FILE_PATTERNS,
  scanContentForSecrets: false,
  captureLinkedPlugins: true,
  capturePluginData: true,
}
