    function UrlConnectForm({ t, onClose, onConnected, onManual, advanced, canLoad, lazyDefault }) {
      const [lazy, setLazy] = useState(Boolean(lazyDefault))
      const [urlText, setUrlText] = useState('')
      const [phase, setPhase] = useState('input')
      const [result, setResult] = useState(null)
      const [error, setError] = useState('')
      const [method, setMethod] = useState('oauth')
      const [token, setToken] = useState('')
      const [headerName, setHeaderName] = useState('Authorization')
      const [prefix, setPrefix] = useState('Bearer')
      const [username, setUsername] = useState('')
      const [password, setPassword] = useState('')
      const [displayName, setDisplayName] = useState('')
      const [saved, setSaved] = useState(null)
      const activeLogin = useRef(null)
      const [oauthUrl, setOauthUrl] = useState('')
      const [copied, setCopied] = useState('')
      const [oauthMessage, setOauthMessage] = useState('')
      const alive = useRef(true)

      useEffect(() => {
        alive.current = true
        return () => {
          alive.current = false
          const pending = activeLogin.current
          activeLogin.current = null
          if (pending) runAction('cancelAuthorization', pending).catch(() => {})
        }
      }, [])

      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape' && phase !== 'checking' && phase !== 'saving') {
            event.stopPropagation(); closeForm()
          }
        }
        document.addEventListener('keydown', onKey, true)
        return () => document.removeEventListener('keydown', onKey, true)
      }, [phase, onClose])

      const reset = () => {
        setResult(null); setError(''); setSaved(null); setOauthMessage(''); setPhase('input')
        setToken(''); setUsername(''); setPassword(''); setHeaderName('Authorization'); setPrefix('Bearer')
      }

      const check = async () => {
        setError(''); setResult(null); setSaved(null); setPhase('checking')
        try {
          const data = await runAction('probeUrl', { url: urlText })
          if (!alive.current) return
          setResult(data)
          setDisplayName(data.existing?.displayName || data.suggestedName || '')
          const cls = data.classification
          setMethod(cls === 'bearer' ? 'token' : cls === 'basic' ? 'basic' : 'oauth')
          setPhase('result')
        } catch (failure) {
          if (!alive.current) return
          setError(messageOf(failure)); setPhase('input')
        }
      }

      const succeed = (added) => {
        if (!alive.current) return
        onConnected({ name: added.name, displayName: added.displayName })
        onClose()
      }

      const connectNone = async () => {
        setError(''); setPhase('saving')
        try {
          const added = await runAction('addUrlServer', {
            toolLoading: canLoad && lazy ? 'on-demand' : undefined,
            url: result.url, displayName: displayName.trim(), auth: { kind: 'none' },
            useExisting: Boolean(saved || result.existing),
          })
          succeed(added)
        } catch (failure) {
          if (!alive.current) return
          setError(messageOf(failure)); setPhase('result')
        }
      }

      const connectToken = async () => {
        if (!token.trim()) { setError(t('urlTokenPlaceholder')); return }
        setError(''); setPhase('saving')
        try {
          const added = await runAction('addUrlServer', {
            toolLoading: canLoad && lazy ? 'on-demand' : undefined,
            url: result.url, displayName: displayName.trim(),
            auth: { kind: 'bearer', token, headerName: headerName.trim(), prefix: prefix.trim() },
            useExisting: Boolean(saved || result.existing),
          })
          succeed(added)
        } catch (failure) {
          if (!alive.current) return
          setError(messageOf(failure)); setPhase('result')
        }
      }

      const connectBasic = async () => {
        if (!username) { setError(t('urlUsername')); return }
        if (!password) { setError(t('urlPassword')); return }
        setError(''); setPhase('saving')
        try {
          const added = await runAction('addUrlServer', {
            toolLoading: canLoad && lazy ? 'on-demand' : undefined,
            url: result.url, displayName: displayName.trim(),
            auth: { kind: 'basic', username, password },
            useExisting: Boolean(saved || result.existing),
          })
          succeed(added)
        } catch (failure) {
          if (!alive.current) return
          setError(messageOf(failure)); setPhase('result')
        }
      }

      const cancelOAuth = async (close = false, message = t('urlOAuthCancelled')) => {
        const pending = activeLogin.current
        if (!pending) return
        activeLogin.current = null
        setOauthUrl('')
        setPhase('saving')
        try {
          await runAction('cancelAuthorization', pending)
        } catch (failure) {
          if (!alive.current) return
          setError(messageOf(failure))
          setOauthMessage('')
          setPhase('result')
          return
        }
        if (!alive.current) return
        if (close) { onClose(); return }
        setOauthMessage(message)
        setPhase('result')
      }

      const closeForm = () => {
        if (activeLogin.current) return cancelOAuth(true)
        if (phase !== 'saving' && phase !== 'checking') onClose()
      }

      const pollOAuth = async (target, pending) => {
        let opened = false
        const deadline = Date.now() + 600000
        const current = () => alive.current && activeLogin.current === pending
        while (current() && Date.now() < deadline) {
          await new Promise(resolve => setTimeout(resolve, 1500))
          if (!current()) return
          if (Date.now() >= deadline) break
          let data
          try { data = await readState('', pending.name) } catch { continue }
          if (!current()) return
          if (Date.now() >= deadline) break
          const server = data.servers.find(item => item.name === pending.name)
          const auth = server?.authorization
          const url = auth?.id === pending.id ? loginUrl(auth) : ''
          setOauthUrl(url)
          if (auth?.id !== pending.id) {
            activeLogin.current = null
            setOauthMessage(t('oauthChanged'))
            setSaved(null)
            setPhase('result')
            return
          }
          if (url && !opened) {
            opened = true
            openLogin(url)
          }
          if (auth.phase === 'authorized') {
            activeLogin.current = null
            setPhase('saving')
            try {
              if (!server.enabled) await runAction('setServerEnabled', {
                name: target.name, enabled: true, authorizationId: pending.id,
              })
            } catch {
              if (!alive.current) return
              setOauthMessage(t('oauthIncomplete'))
              setPhase('result')
              return
            }
            succeed(target)
            return
          }
          if (auth.phase === 'failed' || auth.phase === 'cancelled') {
            activeLogin.current = null
            setOauthMessage(auth.phase === 'failed'
              ? t('urlOAuthFailed', { message: auth.lastError || '' })
              : t('urlOAuthCancelled'))
            setPhase('result')
            return
          }
        }
        if (current()) await cancelOAuth(false, t('urlOAuthTimeout'))
      }

      const startOAuth = async () => {
        setError(''); setOauthMessage(''); setPhase('saving')
        try {
          let target = saved
          if (!target) {
            target = await runAction('addUrlServer', {
              toolLoading: canLoad && lazy ? 'on-demand' : undefined,
              url: result.url, displayName: displayName.trim(), auth: { kind: 'oauth' },
              useExisting: Boolean(result.existing),
            })
            if (!alive.current) return
            setSaved(target)
          }
          const response = await runAction('startAuthorization', { name: target.name })
          const pending = { name: target.name, id: response.authorization?.id }
          if (!pending.id) throw new Error(t('oauthChanged'))
          if (!alive.current) {
            await runAction('cancelAuthorization', pending)
            return
          }
          activeLogin.current = pending
          setCopied('')
          setOauthUrl('')
          setOauthMessage(t('urlOAuthWaiting'))
          setPhase('oauth')
          await pollOAuth(target, pending)
        } catch (failure) {
          if (!alive.current) return
          setError(messageOf(failure)); setPhase('result')
        }
      }

      const cls = result?.classification ?? ''
      const success = cls === 'none'
      const needsAuth = cls === 'oauth' || cls === 'bearer' || cls === 'basic' || cls === 'auth-unknown'
      const methods = cls === 'basic' ? ['basic', 'token'] : cls === 'bearer' ? ['token', 'oauth'] : ['oauth', 'token']
      const methodLabel = value => value === 'oauth' ? t('urlMethodOAuth') : value === 'basic' ? t('urlMethodBasic') : t('urlMethodToken')
      const methodHint = value => value === 'oauth' ? t('urlMethodOAuthHint') : value === 'basic' ? t('urlMethodBasicHint') : t('urlMethodTokenHint')
      const failureText = cls === 'not-found' || cls === 'not-mcp' ? t('urlFailedNotMcp')
        : cls === 'forbidden' ? t('urlFailedForbidden')
          : cls === 'unreachable' ? t('urlFailedUnreachable')
            : t('urlFailedGeneral')

      const displayField = h('div', { className: 'mcpa-field' },
        h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-display' }, t('urlDisplayName')),
        h('input', {
          id: 'mcpa-url-display', className: 'mcpa-input', value: displayName,
          placeholder: t('urlDisplayNamePlaceholder'),
          onChange: event => setDisplayName(event.target.value), autoComplete: 'off', spellCheck: false,
        }),
        h('p', { className: 'mcpa-field-hint' }, t('urlSuggestHint')),
      )

      const urlInput = h('div', { className: 'mcpa-field' },
        h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-input' }, t('urlLabel')),
        h('input', {
          id: 'mcpa-url-input', className: 'mcpa-input', value: urlText,
          placeholder: 'https://example.com/mcp', autoFocus: true, spellCheck: false, autoComplete: 'off',
          onChange: event => setUrlText(event.target.value),
          onKeyDown: event => { if (event.key === 'Enter') { event.preventDefault(); if (urlText.trim()) check() } },
        }),
        h('p', { className: 'mcpa-field-hint' }, t('urlAuthNote')),
      )

      let content = null
      if (phase === 'input') {
        content = h(React.Fragment, null,
          urlInput,
          canLoad ? h('details', { className: 'mcpa-advanced', open: advanced || lazy ? true : undefined },
            h('summary', null, t('advancedSettings')),
            h(LoadingOption, { t, checked: lazy, onChange: setLazy })) : null,
          error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
          h('div', { className: 'mcpa-row-actions' },
            h('button', { type: 'button', className: 'mcpa-link', style: { marginRight: 'auto' }, onClick: () => onManual(lazy) }, t('urlManualFallback')),
            h('button', { type: 'button', className: 'mcpa-btn', onClick: onClose }, t('cancel')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', disabled: !urlText.trim(), onClick: check }, t('urlCheck')),
          ),
        )
      } else if (phase === 'checking') {
        content = h('div', { className: 'mcpa-center', role: 'status' },
          h('div', null, t('urlChecking')),
          h('div', { className: 'mcpa-field-hint' }, t('urlCheckingHint')),
        )
      } else if (phase === 'saving') {
        content = h('div', { className: 'mcpa-center', role: 'status' }, t('saving'))
      } else if (phase === 'oauth') {
        content = h(React.Fragment, null,
          h('div', { className: 'mcpa-preview' }, oauthMessage),
          oauthUrl ? h('div', { className: 'mcpa-field' },
            h('div', { className: 'mcpa-field-hint' }, t('urlOAuthLink')),
            loginActions(oauthUrl, t, copied, setCopied),
          ) : null,
          h('div', { className: 'mcpa-row-actions' },
            h('button', { type: 'button', className: 'mcpa-btn', onClick: () => cancelOAuth() }, t('urlOAuthCancel')),
            h('button', { type: 'button', className: 'mcpa-btn', onClick: closeForm }, t('oauthClose')),
          ),
        )
      } else if (phase === 'result' && result) {
        content = h(React.Fragment, null,
          result.existing ? h('div', { className: 'mcpa-preview' }, t('urlExistingServer', { name: result.existing.displayName || result.existing.name })) : null,
          success ? h(React.Fragment, null,
            h('div', { className: 'mcpa-preview' }, t('urlReady')),
            h('p', { className: 'mcpa-field-hint' },
              t('urlReadyDetail', { name: result.serverInfo?.name || result.suggestedName || result.url, count: result.toolCount ?? 0 })),
            displayField,
            error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
            h('div', { className: 'mcpa-row-actions' },
              h('button', { type: 'button', className: 'mcpa-btn', onClick: reset }, t('urlBack')),
              h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', onClick: connectNone }, t('urlConnect')),
            ),
          ) : null,
          needsAuth ? h(React.Fragment, null,
            h('div', { className: 'mcpa-preview' }, cls === 'auth-unknown' ? t('urlFailedAuthUnknown') : t('urlNeedLogin')),
            cls === 'auth-unknown' ? null : h('p', { className: 'mcpa-field-hint' }, t('urlNeedLoginHint')),
            oauthMessage ? h('div', { className: 'mcpa-preview', role: 'status' }, oauthMessage) : null,
            displayField,
            h('div', { className: 'mcpa-field' },
              h('span', { className: 'mcpa-label' }, t('urlChooseMethod')),
              methods.map(value => h('label', { className: 'mcpa-radio', key: value },
                h('input', {
                  type: 'radio', name: 'mcpa-url-method', checked: method === value,
                  onChange: () => { setMethod(value); setError(''); setOauthMessage('') },
                }),
                h('span', null,
                  h('strong', null, methodLabel(value)),
                  h('span', { className: 'mcpa-field-hint', style: { display: 'block' } }, methodHint(value)),
                ),
              )),
            ),
            method === 'oauth' ? null : method === 'token' ? h(React.Fragment, null,
              h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-token' }, t('urlToken')),
                h('input', {
                  id: 'mcpa-url-token', className: 'mcpa-input', type: 'password', value: token,
                  placeholder: t('urlTokenPlaceholder'), autoComplete: 'off', spellCheck: false,
                  onChange: event => setToken(event.target.value),
                }),
                h('p', { className: 'mcpa-field-hint' }, t('urlTokenHint')),
              ),
              h('details', { className: 'mcpa-advanced', open: advanced ? true : undefined },
                h('summary', null, t('urlAdvancedHeader')),
                h('div', { className: 'mcpa-field' },
                  h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-header' }, t('urlHeaderName')),
                  h('input', {
                    id: 'mcpa-url-header', className: 'mcpa-input', value: headerName,
                    onChange: event => setHeaderName(event.target.value), spellCheck: false, autoComplete: 'off',
                  }),
                ),
                h('div', { className: 'mcpa-field' },
                  h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-prefix' }, t('urlHeaderPrefix')),
                  h('input', {
                    id: 'mcpa-url-prefix', className: 'mcpa-input', value: prefix,
                    onChange: event => setPrefix(event.target.value), spellCheck: false, autoComplete: 'off',
                  }),
                ),
                h('p', { className: 'mcpa-field-hint' }, t('urlHeaderDefaultHint')),
              ),
            ) : h(React.Fragment, null,
              h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-username' }, t('urlUsername')),
                h('input', {
                  id: 'mcpa-url-username', className: 'mcpa-input', value: username, autoComplete: 'off',
                  onChange: event => setUsername(event.target.value), spellCheck: false,
                }),
              ),
              h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-url-password' }, t('urlPassword')),
                h('input', {
                  id: 'mcpa-url-password', className: 'mcpa-input', type: 'password', value: password, autoComplete: 'off',
                  onChange: event => setPassword(event.target.value), spellCheck: false,
                }),
              ),
            ),
            error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
            h('div', { className: 'mcpa-row-actions' },
              h('button', { type: 'button', className: 'mcpa-btn', onClick: reset }, t('urlBack')),
              h('button', {
                type: 'button', className: 'mcpa-btn mcpa-btn-primary',
                onClick: method === 'oauth' ? startOAuth : (method === 'token' ? connectToken : connectBasic),
              }, method === 'oauth' ? t('urlMethodOAuth') : t('urlVerifyConnect')),
            ),
          ) : null,
          (!success && !needsAuth) ? h(React.Fragment, null,
            h('div', { className: 'mcpa-preview' }, t('urlFailedTitle')),
            h('div', { className: 'mcpa-info' }, h('p', null, failureText)),
            h('details', { className: 'mcpa-tool-details', open: advanced ? true : undefined },
              h('summary', { className: 'mcpa-details-summary' }, t('urlDetails')),
              h('pre', { className: 'mcpa-mono', style: { whiteSpace: 'pre-wrap', margin: '6px 0 0' } },
                [result.statusCode ? `HTTP ${result.statusCode}` : '', result.detail || '', result.message || '', result.cleanupError || ''].filter(Boolean).join('\n')),
            ),
            h('div', { className: 'mcpa-row-actions' },
              h('button', { type: 'button', className: 'mcpa-btn', onClick: reset }, t('urlBack')),
              h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', onClick: check }, t('urlRetry')),
            ),
          ) : null,
        )
      }

      return h('div', {
        className: 'mcpa-overlay',
        onMouseDown: event => { if (event.target === event.currentTarget && phase !== 'checking' && phase !== 'saving') closeForm() },
      },
        h('div', { className: 'mcpa-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mcpa-url-title' },
          h('div', { className: 'mcpa-dialog-head' },
            h('h2', { className: 'mcpa-dialog-title', id: 'mcpa-url-title' }, t('urlTitle')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-ghost', 'aria-label': t('close'), onClick: closeForm, disabled: phase === 'checking' || phase === 'saving' }, t('close')),
          ),
          h('p', { className: 'mcpa-field-hint', style: { marginTop: '6px' } }, t('urlHint')),
          content,
        ),
      )
    }
