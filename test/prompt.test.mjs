import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildApprovalPrompt,
  humanizeToolName,
  isSensitiveKey,
  parseMcpToolName,
  previewArguments,
  renderTemplate,
} from '../lib/prompt.js'

test('parses public MCP tool names with known server names', () => {
  assert.deepEqual(parseMcpToolName('mcp__github__create_issue', ['github', 'other']), {
    server: 'github',
    rawName: 'create_issue',
  })
  assert.deepEqual(parseMcpToolName('mcp__my_server__a__b', ['my_server']), {
    server: 'my_server',
    rawName: 'a__b',
  })
  assert.equal(parseMcpToolName('bash'), undefined)
})

test('recognizes sensitive field names in several spellings', () => {
  for (const key of ['password', 'apiKey', 'api_key', 'accessToken', 'Authorization', 'client_secret', 'cookie', 'privateKey']) {
    assert.equal(isSensitiveKey(key), true, key)
  }
  for (const key of ['repo', 'owner', 'query', 'title', 'issue_number', 'author']) {
    assert.equal(isSensitiveKey(key), false, key)
  }
})

test('argument preview hides secrets and bearer tokens', () => {
  const preview = previewArguments({
    owner: 'acme', repo: 'demo', api_key: 'super-secret',
    note: 'hello', authorization: 'Bearer abc.def',
    url: 'https://example.test/x?access_token=abc123&page=2',
    nested: { password: 'p@ss', visible: 'ok' },
  })
  assert.ok(preview.includes('acme'))
  assert.ok(preview.includes('"api_key":"[已隐藏]"'))
  assert.ok(preview.includes('"password":"[已隐藏]"'))
  assert.ok(!preview.includes('super-secret'))
  assert.ok(!preview.includes('abc.def'))
  assert.ok(!preview.includes('abc123'))
  assert.ok(preview.includes('page=2'))
})

test('template renders real arguments and hides sensitive values', () => {
  const rendered = renderTemplate(
    '仓库 {{owner}}/{{repo}}，token {{token}}，缺少 {{missing}}',
    { owner: 'acme', repo: 'demo', token: 'secret-value' },
    'zh',
  )
  assert.ok(rendered.includes('acme/demo'))
  assert.ok(!rendered.includes('secret-value'))
  assert.ok(rendered.includes('[已隐藏]'))
  assert.ok(rendered.includes('（未提供）'))
})

test('prompt names object, action, interaction and arguments', () => {
  const prompt = buildApprovalPrompt({
    toolName: 'mcp__github__create_issue_comment',
    description: 'Add a comment to a GitHub issue.',
    args: { owner: 'acme', repo: 'demo', issue_number: 42, body: 'hello world' },
    note: {
      object: '{{owner}}/{{repo}} 的 issue #{{issue_number}}',
      action: '以当前用户身份添加一条评论',
      interaction: '评论将公开发布到 GitHub，并可能通知关注者',
    },
    serverNames: ['github'],
  })
  assert.match(prompt.zh, /AI 想使用工具「Create issue comment」/)
  assert.match(prompt.zh, /涉及内容：acme\/demo 的 issue #42/)
  assert.match(prompt.zh, /它会做什么：以当前用户身份添加一条评论/)
  assert.match(prompt.zh, /可能的影响：评论将公开发布到 GitHub/)
  assert.match(prompt.zh, /本次参数：/)
  assert.match(prompt.zh, /仅允许本次调用/)
  assert.match(prompt.zh, /\n涉及内容：/)
  assert.match(prompt.en, /What it involves: acme\/demo 的 issue #42/)
  assert.match(prompt.en, /This approval covers this call only/)
  assert.match(prompt.zh, /原始工具：create_issue_comment · 服务：github/)
  assert.match(prompt.en, /Raw tool: create_issue_comment · Server: github/)
})

test('empty note falls back to description and an explicit impact warning', () => {
  const prompt = buildApprovalPrompt({
    toolName: 'mcp__files__read_file',
    description: 'Read a file from disk.',
    args: { path: '/tmp/demo.txt' },
    note: { object: '', action: '', interaction: '' },
  })
  assert.match(prompt.zh, /涉及内容：path=\/tmp\/demo\.txt/)
  assert.match(prompt.zh, /它会做什么：Read a file from disk\./)
  assert.match(prompt.zh, /⚠ 尚未填写影响说明，请核对下面的内容后再决定。/)
  assert.match(prompt.en, /⚠ Impact has not been described — review the details below before deciding\./)
})

test('server display name and humanized tool name are used in the prompt', () => {
  const prompt = buildApprovalPrompt({
    toolName: 'mcp__files__write_note',
    description: 'Write a note.',
    args: { text: 'hello' },
    note: {},
    serverNames: ['files'],
    serverDisplayName: '文件助手',
  })
  assert.match(prompt.zh, /AI 想使用工具「Write note」/)
  assert.match(prompt.zh, /服务：文件助手/)
  assert.equal(humanizeToolName('write_note'), 'Write note')
  assert.equal(humanizeToolName('getHTTPStatus'), 'Get HTTP Status')
})

test('prompt never contains a raw secret value', () => {
  const prompt = buildApprovalPrompt({
    toolName: 'mcp__svc__post',
    description: 'Post data.',
    args: { url: 'https://api.example/x', password: 'hunter2', headers: { Authorization: 'Bearer topsecret' } },
    note: {},
  })
  assert.ok(!prompt.zh.includes('hunter2'))
  assert.ok(!prompt.en.includes('topsecret'))
  assert.ok(!prompt.zh.includes('topsecret'))
})

test('prompt is deterministic for the same input', () => {
  const input = {
    toolName: 'mcp__s__t', description: 'Do it.', args: { id: 7 }, note: {}, serverNames: ['s'],
  }
  assert.deepEqual(buildApprovalPrompt(input), buildApprovalPrompt(input))
})
