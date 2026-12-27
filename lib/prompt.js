/**
 * Pure approval-prompt helpers. No DSH imports so this file is unit-testable
 * with plain Node and can also be read by the client if ever needed.
 *
 * The prompt is built only from:
 *  - the real tool definition (name, description),
 *  - the real arguments of this call,
 *  - the user-authored note saved in MCP Manager.
 * Nothing here asks the model to describe its own call.
 */

const MAX_OBJECT = 200
const MAX_ACTION = 220
const MAX_INTERACTION = 260
const MAX_ARGS = 280

/** Keys whose value must never be printed in the prompt. */
const SENSITIVE_WORDS = new Set([
  'password', 'passwd', 'pwd', 'secret', 'token', 'apikey', 'authorization',
  'cookie', 'credential', 'credentials', 'privatekey', 'accesskey',
  'refreshtoken', 'clientsecret', 'bearer', 'signature', 'sig', 'sessionid',
])

const OBJECT_KEYS = [
  'url', 'uri', 'href', 'link', 'path', 'file_path', 'filePath', 'file',
  'filename', 'directory', 'repo', 'repository', 'owner', 'project',
  'project_id', 'projectId', 'workspace', 'workspace_id', 'workspaceId',
  'bucket', 'channel', 'channel_id', 'channelId', 'conversation', 'thread',
  'thread_id', 'threadId', 'issue', 'issue_number', 'issueNumber',
  'pull_request', 'pullRequest', 'email', 'to', 'recipient', 'recipients',
  'user', 'user_id', 'userId', 'username', 'account', 'database', 'table',
  'document', 'document_id', 'documentId', 'page', 'title', 'query', 'q',
  'name', 'id', 'key', 'service', 'organization', 'org', 'team', 'host',
  'endpoint', 'target', 'subject', 'resource', 'resource_id', 'resourceId',
]

/**
 * Split an MCP public tool name into its server and raw tool name.
 * @param {string} toolName - model-facing tool name (`mcp__server__tool`).
 * @param {readonly string[]} [serverNames] - known manager server names, longest match first.
 * @returns {{ server: string | undefined, rawName: string } | undefined}
 */
export function parseMcpToolName(toolName, serverNames = []) {
  if (typeof toolName !== 'string' || !toolName.startsWith('mcp__')) return undefined
  const known = [...new Set(serverNames.filter(n => typeof n === 'string' && n.length > 0))]
    .sort((a, b) => b.length - a.length)
  for (const server of known) {
    const prefix = `mcp__${server}__`
    if (toolName.startsWith(prefix) && toolName.length > prefix.length) {
      return { server, rawName: toolName.slice(prefix.length) }
    }
  }
  const rest = toolName.slice('mcp__'.length)
  const separator = rest.indexOf('__')
  if (separator > 0 && separator + 2 < rest.length) {
    return { server: rest.slice(0, separator), rawName: rest.slice(separator + 2) }
  }
  return { server: undefined, rawName: rest }
}

/** Convert camelCase / kebab-case to snake_case for the sensitive-key check. */
function normalizeKey(key) {
  return String(key)
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
}

/**
 * Whether a field name commonly carries a secret.
 * @param {unknown} key
 * @returns {boolean}
 */
export function isSensitiveKey(key) {
  if (typeof key !== 'string' || key.length === 0) return false
  const normalized = normalizeKey(key)
  const compact = normalized.replace(/_/g, '')
  if (SENSITIVE_WORDS.has(compact)) return true
  return /(?:^|_)(?:password|passwd|secret|token|authorization|cookie|credential|signature|sig)(?:_|$)/.test(normalized)
    || /(?:api_?key|private_?key|access_?key|session_?id|client_?secret|refresh_?token)$/.test(normalized)
}

/** Redact secret-looking fragments from a free-form string. */
export function redactString(value) {
  if (typeof value !== 'string') return value
  return value
    .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1[已隐藏]')
    .replace(/((?:access[_-]?token|refresh[_-]?token|api[_-]?key|apikey|token|secret|password|passwd|signature|sig)\s*[=:]\s*)([^&\s,;"']+)/gi, '$1[已隐藏]')
    .replace(/([a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:)[^@\s/]+@/gi, '$1[已隐藏]@')
}

/** Shorten text for a prompt field without cutting surrogate pairs. */
export function truncate(value, max) {
  const text = String(value)
  if (text.length <= max) return text
  return `${Array.from(text).slice(0, Math.max(0, max - 1)).join('')}…`
}

/** Turn a raw tool identifier into a short, human-readable label. */
export function humanizeToolName(rawName) {
  const text = String(rawName ?? '')
    .replace(/[_\-.]+/g, ' ')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return String(rawName ?? '')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Produce a safe, bounded JSON preview of the actual call arguments. */
export function previewArguments(args) {
  let safe
  try {
    safe = sanitizeValue(args, '', 0)
  } catch {
    safe = '[参数无法显示]'
  }
  let text
  try {
    text = JSON.stringify(safe)
  } catch {
    text = '[参数无法显示]'
  }
  if (text === undefined) text = '（无参数）'
  if (text === '{}') return '（无参数）'
  return truncate(text, MAX_ARGS)
}

/** Deep-copy a JSON-ish value while masking secrets and bounding its size. */
export function sanitizeValue(value, key = '', depth = 0) {
  if (isSensitiveKey(key)) return '[已隐藏]'
  if (depth > 5) return '[…]'
  if (typeof value === 'string') return truncate(redactString(value), 240)
  if (value === null || typeof value === 'number' || typeof value === 'boolean') return value
  if (Array.isArray(value)) {
    return value.slice(0, 12).map(item => sanitizeValue(item, '', depth + 1))
  }
  if (value && typeof value === 'object') {
    const out = {}
    let count = 0
    for (const [k, v] of Object.entries(value)) {
      if (count >= 20) { out['…'] = `另有 ${Object.keys(value).length - count} 个字段`; break }
      out[k] = sanitizeValue(v, k, depth + 1)
      count += 1
    }
    return out
  }
  return undefined
}

/** Read a dotted path from the argument object. */
function readPath(args, path) {
  let current = args
  for (const part of String(path).split('.')) {
    if (current === null || typeof current !== 'object') return undefined
    if (!(part in current)) return undefined
    current = current[part]
  }
  return current
}

/** Render one user-authored template using values from this call. */
export function renderTemplate(template, args, lang = 'zh') {
  if (typeof template !== 'string' || template.trim() === '') return ''
  const missing = lang === 'en' ? '(not provided)' : '（未提供）'
  const hidden = lang === 'en' ? '[hidden]' : '[已隐藏]'
  const rendered = template.replace(/\{\{\s*([A-Za-z0-9_$.-]+)\s*\}\}/g, (_match, path) => {
    const value = readPath(args, path)
    if (value === undefined) return missing
    if (isSensitiveKey(String(path).split('.').pop())) return hidden
    if (typeof value === 'string') return truncate(redactString(value), 160)
    try {
      return truncate(JSON.stringify(sanitizeValue(value, '', 0)), 160)
    } catch {
      return hidden
    }
  })
  return rendered.replace(/\s+/g, ' ').trim()
}

/** Choose the most descriptive argument fields for the "object" section. */
export function describeObject(args, lang = 'zh') {
  if (args === null || typeof args !== 'object' || Array.isArray(args)) {
    return lang === 'en' ? 'no object arguments supplied' : '未提供对象参数'
  }
  const parts = []
  const used = new Set()
  for (const key of OBJECT_KEYS) {
    if (!(key in args) || used.has(key)) continue
    const value = args[key]
    if (value === undefined || value === null || value === '') continue
    if (isSensitiveKey(key)) continue
    used.add(key)
    let shown
    if (typeof value === 'string') shown = redactString(value)
    else if (typeof value === 'number' || typeof value === 'boolean') shown = String(value)
    else if (Array.isArray(value) && value.every(v => typeof v === 'string' || typeof v === 'number')) {
      shown = value.slice(0, 5).join(', ')
    } else {
      try { shown = JSON.stringify(sanitizeValue(value, '', 0)) } catch { shown = '' }
    }
    if (shown === undefined || shown === '') continue
    parts.push(`${key}=${truncate(shown, 90)}`)
    if (parts.length >= 3) break
  }
  if (parts.length > 0) return truncate(parts.join('，'), MAX_OBJECT)
  return truncate(previewArguments(args), MAX_OBJECT)
}

/**
 * Build the localized DSH permission-prompt text for one MCP tool call.
 * @param {object} input
 * @param {string} input.toolName - actual public tool name.
 * @param {string} [input.description] - actual tool description.
 * @param {unknown} input.args - actual parsed arguments.
 * @param {{ object?: string, action?: string, interaction?: string }} [input.note] - saved user note.
 * @param {readonly string[]} [input.serverNames] - known server names for attribution.
 * @returns {{ en: string, zh: string }}
 */
export function buildApprovalPrompt({ toolName, description, args, note = {}, serverNames = [], serverDisplayName }) {
  const identity = parseMcpToolName(toolName, serverNames) ?? { rawName: toolName }
  const serverLabel = (typeof serverDisplayName === 'string' && serverDisplayName.trim())
    || identity.server || 'MCP'
  const toolLabel = humanizeToolName(identity.rawName)
  const safeArgs = args && typeof args === 'object' ? args : {}
  const fallbackActionZh = truncate(String(description ?? '').replace(/\s+/g, ' ').trim(), MAX_ACTION)
    || `调用工具 ${identity.rawName}`
  const fallbackActionEn = truncate(String(description ?? '').replace(/\s+/g, ' ').trim(), MAX_ACTION)
    || `call tool ${identity.rawName}`

  const zhObject = truncate(renderTemplate(note.object, safeArgs, 'zh') || describeObject(safeArgs, 'zh'), MAX_OBJECT)
  const enObject = truncate(renderTemplate(note.object, safeArgs, 'en') || describeObject(safeArgs, 'en'), MAX_OBJECT)
  const zhAction = truncate(renderTemplate(note.action, safeArgs, 'zh') || fallbackActionZh, MAX_ACTION)
  const enAction = truncate(renderTemplate(note.action, safeArgs, 'en') || fallbackActionEn, MAX_ACTION)
  const zhInteraction = truncate(
    renderTemplate(note.interaction, safeArgs, 'zh')
      || '⚠ 尚未填写影响说明，请核对下面的内容后再决定。',
    MAX_INTERACTION,
  )
  const enInteraction = truncate(
    renderTemplate(note.interaction, safeArgs, 'en')
      || '⚠ Impact has not been described — review the details below before deciding.',
    MAX_INTERACTION,
  )
  const params = previewArguments(safeArgs)
  const zh = [
    `AI 想使用工具「${toolLabel}」`,
    '',
    `涉及内容：${zhObject}`,
    `它会做什么：${zhAction}`,
    `可能的影响：${zhInteraction}`,
    '',
    `本次参数：${params}`,
    `原始工具：${identity.rawName}${identity.server ? ` · 服务：${serverLabel}` : ''}`,
    '仅允许本次调用；下一次调用会重新询问。',
  ].join('\n')
  const en = [
    `AI wants to use “${toolLabel}”`,
    '',
    `What it involves: ${enObject}`,
    `What it will do: ${enAction}`,
    `Possible impact: ${enInteraction}`,
    '',
    `Arguments: ${params}`,
    `Raw tool: ${identity.rawName}${identity.server ? ` · Server: ${serverLabel}` : ''}`,
    'This approval covers this call only; the next call will ask again.',
  ].join('\n')
  return { en, zh }
}

/**
 * Validate and normalize a user-authored note from the management UI.
 * @param {unknown} input
 * @returns {{ object: string, action: string, interaction: string }}
 */
export function normalizeNote(input) {
  const source = input && typeof input === 'object' ? input : {}
  const field = (name) => {
    const value = typeof source[name] === 'string' ? source[name].trim() : ''
    return Array.from(value).slice(0, 500).join('')
  }
  return { object: field('object'), action: field('action'), interaction: field('interaction') }
}
