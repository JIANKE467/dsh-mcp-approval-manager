    function dayOf(time) {
      const date = new Date(time)
      return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
    }

    function HistoryPanel({ t, fail }) {
      const [data, setData] = useState(null)
      const [filters, setFilters] = useState({})
      const { date, server, approval } = filters
      const [filtering, setFiltering] = useState(false)
      const [more, setMore] = useState(false)
      const [limit, setLimit] = useState(50)
      const [confirm, setConfirm] = useState(false)
      const [busy, setBusy] = useState(false)
      const seq = useRef(0)
      const load = async (options) => {
        const id = ++seq.current
        setBusy(true)
        try {
          const response = await runAction(options ? 'configureHistory' : 'getHistory', options ?? {})
          if (id === seq.current) setData(response.history)
        } catch (error) { fail(error) }
        finally { if (id === seq.current) setBusy(false) }
      }
      useEffect(() => { load(); return () => { ++seq.current } }, [])
      if (!data) return button(t('refresh'), () => load(), busy)
      if (data.failed) return h('p', { role: 'alert' }, t('historyFailed'))
      const configure = changes => load({ enabled: data.enabled, days: data.days, ...changes })
      const rows = data.rows.filter(row => (!server || server === row.server) &&
        (!approval || row.approval === approval) && (!date || date === dayOf(row.time)))
      const counts = new Map()
      for (const row of rows) {
        const key = row.server + ' / ' + row.tool
        counts.set(key, (counts.get(key) || 0) + 1)
      }
      const servers = [...new Set(data.rows.map(row => row.server).filter(Boolean))].sort()
      const summary = [date, server, approval && t(approval)].filter(Boolean).join(' · ')
      if (!data.enabled && !data.rows.length) return h('div', { className: 'mcpa-empty' },
        h('h2', { className: 'mcpa-empty-title' }, t('summaryOff')),
        h('p', null, t('privacyHistory')),
        button(t('enableHistory'), () => configure({ enabled: true }), busy, true))
      return h('div', { className: 'mcpa-section' },
        h('div', { className: 'mcpa-head' },
          h('span', { className: 'mcpa-field-hint' }, summary || t('retention') + ' · ' + t('days', { n: data.days })),
          h('div', { className: 'mcpa-head-actions' },
            button(t('filterOpen'), () => setFiltering(true)),
            button(t('moreActions'), () => setMore(!more)))),
        filtering ? h(HistoryFilter, { t, servers, filters, onClose: () => setFiltering(false),
          apply: next => { setFilters(next); setLimit(50); setFiltering(false) } }) : null,
        more ? h('div', { className: 'mcpa-preferences mcpa-card' },
          h('div', { className: 'mcpa-row-actions' },
            h(Switch, { checked: data.enabled, label: t('recordHistory'), disabled: busy,
              onChange: enabled => configure({ enabled }) }),
            t('recordHistory'),
            select(t('retention'), data.days, [7,30,90].map(n => [n, t('days', { n })]), n => configure({ days: Number(n) }), busy),
            button(t('refresh'), () => load(), busy),
            button(t('exportHistory'), () => saveJson('mcp-history.json', rows), !rows.length),
            button(t('clearHistory'), () => setConfirm(true), busy || !data.rows.length)),
          h('p', { className: 'mcpa-field-hint' }, t('privacyHistory')),
          h('details', null, h('summary', null, t('frequency', { n: rows.length })),
            [...counts].sort((a,b) => b[1]-a[1]).map(([name,n]) => h('div', { key: name }, name + ' × ' + n)))) : null,
        !data.enabled ? h('p', { role: 'status' }, t('summaryOff')) : null,
        rows.length ? h('div', { className: 'mcpa-card mcpa-logs' }, rows.slice(0, limit).map((row,i) =>
          h('details', { key: row.time + ':' + i },
            h('summary', null,
              h('time', null, new Date(row.time).toLocaleString()),
              h('strong', null, row.tool),
              h('span', null, row.server),
              h('span', null, t(row.approval)),
              h('span', { className: 'mcpa-result-' + row.status }, t('result_' + row.status))),
            h('div', null, row.duration === null ? '' : row.duration + ' ms · ',
              h('code', null, row.args.join(', ') || t('noArguments'))))))
          : h('p', null, t('emptyHistory')),
        rows.length > limit ? button(t('moreRows'), () => setLimit(n => n + 50)) : null,
        confirm ? h(ConfirmDialog, { title: t('clearHistory'), body: t('confirmClearHistory'), t, busy,
          confirmLabel: t('clearHistory'), onCancel: () => setConfirm(false),
          onConfirm: () => { setConfirm(false); configure({ clear: true }) } }) : null)
    }

    function HistoryFilter({ t, servers, filters, onClose, apply }) {
      const [draft, setDraft] = useState(filters)
      const [picking, setPicking] = useState(false)
      const [query, setQuery] = useState('')
      const [compact, setCompact] = useState(false)
      const dialog = useRef(null)
      const strip = useRef(null)
      const trigger = useRef(null)
      const search = useRef(null)
      useEffect(() => {
        const node = dialog.current
        node.showModal()
        return () => node.close()
      }, [])
      useEffect(() => {
        if (picking) { search.current?.focus(); return }
        const node = strip.current
        if (!node) return
        const measure = () => setCompact(Array.from(node.children).every(el =>
          el.clientWidth >= 64 && el.scrollWidth <= el.clientWidth))
        measure()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(measure)
        observer.observe(node)
        return () => observer.disconnect()
      }, [picking, servers.length])
      const update = (key, value) => setDraft(old => ({ ...old, [key]: value }))
      const back = () => {
        setQuery('')
        setPicking(false)
        requestAnimationFrame(() => (trigger.current || dialog.current?.querySelector('button'))?.focus())
      }
      const choose = name => { update('server', name); back() }
      const needle = query.trim().toLowerCase()
      const matches = servers.filter(name => name.toLowerCase().includes(needle))
      if (draft.server && matches.includes(draft.server)) matches.unshift(matches.splice(matches.indexOf(draft.server), 1)[0])
      const segment = (key, choices, ref) => h('div', { ref,
        className: 'mcpa-segment' + (ref && !compact ? ' mcpa-measure' : '') },
        [['', t('all')], ...choices].map(([id, label]) =>
          h('button', { key: id, type: 'button', 'aria-pressed': (draft[key] || '') === id,
            onClick: () => update(key, id) }, label)))
      const today = new Date()
      const yesterday = new Date()
      yesterday.setDate(today.getDate() - 1)
      const results = ['direct','allowed-once','rejected','cancelled','unavailable','unknown']
      const selected = draft.server
      const field = label => h('div', { className: 'mcpa-field-title' }, label)
      const option = name => h('button', { type: 'button', key: name, 'aria-pressed': (selected || '') === name,
        onClick: () => choose(name) }, h('span', null, name || t('all')),
        (selected || '') === name ? h('small', null, t('chosenService')) : null)
      const close = picking ? back : onClose
      return h('dialog', { ref: dialog, className: 'mcpa-dialog mcpa-filter-dialog', 'aria-labelledby': 'mcpa-filter-title',
        onCancel: event => { event.preventDefault(); close() } },
        h('div', { className: 'mcpa-dialog-head' },
          h('h2', { id: 'mcpa-filter-title', className: 'mcpa-dialog-title' }, t(picking ? 'pickServer' : 'filterHistory')),
          button(t(picking ? 'goBack' : 'close'), close)),
        picking ? h(React.Fragment, null,
          h('input', { ref: search, className: 'mcpa-input', type: 'search', value: query,
            'aria-label': t('serverSearch'), placeholder: t('serverSearch'), onChange: e => setQuery(e.target.value),
            onKeyDown: e => {
              if (e.nativeEvent.isComposing) return
              if (e.key === 'Enter' && needle && matches.length === 1) choose(matches[0])
              if (e.key === 'ArrowDown') { e.preventDefault(); dialog.current.querySelector('.mcpa-pick-list button')?.focus() }
            } }),
          h('p', { className: 'mcpa-field-hint', role: 'status' }, t(needle ? 'matchCount' : 'serviceCount', { n: matches.length })),
          h('div', { className: 'mcpa-pick-list', key: needle },
            !needle ? option('') : null, matches.map(option),
            !matches.length ? h('p', null, t('noMatch')) : null)) :
          h(React.Fragment, null,
            field(t('date')),
            segment('date', [[dayOf(today), t('today')], [dayOf(yesterday), t('yesterday')]]),
            field(t('byServer')),
            h('div', { className: 'mcpa-service-choice' },
              servers.length <= 3 ? segment('server', servers.map(name => [name, name]), strip) : null,
              servers.length > 3 || !compact ? h('button', { ref: trigger, type: 'button',
                className: 'mcpa-server-picker', onClick: () => setPicking(true) },
                h('span', null, selected || t('allServers', { n: servers.length })),
                h('span', null, t(selected ? 'changeServer' : 'pickServer'))) : null),
            field(t('byApproval')),
            segment('approval', results.slice(0, 3).map(id => [id, t(id)])),
            h('details', { open: Boolean((draft.date && ![dayOf(today), dayOf(yesterday)].includes(draft.date)) ||
              results.slice(3).includes(draft.approval)) },
              h('summary', null, t('moreActions')),
              h('input', { className: 'mcpa-input', type: 'date', 'aria-label': t('date'), value: draft.date || '',
                onChange: e => update('date', e.target.value) }),
              select(t('byApproval'), draft.approval || '', [['', t('all')], ...results.map(id => [id, t(id)])],
                value => update('approval', value))),
            h('div', { className: 'mcpa-row-actions' },
              button(t('filterReset'), () => setDraft({})),
              button(t('filterApply'), () => apply(draft), false, true))))
    }
