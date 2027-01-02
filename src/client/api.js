    /* ------------------------------------------------------------------ data */
    function messageOf(error) {
      if (error instanceof Error) return error.message
      return String(error)
    }

    let language = () => 'zh'
    let selectedSession = () => ''
    let switchWorkspace = async () => false
    async function readState(revision = '', authorization = '') {
      const query = authorization ? 'authorization=' + encodeURIComponent(authorization)
        : 'revision=' + encodeURIComponent(revision) + '&session=' + encodeURIComponent(selectedSession())
      const response = await fetch(`${API}/state?${query}`, {
        method: 'GET', signal: AbortSignal.timeout(15000),
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'accept-language': language(), accept: 'application/json' },
      })
      let data
      try { data = await response.json() } catch { throw new Error(`HTTP ${response.status}`) }
      if (!response.ok || data?.ok === false) throw new Error(data?.error || `HTTP ${response.status}`)
      return data
    }

    async function runAction(action, payload) {
      const response = await fetch(`${API}/action`, {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'accept-language': language(), accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      })
      let data
      try { data = await response.json() } catch { throw new Error(`HTTP ${response.status}`) }
      if (!response.ok || data?.ok === false) throw new Error(data?.error || `HTTP ${response.status}`)
      return data
    }

    function humanizeName(value) {
      const text = String(value ?? '')
        .replace(/[_\-.]+/g, ' ')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/\s+/g, ' ')
        .trim()
      if (!text) return String(value ?? '')
      return text.charAt(0).toUpperCase() + text.slice(1)
    }

    function serverLabelOf(server) {
      if (!server) return ''
      return (typeof server.displayName === 'string' && server.displayName.trim())
        || humanizeName(server.name || '')
    }

    function splitToolName(name, serverNames) {
      if (typeof name !== 'string' || !name.startsWith('mcp__')) return { server: undefined, rawName: name }
      const sorted = [...new Set(serverNames)].sort((a, b) => b.length - a.length)
      for (const server of sorted) {
        const prefix = `mcp__${server}__`
        if (name.startsWith(prefix) && name.length > prefix.length) {
          return { server, rawName: name.slice(prefix.length) }
        }
      }
      const rest = name.slice('mcp__'.length)
      const separator = rest.indexOf('__')
      if (separator > 0 && separator + 2 < rest.length) {
        return { server: rest.slice(0, separator), rawName: rest.slice(separator + 2) }
      }
      return { server: undefined, rawName: rest }
    }

    async function copyText(text) {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch { /* fall through */ }
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const ok = document.execCommand('copy')
        area.remove()
        return ok
      } catch { return false }
    }

    const ADVANCED_KEY = 'dsh-mcp-approval-manager:advanced'
    function readAdvancedPreference() {
      try { return window.localStorage.getItem(ADVANCED_KEY) === '1' } catch { return false }
    }
    function writeAdvancedPreference(value) {
      try { window.localStorage.setItem(ADVANCED_KEY, value ? '1' : '0') } catch { /* ignore */ }
    }
