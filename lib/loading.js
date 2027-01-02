// Treat DSH's prompt catalog as a version-dependent hint. Only accept the
// exact loader shape and public names that survive DSH normalization verbatim.
import { createHash } from 'node:crypto'
import { parseMcpToolName } from './prompt.js'
import { SERVER_NAME_PATTERN, UserError } from './servers.js'

export function loadingMode(value) {
  if (!['eager', 'on-demand'].includes(value)) throw new UserError('无效的工具加载方式')
  return value
}

export function supportsLoading(ctx) {
  try {
    const host = ctx.get('mcpClientHost')
    // Schema validation only. No process or connection is created.
    return host?.validate?.({
      serverName: 'loading-check', transport: 'stdio', command: 'example', toolLoading: 'on-demand',
    }, ['servers', 'loading-check'])?.toolLoading === 'on-demand'
  } catch { return false }
}

function readCatalog(loader, server, total) {
  try {
    const guidance = loader?.guidance
    if (guidance?.section !== 'mcp:' + server + ':tools' || guidance.order !== 'MCP_SERVERS') return
    const text = typeof guidance.text === 'function' ? guidance.text() : guidance.text
    const prefix = '### On-demand tools from MCP server ' + server + '\n\n' +
      'These tools are not in your tool list. Before calling one, load it with ' + loader.name + '.\n\n'
    if (typeof text !== 'string' || !text.startsWith(prefix) || text.length > 4000000) return
    const lines = text.slice(prefix.length).split('\n')
    if (Number.isInteger(total) && total !== lines.length) return
    if (lines.some(line => !line.startsWith('- '))) return
    const entries = []
    for (const line of lines.slice(0, 4096)) {
      const start = line.indexOf(': ')
      const raw = line.slice(2, start < 0 ? undefined : start)
      entries.push([raw, start < 0 ? '' : line.slice(start + 2, start + 502)])
    }
    return { entries, truncated: lines.length > entries.length }
  } catch { return undefined }
}

// A manual probe is a temporary fallback, never part of automatic polling.
// Keep only names, scoped to this profile, configuration and connection.
export function catalogKey(config, status) {
  return createHash('sha256').update(JSON.stringify([config, status?.state, status?.connectedAt, status?.attempt])).digest('hex')
}

export class ToolCatalog {
  probes = new Map()

  record(server, key, result) {
    this.probes.delete(server)
    if (!result.ok || !Array.isArray(result.toolNames) || result.closeConfirmed === false || result.cleanupError) return
    const entries = result.toolNames.slice(0, 4096).map(name => [name, ''])
    this.probes.set(server, { key, expires: Date.now() + 300000, entries,
      truncated: Boolean(result.truncated || result.toolNames.length > entries.length) })
  }

  merge(live, configs, views) {
    const byName = new Map(live.map(tool => [tool.name, tool]))
    const info = new Map()
    const statuses = new Map(views.map(view => [view.name, view.status]))
    const servers = [...new Set([...Object.keys(configs), ...statuses.keys()])]
    for (const server of this.probes.keys()) {
      const cached = this.probes.get(server)
      if (cached.expires <= Date.now() || cached.key !== catalogKey(configs[server], statuses.get(server))) {
        this.probes.delete(server)
      }
    }
    for (const [server, config] of Object.entries(configs)) {
      if (config?.toolLoading !== 'on-demand' || config.enabled === false || !SERVER_NAME_PATTERN.test(server)) continue
      const prefix = 'mcp__' + server + '__'
      const loader = byName.get(prefix + 'load_tools')
      // DSH reserves this name in on-demand mode, even if a release changes
      // the text format. Never include it in a business-tool bulk action.
      if (loader) byName.set(loader.name, { ...loader, loader: true })
      const status = statuses.get(server)
      if (status && status.state !== 'connected') continue
      const catalog = readCatalog(loader, server, status?.toolCount)
      if (catalog) this.probes.delete(server)
      const source = catalog ?? this.probes.get(server)
      const metadata = { source: catalog ? 'live' : source ? 'probe' : 'missing', partial: !!source?.truncated }
      info.set(server, metadata)
      if (!source) continue
      for (const [raw, description] of source.entries) {
        if (raw === 'load_tools') continue
        if (typeof raw !== 'string' || !/^[A-Za-z0-9_-]+$/.test(raw) || prefix.length + raw.length > 64) {
          metadata.partial = true
          continue
        }
        const name = prefix + raw
        if (parseMcpToolName(name, servers)?.server !== server) { metadata.partial = true; continue }
        if (!byName.has(name)) byName.set(name, { name, description, deferred: true })
      }
    }
    return { tools: [...byName.values()], info }
  }
}
