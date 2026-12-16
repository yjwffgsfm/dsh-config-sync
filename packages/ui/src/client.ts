import * as React from 'react'
import { issueCodeLabel, issueMessageText, issueTargetText, langFromLocaleId, localeIdOf, type UiLang } from './logic.ts'

const h: any = React.createElement
const { useCallback, useEffect, useState, useSyncExternalStore } = React

export const inject = ['slots']

const PACKAGE_ID = '@dsh-config-sync/dsh-plugin'
const PANEL_ID = 'dsh-config-sync'
const GROUPS: ReadonlyArray<{ id: string; zh: string; en: string }> = [
  { id: 'profile', zh: '插件与 Profile 配置（package.json / lockfile）', en: 'Plugins and profile config (package.json / lockfile)' },
  { id: 'local-plugins', zh: '本地源码插件', en: 'Linked local plugins' },
  { id: 'plugin-settings', zh: '插件设置', en: 'Plugin settings' },
  { id: 'plugin-data', zh: '插件数据', en: 'Plugin data' },
  { id: 'prompt', zh: '全局提示词', en: 'Global prompts' },
  { id: 'skills', zh: '技能', en: 'Skills' },
  { id: 'presets', zh: 'Agent 预设', en: 'Agent presets' },
  { id: 'memory', zh: '记忆（soul-md）', en: 'Memory (soul-md)' },
]

const CSS = `
.cs-page{position:relative;padding:24px;width:100%;max-width:1120px;margin:0 auto;align-self:stretch;min-width:0;color:var(--dsw-alias-label-primary);display:flex;flex-direction:column;gap:16px;box-sizing:border-box;height:100%;max-height:100%;min-height:0;overflow:hidden}
.cs-header{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--dsw-alias-border-l1);padding-bottom:16px}
.cs-title-wrap{flex:1;min-width:220px}.cs-title{font-size:21px;line-height:28px;font-weight:700;margin:0}.cs-sub{font-size:12px;line-height:19px;color:var(--dsw-alias-label-secondary);margin:4px 0 0}
.cs-head-right{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-left:auto;min-width:0;max-width:620px}
.cs-toast{display:inline-flex;align-items:center;height:22px;max-width:420px;padding:0 9px;border-radius:11px;border:1px solid var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);font-size:12px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}
.cs-toast.error{min-height:22px;max-width:min(560px,90vw);padding:3px 9px;border-color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary);white-space:normal;overflow-wrap:anywhere}
.cs-version{font-size:12px;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;height:22px;white-space:nowrap;flex-shrink:0}
.cs-tabs{display:flex;gap:4px;flex-wrap:wrap;align-items:center}
.cs-tab{padding:7px 12px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:13px}
.cs-tab.active{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-weight:600}
.cs-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:16px}
.cs-stack{display:flex;flex-direction:column;gap:16px}.cs-stack.fill{flex:1;min-height:0}
.cs-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:16px;display:flex;flex-direction:column;gap:12px}
.cs-card.fill{flex:1;min-height:0}
.cs-card-title{font-size:14px;line-height:20px;font-weight:600;margin:0}.cs-grow{flex:1}.cs-hint{font-size:12px;line-height:19px;color:var(--dsw-alias-label-secondary);margin:0}
.cs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.cs-metric{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2);padding:12px;min-width:0}
.cs-metric-label{font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:4px}.cs-metric-value{font-size:14px;font-weight:600;overflow-wrap:anywhere}
.cs-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.cs-inline{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
.cs-btn{padding:7px 12px;min-height:32px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);cursor:pointer;font-size:12px}
.cs-btn.primary{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);font-weight:600}
.cs-btn.danger{border-color:var(--dsw-alias-state-error-primary);background:transparent;color:var(--dsw-alias-state-error-primary)}
.cs-btn.warn{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}
.cs-btn.small{padding:2px 8px;min-height:24px;font-size:11px}
.cs-btn:disabled{opacity:.55;cursor:default}
.cs-input{width:100%;box-sizing:border-box;padding:6px 8px;border-radius:6px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:12px}
.cs-label{font-size:12px;color:var(--dsw-alias-label-secondary);margin-bottom:4px}.cs-field{display:flex;flex-direction:column;gap:4px}
.cs-table{width:100%;border-collapse:collapse;font-size:12px}.cs-th{text-align:left;padding:6px 8px;color:var(--dsw-alias-label-secondary);font-weight:500;white-space:nowrap;position:sticky;top:0;background:var(--dsw-alias-bg-layer-1);border-bottom:1px solid var(--dsw-alias-border-l1)}
.cs-td{padding:6px 8px;border-bottom:1px solid var(--dsw-alias-border-l1);vertical-align:top;overflow-wrap:anywhere}.cs-mono{font-family:Consolas,ui-monospace,monospace;font-size:11px;overflow-wrap:anywhere}
.cs-notice,.cs-error,.cs-warn{padding:9px 12px;border-radius:8px;font-size:12px;line-height:18px;overflow-wrap:anywhere}.cs-notice{border:1px solid var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.cs-error{border:1px solid var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary)}.cs-warn{border:1px solid var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent);color:var(--dsw-alias-state-warn-primary)}
.cs-menu-wrap{position:relative;margin-left:auto}.cs-menu{position:absolute;top:calc(100% + 6px);right:0;z-index:70;min-width:168px;padding:6px;display:flex;flex-direction:column;gap:4px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);box-shadow:0 10px 28px var(--dsw-alias-border-l2)}
.cs-menu-item{width:100%;padding:7px 10px;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer;font-size:12px;text-align:left}.cs-menu-item.danger{color:var(--dsw-alias-state-error-primary)}
.cs-progress{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);font-size:12px}
.cs-progress-row{display:flex;align-items:center;gap:8px;line-height:18px}.cs-spinner{width:12px;height:12px;flex-shrink:0;box-sizing:border-box;border-radius:50%;border:2px solid var(--dsw-alias-brand-primary);border-top-color:transparent;animation:cs-spin .8s linear infinite}
.cs-badge{display:inline-block;padding:2px 7px;border-radius:6px;font-size:11px;white-space:nowrap;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.cs-badge.b-create{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}.cs-badge.b-update{color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}.cs-badge.b-conflict{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary)}.cs-badge.b-blocked,.cs-badge.b-delete{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.cs-scroll{overflow:auto;min-height:0}.cs-scroll.fill{flex:1}.cs-scroll-y{max-height:360px;overflow-y:auto;padding-right:4px;display:flex;flex-direction:column;gap:4px}
.cs-scope-row{display:flex;flex-direction:column;gap:4px;padding:3px 0}.cs-scope-children{display:flex;flex-direction:column;gap:3px;margin-left:22px;font-size:11px;color:var(--dsw-alias-label-secondary)}.cs-scope-item{display:flex;align-items:center;gap:6px}
.cs-warn-wrap{position:relative;display:inline-flex}.cs-warnings-pop{position:absolute;top:calc(100% + 8px);left:0;z-index:60;width:min(720px,78vw);max-height:340px;overflow-y:auto;padding:12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);box-shadow:0 10px 28px var(--dsw-alias-border-l2)}
.cs-check-line{display:flex;gap:8px;align-items:center;font-size:12px;color:var(--dsw-alias-label-secondary)}
.cs-dialog-mask{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.35)}
.cs-dialog{width:min(480px,92vw);padding:20px;border-radius:12px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);box-shadow:0 12px 36px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:12px}
@keyframes cs-spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
`

function selectedGroupIds(syncGroups: readonly string[], plugins: readonly string[], localPlugins: readonly string[], pluginData: readonly string[]): string[] {
  return GROUPS.map((group) => group.id).filter((id) => {
    if (id === 'profile') return plugins.length > 0
    if (id === 'local-plugins') return localPlugins.length > 0
    if (id === 'plugin-data') return pluginData.length > 0
    return syncGroups.includes(id)
  })
}

function detectLang(ctx: any): UiLang {
  try {
    const fromService = langFromLocaleId(localeIdOf(ctx?.locale?.getSnapshot?.()))
    if (fromService !== undefined) return fromService
  } catch {
    // fall through to browser language
  }
  try {
    const fromHtml = langFromLocaleId(document.documentElement.lang)
    if (fromHtml !== undefined) return fromHtml
    const languages = navigator.languages && navigator.languages.length > 0 ? navigator.languages : [navigator.language ?? '']
    for (const tag of languages) {
      const fromNavigator = langFromLocaleId(tag)
      if (fromNavigator !== undefined) return fromNavigator
    }
  } catch {
    // ignore browser API failures
  }
  return 'zh'
}

function useLang(ctx: any): UiLang {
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

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (typeof init?.body === 'string' && !headers.has('content-type')) headers.set('content-type', 'application/json')
  if (!headers.has('accept')) headers.set('accept', 'application/json')
  let response: Response
  try {
    response = await fetch(path, { credentials: 'same-origin', ...init, headers })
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
    const detail = parsed && typeof data?.error === 'string' ? data.error : text.trim().slice(0, 300)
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

function formatTime(value: string, lang: UiLang): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US', { hour12: false })
}

function Metric(props: { label: string; value: any }): any {
  return h('div', { className: 'cs-metric' },
    h('div', { className: 'cs-metric-label' }, props.label),
    h('div', { className: 'cs-metric-value' }, props.value ?? '—'))
}

function IssueList(props: { issues: readonly any[]; tone: 'error' | 'warn'; lang?: UiLang }): any {
  if (props.issues.length === 0) return null
  const issues = props.issues.slice(0, 20)
  const lang = props.lang ?? 'en'
  return h('div', { className: props.tone === 'error' ? 'cs-error' : 'cs-warn', role: props.tone === 'error' ? 'alert' : 'status' },
    ...issues.map((issue, index) => h('div', { key: `${issue.code}-${index}` },
      h('strong', null, `${issueCodeLabel(issue.code, lang)}：`),
      issueMessageText(issue.code, issue.message, lang),
      h('span', { className: 'cs-mono' }, `（${issueTargetText(issue.target, lang)}）`))),
    props.issues.length > issues.length ? h('div', { className: 'cs-hint' }, `… +${props.issues.length - issues.length}`) : null)
}

function CheckList(props: { checks: readonly any[] }): any {
  return h('div', { role: 'status', style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
    ...props.checks.map((check, index) => h('div', {
      key: `${check.code}-${index}`,
      style: { fontSize: '12px', color: check.ok ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary)' },
    }, `${check.ok ? '✓' : '✕'} ${check.code}${check.target ? ` · ${check.target}` : ''} — ${check.message}`)))
}

function SidebarIcon(): any {
  return h('svg', { width: 18, height: 18, viewBox: '0 0 64 64', fill: 'none', 'aria-hidden': true },
    h('path', { d: 'M12 28a20 20 0 0 1 34-9', stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round' }),
    h('path', { d: 'M46 12v10H36', stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
    h('path', { d: 'M52 36a20 20 0 0 1-34 9', stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round' }),
    h('path', { d: 'M18 52v-10h10', stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
    h('circle', { cx: 32, cy: 32, r: 4, fill: 'currentColor' }))
}

function Dialog(props: { title: string; children?: any; actions: any }): any {
  return h('div', { className: 'cs-dialog-mask' },
    h('div', { role: 'dialog', 'aria-modal': true, 'aria-label': props.title, className: 'cs-dialog' },
      h('h2', { className: 'cs-card-title' }, props.title),
      props.children,
      h('div', { className: 'cs-row', style: { justifyContent: 'flex-end' } }, props.actions)))
}

function ConfigSyncPage(props: { ctx: any }): any {
  const { ctx } = props
  const lang = useLang(ctx)
  const t = useCallback((zh: string, en: string) => (lang === 'zh' ? zh : en), [lang])
  const [status, setStatus] = useState<any>(null)
  const [settings, setSettings] = useState<any>({
    repoPath: '', profileName: '', dshHome: '', stateDir: '', autoOverwrite: false, remoteUrl: '', branch: 'main', sshKeyPath: '',
  })
  const [planEnvelope, setPlanEnvelope] = useState<any>(null)
  const [gitStatus, setGitStatus] = useState<any>(null)
  const [journals, setJournals] = useState<readonly any[]>([])
  const [verifyReports, setVerifyReports] = useState<Record<string, any>>({})
  const [tab, setTab] = useState<'snapshot' | 'sync' | 'history' | 'restore' | 'settings'>('snapshot')
  const [syncGroups, setSyncGroups] = useState<string[]>(GROUPS.map((group) => group.id))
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
  const [gitProgress, setGitProgress] = useState<any>(null)
  const [applyResult, setApplyResult] = useState<any>(null)
  const [forceConfirm, setForceConfirm] = useState(false)
  const [rollbackTarget, setRollbackTarget] = useState<any>(null)
  const [rollbackForce, setRollbackForce] = useState(false)
  const repoConfigured = String(status?.repoPath ?? '').trim().length > 0

  const load = useCallback(async () => {
    const [statusResult, settingsResult, gitResult, journalsResult] = await Promise.allSettled([
      request<any>('/dsh-config-sync/status'),
      request<any>('/dsh-config-sync/settings'),
      request<any>('/dsh-config-sync/git/status'),
      request<any>('/dsh-config-sync/journals'),
    ])
    if (statusResult.status === 'rejected') throw statusResult.reason
    const next = statusResult.value
    setStatus(next)
    setSelectedPlugins(null)
    setSelectedLocalPlugins(null)
    setSelectedPluginData(null)
    setPlanEnvelope((previous: any) => {
      if (previous === null) return null
      if (next.snapshot?.snapshotId !== previous.plan.manifestSnapshotId) return null
      if (next.localState.appliedSnapshotId === previous.plan.manifestSnapshotId) return null
      return previous
    })
    if (settingsResult.status === 'rejected') throw settingsResult.reason
    setSettings(settingsResult.value.settings)
    setGitStatus(gitResult.status === 'fulfilled' ? gitResult.value : null)
    setJournals(journalsResult.status === 'fulfilled' && Array.isArray(journalsResult.value.journals)
      ? journalsResult.value.journals
      : [])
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
      const result = await request<any>('/dsh-config-sync/capture', {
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
      const result = await request<any>('/dsh-config-sync/plan', { method: 'POST', body: '{}' })
      setPlanEnvelope(result)
      setSelectedEntryIds(result.plan.entries.map((entry: any) => entry.id))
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
      const result = await request<any>('/dsh-config-sync/apply', {
        method: 'POST',
        body: JSON.stringify({ planId, selectedIds: selectedEntryIds }),
      })
      setApplyResult(result)
      if (result.ok) {
        if (result.install !== undefined && !result.install.ok) {
          setError(`${t('配置已写入，但插件依赖安装失败：', 'Config files applied, but plugin install failed: ')}${result.install.error ?? ''}`)
        } else {
          const installNote = result.install?.ok ? ` · ${t('插件依赖已安装', 'plugin dependencies installed')}` : ''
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
      await request('/dsh-config-sync/settings', { method: 'POST', body: JSON.stringify(settings) })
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
        body: JSON.stringify({ remoteUrl: settings.remoteUrl, branch: settings.branch, sshKeyPath: settings.sshKeyPath }),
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
      const initial = action === 'pull-push'
        ? t('正在拉取远端并合并历史…', 'Fetching remote and merging history…')
        : action === 'push'
          ? t('正在提交本地快照并推送到 GitHub…', 'Committing the local snapshot and pushing to GitHub…')
          : action === 'pull'
            ? t('正在从 GitHub 拉取…', 'Pulling from GitHub…')
            : t('正在提交本地快照并强制推送到 GitHub…', 'Committing the local snapshot and force pushing to GitHub…')
      setGitProgress({ steps: [{ label: initial, status: 'active' }] })
      try {
        if (action === 'pull-push') {
          await request('/dsh-config-sync/git/pull-merge', { method: 'POST', body: '{}' })
          setGitProgress({ steps: [
            { label: initial, status: 'done' },
            { label: t('正在推送到 GitHub…', 'Pushing to GitHub…'), status: 'active' },
          ] })
          await request('/dsh-config-sync/git/push', { method: 'POST', body: '{}' })
        } else {
          await request(`/dsh-config-sync/git/${action}`, { method: 'POST', body: '{}' })
        }
        if (action === 'push') setNotice(t('已推送到 GitHub', 'Pushed to GitHub'))
        else if (action === 'pull') setNotice(t('已从 GitHub 拉取，可到「恢复」页生成计划', 'Pulled from GitHub; build a plan on the Restore tab'))
        else if (action === 'pull-push') setNotice(t('已先拉取再推送', 'Pulled and pushed'))
        else setNotice(t('已强制推送到 GitHub', 'Force pushed to GitHub'))
        setGitProgress((previous: any) => previous === null ? previous : {
          ...previous, steps: previous.steps.map((step: any) => ({ ...step, status: 'done' })),
        })
        await load()
      } catch (failure) {
        if (action === 'push' && failure instanceof RequestError && failure.code === 'GIT_CONFLICT') {
          setGitConflict(failure.message)
          setGitProgress(null)
          return
        }
        const message = errorText(failure)
        setError(message)
        setGitProgress((previous: any) => previous === null ? previous : {
          ...previous,
          steps: previous.steps.map((step: any) => step.status === 'active' ? { ...step, status: 'error' } : step),
          error: message,
        })
      } finally {
        setBusy(null)
      }
    })()
  }, [load, t])

  const verifyJournal = useCallback((journalId: string) => {
    void run(`verify-${journalId}`, async () => {
      const report = await request<any>('/dsh-config-sync/verify', {
        method: 'POST', body: JSON.stringify({ journalId }),
      })
      setVerifyReports((previous) => ({ ...previous, [journalId]: report }))
      setNotice(report.ok ? t('校验通过', 'Verification passed') : t('校验未通过，请查看报告', 'Verification failed; inspect the report'))
    })
  }, [run, t])

  const rollbackJournal = useCallback((journalId: string, force: boolean) => {
    void run(`rollback-${journalId}`, async () => {
      const result = await request<any>('/dsh-config-sync/rollback', {
        method: 'POST', body: JSON.stringify({ journalId, force }),
      })
      if (result.ok) setNotice(`${t('已回滚事务', 'Rolled back transaction')} ${journalId}`)
      else setError(result.error ?? t('回滚失败', 'Rollback failed'))
      await load()
    })
  }, [load, run, t])

  if (status === null && error === '') {
    return h('div', { className: 'cs-page', role: 'status', 'aria-live': 'polite' },
      h('div', { className: 'cs-hint' }, t('正在读取配置同步状态…', 'Loading config sync status…')))
  }

  const plugins: readonly string[] = selectedPlugins ?? status?.scope?.plugins ?? []
  const localPlugins: readonly string[] = selectedLocalPlugins ?? status?.scope?.localPlugins ?? []
  const pluginData: readonly string[] = selectedPluginData ?? status?.scope?.pluginData ?? []
  const localSet = new Set<string>(status?.scope?.localPlugins ?? [])
  const related: Record<string, readonly string[]> = status?.scope?.relatedDataByPlugin ?? {}
  const scopeDetails: Record<string, readonly string[]> = {
    profile: status?.scope?.plugins ?? [],
    'local-plugins': status?.scope?.localPlugins ?? [],
    'plugin-data': status?.scope?.pluginData ?? [],
  }
  const snapshotWarnings: readonly any[] = status?.snapshot?.warnings ?? []
  const captureGroups = selectedGroupIds(syncGroups, plugins, localPlugins, pluginData)
  const addRelated = (target: Set<string>, name: string, checked: boolean): void => {
    for (const dir of related[name] ?? []) {
      if (checked) target.add(dir)
      else target.delete(dir)
    }
  }
  const togglePlugin = (name: string, checked: boolean): void => {
    const nextPlugins = new Set(plugins)
    const nextLocal = new Set(localPlugins)
    const nextData = new Set(pluginData)
    if (checked) {
      nextPlugins.add(name)
      if (localSet.has(name)) nextLocal.add(name)
    } else {
      nextPlugins.delete(name)
      nextLocal.delete(name)
    }
    addRelated(nextData, name, checked)
    setSelectedPlugins([...nextPlugins])
    setSelectedLocalPlugins([...nextLocal])
    setSelectedPluginData([...nextData])
  }
  const toggleLocalPlugin = (name: string, checked: boolean): void => {
    const nextPlugins = new Set(plugins)
    const nextLocal = new Set(localPlugins)
    const nextData = new Set(pluginData)
    if (checked) {
      nextPlugins.add(name)
      nextLocal.add(name)
    } else {
      nextPlugins.delete(name)
      nextLocal.delete(name)
    }
    addRelated(nextData, name, checked)
    setSelectedPlugins([...nextPlugins])
    setSelectedLocalPlugins([...nextLocal])
    setSelectedPluginData([...nextData])
  }
  const togglePluginData = (name: string, checked: boolean): void => {
    const next = new Set(pluginData)
    if (checked) next.add(name)
    else next.delete(name)
    setSelectedPluginData([...next])
  }
  const toggleScopeGroup = (groupId: string, checked: boolean): void => {
    if (groupId === 'profile') {
      const allPlugins: readonly string[] = status?.scope?.plugins ?? []
      const allLocal: readonly string[] = status?.scope?.localPlugins ?? []
      const nextData = new Set(pluginData)
      for (const name of allPlugins) addRelated(nextData, name, checked)
      setSelectedPlugins(checked ? [...allPlugins] : [])
      setSelectedLocalPlugins(checked ? [...allLocal] : [])
      setSelectedPluginData([...nextData])
    } else if (groupId === 'local-plugins') {
      const allLocal: readonly string[] = status?.scope?.localPlugins ?? []
      const nextPlugins = new Set(plugins)
      const nextData = new Set(pluginData)
      for (const name of allLocal) {
        if (checked) nextPlugins.add(name)
        else nextPlugins.delete(name)
        addRelated(nextData, name, checked)
      }
      setSelectedPlugins([...nextPlugins])
      setSelectedLocalPlugins(checked ? [...allLocal] : [])
      setSelectedPluginData([...nextData])
    } else if (groupId === 'plugin-data') {
      setSelectedPluginData(checked ? [...(status?.scope?.pluginData ?? [])] : [])
    } else {
      setSyncGroups((previous) => {
        const next = new Set(previous)
        if (checked) next.add(groupId)
        else next.delete(groupId)
        return [...next]
      })
    }
  }

  const plan = planEnvelope?.plan
  const selectedEntrySet = new Set<string>(selectedEntryIds)
  const selectedEntries: readonly any[] = plan === undefined ? [] : plan.entries.filter((entry: any) => selectedEntrySet.has(entry.id))
  const selectedTargets = new Set(selectedEntries.map((entry: any) => `${entry.rootId}|${entry.relativePath}`))
  const relevant = (item: any): boolean => item.target === 'manifest' || selectedTargets.has(item.target)
  const selectionBlockers: readonly any[] = plan === undefined ? [] : plan.blockers.filter(relevant)
  const selectionWarnings: readonly any[] = plan === undefined ? [] : plan.warnings.filter(relevant)
  const planBlocked = plan === undefined
    || selectedEntries.length === 0
    || selectionBlockers.length > 0
    || selectedEntries.some((entry: any) => entry.action === 'conflict' || entry.action === 'blocked' || entry.action === 'delete')

  const toast = notice
    ? h('div', { className: 'cs-toast', role: 'status', 'aria-live': 'polite', title: notice }, notice)
    : error ? h('div', { className: 'cs-toast error', role: 'alert', title: error }, error) : null

  const header = h('div', { className: 'cs-header' },
    h('div', { className: 'cs-title-wrap' },
      h('h1', { className: 'cs-title' }, t('配置同步', 'Config sync')),
      h('p', { className: 'cs-sub' }, t(
        '把配置和插件一起迁移：先抓取、预览计划，再事务化落地并在目标机安装插件依赖。会话与工作区文件默认不包含。',
        'Migrate configuration and plugins together: capture, review a plan, apply transactionally, then install plugin dependencies on the target. Sessions and workspace files are excluded by default.'))),
    h('div', { className: 'cs-head-right' }, toast,
      h('span', { className: 'cs-version' }, `${t('版本', 'Version')} ${status?.engineVersion ?? '—'}`)))

  const tabBar = h('div', { className: 'cs-tabs', role: 'group', 'aria-label': t('配置同步视图', 'Config sync views') },
    ...([['snapshot', t('快照', 'Snapshot')], ['sync', t('同步', 'Sync')], ['history', t('历史', 'History')], ['restore', t('恢复', 'Restore')], ['settings', t('设置', 'Settings')]] as Array<[typeof tab, string]>).map(([key, label]) => h('button', {
      key, type: 'button', className: `cs-tab${tab === key ? ' active' : ''}`, 'aria-pressed': tab === key,
      onClick: () => { setTab(key); setMoreActionsOpen(false) },
    }, label)))

  const summary = h('div', { className: 'cs-stack' },
    h('div', { className: 'cs-card' },
      h('h2', { className: 'cs-card-title' }, t('当前状态', 'Current state')),
      h('div', { className: 'cs-grid' },
        h(Metric, { label: t('仓库', 'Repository'), value: status?.repoPath || t('未配置', 'not configured') }),
        h(Metric, { label: 'Profile', value: status?.profileName ?? '—' }),
        h(Metric, { label: t('快照', 'Snapshot'), value: status?.snapshot ? formatTime(status.snapshot.createdAt, lang) : t('无', 'none') }),
        h(Metric, { label: t('本机已应用', 'Applied locally'), value: status?.localState.appliedSnapshotId ?? t('无', 'none') }),
        h(Metric, { label: t('同步锁', 'Sync lock'), value: status?.lockHeld ? t('持有中', 'held') : t('空闲', 'idle') })),
      status?.repoProblem ? h('div', { className: 'cs-warn' }, status.repoProblem) : null,
      !repoConfigured ? h('div', { className: 'cs-warn', role: 'status' },
        h('div', null, t(
          '还没有配置快照仓库目录。请先到「设置」填写 repoPath 并保存，再回来生成配置快照或恢复计划。',
          'No snapshot repository is configured. Open Settings, set repoPath and save it before capturing or building a recovery plan.')),
        h('div', { className: 'cs-row', style: { marginTop: '8px' } },
          h('button', { type: 'button', className: 'cs-btn', disabled: busy !== null, onClick: () => setTab('settings') }, t('去设置', 'Open settings')))) : null,
      h('div', { className: 'cs-inline' },
        h('button', {
          type: 'button', className: 'cs-btn primary',
          disabled: busy !== null || !repoConfigured || captureGroups.length === 0, onClick: capture,
        }, busy === 'capture' ? t('生成中…', 'Capturing…') : t('生成配置快照', 'Generate config snapshot')),
        snapshotWarnings.length > 0 ? h('span', { className: 'cs-warn-wrap' },
          h('button', {
            type: 'button', className: 'cs-btn warn', 'aria-expanded': warningsOpen,
            onClick: () => setWarningsOpen((value) => !value),
          }, t(`⚠ 抓取警告 ${snapshotWarnings.length} 项`, `⚠ Capture warnings (${snapshotWarnings.length})`)),
          warningsOpen ? h('div', { role: 'dialog', 'aria-label': t('抓取警告', 'Capture warnings'), className: 'cs-warnings-pop' },
            h(IssueList, { issues: snapshotWarnings, tone: 'warn', lang })) : null) : null)),
    h('div', { className: 'cs-card' },
      h('h2', { className: 'cs-card-title' }, t('同步范围', 'Sync scope')),
      h('div', { className: 'cs-scroll-y' },
        ...GROUPS.map((group) => {
          const details = scopeDetails[group.id] ?? []
          const expanded = expandedScope.includes(group.id)
          const selectedItems = group.id === 'profile' ? plugins : group.id === 'local-plugins' ? localPlugins : group.id === 'plugin-data' ? pluginData : []
          const toggleItem = group.id === 'profile' ? togglePlugin : group.id === 'local-plugins' ? toggleLocalPlugin : group.id === 'plugin-data' ? togglePluginData : undefined
          const selectedCount = details.filter((name) => selectedItems.includes(name)).length
          const allSelected = details.length > 0 && selectedCount === details.length
          const indeterminate = details.length > 0 && selectedCount > 0 && selectedCount < details.length
          return h('div', { key: group.id, className: 'cs-scope-row' },
            h('div', { className: 'cs-check-line' },
              h('input', {
                type: 'checkbox', checked: details.length > 0 ? allSelected : syncGroups.includes(group.id),
                ref: details.length > 0 ? (element: any) => { if (element) element.indeterminate = indeterminate } : undefined,
                disabled: busy !== null, onChange: (event: any) => toggleScopeGroup(group.id, event.target.checked),
              }),
              h('span', null, lang === 'zh' ? group.zh : group.en),
              details.length > 0 ? h('button', {
                type: 'button', className: 'cs-btn small', 'aria-expanded': expanded,
                onClick: () => setExpandedScope((previous) => previous.includes(group.id) ? previous.filter((id) => id !== group.id) : [...previous, group.id]),
              }, `${expanded ? '▾' : '▸'} ${details.length}`) : null),
            expanded && details.length > 0 ? h('div', { className: 'cs-scope-children' },
              ...details.map((name) => h('label', { key: name, className: 'cs-scope-item' },
                h('input', {
                  type: 'checkbox', checked: selectedItems.includes(name), disabled: busy !== null || toggleItem === undefined,
                  onChange: (event: any) => { if (toggleItem !== undefined) toggleItem(name, event.target.checked) },
                }),
                h('span', { className: 'cs-mono' }, name)))) : null)
        })),
      h('p', { className: 'cs-hint' }, t(
        '会话、附件和工作区文件始终不包含。写入 Profile 后需要重新加载或重启 DSH；面板显示“成功”以 apply 的自检通过为准。',
        'Sessions, attachments and workspace files are always excluded. After writing profile config, reload or restart DSH; “Success” requires the apply self-check to pass.'))),
    applyResult ? h('div', { className: 'cs-card' },
      h('h2', { className: 'cs-card-title' }, t('上次应用结果', 'Last apply result')),
      h('div', { className: 'cs-grid' },
        h(Metric, { label: t('结果', 'Result'), value: applyResult.ok ? t('成功', 'success') : t('失败', 'failed') }),
        h(Metric, { label: 'Journal', value: applyResult.journalId || '—' }),
        h(Metric, { label: t('写入文件', 'Files applied'), value: applyResult.applied.length }),
        h(Metric, { label: t('已回滚', 'Rolled back'), value: applyResult.rolledBack ? t('是', 'yes') : t('否', 'no') }),
        h(Metric, { label: t('插件安装', 'Plugin install'), value: applyResult.install === undefined ? t('未执行', 'not run') : applyResult.install.ok ? t('成功', 'success') : t('失败', 'failed') })),
      applyResult.error ? h('div', { className: 'cs-error', role: 'alert' }, applyResult.error) : null,
      applyResult.install?.ok === false ? h('div', { className: 'cs-error', role: 'alert' }, applyResult.install.error ?? '') : null,
      applyResult.install?.ok === false && applyResult.install.output ? h('pre', { className: 'cs-mono' }, applyResult.install.output) : null,
      applyResult.verify ? h(CheckList, { checks: applyResult.verify.checks }) : null) : null)

  const planView = h('div', { className: 'cs-stack fill' },
    h('div', { className: 'cs-card' },
      h('div', { className: 'cs-row' },
        h('h2', { className: 'cs-card-title cs-grow' }, t('计划预览', 'Plan preview')),
        h('button', { type: 'button', className: 'cs-btn', disabled: busy !== null || !repoConfigured, onClick: makePlan }, t('生成恢复计划', 'Generate recovery plan'))),
      plan === undefined
        ? h('p', { className: 'cs-hint' }, t('还没有计划。先在快照页生成配置快照，再点「生成恢复计划」。', 'No plan yet. Generate a config snapshot on the Snapshot tab first, then click Generate recovery plan.'))
        : h(React.Fragment, null,
          h('p', { className: 'cs-hint' }, `${plan.planId} · ${plan.manifestSnapshotId} · ${plan.createdAt}`),
          h('div', { className: 'cs-grid' },
            h(Metric, { label: t('新增', 'Create'), value: plan.summary.create }),
            h(Metric, { label: t('更新', 'Update'), value: plan.summary.update }),
            h(Metric, { label: t('未变化', 'Unchanged'), value: plan.summary.unchanged }),
            h(Metric, { label: t('冲突', 'Conflict'), value: plan.summary.conflict }),
            h(Metric, { label: t('阻塞', 'Blocked'), value: plan.summary.blocked })),
          h(IssueList, { issues: selectionBlockers, tone: 'error', lang }),
          h(IssueList, { issues: selectionWarnings, tone: 'warn', lang }),
          h('div', { className: 'cs-row' },
            h('button', {
              type: 'button', className: 'cs-btn primary', disabled: busy !== null || planBlocked,
              'aria-describedby': planBlocked ? 'config-sync-plan-blocked' : undefined, onClick: applyPlan,
            }, busy === 'apply' ? t('应用中…', 'Applying…') : t('执行已审阅计划', 'Apply reviewed plan')),
            planBlocked ? h('span', { id: 'config-sync-plan-blocked', className: 'cs-hint' }, t('选中项存在冲突或阻塞，或没有选中项目；请调整勾选。', 'Selected entries have conflicts or blockers, or nothing is selected; adjust the selection.')) : null))),
    plan !== undefined ? h('div', { className: 'cs-card fill' },
      h('div', { className: 'cs-row' },
        h('h2', { className: 'cs-card-title cs-grow' }, t('要恢复的内容', 'Items to restore')),
        h('label', { className: 'cs-hint' },
          h('input', {
            type: 'checkbox', checked: plan.entries.length > 0 && selectedEntries.length === plan.entries.length,
            disabled: busy !== null || plan.entries.length === 0,
            onChange: (event: any) => setSelectedEntryIds(event.target.checked ? plan.entries.map((entry: any) => entry.id) : []),
          }),
          ` ${t('全选', 'Select all')} · ${t('已选', 'selected')} ${selectedEntries.length}/${plan.entries.length}`)),
      plan.entries.length === 0
        ? h('p', { className: 'cs-hint' }, t('这个计划没有文件条目。', 'This plan has no file entries.'))
        : h('div', { className: 'cs-scroll fill' },
          h('table', { className: 'cs-table' },
            h('thead', null, h('tr', null,
              ...([['选择', 'Select'], ['动作', 'Action'], ['组', 'Group'], ['目标', 'Target'], ['原因', 'Reason']]).map(([zh, en]) => h('th', { key: en, scope: 'col', className: 'cs-th' }, t(zh!, en!))))),
            h('tbody', null, ...plan.entries.map((entry: any) => h('tr', { key: entry.id },
              h('td', { className: 'cs-td' }, h('input', {
                type: 'checkbox', 'aria-label': entry.relativePath, checked: selectedEntrySet.has(entry.id), disabled: busy !== null,
                onChange: (event: any) => setSelectedEntryIds((previous: readonly string[]) => {
                  const next = new Set(previous)
                  if (event.target.checked) next.add(entry.id)
                  else next.delete(entry.id)
                  return [...next]
                }),
              })),
              h('td', { className: 'cs-td' }, h('span', { className: `cs-badge b-${entry.action}` }, entry.action)),
              h('td', { className: 'cs-td' }, entry.group),
              h('td', { className: 'cs-td' }, h('div', { className: 'cs-mono' }, entry.targetPath ?? `${entry.rootId}|${entry.relativePath}`)),
              h('td', { className: 'cs-td' }, entry.reason ?? ''))))))) : null)

  const gitProgressView = gitProgress === null ? null : h('div', { className: 'cs-progress', role: 'status', 'aria-live': 'polite' },
    ...gitProgress.steps.map((step: any, index: number) => h('div', { key: `${index}-${step.label}`, className: 'cs-progress-row' },
      step.status === 'active'
        ? h('span', { className: 'cs-spinner', 'aria-hidden': true })
        : h('span', { style: { color: step.status === 'done' ? 'var(--dsw-alias-state-success-primary)' : step.status === 'error' ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-label-secondary)' } }, step.status === 'done' ? '✓' : step.status === 'error' ? '✕' : '·'),
      h('span', { style: { color: step.status === 'pending' ? 'var(--dsw-alias-label-secondary)' : 'var(--dsw-alias-label-primary)' } }, step.label))),
    gitProgress.error ? h('div', { style: { color: 'var(--dsw-alias-state-error-primary)', lineHeight: '18px' } }, gitProgress.error) : null)
  const gitReady = busy === null && repoConfigured && settings.remoteUrl.trim().length > 0

  const syncView = h('div', { className: 'cs-stack' },
    h('div', { className: 'cs-card' },
      h('div', { className: 'cs-row' },
        h('h2', { className: 'cs-card-title cs-grow' }, t('Git 仓库状态', 'Git repository status')),
        h('button', { type: 'button', className: 'cs-btn', disabled: busy !== null, onClick: refresh }, t('刷新状态', 'Refresh status'))),
      h('div', { className: 'cs-grid' },
        h(Metric, { label: t('Git 仓库', 'Git repository'), value: !repoConfigured ? t('未配置', 'not configured') : gitStatus?.hasGit ? t('已初始化', 'initialized') : t('未初始化', 'not initialized') }),
        h(Metric, { label: t('远端', 'Remote'), value: gitStatus?.remoteUrl || settings.remoteUrl || t('未配置', 'not configured') }),
        h(Metric, { label: t('分支', 'Branch'), value: `${gitStatus?.currentBranch ?? gitStatus?.branch ?? settings.branch}${gitStatus && (gitStatus.ahead > 0 || gitStatus.behind > 0) ? ` · ↑${gitStatus.ahead} ↓${gitStatus.behind}` : ''}` }),
        h(Metric, { label: t('工作区', 'Working tree'), value: gitStatus?.hasGit ? gitStatus.dirty ? t('有未提交改动', 'uncommitted changes') : t('干净', 'clean') : '—' }),
        h(Metric, { label: t('最近提交', 'Last commit'), value: gitStatus?.lastCommit ?? t('无', 'none') })),
      h('div', { className: 'cs-row', style: { position: 'relative' } },
        h('div', { className: 'cs-inline' },
          h('button', { type: 'button', className: 'cs-btn primary', disabled: !gitReady, onClick: () => gitAction('push') }, busy === 'git-push' ? t('推送中…', 'Pushing…') : t('推送到 GitHub', 'Push to GitHub')),
          h('button', { type: 'button', className: 'cs-btn', disabled: !gitReady, onClick: () => gitAction('pull') }, busy === 'git-pull' ? t('拉取中…', 'Pulling…') : t('从 GitHub 拉取', 'Pull from GitHub'))),
        h('div', { className: 'cs-menu-wrap' },
          h('button', {
            type: 'button', className: 'cs-btn', disabled: !gitReady, 'aria-expanded': moreActionsOpen,
            onClick: () => setMoreActionsOpen((value) => !value),
          }, `${t('更多操作', 'More')} ${moreActionsOpen ? '▴' : '▾'}`),
          moreActionsOpen ? h('div', { className: 'cs-menu', role: 'menu' },
            h('button', {
              type: 'button', role: 'menuitem', className: 'cs-menu-item', disabled: !gitReady,
              onClick: () => { setMoreActionsOpen(false); gitAction('pull-push') },
            }, busy === 'git-pull-push' ? t('拉取推送中…', 'Pulling and pushing…') : t('先拉取再推送', 'Pull then push')),
            h('button', {
              type: 'button', role: 'menuitem', className: 'cs-menu-item danger', disabled: !gitReady,
              onClick: () => { setMoreActionsOpen(false); setForceConfirm(true) },
            }, t('强制推送', 'Force push'))) : null)),
      gitProgressView,
      h('p', { className: 'cs-hint' }, t(
        '推送会提交本地快照仓库并推送；拉取只做快进，本地有未提交改动时会中止。拉取后到「恢复」页生成计划。',
        'Push commits the local snapshot repository and pushes it. Pull only fast-forwards and stops on uncommitted local changes. Build a plan on the Restore tab after pulling.'))))

  const textField = (key: string, label: string, extra: any = {}): any => {
    const id = `config-sync-setting-${key}`
    return h('div', { key, className: 'cs-field' },
      h('label', { className: 'cs-label', htmlFor: id }, label),
      h('input', {
        id, name: key, type: 'text', autoComplete: 'off', spellCheck: false, disabled: busy !== null,
        className: 'cs-input', value: settings[key] ?? '', onChange: (event: any) => setSettings((previous: any) => ({ ...previous, [key]: event.target.value })), ...extra,
      }))
  }

  const settingsView = h('div', { className: 'cs-stack' },
    h('div', { className: 'cs-card' },
      h('h2', { className: 'cs-card-title' }, t('基本设置', 'Basic settings')),
      h('p', { className: 'cs-hint' }, t('这里的路径只保存在本机配置；保存通过 configEditor 完成，插件可能重新加载。', 'These paths are stored in local plugin configuration only. Saving uses configEditor and may reload the plugin.')),
      textField('repoPath', t('快照仓库目录', 'Snapshot repository directory'), { placeholder: t('例如 D:\\dsh-config-sync-repo', 'e.g. D:\\dsh-config-sync-repo') }),
      h('p', { className: 'cs-hint' }, t('必填：保存配置快照的本地目录；抓取和生成计划前先填写并保存。', 'Required: local directory for configuration snapshots; fill and save it before capturing or planning.')),
      textField('profileName', t('Profile 名称', 'Profile name')),
      textField('dshHome', t('DSH 配置根（留空自动探测）', 'DSH home (blank to auto-detect)')),
      textField('stateDir', t('本地状态目录（留空自动）', 'Local state directory (blank to auto)')),
      h('label', { className: 'cs-check-line' },
        h('input', {
          type: 'checkbox', checked: settings.autoOverwrite, disabled: busy !== null,
          onChange: (event: any) => setSettings((previous: any) => ({ ...previous, autoOverwrite: event.target.checked })),
        }),
        h('span', { className: 'cs-label' }, t('自动覆盖冲突文件（写入前备份，可回滚）', 'Automatically overwrite conflicting files (backed up and rollback-capable)'))),
      h('p', { className: 'cs-hint' }, t('开启后，目标机已有但内容不同的文件会按“更新”处理并先备份，而不是作为冲突阻止计划；关闭时冲突必须人工处理。', 'When enabled, existing files with different content are planned as updates with backups instead of blocking conflicts. When disabled, conflicts require manual handling.')),
      h('div', { className: 'cs-row' }, h('button', { type: 'button', className: 'cs-btn primary', disabled: busy !== null, onClick: saveSettings }, t('保存设置', 'Save settings')))),
    h('div', { className: 'cs-card' },
      h('h2', { className: 'cs-card-title' }, t('GitHub 同步设置', 'GitHub sync settings')),
      h('p', { className: 'cs-hint' }, t('远端是本地快照仓库的 Git 仓库。填 GitHub 仓库地址后先推送一次完成初始化；新机器在同一目录拉取。', 'The remote is the Git repository for your local snapshot repository. Set the GitHub repository and push once to initialize; pull it into the same directory on the new machine.')),
      !repoConfigured ? h('div', { className: 'cs-warn', role: 'status' },
        h('div', null, t('请先在「设置」里填写快照仓库目录 repoPath。', 'Set the snapshot repository directory repoPath in Settings first.')),
        h('div', { className: 'cs-row', style: { marginTop: '8px' } },
          h('button', { type: 'button', className: 'cs-btn', disabled: busy !== null, onClick: () => setTab('settings') }, t('去设置', 'Open settings')))) : null,
      textField('remoteUrl', t('GitHub 仓库', 'GitHub repository'), { placeholder: t('例如 owner/repo 或 https://github.com/owner/repo.git', 'e.g. owner/repo or https://github.com/owner/repo.git') }),
      textField('branch', t('分支', 'Branch'), { placeholder: 'main' }),
      textField('sshKeyPath', t('SSH 私钥路径（可选）', 'SSH private key path (optional)'), { placeholder: t('留空使用 ssh 配置或 HTTPS 凭据管理器', 'Leave blank to use ssh config or the HTTPS credential manager') }),
      h('div', { className: 'cs-row' }, h('button', { type: 'button', className: 'cs-btn primary', disabled: busy !== null, onClick: saveGitSettings }, t('保存 GitHub 配置', 'Save GitHub settings'))),
      h('p', { className: 'cs-hint' }, t('HTTPS 地址使用系统 Git 凭据管理器，插件不保存密码或 token；SSH 可填私钥路径，留空则使用 ssh 配置。', 'HTTPS uses the system Git credential manager; the plugin does not store passwords or tokens. SSH can use a private key path, or ssh config when left blank.'))),
    h('div', { className: 'cs-card' },
      h('h2', { className: 'cs-card-title' }, t('本机根映射', 'Local root mappings')),
      h('p', { className: 'cs-hint' }, t('清单只保存 rootId 与相对路径；无法映射或未确认的根会阻止写入，不会折叠成别的路径。', 'Manifests store only rootId and relative paths. Unmapped or unconfirmed roots block writes instead of collapsing to another path.')),
      h('p', { className: 'cs-hint' }, t('dshHome 与 profileRoot 随上面的 dshHome / profileName 更新；agentsHome 来自 DSH_AGENTS_HOME 或 ~/.agents。', 'dshHome and profileRoot follow dshHome / profileName above; agentsHome comes from DSH_AGENTS_HOME or ~/.agents.')),
      h('div', { className: 'cs-scroll' },
        h('table', { className: 'cs-table', 'aria-label': t('本机根映射表', 'Local root mapping table') },
          h('thead', null, h('tr', null,
            h('th', { scope: 'col', className: 'cs-th' }, 'rootId'),
            h('th', { scope: 'col', className: 'cs-th' }, t('本机路径', 'Local path')),
            h('th', { scope: 'col', className: 'cs-th' }, t('确认', 'Confirmed')))),
          h('tbody', null, ...((status?.roots ?? []).map((root: any) => h('tr', { key: root.id },
            h('td', { className: 'cs-td' }, h('span', { className: 'cs-mono' }, root.id)),
            h('td', { className: 'cs-td' }, h('span', { className: 'cs-mono' }, root.path)),
            h('td', { className: 'cs-td' }, root.confirmed ? t('已确认', 'yes') : t('未确认', 'no'))))))))))

  const historyRows: any[] = []
  for (const journal of journals) {
    const report = verifyReports[journal.journalId]
    historyRows.push(h('tr', { key: journal.journalId },
      h('td', { className: 'cs-td' }, h('span', { className: 'cs-mono' }, journal.journalId)),
      h('td', { className: 'cs-td' }, journal.state),
      h('td', { className: 'cs-td' }, journal.snapshotId),
      h('td', { className: 'cs-td' }, `${journal.committed}/${journal.records}`),
      h('td', { className: 'cs-td' }, formatTime(journal.startedAt, lang)),
      h('td', { className: 'cs-td' }, h('div', { className: 'cs-row' },
        h('button', {
          type: 'button', className: 'cs-btn small', disabled: busy !== null,
          onClick: () => verifyJournal(journal.journalId),
        }, busy === `verify-${journal.journalId}` ? t('校验中…', 'Verifying…') : t('校验', 'Verify')),
        h('button', {
          type: 'button', className: 'cs-btn small danger', disabled: busy !== null || journal.state === 'rolled-back',
          onClick: () => { setRollbackForce(false); setRollbackTarget(journal) },
        }, t('回滚', 'Rollback'))))))
    if (report !== undefined) {
      historyRows.push(h('tr', { key: `${journal.journalId}-verify` },
        h('td', { className: 'cs-td', colSpan: 6 }, h(CheckList, { checks: report.checks ?? [] }))))
    }
  }
  const historyView = h('div', { className: 'cs-stack' },
    h('div', { className: 'cs-card' },
      h('div', { className: 'cs-row' },
        h('h2', { className: 'cs-card-title cs-grow' }, t('事务历史', 'Transaction history')),
        h('button', { type: 'button', className: 'cs-btn', disabled: busy !== null, onClick: refresh }, t('刷新历史', 'Refresh history'))),
      h('p', { className: 'cs-hint' }, t(
        '已结束事务保留最近 50 条；可直接校验或回滚。回滚默认拦截外部修改，勾选强制后才覆盖。',
        'The latest 50 terminal transactions are retained; verify or roll back directly. External modifications are blocked unless force is checked.')),
      journals.length === 0
        ? h('p', { className: 'cs-hint' }, t('还没有事务记录。', 'No transactions yet.'))
        : h('div', { className: 'cs-scroll' },
          h('table', { className: 'cs-table' },
            h('thead', null, h('tr', null,
              ...([[t('事务', 'Journal')], [t('状态', 'State')], [t('快照', 'Snapshot')], [t('记录', 'Records')], [t('时间', 'Started')], [t('操作', 'Actions')]]).map(([label]) => h('th', { key: label, scope: 'col', className: 'cs-th' }, label)))),
            h('tbody', null, ...historyRows)))))

  const conflictDialog = gitConflict === null ? null : h(Dialog, {
    title: t('推送冲突', 'Push conflict'),
    actions: h('button', { type: 'button', className: 'cs-btn primary', onClick: () => setGitConflict(null) }, t('知道了', 'OK')),
  }, h('p', { style: { margin: 0, fontSize: '13px', lineHeight: '20px' } }, gitConflict))
  const forceDialog = !forceConfirm ? null : h(Dialog, {
    title: t('确认强制推送', 'Confirm force push'),
    actions: [
      h('button', { key: 'cancel', type: 'button', className: 'cs-btn', onClick: () => setForceConfirm(false) }, t('取消', 'Cancel')),
      h('button', {
        key: 'force', type: 'button', className: 'cs-btn danger',
        onClick: () => { setForceConfirm(false); gitAction('force-push') },
      }, t('确认强制推送', 'Force push')),
    ],
  }, h('p', { style: { margin: 0, fontSize: '13px', lineHeight: '20px' } },
    t('强制推送会用本地快照历史覆盖远端分支，可能丢失远端提交，且无法在插件内撤销。', 'Force push overwrites the remote branch history with the local snapshot history, may discard remote commits, and cannot be undone in this plugin.')))
  const rollbackDialog = rollbackTarget === null ? null : h(Dialog, {
    title: t('确认回滚事务', 'Confirm rollback'),
    actions: [
      h('button', { key: 'cancel', type: 'button', className: 'cs-btn', onClick: () => setRollbackTarget(null) }, t('取消', 'Cancel')),
      h('button', {
        key: 'rollback', type: 'button', className: 'cs-btn danger',
        onClick: () => {
          const journalId = rollbackTarget.journalId as string
          setRollbackTarget(null)
          rollbackJournal(journalId, rollbackForce)
        },
      }, t('确认回滚', 'Rollback')),
    ],
  }, h('p', { style: { margin: 0, fontSize: '13px', lineHeight: '20px' } }, `${t('事务', 'Transaction')} ${rollbackTarget.journalId}`),
  h('label', { className: 'cs-check-line' },
    h('input', {
      type: 'checkbox', checked: rollbackForce,
      onChange: (event: any) => setRollbackForce(event.target.checked),
    }),
    h('span', null, t('强制覆盖 apply 后被外部修改的文件', 'Force overwrite files modified externally after apply'))))

  return h('div', { className: 'cs-page', 'aria-busy': busy !== null },
    h('style', null, CSS),
    header, tabBar, conflictDialog, forceDialog, rollbackDialog,
    h('div', { className: 'cs-body' },
      tab === 'snapshot' ? summary : null,
      tab === 'history' ? historyView : null,
      tab === 'restore' ? planView : null,
      tab === 'sync' ? syncView : null,
      tab === 'settings' ? settingsView : null))
}

export function apply(ctx: any): void {
  try {
    const Panel = (props: any) => h(ConfigSyncPage, { ...props, ctx })
    ctx.slots.inject('main', () => ctx.slots.inject('sidebar.panellist', () => {
      const offPanel = ctx.slots.register({ name: 'main', key: PANEL_ID }, Panel)
      const offRow = ctx.slots.register({
        name: 'sidebar.panellist', id: PANEL_ID, order: 36,
        label: () => detectLang(ctx) === 'zh' ? '配置同步' : 'Config sync',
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
