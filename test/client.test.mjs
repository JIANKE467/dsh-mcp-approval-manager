import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { setImmediate as tick } from 'node:timers/promises'

const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')

// A minimal hook runner for the unbundled DSH web entry. Each render executes
// one real component and exposes its child elements and event handlers.
function harness(services = {}) {
  let page, plugin, dict, index, poll, now = 0
  const opened = [], copied = []
  const timers = [], effects = [], slots = [], requests = []
  const react = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }),
    useState(initial) {
      const i = index++
      if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial
      return [slots[i], value => { slots[i] = typeof value === 'function' ? value(slots[i]) : value }]
    },
    useRef: initial => slots[index++] ??= { current: initial },
    useCallback: fn => fn,
    useMemo: fn => fn(),
    useEffect: fn => effects.push(fn),
  }
  const state = {
    servers: [{ name: 'docs', enabled: true, status: { state: 'connected' } }],
    tools: ['read', 'edit', 'remove'].map(rawName => ({
      name: 'mcp__docs__' + rawName, rawName, server: 'docs', approval: false,
    })),
    offlinePolicies: [],
  }
  const api = {
    get: () => state,
    post: (action, payload) => ({ ok: true, count: payload.toolNames?.length }),
  }
  runInNewContext(source, {
    navigator: { clipboard: { writeText: async value => copied.push(value) } },
    window: {
      open: (...args) => { opened.push(args); if (api.blockPopup) throw Error('blocked') },
      __ModuleLoader__: { load: entry => { plugin = entry.factory(() => react) } },
      localStorage: { getItem: () => '1' },
    },
    document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} },
    Date: { now: () => now }, AbortSignal, URL,
    setTimeout: (fn, ms) => { if (ms === 1500) timers.push({ fn, at: now + ms }) },
    setInterval: fn => { poll = fn },
    fetch: async (_, options) => {
      if (options.method === 'GET') return Response.json(await api.get())
      const req = JSON.parse(options.body)
      requests.push(req)
      return Response.json(await api.post(req.action, req.payload))
    },
  })
  const t = (key, args = {}) => dict[key].replace(/\{(\w+)\}/g, (_, k) => args[k])
  plugin.apply({
    ...services,
    effect: fn => fn(),
    locale: { register: (_, d) => { dict = d.zh }, bind: () => t },
    slots: { inject: (_, fn) => fn(), register: ({ name }, C) => { if (name === 'main') page = C } },
  })
  let component = page, props = { t }
  function render() {
    index = 0
    effects.length = 0
    const nodes = []
    function visit(node) {
      if (!node || typeof node !== 'object') return
      nodes.push(node)
      for (const child of node.children) visit(child)
    }
    visit(component(props))
    return nodes
  }
  function find(predicate) {
    const node = render().find(predicate)
    assert.ok(node, String(predicate))
    return node
  }
  const button = text => find(n => n.type === 'button' && n.children[0] === text).props
  async function mount() {
    render()
    for (const effect of effects) effect()
    await tick()
  }
  async function openUrl() {
    find(n => n.props.role === 'tab' && n.children[0] === '我的服务').props.onClick()
    button('添加服务').onClick()
    find(n => n.type?.name === 'ServerForm').props.onOpenUrl()
    const form = find(n => n.type?.name === 'UrlConnectForm')
    component = form.type
    props = form.props
    slots.length = 0
    await mount()
    find(n => n.props.id === 'mcpa-url-input').props.onChange({ target: { value: 'https://example.test/mcp' } })
    await button('检测连接').onClick()
  }
  function openCard() {
    find(n => n.props.role === 'tab' && n.children[0] === '我的服务').props.onClick()
    const card = find(n => n.type?.name === 'ServerCard')
    component = card.type
    props = card.props
    slots.length = 0
    // Run the card's effects on mount and when their dependencies change.
    const previous = []
    react.useEffect = (fn, deps) => {
      const i = index++
      const commit = () => {
        if (previous[i] && deps.every((d, j) => Object.is(d, previous[i][j]))) return
        previous[i] = deps
        fn()
      }
      effects.push(commit)
    }
    function commit() {
      render()
      for (const effect of effects) effect()
    }
    commit()
    button('更多').onClick()
    return { ...props, commit }
  }
  return {
    state, api, requests, render, mount, openUrl, openCard, button, find, opened, copied,
    poll: () => poll(),
    advance(ms) {
      now += ms
      while (timers.length && timers[0].at <= now) timers.shift().fn()
    },
  }
}

test('filtered and whole-service actions send exactly one request with the selected scope', async () => {
  const ui = harness()
  await ui.mount()
  ui.find(n => n.props.type === 'search').props.onChange({ target: { value: 'edit' } })
  ui.find(n => n.type?.name === 'ServerCard').props.toggleBatch()
  await ui.button('仅搜索结果 1 个询问').onClick()
  assert.equal(ui.requests.length, 1)
  assert.deepEqual(ui.requests[0], { action: 'setApprovals', payload: { toolNames: ['mcp__docs__edit'], enabled: true } })
  await ui.button('已加载的 3 个全部询问').onClick()
  assert.equal(ui.requests[1].payload.toolNames.length, 3)
})

test('a slow earlier refresh cannot replace the new switch value', async () => {
  const ui = harness()
  await ui.mount()
  let release
  const old = structuredClone(ui.state)
  ui.api.get = () => new Promise(resolve => { release = resolve })
  ui.poll()
  const row = () => ui.find(n => n.type?.name === 'ToolRow').props
  ui.api.get = () => ui.state
  ui.state.tools[0] = { ...ui.state.tools[0], approval: true }
  await row().onToggle(row().tool, true)
  release(old)
  await tick()
  assert.equal(row().tool.approval, true)
})

test('saved banner follows failure, paused and waiting states', async () => {
  const ui = harness()
  await ui.mount()
  ui.find(n => n.props.role === 'tab' && n.children[0] === '我的服务').props.onClick()
  ui.button('添加服务').onClick()
  await ui.find(n => n.type?.name === 'ServerForm').props.onSaved({ name: 'docs' })
  ui.button('设置').onClick()
  for (const state of ['failed', 'disabled', 'waiting-authorization']) {
    ui.state.servers[0].status.state = state
    await ui.button('刷新').onClick()
    const banner = ui.find(n => n.props.className?.startsWith('mcpa-notice'))
    assert.ok(!banner.children[0].children[0].includes('正在连接'))
    assert.equal(banner.children[1].props.server.status.state, state)
  }
})

async function login() {
  const ui = harness()
  await ui.mount()
  ui.api.post = action => ({
    probeUrl: { ok: true, classification: 'oauth', url: 'https://example.test/mcp' },
    addUrlServer: { ok: true, name: 'docs' },
    startAuthorization: { ok: true, authorization: { id: 'attempt' } },
    cancelAuthorization: { ok: true }, setServerEnabled: { ok: true },
  }[action])
  await ui.openUrl()
  ui.state.servers[0].enabled = false
  ui.state.servers[0].authorization = { id: 'attempt', phase: 'authorized' }
  const done = ui.button('用浏览器登录').onClick()
  await tick()
  return { ui, done }
}

test('cancel invalidates an in-flight OAuth poll even if the reply is authorized', async () => {
  const { ui, done } = await login()
  let reply
  ui.api.get = () => new Promise(resolve => { reply = resolve })
  ui.advance(1500)
  await tick()
  await ui.button('取消登录').onClick()
  reply(ui.state)
  await done
  assert.equal(ui.requests.at(-1).action, 'cancelAuthorization')
  assert.equal(ui.requests.at(-1).payload.id, 'attempt')
  assert.ok(ui.button('用浏览器登录'))
})

test('OAuth timeout cancels the attempt and allows retry', async () => {
  const { ui, done } = await login()
  ui.advance(601000)
  await done
  assert.equal(ui.requests.at(-1).action, 'cancelAuthorization')
  assert.ok(ui.button('用浏览器登录'))
})

test('OAuth failure and changed attempt cannot enable the service', async () => {
  for (const auth of [{ phase: 'failed', id: 'attempt' }, { phase: 'authorized', id: 'other' }]) {
    const { ui, done } = await login()
    ui.state.servers[0].authorization = auth
    ui.advance(1500)
    await done
    assert.ok(ui.button('用浏览器登录'))
    assert.equal(ui.requests.at(-1).action, 'startAuthorization')
  }
})

test('OAuth successful sign-in enables only the observed attempt', async () => {
  const { ui, done } = await login()
  ui.advance(1500)
  await done
  assert.deepEqual(ui.requests.at(-1), {
    action: 'setServerEnabled', payload: { name: 'docs', enabled: true, authorizationId: 'attempt' },
  })
})

const authPage = 'https://example.test/authorize?client_id=qa&state=sample'
const waiting = { id: 'attempt', phase: 'waiting-browser', authorizationUrl: authPage }

test('wizard opens the matching URL once and keeps manual open and copy after a popup block', async () => {
  const { ui, done } = await login()
  ui.api.blockPopup = true
  const server = ui.state.servers[0]
  server.authorization = waiting
  for (let i = 0; i < 2; i++) { ui.advance(1500); await tick() }
  assert.deepEqual(ui.opened, [[authPage, '_blank', 'noopener,noreferrer']])
  ui.api.blockPopup = false
  ui.button('打开登录页').onClick()
  await ui.button('复制链接').onClick()
  assert.equal(ui.opened.length, 2)
  assert.deepEqual(ui.copied, [authPage])
  server.authorization = { ...waiting, phase: 'exchanging' }
  ui.advance(1500)
  await tick()
  assert.ok(!ui.render().some(n => n.children.includes('打开登录页')))
  server.authorization = { id: 'attempt', phase: 'authorized' }
  ui.advance(1500)
  await done
  assert.equal(ui.requests.at(-1).action, 'setServerEnabled')
})

test('wizard ignores foreign attempts and invalid authorization URLs', async () => {
  for (const auth of [
    { ...waiting, id: 'other' },
    { ...waiting, authorizationUrl: 'http://example.test/login' },
    { ...waiting, authorizationUrl: 'javascript:void(0)' },
    { ...waiting, authorizationUrl: 'https://user@example.test/login' },
  ]) {
    const { ui, done } = await login()
    ui.state.servers[0].authorization = auth
    ui.advance(1500)
    await tick()
    assert.equal(ui.opened.length, 0)
    assert.ok(!ui.render().some(n => n.children.includes('打开登录页')))
    if (auth.id === 'attempt') { await ui.button('取消登录').onClick(); ui.advance(1500) }
    await done
  }
})

test('card only opens login for its own request and does not reopen on refresh', async () => {
  const ui = harness()
  ui.state.servers[0].oauth = { hasGrant: false }
  await ui.mount()
  const { server, callbacks, commit } = ui.openCard()
  callbacks.startAuthorization = (_, started) => started('attempt')
  server.authorization = { ...waiting, id: 'elsewhere' }
  commit()
  assert.equal(ui.opened.length, 0)
  delete server.authorization
  commit()
  ui.button('去登录').onClick()
  server.authorization = { id: 'attempt', phase: 'starting' }
  commit()
  server.authorization = { ...waiting, authorizationUrl: 'http://127.0.0.1:38100/login' }
  commit()
  commit()
  assert.equal(ui.opened.length, 1)
  assert.equal(ui.opened[0][0], server.authorization.authorizationUrl)
  assert.ok(ui.button('取消登录'))
})

test('grant survives attempt retirement and logout removes the authorized status', async () => {
  const ui = harness()
  ui.state.servers[0].oauth = { hasGrant: true }
  await ui.mount()
  const { server, callbacks, commit } = ui.openCard()
  assert.ok(ui.render().some(n => n.children.includes('已登录')))
  assert.ok(ui.button('重新登录'))
  callbacks.signOut = s => { assert.equal(s.name, 'docs'); s.oauth.hasGrant = false }
  ui.button('退出登录').onClick()
  server.status.state = 'waiting-authorization'
  commit()
  assert.ok(ui.button('去登录'))
  assert.ok(!ui.render().some(n => n.children.includes('退出登录') || n.children.includes('已登录')))
})

test('probe results do not outlive reconnect, pause, grant changes or a newer generation', async () => {
  const ui = harness()
  await ui.mount()
  const { server, callbacks, commit } = ui.openCard()
  const hasProbe = () => ui.render().some(n => String(n.children[0]).startsWith('上次连接测试'))
  callbacks.probe = async () => ({ text: 'QA', ok: true })
  callbacks.restart = callbacks.toggleServer = () => {}
  for (const action of ['重新连接', '暂停使用']) {
    await ui.button('测试连接').onClick()
    assert.ok(hasProbe())
    ui.button(action).onClick()
    assert.ok(!hasProbe())
  }
  await ui.button('测试连接').onClick()
  server.status.connectedAt = 33
  commit()
  assert.ok(!hasProbe())
  await ui.button('测试连接').onClick()
  server.oauth = { hasGrant: true }
  commit()
  assert.ok(!hasProbe())
  let resolve
  callbacks.probe = () => new Promise(r => { resolve = r })
  const pending = ui.button('测试连接').onClick()
  server.status.state = 'reconnecting'
  commit()
  server.status.state = 'connected'
  commit()
  resolve({ text: 'late', ok: false })
  await pending
  assert.ok(!hasProbe())
})

test('only explicitly chosen visible tools enter a filtered batch', async () => {
  const ui = harness()
  ui.state.tools[1].approval = true
  await ui.mount()
  ui.button('筛选').onClick()
  const select = ui.find(n => n.type === 'select' && n.children.some(o => o.props.value === ''))
  select.props.onChange({target:{value:'false'}})
  const rows = ui.render().filter(n => n.type?.name === 'ToolRow')
  assert.equal(rows.length, 2)
  ui.find(n => n.type?.name === 'ServerCard').props.toggleBatch()
  ui.find(n => n.type?.name === 'ToolRow' && n.props.tool.rawName === 'remove' && n.props.selecting).props.selectTool()
  await ui.button('所选 1 个询问').onClick()
  assert.deepEqual(ui.requests[0].payload.toolNames, ['mcp__docs__remove'])
})

test('large lists start bounded and collapse without dropping loaded tools', async () => {
  const ui = harness()
  ui.state.tools = Array.from({length: 1200}, (_,i) => ({...ui.state.tools[0],name:'mcp__docs__t'+i}))
  await ui.mount()
  const count = () => ui.render().filter(n => n.type?.name === 'ToolRow').length
  assert.equal(count(), 4)
  ui.button('显示更多').onClick()
  assert.equal(count(), 54)
  const card = () => ui.find(n => n.type?.name === 'ServerCard').props
  card().toggleFold()
  assert.equal(count(), 0)
  card().toggleBatch()
  await ui.button('已加载的 1200 个全部询问').onClick()
  assert.equal(ui.requests[0].payload.toolNames.length, 1200)
})

test('unchanged idle states back off and manual refresh remains immediate', async () => {
  const ui=harness()
  let count=0
  ui.api.get=()=>++count===1 ? {...ui.state,revision:'r'} : {unchanged:true,revision:'r'}
  await ui.mount()
  ui.poll()
  await tick()
  ui.poll()
  await tick()
  assert.equal(count,2)
  ui.button('设置').onClick()
  await ui.button('刷新').onClick()
  assert.equal(count,3)
})

test('workspace switch runs only on the session shown in the full-access banner', async () => {
  const commands = []
  let key = 'session-a'
  const ui = harness({
    uiSession: { adapter: { current: { getSnapshot: () => ({ key }) } } },
    sessions: { binding: id => ({ session: {
      async command(command) {
        commands.push([id, command])
        ui.state.sessionMode = 'ask'
        return { ok: true, value: { matched: true } }
      },
    } }) },
  })
  ui.state.sessionMode = 'never'
  await ui.mount()
  const label = '切回「工作区内修改」'
  const stale = ui.button(label)
  key = 'session-b'
  await stale.onClick()
  assert.deepEqual(commands, [])
  assert.ok(ui.render().some(n => n.children.some(c => typeof c === 'string' && c.includes('未能切换权限'))))
  await ui.button(label).onClick()
  assert.deepEqual(commands, [['session-b', '/permission workspace-write']])
  assert.equal(ui.render().some(n => n.children.includes(label)), false)
  assert.deepEqual(ui.requests, [])
})

test('missing permission API does not fake a successful switch or edit a rule', async () => {
  const ui = harness()
  ui.state.sessionMode = 'never'
  await ui.mount()
  await ui.button('切回「工作区内修改」').onClick()
  assert.ok(ui.button('切回「工作区内修改」'))
  assert.equal(ui.requests.length, 0)
})

test('search covers service-only entries and expands matching tools without changing saved folds', async () => {
  const ui = harness()
  ui.state.servers.push({ name: 'archive', displayName: '资料库', status: { state: 'disabled' } })
  ui.state.tools.push({name: 'mcp__other__search', server: 'other', rawName: 'search', approval: true})
  await ui.mount()
  const cards = () => ui.render().filter(n => n.type?.name === 'ServerCard').map(n => n.props)
  assert.deepEqual(cards().map(c => c.folded), [false, true, true])
  const query = value => ui.find(n => n.props.type === 'search').props.onChange({ target: { value } })
  query('资料库')
  assert.deepEqual(cards().map(c => c.server.name), ['archive'])
  query('search')
  assert.equal(ui.find(n => n.type?.name === 'ToolRow').props.tool.name, 'mcp__other__search')
  query('')
  assert.deepEqual(cards().map(c => c.folded), [false, true, true])
})

test('loading control uses the dedicated action and sends only the chosen server', async () => {
  const ui = harness()
  ui.state.canEditConfig = true
  ui.state.canLoadOnDemand = true
  ui.state.servers[0].editable = true
  await ui.mount()
  const card = ui.find(n => n.type?.name === 'ServerCard').props
  assert.equal(card.canLoad, true)
  await card.setMode(true)
  assert.deepEqual(ui.requests, [{action:'setToolLoading',payload:{names:['docs'],mode:'on-demand'}}])
})

test('lazy batch scopes exclude the loader and never broaden an empty loaded selection', async () => {
  const ui = harness()
  ui.state.servers[0].toolLoading = 'on-demand'
  ui.state.tools[1].deferred = ui.state.tools[2].deferred = true
  ui.state.tools.push({ server:'docs', name:'mcp__docs__load_tools', rawName:'load_tools', loader:true, approval:false })
  await ui.mount()
  const card = () => ui.find(n => n.type?.name === 'ServerCard').props
  const range = () => ui.find(n => n.type === 'select' && n.children.some(o => o.props.value === 'loaded')).props
  assert.equal(card().tools.length, 3)
  assert.equal(card().loader.name, 'mcp__docs__load_tools')
  card().toggleBatch()
  range().onChange({target:{value:'loaded'}})
  await ui.button('每次询问').onClick()
  assert.deepEqual(ui.requests.at(-1).payload.toolNames, ['mcp__docs__read'])
  ui.state.tools[0].deferred = true
  ui.poll()
  await tick()
  assert.equal(ui.button('每次询问').disabled,true)
  range().onChange({target:{value:'all'}})
  await ui.button('每次询问').onClick()
  assert.equal(ui.requests.at(-1).payload.toolNames.length,3)
  ui.find(n => n.props.type === 'search').props.onChange({target:{value:'edit'}})
  await ui.button('每次询问').onClick()
  assert.deepEqual(ui.requests.at(-1).payload.toolNames, ['mcp__docs__edit'])
})
