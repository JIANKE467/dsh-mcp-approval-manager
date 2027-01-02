/**
 * Parse MCP server configuration JSON into the draft shape used by the
 * management UI / Host save path.
 *
 * Accepted top-level shapes:
 *  - { "mcpServers": { "<name>": { command, args, env } | { url, headers, type } } }
 *    (Claude Desktop / Cursor style)
 *  - { "servers": { "<name>": { ... } } }  (DSH mcp-manager style)
 *  - { "<name>": { command | url, ... } }   (plain map)
 *
 * The parser never mutates input and never performs I/O. Errors are collected
 * with a JSON-path-like location so the import dialog can show all problems at
 * once. Nothing is saved until the Host validates and applies the result.
 */

/** DSH mcp-manager entry fields that may be carried through an import. */
export const DSH_SERVER_FIELDS = [
  'toolCallTimeoutMs', 'startupTimeoutMs', 'closeTimeoutMs', 'reconnect', 'toolLoading',
]

const SERVER_NAME_PATTERN = /^[A-Za-z0-9_-]{1,32}$/
const HTTP_TYPES = new Set(['http', 'streamable-http', 'streamablehttp', 'streamable_http'])
const KNOWN_FIELDS = new Set([
  'type', 'transport', 'command', 'args', 'env', 'cwd', 'url', 'headers',
  'enabled', 'disabled', 'oauth', ...DSH_SERVER_FIELDS,
])

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function stringRecord(value, path, errors) {
  if (value === undefined || value === null) return {}
  if (!isPlainObject(value)) {
    errors.push({ path, message: '必须是键值对象' })
    return {}
  }
  const out = {}
  for (const [key, val] of Object.entries(value)) {
    if (key.trim() === '') {
      errors.push({ path, message: '键不能为空' })
      continue
    }
    if (typeof val === 'string') out[key] = val
    else if (typeof val === 'number' || typeof val === 'boolean') out[key] = String(val)
    else errors.push({ path: `${path}.${key}`, message: '值必须是字符串' })
  }
  return out
}

function stringArray(value, path, errors) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) {
    errors.push({ path, message: '必须是字符串数组' })
    return []
  }
  const out = []
  value.forEach((item, index) => {
    if (typeof item === 'string') out.push(item)
    else if (typeof item === 'number' || typeof item === 'boolean') out.push(String(item))
    else errors.push({ path: `${path}[${index}]`, message: '参数必须是字符串' })
  })
  return out
}

function parseEntry(name, raw, path, errors) {
  const warnings = []
  if (!isPlainObject(raw)) {
    errors.push({ path, message: '服务配置必须是对象' })
    return undefined
  }
  if (raw.command !== undefined && typeof raw.command !== 'string') {
    errors.push({ path: `${path}.command`, message: 'command 必须是字符串' })
  }
  if (raw.url !== undefined && typeof raw.url !== 'string') {
    errors.push({ path: `${path}.url`, message: 'url 必须是字符串' })
  }
  const command = typeof raw.command === 'string' ? raw.command.trim() : ''
  const url = typeof raw.url === 'string' ? raw.url.trim() : ''

  let transport
  let typeInvalid = false
  const rawType = raw.type !== undefined ? raw.type : raw.transport
  if (rawType !== undefined) {
    if (typeof rawType !== 'string') {
      errors.push({ path: `${path}.type`, message: 'type 必须是字符串' })
      typeInvalid = true
    } else {
      const normalized = rawType.trim().toLowerCase()
      if (normalized === 'stdio') transport = 'stdio'
      else if (HTTP_TYPES.has(normalized)) transport = 'streamable-http'
      else if (normalized === 'sse') {
        errors.push({ path: `${path}.type`, message: 'DSH 不支持 SSE 传输；请改用 Streamable HTTP 的 URL' })
        typeInvalid = true
      } else {
        errors.push({ path: `${path}.type`, message: `不支持的传输方式 "${rawType}"` })
        typeInvalid = true
      }
    }
  }
  if (!transport && !typeInvalid) {
    if (command && url) {
      errors.push({ path, message: '同时包含 command 和 url；请用 type 明确传输方式' })
      typeInvalid = true
    } else if (command) transport = 'stdio'
    else if (url) transport = 'streamable-http'
    else {
      errors.push({ path, message: '缺少 command 或 url，无法判断传输方式' })
      typeInvalid = true
    }
  }
  if (!transport) return undefined

  const enabled = !(raw.enabled === false || raw.disabled === true)
  if (raw.toolLoading !== undefined && !['eager', 'on-demand'].includes(raw.toolLoading)) {
    errors.push({ path: path + '.toolLoading', message: '无效的工具加载方式' })
    return undefined
  }
  const extra = {}
  for (const field of DSH_SERVER_FIELDS) {
    if (raw[field] !== undefined) extra[field] = raw[field]
  }
  const unknown = Object.keys(raw).filter(key => !KNOWN_FIELDS.has(key))
  if (unknown.length > 0) warnings.push(`已忽略不支持的字段：${unknown.join('、')}`)

  if (transport === 'stdio') {
    if (!command) {
      errors.push({ path: `${path}.command`, message: 'stdio 服务需要 command' })
      return undefined
    }
    if (url) warnings.push('stdio 服务不使用 url，已忽略 url')
    const args = stringArray(raw.args, `${path}.args`, errors)
    const env = stringRecord(raw.env, `${path}.env`, errors)
    let cwd = ''
    if (raw.cwd !== undefined && raw.cwd !== null) {
      if (typeof raw.cwd !== 'string') errors.push({ path: `${path}.cwd`, message: 'cwd 必须是字符串' })
      else cwd = raw.cwd.trim()
    }
    if (Object.values(env).some(value => value.length > 0 && !value.includes('${credential:'))) {
      warnings.push('部分环境变量值不是 ${credential:...} 模板，导入后会以明文写入 DSH profile 配置。')
    }
    return {
      name, transport, enabled, envKeys: Object.keys(env), headerKeys: [], warnings,
      draft: { name, transport, command, args, env, cwd, enabled, extra },
    }
  }

  if (raw.command) warnings.push('HTTP 服务不使用 command，已忽略 command')
  if (!url) {
    errors.push({ path: `${path}.url`, message: 'streamable-http 服务需要 url' })
    return undefined
  }
  let parsedUrl
  try { parsedUrl = new URL(url) } catch {
    errors.push({ path: `${path}.url`, message: 'url 不是有效的 URL' })
    return undefined
  }
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    errors.push({ path: `${path}.url`, message: 'url 必须使用 http 或 https 协议' })
    return undefined
  }
  const headers = stringRecord(raw.headers, `${path}.headers`, errors)

  let oauth
  if (raw.oauth !== undefined && raw.oauth !== null) {
    if (!isPlainObject(raw.oauth)) {
      errors.push({ path: `${path}.oauth`, message: 'oauth 必须是对象' })
    } else {
      const key = raw.oauth.credentialKey
      if (typeof key !== 'string' || !key.startsWith('mcp-client/')) {
        errors.push({ path: `${path}.oauth.credentialKey`, message: 'OAuth 凭据键必须以 mcp-client/ 开头' })
      } else {
        oauth = { enabled: true, credentialKey: key }
        if (typeof raw.oauth.clientId === 'string' && raw.oauth.clientId.trim()) oauth.clientId = raw.oauth.clientId.trim()
        if (typeof raw.oauth.scope === 'string' && raw.oauth.scope.trim()) oauth.scope = raw.oauth.scope.trim()
        for (const field of ['requestTimeoutMs', 'authorizationTimeoutMs']) {
          if (typeof raw.oauth[field] === 'number') oauth[field] = raw.oauth[field]
        }
      }
    }
  }
  if (Object.values(headers).some(value => value.length > 0 && !value.includes('${credential:'))) {
    warnings.push('部分请求头的值不是 ${credential:...} 模板，导入后会以明文写入 DSH profile 配置。')
  }

  return {
    name, transport, enabled, envKeys: [], headerKeys: Object.keys(headers), warnings,
    draft: { name, transport, url, headers, enabled, oauth, extra },
  }
}

/**
 * Parse an MCP configuration JSON string or object.
 * @param {string | unknown} input
 * @returns {{
 *   format: 'mcpServers' | 'servers' | 'map' | null,
 *   servers: Array<object>,
 *   errors: Array<{ path: string, message: string }>,
 *   warnings: string[],
 * }}
 */
export function parseMcpImportJson(input) {
  const errors = []
  const warnings = []
  let data
  if (typeof input === 'string') {
    const text = input.replace(/^\uFEFF/, '').trim()
    if (text === '') {
      return { format: null, servers: [], errors: [{ path: '$', message: '请粘贴 MCP 配置 JSON' }], warnings }
    }
    try {
      data = JSON.parse(text)
    } catch (error) {
      return {
        format: null, servers: [],
        errors: [{ path: '$', message: `JSON 解析失败：${error instanceof Error ? error.message : String(error)}` }],
        warnings,
      }
    }
  } else {
    data = input
  }
  if (!isPlainObject(data)) {
    return { format: null, servers: [], errors: [{ path: '$', message: '顶层必须是 JSON 对象' }], warnings }
  }

  let container
  let format
  if (isPlainObject(data.mcpServers)) {
    container = data.mcpServers
    format = 'mcpServers'
  } else if (isPlainObject(data.servers)) {
    container = data.servers
    format = 'servers'
  } else if (
    !('mcpServers' in data) && !('servers' in data)
    && Object.values(data).some(value => isPlainObject(value) && ('command' in value || 'url' in value || 'transport' in value || 'type' in value))
  ) {
    container = data
    format = 'map'
  } else {
    return {
      format: null, servers: [],
      errors: [{ path: '$', message: '未找到 MCP 服务配置。支持 {"mcpServers": {...}}、{"servers": {...}} 或 {"服务名": {"command" 或 "url"}} 形式。' }],
      warnings,
    }
  }

  const names = Object.keys(container)
  if (names.length === 0) errors.push({ path: '$', message: '没有可导入的 MCP 服务' })

  const servers = []
  for (const name of names) {
    const path = format === 'map' ? `$.${name}` : `$.${format}.${name}`
    if (!SERVER_NAME_PATTERN.test(name)) {
      errors.push({ path, message: '服务名只能包含字母、数字、下划线和短横线，长度 1–32' })
      continue
    }
    const entry = parseEntry(name, container[name], path, errors)
    if (entry) servers.push(entry)
  }
  return { format, servers, errors, warnings }
}
