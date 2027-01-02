    function ConfirmDialog({ title, body, confirmLabel, busy, onCancel, onConfirm, t }) {
      useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape' && !busy) onCancel() }
        document.addEventListener('keydown', onKey, true)
        return () => document.removeEventListener('keydown', onKey, true)
      }, [busy, onCancel])
      return h('div', {
        className: 'mcpa-overlay',
        onMouseDown: event => { if (event.target === event.currentTarget && !busy) onCancel() },
      },
        h('div', { className: 'mcpa-dialog', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'mcpa-confirm-title' },
          h('h2', { className: 'mcpa-dialog-title', id: 'mcpa-confirm-title' }, title),
          h('p', { style: { margin: '10px 0 0', color: 'var(--dsw-alias-label-secondary)' } }, body),
          h('div', { className: 'mcpa-row-actions' },
            h('button', { type: 'button', className: 'mcpa-btn', disabled: busy, onClick: onCancel }, t('cancel')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-danger', disabled: busy, onClick: onConfirm }, busy ? t('saving') : confirmLabel),
          ),
        ),
      )
    }

    function kvRowsFromObject(object) {
      if (!object || typeof object !== 'object') return []
      return Object.entries(object).map(([key, value]) => ({ key, value: String(value) }))
    }

    function rowsToObject(rows, field, t) {
      const out = {}
      for (const row of rows) {
        const key = String(row.key ?? '')
        const value = String(row.value ?? '')
        if (key === '' && value === '') continue
        if (key.trim() === '') throw new Error(`${field}: ${t('keyPlaceholder')}?`)
        out[key] = value
      }
      return out
    }

    function KeyValueEditor({ t, label, rows, setRows, idPrefix }) {
      const update = (index, patch) => setRows(rows.map((row, i) => i === index ? { ...row, ...patch } : row))
      return h('div', { className: 'mcpa-field' },
        h('span', { className: 'mcpa-label' }, label),
        h('div', { className: 'mcpa-kv' },
          rows.map((row, index) => h('div', { className: 'mcpa-kv-row', key: index },
            h('input', {
              className: 'mcpa-input mcpa-kv-key', 'aria-label': `${label} ${t('keyPlaceholder')}`,
              placeholder: t('keyPlaceholder'), value: row.key, spellCheck: false,
              onChange: event => update(index, { key: event.target.value }),
            }),
            h('input', {
              className: 'mcpa-input', 'aria-label': `${label} ${t('valuePlaceholder')}`,
              placeholder: t('valuePlaceholder'), value: row.value, spellCheck: false,
              type: row.value.includes('${credential:') ? 'text' : 'password',
              autoComplete: 'off',
              onChange: event => update(index, { value: event.target.value }),
            }),
            h('button', {
              type: 'button', className: 'mcpa-btn mcpa-btn-ghost mcpa-kv-remove',
              'aria-label': t('removeValue'), title: t('removeValue'),
              onClick: () => setRows(rows.filter((_row, i) => i !== index)),
            }, t('removeValue')),
          )),
        ),
        h('div', { className: 'mcpa-row-actions' },
          h('button', {
            type: 'button', className: 'mcpa-link',
            onClick: () => setRows([...rows, { key: '', value: '' }]),
          }, t('addValue')),
        ),
        h('p', { className: 'mcpa-field-hint' }, t('secretHint')),
      )
    }

    function nextServerId(existingNames) {
      const taken = new Set(existingNames ?? [])
      for (let index = 1; index < 100000; index++) {
        const candidate = `service-${index}`
        if (!taken.has(candidate)) return candidate
      }
      return `service-${Date.now()}`
    }

    function ServerForm({ t, initialName, advanced, existingNames, onClose, onSaved, onOpenImport, onOpenUrl, startDirect, canLoad, lazyDefault }) {
      const editing = typeof initialName === 'string' && initialName.length > 0
      const [migratePolicies, setMigratePolicies] = useState(true)
      const [direct, setDirect] = useState(editing || startDirect === true)
      const [loading, setLoading] = useState(editing)
      const [loadError, setLoadError] = useState('')
      const [name, setName] = useState(initialName ?? '')
      const [displayName, setDisplayName] = useState('')
      const [transport, setTransport] = useState('stdio')
      const [command, setCommand] = useState('')
      const [argsText, setArgsText] = useState('')
      const [cwd, setCwd] = useState('')
      const [url, setUrl] = useState('')
      const [envRows, setEnvRows] = useState([])
      const [headerRows, setHeaderRows] = useState([])
      const [oauthEnabled, setOauthEnabled] = useState(false)
      const [credentialKey, setCredentialKey] = useState('')
      const [clientId, setClientId] = useState('')
      const [scope, setScope] = useState('')
      const [lazy, setLazy] = useState(Boolean(lazyDefault))
      const [enabled, setEnabled] = useState(true)
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState('')
      const [pickError, setPickError] = useState('')
      const fileRef = useRef(null)
      const defaultId = useRef(nextServerId(existingNames))
      const initialLabel = useRef('')
      const dialogRef = useRef(null)

      useEffect(() => {
        if (!editing) return undefined
        let cancelled = false
        readServerConfig(initialName).then((info) => {
          if (cancelled) return
          const c = info.config && typeof info.config === 'object' ? info.config : {}
          setName(initialName)
          setDisplayName(typeof info.displayName === 'string' ? info.displayName : '')
          setTransport(c.transport === 'streamable-http' ? 'streamable-http' : 'stdio')
          setCommand(typeof c.command === 'string' ? c.command : '')
          setArgsText(Array.isArray(c.args) ? c.args.join('\n') : '')
          setCwd(typeof c.cwd === 'string' ? c.cwd : '')
          setUrl(typeof c.url === 'string' ? c.url : '')
          setEnvRows(kvRowsFromObject(c.env))
          setHeaderRows(kvRowsFromObject(c.headers))
          const oauth = c.oauth && typeof c.oauth === 'object'
          setOauthEnabled(Boolean(oauth))
          setCredentialKey(oauth?.credentialKey ?? '')
          setClientId(oauth?.clientId ?? '')
          setScope(oauth?.scope ?? '')
          setLazy(c.toolLoading === 'on-demand')
          setEnabled(c.enabled !== false)
          initialLabel.current = humanizeName(initialName)
          setLoading(false)
        }).catch((failure) => {
          if (cancelled) return
          setLoadError(messageOf(failure))
          setLoading(false)
        })
        return () => { cancelled = true }
      }, [editing, initialName])

      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape' && !saving) {
            event.stopPropagation()
            onClose()
          }
        }
        document.addEventListener('keydown', onKey, true)
        return () => document.removeEventListener('keydown', onKey, true)
      }, [saving, onClose])

      const pickFile = async (file) => {
        if (!file) return
        setPickError('')
        if (!/\.json$/i.test(file.name)) { setPickError(t('importFileBadExt')); return }
        if (file.size > 256 * 1024) { setPickError(t('importFileTooBig')); return }
        try { onOpenImport(await file.text()) }
        catch (failure) { setPickError(t('importFileReadFailed', { message: messageOf(failure) })) }
      }

      const submit = async (event) => {
        if (event?.preventDefault) event.preventDefault()
        setError('')
        const trimmedDisplay = displayName.trim()
        if (Array.from(trimmedDisplay).length > 60) { setError(t('formInvalidDisplayName')); return }
        const fallbackId = editing ? initialName : defaultId.current
        const trimmedName = (advanced || editing ? name : fallbackId).trim() || fallbackId
        if (!/^[A-Za-z0-9_-]{1,32}$/.test(trimmedName)) { setError(t('formInvalidName')); return }
        let draft
        try {
          if (transport === 'stdio') {
            if (!command.trim()) throw new Error(t('formInvalidCommand'))
            draft = {
              name: trimmedName, transport, command: command.trim(),
              args: argsText.split('\n').map(line => line.trim()).filter(line => line.length > 0),
              env: rowsToObject(envRows, t('fieldEnv'), t), cwd: cwd.trim(),
            }
          } else {
            let parsed
            try { parsed = new URL(url.trim()) } catch { throw new Error(t('formInvalidUrl')) }
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error(t('formInvalidUrl'))
            draft = {
              name: trimmedName, transport, url: url.trim(),
              headers: rowsToObject(headerRows, t('fieldHeaders'), t),
            }
            if (oauthEnabled) {
              if (!credentialKey.trim().startsWith('mcp-client/')) throw new Error(t('formInvalidOAuth'))
              draft.oauth = { enabled: true, credentialKey: credentialKey.trim(), clientId: clientId.trim(), scope: scope.trim() }
            }
          }
          draft.enabled = enabled
          if (canLoad && (editing || lazy)) draft.toolLoading = lazy ? 'on-demand' : 'eager'
        } catch (failure) {
          setError(messageOf(failure))
          return
        }
        setSaving(true)
        try {
          await runAction('saveServer', {
            draft, migratePolicies, originalName: editing ? initialName : null, displayName: trimmedDisplay,
          })
          await onSaved({ name: trimmedName, displayName: trimmedDisplay })
          onClose()
        } catch (failure) {
          setError(messageOf(failure))
        } finally {
          setSaving(false)
        }
      }

      if (!editing && !direct) {
        return h('div', {
          className: 'mcpa-overlay',
          onMouseDown: event => { if (event.target === event.currentTarget) onClose() },
        },
          h('div', { className: 'mcpa-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mcpa-add-choice-title' },
            h('div', { className: 'mcpa-dialog-head' },
              h('h2', { className: 'mcpa-dialog-title', id: 'mcpa-add-choice-title' }, t('addChoiceTitle')),
              h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-ghost', 'aria-label': t('close'), onClick: onClose }, t('close')),
            ),
            h('p', { className: 'mcpa-field-hint', style: { marginTop: '6px' } }, t('addChoiceHint')),
            h('div', { className: 'mcpa-choice-list' },
              h('button', { type: 'button', className: 'mcpa-choice mcpa-choice-primary', onClick: onOpenUrl },
                h('div', { className: 'mcpa-choice-title' }, t('addChoiceUrl'), h('span', { className: 'mcpa-recommend' }, t('recommend'))),
                h('div', { className: 'mcpa-choice-desc' }, t('addChoiceUrlHint')),
              ),
              h('button', { type: 'button', className: 'mcpa-choice', onClick: () => onOpenImport('') },
                h('div', { className: 'mcpa-choice-title' }, t('addChoicePaste')),
                h('div', { className: 'mcpa-choice-desc' }, t('addChoicePasteHint')),
              ),
              h('button', { type: 'button', className: 'mcpa-choice', onClick: () => fileRef.current?.click() },
                h('div', { className: 'mcpa-choice-title' }, t('addChoiceFile')),
                h('div', { className: 'mcpa-choice-desc' }, t('addChoiceFileHint')),
              ),
              h('button', { type: 'button', className: 'mcpa-choice', onClick: () => setDirect(true) },
                h('div', { className: 'mcpa-choice-title' }, t('addChoiceManual')),
                h('div', { className: 'mcpa-choice-desc' }, t('addChoiceManualHint')),
              ),
            ),
            h('input', {
              type: 'file', accept: '.json,application/json', style: { display: 'none' }, ref: fileRef,
              onChange: (event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) pickFile(file) },
            }),
            pickError ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, pickError) : null,
            h('details', { className: 'mcpa-advanced' },
              h('summary', null, t('addChoiceDirect')),
              h('p', { className: 'mcpa-field-hint' }, t('addChoiceDirectHint')),
              h('div', { className: 'mcpa-row-actions', style: { justifyContent: 'flex-start' } },
                h('button', { type: 'button', className: 'mcpa-btn', onClick: () => setDirect(true) }, t('addChoiceDirect')),
              ),
            ),
          ),
        )
      }

      if (loading) {
        return h('div', { className: 'mcpa-overlay' },
          h('div', { className: 'mcpa-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('editTitle', { name: initialName }) },
            h('div', { className: 'mcpa-center' }, t('loading')),
          ),
        )
      }

      const advancedBody = h('div', { className: 'mcpa-advanced-body' },
        h('div', { className: 'mcpa-field' },
          h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-name' }, t('fieldName')),
          h('input', {
            id: 'mcpa-server-name', className: 'mcpa-input', value: name,
            placeholder: editing ? initialName : defaultId.current,
            onChange: event => setName(event.target.value), autoComplete: 'off', spellCheck: false,
          }),
          h('p', { className: 'mcpa-field-hint' }, t('fieldNameHint')),
          editing && name.trim() && name.trim() !== initialName ? h(React.Fragment, null,
            h('label', { className: 'mcpa-radio' },
              h('input', { type: 'checkbox', checked: migratePolicies, onChange: event => setMigratePolicies(event.target.checked) }),
              t('migratePolicies')),
            !migratePolicies ? h('p', { className: 'mcpa-warn-short' }, t('skipMigration')) : null,
          ) : null,
        ),
        transport === 'stdio' ? h(React.Fragment, null,
          h('div', { className: 'mcpa-field' },
            h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-args' }, t('fieldArgs')),
            h('textarea', {
              id: 'mcpa-server-args', className: 'mcpa-textarea', rows: 3, value: argsText,
              onChange: event => setArgsText(event.target.value), spellCheck: false,
            }),
          ),
          h(KeyValueEditor, { t, label: t('fieldEnv'), rows: envRows, setRows: setEnvRows }),
          h('div', { className: 'mcpa-field' },
            h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-cwd' }, t('fieldCwd')),
            h('input', {
              id: 'mcpa-server-cwd', className: 'mcpa-input', value: cwd,
              onChange: event => setCwd(event.target.value), spellCheck: false, autoComplete: 'off',
            }),
          ),
        ) : h(React.Fragment, null,
          h(KeyValueEditor, { t, label: t('fieldHeaders'), rows: headerRows, setRows: setHeaderRows }),
          h('label', { className: 'mcpa-check' },
            h('input', {
              type: 'checkbox', checked: oauthEnabled,
              onChange: event => setOauthEnabled(event.target.checked),
            }),
            h('span', null, t('fieldOAuth')),
          ),
          oauthEnabled ? h(React.Fragment, null,
            h('div', { className: 'mcpa-field' },
              h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-oauth-key' }, t('fieldOAuthKey')),
              h('input', {
                id: 'mcpa-server-oauth-key', className: 'mcpa-input', value: credentialKey,
                placeholder: 'mcp-client/my-server', spellCheck: false, autoComplete: 'off',
                onChange: event => setCredentialKey(event.target.value),
              }),
              h('p', { className: 'mcpa-field-hint' }, t('fieldOAuthKeyHint')),
            ),
            h('div', { className: 'mcpa-field' },
              h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-oauth-client' }, t('fieldOAuthClient')),
              h('input', {
                id: 'mcpa-server-oauth-client', className: 'mcpa-input', value: clientId,
                onChange: event => setClientId(event.target.value), spellCheck: false, autoComplete: 'off',
              }),
            ),
            h('div', { className: 'mcpa-field' },
              h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-oauth-scope' }, t('fieldOAuthScope')),
              h('input', {
                id: 'mcpa-server-oauth-scope', className: 'mcpa-input', value: scope,
                onChange: event => setScope(event.target.value), spellCheck: false, autoComplete: 'off',
              }),
            ),
          ) : null,
        ),
        h('label', { className: 'mcpa-check' },
          h('input', { type: 'checkbox', checked: enabled, onChange: event => setEnabled(event.target.checked) }),
          h('span', null, t('fieldEnabled')),
        ),
      )

      return h('div', {
        className: 'mcpa-overlay',
        onMouseDown: (event) => { if (event.target === event.currentTarget && !saving) onClose() },
      },
        h('form', {
          className: 'mcpa-dialog', role: 'dialog', 'aria-modal': 'true',
          'aria-labelledby': 'mcpa-dialog-title', onSubmit: submit,
          ref: dialogRef,
        },
          h('div', { className: 'mcpa-dialog-head' },
            h('h2', { className: 'mcpa-dialog-title', id: 'mcpa-dialog-title' }, editing ? t('editTitle', { name: displayName.trim() || serverLabelOr(initialName) }) : t('addTitle')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-ghost', 'aria-label': t('close'), onClick: onClose, disabled: saving }, t('close')),
          ),
          loadError ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, t('loadFailed', { message: loadError })) : null,
          h('div', { className: 'mcpa-field' },
            h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-display-name' }, t('fieldDisplayName')),
            h('input', {
              id: 'mcpa-server-display-name', className: 'mcpa-input', value: displayName,
              placeholder: editing ? (initialLabel.current || t('fieldDisplayNamePlaceholder')) : t('fieldDisplayNamePlaceholder'),
              onChange: event => setDisplayName(event.target.value), autoFocus: true,
              autoComplete: 'off', spellCheck: false,
            }),
            h('p', { className: 'mcpa-field-hint' }, t('fieldDisplayNameHint')),
          ),
          h('div', { className: 'mcpa-field' },
            h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-transport' }, t('fieldTransport')),
            h('select', {
              id: 'mcpa-server-transport', className: 'mcpa-select', value: transport,
              onChange: event => setTransport(event.target.value),
            },
              h('option', { value: 'stdio' }, t('fieldStdio')),
              h('option', { value: 'streamable-http' }, t('fieldHttp')),
            ),
          ),
          transport === 'stdio'
            ? h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-command' }, t('fieldCommand')),
                h('input', {
                  id: 'mcpa-server-command', className: 'mcpa-input', value: command,
                  onChange: event => setCommand(event.target.value), spellCheck: false, autoComplete: 'off',
                }),
                h('p', { className: 'mcpa-field-hint' }, t('fieldCommandHint')),
              )
            : h('div', { className: 'mcpa-field' },
                h('label', { className: 'mcpa-label', htmlFor: 'mcpa-server-url' }, t('fieldUrl')),
                h('input', {
                  id: 'mcpa-server-url', className: 'mcpa-input', value: url,
                  onChange: event => setUrl(event.target.value), spellCheck: false, autoComplete: 'off',
                }),
              ),
          h('details', { className: 'mcpa-advanced', open: advanced ? true : undefined },
            h('summary', null, t('advancedSettings')),
            h('p', { className: 'mcpa-field-hint' }, t('advancedSettingsHint')),
            canLoad ? h(LoadingOption, { t, checked: lazy, onChange: setLazy, disabled: saving }) : null,
            advancedBody,
          ),
          error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
          h('div', { className: 'mcpa-row-actions' },
            !advanced && !editing ? h('button', { type: 'button', className: 'mcpa-link', style: { marginRight: 'auto' }, onClick: () => setDirect(false), disabled: saving }, t('back')) : null,
            h('button', { type: 'button', className: 'mcpa-btn', onClick: onClose, disabled: saving }, t('cancel')),
            h('button', { type: 'submit', className: 'mcpa-btn mcpa-btn-primary', disabled: saving }, saving ? t('savingServer') : t('saveServer')),
          ),
        ),
      )
    }

    function serverLabelOr(name) {
      return humanizeName(name)
    }

    async function readServerConfig(name) {
      return runAction('getServer', { name })
    }
