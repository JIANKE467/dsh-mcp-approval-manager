    function ToolRow({ tool, t, busy, locked, chosen, selectTool, inherit, onToggle, onSaveNote, onClearPolicy, advanced, serverLabel }) {
      const [editing, setEditing] = useState(false)
      const [copiedName, setCopiedName] = useState(false)
      const label = humanizeName(tool.rawName)
      const shortDesc = String(tool.description || '').split('\n')[0]
      return h('div', { className: 'mcpa-tool' },
        h('div', { className: 'mcpa-tool-main' },
          h('div', { className: 'mcpa-tool-title' },
            h('input', { type: 'checkbox', 'aria-label': t('pick', { name: label }), checked: chosen, disabled: locked, onChange: selectTool }),
            h('span', { className: 'mcpa-tool-title-text', title: tool.description || undefined }, label),
            h('span', { className: 'mcpa-badge' }, t('rule_' + (tool.source || 'global'))),
            hintFor(tool, t) ? h('span', { className: 'mcpa-warn-short' }, hintFor(tool, t)) : null,
            tool.name !== tool.rawName && !advanced ? null : h('code', { className: 'mcpa-tool-name', title: tool.name }, tool.rawName),
          ),
          advanced ? h('div', { className: 'mcpa-detail-row' },
            h('span', null, t('rawToolId')),
            h('code', { className: 'mcpa-mono' }, tool.name),
            h('button', {
              type: 'button', className: 'mcpa-link',
              onClick: async () => { if (await copyText(tool.name)) { setCopiedName(true); setTimeout(() => setCopiedName(false), 1500) } },
            }, copiedName ? t('copied') : t('copy')),
          ) : null,
          h('p', { className: `mcpa-tool-desc${advanced ? '' : ' mcpa-tool-desc--simple'}`, title: tool.description || undefined }, tool.description || t('noDescription')),
          advanced ? h(ParameterList, { tool, t, open: advanced }) : null,
          advanced ? null : h(ToolDetails, { tool, t, advanced, serverLabel }),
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
        ),
        h('div', { className: 'mcpa-tool-side' },
          h('span', { className: 'mcpa-side-label' }, tool.approval ? t('approvalOnShort') : t('approvalOffShort')),
          h(Switch, {
            checked: tool.approval, disabled: locked || Boolean(busy[`tool:${tool.name}`]),
            label: t('approvalAria', { name: label }),
            onChange: value => onToggle(tool, value),
          }),
          h('span', { className: 'mcpa-side-hint' }, tool.approval ? t('approvalOnHint') : t('approvalOffHint')),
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
