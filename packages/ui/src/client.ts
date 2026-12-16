import * as React from 'react'
import {
  issueCodeLabel,
  issueMessageText,
  issueTargetText,
  langFromLocaleId,
  localeIdOf,
  type UiLang,
} from './logic.ts'

const h: any = React.createElement
const { useCallback, useEffect, useState, useSyncExternalStore } = React

export const inject = ['slots']

const PACKAGE_ID = '@dsh-config-sync/dsh-plugin'
const PANEL_ID = 'dsh-config-sync'
const SYNC_GROUP_OPTIONS: ReadonlyArray<{ readonly id: string; readonly zh: string; readonly en: string }> = [
  { id: 'profile', zh: '插件与 Profile 配置（package.json / lockfile）', en: 'Plugins and profile config (package.json / lockfile)' },
  { id: 'local-plugins', zh: '本地源码插件', en: 'Linked local plugins' },
  { id: 'plugin-settings', zh: '插件设置', en: 'Plugin settings' },
  { id: 'plugin-data', zh: '插件数据', en: 'Plugin data' },
  { id: 'prompt', zh: '全局提示词', en: 'Global prompts' },
  { id: 'skills', zh: '技能', en: 'Skills' },
  { id: 'presets', zh: 'Agent 预设', en: 'Agent presets' },
  { id: 'memory', zh: '记忆（soul-md）', en: 'Memory (soul-md)' },
]

function selectedGroupIds(
  syncGroups: readonly string[],
  plugins: readonly string[],
  localPlugins: readonly string[],
  pluginData: readonly string[],
): string[] {
  return SYNC_GROUP_OPTIONS.map((group) => group.id).filter((id) => {
    if (id === 'profile') return plugins.length > 0
    if (id === 'local-plugins') return localPlugins.length > 0
    if (id === 'plugin-data') return pluginData.length > 0
    return syncGroups.includes(id)
  })
}

interface RootMapping {
  readonly id: string
  readonly path: string
  readonly confirmed: boolean
}

interface SnapshotSummary {
  readonly snapshotId: string
  readonly mode: string
  readonly createdAt: string
  readonly sourceMachineId: string
  readonly files: number
  readonly groups: readonly string[]
  readonly warnings?: readonly PlanIssue[]
}

interface JournalSummary {
  readonly journalId: string
  readonly planId: string
  readonly snapshotId: string
  readonly state: string
  readonly startedAt: string
  readonly finishedAt: string | null
  readonly records: number
  readonly committed: number
}

interface StatusResult {
  readonly ok: true
  readonly engineVersion: string
  readonly repoPath: string
  readonly profileName: string
  readonly dshHome: string
  readonly stateDir: string
  readonly roots: readonly RootMapping[]
  readonly localState: { readonly appliedSnapshotId: string | null; readonly files: number }
  readonly snapshot: SnapshotSummary | null
  readonly lockHeld: boolean
  readonly journals: readonly JournalSummary[]
  readonly scope?: {
    readonly plugins: readonly string[]
    readonly localPlugins: readonly string[]
    readonly pluginData: readonly string[]
    readonly relatedDataByPlugin?: Readonly<Record<string, readonly string[]>>
  }
  readonly repoProblem?: string
}

interface Settings {
  repoPath: string
  profileName: string
  dshHome: string
  stateDir: string
  autoOverwrite: boolean
  remoteUrl: string
  branch: string
  sshKeyPath: string
}

interface GitSyncStatus {
  readonly ok: true
  readonly repoPath: string
  readonly hasGit: boolean
  readonly remoteUrl: string
  readonly branch: string
  readonly currentBranch: string | null
  readonly dirty: boolean
  readonly ahead: number
  readonly behind: number
  readonly lastCommit: string | null
}

interface GitProgressStep {
  readonly label: string
  readonly status: 'pending' | 'active' | 'done' | 'error'
}

interface GitProgress {
  readonly action: 'push' | 'pull' | 'pull-push' | 'force-push'
  readonly steps: readonly GitProgressStep[]
  readonly error?: string
}

interface PlanEntry {
  readonly id: string
  readonly group: string
  readonly rootId: string
  readonly relativePath: string
  readonly targetPath?: string
  readonly action: string
  readonly reason?: string
  readonly size?: number
  readonly localHash?: string
  readonly remoteHash?: string
}

interface PlanIssue {
  readonly code: string
  readonly target: string
  readonly message: string
}

interface SyncPlan {
  readonly planId: string
  readonly manifestSnapshotId: string
  readonly createdAt: string
  readonly mode: string
  readonly entries: readonly PlanEntry[]
  readonly summary: {
    readonly create: number
    readonly update: number
    readonly unchanged: number
    readonly delete: number
    readonly conflict: number
    readonly blocked: number
  }
  readonly warnings: readonly PlanIssue[]
  readonly blockers: readonly PlanIssue[]
}

interface PlanEnvelope {
  readonly ok: boolean
  readonly plan: SyncPlan
  readonly planFile: string
}

interface VerifyCheck {
  readonly code: string
  readonly ok: boolean
  readonly target?: string
  readonly message: string
}

interface VerifyReport {
  readonly ok: boolean
  readonly checks: readonly VerifyCheck[]
}

interface ApplyResult {
  readonly ok: boolean
  readonly journalId: string
  readonly applied: readonly string[]
  readonly rolledBack: boolean
  readonly error?: string
  readonly verify?: VerifyReport
  readonly install?: {
    readonly ok: boolean
    readonly skipped?: boolean
    readonly command?: string
    readonly error?: string
    readonly output?: string
  }
}

const S: Record<string, any> = {
  page: {
    position: 'relative',
    padding: '24px',
    width: '100%',
    maxWidth: '1120px',
    margin: '0 auto',
    alignSelf: 'stretch',
    minWidth: 0,
    color: 'var(--dsw-alias-label-primary)',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    boxSizing: 'border-box',
    height: '100%',
    maxHeight: '100%',
    minHeight: 0,
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    flexWrap: 'wrap',
    borderBottom: '1px solid var(--dsw-alias-border-l1)',
    paddingBottom: '16px',
  },
  title: {
    fontSize: '21px',
    lineHeight: '28px',
    fontWeight: 700,
    margin: 0,
  },
  sub: {
    fontSize: '12px',
    lineHeight: '19px',
    color: 'var(--dsw-alias-label-secondary)',
    margin: '4px 0 0',
  },
  tabs: { display: 'flex', gap: '4px', flexWrap: 'wrap', alignItems: 'center' },
  tab: {
    padding: '7px 12px',
    borderRadius: '8px',
    border: '1px solid transparent',
    background: 'transparent',
    color: 'var(--dsw-alias-label-secondary)',
    cursor: 'pointer',
    fontSize: '13px',
  },
  tabActive: {
    padding: '7px 12px',
    borderRadius: '8px',
    border: '1px solid var(--dsw-alias-border-l2)',
    background: 'var(--dsw-alias-bg-layer-2)',
    color: 'var(--dsw-alias-label-primary)',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 600,
  },
  card: {
    border: '1px solid var(--dsw-alias-border-l1)',
    borderRadius: '12px',
    background: 'var(--dsw-alias-bg-layer-1)',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  cardTitle: { fontSize: '14px', lineHeight: '20px', fontWeight: 600, margin: 0 },
  hint: { fontSize: '12px', lineHeight: '19px', color: 'var(--dsw-alias-label-secondary)', margin: 0 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' },
  metric: {
    border: '1px solid var(--dsw-alias-border-l1)',
    borderRadius: '10px',
    background: 'var(--dsw-alias-bg-layer-2)',
    padding: '12px',
    minWidth: 0,
  },
  metricLabel: { fontSize: '11px', color: 'var(--dsw-alias-label-secondary)', marginBottom: '4px' },
  metricValue: { fontSize: '14px', fontWeight: 600, overflowWrap: 'anywhere', color: 'var(--dsw-alias-label-primary)' },
  row: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' },
  btn: {
    padding: '7px 12px',
    borderRadius: '8px',
    border: '1px solid var(--dsw-alias-border-l2)',
    background: 'var(--dsw-alias-bg-base)',
    color: 'var(--dsw-alias-label-primary)',
    cursor: 'pointer',
    fontSize: '12px',
  },
  btnPrimary: {
    padding: '7px 12px',
    minHeight: '32px',
    boxSizing: 'border-box',
    display: 'inline-flex',
    alignItems: 'center',
    borderRadius: '8px',
    border: '1px solid var(--dsw-alias-brand-primary)',
    background: 'var(--dsw-alias-bg-base)',
    color: 'var(--dsw-alias-brand-primary)',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 600,
  },
  btnDanger: {
    padding: '7px 12px',
    borderRadius: '8px',
    border: '1px solid var(--dsw-alias-state-error-primary)',
    background: 'transparent',
    color: 'var(--dsw-alias-state-error-primary)',
    cursor: 'pointer',
    fontSize: '12px',
  },
  input: {
    width: '135px',
    boxSizing: 'border-box',
    padding: '6px 8px',
    borderRadius: '6px',
    border: '1px solid var(--dsw-alias-border-l2)',
    background: 'var(--dsw-alias-bg-base)',
    color: 'var(--dsw-alias-label-primary)',
    fontSize: '12px',
  },
  label: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)', marginBottom: '4px' },
  field: { display: 'flex', flexDirection: 'column', gap: '4px' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '12px' },
  th: {
    textAlign: 'left',
    padding: '6px 8px',
    color: 'var(--dsw-alias-label-secondary)',
    fontWeight: 500,
    whiteSpace: 'nowrap',
    position: 'sticky',
    top: 0,
    background: 'var(--dsw-alias-bg-layer-1)',
    borderBottom: '1px solid var(--dsw-alias-border-l1)',
  },
  td: { padding: '6px 8px', borderBottom: '1px solid var(--dsw-alias-border-l1)', verticalAlign: 'top', overflowWrap: 'anywhere' },
  mono: { fontFamily: 'Consolas, ui-monospace, monospace', fontSize: '11px', overflowWrap: 'anywhere' },
  notice: { padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--dsw-alias-brand-primary)', background: 'color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent)', fontSize: '12px', lineHeight: '18px' },
  error: { padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--dsw-alias-state-error-primary)', background: 'color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)', color: 'var(--dsw-alias-state-error-primary)', fontSize: '12px', lineHeight: '18px', overflowWrap: 'anywhere' },
  warn: { padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--dsw-alias-state-warn-primary)', backgroundColor: 'color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent)', color: 'var(--dsw-alias-state-warn-primary)', fontSize: '12px', lineHeight: '18px', overflowWrap: 'anywhere' },
  toast: {
    display: 'inline-flex',
    alignItems: 'center',
    height: '22px',
    maxWidth: '420px',
    padding: '0 9px',
    borderRadius: '11px',
    border: '1px solid var(--dsw-alias-brand-primary)',
    background: 'color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent)',
    color: 'var(--dsw-alias-label-primary)',
    fontSize: '12px',
    lineHeight: '16px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    boxSizing: 'border-box',
  },
  toastError: {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: '22px',
    maxWidth: 'min(560px, 90vw)',
    padding: '3px 9px',
    borderRadius: '11px',
    border: '1px solid var(--dsw-alias-state-error-primary)',
    background: 'color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)',
    color: 'var(--dsw-alias-state-error-primary)',
    fontSize: '12px',
    lineHeight: '16px',
    whiteSpace: 'normal',
    overflowWrap: 'anywhere',
    boxSizing: 'border-box',
  },
  warnToggle: {
    padding: '7px 12px',
    minHeight: '32px',
    boxSizing: 'border-box',
    display: 'inline-flex',
    alignItems: 'center',
    borderRadius: '8px',
    border: '1px solid var(--dsw-alias-state-warn-primary)',
    background: 'var(--dsw-alias-bg-base)',
    color: 'var(--dsw-alias-state-warn-primary)',
    cursor: 'pointer',
    fontSize: '12px',
  },
  menu: {
    position: 'absolute',
    top: 'calc(100% + 6px)',
    right: 0,
    zIndex: 70,
    minWidth: '168px',
    padding: '6px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    borderRadius: '8px',
    border: '1px solid var(--dsw-alias-border-l2)',
    background: 'var(--dsw-alias-bg-layer-2)',
    boxShadow: '0 10px 28px var(--dsw-alias-border-l2)',
  },
  menuItem: {
    width: '100%',
    padding: '7px 10px',
    border: 'none',
    borderRadius: '6px',
    background: 'transparent',
    color: 'var(--dsw-alias-label-primary)',
    cursor: 'pointer',
    fontSize: '12px',
    textAlign: 'left',
  },
  menuItemDanger: {
    width: '100%',
    padding: '7px 10px',
    border: 'none',
    borderRadius: '6px',
    background: 'transparent',
    color: 'var(--dsw-alias-state-error-primary)',
    cursor: 'pointer',
    fontSize: '12px',
    textAlign: 'left',
  },
  progressBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid var(--dsw-alias-border-l1)',
    background: 'var(--dsw-alias-bg-layer-1)',
    fontSize: '12px',
  },
  progressRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    lineHeight: '18px',
  },
  spinner: {
    width: '12px',
    height: '12px',
    flexShrink: 0,
    boxSizing: 'border-box',
    borderRadius: '50%',
    border: '2px solid var(--dsw-alias-brand-primary)',
    borderTopColor: 'transparent',
    animation: 'dsh-config-sync-spin 0.8s linear infinite',
  },
}

function detectLang(ctx: any): 'zh' | 'en' {
  try {
    const snapshot = ctx?.locale?.getSnapshot?.()
    const fromService = langFromLocaleId(localeIdOf(snapshot))
    if (fromService !== undefined) return fromService
  } catch {
    // Fall back to the document language below.
  }
  try {
    const fromHtml = langFromLocaleId(document.documentElement.lang)
    if (fromHtml !== undefined) return fromHtml
    const languages = navigator.languages && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language ?? '']
    for (const tag of languages) {
      const fromNavigator = langFromLocaleId(tag)
      if (fromNavigator !== undefined) return fromNavigator
    }
  } catch {
    // ignore browser API failures
  }
  return 'zh'
}

function useLang(ctx: any): 'zh' | 'en' {
  return useSyncExternalStore(
    useCallback((callback: () => void) => {
      try {
        const off = ctx?.locale?.subscribe?.(callback)
        return typeof off === 'function' ? off : () => undefined
      } catch {
        return () => undefined
      }
    }, [ctx]),
    useCallback(() => detectLang(ctx), [ctx]),
    () => 'zh',
  )
}

class RequestError extends Error {
  constructor(readonly status: number, message: string, readonly code?: string) {
    super(message)
    this.name = 'RequestError'
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (typeof init?.body === 'string' && !headers.has('content-type')) {
    headers.set('content-type', 'application/json')
  }
  if (!headers.has('accept')) headers.set('accept', 'application/json')
  let response: Response
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      ...init,
      headers,
    })
  } catch (failure) {
    throw new Error(`请求失败，请检查插件服务是否运行。(${errorText(failure)})`)
  }
  const text = await response.text()
  let data: any
  let parsed = true
  try {
    data = text.length === 0 ? undefined : JSON.parse(text)
  } catch {
    parsed = false
  }
  if (!response.ok) {
    const detail = parsed && typeof data?.error === 'string'
      ? data.error
      : text.trim().slice(0, 300)
    throw new RequestError(
      response.status,
      detail.length > 0 ? detail : `请求失败（${response.status}）`,
      parsed && typeof data?.code === 'string' ? data.code : undefined,
    )
  }
  if (!parsed) throw new Error(`HTTP ${response.status}: response is not JSON`)
  if (data === undefined) throw new Error(`HTTP ${response.status}: empty response`)
  return data as T
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function formatTime(value: string, lang: UiLang): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US', { hour12: false })
}

function badgeStyle(action: string): Record<string, any> {
  const base = { display: 'inline-block', padding: '2px 7px', borderRadius: '6px', fontSize: '11px', whiteSpace: 'nowrap' }
  if (action === 'create') return { ...base, color: 'var(--dsw-alias-state-success-primary)', border: '1px solid var(--dsw-alias-state-success-primary)' }
  if (action === 'update') return { ...base, color: 'var(--dsw-alias-brand-primary)', border: '1px solid var(--dsw-alias-brand-primary)' }
  if (action === 'conflict') return { ...base, color: 'var(--dsw-alias-state-warn-primary)', border: '1px solid var(--dsw-alias-state-warn-primary)' }
  if (action === 'blocked' || action === 'delete') return { ...base, color: 'var(--dsw-alias-state-error-primary)', border: '1px solid var(--dsw-alias-state-error-primary)' }
  return { ...base, color: 'var(--dsw-alias-label-secondary)', border: '1px solid var(--dsw-alias-border-l1)' }
}

function SidebarIcon(): any {
  return h('svg', { width: 18, height: 18, viewBox: '0 0 64 64', fill: 'none', 'aria-hidden': true },
    h('path', { d: 'M12 28a20 20 0 0 1 34-9', stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round' }),
    h('path', { d: 'M46 12v10H36', stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
    h('path', { d: 'M52 36a20 20 0 0 1-34 9', stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round' }),
    h('path', { d: 'M18 52v-10h10', stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
    h('circle', { cx: 32, cy: 32, r: 4, fill: 'currentColor' }),
  )
}

function Metric(props: { label: string; value: any }): any {
  return h('div', { style: S.metric },
    h('div', { style: S.metricLabel }, props.label),
    h('div', { style: S.metricValue }, props.value ?? '—'),
  )
}

function IssueList(props: { issues: readonly PlanIssue[]; tone: 'error' | 'warn'; lang?: UiLang }): any {
  if (props.issues.length === 0) return null
  const shown = props.issues.slice(0, 20)
  const issueLang = props.lang ?? 'en'
  return h('div', {
    style: props.tone === 'error' ? S.error : S.warn,
    role: props.tone === 'error' ? 'alert' : 'status',
  },
    ...shown.map((issue, index) => h('div', { key: `${issue.code}-${index}` },
      h('strong', null, `${issueCodeLabel(issue.code, issueLang)}：`),
      issueMessageText(issue.code, issue.message, issueLang),
      h('span', { style: S.mono }, `（${issueTargetText(issue.target, issueLang)}）`),
    )),
    props.issues.length > shown.length
      ? h('div', { style: S.hint }, `… +${props.issues.length - shown.length}`)
      : null,
  )
}

function CheckList(props: { checks: readonly VerifyCheck[] }): any {
  return h('div', { role: 'status', style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
    ...props.checks.map((check, index) => h('div', {
      key: `${check.code}-${index}`,
      style: { fontSize: '12px', color: check.ok ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary)' },
    }, `${check.ok ? '✓' : '✕'} ${check.code}${check.target ? ` · ${check.target}` : ''} — ${check.message}`)),
  )
}

function ConfigSyncPage(props: { ctx: any }): any {
  const { ctx } = props
  const lang = useLang(ctx)
  const t = useCallback((zh: string, en: string) => (lang === 'zh' ? zh : en), [lang])
  const [status, setStatus] = useState<StatusResult | null>(null)
  const [settings, setSettings] = useState<Settings>({
    repoPath: '',
    profileName: '',
    dshHome: '',
    stateDir: '',
    autoOverwrite: false,
    remoteUrl: '',
    branch: 'main',
    sshKeyPath: '',
  })
  const [planEnvelope, setPlanEnvelope] = useState<PlanEnvelope | null>(null)
  const [gitStatus, setGitStatus] = useState<GitSyncStatus | null>(null)
  const [tab, setTab] = useState<'snapshot' | 'restore' | 'sync' | 'settings'>('snapshot')
  const [syncGroups, setSyncGroups] = useState<string[]>(SYNC_GROUP_OPTIONS.map((group) => group.id))
  const [selectedEntryIds, setSelectedEntryIds] = useState<readonly string[]>([])
  const [warningsOpen, setWarningsOpen] = useState(false)
  const [expandedScope, setExpandedScope] = useState<readonly string[]>([])
  const [selectedPlugins, setSelectedPlugins] = useState<readonly string[] | null>(null)
  const [selectedLocalPlugins, setSelectedLocalPlugins] = useState<readonly string[] | null>(null)
  const [selectedPluginData, setSelectedPluginData] = useState<readonly string[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [gitConflict, setGitConflict] = useState<string | null>(null)
  const [moreActionsOpen, setMoreActionsOpen] = useState(false)
  const [gitProgress, setGitProgress] = useState<GitProgress | null>(null)
  const [applyResult, setApplyResult] = useState<ApplyResult | null>(null)
  const repoConfigured = (status?.repoPath ?? '').trim().length > 0

  const load = useCallback(async () => {
    const [statusResult, settingsResult, gitStatusResult] = await Promise.allSettled([
      request<StatusResult>('/dsh-config-sync/status'),
      request<{ ok: true; settings: Settings }>('/dsh-config-sync/settings'),
      request<GitSyncStatus>('/dsh-config-sync/git/status'),
    ])
    if (statusResult.status === 'rejected') throw statusResult.reason
    const nextStatus = statusResult.value
    setStatus(nextStatus)
    setPlanEnvelope((previous) => {
      if (previous === null) return null
      if (nextStatus.snapshot?.snapshotId !== previous.plan.manifestSnapshotId) return null
      if (nextStatus.localState.appliedSnapshotId === previous.plan.manifestSnapshotId) return null
      return previous
    })
    if (settingsResult.status === 'rejected') throw settingsResult.reason
    setSettings(settingsResult.value.settings)
    if (gitStatusResult.status === 'fulfilled') setGitStatus(gitStatusResult.value)
    else setGitStatus(null)
  }, [])

  useEffect(() => {
    void load().catch((failure) => setError(errorText(failure)))
  }, [load])

  useEffect(() => {
    if (notice === '') return
    const timer = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  const run = useCallback(async (name: string, task: () => Promise<void>) => {
    setBusy(name)
    setError('')
    setNotice('')
    try {
      await task()
    } catch (failure) {
      setNotice('')
      setError(errorText(failure))
    } finally {
      setBusy(null)
    }
  }, [])

  const refresh = useCallback(() => {
    void run('refresh', async () => {
      await load()
      setNotice(t('状态已刷新', 'Status refreshed'))
    })
  }, [load, run, t])

  const capture = useCallback(() => {
    if (!repoConfigured) {
      setTab('settings')
      setNotice(t('请先在设置中填写并保存快照仓库目录', 'Set and save a snapshot repository directory in Settings first'))
      return
    }
    void run('capture', async () => {
      const plugins = selectedPlugins ?? status?.scope?.plugins ?? []
      const localPlugins = selectedLocalPlugins ?? status?.scope?.localPlugins ?? []
      const pluginData = selectedPluginData ?? status?.scope?.pluginData ?? []
      const groups = selectedGroupIds(syncGroups, plugins, localPlugins, pluginData)
      if (groups.length === 0) {
        setError(t('请至少勾选一个同步范围项目', 'Select at least one sync scope item'))
        return
      }
      const result = await request<{
        readonly snapshotId: string
        readonly files: number
        readonly warnings?: readonly unknown[]
      }>('/dsh-config-sync/capture', {
        method: 'POST',
        body: JSON.stringify({ groups, plugins, localPlugins, pluginData }),
      })
      setPlanEnvelope(null)
      setSelectedEntryIds([])
      setWarningsOpen(false)
      const warnings = Array.isArray(result.warnings) ? result.warnings.length : 0
      setNotice(`${t('已抓取快照', 'Captured snapshot')} ${result.snapshotId} · ${result.files} ${t('个文件', 'files')}`
        + (warnings > 0 ? ` · ${warnings} ${t('项警告', 'warnings')}` : ''))
      await load()
    })
  }, [load, repoConfigured, run, selectedLocalPlugins, selectedPluginData, selectedPlugins, status, syncGroups, t])

  const makePlan = useCallback(() => {
    if (!repoConfigured) {
      setTab('settings')
      setNotice(t('请先在设置中填写并保存快照仓库目录', 'Set and save a snapshot repository directory in Settings first'))
      return
    }
    void run('plan', async () => {
      const result = await request<PlanEnvelope>('/dsh-config-sync/plan', { method: 'POST', body: '{}' })
      setPlanEnvelope(result)
      setSelectedEntryIds(result.plan.entries.map((entry) => entry.id))
      setApplyResult(null)
      setTab('restore')
      setNotice(result.plan.blockers.length === 0
        ? t('计划已生成，请检查后执行', 'Plan generated; review it before applying')
        : t('计划存在阻塞项，先处理后再执行', 'Plan has blockers and cannot be applied yet'))
    })
  }, [repoConfigured, run, t])

  const applyPlan = useCallback(() => {
    if (planEnvelope === null) return
    if (selectedEntryIds.length === 0) {
      setError(t('请至少勾选一个要恢复的项目', 'Select at least one item to restore'))
      return
    }
    const planId = planEnvelope.plan.planId
    void run('apply', async () => {
      const result = await request<ApplyResult>('/dsh-config-sync/apply', {
        method: 'POST',
        body: JSON.stringify({ planId, selectedIds: selectedEntryIds }),
      })
      setApplyResult(result)
      if (result.ok) {
        if (result.install !== undefined && !result.install.ok) {
          setError(`${t('配置已写入，但插件依赖安装失败：', 'Config files applied, but plugin install failed: ')}${result.install.error ?? ''}`)
        } else {
          const installNote = result.install?.ok
            ? ` · ${t('插件依赖已安装', 'plugin dependencies installed')}`
            : ''
          setNotice(`${t('应用完成并已通过自检', 'Applied and verified')} · ${result.applied.length} ${t('个文件', 'files')}${installNote}`)
        }
        setPlanEnvelope(null)
        setSelectedEntryIds([])
        setTab('snapshot')
      } else {
        setError(result.error ?? t('应用失败', 'Apply failed'))
      }
      await load()
    })
  }, [load, planEnvelope, run, selectedEntryIds, t])

  const saveSettings = useCallback(() => {
    void run('settings', async () => {
      await request('/dsh-config-sync/settings', {
        method: 'POST',
        body: JSON.stringify(settings),
      })
      setPlanEnvelope(null)
      setSelectedEntryIds([])
      setApplyResult(null)
      setNotice(t('设置已保存；插件可能会重新加载', 'Settings saved; the plugin may reload'))
      await load()
    })
  }, [load, run, settings, t])

  const saveGitSettings = useCallback(() => {
    void run('git-settings', async () => {
      await request('/dsh-config-sync/settings', {
        method: 'POST',
        body: JSON.stringify({
          remoteUrl: settings.remoteUrl,
          branch: settings.branch,
          sshKeyPath: settings.sshKeyPath,
        }),
      })
      setNotice(t('GitHub 配置已保存', 'GitHub settings saved'))
      await load()
    })
  }, [load, run, settings, t])

  const gitAction = useCallback((action: 'push' | 'pull' | 'pull-push' | 'force-push') => {
    void (async () => {
      setBusy(`git-${action}`)
      setError('')
      setNotice('')
      setGitConflict(null)
      setMoreActionsOpen(false)
      const initialSteps: GitProgressStep[] = action === 'pull-push'
        ? [
            { label: t('正在拉取远端并合并历史…', 'Fetching remote and merging history…'), status: 'active' },
          ]
        : [{
            label: action === 'push'
              ? t('正在提交本地快照并推送到 GitHub…', 'Committing the local snapshot and pushing to GitHub…')
              : action === 'pull'
                ? t('正在从 GitHub 拉取…', 'Pulling from GitHub…')
                : t('正在提交本地快照并强制推送到 GitHub…', 'Committing the local snapshot and force pushing to GitHub…'),
            status: 'active',
          }]
      setGitProgress({ action, steps: initialSteps })
      try {
        if (action === 'pull-push') {
          await request('/dsh-config-sync/git/pull-merge', { method: 'POST', body: '{}' })
          setGitProgress((previous) => previous === null ? previous : {
            ...previous,
            steps: [
              { ...previous.steps[0]!, status: 'done' },
              { label: t('正在推送到 GitHub…', 'Pushing to GitHub…'), status: 'active' },
            ],
          })
          await request('/dsh-config-sync/git/push', { method: 'POST', body: '{}' })
        } else {
          await request(
            `/dsh-config-sync/git/${action}`,
            { method: 'POST', body: '{}' },
          )
        }
        if (action === 'push') setNotice(t('已推送到 GitHub', 'Pushed to GitHub'))
        else if (action === 'pull') setNotice(t('已从 GitHub 拉取，可到「恢复」页生成计划', 'Pulled from GitHub; build a plan on the Restore tab'))
        else if (action === 'pull-push') setNotice(t('已先拉取再推送', 'Pulled and pushed'))
        else setNotice(t('已强制推送到 GitHub', 'Force pushed to GitHub'))
        setGitProgress((previous) => previous === null ? previous : {
          ...previous,
          steps: previous.steps.map((step) => ({ ...step, status: 'done' as const })),
        })
        await load()
      } catch (failure) {
        if (action === 'push' && failure instanceof RequestError && failure.code === 'GIT_CONFLICT') {
          setGitConflict(failure.message)
          setGitProgress(null)
          return
        }
        const message = errorText(failure)
        setGitProgress((previous) => previous === null ? previous : {
          ...previous,
          steps: previous.steps.map((step) => (
            step.status === 'active' ? { ...step, status: 'error' as const } : step
          )),
          error: message,
        })
      } finally {
        setBusy(null)
      }
    })()
  }, [load, t])

  if (status === null && error === '') {
    return h('div', { style: S.page, role: 'status', 'aria-live': 'polite' },
      h('div', { style: S.hint }, t('正在读取配置同步状态…', 'Loading config sync status…')))
  }

  const summaryRows: Array<{ label: string; value: any }> = [
    { label: t('仓库', 'Repository'), value: status?.repoPath || t('未配置', 'not configured') },
    { label: t('Profile', 'Profile'), value: status?.profileName ?? '—' },
    { label: t('快照', 'Snapshot'), value: status?.snapshot ? formatTime(status.snapshot.createdAt, lang) : t('无', 'none') },
    { label: t('本机已应用', 'Applied locally'), value: status?.localState.appliedSnapshotId ?? t('无', 'none') },
    { label: t('同步锁', 'Sync lock'), value: status?.lockHeld ? t('持有中', 'held') : t('空闲', 'idle') },
  ]
  const scopeDetails: Record<string, readonly string[]> = {
    profile: status?.scope?.plugins ?? [],
    'local-plugins': status?.scope?.localPlugins ?? [],
    'plugin-data': status?.scope?.pluginData ?? [],
  }
  const snapshotWarnings = status?.snapshot?.warnings ?? []
  const effectivePlugins = selectedPlugins ?? status?.scope?.plugins ?? []
  const effectiveLocalPlugins = selectedLocalPlugins ?? status?.scope?.localPlugins ?? []
  const effectivePluginData = selectedPluginData ?? status?.scope?.pluginData ?? []
  const localPluginSet = new Set(status?.scope?.localPlugins ?? [])
  const relatedDataByPlugin = status?.scope?.relatedDataByPlugin ?? {}
  const captureGroups = selectedGroupIds(syncGroups, effectivePlugins, effectiveLocalPlugins, effectivePluginData)

  const applyLinkedData = (nextData: Set<string>, pluginName: string, checked: boolean): void => {
    for (const dataDir of relatedDataByPlugin[pluginName] ?? []) {
      if (checked) nextData.add(dataDir)
      else nextData.delete(dataDir)
    }
  }

  const togglePlugin = (name: string, checked: boolean): void => {
    const nextPlugins = new Set(effectivePlugins)
    const nextLocal = new Set(effectiveLocalPlugins)
    const nextData = new Set(effectivePluginData)
    if (checked) {
      nextPlugins.add(name)
      if (localPluginSet.has(name)) nextLocal.add(name)
    } else {
      nextPlugins.delete(name)
      nextLocal.delete(name)
    }
    applyLinkedData(nextData, name, checked)
    setSelectedPlugins([...nextPlugins])
    setSelectedLocalPlugins([...nextLocal])
    setSelectedPluginData([...nextData])
  }

  const toggleLocalPlugin = (name: string, checked: boolean): void => {
    const nextLocal = new Set(effectiveLocalPlugins)
    const nextPlugins = new Set(effectivePlugins)
    const nextData = new Set(effectivePluginData)
    if (checked) {
      nextLocal.add(name)
      nextPlugins.add(name)
    } else {
      nextLocal.delete(name)
      nextPlugins.delete(name)
    }
    applyLinkedData(nextData, name, checked)
    setSelectedLocalPlugins([...nextLocal])
    setSelectedPlugins([...nextPlugins])
    setSelectedPluginData([...nextData])
  }

  const togglePluginData = (name: string, checked: boolean): void => {
    const nextData = new Set(effectivePluginData)
    if (checked) nextData.add(name)
    else nextData.delete(name)
    setSelectedPluginData([...nextData])
  }

  const toggleScopeGroup = (groupId: string, checked: boolean): void => {
    if (groupId === 'profile') {
      const allPlugins = status?.scope?.plugins ?? []
      const allLocal = status?.scope?.localPlugins ?? []
      const nextData = new Set(effectivePluginData)
      for (const name of allPlugins) applyLinkedData(nextData, name, checked)
      setSelectedPlugins(checked ? [...allPlugins] : [])
      setSelectedLocalPlugins(checked ? [...allLocal] : [])
      setSelectedPluginData([...nextData])
      return
    }
    if (groupId === 'local-plugins') {
      const allLocal = status?.scope?.localPlugins ?? []
      const nextPlugins = new Set(effectivePlugins)
      const nextData = new Set(effectivePluginData)
      for (const name of allLocal) {
        if (checked) nextPlugins.add(name)
        else nextPlugins.delete(name)
        applyLinkedData(nextData, name, checked)
      }
      setSelectedPlugins([...nextPlugins])
      setSelectedLocalPlugins(checked ? [...allLocal] : [])
      setSelectedPluginData([...nextData])
      return
    }
    if (groupId === 'plugin-data') {
      setSelectedPluginData(checked ? [...(status?.scope?.pluginData ?? [])] : [])
      return
    }
    setSyncGroups((previous) => {
      const next = new Set(previous)
      if (checked) next.add(groupId)
      else next.delete(groupId)
      return [...next]
    })
  }

  const plan = planEnvelope?.plan
  const selectedEntries = plan === undefined
    ? []
    : plan.entries.filter((entry) => selectedEntryIds.includes(entry.id))
  const selectedTargets = new Set(selectedEntries.map((entry) => `${entry.rootId}|${entry.relativePath}`))
  const selectionBlockers = plan === undefined
    ? []
    : plan.blockers.filter((blocker) => blocker.target === 'manifest' || selectedTargets.has(blocker.target))
  const selectionWarnings = plan === undefined
    ? []
    : plan.warnings.filter((warning) => warning.target === 'manifest' || selectedTargets.has(warning.target))
  const planBlocked = plan === undefined
    || selectedEntries.length === 0
    || selectionBlockers.length > 0
    || selectedEntries.some((entry) => entry.action === 'conflict' || entry.action === 'blocked' || entry.action === 'delete')

  const toast = notice
    ? h('div', { style: S.toast, role: 'status', 'aria-live': 'polite', title: notice }, notice)
    : (error ? h('div', { style: S.toastError, role: 'alert', title: error }, error) : null)

  const header = h('div', { style: S.header },
    h('div', { style: { flex: 1, minWidth: '220px' } },
      h('h1', { style: S.title }, t('配置同步', 'Config sync')),
      h('p', { style: S.sub },
        t(
          '把配置和插件一起迁移：先抓取、预览计划，再事务化落地并在目标机安装插件依赖。会话与工作区文件默认不包含。',
          'Migrate configuration and plugins together: capture, review a plan, apply transactionally, then install plugin dependencies on the target. Sessions and workspace files are excluded by default.',
        ),
      ),
    ),
    h('div', {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: '10px',
        marginLeft: 'auto',
        minWidth: 0,
        maxWidth: '620px',
      },
    },
      toast,
      h('span', {
        style: { ...S.hint, display: 'inline-flex', alignItems: 'center', height: '22px', whiteSpace: 'nowrap', flexShrink: 0 },
      }, `${t('版本', 'Version')} ${status?.engineVersion ?? '—'}`),
    ),
  )

  const tabs: Array<[typeof tab, string]> = [
    ['snapshot', t('快照', 'Snapshot')],
    ['sync', t('同步', 'Sync')],
    ['restore', t('恢复', 'Restore')],
    ['settings', t('设置', 'Settings')],
  ]

  const tabBar = h('div', {
    style: S.tabs,
    role: 'group',
    'aria-label': t('配置同步视图', 'Config sync views'),
  },
    ...tabs.map(([key, label]) => h('button', {
      key,
      type: 'button',
      style: tab === key ? S.tabActive : S.tab,
      'aria-pressed': tab === key,
      onClick: () => {
        setTab(key)
        setMoreActionsOpen(false)
      },
    }, label)),
  )

  const overview = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '16px' } },
    h('div', { style: S.card },
      h('h2', { style: S.cardTitle }, t('当前状态', 'Current state')),
      h('div', { style: S.grid }, ...summaryRows.map((row) => h(Metric, { key: row.label, label: row.label, value: row.value }))),
      status?.repoProblem ? h('div', { style: S.warn }, status.repoProblem) : null,
      !repoConfigured ? h('div', { style: S.warn, role: 'status' },
        h('div', null, t(
          '还没有配置快照仓库目录。请先到「设置」填写 repoPath 并保存，再回来生成配置快照或恢复计划。',
          'No snapshot repository is configured. Open Settings, set repoPath and save it before capturing or building a recovery plan.',
        )),
        h('div', { style: { ...S.row, marginTop: '8px' } },
          h('button', {
            type: 'button',
            style: S.btn,
            disabled: busy !== null,
            onClick: () => setTab('settings'),
          }, t('去设置', 'Open settings')),
        ),
      ) : null,
      h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
        h('button', { type: 'button', style: S.btnPrimary, disabled: busy !== null || !repoConfigured || captureGroups.length === 0, onClick: capture },
          busy === 'capture' ? t('生成中…', 'Capturing…') : t('生成配置快照', 'Generate config snapshot')),
        snapshotWarnings.length > 0 ? h('span', { style: { position: 'relative', display: 'inline-flex' } },
          h('button', {
            type: 'button',
            style: S.warnToggle,
            'aria-expanded': warningsOpen,
            onClick: () => setWarningsOpen((previous) => !previous),
          }, t(`⚠ 抓取警告 ${snapshotWarnings.length} 项`, `⚠ Capture warnings (${snapshotWarnings.length})`)),
          warningsOpen ? h('div', {
            role: 'dialog',
            'aria-label': t('抓取警告', 'Capture warnings'),
            style: {
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: 0,
              zIndex: 60,
              width: 'min(720px, 78vw)',
              maxHeight: '340px',
              overflowY: 'auto',
              padding: '12px',
              borderRadius: '10px',
              border: '1px solid var(--dsw-alias-border-l2)',
              background: 'var(--dsw-alias-bg-layer-2)',
              boxShadow: '0 10px 28px var(--dsw-alias-border-l2)',
            },
          }, h(IssueList, { issues: snapshotWarnings, tone: 'warn', lang })) : null,
        ) : null,
      ),
    ),
    h('div', { style: S.card },
      h('h2', { style: S.cardTitle }, t('同步范围', 'Sync scope')),
      h('div', {
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          maxHeight: '360px',
          overflowY: 'auto',
          paddingRight: '4px',
        },
      },
        ...SYNC_GROUP_OPTIONS.map((group) => {
          const details = scopeDetails[group.id] ?? []
          const expanded = expandedScope.includes(group.id)
          const selectedItems = group.id === 'profile'
            ? effectivePlugins
            : group.id === 'local-plugins'
              ? effectiveLocalPlugins
              : group.id === 'plugin-data'
                ? effectivePluginData
                : []
          const toggleItem = group.id === 'profile'
            ? togglePlugin
            : group.id === 'local-plugins'
              ? toggleLocalPlugin
              : group.id === 'plugin-data'
                ? togglePluginData
                : undefined
          const selectedCount = details.filter((name) => selectedItems.includes(name)).length
          const allSelected = details.length > 0 && selectedCount === details.length
          const indeterminate = details.length > 0 && selectedCount > 0 && selectedCount < details.length
          const parentChecked = details.length > 0 ? allSelected : syncGroups.includes(group.id)
          return h('div', { key: group.id, style: { display: 'flex', flexDirection: 'column', gap: '4px', padding: '3px 0' } },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' } },
              h('input', {
                type: 'checkbox',
                checked: parentChecked,
                ref: details.length > 0 ? (element: any) => { if (element) element.indeterminate = indeterminate } : undefined,
                disabled: busy !== null,
                onChange: (event: any) => toggleScopeGroup(group.id, event.target.checked),
              }),
              h('span', { style: { color: 'var(--dsw-alias-label-primary)' } }, lang === 'zh' ? group.zh : group.en),
              details.length > 0 ? h('button', {
                type: 'button',
                style: { ...S.btn, padding: '2px 8px', fontSize: '11px' },
                'aria-expanded': expanded,
                onClick: () => setExpandedScope((previous) => (
                  previous.includes(group.id)
                    ? previous.filter((id) => id !== group.id)
                    : [...previous, group.id]
                )),
              }, `${expanded ? '▾' : '▸'} ${details.length}`) : null,
            ),
            expanded && details.length > 0 ? h('div', {
              style: { display: 'flex', flexDirection: 'column', gap: '3px', marginLeft: '22px', fontSize: '11px', color: 'var(--dsw-alias-label-secondary)' },
            }, ...details.map((name) => h('label', { key: name, style: { display: 'flex', alignItems: 'center', gap: '6px' } },
              h('input', {
                type: 'checkbox',
                checked: selectedItems.includes(name),
                disabled: busy !== null || toggleItem === undefined,
                onChange: (event: any) => {
                  if (toggleItem === undefined) return
                  toggleItem(name, event.target.checked)
                },
              }),
              h('span', { style: S.mono }, name),
            ))) : null,
          )
        }),
      ),
      h('p', { style: S.hint },
        t(
          '会话、附件和工作区文件始终不包含。写入 Profile 后需要重新加载或重启 DSH；面板显示“成功”以 apply 的自检通过为准。',
          'Sessions, attachments and workspace files are always excluded. After writing profile config, reload or restart DSH; “Success” requires the apply self-check to pass.',
        ),
      ),
    ),
    applyResult ? h('div', { style: S.card },
      h('h2', { style: S.cardTitle }, t('上次应用结果', 'Last apply result')),
      h('div', { style: S.grid },
        h(Metric, { label: t('结果', 'Result'), value: applyResult.ok ? t('成功', 'success') : t('失败', 'failed') }),
        h(Metric, { label: t('Journal', 'Journal'), value: applyResult.journalId || '—' }),
        h(Metric, { label: t('写入文件', 'Files applied'), value: applyResult.applied.length }),
        h(Metric, { label: t('已回滚', 'Rolled back'), value: applyResult.rolledBack ? t('是', 'yes') : t('否', 'no') }),
        h(Metric, {
          label: t('插件安装', 'Plugin install'),
          value: applyResult.install === undefined ? t('未执行', 'not run') : (applyResult.install.ok ? t('成功', 'success') : t('失败', 'failed')),
        }),
      ),
      applyResult.error ? h('div', { style: S.error, role: 'alert' }, applyResult.error) : null,
      applyResult.install?.ok === false ? h('div', { style: S.error, role: 'alert' }, applyResult.install.error ?? '') : null,
      applyResult.install?.ok === false && applyResult.install.output ? h('pre', { style: S.mono }, applyResult.install.output) : null,
      applyResult.verify ? h(CheckList, { checks: applyResult.verify.checks }) : null,
    ) : null,
  )

  const planView = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, minHeight: 0 } },
    h('div', { style: S.card },
      h('div', { style: S.row },
        h('h2', { style: { ...S.cardTitle, flex: 1 } }, t('计划预览', 'Plan preview')),
        h('button', { type: 'button', style: S.btn, disabled: busy !== null || !repoConfigured, onClick: makePlan }, t('生成恢复计划', 'Generate recovery plan')),
      ),
      plan === undefined
        ? h('p', { style: S.hint }, t('还没有计划。先在快照页生成配置快照，再点「生成恢复计划」。', 'No plan yet. Generate a config snapshot on the Snapshot tab first, then click Generate recovery plan.'))
        : h(React.Fragment, null,
          h('p', { style: S.hint }, `${plan.planId} · ${plan.manifestSnapshotId} · ${plan.createdAt}`),
          h('div', { style: S.grid },
            h(Metric, { label: t('新增', 'Create'), value: plan.summary.create }),
            h(Metric, { label: t('更新', 'Update'), value: plan.summary.update }),
            h(Metric, { label: t('未变化', 'Unchanged'), value: plan.summary.unchanged }),
            h(Metric, { label: t('冲突', 'Conflict'), value: plan.summary.conflict }),
            h(Metric, { label: t('阻塞', 'Blocked'), value: plan.summary.blocked }),
          ),
          h(IssueList, { issues: selectionBlockers, tone: 'error', lang }),
          h(IssueList, { issues: selectionWarnings, tone: 'warn', lang }),
          h('div', { style: S.row },
            h('button', {
              type: 'button',
              style: S.btnPrimary,
              disabled: busy !== null || planBlocked,
              'aria-describedby': planBlocked ? 'config-sync-plan-blocked' : undefined,
              onClick: applyPlan,
            }, busy === 'apply' ? t('应用中…', 'Applying…') : t('执行已审阅计划', 'Apply reviewed plan')),
            planBlocked ? h('span', { id: 'config-sync-plan-blocked', style: S.hint }, t('选中项存在冲突或阻塞，或没有选中项目；请调整勾选。', 'Selected entries have conflicts or blockers, or nothing is selected; adjust the selection.')) : null,
          ),
        ),
    ),
    plan !== undefined ? h('div', { style: { ...S.card, flex: 1, minHeight: 0 } },
      h('div', { style: S.row },
        h('h2', { style: { ...S.cardTitle, flex: 1 } }, t('要恢复的内容', 'Items to restore')),
        h('label', { style: S.hint },
          h('input', {
            type: 'checkbox',
            checked: plan.entries.length > 0 && selectedEntries.length === plan.entries.length,
            disabled: busy !== null || plan.entries.length === 0,
            onChange: (event: any) => setSelectedEntryIds(event.target.checked ? plan.entries.map((entry) => entry.id) : []),
          }),
          ` ${t('全选', 'Select all')} · ${t('已选', 'selected')} ${selectedEntries.length}/${plan.entries.length}`,
        ),
      ),
      plan.entries.length === 0
        ? h('p', { style: S.hint }, t('这个计划没有文件条目。', 'This plan has no file entries.'))
        : h('div', { style: { flex: 1, minHeight: 0, overflow: 'auto' } },
          h('table', { style: S.table },
            h('thead', null, h('tr', null,
              h('th', { scope: 'col', style: S.th }, t('选择', 'Select')),
              h('th', { scope: 'col', style: S.th }, t('动作', 'Action')),
              h('th', { scope: 'col', style: S.th }, t('组', 'Group')),
              h('th', { scope: 'col', style: S.th }, t('目标', 'Target')),
              h('th', { scope: 'col', style: S.th }, t('原因', 'Reason')),
            )),
            h('tbody', null, ...plan.entries.map((entry) => h('tr', { key: entry.id },
              h('td', { style: S.td },
                h('input', {
                  type: 'checkbox',
                  'aria-label': entry.relativePath,
                  checked: selectedEntryIds.includes(entry.id),
                  disabled: busy !== null,
                  onChange: (event: any) => setSelectedEntryIds((previous) => {
                    const next = new Set(previous)
                    if (event.target.checked) next.add(entry.id)
                    else next.delete(entry.id)
                    return [...next]
                  }),
                }),
              ),
              h('td', { style: S.td }, h('span', { style: badgeStyle(entry.action) }, entry.action)),
              h('td', { style: S.td }, entry.group),
              h('td', { style: S.td }, h('div', { style: S.mono }, entry.targetPath ?? `${entry.rootId}|${entry.relativePath}`)),
              h('td', { style: S.td }, entry.reason ?? ''),
            ))),
          ),
        ),
    ) : null,
  )

  const gitProgressView = gitProgress === null ? null : h('div', {
    style: S.progressBox,
    role: 'status',
    'aria-live': 'polite',
  },
    ...gitProgress.steps.map((step, index) => h('div', { key: `${index}-${step.label}`, style: S.progressRow },
      step.status === 'active'
        ? h('span', { style: S.spinner, 'aria-hidden': true })
        : h('span', {
            style: {
              color: step.status === 'done'
                ? 'var(--dsw-alias-state-success-primary)'
                : step.status === 'error'
                  ? 'var(--dsw-alias-state-error-primary)'
                  : 'var(--dsw-alias-label-secondary)',
            },
          }, step.status === 'done' ? '✓' : step.status === 'error' ? '✕' : '·'),
      h('span', {
        style: {
          color: step.status === 'pending'
            ? 'var(--dsw-alias-label-secondary)'
            : 'var(--dsw-alias-label-primary)',
        },
      }, step.label),
    )),
    gitProgress.error ? h('div', {
      style: { color: 'var(--dsw-alias-state-error-primary)', lineHeight: '18px' },
    }, gitProgress.error) : null,
  )

  const syncView = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '16px' } },
    h('div', { style: S.card },
      h('div', { style: S.row },
        h('h2', { style: { ...S.cardTitle, flex: 1 } }, t('Git 仓库状态', 'Git repository status')),
        h('button', { type: 'button', style: S.btn, disabled: busy !== null, onClick: refresh }, t('刷新状态', 'Refresh status')),
      ),
      h('div', { style: S.grid },
        h(Metric, { label: t('Git 仓库', 'Git repository'), value: !repoConfigured ? t('未配置', 'not configured') : (gitStatus?.hasGit ? t('已初始化', 'initialized') : t('未初始化', 'not initialized')) }),
        h(Metric, { label: t('远端', 'Remote'), value: gitStatus?.remoteUrl || settings.remoteUrl || t('未配置', 'not configured') }),
        h(Metric, {
          label: t('分支', 'Branch'),
          value: `${gitStatus?.currentBranch ?? gitStatus?.branch ?? settings.branch}${gitStatus && (gitStatus.ahead > 0 || gitStatus.behind > 0) ? ` · ↑${gitStatus.ahead} ↓${gitStatus.behind}` : ''}`,
        }),
        h(Metric, { label: t('工作区', 'Working tree'), value: gitStatus?.hasGit ? (gitStatus.dirty ? t('有未提交改动', 'uncommitted changes') : t('干净', 'clean')) : '—' }),
        h(Metric, { label: t('最近提交', 'Last commit'), value: gitStatus?.lastCommit ?? t('无', 'none') }),
      ),
      h('div', { style: { ...S.row, position: 'relative', alignItems: 'center' } },
        h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
          h('button', {
            type: 'button',
            style: S.btnPrimary,
            disabled: busy !== null || !repoConfigured || settings.remoteUrl.trim().length === 0,
            onClick: () => gitAction('push'),
          }, busy === 'git-push' ? t('推送中…', 'Pushing…') : t('推送到 GitHub', 'Push to GitHub')),
          h('button', {
            type: 'button',
            style: S.btn,
            disabled: busy !== null || !repoConfigured || settings.remoteUrl.trim().length === 0,
            onClick: () => gitAction('pull'),
          }, busy === 'git-pull' ? t('拉取中…', 'Pulling…') : t('从 GitHub 拉取', 'Pull from GitHub')),
        ),
        h('div', { style: { position: 'relative', marginLeft: 'auto' } },
          h('button', {
            type: 'button',
            style: S.btn,
            disabled: busy !== null || !repoConfigured || settings.remoteUrl.trim().length === 0,
            'aria-expanded': moreActionsOpen,
            onClick: () => setMoreActionsOpen((previous) => !previous),
          }, `${t('更多操作', 'More')} ${moreActionsOpen ? '▴' : '▾'}`),
          moreActionsOpen ? h('div', { style: S.menu, role: 'menu' },
            h('button', {
              type: 'button',
              role: 'menuitem',
              style: S.menuItem,
              disabled: busy !== null || !repoConfigured || settings.remoteUrl.trim().length === 0,
              onClick: () => {
                setMoreActionsOpen(false)
                gitAction('pull-push')
              },
            }, busy === 'git-pull-push' ? t('拉取推送中…', 'Pulling and pushing…') : t('先拉取再推送', 'Pull then push')),
            h('button', {
              type: 'button',
              role: 'menuitem',
              style: S.menuItemDanger,
              disabled: busy !== null || !repoConfigured || settings.remoteUrl.trim().length === 0,
              onClick: () => {
                setMoreActionsOpen(false)
                gitAction('force-push')
              },
            }, busy === 'git-force-push' ? t('强制推送中…', 'Force pushing…') : t('强制推送', 'Force push')),
          ) : null,
        ),
      ),
      gitProgressView,
      h('p', { style: S.hint },
        t(
          '推送会提交本地快照仓库并推送；拉取只做快进，本地有未提交改动时会中止。拉取后到「恢复」页生成计划。',
          'Push commits the local snapshot repository and pushes it. Pull only fast-forwards and stops on uncommitted local changes. Build a plan on the Restore tab after pulling.',
        ),
      ),
    ),
    h('div', { style: S.card },
      h('h2', { style: S.cardTitle }, t('GitHub 同步设置', 'GitHub sync settings')),
      h('p', { style: S.hint },
        t(
          '远端是本地快照仓库的 Git 仓库。填 GitHub 仓库地址后先推送一次完成初始化；新机器在同一目录拉取。',
          'The remote is the Git repository for this local snapshot repository. Set the GitHub repository and push once to initialize; pull it into the same directory on the new machine.',
        ),
      ),
      !repoConfigured ? h('div', { style: S.warn, role: 'status' },
        h('div', null, t('请先在「设置」里填写快照仓库目录 repoPath。', 'Set the snapshot repository directory repoPath in Settings first.')),
        h('div', { style: { ...S.row, marginTop: '8px' } },
          h('button', { type: 'button', style: S.btn, disabled: busy !== null, onClick: () => setTab('settings') }, t('去设置', 'Open settings')),
        ),
      ) : null,
      h('div', { style: S.field },
        h('label', { style: S.label, htmlFor: 'config-sync-git-remote' }, t('GitHub 仓库', 'GitHub repository')),
        h('input', {
          id: 'config-sync-git-remote',
          name: 'remoteUrl',
          type: 'text',
          autoComplete: 'off',
          spellCheck: false,
          disabled: busy !== null,
          style: { ...S.input, width: '100%' },
          value: settings.remoteUrl,
          placeholder: t('例如 owner/repo 或 https://github.com/owner/repo.git', 'e.g. owner/repo or https://github.com/owner/repo.git'),
          onChange: (event: any) => setSettings((previous) => ({ ...previous, remoteUrl: event.target.value })),
        }),
      ),
      h('div', { style: S.field },
        h('label', { style: S.label, htmlFor: 'config-sync-git-branch' }, t('分支', 'Branch')),
        h('input', {
          id: 'config-sync-git-branch',
          name: 'branch',
          type: 'text',
          autoComplete: 'off',
          spellCheck: false,
          disabled: busy !== null,
          style: { ...S.input, width: '100%' },
          value: settings.branch,
          placeholder: 'main',
          onChange: (event: any) => setSettings((previous) => ({ ...previous, branch: event.target.value })),
        }),
      ),
      h('div', { style: S.field },
        h('label', { style: S.label, htmlFor: 'config-sync-git-key' }, t('SSH 私钥路径（可选）', 'SSH private key path (optional)')),
        h('input', {
          id: 'config-sync-git-key',
          name: 'sshKeyPath',
          type: 'text',
          autoComplete: 'off',
          spellCheck: false,
          disabled: busy !== null,
          style: { ...S.input, width: '100%' },
          value: settings.sshKeyPath,
          placeholder: t('留空使用 ssh 配置或 HTTPS 凭据管理器', 'Leave blank to use ssh config or the HTTPS credential manager'),
          onChange: (event: any) => setSettings((previous) => ({ ...previous, sshKeyPath: event.target.value })),
        }),
      ),
      h('div', { style: S.row },
        h('button', { type: 'button', style: S.btnPrimary, disabled: busy !== null, onClick: saveGitSettings },
          t('保存 GitHub 配置', 'Save GitHub settings')),
      ),
      h('p', { style: S.hint },
        t(
          'HTTPS 地址使用系统 Git 凭据管理器，插件不保存密码或 token；SSH 可填私钥路径，留空则使用 ssh 配置。',
          'HTTPS uses the system Git credential manager; the plugin does not store passwords or tokens. SSH can use a private key path, or ssh config when left blank.',
        ),
      ),
    ),

  )

  const settingsView = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '16px' } },
    h('div', { style: S.card },
      h('h2', { style: S.cardTitle }, t('基本设置', 'Basic settings')),
      h('p', { style: S.hint },
        t(
          '这里的路径只保存在本机配置；保存通过 configEditor 完成，插件可能重新加载。',
          'These paths are stored in local plugin configuration only. Saving uses configEditor and may reload the plugin.',
        ),
      ),
      ...([
        ['repoPath', t('快照仓库目录', 'Snapshot repository directory')],
        ['profileName', t('Profile 名称', 'Profile name')],
        ['dshHome', t('DSH 配置根（留空自动探测）', 'DSH home (blank to auto-detect)')],
        ['stateDir', t('本地状态目录（留空自动）', 'Local state directory (blank to auto)')],
      ] as Array<['repoPath' | 'profileName' | 'dshHome' | 'stateDir', string]>).map(([key, label]) => {
        const inputId = `config-sync-setting-${key}`
        return h('div', { key, style: S.field },
          h('label', { style: S.label, htmlFor: inputId }, label),
          h('input', {
            id: inputId,
            name: key,
            type: 'text',
            autoComplete: 'off',
            spellCheck: false,
            disabled: busy !== null,
            style: { ...S.input, width: '100%' },
            value: (settings as any)[key] ?? '',
            placeholder: key === 'repoPath' ? t('例如 D:\\dsh-config-sync-repo', 'e.g. D:\\dsh-config-sync-repo') : '',
            onChange: (event: any) => setSettings((previous) => ({ ...previous, [key]: event.target.value })),
          }),
          key === 'repoPath'
            ? h('p', { style: S.hint }, t('必填：保存配置快照的本地目录；抓取和生成计划前先填写并保存。', 'Required: local directory for configuration snapshots; fill and save it before capturing or planning.'))
            : null,
        )
      }),
      h('label', { style: S.row },
        h('input', {
          type: 'checkbox',
          checked: settings.autoOverwrite,
          disabled: busy !== null,
          onChange: (event: any) => setSettings((previous) => ({ ...previous, autoOverwrite: event.target.checked })),
        }),
        h('span', { style: S.label },
          t('自动覆盖冲突文件（写入前备份，可回滚）', 'Automatically overwrite conflicting files (backed up and rollback-capable)')),
      ),
      h('p', { style: S.hint },
        t(
          '开启后，目标机已有但内容不同的文件会按“更新”处理并先备份，而不是作为冲突阻止计划；关闭时冲突必须人工处理。',
          'When enabled, existing files with different content are planned as updates with backups instead of blocking conflicts. When disabled, conflicts require manual handling.',
        ),
      ),
      h('div', { style: S.row },
        h('button', { type: 'button', style: S.btnPrimary, disabled: busy !== null, onClick: saveSettings }, t('保存设置', 'Save settings')),
      ),
    ),
    h('div', { style: S.card },
      h('h2', { style: S.cardTitle }, t('本机根映射', 'Local root mappings')),
      h('p', { style: S.hint },
        t(
          '清单只保存 rootId 与相对路径；无法映射或未确认的根会阻止写入，不会折叠成别的路径。',
          'Manifests store only rootId and relative paths. Unmapped or unconfirmed roots block writes instead of collapsing to another path.',
        ),
      ),
      h('p', { style: S.hint },
        t(
          'dshHome 与 profileRoot 随上面的 dshHome / profileName 更新；agentsHome 来自 DSH_AGENTS_HOME 或 ~/.agents。',
          'dshHome and profileRoot follow dshHome / profileName above; agentsHome comes from DSH_AGENTS_HOME or ~/.agents.',
        ),
      ),
      h('div', { style: { overflowX: 'auto' } },
        h('table', { style: S.table, 'aria-label': t('本机根映射表', 'Local root mapping table') },
          h('thead', null, h('tr', null,
            h('th', { scope: 'col', style: S.th }, 'rootId'),
            h('th', { scope: 'col', style: S.th }, t('本机路径', 'Local path')),
            h('th', { scope: 'col', style: S.th }, t('确认', 'Confirmed')),
          )),
          h('tbody', null, ...((status?.roots ?? []).map((root) => h('tr', { key: root.id },
            h('td', { style: S.td }, h('span', { style: S.mono }, root.id)),
            h('td', { style: S.td }, h('span', { style: S.mono }, root.path)),
            h('td', { style: S.td }, root.confirmed ? t('已确认', 'yes') : t('未确认', 'no')),
          )))),
        ),
      ),
    ),
  )

  const conflictDialog = gitConflict === null ? null : h('div', {
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      background: 'rgba(0, 0, 0, 0.35)',
    },
  },
    h('div', {
      role: 'dialog',
      'aria-modal': true,
      'aria-label': t('推送冲突', 'Push conflict'),
      style: {
        width: 'min(480px, 92vw)',
        padding: '20px',
        borderRadius: '12px',
        border: '1px solid var(--dsw-alias-border-l2)',
        background: 'var(--dsw-alias-bg-layer-2)',
        boxShadow: '0 12px 36px rgba(0, 0, 0, 0.3)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      },
    },
      h('h2', { style: S.cardTitle }, t('推送冲突', 'Push conflict')),
      h('p', { style: { margin: 0, fontSize: '13px', lineHeight: '20px' } }, gitConflict),
      h('div', { style: { display: 'flex', justifyContent: 'flex-end' } },
        h('button', { type: 'button', style: S.btnPrimary, onClick: () => setGitConflict(null) }, t('知道了', 'OK')),
      ),
    ),
  )

  return h('div', { style: S.page, 'aria-busy': busy !== null },
    h('style', null, '@keyframes dsh-config-sync-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}'),
    header,
    tabBar,
    conflictDialog,
    h('div', {
      style: {
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      },
    },
      tab === 'snapshot' ? overview : null,
      tab === 'restore' ? planView : null,
      tab === 'sync' ? syncView : null,
      tab === 'settings' ? settingsView : null,
    ),
  )
}

export function apply(ctx: any): void {
  try {
    const Panel = (props: any) => h(ConfigSyncPage, { ...props, ctx })
    ctx.slots.inject('main', () => ctx.slots.inject('sidebar.panellist', () => {
      const offPanel = ctx.slots.register({ name: 'main', key: PANEL_ID }, Panel)
      const offRow = ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 36,
        label: () => {
          const lang = detectLang(ctx)
          return lang === 'zh' ? '配置同步' : 'Config sync'
        },
      }, SidebarIcon)
      return () => {
        if (typeof offRow === 'function') offRow()
        if (typeof offPanel === 'function') offPanel()
      }
    }))
  } catch (error) {
    try {
      console.warn(`[${PACKAGE_ID}] failed to register UI`, error)
    } catch {
      // ignore console failures
    }
  }
}
