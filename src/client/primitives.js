    /* -------------------------------------------------------------- primitives */
    function Switch({ checked, onChange, disabled, label }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked ? 'true' : 'false',
        'aria-label': label,
        title: label,
        className: 'mcpa-switch',
        disabled: Boolean(disabled),
        onClick: () => { if (!disabled) onChange(!checked) },
      })
    }

    function LoadingOption({ t, checked, onChange, disabled, server }) {
      const label = server ? t('lazyToggle', { name: serverLabelOf(server) }) : t('onDemandBadge')
      return h('div', { className: 'mcpa-loading-option' },
        h('div', null, h('strong', null, t('onDemandBadge')),
          h('p', { className: 'mcpa-field-hint' }, t('lazyHint'), server ? ' ' + t('lazyChange') : '')),
        h(Switch, { label, checked, disabled, onChange }))
    }

    function StatusChip({ server, t }) {
      const status = server?.status && typeof server.status === 'object' ? server.status : { state: 'unknown' }
      let label = t('statusUnknown')
      let tone = 'idle'
      let detail = ''
      switch (status.state) {
        case 'connected':
          label = t('statusConnected'); tone = 'ok'
          detail = typeof status.toolCount === 'number' ? t('statusTools', { count: status.toolCount }) : ''
          break
        case 'connecting':
          label = t('statusConnecting'); tone = 'warn'
          detail = typeof status.attempt === 'number' ? t('statusAttempt', { attempt: status.attempt }) : ''
          break
        case 'reconnecting':
          label = t('statusReconnecting'); tone = 'warn'
          detail = typeof status.attempt === 'number' ? t('statusAttempt', { attempt: status.attempt }) : ''
          break
        case 'waiting-credentials':
          label = t('statusWaitingCredentials'); tone = 'warn'; break
        case 'waiting-authorization':
          label = t('statusWaitingAuthorization'); tone = 'warn'; break
        case 'failed':
          label = t('statusFailed'); tone = 'error'; break
        case 'disabled':
          label = t('statusDisabled'); tone = 'idle'; break
        case 'closed':
          label = t('statusClosed'); tone = 'idle'; break
        default:
          label = t('statusUnknown'); tone = 'idle'
      }
      return h('span', { className: `mcpa-chip mcpa-chip--${tone}`, title: detail || label },
        label,
      )
    }

    function ParameterList({ tool, t, open, bare }) {
      const parameters = tool.parameters && typeof tool.parameters === 'object' ? tool.parameters : null
      const properties = parameters?.properties && typeof parameters.properties === 'object' ? parameters.properties : {}
      const keys = Object.keys(properties)
      if (keys.length === 0) return h('span', { className: 'mcpa-side-label' }, t('paramsNone'))
      const required = new Set(Array.isArray(parameters.required) ? parameters.required : [])
      const list = h('ul', { className: 'mcpa-params-list' }, keys.map((key) => {
        const prop = properties[key] && typeof properties[key] === 'object' ? properties[key] : {}
        const type = typeof prop.type === 'string'
          ? prop.type
          : (Array.isArray(prop.enum) ? 'enum' : (prop.anyOf || prop.oneOf ? 'any' : ''))
        return h('li', { key },
          h('code', null, key),
          type ? h('span', { className: 'mcpa-param-type' }, ` · ${type}`) : null,
          required.has(key) ? h('span', { className: 'mcpa-param-req' }, ` · ${t('required')}`) : null,
          typeof prop.description === 'string' && prop.description.length > 0
            ? h('span', { className: 'mcpa-param-desc' }, ` — ${prop.description}`)
            : null,
        )
      }))
      if (bare) return list
      return h('details', { className: 'mcpa-params', open: open ? true : undefined },
        h('summary', { className: 'mcpa-params-summary' }, t('paramsCount', { count: keys.length })),
        list,
      )
    }

    function NoteEditor({ tool, t, saving, onCancel, onSave }) {
      const [object, setObject] = useState(tool.note?.object ?? '')
      const [action, setAction] = useState(tool.note?.action ?? '')
      const [interaction, setInteraction] = useState(tool.note?.interaction ?? '')
      const [error, setError] = useState('')
      const [preview, setPreview] = useState(null)
      const [previewError, setPreviewError] = useState('')
      const [previewLoading, setPreviewLoading] = useState(false)
      useEffect(() => {
        let cancelled = false
        const timer = setTimeout(async () => {
          setPreviewLoading(true)
          try {
            const data = await runAction('previewNote', {
              toolName: tool.name, note: { object, action, interaction },
            })
            if (!cancelled) {
              const isEnglish = typeof document !== 'undefined' && /^en/i.test(document.documentElement.lang || '')
              setPreview(isEnglish ? (data.en || data.zh || '') : (data.zh || data.en || '')); setPreviewError('')
            }
          } catch (failure) {
            if (!cancelled) { setPreview(null); setPreviewError(messageOf(failure)) }
          } finally {
            if (!cancelled) setPreviewLoading(false)
          }
        }, 250)
        return () => { cancelled = true; clearTimeout(timer) }
      }, [tool.name, object, action, interaction])
      const submit = async () => {
        setError('')
        try {
          const ok = await onSave({ object, action, interaction })
          if (ok) onCancel()
        } catch (failure) {
          setError(messageOf(failure))
        }
      }
      return h('div', { className: 'mcpa-note' },
        h('p', { className: 'mcpa-note-hint' }, t('noteHint')),
        h('div', { className: 'mcpa-field' },
          h('label', { className: 'mcpa-label', htmlFor: `mcpa-note-object-${tool.name}` }, t('noteObject')),
          h('textarea', {
            id: `mcpa-note-object-${tool.name}`, className: 'mcpa-textarea', rows: 2,
            value: object, placeholder: t('noteObjectPlaceholder'),
            onChange: event => setObject(event.target.value),
          }),
        ),
        h('div', { className: 'mcpa-field' },
          h('label', { className: 'mcpa-label', htmlFor: `mcpa-note-action-${tool.name}` }, t('noteAction')),
          h('textarea', {
            id: `mcpa-note-action-${tool.name}`, className: 'mcpa-textarea', rows: 2,
            value: action, placeholder: t('noteActionPlaceholder'),
            onChange: event => setAction(event.target.value),
          }),
        ),
        h('div', { className: 'mcpa-field' },
          h('label', { className: 'mcpa-label', htmlFor: `mcpa-note-interaction-${tool.name}` }, t('noteInteraction')),
          h('textarea', {
            id: `mcpa-note-interaction-${tool.name}`, className: 'mcpa-textarea', rows: 2,
            value: interaction, placeholder: t('noteInteractionPlaceholder'),
            onChange: event => setInteraction(event.target.value),
          }),
        ),
        h('div', { className: 'mcpa-field' },
          h('span', { className: 'mcpa-label' }, t('notePreviewLabel')),
          previewLoading && !preview
            ? h('div', { className: 'mcpa-preview' }, t('notePreviewLoading'))
            : (preview ? h('pre', { className: 'mcpa-note-preview' }, preview)
               : (previewError ? h('div', { className: 'mcpa-preview' }, t('notePreviewError', { message: previewError })) : null)),
        ),
        error ? h('div', { className: 'mcpa-inline-error', role: 'alert' }, error) : null,
        h('div', { className: 'mcpa-row-actions' },
          h('button', { type: 'button', className: 'mcpa-btn', onClick: onCancel }, t('cancel')),
          h('button', { type: 'button', className: 'mcpa-btn mcpa-btn-primary', disabled: saving, onClick: submit }, saving ? t('saving') : t('save')),
        ),
      )
    }

    function ToolDetails({ tool, t, advanced, serverLabel }) {
      const [copied, setCopied] = useState(false)
      return h('details', { className: 'mcpa-tool-details', open: advanced ? true : undefined },
        h('summary', { className: 'mcpa-details-summary' }, t('detailsLabel')),
        h('div', { className: 'mcpa-details-body' },
          h('div', { className: 'mcpa-detail-row' },
            h('span', null, t('rawToolId')),
            h('code', { className: 'mcpa-mono' }, tool.name),
            h('button', {
              type: 'button', className: 'mcpa-link',
              onClick: async () => { if (await copyText(tool.name)) { setCopied(true); setTimeout(() => setCopied(false), 1500) } },
            }, copied ? t('copied') : t('copy')),
          ),
          serverLabel ? h('div', { className: 'mcpa-detail-row' },
            h('span', null, t('tabServers')), h('span', null, serverLabel)) : null,
          h('div', { className: 'mcpa-detail-row' },
            tool.deferred ? t('lazyParams') : h(ParameterList, { tool, t, bare: true }),
          ),
        ),
      )
    }
