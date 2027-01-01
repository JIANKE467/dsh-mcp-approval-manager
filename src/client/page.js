    /* ---------------------------------------------------------------- page */
    function ManagerPage(props) {
      const t = props.t
      const [state, setState] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [tab, setTab] = useState('tools')
      const [query, setQuery] = useState('')
      const [filter, setFilter] = useState('')
      const [chosen, setChosen] = useState([])
      const [collapsed, setCollapsed] = useState([])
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
      const resetSearch = () => { setQuery(''); setFilter(''); setChosen([]) }
      const [notice, setNotice] = useState(null)
      const [busy, setBusy] = useState({})
      const [editing, setEditing] = useState(null)
      const [jsonOpen, setJsonOpen] = useState(null)
      const [urlOpen, setUrlOpen] = useState(false)
      const [advanced, setAdvancedState] = useState(readAdvancedPreference)
      const [savedServer, setSavedServer] = useState(null)
      const didInitTab = useRef(false)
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
          const data = await readState(silent ? tracker.revision : '')
          if (id !== tracker.sequence) return
          // Slow down idle polling. Active connections and manual refresh reset the delay.
          tracker.skips = data.unchanged && !tracker.active ? Math.min((tracker.previous ?? 0) + 1, 3) : 0
          tracker.previous = tracker.skips
          if (!data.unchanged) {
            tracker.active = data.servers?.some(server => ['connecting','starting','retrying'].includes(server.status?.state) ||
              ['starting','waiting-browser','exchanging','committing'].includes(server.authorization?.phase))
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

      useEffect(() => {
        if (!state || didInitTab.current) return
        didInitTab.current = true
        if (state.servers.length === 0) setTab('servers')
      }, [state])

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

      const bulkSet = useCallback(async (serverName, tools, enabled) => {
        try {
          await withBusy(`group:${serverName}`, async () => {
            const data = await runAction('setApprovals', { toolNames: tools.map(tool => tool.name), enabled })
            notify('ok', t(enabled ? 'bulkApprovalOn' : 'bulkApprovalOff', { count: data.count }))
            await refresh(true)
          })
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
        viewTools: (server) => {
          setTab('tools')
          resetSearch(); setQuery(serverLabelOf(server))
        },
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

      const serverByName = useMemo(() => {
        const map = new Map()
        for (const server of state?.servers ?? []) map.set(server.name, server)
        return map
      }, [state])

      const chosenNames = new Set(chosen)
      const selected = chosen.length ? groups.flatMap(([, tools]) => tools.filter(tool => chosenNames.has(tool.name))) : []
      const ordered = [...(state?.servers ?? [])].sort((a,b) => {
        const diff = Number(pins.includes(b.name)) - Number(pins.includes(a.name))
        if (diff) return diff
        if (order === 'nameOrder') return serverLabelOf(a).localeCompare(serverLabelOf(b))
        if (order === 'statusOrder') return Number(b.status?.state === 'connected') - Number(a.status?.state === 'connected')
        return 0
      })
      const header = h('div', { className: 'mcpa-head' },
        h('div', null,
          h('h1', { className: 'mcpa-title' }, t('title')),
          h('p', { className: 'mcpa-sub' }, t('subtitle')),
        ),
        h('div', { className: 'mcpa-head-actions' },
          h('span', { className: 'mcpa-advanced-toggle' },
            h('span', null, t('showAdvanced')),
            h(Switch, { checked: advanced, onChange: setAdvanced, label: t('showAdvancedAria') }),
          ),
          h('button', { type: 'button', className: 'mcpa-btn', onClick: () => refresh(false), disabled: loading }, t('refresh')),
        ),
      )

      const tabs = h('div', { className: 'mcpa-tabs', role: 'tablist', 'aria-label': t('title') },
        h('button', {
          type: 'button', role: 'tab', className: 'mcpa-tab',
          'aria-selected': tab === 'tools' ? 'true' : 'false',
          onClick: () => setTab('tools'),
        }, t('tabTools'), state ? h('span', { className: 'mcpa-tab-count' }, String(state.tools.length)) : null),
        h('button', {
          type: 'button', role: 'tab', className: 'mcpa-tab',
          'aria-selected': tab === 'servers' ? 'true' : 'false',
          onClick: () => setTab('servers'),
        }, t('tabServers'), state ? h('span', { className: 'mcpa-tab-count' }, String(state.servers.length)) : null),
        h('button', { type: 'button', role: 'tab', className: 'mcpa-tab',
          'aria-selected': String(tab === 'history'), onClick: () => setTab('history') }, t('history')),
      )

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
        } else if (tab === 'tools') {
          const enabledCount = state.tools.filter(tool => tool.approval).length
          body = h(React.Fragment, null,
            ...warnings,
            h('p', { className: 'mcpa-page-hint' }, t('toolsPageHint')),
            h('p', { className: state.sessionMode === 'ask' ? 'mcpa-field-hint' : 'mcpa-warn-short' }, t('mode_' + (state.sessionMode || 'unknown'))),
            policyPanel(t, state, change, fail, Boolean(busy.rules)),
            h('div', { className: 'mcpa-row-actions' },
              select(t('filter'), filter, [['', t('all')], ['true',t('approvalOnShort')], ['false',t('approvalOffShort')]],
                value => { setChosen([]); setFilter(value) }),
              selected.length ? [true, false].map(enabled => button(t(enabled ? 'selectedOn' : 'selectedOff', { n: selected.length }),
                () => change('setApprovals', { enabled, toolNames: selected.map(t => t.name) }), Boolean(busy.rules))) : null,
              h('span', { className: 'mcpa-field-hint' }, t('riskHint'))),
            h('div', { className: 'mcpa-search' },
              h('input', {
                type: 'search', className: 'mcpa-input mcpa-search-input', value: query,
                placeholder: t('searchPlaceholder'), 'aria-label': t('searchPlaceholder'),
                onChange: event => { setQuery(event.target.value); setChosen([]) },
              }),
              query.length > 0 ? h('button', { type: 'button', className: 'mcpa-btn', onClick: resetSearch }, t('searchClear')) : null,
              h('span', { className: 'mcpa-side-label' }, t('toolsSummary', { tools: state.tools.length, enabled: enabledCount })),
            ),
            state.tools.length === 0
              ? h('div', { className: 'mcpa-section' }, h('div', { className: 'mcpa-card' },
                  h('div', { className: 'mcpa-empty' },
                    h('div', { className: 'mcpa-empty-title' }, t('noTools')),
                    h('div', null, emptyReason(state, t)),
                    h('div', { className: 'mcpa-row-actions' },
                      h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', onClick: () => setTab('servers') }, t('tabServers')),
                    ),
                  ),
                ))
              : (groups.length === 0
                ? h('div', { className: 'mcpa-section' }, h('div', { className: 'mcpa-card' }, h('div', { className: 'mcpa-empty' },
                    h('div', { className: 'mcpa-empty-title' }, t('toolSearchEmpty', { query: query.trim() })),
                    h('button', { type: 'button', className: 'mcpa-link', onClick: resetSearch }, t('searchClear')),
                  )))
                : h('div', { className: 'mcpa-section' }, groups.map(([serverName, tools]) => {
                    const server = serverByName.get(serverName)
                    const all = allByServer.get(serverName) ?? tools
                    const limit = limits[serverName] ?? 50
                    const folded = collapsed.includes(serverName)
                    const locked = Boolean(state.storeLoadError || busy.rules || busy[`group:${serverName}`])
                    const pending = locked || all.some(tool => busy[`tool:${tool.name}`])
                    const bulkButton = (scope, enabled, key) => h('button', {
                      type: 'button', className: 'mcpa-btn',
                      disabled: pending || scope.every(tool => Boolean(tool.approval) === enabled),
                      onClick: () => bulkSet(serverName, scope, enabled),
                    }, t(key, { count: scope.length }))
                    const groupEnabled = tools.filter(tool => tool.approval).length
                    const groupLabel = server ? serverLabelOf(server) : (serverLabels.get(serverName) || humanizeName(serverName))
                    return h('div', { className: 'mcpa-card', key: serverName },
                      h('div', { className: 'mcpa-group-head' },
                        h('span', { className: 'mcpa-group-name' }, groupLabel),
                        button(t(folded ? 'expand' : 'collapse'), () => setCollapsed(toggleList(collapsed, serverName))),
                        server ? defaultPicker(t, state, serverName, change, locked) : null,
                        server ? h(StatusChip, { server, t }) : h('span', { className: 'mcpa-chip mcpa-chip--idle' }, t('statusUnknown')),
                        advanced ? h('code', { className: 'mcpa-mono' }, serverName) : null,
                        h('span', { className: 'mcpa-group-meta' }, t('groupMeta', { tools: tools.length, enabled: groupEnabled })),
                      ),
                      advanced ? h('div', { className: 'mcpa-row-actions', style: { marginTop: '0', marginBottom: '6px' } },
                        tools.length < all.length ? bulkButton(tools, true, 'filteredOn') : null,
                        tools.length < all.length ? bulkButton(tools, false, 'filteredOff') : null,
                        bulkButton(all, true, 'bulkOn'),
                        bulkButton(all, false, 'bulkOff'),
                      ) : null,
                      !folded && tools.slice(0, limit).map(tool => h(ToolRow, {
                        chosen: chosenNames.has(tool.name), selectTool: () => setChosen(list => toggleList(list, tool.name)),
                        inherit: () => change('inheritRule', { toolName: tool.name }),
                        key: tool.name, tool, t, busy, locked, advanced, serverLabel: groupLabel,
                        onToggle: toggleTool, onSaveNote: saveNote, onClearPolicy: clearPolicy,
                      })),
                      !folded && tools.length > limit ? button(t('moreRows'), () => setLimits(old => ({ ...old, [serverName]: limit + 50 }))) : null,
                    )
                  }))),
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
        } else {
          body = h(React.Fragment, null,
            ...warnings,
            h('p', { className: 'mcpa-page-hint' }, state.servers.length ? t('serversPageHint') : t('onboarding')),
            state.servers.length > 1 ? select(t('sortBy'), order, ['defaultOrder','nameOrder','statusOrder'].map(k => [k, t(k)]),
              value => { setOrder(value); persist('order',value) }) : null,
            h('div', { className: 'mcpa-section' },
              h('div', { className: 'mcpa-section-head' },
                h('h2', { className: 'mcpa-section-title' }, t('serversSummary', { count: state.servers.length })),
                h('div', { className: 'mcpa-head-actions' },
                  h('button', { type: 'button', className: 'mcpa-btn', onClick: () => setJsonOpen({ initialText: '' }) }, t('importJson')),
                  h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', onClick: () => setEditing({ name: null }) }, `+ ${t('addServer')}`),
                ),
              ),
              state.servers.length === 0
                ? h('div', { className: 'mcpa-card' }, h('div', { className: 'mcpa-empty' },
                    h('div', { className: 'mcpa-empty-title' }, t('noServers')),
                    h('div', null, t('noServersHint')),
                    h('div', { className: 'mcpa-row-actions', style: { justifyContent: 'center' } },
                      h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', onClick: () => setEditing({ name: null }) }, t('addServer')),
                      h('button', { type: 'button', className: 'mcpa-btn', onClick: () => setJsonOpen({ initialText: '' }) }, t('importJson')),
                    ),
                  ))
                : ordered.map(server => h(ServerCard, {
                    state, change, pinned: pins.includes(server.name), togglePin,
                    key: server.name, server, t, busy, callbacks, advanced,
                  })),
            ),
          )
        }
      }

      const connectedCount = state ? state.servers.filter(server => server.status?.state === 'connected').length : 0
      const failedCount = state ? state.servers.filter(server => server.status?.state === 'failed').length : 0
      const approvalCount = state ? state.tools.filter(tool => tool.approval).length : 0
      const overview = state && !state.storeLoadError ? h('div', { className: 'mcpa-overview' },
        h('span', { className: 'mcpa-overview-main' }, t('overviewSummary', { servers: connectedCount, tools: approvalCount })),
        failedCount > 0 ? h('button', {
          type: 'button', className: 'mcpa-link mcpa-link-danger',
          onClick: () => setTab('servers'),
        }, `${t('overviewFailed', { count: failedCount })} · ${t('overviewViewFailed')}`) : null,
      ) : null
      const help = h('details', { className: 'mcpa-help' },
        h('summary', null, t('helpTitle')),
        h('div', { className: 'mcpa-help-body' },
          h('p', null, t('helpWhat')),
          h('p', null, t('toolsInfo')),
          h('p', null, t('toolsInfoTwo')),
          h('p', { className: 'mcpa-info-warning' }, t('toolsInfoAccessMode')),
          h('p', null, t('helpAdvanced')),
          h('p', null, t('serversInfo')),
        ),
      )
      const saved = savedServer && state ? state.servers.find(server => server.name === savedServer.name) : null
      const savedLabel = saved ? serverLabelOf(saved) : (savedServer?.label ?? '')
      const savedCount = state && savedServer ? state.tools.filter(tool => tool.server === savedServer.name).length : 0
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
          overview,
          help,
          notice ? h('div', { className: `mcpa-notice mcpa-notice--${notice.kind}`, role: notice.kind === 'error' ? 'alert' : 'status' },
            h('span', { className: 'mcpa-notice-text' }, notice.text),
            h('button', { type: 'button', className: 'mcpa-link mcpa-link-muted', onClick: () => setNotice(null), 'aria-label': t('noticeDismiss') }, '×'),
          ) : null,
          tab === 'history' ? null : savedBanner,
          review !== undefined ? h(ConfirmDialog, {
            title: t(review ? 'importRules' : 'resetRules'), t, busy: busy.rules,
            body: review ? t('replaceBody', { n: Object.keys(review.tools).length, m: Object.keys(review.defaults).length }) : t('resetBody'),
            confirmLabel: t(review ? 'importRules' : 'resetRules'), onCancel: () => setReview(undefined),
            onConfirm: () => change('replaceRules', { rules: review ?? { version: 1, tools: {}, defaults: {} }, confirm: true }),
          }) : null,
          body,
          h('div', { className: 'mcpa-footer' }, t('footer')),
        ),
        editing ? h(ServerForm, {
          key: editing.name ?? (editing.startDirect ? '__add_direct__' : '__add__'),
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
          t, advanced,
          onClose: () => setUrlOpen(false),
          onManual: () => { setUrlOpen(false); setEditing({ name: null, startDirect: true }) },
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
