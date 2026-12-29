import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isOAuthProtectedResource,
  normalizeUrlInput,
  oauthMetadataCandidates,
  parseWwwAuthenticate,
  suggestDisplayName,
} from '../lib/url-auth.js'

test('normalizes a bare host to https and keeps a path', () => {
  assert.deepEqual(normalizeUrlInput('example.com/mcp'), {
    url: 'https://example.com/mcp', addedScheme: true,
  })
  assert.equal(normalizeUrlInput(' https://example.com/mcp ').url, 'https://example.com/mcp')
  assert.equal(normalizeUrlInput('http://localhost:8080/mcp').url, 'http://localhost:8080/mcp')
})

test('rejects empty, non-http, invalid and credentialed URLs', () => {
  assert.throws(() => normalizeUrlInput(''), /请输入 MCP 服务的网址/)
  assert.throws(() => normalizeUrlInput('ftp://example.com/mcp'), /http 或 https/)
  assert.throws(() => normalizeUrlInput('not a url'), /有效的网址|有效的 URL|请输入有效的网址/)
  assert.throws(() => normalizeUrlInput('https://user:pass@example.com/mcp'), /请勿把用户名或密码/)
})

test('reads bearer/basic schemes and resource metadata from a challenge', () => {
  const parsed = parseWwwAuthenticate('Bearer realm="mcp", resource_metadata="https://example.com/.well-known/oauth-protected-resource/mcp", scope="read tools"')
  assert.deepEqual(parsed.schemes, ['bearer'])
  assert.equal(parsed.resourceMetadata, 'https://example.com/.well-known/oauth-protected-resource/mcp')
  assert.equal(parsed.scope, 'read tools')
  assert.deepEqual(parseWwwAuthenticate('Basic realm="mcp"').schemes, ['basic'])
  assert.deepEqual(parseWwwAuthenticate('').schemes, [])
})

test('OAuth metadata candidates prefer the advertised URL then path and root well-known', () => {
  const candidates = oauthMetadataCandidates(
    'https://example.com/tenant/mcp',
    'Bearer resource_metadata="https://auth.example.com/prm"',
  )
  assert.deepEqual(candidates, [
    'https://auth.example.com/prm',
    'https://example.com/.well-known/oauth-protected-resource/tenant/mcp',
    'https://example.com/.well-known/oauth-protected-resource',
  ])
  assert.deepEqual(oauthMetadataCandidates('https://example.com', ''), [
    'https://example.com/.well-known/oauth-protected-resource',
  ])
})

test('identifies OAuth protected resource metadata and suggests a display name', () => {
  assert.equal(isOAuthProtectedResource({ authorization_servers: ['https://auth.example.com'] }), true)
  assert.equal(isOAuthProtectedResource({ authorization_servers: [] }), false)
  assert.equal(isOAuthProtectedResource(null), false)
  assert.equal(suggestDisplayName('https://www.example.com/mcp', undefined), 'example.com')
  assert.equal(suggestDisplayName('https://example.com/mcp', { name: 'File Assistant' }), 'File Assistant')
})
