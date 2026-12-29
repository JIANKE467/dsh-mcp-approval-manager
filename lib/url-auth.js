/**
 * Small pure helpers for the "connect by URL" flow: URL normalization, reading
 * a WWW-Authenticate challenge, and locating OAuth protected-resource metadata.
 * Network I/O lives in index.js; everything here is unit-testable.
 */

/** Validate user input and produce an absolute http(s) URL. */
export function normalizeUrlInput(value) {
  const raw = String(value ?? '').trim()
  if (!raw) throw new Error('请输入 MCP 服务的网址')
  if (raw.length > 2000) throw new Error('网址过长')
  const hadScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)
  const candidate = hadScheme ? raw : `https://${raw}`
  let parsed
  try { parsed = new URL(candidate) } catch { throw new Error('请输入有效的网址') }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('网址必须使用 http 或 https 协议')
  }
  if (parsed.username || parsed.password) throw new Error('请勿把用户名或密码写在网址里')
  if (!parsed.hostname) throw new Error('请输入有效的网址')
  return { url: parsed.href, addedScheme: !hadScheme }
}

/**
 * Read the schemes and OAuth parameters from a WWW-Authenticate header.
 * Only the first challenge's parameters are needed for this UI.
 */
export function parseWwwAuthenticate(header) {
  const text = typeof header === 'string' ? header : ''
  const schemes = []
  if (/\bBearer\b/i.test(text)) schemes.push('bearer')
  if (/\bBasic\b/i.test(text)) schemes.push('basic')
  const metadataMatch = /resource_metadata\s*=\s*"([^"]+)"/i.exec(text)
    || /resource_metadata\s*=\s*([^\s,]+)/i.exec(text)
  const scopeMatch = /(?:^|\s)scope\s*=\s*"([^"]*)"/i.exec(text)
  return {
    schemes,
    resourceMetadata: metadataMatch ? metadataMatch[1] : undefined,
    scope: scopeMatch ? scopeMatch[1] : undefined,
  }
}

/**
 * Candidate URLs for OAuth Protected Resource Metadata (RFC 9728), most
 * specific first: the URL advertised by the challenge, then the path-scoped
 * well-known URL, then the root well-known URL.
 */
export function oauthMetadataCandidates(url, challenge) {
  const out = []
  let parsed
  try { parsed = new URL(url) } catch { return out }
  if (typeof challenge === 'string' && challenge.length > 0) {
    const match = parseWwwAuthenticate(challenge).resourceMetadata
    if (match) {
      try { out.push(new URL(match, url).href) } catch { /* ignore */ }
    }
  }
  const path = parsed.pathname.replace(/\/+$/, '')
  if (path !== '') out.push(`${parsed.origin}/.well-known/oauth-protected-resource${path}`)
  out.push(`${parsed.origin}/.well-known/oauth-protected-resource`)
  return [...new Set(out)]
}

/** Whether a parsed protected-resource metadata document advertises OAuth. */
export function isOAuthProtectedResource(document) {
  if (!document || typeof document !== 'object' || Array.isArray(document)) return false
  const servers = document.authorization_servers
  return Array.isArray(servers) ? servers.some(item => typeof item === 'string' && item.length > 0)
    : typeof servers === 'string' && servers.length > 0
}

/** Derive a readable display name from a URL (and optional server identity). */
export function suggestDisplayName(url, serverInfo) {
  if (serverInfo && typeof serverInfo === 'object' && typeof serverInfo.name === 'string' && serverInfo.name.trim()) {
    return serverInfo.name.trim().slice(0, 60)
  }
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    return host.slice(0, 60)
  } catch {
    return ''
  }
}
