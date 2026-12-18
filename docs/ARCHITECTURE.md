# 架构说明

## 1. 包结构

```text
package.json + cordis.patch.yml      DSH bundle @yjwffgsfm/dsh-config-sync
src/index.ts                         ConfigSyncService、鉴权路由、设置保存
packages/core/src/
  types.ts ids.ts version.ts         数据模型与稳定 ID
  path-mapper.ts fs-safety.ts        相对路径规范化、根映射、realpath 边界与目录缓存
  policy.ts secret.ts                同步白名单、排除规则、内容凭据启发式
  hash.ts async.ts                   哈希/原子写/有界并发
  manifest.ts planner.ts             清单与计划校验、并发本地探测
  scan.ts repo.ts                    并发扫描、可读快照仓库读写
  state.ts lock.ts                   journal/状态/计划读写、目录锁
  apply.ts verify.ts rollback.ts     批量事务 apply、单次读盘校验、预检并行回滚
  git-sync.ts install.ts             Git 快照同步、Profile 依赖安装
packages/cli/src/main.ts             dsh-config-sync CLI
packages/ui/src/                     React 面板与中英文辅助
dist/                                已构建 Host 与浏览器 bundle
```

构建链：`tsc` 编译 core 与 CLI，`build.mjs` 用 esbuild 打包 Host（内联 core 与 yaml），`packages/ui/build.mjs` 输出带 `window.__ModuleLoader__.load` 包装的 `dist/client.js`。测试为 10 个 `node --test` 文件。

## 2. 数据模型

- `SyncManifest`：`schemaVersion:1`、`engineVersion`、`sourceMachineId`、`snapshotId`、`createdAt`、`mode`、`rootsUsed`、`groups[groupId].files[]`、可选 `warnings`/`workspaces`。
- `FileEntry`：`id = group|rootId|relativePath`、`group`、`rootId`、规范 POSIX 相对路径、SHA-256、字节数。
- `SyncPlan`：`planId`、`manifestSnapshotId`、`direction:'apply'`、`entries[]`（`create|update|unchanged|delete|conflict|blocked`）、重算校验的 `summary`、`warnings`、`blockers`。
- 本地状态 `LocalSyncState` 记录 `appliedSnapshotId` 与按 `rootId|relativePath` 索引的上次应用哈希。

## 3. 快照仓库

```text
repo/
  manifest.json
  generations/<generation>/<encodeURIComponent(rootId)>/<relativePath>
```

`scanConfig()` 按来源收集候选文件，按 `rootId|relativePath` 去重，然后有界并发读取/哈希/生成 blobs 与清单。`writeSnapshot()` 先校验全部待写 blob，再在全新 `generations/<generation>/` 中并发写文件并逐个 `fsync`，同步目录（平台不支持时为尽力而为），最后原子发布带 `generation` 的 `manifest.json`。旧代在发布前保持完整；发布后保留当前代与上一代，清理更早代、旧布局 `snapshots/`、`blobs/`，并清理旧清单直接根目录。`readSnapshot()` 只接受带合法 `generation` 的清单，按代读取并校验 SHA-256、按 hash 缓存已验证 blob；旧布局读取兼容已移除。

## 4. 操作流

### scan / capture

白名单来源 + 自动插件数据发现 + `link:` 本地插件。本地插件目录必须是真实目录且 `package.json.name` 等于依赖键，保存到 `local-plugin-sources/<name>`，依赖改写成 `link:../../local-plugin-sources/<name>`。扫描跳过符号链接、排除目录/文件、超限文件与（显式启用时的）疑似凭据；告警排序写入清单。Host/CLI capture 持有与 apply 相同的 `stateDir/sync.lock`。

### plan

`planApply()` 并发探测每个清单目标并分类：不存在→`create`，哈希相等→`unchanged`，本地哈希等于基线或开启 `overwrite`→`update`，否则 `conflict`；映射/探测失败→`blocked`。本地受管但清单中消失的文件只产生 `ORPHANED_MANAGED_FILE` 警告，不生成删除。`validateSyncPlan()` 校验结构、路径、哈希、摘要重算与唯一性；`preflightPlan()` 再计算阻塞原因。

### apply

1. 获取目录锁；校验清单、计划、快照/模式一致性、无冲突/阻塞/删除；核对计划与清单每个条目的 group/hash/id/size。
2. 并发复核全部目标的当前哈希、父目录 realpath 与 blob 大小/哈希；`unchanged` 只验目标，不读 blob。
3. 生成 journal 记录（目标、前/后哈希、备份路径、随机同目录临时路径、根路径）并先保存 `state.json` 备份。
4. 顺序准备缺失目录；并发准备每个 create/update 的同目录临时文件：update 先复制原文件为备份并校验备份哈希，再写入临时文件（`O_NOFOLLOW` 可用时启用）并 `fsync`/`chmod` 为原权限。写入前与 rename 前重新校验父目录 realpath；rename 后核对目标 `dev/ino` 与临时文件一致且父目录仍在根内。
5. 写入一次 `committing` journal；顺序在 rename 前再次核对目标状态，然后执行 rename。
6. `verifyPlanFiles()` 有界并发一次读盘完成哈希与 JSON/YAML 语法检查；写入新本地状态；写入 `committed` journal；清理超过最近 50 条的已结束事务及其备份、孤儿备份。
7. 成功后 Host/CLI 在选中了 `profile`/`local-plugins` 非阻塞条目（含 unchanged，便于重试安装）且非 `--skip-install` 时调用 `installProfileDependencies()`。CLI 的 `--roots` 覆盖 `profileRoot` 时，安装使用同一覆盖根。

任一步失败：若 journal 已写，按 `rollbackJournalObject()` 逆序恢复 update、删除本次 create、清理临时文件与新建空目录、恢复 apply 前的 `state.json`；否则清理本次临时文件、空目录与备份目录。回滚自身失败返回 `errorCode:'ROLLBACK_FAILED'`。

### verify

- `verifyPlanFiles()`：对非 blocked/conflict/delete 条目校验根映射、父目录 realpath、目标当前 SHA-256 与远端哈希，并复用同一次读取的 Buffer 检查 `.json`/`.yaml`/`.yml` 语法。
- `verifyJournalFiles()`：要求 journal `committed`，校验每条 committed 记录、根映射、父目录 realpath、目标路径与 `afterHash` 及语法；committed journal 中存在未提交记录返回 `RECORD_NOT_COMMITTED`。

### rollback

`rollbackJournal()` 获取同一把锁，读取并校验 journal 字段与路径边界：`targetPath` 必须等于 `rootPath/relativePath`；`tempFile`/`createdDirs` 必须在记录根内；`backupFile`/`previousStateFile` 必须在 `stateDir/backups/<journalId>/` 内；传入 `roots` 时 `rootPath` 必须与已确认配置根一致。预检并发分类记录并读取备份，拒绝覆盖 apply 后被外部修改的目标（`force` 例外）；动作阶段串行执行并在写入/删除前后重新校验父目录与目标。回滚完成后同样触发历史清理。回滚可重试，已 `rolled-back` 直接成功。

## 5. 路径与锁

- `canonicalizeRelativePath()` 拒绝空串、绝对路径、盘符、`.`/`..`、空段、跨平台非法字符、Windows 保留设备名、末尾点/空格；`RootResolver` 缓存根路径并返回 `ROOT_UNMAPPED`/`ROOT_UNCONFIRMED`。
- `PathSafety` 缓存根的 realpath 与已验证父目录 realpath，减少每文件重复 stat；apply 写阶段通过不缓存的边界检查、临时文件/目标 inode 归属核对与 rename 后复核收窄 TOCTOU。`readRegularFile()` 在 POSIX 上使用 `O_NOFOLLOW` 打开并 `fstat` 复核常规文件。Node 无跨平台目录句柄，最后一次检查与系统调用之间的操作系统级微窗口仍需原生 `openat` 才能彻底消除。
- 锁为 `stateDir/sync.lock` 目录 + owner 文件（pid、hostname、token、planId）。本机存活持有者不会被超时抢占，本机已退出进程留下的锁通过 rename 到隔离目录后再清理；远程主机锁不自动抢占；释放同样先 rename 到隔离目录并核对 token。

## 6. Git 同步

- 目标目录必须是独立工作树；位于其他仓库内部会拒绝，避免误提交父仓库。
- `repoPath` 默认分支 main，支持 push、pull（仅快进）、replace-local（显式采用远端快照并以备份引用保留本地原提交）、pull-merge（`ours` 合并保留本地树）、force-push。pull 在快进前区分落后、领先、同源分叉与无共同祖先；分叉阻断返回 `GIT_PULL_BLOCKED` 及本地/远端提交、独有提交数，不改本地仓库。
- 清理继承的 `GIT_*` 环境变量；`GIT_SSH_COMMAND` 中密钥路径用 shell 单引号转义；HTTPS 地址拒绝内嵌凭据。
- push 前确保根 `.gitattributes` 与 `.git/info/attributes` 有 `* -text`，并在 git 调用中禁用换行转换；pull 在强制 `checkout-index` 前要求工作区干净。
- `getGitSyncStatus()` 用 `status --porcelain=v2 --branch` 读取分支与脏状态，再用本地远端引用计算领先/落后及 `relation`（含 `diverged`、`unrelated`）；状态刷新本身不联网。

## 7. Host 与 UI 契约

- Host 入口 `apply(ctx, config)`：`ctx.inject(['webServer'])` 中注册 15 条 `/dsh-config-sync/*` exact 路由，声明 `auth:'required'`，检查同源、`Sec-Fetch-Site`、`peer.principal.kind==='owner'` 与连接中止信号。
- 路由：status、journals、settings(GET/POST)、capture、plan、apply、verify、rollback、git/status、git/push、git/pull、git/pull-push、git/pull-merge、git/force-push、git/replace-local。body 上限默认 64 KiB（apply 1 MiB），非法 JSON/字段 400，超限 413，不支持方法 405（含原型链名称）。`GIT_PULL_BLOCKED` 响应带 `details`；明确替换只提交本地快照仓库，不改本机配置。
- capture 与所有 Git 写路由使用同一 stateDir 目录锁；`/git/pull-push` 在 core 中共享一次提交与 fetch/merge，避免重复 init/commit。
- UI 只 `require('react')`，通过 `ctx.slots.inject('main'/'sidebar.panellist')` 成对注册并清理。当前四标签：快照、同步、恢复、设置；事务校验与回滚由 CLI 或 Host 路由 `/journals`、`/verify`、`/rollback` 提供，面板不展示历史标签页。语言取自 locale snapshot `active`，兜底浏览器语言；所有内容经 React 文本节点渲染。
- UI 关键行为：加载时重置插件/数据选择为当前 scope，避免过期白名单；计划选择使用 Set 计算；仅构造当前标签视图；恢复计划将动作与组映射为本地化显示标签，保留内部值用于徽标样式，动作表头与徽标文字对齐，组列保持单行；强制推送弹确认框，拉取分叉弹远端替换确认框；Git 错误同时显示在全局提示与进度区；上次 apply 结果展示校验与安装输出。

## 8. 能力边界

不同步会话/附件/工作区/数据库/可执行运行时；不生成删除计划；`full-migration` 不支持；快照按代切换，目录 fsync 在部分平台为尽力而为；历史保留最近 50 条已结束事务；不包含 WebDAV/云同步。自动化包含 Edge 无头真实浏览器渲染/交互验证，并核对了真实 profile 的 junction、bundle 条目与 fiber active；不覆盖双机与 macOS/Linux 实机。
