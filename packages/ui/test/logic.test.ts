import assert from 'node:assert/strict'
import test from 'node:test'
import {
  isPlanBlocked,
  issueCodeLabel,
  issueMessageText,
  issueTargetText,
  langFromLocaleId,
  localeIdOf,
  planActionLabel,
  planGroupLabel,
  type PlanGateLike,
} from '../src/logic.ts'

test('localeIdOf reads the active field from a LocaleSnapshot', () => {
  assert.equal(localeIdOf({ active: 'zh-CN', locales: [], revision: 3 }), 'zh-CN')
  assert.equal(localeIdOf({ locale: 'en-US' }), '')
  assert.equal(localeIdOf('ja-JP'), '')
  assert.equal(localeIdOf({ revision: 1 }), '')
  assert.equal(localeIdOf(undefined), '')
})

test('langFromLocaleId maps only Chinese and English tags', () => {
  assert.equal(langFromLocaleId('zh-CN'), 'zh')
  assert.equal(langFromLocaleId('ZH'), 'zh')
  assert.equal(langFromLocaleId('en-US'), 'en')
  assert.equal(langFromLocaleId('EN'), 'en')
  assert.equal(langFromLocaleId('ja-JP'), undefined)
  assert.equal(langFromLocaleId(''), undefined)
})

function envelope(overrides: {
  ok?: boolean
  blockers?: readonly unknown[]
  conflict?: number
  blocked?: number
  delete?: number
} = {}): PlanGateLike {
  return {
    ok: overrides.ok ?? true,
    plan: {
      blockers: overrides.blockers ?? [],
      summary: {
        conflict: overrides.conflict ?? 0,
        blocked: overrides.blocked ?? 0,
        delete: overrides.delete ?? 0,
      },
    },
  }
}

test('isPlanBlocked allows a clean plan and blocks conflicts, blockers, blocked entries and deletes', () => {
  assert.equal(isPlanBlocked(undefined), false)
  assert.equal(isPlanBlocked(null), false)
  assert.equal(isPlanBlocked(envelope()), false)
  assert.equal(isPlanBlocked(envelope({ conflict: 1 })), true)
  assert.equal(isPlanBlocked(envelope({ blocked: 1 })), true)
  assert.equal(isPlanBlocked(envelope({ delete: 1 })), true)
  assert.equal(isPlanBlocked(envelope({ blockers: [{ code: 'ROOT_UNMAPPED' }] })), true)
  assert.equal(isPlanBlocked(envelope({ ok: false })), true)
})

test('capture warnings are localized for Chinese and keep original text for English', () => {
  assert.equal(issueCodeLabel('DENIED_PATH', 'zh'), '已按排除名单跳过')
  assert.equal(issueMessageText('DENIED_PATH', 'segment "node_modules" is on the denylist', 'zh'), '目录“node_modules”在排除名单中，已跳过')
  assert.equal(issueMessageText('DENIED_PATH', 'file "notes.sqlite" is on the denylist', 'zh'), '文件“notes.sqlite”在排除名单中，已跳过')
  assert.match(
    issueMessageText('FILE_TOO_LARGE', 'File size 18157568 exceeds limit 8388608.', 'zh'),
    /17\.3 MB.*18,157,568 字节.*8\.0 MB/,
  )
  assert.equal(issueTargetText('plugin-data|dshHome|knowledge/notes.sqlite', 'zh'), '插件数据（DSH 配置根）：knowledge/notes.sqlite')
  assert.equal(issueTargetText('local-plugins|dshHome|local-plugin-sources/demo', 'zh'), '本地源码插件（DSH 配置根）：local-plugin-sources/demo')
  assert.equal(issueCodeLabel('DENIED_PATH', 'en'), 'DENIED_PATH')
  assert.equal(issueMessageText('DENIED_PATH', 'segment "node_modules" is on the denylist', 'en'), 'segment "node_modules" is on the denylist')
})

test('restore plan actions and groups use localized display labels without changing unknown values', () => {
  const actions: ReadonlyArray<readonly [string, string, string]> = [
    ['create', '新增', 'Create'],
    ['update', '更新', 'Update'],
    ['unchanged', '未变化', 'Unchanged'],
    ['delete', '删除', 'Delete'],
    ['conflict', '冲突', 'Conflict'],
    ['blocked', '阻塞', 'Blocked'],
  ]
  for (const [action, zh, en] of actions) {
    assert.equal(planActionLabel(action, 'zh'), zh)
    assert.equal(planActionLabel(action, 'en'), en)
  }
  assert.equal(planActionLabel('custom-action', 'zh'), 'custom-action')

  const groups: ReadonlyArray<readonly [string, string, string]> = [
    ['profile', 'Profile 配置', 'Profile'],
    ['local-plugins', '本地源码插件', 'Local plugins'],
    ['plugin-settings', '插件设置', 'Plugin settings'],
    ['plugin-data', '插件数据', 'Plugin data'],
    ['prompt', '全局提示词', 'Global prompts'],
    ['skills', '技能', 'Skills'],
    ['presets', 'Agent 预设', 'Agent presets'],
    ['memory', '记忆（soul-md）', 'Memory (soul-md)'],
  ]
  for (const [group, zh, en] of groups) {
    assert.equal(planGroupLabel(group, 'zh'), zh)
    assert.equal(planGroupLabel(group, 'en'), en)
  }
  assert.equal(planGroupLabel('custom-group', 'zh'), 'custom-group')
})
