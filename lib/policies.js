/**
 * Durable per-tool approval policy store for MCP Manager.
 *
 * Policies are keyed by the model-facing tool name (for example
 * `mcp__server__tool`). A server rename therefore produces new tool names and
 * inherits switches only on explicit migration. Records for tools that are
 * currently offline are kept so the switch survives reconnects.
 *
 * Storage is a JSON file with a recovery copy in the current DSH
 * profile directory. Writes are serialized and atomically renamed into place.
 */

import { mkdir, readFile, rename, writeFile, rm } from 'node:fs/promises'
import { dirname } from 'node:path'
import { randomBytes } from 'node:crypto'
import { normalizeNote, parseMcpToolName } from './prompt.js'

export const POLICY_VERSION = 1

function validName(name) {
  return typeof name === 'string' && name.length > 0 && name.length <= 200
}

function sanitizeRecord(raw) {
  if (!raw || typeof raw !== 'object') return undefined
  const note = normalizeNote(raw.note)
  const enabled = raw.enabled === true
  return raw.inherit === true ? { enabled: false, inherit: true, note } : { enabled, note }
}

function decode(text) {
  const data = JSON.parse(text)
  const isMap = value => value && typeof value === 'object' && !Array.isArray(value)
  if (data?.version !== POLICY_VERSION || !isMap(data.tools)) throw new Error('invalid policy file')
  if (data.defaults !== undefined && !isMap(data.defaults)) throw new Error('invalid defaults')
  const defaults = new Map(Object.entries(data.defaults ?? {}))
  for (const [name, value] of defaults) {
    if ((name !== '*' && !/^[A-Za-z0-9_-]{1,32}$/.test(name)) || typeof value !== 'boolean') {
      throw new Error('invalid default rule')
    }
  }
  const tools = new Map()
  for (const [key, raw] of Object.entries(data.tools)) {
    if (!validName(key) || !key.startsWith('mcp__') || !isMap(raw) || typeof raw.enabled !== 'boolean' ||
      (raw.inherit !== undefined && (raw.inherit !== true || raw.enabled)) ||
      (raw.note !== undefined && (!isMap(raw.note) || Object.values(raw.note).some(v => typeof v !== 'string')))) {
      throw new Error('invalid approval setting')
    }
    const record = sanitizeRecord(raw)
    if (record) tools.set(key, record)
  }
  const displayNames = new Map()
  for (const [key, label] of Object.entries(data.displayNames ?? {})) {
    if (validName(key) && normalizeDisplayName(label)) displayNames.set(key, normalizeDisplayName(label))
  }
  return { tools, displayNames, defaults }
}

export async function atomicWrite(file, text) {
  const temp = `${file}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
  try {
    await writeFile(temp, text, { mode: 0o600, flag: 'wx' })
    await rename(temp, file)
  } finally {
    await rm(temp, { force: true }).catch(() => {})
  }
}

async function readOptional(file) {
  try { return await readFile(file, 'utf8') }
  catch (error) {
    if (error.code !== 'ENOENT') throw error
    return undefined
  }
}

export class PolicyStore {
  /** @param {string | undefined} file - absolute path of the policy file, or undefined for memory-only mode. */
  constructor(file) {
    this.file = file
    /** @type {Map<string, { enabled: boolean, note: { object: string, action: string, interaction: string } }>} */
    this.tools = new Map()
    this.defaults = new Map()
    /** Optional friendly server labels. The DSH server name stays the stable key. */
    this.displayNames = new Map()
    this.loadError = undefined
    this.backupFailed = false
    this.chain = Promise.resolve()
    this.ready = this.load()
  }

  async load() {
    if (!this.file) return
    let source
    try {
      source = await readOptional(this.file)
      if (source === undefined) {
        if (await readOptional(this.file + '.bak') === undefined) return
        throw new Error('missing policy file')
      }
      Object.assign(this, decode(source))
      // Seed the recovery copy for profiles created before 1.3.3.
      await this.#backup(source)
      return
    } catch (error) {
      this.loadError = error.message || 'policy read failed'
    }
    // Leave the original in place so a second restart cannot look like a fresh install.
    try {
      if (source !== undefined) {
        await writeFile(this.file + '.corrupt-' + Date.now() + '-' + randomBytes(4).toString('hex'), source, { flag: 'wx', mode: 0o600 })
      }
      const backup = await readOptional(this.file + '.bak')
      if (backup !== undefined) {
        Object.assign(this, decode(backup))
        this.canRestore = true
      }
      this.failedSource = source
    } catch { /* retain the lock until the owner repairs the file */ }
  }

  async #backup(text) {
    try {
      await atomicWrite(this.file + '.bak', text)
      this.backupFailed = false
    } catch { this.backupFailed = true }
  }

  async restore() {
    await this.ready
    if (!this.loadError || !this.canRestore || this.restoring) throw new Error('没有可恢复的策略备份')
    this.restoring = true
    try {
      if (await readOptional(this.file) !== this.failedSource) throw new Error('策略文件已变化，请重新加载插件')
      await this.#save(this.tools, this.displayNames)
      this.loadError = undefined
      this.canRestore = false
      this.failedSource = undefined
    } finally { this.restoring = false }
  }

  /** @param {string} name */
  get(name) {
    const record = this.tools.get(name)
    if (!record) return undefined
    return { enabled: record.enabled, note: { ...record.note } }
  }

  /** All records, sorted by tool name. */
  snapshot() {
    return [...this.tools.entries()]
      .map(([name, record]) => ({ name, enabled: record.enabled, note: { ...record.note } }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  /** Friendly label for a server, if one was saved. */
  getDisplayName(name) {
    return this.displayNames.get(name)
  }

  /**
   * Run one mutation against a copy of the map and commit it durably before
   * publishing the new in-memory state. Concurrent calls are serialized.
   * @param {(draft: Map<string, any>) => void} mutate
   */
  async #mutate(mutate) {
    await this.ready
    const run = this.chain.then(async () => {
      if (this.loadError) throw new Error('策略文件异常，请先恢复策略')
      const draft = new Map(this.tools)
      const draftNames = new Map(this.displayNames)
      const rules = new Map(this.defaults)
      mutate(draft, draftNames, rules)
      await this.#save(draft, draftNames, rules)
      this.defaults = rules
      this.tools = draft
      this.displayNames = draftNames
    })
    this.chain = run.catch(() => {})
    return run
  }

  async #save(tools, displayNames = this.displayNames, defaults = this.defaults) {
    if (!this.file) return
    const sorted = map => Object.fromEntries([...map].sort(([a], [b]) => a.localeCompare(b)))
    const text = JSON.stringify({
      version: POLICY_VERSION, tools: sorted(tools), displayNames: sorted(displayNames),
      ...(defaults.size ? { defaults: sorted(defaults) } : {}),
    }, null, 2) + '\n'
    await mkdir(dirname(this.file), { recursive: true })
    await atomicWrite(this.file, text)
    await this.#backup(text)
  }

  resolve(name, server) {
    const rule = this.tools.get(name)
    if (rule && !rule.inherit) return { enabled: rule.enabled, source: 'tool' }
    if (server && this.defaults.has(server)) return { enabled: this.defaults.get(server), source: 'server' }
    return { enabled: this.defaults.get('*') === true, source: 'global' }
  }

  async setDefault(name, enabled) {
    if ((name !== '*' && !/^[A-Za-z0-9_-]{1,32}$/.test(name)) ||
        (enabled !== null && typeof enabled !== 'boolean')) throw new Error('Invalid default')
    return this.#mutate((_tools, _labels, defaults) => {
      if (enabled === null) defaults.delete(name)
      else defaults.set(name, enabled)
    })
  }

  async inherit(name) {
    return this.#mutate(draft => {
      const note = draft.get(name)?.note
      if (note && Object.values(note).some(Boolean)) draft.set(name, { enabled: false, note, inherit: true })
      else draft.delete(name)
    })
  }

  exportRules() {
    return { version: POLICY_VERSION, tools: Object.fromEntries(this.tools), defaults: Object.fromEntries(this.defaults) }
  }

  async replaceRules(data) {
    if (!data || !Object.hasOwn(data, 'defaults') || Object.keys(data).some(k => !['tools','version','defaults'].includes(k))) {
      throw new Error('Invalid policy export')
    }
    const incoming = decode(JSON.stringify(data))
    return this.#mutate((draft, _names, defaults) => {
      draft.clear()
      defaults.clear()
      for (const [key, rule] of incoming.tools) draft.set(key, rule)
      for (const [key, rule] of incoming.defaults) defaults.set(key, rule)
    })
  }

  async setApproval(name, enabled) {
    await this.setApprovals([name], enabled)
    return this.get(name)
  }

  async setApprovals(names, enabled) {
    if (!names.length || !names.every(validName) || typeof enabled !== 'boolean') {
      throw new Error('invalid approval change')
    }
    await this.#mutate(draft => {
      for (const name of names) {
        const note = draft.get(name)?.note ?? normalizeNote()
        // Explicit direct use must survive future changes to a broader default.
        draft.set(name, { enabled, note })
      }
    })
  }

  serverTools(name, known) {
    return [...this.tools.keys()].filter(key => parseMcpToolName(key, known)?.server === name)
  }

  // Copy first, then switch DSH configuration and retire the old keys. Both
  // namespaces stay protected if DSH reloads tools during the editor call.
  async copyServer(from, to, known) {
    const keys = this.serverTools(from, known)
    if (!keys.length && !this.defaults.has(from)) return
    await this.#mutate((draft, _labels, defaults) => {
      if (defaults.has(from)) defaults.set(to, defaults.get(from))
      for (const key of keys) {
        const next = 'mcp__' + to + '__' + parseMcpToolName(key, known).rawName
        // DSH can hash shortened or normalized names using the original
        // upstream name, which is unavailable for an offline tool.
        if (next.length > 64 || /_[a-f0-9]{12}$/.test(key)) {
          throw new Error('DSH 可能重写此工具名，无法可靠迁移。请保留原标识，或取消迁移后重新配置审批')
        }
        if (!validName(next) || draft.has(next) || parseMcpToolName(next, [...known, to]).server !== to) {
          throw new Error('新工具名过长或与其他服务冲突，请换一个内部标识')
        }
        draft.set(next, draft.get(key))
      }
    })
  }

  async retireServer(name, known, clear, replacement) {
    const keys = clear ? this.serverTools(name, known) : []
    await this.#mutate((draft, labels, defaults) => {
      if (clear) defaults.delete(name)
      for (const key of keys) draft.delete(key)
      labels.delete(name)
      if (replacement) {
        const label = normalizeDisplayName(replacement.label)
        if (label) labels.set(replacement.name, label)
        else labels.delete(replacement.name)
      }
    })
  }

  /**
   * Save the optional prompt note. Empty note with no explicit override removes
   * the record entirely.
   * @param {string} name
   * @param {unknown} note
   */
  async setNote(name, note) {
    if (!validName(name)) throw new Error('invalid tool name')
    const clean = normalizeNote(note)
    await this.#mutate((draft) => {
      const current = draft.get(name)
      const enabled = current?.enabled === true
      const inherit = !current || current.inherit
      if (inherit && !Object.values(clean).some(Boolean)) draft.delete(name)
      else draft.set(name, { enabled, note: clean, ...(inherit ? { inherit: true } : {}) })
    })
    return this.get(name)
  }

  /** Forget the approval switch and note for one tool. */
  async remove(name) {
    if (!validName(name)) throw new Error('invalid tool name')
    await this.#mutate((draft) => { draft.delete(name) })
  }

  /**
   * Save a friendly server label. An empty label removes the override so the
   * UI falls back to the server's technical name.
   * @param {string} name
   * @param {string} label
   */
  async setDisplayName(name, label) {
    if (!validName(name)) throw new Error('invalid server name')
    const clean = normalizeDisplayName(label)
    await this.#mutate((_draft, draftNames) => {
      if (clean) draftNames.set(name, clean)
      else draftNames.delete(name)
    })
    return this.displayNames.get(name)
  }
}

function normalizeDisplayName(value) {
  if (typeof value !== 'string') return ''
  return Array.from(value.trim().replace(/\s+/g, ' ')).slice(0, 60).join('')
}
