// Translate manager diagnostics only. Never translate service names, arguments,
// response bodies or server-provided tool descriptions.
const messages = [
  [/不支持按需加载/, 'This DSH version does not support on-demand loading.'],
  [/等待服务登录/, 'Wait for sign-in to finish before changing tool loading.'],
  [/无效的工具加载/, 'Invalid tool loading mode.'],
  [/仅 DSH 所有者/, 'Only the DSH owner can manage servers and approvals.'],
  [/缺少 ConfigEditor/, 'This profile does not provide ConfigEditor.'],
  [/以 mcp__/, 'Only MCP tools can be managed.'],
  [/工具当前不在线/, 'Tool offline. Refresh the list and retry.'],
  [/旧的工具策略/, 'This ID still has rules. Clear its offline rules or choose another ID.'],
  [/策略文件异常/, 'Restore the damaged policy file first.'],
  [/无法导入审批策略/, 'Check the policy file format and write permissions.'],
  [/请确认替换/, 'Confirm replacement of the current rules.'],
  [/审批方式/, 'Choose tools and an approval mode.'],
  [/迁移审批策略/, 'Choose whether to migrate rules.'],
  [/重写此工具名|过长或与其他服务冲突/, 'Cannot safely migrate this tool name. Keep the original ID or choose another ID.'],
  [/未找到.*服务|服务 .*已不存在/, 'Server not found. Refresh and retry.'],
  [/名称 .*已存在|网址已经添加/, 'Server already configured. Edit the existing server.'],
  [/服务名.*只能包含/, 'Use 1–32 letters, numbers, underscores or hyphens for the server ID.'],
  [/登录请求已变化/, 'The login attempt changed. Check the server status.'],
  [/DSH MCP .*不可用/, 'The DSH MCP service is unavailable.'],
  [/凭据服务不可用/, 'The DSH credential store is unavailable.'],
  [/已经配置了 Authorization/, 'Remove the Authorization header before using browser login, or use a token.'],
  [/验证连接失败|无法验证连接/, 'Connection verification failed. Check the URL, network and sign-in details. Nothing was saved.'],
  [/请输入访问令牌/, 'Enter an access token.'],
  [/用户名不能包含/, 'The username cannot contain a colon.'],
  [/请输入用户名/, 'Enter a username.'],
  [/请输入密码/, 'Enter a password.'],
  [/请求头名称无效/, 'Invalid header name.'],
  [/请求内容过大/, 'Request too large.'],
  [/不支持 SSE/, 'Use Streamable HTTP. Legacy SSE is unsupported.'],
  [/传输方式|同时包含 command/, 'Specify stdio or streamable-http as the transport.'],
  [/stdio 服务需要/, 'Enter a command for stdio.'],
  [/凭据键必须/, 'The OAuth credential key must start with mcp-client/.'],
  [/未找到 MCP 服务配置|没有可导入/, 'No servers found. Supply mcpServers, servers or a server map.'],
  [/JSON|顶层必须/, 'Check the JSON syntax and the top-level object.'],
  [/网址|URL|服务需要 url/, 'Enter a valid HTTP or HTTPS URL without embedded credentials.'],
  [/明文/, 'Literal secrets will be stored in the profile. Prefer credential references.'],
  [/已忽略不支持的字段/, 'Ignored unsupported fields.'],
  [/不使用 command/, 'The command is ignored for HTTP.'],
  [/不使用 url/, 'The URL is ignored for stdio.'],
  [/键不能为空/, 'Keys cannot be empty.'],
  [/字符串列表|字符串数组/, 'Expected an array of strings.'],
  [/必须是字符串/, 'Expected a string.'],
  [/必须是.*对象|配置无效|缺少服务配置/, 'Check the server configuration object.'],
  [/未知操作|未找到接口/, 'Unknown operation. Restart DSH after updating the plugin.'],
]
function translate(message) {
  return messages.find(([pattern]) => pattern.test(message))?.[1] ?? message
}

export function localizeReply(data) {
  if (!data.ok) return { ...data, error: translate(data.error) }
  if (!Array.isArray(data.errors) || !Array.isArray(data.warnings)) return data
  return { ...data,
    errors: data.errors.map(error => ({ ...error, message: translate(error.message) })),
    warnings: data.warnings.map(translate),
    servers: data.servers.map(server => ({ ...server, warnings: server.warnings.map(translate) })),
  }
}
