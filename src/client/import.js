    function JsonImportForm({ t, onClose, onImported, initialText, advanced }) {
      const [text, setText] = useState(typeof initialText === 'string' ? initialText : '')
      const [preview, setPreview] = useState(null)
      const [parsing, setParsing] = useState(false)
      const [importing, setImporting] = useState(false)
      const [mode, setMode] = useState('skip')
      const [error, setError] = useState('')
      const fileRef = useRef(null)

      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape' && !importing) { event.stopPropagation(); onClose() }
        }
        document.addEventListener('keydown', onKey, true)
        return () => document.removeEventListener('keydown', onKey, true)
      }, [importing, onClose])

      const updateText = (value) => {
        setText(value)
        setPreview(null)
        setError('')
      }

      const readFile = async (file) => {
        if (!file) return
        if (!/\.json$/i.test(file.name)) { setError(t('importFileBadExt')); return }
        if (file.size > 256 * 1024) { setError(t('importFileTooBig')); return }
        try { updateText(await file.text()) }
        catch (failure) { setError(t('importFileReadFailed', { message: messageOf(failure) })) }
      }

      const check = async () => {
        setError('')
        setParsing(true)
        try {
          const data = await runAction('previewJsonImport', { json: text })
          setPreview(data)
        } catch (failure) {
          setPreview(null)
          setError(messageOf(failure))
        } finally { setParsing(false) }
      }

      useEffect(() => {
        if (typeof initialText === 'string' && initialText.trim().length > 0) check()
        // Run once for a file chosen from the add-service chooser.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])

      const submit = async () => {
        setError('')
        setImporting(true)
        try {
          const data = await runAction('importServers', { json: text, mode })
          onImported(data)
          onClose()
        } catch (failure) {
          setError(messageOf(failure))
        } finally { setImporting(false) }
      }

      const servers = preview?.servers ?? []
      const conflicts = preview?.conflicts ?? []
      const errors = preview?.errors ?? []
      const conflictSet = new Set(conflicts)
      const willChange = servers.length - (mode === 'skip' ? conflicts.length : 0)
      const canImport = preview !== null && errors.length === 0 && servers.length > 0 && willChange > 0
      const formatLabel = preview?.format === 'mcpServers'
        ? t('importFormatMcpServers')
        : preview?.format === 'servers' ? t('importFormatServers') : preview?.format === 'map' ? t('importFormatMap') : ''

      return h('div', {
        className: 'mcpa-overlay',
        onMouseDown: event => { if (event.target === event.currentTarget && !importing) onClose() },
      },
        h('div', {
          className: 'mcpa-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mcpa-import-title',
        },
          h('div', { className: 'mcpa-dialog-head' },
            h('h2', { className: 'mcpa-dialog-title', id: 'mcpa-import-title' }, t('importTitle')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-ghost', 'aria-label': t('close'), onClick: onClose, disabled: importing }, t('close')),
          ),
          h('p', { className: 'mcpa-field-hint', style: { marginTop: '6px' } }, t('importHint')),
          h('div', { className: 'mcpa-field' },
            h('label', { className: 'mcpa-label', htmlFor: 'mcpa-import-text' }, t('importPaste')),
            h('textarea', {
              id: 'mcpa-import-text', className: 'mcpa-textarea mcpa-import-textarea', rows: 10, value: text,
              placeholder: t('importPlaceholder'), spellCheck: false, autoComplete: 'off',
              onChange: event => updateText(event.target.value),
              onDragOver: event => event.preventDefault(),
              onDrop: (event) => { event.preventDefault(); const file = event.dataTransfer?.files?.[0]; if (file) readFile(file) },
            }),
            h('p', { className: 'mcpa-field-hint' }, t('importFileHint')),
            h('div', { className: 'mcpa-row-actions' },
              h('input', {
                type: 'file', accept: '.json,application/json', style: { display: 'none' }, ref: fileRef,
                onChange: (event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) readFile(file) },
              }),
              h('button', { type: 'button', className: 'mcpa-btn', disabled: importing || parsing, onClick: () => fileRef.current?.click() }, t('importFile')),
              h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', disabled: parsing || importing || text.trim().length === 0, onClick: check }, parsing ? t('importChecking') : t('importCheck')),
            ),
          ),
          error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
          preview ? h(React.Fragment, null,
            h('div', { className: 'mcpa-preview' }, [
              advanced ? t('importFormat', { format: formatLabel }) : null,
              servers.length ? t('importSummary', { count: servers.length }) : null,
            ].filter(Boolean).join(' · ')),
            errors.length > 0 ? h('div', { className: 'mcpa-inline-error', role: 'alert' },
              h('div', null, t('importErrorsTitle', { count: errors.length })),
              h('ul', { className: 'mcpa-import-errors' }, errors.map((item, index) => h('li', { key: index }, advanced ? h('code', { className: 'mcpa-mono' }, item.path) : null, advanced ? ' — ' : null, item.message))),
            ) : null,
            servers.length > 0 ? h('div', { className: 'mcpa-import-list' }, servers.map(server => h('div', { className: 'mcpa-import-item', key: server.name },
              h('div', { className: 'mcpa-import-item-head' },
                h('span', { className: 'mcpa-import-item-name' }, server.name),
                h('span', { className: 'mcpa-badge' }, server.transport === 'streamable-http' ? 'Streamable HTTP' : 'stdio'),
                conflictSet.has(server.name) ? h('span', { className: 'mcpa-chip mcpa-chip--warn' }, t('importExisting')) : h('span', { className: 'mcpa-chip mcpa-chip--ok' }, t('importNew')),
                server.enabled === false ? h('span', { className: 'mcpa-badge' }, t('serverDisabled')) : null,
              ),
              h('div', { className: 'mcpa-import-item-meta' }, h('span', { className: 'mcpa-mono' }, server.endpoint || '—'),
                advanced && (server.envKeys?.length || server.headerKeys?.length)
                  ? ` · ${t('importFields', { env: server.envKeys?.length ?? 0, headers: server.headerKeys?.length ?? 0 })}` : ''),
              conflictSet.has(server.name) && mode === 'overwrite' ? h('div', { className: 'mcpa-import-item-warning' }, t('importOverwrite')) : null,
              (server.warnings ?? []).map((warning, index) => h('div', { className: 'mcpa-import-item-warning', key: index }, warning)),
            ))) : null,
            conflicts.length > 0 && errors.length === 0 ? h('div', { className: 'mcpa-field', role: 'radiogroup', 'aria-label': t('importModeSkip') },
              h('label', { className: 'mcpa-radio' },
                h('input', { type: 'radio', name: 'mcpa-import-mode', checked: mode === 'skip', onChange: () => setMode('skip') }),
                h('span', null, t('importModeSkip')),
              ),
              h('label', { className: 'mcpa-radio' },
                h('input', { type: 'radio', name: 'mcpa-import-mode', checked: mode === 'overwrite', onChange: () => setMode('overwrite') }),
                h('span', null, t('importModeOverwrite')),
              ),
              h('p', { className: 'mcpa-radio-hint' }, mode === 'skip' ? t('importConflictSkipHint') : t('importConflictOverwriteHint')),
            ) : null,
            (preview.warnings ?? []).length > 0 ? h('div', { className: 'mcpa-inline-error', role: 'note' },
              h('div', null, t('importWarningsTitle', { count: preview.warnings.length })),
              h('ul', { className: 'mcpa-import-errors', style: { color: 'var(--dsw-alias-state-warn-primary)' } }, preview.warnings.map((warning, index) => h('li', { key: index }, warning))),
            ) : null,
            h('p', { className: 'mcpa-field-hint' }, t('importCredentialHint')),
            errors.length === 0 && servers.length > 0 && willChange <= 0
              ? h('div', { className: 'mcpa-inline-error', role: 'status' }, t('importNoNew')) : null,
          ) : null,
          h('div', { className: 'mcpa-row-actions' },
            h('button', { type: 'button', className: 'mcpa-btn', onClick: onClose, disabled: importing }, t('cancel')),
            h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', disabled: !canImport || importing || parsing, onClick: submit },
              importing ? t('importImporting') : (mode === 'overwrite' && conflicts.length > 0 ? t('importConfirmOverwrite') : t('importConfirm'))),
          ),
        ),
      )
    }
