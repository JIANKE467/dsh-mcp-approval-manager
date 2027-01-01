// Only tool metadata and a bounded argument shape are persisted. No values,
// call IDs, session IDs, authorization URLs, response bodies or error text.
import { readFile, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { atomicWrite } from './policies.js'
import { isSensitiveKey, parseMcpToolName } from './prompt.js'

function shape(args) {
  const fields = []
  for (const [key, value] of Object.entries(args ?? {}).slice(0, 16)) {
    if (isSensitiveKey(key) || !/^[a-zA-Z_][\w-]{0,39}$/.test(key)) fields.push('[redacted]')
    else fields.push(key + ': ' + (Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value))
  }
  return fields
}

const outcomes = ['allowed-once', 'rejected', 'cancelled', 'unavailable']

// Reject unknown fields on disk rather than forwarding them to JSON exports.
function validRow(row) {
  return row && typeof row.server === 'string' && typeof row.tool === 'string' &&
    Number.isSafeInteger(row.time) && (row.duration === null || Number.isSafeInteger(row.duration)) &&
    ['blocked', 'success', 'failed'].includes(row.status) &&
    ['unknown', 'direct', ...outcomes].includes(row.approval) &&
    Array.isArray(row.args) && row.args.length <= 16 &&
    row.args.every(arg => typeof arg === 'string' &&
      (arg === '[redacted]' || /^[a-zA-Z_][\w-]{0,39}: (string|number|boolean|null|array|object|undefined|bigint|symbol|function)$/.test(arg))) &&
    Object.keys(row).every(key => ['server', 'tool', 'time', 'approval', 'args', 'status', 'duration'].includes(key))
}

export class History {
  constructor(file, warn = () => {}) {
    this.file = file
    this.warn = warn
    this.enabled = false
    this.days = 30
    this.rows = []
    this.pending = new Map()
    this.questions = new Map()
    this.ready = this.load().catch(() => { this.failed = true; this.enabled = false; this.rows = []; warn() })
    this.queue = this.ready
  }

  async load() {
    if (!this.file) return
    let data
    try { data = JSON.parse(await readFile(this.file, 'utf8')) }
    catch (err) { if (err.code === 'ENOENT') return; throw err }
    if (typeof data.enabled !== 'boolean' || !Array.isArray(data.rows) ||
        !data.rows.every(validRow) || ![7, 30, 90].includes(data.days)) throw Error('Invalid history')
    this.enabled = data.enabled === true
    this.days = data.days
    this.rows = data.rows
    if (this.prune()) await this.write()
  }

  prune() {
    const before = this.rows.length
    const cutoff = Date.now() - this.days * 86400000
    this.rows = this.rows.filter(row => row.time >= cutoff).slice(-2000)
    return this.rows.length !== before
  }

  async write() {
    if (!this.file) return
    await mkdir(dirname(this.file), { recursive: true })
    await atomicWrite(this.file, JSON.stringify({ enabled: this.enabled, days: this.days, rows: this.rows }))
  }

  save() {
    const task = this.queue.then(() => this.write())
    this.queue = task.catch(() => { this.failed = true; this.enabled = false; this.warn() })
    return task
  }

  async configure({ enabled, days, clear = false }) {
    await this.ready
    if (this.failed || typeof clear !== 'boolean' || typeof enabled !== 'boolean' || ![7, 30, 90].includes(days)) throw Error('Invalid history settings')
    if (!enabled || clear) { this.pending.clear(); this.questions.clear() }
    this.enabled = enabled
    this.days = days
    if (clear) this.rows = []
    this.prune()
    await this.save()
  }

  async list() {
    await this.ready
    if (!this.failed && this.prune()) await this.save()
    return { enabled: this.enabled, days: this.days, failed: Boolean(this.failed), rows: [...this.rows].reverse() }
  }

  key(session, id) {
    return JSON.stringify([session?.id ?? null, id])
  }

  start(exec, names) {
    if (!this.enabled || !exec.callId || !exec.name?.startsWith('mcp__')) return
    const key = this.key(exec.agent?.session, exec.callId)
    const { server, rawName } = parseMcpToolName(exec.name, names)
    if (this.pending.size >= 2048) this.pending.delete(this.pending.keys().next().value)
    this.pending.set(key, { time: Date.now(), server: server ?? '', tool: rawName,
      args: shape(exec.arguments), approval: 'unknown' })
  }

  session(session, { type, data }) {
    if (!this.enabled) return
    const question = this.key(session, data?.id)
    if (type === 'approval/asked' && data?.callId) {
      const key = this.key(session, data.callId)
      const row = this.pending.get(key)
      if (!row) return
      if (this.questions.size >= 2048) this.questions.delete(this.questions.keys().next().value)
      this.questions.set(question, key)
      row.asked = true
    }
    if (type === 'approval/decided') {
      const row = this.pending.get(this.questions.get(question))
      this.questions.delete(question)
      if (row && outcomes.includes(data.outcome)) row.approval = data.outcome
    }
  }

  row(exec) { return this.enabled ? this.pending.get(this.key(exec.agent?.session, exec.callId)) : undefined }

  dispatch(exec) {
    const row = this.row(exec)
    if (row) {
      row.started = Date.now()
      if (!row.asked && row.gate === 'allow') row.approval = 'direct'
    }
  }

  finish(exec, result) {
    const row = this.row(exec)
    if (!row || !this.enabled) return
    this.pending.delete(this.key(exec.agent?.session, exec.callId))
    const { time, server, tool, approval, args, started } = row
    this.rows.push({ time, server, tool, approval, args,
      status: started === undefined ? 'blocked' : result.isError ? 'failed' : 'success',
      duration: started === undefined ? null : Math.max(0, Date.now() - started) })
    this.prune()
    this.save().catch(() => {})
  }

  bind(ctx) {
    const observe = fn => (...args) => { try { fn(...args) } catch { this.warn() } }
    ctx.on('session/event', observe((session, event) => {
      if (event.type === 'approval/asked' || event.type === 'approval/decided') this.session(session, event)
    }), { global: true })
    ctx.on('tools/execute', (exec, next) => {
      try { this.dispatch(exec) } catch { this.warn() }
      return next()
    })
    ctx.on('tools/result', observe((exec, result) => this.finish(exec, result)))
    ctx.effect?.(() => {
      const timer = setInterval(() => {
        if (!this.failed && this.prune()) this.save().catch(() => {})
      }, 3600000)
      timer.unref?.()
      return () => { clearInterval(timer); return this.queue }
    }, 'MCP history retention')
  }
}
