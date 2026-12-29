/**
 * MCP Manager (dsh-mcp-approval-manager) — Host half.
 *
 * - Adds a per-tool human-approval gate in front of MCP tool calls.
 * - Persists the switches and optional prompt notes in the current profile.
 * - Exposes an owner-only same-origin JSON API used by the Web management page.
 * - Reuses DSH's own MCP manager for connections, probing, restarts and OAuth,
 *   and the ConfigEditor for the `servers` map so there is one source of truth.
 */

import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { PolicyStore } from './lib/policies.js'
import {
  buildApprovalPrompt,
  normalizeNote,
  parseMcpToolName,
} from './lib/prompt.js'
import { DSH_SERVER_FIELDS, parseMcpImportJson } from './lib/json-import.js'
import {
  isOAuthProtectedResource,
  normalizeUrlInput,
  oauthMetadataCandidates,
  parseWwwAuthenticate,
  suggestDisplayName,
} from './lib/url-auth.js'

const PLUGIN_ID = 'mcp-approval-manager'
const API_BASE = `/${PLUGIN_ID}/api`
const MANAGER_PACKAGE = '@deepseek-ai/dsh-mcp-manager'
const SERVER_NAME_PATTERN = /^[A-Za-z0-9_-]{1,32}$/
const COMMON_FIELDS = DSH_SERVER_FIELDS

class UserError extends Error {}

function messageOf(error) {
  if (error instanceof Error) return error.message
  return String(error)
}

/** Small sample values used only for the live permission-prompt preview. */
function sampleArguments(parameters) {
  const source = parameters && typeof parameters === 'object' ? parameters : {}
  const properties = source.properties && typeof source.properties === 'object' ? source.properties : {}
  const required = new Set(Array.isArray(source.required) ? source.required : [])
  const keys = Object.keys(properties).sort((a, b) => Number(required.has(b)) - Number(required.has(a))).slice(0, 8)
  const out = {}
  for (const key of keys) {
    const prop = properties[key] && typeof properties[key] === 'object' ? properties[key] : {}
    const type = typeof prop.type === 'string' ? prop.type : (prop.enum ? 'enum' : 'string')
    if (type === 'number' || type === 'integer') out[key] = 1
    else if (type === 'boolean') out[key] = false
    else if (type === 'array') out[key] = ['示例']
    else if (type === 'object') out[key] = {}
    else out[key] = `示例 ${key}`
  }
  return out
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
          clientInfo: { name: 'dsh-mcp-approval-manager', version: '1.3.0' },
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
  host.validate(input, ['servers', name])
}

function redactErrorMessage(error, payload) {
  let message = messageOf(error)
  const secrets = []
  try {
    const draft = payload?.draft
    for (const map of [draft?.env, draft?.headers]) {
      if (map && typeof map === 'object') {
        for (const value of Object.values(map)) {
          if (typeof value === 'string' && value.length >= 4 && !value.includes('${credential:')) secrets.push(value)
        }
      }
    }
  } catch { /* ignore */ }
  for (const secret of secrets) {
    message = message.split(secret).join('[已隐藏]')
  }
  return message.slice(0, 1200)
}

async function readJsonBody(req, limit = 256 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new UserError('请求内容过大')
    chunks.push(chunk)
  }
  if (size === 0) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new UserError('请求内容不是有效的 JSON')
  }
}

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(body)
}

export function apply(ctx) {
  const profileDir = resolveProfileDir(ctx)
  const policyFile = profileDir ? join(profileDir, '.mcp-approval-manager', 'policies.json') : undefined
  const store = new PolicyStore(policyFile)
  const log = (level, message) => {
    try {
      const logger = ctx.logger
      if (logger && typeof logger[level] === 'function') logger[level](`${PLUGIN_ID}: ${message}`)
    } catch { /* logging must never break the gate */ }
  }

  store.ready.then(() => {
    if (store.loadError) log('warn', `policy file could not be read and was preserved as a backup: ${store.loadError}`)
    if (!policyFile) log('warn', 'profile directory is unavailable; approval policies are memory-only for this run')
  })

  let serverChain = Promise.resolve()
  const serialized = (operation) => {
    const run = serverChain.then(operation, operation)
    serverChain = run.catch(() => {})
    return run
  }

  const getEditor = () => {
    const editor = ctx.get('configEditor')
    const entry = findManagerEntry(ctx)
    if (!editor || !entry || typeof editor.edit !== 'function') {
      throw new UserError('当前 profile 无法编辑 MCP 服务配置（缺少 ConfigEditor）')
    }
    return { editor, entry }
  }

  const currentToolNames = () => {
    const names = new Set()
    try {
      for (const tool of ctx.get('tools')?.getAll?.() ?? []) {
        if (typeof tool?.name === 'string' && tool.name.startsWith('mcp__')) names.add(tool.name)
      }
    } catch { /* ignore */ }
    return names
  }

  /**
   * MCP tools live in the per-Agent tool scopes selected by the live presets.
   * The unscoped registry may be unavailable or may not see them, so union the
   * unscoped view with every live Agent's view, de-duplicated by public name.
   */
  const collectMcpTools = () => {
    const seen = new Set()
    const tools = []
    const add = (list) => {
      for (const tool of list ?? []) {
        if (typeof tool?.name !== 'string' || !tool.name.startsWith('mcp__')) continue
        if (seen.has(tool.name)) continue
        seen.add(tool.name)
        tools.push(tool)
      }
    }
    try { add(ctx.get('tools')?.getAll?.() ?? []) } catch { /* no unscoped root */ }
    let agents = []
    try { agents = ctx.get('agents')?.list?.() ?? [] } catch { agents = [] }
    for (const agent of agents) {
      try { add(ctx.get('tools').getAll(agent)) } catch { /* this Agent has no readable root */ }
    }
    return tools
  }

  const buildState = async () => {
    await store.ready
    const manager = ctx.get('mcpManager')
    const views = manager && typeof manager.list === 'function' ? manager.list() : []
    const serversConfig = readServers(ctx)
    const serverNames = new Set([...views.map(view => view.name), ...Object.keys(serversConfig)])
    const allTools = collectMcpTools()
    const policies = store.snapshot()
    const policyByName = new Map(policies.map(policy => [policy.name, policy]))
    const tools = []
    for (const tool of allTools) {
      if (typeof tool?.name !== 'string' || !tool.name.startsWith('mcp__')) continue
      const identity = parseMcpToolName(tool.name, [...serverNames]) ?? { rawName: tool.name }
      const policy = policyByName.get(tool.name)
      tools.push({
        name: tool.name,
        server: identity.server ?? null,
        rawName: identity.rawName,
        description: typeof tool.description === 'string' ? tool.description : '',
        parameters: tool.parameters && typeof tool.parameters === 'object' ? tool.parameters : null,
        approval: policy?.enabled === true,
        note: policy?.note ?? { object: '', action: '', interaction: '' },
        hasPolicy: policy !== undefined,
      })
    }
    tools.sort((a, b) => (a.server ?? '').localeCompare(b.server ?? '') || a.rawName.localeCompare(b.rawName))
    const online = new Set(tools.map(tool => tool.name))
    const offlinePolicies = policies.filter(policy => !online.has(policy.name))

    const servers = []
    const seen = new Set()
    for (const view of views) {
      seen.add(view.name)
      const config = serversConfig[view.name]
      servers.push({
        name: view.name,
        displayName: store.getDisplayName(view.name) ?? '',
        configured: view.configured === true,
        editable: config !== undefined,
        status: view.status ?? { state: 'unknown' },
        authorization: view.authorization,
        ...(config ? summarizeServerConfig(view.name, config) : {
          transport: undefined, enabled: false, endpoint: '', envKeys: [], headerKeys: [], oauth: undefined,
        }),
      })
    }
    for (const name of Object.keys(serversConfig)) {
      if (seen.has(name)) continue
      servers.push({
        name,
        displayName: store.getDisplayName(name) ?? '',
        configured: true,
        editable: true,
        status: { state: 'unknown' },
        ...summarizeServerConfig(name, serversConfig[name]),
      })
    }
    return {
      ok: true,
      version: 1,
      tools,
      servers,
      offlinePolicies,
      hasManager: Boolean(manager),
      canEditConfig: Boolean(ctx.get('configEditor')),
      storeLoadError: store.loadError ?? null,
      memoryOnly: !policyFile,
    }
  }

  const ensureKnownTool = (toolName, allowOffline) => {
    if (typeof toolName !== 'string' || !toolName.startsWith('mcp__') || toolName.length > 200) {
      throw new UserError('只能管理以 mcp__ 开头的 MCP 工具')
    }
    const online = currentToolNames().has(toolName)
    const existing = store.get(toolName)
    if (!online && !(allowOffline && existing)) {
      throw new UserError('该 MCP 工具当前不在线，且没有已保存的审批策略')
    }
    return { online, existing }
  }

  const dispatchAction = async (action, payload) => {
    switch (action) {
      case 'setApproval': {
        ensureKnownTool(payload.toolName, true)
        const record = await store.setApproval(payload.toolName, payload.enabled === true)
        return { ok: true, policy: record ?? null }
      }
      case 'setNote': {
        ensureKnownTool(payload.toolName, true)
        const record = await store.setNote(payload.toolName, normalizeNote(payload.note))
        return { ok: true, policy: record ?? null }
      }
      case 'clearPolicy': {
        if (typeof payload.toolName !== 'string') throw new UserError('缺少工具名称')
        await store.remove(payload.toolName)
        return { ok: true }
      }
      case 'getServer': {
        const name = String(payload.name ?? '')
        const servers = readServers(ctx)
        if (!(name in servers)) throw new UserError(`未找到可编辑的 MCP 服务 ${name}`)
        return { ok: true, name, displayName: store.getDisplayName(name) ?? '', config: servers[name] }
      }
      case 'previewNote': {
        const toolName = String(payload.toolName ?? '')
        const tool = collectMcpTools().find(candidate => candidate.name === toolName)
        if (!tool) throw new UserError('该工具当前不在线，无法预览提示内容')
        const identity = parseMcpToolName(toolName, knownServerNames(ctx))
        const prompt = buildApprovalPrompt({
          toolName,
          description: typeof tool.description === 'string' ? tool.description : '',
          args: sampleArguments(tool.parameters),
          note: normalizeNote(payload.note),
          serverNames: knownServerNames(ctx),
          serverDisplayName: identity?.server ? store.getDisplayName(identity.server) : undefined,
        })
        return { ok: true, zh: prompt.zh, en: prompt.en }
      }
      case 'previewJsonImport': {
        const parsed = parseMcpImportJson(payload.json)
        const existing = readServers(ctx)
        const servers = parsed.servers.map(server => ({
          name: server.name,
          transport: server.transport,
          endpoint: server.transport === 'streamable-http'
            ? safeEndpoint(server.draft.url)
            : server.draft.command,
          enabled: server.enabled,
          envKeys: server.envKeys,
          headerKeys: server.headerKeys,
          warnings: server.warnings,
        }))
        const conflicts = parsed.servers
          .filter(server => server.name in existing)
          .map(server => server.name)
        return {
          ok: true,
          format: parsed.format,
          servers,
          conflicts,
          errors: parsed.errors,
          warnings: parsed.warnings,
        }
      }
      case 'importServers': {
        const parsed = parseMcpImportJson(payload.json)
        if (parsed.errors.length > 0) {
          throw new UserError(`JSON 中有需要修正的问题：${parsed.errors[0].message}`)
        }
        if (parsed.servers.length === 0) throw new UserError('没有可导入的 MCP 服务')
        const mode = payload.mode === 'overwrite' ? 'overwrite' : 'skip'
        let outcome
        await serialized(async () => {
          const { editor, entry } = getEditor()
          const servers = readServers(ctx)
          const nextServers = {}
          const imported = []
          const overwritten = []
          const skipped = []
          for (const server of parsed.servers) {
            const existing = servers[server.name]
            if (existing && mode === 'skip') {
              skipped.push(server.name)
              continue
            }
            let built
            try {
              built = buildServerEntry(server.draft, existing)
              validateServerEntry(ctx, server.name, built)
            } catch (error) {
              throw new UserError(`服务 "${server.name}" 配置无效：${messageOf(error)}`)
            }
            nextServers[server.name] = built
            if (existing) overwritten.push(server.name)
            else imported.push(server.name)
          }
          if (Object.keys(nextServers).length === 0) {
            outcome = { ok: true, imported, overwritten, skipped, changed: false }
            return
          }
          await editor.edit(entry, (current) => {
            const merged = { ...(current.servers ?? {}) }
            for (const [name, value] of Object.entries(nextServers)) merged[name] = value
            return { ...current, servers: merged }
          })
          outcome = { ok: true, imported, overwritten, skipped, changed: true }
        })
        return outcome
      }
      case 'saveServer': {
        const draft = payload.draft
        const name = String(draft?.name ?? '').trim()
        if (!SERVER_NAME_PATTERN.test(name)) {
          throw new UserError('服务名称只能包含字母、数字、下划线和短横线，长度 1–32')
        }
        const originalName = typeof payload.originalName === 'string' && payload.originalName.length > 0
          ? payload.originalName : undefined
        await serialized(async () => {
          const { editor, entry } = getEditor()
          const servers = readServers(ctx)
          if (originalName !== undefined && !(originalName in servers)) {
            throw new UserError(`未找到服务 ${originalName}`)
          }
          if (name !== originalName && name in servers) {
            throw new UserError(`服务名称 ${name} 已存在`)
          }
          const previous = originalName ? servers[originalName] : undefined
          const next = buildServerEntry(draft, previous)
          validateServerEntry(ctx, name, next)
          await editor.edit(entry, (current) => {
            const nextServers = { ...(current.servers ?? {}) }
            if (originalName !== undefined && originalName !== name) delete nextServers[originalName]
            nextServers[name] = next
            return { ...current, servers: nextServers }
          })
          const displayName = typeof payload.displayName === 'string' ? payload.displayName : ''
          if (originalName !== undefined && originalName !== name) await store.setDisplayName(originalName, '')
          await store.setDisplayName(name, displayName)
        })
        return { ok: true, name }
      }
      case 'setServerDisplayName': {
        const name = String(payload.name ?? '')
        await serialized(async () => {
          if (!(name in readServers(ctx))) throw new UserError(`未找到可编辑的 MCP 服务 ${name}`)
          await store.setDisplayName(name, typeof payload.displayName === 'string' ? payload.displayName : '')
        })
        return { ok: true }
      }
      case 'setServerEnabled': {
        const name = String(payload.name ?? '')
        await serialized(async () => {
          const { editor, entry } = getEditor()
          const servers = readServers(ctx)
          if (!(name in servers)) throw new UserError(`未找到可编辑的 MCP 服务 ${name}`)
          await editor.edit(entry, (current) => {
            const currentServers = { ...(current.servers ?? {}) }
            const previous = currentServers[name]
            if (!previous) throw new UserError(`服务 ${name} 已不存在`)
            currentServers[name] = { ...previous, enabled: payload.enabled === true }
            return { ...current, servers: currentServers }
          })
        })
        return { ok: true }
      }
      case 'removeServer': {
        const name = String(payload.name ?? '')
        await serialized(async () => {
          const { editor, entry } = getEditor()
          const servers = readServers(ctx)
          if (!(name in servers)) throw new UserError(`未找到可编辑的 MCP 服务 ${name}`)
          const previous = servers[name]
          await editor.edit(entry, (current) => {
            const currentServers = { ...(current.servers ?? {}) }
            delete currentServers[name]
            return { ...current, servers: currentServers }
          })
          await store.setDisplayName(name, '')
          const credentials = ctx.get('credentials')
          if (credentials && typeof credentials.unset === 'function') {
            for (const ref of tokenRefsOf(previous)) {
              try { await credentials.unset(ref) } catch { /* ignore */ }
            }
          }
        })
        return { ok: true }
      }
      case 'restartServer': {
        const manager = ctx.get('mcpManager')
        if (!manager || typeof manager.restart !== 'function') throw new UserError('DSH MCP 管理器当前不可用')
        await manager.restart(String(payload.name ?? ''))
        return { ok: true }
      }
      case 'probeServer': {
        const manager = ctx.get('mcpManager')
        if (!manager || typeof manager.probe !== 'function') throw new UserError('DSH MCP 管理器当前不可用')
        const result = await manager.probe(String(payload.name ?? ''), { timeoutMs: 20000 })
        return {
          ok: true,
          result: {
            ok: result.ok === true,
            stage: result.stage,
            message: typeof result.message === 'string' ? result.message : undefined,
            durationMs: result.durationMs,
            toolNames: Array.isArray(result.toolNames) ? result.toolNames.slice(0, 100) : undefined,
            truncated: result.truncated === true,
            closeConfirmed: result.closeConfirmed,
            cleanupError: typeof result.cleanupError === 'string' ? result.cleanupError : undefined,
          },
        }
      }
      case 'probeUrl': {
        let normalized
        try { normalized = normalizeUrlInput(payload.url) } catch (error) { throw new UserError(messageOf(error)) }
        const host = ctx.get('mcpClientHost')
        if (!host || typeof host.probe !== 'function') throw new UserError('DSH MCP 客户端当前不可用')
        const existingEntry = Object.entries(readServers(ctx)).find(([, candidate]) => (
          candidate && candidate.transport === 'streamable-http' && candidate.url === normalized.url
        ))
        const existing = existingEntry
          ? { name: existingEntry[0], displayName: store.getDisplayName(existingEntry[0]) ?? '' }
          : undefined
        let config
        try {
          config = host.validate({
            serverName: 'url-probe', transport: 'streamable-http', url: normalized.url,
            failOnStartupError: false, expandTemplates: true, startupTimeoutMs: 30000, toolLoading: 'eager',
          }, ['servers', 'url-probe'])
        } catch (error) {
          throw new UserError(`网址无效：${messageOf(error)}`)
        }
        const probed = await host.probe(config, { timeoutMs: 20000 })
        if (probed.ok) {
          return {
            ok: true, url: normalized.url, addedScheme: normalized.addedScheme,
            classification: 'none',
            serverInfo: probed.serverInfo,
            toolCount: Array.isArray(probed.toolNames) ? probed.toolNames.length : 0,
            truncated: probed.truncated === true,
            durationMs: probed.durationMs,
            suggestedName: suggestDisplayName(normalized.url, probed.serverInfo),
            existing,
          }
        }
        const http = await classifyUrlResponse(normalized.url)
        const classified = (http.classification === 'unreachable' || http.classification === 'failed')
          && /requires authorization|HTTP 401/i.test(String(probed.message ?? ''))
          ? 'auth-unknown'
          : http.classification
        return {
          ok: true, url: normalized.url, addedScheme: normalized.addedScheme,
          classification: classified,
          statusCode: http.statusCode,
          detail: http.detail,
          message: probed.message,
          stage: probed.stage,
          durationMs: probed.durationMs,
          cleanupError: probed.cleanupError,
          suggestedName: suggestDisplayName(normalized.url, undefined),
          existing,
        }
      }
      case 'addUrlServer': {
        let normalized
        try { normalized = normalizeUrlInput(payload.url) } catch (error) { throw new UserError(messageOf(error)) }
        const url = normalized.url
        const auth = payload.auth && typeof payload.auth === 'object' ? payload.auth : {}
        const kind = ['oauth', 'bearer', 'basic'].includes(auth.kind) ? auth.kind : 'none'
        const displayName = typeof payload.displayName === 'string' ? payload.displayName.trim().slice(0, 60) : ''
        let outcome
        await serialized(async () => {
          const { editor, entry } = getEditor()
          const servers = readServers(ctx)
          const duplicate = Object.keys(servers).find(name => {
            const candidate = servers[name]
            return candidate && candidate.transport === 'streamable-http' && candidate.url === url
          })
          let name = 'url-1'
          if (duplicate) {
            if (payload.useExisting !== true) throw new UserError(`这个网址已经添加为服务「${duplicate}」`)
            name = duplicate
          } else {
            for (let index = 1; index < 100000; index++) {
              name = `url-${index}`
              if (!(name in servers)) break
            }
          }
          const previous = duplicate ? servers[duplicate] : undefined
          const next = previous && typeof previous === 'object'
            ? { ...previous, transport: 'streamable-http', url }
            : { transport: 'streamable-http', url, headers: {}, enabled: true }
          if (!next.headers || typeof next.headers !== 'object' || Array.isArray(next.headers)) next.headers = {}
          if (kind === 'none') next.enabled = true
          let credentialRef
          if (kind === 'oauth') {
            const hasAuthHeader = Object.keys(next.headers).some(key => key.toLowerCase() === 'authorization')
            if (hasAuthHeader) {
              throw new UserError('这个服务已经配置了 Authorization 请求头，不能同时使用网页登录。请先在「编辑 → 高级设置」里移除该请求头，或改用访问令牌。')
            }
            next.enabled = false
            next.oauth = {
              ...(previous?.oauth && typeof previous.oauth === 'object' ? previous.oauth : {}),
              credentialKey: previous?.oauth?.credentialKey || uniqueOAuthCredentialKey(servers, name),
            }
          } else if (kind === 'bearer' || kind === 'basic') {
            delete next.oauth
            const credentials = ctx.get('credentials')
            if (!credentials || typeof credentials.set !== 'function') {
              throw new UserError('DSH 凭据服务不可用，无法保存访问令牌')
            }
            let secret
            let headerName = 'Authorization'
            let prefix = 'Basic'
            if (kind === 'bearer') {
              const token = typeof auth.token === 'string' ? auth.token.trim().replace(/^Bearer\s+/i, '') : ''
              if (!token) throw new UserError('请输入访问令牌')
              secret = token
              prefix = typeof auth.prefix === 'string' ? auth.prefix.trim() : 'Bearer'
              if (typeof auth.headerName === 'string' && auth.headerName.trim()) headerName = auth.headerName.trim()
            } else {
              const username = typeof auth.username === 'string' ? auth.username : ''
              const password = typeof auth.password === 'string' ? auth.password : ''
              if (!username) throw new UserError('请输入用户名')
              if (username.includes(':')) throw new UserError('用户名不能包含冒号')
              if (!password) throw new UserError('请输入密码')
              secret = Buffer.from(`${username}:${password}`, 'utf8').toString('base64')
            }
            if (!/^[A-Za-z0-9-]+$/.test(headerName)) throw new UserError('请求头名称无效')
            credentialRef = newTokenCredentialRef(name)
            await credentials.set(credentialRef, secret)
            next.headers[headerName] = prefix
              ? `${prefix} \${credential:${credentialRef}}`
              : `\${credential:${credentialRef}}`
          }
          try {
            validateServerEntry(ctx, name, next)
            await editor.edit(entry, (current) => {
              const nextServers = { ...(current.servers ?? {}) }
              nextServers[name] = next
              return { ...current, servers: nextServers }
            })
            const resolvedDisplayName = displayName
              || (duplicate ? (store.getDisplayName(name) ?? '') : '')
              || suggestDisplayName(url, undefined)
            await store.setDisplayName(name, resolvedDisplayName)
            outcome = { ok: true, name, displayName: resolvedDisplayName, auth: kind }
          } catch (error) {
            if (credentialRef) {
              try { await ctx.get('credentials')?.unset?.(credentialRef) } catch { /* ignore */ }
            }
            throw error
          }
        })
        return outcome
      }
      case 'startAuthorization': {
        const manager = ctx.get('mcpManager')
        if (!manager || typeof manager.startAuthorization !== 'function') {
          throw new UserError('DSH MCP 管理器当前不可用')
        }
        const attempt = await manager.startAuthorization(String(payload.name ?? ''))
        return { ok: true, authorization: attempt }
      }
      case 'cancelAuthorization': {
        const manager = ctx.get('mcpManager')
        if (!manager || typeof manager.cancelAuthorization !== 'function') {
          throw new UserError('DSH MCP 管理器当前不可用')
        }
        await manager.cancelAuthorization(String(payload.name ?? ''), payload.id)
        return { ok: true }
      }
      case 'signOut': {
        const manager = ctx.get('mcpManager')
        if (!manager || typeof manager.signOut !== 'function') throw new UserError('DSH MCP 管理器当前不可用')
        await manager.signOut(String(payload.name ?? ''))
        return { ok: true }
      }
      default:
        throw new UserError(`未知操作：${String(action)}`)
    }
  }

  async function handleRequest(req, res, peer) {
    if (peer?.principal?.kind !== 'owner') {
      sendJson(res, 403, { ok: false, error: '仅 DSH 所有者可以管理 MCP 服务与审批策略' })
      return
    }
    const url = new URL(req.url ?? '/', 'http://mcp-approval-manager.invalid')
    if (req.method === 'GET' && url.pathname === `${API_BASE}/state`) {
      try {
        sendJson(res, 200, await buildState())
      } catch (error) {
        sendJson(res, 500, { ok: false, error: messageOf(error).slice(0, 500) })
      }
      return
    }
    if (req.method === 'POST' && url.pathname === `${API_BASE}/action`) {
      let payload
      try {
        payload = await readJsonBody(req)
      } catch (error) {
        sendJson(res, 400, { ok: false, error: messageOf(error) })
        return
      }
      try {
        const result = await dispatchAction(payload?.action, payload?.payload ?? {})
        sendJson(res, 200, result)
      } catch (error) {
        const status = error instanceof UserError ? 400 : 500
        sendJson(res, status, { ok: false, error: redactErrorMessage(error, payload?.payload) })
      }
      return
    }
    sendJson(res, 404, { ok: false, error: '未找到接口' })
  }

  // Wait for the Web server if this bundle is loaded before the web profile's
  // webServer row (bundle composition order can differ between profiles).
  ctx.inject(['webServer'], (scope) => {
    scope.effect(
      () => scope.webServer.register({
        kind: 'prefix',
        path: API_BASE,
        auth: 'required',
        handler: (req, res, peer) => handleRequest(req, res, peer),
      }),
      'mcp-approval-manager: owner-only management API',
    )
  })

  // The actual gate. It runs for every tool dispatch, calls the rest of the
  // pre-execute waterfall first so explicit denials and other policies keep
  // their meaning, then upgrades an allowed MCP call to a one-shot approval.
  ctx.on('tools/pre-execute', async (exec, next) => {
    const decision = await next()
    if (decision.kind !== 'allow') return decision
    if (typeof exec?.name !== 'string' || !exec.name.startsWith('mcp__')) return decision
    await store.ready
    const policy = store.get(exec.name)
    if (!policy?.enabled) return decision
    // A session whose approval policy is "never" is in the full-access
    // permission mode: the user has chosen not to be asked. DSH would reject
    // our ask without showing a prompt, so honor that choice and let the call
    // through instead of silently blocking it.
    if (exec.agent !== undefined) {
      const approval = ctx.get('approval')
      let sessionPolicy
      try { sessionPolicy = approval?.overrideOf?.(exec.agent.session) } catch { sessionPolicy = undefined }
      if (sessionPolicy === undefined) sessionPolicy = approval?.config?.policy
      if (sessionPolicy === 'never') return decision
    }
    const serverNames = knownServerNames(ctx)
    const identity = parseMcpToolName(exec.name, serverNames)
    const displayReason = buildApprovalPrompt({
      toolName: exec.name,
      description: exec.definition?.description ?? '',
      args: exec.arguments,
      note: policy.note,
      serverNames,
      serverDisplayName: identity?.server ? store.getDisplayName(identity.server) : undefined,
    })
    return {
      kind: 'ask',
      reason: `MCP tool "${exec.name}" requires human approval before it runs (enabled in MCP Manager)`,
      displayReason,
    }
  })

  log('info', `loaded with ${store.tools.size} saved approval policy(ies)`)
}
