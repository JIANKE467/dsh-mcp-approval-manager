import { createHash } from 'node:crypto'
import { localizeReply } from './messages.js'
import { readServers, UserError, messageOf } from './servers.js'
function redactErrorMessage(error, payload) {
  let message = messageOf(error)
  const secrets = []
  try {
    const auth = payload?.auth
    if (typeof auth?.token === 'string') secrets.push(auth.token.trim().replace(/^Bearer\s+/i, ''))
    if (typeof auth?.password === 'string') {
      secrets.push(auth.password, Buffer.from(String(auth.username ?? '').trim() + ':' + auth.password).toString('base64'))
    }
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
    if (!secret) continue
    message = message.split(secret).join('[已隐藏]')
  }
  return message.slice(0, 1200)
}

async function readJsonBody(req, limit = 4 * 1024 * 1024) {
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

export function registerApi(ctx, API_BASE, buildState, dispatchAction) {
  async function handleRequest(req, res, peer) {
    const english = req.headers?.['accept-language']?.startsWith('en')
    const reply = (status, data) => sendJson(res, status, english ? localizeReply(data) : data)
    if (peer?.principal?.kind !== 'owner') {
      reply(403, { ok: false, error: '仅 DSH 所有者可以管理 MCP 服务与审批策略' })
      return
    }
    const url = new URL(req.url ?? '/', 'http://mcp-approval-manager.invalid')
    if (req.method === 'GET' && url.pathname === `${API_BASE}/state`) {
      try {
        const name = url.searchParams.get('authorization')
        if (name) {
          const entry = ctx.get('mcpManager')?.list?.().find(s => s.name === name)
          const config = readServers(ctx)[name]
          reply(200, { ok: true, servers: entry && config
            ? [{ name, enabled: config.enabled !== false, authorization: entry.authorization }] : [] })
          return
        }
        const state = await buildState(url.searchParams.get('session'))
        const revision = createHash('sha256').update(JSON.stringify(state)).digest('hex')
        reply(200, url.searchParams.get('revision') === revision
          ? { ok: true, unchanged: true, revision }
          : { ...state, revision })
      } catch (error) {
        reply(500, { ok: false, error: messageOf(error).slice(0, 500) })
      }
      return
    }
    if (req.method === 'POST' && url.pathname === `${API_BASE}/action`) {
      let payload
      try {
        payload = await readJsonBody(req)
      } catch (error) {
        reply(400, { ok: false, error: messageOf(error) })
        return
      }
      try {
        const result = await dispatchAction(payload?.action, payload?.payload ?? {})
        reply(200, result)
      } catch (error) {
        const status = error instanceof UserError ? 400 : 500
        reply(status, { ok: false, error: redactErrorMessage(error, payload?.payload) })
      }
      return
    }
    reply(404, { ok: false, error: '未找到接口' })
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
}
