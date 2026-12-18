# 测试说明

## 命令

```sh
pnpm install
pnpm build
pnpm typecheck
pnpm test
```

- `pnpm test` 先编译 core/CLI，打包 Host 与 UI bundle，再运行 10 个 `node --test` 文件。
- 测试只使用临时目录夹具，不修改用户真实 DSH profile。
- PATH 没有 pnpm 时，将 DSH 的 `resources/runtime/primary-runtime/dependencies/node/bin` 加入 PATH，并用其 `pnpm/bin/pnpm.cjs` 执行。

## 覆盖内容

| 测试文件 | 覆盖 |
|---|---|
| `packages/core/test/path-mapper.test.ts` | 相对路径规范化与拒绝规则；多根/非 ASCII/空格根；未映射与未确认根 |
| `packages/core/test/manifest.test.ts` | FileEntry 身份；确定性排序与 rootsUsed；序列化往返；重复目标与畸形字段 |
| `packages/core/test/planner.test.ts` | create/update/unchanged/conflict/blocked；overwrite；selectPlan 子集；探测失败阻塞 |
| `packages/core/test/scan.test.ts` | 白名单与 denylist；插件数据/设置/本地插件；link 包名不匹配拒绝；根映射与 symlink 逃逸；凭据跳过；文件大小限制 |
| `packages/core/test/apply.test.ts` | apply → verify → rollback；校验失败自动回滚；过期/篡改计划拒绝；锁与死锁恢复；外部修改后回滚拒绝与 force；崩溃恢复与重试；journal 越界路径与根不匹配拒绝；symlink 逃逸拒绝；版本化快照与旧布局拒绝；历史/备份自动清理 |
| `packages/core/test/git-sync.test.ts` | 本地 bare 远端 push/pull 与快进；保留 CRLF 字节；历史关系分类；拉取阻断不改本地；显式替换保留备份引用且远端不动；先拉再推；force push；嵌套仓库拒绝；HTTPS 内嵌凭据拒绝 |
| `packages/cli/test/cli.test.ts` | capture → plan → 无 --yes 拒绝 → 锁冲突 → apply → status → verify → rollback；非法参数退出码；冲突计划非零退出 |
| `test/host.test.ts` | 15 条路由注册；Git 分叉结构化错误与替换路由集成；Origin/owner Peer；方法 405；400/413 参数错误；configEditor 保存与错误；路径展开；capture/plan 冲突阻断；依赖安装；bundle manifest |
| `packages/ui/test/logic.test.ts` | LocaleSnapshot active；中英文标签；问题消息本地化；计划阻塞判定；恢复动作与组的双语映射 |
| `packages/ui/test/client.test.ts` | bundle 以包名注册；仅 require react；slots 注册/清理；侧栏标签函数；动作列对齐、组列单行与拉取阻断替换提示 |

## 自动化边界

覆盖核心纯函数、临时目录事务集成、CLI 子进程、Host 路由模拟与 UI bundle 注册。以下需安装后实机验收：真实 DSH profile 中重载新 Host bundle 后的完整联调、双机根映射与冲突处理、macOS/Linux 实机 rename/权限/symlink、真实 GitHub 远端鉴权、高并发外部进程改写。真实浏览器渲染交互与真实 profile 的当前安装/激活状态见下节验收记录。

已知边界：Node 无跨平台 `openat` 目录句柄，POSIX 使用 `O_NOFOLLOW`、apply 使用不缓存 realpath 与临时/落位 inode 复核，最后一次检查与系统调用之间的操作系统级微窗口仍需原生扩展才能彻底关闭；目录 fsync 在部分平台/文件系统尽力而为；历史清理保留最近 50 条已结束事务且不自动删除活跃/损坏记录；Git/WebDAV 之外的云同步、删除计划、会话/工作区/数据库同步不在当前范围。

## 真实浏览器与真实 Profile 验收

- Edge 无头渲染验收：用真实 React 18 UMD 加载构建后的 `dist/client.js`，模拟 `/dsh-config-sync/*` 响应，校验四标签初始渲染、无历史标签、无 `/journals`/`/verify`/`/rollback` 请求、范围展示、计划预览冲突禁用、强制推送确认、设置表单值，并收集页面异常与 console error（全部通过，产生 `dsh-ui-browser.png` 截图）。
- 真实 profile 验收：`desktop` profile 的 `node_modules/@yjwffgsfm/dsh-config-sync` 指向安装的插件目录；`cordis.patch.yml` 中 `dsh-config-sync` 条目 `disabled: false`；运行中 DSH 插件列表显示 `include:dsh-config-sync` 为 `enabled: true, fiberPhase: active`。Host 在运行中进程里的新 bundle 需要下次插件重载或重启 DSH 后加载。

## 常见问题

- 若 pnpm 提示忽略 esbuild 构建脚本，执行 `pnpm approve-builds` 允许 esbuild 后重装再构建。
- `plan` 有 blockers/conflicts 时仍保存计划并返回 `ok:false`、退出码 `1`。
- CLI 退出码：参数/计划格式 2，锁冲突 3，回滚失败 4。
- 回滚默认拒绝覆盖外部修改；确认风险后再用 `--force`。
