import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const stable = /^\d+\.\d+\.\d+$/
const compare = (a,b) => a.localeCompare(b,'en',{numeric:true})

export function validate(pkg, index) {
  assert.equal(index.format, 1)
  const entry = index.plugins.find(p => p.name === pkg.name)
  assert.equal(entry.metadata.category,'tools')
  assert.ok(entry.description.en && entry.description.zh)
  assert.ok(entry.versions.length)
  let prev
  for (const item of entry.versions) {
    assert.match(item.version, stable)
    assert.equal(item.source.type,'npm')
    assert.ok(Number.isInteger(item.publishTimestamp) && item.publishTimestamp > 0)
    if (prev) assert.ok(compare(prev,item.version) > 0, 'Duplicate or unsorted version')
    prev = item.version
  }
  assert.ok(compare(pkg.version.split('-')[0], entry.versions[0].version) >= 0, 'Manifest behind index')
  return entry
}

export function sync(pkg,index,registry) {
  const entry = validate(pkg,index)
  const version = registry['dist-tags'].latest
  assert.match(version,stable)
  assert.equal(version,pkg.version,'Expected published stable version')
  const item = registry.versions[version]
  assert.equal(item.name,pkg.name)
  assert.equal(item.engines.dsh,pkg.engines.dsh)
  if (entry.versions[0].version === version) return false
  const publishTimestamp = Math.floor(Date.parse(registry.time[version])/1000)
  assert.ok(Number.isSafeInteger(publishTimestamp) && publishTimestamp > 0)
  entry.versions.unshift({version,publishTimestamp,source:{type:'npm'},engines:{dsh:item.engines.dsh}})
  validate(pkg,index)
  return true
}

async function main() {
  const path = 'market/index.json'
  const pkg = JSON.parse(await readFile('package.json','utf8'))
  const index = JSON.parse(await readFile(path,'utf8'))
  const entry = validate(pkg,index)
  console.log('Workspace',pkg.version,'· index',entry.versions[0].version)
  if (!process.argv.includes('--online') && !process.argv.includes('--sync')) return
  const response = await fetch('https://registry.npmjs.org/' + encodeURIComponent(pkg.name), { signal: AbortSignal.timeout(20000) })
  assert.ok(response.ok, 'npm unavailable')
  const registry = await response.json()
  if (process.argv.includes('--sync') && sync(pkg,index,registry)) {
    await writeFile(path, JSON.stringify(index,null,2) + '\n')
  }
  assert.equal(entry.versions[0].version, registry['dist-tags'].latest, 'Market index differs from npm latest')
  console.log('Registry and maintained index agree')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
