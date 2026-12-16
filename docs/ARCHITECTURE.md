# 架构说明

本文描述仓库中已交付代码的模块划分、数据流、事务不变量以及 DSH Host/Client 集成契约。

## 1. 包与构建产物

```text
packages/
  core/                 @dsh-config-sync/core
    src/
      types.ts          数据模型（清单、文件条目、计划、状态、探针等）
      ids.ts            rootId / targetKey / fileEntryId
      path-mapper.ts    相对路径规范化与根映射解析
      fs-safety.ts      词法包含判断与父目录 realpath 逃逸检查
      policy.ts         默认同步来源、denylist、可选单文件上限
      secret.ts         结构化配置疑似凭据检测
      hash.ts           SHA-256、常规文件哈希、原子写
      manifest.ts       清单创建、校验、序列化
      planner.ts        计划生成、计划校验/preflight
      scan.ts           白名单扫描、blob 生成
      repo.ts           快照仓库读写（manifest.json + 可读 snapshots/）
      state.ts          本地状态、已保存计划、journal 读写与摘要
      lock.ts           独占目录锁
      apply.ts          事务 apply 与 journal 记录
      install.ts        DSH 自带 Node/pnpm 的 Profile 依赖安装
      verify.ts         计划/文件/journal 校验
      rollback.ts       基于 journal 的回滚
  cli/                  @dsh-config-sync/cli
    src/main.ts         命令行入口（bin: dsh-config-sync）
    dist/main.js        tsc 输出
  dsh-plugin/           @dsh-config-sync/dsh-plugin
    src/index.ts        Host 服务、鉴权路由、设置保存
    dist/index.js       esbuild 打包的 Host bundle（内联 core 与 yaml）
    dist/client.js      浏览器 Client bundle（由 packages/ui/build.mjs 写入）
    cordis.patch.yml    插入 id: dsh-config-sync 的插件 row
    locale/en.json      en 元数据
    locale/zh.json      zh 元数据
    docs/DETAIL.md      英文详情文档
    docs/DETAIL.zh.md   中文详情文档
    icon.svg            插件图标
  ui/                   @dsh-config-sync/ui
    src/client.ts       React 页面与组件
    src/logic.ts        locale 字段/标签映射与计划阻塞判定
    build.mjs           读取插件包名，生成 window.__ModuleLoader__.load(...) 包装
```

根 `package.json` 脚本：

- `build`：core `tsc` → cli `tsc` → 根 `build.mjs` → `packages/ui/build.mjs`。
- `typecheck`：CLI typecheck（连同 core 源类型）、Host 包、UI 包。
- `test`：编译 core/cli、打包 Host/UI，再运行 9 个 `node --test` 测试文件。

## 2. 数据模型与本地目录

### 清单与快照仓库

快照仓库是本地目录：

```text
repo/
  manifest.json
  snapshots/
    <snapshotId>/
      <rootId>/
        <relativePath>
```

`SyncManifest` 关键字段：

- `schemaVersion: 1`、`engineVersion`、`snapshotId`、`createdAt`、`mode`、`sourceMachineId`；
- `rootsUsed`：清单实际引用的根 id；
- `groups[groupId]`：`enabled` 与 `files[]`；
- `FileEntry`：`id = <group>|<rootId>|<relativePath>`、`group`、`rootId`、`relativePath`、`hash`、`size`。
- `warnings`：抓取时跳过的路径/凭据/超限文件等 `{ code, target, message }` 列表。

`relativePath` 统一为 POSIX 风格，清单不保存本机绝对路径。同一清单不允许跨组重复目标 `rootId|relativePath`。`writeSnapshot()` 先把文件写入 `snapshots/<snapshotId>/<rootId>/<relativePath>` 的暂存目录，校验内容哈希后整体改名发布，最后原子替换 `manifest.json`。快照 ID 不可复用。

### 本地根映射

`RootMapping { id, path, confirmed }` 只存在于本机参数/配置中。CLI 默认生成 `dshHome`、`profileRoot`、`agentsHome` 三个已确认根；`--roots FILE` 可覆盖或补充。Host 的 `resolveConfig()` 支持 `~`/`~/` 展开、忽略空白环境变量，并校验 `profileName` 为单段合法 id，防止拼出 `profileRoot` 之外。

### 本地状态目录

默认 `stateDir = <dshHome>/state/dsh-config-sync`，不进入快照仓库，也不在扫描来源中：

```text
state.json                       appliedSnapshotId 与已应用文件基线
plans/<planId>.json              已保存计划
journals/<journalId>.json        事务日志
backups/<journalId>/             被覆盖文件的备份、state.before.json
sync.lock/owner.json             独占锁与持有者信息
```

## 3. 操作流

### 3.1 scan / capture

1. `scanConfig()` 按 `SyncPolicy.sources` 和 `enabledGroups` 扫描白名单来源。
2. 根映射解析失败会给出 warning（包括 optional 来源）；来源缺失时可选项静默跳过，非可选项给出告警。
3. 跳过 symlink；目录递归不跟随链接。对每个候选路径检查 denylist、文件大小（默认 2 MiB）和结构化配置中的疑似凭据模式。
4. 对普通文件计算 SHA-256，生成 `FileEntry`，把内容收集到 blob 映射。
5. 读取目录项错误或单文件消失/超限转为 warning，不使整次扫描崩溃。
6. `writeSnapshot()` 把原文件按 `snapshots/<snapshotId>/<rootId>/<relativePath>` 可读目录写出并发布新快照清单。

### 3.2 plan

`planApply()` 比较清单、根映射、本地文件探针和本地状态，逐文件生成：

- `create`：目标不存在；
- `unchanged`：本地 hash 等于远端 hash；
- `update`：本地 hash 等于上次应用基线，但与远端不同；
- `conflict`：本地已有未受管文件（`LOCAL_FILE_EXISTS_UNMANAGED`），或本地在 apply 后又被修改（`LOCAL_FILE_MODIFIED`）；
- `blocked`：根映射、路径校验或探针失败。

当插件设置 `autoOverwrite` 开启时，`planApply({ overwrite: true })` 会把原本的 `conflict` 改为 `update`，并以 `OVERWRITE_UNMANAGED` / `OVERWRITE_MODIFIED` 标记；apply 预检只在目标当前 hash 等于条目 `localHash` 时放行，写入前仍备份原文件并记录 journal。

`delete` 仅保留在数据模型中，当前不生成删除计划；本地受管但清单中消失的文件只产生 `ORPHANED_MANAGED_FILE` 警告。`full-migration` 模式产生 `UNSUPPORTED_MODE` 阻塞项；`config-only` 与 `config-and-plugins` 可应用。

计划经 `validateSyncPlan()` 校验结构与重算摘要后保存到 `stateDir/plans/<planId>.json`。preflight 不信任 `summary` 中的旧数字，而是从 `entries` 重算并检查 schema、唯一性、字段和阻塞状态。

### 3.3 apply 事务

`applyPlan()` 的执行顺序：

1. 获取 `stateDir/sync.lock` 独占目录锁；本机存活持有者的锁不会因超时被抢占，本机已退出进程留下的锁可恢复；其他主机锁按陈旧时间处理。释放时再次核对 owner token。
2. 校验清单与计划：`validateManifest(manifest)`、`validateSyncPlan(plan)`，校验快照 ID、模式、计划条目与清单文件的 `group`/`remoteHash`/size 一致性，以及 `preflightPlan(plan)` 无阻塞、冲突、blocked、delete。
3. 检查目标根存在且为目录；对 `create/update/unchanged` 目标复核当前 hash、父目录 realpath 不逃出根，并验证 blob 的大小与 SHA-256。计划生成后目标出现、消失或被改动会产生 `STALE_PLAN_TARGET`。
4. 写 `journals/<journalId>.json`，记录每条待写目标的 `targetPath`、`rootPath`、`rootId`、`relativePath`、`group`、`action`、`beforeHash`、`afterHash`、备份/临时文件、提交标记、创建目录、上一份状态备份路径。
5. 对 `update` 目标先把原文件复制到 `backups/<journalId>/` 并校验备份 hash；然后对每个 `create/update` 目标确保父目录位于根内、在目标同目录创建 `wx` 临时文件、写入、`fsync`、再次确认目标状态后 `rename`，并更新 journal 提交标记。
6. 全部写入后执行 `verifyPlanFiles()`：重读目标 hash，并对 `.json` 执行 `JSON.parse`、对 `.yaml`/`.yml` 用 `yaml.parseDocument()` 检查错误。
7. 备份当前 `state.json` 到事务备份目录，写入新的 `appliedSnapshotId` 与文件基线，最后把 journal 标记为 `committed`。
8. `config-and-plugins` 模式下，Host/CLI 在事务成功后调用 `installProfileDependencies()`，使用 DSH 自带 Node 运行 `pnpm install --no-frozen-lockfile`；`install.ok=false` 会随结果返回给 UI/CLI，不伪装成安装成功。

失败处理：

- 任一步失败按 journal 逆序回滚：`update` 用备份恢复并校验恢复后 hash；`create` 删除本事务新建且状态匹配的目标；清理临时文件和本事务新建的空目录；恢复上一份状态文件（若原来不存在则移除）。
- 回滚自身失败时返回 `errorCode: 'ROLLBACK_FAILED'`，不会把 apply 报告为成功；锁错误返回 `errorCode: 'LOCKED'`。
- 事务记录包含 `rootPath` 和 `previousStateFile`，使回滚和校验不依赖重新猜测根路径或状态基线。

### 3.4 verify

- `preflightPlan()`：先 `validateSyncPlan()`，再检查是否无 blockers、conflict、blocked、delete 条目。
- `verifyPlanFiles()`：校验计划条目的根映射、父目录 realpath、目标 hash 与远端 hash，并检查 JSON/YAML 语法。
- `verifyJournalFiles()`：要求 journal 状态为 `committed` 且每条记录已提交；校验根映射、目标父目录不逃逸、目标 hash 等于 `afterHash`，并检查语法。存在未提交记录会返回 `RECORD_NOT_COMMITTED`。

### 3.5 rollback

`rollbackJournal()` 先获取同一把同步锁，再读取并分类 journal 记录：

- 对 `update`，若当前 hash 已等于 `beforeHash` 视为此前已恢复并跳过；等于 `afterHash` 或目标缺失则用备份恢复；被外部改成其他内容时默认拒绝（`ROLLBACK_TARGET_MODIFIED`），`force` 才覆盖。
- 对 `create`，当前缺失则跳过；等于 `afterHash` 则删除；被外部修改时默认拒绝，`force` 才删除。
- 可识别发生在 rename 后、journal 提交标记写入前的崩溃：即使记录尚未标记 committed，只要临时文件已消失/目标已等于 `afterHash`，也会纳入回滚。
- 回滚前检查父目录 realpath，恢复前/后校验备份和恢复 hash；完成后清理事务临时文件与新建空目录，恢复上一份 `state.json`，并把 journal 标为 `rolled-back`。
- 回滚可重试且幂等：已 `rolled-back` 的 journal 再次回滚直接成功；部分完成后重试只处理剩余项。

## 4. 路径与安全策略

- `canonicalizeRelativePath()` 拒绝空路径、绝对路径、盘符、UNC、空段、`.`/`..`、跨平台非法字符、Windows 保留设备名、末尾点或空格。`..foo` 这类合法段不误判为逃逸。
- `RootResolver` 检查根存在映射且 `confirmed: true`；否则返回 `ROOT_UNMAPPED` 或 `ROOT_UNCONFIRMED`。解析后同时做词法包含判断。
- `assertParentWithinRoot()` 查找目标最近的已存在父目录并 `realpath`，确认其位于根的 realpath 内；scan、apply、verify、rollback 均使用，避免经父目录 symlink/junction 逃出根。单文件本身为 symlink 时由 `lstat`/`hashRegularFile` 拒绝。
- 默认 `DEFAULT_SYNC_POLICY`：
  - `mode: 'config-and-plugins'`；
  - `enabledGroups: ['profile', 'prompt', 'skills', 'presets', 'memory', 'plugin-settings', 'plugin-data', 'local-plugins']`；
  - `profile`：`profileRoot` 下 `package.json`、`pnpm-lock.yaml`、`cordis.yml`、`cordis.patch.yml`、`pnpm-workspace.yaml`；
  - `prompt`：`dshHome/AGENTS.md`、`dshHome/prompt-inject.md`、`agentsHome/AGENTS.md`；
  - `skills`：`dshHome/skills/**`、`agentsHome/skills/**`；
  - `presets`：`dshHome/.agent-presets/**`；
  - `memory`：`dshHome/soul-md/**`；
  - `plugin-settings`：`.dsh-market/state.json`、`storages/mcp_connector.json`、`dsh-windows-mcp.versions.json`、`dsh-startup.json`（boot-suite 的开机画面/声音等设置）等显式白名单；
  - `plugin-data`：自动枚举 `dshHome` 一级插件目录并收录 `dshHome` 顶层与 `storages/` 下的散配置文件（受黑名单约束；跳过 sessions/attachments/backups/storages 顶层扫描/dsh-market/runtime/cache 等运行时目录）；
  - `local-plugins`：解析 Profile `package.json` 的 `link:` 依赖，复制源码目录到 `local-plugin-sources/<依赖名>`，并把依赖改写成 `link:../../local-plugin-sources/<依赖名>`；`node_modules`、`.git`、凭据文件名和超限文件跳过；
  - denylist 目录段：`.git`、`node_modules`、`sessions`、`attachments`、`local-plugins`、`workspaces`、`cache`、`logs`、`electron`、`browser-profile`、`browser-profiles`；
  - denylist 文件模式：`.env*`、`.credentials.yaml`、`.npmrc`/`.pypirc`/`.netrc`、`*credentials*.json`、token/secret/password 结构化配置文件、`relay*.json`、`workspace(-registry).json`、SSH 私钥名、`*.db`/`*.sqlite*`、`*.pem`/`*.key`/`*.pfx`/`*.p12`；
  - 默认不限制 `maxFileBytes`（可选策略字段），`scanContentForSecrets: false`，`captureLinkedPlugins: true`，`capturePluginData: true`。
- `secret.ts` 的内容级窄正则检测在显式开启 `scanContentForSecrets` 时生效；默认迁移模式保留路径级凭据黑名单。

## 5. DSH Host 集成契约

- 包名：`@dsh-config-sync/dsh-plugin`；`engines.dsh: ^0.3.0-rc.2`，`engines.node: >=22`。
- `package.json` 声明 `dsh.bundle.patch: ./cordis.patch.yml`、`dsh.client.platform: web`、`exports['./client']` 指向 `dist/client.js`，并打包 locale、icon、docs、dist。
- 补丁插入 row `id: dsh-config-sync`，默认配置字段：`repoPath`、`profileName`、`dshHome`、`stateDir`。
- Host 入口导出 `apply(ctx, config)`；通过 `ctx.inject(['webServer'], scoped => ...)` 在 `scoped.effect()` 中注册路由。`ConfigSyncService` 封装状态、抓取、计划、应用、校验、回滚和事务摘要，与 CLI 共用 core。
- 路由均为 exact 且 `auth: 'required'`：

| 方法 | 路径 | 作用 |
|---|---|---|
| GET | `/dsh-config-sync/status` | 配置、根映射、本地状态、快照摘要、锁与最近 journal |
| GET | `/dsh-config-sync/journals` | 事务摘要列表 |
| GET/POST | `/dsh-config-sync/settings` | 读取设置 / 通过 `configEditor.edit()` 合并保存 |
| POST | `/dsh-config-sync/capture` | 扫描当前配置并写快照（可带 `snapshotId`） |
| POST | `/dsh-config-sync/plan` | 生成并保存计划，`ok` 由 preflight 决定 |
| POST | `/dsh-config-sync/apply` | 应用已保存计划，请求体 `{ planId }` |
| POST | `/dsh-config-sync/verify` | 校验 journal，请求体 `{ journalId }` |
| POST | `/dsh-config-sync/rollback` | 回滚 journal，请求体 `{ journalId, force? }` |

- 路由鉴权：除 `auth: 'required'` 外，Handler 检查本机同源/`Sec-Fetch-Site`/Host（Origin 与 Host 比较忽略主机名大小写）、`peer.principal.kind === 'owner'`、`peer.signal.aborted`；缺少或非 owner peer、目标已中止或跨源请求统一返回 403。无 `Origin` 的本机请求和 `app:` 同源请求按 `originAllowed()` 规则处理。
- HTTP 错误语义：`HttpError` 把非法 JSON、非对象 body、缺少/非法 `planId`/`journalId` 映射为 400；body 超过上限映射为 413；不支持的方法（包括 `constructor`/`__proto__`/`toString` 等原型链名称）返回 405；无 owner 鉴权或跨源返回 403；其他异常返回 500 JSON。
- 配置保存：`/dsh-config-sync/settings` 通过 `ctx.fiber.entry` 与 `ctx.get('configEditor').edit()` 合并写入配置；缺失 `configEditor` 或 editor 拒绝时返回错误。不会直接改写活动 profile 的 `cordis.patch.yml`。
- Host 不声称支持不存在的退出钩子；apply 不检测 DSH 是否运行，不自动退出/重启进程。

## 6. UI 契约

- `packages/ui/build.mjs` 从根 `package.json` 读取包名作为模块 id，要求 `dsh.client.platform === 'web'` 且 `exports['./client']` 位于插件包内，然后用 esbuild 输出 CJS 到 `dist/client.js`，外层包装为 `window.__ModuleLoader__.load({ id, factory: (require) => ... })`。
- Client 模块只从浏览器模块表 `require('react')` 获取 React；导出 `inject = ['slots']` 与 `apply(ctx)`。
- 注册方式：`ctx.slots.inject('main', () => ctx.slots.inject('sidebar.panellist', () => ...))`，成对注册 `main`（key `dsh-config-sync`）与 `sidebar.panellist`（id `dsh-config-sync`，order 36），清理函数同时释放两者。
- locale：使用 `ctx.locale.getSnapshot()` 的 `active` 字段，并订阅 `ctx.locale.subscribe()` 的变化；无法读取时按 `document.documentElement.lang`/`navigator.language` 兜底。页面内嵌中英文案，未向宿主注册字典命名空间。
- 样式只用 `--dsw-alias-*` 主题 token（不引用未在运行 token 列表中的 `label-primary-foreground`）；包含 `aria-live` 通知/错误、`aria-pressed` 标签、表格 `scope`、设置项 label 关联与 busy 禁用。
- 页面数据全部来自 `/dsh-config-sync/*` API，前端不自行计算路径映射或计划；`logic.ts` 负责 locale 字段解析与计划阻塞判定（`envelope.ok === false`、blockers、conflict、blocked、delete）。
- 页面功能：总览（状态、抓取、生成计划、最近应用结果）、计划（摘要、阻塞/告警、文件级预览、阻塞时禁用执行、成功后清除已消费计划）、根映射（只读表格）、历史（journal 列表、verify、回滚内联二次确认、force 风险选项、校验报告）、设置（输入并保存路径配置）。

## 7. 不变量与能力边界

- 变更操作必须先计划后执行；`apply` 只接受与当前快照一致且通过结构校验的已保存计划。
- 写入失败不能报告成功；只有目标校验、状态写入和 journal 提交都成功才返回 `ok: true`。
- 回滚默认拒绝覆盖外部修改；强制回滚需显式 `force`。
- 不生成删除计划；不删除清单之外的未受管文件。
- 当前实现不包含：会话/附件同步、工作区文件或登记表同步、数据库/可执行运行时同步、Git/WebDAV 云端传输、DSH 退出/重启控制、逐文件冲突合并、完整健康检查页、快照时间线 diff、根映射/插件设置来源 UI 管理。
- 测试与边界说明见 [测试说明](TESTING.md)。
