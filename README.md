# dsh-config-sync

DeepSeek Harness 配置与插件迁移插件。项目使用一套 TypeScript + Node ESM 内核覆盖 Windows、macOS、Linux，提供可读快照、路径根映射、服务端计划、事务化应用、插件依赖安装、自检和回滚。

## 交付内容

仓库包含四个工作区包：

- `packages/core`（`@dsh-config-sync/core`）：路径校验与根映射、白名单扫描、可读目录快照、计划生成与校验、事务 apply、verify、rollback、锁与本地状态。
- `packages/cli`（`@dsh-config-sync/cli`）：独立命令行入口 `dsh-config-sync`，不依赖 DSH 运行。
- `packages/dsh-plugin`（`@dsh-config-sync/dsh-plugin`）：DSH 本地 bundle，包含 Host 入口、`cordis.patch.yml`、locale、图标、详情文档及构建产物。
- `packages/ui`（`@dsh-config-sync/ui`）：浏览器侧 React 页面，构建后写入 `packages/dsh-plugin/dist/client.js`。

本地 bundle 的安装由使用方通过 DSH 插件管理完成；仓库提供可构建目录和安装步骤，不包含自动写入 profile 的脚本。

## 环境要求

- 构建、类型检查与测试：Node 24（本机 DSH 自带 `24.22.3`）、pnpm 11（自带 `11.28.5`）。
- 核心与插件运行时：Node >= 22。
- DSH 版本契约：`engines.dsh: ^0.3.0-rc.2`，按当前运行版本 `0.3.0-rc.2` 的 Host/Client 接口编写。

PATH 中没有 `pnpm` 时，可以使用 DSH 自带运行时（路径按本机安装位置调整）：

```powershell
$nodeDir = '<DSH>\resources\runtime\primary-runtime\dependencies\node\bin'
$env:PATH = "$nodeDir;$env:PATH"
node '<DSH>\resources\runtime\primary-runtime\dependencies\pnpm\bin\pnpm.cjs' test
```

## 构建、类型检查与测试

在仓库根目录执行：

```sh
pnpm install
pnpm build
pnpm typecheck
pnpm test
```

对应脚本：

- `pnpm build`：编译 core 与 CLI，用 esbuild 打包 Host bundle 和 UI client bundle。
- `pnpm typecheck`：检查 CLI（连同 core 源类型）、DSH Host 包和 UI 包。
- `pnpm test`：重新编译/打包后运行 9 个 `node --test` 测试文件。

测试结果以命令实际输出为准，覆盖范围见 [测试说明](docs/TESTING.md)。

## CLI 用法

构建后可直接运行：

```sh
node packages/cli/dist/main.js --help
```

命令面：

```text
node packages/cli/dist/main.js status   [--dsh-home DIR] [--profile NAME] [--repo DIR] [--state-dir DIR] [--roots FILE] [--json]
node packages/cli/dist/main.js capture  --repo DIR [--machine-id ID] [--snapshot-id ID] [--profile NAME] [--dsh-home DIR] [--roots FILE] [--json]
node packages/cli/dist/main.js plan     --repo DIR [--profile NAME] [--dsh-home DIR] [--roots FILE] [--state-dir DIR] [--plan-id ID] [--json]
node packages/cli/dist/main.js apply    --repo DIR --plan PLAN_ID --yes [--profile NAME] [--dsh-home DIR] [--roots FILE] [--state-dir DIR] [--json]
node packages/cli/dist/main.js verify   --journal JOURNAL_ID [--roots FILE] [--profile NAME] [--dsh-home DIR] [--state-dir DIR] [--json]
node packages/cli/dist/main.js rollback --journal JOURNAL_ID [--force] [--profile NAME] [--dsh-home DIR] [--state-dir DIR] [--json]
```

默认值：

- `dshHome`：`$DSH_HOME` 或 `~/.dsh`。
- `profile`：`desktop`。
- `profileRoot`：`<dshHome>/profiles/<profile>`。
- `agentsHome`：`$DSH_AGENTS_HOME` 或 `~/.agents`。
- `stateDir`：`<dshHome>/state/dsh-config-sync`（不同步）。
- 默认根：`dshHome`、`profileRoot`、`agentsHome`，CLI 以已确认根使用。

参数规则：

- 支持 `--key value` 和 `--key=value`；`--json`、`--yes`、`--force` 是布尔开关，不接受值。
- 未知命令、未知参数、缺值、非法参数格式会报错并阻止继续执行。

`--roots FILE` 可覆盖或补充根映射，文件格式可以是：

- `{ "roots": [ { "id": "dshHome", "path": "...", "confirmed": true } ] }`；
- 上述根映射对象的数组；
- `{ "rootId": "path" }` 或 `{ "rootId": { "path": "...", "confirmed": true } }` 对象。

未明确提供且无法解析的根不会猜测或折叠。

一次最小流程：

```sh
node packages/cli/dist/main.js capture --repo <快照仓库目录> --dsh-home <源 DSH_HOME> --machine-id <机器标识> --json
node packages/cli/dist/main.js plan --repo <快照仓库目录> --dsh-home <目标 DSH_HOME> --roots <根映射.json> --state-dir <状态目录> --json
node packages/cli/dist/main.js apply --repo <快照仓库目录> --plan <PLAN_ID> --yes --dsh-home <目标 DSH_HOME> --roots <根映射.json> --state-dir <状态目录> --json
```

行为与退出码：

- 快照仓库是本地目录：`manifest.json` 记录根映射与哈希，`snapshots/<snapshotId>/<rootId>/<relativePath>` 直接按原目录结构保存可读的原始配置文件。当前没有内建 Git 或 WebDAV 远端传输，远端同步由外部工具管理该目录。
- `plan` 将计划写入 `stateDir/plans/<planId>.json`；`apply` 必须带 `--yes`，并校验计划 ID、快照 ID、清单、条目 hash/size 与当前本地文件状态。存在冲突、阻塞项、删除项或过期本地状态时拒绝写入。
- journal、备份和本地状态保存在 `stateDir`，不写入快照仓库，也不属于同步范围。
- 写入 Profile 配置后需要重新加载或重启 DSH 才能读取新配置；`apply` 不检测 DSH 运行状态，也不会自动退出或重启 DSH。
- 退出码：
  - `0`：命令成功；
  - `1`：业务或检查失败（如 `plan` 有冲突/阻塞、`apply`/`verify` 返回 `ok: false`、快照不一致）；
  - `2`：参数或格式错误、缺少或无法读取已保存计划；
  - `3`：同步锁冲突（`apply`/`rollback`）；
  - `4`：回滚失败或回滚被拒绝。
- `plan` 即使返回 `ok: false` 也会输出完整计划 JSON；脚本应检查 `ok`、`summary`、`warnings`、`blockers` 并同时参考退出码。
- `--json` 输出 JSON；错误信息写 stderr。

## 本地 bundle 与安装

`packages/dsh-plugin` 是可直接添加的本地 DSH bundle 目录：

- 包名：`@dsh-config-sync/dsh-plugin`。
- 补丁条目：`id: dsh-config-sync`。
- 构建产物：
  - `packages/dsh-plugin/dist/index.js`：Host bundle，esbuild 内联 core 与 yaml；
  - `packages/dsh-plugin/dist/client.js`：Web UI bundle，由 `packages/ui/build.mjs` 生成。
- 资源：`cordis.patch.yml`、`locale/en.json`、`locale/zh.json`、`docs/DETAIL.md`、`docs/DETAIL.zh.md`、`icon.svg`。

安装步骤（二选一）：

方式一：本地目录（改动源码后先在仓库根目录执行 `pnpm install && pnpm build`，重新生成 `dist`；仓库同时提交了已构建的 `dist`，新克隆可直接安装）：

1. 打开 DSH 的插件管理，选择添加本地插件/插件目录，选中绝对目录 `packages/dsh-plugin`（本机为 `D:\项目\github\dsh-config-sync\packages\dsh-plugin`）。
2. 在插件管理中确认出现「配置同步 / Config sync」条目；打开新会话检查侧栏「配置同步」入口与主页面。
3. 在面板「设置」中填写本机快照仓库目录 `repoPath`（可同时设置 `profileName`、`dshHome`、`stateDir`），保存后先抓取并生成计划，检查计划预览后再执行。

方式二：直接粘贴 GitHub 地址（不需要先克隆或本地构建，仓库已包含 `packages/dsh-plugin/dist` 产物）：

```text
https://github.com/yjwffgsfm/dsh-config-sync.git#path:packages/dsh-plugin
```

也可以使用 pnpm 简写 `github:yjwffgsfm/dsh-config-sync#path:packages/dsh-plugin`。`#path:packages/dsh-plugin` 指定安装 monorepo 中声明了 `dsh.bundle` 的 `@dsh-config-sync/dsh-plugin`；仓库根 `dsh-config-sync-workspace` 是 pnpm 工作区根、未声明 `dsh.bundle`，直接填仓库根地址会报「这个包没有声明组合包」。

插件行为说明：

- Host 路由全部为 `/dsh-config-sync/*` 的 exact 路由，声明 `auth: 'required'`，并额外校验本机同源、`peer.principal.kind === 'owner'` 与连接未中止。
- 设置保存通过 `configEditor.edit()` 写回插件配置，不直接重写活动 profile 的 `cordis.patch.yml`；保存可能触发插件重新加载。
- 设置页的 `autoOverwrite` 开关开启后，目标机已有但内容不同的文件按 `update` 计划并先备份，不再作为冲突阻塞；关闭时冲突保留并阻止 apply。
- 抓取警告保存在快照 `manifest.json` 的 `warnings` 中，并在总览的「最近抓取警告」列表里展示（代码、目标和原因）。
- UI 包含总览、计划、根映射、历史、设置五个标签：总览可抓取/生成计划，计划页展示摘要与文件级预览，历史页可校验/回滚事务，根映射页只读展示，设置页保存插件路径配置。
- 自动化测试覆盖核心、CLI、Host 路由模拟和 Client bundle 注册结构；真实 profile 安装、浏览器页面渲染、双机与跨平台实机运行属于安装后的使用方验收范围。

## 同步范围与安全策略

默认策略 `DEFAULT_SYNC_POLICY`：

- 默认模式为 `config-and-plugins`；`full-migration` 在计划阶段产生 `UNSUPPORTED_MODE` 阻塞项。
- 配置组：`profile`、`prompt`、`skills`、`presets`、`memory`、`plugin-settings`、`plugin-data`、`local-plugins`。
- 默认来源：
  - `profile`：`profileRoot` 下 `package.json`、`pnpm-lock.yaml`、`cordis.yml`、`cordis.patch.yml`、`pnpm-workspace.yaml`；
  - `prompt`：`dshHome/AGENTS.md`、`dshHome/prompt-inject.md`、`agentsHome/AGENTS.md`；
  - `skills`：`dshHome/skills/**`、`agentsHome/skills/**`；
  - `presets`：`dshHome/.agent-presets/**`；
  - `memory`：`dshHome/soul-md/**`；
  - `plugin-settings`：`.dsh-market/state.json`、`storages/mcp_connector.json`、`dsh-windows-mcp.versions.json` 等显式白名单；
  - `plugin-data`：自动扫描 `dshHome` 一级插件数据目录，排除 `profiles`、`sessions`、`attachments`、`backups`、`storages`、`dsh-market`、`cache`、`logs` 等运行时目录；
  - `local-plugins`：读取 Profile `package.json` 中 `link:` 依赖，把对应源码目录收进快照的 `local-plugin-sources/<依赖名>`，并把依赖值改写成可移植的 `link:../../local-plugin-sources/<依赖名>`。
- 默认不处理会话、附件、工作区文件和工作区登记表 `storages/workspace.json`；SQLite/数据库、可执行文件、缓存和凭据命名的文件按 denylist 跳过。
- 路径与内容保护：
  - 相对路径统一为 POSIX 风格，拒绝绝对路径、盘符、UNC、`.`/`..`、空段、非法跨平台字符、Windows 保留设备名和末尾点/空格；
  - 根未映射、未确认或解析失败时产生告警/阻塞，不折叠为其他根下的同名路径；
  - 跳过 symlink，并在预检、写入、校验、回滚时检查目标父目录的 realpath 不会逃出映射根；
  - 默认不设单文件大小上限；需要时可在策略里配置 `maxFileBytes`；
  - 路径黑名单覆盖 `.git`、`node_modules`、`sessions`、`attachments`、`local-plugins`、`workspaces`、`cache`、`logs`、`electron`、`browser-profile(s)` 等目录段，以及 `.env*`、`.credentials.yaml`、`.npmrc`/`.pypirc`/`.netrc`、`*credentials*.json`、token/secret/password 配置文件、`relay*.json`、`workspace(-registry).json`、SSH 私钥名、`*.db`/`*.sqlite*`、`*.pem`/`*.key`/`*.pfx`/`*.p12`；
  - 迁移模式关闭内容级凭据启发式扫描以保留插件配置；路径级脱敏黑名单仍然生效（`.env*`、`.credentials.yaml`、`*credentials*.json`、`*.db` 等仍跳过）。

清单与事务不变量：

- 清单只保存 `rootId + relativePath`，不保存本机绝对路径。
- 计划先于执行；无明确 `--yes`（CLI）或确认按钮操作（UI）不执行 apply。
- apply 使用独占锁、journal、备份、同目录临时文件 + `fsync` + `rename`，完成后校验 hash 与 JSON/YAML 语法，再写本地状态并提交 journal；任一步失败按 journal 回滚。
- 回滚默认拒绝覆盖 apply 之后被外部修改的目标，`--force` 才会覆盖；回滚过程可重试且不会删除清单之外的未受管文件。
- 不生成删除计划；清单中消失但本机仍受管的文件只产生 `ORPHANED_MANAGED_FILE` 警告。
- `config-and-plugins` 模式成功写入 Profile 依赖/本地插件后，Host 与 CLI 会调用 DSH 自带运行时执行 `pnpm install --no-frozen-lockfile`；结果记录在 apply 返回的 `install` 字段。

## 已知限制

- 不包含会话、附件、工作区文件/登记表、数据库和可执行运行时；插件依赖安装需要可访问 npm/registry 或 git 依赖来源。
- 没有内建 Git/WebDAV/云同步传输，也没有远端历史合并；快照仓库由外部管理。
- 没有 DSH 运行态检测、自动退出、重启或热加载控制；写入 profile 配置并安装插件后由使用方重新加载/重启。
- 没有删除计划、逐文件冲突合并或自动覆盖策略；冲突需要人工处理后重新生成计划。
- UI 不包含完整健康检查页、快照时间线 diff、根映射编辑和插件设置来源管理。
- 根映射解析、凭据正则、锁陈旧接管属于尽力保护：父目录 realpath 检查与 rename 之间存在 TOCTOU 窗口；锁只协调同一插件实例，不控制其他进程改写目标文件。
- 自动化测试不在真实 profile 安装插件，不启动浏览器验证 React 渲染，不覆盖双机同步、macOS/Linux 实机运行；创建 symlink 受限的环境会跳过对应用例。
- 同步结果依赖 DSH 自身对 YAML/配置格式和 Profile 版本的兼容；跨 DSH 大版本迁移不在支持范围。

## 文档

- [架构说明](docs/ARCHITECTURE.md)：模块划分、数据流、事务不变量、Host/Client 集成契约。
- [测试说明](docs/TESTING.md)：测试命令、覆盖内容、环境依赖与边界。
