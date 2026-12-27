# MCP 管理器（dsh-mcp-approval-manager）

为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 提供 MCP 服务管理与逐工具人工审批。

安装后，左侧会出现「MCP 管理器」入口。你可以连接、启停和测试 MCP 服务，并为每个 MCP 工具单独开启审批。开启后，AI 每次调用该工具前都会暂停并弹出 DSH 的「权限提示」，写明涉及内容、它会做什么、可能的影响以及本次真实参数；只有点击「允许一次」才会执行这一次，下次调用会重新询问。

界面默认是简洁视图：主要显示服务状态、工具名和「每次先问我 / 直接使用」开关。打开右上角 **显示高级选项** 可以查看原始工具名、参数结构、连接地址和技术字段，并使用全部服务操作；这个选择会被记住。

> 兼容性：DeepSeek Harness `^0.3.0-rc.4`（已在 0.3.0-rc.4 / macOS 上验证）。Web 与 Desktop 使用同一套原生 slot 与 Host API。

## 功能

- **服务管理**：列出 DSH MCP 管理器中的全局服务，添加、编辑、启用/暂停、删除、重新连接、测试连接；为支持 OAuth 的服务发起、取消授权或退出授权。状态用「可用 / 正在连接 / 连接失败 / 已暂停」表示。
- **更容易添加**：点击「添加服务」先选「粘贴配置 / 选择 .json 文件 / 手动设置」，手动设置默认只显示服务显示名、连接方式和启动命令或 URL，其余字段在「高级设置」里。
- **友好显示名**：服务可以设置中文显示名，只影响界面显示，不改变内部服务标识、工具名或审批设置。
- **JSON 导入**：从 Claude Desktop / Cursor 风格的 `mcpServers`、DSH 的 `servers`，或简单的“服务名 → 配置”JSON 批量导入 MCP 服务。支持粘贴或选择 `.json` 文件，导入前可预览校验结果，并选择跳过或覆盖同名服务。
- **权限管理**：按服务分组列出 MCP 工具（可读名称、一句话说明），每个工具都有独立的「每次先问我 / 直接使用」开关；原始工具名和输入参数在「查看详情」里。
- **批量设置**：打开「显示高级选项」后，可按服务一键把所有工具设为「每次先问我」或「直接使用」（逐项调用现有的工具开关，不是新的默认规则）。
- **确认提示内容**：为工具填写「涉及内容 / 它会做什么 / 可能的影响」说明，可用 `{{参数名}}` 或 `{{父字段.子字段}}` 引用本次真实参数；编辑时带示例参数实时预览。留空时使用工具原始描述与本次参数，并明确提示「尚未填写影响说明」。
- **一次批准一次**：没有「以后都允许」；下一次调用会重新询问。
- **敏感参数隐藏**：密码、令牌、Cookie、Authorization 等字段自动隐藏。
- **本地持久化**：审批开关与说明保存在当前 profile，重启 DSH 后仍然有效。
- **默认关闭**：安装后不会改变任何工具的原有行为。

## 安装

要求：DeepSeek Harness `^0.3.0-rc.4`。

从 npm 安装（推荐）：

```sh
dsh plugin --profile web add dsh-mcp-approval-manager
```

也可以从 GitHub 源码安装：

```sh
dsh plugin --profile web add github:JIANKE467/dsh-mcp-approval-manager
```

把 `web` 换成你的 profile 名（Desktop 应用通常用 `desktop`）。也可以在 DSH 中打开 **插件 → 添加插件 → 本地目录**，选择本仓库目录。

npm 包页面：https://www.npmjs.com/package/dsh-mcp-approval-manager

在 **插件 → 发现 → 添加索引源** 中可添加本仓库的插件索引：

```text
https://raw.githubusercontent.com/JIANKE467/dsh-mcp-approval-manager/main/market/index.json
```

安装后如果没看到入口，请确认「MCP 管理器」插件已启用，并刷新或重新打开 DSH。

## 使用

1. 打开左侧 **MCP 管理器**。
2. 在 **服务管理** 中点击 **添加服务**，选择粘贴配置、选择 `.json` 文件或手动设置（支持 stdio 与 Streamable HTTP）。也可以直接点击 **从 JSON 导入** 批量添加。例如 Claude Desktop / Cursor 风格的配置：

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

   也支持 `{"servers": {...}}` 与 `{"服务名": {"command": 或 "url": ...}}`。stdio 使用 `command` / `args` / `env` / `cwd`，远程服务使用 `url` / `headers`（可带 `"type": "http"` 或 `"streamable-http"`）。导入会先校验再保存；同名服务可选跳过或覆盖。暂不支持 SSE 传输。
3. 切到 **权限管理**，为需要确认的工具打开「每次先问我」开关；点「查看详情」可以看到原始工具名和输入参数。
4. 点击「AI 问你时显示什么」可自定义提示文字，编辑时会显示用户将看到的预览。留空时，提示会自动使用工具描述与本次真实参数，并提示尚未填写影响说明。
5. 开启审批后，AI 调用该工具时 DSH 会弹出原生「权限提示」：

   - **涉及内容**：服务、工具，以及从本次真实参数中识别出的对象字段（URL、路径、仓库、频道、ID 等）。
   - **它会做什么**：工具原始描述，或你填写的说明。
   - **可能的影响**：你填写的交互与影响；未填写时明确提示「尚未填写影响说明，请核对下面的内容后再决定」。
   - **本次参数 / 原始工具**：本次调用的真实参数摘要与原始工具名，敏感值自动隐藏。

6. 只有点击「允许一次」才会执行这一次；拒绝、取消、超时或没有可用界面时都不会执行。

## 行为与边界

- 审批策略和可选的界面显示名保存在当前 profile 的 `.mcp-approval-manager/policies.json`。审批按工具的公开名称（`mcp__<服务名>__<工具名>`）记录，在当前 profile 内全局生效；显示名只用于界面展示。
- 工具暂时离线时策略仍然保留；服务重新连接且工具名不变时继续生效。服务改名后工具名会变化，不会继承旧策略。
- 如果当前会话的权限模式设为「完全权限」，本页的审批开关不会生效，工具调用会直接放行。需要每次确认时，请把会话权限模式切换到会询问的模式（默认的「工作区内修改」即可）。
- 审批只增加一层人工确认，不放松 DSH 或其他插件的权限规则。若其他策略先拒绝调用，仍按拒绝处理。
- 停用或卸载本插件后，所有工具审批开关不再生效。
- 只管理 DSH MCP 管理器中以 `mcp__` 命名的 MCP 工具，不接管 `bash` 等内置工具。
- 使用 `toolLoading: on-demand` 的服务，只有已加载到 DSH 工具注册表中的工具才会出现在列表里；加载后可在此设置审批。
- 工具列表来自当前活动的 Agent 作用域。如果刚启动 DSH 还没有打开任何会话，列表可能暂时为空；打开会话后点击「刷新」即可。
- 服务配置通过 DSH 的 ConfigEditor 写入 DSH MCP 管理器的 `servers` 配置；服务连接、重启、探测与 OAuth 由 DSH MCP 管理器执行。
- 凭据请写成 `${credential:名称}` 引用 DSH 凭据，或为支持的服务配置 OAuth。管理页面不会在服务列表中显示环境变量和请求头的值。

## 数据与隐私

- 不收集遥测；没有额外网络请求。工具调用只会发往你配置的 MCP 服务（OAuth 流程由 DSH 发起）。
- 插件在 Host 中注册一个仅允许 DSH 所有者访问的同源管理 API，用于页面读取状态、切换开关和保存服务配置。
- 插件只读写自己的策略文件（当前 profile 下的 `.mcp-approval-manager/policies.json`，其中也保存可选的服务显示名）以及 DSH 自己的 MCP 服务配置。

## 开发

无需构建，纯 ESM JavaScript。运行单元测试：

```sh
node --test test/*.test.mjs
```

文件说明：

- `index.js`：Host 入口（执行前审批拦截、持久化、管理 API）。
- `client.js`：Web 界面（原生 slot，无外部依赖）。
- `lib/prompt.js`：权限提示文字生成与敏感参数隐藏。
- `lib/policies.js`：审批策略与显示名存储。
- `lib/json-import.js`：MCP 配置 JSON 解析与校验。
- `locale/`：插件元数据；`icon.svg`：插件图标。

## 许可证

[MIT](LICENSE)

## 收录声明

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
