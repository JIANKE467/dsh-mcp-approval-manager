// Read published source contracts without installing or running DSH packages.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const version = process.argv[2]
assert.ok(['0.3.0-rc.4', '0.4.0-rc.1'].includes(version))
function download(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      return execFileSync('curl', ['--fail','--silent','--show-error','--max-time','35',url], { maxBuffer: 16 * 1024 * 1024 })
    } catch (error) { if (attempt >= 3) throw error }
  }
}
const contracts = [
  ['dsh-mcp-manager', 'entry', ['toolLoading', 'on-demand', 'eager']],
  ['dsh-mcp-client', 'tool-loading', ['load_tools', 'guidance:', 'On-demand tools from MCP server', 'Before calling one, load it with']],
  ['dsh-tools', 'events', ['tools/pre-execute', 'tools/execute', 'tools/result']],
  ['dsh-user-approval', 'types', ['approval/asked', 'approval/decided', 'allowed-once', 'rejected', 'callId']],
  ['dsh-session', 'index', ['session/event']],
  ['dsh-agent', 'index', ['get(id:', 'list(']],
]
for (const [name,file,events] of contracts) {
  const base = 'https://registry.npmjs.org/@deepseek-ai'
  const {dist} = JSON.parse(download(base + '%2f' + name + '/' + version))
  assert.equal(dist.tarball, base + '/' + name + '/-/' + name + '-' + version + '.tgz')
  const input = download(dist.tarball)
  assert.equal('sha512-' + createHash('sha512').update(input).digest('base64'), dist.integrity)
  const source = execFileSync('tar', ['-xzOf','-', 'package/src/' + file + '.ts'], {input, encoding:'utf8'})
  for (const key of events) assert.ok(source.includes(key), name + ' missing ' + key)
  console.log(version, name, events.join(', '))
}
