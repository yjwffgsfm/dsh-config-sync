export type UiLang = 'zh' | 'en'

export function localeIdOf(value: unknown): string {
  if (value === null || typeof value !== 'object') return ''
  const active = (value as { active?: unknown }).active
  return typeof active === 'string' ? active : ''
}

export function langFromLocaleId(id: string): UiLang | undefined {
  if (/^zh(?:-|$)/i.test(id)) return 'zh'
  if (/^en(?:-|$)/i.test(id)) return 'en'
  return undefined
}

export interface PlanGateLike {
  readonly ok: boolean
  readonly plan: {
    readonly blockers: readonly unknown[]
    readonly summary: {
      readonly conflict: number
      readonly blocked: number
      readonly delete: number
    }
  }
}

export function isPlanBlocked(envelope: PlanGateLike | null | undefined): boolean {
  if (envelope === null || envelope === undefined) return false
  const { plan } = envelope
  return envelope.ok === false
    || plan.blockers.length > 0
    || plan.summary.conflict > 0
    || plan.summary.blocked > 0
    || plan.summary.delete > 0
}

const PLAN_ACTION_LABELS: Readonly<Record<string, Readonly<Record<UiLang, string>>>> = {
  create: { zh: '新增', en: 'Create' },
  update: { zh: '更新', en: 'Update' },
  unchanged: { zh: '未变化', en: 'Unchanged' },
  delete: { zh: '删除', en: 'Delete' },
  conflict: { zh: '冲突', en: 'Conflict' },
  blocked: { zh: '阻塞', en: 'Blocked' },
}

const PLAN_GROUP_LABELS: Readonly<Record<string, Readonly<Record<UiLang, string>>>> = {
  profile: { zh: 'Profile 配置', en: 'Profile' },
  'local-plugins': { zh: '本地源码插件', en: 'Local plugins' },
  'plugin-settings': { zh: '插件设置', en: 'Plugin settings' },
  'plugin-data': { zh: '插件数据', en: 'Plugin data' },
  prompt: { zh: '全局提示词', en: 'Global prompts' },
  skills: { zh: '技能', en: 'Skills' },
  presets: { zh: 'Agent 预设', en: 'Agent presets' },
  memory: { zh: '记忆（soul-md）', en: 'Memory (soul-md)' },
}

export function planActionLabel(action: string, lang: UiLang): string {
  return PLAN_ACTION_LABELS[action]?.[lang] ?? action
}

export function planGroupLabel(group: string, lang: UiLang): string {
  return PLAN_GROUP_LABELS[group]?.[lang] ?? group
}

const ISSUE_CODE_ZH: Record<string, string> = {
  DENIED_PATH: '已按排除名单跳过',
  FILE_TOO_LARGE: '文件超过大小上限',
  POSSIBLE_SECRET: '疑似包含凭据',
  SYMLINK_SKIPPED: '符号链接已跳过',
  SYMLINK_ESCAPE: '路径逃出根目录',
  ROOT_UNMAPPED: '根目录未映射',
  ROOT_UNCONFIRMED: '根目录未确认',
  SOURCE_MISSING: '来源不存在',
  LINKED_PLUGIN_MISSING: '本地插件目录不存在',
  LINKED_PLUGIN_INVALID: '本地插件目录无效',
  PACKAGE_JSON_INVALID: 'package.json 无法解析',
  PLUGIN_DATA_SCAN_FAILED: '插件数据扫描失败',
  NOT_A_FILE: '不是普通文件',
  NOT_A_DIRECTORY: '不是目录',
  DUPLICATE_SOURCE: '重复来源',
  FILE_MISSING: '文件不存在',
  LOCAL_PROBE_FAILED: '本地文件探测失败',
  UNSUPPORTED_MODE: '不支持的同步模式',
  ORPHANED_MANAGED_FILE: '受管文件不在快照中',
  HASH_MISMATCH: '文件哈希不一致',
  SYNTAX_ERROR: '配置语法错误',
  MISSING_BACKUP: '缺少备份文件',
  MISSING_REMOTE_HASH: '缺少远端哈希',
  JOURNAL_STATE: '事务状态异常',
  RECORD_NOT_COMMITTED: '事务记录未提交',
}

const ISSUE_TARGET_GROUP_ZH: Record<string, string> = {
  profile: 'Profile 配置',
  prompt: '提示词',
  skills: '技能',
  presets: '预设',
  memory: '记忆',
  'plugin-settings': '插件设置',
  'plugin-data': '插件数据',
  'local-plugins': '本地源码插件',
}

const ISSUE_TARGET_ROOT_ZH: Record<string, string> = {
  dshHome: 'DSH 配置根',
  profileRoot: 'Profile 目录',
  agentsHome: '共享配置根',
}

function bytesText(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${bytes} 字节`
}

export function issueCodeLabel(code: string, lang: UiLang): string {
  return lang === 'zh' ? (ISSUE_CODE_ZH[code] ?? code) : code
}

export function issueMessageText(code: string, message: string, lang: UiLang): string {
  if (lang !== 'zh') return message
  if (code === 'FILE_TOO_LARGE') {
    const match = /File size (\d+) exceeds limit (\d+)/i.exec(message)
    if (match) {
      const actual = Number(match[1])
      const limit = Number(match[2])
      return `文件大小 ${bytesText(actual)}（${actual.toLocaleString('en-US')} 字节），超过单文件上限 ${bytesText(limit)}，已跳过`
    }
  }
  if (code === 'DENIED_PATH') {
    const match = /^(segment|file) "(.+)" is on the denylist$/i.exec(message)
    if (match) {
      const kind = match[1]?.toLowerCase() === 'file' ? '文件' : '目录'
      return `${kind}“${match[2]}”在排除名单中，已跳过`
    }
  }
  const fixed: Record<string, string> = {
    POSSIBLE_SECRET: '结构化配置疑似包含明文凭据，已跳过',
    SYMLINK_SKIPPED: '符号链接不跟随，已跳过',
    SYMLINK_ESCAPE: '路径解析超出根目录，已跳过',
    ROOT_UNMAPPED: '根目录没有映射到本机路径',
    ROOT_UNCONFIRMED: '根目录尚未确认',
    SOURCE_MISSING: '配置来源不存在',
    LINKED_PLUGIN_MISSING: '本地 link: 插件源目录不存在',
    LINKED_PLUGIN_INVALID: '本地 link: 插件源不是普通目录',
    PACKAGE_JSON_INVALID: 'Profile 的 package.json 无法解析',
    PLUGIN_DATA_SCAN_FAILED: '无法枚举 DSH 配置根的插件数据目录',
    NOT_A_FILE: '来源不是普通文件',
    NOT_A_DIRECTORY: '来源不是目录',
    DUPLICATE_SOURCE: '另一个来源已经生成了同一目标路径',
    ORPHANED_MANAGED_FILE: '本机受管文件不在当前快照中（当前不执行删除）',
    UNSUPPORTED_MODE: '当前只支持仅配置与配置加插件两种同步模式',
  }
  return fixed[code] ?? message
}

export function issueTargetText(target: string, lang: UiLang): string {
  if (lang !== 'zh') return target
  const parts = target.split('|')
  if (parts.length < 3) return target
  const [group, root, ...rest] = parts
  const groupText = ISSUE_TARGET_GROUP_ZH[group ?? ''] ?? group
  const rootText = ISSUE_TARGET_ROOT_ZH[root ?? ''] ?? root
  return `${groupText}（${rootText}）：${rest.join('|')}`
}
