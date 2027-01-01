import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { DSH_SERVER_FIELDS } from './json-import.js'
import {
  isOAuthProtectedResource,
  oauthMetadataCandidates,
  parseWwwAuthenticate,
} from './url-auth.js'

const { name, version } = createRequire(import.meta.url)('../package.json')
const MANAGER_PACKAGE = '@deepseek-ai/dsh-mcp-manager'
const SERVER_NAME_PATTERN = /^[A-Za-z0-9_-]{1,32}$/
const COMMON_FIELDS = DSH_SERVER_FIELDS

class UserError extends Error {}

function messageOf(error) {
  if (error instanceof Error) return error.message
  return String(error)
}

function truncateDetail(value, max = 1200) {
  const text = String(value ?? '')
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

async function discoverOAuthProtectedResource(url, challenge) {
  for (const candidate of oauthMetadataCandidates(url, challenge)) {
    try {
      const response = await fetch(candidate, {
        headers: { accept: 'application/json' },
        redirect: 'follow',
        signal: AbortSignal.timeout(4000),
      })
      if (!response.ok) continue
      const document = await response.json().catch(() => undefined)
      if (isOAuthProtectedResource(document)) return true
    } catch { /* try the next candidate */ }
  }
  return false
}

/**
 * One unauthenticated MCP initialize request, only to read the HTTP status and
 * WWW-Authenticate challenge. No tool is called and nothing is saved.
 * @returns {{ classification: string, statusCode?: number, detail?: string }}
 */
async function classifyUrlResponse(url) {
  let response
  try {
    response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'initialize',
        params: {
          protocolVersion: '2025-06-18', capabilities: {},
          clientInfo: { name, version },
        },
      }),
      signal: AbortSignal.timeout(20000),
    })
  } catch (error) {
    return { classification: 'unreachable', detail: truncateDetail(messageOf(error)) }
  }
  const statusCode = response.status
  const challenge = response.headers.get('www-authenticate') || ''
  let bodyText = ''
  try { bodyText = (await response.text()).slice(0, 4000) } catch { /* ignore */ }
  const detail = truncateDetail([`HTTP ${statusCode}`, challenge, bodyText.slice(0, 500)].filter(Boolean).join('\n'))
  if (statusCode === 401) {
    const parsed = parseWwwAuthenticate(challenge)
    if (parsed.schemes.includes('bearer')) {
      const oauth = await discoverOAuthProtectedResource(url, challenge)
      return { classification: oauth ? 'oauth' : 'bearer', statusCode, detail }
    }
    if (parsed.schemes.includes('basic')) return { classification: 'basic', statusCode, detail }
    return { classification: 'auth-unknown', statusCode, detail }
  }
  if (statusCode === 403) return { classification: 'forbidden', statusCode, detail }
  if (statusCode === 404) return { classification: 'not-found', statusCode, detail }
  if (statusCode === 400 || statusCode === 406 || statusCode === 415) {
    return { classification: /auth|token|unauthor/i.test(bodyText) ? 'auth-unknown' : 'not-mcp', statusCode, detail }
  }
  return { classification: 'failed', statusCode, detail }
}

function uniqueOAuthCredentialKey(servers, name) {
  const slug = String(name).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '') || 'server'
  const taken = new Set(Object.values(servers).map(entry => entry?.oauth?.credentialKey).filter(Boolean))
  for (let attempt = 1; attempt < 100; attempt++) {
    const key = `mcp-client/${slug}${attempt === 1 ? '' : `-${attempt}`}`
    if (!taken.has(key)) return key
  }
  return `mcp-client/${slug}-${Date.now().toString(36)}`
}

function newTokenCredentialRef(name) {
  const stem = String(name).toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'SERVER'
  return `MCP_APPROVAL_${stem}_${randomBytes(3).toString('hex').toUpperCase()}`
}

function tokenRefsOf(entry) {
  const refs = new Set()
  let text = ''
  try { text = JSON.stringify(entry ?? {}) } catch { return refs }
  for (const match of text.matchAll(/\$\{credential:([A-Za-z_][A-Za-z0-9_]*)\}/g)) {
    if (match[1].startsWith('MCP_APPROVAL_')) refs.add(match[1])
  }
  return refs
}

function resolveProfileDir(ctx) {
  if (typeof process.env.DSH_PROFILE_DIR === 'string' && process.env.DSH_PROFILE_DIR.length > 0) {
    return process.env.DSH_PROFILE_DIR
  }
  const profile = ctx.get('profileContext')
  for (const key of ['profileDir', 'directory', 'dir']) {
    if (typeof profile?.[key] === 'string' && profile[key].length > 0) return profile[key]
  }
  if (typeof profile?.home === 'string' && profile.home.length > 0) {
    return join(profile.home, 'profiles', process.env.DSH_PROFILE ?? 'desktop')
  }
  return undefined
}

function findManagerEntry(ctx) {
  const editor = ctx.get('configEditor')
  if (!editor || typeof editor.entries !== 'function') return undefined
  let entries
  try { entries = editor.entries() } catch { return undefined }
  return entries.find(entry => entry?.options?.name === MANAGER_PACKAGE)
}

function readServers(ctx) {
  const entry = findManagerEntry(ctx)
  const config = entry?.options?.config
  const servers = config && typeof config === 'object' ? config.servers : undefined
  return servers && typeof servers === 'object' && !Array.isArray(servers) ? servers : {}
}

function knownServerNames(ctx) {
  const names = new Set()
  try {
    for (const view of ctx.get('mcpManager')?.list?.() ?? []) {
      if (typeof view?.name === 'string') names.add(view.name)
    }
  } catch { /* optional service */ }
  try {
    for (const name of Object.keys(readServers(ctx))) names.add(name)
  } catch { /* optional service */ }
  return [...names]
}

function safeEndpoint(url) {
  try {
    const parsed = new URL(String(url))
    return `${parsed.origin}${parsed.pathname}`
  } catch {
    return ''
  }
}

function summarizeServerConfig(name, entry) {
  const config = entry && typeof entry === 'object' ? entry : {}
  const transport = config.transport === 'streamable-http' ? 'streamable-http' : 'stdio'
  return {
    name,
    transport,
    enabled: config.enabled !== false,
    endpoint: transport === 'streamable-http'
      ? safeEndpoint(config.url)
      : (typeof config.command === 'string' ? config.command : ''),
    envKeys: config.env && typeof config.env === 'object' ? Object.keys(config.env) : [],
    headerKeys: config.headers && typeof config.headers === 'object' ? Object.keys(config.headers) : [],
    oauth: config.oauth && typeof config.oauth === 'object' && config.oauth.credentialKey
      ? { credentialKey: String(config.oauth.credentialKey) }
      : undefined,
    toolLoading: typeof config.toolLoading === 'string' ? config.toolLoading : undefined,
  }
}

function stringMap(value, field) {
  if (value === undefined || value === null) return {}
  if (typeof value !== 'object' || Array.isArray(value)) throw new UserError(`${field}必须是键值对象`)
  const out = {}
  for (const [key, val] of Object.entries(value)) {
    if (typeof key !== 'string' || key.trim().length === 0) throw new UserError(`${field}的键不能为空`)
    if (typeof val !== 'string') throw new UserError(`${field}的值必须是字符串`)
    out[key] = val
  }
  return out
}

/**
 * Build one mcp-manager `servers` entry from a UI draft, preserving fields the
 * form does not edit (timeouts, reconnect policy, OAuth budgets...).
 */
function buildServerEntry(draft, previous) {
  if (!draft || typeof draft !== 'object') throw new UserError('缺少服务配置')
  const transport = draft.transport
  if (transport !== 'stdio' && transport !== 'streamable-http') {
    throw new UserError('传输方式必须为 stdio 或 streamable-http')
  }
  const next = {}
  if (previous && typeof previous === 'object') {
    for (const field of COMMON_FIELDS) {
      if (previous[field] !== undefined) next[field] = previous[field]
    }
  }
  if (draft.extra && typeof draft.extra === 'object') {
    for (const field of COMMON_FIELDS) {
      if (draft.extra[field] !== undefined) next[field] = draft.extra[field]
    }
  }
  next.transport = transport
  if (transport === 'stdio') {
    const command = typeof draft.command === 'string' ? draft.command.trim() : ''
    if (!command) throw new UserError('stdio 服务需要填写启动命令')
    if (Array.isArray(draft.args) && draft.args.some(arg => typeof arg !== 'string')) {
      throw new UserError('启动参数必须是字符串列表')
    }
    next.command = command
    next.args = Array.isArray(draft.args) ? draft.args.map(arg => String(arg)) : []
    next.env = stringMap(draft.env, '环境变量')
    next.cwd = typeof draft.cwd === 'string' ? draft.cwd.trim() : ''
  } else {
    const url = typeof draft.url === 'string' ? draft.url.trim() : ''
    if (!url) throw new UserError('streamable-http 服务需要填写 URL')
    let parsed
    try { parsed = new URL(url) } catch { throw new UserError('请输入有效的 URL') }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new UserError('URL 必须使用 http 或 https 协议')
    }
    next.url = url
    next.headers = stringMap(draft.headers, '请求头')
    const oauthDraft = draft.oauth && typeof draft.oauth === 'object' ? draft.oauth : undefined
    if (oauthDraft?.enabled === true) {
      const credentialKey = typeof oauthDraft.credentialKey === 'string' ? oauthDraft.credentialKey.trim() : ''
      if (!credentialKey.startsWith('mcp-client/')) {
        throw new UserError('OAuth 凭据键必须以 mcp-client/ 开头')
      }
      const oauth = previous?.oauth && typeof previous.oauth === 'object' ? { ...previous.oauth } : {}
      oauth.credentialKey = credentialKey
      if (typeof oauthDraft.clientId === 'string' && oauthDraft.clientId.trim()) oauth.clientId = oauthDraft.clientId.trim()
      else delete oauth.clientId
      if (typeof oauthDraft.scope === 'string' && oauthDraft.scope.trim()) oauth.scope = oauthDraft.scope.trim()
      else delete oauth.scope
      for (const field of ['requestTimeoutMs', 'authorizationTimeoutMs']) {
        if (typeof oauthDraft[field] === 'number') oauth[field] = oauthDraft[field]
      }
      next.oauth = oauth
    }
  }
  next.enabled = draft.enabled !== false
  return next
}

function validateServerEntry(ctx, name, entry) {
  const host = ctx.get('mcpClientHost')
  if (!host || typeof host.validate !== 'function') return
  const { enabled: _enabled, ...rest } = entry
  const input = {
    ...rest,
    serverName: name,
    failOnStartupError: false,
    expandTemplates: true,
    startupTimeoutMs: entry.startupTimeoutMs ?? 30000,
    toolLoading: entry.toolLoading ?? 'eager',
  }
  return host.validate(input, ['servers', name])
}


export { messageOf, classifyUrlResponse, uniqueOAuthCredentialKey, newTokenCredentialRef, tokenRefsOf, resolveProfileDir, findManagerEntry, readServers, knownServerNames, safeEndpoint, summarizeServerConfig, buildServerEntry, validateServerEntry, SERVER_NAME_PATTERN, UserError }
