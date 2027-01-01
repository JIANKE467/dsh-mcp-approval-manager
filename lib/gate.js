import { buildApprovalPrompt, parseMcpToolName } from './prompt.js'
import { knownServerNames } from './servers.js'

export function registerGate(ctx, store, history, log) {
  // The actual gate. It runs for every tool dispatch, calls the rest of the
  // pre-execute waterfall first so explicit denials and other policies keep
  // their meaning, then upgrades an allowed MCP call to a one-shot approval.
  const decide = async (exec, next) => {
    const decision = await next()
    if (decision.kind !== 'allow') return decision
    if (typeof exec?.name !== 'string' || !exec.name.startsWith('mcp__')) return decision
    await store.ready
    const policy = store.get(exec.name)
    const serverNames = [...knownServerNames(ctx), ...store.defaults.keys()]
    const identity = parseMcpToolName(exec.name, serverNames)
    if (!store.resolve(exec.name, identity?.server).enabled && !store.loadError) return decision
    // A session whose approval policy is "never" is in the full-access
    // permission mode: the user has chosen not to be asked. DSH would reject
    // our ask without showing a prompt, so honor that choice and let the call
    // through instead of silently blocking it.
    if (exec.agent !== undefined) {
      const approval = ctx.get('approval')
      let sessionPolicy
      try { sessionPolicy = approval?.overrideOf?.(exec.agent.session) } catch { sessionPolicy = undefined }
      if (sessionPolicy === undefined) sessionPolicy = approval?.config?.policy
      if (sessionPolicy === 'never') return decision
    }
    const displayReason = buildApprovalPrompt({
      toolName: exec.name,
      description: exec.definition?.description ?? '',
      args: exec.arguments,
      note: store.loadError ? {} : policy?.note,
      serverNames,
      serverDisplayName: identity?.server ? store.getDisplayName(identity.server) : undefined,
    })
    if (store.loadError) {
      displayReason.zh = '审批策略异常，恢复前每次调用都需要确认。\n' + displayReason.zh
      displayReason.en = 'Approval settings unavailable. Confirm each call until restored.\n' + displayReason.en
    }
    return {
      kind: 'ask',
      reason: store.loadError
        ? 'MCP approval settings unavailable. Please review this call.'
        : `MCP tool "${exec.name}" requires human approval before it runs (enabled in MCP Manager)`,
      displayReason,
    }
  }
  ctx.on('tools/pre-execute', async (exec, next) => {
    if (!exec?.name?.startsWith('mcp__')) return next()
    await history.ready
    try { if (history.enabled) history.start(exec, knownServerNames(ctx)) } catch { log('warn', 'History unavailable') }
    const decision = await decide(exec, next)
    const record = history.row(exec)
    if (record) record.gate = decision.kind
    return decision
  })
}
