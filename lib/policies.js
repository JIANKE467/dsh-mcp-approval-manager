/**
 * Durable per-tool approval policy store for MCP Manager.
 *
 * Policies are keyed by the model-facing tool name (for example
 * `mcp__server__tool`). A server rename therefore produces new tool names and
 * never silently inherits an old approval switch. Records for tools that are
 * currently offline are kept so the switch survives reconnects.
 *
 * Storage is one small JSON file owned by this plugin in the current DSH
 * profile directory. Writes are serialized and atomically renamed into place.
 */

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { randomBytes } from 'node:crypto'
import { normalizeNote } from './prompt.js'

export const POLICY_VERSION = 1

function validName(name) {
  return typeof name === 'string' && name.length > 0 && name.length <= 200
}

function sanitizeRecord(raw) {
  if (!raw || typeof raw !== 'object') return undefined
  const note = normalizeNote(raw.note)
  const enabled = raw.enabled === true
  if (!enabled && !note.object && !note.action && !note.interaction) return undefined
  return { enabled, note }
}

export class PolicyStore {
  /** @param {string | undefined} file - absolute path of the policy file, or undefined for memory-only mode. */
  constructor(file) {
    this.file = file
    /** @type {Map<string, { enabled: boolean, note: { object: string, action: string, interaction: string } }>} */
    this.tools = new Map()
    /** Optional friendly server labels. The DSH server name stays the stable key. */
    this.displayNames = new Map()
    this.loadError = undefined
    this.lastWriteError = undefined
    this.chain = Promise.resolve()
    this.ready = this.load()
  }

  async load() {
    if (!this.file) return
    try {
      const text = await readFile(this.file, 'utf8')
      const parsed = JSON.parse(text)
      if (!parsed || typeof parsed !== 'object' || parsed.version !== POLICY_VERSION) {
        throw new Error('unrecognized policy file version')
      }
      const source = parsed.tools && typeof parsed.tools === 'object' ? parsed.tools : {}
      for (const [name, record] of Object.entries(source)) {
        if (!validName(name)) continue
        const clean = sanitizeRecord(record)
        if (clean !== undefined) this.tools.set(name, clean)
      }
      const names = parsed.displayNames && typeof parsed.displayNames === 'object' ? parsed.displayNames : {}
      for (const [name, label] of Object.entries(names)) {
        if (!validName(name) || typeof label !== 'string') continue
        const clean = normalizeDisplayName(label)
        if (clean) this.displayNames.set(name, clean)
      }
    } catch (error) {
      if (error && error.code === 'ENOENT') return
      this.loadError = error instanceof Error ? error.message : String(error)
      // Preserve a corrupt file for recovery instead of silently overwriting it.
      if (this.file) {
        try {
          await rename(this.file, `${this.file}.corrupt-${Date.now()}`)
        } catch { /* ignore */ }
      }
    }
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
      const draft = new Map(this.tools)
      const draftNames = new Map(this.displayNames)
      mutate(draft, draftNames)
      await this.#save(draft, draftNames)
      this.tools = draft
      this.displayNames = draftNames
    })
    this.chain = run.catch(() => {})
    return run
  }

  async #save(tools, displayNames = this.displayNames) {
    if (!this.file) return
    const toolsObject = {}
    for (const [name, record] of [...tools.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      toolsObject[name] = record
    }
    const namesObject = {}
    for (const [name, label] of [...displayNames.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      namesObject[name] = label
    }
    const text = `${JSON.stringify({ version: POLICY_VERSION, tools: toolsObject, displayNames: namesObject }, null, 2)}\n`
    await mkdir(dirname(this.file), { recursive: true })
    const temp = `${this.file}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
    await writeFile(temp, text, 'utf8')
    await rename(temp, this.file)
  }

  /**
   * Set the per-tool approval switch.
   * @param {string} name
   * @param {boolean} enabled
   */
  async setApproval(name, enabled) {
    if (!validName(name)) throw new Error('invalid tool name')
    await this.#mutate((draft) => {
      const current = draft.get(name)
      const note = current ? { ...current.note } : { object: '', action: '', interaction: '' }
      if (enabled) draft.set(name, { enabled: true, note })
      else if (note.object || note.action || note.interaction) draft.set(name, { enabled: false, note })
      else draft.delete(name)
    })
    return this.get(name)
  }

  /**
   * Save the optional prompt note. Empty note plus a disabled switch removes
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
      if (!enabled && !clean.object && !clean.action && !clean.interaction) draft.delete(name)
      else draft.set(name, { enabled, note: clean })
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
