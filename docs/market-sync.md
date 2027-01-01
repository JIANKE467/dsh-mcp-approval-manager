# 插件市场与发版前检查

## 渠道核对

社区市场自动扫描公开仓库。发版后等待扫描，无需提交议题。自维护订阅索引使用 tools（工具与能力）分类。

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
