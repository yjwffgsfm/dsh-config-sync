# 测试说明

## 命令

在仓库根目录执行：

```sh
pnpm install
pnpm build
pnpm typecheck
pnpm test
```

- `pnpm test` 会先编译 core/cli，再打包 Host bundle 与 UI bundle，随后运行 9 个 `node --test` 测试文件。
- 测试结果以命令实际输出为准；测试会使用临时目录夹具，不修改用户 DSH profile。
- 使用 DSH 自带运行时且 `pnpm` 不在 PATH 时，可把 DSH 的 `resources/runtime/primary-runtime/dependencies/node/bin` 加入 PATH，再用其 `pnpm/bin/pnpm.cjs` 执行命令。

## 测试文件与覆盖内容

| 测试文件 | 覆盖内容 |
|---|---|
| `packages/core/test/path-mapper.test.ts` | 相对路径规范化；绝对路径/盘符/UNC/`..`/非法字符/保留名拒绝；带空格与非 ASCII 根；未映射/未确认根；根外路径不折叠 |
| `packages/core/test/manifest.test.ts` | `FileEntry` 身份；确定性排序与 `rootsUsed`；清单序列化/解析往返；重复目标拒绝；字段校验 |
| `packages/core/test/planner.test.ts` | create/update/unchanged/conflict/blocked 分类；未受管本地文件冲突；非 `config-only` 阻塞；探针错误阻塞；孤儿受管文件告警 |
| `packages/core/test/scan.test.ts` | 白名单抓取与 denylist/忽略目录；optional 来源映射失败告警；父目录 symlink 逃逸拒绝；疑似凭据与凭据文件跳过；单文件 symlink 跳过 |
| `packages/core/test/apply.test.ts` | 写入与 verify/rollback；写入后校验失败自动回滚；计划过期、篡改与被改摘要拒绝；并发锁与存活锁保护；外部修改后 rollback 默认拒绝/force 覆盖；回滚重试与崩溃恢复；symlink 父目录逃逸拒绝；journal 记录完整性校验 |
| `packages/cli/test/cli.test.ts` | 端到端 capture → plan → 拒绝无 `--yes` 的 apply → apply → status → verify → rollback；非法参数退出码；有冲突的 plan 非零退出 |
| `packages/dsh-plugin/test/host.test.ts` | Host 路由注册；Origin/owner Peer 鉴权；原型链方法 405；400/413 参数错误；`configEditor` 保存与缺失/拒绝；`~` 路径展开与空白环境变量；`profileName` 越界；capture/plan 冲突阻断；bundle manifest 与资源声明；独立复制 `dist/index.js` 加载 |
| `packages/ui/test/logic.test.ts` | LocaleSnapshot 字段读取（含 `active`）；中文/英文标签映射；计划阻塞判定（envelope 失败、blockers、conflict、blocked、delete） |
| `packages/ui/test/client.test.ts` | Client bundle 以插件包名注册，暴露 `inject: ['slots']` 与 `apply`，仅 `require('react')`，成对注册 `main` 与 `sidebar.panellist` 并同时清理 |

环境注意：创建 symlink 需要平台权限；`scan.test.ts` 中依赖创建文件 symlink 的用例在不具备权限的主机上会标记为 skipped，其他目录/父路径逃逸与普通文件保护用例仍可运行。

## 自动化测试覆盖边界

自动化测试覆盖核心纯函数、临时目录事务集成、CLI 子进程、Host 路由/鉴权模拟与 Client bundle 注册结构，不代替以下实机验收：

- 在具体用户 DSH profile 中通过插件管理安装 bundle、插件条目激活、详情页与图标渲染。
- 真实浏览器中打开「配置同步」页面、React 渲染、明暗主题、键盘焦点与真实 Cookie/鉴权请求。
- 两台机器之间的快照目录传递、真实根映射、冲突处理与凭据跳过。
- macOS / Linux 实机上的锁、rename、权限与 symlink 行为；跨平台纯函数测试不等同于实机测试。
- Git/WebDAV 远端传输、删除计划、会话/工作区/本地源码插件同步；这些功能不在当前产品范围内。
- 高文件数/大配置性能、锁定后外部程序并发修改、Profile 热加载/重载与卸载流程。

## 常见问题

- 如果 pnpm 提示 `[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: esbuild`，运行 `pnpm approve-builds` 允许 esbuild 后重新安装/构建；esbuild 产物必须实际可用才能执行构建与测试。
- 若根映射文件中的自定义根未标记 `confirmed: true`，相关文件会进入 `blocked`；应修正根映射，不要通过折叠到其他根或改写默认路径绕过。
- `plan` 在有 blockers/conflicts 时返回 `ok: false` 和退出码 `1`；脚本应同时检查 JSON 的 `ok`、`summary`、`warnings`、`blockers` 与退出码。
- `apply` 需要 `--yes` 并引用已保存的 `planId`；额外返回 `errorCode: 'LOCKED'` 时 CLI 退出码为 `3`，`errorCode: 'ROLLBACK_FAILED'` 时为 `4`。
- 回滚默认拒绝覆盖 apply 后被外部修改的文件；确认风险后再使用 `--force`。
