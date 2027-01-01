import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PolicyStore } from '../lib/policies.js'

async function tempFile(t) {
  const dir = await mkdtemp(join(tmpdir(), 'mcpa-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return join(dir, 'nested', 'policies.json')
}

test('approval switch defaults off and survives a restart', async (t) => {
  const file = await tempFile(t)
  const first = new PolicyStore(file)
  await first.ready
  assert.equal(first.get('mcp__s__t'), undefined)

  await first.setApproval('mcp__s__t', true)
  assert.deepEqual(first.get('mcp__s__t'), {
    enabled: true, note: { object: '', action: '', interaction: '' },
  })
  assert.equal(first.get('mcp__s__other'), undefined)

  const second = new PolicyStore(file)
  await second.ready
  assert.equal(second.get('mcp__s__t').enabled, true)
  assert.equal(JSON.parse(await readFile(file, 'utf8')).version, 1)
})

test('notes and explicit direct use survive independently until reset', async (t) => {
  const file = await tempFile(t)
  const store = new PolicyStore(file)
  await store.setNote('mcp__s__t', { object: 'obj', action: 'act', interaction: 'impact' })
  assert.equal(store.get('mcp__s__t').enabled, false)
  await store.setApproval('mcp__s__t', true)
  assert.equal(store.get('mcp__s__t').enabled, true)
  await store.setApproval('mcp__s__t', false)
  assert.deepEqual(store.get('mcp__s__t').note, { object: 'obj', action: 'act', interaction: 'impact' })

  await store.setNote('mcp__s__t', { object: '', action: '', interaction: '' })
  assert.equal(store.get('mcp__s__t').enabled, false)
  await store.setDefault('*', true)
  assert.equal(store.resolve('mcp__s__t', 's').enabled, false)
  await store.inherit('mcp__s__t')
  assert.equal(store.resolve('mcp__s__t', 's').enabled, true)
  assert.equal(store.get('mcp__s__t'), undefined)
})

test('offline policy records stay until explicitly removed', async (t) => {
  const file = await tempFile(t)
  const store = new PolicyStore(file)
  await store.setApproval('mcp__gone__tool', true)
  const reopened = new PolicyStore(file)
  await reopened.ready
  assert.equal(reopened.snapshot().length, 1)
  await reopened.remove('mcp__gone__tool')
  assert.equal(reopened.snapshot().length, 0)
})

test('a corrupt policy file is preserved and the store starts empty', async (t) => {
  const file = await tempFile(t)
  const { mkdir } = await import('node:fs/promises')
  const { dirname } = await import('node:path')
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, '{ this is not json', 'utf8')
  const store = new PolicyStore(file)
  await store.ready
  assert.equal(store.get('mcp__s__t'), undefined)
  assert.ok(store.loadError)
  const names = await readdir(dirname(file))
  assert.ok(names.some(name => name.startsWith('policies.json.corrupt-')))
})

test('concurrent toggles serialize without losing updates', async (t) => {
  const file = await tempFile(t)
  const store = new PolicyStore(file)
  await Promise.all([
    store.setApproval('mcp__s__a', true),
    store.setApproval('mcp__s__b', true),
    store.setApproval('mcp__s__c', true),
  ])
  assert.equal(store.snapshot().length, 3)
  const reopened = new PolicyStore(file)
  await reopened.ready
  assert.deepEqual(reopened.snapshot().map(r => r.name), ['mcp__s__a', 'mcp__s__b', 'mcp__s__c'])
})

test('server display names survive restarts and can be cleared', async (t) => {
  const file = await tempFile(t)
  const store = new PolicyStore(file)
  await store.ready
  assert.equal(store.getDisplayName('files'), undefined)
  await store.setDisplayName('files', '  文件  助手  ')
  assert.equal(store.getDisplayName('files'), '文件 助手')
  await store.setApproval('mcp__files__read', true)

  const reopened = new PolicyStore(file)
  await reopened.ready
  assert.equal(reopened.getDisplayName('files'), '文件 助手')
  assert.equal(reopened.get('mcp__files__read').enabled, true)
  await reopened.setDisplayName('files', '')
  assert.equal(reopened.getDisplayName('files'), undefined)
  assert.equal(reopened.get('mcp__files__read').enabled, true)
})

test('failed batch write leaves the entire in-memory policy set unchanged', async t => {
  const file = await tempFile(t)
  const store = new PolicyStore(file)
  await store.setApproval('mcp__docs__one', true)
  const before = store.snapshot()
  const { mkdir } = await import('node:fs/promises')
  await rm(file)
  await mkdir(file)
  await assert.rejects(store.setApprovals(['mcp__docs__one', 'mcp__docs__two'], false))
  assert.deepEqual(store.snapshot(), before)
})
