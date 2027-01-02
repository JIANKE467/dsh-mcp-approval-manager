    function authorizationPhase(attempt, t) {
      if (!attempt || typeof attempt !== 'object') return ''
      switch (attempt.phase) {
        case 'starting': return t('authStarting')
        case 'waiting-browser': return t('authWaitingBrowser')
        case 'exchanging': return t('authExchanging')
        case 'committing': return t('authCommitting')
        case 'authorized': return t('authAuthorized')
        case 'cancelled': return t('authCancelled')
        case 'failed': return t('authFailed')
        default: return String(attempt.phase ?? '')
      }
    }

    // Use the same HTTPS / local HTTP boundary as the DSH OAuth client.
    function loginUrl(attempt) {
      if (attempt?.phase !== 'waiting-browser' || !attempt.authorizationUrl) return ''
      try {
        const url = new URL(attempt.authorizationUrl)
        if (url.username || url.password) return ''
        if (url.protocol === 'https:' || (url.protocol === 'http:' &&
          ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) return url.href
      } catch { /* incomplete attempt */ }
      return ''
    }

    function openLogin(url) {
      try { window.open(url, '_blank', 'noopener,noreferrer') }
      catch { /* Browser blocked the popup. The manual actions remain available. */ }
    }

    function loginActions(url, t, copied, setCopied) {
      return h('div', { className: 'mcpa-row-actions' },
        h('button', {
          type: 'button', className: 'mcpa-btn', onClick: () => openLogin(url),
        }, t('authOpen')),
        h('button', {
          type: 'button', className: 'mcpa-link',
          onClick: async () => {
            if (await copyText(url)) {
              setCopied('link')
              setTimeout(() => setCopied(''), 1500)
            }
          },
        }, copied === 'link' ? t('linkCopied') : t('copyLink')),
      )
    }

    function ServerCard({ canLoad, setMode, loader, toggleTool, inheritLoader, server, t, busy, callbacks, advanced, state, change, pinned, togglePin, tools, folded, selecting, toggleBatch, toggleFold, children }) {
      const [deleteOpen, setDeleteOpen] = useState(false)
      const [probeResult, setProbeResult] = useState(null)
      const probeSequence = useRef(0)
      const requestedLogin = useRef(null)
      const [copied, setCopied] = useState('')
      const [linkOpen, setLinkOpen] = useState(false)
      const label = serverLabelOf(server) || server.name
      const attempt = server.authorization
      const activeAttempt = attempt && ['starting', 'waiting-browser', 'exchanging', 'committing'].includes(attempt.phase)
      const oauthConfigured = Boolean(server.oauth) || Boolean(attempt)
      const status = server.status && typeof server.status === 'object' ? server.status : {}
      const authUrl = loginUrl(attempt)
      const hasGrant = server.oauth?.hasGrant ?? (attempt?.phase === 'authorized' ||
        (oauthConfigured && status.state === 'connected'))
      const grantLabel = hasGrant
        ? t(status.state === 'connected' || attempt?.phase === 'authorized' ? 'authAuthorized' : 'authSaved')
        : ''
      useEffect(() => {
        // Opening a card or polling someone else's login must never trigger navigation.
        const id = requestedLogin.current
        if (!id) return
        if (attempt?.id !== id || !activeAttempt) { requestedLogin.current = null; return }
        if (authUrl) {
          requestedLogin.current = null
          openLogin(authUrl)
        }
      }, [attempt?.id, attempt?.phase, authUrl])

      const errorText = typeof status.lastError === 'string' && status.lastError.length > 0 ? status.lastError : ''
      const cleanupError = typeof status.result?.cleanupError === 'string' ? status.result.cleanupError : ''
      const busyKey = key => Boolean(busy[`server:${server.name}:${key}`])
      const anyBusy = Boolean(busy.loadingMode) || ['restart', 'probe', 'toggle', 'delete', 'auth'].some(key => busyKey(key))
      const failed = status.state === 'failed'
      const [more, setMore] = useState(false)
      const transportLabel = server.transport === 'streamable-http' ? t('fieldHttp') : (server.transport === 'stdio' ? t('fieldStdio') : '')
      const copyDiagnostics = async () => {
        const text = JSON.stringify({
          name: server.name, displayName: server.displayName || undefined, transport: server.transport,
          endpoint: server.endpoint, state: status.state, lastError: errorText || undefined,
          cleanupError: cleanupError || undefined, toolLoading: server.toolLoading,
        }, null, 2)
        if (await copyText(text)) { setCopied('diagnostics'); setTimeout(() => setCopied(''), 1500) }
      }

      // A probe describes one connection generation, not the live connection state.
      const probeKey = JSON.stringify([server.name, server.enabled, server.endpoint, status.state,
        status.connectedAt, status.attempt, errorText, attempt?.id, attempt?.phase, server.oauth?.hasGrant])
      const probeMessage = probeResult?.key === probeKey ? probeResult.outcome : null
      const clearProbe = () => { ++probeSequence.current; setProbeResult(null) }
      useEffect(clearProbe, [probeKey])
      const probe = async () => {
        clearProbe()
        const sequence = probeSequence.current
        const outcome = await callbacks.probe(server)
        if (outcome && sequence === probeSequence.current) setProbeResult({ key: probeKey, outcome })
      }

      const restart = () => { clearProbe(); return callbacks.restart(server) }
      const probeButton = (primary) => h('button', {
        type: 'button', className: `mcpa-btn${primary ? ' mcpa-btn-primary' : ''}`,
        disabled: anyBusy, onClick: probe,
      }, busyKey('probe') ? t('probeRunning') : t('serverProbe'))
      const restartButton = (primary) => h('button', {
        type: 'button', className: `mcpa-btn${primary ? ' mcpa-btn-primary' : ''}`,
        disabled: anyBusy, onClick: restart,
      }, busyKey('restart') ? t('restartRunning') : (failed ? t('tryAgain') : t('serverRestart')))
      const editButton = (label = t('editServer')) => server.editable !== false ? h('button', {
        type: 'button', className: 'mcpa-btn', disabled: anyBusy, onClick: () => callbacks.edit(server),
      }, label) : null
      const disableButton = (primary) => server.editable !== false ? h('button', {
        type: 'button', className: `mcpa-btn${primary ? ' mcpa-btn-primary' : ''}`, disabled: anyBusy,
        onClick: () => { clearProbe(); return callbacks.toggleServer(server) },
      }, busyKey('toggle') ? t('saving') : (server.enabled === false ? t('serverEnable') : t('serverDisable'))) : null
      const deleteButton = () => server.editable !== false ? h('button', {
        type: 'button', className: 'mcpa-btn mcpa-btn-danger', disabled: anyBusy, onClick: () => setDeleteOpen(true),
      }, t('serverDelete')) : null

      const authBlock = oauthConfigured ? h('div', { className: 'mcpa-auth' },
        h('div', { className: 'mcpa-auth-head' },
          h('span', null, t('authTitle')),
          grantLabel ? h('span', { className: 'mcpa-badge' }, grantLabel) : null,
          attempt && attempt.phase !== 'authorized'
            ? h('span', { className: 'mcpa-badge' }, authorizationPhase(attempt, t)) : null,
        ),
        attempt?.lastError ? h('div', { className: 'mcpa-inline-error' }, attempt.lastError) : null,
        authUrl ? h('div', { className: 'mcpa-auth-url' },
          loginActions(authUrl, t, copied, setCopied),
          h('details', { className: 'mcpa-tool-details', open: linkOpen || advanced ? true : undefined, onToggle: event => setLinkOpen(event.currentTarget.open) },
            h('summary', { className: 'mcpa-details-summary' }, t('authLinkHelp')),
            h('code', { className: 'mcpa-mono' }, authUrl),
          ),
        ) : null,
        h('div', { className: 'mcpa-server-actions' },
          activeAttempt
            ? h('button', {
                type: 'button', className: 'mcpa-btn', disabled: busyKey('auth'),
                onClick: () => {
                  requestedLogin.current = null
                  return callbacks.cancelAuthorization(server, attempt)
                },
              }, t('authCancel'))
            : h('button', {
                type: 'button', className: 'mcpa-btn', disabled: busyKey('auth'),
                onClick: () => {
                  clearProbe()
                  return callbacks.startAuthorization(server, id => { requestedLogin.current = id })
                },
              }, t(hasGrant ? 'authAgain' : 'authStart')),
          !activeAttempt && (hasGrant || (server.oauth && server.oauth.hasGrant === undefined))
            ? h('button', {
                type: 'button', className: 'mcpa-btn mcpa-btn-danger', disabled: busyKey('auth'),
                onClick: () => { clearProbe(); return callbacks.signOut(server) },
              }, t('authSignOut'))
            : null,
        ),
      ) : null

      const lazy = server.toolLoading === 'on-demand'
      const loadingDisabled = Boolean(anyBusy || activeAttempt)
      const catalogHint = server.catalog?.partial ? 'lazyPartial' :
        server.catalog?.source === 'missing' ? 'lazyMissing' : server.catalog?.source === 'probe' ? 'lazyProbe' : ''
      const count = tools.filter(tool => tool.approval).length
      const promptLogin = activeAttempt || !hasGrant || attempt?.lastError || failed
      return h('div', { className: 'mcpa-card mcpa-server' },
        h('div', { className: 'mcpa-server-head' },
          h('span', { className: 'mcpa-server-name' }, label),
          h(StatusChip, { server, t }),
          server.toolLoading === 'on-demand' ? h('span', { className: 'mcpa-badge' }, t('onDemandBadge')) : null,
          server.editable === false ? h('span', { className: 'mcpa-badge' }, t('serverReadonly')) : null,
          tools.length ? h('span', { className: 'mcpa-group-meta', title: lazy ? t('lazyScope') : undefined }, lazy ?
            t('lazyCount', { n: tools.length, loaded: tools.filter(tool => !tool.deferred).length, ask: count }) : count ?
            t('groupMeta', { tools: tools.length, enabled: count }) : t('directAll', { n: tools.length })) : null,
          h('div', { className: 'mcpa-head-actions' },
            failed ? restartButton(true) : null,
            server.enabled === false ? disableButton(true) : null,
            tools.length || selecting ? button(t(selecting ? 'doneBatch' : 'batch'), toggleBatch, Boolean(busy.rules)) : null,
            h('button', { type: 'button', className: 'mcpa-btn', 'aria-expanded': more, onClick: () => setMore(!more) }, t('moreActions')),
            tools.length && !selecting ? h('button', { type: 'button', className: 'mcpa-btn',
              'aria-expanded': !folded, onClick: toggleFold }, t(folded ? 'expand' : 'collapse')) : null)),
        more ? h('div', { className: 'mcpa-ops' },
          server.editable && canLoad ? h(LoadingOption, { t, server, checked: lazy, onChange: setMode, disabled: loadingDisabled }) :
            server.editable && state.canLoadOnDemand === false ? h('p', { className: 'mcpa-field-hint' }, t('lazyUnavailable')) : null,
          loader ? h('div', { className: 'mcpa-loading-option' },
            h('div', null, t('lazyLoader'),
              h('p', { className: 'mcpa-field-hint' }, t('lazyLoaderHint')),
              loader.source === 'tool' ? button(t('inherit'), inheritLoader, Boolean(busy.rules || busy['tool:' + loader.name])) : null),
            h(Switch, { label: t('lazyLoader'), checked: loader.approval,
              disabled: Boolean(loadingDisabled || busy.rules || busy['tool:' + loader.name]),
              onChange: enabled => toggleTool(loader, enabled) })) : null,
          lazy ? h('p', { className: 'mcpa-field-hint' }, t('lazyScope')) : null,
          h('div', { className: 'mcpa-row-actions' },
            defaultPicker(t, state, server.name, change, Boolean(busy.rules)),
            button(t(pinned ? 'unpin' : 'pin'), () => togglePin(server.name)),
            editButton(), server.editable !== false ? probeButton(false) : null,
            !failed && server.enabled !== false && server.configured !== false && !server.unmanaged ? restartButton(false) : null,
            server.enabled !== false ? disableButton(false) : null, deleteButton()),
          !promptLogin ? authBlock : null) : null,
        promptLogin ? authBlock : null,
        catalogHint ? h('p', { className: 'mcpa-field-hint' }, t(catalogHint)) : null,
        !catalogHint && !tools.length && !failed && (!oauthConfigured || !promptLogin) && server.enabled !== false ?
          h('p', { className: 'mcpa-field-hint' }, emptyReason({ servers: [server] }, t)) : null,
        failed ? h('div', { className: 'mcpa-error-block' },
          h('div', null, diagnosis(errorText, t)),
          advanced ? h('div', null, errorText) : null,
          advanced && cleanupError ? h('div', null, t('probeCleanupFailed', { message: cleanupError })) : null,
          h('div', { className: 'mcpa-row-actions', style: { justifyContent: 'flex-start' } },
            h('button', { type: 'button', className: 'mcpa-link', onClick: copyDiagnostics }, copied === 'diagnostics' ? t('diagnosticsCopied') : t('copyDiagnostics')),
          ),
          h('details', { open: advanced ? true : undefined, className: 'mcpa-tool-details' },
            h('summary', { className: 'mcpa-details-summary' }, t('errorDetails')),
            h('pre', { className: 'mcpa-mono' }, [
              advanced ? `${t('rawServerName')}: ${server.name}` : null,
              advanced && transportLabel ? `${t('fieldTransport')}: ${transportLabel}` : null,
              advanced && status.state ? `state: ${status.state}` : null,
              errorText ? `${t('lastError', { message: errorText })}` : null,
              cleanupError ? `${t('probeCleanupFailed', { message: cleanupError })}` : null,
            ].filter(Boolean).join('\n')),
          ),
        ) : null,
        advanced ? h('div', { className: 'mcpa-server-meta' },
          h('span', { className: 'mcpa-mono' }, t('rawServerName') + ': ' + server.name),
          transportLabel ? h('span', null, t('fieldTransport') + ': ' + transportLabel) : null,
          server.endpoint ? h('span', { className: 'mcpa-mono', title: server.endpoint }, t('rawEndpoint') + ': ' + server.endpoint) : null,
          server.editable !== false && server.enabled === false ? h('span', null, t('serverDisabled')) : null,
          server.toolLoading === 'on-demand' ? h('span', null, 'toolLoading: on-demand') : null,
          errorText ? h('span', { className: 'mcpa-error-text' }, t('lastError', { message: errorText })) : null,
          cleanupError ? h('span', { className: 'mcpa-error-text' }, t('probeCleanupFailed', { message: cleanupError })) : null,
        ) : null,
        probeMessage ? h('div', { className: `mcpa-notice mcpa-notice--${probeMessage.ok ? 'ok' : 'error'}`, role: 'status' },
          h('div', { className: 'mcpa-notice-text' },
            h('div', null, t('lastProbe') + ' · ' + probeMessage.text),
            probeMessage.detail ? h('details', { className: 'mcpa-tool-details', open: advanced ? true : undefined },
              h('summary', { className: 'mcpa-details-summary' }, t('probeDetails')),
              h('pre', { className: 'mcpa-mono', style: { whiteSpace: 'pre-wrap', margin: '6px 0 0' } }, probeMessage.detail),
            ) : null,
          ),
          h('button', { type: 'button', className: 'mcpa-link mcpa-link-muted', onClick: clearProbe }, t('noticeDismiss')),
        ) : null,
        children,
        deleteOpen ? h(ConfirmDialog, {
          title: t('serverDeleteTitle', { name: label }),
          body: t('serverDeleteBody'),
          confirmLabel: t('serverDeleteButton'),
          busy: busyKey('delete'),
          onCancel: () => setDeleteOpen(false),
          t,
          onConfirm: async () => {
            await callbacks.remove(server)
            setDeleteOpen(false)
          },
        }) : null,
      )
    }
