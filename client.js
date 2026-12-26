/* MCP Manager (dsh-mcp-approval-manager) — Web management page. */
window.__ModuleLoader__.load({
  id: 'dsh-mcp-approval-manager',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const NS = 'mcp-approval-manager'
    const API = '/mcp-approval-manager/api'

    /* ------------------------------------------------------------------ copy */
    const zh = {
      panel: 'MCP 管理器',
      title: 'MCP 管理器',
      subtitle: '管理 MCP 服务，并为每个工具单独设置调用前人工审批。审批只在 DSH 的权限提示中进行，且每次只允许当前这一次调用。',
      tabTools: '权限管理',
      tabServers: '服务管理',
      refresh: '刷新',
      loading: '正在读取 MCP 服务与审批策略…',
      loadFailed: '无法读取管理数据：{message}',
      retry: '重试',
      searchPlaceholder: '搜索工具、服务或说明…',
      toolsSummary: '已发现 {tools} 个 MCP 工具，其中 {enabled} 个已开启调用前审批',
      serversSummary: '{count} 个 MCP 服务',
      noTools: '当前没有已注册的 MCP 工具',
      noToolsHint: '连接一个 MCP 服务，或确认 DSH 的 MCP 连接已建立后，再点击“刷新”。',
      noServers: '还没有 MCP 服务',
      noServersHint: '点击“添加服务”连接 stdio 或 Streamable HTTP 的 MCP 服务。',
      addServer: '添加服务',
      editServer: '编辑',
      serverSettings: '编辑服务',
      close: '关闭',
      approvalSwitchShort: '调用前审批',
      approvalOnShort: '已开启审批',
      approvalOffShort: '未开启审批',
      approvalAria: '对工具 {name} 开启调用前人工审批',
      approvalEnabled: '已开启该工具的调用前审批',
      approvalDisabled: '已关闭该工具的调用前审批',
      clearPolicy: '清除策略',
      clearPolicyDone: '已清除该工具的策略',
      editNote: '权限提示说明',
      hideNote: '收起说明',
      noteTitle: '权限提示说明（可选）',
      noteHint: '留空时，权限提示会自动使用工具原始描述与本次调用的真实参数，并标注“影响未配置，请核对参数”。可用 {{参数名}} 或 {{父字段.子字段}} 引用本次调用的参数；参数值仍会按敏感字段自动隐藏。',
      noteObject: '操作对象',
      noteObjectPlaceholder: '例如：仓库 {{owner}}/{{repo}} 的 issue #{{issue_number}}',
      noteAction: '要执行的操作',
      noteActionPlaceholder: '例如：以当前用户身份在该 issue 下添加一条评论',
      noteInteraction: '用户交互与影响',
      noteInteractionPlaceholder: '例如：评论会公开发布到 GitHub，并可能通知该 issue 的关注者',
      noteSaved: '权限提示说明已保存',
      save: '保存',
      saving: '保存中…',
      cancel: '取消',
      noteEmpty: '未填写说明时，将使用工具原始描述、本次参数，并明确标注影响未配置。',
      paramsCount: '输入参数（{count}）',
      paramsNone: '无参数',
      required: '必填',
      noDescription: '（该工具没有提供说明）',
      offlineTitle: '离线工具策略（{count}）',
      offlineHint: '这些工具当前不在线，但已保存的审批开关和说明仍会保留。服务重新连接后，若工具名未变化，策略会继续生效。',
      offlineClear: '清除',
      offlineCleared: '已清除离线工具的策略',
      unknownTool: '未知工具',
      actionFailed: '操作失败：{message}',
      noticeDismiss: '关闭提示',
      saved: '已保存',
      configWarning: '审批策略文件读取失败，已保留损坏文件备份；当前以空策略运行。',
      memoryOnlyWarning: '当前无法确定 profile 目录，审批策略只保存在内存中，重启后会丢失。',
      storeWarning: '无法写入审批策略文件：{message}',
      toolsInfo: '开启后，AI 每次使用这个工具前都会先征求你的同意。确认提示会说明要做什么、涉及什么以及可能的影响；同意后才会执行这一次，下次使用时会再次询问。',
      toolsInfoTwo: '关闭后，AI 使用这个工具时不再弹出确认。设置会自动保存，重新打开 DSH 后仍然有效；停用或卸载本插件后这些开关会失效。',
      toolsInfoAccessMode: '提示：当前会话使用“完全权限”模式时，本页的审批开关不会生效，AI 可以直接使用这些工具，不再征求你的同意。如需每次确认，请改用“工作区内修改”等会询问的权限模式。',
      toolSearchEmpty: '没有符合“{query}”的工具',
      searchClear: '清除搜索',
      serversInfo: '这里管理 DSH MCP 管理器中的全局服务（stdio 与 Streamable HTTP）。服务配置仍写入 DSH 自己的 profile 配置；凭据请写成 ${credential:名称} 引用，或在服务支持时使用 OAuth。',
      serverReadonly: '由插件注册，只读',
      serverDisabled: '已停用',
      serverEnable: '启用',
      serverDisable: '停用',
      serverEnabled: '已启用该服务',
      serverDisabledDone: '已停用该服务',
      serverRestart: '重启连接',
      serverRestarted: '已重启连接',
      serverProbe: '测试连接',
      serverDelete: '删除',
      serverDeleteConfirm: '确认删除',
      serverDeleteCancel: '取消',
      serverDeleted: '已删除该服务',
      serverDeleteHint: '删除服务配置不会自动删除它的工具审批策略；离线策略可在“工具审批”中清除。',
      statusConnected: '已连接',
      statusConnecting: '连接中…',
      statusReconnecting: '重连中…',
      statusWaitingCredentials: '等待凭据',
      statusWaitingAuthorization: '等待授权',
      statusFailed: '连接失败',
      statusDisabled: '已停用',
      statusClosed: '已关闭',
      statusUnknown: '状态未知',
      statusTools: '{count} 个工具',
      statusAttempt: '第 {attempt} 次尝试',
      statusNextRetry: '将在稍后重试',
      lastError: '最近错误：{message}',
      authTitle: 'OAuth 授权',
      authStart: '授权',
      authStarting: '正在启动授权…',
      authWaitingBrowser: '等待浏览器授权…',
      authExchanging: '正在交换令牌…',
      authCommitting: '正在保存授权…',
      authAuthorized: '已授权',
      authCancelled: '授权已取消',
      authFailed: '授权失败',
      authOpen: '打开授权页',
      authCancel: '取消授权',
      authSignOut: '退出授权',
      authSignedOut: '已退出授权',
      authStarted: '授权已启动，请在浏览器中完成',
      authCancelledDone: '已取消授权',
      authUrlLabel: '如果浏览器没有自动打开，请访问：',
      addTitle: '添加 MCP 服务',
      editTitle: '编辑 MCP 服务：{name}',
      fieldName: '服务名称',
      fieldNameHint: '决定工具名前缀 mcp__<服务名>__；只能包含字母、数字、下划线和短横线，最长 32 个字符。改名不会继承旧工具的审批策略。',
      fieldTransport: '传输方式',
      fieldStdio: 'stdio（本机子进程）',
      fieldHttp: 'Streamable HTTP',
      fieldCommand: '启动命令',
      fieldCommandHint: '例如 npx、uvx 或可执行文件的绝对路径。',
      fieldArgs: '启动参数（每行一个）',
      fieldEnv: '环境变量',
      fieldCwd: '工作目录（可选）',
      fieldUrl: '服务 URL',
      fieldHeaders: '请求头',
      addValue: '添加一项',
      removeValue: '移除这一项',
      keyPlaceholder: '名称',
      valuePlaceholder: '值',
      secretHint: '敏感值请写成 ${credential:名称} 引用 DSH 凭据；普通值会保存在 profile 配置中。',
      fieldOAuth: '使用 OAuth 授权',
      fieldOAuthKey: 'OAuth 凭据键',
      fieldOAuthKeyHint: '必须以 mcp-client/ 开头，且在当前 DSH 中唯一。',
      fieldOAuthClient: '预注册客户端 ID（可选）',
      fieldOAuthScope: '授权范围 Scope（可选）',
      fieldEnabled: '保存后启用该服务',
      formInvalidName: '服务名称只能包含字母、数字、下划线和短横线，长度 1–32',
      formInvalidCommand: '请填写启动命令',
      formInvalidUrl: '请填写以 http:// 或 https:// 开头的有效 URL',
      formInvalidOAuth: 'OAuth 凭据键必须以 mcp-client/ 开头',
      formInvalidJson: '服务配置格式无效',
      formNoChanges: '没有需要保存的更改',
      saveServer: '保存服务',
      savingServer: '正在保存…',
      serverSaved: '服务配置已保存',
      serverSavedHint: '连接可能需要一点时间；状态会自动刷新。',
      probeOk: '探测成功：{count} 个工具，用时 {ms} ms',
      probeOkTruncated: '探测成功：至少 {count} 个工具，用时 {ms} ms（列表已截断）',
      probeFailed: '探测失败（{stage}）：{message}',
      probeCleanupFailed: '清理失败：{message}',
      probeRunning: '正在测试连接…',
      restartRunning: '正在重启连接…',
      footer: 'MCP 管理器插件 · 审批策略保存在当前 profile · 服务连接、重启、探测与 OAuth 由 DSH MCP 管理器执行',
      unsupportedTitle: 'MCP 管理器暂不可用',
      unsupportedHint: '当前 DSH 没有提供 MCP 管理器服务。请确认已启用 MCP 管理器后再试。',
      toolsTabNoServers: '尚未配置任何 MCP 服务',
      importJson: '从 JSON 导入',
      importTitle: '从 JSON 导入 MCP 服务',
      importHint: '粘贴 MCP 配置 JSON，或选择一个 .json 文件。支持 {"mcpServers": {…}}、{"servers": {…}} 以及 {"服务名": {"command" 或 "url", …}} 三种写法；可导入 stdio 与 Streamable HTTP 服务。',
      importPlaceholder: '{ "mcpServers": { "filesystem": { "command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"] } } }',
      importFormat: '格式：{format}',
      importFormatMcpServers: 'mcpServers（Claude Desktop / Cursor 风格）',
      importFormatServers: 'servers（DSH 管理格式）',
      importFormatMap: '服务名 → 配置对象',
      importCheck: '校验并预览',
      importChecking: '校验中…',
      importPaste: '粘贴 JSON',
      importFile: '选择 .json 文件…',
      importFileHint: '也可把 .json 文件拖到输入框，或直接在输入框中粘贴 JSON。',
      importFileTooBig: '文件过大（JSON 文件最大 256 KB）',
      importFileBadExt: '请选择 .json 文件',
      importFileReadFailed: '读取文件失败：{message}',
      importSummary: '识别到 {count} 个可导入的服务',
      importFields: 'env {env} 项 · headers {headers} 项',
      importExisting: '已存在',
      importNew: '新增',
      importOverwrite: '将覆盖已有配置',
      importModeSkip: '已存在的服务跳过',
      importModeOverwrite: '已存在的服务覆盖',
      importConflictSkipHint: '重名服务会保留原配置，只导入新服务。',
      importConflictOverwriteHint: '重名服务会先经过 DSH 校验，再把原配置替换为导入的配置。',
      importNoNew: '没有可新增的服务；可以取消，或选择“覆盖已存在”后重新导入。',
      importAllSkipped: '所有服务都已存在，按所选方式没有导入任何配置。',
      importConfirm: '确认导入',
      importConfirmOverwrite: '确认覆盖并导入',
      importImporting: '导入中…',
      importResult: '已新增 {added} 个，覆盖 {overwritten} 个，跳过 {skipped} 个',
      importErrorsTitle: '需要先修正 {count} 个问题',
      importWarningsTitle: '注意事项（{count}）',
      importCredentialHint: '建议把密钥写成 ${credential:名称} 引用 DSH 凭据，避免明文写入 profile 配置。',
    }

    const en = {
      panel: 'MCP Manager',
      title: 'MCP Manager',
      subtitle: 'Manage MCP servers and set a per-tool human-approval switch. Approval happens in DSH’s own permission prompt and grants this one call only.',
      tabTools: 'Tool approval',
      tabServers: 'Servers',
      refresh: 'Refresh',
      loading: 'Reading MCP servers and approval policies…',
      loadFailed: 'Could not load management data: {message}',
      retry: 'Retry',
      searchPlaceholder: 'Search tools, servers, or descriptions…',
      toolsSummary: '{tools} MCP tools found; {enabled} require approval before they run',
      serversSummary: '{count} MCP servers',
      noTools: 'No registered MCP tools yet',
      noToolsHint: 'Connect an MCP server, or wait for DSH’s MCP connection to come up, then press Refresh.',
      noServers: 'No MCP servers yet',
      noServersHint: 'Use Add server to connect a stdio or Streamable HTTP MCP server.',
      addServer: 'Add server',
      editServer: 'Edit',
      serverSettings: 'Edit server',
      close: 'Close',
      approvalSwitchShort: 'Approval',
      approvalOnShort: 'Approval on',
      approvalOffShort: 'Approval off',
      approvalAria: 'Require human approval before tool {name} runs',
      approvalEnabled: 'Approval is now on for this tool',
      approvalDisabled: 'Approval is now off for this tool',
      clearPolicy: 'Clear policy',
      clearPolicyDone: 'The tool policy was cleared',
      editNote: 'Prompt note',
      hideNote: 'Hide note',
      noteTitle: 'Prompt note (optional)',
      noteHint: 'When left empty, the prompt uses the tool’s own description and this call’s real arguments, and says “Impact not configured; review the tool description and arguments.” Use {{arg}} or {{parent.child}} to reference an argument; sensitive values are still hidden.',
      noteObject: 'Object',
      noteObjectPlaceholder: 'e.g. issue #{{issue_number}} in {{owner}}/{{repo}}',
      noteAction: 'Action',
      noteActionPlaceholder: 'e.g. Add a comment as the current user',
      noteInteraction: 'User interaction & impact',
      noteInteractionPlaceholder: 'e.g. The comment is published publicly on GitHub and may notify watchers',
      noteSaved: 'Prompt note saved',
      save: 'Save',
      saving: 'Saving…',
      cancel: 'Cancel',
      noteEmpty: 'Without a note, the prompt uses the tool description and arguments and explicitly marks the impact as not configured.',
      paramsCount: 'Input parameters ({count})',
      paramsNone: 'No parameters',
      required: 'required',
      noDescription: '(This tool has no description)',
      offlineTitle: 'Offline tool policies ({count})',
      offlineHint: 'These tools are currently offline, but their approval switches and notes are kept. If the tool name is unchanged when the server reconnects, the policy applies again.',
      offlineClear: 'Clear',
      offlineCleared: 'Offline tool policy cleared',
      unknownTool: 'Unknown tool',
      actionFailed: 'Action failed: {message}',
      noticeDismiss: 'Dismiss',
      saved: 'Saved',
      configWarning: 'The policy file could not be read and a backup was kept; running with an empty policy set.',
      memoryOnlyWarning: 'The profile directory could not be resolved; approval policies are kept in memory only and will be lost on restart.',
      storeWarning: 'Could not write the policy file: {message}',
      toolsInfo: 'When on, the AI asks for your permission before using this tool. The prompt explains what it will do, what it involves, and what it may affect; the call runs only if you agree, and the next use asks again.',
      toolsInfoTwo: 'When off, the AI uses this tool without asking. Your settings are saved and stay in effect after reopening DSH; they stop applying if you disable or uninstall this plugin.',
      toolsInfoAccessMode: 'Note: in a Full access session, the approval switches on this page do not apply — the AI can use these tools without asking. To confirm each call, switch to a permission mode that asks, such as Workspace write.',
      toolSearchEmpty: 'No tools match “{query}”',
      searchClear: 'Clear search',
      serversInfo: 'Manage global servers in DSH’s MCP manager (stdio and Streamable HTTP). Server configuration is still saved to DSH’s own profile config; reference secrets as ${credential:NAME}, or use OAuth where the server supports it.',
      serverReadonly: 'Registered by a plugin; read-only',
      serverDisabled: 'Disabled',
      serverEnable: 'Enable',
      serverDisable: 'Disable',
      serverEnabled: 'Server enabled',
      serverDisabledDone: 'Server disabled',
      serverRestart: 'Restart connection',
      serverRestarted: 'Connection restarted',
      serverProbe: 'Test connection',
      serverDelete: 'Delete',
      serverDeleteConfirm: 'Confirm delete',
      serverDeleteCancel: 'Cancel',
      serverDeleted: 'Server deleted',
      serverDeleteHint: 'Deleting a server does not remove its tool approval policies; clear offline policies under Tool approval.',
      statusConnected: 'Connected',
      statusConnecting: 'Connecting…',
      statusReconnecting: 'Reconnecting…',
      statusWaitingCredentials: 'Waiting for credentials',
      statusWaitingAuthorization: 'Waiting for authorization',
      statusFailed: 'Connection failed',
      statusDisabled: 'Disabled',
      statusClosed: 'Closed',
      statusUnknown: 'Unknown status',
      statusTools: '{count} tools',
      statusAttempt: 'Attempt {attempt}',
      statusNextRetry: 'Will retry shortly',
      lastError: 'Last error: {message}',
      authTitle: 'OAuth authorization',
      authStart: 'Authorize',
      authStarting: 'Starting authorization…',
      authWaitingBrowser: 'Waiting for browser authorization…',
      authExchanging: 'Exchanging token…',
      authCommitting: 'Saving authorization…',
      authAuthorized: 'Authorized',
      authCancelled: 'Authorization cancelled',
      authFailed: 'Authorization failed',
      authOpen: 'Open authorization page',
      authCancel: 'Cancel authorization',
      authSignOut: 'Sign out',
      authSignedOut: 'Signed out',
      authStarted: 'Authorization started; finish it in your browser',
      authCancelledDone: 'Authorization cancelled',
      authUrlLabel: 'If the browser did not open, visit:',
      addTitle: 'Add MCP server',
      editTitle: 'Edit MCP server: {name}',
      fieldName: 'Server name',
      fieldNameHint: 'Sets the tool prefix mcp__<server>__; letters, digits, underscore and hyphen only, at most 32 characters. Renaming does not carry over old tool approval policies.',
      fieldTransport: 'Transport',
      fieldStdio: 'stdio (local subprocess)',
      fieldHttp: 'Streamable HTTP',
      fieldCommand: 'Command',
      fieldCommandHint: 'For example npx, uvx, or an absolute executable path.',
      fieldArgs: 'Arguments (one per line)',
      fieldEnv: 'Environment variables',
      fieldCwd: 'Working directory (optional)',
      fieldUrl: 'Server URL',
      fieldHeaders: 'Headers',
      addValue: 'Add entry',
      removeValue: 'Remove this entry',
      keyPlaceholder: 'Name',
      valuePlaceholder: 'Value',
      secretHint: 'Reference secrets as ${credential:NAME}; plain values are stored in the profile config.',
      fieldOAuth: 'Use OAuth authorization',
      fieldOAuthKey: 'OAuth credential key',
      fieldOAuthKeyHint: 'Must start with mcp-client/ and be unique in this DSH.',
      fieldOAuthClient: 'Preregistered client ID (optional)',
      fieldOAuthScope: 'Requested scope (optional)',
      fieldEnabled: 'Enable this server after saving',
      formInvalidName: 'Server name must be 1–32 letters, digits, underscores or hyphens',
      formInvalidCommand: 'Enter a command',
      formInvalidUrl: 'Enter a valid http:// or https:// URL',
      formInvalidOAuth: 'OAuth credential key must start with mcp-client/',
      formInvalidJson: 'The server configuration is invalid',
      formNoChanges: 'Nothing to save',
      saveServer: 'Save server',
      savingServer: 'Saving…',
      serverSaved: 'Server configuration saved',
      serverSavedHint: 'The connection may take a moment; status refreshes automatically.',
      probeOk: 'Probe succeeded: {count} tools in {ms} ms',
      probeOkTruncated: 'Probe succeeded: at least {count} tools in {ms} ms (list truncated)',
      probeFailed: 'Probe failed ({stage}): {message}',
      probeCleanupFailed: 'Cleanup failed: {message}',
      probeRunning: 'Testing connection…',
      restartRunning: 'Restarting connection…',
      footer: 'MCP Manager plugin · Policies live in the current profile · Connections, restarts, probes and OAuth are executed by DSH’s MCP manager',
      unsupportedTitle: 'MCP Manager is unavailable',
      unsupportedHint: 'This DSH does not provide the MCP manager service. Enable the MCP manager and try again.',
      toolsTabNoServers: 'No MCP servers configured yet',
      importJson: 'Import JSON',
      importTitle: 'Import MCP servers from JSON',
      importHint: 'Paste MCP configuration JSON or choose a .json file. Supports {"mcpServers": {…}}, {"servers": {…}}, and {"name": {"command" or "url", …}}; imports stdio and Streamable HTTP servers.',
      importPlaceholder: '{ "mcpServers": { "filesystem": { "command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"] } } }',
      importFormat: 'Format: {format}',
      importFormatMcpServers: 'mcpServers (Claude Desktop / Cursor style)',
      importFormatServers: 'servers (DSH manager format)',
      importFormatMap: 'server name → config object',
      importCheck: 'Validate & preview',
      importChecking: 'Checking…',
      importPaste: 'Paste JSON',
      importFile: 'Choose .json file…',
      importFileHint: 'You can also drop a .json file on the text box, or paste JSON directly.',
      importFileTooBig: 'File too large (JSON files are limited to 256 KB)',
      importFileBadExt: 'Choose a .json file',
      importFileReadFailed: 'Could not read file: {message}',
      importSummary: '{count} server(s) can be imported',
      importFields: 'env {env} · headers {headers}',
      importExisting: 'exists',
      importNew: 'new',
      importOverwrite: 'replaces existing config',
      importModeSkip: 'Skip existing servers',
      importModeOverwrite: 'Replace existing servers',
      importConflictSkipHint: 'Servers that already exist keep their configuration; only new servers are added.',
      importConflictOverwriteHint: 'Matching servers are validated by DSH first, then their configuration is replaced with the imported one.',
      importNoNew: 'There are no new servers to add; cancel, or choose “Replace existing servers” and import again.',
      importAllSkipped: 'All servers already exist, so nothing was imported with this choice.',
      importConfirm: 'Import',
      importConfirmOverwrite: 'Replace and import',
      importImporting: 'Importing…',
      importResult: 'Added {added}, replaced {overwritten}, skipped {skipped}',
      importErrorsTitle: 'Fix these {count} problem(s) first',
      importWarningsTitle: 'Notes ({count})',
      importCredentialHint: 'Prefer referencing secrets as ${credential:NAME} so they are not written in plain text into the profile config.',
    }

    /* ------------------------------------------------------------------ data */
    function messageOf(error) {
      if (error instanceof Error) return error.message
      return String(error)
    }

    async function readState() {
      const response = await fetch(`${API}/state`, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { accept: 'application/json' },
      })
      let data
      try { data = await response.json() } catch { throw new Error(`HTTP ${response.status}`) }
      if (!response.ok || data?.ok === false) throw new Error(data?.error || `HTTP ${response.status}`)
      return data
    }

    async function runAction(action, payload) {
      const response = await fetch(`${API}/action`, {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      })
      let data
      try { data = await response.json() } catch { throw new Error(`HTTP ${response.status}`) }
      if (!response.ok || data?.ok === false) throw new Error(data?.error || `HTTP ${response.status}`)
      return data
    }

    /* ------------------------------------------------------------------- css */
    const CSS = `
.mcpa-page{height:100%;overflow:auto;box-sizing:border-box;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:28px clamp(16px,4vw,40px) 48px;font-size:13px;line-height:20px}
.mcpa-wrap{max-width:1040px;margin:0 auto}
.mcpa-head{display:flex;gap:16px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
.mcpa-title{font-size:24px;line-height:32px;font-weight:600;margin:0;letter-spacing:-.01em}
.mcpa-sub{margin:4px 0 0;color:var(--dsw-alias-label-secondary);max-width:760px}
.mcpa-head-actions{display:flex;gap:8px;align-items:center}
.mcpa-tabs{display:flex;gap:4px;border-bottom:1px solid var(--dsw-alias-border-l1);margin-top:20px}
.mcpa-tab{appearance:none;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-weight:500;padding:9px 12px;margin-bottom:-1px;cursor:pointer;border-radius:8px 8px 0 0}
.mcpa-tab:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1)}
.mcpa-tab[aria-selected="true"]{color:var(--dsw-alias-label-primary);border-bottom-color:var(--dsw-alias-brand-primary)}
.mcpa-tab:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.mcpa-tab-count{display:inline-block;margin-left:6px;padding:0 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px}
.mcpa-btn{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:9px;padding:6px 11px;font:inherit;font-size:12px;line-height:18px;font-weight:500;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px}
.mcpa-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}
.mcpa-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.mcpa-btn:disabled{opacity:.5;cursor:default}
.mcpa-btn-primary{background:var(--dsw-alias-brand-primary);border-color:transparent;color:var(--dsw-alias-bg-base)}
.mcpa-btn-primary:hover:not(:disabled){background:var(--dsw-alias-brand-primary);filter:brightness(1.06)}
.mcpa-btn-danger{color:var(--dsw-alias-state-error-primary)}
.mcpa-btn-ghost{border-color:transparent;background:transparent;padding-left:6px;padding-right:6px}
.mcpa-link{appearance:none;border:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer;padding:2px 0;text-decoration:none}
.mcpa-link:hover{text-decoration:underline}
.mcpa-link:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:4px}
.mcpa-link-danger{color:var(--dsw-alias-state-error-primary)}
.mcpa-link-muted{color:var(--dsw-alias-label-secondary)}
.mcpa-notice{margin-top:14px;padding:9px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;display:flex;gap:12px;align-items:flex-start;justify-content:space-between;background:var(--dsw-alias-bg-layer-1)}
.mcpa-notice--ok{border-color:var(--dsw-alias-state-success-primary)}
.mcpa-notice--error{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.mcpa-notice--warn{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}
.mcpa-notice-text{min-width:0;overflow-wrap:anywhere}
.mcpa-info{margin-top:14px;padding:10px 12px;border-radius:10px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.mcpa-info p{margin:0}
.mcpa-info p+p{margin-top:6px}
.mcpa-info-warning{color:var(--dsw-alias-state-error-primary);font-weight:500}
.mcpa-section{margin-top:18px}
.mcpa-section-head{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:8px}
.mcpa-section-title{font-size:15px;font-weight:600;line-height:24px;margin:0}
.mcpa-search{display:flex;gap:8px;align-items:center;margin-top:14px;flex-wrap:wrap}
.mcpa-search-input{flex:1;min-width:200px}
.mcpa-input,.mcpa-textarea,.mcpa-select{box-sizing:border-box;width:100%;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;padding:7px 9px}
.mcpa-textarea{resize:vertical;min-height:58px}
.mcpa-input:focus,.mcpa-textarea:focus,.mcpa-select:focus{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-1px;border-color:transparent}
.mcpa-card{border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}
.mcpa-card+.mcpa-card{margin-top:10px}
.mcpa-group-head{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.mcpa-group-name{font-size:13px;font-weight:600}
.mcpa-group-meta{color:var(--dsw-alias-label-secondary);font-size:12px;margin-left:auto}
.mcpa-tool{display:flex;gap:16px;padding:14px 16px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.mcpa-tool:last-child{border-bottom:0}
.mcpa-tool-main{flex:1;min-width:0}
.mcpa-tool-title{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.mcpa-tool-name{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:13px;font-weight:600;overflow-wrap:anywhere}
.mcpa-tool-desc{margin:4px 0 0;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;white-space:pre-wrap;max-height:60px;overflow:hidden}
.mcpa-tool-links{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:6px}
.mcpa-tool-side{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.mcpa-side-label{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mcpa-switch{position:relative;flex:none;width:34px;height:20px;padding:0;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);cursor:pointer;transition:background .15s,border-color .15s}
.mcpa-switch::after{content:"";position:absolute;top:1px;left:1px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));transition:transform .15s,background .15s}
.mcpa-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary);border-color:transparent}
.mcpa-switch[aria-checked="true"]::after{transform:translateX(14px);background:var(--dsw-alias-bg-base)}
.mcpa-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.mcpa-switch:disabled{opacity:.5;cursor:default}
.mcpa-params{margin-top:6px}
.mcpa-params-summary{cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12px;user-select:none}
.mcpa-params-summary:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.mcpa-params-list{margin:6px 0 0;padding-left:18px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:19px}
.mcpa-params-list li{margin:2px 0;overflow-wrap:anywhere}
.mcpa-params-list code{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--dsw-alias-label-primary)}
.mcpa-param-type,.mcpa-param-req{color:var(--dsw-alias-label-secondary)}
.mcpa-param-req{color:var(--dsw-alias-state-warn-primary)}
.mcpa-note{margin-top:10px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base)}
.mcpa-note-hint{margin:0 0 8px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:19px;overflow-wrap:anywhere}
.mcpa-field{display:flex;flex-direction:column;gap:4px;margin-top:10px}
.mcpa-label{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.mcpa-field-hint{margin:2px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary);line-height:18px}
.mcpa-row-actions{display:flex;gap:8px;align-items:center;justify-content:flex-end;flex-wrap:wrap;margin-top:10px}
.mcpa-inline-error{margin-top:8px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.mcpa-empty{padding:36px 20px;text-align:center;color:var(--dsw-alias-label-secondary)}
.mcpa-empty-title{color:var(--dsw-alias-label-primary);font-weight:600;font-size:14px;margin-bottom:4px}
.mcpa-center{padding:40px 0;text-align:center;color:var(--dsw-alias-label-secondary)}
.mcpa-footer{margin-top:24px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px;text-align:center}
.mcpa-chip{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:1px 8px;font-size:11px;line-height:18px;white-space:nowrap;color:var(--dsw-alias-label-secondary)}
.mcpa-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-idle-primary);display:inline-block;flex:none}
.mcpa-chip--ok{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}
.mcpa-chip--ok .mcpa-dot{background:var(--dsw-alias-state-success-primary)}
.mcpa-chip--warn{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary)}
.mcpa-chip--warn .mcpa-dot{background:var(--dsw-alias-state-warn-primary)}
.mcpa-chip--error{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.mcpa-chip--error .mcpa-dot{background:var(--dsw-alias-state-error-primary)}
.mcpa-chip--idle .mcpa-dot{background:var(--dsw-alias-state-idle-primary)}
.mcpa-badge{display:inline-block;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;padding:0 6px;font-size:11px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.mcpa-server{padding:14px 16px}
.mcpa-server-head{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.mcpa-server-name{font-size:14px;font-weight:600;overflow-wrap:anywhere}
.mcpa-server-head .mcpa-chip{margin-left:auto}
.mcpa-server-meta{display:flex;gap:8px 16px;flex-wrap:wrap;margin-top:8px;color:var(--dsw-alias-label-secondary);font-size:12px}
.mcpa-mono{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);overflow-wrap:anywhere}
.mcpa-error-text{color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere;width:100%}
.mcpa-server-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}
.mcpa-auth{margin-top:10px;padding:10px;border:1px dashed var(--dsw-alias-border-l2);border-radius:10px}
.mcpa-auth-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-weight:500}
.mcpa-auth-url{margin-top:6px;font-size:12px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.mcpa-overlay{position:fixed;inset:0;background:rgba(0,0,0,.42);z-index:1000;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box}
.mcpa-dialog{width:min(680px,100%);max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1));border:1px solid var(--dsw-alias-border-l2);border-radius:16px;padding:20px 22px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
.mcpa-dialog-head{display:flex;gap:12px;align-items:flex-start;justify-content:space-between}
.mcpa-dialog-title{font-size:17px;line-height:26px;font-weight:600;margin:0}
.mcpa-kv{display:flex;flex-direction:column;gap:6px;margin-top:4px}
.mcpa-kv-row{display:flex;gap:6px;align-items:center}
.mcpa-kv-row .mcpa-input{flex:1;min-width:0}
.mcpa-kv-key{flex:0 0 34%}
.mcpa-kv-remove{flex:none}
.mcpa-check{display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:13px}
.mcpa-check input{margin-top:3px}
.mcpa-preview{margin-top:6px;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);font-size:12px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.mcpa-import-textarea{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:18px;min-height:180px;white-space:pre;overflow:auto}
.mcpa-import-list{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.mcpa-import-item{border:1px solid var(--dsw-alias-border-l1);border-radius:9px;padding:8px 10px;background:var(--dsw-alias-bg-base)}
.mcpa-import-item-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.mcpa-import-item-name{font-weight:600;overflow-wrap:anywhere}
.mcpa-import-item-meta{margin-top:4px;color:var(--dsw-alias-label-secondary);font-size:12px;overflow-wrap:anywhere}
.mcpa-import-item-warning{margin-top:4px;color:var(--dsw-alias-state-warn-primary);font-size:12px;overflow-wrap:anywhere}
.mcpa-import-errors{margin:6px 0 0;padding-left:18px;color:var(--dsw-alias-state-error-primary);font-size:12px;overflow-wrap:anywhere}
.mcpa-radio{display:flex;gap:8px;align-items:flex-start;margin-top:8px;font-size:13px}
.mcpa-radio input{margin-top:3px}
.mcpa-radio-hint{margin:2px 0 0 24px;color:var(--dsw-alias-label-secondary);font-size:12px;overflow-wrap:anywhere}
.mcpa-offline .mcpa-tool{padding:10px 16px}
@media (max-width:640px){
  .mcpa-page{padding:16px 14px 32px}
  .mcpa-title{font-size:21px;line-height:28px}
  .mcpa-tool{flex-direction:column;gap:8px}
  .mcpa-tool-side{flex-direction:row;align-items:center;justify-content:space-between;width:100%}
  .mcpa-group-meta{margin-left:0}
  .mcpa-kv-row{flex-wrap:wrap}
  .mcpa-kv-key{flex:1 1 100%}
  .mcpa-dialog{padding:16px}
}
`

    /* -------------------------------------------------------------- primitives */
    function Switch({ checked, onChange, disabled, label }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked ? 'true' : 'false',
        'aria-label': label,
        title: label,
        className: 'mcpa-switch',
        disabled: Boolean(disabled),
        onClick: () => { if (!disabled) onChange(!checked) },
      })
    }

    function StatusChip({ server, t }) {
      const status = server?.status && typeof server.status === 'object' ? server.status : { state: 'unknown' }
      let label = t('statusUnknown')
      let tone = 'idle'
      let detail = ''
      switch (status.state) {
        case 'connected':
          label = t('statusConnected'); tone = 'ok'
          detail = typeof status.toolCount === 'number' ? t('statusTools', { count: status.toolCount }) : ''
          break
        case 'connecting':
          label = t('statusConnecting'); tone = 'warn'
          detail = typeof status.attempt === 'number' ? t('statusAttempt', { attempt: status.attempt }) : ''
          break
        case 'reconnecting':
          label = t('statusReconnecting'); tone = 'warn'
          detail = typeof status.attempt === 'number' ? t('statusAttempt', { attempt: status.attempt }) : ''
          break
        case 'waiting-credentials':
          label = t('statusWaitingCredentials'); tone = 'warn'; break
        case 'waiting-authorization':
          label = t('statusWaitingAuthorization'); tone = 'warn'; break
        case 'failed':
          label = t('statusFailed'); tone = 'error'; break
        case 'disabled':
          label = t('statusDisabled'); tone = 'idle'; break
        case 'closed':
          label = t('statusClosed'); tone = 'idle'; break
        default:
          label = t('statusUnknown'); tone = 'idle'
      }
      return h('span', { className: `mcpa-chip mcpa-chip--${tone}`, title: detail || label },
        h('span', { className: 'mcpa-dot', 'aria-hidden': 'true' }),
        label,
        detail ? h('span', null, ` · ${detail}`) : null,
      )
    }

    function ToolParams({ tool, t }) {
      const parameters = tool.parameters && typeof tool.parameters === 'object' ? tool.parameters : null
      if (!parameters) return null
      const properties = parameters.properties && typeof parameters.properties === 'object' ? parameters.properties : {}
      const keys = Object.keys(properties)
      if (keys.length === 0) return null
      const required = new Set(Array.isArray(parameters.required) ? parameters.required : [])
      return h('details', { className: 'mcpa-params' },
        h('summary', { className: 'mcpa-params-summary' }, t('paramsCount', { count: keys.length })),
        h('ul', { className: 'mcpa-params-list' }, keys.map((key) => {
          const prop = properties[key] && typeof properties[key] === 'object' ? properties[key] : {}
          const type = typeof prop.type === 'string'
            ? prop.type
            : (Array.isArray(prop.enum) ? 'enum' : (prop.anyOf || prop.oneOf ? 'any' : ''))
          return h('li', { key },
            h('code', null, key),
            type ? h('span', { className: 'mcpa-param-type' }, ` · ${type}`) : null,
            required.has(key) ? h('span', { className: 'mcpa-param-req' }, ` · ${t('required')}`) : null,
            typeof prop.description === 'string' && prop.description.length > 0
              ? h('span', { className: 'mcpa-param-desc' }, ` — ${prop.description}`)
              : null,
          )
        })),
      )
    }

    function NoteEditor({ tool, t, saving, onCancel, onSave }) {
      const [object, setObject] = useState(tool.note?.object ?? '')
      const [action, setAction] = useState(tool.note?.action ?? '')
      const [interaction, setInteraction] = useState(tool.note?.interaction ?? '')
      const [error, setError] = useState('')
      const submit = async () => {
        setError('')
        try {
          const ok = await onSave({ object, action, interaction })
          if (ok) onCancel()
        } catch (failure) {
          setError(messageOf(failure))
        }
      }
      return h('div', { className: 'mcpa-note' },
        h('p', { className: 'mcpa-note-hint' }, t('noteHint')),
        h('div', { className: 'mcpa-field' },
          h('label', { className: 'mcpa-label', htmlFor: `mcpa-note-object-${tool.name}` }, t('noteObject')),
          h('textarea', {
            id: `mcpa-note-object-${tool.name}`, className: 'mcpa-textarea', rows: 2,
            value: object, placeholder: t('noteObjectPlaceholder'),
            onChange: event => setObject(event.target.value),
          }),
        ),
        h('div', { className: 'mcpa-field' },
          h('label', { className: 'mcpa-label', htmlFor: `mcpa-note-action-${tool.name}` }, t('noteAction')),
          h('textarea', {
            id: `mcpa-note-action-${tool.name}`, className: 'mcpa-textarea', rows: 2,
            value: action, placeholder: t('noteActionPlaceholder'),
            onChange: event => setAction(event.target.value),
          }),
        ),
        h('div', { className: 'mcpa-field' },
          h('label', { className: 'mcpa-label', htmlFor: `mcpa-note-interaction-${tool.name}` }, t('noteInteraction')),
          h('textarea', {
            id: `mcpa-note-interaction-${tool.name}`, className: 'mcpa-textarea', rows: 2,
            value: interaction, placeholder: t('noteInteractionPlaceholder'),
            onChange: event => setInteraction(event.target.value),
          }),
        ),
        error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
        h('div', { className: 'mcpa-row-actions' },
          h('button', { type: 'button', className: 'mcpa-btn', onClick: onCancel }, t('cancel')),
          h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', disabled: saving, onClick: submit }, saving ? t('saving') : t('save')),
        ),
      )
    }

    function ToolRow({ tool, t, busy, onToggle, onSaveNote, onClearPolicy }) {
      const [editing, setEditing] = useState(false)
      return h('div', { className: 'mcpa-tool' },
        h('div', { className: 'mcpa-tool-main' },
          h('div', { className: 'mcpa-tool-title' },
            h('code', { className: 'mcpa-tool-name', title: tool.name }, tool.rawName),
          ),
          h('p', { className: 'mcpa-tool-desc', title: tool.description || undefined }, tool.description || t('noDescription')),
          h(ToolParams, { tool, t }),
          h('div', { className: 'mcpa-tool-links' },
            h('button', {
              type: 'button', className: 'mcpa-link', 'aria-expanded': editing ? 'true' : 'false',
              onClick: () => setEditing(value => !value),
            }, editing ? t('hideNote') : t('editNote')),
            tool.hasPolicy && !tool.approval
              ? h('button', { type: 'button', className: 'mcpa-link mcpa-link-danger', onClick: () => onClearPolicy(tool) }, t('clearPolicy'))
              : null,
          ),
          editing ? h(NoteEditor, {
            tool, t, saving: Boolean(busy[`note:${tool.name}`]),
            onCancel: () => setEditing(false),
            onSave: note => onSaveNote(tool, note),
          }) : null,
        ),
        h('div', { className: 'mcpa-tool-side' },
          h('span', { className: 'mcpa-side-label' }, tool.approval ? t('approvalOnShort') : t('approvalOffShort')),
          h(Switch, {
            checked: tool.approval, disabled: Boolean(busy[`tool:${tool.name}`]),
            label: t('approvalAria', { name: tool.rawName }),
            onChange: value => onToggle(tool, value),
          }),
        ),
      )
    }

    function OfflinePolicyRow({ policy, t, busy, onToggle, onClear }) {
      return h('div', { className: 'mcpa-tool' },
        h('div', { className: 'mcpa-tool-main' },
          h('div', { className: 'mcpa-tool-title' },
            h('code', { className: 'mcpa-tool-name' }, policy.name),
          ),
          h('div', { className: 'mcpa-tool-links' },
            h('button', { type: 'button', className: 'mcpa-link mcpa-link-danger', onClick: () => onClear(policy) }, t('offlineClear')),
          ),
        ),
        h('div', { className: 'mcpa-tool-side' },
          h('span', { className: 'mcpa-side-label' }, policy.enabled ? t('approvalOnShort') : t('approvalOffShort')),
          h(Switch, {
            checked: policy.enabled, disabled: Boolean(busy[`tool:${policy.name}`]),
            label: t('approvalAria', { name: policy.name }),
            onChange: value => onToggle(policy, value, true),
          }),
        ),
      )
    }

    function authorizationPhase(attempt, t) {
      if (!attempt || typeof attempt !== 'object') return ''
      switch (attempt.phase) {
        case 'starting': return t('authStarting')
        case 'waiting-browser': return t('authWaitingBrowser')
        case 'exchanging': return t('authExchanging')
        case 'committing': return t('authCommitting')
        case 'authorized': return t('authAuthorized')
        case 'cancelled': return t('authCancelled')
        case 'failed': return t('authFailed')
        default: return String(attempt.phase ?? '')
      }
    }

    function ServerCard({ server, t, busy, callbacks }) {
      const [confirming, setConfirming] = useState(false)
      const [probeMessage, setProbeMessage] = useState(null)
      const attempt = server.authorization
      const activeAttempt = attempt && ['starting', 'waiting-browser', 'exchanging', 'committing'].includes(attempt.phase)
      const oauthConfigured = Boolean(server.oauth) || Boolean(attempt)
      const status = server.status && typeof server.status === 'object' ? server.status : {}
      const errorText = typeof status.lastError === 'string' && status.lastError.length > 0 ? status.lastError : ''
      const cleanupError = typeof status.result?.cleanupError === 'string' ? status.result.cleanupError : ''
      const busyKey = key => Boolean(busy[`server:${server.name}:${key}`])
      const anyBusy = ['restart', 'probe', 'toggle', 'delete', 'auth'].some(key => busyKey(key))
      const transportLabel = server.transport === 'streamable-http' ? 'Streamable HTTP' : (server.transport === 'stdio' ? 'stdio' : '')

      const probe = async () => {
        setProbeMessage(null)
        const outcome = await callbacks.probe(server)
        if (outcome) setProbeMessage(outcome)
      }

      return h('div', { className: 'mcpa-card mcpa-server' },
        h('div', { className: 'mcpa-server-head' },
          h('span', { className: 'mcpa-server-name' }, server.name),
          transportLabel ? h('span', { className: 'mcpa-badge' }, transportLabel) : null,
          server.editable === false ? h('span', { className: 'mcpa-badge' }, t('serverReadonly')) : null,
          h(StatusChip, { server, t }),
        ),
        h('div', { className: 'mcpa-server-meta' },
          server.endpoint ? h('span', { className: 'mcpa-mono', title: server.endpoint }, server.endpoint) : null,
          server.editable !== false && server.enabled === false ? h('span', null, t('serverDisabled')) : null,
          server.toolLoading === 'on-demand' ? h('span', null, 'toolLoading: on-demand') : null,
          errorText ? h('span', { className: 'mcpa-error-text' }, t('lastError', { message: errorText })) : null,
          cleanupError ? h('span', { className: 'mcpa-error-text' }, t('probeCleanupFailed', { message: cleanupError })) : null,
        ),
        oauthConfigured ? h('div', { className: 'mcpa-auth' },
          h('div', { className: 'mcpa-auth-head' },
            h('span', null, t('authTitle')),
            attempt ? h('span', { className: 'mcpa-badge' }, authorizationPhase(attempt, t)) : null,
          ),
          attempt?.lastError ? h('div', { className: 'mcpa-inline-error' }, attempt.lastError) : null,
          attempt?.authorizationUrl ? h('div', { className: 'mcpa-auth-url' },
            h('div', null, t('authUrlLabel')),
            h('code', { className: 'mcpa-mono' }, attempt.authorizationUrl),
            h('div', { className: 'mcpa-row-actions' },
              h('button', {
                type: 'button', className: 'mcpa-btn',
                onClick: () => window.open(attempt.authorizationUrl, '_blank', 'noopener,noreferrer'),
              }, t('authOpen')),
            ),
          ) : null,
          h('div', { className: 'mcpa-server-actions' },
            activeAttempt
              ? h('button', {
                  type: 'button', className: 'mcpa-btn',
                  disabled: busyKey('auth'),
                  onClick: () => callbacks.cancelAuthorization(server, attempt),
                }, t('authCancel'))
              : h('button', {
                  type: 'button', className: 'mcpa-btn',
                  disabled: busyKey('auth'),
                  onClick: () => callbacks.startAuthorization(server),
                }, attempt?.phase === 'authorized' ? t('authStart') : (attempt?.phase === 'failed' || attempt?.phase === 'cancelled' ? t('authStart') : t('authStart'))),
            attempt?.phase === 'authorized'
              ? h('button', {
                  type: 'button', className: 'mcpa-btn mcpa-btn-danger',
                  disabled: busyKey('auth'),
                  onClick: () => callbacks.signOut(server),
                }, t('authSignOut'))
              : null,
          ),
        ) : null,
        h('div', { className: 'mcpa-server-actions' },
          h('button', {
            type: 'button', className: 'mcpa-btn',
            disabled: anyBusy,
            onClick: () => callbacks.restart(server),
          }, busyKey('restart') ? t('restartRunning') : t('serverRestart')),
          h('button', {
            type: 'button', className: 'mcpa-btn',
            disabled: anyBusy,
            onClick: probe,
          }, busyKey('probe') ? t('probeRunning') : t('serverProbe')),
          server.editable !== false ? h('button', {
            type: 'button', className: 'mcpa-btn',
            disabled: anyBusy,
            onClick: () => callbacks.edit(server),
          }, t('editServer')) : null,
          server.editable !== false ? h('button', {
            type: 'button', className: 'mcpa-btn',
            disabled: anyBusy,
            onClick: () => callbacks.toggleServer(server),
          }, busyKey('toggle') ? t('saving') : (server.enabled === false ? t('serverEnable') : t('serverDisable'))) : null,
          server.editable !== false ? (confirming
            ? h('span', { className: 'mcpa-row-actions' },
                h('button', {
                  type: 'button', className: 'mcpa-btn mcpa-btn-danger',
                  disabled: busyKey('delete'),
                  onClick: () => { setConfirming(false); callbacks.remove(server) },
                }, t('serverDeleteConfirm')),
                h('button', {
                  type: 'button', className: 'mcpa-btn',
                  disabled: busyKey('delete'),
                  onClick: () => setConfirming(false),
                }, t('serverDeleteCancel')),
              )
            : h('button', {
                type: 'button', className: 'mcpa-btn mcpa-btn-danger',
                disabled: anyBusy,
                onClick: () => setConfirming(true),
              }, t('serverDelete'))) : null,
        ),
        probeMessage ? h('div', { className: `mcpa-notice mcpa-notice--${probeMessage.ok ? 'ok' : 'error'}`, role: 'status' },
          h('span', { className: 'mcpa-notice-text' }, probeMessage.text),
          h('button', { type: 'button', className: 'mcpa-link mcpa-link-muted', onClick: () => setProbeMessage(null) }, t('noticeDismiss')),
        ) : null,
      )
    }

    function kvRowsFromObject(object) {
      if (!object || typeof object !== 'object') return []
      return Object.entries(object).map(([key, value]) => ({ key, value: String(value) }))
    }

    function rowsToObject(rows, field, t) {
      const out = {}
      for (const row of rows) {
        const key = String(row.key ?? '')
        const value = String(row.value ?? '')
        if (key === '' && value === '') continue
        if (key.trim() === '') throw new Error(`${field}: ${t('keyPlaceholder')}?`)
        out[key] = value
      }
      return out
    }

    function KeyValueEditor({ t, label, rows, setRows, idPrefix }) {
      const update = (index, patch) => setRows(rows.map((row, i) => i === index ? { ...row, ...patch } : row))
      return h('div', { className: 'mcpa-field' },
        h('span', { className: 'mcpa-label' }, label),
        h('div', { className: 'mcpa-kv' },
          rows.map((row, index) => h('div', { className: 'mcpa-kv-row', key: index },
            h('input', {
              className: 'mcpa-input mcpa-kv-key', 'aria-label': `${label} ${t('keyPlaceholder')}`,
              placeholder: t('keyPlaceholder'), value: row.key, spellCheck: false,
              onChange: event => update(index, { key: event.target.value }),
            }),
            h('input', {
              className: 'mcpa-input', 'aria-label': `${label} ${t('valuePlaceholder')}`,
              placeholder: t('valuePlaceholder'), value: row.value, spellCheck: false,
              type: row.value.includes('${credential:') ? 'text' : 'password',
              autoComplete: 'off',
              onChange: event => update(index, { value: event.target.value }),
            }),
            h('button', {
              type: 'button', className: 'mcpa-btn mcpa-btn-ghost mcpa-kv-remove',
              'aria-label': t('removeValue'), title: t('removeValue'),
              onClick: () => setRows(rows.filter((_row, i) => i !== index)),
            }, '×'),
          )),
        ),
        h('div', { className: 'mcpa-row-actions' },
          h('button', {
            type: 'button', className: 'mcpa-link',
            onClick: () => setRows([...rows, { key: '', value: '' }]),
          }, `+ ${t('addValue')}`),
        ),
        h('p', { className: 'mcpa-field-hint' }, t('secretHint')),
      )
    }

    function ServerForm({ t, initialName, onClose, onSaved, notify }) {
      const editing = typeof initialName === 'string' && initialName.length > 0
      const [loading, setLoading] = useState(editing)
      const [loadError, setLoadError] = useState('')
      const [name, setName] = useState(initialName ?? '')
      const [transport, setTransport] = useState('stdio')
      const [command, setCommand] = useState('')
      const [argsText, setArgsText] = useState('')
      const [cwd, setCwd] = useState('')
      const [url, setUrl] = useState('')
      const [envRows, setEnvRows] = useState([])
      const [headerRows, setHeaderRows] = useState([])
      const [oauthEnabled, setOauthEnabled] = useState(false)
      const [credentialKey, setCredentialKey] = useState('')
      const [clientId, setClientId] = useState('')
      const [scope, setScope] = useState('')
      const [enabled, setEnabled] = useState(true)
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState('')
      const dialogRef = useRef(null)

      useEffect(() => {
        if (!editing) return undefined
        let cancelled = false
        readServerConfig(initialName).then((config) => {
          if (cancelled) return
          const c = config && typeof config === 'object' ? config : {}
          setName(initialName)
          setTransport(c.transport === 'streamable-http' ? 'streamable-http' : 'stdio')
          setCommand(typeof c.command === 'string' ? c.command : '')
          setArgsText(Array.isArray(c.args) ? c.args.join('\n') : '')
          setCwd(typeof c.cwd === 'string' ? c.cwd : '')
          setUrl(typeof c.url === 'string' ? c.url : '')
          setEnvRows(kvRowsFromObject(c.env))
          setHeaderRows(kvRowsFromObject(c.headers))
          const oauth = c.oauth && typeof c.oauth === 'object'
          setOauthEnabled(Boolean(oauth))
          setCredentialKey(oauth?.credentialKey ?? '')
          setClientId(oauth?.clientId ?? '')
          setScope(oauth?.scope ?? '')
          setEnabled(c.enabled !== false)
          setLoading(false)
        }).catch((failure) => {
          if (cancelled) return
          setLoadError(messageOf(failure))
          setLoading(false)
        })
        return () => { cancelled = true }
      }, [editing, initialName])

      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape' && !saving) {
            event.stopPropagation()
            onClose()
          }
        }
        document.addEventListener('keydown', onKey, true)
        return () => document.removeEventListener('keydown', onKey, true)
      }, [saving, onClose])

      const submit = async (event) => {
        if (event?.preventDefault) event.preventDefault()
        setError('')
        const trimmedName = name.trim()
        if (!/^[A-Za-z0-9_-]{1,32}$/.test(trimmedName)) { setError(t('formInvalidName')); return }
        let draft
        try {
          if (transport === 'stdio') {
            if (!command.trim()) throw new Error(t('formInvalidCommand'))
            draft = {
              name: trimmedName, transport, command: command.trim(),
              args: argsText.split('\n').map(line => line.trim()).filter(line => line.length > 0),
              env: rowsToObject(envRows, t('fieldEnv'), t), cwd: cwd.trim(),
            }
          } else {
            let parsed
            try { parsed = new URL(url.trim()) } catch { throw new Error(t('formInvalidUrl')) }
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error(t('formInvalidUrl'))
            draft = {
              name: trimmedName, transport, url: url.trim(),
              headers: rowsToObject(headerRows, t('fieldHeaders'), t),
            }
            if (oauthEnabled) {
              if (!credentialKey.trim().startsWith('mcp-client/')) throw new Error(t('formInvalidOAuth'))
              draft.oauth = { enabled: true, credentialKey: credentialKey.trim(), clientId: clientId.trim(), scope: scope.trim() }
            }
          }
          draft.enabled = enabled
        } catch (failure) {
          setError(messageOf(failure))
          return
        }
        setSaving(true)
        try {
          await runAction('saveServer', { draft, originalName: editing ? initialName : null })
          notify('ok', t('serverSaved'))
          onSaved()
          onClose()
        } catch (failure) {
          setError(messageOf(failure))
        } finally {
          setSaving(false)
        }
      }

      if (loading) {
        return h('div', { className: 'mcpa-overlay' },
          h('div', { className: 'mcpa-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('editTitle', { name: initialName }) },
            h('div', { className: 'mcpa-center' }, t('loading')),
          ),
        )
      }

      return h('div', {
        className: 'mcpa-overlay',
        onMouseDown: (event) => { if (event.target === event.currentTarget && !saving) onClose() },
      },
        h('form', {
          className: 'mcpa-dialog', role: 'dialog', 'aria-modal': 'true',
          'aria-labelledby': 'mcpa-dialog-title', onSubmit: submit,
          ref: dialogRef,
        },
          h('div', { className: 'mcpa-dialog-head' },
            h('h2', { className: 'mcpa-dialog-title', id: 'mcpa-dialog-title' }, editing ? t('editTitle', { name: initialName }) : t('addTitle')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-ghost', 'aria-label': t('close'), onClick: onClose, disabled: saving }, '×'),
          ),
          loadError ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, t('loadFailed', { message: loadError })) : null,
          h('div', { className: 'mcpa-field' },
            h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-name' }, t('fieldName')),
            h('input', {
              id: 'mcpa-server-name', className: 'mcpa-input', value: name,
              onChange: event => setName(event.target.value), autoFocus: true,
              autoComplete: 'off', spellCheck: false,
            }),
            h('p', { className: 'mcpa-field-hint' }, t('fieldNameHint')),
          ),
          h('div', { className: 'mcpa-field' },
            h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-transport' }, t('fieldTransport')),
            h('select', {
              id: 'mcpa-server-transport', className: 'mcpa-select', value: transport,
              onChange: event => setTransport(event.target.value),
            },
              h('option', { value: 'stdio' }, t('fieldStdio')),
              h('option', { value: 'streamable-http' }, t('fieldHttp')),
            ),
          ),
          transport === 'stdio' ? h(React.Fragment, null,
            h('div', { className: 'mcpa-field' },
              h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-command' }, t('fieldCommand')),
              h('input', {
                id: 'mcpa-server-command', className: 'mcpa-input', value: command,
                onChange: event => setCommand(event.target.value), spellCheck: false, autoComplete: 'off',
              }),
              h('p', { className: 'mcpa-field-hint' }, t('fieldCommandHint')),
            ),
            h('div', { className: 'mcpa-field' },
              h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-args' }, t('fieldArgs')),
              h('textarea', {
                id: 'mcpa-server-args', className: 'mcpa-textarea', rows: 3, value: argsText,
                onChange: event => setArgsText(event.target.value), spellCheck: false,
              }),
            ),
            h(KeyValueEditor, { t, label: t('fieldEnv'), rows: envRows, setRows: setEnvRows }),
            h('div', { className: 'mcpa-field' },
              h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-cwd' }, t('fieldCwd')),
              h('input', {
                id: 'mcpa-server-cwd', className: 'mcpa-input', value: cwd,
                onChange: event => setCwd(event.target.value), spellCheck: false, autoComplete: 'off',
              }),
            ),
          ) : h(React.Fragment, null,
            h('div', { className: 'mcpa-field' },
              h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-url' }, t('fieldUrl')),
              h('input', {
                id: 'mcpa-server-url', className: 'mcpa-input', value: url,
                onChange: event => setUrl(event.target.value), spellCheck: false, autoComplete: 'off',
              }),
            ),
            h(KeyValueEditor, { t, label: t('fieldHeaders'), rows: headerRows, setRows: setHeaderRows }),
            h('label', { className: 'mcpa-check' },
              h('input', {
                type: 'checkbox', checked: oauthEnabled,
                onChange: event => setOauthEnabled(event.target.checked),
              }),
              h('span', null, t('fieldOAuth')),
            ),
            oauthEnabled ? h(React.Fragment, null,
              h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-oauth-key' }, t('fieldOAuthKey')),
                h('input', {
                  id: 'mcpa-server-oauth-key', className: 'mcpa-input', value: credentialKey,
                  placeholder: 'mcp-client/my-server', spellCheck: false, autoComplete: 'off',
                  onChange: event => setCredentialKey(event.target.value),
                }),
                h('p', { className: 'mcpa-field-hint' }, t('fieldOAuthKeyHint')),
              ),
              h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-oauth-client' }, t('fieldOAuthClient')),
                h('input', {
                  id: 'mcpa-server-oauth-client', className: 'mcpa-input', value: clientId,
                  onChange: event => setClientId(event.target.value), spellCheck: false, autoComplete: 'off',
                }),
              ),
              h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-oauth-scope' }, t('fieldOAuthScope')),
                h('input', {
                  id: 'mcpa-server-oauth-scope', className: 'mcpa-input', value: scope,
                  onChange: event => setScope(event.target.value), spellCheck: false, autoComplete: 'off',
                }),
              ),
            ) : null,
          ),
          h('label', { className: 'mcpa-check' },
            h('input', { type: 'checkbox', checked: enabled, onChange: event => setEnabled(event.target.checked) }),
            h('span', null, t('fieldEnabled')),
          ),
          error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
          h('div', { className: 'mcpa-row-actions' },
            h('button', { type: 'button', className: 'mcpa-btn', onClick: onClose, disabled: saving }, t('cancel')),
            h('button', { type: 'submit', className: 'mcpa-btn mcpa-btn-primary', disabled: saving }, saving ? t('savingServer') : t('saveServer')),
          ),
        ),
      )
    }

    async function readServerConfig(name) {
      const data = await runAction('getServer', { name })
      return data.config
    }

    function JsonImportForm({ t, onClose, onImported }) {
      const [text, setText] = useState('')
      const [preview, setPreview] = useState(null)
      const [parsing, setParsing] = useState(false)
      const [importing, setImporting] = useState(false)
      const [mode, setMode] = useState('skip')
      const [error, setError] = useState('')
      const fileRef = useRef(null)

      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape' && !importing) { event.stopPropagation(); onClose() }
        }
        document.addEventListener('keydown', onKey, true)
        return () => document.removeEventListener('keydown', onKey, true)
      }, [importing, onClose])

      const updateText = (value) => {
        setText(value)
        setPreview(null)
        setError('')
      }

      const readFile = async (file) => {
        if (!file) return
        if (!/\.json$/i.test(file.name)) { setError(t('importFileBadExt')); return }
        if (file.size > 256 * 1024) { setError(t('importFileTooBig')); return }
        try { updateText(await file.text()) }
        catch (failure) { setError(t('importFileReadFailed', { message: messageOf(failure) })) }
      }

      const check = async () => {
        setError('')
        setParsing(true)
        try {
          const data = await runAction('previewJsonImport', { json: text })
          setPreview(data)
        } catch (failure) {
          setPreview(null)
          setError(messageOf(failure))
        } finally { setParsing(false) }
      }

      const submit = async () => {
        setError('')
        setImporting(true)
        try {
          const data = await runAction('importServers', { json: text, mode })
          onImported(data)
          onClose()
        } catch (failure) {
          setError(messageOf(failure))
        } finally { setImporting(false) }
      }

      const servers = preview?.servers ?? []
      const conflicts = preview?.conflicts ?? []
      const errors = preview?.errors ?? []
      const conflictSet = new Set(conflicts)
      const willChange = servers.length - (mode === 'skip' ? conflicts.length : 0)
      const canImport = preview !== null && errors.length === 0 && servers.length > 0 && willChange > 0
      const formatLabel = preview?.format === 'mcpServers'
        ? t('importFormatMcpServers')
        : preview?.format === 'servers' ? t('importFormatServers') : preview?.format === 'map' ? t('importFormatMap') : ''

      return h('div', {
        className: 'mcpa-overlay',
        onMouseDown: event => { if (event.target === event.currentTarget && !importing) onClose() },
      },
        h('div', {
          className: 'mcpa-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mcpa-import-title',
        },
          h('div', { className: 'mcpa-dialog-head' },
            h('h2', { className: 'mcpa-dialog-title', id: 'mcpa-import-title' }, t('importTitle')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-ghost', 'aria-label': t('close'), onClick: onClose, disabled: importing }, '×'),
          ),
          h('p', { className: 'mcpa-field-hint', style: { marginTop: '6px' } }, t('importHint')),
          h('div', { className: 'mcpa-field' },
            h('label', { className: 'mcpa-label', htmlFor: 'mcpa-import-text' }, t('importPaste')),
            h('textarea', {
              id: 'mcpa-import-text', className: 'mcpa-textarea mcpa-import-textarea', rows: 10, value: text,
              placeholder: t('importPlaceholder'), spellCheck: false, autoComplete: 'off',
              onChange: event => updateText(event.target.value),
              onDragOver: event => event.preventDefault(),
              onDrop: (event) => { event.preventDefault(); const file = event.dataTransfer?.files?.[0]; if (file) readFile(file) },
            }),
            h('p', { className: 'mcpa-field-hint' }, t('importFileHint')),
            h('div', { className: 'mcpa-row-actions' },
              h('input', {
                type: 'file', accept: '.json,application/json', style: { display: 'none' }, ref: fileRef,
                onChange: (event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) readFile(file) },
              }),
              h('button', { type: 'button', className: 'mcpa-btn', disabled: importing || parsing, onClick: () => fileRef.current?.click() }, t('importFile')),
              h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', disabled: parsing || importing || text.trim().length === 0, onClick: check }, parsing ? t('importChecking') : t('importCheck')),
            ),
          ),
          error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
          preview ? h(React.Fragment, null,
            h('div', { className: 'mcpa-preview' }, `${t('importFormat', { format: formatLabel })}${servers.length ? ` · ${t('importSummary', { count: servers.length })}` : ''}`),
            errors.length > 0 ? h('div', { className: 'mcpa-inline-error', role: 'alert' },
              h('div', null, t('importErrorsTitle', { count: errors.length })),
              h('ul', { className: 'mcpa-import-errors' }, errors.map((item, index) => h('li', { key: index }, h('code', { className: 'mcpa-mono' }, item.path), ` — ${item.message}`))),
            ) : null,
            servers.length > 0 ? h('div', { className: 'mcpa-import-list' }, servers.map(server => h('div', { className: 'mcpa-import-item', key: server.name },
              h('div', { className: 'mcpa-import-item-head' },
                h('span', { className: 'mcpa-import-item-name' }, server.name),
                h('span', { className: 'mcpa-badge' }, server.transport === 'streamable-http' ? 'Streamable HTTP' : 'stdio'),
                conflictSet.has(server.name) ? h('span', { className: 'mcpa-chip mcpa-chip--warn' }, t('importExisting')) : h('span', { className: 'mcpa-chip mcpa-chip--ok' }, t('importNew')),
                server.enabled === false ? h('span', { className: 'mcpa-badge' }, t('serverDisabled')) : null,
              ),
              h('div', { className: 'mcpa-import-item-meta' }, h('span', { className: 'mcpa-mono' }, server.endpoint || '—'),
                server.envKeys?.length || server.headerKeys?.length
                  ? ` · ${t('importFields', { env: server.envKeys?.length ?? 0, headers: server.headerKeys?.length ?? 0 })}` : ''),
              conflictSet.has(server.name) && mode === 'overwrite' ? h('div', { className: 'mcpa-import-item-warning' }, t('importOverwrite')) : null,
              (server.warnings ?? []).map((warning, index) => h('div', { className: 'mcpa-import-item-warning', key: index }, warning)),
            ))) : null,
            conflicts.length > 0 && errors.length === 0 ? h('div', { className: 'mcpa-field', role: 'radiogroup', 'aria-label': t('importModeSkip') },
              h('label', { className: 'mcpa-radio' },
                h('input', { type: 'radio', name: 'mcpa-import-mode', checked: mode === 'skip', onChange: () => setMode('skip') }),
                h('span', null, t('importModeSkip')),
              ),
              h('label', { className: 'mcpa-radio' },
                h('input', { type: 'radio', name: 'mcpa-import-mode', checked: mode === 'overwrite', onChange: () => setMode('overwrite') }),
                h('span', null, t('importModeOverwrite')),
              ),
              h('p', { className: 'mcpa-radio-hint' }, mode === 'skip' ? t('importConflictSkipHint') : t('importConflictOverwriteHint')),
            ) : null,
            (preview.warnings ?? []).length > 0 ? h('div', { className: 'mcpa-inline-error', role: 'note' },
              h('div', null, t('importWarningsTitle', { count: preview.warnings.length })),
              h('ul', { className: 'mcpa-import-errors', style: { color: 'var(--dsw-alias-state-warn-primary)' } }, preview.warnings.map((warning, index) => h('li', { key: index }, warning))),
            ) : null,
            h('p', { className: 'mcpa-field-hint' }, t('importCredentialHint')),
            errors.length === 0 && servers.length > 0 && willChange <= 0
              ? h('div', { className: 'mcpa-inline-error', role: 'status' }, t('importNoNew')) : null,
          ) : null,
          h('div', { className: 'mcpa-row-actions' },
            h('button', { type: 'button', className: 'mcpa-btn', onClick: onClose, disabled: importing }, t('cancel')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', disabled: !canImport || importing || parsing, onClick: submit },
              importing ? t('importImporting') : (mode === 'overwrite' && conflicts.length > 0 ? t('importConfirmOverwrite') : t('importConfirm'))),
          ),
        ),
      )
    }

    /* ---------------------------------------------------------------- page */
    function ManagerPage(props) {
      const t = props.t
      const [state, setState] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [tab, setTab] = useState('tools')
      const [query, setQuery] = useState('')
      const [notice, setNotice] = useState(null)
      const [busy, setBusy] = useState({})
      const [editing, setEditing] = useState(null)
      const [jsonOpen, setJsonOpen] = useState(false)
      const stateRef = useRef(null)
      stateRef.current = state

      const notify = useCallback((kind, text) => {
        setNotice({ kind, text, at: Date.now() })
      }, [])

      const refresh = useCallback(async (silent) => {
        if (!silent) setLoading(true)
        try {
          const data = await readState()
          setState(data)
          setLoadError('')
        } catch (failure) {
          if (!silent) setLoadError(messageOf(failure))
        } finally {
          if (!silent) setLoading(false)
        }
      }, [])

      useEffect(() => {
        refresh(false)
        const timer = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          refresh(true)
        }, 4000)
        return () => clearInterval(timer)
      }, [refresh])

      useEffect(() => {
        if (!notice || notice.kind !== 'ok') return undefined
        const timer = setTimeout(() => setNotice(current => current === notice ? null : current), 4500)
        return () => clearTimeout(timer)
      }, [notice])

      const withBusy = useCallback(async (key, operation) => {
        setBusy(current => ({ ...current, [key]: true }))
        try { return await operation() } finally {
          setBusy(current => {
            const next = { ...current }
            delete next[key]
            return next
          })
        }
      }, [])

      const fail = useCallback((failure) => {
        notify('error', t('actionFailed', { message: messageOf(failure) }))
      }, [notify, t])

      const toggleTool = useCallback(async (tool, enabled) => {
        try {
          await withBusy(`tool:${tool.name}`, () => runAction('setApproval', { toolName: tool.name, enabled }))
          notify('ok', enabled ? t('approvalEnabled') : t('approvalDisabled'))
          await refresh(true)
        } catch (failure) { fail(failure) }
      }, [withBusy, notify, refresh, fail, t])

      const saveNote = useCallback(async (tool, note) => {
        try {
          await withBusy(`note:${tool.name}`, () => runAction('setNote', { toolName: tool.name, note }))
          notify('ok', t('noteSaved'))
          await refresh(true)
          return true
        } catch (failure) { fail(failure); return false }
      }, [withBusy, notify, refresh, fail, t])

      const clearPolicy = useCallback(async (tool) => {
        try {
          await withBusy(`tool:${tool.name}`, () => runAction('clearPolicy', { toolName: tool.name }))
          notify('ok', t('clearPolicyDone'))
          await refresh(true)
        } catch (failure) { fail(failure) }
      }, [withBusy, notify, refresh, fail, t])

      const serverBusy = useCallback(async (server, key, operation) => {
        return withBusy(`server:${server.name}:${key}`, operation)
      }, [withBusy])

      const callbacks = useMemo(() => ({
        restart: async (server) => {
          try {
            await serverBusy(server, 'restart', () => runAction('restartServer', { name: server.name }))
            notify('ok', t('serverRestarted'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
        probe: async (server) => {
          try {
            const data = await serverBusy(server, 'probe', () => runAction('probeServer', { name: server.name }))
            const result = data.result ?? {}
            if (result.ok) {
              return {
                ok: true,
                text: (result.truncated ? t('probeOkTruncated') : t('probeOk'))
                  .replace('{count}', String(result.toolNames?.length ?? 0))
                  .replace('{ms}', String(result.durationMs ?? 0)),
              }
            }
            return {
              ok: false,
              text: t('probeFailed', { stage: result.stage ?? '?', message: result.message ?? '' })
                + (result.cleanupError ? ` ${t('probeCleanupFailed', { message: result.cleanupError })}` : ''),
            }
          } catch (failure) { fail(failure); return null }
        },
        edit: (server) => setEditing({ name: server.name }),
        toggleServer: async (server) => {
          const enabled = server.enabled === false
          try {
            await serverBusy(server, 'toggle', () => runAction('setServerEnabled', { name: server.name, enabled }))
            notify('ok', enabled ? t('serverEnabled') : t('serverDisabledDone'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
        remove: async (server) => {
          try {
            await serverBusy(server, 'delete', () => runAction('removeServer', { name: server.name }))
            notify('ok', t('serverDeleted'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
        startAuthorization: async (server) => {
          try {
            await serverBusy(server, 'auth', () => runAction('startAuthorization', { name: server.name }))
            notify('ok', t('authStarted'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
        cancelAuthorization: async (server, attempt) => {
          try {
            await serverBusy(server, 'auth', () => runAction('cancelAuthorization', { name: server.name, id: attempt.id }))
            notify('ok', t('authCancelledDone'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
        signOut: async (server) => {
          try {
            await serverBusy(server, 'auth', () => runAction('signOut', { name: server.name }))
            notify('ok', t('authSignedOut'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
      }), [serverBusy, notify, refresh, fail, t])

      const groups = useMemo(() => {
        if (!state) return []
        const needle = query.trim().toLowerCase()
        const filtered = state.tools.filter((tool) => {
          if (needle.length === 0) return true
          return `${tool.name}\n${tool.rawName}\n${tool.server ?? ''}\n${tool.description}`.toLowerCase().includes(needle)
        })
        const map = new Map()
        for (const tool of filtered) {
          const key = tool.server ?? 'mcp'
          if (!map.has(key)) map.set(key, [])
          map.get(key).push(tool)
        }
        return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
      }, [state, query])

      const serverByName = useMemo(() => {
        const map = new Map()
        for (const server of state?.servers ?? []) map.set(server.name, server)
        return map
      }, [state])

      const header = h('div', { className: 'mcpa-head' },
        h('div', null,
          h('h1', { className: 'mcpa-title' }, t('title')),
          h('p', { className: 'mcpa-sub' }, t('subtitle')),
        ),
        h('div', { className: 'mcpa-head-actions' },
          h('button', { type: 'button', className: 'mcpa-btn', onClick: () => refresh(false), disabled: loading }, t('refresh')),
        ),
      )

      const tabs = h('div', { className: 'mcpa-tabs', role: 'tablist', 'aria-label': t('title') },
        h('button', {
          type: 'button', role: 'tab', className: 'mcpa-tab',
          'aria-selected': tab === 'tools' ? 'true' : 'false',
          onClick: () => setTab('tools'),
        }, t('tabTools'), state ? h('span', { className: 'mcpa-tab-count' }, String(state.tools.length)) : null),
        h('button', {
          type: 'button', role: 'tab', className: 'mcpa-tab',
          'aria-selected': tab === 'servers' ? 'true' : 'false',
          onClick: () => setTab('servers'),
        }, t('tabServers'), state ? h('span', { className: 'mcpa-tab-count' }, String(state.servers.length)) : null),
      )

      let body = null
      if (loading && !state) {
        body = h('div', { className: 'mcpa-center', role: 'status' }, t('loading'))
      } else if (loadError && !state) {
        body = h('div', { className: 'mcpa-info' },
          h('p', { role: 'alert' }, t('loadFailed', { message: loadError })),
          h('div', { className: 'mcpa-row-actions' },
            h('button', { type: 'button', className: 'mcpa-btn', onClick: () => refresh(false) }, t('retry')),
          ),
        )
      } else if (state) {
        const warnings = []
        if (state.storeLoadError) warnings.push(h('div', { className: 'mcpa-notice mcpa-notice--warn', role: 'status' }, h('span', { className: 'mcpa-notice-text' }, t('configWarning'))))
        if (state.memoryOnly) warnings.push(h('div', { className: 'mcpa-notice mcpa-notice--warn', role: 'status' }, h('span', { className: 'mcpa-notice-text' }, t('memoryOnlyWarning'))))
        if (state.hasManager === false) {
          warnings.push(h('div', { className: 'mcpa-notice mcpa-notice--warn', role: 'status' }, h('span', { className: 'mcpa-notice-text' }, `${t('unsupportedTitle')} ${t('unsupportedHint')}`)))
        }

        if (tab === 'tools') {
          const enabledCount = state.tools.filter(tool => tool.approval).length
          body = h(React.Fragment, null,
            ...warnings,
            h('div', { className: 'mcpa-info' },
              h('p', null, t('toolsInfo')),
              h('p', null, t('toolsInfoTwo')),
              h('p', { className: 'mcpa-info-warning' }, t('toolsInfoAccessMode')),
            ),
            h('div', { className: 'mcpa-search' },
              h('input', {
                type: 'search', className: 'mcpa-input mcpa-search-input', value: query,
                placeholder: t('searchPlaceholder'), 'aria-label': t('searchPlaceholder'),
                onChange: event => setQuery(event.target.value),
              }),
              query.length > 0 ? h('button', { type: 'button', className: 'mcpa-btn', onClick: () => setQuery('') }, t('searchClear')) : null,
              h('span', { className: 'mcpa-side-label' }, t('toolsSummary', { tools: state.tools.length, enabled: enabledCount })),
            ),
            state.tools.length === 0
              ? h('div', { className: 'mcpa-section' }, h('div', { className: 'mcpa-card' },
                  h('div', { className: 'mcpa-empty' },
                    h('div', { className: 'mcpa-empty-title' }, t('noTools')),
                    h('div', null, t('noToolsHint')),
                    h('div', { className: 'mcpa-row-actions' },
                      h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', onClick: () => setTab('servers') }, t('tabServers')),
                    ),
                  ),
                ))
              : (groups.length === 0
                ? h('div', { className: 'mcpa-section' }, h('div', { className: 'mcpa-card' }, h('div', { className: 'mcpa-empty' },
                    h('div', { className: 'mcpa-empty-title' }, t('toolSearchEmpty', { query: query.trim() })),
                    h('button', { type: 'button', className: 'mcpa-link', onClick: () => setQuery('') }, t('searchClear')),
                  )))
                : h('div', { className: 'mcpa-section' }, groups.map(([serverName, tools]) => {
                    const server = serverByName.get(serverName)
                    const groupEnabled = tools.filter(tool => tool.approval).length
                    return h('div', { className: 'mcpa-card', key: serverName },
                      h('div', { className: 'mcpa-group-head' },
                        h('span', { className: 'mcpa-group-name' }, serverName),
                        server ? h(StatusChip, { server, t }) : h('span', { className: 'mcpa-chip mcpa-chip--idle' }, t('statusUnknown')),
                        h('span', { className: 'mcpa-group-meta' }, t('toolsSummary', { tools: tools.length, enabled: groupEnabled })),
                      ),
                      tools.map(tool => h(ToolRow, {
                        key: tool.name, tool, t, busy,
                        onToggle: toggleTool, onSaveNote: saveNote, onClearPolicy: clearPolicy,
                      })),
                    )
                  }))),
            state.offlinePolicies && state.offlinePolicies.length > 0 ? h('div', { className: 'mcpa-section' },
              h('div', { className: 'mcpa-section-head' },
                h('h2', { className: 'mcpa-section-title' }, t('offlineTitle', { count: state.offlinePolicies.length })),
              ),
              h('div', { className: 'mcpa-info' }, h('p', null, t('offlineHint'))),
              h('div', { className: 'mcpa-card mcpa-offline' },
                state.offlinePolicies.map(policy => h(OfflinePolicyRow, {
                  key: policy.name, policy, t, busy,
                  onToggle: toggleTool, onClear: clearPolicy,
                })),
              ),
            ) : null,
          )
        } else {
          body = h(React.Fragment, null,
            ...warnings,
            h('div', { className: 'mcpa-info' }, h('p', null, t('serversInfo'))),
            h('div', { className: 'mcpa-section' },
              h('div', { className: 'mcpa-section-head' },
                h('h2', { className: 'mcpa-section-title' }, t('serversSummary', { count: state.servers.length })),
                h('div', { className: 'mcpa-head-actions' },
                  h('button', { type: 'button', className: 'mcpa-btn', onClick: () => setJsonOpen(true) }, t('importJson')),
                  h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', onClick: () => setEditing({ name: null }) }, `+ ${t('addServer')}`),
                ),
              ),
              state.servers.length === 0
                ? h('div', { className: 'mcpa-card' }, h('div', { className: 'mcpa-empty' },
                    h('div', { className: 'mcpa-empty-title' }, t('noServers')),
                    h('div', null, t('noServersHint')),
                  ))
                : state.servers.map(server => h(ServerCard, {
                    key: server.name, server, t, busy, callbacks,
                  })),
            ),
          )
        }
      }

      return h('div', { className: 'mcpa-page' },
        h('style', null, CSS),
        h('div', { className: 'mcpa-wrap' },
          header,
          tabs,
          notice ? h('div', { className: `mcpa-notice mcpa-notice--${notice.kind}`, role: notice.kind === 'error' ? 'alert' : 'status' },
            h('span', { className: 'mcpa-notice-text' }, notice.text),
            h('button', { type: 'button', className: 'mcpa-link mcpa-link-muted', onClick: () => setNotice(null), 'aria-label': t('noticeDismiss') }, '×'),
          ) : null,
          body,
          h('div', { className: 'mcpa-footer' }, t('footer')),
        ),
        editing ? h(ServerForm, {
          key: editing.name ?? '__add__',
          t, initialName: editing.name ?? null,
          onClose: () => setEditing(null),
          onSaved: () => { refresh(true) },
          notify,
        }) : null,
        jsonOpen ? h(JsonImportForm, {
          t,
          onClose: () => setJsonOpen(false),
          onImported: (result) => {
            const added = result.imported?.length ?? 0
            const replaced = result.overwritten?.length ?? 0
            const skipped = result.skipped?.length ?? 0
            notify('ok', result.changed ? t('importResult', { added, overwritten: replaced, skipped }) : t('importAllSkipped'))
            refresh(true)
          },
        }) : null,
      )
    }

    function ManagerIcon(props) {
      const size = typeof props?.size === 'number' ? props.size : 18
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': 'true', focusable: 'false',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
        h('rect', { x: 4, y: 4, width: 16, height: 16, rx: 4 }),
        h('path', { d: 'M8.5 10.2l1.6 1.8-1.6 1.8' }),
        h('path', { d: 'M12.5 14h3' }),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'mcp-approval-manager: locale dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: NS, locale: NS,
        }, ManagerPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: NS, order: 30, locale: NS,
          label: () => t('panel'),
        }, ManagerIcon))
      },
    }
  },
})
