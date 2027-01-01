// The global panel may not have a session binding. Never infer a current
// session from the first agent in a multi-session registry.
export function sessionMode(ctx, id) {
  if (!id) return 'unknown'
  try {
    const agent = ctx.get('agents')?.get?.(id)
    const approval = ctx.get('approval')
    if (!agent?.session || !approval) return 'unknown'
    const policy = approval.overrideOf?.(agent.session) ?? approval.config?.policy
    return policy === 'never' || policy === 'ask' ? policy : 'unknown'
  } catch { return 'unknown' }
}
