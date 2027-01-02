    function ToolRow({ tool, lazy, t, busy, locked, chosen, selecting, selectTool, inherit, onToggle, onSaveNote, onClearPolicy, advanced, serverLabel }) {
      const [editing, setEditing] = useState(false)
      const [details, setDetails] = useState(false)
      const label = humanizeName(tool.rawName)
      const risk = hintFor(tool, t)
      const show = details || advanced
      return h('div', { className: 'mcpa-tool' },
        h('div', { className: 'mcpa-tool-main' },
          h('div', { className: 'mcpa-tool-title' },
            selecting ? h('input', { type: 'checkbox', 'aria-label': t('pick', { name: label }), checked: chosen,
              disabled: locked, onChange: selectTool }) : null,
            advanced ? h('span', { className: 'mcpa-tool-title-text' }, label) : h('button', {
              type: 'button', className: 'mcpa-tool-title-text', 'aria-expanded': show,
              title: t('detailsLabel'), onClick: () => setDetails(!details) }, label),
            lazy ? h('span', { className: 'mcpa-badge', title: t('lazyScope') },
              t(tool.deferred ? 'lazyPending' : 'lazyLoaded')) : null,
            risk && (show || risk === t('riskRemove')) ? h('span', { className: 'mcpa-warn-short' }, risk) : null,
            show ? h('span', { className: 'mcpa-badge' }, t('rule_' + (tool.source || 'global'))) : null),
          tool.deferred && !tool.description ? null : h('p', { className: show ? 'mcpa-tool-desc mcpa-full' : 'mcpa-tool-desc mcpa-tool-desc--simple',
            title: tool.description || undefined }, tool.description || t('noDescription')),
          show ? h(React.Fragment, null,
            h(ToolDetails, { tool, t, advanced: true, serverLabel }),
            h('div', { className: 'mcpa-tool-links' },
              h('button', {
                type: 'button', className: 'mcpa-link', 'aria-expanded': editing ? 'true' : 'false',
                onClick: () => setEditing(value => !value),
              }, editing ? t('hideNote') : t('editNote')),
              tool.source === 'tool' ? button(t('inherit'), inherit, locked) : null,
              tool.hasPolicy
                ? h('button', { type: 'button', className: 'mcpa-link mcpa-link-danger', disabled: locked, onClick: () => onClearPolicy(tool) }, t('clearPolicy'))
                : null,
            ),
            editing ? h(NoteEditor, {
              tool, t, saving: locked || Boolean(busy[`note:${tool.name}`]),
              onCancel: () => setEditing(false),
              onSave: note => onSaveNote(tool, note),
            }) : null,
          ) : null,
        ),
        h('div', { className: 'mcpa-tool-side' },
          h('span', { className: 'mcpa-side-label' }, tool.approval ? t('approvalOnShort') : t('approvalOffShort')),
          h(Switch, {
            checked: tool.approval, disabled: locked || Boolean(busy[`tool:${tool.name}`]),
            label: t('approvalAria', { name: label }),
            onChange: value => {
              if (!value && risk === t('riskRemove') && !window.confirm(t('directCheck', { name: label }))) return
              return onToggle(tool, value)
            },
          }),
        ),
      )
    }

    function OfflinePolicyRow({ policy, t, busy, onToggle, onClear }) {
      return h('div', { className: 'mcpa-tool' },
        h('div', { className: 'mcpa-tool-main' },
          h('div', { className: 'mcpa-tool-title' },
            h('code', { className: 'mcpa-tool-name' }, policy.name),
          ),
          h('div', { className: 'mcpa-tool-links' },
            h('button', { type: 'button', className: 'mcpa-link mcpa-link-danger', onClick: () => onClear(policy) }, t('offlineClear')),
          ),
        ),
        h('div', { className: 'mcpa-tool-side' },
          h('span', { className: 'mcpa-side-label' }, policy.enabled ? t('approvalOnShort') : t('approvalOffShort')),
          h(Switch, {
            checked: policy.enabled, disabled: Boolean(busy[`tool:${policy.name}`]),
            label: t('approvalAria', { name: policy.name }),
            onChange: value => onToggle(policy, value, true),
          }),
        ),
      )
    }
