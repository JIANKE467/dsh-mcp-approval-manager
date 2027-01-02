// Compare the public Hub catalog with a hypothetical replacement of just the
// localized title and description. This cannot predict the directory's edits.
// https://github.com/dshplugin/dsh-plugin-hub/blob/7c968fbbeaadca3fab440840112991f3e3228e7b/src/client/hooks/useCatalog.ts#L335-L355
import { readFile } from 'node:fs/promises'

const read = async path => JSON.parse(await readFile(path, 'utf8'))
const lang = process.argv[2] ?? 'zh'
if (!['zh', 'en'].includes(lang)) throw Error('Use zh or en')
const { name, repository } = await read('package.json')
const repo = repository.url.replace(/^git\+https:\/\/github.com\//, '').replace(/\.git$/, '')
const { meta } = await read('locale/' + lang + '.json')
async function fetchCatalog() {
  const response = await fetch('https://api.dsh-plugin.org/plugins.' + lang + '.json',
    { signal: AbortSignal.timeout(60000) })
  if (!response.ok) throw Error('HTTP ' + response.status)
  return response.json()
}
const rows = process.argv[3] ? await read(process.argv[3]) : await fetchCatalog()
const entry = rows.find(item => item.r?.repo?.toLowerCase() === repo.toLowerCase())
if (!entry || !entry.n || !entry.d) throw Error('Check the catalog format and repository name')
const draft = { ...entry, n: meta.title, d: meta.description }
const queries = lang === 'zh'
  ? ['MCP', 'MCP 管理器', 'MCP管理器', '权限管理', 'MCP 权限', 'MCP权限', '审批', '工具审批', '调用记录', '允许一次', 'OAuth']
  : ['MCP manager', 'MCP permissions', 'per tool', 'approval', 'MCP history', 'OAuth']
const matches = (plugin, query) => [plugin.n, plugin.d, ...(plugin.t ?? [])]
  .some(field => field.toLowerCase().includes(query.trim().toLowerCase()))
console.log(name, lang, entry.vr, entry.c, entry.n)
console.table(queries.map(query => ({
  query, catalog: matches(entry, query), simulated: matches(draft, query),
})))
