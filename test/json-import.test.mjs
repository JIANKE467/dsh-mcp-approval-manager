import test from 'node:test'
import assert from 'node:assert/strict'
import { parseMcpImportJson } from '../lib/json-import.js'

test('imports Claude Desktop mcpServers stdio config', () => {
  const parsed = parseMcpImportJson(JSON.stringify({
    mcpServers: {
      filesystem: {
        command: 'npx',
        args: ['-y', '@modelcontextprotocol/server-filesystem', '/tmp'],
        env: { DEBUG: '1' },
      },
    },
  }))
  assert.equal(parsed.format, 'mcpServers')
  assert.deepEqual(parsed.errors, [])
  assert.equal(parsed.servers.length, 1)
  const server = parsed.servers[0]
  assert.equal(server.name, 'filesystem')
  assert.equal(server.transport, 'stdio')
  assert.equal(server.draft.command, 'npx')
  assert.deepEqual(server.draft.args, ['-y', '@modelcontextprotocol/server-filesystem', '/tmp'])
  assert.deepEqual(server.draft.env, { DEBUG: '1' })
  assert.equal(server.enabled, true)
  assert.ok(server.warnings.some(w => w.includes('${credential:')))
})

test('imports remote HTTP servers with type aliases and headers', () => {
  for (const type of ['http', 'streamable-http', 'streamableHttp']) {
    const parsed = parseMcpImportJson({
      mcpServers: {
        remote: { type, url: 'https://example.com/mcp', headers: { Authorization: 'Bearer ${credential:MCP_TOKEN}' } },
      },
    })
    assert.deepEqual(parsed.errors, [], type)
    assert.equal(parsed.servers[0].transport, 'streamable-http')
    assert.equal(parsed.servers[0].draft.url, 'https://example.com/mcp')
    assert.deepEqual(parsed.servers[0].draft.headers, { Authorization: 'Bearer ${credential:MCP_TOKEN}' })
    assert.ok(!parsed.servers[0].warnings.some(w => w.includes('${credential:')))
  }
})

test('infers transport when type is omitted and maps enabled/disabled', () => {
  const parsed = parseMcpImportJson({
    servers: {
      local: { command: 'node', args: ['server.js'], disabled: true },
      remote: { url: 'https://example.com/mcp' },
    },
  })
  assert.equal(parsed.format, 'servers')
  assert.deepEqual(parsed.errors, [])
  assert.equal(parsed.servers.find(s => s.name === 'local').enabled, false)
  assert.equal(parsed.servers.find(s => s.name === 'remote').transport, 'streamable-http')
  assert.equal(parsed.servers.find(s => s.name === 'remote').enabled, true)
})

test('accepts a plain map and carries DSH oauth + timeout fields', () => {
  const parsed = parseMcpImportJson({
    oauthServer: {
      transport: 'streamable-http',
      url: 'https://example.com/mcp',
      oauth: { credentialKey: 'mcp-client/example', clientId: 'cid', scope: 'read', requestTimeoutMs: 5000 },
      toolCallTimeoutMs: 90000,
      startupTimeoutMs: 20000,
      toolLoading: 'eager',
    },
  })
  assert.equal(parsed.format, 'map')
  assert.deepEqual(parsed.errors, [])
  const server = parsed.servers[0]
  assert.deepEqual(server.draft.oauth, {
    enabled: true, credentialKey: 'mcp-client/example', clientId: 'cid', scope: 'read', requestTimeoutMs: 5000,
  })
  assert.equal(server.draft.extra.toolCallTimeoutMs, 90000)
  assert.equal(server.draft.extra.startupTimeoutMs, 20000)
  assert.equal(server.draft.extra.toolLoading, 'eager')
})

test('rejects SSE, missing command/url, bad names, and invalid URLs with paths', () => {
  const sse = parseMcpImportJson({ mcpServers: { legacy: { type: 'sse', url: 'https://example.com/sse' } } })
  assert.equal(sse.servers.length, 0)
  assert.match(sse.errors[0].message, /SSE/)
  assert.equal(sse.errors[0].path, '$.mcpServers.legacy.type')

  const missing = parseMcpImportJson({ mcpServers: { blank: {} } })
  assert.match(missing.errors[0].message, /缺少 command 或 url/)

  const badName = parseMcpImportJson({ mcpServers: { 'bad name': { command: 'node' } } })
  assert.match(badName.errors[0].message, /服务名/)

  const badUrl = parseMcpImportJson({ mcpServers: { remote: { url: 'ftp://example.com/mcp' } } })
  assert.match(badUrl.errors[0].message, /http 或 https/)
})

test('reports malformed JSON and unsupported top-level shapes', () => {
  assert.match(parseMcpImportJson('{ nope').errors[0].message, /JSON 解析失败/)
  assert.match(parseMcpImportJson('').errors[0].message, /请粘贴/)
  assert.match(parseMcpImportJson('[]').errors[0].message, /顶层必须是 JSON 对象/)
  assert.match(parseMcpImportJson({ foo: 'bar' }).errors[0].message, /未找到 MCP 服务配置/)
})

test('warns about unknown fields and plaintext secrets but still parses', () => {
  const parsed = parseMcpImportJson({
    mcpServers: {
      demo: { command: 'node', args: ['a.js'], env: { API_KEY: 'plain-secret' }, alwaysAllow: ['x'] },
    },
  })
  assert.deepEqual(parsed.errors, [])
  assert.ok(parsed.servers[0].warnings.some(w => w.includes('alwaysAllow')))
  assert.ok(parsed.servers[0].warnings.some(w => w.includes('明文')))
})

test('ambiguous command + url without type is rejected', () => {
  const parsed = parseMcpImportJson({ mcpServers: { both: { command: 'node', url: 'https://example.com/mcp' } } })
  assert.equal(parsed.servers.length, 0)
  assert.match(parsed.errors[0].message, /同时包含 command 和 url/)
})
