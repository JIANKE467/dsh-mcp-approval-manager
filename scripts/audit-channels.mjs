// Optional public read-only audit. Community listings have their own sync cycle.
import { readFile } from 'node:fs/promises'
import { validate } from './market.mjs'
const pkg = JSON.parse(await readFile('package.json','utf8'))
const index = JSON.parse(await readFile('market/index.json','utf8'))
const entry = validate(pkg,index)
const repo = pkg.repository.url.replace('git+https://github.com/','').replace(/\.git$/,'')
const registry = 'https://registry.npmjs.org/' + encodeURIComponent(pkg.name)
const community = 'https://dsh-plugin.org/zh/plugins/' + repo.toLowerCase()
const channels = [
  ['npm', registry + '/latest', text => JSON.parse(text).version],
  ['GitHub', 'https://api.github.com/repos/' + repo + '/releases/latest', text => JSON.parse(text).tag_name],
  ['Public index', 'https://api.github.com/repos/' + repo + '/contents/market/index.json?ref=main',
    text => JSON.parse(Buffer.from(JSON.parse(text).content, 'base64').toString('utf8')).plugins.find(item => item.name === pkg.name)?.versions[0]?.version],
  ['Community', community, text => text.match(/"softwareVersion"\s*:\s*"([^"]+)"/)?.[1]],
]
const expected = entry.versions[0].version
console.log('Local index', expected, entry.metadata.category)
for (const [channel,url,extract] of channels) {
  try {
    const res = await fetch(url, {signal:AbortSignal.timeout(18000)})
    if (!res.ok) throw Error('HTTP ' + res.status)
    const value = extract(await res.text())?.replace(/^v/,'')
    if (!value) throw Error('Version unavailable')
    console.log(channel, value, value === expected ? 'OK' : 'MISMATCH', url)
    if (value !== expected) process.exitCode = 1
  } catch (error) {
    console.error(channel, 'UNVERIFIED', error.message, url)
    process.exitCode = 1
  }
}
