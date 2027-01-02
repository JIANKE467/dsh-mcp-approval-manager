# 插件市场与发版前检查

## 渠道核对

[社区市场定期扫描公开仓库](https://dsh-plugin.org/zh/submit)，常规发版无需重复提交。仓库自维护的订阅索引使用 tools（工具与能力）分类。

- 在 [GitHub 仓库](https://github.com/JIANKE467/dsh-mcp-approval-manager)的 About 中编辑简介和 Topics，保留 `dsh-plugin`。npm 关键词由 `package.json` 单独维护。
- 在 `locale/zh.json`、`locale/en.json` 和 `market/index.json` 中同步插件简介。这些文件分别用于插件元数据和自维护订阅索引。
- 社区目录的[简介与分类由人工维护](https://dsh-plugin.org/zh/about)。需要指定文案、调整分类或纠正过期信息时，按[市场勘误指引](https://dsh-plugin.org/zh/contact)向 [DSH Plugin Hub](https://github.com/dshplugin/dsh-plugin-hub/issues) 反馈已有条目，附上详情页、仓库和版本依据。

| 渠道 | 检查内容 |
| --- | --- |
| [npm](https://registry.npmjs.org/dsh-mcp-approval-manager/latest) | latest 指向正式版本 |
| [GitHub Release](https://github.com/JIANKE467/dsh-mcp-approval-manager/releases/latest) | 最新正式标签与 npm 版本一致 |
| [仓库订阅索引](https://raw.githubusercontent.com/JIANKE467/dsh-mcp-approval-manager/main/market/index.json) | 首项与 npm 一致，保留历史版本 |
| [社区详情页](https://dsh-plugin.org/zh/plugins/jianke467/dsh-mcp-approval-manager) | 自动扫描后核对版本、分类和功能描述 |

订阅地址为 `https://raw.githubusercontent.com/JIANKE467/dsh-mcp-approval-manager/main/market/index.json`。订阅者以索引中的正式版本为准。运行 `npm run market:online` 只读核对 npm 与自维护索引。运行 `npm run market:audit` 可另行核对 npm、GitHub Release、公开索引和社区页。版本不一致或无法读取时返回非零状态，脚本不会修改第三方站点。

## 本地验证

- `npm run check` 检查生成文件、索引与自动化测试。
- `node scripts/check-compat.mjs 0.3.0-rc.4` 以及 `node scripts/check-compat.mjs 0.4.0-rc.1` 核对 npm 包完整性，读取工具、审批、会话和 Agent 公开接口。接口检查无法代替两个桌面版本的实机回归。
- `npm pack --dry-run --ignore-scripts` 核对包内容。升级后重启 DSH，使用隔离服务验证询问、拒绝、允许一次、令牌、OAuth 和配置清理。
- 策略文件支持旧格式。回退到不认识默认规则的版本前请导出并另存原始文件。

## 手动触发的发布流程

普通推送、拉取请求或手动触发测试只会执行检查。发布工作流单独存放在 `.github/workflows/release.yml`。候选版本无法通过正式版本检查。

需要维护者在 GitHub 配置受保护的 npm 环境、限制允许的标签和审批人，并在 npm 将仓库、工作流文件名和环境绑定为[可信发布者](https://docs.npmjs.com/trusted-publishers/)。索引更新 PR 需要仓库允许 Actions 创建拉取请求。当前未更改这些线上设置。

获得发布授权后，工作流只接受已存在的正式标签与同名确认输入，且标签须与清单版本一致。通过检查后才会通过 OIDC 发布到 npm，再用 [GitHub CLI](https://cli.github.com/manual/gh_release_create) 为原标签生成发布说明。索引脚本以 npm latest、实际发布时间和 DSH 引擎范围为依据，创建独立的索引更新 PR，保留人工合并。若发布成功后后续步骤失败，只重跑失败的任务，避免重复发布。

### 单独发布 GitHub 源码

只有推送带注释的正式标签，且注释首行严格为 `GitHub Release vX.Y.Z` 时，`github-release.yml` 才会使用后续正文创建 GitHub Release。版本必须与清单一致，提交必须已进入 main 并通过测试。这个入口不会发布 npm 或修改索引。普通标签仍可配合上面的手动工作流使用。

## 检查搜索词

运行 `npm run market:search` 查看中文目录，运行 `npm run market:search -- en` 查看英文目录。命令只读取公开市场目录。也可以用 `node scripts/check-discovery.mjs zh /path/to/plugins.zh.json` 对比同一份本地快照。

`catalog` 使用 [Plugin Hub 的名称、描述及标签匹配规则](https://github.com/dshplugin/dsh-plugin-hub/blob/7c968fbbeaadca3fab440840112991f3e3228e7b/src/client/hooks/useCatalog.ts#L335-L355)。`simulated` 仅将名称和描述换成本地文案，保留线上标签。社区可能重新编写简介。请在[目录自动刷新](https://dsh-plugin.org/zh/submit)后复查线上命中情况。该检查不测排名、下载量或 DSH 本机的模糊搜索。
