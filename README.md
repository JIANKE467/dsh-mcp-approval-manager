# MCP 管理器 · 权限管理与工具审批

[English](README.en.md) · [更新日志](CHANGELOG.md) · [插件市场](https://dsh-plugin.org/zh/plugins/jianke467/dsh-mcp-approval-manager)

[![npm 版本](https://img.shields.io/npm/v/dsh-mcp-approval-manager)](https://www.npmjs.com/package/dsh-mcp-approval-manager)
[![每月下载](https://img.shields.io/npm/dm/dsh-mcp-approval-manager)](https://www.npmjs.com/package/dsh-mcp-approval-manager)
[![自动化测试](https://github.com/JIANKE467/dsh-mcp-approval-manager/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/JIANKE467/dsh-mcp-approval-manager/actions/workflows/test.yml)
[![Listed on DSH Plugin](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/jianke467/dsh-mcp-approval-manager)

**哪些工具可以直接用，哪些必须先问你，由你决定。**

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 里，你可以为每个 MCP 工具单独设置权限。即使是同一个服务，也能让 AI 直接读取文件，修改或删除前先征得你的同意。

| 工具 | 你的选择 | AI 调用时 |
| --- | --- | --- |
| 读取文件 | 直接使用 | 插件不额外询问 |
| 修改文件 | 每次询问 | 核对目标和参数，再决定是否允许 |
| 删除文件 | 每次询问 | 即使点过「允许一次」，下次仍会询问 |

**先在会话里选择「工作区内修改」。**「完全权限」会跳过这些询问。上表是手动配置示例，初始默认直接使用。规则针对整个工具，无法区分同一工具内部的读写操作。DSH 和其他插件的拒绝仍然有效。

![文件服务的权限设置示例，读取直接使用，修改和删除每次询问](docs/screenshots/permission-management.png)

对新工具也想先确认？把服务默认设为「每次询问」，再把信任的只读工具设为「直接使用」。也可以批量勾选工具、备份规则，按需开启本地调用记录。

## 安装与初次使用

日常使用推荐 [npm 稳定版](https://www.npmjs.com/package/dsh-mcp-approval-manager)。桌面端通常使用 `desktop`，Web 环境请将它换成 `web` 或实际 profile 名。

```sh
dsh plugin --profile desktop add dsh-mcp-approval-manager
```

需要验证仓库源码时，可以单独选择 GitHub 来源，或在 DSH 的「插件 → 添加插件 → 本地目录」选择仓库。每个 profile 选择一个来源即可。

```sh
dsh plugin --profile desktop add github:JIANKE467/dsh-mcp-approval-manager
```

1. 启用插件，重新打开 DSH。点击左侧「MCP 管理器」。
2. 点击「添加服务」，连接可信服务。建议先用只读工具测试。
3. 在「我的服务」展开服务，给测试工具打开「每次询问」。在「工作区内修改」会话里调用该工具，核对提示内容。
4. 「允许一次」只适用于本次请求。拒绝、取消或未获得批准时，本次工具不会执行。

如果更新后提示「未知操作」，请完全退出并重启 DSH，让后台和界面加载同一版本。

## 设置审批

本文截图使用虚构数据展示开发版。npm 1.3.3 中请从「服务管理」添加服务，在「权限管理」打开「每次先问我」。

**单个工具优先于服务默认，服务默认优先于全局默认。** 初始全局为直接使用。新发现的工具按默认值处理，包括按需加载的工具。页面合并活跃 Agent 的工具，使用公开工具名区分规则。同名工具在本 profile 共享设置。当前会话无法识别时会提示你手动核对权限。

- **单项**　开关写入明确的选择。「跟随默认」撤销单项选择，保留提示。「清除策略」也会删除提示。风险提示依据名称和工具声明，仅供参考。
- **批量**　点击服务旁的「批量设置」，勾选指定工具，或选择匹配结果、全部已加载工具。先看按钮标出的数量。整批校验通过后一次保存。
- **提示**　点击工具名，在「AI 问你时显示什么」中填写对象、动作和影响。可用 `{{title}}` 或 `{{document.name}}` 引用本次参数。DSH 原生权限卡片会展示参数预览，敏感字段按名称遮盖，未标记的正文仍可能可见。
- **备份**　在「设置」的「默认审批、导入与备份」中导出规则与提示。导入确认后整体替换，文件不含连接和凭据配置，但可能含你写入的提示原文。「恢复默认设置」会清除规则和提示，保留服务、显示名及凭据。请先导出备份。

## 按需加载（开发版）

打开「我的服务 → 更多 → 按需加载」。DSH 仍会连接服务并读取工具目录，AI 需要时再加载完整定义。工具较多时可以减少上下文占用，首次使用可能稍慢。切换模式可能触发重连，已暂停的服务不会因此启用。

- **提前设置审批**　可为已识别的未加载工具设置规则。工具首次执行时按同一规则审批。「已加载」表示至少一个活跃 Agent 已加载该工具。批量设置可选「仅已加载」「全部已发现」或当前筛选结果。
- **加载和执行**　DSH 的 `load_tools` 只负责加载工具，单独在「更多」里设置是否询问。若加载和执行都需审批，首次使用可能出现两次确认。批量设置工具权限不会修改加载操作的规则。
- **目录不完整时**　超长、需要改写或存在歧义的工具名可能要等加载后才能单独设置。建议先将服务默认设为「每次询问」。读取不到目录时可主动点击「测试连接」。这会新建临时连接或启动本地进程，可能刷新 OAuth 凭据。备用目录仅在内存中保留最多 5 分钟，自动刷新不会重复探测。
- **默认和批量切换**　「设置 → 按需加载」可设置本浏览器新建服务的默认值，或确认后批量切换可编辑的服务。新建默认关闭。JSON 导入支持 `"toolLoading": "on-demand"` 和 `"toolLoading": "eager"`。

## 添加和维护服务

![添加服务的四种方式](docs/screenshots/add-service.png)

「添加服务」提供四种方式。

| 方式 | 适用场景 |
| --- | --- |
| 输入网址连接 | 提供方给出 Streamable HTTP 地址。先检测，再选择连接或登录。 |
| 粘贴配置 | 已拿到一段 JSON，可先预览再导入。 |
| 选择 .json 文件 | 从文件批量导入，核对同名服务的跳过或覆盖选择。 |
| 手动设置 | 填写本地 stdio 命令或远程地址，以及必要的环境变量、请求头或 OAuth 选项。 |

支持 `mcpServers`、`servers` 或直接按服务名组织的映射。暂不支持旧式 SSE 传输。下面的示例需要替换网址并预先配置凭据。

```json
{
  "mcpServers": {
    "example": {
      "url": "https://mcp.example.com/mcp",
      "headers": { "Authorization": "Bearer ${credential:MY_TOKEN}" }
    }
  }
}
```

![服务管理示例](docs/screenshots/server-management.png)

- 网址向导支持浏览器 OAuth、访问令牌及服务要求的 Basic 登录。没有弹出浏览器时可手动打开登录页或复制链接。授权取消、失败或超时后可重试。卡片重新登录后，已暂停的服务需要手动启用。
- 在「更多」里置顶服务、测试连接或编辑配置。在「设置」中调整排序。当前状态与上次连接测试分开显示，测试详情包含可用的耗时信息。失败时检查地址、凭据或本地启动命令。工具列表为空时，先确认服务已启用、会话已打开以及工具已加载。
- 修改显示名不影响规则。修改内部标识时可迁移默认策略、工具规则和提示。DSH 重写或缩短工具名时可能无法可靠迁移。不迁移会保留原离线规则。删除服务并清除策略后，重建同名服务将使用适用的默认值。想保留设置时请暂停服务。

![高级视图示例](docs/screenshots/advanced-view.png)

## 调用记录

![调用记录示例](docs/screenshots/history.png)

**默认关闭。** 开启后，打开页面或点击「更多」里的「刷新」查看新记录。点击「筛选」按本地日期、服务和审批结果筛选。服务较多时可搜索服务名。点击记录可查看参数名与类型，也可在「更多」里导出当前匹配的 JSON。频次包含未执行的请求。批准与执行成功分别记录，耗时从进入执行阶段开始计算。未收到对应审批事件时显示「未确认」。没有进入工具管线或没有结束事件的调用可能缺失。

保留期可选 7、30 或 90 天，最多 2,000 条。关闭记录会停止新增，已有数据仍按期限清理。「清空记录」会删除全部本地记录。

## 网络与隐私

- 界面通过仅 DSH 所有者可用的同源 API 获取状态和保存设置。插件没有遥测。网址探测可发送 MCP 初始化与列举工具请求、读取认证挑战和 OAuth 元数据、跟随重定向。探测不调用业务工具。浏览器登录还涉及授权页、回调、客户端注册和令牌交换。只连接可信地址。
- 服务配置由 DSH ConfigEditor 管理。向导将令牌或 Basic 凭据写入 DSH 凭据存储，配置中写引用。手动表单和 JSON 中的明文可能直接进入配置。授权记录及客户端注册缓存由 DSH 管理。暂停服务会保留授权，删除服务时会尝试清理不再由其他服务引用的向导凭据。
- 当前 profile 的 `.mcp-approval-manager/` 保存 `policies.json`、最近可读副本 `policies.json.bak`、必要的异常副本和可选的 `history.json`。策略文件异常时暂停写入，在询问模式下逐次确认。可用时从备份恢复，否则修复文件后重启 DSH。请在回退旧版前另存策略，旧版无法识别默认规则。
- 记录仅保存时间、服务名、工具名、审批与执行结果、耗时和有限的参数结构。不会保存参数值、响应正文、会话 ID 或令牌。工具名和字段名也可能涉及隐私。分享日志或导出文件前请复核。排序、置顶与高级视图偏好保存在本地浏览器。

## 开发与验证

仓库包含生成好的 `client.js`。修改 `src/client/` 后执行 `npm run build`。Host 入口位于 `index.js`，服务、HTTP、策略、提示、会话与历史模块位于 `lib/`。

```sh
npm run build
npm run check
npm run market:online
node scripts/check-compat.mjs 0.3.0-rc.4
node scripts/check-compat.mjs 0.4.0-rc.1
```

最后三条命令只读访问 npm。详见[市场索引与发布检查](docs/market-sync.md)。项目采用 [MIT](LICENSE) 许可，授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库并展示插件信息。

## 授权信息

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
