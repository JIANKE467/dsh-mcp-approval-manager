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
      subtitle: '连接 AI 可以使用的服务，并决定哪些操作需要先经过你同意。',
      tabTools: '权限管理',
      tabServers: '服务管理',
      refresh: '刷新',
      loading: '正在读取 MCP 服务与审批策略…',
      loadFailed: '无法读取管理数据：{message}',
      retry: '重试',
      searchPlaceholder: '搜索工具、服务或说明…',
      toolsSummary: '{tools} 个工具 · {enabled} 个每次先问我',
      serversSummary: '{count} 个服务',
      noTools: '当前没有已注册的 MCP 工具',
      noToolsHint: '先到“服务管理”连接一个服务，AI 才能使用它提供的工具。',
      noServers: '还没有 MCP 服务',
      noServersHint: '点击“添加服务”，粘贴服务提供的配置即可开始。',
      addServer: '添加服务',
      editServer: '编辑',
      serverSettings: '编辑服务',
      close: '关闭',
      approvalSwitchShort: '调用前审批',
      approvalOnShort: '每次先问我',
      approvalOffShort: '直接使用',
      approvalAria: '对工具 {name} 开启调用前人工审批',
      approvalEnabled: '已设为：每次先问我',
      approvalDisabled: '已设为：直接使用',
      clearPolicy: '清除策略',
      clearPolicyDone: '已清除这个工具的设置',
      editNote: 'AI 问你时显示什么',
      hideNote: '收起设置',
      noteTitle: 'AI 问你时显示什么（可选）',
      noteHint: '不填写也可以：会自动显示工具说明、本次参数和影响提醒。想用自己的话说明时，可用 {{参数名}} 引用本次调用的参数；敏感值会自动隐藏。',
      noteObject: '涉及内容',
      noteObjectPlaceholder: '例如：仓库 {{owner}}/{{repo}} 的 issue #{{issue_number}}',
      noteAction: '它会做什么',
      noteActionPlaceholder: '例如：以当前用户身份在该 issue 下添加一条评论',
      noteInteraction: '可能的影响',
      noteInteractionPlaceholder: '例如：评论会公开发布到 GitHub，并可能通知该 issue 的关注者',
      noteSaved: '确认提示内容已保存',
      save: '保存',
      saving: '保存中…',
      cancel: '取消',
      noteEmpty: '留空时，确认提示会自动使用工具说明和本次参数，并提醒你影响说明尚未填写。',
      paramsCount: '输入参数（{count}）',
      paramsNone: '无参数',
      required: '必填',
      noDescription: '（该工具没有提供说明）',
      offlineTitle: '暂时不在线的工具设置（{count}）',
      offlineHint: '这些工具暂时不在线，原来的开关和说明仍会保留。重新连接后会继续生效。',
      offlineClear: '清除',
      offlineCleared: '已清除该工具设置',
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
      serversInfo: '这里管理 DSH MCP 管理器中的全局服务。凭据请写成 ${credential:名称} 引用 DSH 凭据，或使用 OAuth。',
      serverReadonly: '由插件注册，只读',
      serverDisabled: '已停用',
      serverEnable: '重新启用',
      serverDisable: '暂停使用',
      serverEnabled: '已重新启用该服务',
      serverDisabledDone: '已暂停该服务',
      serverRestart: '重新连接',
      serverRestarted: '已重新连接',
      serverProbe: '测试连接',
      serverDelete: '删除',
      serverDeleteConfirm: '确认删除',
      serverDeleteCancel: '取消',
      serverDeleted: '已删除该服务',
      serverDeleteHint: '删除后 AI 将不能使用这个服务。它的工具审批设置会暂时保留，之后可以在权限管理中清除。',
      statusConnected: '可用',
      statusConnecting: '连接中…',
      statusReconnecting: '重连中…',
      statusWaitingCredentials: '等待凭据',
      statusWaitingAuthorization: '等待授权',
      statusFailed: '连接失败',
      statusDisabled: '已暂停使用',
      statusClosed: '已关闭',
      statusUnknown: '状态未知',
      statusTools: '{count} 个工具',
      statusAttempt: '第 {attempt} 次尝试',
      statusNextRetry: '将在稍后重试',
      lastError: '最近错误：{message}',
      authTitle: '需要网页登录',
      authStart: '去登录',
      authStarting: '正在准备登录…',
      authWaitingBrowser: '等待你在浏览器完成登录…',
      authExchanging: '正在完成登录…',
      authCommitting: '正在保存登录状态…',
      authAuthorized: '已登录',
      authCancelled: '登录已取消',
      authFailed: '登录失败',
      authOpen: '打开登录页',
      authCancel: '取消登录',
      authSignOut: '退出登录',
      authSignedOut: '已退出登录',
      authStarted: '已打开登录页，请在浏览器中完成登录',
      authCancelledDone: '已取消登录',
      authUrlLabel: '如果浏览器没有自动打开，请访问：',
      addTitle: '添加 MCP 服务',
      editTitle: '编辑 MCP 服务：{name}',
      fieldName: '内部标识',
      fieldNameHint: '用于工具名前缀 mcp__<内部标识>__；只能字母、数字、下划线、短横线，最长 32 字。留空会自动生成。修改会影响工具名和已设置的审批。',
      fieldTransport: '连接方式',
      fieldStdio: '在本机运行（stdio）',
      fieldHttp: '通过网址连接（Streamable HTTP）',
      fieldCommand: '启动命令',
      fieldCommandHint: '把服务提供给你的启动命令粘贴到这里，例如 npx、uvx 或程序路径。',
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
      formInvalidName: '内部标识只能包含字母、数字、下划线和短横线，长度 1–32',
      formInvalidCommand: '请填写启动命令',
      formInvalidUrl: '请填写以 http:// 或 https:// 开头的有效 URL',
      formInvalidOAuth: 'OAuth 凭据键必须以 mcp-client/ 开头',
      formInvalidJson: '服务配置格式无效',
      formNoChanges: '没有需要保存的更改',
      saveServer: '保存并连接',
      savingServer: '正在保存…',
      serverSaved: '已保存「{name}」',
      serverSavedHint: '连接可能需要一点时间；状态会自动刷新。',
      probeOk: '连接正常，发现 {count} 个工具',
      probeOkTruncated: '连接正常，发现至少 {count} 个工具（列表已截断）',
      probeFailed: '连接失败：{message}',
      probeCleanupFailed: '清理失败：{message}',
      probeRunning: '正在测试连接…',
      restartRunning: '正在重新连接…',
      footer: 'MCP 管理器 · 设置保存在当前 profile',
      unsupportedTitle: 'MCP 管理器暂不可用',
      unsupportedHint: '当前 DSH 没有提供 MCP 管理器服务。请确认已启用 MCP 管理器后再试。',
      toolsTabNoServers: '尚未配置任何 MCP 服务',
      importJson: '从 JSON 导入',
      importTitle: '从 JSON 导入 MCP 服务',
      importHint: '把服务提供方给你的配置粘贴到这里（JSON），或选择 .json 文件。',
      importPlaceholder: '{ "mcpServers": { "filesystem": { "command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"] } } }',
      importFormat: '格式：{format}',
      importFormatMcpServers: 'mcpServers（Claude Desktop / Cursor 风格）',
      importFormatServers: 'servers（DSH 管理格式）',
      importFormatMap: '服务名 → 配置对象',
      importCheck: '校验并预览',
      importChecking: '校验中…',
      importPaste: '粘贴配置（JSON）',
      importFile: '选择 .json 文件…',
      importFileHint: '也可以把 .json 文件拖到输入框，或直接粘贴配置内容。',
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
      helpTitle: '使用说明',
      recommend: '推荐',
      back: '返回',
      helpWhat: '连接 AI 可以使用的 MCP 服务，并决定哪些工具每次执行前要先问你。',
      helpAdvanced: '打开「显示高级选项」可以看到原始工具名、参数结构、连接地址和技术字段，并直接使用所有服务操作。',
      showAdvanced: '显示高级选项',
      showAdvancedAria: '显示高级选项（原始工具名、参数结构和技术字段）',
      overviewSummary: '{servers} 个服务可用 · {tools} 个工具需要先问我',
      overviewFailed: '{count} 个服务连接失败',
      overviewViewFailed: '查看',
      toolsPageHint: '打开开关的工具，AI 每次使用前都会先问你。',
      serversPageHint: '连接服务后，AI 才能使用它提供的工具。',
      fullAccessShort: '注意：当前会话若是“完全权限”模式，这里的开关不会生效。',
      groupMeta: '{tools} 个工具 · {enabled} 个每次先问我',
      detailsLabel: '查看详情',
      rawToolId: '原始工具名',
      copy: '复制',
      copied: '已复制',
      approvalOnHint: 'AI 使用前会弹出确认',
      approvalOffHint: '不弹确认，AI 可以直接执行',
      notePreviewLabel: '用户将看到（示例参数）',
      notePreviewLoading: '正在生成预览…',
      notePreviewError: '无法生成预览：{message}',
      addChoiceTitle: '怎么添加服务？',
      addChoiceHint: '推荐直接输入服务网址；也可以粘贴配置、选择文件或手动设置。',
      addChoiceUrl: '输入网址连接',
      addChoiceUrlHint: '只需粘贴 MCP 服务的网址，自动检测是否可用、是否需要登录。',
      urlTitle: '输入网址连接 MCP 服务',
      urlHint: '粘贴服务的 Streamable HTTP 网址，例如 https://example.com/mcp。',
      urlLabel: '服务网址',
      urlCheck: '检测连接',
      urlChecking: '正在检测…',
      urlCheckingHint: '正在检查这个网址，判断是否需要登录…',
      urlNeedLogin: '这个服务需要登录',
      urlNeedLoginHint: '登录后才能使用它提供的工具。请选择登录方式：',
      urlChooseMethod: '选择登录方式',
      urlMethodOAuth: '用浏览器登录',
      urlMethodOAuthHint: '推荐。会打开浏览器，完成后自动回到这里。',
      urlMethodToken: '我有访问令牌',
      urlMethodTokenHint: '输入访问令牌或 API Key。',
      urlMethodBasic: '用户名和密码',
      urlMethodBasicHint: '输入服务要求的账号和密码。',
      urlToken: '访问令牌',
      urlTokenPlaceholder: '粘贴访问令牌',
      urlTokenHint: '只发送到你刚才输入的网址；保存到 DSH 凭据中，之后不会再次显示。',
      urlAdvancedHeader: '自定义请求头（通常不用改）',
      urlHeaderName: '请求头名称',
      urlHeaderPrefix: '前缀',
      urlHeaderDefaultHint: '默认使用 Authorization: Bearer。',
      urlUsername: '用户名',
      urlPassword: '密码',
      urlDisplayName: '服务显示名',
      urlDisplayNamePlaceholder: '例如：Example MCP',
      urlConnect: '连接',
      urlVerifyConnect: '验证并连接',
      urlReady: '这个网址可以直接连接。',
      urlReadyDetail: '{name} · 发现 {count} 个工具',
      urlFailedTitle: '没连上',
      urlFailedNotMcp: '这个网址不像 MCP 服务地址。请确认是否要带上路径（例如 /mcp）。',
      urlFailedForbidden: '服务拒绝了访问。可能需要令牌，或这个地址不允许你使用。',
      urlFailedUnreachable: '无法访问这个网址。请检查网址、网络，或服务是否已启动。',
      urlFailedGeneral: '连接失败。',
      urlFailedAuthUnknown: '这个服务要求认证，但没能自动识别方式。请选择一种方式试试。',
      urlDetails: '查看详情',
      urlRetry: '再试一次',
      urlBack: '改网址',
      urlManualFallback: '改用手动设置',
      urlOAuthStarting: '正在打开浏览器登录页…',
      urlOAuthWaiting: '请在浏览器中完成登录，完成后会自动回到这里。',
      urlOAuthLink: '如果浏览器没有打开，点这里',
      urlOAuthCancel: '取消登录',
      urlOAuthSuccess: '登录成功，正在连接…',
      urlOAuthTimeout: '还没有完成登录。可以在浏览器里继续，或稍后在服务卡片上点「去登录」。',
      urlOAuthFailed: '登录失败：{message}',
      urlOAuthCancelled: '已取消登录。这个服务已保存为暂停状态，之后可以在服务卡片上重新登录。',
      urlSuggestHint: '显示名可以以后再改。',
      urlAuthNote: '仅做一次连接检测，不会调用任何工具。',
      urlExistingServer: '这个网址已经是服务「{name}」。继续会在原来的服务上更新设置。',
      addChoicePaste: '粘贴配置',
      addChoicePasteHint: '朋友或服务提供方给了你一段 {…} 配置时选这个。',
      addChoiceFile: '选择 .json 文件',
      addChoiceFileHint: '选择别人给你的配置文件。',
      addChoiceManual: '手动设置',
      addChoiceManualHint: '我知道要运行的命令或服务网址。',
      addChoiceDirect: '直接填写全部字段',
      addChoiceDirectHint: '适合熟悉 MCP 配置的用户，跳过选择页。',
      viewTools: '查看它的工具',
      tryAgain: '再试一次',
      checkSettings: '检查设置',
      moreActions: '更多',
      connectionFailedHint: '服务没有连上。确认配置或服务是否运行后，点“再试一次”。',
      errorDetails: '查看错误详情',
      copyDiagnostics: '复制诊断信息',
      diagnosticsCopied: '已复制诊断信息',
      onDemandBadge: '按需加载',
      bulkOn: '全部每次先问我',
      bulkOff: '全部直接使用',
      bulkApprovalOn: '已将该服务的工具设为：每次先问我',
      bulkApprovalOff: '已将该服务的工具设为：直接使用',
      authLinkHelp: '打不开？查看登录链接',
      copyLink: '复制链接',
      linkCopied: '已复制链接',
      advancedSettings: '高级设置',
      advancedSettingsHint: '通常不需要修改。',
      fieldDisplayName: '服务显示名',
      fieldDisplayNameHint: '只在界面显示，可填中文；之后可以随时修改，不影响工具和审批设置。',
      fieldDisplayNamePlaceholder: '例如：文件助手',
      formInvalidDisplayName: '服务显示名最多 60 个字符',
      serverSavedConnecting: '已保存「{name}」，正在连接…',
      serverConnectedBanner: '已连接「{name}」，发现 {count} 个工具。',
      serverConnectedNoTools: '已连接「{name}」。',
      goSetApproval: '去设置哪些操作需要先问我',
      dismissBanner: '知道了',
      serverDeleteTitle: '删除服务「{name}」？',
      serverDeleteBody: '删除后 AI 将不能使用这个服务。它的工具审批设置会暂时保留，之后可以在权限管理中清除。',
      serverDeleteButton: '删除服务',
      probeStage: '阶段：{stage}',
      probeDuration: '耗时：{ms} ms',
      rawEndpoint: '连接地址',
      rawServerName: '内部标识',
      probeDetails: '连接测试详情',
    }

    const en = {
      panel: 'MCP Manager',
      title: 'MCP Manager',
      subtitle: 'Connect services for the AI and decide which actions need your permission first.',
      tabTools: 'Tool approval',
      tabServers: 'Servers',
      refresh: 'Refresh',
      loading: 'Reading MCP servers and approval policies…',
      loadFailed: 'Could not load management data: {message}',
      retry: 'Retry',
      searchPlaceholder: 'Search tools, servers, or descriptions…',
      toolsSummary: '{tools} tools · {enabled} ask first',
      serversSummary: '{count} services',
      noTools: 'No registered MCP tools yet',
      noToolsHint: 'Connect a service under “Servers” first; the AI can then use the tools it provides.',
      noServers: 'No MCP servers yet',
      noServersHint: 'Click “Add server” and paste the configuration you were given to get started.',
      addServer: 'Add server',
      editServer: 'Edit',
      serverSettings: 'Edit server',
      close: 'Close',
      approvalSwitchShort: 'Approval',
      approvalOnShort: 'Ask me first',
      approvalOffShort: 'Use directly',
      approvalAria: 'Require human approval before tool {name} runs',
      approvalEnabled: 'Set to: Ask me first',
      approvalDisabled: 'Set to: Use directly',
      clearPolicy: 'Clear policy',
      clearPolicyDone: 'Settings cleared for this tool',
      editNote: 'What to show when asking',
      hideNote: 'Hide settings',
      noteTitle: 'What to show when asking (optional)',
      noteHint: 'Optional: the prompt already shows the tool description, this call’s arguments and an impact reminder. Use {{arg}} to reference an argument; sensitive values are hidden automatically.',
      noteObject: 'What it involves',
      noteObjectPlaceholder: 'e.g. issue #{{issue_number}} in {{owner}}/{{repo}}',
      noteAction: 'What it will do',
      noteActionPlaceholder: 'e.g. Add a comment as the current user',
      noteInteraction: 'Possible impact',
      noteInteractionPlaceholder: 'e.g. The comment is published publicly on GitHub and may notify watchers',
      noteSaved: 'Confirmation text saved',
      save: 'Save',
      saving: 'Saving…',
      cancel: 'Cancel',
      noteEmpty: 'When empty, the prompt uses the tool description and arguments and reminds you that the impact has not been described.',
      paramsCount: 'Input parameters ({count})',
      paramsNone: 'No parameters',
      required: 'required',
      noDescription: '(This tool has no description)',
      offlineTitle: 'Tool settings currently offline ({count})',
      offlineHint: 'These tools are offline right now. Their switches and notes are kept and apply again after reconnecting.',
      offlineClear: 'Clear',
      offlineCleared: 'Settings cleared for this tool',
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
      serversInfo: 'Manage global services in DSH’s MCP manager. Reference secrets as ${credential:NAME}, or use OAuth where supported.',
      serverReadonly: 'Registered by a plugin; read-only',
      serverDisabled: 'Disabled',
      serverEnable: 'Enable again',
      serverDisable: 'Pause',
      serverEnabled: 'Service enabled again',
      serverDisabledDone: 'Service paused',
      serverRestart: 'Reconnect',
      serverRestarted: 'Reconnected',
      serverProbe: 'Test connection',
      serverDelete: 'Delete',
      serverDeleteConfirm: 'Confirm delete',
      serverDeleteCancel: 'Cancel',
      serverDeleted: 'Server deleted',
      serverDeleteHint: 'After deletion the AI cannot use this service. Its tool settings are kept for now and can be cleared later under Tool approval.',
      statusConnected: 'Available',
      statusConnecting: 'Connecting…',
      statusReconnecting: 'Reconnecting…',
      statusWaitingCredentials: 'Waiting for credentials',
      statusWaitingAuthorization: 'Waiting for authorization',
      statusFailed: 'Connection failed',
      statusDisabled: 'Paused',
      statusClosed: 'Closed',
      statusUnknown: 'Unknown status',
      statusTools: '{count} tools',
      statusAttempt: 'Attempt {attempt}',
      statusNextRetry: 'Will retry shortly',
      lastError: 'Last error: {message}',
      authTitle: 'This service needs a web login',
      authStart: 'Log in',
      authStarting: 'Preparing login…',
      authWaitingBrowser: 'Waiting for you to finish logging in…',
      authExchanging: 'Finishing login…',
      authCommitting: 'Saving login…',
      authAuthorized: 'Logged in',
      authCancelled: 'Login cancelled',
      authFailed: 'Login failed',
      authOpen: 'Open login page',
      authCancel: 'Cancel login',
      authSignOut: 'Log out',
      authSignedOut: 'Logged out',
      authStarted: 'Login page opened; finish logging in in your browser',
      authCancelledDone: 'Login cancelled',
      authUrlLabel: 'If the browser did not open, visit:',
      addTitle: 'Add MCP server',
      editTitle: 'Edit MCP server: {name}',
      fieldName: 'Internal identifier',
      fieldNameHint: 'Used in the tool prefix mcp__<identifier>__. Letters, digits, underscore and hyphen only, at most 32 characters. Leave empty to generate one. Changing it changes tool names and does not carry over approval settings.',
      fieldTransport: 'Connection type',
      fieldStdio: 'Run on this computer (stdio)',
      fieldHttp: 'Connect by URL (Streamable HTTP)',
      fieldCommand: 'Command',
      fieldCommandHint: 'Paste the command the service provider gave you, such as npx, uvx or a program path.',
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
      formInvalidName: 'Internal identifier must be 1–32 letters, digits, underscores or hyphens',
      formInvalidCommand: 'Enter a command',
      formInvalidUrl: 'Enter a valid http:// or https:// URL',
      formInvalidOAuth: 'OAuth credential key must start with mcp-client/',
      formInvalidJson: 'The server configuration is invalid',
      formNoChanges: 'Nothing to save',
      saveServer: 'Save & connect',
      savingServer: 'Saving…',
      serverSaved: 'Saved “{name}”',
      serverSavedHint: 'The connection may take a moment; status refreshes automatically.',
      probeOk: 'Connection OK — found {count} tools',
      probeOkTruncated: 'Connection OK — found at least {count} tools (list truncated)',
      probeFailed: 'Connection failed: {message}',
      probeCleanupFailed: 'Cleanup failed: {message}',
      probeRunning: 'Testing connection…',
      restartRunning: 'Reconnecting…',
      footer: 'MCP Manager · Settings live in the current profile',
      unsupportedTitle: 'MCP Manager is unavailable',
      unsupportedHint: 'This DSH does not provide the MCP manager service. Enable the MCP manager and try again.',
      toolsTabNoServers: 'No MCP servers configured yet',
      importJson: 'Import JSON',
      importTitle: 'Import MCP servers from JSON',
      importHint: 'Paste the JSON configuration the service provider gave you, or choose a .json file.',
      importPlaceholder: '{ "mcpServers": { "filesystem": { "command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"] } } }',
      importFormat: 'Format: {format}',
      importFormatMcpServers: 'mcpServers (Claude Desktop / Cursor style)',
      importFormatServers: 'servers (DSH manager format)',
      importFormatMap: 'server name → config object',
      importCheck: 'Validate & preview',
      importChecking: 'Checking…',
      importPaste: 'Paste configuration (JSON)',
      importFile: 'Choose .json file…',
      importFileHint: 'You can also drop a .json file on the text box, or paste configuration directly.',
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
      helpTitle: 'How this works',
      recommend: 'Recommended',
      back: 'Back',
      helpWhat: 'Connect services for the AI and decide which tools ask for your permission before they run.',
      helpAdvanced: 'Turn on “Show advanced options” to see raw tool names, argument schemas, endpoints and technical fields, and to use every service action directly.',
      showAdvanced: 'Show advanced options',
      showAdvancedAria: 'Show advanced options (raw tool names, argument schemas and technical fields)',
      overviewSummary: '{servers} services available · {tools} tools ask first',
      overviewFailed: '{count} services failed to connect',
      overviewViewFailed: 'View',
      toolsPageHint: 'Tools with the switch on ask for your permission every time the AI uses them.',
      serversPageHint: 'Connect a service first; the AI can then use the tools it provides.',
      fullAccessShort: 'Note: in a Full access session, the switches on this page do not apply.',
      groupMeta: '{tools} tools · {enabled} ask first',
      detailsLabel: 'View details',
      rawToolId: 'Raw tool name',
      copy: 'Copy',
      copied: 'Copied',
      approvalOnHint: 'The AI asks before using this tool',
      approvalOffHint: 'The AI can use this tool without asking',
      notePreviewLabel: 'What the user will see (sample arguments)',
      notePreviewLoading: 'Building preview…',
      notePreviewError: 'Could not build preview: {message}',
      addChoiceTitle: 'How would you like to add a service?',
      addChoiceHint: 'Paste the service URL — the recommended way. You can also paste configuration, choose a file, or set up manually.',
      addChoiceUrl: 'Connect by URL',
      addChoiceUrlHint: 'Just paste the MCP service URL — it checks availability and whether you need to sign in.',
      urlTitle: 'Connect to an MCP service by URL',
      urlHint: 'Paste the service’s Streamable HTTP URL, e.g. https://example.com/mcp.',
      urlLabel: 'Service URL',
      urlCheck: 'Check connection',
      urlChecking: 'Checking…',
      urlCheckingHint: 'Checking the URL and whether it needs a sign-in…',
      urlNeedLogin: 'This service needs a sign-in',
      urlNeedLoginHint: 'You need to sign in before using its tools. Choose how to sign in:',
      urlChooseMethod: 'Choose a sign-in method',
      urlMethodOAuth: 'Sign in with a browser',
      urlMethodOAuthHint: 'Recommended. Opens a browser and returns here when done.',
      urlMethodToken: 'I have an access token',
      urlMethodTokenHint: 'Enter an access token or API key.',
      urlMethodBasic: 'Username and password',
      urlMethodBasicHint: 'Enter the account and password the service asks for.',
      urlToken: 'Access token',
      urlTokenPlaceholder: 'Paste the access token',
      urlTokenHint: 'It is only sent to the URL you entered; saved in DSH credentials and never shown again.',
      urlAdvancedHeader: 'Custom header (usually unchanged)',
      urlHeaderName: 'Header name',
      urlHeaderPrefix: 'Prefix',
      urlHeaderDefaultHint: 'Default: Authorization: Bearer.',
      urlUsername: 'Username',
      urlPassword: 'Password',
      urlDisplayName: 'Service display name',
      urlDisplayNamePlaceholder: 'e.g. Example MCP',
      urlConnect: 'Connect',
      urlVerifyConnect: 'Verify & connect',
      urlReady: 'This URL can be connected right away.',
      urlReadyDetail: '{name} · found {count} tools',
      urlFailedTitle: 'Could not connect',
      urlFailedNotMcp: 'This URL does not look like an MCP service. Check whether a path (such as /mcp) is needed.',
      urlFailedForbidden: 'The service refused access. It may need a token, or this URL may not be allowed for you.',
      urlFailedUnreachable: 'Could not reach this URL. Check the address, network, and whether the service is running.',
      urlFailedGeneral: 'Connection failed.',
      urlFailedAuthUnknown: 'This service requires authentication, but the method could not be detected. Try one of the methods.',
      urlDetails: 'View details',
      urlRetry: 'Try again',
      urlBack: 'Change URL',
      urlManualFallback: 'Set up manually instead',
      urlOAuthStarting: 'Opening the browser login page…',
      urlOAuthWaiting: 'Finish signing in in your browser; you will return here automatically.',
      urlOAuthLink: 'Browser did not open? Open the login page',
      urlOAuthCancel: 'Cancel login',
      urlOAuthSuccess: 'Signed in. Connecting…',
      urlOAuthTimeout: 'Sign-in is not finished. Continue in the browser, or use “Log in” on the service card later.',
      urlOAuthFailed: 'Login failed: {message}',
      urlOAuthCancelled: 'Login cancelled. The service is saved as paused; you can log in again from its card later.',
      urlSuggestHint: 'You can change the display name later.',
      urlAuthNote: 'Only a connection check — no tool is called.',
      urlExistingServer: 'This URL is already the service “{name}”. Continuing updates that existing service.',
      addChoicePaste: 'Paste configuration',
      addChoicePasteHint: 'Choose this when you were given a {…} configuration.',
      addChoiceFile: 'Choose a .json file',
      addChoiceFileHint: 'Pick a configuration file you received.',
      addChoiceManual: 'Set up manually',
      addChoiceManualHint: 'I know the command or service URL.',
      addChoiceDirect: 'Fill in all fields directly',
      addChoiceDirectHint: 'For people familiar with MCP configuration — skip the chooser.',
      viewTools: 'View its tools',
      tryAgain: 'Try again',
      checkSettings: 'Check settings',
      moreActions: 'More',
      connectionFailedHint: 'The service is not connected. Check its settings or whether it is running, then choose Try again.',
      errorDetails: 'View error details',
      copyDiagnostics: 'Copy diagnostics',
      diagnosticsCopied: 'Diagnostics copied',
      onDemandBadge: 'On-demand',
      bulkOn: 'Ask for all',
      bulkOff: 'Use all directly',
      bulkApprovalOn: 'All tools in this service now ask first',
      bulkApprovalOff: 'All tools in this service now use directly',
      authLinkHelp: 'Page not opening? Show the login link',
      copyLink: 'Copy link',
      linkCopied: 'Link copied',
      advancedSettings: 'Advanced settings',
      advancedSettingsHint: 'Usually no changes are needed.',
      fieldDisplayName: 'Service display name',
      fieldDisplayNameHint: 'Shown in this interface only. It can be in any language and can be changed later without affecting tools or approval settings.',
      fieldDisplayNamePlaceholder: 'e.g. File assistant',
      formInvalidDisplayName: 'Service display name can be at most 60 characters',
      serverSavedConnecting: 'Saved “{name}” — connecting…',
      serverConnectedBanner: 'Connected “{name}” — found {count} tools.',
      serverConnectedNoTools: 'Connected “{name}”.',
      goSetApproval: 'Choose which actions should ask me first',
      dismissBanner: 'Got it',
      serverDeleteTitle: 'Delete service “{name}”?',
      serverDeleteBody: 'After deletion the AI cannot use this service. Its tool settings are kept for now and can be cleared later under Tool approval.',
      serverDeleteButton: 'Delete service',
      probeStage: 'Stage: {stage}',
      probeDuration: 'Duration: {ms} ms',
      rawEndpoint: 'Endpoint',
      rawServerName: 'Internal identifier',
      probeDetails: 'Connection test details',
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

    function humanizeName(value) {
      const text = String(value ?? '')
        .replace(/[_\-.]+/g, ' ')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/\s+/g, ' ')
        .trim()
      if (!text) return String(value ?? '')
      return text.charAt(0).toUpperCase() + text.slice(1)
    }

    function serverLabelOf(server) {
      if (!server) return ''
      return (typeof server.displayName === 'string' && server.displayName.trim())
        || humanizeName(server.name || '')
    }

    function splitToolName(name, serverNames) {
      if (typeof name !== 'string' || !name.startsWith('mcp__')) return { server: undefined, rawName: name }
      const sorted = [...new Set(serverNames)].sort((a, b) => b.length - a.length)
      for (const server of sorted) {
        const prefix = `mcp__${server}__`
        if (name.startsWith(prefix) && name.length > prefix.length) {
          return { server, rawName: name.slice(prefix.length) }
        }
      }
      const rest = name.slice('mcp__'.length)
      const separator = rest.indexOf('__')
      if (separator > 0 && separator + 2 < rest.length) {
        return { server: rest.slice(0, separator), rawName: rest.slice(separator + 2) }
      }
      return { server: undefined, rawName: rest }
    }

    async function copyText(text) {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch { /* fall through */ }
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const ok = document.execCommand('copy')
        area.remove()
        return ok
      } catch { return false }
    }

    const ADVANCED_KEY = 'dsh-mcp-approval-manager:advanced'
    function readAdvancedPreference() {
      try { return window.localStorage.getItem(ADVANCED_KEY) === '1' } catch { return false }
    }
    function writeAdvancedPreference(value) {
      try { window.localStorage.setItem(ADVANCED_KEY, value ? '1' : '0') } catch { /* ignore */ }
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
.mcpa-overview{display:flex;gap:8px 16px;align-items:center;flex-wrap:wrap;margin-top:12px;padding:8px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);font-size:12px;color:var(--dsw-alias-label-secondary)}
.mcpa-overview-main{color:var(--dsw-alias-label-primary);font-weight:500}
.mcpa-overview-failed{color:var(--dsw-alias-state-error-primary)}
.mcpa-help{margin-top:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:8px 12px;background:var(--dsw-alias-bg-layer-1)}
.mcpa-help>summary{cursor:pointer;font-weight:500;color:var(--dsw-alias-label-secondary)}
.mcpa-help-body p{margin:8px 0 0;color:var(--dsw-alias-label-secondary)}
.mcpa-page-hint{margin:12px 0 0;color:var(--dsw-alias-label-secondary)}
.mcpa-warn-short{margin:6px 0 0;color:var(--dsw-alias-state-error-primary);font-weight:500}
.mcpa-advanced-toggle{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mcpa-title-text{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mcpa-tool-desc--simple{max-height:40px}
.mcpa-tool-details{margin-top:6px}
.mcpa-details-summary{cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12px}
.mcpa-details-body{margin-top:6px;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.mcpa-detail-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;color:var(--dsw-alias-label-secondary)}
.mcpa-detail-row+.mcpa-detail-row{margin-top:6px}
.mcpa-side-hint{font-size:11px;color:var(--dsw-alias-label-secondary);max-width:200px;text-align:right}
.mcpa-note-preview{margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:260px;overflow:auto}
.mcpa-more>summary{list-style:none;cursor:pointer}
.mcpa-more>summary::-webkit-details-marker{display:none}
.mcpa-more-menu{display:flex;flex-direction:column;gap:6px;margin-top:6px;padding:8px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base);min-width:150px}
.mcpa-more-menu .mcpa-btn{justify-content:flex-start}
.mcpa-actions-primary{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}
.mcpa-error-block{margin-top:8px;font-size:12px;color:var(--dsw-alias-state-error-primary)}
.mcpa-error-block details{margin-top:4px;color:var(--dsw-alias-label-secondary)}
.mcpa-error-block pre{margin:6px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}
.mcpa-banner{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:14px;padding:10px 12px;border:1px solid var(--dsw-alias-state-success-primary);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.mcpa-choice-list{display:grid;gap:10px;margin-top:12px}
.mcpa-choice{appearance:none;text-align:left;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:12px 14px;cursor:pointer;font:inherit;color:var(--dsw-alias-label-primary)}
.mcpa-choice:hover{background:var(--dsw-alias-bg-layer-2)}
.mcpa-choice-title{font-size:14px;font-weight:600;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.mcpa-choice-desc{margin-top:4px;color:var(--dsw-alias-label-secondary);font-size:12px}
.mcpa-choice-primary{border-color:var(--dsw-alias-brand-primary)}
.mcpa-recommend{font-size:11px;color:var(--dsw-alias-brand-primary);border:1px solid var(--dsw-alias-brand-primary);border-radius:999px;padding:0 6px}
.mcpa-advanced{border-top:1px solid var(--dsw-alias-border-l1);margin-top:14px;padding-top:8px}
.mcpa-advanced>summary{cursor:pointer;font-size:13px;font-weight:500}
.mcpa-advanced-body{margin-top:6px}
.mcpa-subsection{margin-top:12px;font-weight:600;font-size:12px;color:var(--dsw-alias-label-secondary)}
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

    function ParameterList({ tool, t, open, bare }) {
      const parameters = tool.parameters && typeof tool.parameters === 'object' ? tool.parameters : null
      const properties = parameters?.properties && typeof parameters.properties === 'object' ? parameters.properties : {}
      const keys = Object.keys(properties)
      if (keys.length === 0) return h('span', { className: 'mcpa-side-label' }, t('paramsNone'))
      const required = new Set(Array.isArray(parameters.required) ? parameters.required : [])
      const list = h('ul', { className: 'mcpa-params-list' }, keys.map((key) => {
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
      }))
      if (bare) return list
      return h('details', { className: 'mcpa-params', open: open ? true : undefined },
        h('summary', { className: 'mcpa-params-summary' }, t('paramsCount', { count: keys.length })),
        list,
      )
    }

    function NoteEditor({ tool, t, saving, onCancel, onSave }) {
      const [object, setObject] = useState(tool.note?.object ?? '')
      const [action, setAction] = useState(tool.note?.action ?? '')
      const [interaction, setInteraction] = useState(tool.note?.interaction ?? '')
      const [error, setError] = useState('')
      const [preview, setPreview] = useState(null)
      const [previewError, setPreviewError] = useState('')
      const [previewLoading, setPreviewLoading] = useState(false)
      useEffect(() => {
        let cancelled = false
        const timer = setTimeout(async () => {
          setPreviewLoading(true)
          try {
            const data = await runAction('previewNote', {
              toolName: tool.name, note: { object, action, interaction },
            })
            if (!cancelled) {
              const isEnglish = typeof document !== 'undefined' && /^en/i.test(document.documentElement.lang || '')
              setPreview(isEnglish ? (data.en || data.zh || '') : (data.zh || data.en || '')); setPreviewError('')
            }
          } catch (failure) {
            if (!cancelled) { setPreview(null); setPreviewError(messageOf(failure)) }
          } finally {
            if (!cancelled) setPreviewLoading(false)
          }
        }, 250)
        return () => { cancelled = true; clearTimeout(timer) }
      }, [tool.name, object, action, interaction])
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
        h('div', { className: 'mcpa-field' },
          h('span', { className: 'mcpa-label' }, t('notePreviewLabel')),
          previewLoading && !preview
            ? h('div', { className: 'mcpa-preview' }, t('notePreviewLoading'))
            : (preview ? h('pre', { className: 'mcpa-note-preview' }, preview)
               : (previewError ? h('div', { className: 'mcpa-preview' }, t('notePreviewError', { message: previewError })) : null)),
        ),
        error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
        h('div', { className: 'mcpa-row-actions' },
          h('button', { type: 'button', className: 'mcpa-btn', onClick: onCancel }, t('cancel')),
          h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', disabled: saving, onClick: submit }, saving ? t('saving') : t('save')),
        ),
      )
    }

    function ToolDetails({ tool, t, advanced, serverLabel }) {
      const [copied, setCopied] = useState(false)
      return h('details', { className: 'mcpa-tool-details', open: advanced ? true : undefined },
        h('summary', { className: 'mcpa-details-summary' }, t('detailsLabel')),
        h('div', { className: 'mcpa-details-body' },
          h('div', { className: 'mcpa-detail-row' },
            h('span', null, t('rawToolId')),
            h('code', { className: 'mcpa-mono' }, tool.name),
            h('button', {
              type: 'button', className: 'mcpa-link',
              onClick: async () => { if (await copyText(tool.name)) { setCopied(true); setTimeout(() => setCopied(false), 1500) } },
            }, copied ? t('copied') : t('copy')),
          ),
          serverLabel ? h('div', { className: 'mcpa-detail-row' },
            h('span', null, t('tabServers')), h('span', null, serverLabel)) : null,
          h('div', { className: 'mcpa-detail-row' },
            h(ParameterList, { tool, t, bare: true }),
          ),
        ),
      )
    }

    function ToolRow({ tool, t, busy, onToggle, onSaveNote, onClearPolicy, advanced, serverLabel }) {
      const [editing, setEditing] = useState(false)
      const [copiedName, setCopiedName] = useState(false)
      const label = humanizeName(tool.rawName)
      const shortDesc = String(tool.description || '').split('\n')[0]
      return h('div', { className: 'mcpa-tool' },
        h('div', { className: 'mcpa-tool-main' },
          h('div', { className: 'mcpa-tool-title' },
            h('span', { className: 'mcpa-tool-title-text', title: tool.description || undefined }, label),
            tool.name !== tool.rawName && !advanced ? null : h('code', { className: 'mcpa-tool-name', title: tool.name }, tool.rawName),
          ),
          advanced ? h('div', { className: 'mcpa-detail-row' },
            h('span', null, t('rawToolId')),
            h('code', { className: 'mcpa-mono' }, tool.name),
            h('button', {
              type: 'button', className: 'mcpa-link',
              onClick: async () => { if (await copyText(tool.name)) { setCopiedName(true); setTimeout(() => setCopiedName(false), 1500) } },
            }, copiedName ? t('copied') : t('copy')),
          ) : null,
          h('p', { className: `mcpa-tool-desc${advanced ? '' : ' mcpa-tool-desc--simple'}`, title: tool.description || undefined }, tool.description || t('noDescription')),
          advanced ? h(ParameterList, { tool, t, open: advanced }) : null,
          advanced ? null : h(ToolDetails, { tool, t, advanced, serverLabel }),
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
            label: t('approvalAria', { name: label }),
            onChange: value => onToggle(tool, value),
          }),
          h('span', { className: 'mcpa-side-hint' }, tool.approval ? t('approvalOnHint') : t('approvalOffHint')),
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

    function ServerCard({ server, t, busy, callbacks, advanced }) {
      const [deleteOpen, setDeleteOpen] = useState(false)
      const [probeMessage, setProbeMessage] = useState(null)
      const [copied, setCopied] = useState('')
      const [linkOpen, setLinkOpen] = useState(false)
      const label = serverLabelOf(server) || server.name
      const attempt = server.authorization
      const activeAttempt = attempt && ['starting', 'waiting-browser', 'exchanging', 'committing'].includes(attempt.phase)
      const oauthConfigured = Boolean(server.oauth) || Boolean(attempt)
      const status = server.status && typeof server.status === 'object' ? server.status : {}
      const errorText = typeof status.lastError === 'string' && status.lastError.length > 0 ? status.lastError : ''
      const cleanupError = typeof status.result?.cleanupError === 'string' ? status.result.cleanupError : ''
      const busyKey = key => Boolean(busy[`server:${server.name}:${key}`])
      const anyBusy = ['restart', 'probe', 'toggle', 'delete', 'auth'].some(key => busyKey(key))
      const failed = status.state === 'failed'
      const readable = status.state !== 'failed' && !errorText
      const transportLabel = server.transport === 'streamable-http' ? t('fieldHttp') : (server.transport === 'stdio' ? t('fieldStdio') : '')
      const copyDiagnostics = async () => {
        const text = JSON.stringify({
          name: server.name, displayName: server.displayName || undefined, transport: server.transport,
          endpoint: server.endpoint, state: status.state, lastError: errorText || undefined,
          cleanupError: cleanupError || undefined, toolLoading: server.toolLoading,
        }, null, 2)
        if (await copyText(text)) { setCopied('diagnostics'); setTimeout(() => setCopied(''), 1500) }
      }

      const probe = async () => {
        setProbeMessage(null)
        const outcome = await callbacks.probe(server)
        if (outcome) setProbeMessage(outcome)
      }

      const restart = () => callbacks.restart(server)
      const probeButton = (primary) => h('button', {
        type: 'button', className: `mcpa-btn${primary ? ' mcpa-btn-primary' : ''}`,
        disabled: anyBusy, onClick: probe,
      }, busyKey('probe') ? t('probeRunning') : t('serverProbe'))
      const restartButton = (primary) => h('button', {
        type: 'button', className: `mcpa-btn${primary ? ' mcpa-btn-primary' : ''}`,
        disabled: anyBusy, onClick: restart,
      }, busyKey('restart') ? t('restartRunning') : (failed ? t('tryAgain') : t('serverRestart')))
      const editButton = (label = t('editServer')) => server.editable !== false ? h('button', {
        type: 'button', className: 'mcpa-btn', disabled: anyBusy, onClick: () => callbacks.edit(server),
      }, label) : null
      const disableButton = (primary) => server.editable !== false ? h('button', {
        type: 'button', className: `mcpa-btn${primary ? ' mcpa-btn-primary' : ''}`, disabled: anyBusy,
        onClick: () => callbacks.toggleServer(server),
      }, busyKey('toggle') ? t('saving') : (server.enabled === false ? t('serverEnable') : t('serverDisable'))) : null
      const deleteButton = () => server.editable !== false ? h('button', {
        type: 'button', className: 'mcpa-btn mcpa-btn-danger', disabled: anyBusy, onClick: () => setDeleteOpen(true),
      }, t('serverDelete')) : null

      const authBlock = oauthConfigured ? h('div', { className: 'mcpa-auth' },
        h('div', { className: 'mcpa-auth-head' },
          h('span', null, t('authTitle')),
          attempt ? h('span', { className: 'mcpa-badge' }, authorizationPhase(attempt, t)) : null,
        ),
        attempt?.lastError ? h('div', { className: 'mcpa-inline-error' }, attempt.lastError) : null,
        attempt?.authorizationUrl ? h('details', { className: 'mcpa-tool-details', open: linkOpen || advanced ? true : undefined, onToggle: event => setLinkOpen(event.currentTarget.open) },
          h('summary', { className: 'mcpa-details-summary' }, t('authLinkHelp')),
          h('div', { className: 'mcpa-auth-url' },
            h('code', { className: 'mcpa-mono' }, attempt.authorizationUrl),
            h('div', { className: 'mcpa-row-actions' },
              h('button', {
                type: 'button', className: 'mcpa-link',
                onClick: async () => { if (await copyText(attempt.authorizationUrl)) { setCopied('link'); setTimeout(() => setCopied(''), 1500) } },
              }, copied === 'link' ? t('linkCopied') : t('copyLink')),
              h('button', {
                type: 'button', className: 'mcpa-btn',
                onClick: () => window.open(attempt.authorizationUrl, '_blank', 'noopener,noreferrer'),
              }, t('authOpen')),
            ),
          ),
        ) : null,
        h('div', { className: 'mcpa-server-actions' },
          activeAttempt
            ? h('button', {
                type: 'button', className: 'mcpa-btn', disabled: busyKey('auth'),
                onClick: () => callbacks.cancelAuthorization(server, attempt),
              }, t('authCancel'))
            : h('button', {
                type: 'button', className: 'mcpa-btn', disabled: busyKey('auth'),
                onClick: () => callbacks.startAuthorization(server),
              }, t('authStart')),
          attempt?.phase === 'authorized'
            ? h('button', {
                type: 'button', className: 'mcpa-btn mcpa-btn-danger', disabled: busyKey('auth'),
                onClick: () => callbacks.signOut(server),
              }, t('authSignOut'))
            : null,
        ),
      ) : null

      const primaryActions = h('div', { className: 'mcpa-actions-primary' },
        !failed && server.enabled !== false ? h('button', {
          type: 'button', className: 'mcpa-btn mcpa-btn-primary',
          onClick: () => callbacks.viewTools(server),
        }, t('viewTools')) : null,
        failed ? restartButton(true) : null,
        failed ? editButton(t('checkSettings')) : null,
        server.editable !== false && server.enabled === false ? disableButton(true) : null,
      )

      const advancedActions = h('div', { className: 'mcpa-server-actions' },
        server.enabled !== false ? h('button', {
          type: 'button', className: 'mcpa-btn',
          onClick: () => callbacks.viewTools(server),
        }, t('viewTools')) : null,
        restartButton(false), probeButton(false), editButton(), disableButton(false), deleteButton(),
      )

      const simpleMore = h('details', { className: 'mcpa-more' },
        h('summary', { className: 'mcpa-btn' }, t('moreActions')),
        h('div', { className: 'mcpa-more-menu' },
          failed ? null : restartButton(false),
          failed ? null : probeButton(false),
          failed ? editButton() : null,
          server.editable !== false && server.enabled !== false ? disableButton(false) : null,
          deleteButton(),
        ),
      )

      return h('div', { className: 'mcpa-card mcpa-server' },
        h('div', { className: 'mcpa-server-head' },
          h('span', { className: 'mcpa-server-name' }, label),
          server.toolLoading === 'on-demand' ? h('span', { className: 'mcpa-badge' }, t('onDemandBadge')) : null,
          server.editable === false ? h('span', { className: 'mcpa-badge' }, t('serverReadonly')) : null,
          h(StatusChip, { server, t }),
        ),
        failed ? h('div', { className: 'mcpa-error-block' },
          h('div', null, t('connectionFailedHint')),
          advanced ? h('div', null, errorText) : null,
          advanced && cleanupError ? h('div', null, t('probeCleanupFailed', { message: cleanupError })) : null,
          h('div', { className: 'mcpa-row-actions', style: { justifyContent: 'flex-start' } },
            h('button', { type: 'button', className: 'mcpa-link', onClick: copyDiagnostics }, copied === 'diagnostics' ? t('diagnosticsCopied') : t('copyDiagnostics')),
          ),
          h('details', { open: advanced ? true : undefined, className: 'mcpa-tool-details' },
            h('summary', { className: 'mcpa-details-summary' }, t('errorDetails')),
            h('pre', { className: 'mcpa-mono' }, [
              advanced ? `${t('rawServerName')}: ${server.name}` : null,
              advanced && transportLabel ? `${t('fieldTransport')}: ${transportLabel}` : null,
              advanced && status.state ? `state: ${status.state}` : null,
              errorText ? `${t('lastError', { message: errorText })}` : null,
              cleanupError ? `${t('probeCleanupFailed', { message: cleanupError })}` : null,
            ].filter(Boolean).join('\n')),
          ),
        ) : null,
        advanced ? h('div', { className: 'mcpa-server-meta' },
          h('span', { className: 'mcpa-mono' }, t('rawServerName') + ': ' + server.name),
          transportLabel ? h('span', null, t('fieldTransport') + ': ' + transportLabel) : null,
          server.endpoint ? h('span', { className: 'mcpa-mono', title: server.endpoint }, t('rawEndpoint') + ': ' + server.endpoint) : null,
          server.editable !== false && server.enabled === false ? h('span', null, t('serverDisabled')) : null,
          server.toolLoading === 'on-demand' ? h('span', null, 'toolLoading: on-demand') : null,
          errorText ? h('span', { className: 'mcpa-error-text' }, t('lastError', { message: errorText })) : null,
          cleanupError ? h('span', { className: 'mcpa-error-text' }, t('probeCleanupFailed', { message: cleanupError })) : null,
        ) : null,
        advanced ? null : primaryActions,
        authBlock,
        advanced ? advancedActions : (server.editable !== false ? h('div', { className: 'mcpa-actions-primary', style: { marginTop: '8px' } }, simpleMore) : null),
        probeMessage ? h('div', { className: `mcpa-notice mcpa-notice--${probeMessage.ok ? 'ok' : 'error'}`, role: 'status' },
          h('div', { className: 'mcpa-notice-text' },
            h('div', null, probeMessage.text),
            probeMessage.detail ? h('details', { className: 'mcpa-tool-details', open: advanced ? true : undefined },
              h('summary', { className: 'mcpa-details-summary' }, t('probeDetails')),
              h('pre', { className: 'mcpa-mono', style: { whiteSpace: 'pre-wrap', margin: '6px 0 0' } }, probeMessage.detail),
            ) : null,
          ),
          h('button', { type: 'button', className: 'mcpa-link mcpa-link-muted', onClick: () => setProbeMessage(null) }, t('noticeDismiss')),
        ) : null,
        deleteOpen ? h(ConfirmDialog, {
          title: t('serverDeleteTitle', { name: label }),
          body: t('serverDeleteBody'),
          confirmLabel: t('serverDeleteButton'),
          busy: busyKey('delete'),
          onCancel: () => setDeleteOpen(false),
          t,
          onConfirm: async () => {
            await callbacks.remove(server)
            setDeleteOpen(false)
          },
        }) : null,
      )
    }

    function ConfirmDialog({ title, body, confirmLabel, busy, onCancel, onConfirm, t }) {
      useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape' && !busy) onCancel() }
        document.addEventListener('keydown', onKey, true)
        return () => document.removeEventListener('keydown', onKey, true)
      }, [busy, onCancel])
      return h('div', {
        className: 'mcpa-overlay',
        onMouseDown: event => { if (event.target === event.currentTarget && !busy) onCancel() },
      },
        h('div', { className: 'mcpa-dialog', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'mcpa-confirm-title' },
          h('h2', { className: 'mcpa-dialog-title', id: 'mcpa-confirm-title' }, title),
          h('p', { style: { margin: '10px 0 0', color: 'var(--dsw-alias-label-secondary)' } }, body),
          h('div', { className: 'mcpa-row-actions' },
            h('button', { type: 'button', className: 'mcpa-btn', disabled: busy, onClick: onCancel }, t('cancel')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-danger', disabled: busy, onClick: onConfirm }, busy ? t('saving') : confirmLabel),
          ),
        ),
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

    function nextServerId(existingNames) {
      const taken = new Set(existingNames ?? [])
      for (let index = 1; index < 100000; index++) {
        const candidate = `service-${index}`
        if (!taken.has(candidate)) return candidate
      }
      return `service-${Date.now()}`
    }

    function ServerForm({ t, initialName, advanced, existingNames, onClose, onSaved, onOpenImport, onOpenUrl, startDirect }) {
      const editing = typeof initialName === 'string' && initialName.length > 0
      const [direct, setDirect] = useState(Boolean(advanced) || editing || startDirect === true)
      const [loading, setLoading] = useState(editing)
      const [loadError, setLoadError] = useState('')
      const [name, setName] = useState(initialName ?? '')
      const [displayName, setDisplayName] = useState('')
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
      const [pickError, setPickError] = useState('')
      const fileRef = useRef(null)
      const defaultId = useRef(nextServerId(existingNames))
      const initialLabel = useRef('')
      const dialogRef = useRef(null)

      useEffect(() => {
        if (!editing) return undefined
        let cancelled = false
        readServerConfig(initialName).then((info) => {
          if (cancelled) return
          const c = info.config && typeof info.config === 'object' ? info.config : {}
          setName(initialName)
          setDisplayName(typeof info.displayName === 'string' ? info.displayName : '')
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
          initialLabel.current = humanizeName(initialName)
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

      const pickFile = async (file) => {
        if (!file) return
        setPickError('')
        if (!/\.json$/i.test(file.name)) { setPickError(t('importFileBadExt')); return }
        if (file.size > 256 * 1024) { setPickError(t('importFileTooBig')); return }
        try { onOpenImport(await file.text()) }
        catch (failure) { setPickError(t('importFileReadFailed', { message: messageOf(failure) })) }
      }

      const submit = async (event) => {
        if (event?.preventDefault) event.preventDefault()
        setError('')
        const trimmedDisplay = displayName.trim()
        if (Array.from(trimmedDisplay).length > 60) { setError(t('formInvalidDisplayName')); return }
        const fallbackId = editing ? initialName : defaultId.current
        const trimmedName = (advanced || editing ? name : fallbackId).trim() || fallbackId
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
          await runAction('saveServer', {
            draft, originalName: editing ? initialName : null, displayName: trimmedDisplay,
          })
          await onSaved({ name: trimmedName, displayName: trimmedDisplay })
          onClose()
        } catch (failure) {
          setError(messageOf(failure))
        } finally {
          setSaving(false)
        }
      }

      if (!editing && !direct) {
        return h('div', {
          className: 'mcpa-overlay',
          onMouseDown: event => { if (event.target === event.currentTarget) onClose() },
        },
          h('div', { className: 'mcpa-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mcpa-add-choice-title' },
            h('div', { className: 'mcpa-dialog-head' },
              h('h2', { className: 'mcpa-dialog-title', id: 'mcpa-add-choice-title' }, t('addChoiceTitle')),
              h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-ghost', 'aria-label': t('close'), onClick: onClose }, '×'),
            ),
            h('p', { className: 'mcpa-field-hint', style: { marginTop: '6px' } }, t('addChoiceHint')),
            h('div', { className: 'mcpa-choice-list' },
              h('button', { type: 'button', className: 'mcpa-choice mcpa-choice-primary', onClick: onOpenUrl },
                h('div', { className: 'mcpa-choice-title' }, t('addChoiceUrl'), h('span', { className: 'mcpa-recommend' }, t('recommend'))),
                h('div', { className: 'mcpa-choice-desc' }, t('addChoiceUrlHint')),
              ),
              h('button', { type: 'button', className: 'mcpa-choice', onClick: () => onOpenImport('') },
                h('div', { className: 'mcpa-choice-title' }, t('addChoicePaste')),
                h('div', { className: 'mcpa-choice-desc' }, t('addChoicePasteHint')),
              ),
              h('button', { type: 'button', className: 'mcpa-choice', onClick: () => fileRef.current?.click() },
                h('div', { className: 'mcpa-choice-title' }, t('addChoiceFile')),
                h('div', { className: 'mcpa-choice-desc' }, t('addChoiceFileHint')),
              ),
              h('button', { type: 'button', className: 'mcpa-choice', onClick: () => setDirect(true) },
                h('div', { className: 'mcpa-choice-title' }, t('addChoiceManual')),
                h('div', { className: 'mcpa-choice-desc' }, t('addChoiceManualHint')),
              ),
            ),
            h('input', {
              type: 'file', accept: '.json,application/json', style: { display: 'none' }, ref: fileRef,
              onChange: (event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) pickFile(file) },
            }),
            pickError ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, pickError) : null,
            h('details', { className: 'mcpa-advanced' },
              h('summary', null, t('addChoiceDirect')),
              h('p', { className: 'mcpa-field-hint' }, t('addChoiceDirectHint')),
              h('div', { className: 'mcpa-row-actions', style: { justifyContent: 'flex-start' } },
                h('button', { type: 'button', className: 'mcpa-btn', onClick: () => setDirect(true) }, t('addChoiceDirect')),
              ),
            ),
          ),
        )
      }

      if (loading) {
        return h('div', { className: 'mcpa-overlay' },
          h('div', { className: 'mcpa-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('editTitle', { name: initialName }) },
            h('div', { className: 'mcpa-center' }, t('loading')),
          ),
        )
      }

      const advancedBody = h('div', { className: 'mcpa-advanced-body' },
        h('div', { className: 'mcpa-field' },
          h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-name' }, t('fieldName')),
          h('input', {
            id: 'mcpa-server-name', className: 'mcpa-input', value: name,
            placeholder: editing ? initialName : defaultId.current,
            onChange: event => setName(event.target.value), autoComplete: 'off', spellCheck: false,
          }),
          h('p', { className: 'mcpa-field-hint' }, t('fieldNameHint')),
        ),
        transport === 'stdio' ? h(React.Fragment, null,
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
      )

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
            h('h2', { className: 'mcpa-dialog-title', id: 'mcpa-dialog-title' }, editing ? t('editTitle', { name: displayName.trim() || serverLabelOr(initialName) }) : t('addTitle')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-ghost', 'aria-label': t('close'), onClick: onClose, disabled: saving }, '×'),
          ),
          loadError ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, t('loadFailed', { message: loadError })) : null,
          h('div', { className: 'mcpa-field' },
            h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-display-name' }, t('fieldDisplayName')),
            h('input', {
              id: 'mcpa-server-display-name', className: 'mcpa-input', value: displayName,
              placeholder: editing ? (initialLabel.current || t('fieldDisplayNamePlaceholder')) : t('fieldDisplayNamePlaceholder'),
              onChange: event => setDisplayName(event.target.value), autoFocus: true,
              autoComplete: 'off', spellCheck: false,
            }),
            h('p', { className: 'mcpa-field-hint' }, t('fieldDisplayNameHint')),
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
          transport === 'stdio'
            ? h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-command' }, t('fieldCommand')),
                h('input', {
                  id: 'mcpa-server-command', className: 'mcpa-input', value: command,
                  onChange: event => setCommand(event.target.value), spellCheck: false, autoComplete: 'off',
                }),
                h('p', { className: 'mcpa-field-hint' }, t('fieldCommandHint')),
              )
            : h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-url' }, t('fieldUrl')),
                h('input', {
                  id: 'mcpa-server-url', className: 'mcpa-input', value: url,
                  onChange: event => setUrl(event.target.value), spellCheck: false, autoComplete: 'off',
                }),
              ),
          h('details', { className: 'mcpa-advanced', open: advanced ? true : undefined },
            h('summary', null, t('advancedSettings')),
            h('p', { className: 'mcpa-field-hint' }, t('advancedSettingsHint')),
            advancedBody,
          ),
          error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
          h('div', { className: 'mcpa-row-actions' },
            !advanced && !editing ? h('button', { type: 'button', className: 'mcpa-link', style: { marginRight: 'auto' }, onClick: () => setDirect(false), disabled: saving }, t('back')) : null,
            h('button', { type: 'button', className: 'mcpa-btn', onClick: onClose, disabled: saving }, t('cancel')),
            h('button', { type: 'submit', className: 'mcpa-btn mcpa-btn-primary', disabled: saving }, saving ? t('savingServer') : t('saveServer')),
          ),
        ),
      )
    }

    function serverLabelOr(name) {
      return humanizeName(name)
    }

    async function readServerConfig(name) {
      return runAction('getServer', { name })
    }

    function UrlConnectForm({ t, onClose, onConnected, onManual, advanced }) {
      const [urlText, setUrlText] = useState('')
      const [phase, setPhase] = useState('input')
      const [result, setResult] = useState(null)
      const [error, setError] = useState('')
      const [method, setMethod] = useState('oauth')
      const [token, setToken] = useState('')
      const [headerName, setHeaderName] = useState('Authorization')
      const [prefix, setPrefix] = useState('Bearer')
      const [username, setUsername] = useState('')
      const [password, setPassword] = useState('')
      const [displayName, setDisplayName] = useState('')
      const [saved, setSaved] = useState(null)
      const [oauth, setOauth] = useState(null)
      const [oauthMessage, setOauthMessage] = useState('')
      const alive = useRef(true)

      useEffect(() => {
        alive.current = true
        return () => { alive.current = false }
      }, [])

      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape' && phase !== 'checking' && phase !== 'saving') {
            event.stopPropagation(); onClose()
          }
        }
        document.addEventListener('keydown', onKey, true)
        return () => document.removeEventListener('keydown', onKey, true)
      }, [phase, onClose])

      const reset = () => {
        setResult(null); setError(''); setOauth(null); setOauthMessage(''); setPhase('input')
      }

      const check = async () => {
        setError(''); setResult(null); setSaved(null); setPhase('checking')
        try {
          const data = await runAction('probeUrl', { url: urlText })
          if (!alive.current) return
          setResult(data)
          setDisplayName(data.existing?.displayName || data.suggestedName || '')
          const cls = data.classification
          setMethod(cls === 'bearer' ? 'token' : cls === 'basic' ? 'basic' : 'oauth')
          setPhase('result')
        } catch (failure) {
          if (!alive.current) return
          setError(messageOf(failure)); setPhase('input')
        }
      }

      const succeed = (added) => {
        if (!alive.current) return
        onConnected({ name: added.name, displayName: added.displayName })
        onClose()
      }

      const connectNone = async () => {
        setError(''); setPhase('saving')
        try {
          const added = await runAction('addUrlServer', {
            url: result.url, displayName: displayName.trim(), auth: { kind: 'none' },
            useExisting: Boolean(result.existing),
          })
          succeed(added)
        } catch (failure) {
          if (!alive.current) return
          setError(messageOf(failure)); setPhase('result')
        }
      }

      const connectToken = async () => {
        if (!token.trim()) { setError(t('urlTokenPlaceholder')); return }
        setError(''); setPhase('saving')
        try {
          const added = await runAction('addUrlServer', {
            url: result.url, displayName: displayName.trim(),
            auth: { kind: 'bearer', token, headerName: headerName.trim(), prefix: prefix.trim() },
            useExisting: Boolean(result.existing),
          })
          succeed(added)
        } catch (failure) {
          if (!alive.current) return
          setError(messageOf(failure)); setPhase('result')
        }
      }

      const connectBasic = async () => {
        if (!username) { setError(t('urlUsername')); return }
        if (!password) { setError(t('urlPassword')); return }
        setError(''); setPhase('saving')
        try {
          const added = await runAction('addUrlServer', {
            url: result.url, displayName: displayName.trim(),
            auth: { kind: 'basic', username, password },
            useExisting: Boolean(result.existing),
          })
          succeed(added)
        } catch (failure) {
          if (!alive.current) return
          setError(messageOf(failure)); setPhase('result')
        }
      }

      const pollOAuth = async (name, label) => {
        for (let i = 0; i < 400; i++) {
          await new Promise(resolve => setTimeout(resolve, 1500))
          if (!alive.current) return
          let data
          try { data = await readState() } catch { continue }
          if (!alive.current) return
          const server = data.servers.find(candidate => candidate.name === name)
          const auth = server && server.authorization
          if (auth && auth.phase === 'authorized') {
            setOauthMessage(t('urlOAuthSuccess'))
            try { await runAction('setServerEnabled', { name, enabled: true }) } catch { /* connection state is visible on the card */ }
            if (!alive.current) return
            onConnected({ name, displayName: label })
            onClose()
            return
          }
          if (auth && (auth.phase === 'failed' || auth.phase === 'cancelled')) {
            setOauthMessage(auth.phase === 'failed'
              ? t('urlOAuthFailed', { message: auth.lastError || '' })
              : t('urlOAuthCancelled'))
            setPhase('result')
            return
          }
        }
        if (alive.current) { setOauthMessage(t('urlOAuthTimeout')); setPhase('result') }
      }

      const startOAuth = async () => {
        setError(''); setOauthMessage(''); setPhase('saving')
        try {
          let target = saved
          if (!target) {
            target = await runAction('addUrlServer', {
              url: result.url, displayName: displayName.trim(), auth: { kind: 'oauth' },
              useExisting: Boolean(result.existing),
            })
            if (!alive.current) return
            setSaved(target)
          }
          const response = await runAction('startAuthorization', { name: target.name })
          if (!alive.current) return
          setOauth({ name: target.name, displayName: target.displayName, attempt: response.authorization })
          setOauthMessage(t('urlOAuthWaiting'))
          setPhase('oauth')
          pollOAuth(target.name, target.displayName)
        } catch (failure) {
          if (!alive.current) return
          setError(messageOf(failure)); setPhase('result')
        }
      }

      const cancelOAuth = async () => {
        try {
          const id = oauth?.attempt?.id
          if (id) await runAction('cancelAuthorization', { name: oauth.name, id })
        } catch { /* ignore */ }
        if (!alive.current) return
        setOauth(null)
        setOauthMessage(t('urlOAuthCancelled'))
        setPhase('result')
      }

      const cls = result?.classification ?? ''
      const success = cls === 'none'
      const needsAuth = cls === 'oauth' || cls === 'bearer' || cls === 'basic' || cls === 'auth-unknown'
      const methods = cls === 'basic' ? ['basic', 'token'] : cls === 'bearer' ? ['token', 'oauth'] : ['oauth', 'token']
      const methodLabel = value => value === 'oauth' ? t('urlMethodOAuth') : value === 'basic' ? t('urlMethodBasic') : t('urlMethodToken')
      const methodHint = value => value === 'oauth' ? t('urlMethodOAuthHint') : value === 'basic' ? t('urlMethodBasicHint') : t('urlMethodTokenHint')
      const failureText = cls === 'not-found' || cls === 'not-mcp' ? t('urlFailedNotMcp')
        : cls === 'forbidden' ? t('urlFailedForbidden')
          : cls === 'unreachable' ? t('urlFailedUnreachable')
            : t('urlFailedGeneral')

      const displayField = h('div', { className: 'mcpa-field' },
        h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-display' }, t('urlDisplayName')),
        h('input', {
          id: 'mcpa-url-display', className: 'mcpa-input', value: displayName,
          placeholder: t('urlDisplayNamePlaceholder'),
          onChange: event => setDisplayName(event.target.value), autoComplete: 'off', spellCheck: false,
        }),
        h('p', { className: 'mcpa-field-hint' }, t('urlSuggestHint')),
      )

      const urlInput = h('div', { className: 'mcpa-field' },
        h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-input' }, t('urlLabel')),
        h('input', {
          id: 'mcpa-url-input', className: 'mcpa-input', value: urlText,
          placeholder: 'https://example.com/mcp', autoFocus: true, spellCheck: false, autoComplete: 'off',
          onChange: event => setUrlText(event.target.value),
          onKeyDown: event => { if (event.key === 'Enter') { event.preventDefault(); if (urlText.trim()) check() } },
        }),
        h('p', { className: 'mcpa-field-hint' }, t('urlAuthNote')),
      )

      let content = null
      if (phase === 'input') {
        content = h(React.Fragment, null,
          urlInput,
          error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
          h('div', { className: 'mcpa-row-actions' },
            h('button', { type: 'button', className: 'mcpa-link', style: { marginRight: 'auto' }, onClick: onManual }, t('urlManualFallback')),
            h('button', { type: 'button', className: 'mcpa-btn', onClick: onClose }, t('cancel')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', disabled: !urlText.trim(), onClick: check }, t('urlCheck')),
          ),
        )
      } else if (phase === 'checking') {
        content = h('div', { className: 'mcpa-center', role: 'status' },
          h('div', null, t('urlChecking')),
          h('div', { className: 'mcpa-field-hint' }, t('urlCheckingHint')),
        )
      } else if (phase === 'saving') {
        content = h('div', { className: 'mcpa-center', role: 'status' }, t('saving'))
      } else if (phase === 'oauth') {
        content = h(React.Fragment, null,
          h('div', { className: 'mcpa-preview' }, oauthMessage),
          h('p', { className: 'mcpa-field-hint' }, t('urlOAuthWaiting')),
          h('div', { className: 'mcpa-row-actions' },
            h('button', { type: 'button', className: 'mcpa-btn', onClick: cancelOAuth }, t('urlOAuthCancel')),
            h('button', { type: 'button', className: 'mcpa-btn', onClick: onClose }, t('close')),
          ),
        )
      } else if (phase === 'result' && result) {
        content = h(React.Fragment, null,
          result.existing ? h('div', { className: 'mcpa-preview' }, t('urlExistingServer', { name: result.existing.displayName || result.existing.name })) : null,
          success ? h(React.Fragment, null,
            h('div', { className: 'mcpa-preview' }, t('urlReady')),
            h('p', { className: 'mcpa-field-hint' },
              t('urlReadyDetail', { name: result.serverInfo?.name || result.suggestedName || result.url, count: result.toolCount ?? 0 })),
            displayField,
            error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
            h('div', { className: 'mcpa-row-actions' },
              h('button', { type: 'button', className: 'mcpa-btn', onClick: reset }, t('urlBack')),
              h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', onClick: connectNone }, t('urlConnect')),
            ),
          ) : null,
          needsAuth ? h(React.Fragment, null,
            h('div', { className: 'mcpa-preview' }, cls === 'auth-unknown' ? t('urlFailedAuthUnknown') : t('urlNeedLogin')),
            cls === 'auth-unknown' ? null : h('p', { className: 'mcpa-field-hint' }, t('urlNeedLoginHint')),
            oauthMessage ? h('div', { className: 'mcpa-preview', role: 'status' }, oauthMessage) : null,
            displayField,
            h('div', { className: 'mcpa-field' },
              h('span', { className: 'mcpa-label' }, t('urlChooseMethod')),
              methods.map(value => h('label', { className: 'mcpa-radio', key: value },
                h('input', {
                  type: 'radio', name: 'mcpa-url-method', checked: method === value,
                  onChange: () => { setMethod(value); setError('') },
                }),
                h('span', null,
                  h('strong', null, methodLabel(value)),
                  h('span', { className: 'mcpa-field-hint', style: { display: 'block' } }, methodHint(value)),
                ),
              )),
            ),
            method === 'oauth' ? null : method === 'token' ? h(React.Fragment, null,
              h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-token' }, t('urlToken')),
                h('input', {
                  id: 'mcpa-url-token', className: 'mcpa-input', type: 'password', value: token,
                  placeholder: t('urlTokenPlaceholder'), autoComplete: 'off', spellCheck: false,
                  onChange: event => setToken(event.target.value),
                }),
                h('p', { className: 'mcpa-field-hint' }, t('urlTokenHint')),
              ),
              h('details', { className: 'mcpa-advanced', open: advanced ? true : undefined },
                h('summary', null, t('urlAdvancedHeader')),
                h('div', { className: 'mcpa-field' },
                  h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-header' }, t('urlHeaderName')),
                  h('input', {
                    id: 'mcpa-url-header', className: 'mcpa-input', value: headerName,
                    onChange: event => setHeaderName(event.target.value), spellCheck: false, autoComplete: 'off',
                  }),
                ),
                h('div', { className: 'mcpa-field' },
                  h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-prefix' }, t('urlHeaderPrefix')),
                  h('input', {
                    id: 'mcpa-url-prefix', className: 'mcpa-input', value: prefix,
                    onChange: event => setPrefix(event.target.value), spellCheck: false, autoComplete: 'off',
                  }),
                ),
                h('p', { className: 'mcpa-field-hint' }, t('urlHeaderDefaultHint')),
              ),
            ) : h(React.Fragment, null,
              h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-username' }, t('urlUsername')),
                h('input', {
                  id: 'mcpa-url-username', className: 'mcpa-input', value: username, autoComplete: 'off',
                  onChange: event => setUsername(event.target.value), spellCheck: false,
                }),
              ),
              h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-password' }, t('urlPassword')),
                h('input', {
                  id: 'mcpa-url-password', className: 'mcpa-input', type: 'password', value: password, autoComplete: 'off',
                  onChange: event => setPassword(event.target.value), spellCheck: false,
                }),
              ),
            ),
            error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
            h('div', { className: 'mcpa-row-actions' },
              h('button', { type: 'button', className: 'mcpa-btn', onClick: reset }, t('urlBack')),
              h('button', {
                type: 'button', className: 'mcpa-btn mcpa-btn-primary',
                onClick: method === 'oauth' ? startOAuth : (method === 'token' ? connectToken : connectBasic),
              }, method === 'oauth' ? t('urlMethodOAuth') : t('urlVerifyConnect')),
            ),
          ) : null,
          (!success && !needsAuth) ? h(React.Fragment, null,
            h('div', { className: 'mcpa-preview' }, t('urlFailedTitle')),
            h('div', { className: 'mcpa-info' }, h('p', null, failureText)),
            h('details', { className: 'mcpa-tool-details', open: advanced ? true : undefined },
              h('summary', { className: 'mcpa-details-summary' }, t('urlDetails')),
              h('pre', { className: 'mcpa-mono', style: { whiteSpace: 'pre-wrap', margin: '6px 0 0' } },
                [result.statusCode ? `HTTP ${result.statusCode}` : '', result.detail || '', result.message || '', result.cleanupError || ''].filter(Boolean).join('\n')),
            ),
            h('div', { className: 'mcpa-row-actions' },
              h('button', { type: 'button', className: 'mcpa-btn', onClick: reset }, t('urlBack')),
              h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', onClick: check }, t('urlRetry')),
            ),
          ) : null,
        )
      }

      return h('div', {
        className: 'mcpa-overlay',
        onMouseDown: event => { if (event.target === event.currentTarget && phase !== 'checking' && phase !== 'saving') onClose() },
      },
        h('div', { className: 'mcpa-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mcpa-url-title' },
          h('div', { className: 'mcpa-dialog-head' },
            h('h2', { className: 'mcpa-dialog-title', id: 'mcpa-url-title' }, t('urlTitle')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-ghost', 'aria-label': t('close'), onClick: onClose, disabled: phase === 'checking' || phase === 'saving' }, '×'),
          ),
          h('p', { className: 'mcpa-field-hint', style: { marginTop: '6px' } }, t('urlHint')),
          content,
        ),
      )
    }

    function JsonImportForm({ t, onClose, onImported, initialText, advanced }) {
      const [text, setText] = useState(typeof initialText === 'string' ? initialText : '')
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

      useEffect(() => {
        if (typeof initialText === 'string' && initialText.trim().length > 0) check()
        // Run once for a file chosen from the add-service chooser.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])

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
            h('div', { className: 'mcpa-preview' }, [
              advanced ? t('importFormat', { format: formatLabel }) : null,
              servers.length ? t('importSummary', { count: servers.length }) : null,
            ].filter(Boolean).join(' · ')),
            errors.length > 0 ? h('div', { className: 'mcpa-inline-error', role: 'alert' },
              h('div', null, t('importErrorsTitle', { count: errors.length })),
              h('ul', { className: 'mcpa-import-errors' }, errors.map((item, index) => h('li', { key: index }, advanced ? h('code', { className: 'mcpa-mono' }, item.path) : null, advanced ? ' — ' : null, item.message))),
            ) : null,
            servers.length > 0 ? h('div', { className: 'mcpa-import-list' }, servers.map(server => h('div', { className: 'mcpa-import-item', key: server.name },
              h('div', { className: 'mcpa-import-item-head' },
                h('span', { className: 'mcpa-import-item-name' }, server.name),
                h('span', { className: 'mcpa-badge' }, server.transport === 'streamable-http' ? 'Streamable HTTP' : 'stdio'),
                conflictSet.has(server.name) ? h('span', { className: 'mcpa-chip mcpa-chip--warn' }, t('importExisting')) : h('span', { className: 'mcpa-chip mcpa-chip--ok' }, t('importNew')),
                server.enabled === false ? h('span', { className: 'mcpa-badge' }, t('serverDisabled')) : null,
              ),
              h('div', { className: 'mcpa-import-item-meta' }, h('span', { className: 'mcpa-mono' }, server.endpoint || '—'),
                advanced && (server.envKeys?.length || server.headerKeys?.length)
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
      const [jsonOpen, setJsonOpen] = useState(null)
      const [urlOpen, setUrlOpen] = useState(false)
      const [advanced, setAdvancedState] = useState(readAdvancedPreference)
      const [savedServer, setSavedServer] = useState(null)
      const didInitTab = useRef(false)
      const stateRef = useRef(null)
      stateRef.current = state

      const setAdvanced = useCallback((value) => {
        setAdvancedState(value)
        writeAdvancedPreference(value)
      }, [])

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

      useEffect(() => {
        if (!state || didInitTab.current) return
        didInitTab.current = true
        if (state.servers.length === 0) setTab('servers')
      }, [state])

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

      const bulkSet = useCallback(async (serverName, tools, enabled) => {
        try {
          await withBusy(`group:${serverName}`, async () => {
            for (const tool of tools) {
              if (Boolean(tool.approval) === enabled) continue
              await runAction('setApproval', { toolName: tool.name, enabled })
            }
          })
          notify('ok', enabled ? t('bulkApprovalOn') : t('bulkApprovalOff'))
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
                  .replace('{count}', String(result.toolNames?.length ?? 0)),
                detail: t('probeDuration', { ms: result.durationMs ?? 0 }),
              }
            }
            return {
              ok: false,
              text: t('statusFailed'),
              detail: [
                t('probeStage', { stage: result.stage ?? '?' }),
                result.message ?? '',
                result.cleanupError ? t('probeCleanupFailed', { message: result.cleanupError }) : '',
              ].filter(Boolean).join('\n'),
            }
          } catch (failure) { fail(failure); return null }
        },
        edit: (server) => setEditing({ name: server.name }),
        viewTools: (server) => {
          setTab('tools')
          setQuery(serverLabelOf(server))
        },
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

      const serverLabels = useMemo(() => {
        const map = new Map()
        for (const server of state?.servers ?? []) map.set(server.name, serverLabelOf(server))
        return map
      }, [state])

      const groups = useMemo(() => {
        if (!state) return []
        const needle = query.trim().toLowerCase()
        const filtered = state.tools.filter((tool) => {
          if (needle.length === 0) return true
          return `${tool.name}\n${tool.rawName}\n${tool.server ?? ''}\n${serverLabels.get(tool.server) ?? ''}\n${tool.description}`.toLowerCase().includes(needle)
        })
        const map = new Map()
        for (const tool of filtered) {
          const key = tool.server ?? 'mcp'
          if (!map.has(key)) map.set(key, [])
          map.get(key).push(tool)
        }
        return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
      }, [state, query, serverLabels])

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
          h('span', { className: 'mcpa-advanced-toggle' },
            h('span', null, t('showAdvanced')),
            h(Switch, { checked: advanced, onChange: setAdvanced, label: t('showAdvancedAria') }),
          ),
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
            h('p', { className: 'mcpa-page-hint' }, t('toolsPageHint')),
            h('p', { className: 'mcpa-warn-short' }, t('fullAccessShort')),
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
                    const groupLabel = server ? serverLabelOf(server) : (serverLabels.get(serverName) || humanizeName(serverName))
                    return h('div', { className: 'mcpa-card', key: serverName },
                      h('div', { className: 'mcpa-group-head' },
                        h('span', { className: 'mcpa-group-name' }, groupLabel),
                        server ? h(StatusChip, { server, t }) : h('span', { className: 'mcpa-chip mcpa-chip--idle' }, t('statusUnknown')),
                        advanced ? h('code', { className: 'mcpa-mono' }, serverName) : null,
                        h('span', { className: 'mcpa-group-meta' }, t('groupMeta', { tools: tools.length, enabled: groupEnabled })),
                      ),
                      advanced ? h('div', { className: 'mcpa-row-actions', style: { marginTop: '0', marginBottom: '6px' } },
                        h('button', {
                          type: 'button', className: 'mcpa-btn',
                          disabled: Boolean(busy[`group:${serverName}`]) || tools.every(tool => tool.approval),
                          onClick: () => bulkSet(serverName, tools, true),
                        }, t('bulkOn')),
                        h('button', {
                          type: 'button', className: 'mcpa-btn',
                          disabled: Boolean(busy[`group:${serverName}`]) || tools.every(tool => !tool.approval),
                          onClick: () => bulkSet(serverName, tools, false),
                        }, t('bulkOff')),
                      ) : null,
                      tools.map(tool => h(ToolRow, {
                        key: tool.name, tool, t, busy, advanced, serverLabel: groupLabel,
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
            h('p', { className: 'mcpa-page-hint' }, t('serversPageHint')),
            h('div', { className: 'mcpa-section' },
              h('div', { className: 'mcpa-section-head' },
                h('h2', { className: 'mcpa-section-title' }, t('serversSummary', { count: state.servers.length })),
                h('div', { className: 'mcpa-head-actions' },
                  h('button', { type: 'button', className: 'mcpa-btn', onClick: () => setJsonOpen({ initialText: '' }) }, t('importJson')),
                  h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', onClick: () => setEditing({ name: null }) }, `+ ${t('addServer')}`),
                ),
              ),
              state.servers.length === 0
                ? h('div', { className: 'mcpa-card' }, h('div', { className: 'mcpa-empty' },
                    h('div', { className: 'mcpa-empty-title' }, t('noServers')),
                    h('div', null, t('noServersHint')),
                    h('div', { className: 'mcpa-row-actions', style: { justifyContent: 'center' } },
                      h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', onClick: () => setEditing({ name: null }) }, t('addServer')),
                      h('button', { type: 'button', className: 'mcpa-btn', onClick: () => setJsonOpen({ initialText: '' }) }, t('importJson')),
                    ),
                  ))
                : state.servers.map(server => h(ServerCard, {
                    key: server.name, server, t, busy, callbacks, advanced,
                  })),
            ),
          )
        }
      }

      const connectedCount = state ? state.servers.filter(server => server.status?.state === 'connected').length : 0
      const failedCount = state ? state.servers.filter(server => server.status?.state === 'failed').length : 0
      const approvalCount = state ? state.tools.filter(tool => tool.approval).length : 0
      const overview = state ? h('div', { className: 'mcpa-overview' },
        h('span', { className: 'mcpa-overview-main' }, t('overviewSummary', { servers: connectedCount, tools: approvalCount })),
        failedCount > 0 ? h('button', {
          type: 'button', className: 'mcpa-link mcpa-link-danger',
          onClick: () => setTab('servers'),
        }, `${t('overviewFailed', { count: failedCount })} · ${t('overviewViewFailed')}`) : null,
      ) : null
      const help = h('details', { className: 'mcpa-help' },
        h('summary', null, t('helpTitle')),
        h('div', { className: 'mcpa-help-body' },
          h('p', null, t('helpWhat')),
          h('p', null, t('toolsInfo')),
          h('p', null, t('toolsInfoTwo')),
          h('p', { className: 'mcpa-info-warning' }, t('toolsInfoAccessMode')),
          h('p', null, t('helpAdvanced')),
          h('p', null, t('serversInfo')),
        ),
      )
      const saved = savedServer && state ? state.servers.find(server => server.name === savedServer.name) : null
      const savedLabel = saved ? serverLabelOf(saved) : (savedServer?.label ?? '')
      const savedCount = state && savedServer ? state.tools.filter(tool => tool.server === savedServer.name).length : 0
      const savedConnected = saved?.status?.state === 'connected'
      const savedBanner = savedServer ? h('div', { className: 'mcpa-banner', role: 'status' },
        h('span', null, savedConnected
          ? (savedCount > 0
            ? t('serverConnectedBanner', { name: savedLabel, count: savedCount })
            : t('serverConnectedNoTools', { name: savedLabel }))
          : t('serverSavedConnecting', { name: savedLabel })),
        h('div', { className: 'mcpa-row-actions', style: { marginTop: 0 } },
          savedConnected && savedCount > 0 ? h('button', {
            type: 'button', className: 'mcpa-btn mcpa-btn-primary',
            onClick: () => { setTab('tools'); setQuery(savedLabel); setSavedServer(null) },
          }, t('goSetApproval')) : null,
          h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-ghost', onClick: () => setSavedServer(null) }, t('dismissBanner')),
        ),
      ) : null

      return h('div', { className: 'mcpa-page' },
        h('style', null, CSS),
        h('div', { className: 'mcpa-wrap' },
          header,
          tabs,
          overview,
          help,
          notice ? h('div', { className: `mcpa-notice mcpa-notice--${notice.kind}`, role: notice.kind === 'error' ? 'alert' : 'status' },
            h('span', { className: 'mcpa-notice-text' }, notice.text),
            h('button', { type: 'button', className: 'mcpa-link mcpa-link-muted', onClick: () => setNotice(null), 'aria-label': t('noticeDismiss') }, '×'),
          ) : null,
          savedBanner,
          body,
          h('div', { className: 'mcpa-footer' }, t('footer')),
        ),
        editing ? h(ServerForm, {
          key: editing.name ?? (editing.startDirect ? '__add_direct__' : '__add__'),
          t, initialName: editing.name ?? null, advanced, startDirect: editing.startDirect === true,
          existingNames: (state?.servers ?? []).map(server => server.name),
          onClose: () => setEditing(null),
          onOpenImport: (initialText) => { setEditing(null); setJsonOpen({ initialText }) },
          onOpenUrl: () => { setEditing(null); setUrlOpen(true) },
          onSaved: async (info) => {
            setSavedServer({ name: info.name, label: info.displayName || humanizeName(info.name) })
            await refresh(true)
          },
        }) : null,
        urlOpen ? h(UrlConnectForm, {
          t, advanced,
          onClose: () => setUrlOpen(false),
          onManual: () => { setUrlOpen(false); setEditing({ name: null, startDirect: true }) },
          onConnected: (info) => {
            setSavedServer({ name: info.name, label: info.displayName || humanizeName(info.name) })
            refresh(true)
          },
        }) : null,
        jsonOpen ? h(JsonImportForm, {
          t, advanced, initialText: jsonOpen.initialText,
          onClose: () => setJsonOpen(null),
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
