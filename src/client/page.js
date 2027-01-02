    /* ---------------------------------------------------------------- page */
    function ManagerPage(props) {
      const t = props.t
      const [state, setState] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [tab, setTab] = useState('tools')
      const [searchClosed, setSearchClosed] = useState([])
      const [query, setQuery] = useState('')
      const [filter, setFilter] = useState('')
      const [chosen, setChosen] = useState([])
      const [expanded, setExpanded] = useState(null)
      const [batchScope, setBatchScope] = useState('')
      const [batch, setBatch] = useState(null)
      const [lazyDefault, setLazyDefault] = useState(() => preference('lazyDefault', false) === true)
      const [settings, setSettings] = useState(false)
      const [showFilter, setShowFilter] = useState(false)
      const [limits, setLimits] = useState({})
      const [review, setReview] = useState(undefined)
      const [order, setOrder] = useState(() => preference('order', 'defaultOrder'))
      const [pins, setPins] = useState(() => {
        const saved = preference('pins', [])
        return Array.isArray(saved) ? saved : []
      })
      const toggleList = (list, key) => list.includes(key) ? list.filter(x => x !== key) : [...list, key]
      const togglePin = name => {
        const next = toggleList(pins, name)
        setPins(next)
        persist('pins', next)
      }
      const resetSearch = () => { setBatchScope(''); setQuery(''); setFilter(''); setChosen([]); setSearchClosed([]); setShowFilter(false) }
      const [notice, setNotice] = useState(null)
      const [busy, setBusy] = useState({})
      const [editing, setEditing] = useState(null)
      const [jsonOpen, setJsonOpen] = useState(null)
      const [urlOpen, setUrlOpen] = useState(false)
      const [advanced, setAdvancedState] = useState(readAdvancedPreference)
      const [savedServer, setSavedServer] = useState(null)
      const reads = useRef({ sequence: 0, pending: false, writes: 0 })

      const setAdvanced = useCallback((value) => {
        setAdvancedState(value)
        writeAdvancedPreference(value)
      }, [])

      const notify = useCallback((kind, text) => {
        setNotice({ kind, text, at: Date.now() })
      }, [])

      const refresh = useCallback(async (silent) => {
        const tracker = reads.current
        const id = ++tracker.sequence
        tracker.pending = true
        if (!silent) setLoading(true)
        try {
          const session = selectedSession()
          const data = await readState(silent && session === tracker.binding ? tracker.revision : '')
          if (id !== tracker.sequence) return
          // Slow down idle polling. Active connections and manual refresh reset the delay.
          tracker.skips = data.unchanged && !tracker.active ? Math.min((tracker.previous ?? 0) + 1, 3) : 0
          tracker.previous = tracker.skips
          if (!data.unchanged) {
            tracker.active = data.servers?.some(server => ['connecting','starting','retrying'].includes(server.status?.state) ||
              ['starting','waiting-browser','exchanging','committing'].includes(server.authorization?.phase))
            tracker.binding = session
            tracker.revision = data.revision
            setState(data)
          }
          setLoadError('')
        } catch (failure) {
          if (id === tracker.sequence) setLoadError(messageOf(failure))
        } finally {
          if (id === tracker.sequence) {
            tracker.pending = false
            setLoading(false)
          }
        }
      }, [])

      useEffect(() => {
        refresh(false)
        const timer = setInterval(() => {
          if (urlOpen || tab === 'history' || document.visibilityState === 'hidden' || reads.current.pending || reads.current.writes) return
          if (reads.current.skips > 0 && reads.current.session === selectedSession()) {
            --reads.current.skips
            return
          }
          reads.current.session = selectedSession()
          refresh(true)
        }, 4000)
        return () => {
          ++reads.current.sequence
          clearInterval(timer)
        }
      }, [refresh, urlOpen, tab])

      useEffect(() => {
        if (!notice || notice.kind !== 'ok') return undefined
        const timer = setTimeout(() => setNotice(current => current === notice ? null : current), 4500)
        return () => clearTimeout(timer)
      }, [notice])

      const withBusy = useCallback(async (key, operation) => {
        const tracker = reads.current
        ++tracker.sequence
        ++tracker.writes
        tracker.pending = false
        setLoading(false)
        setBusy(current => ({ ...current, [key]: true }))
        try { return await operation() } finally {
          --tracker.writes
          setBusy(current => {
            const next = { ...current }
            delete next[key]
            return next
          })
        }
      }, [])

      const fail = useCallback((failure) => {
        notify('error', t('actionFailed', { message: messageOf(failure) }))
      }, [notify, t])

      const change = async (action, payload) => {
        if (action === 'reviewRules') { setReview(payload); return }
        try {
          await withBusy('rules', async () => {
            await runAction(action, payload)
            setReview(undefined)
            setChosen([])
            notify('ok', action === 'setApprovals'
              ? t(payload.enabled ? 'bulkApprovalOn' : 'bulkApprovalOff', { count: payload.toolNames.length })
              : t('savedRules'))
            await refresh(true)
          })
        } catch (error) { setReview(undefined); fail(error) }
      }

      const toggleTool = useCallback(async (tool, enabled) => {
        try {
          await withBusy(`tool:${tool.name}`, async () => {
            await runAction('setApproval', { toolName: tool.name, enabled })
            notify('ok', enabled ? t('approvalEnabled') : t('approvalDisabled'))
            await refresh(true)
          })
        } catch (failure) { fail(failure) }
      }, [withBusy, notify, refresh, fail, t])

      const saveNote = useCallback(async (tool, note) => {
        try {
          await withBusy(`note:${tool.name}`, () => runAction('setNote', { toolName: tool.name, note }))
          notify('ok', t('noteSaved'))
          await refresh(true)
          return true
        } catch (failure) { fail(failure); return false }
      }, [withBusy, notify, refresh, fail, t])

      const clearPolicy = useCallback(async (tool) => {
        try {
          await withBusy(`tool:${tool.name}`, () => runAction('clearPolicy', { toolName: tool.name }))
          notify('ok', t('clearPolicyDone'))
          await refresh(true)
        } catch (failure) { fail(failure) }
      }, [withBusy, notify, refresh, fail, t])

      const serverBusy = useCallback(async (server, key, operation) => {
        return withBusy(`server:${server.name}:${key}`, operation)
      }, [withBusy])

      const callbacks = useMemo(() => ({
        restart: async (server) => {
          try {
            await serverBusy(server, 'restart', () => runAction('restartServer', { name: server.name }))
            notify('ok', t('serverRestarted'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
        probe: async (server) => {
          try {
            const data = await serverBusy(server, 'probe', () => runAction('probeServer', { name: server.name }))
            if (server.toolLoading === 'on-demand') await refresh(true)
            const result = data.result ?? {}
            if (result.ok) {
              return {
                ok: true,
                text: (result.truncated ? t('probeOkTruncated') : t('probeOk'))
                  .replace('{count}', String(result.toolNames?.length ?? 0)),
                detail: Number.isFinite(result.durationMs) ? t('probeDuration', { ms: result.durationMs }) : '',
              }
            }
            return {
              ok: false,
              text: t('statusFailed'),
              detail: [
                Number.isFinite(result.durationMs) ? t('probeDuration', { ms: result.durationMs }) : '',
                t('probeStage', { stage: result.stage ?? '?' }),
                result.message ?? '',
                result.cleanupError ? t('probeCleanupFailed', { message: result.cleanupError }) : '',
              ].filter(Boolean).join('\n'),
            }
          } catch (failure) { fail(failure); return null }
        },
        edit: (server) => setEditing({ name: server.name }),
        toggleServer: async (server) => {
          const enabled = server.enabled === false
          try {
            await serverBusy(server, 'toggle', () => runAction('setServerEnabled', { name: server.name, enabled }))
            notify('ok', enabled ? t('serverEnabled') : t('serverDisabledDone'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
        remove: async (server) => {
          try {
            await serverBusy(server, 'delete', () => runAction('removeServer', { name: server.name, clearPolicies: true }))
            setSavedServer(current => current?.name === server.name ? null : current)
            notify('ok', t('serverDeleted'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
        startAuthorization: async (server, onStarted) => {
          try {
            const result = await serverBusy(server, 'auth', () => runAction('startAuthorization', { name: server.name }))
            onStarted(result.authorization?.id)
            notify('ok', t('authStarted'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
        cancelAuthorization: async (server, attempt) => {
          try {
            await serverBusy(server, 'auth', () => runAction('cancelAuthorization', { name: server.name, id: attempt.id }))
            notify('ok', t('authCancelledDone'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
        signOut: async (server) => {
          try {
            await serverBusy(server, 'auth', () => runAction('signOut', { name: server.name }))
            notify('ok', t('authSignedOut'))
            await refresh(true)
          } catch (failure) { fail(failure) }
        },
      }), [serverBusy, notify, refresh, fail, t])

      const serverLabels = useMemo(() => {
        const map = new Map()
        for (const server of state?.servers ?? []) map.set(server.name, serverLabelOf(server))
        return map
      }, [state])

      const allByServer = useMemo(() => {
        const map = new Map()
        for (const tool of state?.tools ?? []) {
          if (tool.loader) continue
          const key = tool.server ?? 'mcp'
          if (!map.has(key)) map.set(key, [])
          map.get(key).push(tool)
        }
        return map
      }, [state])

      const groups = useMemo(() => {
        if (!state) return []
        const needle = query.trim().toLowerCase()
        const filtered = state.tools.filter((tool) => {
          if (tool.loader) return false
          if (filter && String(tool.approval) !== filter) return false
          if (needle.length === 0) return true
          return `${tool.name}\n${tool.rawName}\n${tool.server ?? ''}\n${serverLabels.get(tool.server) ?? ''}\n${tool.description}`.toLowerCase().includes(needle)
        })
        const map = new Map()
        for (const tool of filtered) {
          const key = tool.server ?? 'mcp'
          if (!map.has(key)) map.set(key, [])
          map.get(key).push(tool)
        }
        return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
      }, [state, query, filter, serverLabels])

      const ordered = [...(state?.servers ?? [])].sort((a,b) => {
        const diff = Number(pins.includes(b.name)) - Number(pins.includes(a.name))
        if (diff) return diff
        if (order === 'nameOrder') return serverLabelOf(a).localeCompare(serverLabelOf(b))
        if (order === 'statusOrder') return Number(b.status?.state === 'connected') - Number(a.status?.state === 'connected')
        return 0
      })
      for (const name of allByServer.keys()) {
        if (!serverLabels.has(name)) ordered.push({ name, editable: false, unmanaged: true })
      }
      const searching = Boolean(query.trim() || filter)
      const visible = new Map(groups)
      const cards = ordered.filter(server => !searching || visible.has(server.name) ||
        (!filter && [server.name, serverLabelOf(server)].some(value => value.toLowerCase().includes(query.trim().toLowerCase()))))
      const empty = !ordered.length
      const add = button(t('addServer'), () => setEditing({ name: null }), false, true)
      const header = h('div', { className: 'mcpa-head' },
        h('h1', { className: 'mcpa-title' }, t('title')),
        h('div', { className: 'mcpa-head-actions' },
          button(t('preferences'), () => setSettings(!settings)),
          !empty && tab === 'tools' ? add : null))
      const tabs = h('div', { className: 'mcpa-navigation' },
        h('div', { className: 'mcpa-tabs', role: 'tablist', 'aria-label': t('title') },
          ['tools', 'history'].map(id => h('button', {
            key: id, type: 'button', role: 'tab', className: 'mcpa-tab',
            'aria-selected': String(tab === id), onClick: () => { setTab(id); setSettings(false) },
          }, t(id === 'tools' ? 'myServices' : 'history')))),
        tab === 'tools' && !empty ? h('div', { className: 'mcpa-search' },
          showFilter || filter ? select(t('filter'), filter, [['', t('all')], ['true', t('approvalOnShort')], ['false', t('approvalOffShort')]],
            value => { setBatchScope(''); setChosen([]); setFilter(value); setSearchClosed([]); setShowFilter(false) }) :
            button(t('filterOpen'), () => setShowFilter(true)),
          h('input', { type: 'search', className: 'mcpa-input mcpa-search-input', value: query,
            placeholder: t('searchPlaceholder'), 'aria-label': t('searchPlaceholder'),
            onChange: event => { setBatchScope(''); setQuery(event.target.value); setSearchClosed([]); setChosen([]) } }),
          searching ? button(t('searchClear'), resetSearch) : null) : null)
      const canLoad = Boolean(state?.canLoadOnDemand && state.canEditConfig && !state.storeLoadError)
      const setLoadingMode = async (names, enabled) => {
        try {
          await withBusy('loadingMode', async () => {
            await runAction('setToolLoading', { names, mode: enabled ? 'on-demand' : 'eager' })
            setBatch(null)
            setChosen([])
            await refresh(true)
            notify('ok', t('lazySaved'))
          })
        } catch (error) { fail(error) }
      }
      const changeAll = enabled => {
        const names = ordered.filter(s => s.editable && (s.toolLoading === 'on-demand') !== enabled).map(s => s.name)
        const label = t(enabled ? 'lazyEnable' : 'lazyDisable', { n: names.length })
        return button(label, () => {
          if (window.confirm(label + '\n' + t('lazyChange'))) return setLoadingMode(names, enabled)
        }, !names.length || Boolean(busy.loadingMode))
      }
      const preferences = settings && state ? h('section', { className: 'mcpa-card mcpa-preferences' },
        h('div', { className: 'mcpa-head' },
          h('strong', null, t('preferences')), button(t('close'), () => setSettings(false))),
        h('div', { className: 'mcpa-row-actions' },
          select(t('sortBy'), order, ['defaultOrder','nameOrder','statusOrder'].map(k => [k, t(k)]),
            value => { setOrder(value); persist('order', value) }),
          t('showAdvanced'), h(Switch, { checked: advanced, onChange: setAdvanced, label: t('showAdvancedAria') }),
          button(t('refresh'), () => refresh(false), loading)),
        canLoad ? h('details', { className: 'mcpa-settings mcpa-card' },
          h('summary', null, t('onDemandBadge')),
          h('div', { className: 'mcpa-loading-option' },
            h('div', null, t('lazyDefault'), h('p', { className: 'mcpa-field-hint' }, t('lazyDefaultHint'))),
            h(Switch, { label: t('lazyDefault'), checked: lazyDefault,
              onChange: value => { setLazyDefault(value); persist('lazyDefault', value) } })),
          h('div', { className: 'mcpa-row-actions' }, changeAll(true), changeAll(false))) : null,
        !state.storeLoadError ? policyPanel(t, state, change, fail, Boolean(busy.rules)) : null,
        h('p', { className: 'mcpa-field-hint' }, t('mode_' + (state.sessionMode || 'unknown'))),
        h('p', { className: 'mcpa-field-hint' }, t('riskHint'))) : null

      const session = reads.current.binding
      const switchSession = async () => {
        try {
          const ok = await withBusy('permission', () => switchWorkspace(session))
          if (!ok) fail(Error(t('switchHelp')))
        } catch { fail(Error(t('switchHelp'))) }
        await refresh(false)
      }

      function serviceCard(server) {
        const name = server.name
        const tools = visible.get(name) ?? []
        const all = allByServer.get(name) ?? []
        const lazy = server.toolLoading === 'on-demand'
        const loader = lazy && state.tools.find(tool => tool.loader && tool.server === name)
        const selecting = batch === name
        const open = expanded ?? [ordered[0]?.name]
        const folded = !selecting && (searching ? searchClosed.includes(name) : !open.includes(name))
        const limit = Object.hasOwn(limits, name) ? limits[name] : searching || selecting ? 50 : 4
        const locked = Boolean(busy.rules || busy.loadingMode || state.storeLoadError)
        const pending = locked || all.some(tool => busy['tool:' + tool.name])
        const chosenNames = new Set(chosen)
        const selected = tools.filter(tool => chosenNames.has(tool.name))
        const action = (scope, enabled, key) => button(t(key, { count: scope.length, n: scope.length }), () => {
          if (!enabled && scope.some(tool => hintFor(tool, t) === t('riskRemove')) &&
            !window.confirm(t('batchCheck', { n: scope.length }))) return
          return change('setApprovals', { enabled, toolNames: scope.map(tool => tool.name) })
        }, pending || scope.every(tool => Boolean(tool.approval) === enabled))
        const loaded = selecting && lazy ? all.filter(tool => !tool.deferred) : []
        const choices = []
        if (searching) choices.push(['matches', t('lazyMatches', { n: tools.length })])
        choices.push(['all', t('lazyFound', { n: all.length })])
        if (batchScope === 'loaded' || (loaded.length && loaded.length < all.length)) choices.push(['loaded', t('lazyOnlyLoaded', { n: loaded.length })])
        const scopeId = choices.some(([key]) => key === batchScope) ? batchScope : choices[0][0]
        const scope = scopeId === 'matches' ? tools : scopeId === 'loaded' ? loaded : all
        const controls = selecting ? h('div', { className: 'mcpa-batch' },
          lazy ? h('p', { className: 'mcpa-field-hint' }, t('lazyBatchHint')) : null,
          selected.length ? h('div', { className: 'mcpa-row-actions' },
            action(selected, true, 'selectedOn'), action(selected, false, 'selectedOff')) :
            lazy ? h('div', { className: 'mcpa-row-actions' },
              select(t('lazyRange'), scopeId, choices, setBatchScope, pending),
              action(scope, true, 'approvalOnShort'), action(scope, false, 'approvalOffShort')) :
              h('div', { className: 'mcpa-row-actions' },
                tools.length < all.length ? action(tools, true, 'filteredOn') : null,
                tools.length < all.length ? action(tools, false, 'filteredOff') : null,
                action(all, true, 'bulkOn'), action(all, false, 'bulkOff'))) : null
        const toggleBatch = () => {
          setBatchScope('')
          setBatch(selecting ? null : name)
          setChosen([])
          if (!open.includes(name)) setExpanded([...open, name])
        }
        const toggleFold = () => {
          if (searching) setSearchClosed(list => toggleList(list, name))
          else setExpanded(toggleList(open, name))
        }
        return h(ServerCard, { key: name, server, t, busy, callbacks, advanced, state, change,
          canLoad, setMode: enabled => setLoadingMode([name], enabled),
          loader, toggleTool, inheritLoader: () => change('inheritRule', { toolName: loader.name }),
          pinned: pins.includes(name), togglePin, tools, folded, selecting, toggleBatch, toggleFold },
          controls,
          !folded ? tools.slice(0, limit).map(tool => h(ToolRow, {
            chosen: chosenNames.has(tool.name), selectTool: () => setChosen(list => toggleList(list, tool.name)),
            inherit: () => change('inheritRule', { toolName: tool.name }), selecting,
            key: tool.name, tool, t, busy, locked, advanced, lazy, serverLabel: serverLabelOf(server),
            onToggle: toggleTool, onSaveNote: saveNote, onClearPolicy: clearPolicy,
          })) : null,
          !folded && tools.length > limit ? h('div', { className: 'mcpa-more' },
            button(tools.length - limit <= 50 ? t('remaining', { n: tools.length - limit }) : t('moreRows'),
              () => setLimits(old => ({ ...old, [name]: limit + 50 })))) : null)
      }

      let body = null
      if (loading && !state) {
        body = h('div', { className: 'mcpa-center', role: 'status' }, t('loading'))
      } else if (loadError && !state) {
        body = h('div', { className: 'mcpa-info' },
          h('p', { role: 'alert' }, t('loadFailed', { message: loadError })),
          h('div', { className: 'mcpa-row-actions' },
            h('button', { type: 'button', className: 'mcpa-btn', onClick: () => refresh(false) }, t('retry')),
          ),
        )
      } else if (state) {
        const warnings = []
        if (loadError) warnings.push(h('div', { role: 'alert' }, t('loadFailed', { message: loadError })))
        if (state.backupFailed) warnings.push(h('div', { className: 'mcpa-notice mcpa-notice--warn', role: 'alert' }, t('backupFailed')))
        if (state.storeLoadError) warnings.push(h('div', { className: 'mcpa-notice mcpa-notice--warn', role: 'alert' },
          h('span', { className: 'mcpa-notice-text' }, t('configWarning')),
          state.canRestore ? h('button', {
            type: 'button', className: 'mcpa-btn', disabled: busy.restore,
            onClick: async () => {
              if (!window.confirm(t('restoreConfirm'))) return
              try {
                await withBusy('restore', () => runAction('restorePolicies', {}))
                notify('ok', t('restored'))
                await refresh(true)
              } catch (failure) { fail(failure) }
            },
          }, t('restorePolicies')) : h('span', null, t('repairHint')),
        ))
        if (state.memoryOnly) warnings.push(h('div', { className: 'mcpa-notice mcpa-notice--warn', role: 'status' }, h('span', { className: 'mcpa-notice-text' }, t('memoryOnlyWarning'))))
        if (state.hasManager === false) {
          warnings.push(h('div', { className: 'mcpa-notice mcpa-notice--warn', role: 'status' }, h('span', { className: 'mcpa-notice-text' }, `${t('unsupportedTitle')} ${t('unsupportedHint')}`)))
        }

        if (tab === 'history') {
          body = h(HistoryPanel, { t, fail })
        } else if (state.storeLoadError && tab === 'tools') {
          body = h(React.Fragment, null, ...warnings)
        } else {
          body = h(React.Fragment, null,
            ...warnings,
            state.sessionMode === 'never' ? h('div', { className: 'mcpa-mode', role: 'alert' },
              t('mode_never'), button(t('workspaceWrite'), switchSession, Boolean(busy.permission))) :
              state.sessionMode !== 'ask' && !empty ? h('p', { className: 'mcpa-field-hint' }, t('mode_unknown')) : null,
            empty ? h('div', { className: 'mcpa-empty' },
              h('h2', { className: 'mcpa-empty-title' }, t('firstService')),
              h('p', null, t('helpWhat')), add,
              h('details', null, h('summary', null, t('aboutMcp')), t('aboutText'))) :
              cards.length ? h('div', { className: 'mcpa-section' }, cards.map(serviceCard)) :
                h('div', { className: 'mcpa-empty' }, t('toolSearchEmpty', { query: query.trim() }), button(t('searchClear'), resetSearch)),
            state.offlinePolicies && state.offlinePolicies.length > 0 ? h('div', { className: 'mcpa-section' },
              h('div', { className: 'mcpa-section-head' },
                h('h2', { className: 'mcpa-section-title' }, t('offlineTitle', { count: state.offlinePolicies.length })),
              ),
              h('div', { className: 'mcpa-info' }, h('p', null, t('offlineHint'))),
              h('div', { className: 'mcpa-card mcpa-offline' },
                state.offlinePolicies.map(policy => h(OfflinePolicyRow, {
                  key: policy.name, policy, t, busy,
                  onToggle: toggleTool, onClear: clearPolicy,
                })),
              ),
            ) : null,
          )
        }
      }

      const saved = savedServer && state ? state.servers.find(server => server.name === savedServer.name) : null
      const savedLabel = saved ? serverLabelOf(saved) : (savedServer?.label ?? '')
      const savedCount = state && savedServer ? state.tools.filter(tool => !tool.loader && tool.server === savedServer.name).length : 0
      const savedState = saved?.enabled === false ? 'disabled' : saved?.status?.state
      const savedConnected = savedState === 'connected'
      const connecting = ['connecting', 'reconnecting'].includes(savedState)
      const savedBanner = savedServer ? h('div', {
        className: savedConnected ? 'mcpa-banner' : 'mcpa-notice' + (savedState === 'failed' ? ' mcpa-notice--error' : ''),
        role: savedState === 'failed' ? 'alert' : 'status',
      },
        h('span', null, savedConnected
          ? (savedCount > 0
            ? t('serverConnectedBanner', { name: savedLabel, count: savedCount })
            : t('serverConnectedNoTools', { name: savedLabel }))
          : t(connecting ? 'serverSavedConnecting' : 'savedStatus', { name: savedLabel })),
        !savedConnected && !connecting ? h(StatusChip, { server: savedState === 'disabled' ? { status: { state: 'disabled' } } : saved, t }) : null,
        h('div', { className: 'mcpa-row-actions', style: { marginTop: 0 } },
          savedConnected && savedCount > 0 ? h('button', {
            type: 'button', className: 'mcpa-btn mcpa-btn-primary',
            onClick: () => { setTab('tools'); resetSearch(); setQuery(savedLabel); setSavedServer(null) },
          }, t('goSetApproval')) : null,
          h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-ghost', onClick: () => setSavedServer(null) }, t('dismissBanner')),
        ),
      ) : null

      return h('div', { className: 'mcpa-page' },
        h('style', null, CSS),
        h('div', { className: 'mcpa-wrap' },
          header,
          tabs,
          preferences,
          notice ? h('div', { className: `mcpa-notice mcpa-notice--${notice.kind}`, role: notice.kind === 'error' ? 'alert' : 'status' },
            h('span', { className: 'mcpa-notice-text' }, notice.text),
            h('button', { type: 'button', className: 'mcpa-link mcpa-link-muted', onClick: () => setNotice(null), 'aria-label': t('noticeDismiss') }, t('close')),
          ) : null,
          tab === 'history' ? null : savedBanner,
          review !== undefined ? h(ConfirmDialog, {
            title: t(review ? 'importRules' : 'resetRules'), t, busy: busy.rules,
            body: review ? t('replaceBody', { n: Object.keys(review.tools).length, m: Object.keys(review.defaults).length }) : t('resetBody'),
            confirmLabel: t(review ? 'importRules' : 'resetRules'), onCancel: () => setReview(undefined),
            onConfirm: () => change('replaceRules', { rules: review ?? { version: 1, tools: {}, defaults: {} }, confirm: true }),
          }) : null,
          body,
        ),
        editing ? h(ServerForm, {
          key: editing.name ?? (editing.startDirect ? '__add_direct__' : '__add__'),
          canLoad, lazyDefault: editing.lazy ?? lazyDefault,
          t, initialName: editing.name ?? null, advanced, startDirect: editing.startDirect === true,
          existingNames: [
            ...(state?.servers ?? []).map(server => server.name),
            ...(state?.offlinePolicies ?? []).map(policy => splitToolName(policy.name, []).server),
          ],
          onClose: () => setEditing(null),
          onOpenImport: (initialText) => { setEditing(null); setJsonOpen({ initialText }) },
          onOpenUrl: () => { setEditing(null); setUrlOpen(true) },
          onSaved: async (info) => {
            setSavedServer({ name: info.name, label: info.displayName || humanizeName(info.name) })
            await refresh(true)
          },
        }) : null,
        urlOpen ? h(UrlConnectForm, {
          t, advanced, canLoad, lazyDefault,
          onClose: () => setUrlOpen(false),
          onManual: lazy => { setUrlOpen(false); setEditing({ name: null, startDirect: true, lazy }) },
          onConnected: (info) => {
            setSavedServer({ name: info.name, label: info.displayName || humanizeName(info.name) })
            refresh(true)
          },
        }) : null,
        jsonOpen ? h(JsonImportForm, {
          t, advanced, initialText: jsonOpen.initialText,
          onClose: () => setJsonOpen(null),
          onImported: (result) => {
            const added = result.imported?.length ?? 0
            const replaced = result.overwritten?.length ?? 0
            const skipped = result.skipped?.length ?? 0
            notify('ok', result.changed ? t('importResult', { added, overwritten: replaced, skipped }) : t('importAllSkipped'))
            refresh(true)
          },
        }) : null,
      )
    }
