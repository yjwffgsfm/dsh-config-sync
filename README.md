# dsh-config-sync

DeepSeek Harness 配置与插件迁移插件：抓取可读快照、生成并审阅计划、事务化应用、校验、Git 同步与回滚。仓库根目录就是可安装的 DSH bundle `@dsh-config-sync/dsh-plugin`。

## 目录

- 根目录 `src` / `test` / `dist` / `cordis.patch.yml` / `locale`：Host 插件入口、路由与设置保存、测试、构建产物、bundle 声明和语言资源。
- `packages/core`：路径解析与根映射、扫描、清单、计划、事务 apply、verify、rollback、锁、状态、快照仓库、Git 同步与依赖安装。
- `packages/cli`：独立命令行 `dsh-config-sync`，不依赖 DSH 运行。
- `packages/ui`：浏览器 React 面板，构建后输出 `dist/client.js`。

## 构建与测试

Node >= 22，DSH `^0.3.0-rc.2`。在仓库根目录执行：

```sh
pnpm install
pnpm build
pnpm typecheck
pnpm test
```

`pnpm test` 重新编译 core/CLI、打包 Host/UI，再运行 10 个 `node --test` 文件。PATH 没有 pnpm 时可使用 DSH 自带 Node 运行 `resources/runtime/primary-runtime/dependencies/pnpm/bin/pnpm.cjs`。测试覆盖与边界见 [测试说明](docs/TESTING.md)。

## CLI

```text
dsh-config-sync status   [--dsh-home DIR] [--profile NAME] [--repo DIR] [--roots FILE] [--state-dir DIR] [--json]
dsh-config-sync capture  --repo DIR [--snapshot-id ID] [--machine-id ID] [--profile NAME] [--dsh-home DIR] [--roots FILE] [--state-dir DIR] [--json]
dsh-config-sync plan     --repo DIR [--plan-id ID] [--overwrite] [--profile NAME] [--dsh-home DIR] [--roots FILE] [--state-dir DIR] [--json]
dsh-config-sync apply    --repo DIR --plan PLAN_ID --yes [--skip-install] [--profile NAME] [--dsh-home DIR] [--roots FILE] [--state-dir DIR] [--json]
dsh-config-sync verify   --journal JOURNAL_ID [--roots FILE] [--profile NAME] [--dsh-home DIR] [--state-dir DIR] [--json]
dsh-config-sync rollback --journal JOURNAL_ID [--force] [--roots FILE] [--profile NAME] [--dsh-home DIR] [--state-dir DIR] [--json]
```

默认值：`dshHome = $DSH_HOME || ~/.dsh`，`profile = desktop`，`stateDir = <dshHome>/state/dsh-config-sync`，根为 `dshHome`、`profileRoot`、`agentsHome`。`--roots FILE` 支持 `{ roots: [...] }`、根数组、`{ rootId: path }` 或 `{ rootId: { path, confirmed } }`。

- `capture` 扫描后直接写快照；`plan` 保存计划到 `stateDir/plans/<planId>.json`，有冲突/阻塞时返回 `ok:false` 和退出码 `1`。
- `apply` 必须带 `--yes` 并引用已保存的 `planId`；校验快照、清单、条目哈希/大小与目标当前状态。写入 Profile 依赖或本地插件条目后调用 DSH 自带 Node/pnpm 安装依赖，可用 `--skip-install` 跳过。
- `verify` / `rollback` 按 journal 校验与回滚；回滚默认拒绝覆盖 apply 后被外部修改的文件，`--force` 才覆盖。省略 `--roots` 时按 journal 记录的根路径校验。
- 退出码：`0` 成功；`1` 业务/检查失败；`2` 参数或已存计划格式错误；`3` 同步锁冲突；`4` 回滚失败或被拒绝。
- `--json` 输出 JSON，错误写 stderr。

## 快照仓库与本地状态

快照仓库是本地目录，也可由内建 Git 操作同步到远端：

```text
repo/
  manifest.json
  generations/<generation>/<encodeURIComponent(rootId)>/<relativePath>
```

`manifest.json` 记录清单、`generation`、根 id 与 SHA-256，数据文件按完整一代保存为可读文件。`writeSnapshot()` 先全量校验 blob，再在全新 `generations/<generation>/` 中并发写文件并逐个 `fsync`，对目录 fsync 后最后原子发布指向新代的 `manifest.json`；旧代文件与清单不受写入中断影响。发布后保留当前代与上一代，清理更早代与旧布局目录。旧布局 `snapshots/<id>/`、`blobs/` 兼容读取已移除：读取旧仓库会提示重新 capture，下一次 capture 会发布新代并清理遗留根目录。

`stateDir` 默认位于 `<dshHome>/state/dsh-config-sync`，不参与同步：

```text
state.json                   appliedSnapshotId 与已应用文件基线
plans/<planId>.json          已保存计划
journals/<journalId>.json    事务日志
backups/<journalId>/         被覆盖文件备份、state.before.json
sync.lock/owner.json         独占锁与持有者
```

## UI 与插件安装

仓库根目录即 DSH bundle：`package.json` 声明 `dsh.bundle.patch: ./cordis.patch.yml`、`dsh.client.platform: web`、`exports['./client']: ./dist/client.js`。在 DSH 插件管理粘贴 `https://github.com/yjwffgsfm/dsh-config-sync` 或选择本地仓库根目录安装；随后在面板设置中填写快照仓库目录 `repoPath`。

- 面板含「快照」「同步」「历史」「恢复」「设置」五个标签。快照页选择同步范围并抓取；同步页查看 Git 状态并推送/拉取/先拉取再推送/强制推送；历史页列出事务、执行校验与回滚（含强制覆盖勾选确认）；恢复页生成并审阅计划、勾选文件后执行；设置页保存本机路径、自动覆盖与 GitHub 配置。
- 强制推送需在确认弹窗中再次确认。刷新或重新加载后，插件/数据勾选恢复为当前扫描结果，不保留过期白名单。
- `/dsh-config-sync/settings` 通过 `configEditor.edit()` 合并保存配置；不会直接改写活动 profile 的 `cordis.patch.yml`。保存后插件可能重新加载。
- 事务与回滚在面板「历史」页或 CLI/Host 路由 `/journals`、`/verify`、`/rollback` 使用；面板同时展示上次 apply 结果、校验清单与安装结果。
- `config-and-plugins` 模式下，选中了 `profile` 或 `local-plugins` 的非阻塞条目（包括 `unchanged`）时，apply 后都会运行依赖安装，因此安装失败后可重新生成并执行计划重试。安装失败不影响已写文件的事务结果，错误会单独返回。

## 同步范围与安全策略

默认模式 `config-and-plugins`，支持 `config-only`；`full-migration` 在扫描/计划中标记不支持并阻止 apply。

- 来源：Profile 的 `package.json`、`pnpm-lock.yaml`、`cordis.yml`、`cordis.patch.yml`、`pnpm-workspace.yaml`；`dshHome`/`agentsHome` 的 `AGENTS.md`、`dshHome/prompt-inject.md`；`skills/**`、`.agent-presets/**`、`soul-md/**`；显式 plugin-settings 文件；`dshHome` 一级插件数据目录和 `dshHome`/`storages/` 下常见配置文件；Profile 的 `link:` 本地插件源码。
- 本地插件：`link:` 目标必须是真实目录且其 `package.json.name` 与依赖名一致；快照内保存为 `local-plugin-sources/<name>`，依赖改写成 `link:../../local-plugin-sources/<name>`。
- 跳过：`.git`、`node_modules`、`sessions`、`attachments`、`local-plugins`、`workspaces`、`cache`、`logs`、`.ssh`、`.aws`、`.gnupg`、`.kube`、`.docker`、`.azure`、`.config`、`secrets`、`credentials` 等目录段；`.env*`、凭据配置文件、私钥/证书、数据库文件等。符号链接不跟随。
- 相对路径拒绝绝对路径、盘符、UNC、`.`/`..`、空段、非法字符、Windows 保留名和末尾点/空格；根未映射/未确认时阻塞。
- 扫描、apply、verify、rollback 校验父目录 realpath 不逃出根；apply 的文件读取/临时写入/rename 前后、rollback 的写入/删除前后均重新校验，apply 还核对临时文件与落位目标的 dev/ino，placement 不一致会触发回滚。POSIX 平台读取使用 `O_NOFOLLOW`；Windows 等不提供该标志的平台保持 lstat + fstat/落位复核。Node 无跨平台 `openat` 目录句柄，若其他本机进程在最后一次检查与系统调用之间精确替换父目录，仍存在操作系统级微窗口（已收窄并在事后复核）；锁只协调插件实例。
- 内容级凭据启发式扫描默认关闭（迁移需要保留插件配置）；可通过 `scanContentForSecrets` 开启，覆盖 JSON/JSONC/YAML/TOML/INI/conf/CFG/XML/properties 中的常见敏感键与长字面量，路径级凭据黑名单始终生效。
- Host 路由全部为 `/dsh-config-sync/*` exact 路由并声明 `auth:'required'`，额外校验 owner peer、连接未中止、`Origin`/`Sec-Fetch-Site` 同源。capture 与 Git 写操作使用与 apply/rollback 相同的目录锁。
- Git 仅接受 `owner/repo`、HTTPS/SSH/file/git@ 地址，HTTPS 地址拒绝内嵌账号密码；`repoPath` 不能位于另一个 Git 工作树内；SSH 密钥路径经 shell 单引号转义；`.gitattributes` 与 `.git/info/attributes` 写入 `* -text`，提交/拉取时禁用换行转换。
- journal 读取校验字段类型；rollback 拒绝越出记录根目录的 `targetPath`、`tempFile` 与 `createdDirs`、越出 journal 备份目录的 `backupFile`/`previousStateFile`，带 `--roots` 时还要求根与配置一致。

## 事务与性能要点

- `scanConfig`、`planApply`、`verifyPlanFiles`、`verifyJournalFiles`、`writeSnapshot`、apply 的预检与临时文件准备、rollback 预检均使用有界并发（`IO_CONCURRENCY`）。
- 路径安全检查按根和父目录缓存 realpath；`rootPath` 解析与根列表查找不再线性重复。
- apply 先在并发预检中读取并校验所有 blob，再创建目录、备份、写临时文件并 `fsync`，随后只写一次 committing journal、顺序 rename、统一 verify、写状态、写一次 committed journal。失败时按 journal 逆序回滚并恢复上一份状态。
- `writeSnapshot` 在新代目录中逐个 `fsync` 数据文件，清单最后原子发布；崩溃发生在发布前时旧清单仍指向完整旧代，新代残留由下一次 capture 清理；数据文件读取时仍做 SHA-256 校验。
- apply/rollback 完成后自动清理历史：保留最近 50 条已结束事务，删除更早 journal 及其备份目录，并清理无对应 journal 的孤儿备份；未结束/损坏 journal 不自动删除。
- 当前基准（本机 802 个小文件）：扫描、规划、写快照、apply 全流程约从 4.8 秒降到 0.85 秒（约 5.6 倍；加入逐文件 fsync、整代发布与 TOCTOU 复核后比上一轮略慢）；4000 条 journal 的历史列表从约 0.94～1.0 秒降到约 8 毫秒（约 117～128 倍），因为不再全量串行读取后截断。磁盘小文件 IO、fsync 与 Git 子进程是整体流程的主要下限。

## 已知限制

- 不同步会话、附件、工作区文件/登记表、数据库、可执行运行时；不生成删除计划；`full-migration` 不支持。
- 快照仓库按整代目录切换，但目录 fsync 在部分平台/文件系统上为尽力而为（错误被吞掉）；在完全不支持目录同步的介质上仍有电源故障风险。
- 历史清理保留上限为 50 条已结束事务；活跃/损坏 journal 及其备份不自动删除。
- 面板历史页展示最近 30 条 journal（`/journals` 上限）；更早保留记录通过 CLI/API 获取。
- 不包含 WebDAV/云同步；Git 同步依赖本机 `git` 与可访问远端。
- 验收时使用 Edge 无头真实浏览器完成渲染/交互检查，并在本机真实 profile 核对了 junction、bundle 条目与 fiber active；`pnpm test` 本身不启动浏览器，不覆盖双机与 macOS/Linux 实机。

更多实现细节见 [架构说明](docs/ARCHITECTURE.md)。
