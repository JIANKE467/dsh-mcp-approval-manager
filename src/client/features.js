    function saveJson(name, data) {
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = name
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    }

    function button(label, onClick, disabled = false, primary = false) {
      return h('button', { type: 'button', className: 'mcpa-btn' + (primary ? ' mcpa-btn-primary' : ''), disabled, onClick }, label)
    }

    function select(label, value, choices, change, disabled = false) {
      return h('label', { className: 'mcpa-option' }, label,
        h('select', { className: 'mcpa-select', value, disabled, onChange: e => change(e.target.value) },
          choices.map(([id, text]) => h('option', { key: id, value: id }, text))))
    }

    function defaultPicker(t, state, name, change, disabled) {
      const global = name === '*'
      const value = Object.hasOwn(state.defaults ?? {}, name) ? String(state.defaults[name]) : global ? 'false' : 'inherit'
      const choices = [['true', t('approvalOnShort')], ['false', t('approvalOffShort')]]
      if (!global) choices.unshift(['inherit', t('followGlobal')])
      return select(t(global ? 'globalRule' : 'serverRule'), value, choices,
        next => change('setDefault', { name, enabled: next === 'inherit' ? null : next === 'true' }), disabled)
    }

    function policyPanel(t, state, change, fail, disabled) {
      const orphaned = Object.keys(state.defaults ?? {}).filter(key => key !== '*' && !state.servers.some(s => s.name === key))
      async function importRules(event) {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        try {
          if (file.size > 4 * 1024 * 1024) throw Error(t('largeFile'))
          const rules = JSON.parse(await file.text())
          if (!rules?.tools || !rules?.defaults) throw Error(t('invalidRules'))
          await change('reviewRules', rules)
        } catch { fail(Error(t('invalidRules'))) }
      }
      return h('details', { className: 'mcpa-card mcpa-settings' },
        h('summary', null, t('manageRules')),
        h('p', null, t('precedence')),
        h('div', { className: 'mcpa-row-actions' },
          defaultPicker(t, state, '*', change, disabled),
          button(t('exportRules'), async () => {
            try { saveJson('mcp-policies.json', (await runAction('exportRules', {})).rules) }
            catch (error) { fail(error) }
          }),
          h('label', { className: 'mcpa-btn mcpa-file' }, t('importRules'),
            h('input', { type: 'file', accept: 'application/json,.json', disabled, onChange: importRules })),
          button(t('resetRules'), () => change('reviewRules', null), disabled)),
        orphaned.map(key => h('div', { key, className: 'mcpa-row-actions' },
          t('offlineDefault') + ' · ' + key + ' · ' + t(state.defaults[key] ? 'approvalOnShort' : 'approvalOffShort'),
          button(t('clearPolicy'), () => change('setDefault', { name: key, enabled: null }), disabled))))
    }

    function hintFor(tool, t) {
      const words = String(tool.rawName || '').replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase().split(/[^a-z0-9]+/)
      if (tool.destructive || /删除|清空|销毁/.test(tool.rawName) || words.some(w => ['delete','remove','drop','destroy','purge','erase','revoke'].includes(w))) return t('riskRemove')
      if (words.some(w => ['create','write','edit','update','send','post','publish','execute','run','upload','pay','push'].includes(w))) return t('riskChange')
      return ''
    }

    function emptyReason(state, t) {
      if (!state.servers.length) return t('noToolsHint')
      if (state.servers.every(s => s.enabled === false)) return t('allPaused')
      if (state.servers.some(s => ['waiting-authorization','waiting-credentials'].includes(s.status?.state))) return t('authNeeded')
      if (state.servers.some(s => s.status?.state === 'failed')) return t('connectionFailedHint')
      if (state.servers.some(s => s.toolLoading === 'on-demand')) return t('deferredHint')
      return t('sessionHint')
    }

    function diagnosis(error, t) {
      if (/401|403|unauthorized|forbidden|credential|oauth/i.test(error)) return t('authNeeded')
      if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|timeout|fetch failed/i.test(error)) return t('networkHint')
      if (/ENOENT|not found.*command/i.test(error)) return t('commandHint')
      if (/HTTP 5\d\d/.test(error)) return t('outageHint')
      if (/404|405|406|415/.test(error)) return t('endpointHint')
      return t('connectionFailedHint')
    }

    function preference(key, fallback) {
      try { return JSON.parse(window.localStorage.getItem(NS + ':' + key)) ?? fallback }
      catch { return fallback }
    }

    function persist(key, value) {
      try { window.localStorage.setItem(NS + ':' + key, JSON.stringify(value)) } catch { /* optional */ }
    }
