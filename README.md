# MCP 权限管理器（dsh-mcp-approval-manager）
[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/jianke467/dsh-mcp-approval-manager)

> 给 MCP 工具加一层「每次先问我」。

顾名思义，这个项目是 **MCP 权限管理器 + MCP 连接器**。它是为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 制作的 MCP 服务管理与逐工具人工审批插件。

权限管理的粒度是 **工具级别**：连接 MCP 服务后，每个工具都可以单独设置为「直接放行」或「人工确认」。推荐把危险权限设为人工审批，普通权限直接放行。

安装后，左侧会出现「MCP 管理器」入口。
* 🚨由于dsh插件市场存在延迟，推荐从GitHub下载最新版🚨  

## 核心功能：权限管理

**权限管理是插件的核心。** 在这里，每个 MCP 工具都有一个独立开关：

| 界面显示 | 权限模式 | AI 调用这个工具时 |
| --- | --- | --- |
| **每次先问我** | 人工确认 | 先弹出 DSH 原生权限提示，只有点击「允许一次」才执行这一次 |
| **直接使用** | 直接放行 | 不弹确认，AI 可以直接执行 |

![权限管理界面](https://raw.githubusercontent.com/JIANKE467/dsh-mcp-approval-manager/main/docs/screenshots/permission-management.png)

*权限管理：每个工具单独设置；开启后显示「每次先问我」。*

- **一次只允许一次**：没有「以后都允许」；下一次调用会重新询问。
- **拒绝、取消、超时都不会执行**：没有可用确认界面时也不会执行。
- **看得懂再决定**：提示会说明涉及内容、它会做什么、可能的影响，以及本次真实参数。
- **敏感参数自动隐藏**：密码、令牌、Cookie、Authorization 等字段不会显示。
- **每个工具单独设置**：同一服务里，可以让一个工具每次询问，另一个直接使用。
- **自定义提示内容**：可以填写自己的说明；编辑时会显示用户将看到的预览。
- **批量设置**：打开「显示高级选项」后，可以按服务一键设为「全部每次先问我」或「全部直接使用」。

AI 使用已开启审批的工具时，DSH 原生权限提示的内容大致如下：

![权限提示示意](https://raw.githubusercontent.com/JIANKE467/dsh-mcp-approval-manager/main/docs/screenshots/approval-prompt.png)

*权限提示示意；实际界面由 DSH 原生权限卡片渲染。*

> 审批开关**默认关闭**，安装后不会改变工具的原有行为。只有你明确打开的工具才会在调用前询问。
>
> 如果当前会话使用「完全权限」模式，本页的开关不会生效；页面会用红色文字提醒。需要每次确认时，请改用会询问的权限模式，例如「工作区内修改」。

## 服务管理

在 **服务管理** 中管理 MCP 服务：添加、编辑、暂停、重新连接、测试和删除，或为支持 OAuth 的服务发起登录/退出登录。

![服务管理界面](https://raw.githubusercontent.com/JIANKE467/dsh-mcp-approval-manager/main/docs/screenshots/server-management.png)

*服务管理：简洁视图。*

- 服务可以设置中文显示名，只影响界面展示，不改变内部标识、工具名和审批设置。
- 状态会显示为「可用 / 正在连接 / 连接失败 / 已暂停」。
- 添加服务有三种方式：**粘贴配置**（推荐）、**选择 `.json` 文件**、**手动设置**。
- 手动设置默认只显示显示名、连接方式和启动命令或 URL；参数、环境变量、请求头、OAuth 等收在「高级设置」里。

### 两种视图

| 视图 | 适合 | 显示内容 |
| --- | --- | --- |
| **简洁视图**（默认） | 日常使用 | 服务状态、可读工具名、一句话说明、「每次先问我 / 直接使用」开关 |
| **显示高级选项** | 排查问题或精细配置 | 原始工具名、输入参数、连接地址、技术字段、全部操作按钮和批量设置 |

![高级视图](https://raw.githubusercontent.com/JIANKE467/dsh-mcp-approval-manager/main/docs/screenshots/advanced-view.png)

*显示高级选项后：原始工具名、参数结构和批量设置。*

右上角的「显示高级选项」选择会被记住。

## 安装

要求：DeepSeek Harness `^0.3.0-rc.4 || ^0.4.0-rc.1`（已在 0.3.0-rc.4、0.4.0-rc.1 / macOS 上验证，Web 与 Desktop 均可使用）。

从 npm 安装（推荐）：

```sh
dsh plugin --profile web add dsh-mcp-approval-manager
```

也可以从 GitHub 源码安装：

```sh
dsh plugin --profile web add github:JIANKE467/dsh-mcp-approval-manager
```

把 `web` 换成你的 profile 名（Desktop 应用通常用 `desktop`）。也可以在 DSH 中打开 **插件 → 添加插件 → 本地目录**，选择本仓库目录。

- npm 包：https://www.npmjs.com/package/dsh-mcp-approval-manager
- 可选：在 **插件 → 发现 → 添加索引源** 中添加：

```text
https://raw.githubusercontent.com/JIANKE467/dsh-mcp-approval-manager/main/market/index.json
```

安装后如果看不到入口，请确认「MCP 管理器」插件已启用，然后刷新或重新打开 DSH。

## 使用步骤

1. 打开左侧 **MCP 管理器**。
2. 到 **服务管理 → 添加服务**，选择 **输入网址连接**，粘贴 MCP 服务的 Streamable HTTP 网址；插件会自动检测是否可以连接、是否需要登录。
3. 到 **权限管理**，为需要确认的工具打开「每次先问我」开关。
4. 点 **查看详情** 可查看原始工具名和输入参数；点 **AI 问你时显示什么** 可自定义提示内容。
5. 当 AI 调用已开启审批的工具时，确认后点击「允许一次」。

### 输入网址连接（推荐）

点击 **添加服务 → 输入网址连接**，粘贴服务网址，例如 `https://example.com/mcp`。插件会先做一次连接检测（只做 MCP `initialize` / `tools/list`，不会调用任何工具），然后按结果引导：

- **不需要登录**：直接显示发现的服务和工具数，点「连接」即可。
- **需要登录**：自动识别认证方式，并给出对应选项：
  - **用浏览器登录**：插件会自动生成 OAuth 配置（不需要手填凭据键、Client ID、Scope），打开浏览器完成登录后自动连接。
  - **我有访问令牌**：粘贴令牌后验证并连接；令牌保存在 DSH 凭据中，服务配置里只写 `${credential:名称}` 引用，不会明文保存，也不会再次显示。
  - **用户名和密码**：服务明确要求 Basic 认证时显示。
- **连不上**：用一句话说明原因（地址不对、没有权限、网络问题），原始错误收在「查看详情」里。

检测结果会提议一个服务显示名，可以改；内部标识由插件自动生成（之后的「高级设置」里可以改）。旧入口 **粘贴配置 / 选择 .json 文件 / 手动设置** 仍然保留在下面，需要批量导入或配置 stdio 服务时照常使用。

### 添加服务的 JSON 格式

![添加服务](https://raw.githubusercontent.com/JIANKE467/dsh-mcp-approval-manager/main/docs/screenshots/add-service.png)

*添加服务：输入网址（推荐），或粘贴配置、选择文件、手动设置。*

例如，Claude Desktop / Cursor 风格的配置可以直接粘贴：

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"]
    },
    "remote": {
      "url": "https://example.com/mcp",
      "headers": { "Authorization": "Bearer ${credential:MY_TOKEN}" }
    }
  }
}
```

导入前会先校验并预览；同名服务可以选择跳过或覆盖。也支持：

- `{"servers": { ... }}`（DSH MCP 管理器格式）
- `{"服务名": { "command": "..." }}` 或 `{"服务名": { "url": "..." }}`

暂不支持 SSE 传输。

### 自定义提示内容

点 **AI 问你时显示什么**，可以填写「涉及内容 / 它会做什么 / 可能的影响」，并用 `{{参数名}}` 或 `{{父字段.子字段}}` 引用本次真实参数。编辑时会显示预览。

留空也可以：系统会自动使用工具描述和本次参数，并提醒「尚未填写影响说明」。

## 注意事项

- 审批设置和可选的界面显示名保存在当前 profile 的 `.mcp-approval-manager/policies.json`。审批按工具名 `mcp__<服务名>__<工具名>` 记录，在当前 profile 内生效。
- 工具暂时离线时设置仍会保留；服务重新连接且工具名不变时会继续生效。修改内部服务标识或工具名后，不会继承旧设置。
- 审批只增加一层人工确认，不放松 DSH 或其他插件的规则；其他规则先拒绝的调用仍会被拒绝。
- 停用或卸载本插件后，所有审批开关都会失效。
- 只管理 DSH MCP 管理器中的 `mcp__*` 工具，不接管 `bash` 等内置工具。
- 使用 `toolLoading: on-demand` 的服务，只有已加载到 DSH 工具注册表中的工具会出现在列表里；加载后可以在这里设置审批。
- 工具列表来自当前活动的 Agent 作用域。刚启动 DSH、还没有打开任何会话时，列表可能为空；打开会话后点「刷新」即可。
- 服务配置通过 DSH 的 ConfigEditor 写入 MCP 管理器的 `servers` 配置；连接、重连、测试和 OAuth 由 DSH MCP 管理器执行。
- 凭据建议写成 `${credential:名称}` 引用 DSH 凭据，或使用 OAuth。管理页面不会在服务列表中显示环境变量和请求头的值。

## 数据与隐私

- 不收集遥测，也没有额外网络请求。工具调用只会发往你配置的 MCP 服务（OAuth 流程由 DSH 发起）。
- 插件在 Host 中提供一个仅 DSH 所有者可访问的同源管理 API，用于读取状态、切换开关和保存服务配置。
- 插件只读写自己的 `.mcp-approval-manager/policies.json`（包含审批设置与可选的服务显示名）以及 DSH 自己的 MCP 服务配置。用网址添加服务时，输入的访问令牌或用户名密码保存在 DSH 的凭据存储中（自动生成的 `MCP_APPROVAL_…` 引用），配置里只保存 `${credential:…}` 引用；删除该服务时会清理对应的凭据。

## 常见问题

**安装后看不到「MCP 管理器」入口？**

确认插件已启用，然后刷新或重新打开 DSH。

**打开了「每次先问我」，AI 还是没有询问？**

先检查当前会话是否使用「完全权限」模式。完全权限下审批不会生效。

**权限管理里的工具列表是空的？**

先到「服务管理」连接服务，并打开一个会话后点击「刷新」。使用 `on-demand` 的服务只显示已加载的工具。

## 开发

纯 ESM JavaScript，无需构建。运行单元测试：

```sh
node --test test/*.test.mjs
```

| 文件 | 说明 |
| --- | --- |
| `index.js` | Host 入口：审批拦截、持久化、管理 API |
| `client.js` | Web 界面 |
| `lib/prompt.js` | 权限提示文字生成与敏感参数隐藏 |
| `lib/policies.js` | 审批策略与显示名存储 |
| `lib/json-import.js` | MCP 配置 JSON 解析与校验 |
| `locale/`、`icon.svg` | 插件元数据与图标 |

## 许可证

[MIT](LICENSE)

## 收录声明

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
