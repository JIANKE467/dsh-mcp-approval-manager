    function ManagerIcon(props) {
      const size = typeof props?.size === 'number' ? props.size : 18
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': 'true', focusable: 'false',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
        h('rect', { x: 4, y: 4, width: 16, height: 16, rx: 4 }),
        h('path', { d: 'M8.5 10.2l1.6 1.8-1.6 1.8' }),
        h('path', { d: 'M12.5 14h3' }),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'mcp-approval-manager: locale dictionaries')
        const t = ctx.locale.bind(NS)
        language = () => t('language')
        selectedSession = () => {
          try { return (ctx.get?.('uiSession') ?? ctx.uiSession)?.adapter?.current?.getSnapshot()?.key ?? '' }
          catch { return '' }
        }
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: NS, locale: NS,
        }, ManagerPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: NS, order: 30, locale: NS,
          label: () => t('panel'),
        }, ManagerIcon))
      },
    }
  },
})
