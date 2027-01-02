/**
 * MCP Manager (dsh-mcp-approval-manager) — Host half.
 *
 * - Adds a per-tool human-approval gate in front of MCP tool calls.
 * - Persists the switches and optional prompt notes in the current profile.
 * - Exposes an owner-only same-origin JSON API used by the Web management page.
 * - Reuses DSH's own MCP manager for connections, probing, restarts and OAuth,
 *   and the ConfigEditor for the `servers` map so there is one source of truth.
 */

import { ToolCatalog, catalogKey, loadingMode, supportsLoading } from './lib/loading.js'
import { History } from './lib/history.js'
import { sessionMode } from './lib/session.js'
import { registerGate } from './lib/gate.js'
import { join } from 'node:path'
import { PolicyStore } from './lib/policies.js'
import {
  buildApprovalPrompt,
  normalizeNote,
  parseMcpToolName,
} from './lib/prompt.js'
import { parseMcpImportJson } from './lib/json-import.js'
import { normalizeUrlInput, suggestDisplayName } from './lib/url-auth.js'
import { registerApi } from './lib/http.js'
import { messageOf, classifyUrlResponse, uniqueOAuthCredentialKey, newTokenCredentialRef, tokenRefsOf, resolveProfileDir, findManagerEntry, readServers, knownServerNames, safeEndpoint, summarizeServerConfig, buildServerEntry, validateServerEntry, SERVER_NAME_PATTERN, UserError } from './lib/servers.js'

const PLUGIN_ID = 'mcp-approval-manager'
const API_BASE = `/${PLUGIN_ID}/api`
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

  const history = new History(profileDir && join(profileDir, '.mcp-approval-manager', 'history.json'),
    () => log('warn', 'MCP call history unavailable'))
  history.bind(ctx)

  store.ready.then(() => {
    if (store.loadError) log('warn', `policy file unavailable, requesting confirmation until recovered: ${store.loadError}`)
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

  const catalog = new ToolCatalog()
  const knownTools = () => catalog.merge(collectMcpTools(), readServers(ctx), ctx.get('mcpManager')?.list?.() ?? []).tools
  const requireLoading = () => {
    if (!supportsLoading(ctx)) throw new UserError('当前 DSH 不支持按需加载')
  }

  const buildState = async (sessionId) => {
    await store.ready
    const manager = ctx.get('mcpManager')
    const views = manager && typeof manager.list === 'function' ? manager.list() : []
    const serversConfig = readServers(ctx)
    const serverNames = new Set([...views.map(view => view.name), ...Object.keys(serversConfig)])
    const { tools: allTools, info } = catalog.merge(collectMcpTools(), serversConfig, views)
    const policies = store.snapshot()
    const policyByName = new Map(policies.map(policy => [policy.name, policy]))
    const tools = []
    for (const tool of allTools) {
      if (typeof tool?.name !== 'string' || !tool.name.startsWith('mcp__')) continue
      const identity = parseMcpToolName(tool.name, [...serverNames]) ?? { rawName: tool.name }
      const policy = policyByName.get(tool.name)
      tools.push({
        name: tool.name,
        deferred: tool.deferred === true,
        loader: tool.loader === true,
        server: identity.server ?? null,
        rawName: identity.rawName,
        description: typeof tool.description === 'string' ? tool.description : '',
        parameters: tool.parameters && typeof tool.parameters === 'object' ? tool.parameters : null,
        approval: store.resolve(tool.name, identity.server).enabled,
        source: store.resolve(tool.name, identity.server).source,
        destructive: tool.annotations?.destructiveHint === true,
        note: policy?.note ?? { object: '', action: '', interaction: '' },
        hasPolicy: policy !== undefined,
      })
    }
    tools.sort((a, b) => (a.server ?? '').localeCompare(b.server ?? '') || a.rawName.localeCompare(b.rawName))
    const online = new Set(tools.map(tool => tool.name))
    const offlinePolicies = policies.filter(policy => !online.has(policy.name)).map(rule => ({
      ...rule, ...store.resolve(rule.name, parseMcpToolName(rule.name, [...serverNames, ...store.defaults.keys()])?.server),
    }))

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
    for (const server of servers) server.catalog = info.get(server.name)
    // DSH retires the transient authorization attempt when an entry remounts.
    // Only request metadata for this entry's grant, never its payload or client registrations.
    await Promise.all(servers.map(async ({ oauth }) => {
      if (!oauth?.credentialKey.startsWith('mcp-client/')) return
      try {
        const info = await ctx.get('credentials')?.describeRecord?.(oauth.credentialKey)
        if (typeof info?.configured === 'boolean') {
          oauth.hasGrant = info.configured && info.kind === 'grant'
        }
      } catch { /* Older/unavailable providers leave the grant state unknown. */ }
    }))
    return {
      ok: true,
      version: 1,
      tools,
      servers,
      offlinePolicies,
      defaults: Object.fromEntries(store.defaults),
      sessionMode: sessionMode(ctx, sessionId),
      hasManager: Boolean(manager),
      canLoadOnDemand: Boolean(manager && supportsLoading(ctx)),
      canEditConfig: Boolean(ctx.get('configEditor')),
      storeLoadError: store.loadError ?? null,
      canRestore: Boolean(store.canRestore),
      backupFailed: store.backupFailed,
      memoryOnly: !policyFile,
    }
  }

  const ensureKnownTool = (toolName, online, allowOffline = false) => {
    if (typeof toolName !== 'string' || !toolName.startsWith('mcp__') || toolName.length > 200) {
      throw new UserError('只能管理以 mcp__ 开头的 MCP 工具')
    }
    if (!online.has(toolName) && !(allowOffline && store.get(toolName))) {
      throw new UserError('该 MCP 工具当前不在线，请刷新工具列表')
    }
  }

  const hasSavedTools = name => store.defaults.has(name) || store.serverTools(name, [...knownServerNames(ctx), name]).length > 0
  const checkNewName = name => {
    if (hasSavedTools(name)) throw new UserError('该内部标识有旧的工具策略，请更换标识或先在权限管理中清除旧策略')
  }

  const dispatchAction = async (action, payload) => {
    await store.ready
    if (store.loadError && [
      'setToolLoading', 'saveServer', 'removeServer', 'addUrlServer', 'importServers', 'setServerDisplayName',
      'setApproval', 'setApprovals', 'setNote', 'clearPolicy', 'replaceRules', 'setDefault', 'inheritRule',
    ].includes(action)) {
      throw new UserError('策略文件异常，请先恢复策略')
    }
    switch (action) {
      case 'getHistory':
        return { ok: true, history: await history.list() }
      case 'configureHistory':
        return serialized(async () => {
          if (typeof payload.enabled !== 'boolean' || ![7,30,90].includes(payload.days) ||
              (payload.clear !== undefined && typeof payload.clear !== 'boolean')) throw new UserError('Invalid history settings')
          await history.configure(payload)
          return { ok: true, history: await history.list() }
        })
      case 'exportRules':
        return { ok: true, rules: store.exportRules() }
      case 'replaceRules':
        return serialized(async () => {
          if (payload.confirm !== true) throw new UserError('请确认替换审批策略')
          try { await store.replaceRules(payload.rules) }
          catch { throw new UserError('无法导入审批策略，请检查文件格式与写入权限') }
          return { ok: true }
        })
      case 'setDefault':
        return serialized(async () => {
          const { name, enabled } = payload
          if (typeof enabled !== 'boolean' && enabled !== null) throw new UserError('缺少审批方式')
          if (name !== '*' && !knownServerNames(ctx).includes(name) &&
              !(enabled === null && store.defaults.has(name))) throw new UserError('未找到服务')
          await store.setDefault(name, enabled)
          return { ok: true }
        })
      case 'inheritRule':
        return serialized(async () => {
          ensureKnownTool(payload.toolName, new Set(knownTools().map(t => t.name)), true)
          await store.inherit(payload.toolName)
          return { ok: true }
        })
      case 'restorePolicies':
        return serialized(async () => {
          await store.restore()
          return { ok: true }
        })
      case 'setApproval':
      case 'setApprovals':
      case 'setNote':
      case 'clearPolicy':
        return serialized(async () => {
          const online = new Set(knownTools()
            .filter(tool => action !== 'setApprovals' || !tool.loader)
            .map(tool => tool.name))
          if (action === 'setApprovals') {
            if (!Array.isArray(payload.toolNames) || !payload.toolNames.length || typeof payload.enabled !== 'boolean') {
              throw new UserError('请选择工具和审批方式')
            }
            const names = [...new Set(payload.toolNames)]
            for (const name of names) ensureKnownTool(name, online)
            await store.setApprovals(names, payload.enabled)
            return { ok: true, count: names.length }
          }
          const name = payload.toolName
          ensureKnownTool(name, online, true)
          if (action === 'clearPolicy') {
            await store.remove(name)
            return { ok: true }
          }
          if (action === 'setApproval' && typeof payload.enabled !== 'boolean') throw new UserError('缺少审批方式')
          const record = action === 'setNote'
            ? await store.setNote(name, normalizeNote(payload.note))
            : await store.setApproval(name, payload.enabled)
          return { ok: true, policy: record ?? null }
        })
      case 'getServer': {
        const name = String(payload.name ?? '')
        const servers = readServers(ctx)
        if (!(name in servers)) throw new UserError(`未找到可编辑的 MCP 服务 ${name}`)
        return { ok: true, name, displayName: store.getDisplayName(name) ?? '', config: servers[name] }
      }
      case 'previewNote': {
        const toolName = String(payload.toolName ?? '')
        const tool = knownTools().find(candidate => candidate.name === toolName)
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
            if (!existing) checkNewName(server.name)
            if (server.draft.extra?.toolLoading === 'on-demand') requireLoading()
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
          if (draft.toolLoading !== undefined) {
            requireLoading()
            next.toolLoading = loadingMode(draft.toolLoading)
          }
          validateServerEntry(ctx, name, next)
          const rename = originalName && originalName !== name
          const known = knownServerNames(ctx)
          if (name !== originalName) checkNewName(name)
          if (rename && typeof payload.migratePolicies !== 'boolean') {
            throw new UserError('请确认是否迁移审批策略')
          }
          const migrate = rename && payload.migratePolicies
          if (migrate) {
            try { await store.copyServer(originalName, name, known) }
            catch (error) { throw new UserError(messageOf(error)) }
          }
          try {
            await editor.edit(entry, (current) => {
              const nextServers = { ...(current.servers ?? {}) }
              if (rename) delete nextServers[originalName]
              nextServers[name] = next
              return { ...current, servers: nextServers }
            })
          } catch (error) {
            if (migrate) await store.retireServer(name, [...known, name], true)
            throw error
          }
          const label = typeof payload.displayName === 'string' ? payload.displayName : ''
          if (rename) await store.retireServer(originalName, known, migrate, { name, label })
          else await store.setDisplayName(name, label)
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
      case 'setToolLoading':
        return serialized(async () => {
          requireLoading()
          const mode = loadingMode(payload.mode)
          if (!Array.isArray(payload.names) || !payload.names.length ||
              payload.names.some(n => typeof n !== 'string' || !SERVER_NAME_PATTERN.test(n))) throw new UserError('未找到服务')
          const names = new Set(payload.names)
          const { editor, entry } = getEditor()
          const views = ctx.get('mcpManager')?.list?.() ?? []
          if (views.some(v => names.has(v.name) && ['starting','waiting-browser','exchanging','committing'].includes(v.authorization?.phase))) {
            throw new UserError('请等待服务登录完成后再切换加载方式')
          }
          await editor.edit(entry, current => {
            const servers = { ...current.servers }
            for (const name of names) {
              if (!Object.hasOwn(servers, name) || !servers[name]) throw new UserError('未找到服务')
              const next = { ...servers[name], toolLoading: mode }
              validateServerEntry(ctx, name, next)
              servers[name] = next
            }
            return { ...current, servers }
          })
          for (const name of names) catalog.probes.delete(name)
          return { ok: true }
        })
      case 'setServerEnabled': {
        const name = String(payload.name ?? '')
        await serialized(async () => {
          const { editor, entry } = getEditor()
          if (payload.authorizationId !== undefined) {
            const attempt = ctx.get('mcpManager')?.list?.().find(view => view.name === name)?.authorization
            if (attempt?.id !== payload.authorizationId || attempt?.phase !== 'authorized') {
              throw new UserError('登录请求已变化，请检查服务状态')
            }
          }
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
          const known = knownServerNames(ctx)
          await editor.edit(entry, (current) => {
            const currentServers = { ...(current.servers ?? {}) }
            delete currentServers[name]
            return { ...current, servers: currentServers }
          })
          await store.retireServer(name, known, payload.clearPolicies === true)
          const credentials = ctx.get('credentials')
          const retained = tokenRefsOf(Object.entries(servers).filter(([key]) => key !== name))
          if (credentials && typeof credentials.unset === 'function') {
            for (const ref of tokenRefsOf(previous)) {
              if (retained.has(ref)) continue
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
        const name = String(payload.name ?? '')
        const config = readServers(ctx)[name]
        const lazy = config?.toolLoading === 'on-demand' && config.enabled !== false
        const key = lazy ? catalogKey(config, manager.list?.().find(v => v.name === name)?.status) : null
        const result = await manager.probe(name, { timeoutMs: 20000, maxToolNames: 4096 })
        if (lazy) catalog.record(name, key, result)
        return {
          ok: true,
          result: {
            ok: result.ok === true,
            stage: result.stage,
            message: typeof result.message === 'string' ? result.message : undefined,
            durationMs: result.durationMs,
            toolNames: Array.isArray(result.toolNames) ? result.toolNames.slice(0, 4096) : undefined,
            truncated: result.truncated === true || result.toolNames?.length > 4096,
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
              if (!(name in servers) && !hasSavedTools(name)) break
              if (index === 99999) throw new UserError('无法生成可用的服务标识')
            }
          }
          if (!duplicate) checkNewName(name)
          const previous = duplicate ? servers[duplicate] : undefined
          const next = previous && typeof previous === 'object'
            ? { ...previous, transport: 'streamable-http', url }
            : { transport: 'streamable-http', url, headers: {}, enabled: true }
          if (!previous && payload.toolLoading !== undefined) {
            requireLoading()
            next.toolLoading = loadingMode(payload.toolLoading)
          }
          next.headers = { ...next.headers }
          if (kind === 'none') next.enabled = true
          let credentialRef
          if (kind === 'oauth') {
            const hasAuthHeader = Object.keys(next.headers).some(key => key.toLowerCase() === 'authorization')
            if (hasAuthHeader) {
              throw new UserError('这个服务已经配置了 Authorization 请求头，不能同时使用网页登录。请先在「编辑 → 高级设置」里移除该请求头，或改用访问令牌。')
            }
            next.enabled = previous ? previous.enabled !== false : false
            next.oauth = {
              ...(previous?.oauth && typeof previous.oauth === 'object' ? previous.oauth : {}),
              credentialKey: previous?.oauth?.credentialKey || uniqueOAuthCredentialKey(servers, name),
            }
          } else if (kind === 'bearer' || kind === 'basic') {
            next.enabled = true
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
            for (const key of Object.keys(next.headers)) {
              if (key.toLowerCase() === headerName.toLowerCase()) delete next.headers[key]
            }
            credentialRef = newTokenCredentialRef(name)
            await credentials.set(credentialRef, secret)
            next.headers[headerName] = prefix
              ? `${prefix} \${credential:${credentialRef}}`
              : `\${credential:${credentialRef}}`
          }
          try {
            const config = validateServerEntry(ctx, name, next)
            if (credentialRef) {
              const host = ctx.get('mcpClientHost')
              if (!config || !host?.probe) throw new UserError('当前 DSH 无法验证连接，未保存配置')
              let result
              try { result = await host.probe(config, { timeoutMs: 20000 }) }
              catch { throw new UserError('验证连接失败，未保存配置，请检查网络和登录信息') }
              if (!result?.ok) throw new UserError('验证连接失败，未保存配置，请检查网址、令牌或账号密码')
            }
            await editor.edit(entry, (current) => {
              const nextServers = { ...(current.servers ?? {}) }
              nextServers[name] = next
              return { ...current, servers: nextServers }
            })
          } catch (error) {
            if (credentialRef) {
              try { await ctx.get('credentials')?.unset?.(credentialRef) } catch { /* ignore */ }
            }
            throw error
          }
          // After the editor commits, the configuration owns the new credential.
          if (previous && credentialRef) {
            const retained = tokenRefsOf({ ...servers, [name]: next })
            for (const ref of tokenRefsOf(previous)) {
              if (!retained.has(ref)) {
                try { await ctx.get('credentials')?.unset?.(ref) } catch { log('warn', 'could not retire previous credential') }
              }
            }
          }
          const resolvedDisplayName = displayName
            || (duplicate ? (store.getDisplayName(name) ?? '') : '')
            || suggestDisplayName(url, undefined)
          await store.setDisplayName(name, resolvedDisplayName)
          outcome = { ok: true, name, displayName: resolvedDisplayName, auth: kind }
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

  registerApi(ctx, API_BASE, buildState, dispatchAction)
  registerGate(ctx, store, history, log)

  log('info', `loaded with ${store.tools.size} saved approval policy(ies)`)
}
