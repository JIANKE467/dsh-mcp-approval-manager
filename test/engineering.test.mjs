import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { History } from '../lib/history.js'
import { localizeReply } from '../lib/messages.js'
import { validate, sync } from '../scripts/market.mjs'

test('index advances once for a published stable version, never for a candidate or mismatched package', () => {
  const pkg = { name:'demo', version:'1.2.0', engines:{dsh:'test'} }
  const index = {format:1,plugins:[{name:'demo',metadata:{category:'tools'},description:{en:'x',zh:'y'},
    versions:[{version:'1.1.0',publishTimestamp:1,source:{type:'npm'}}]}]}
  const registry = { 'dist-tags':{ latest:'1.2.0' }, versions:{'1.2.0':pkg},time:{'1.2.0':'2026-12-01T00:00:00Z'} }
  assert.throws(() => sync({...pkg,version:'1.2.0-rc.1'}, index,registry))
  assert.throws(() => sync({...pkg,engines:{dsh:'other'}},index,registry))
  assert.equal(sync(pkg,index,registry),true)
  assert.equal(sync(pkg,index,registry),false)
  assert.equal(validate(pkg,index).versions.length,2)
  index.plugins[0].versions.reverse()
  assert.throws(() => validate(pkg,index))
})

test('English and Chinese UI keys and interpolation fields match', async () => {
  let dict
  const code = await readFile(new URL('../client.js',import.meta.url),'utf8')
  const ctx = { effect:fn=>fn(),locale:{bind:()=>()=>'',register:(_,d)=>{dict=d}},slots:{inject(){}} }
  runInNewContext(code,{window:{__ModuleLoader__:{load:entry=>entry.factory(()=>({})).apply(ctx)}}})
  const fields = str => (str.match(/(?<!\{)\{\w+\}(?!\})/g) || []).sort()
  assert.deepEqual(Object.keys(dict.zh).sort(),Object.keys(dict.en).sort())
  for (const key of Object.keys(dict.zh)) assert.deepEqual(fields(dict.zh[key]),fields(dict.en[key]),key)
  for (const [,key] of code.matchAll(/\bt\('([a-zA-Z0-9_-]+)'\s*[,)]/g)) assert.ok(dict.en[key],key)
})

test('English import diagnostics preserve user data and warn about literal secrets', () => {
  const data=localizeReply({ok:true,errors:[{path:'url',message:'url 不是有效的 URL'}],warnings:[],
    servers:[{name:'中文',warnings:['部分请求头将以明文写入配置']}]})
  assert.equal(data.servers[0].name,'中文')
  assert.match(data.servers[0].warnings[0],/Literal secrets/)
  assert.match(data.errors[0].message,/HTTPS/)
})

test('history expires old records when disabled, enforces a row cap and preserves damaged files', async t => {
  const dir=await mkdtemp(join(tmpdir(),'history-test-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=join(dir,'history.json')
  const row={server:"docs",status:"success",approval:"direct",args:[],duration:1}
  const rows=Array.from({length:2001},(_,i)=>({...row,time:Date.now()-i,tool:'sample'+i}))
  rows.push({...row,time:0,tool:'expired'})
  await writeFile(file,JSON.stringify({days:7,enabled:false,rows}))
  const history=new History(file)
  const loaded=await history.list()
  assert.equal(loaded.rows.length,2000)
  assert.equal(loaded.rows[0].tool,'sample2000')
  assert.equal(JSON.parse(await readFile(file)).rows.length,2000)
  await writeFile(file,'broken')
  const bad=new History(file)
  assert.equal((await bad.list()).failed,true)
  await assert.rejects(bad.configure({enabled:true,days:30}))
  assert.equal(await readFile(file,'utf8'),'broken')
})

test('both marketplace locales match the plugin metadata and foreground tool permissions', async () => {
  const read = async path => JSON.parse(await readFile(new URL('../' + path, import.meta.url), 'utf8'))
  const pkg = await read('package.json')
  const entry = validate(pkg, await read('market/index.json'))
  for (const lang of ['zh','en']) {
    const { meta } = await read('locale/' + lang + '.json')
    assert.equal(meta.title, entry.title[lang])
    assert.equal(meta.description, entry.description[lang])
    const phrases = lang === 'zh' ? ['MCP 权限管理', '工具审批', '完全权限'] : ['MCP permissions', 'per tool', 'Full access']
    for (const phrase of phrases) assert.ok(meta.description.includes(phrase), phrase)
  }
})
