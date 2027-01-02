import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { mkdtemp, readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'

const one = 'mcp__docs__read'
const two = 'mcp__docs__edit'
const nested = 'mcp__docs__sub__read'
const stdio = { transport: 'stdio', command: 'demo', enabled: true }

async function fixture(t, initial) {
  const dir = await mkdtemp(join(tmpdir(), 'mcpa-host-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const folder = join(dir, '.mcp-approval-manager')
  const file = join(folder, 'policies.json')
  await mkdir(folder)
  if (initial) await writeFile(file, initial)
  const entry = { options: { name: '@deepseek-ai/dsh-mcp-manager', config: {
    servers: { docs: stdio, docs__sub: stdio },
  } } }
  const agent = { session: {} }
  const credentials = new Map()
  const services = {
    profileContext: { profileDir: dir },
    approval: { config: { policy: 'ask' }, overrideOf: () => undefined },
    agents: { list: () => [agent] },
    tools: { getAll(scope) {
      if (scope !== agent) throw new Error('no global root')
      return [one, two, nested].map(name => ({ name }))
    } },
    credentials: {
      set: (key, value) => credentials.set(key, value),
      unset: key => credentials.delete(key),
    },
    mcpClientHost: { validate: config => config, probe: async () => ({ ok: true }) },
    configEditor: {
      entries: () => [entry],
      edit: async (_, edit) => { entry.options.config = edit(entry.options.config) },
    },
    mcpManager: { list: () => [] },
  }
  function start() {
    const handlers = {}
    let api, hook
    const prev = process.env.DSH_PROFILE_DIR
    try {
      process.env.DSH_PROFILE_DIR = dir
      apply({
        get: key => services[key],
        inject: (_, init) => init({ effect: fn => fn(), webServer: { register(value) { api = value } } }),
        on: (event, fn) => { handlers[event] = fn; if (event === 'tools/pre-execute') hook = fn },
      })
    } finally {
      if (prev === undefined) delete process.env.DSH_PROFILE_DIR
      else process.env.DSH_PROFILE_DIR = prev
    }
    const call = async (action, payload = {}, expected = 200, query = "") => {
      const req = Readable.from([Buffer.from(JSON.stringify({ action, payload }))])
      req.method = action ? 'POST' : 'GET'
      req.url = api.path + (action ? '/action' : '/state' + query)
      let status, data
      await api.handler(req, {
        writeHead(code) { status = code },
        end(body) { data = JSON.parse(body) },
      }, { principal: { kind: 'owner' } })
      assert.equal(status, expected, data.error)
      return data
    }
    const gate = (name, kind = 'allow') => hook({ name, agent }, async () => ({ kind }))
    return { gate, call, handlers }
  }
  return { ...start(), start, dir, file, services, credentials, servers: () => entry.options.config.servers }
}

test('Agent-only tool is visible, editable and asks on every invocation', async t => {
  const { call, gate, services } = await fixture(t)
  assert.ok((await call()).tools.find(item => item.name === one))
  assert.equal((await gate(one)).kind, 'allow')
  await call('setNote', { toolName: one, note: { action: '读取文件' } })
  await call('setApproval', { toolName: one, enabled: true })
  assert.match((await gate(one)).displayReason.zh, /读取文件/)
  assert.equal((await gate(one)).kind, 'ask')
  assert.equal((await gate(one, 'deny')).kind, 'deny')
  assert.equal((await gate(two)).kind, 'allow')
  services.approval.overrideOf = () => 'never'
  assert.equal((await gate(one)).kind, 'allow')
  services.approval.overrideOf = () => 'ask'
  assert.equal((await gate(one)).kind, 'ask')
  services.tools.getAll = () => []
  await call('setApproval', { toolName: one, enabled: false })
  await call('setApproval', { toolName: two, enabled: true }, 400)
})

test('batch validates all names before changing any, persists notes and deduplicates', async t => {
  const { call, file, start } = await fixture(t)
  await call('setNote', { toolName: one, note: { action: 'read' } })
  const before = await readFile(file, 'utf8')
  await call('setApprovals', { toolNames: [one, 'mcp__missing__x'], enabled: true }, 400)
  assert.equal(await readFile(file, 'utf8'), before)
  const result = await call('setApprovals', { toolNames: [one, two, two], enabled: true })
  assert.equal(result.count, 2)
  const restarted = start()
  assert.equal((await restarted.gate(two)).kind, 'ask')
  await restarted.call('setApprovals', { toolNames: [one, two], enabled: false })
  const { tools } = JSON.parse(await readFile(file, 'utf8'))
  assert.equal(tools[one].note.action, 'read')
  assert.equal(tools[two].enabled, false)
})

test('damaged policy files stay guarded across restarts, owner can restore the last valid copy', async t => {
  const { call, start, file, services } = await fixture(t)
  await call('setApproval', { toolName: one, enabled: true })
  await writeFile(file, '{broken')
  for (let i = 0; i < 2; i++) {
    const host = start()
    assert.equal((await host.call()).canRestore, true)
    assert.equal((await host.gate(two)).kind, 'ask')
    assert.equal((await host.gate('bash')).kind, 'allow')
    assert.equal((await host.gate(one, 'deny')).kind, 'deny')
    assert.equal(await readFile(file, 'utf8'), '{broken')
  }
  const host = start()
  services.approval.overrideOf = () => 'never'
  assert.equal((await host.gate(one)).kind, 'allow')
  services.approval.overrideOf = () => 'ask'
  await host.call('restorePolicies')
  assert.equal((await host.gate(two)).kind, 'allow')
  assert.equal((await host.gate(one)).kind, 'ask')
  assert.equal((await start().call()).storeLoadError, null)
})

test('malformed settings without backup cannot be silently replaced', async t => {
  const { call, file, gate } = await fixture(t, '{"version":1,"tools":[]}')
  assert.equal((await call()).canRestore, false)
  assert.equal((await gate(two)).kind, 'ask')
  await call('setApproval', { toolName: one, enabled: true }, 400)
  assert.equal(await readFile(file, 'utf8'), '{"version":1,"tools":[]}')
})

test('rename migrates offline approvals and notes only for the exact server, delete clears them', async t => {
  const { call, services, gate, servers } = await fixture(t)
  await call('setApprovals', { toolNames: [one, nested], enabled: true })
  await call('setNote', { toolName: one, note: { action: 'original' } })
  services.tools.getAll = () => []
  const draft = { name: 'renamed', ...stdio }
  await call('saveServer', { originalName: 'docs', draft, migratePolicies: true })
  assert.equal(servers().docs, undefined)
  assert.equal((await gate(one)).kind, 'allow')
  assert.match((await gate('mcp__renamed__read')).displayReason.zh, /original/)
  await call('removeServer', { name: 'renamed', clearPolicies: true })
  await call('saveServer', { draft })
  assert.equal((await gate('mcp__renamed__read')).kind, 'allow')
  assert.equal((await gate(nested)).kind, 'ask')
})

test('rename can keep offline settings and refuses accidental reuse', async t => {
  const { call, gate } = await fixture(t)
  await call('setApproval', { toolName: one, enabled: true })
  await call('saveServer', { originalName: 'docs', draft: { ...stdio, name: 'other' }, migratePolicies: false })
  assert.equal((await gate(one)).kind, 'ask')
  assert.equal((await gate('mcp__other__read')).kind, 'allow')
  await call('saveServer', { draft: { name: 'docs', ...stdio } }, 400)
})

test('rename rolls back copied policies on DSH editor failure', async t => {
  const { call, gate, services } = await fixture(t)
  await call('setApproval', { toolName: one, enabled: true })
  services.configEditor.edit = async () => { throw new Error('write failed') }
  await call('saveServer', { originalName: 'docs', draft: { name: 'new', ...stdio }, migratePolicies: true }, 500)
  assert.equal((await gate(one)).kind, 'ask')
  assert.equal((await gate('mcp__new__read')).kind, 'allow')
})

test('failed verification preserves old config, successful retry enables service using a credential reference', async t => {
  const { call, services, credentials, servers } = await fixture(t)
  const url = 'https://example.test/mcp'
  const original = { transport: 'streamable-http', enabled: false, url, headers: { 'X-Demo': 'example' } }
  servers().remote = structuredClone(original)
  const payload = { url, auth: { kind: 'bearer', token: 'dummy-value' }, useExisting: true }
  services.mcpClientHost.probe = async () => ({ ok: false })
  await call('addUrlServer', payload, 400)
  assert.deepEqual(servers().remote, original)
  assert.equal(credentials.size, 0)
  services.mcpClientHost.probe = async config => {
    assert.match(config.headers.Authorization, /^Bearer \$\{credential:/)
    assert.deepEqual(servers().remote, original)
    return { ok: true }
  }
  await call('addUrlServer', payload)
  assert.equal(credentials.size, 1)
  assert.equal(servers().remote.enabled, true)
  assert.ok(!JSON.stringify(servers()).includes('dummy-value'))
})

test('OAuth only enables the matching completed attempt', async t => {
  const { call, services, servers } = await fixture(t)
  const { name } = await call('addUrlServer', { url: 'https://example.test/mcp', auth: { kind: 'oauth' } })
  const authorization = { id: 'current', phase: 'failed' }
  services.mcpManager.list = () => [{ name, authorization }]
  const enable = { name, enabled: true, authorizationId: 'current' }
  await call('setServerEnabled', enable, 400)
  authorization.phase = 'authorized'
  await call('setServerEnabled', { ...enable, authorizationId: 'old' }, 400)
  assert.equal(servers()[name].enabled, false)
  await call('setServerEnabled', enable)
  assert.equal(servers()[name].enabled, true)
})

test('a normalized tool name cannot be accidentally re-keyed to an unrelated tool', async t => {
  const { call, services, servers, gate } = await fixture(t)
  const toolName = 'mcp__docs__search_web_aabbcc001122'
  services.tools.getAll = () => [{ name: toolName }]
  await call('setApproval', { toolName, enabled: true })
  await call('saveServer', { originalName: 'docs', draft: { ...stdio, name: 'new' }, migratePolicies: true }, 400)
  assert.ok(servers().docs)
  assert.equal((await gate(toolName)).kind, 'ask')
})

test('Basic probe exceptions discard the temporary credential and leave no service', async t => {
  const { call, services, servers, credentials } = await fixture(t)
  let probed = false
  services.mcpClientHost.probe = async config => {
    probed = config.headers.Authorization.startsWith('Basic ${credential:')
    throw new Error('test connection timeout')
  }
  await call('addUrlServer', {
    url: 'https://example.test/mcp', auth: { kind: 'basic', username: 'test', password: 'dummy' },
  }, 400)
  assert.equal(probed, true)
  assert.equal(credentials.size, 0)
  assert.equal(servers()['url-1'], undefined)
})

test('OAuth presence uses grant metadata only, including after remount and on provider failure', async t => {
  const { call, services, servers } = await fixture(t)
  const { name } = await call('addUrlServer', { url: 'https://example.test/mcp', auth: { kind: 'oauth' } })
  const key = servers()[name].oauth.credentialKey
  const get = async () => (await call()).servers.find(s => s.name === name).oauth
  assert.equal((await get()).hasGrant, undefined)
  const keys = []
  services.credentials.describeRecord = async id => {
    keys.push(id)
    return { kind: 'grant', configured: true, writable: true }
  }
  assert.deepEqual(await get(), { credentialKey: key, hasGrant: true })
  services.mcpManager.list = () => [{ name, status: { state: 'connected' } }]
  assert.equal((await get()).hasGrant, true)
  assert.deepEqual(keys, [key, key])
  services.credentials.describeRecord = async () => ({ configured: false })
  assert.equal((await get()).hasGrant, false)
  services.credentials.describeRecord = async () => { throw Error('unavailable') }
  assert.equal((await get()).hasGrant, undefined)
})

test('defaults apply before discovery and explicit direct access overrides server and global rules', async t => {
  const { call, gate, start } = await fixture(t)
  await call('setDefault', { name: '*', enabled: true })
  assert.equal((await gate('mcp__docs__future')).kind, 'ask')
  await call('setDefault', { name: 'docs', enabled: false })
  assert.equal((await gate(one)).kind, 'allow')
  assert.equal((await gate(nested)).kind, 'ask')
  await call('setApproval', { toolName: one, enabled: false })
  await call('setNote', { toolName: one, note: { action: 'preserved' } })
  await call('setDefault', { name: 'docs', enabled: null })
  assert.equal((await start().gate(one)).kind, 'allow')
  await call('inheritRule', { toolName: one })
  assert.match((await start().gate(one)).displayReason.en, /preserved/)
  assert.equal((await call()).tools.find(t => t.name === one).source, 'global')
})

test('renaming and deleting a service includes a default without any tool rules', async t => {
  const { call, gate } = await fixture(t)
  await call('setDefault', { name: 'docs', enabled: true })
  await call('saveServer', { originalName: 'docs', draft: { name: 'new', ...stdio }, migratePolicies: true })
  assert.equal((await gate('mcp__new__first')).kind, 'ask')
  assert.equal((await gate(one)).kind, 'allow')
  await call('removeServer', { name: 'new', clearPolicies: true })
  assert.deepEqual((await call()).defaults, {})
})

test('portable policy restore needs confirmation and rejects partial or corrupt imports', async t => {
  const { call, file, gate } = await fixture(t)
  await call('setDefault', { name: 'docs', enabled: true })
  const { rules } = await call('exportRules')
  assert.deepEqual(Object.keys(rules).sort(), ['defaults','tools','version'])
  const before = await readFile(file, 'utf8')
  await call('replaceRules', { rules }, 400)
  await call('replaceRules', { confirm: true, rules: { ...rules, tools: { [two]: { enabled: 'true' } } } }, 400)
  assert.equal(await readFile(file, 'utf8'), before)
  await call('replaceRules', { confirm: true, rules: { version: 1, tools: {}, defaults: {} } })
  assert.equal((await gate(one)).kind, 'allow')
  await call('replaceRules', { confirm: true, rules })
  assert.equal((await gate(one)).kind, 'ask')
})

test('state revision, session override and OAuth polling are scoped', async t => {
  const { call, services } = await fixture(t)
  services.agents.get = id => id === 'selected' ? { session: { id } } : undefined
  services.approval.overrideOf = s => s.id === 'selected' ? 'never' : 'ask'
  const read = query => call(null, {}, 200, '?' + query)
  const state = await read('session=selected')
  assert.equal(state.sessionMode, 'never')
  assert.equal((await read('session=selected&revision=' + state.revision)).unchanged, true)
  assert.equal((await read('revision=' + state.revision)).sessionMode, 'unknown')
  services.mcpManager.list = () => [{ name: 'docs', authorization: { state: 'pending' } }]
  services.tools.getAll = () => assert.fail('no tool listing during OAuth')
  assert.deepEqual(await read('authorization=docs'), { ok: true, servers: [
    { name: 'docs', enabled: true, authorization: { state: 'pending' } },
  ] })
})

test('history correlates by session and call, redacts values, distinguishes direct, rejected and failed calls', async t => {
  const { handlers: h, call, start } = await fixture(t)
  const list = async (api = call) => (await api('getHistory')).history.rows
  const invoke = id => ({ name: one, agent: { session: { id } }, callId: 'same',
    arguments: { token: 'private', path: 'private', nested: { secret: 'private' } } })
  const run = exec => h['tools/pre-execute'](exec, async () => ({kind:'allow'}))
  const finish = (exec, isError) => h['tools/result'](exec, {isError, content: 'private'})
  const a = invoke('A'), b = invoke('B')
  await run(a)
  finish(a, false)
  assert.deepEqual(await list(), [])
  await call('configureHistory', {enabled:true, days:7})
  await Promise.all([run(a), run(b)])
  const event = (exec, type, outcome) => h['session/event'](exec.agent.session, {
    type: 'approval/' + type, data: { id:'q', callId:exec.callId, outcome },
  })
  event(a,'asked')
  event(b,'asked')
  event(a,'decided','rejected')
  event(b,'decided','allowed-once')
  finish(a,true)
  let calls = 0
  await h['tools/execute'](b, async () => ++calls)
  finish(b,true)
  await run(a)
  await h['tools/execute'](a, async () => ++calls)
  finish(a,false)
  assert.equal(calls, 2)
  await call('configureHistory', {enabled:false, days:7})
  const rows = await list(start().call)
  assert.deepEqual(rows.map(r => [r.approval, r.status]), [
    ['direct','success'],['allowed-once','failed'],['rejected','blocked'],
  ])
  assert.equal(rows[2].duration, null)
  assert.ok(rows[0].duration >= 0)
  assert.doesNotMatch(JSON.stringify(rows), /private|token|same/)
  await call('configureHistory', {enabled:false, days:7, clear:true})
  assert.deepEqual(await list(), [])
})

test('union deduplicates shared tools across independent active agents and a missing scope', async t => {
  const { call, services, gate } = await fixture(t)
  const agents = [{id:1},{id:2},{id:3}]
  services.agents.list = () => agents
  services.tools.getAll = agent => {
    if (agent?.id === 2) throw new Error('agent stopped')
    return (agent?.id === 3 ? [one,two] : [one]).map(name => ({name}))
  }
  assert.deepEqual((await call()).tools.map(t => t.name).sort(),[two,one])
  await call('setApproval',{toolName:two,enabled:true})
  assert.equal((await gate(two)).kind,'ask')
})

test('invalid history configuration cannot clear rows or implicitly enable logging', async t => {
  const { call } = await fixture(t)
  await call('configureHistory',{enabled:true, days:30, clear:'false'},400)
  assert.equal((await call('getHistory')).history.enabled,false)
  await call('setDefault',{name:'docs', enabled:'false'},400)
  assert.deepEqual((await call()).defaults,{})
})

function lazyFixture(f, entries = ['read: Read a file', 'edit: Edit a file']) {
  f.servers().docs = { ...stdio, toolLoading: 'on-demand' }
  const name = 'mcp__docs__load_tools'
  const loader = { name, guidance: { section: 'mcp:docs:tools', order: 'MCP_SERVERS',
    text: () => '### On-demand tools from MCP server docs\n\nThese tools are not in your tool list. Before calling one, load it with ' +
      name + '.\n\n' + entries.map(s => '- ' + s).join('\n') } }
  const loaded = []
  const status = { state: 'connected', connectedAt: 1 }
  f.services.mcpManager.list = () => [{ name: 'docs', configured: true, status }]
  f.services.tools.getAll = scope => scope ? [loader, ...loaded] : []
  return { loader, loaded, status }
}

test('on-demand switch changes only toolLoading, preserves paused services and approval rules', async t => {
  const f = await fixture(t)
  f.servers().docs = { ...stdio, enabled: false, env: { SAMPLE: 'x' }, args: ['--test'], reconnect: { enabled: true } }
  const old = structuredClone(f.servers().docs)
  await f.call('setApproval', { toolName: one, enabled: true })
  assert.equal((await f.call()).canLoadOnDemand, true)
  for (const mode of ['on-demand', 'eager']) {
    await f.call('setToolLoading', { names: ['docs'], mode })
    assert.deepEqual(f.servers().docs, { ...old, toolLoading: mode })
    assert.equal((await f.gate(one)).kind, 'ask')
  }
})

test('loading batch validates the whole selection before one edit and rejects incompatible hosts', async t => {
  const f = await fixture(t)
  const request = { names: ['docs', 'docs__sub'], mode: 'on-demand' }
  const original = structuredClone(f.servers())
  await f.call('setToolLoading', { ...request, names: ['docs','gone'] }, 400)
  await f.call('setToolLoading', { ...request, mode: 'auto' }, 400)
  await f.call('setToolLoading', { ...request, names: ['__proto__'] }, 400)
  f.services.mcpClientHost.validate = () => ({})
  assert.equal((await f.call()).canLoadOnDemand, false)
  await f.call('setToolLoading', request, 400)
  f.services.mcpClientHost.validate = config => config
  f.services.mcpManager.list = () => [{name:'docs', authorization:{phase:'waiting-browser'}}]
  await f.call('setToolLoading', request, 400)
  assert.deepEqual(f.servers(), original)
  f.services.mcpManager.list = () => []
  let edits = 0
  const edit = f.services.configEditor.edit
  f.services.configEditor.edit = (...args) => { edits++; return edit(...args) }
  await f.call('setToolLoading', request)
  assert.equal(edits, 1)
  for (const name of request.names) assert.equal(f.servers()[name].toolLoading, 'on-demand')
})

test('on-demand rules take effect before first dispatch and across active agents without reloading', async t => {
  const f = await fixture(t)
  const { loader, loaded } = lazyFixture(f)
  const state = await f.call()
  assert.equal(state.servers[0].catalog.source, 'live')
  assert.equal(state.tools.find(tool => tool.name === loader.name).loader, true)
  assert.deepEqual(state.tools.filter(tool => tool.deferred).map(tool => tool.name), [two, one])
  await f.call('setApprovals', { toolNames: [one,two], enabled: true })
  assert.equal((await f.gate(loader.name)).kind, 'allow')
  await f.call('setApprovals', {toolNames:[one,loader.name],enabled:false},400)
  assert.equal((await f.gate(one)).kind, 'ask')
  await f.call('setNote', { toolName: two, note: { action: '确认修改' } })
  loaded.push({ name: two, description: 'Full description', parameters: {type:'object'} })
  const first = await f.gate(two)
  assert.equal(first.kind, 'ask')
  assert.match(first.displayReason.zh, /确认修改/)
  const after = await f.call()
  assert.equal(after.tools.filter(item => item.name === two).length, 1)
  assert.equal(after.tools.find(item => item.name === two).deferred, false)
  assert.equal(after.tools.find(item => item.name === two).description, 'Full description')
  assert.equal(after.offlinePolicies.length, 0)
  await f.call('setDefault', {name:'docs', enabled:true})
  assert.equal((await f.gate(loader.name)).kind, 'ask')
  await f.call('setApproval', {toolName:loader.name,enabled:false})
  assert.equal((await f.gate(loader.name)).kind, 'allow')
  assert.equal((await f.gate(two)).kind, 'ask')
  assert.equal((await f.gate(loader.name,'deny')).kind, 'deny')
})

test('catalog must be current and cannot authorize fabricated, ambiguous or rewritten tool names', async t => {
  const f = await fixture(t)
  const { loader } = lazyFixture(f, ['read: safe', 'sub__read: ambiguous', 'exotic.foo', 'a'.repeat(70)])
  const state = await f.call()
  assert.equal(state.servers[0].catalog.partial, true)
  assert.deepEqual(state.tools.filter(x => x.deferred).map(x => x.name), [one])
  await f.call('setApprovals', { toolNames: [one,nested], enabled:true }, 400)
  assert.equal((await f.gate(one)).kind, 'allow')
  loader.guidance.text = () => '- read: bad format'
  await f.call('setApproval', { toolName:one,enabled:true }, 400)
  loader.guidance.text = () => { throw Error('unsupported') }
  assert.equal((await f.call()).servers[0].catalog.source, 'missing')
})

test('only explicit connection tests populate a bounded fallback and stale entries expire on reconnect', async t => {
  const f = await fixture(t)
  const { loader, status } = lazyFixture(f)
  delete loader.guidance.text
  let attempts = 0
  f.services.mcpManager.probe = async () => {
    attempts++
    return { ok:true, toolNames:Array.from({length:150}, (_, i) => 'r'+i), truncated:true }
  }
  await f.call()
  await f.call()
  assert.equal(attempts, 0)
  await f.call('probeServer', { name:'docs' })
  const snapshot = await f.call()
  assert.equal(snapshot.servers[0].catalog.source, 'probe')
  assert.equal(snapshot.servers[0].catalog.partial, true)
  assert.equal(snapshot.tools.filter(tool => tool.deferred).length, 150)
  await f.call('setApproval', { toolName:'mcp__docs__r149',enabled:true })
  status.connectedAt++
  await f.call('setApproval', { toolName:'mcp__docs__r1',enabled:true }, 400)
  assert.equal((await f.call()).servers[0].catalog.source, 'missing')
  assert.equal(attempts, 1)
})

test('manual, URL and JSON additions preserve the requested loading mode', async t => {
  const f = await fixture(t)
  await f.call('saveServer', { draft:{...stdio,name:'manual',toolLoading:'on-demand'} })
  const {name}=await f.call('addUrlServer', {url:'https://example.test/mcp',auth:{kind:'none'},toolLoading:'on-demand'})
  await f.call('importServers', { json:JSON.stringify({mcpServers:{json:{command:'test',toolLoading:'on-demand'}}}) })
  for (const n of ['manual',name,'json']) assert.equal(f.servers()[n].toolLoading, 'on-demand')
  const preview = await f.call('previewJsonImport', { json:JSON.stringify({mcpServers:{bad:{command:'test',toolLoading:'unsafe'}}}) })
  assert.ok(preview.errors.length)
})

test('fallback catalogs expire, do not cross server edits, and never override live guidance', async t => {
  const f = await fixture(t)
  const {loader} = lazyFixture(f)
  const text = loader.guidance.text
  loader.guidance.text = () => ''
  f.services.mcpManager.probe = async () => ({ok:true, toolNames:['cached']})
  const probe = () => f.call('probeServer',{name:'docs'})
  const names = async () => (await f.call()).tools.filter(tool => tool.deferred).map(tool => tool.rawName)
  const now = Date.now()
  t.mock.method(Date, 'now', () => now)
  await probe()
  assert.deepEqual(await names(), ['cached'])
  Date.now.mock.mockImplementation(() => now + 300001)
  assert.deepEqual(await names(), [])
  await probe()
  f.servers().docs.command = 'different'
  assert.deepEqual(await names(), [])
  await probe()
  loader.guidance.text = text
  assert.deepEqual(await names(), ['edit','read'])
  delete loader.guidance
  assert.deepEqual(await names(), [])
  assert.ok((await f.call()).tools.find(tool => tool.name === loader.name).loader)
})
