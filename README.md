# 配置同步（@yjwffgsfm/dsh-config-sync）

> 给需要备份、迁移或回滚 DeepSeek Harness 配置的用户：先在快照里审阅，再安全地改到本机或另一台机器。

把当前 Profile 的配置、插件清单、技能、提示词和部分插件数据采集到本地快照仓库，按路径根映射生成计划；确认后才写入，写入后可以校验、回滚，也可以通过 Git 推送和拉取快照。

## 功能

- **快照与审阅**：按路径根采集配置，生成本地快照和可保存的执行计划；有未解决冲突时禁止应用。
- **事务化应用**：写入前备份并记录事务日志，写完逐项校验；失败或回滚时不会静默覆盖 apply 后被外部改过的文件。
- **配置与插件一起迁移**：默认模式 `config-and-plugins`，也支持只同步配置的 `config-only`；写入 Profile 依赖或本地插件后会调用 DSH 自带的 Node/pnpm 安装依赖。
- **Git 同步**：把快照仓库推送到远端、从远端快进拉取，或在分叉时先拉取再推送；拉取遇到历史分叉会明确说明原因，并可选择用远端快照替换本地、把旧提交留在备份引用中；强制推送需要再次确认。
- **独立 CLI**：不启动 DSH 也能 `capture / plan / apply / verify / rollback`，适合恢复和自动化。

## 安装与要求

- DSH `^0.3.0-rc.2`，Node.js `>=22`。
- Git 同步需要本机有可用的 `git`；只用本地快照不需要远端仓库。
- 在 DSH「插件 → 发现」安装 `@yjwffgsfm/dsh-config-sync`，或在「插件 → 添加插件」粘贴仓库地址：

```text
https://github.com/yjwffgsfm/dsh-config-sync
```

安装或更新后，重新打开面板或重启 DSH；在 Settings 页保存配置后插件也可能重新加载。

## 使用

### 面板

打开插件后先到「设置」填写本机快照仓库目录 `repoPath`，然后按“快照 → 恢复 → 校验/回滚”操作：

1. **快照**：选择同步范围，抓取当前配置；成功后快照写入 `repoPath`。
2. **同步**：查看 Git 分支、历史关系与工作区状态，按需推送、拉取或先拉取再推送。普通拉取只做快进；历史分叉时可确认用远端快照替换本地，原提交保存在 `refs/dsh-config-sync/backup/` 下。强制推送会弹二次确认。
3. **恢复**：生成计划，检查阻塞、冲突和文件清单，动作与组按当前界面语言显示，只勾选要应用的变化，确认后执行。应用完成后会显示校验结果与依赖安装结果。
4. **回滚或校验**：面板显示上次应用结果；历史事务的逐项校验和回滚使用独立 CLI。

### 命令行

```sh
dsh-config-sync status
dsh-config-sync capture --repo <快照仓库目录> --json
dsh-config-sync plan --repo <快照仓库目录>
dsh-config-sync apply --repo <快照仓库目录> --plan <计划ID> --yes
dsh-config-sync verify --journal <事务ID>
dsh-config-sync rollback --journal <事务ID>
```

`apply` 必须带 `--yes`，引用已保存的计划，并校验快照、文件哈希/大小和目标当前状态；可用 `--skip-install` 跳过依赖安装。`rollback` 默认拒绝覆盖 apply 后被修改的文件，只有 `--force` 才覆盖。退出码：`0` 成功；`1` 业务或检查失败；`2` 参数或计划格式错误；`3` 同步锁冲突；`4` 回滚失败或被拒绝。

## 配置

在插件面板的「设置」中保存；默认值随 DSH 环境解析。

| 配置 | 默认 | 说明 |
| --- | --- | --- |
| `repoPath` | 空，必填 | 本地快照仓库目录，不能位于另一个 Git 工作树内。 |
| `profileName` | `desktop` | 要同步的 DSH Profile 名称。 |
| `dshHome` | `$DSH_HOME` 或 `~/.dsh` | DSH 数据根目录。 |
| `stateDir` | `<dshHome>/state/dsh-config-sync` | 计划、事务日志、备份和锁的本机目录，不参与同步。 |
| `autoOverwrite` | 关闭 | 是否允许自动覆盖；建议保持关闭并逐次审阅计划。 |
| `remoteUrl` / `branch` | 空 / `main` | 可选 Git 快照仓库地址与分支。 |
| `sshKeyPath` | 空 | 可选 SSH 私钥路径，用于访问私有远端仓库；不要写进快照。 |

同步模式默认 `config-and-plugins`，支持 `config-only`；`full-migration` 会在扫描或计划阶段被标记为不支持并阻止应用。内容级凭据扫描 `scanContentForSecrets` 默认关闭，可显式开启。

## 数据与安全边界

- **读取范围**：Profile 的 `package.json`、`pnpm-lock.yaml`、`cordis.yml`、`cordis.patch.yml`、`pnpm-workspace.yaml`；`dshHome` / `agentsHome` 的全局提示，`skills/`、`.agent-presets/`、`soul-md/`、插件设置与 `dshHome` 下常见插件数据配置，以及 Profile 的 `link:` 本地插件源码。
- **默认不纳入**：会话、附件、工作区文件/登记表、数据库、运行时二进制；`.git`、`node_modules`、缓存、日志、密钥与凭据目录/常见配置文件；不跟随符号链接，不生成删除计划。
- **路径与凭据**：根映射仅保存在本机，快照只写根 id 和相对路径；相对路径越界、Windows 保留名等会被拒绝。路径级凭据黑名单始终生效；内容级凭据扫描默认关闭，因为迁移需要保留插件配置，开启后可能误报。
- **写入与回滚**：使用并发预检、临时文件、备份、journal、rename 后复核与 SHA-256 校验；apply 和 rollback 会复核 realpath/文件身份，防止越出根目录或跟随符号链接。事务保留最近 50 条已结束记录，活跃或损坏的 journal 不自动删除。
- **落盘位置**：快照在 `repoPath/generations/`，当前清单为 `repoPath/manifest.json`；本机状态、备份和锁都在 `stateDir`。快照先写全新一代并逐文件 `fsync`，最后原子发布清单，旧代不受中断影响。
- **本机接口**：Host 路由全部在 `/dsh-config-sync/*` 下，只接受已认证的本机同源请求并校验 owner peer；capture 和 Git 写操作与 apply/rollback 共用目录锁。
- **Git**：只接受 `owner/repo`、HTTPS、SSH、`git@` 或本地 `file` 地址；HTTPS 地址不能内嵌账号密码，SSH 密钥路径会按 shell 规则转义。

更多原理见 [架构说明](docs/ARCHITECTURE.md)。

## 已知限制

- 不同步会话、附件、工作区文件/登记表、数据库和可执行运行时。
- 面板不提供事务历史列表；需要查询历史、校验或回滚时用 CLI。
- 不内置 WebDAV 或其他云同步，只支持本地目录与 Git 快照仓库。
- 目录 `fsync` 在部分平台/文件系统上属于尽力而为；极端断电场景仍受介质保证限制。
- 自动校验覆盖构建、单测与本机真实 Profile 的集成路径；跨机器和不同文件系统的恢复仍需按实际环境确认。

## 开发与测试

仓库根目录就是 DSH bundle；`src/` 是 Host 入口、路由与设置，`packages/core` 是快照/计划/事务内核，`packages/cli` 是独立命令行，`packages/ui` 是 React 面板，`dist/` 是提交进仓库的构建产物。

```sh
pnpm install
pnpm build
pnpm typecheck
pnpm test
```

`pnpm test` 会重建 core/CLI 与 Host/UI 产物，再运行 78 项测试（Windows 本机因 symlink 权限跳过 1 项）。测试边界见 [测试说明](docs/TESTING.md)，模块边界与事务设计见 [架构说明](docs/ARCHITECTURE.md)。

## 反馈

使用问题或缺陷请到 [GitHub Issues](https://github.com/yjwffgsfm/dsh-config-sync/issues) 反馈；请勿在 issue 中粘贴真实凭据或未脱敏的个人快照。
