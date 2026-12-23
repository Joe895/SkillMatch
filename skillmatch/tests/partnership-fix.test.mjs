import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomInt} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import vm from 'node:vm'

test('Partnership v0.9.3: exact pages, nine-digit IDs, global duplicates, live approval and legacy preservation', async()=>{
 const data=mkdtempSync(join(tmpdir(),'sm-partner-fix-'))
 const port=randomInt(40001,43000),base='http://127.0.0.1:'+port
 const proc=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),SKILLMATCH_DATA:data},stdio:'inherit'})
 const delay=ms=>new Promise(r=>setTimeout(r,ms))
 function client(){
  let cookie=''
  return async(path,body,status=200)=>{
   const r=await fetch(base+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{Cookie:cookie,...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)})
   cookie=r.headers.get('set-cookie')?.split(';')[0]||cookie
   const d=await r.json();assert.equal(r.status,status,JSON.stringify(d));return d
  }
 }
 try{
  for(let i=0;i<80;i++){try{await fetch(base);break}catch{await delay(100)}}
  const joe=client(),el=client(),pw='SkillMatchDemo!2026'
  await joe('login',{email:'admin@skillmatch.demo',password:pw})
  await el('login',{email:'elijah@skillmatch.demo',password:pw})
  // Simulate an existing v0.9.2 database record with an old-style ID.
  const db=new DatabaseSync(join(data,'skillmatch.sqlite'))
  db.prepare('INSERT INTO work VALUES(?,?,?,?)').run('LEGACY-01','Joe',997,new Date().toISOString());db.close()
  const saved=await joe('partners',{rows:[{ref:'123456789',pages:'10'},{ref:'012345678',pages:'10.5'},{ref:'123456780',pages:'0.03'}]})
  assert.deepEqual(saved.recorded,[{ref:'123456789',pages:1000},{ref:'012345678',pages:1050},{ref:'123456780',pages:3}])
  const p=await el('partners')
  assert.equal(p.list.find(x=>x.ref==='123456789').pages,1000)
  assert.equal(p.list.find(x=>x.ref==='012345678').pages,1050)
  assert.equal(p.list.find(x=>x.ref==='LEGACY-01').pages,997)
  for(const ref of ['12345678','1234567890','12345678A','1234-5678','1234 5678','１２３４５６７８９','12.345678',123456781]){
   await joe('partners',{rows:[{ref,pages:'10'}]},400)
  }
  for(const pages of ['0','-1','10.001','ten'])await joe('partners',{rows:[{ref:'222222222',pages}]},400)
  await el('partners',{rows:[{ref:'123456789',pages:'1'}]},409)
  await joe('partners',{rows:[{ref:'222222222',pages:'1'},{ref:'222222222',pages:'1'}]},409)
  await joe('partners',{rows:[{ref:'222222222',pages:'1'},{ref:'ABC123456',pages:'1'}]},400)
  assert.equal((await el('partners')).list.length,4)
  // Corrections of previously logged values remain subject to approval.
  await joe('partners',{kind:'Correction',ref:'LEGACY-01',before:997,pages:'10',note:'Corrected recorded total'})
  let latest=await el('partners')
  const correction=latest.log.at(-1)
  assert.equal(correction.values.pages,1000)
  assert.equal(latest.list.find(x=>x.ref==='LEGACY-01').pages,997)
  assert.ok((await el('dashboard')).notifications.some(x=>x.title==='Partnership approval required'&&x.body.includes('LEGACY-01')))
  await joe('partners',{id:correction.id,decision:'Yes'},403)
  // Execute the frontend approval polling callback against the live API using VM DOM stubs.
  const filterFields=Object.fromEntries(['q','partner','show','from','to'].map(name=>[name,{value:'stale'}]))
  const filterForm={id:'v8filter',elements:{namedItem:name=>filterFields[name]}}
  const register={innerHTML:'',focused:0,scrolled:0,focus(){this.focused++},scrollIntoView(){this.scrolled++}},timers=[],approvals={innerHTML:''},headline={textContent:''},banner={insertAdjacentHTML(){}},app={},modal={querySelector(){return null}}
  const ctx=vm.createContext({console,localStorage:{getItem(){return null},setItem(){}},fetch:async(url,opts)=>{
   const response=await el(url.replace('/api/',''),opts.body?JSON.parse(opts.body):undefined)
   return {ok:true,json:async()=>response}
  },document:{hidden:false,querySelector:q=>({'#app':app,'#modal-root':modal,'#partner-approvals8':approvals,'#reg8':register,'#v8filter':filterForm,'.banner8 h2':headline,'.banner8':banner}[q]||null),addEventListener(){}},window:{addEventListener(){},scrollTo(){}},history:{pushState(){},replaceState(){}},location:{hash:''},setInterval(fn,interval){timers.push({fn,interval})},clearInterval(){}})
  const run=x=>vm.runInContext(x,ctx)
  run(readFileSync('public/app.js','utf8').trim().slice(0,-7))
  run("S.me={id:'test',role:'admin'};S.page='partners';CACHE.partners="+JSON.stringify({...p,log:[]})+";CACHE.partnerPending=CACHE.partners")
  // Every five seconds the live approval area updates without re-rendering the work-entry form.
  const poll=timers.find(t=>t.interval===5000);assert.ok(poll)
  await poll.fn()
  assert.match(approvals.innerHTML,/Action required: 1 request awaiting your approval/)
  assert.match(approvals.innerHTML,/9.97 pages → 10 pages/)
  assert.match(approvals.innerHTML,/Approve/)
  await el('partners',{id:correction.id,decision:'Yes'})
  await poll.fn()
  assert.equal(approvals.innerHTML,'')
  assert.equal((await joe('partners')).list.find(x=>x.ref==='LEGACY-01').pages,1000)
  await el('partners',{rows:[{ref:'222222222',pages:'10.5'}]})
  await el('partners',{kind:'Add pages',ref:'222222222',before:1050,pages:'0.5',note:'Extra work'})
  latest=await joe('partners')
  const add=latest.log.at(-1)
  assert.equal(add.values.pages,1100)
  assert.equal(latest.list.find(x=>x.ref==='222222222').pages,1050)
  await joe('partners',{id:add.id,decision:'Yes'})
  assert.equal((await el('partners')).list.find(x=>x.ref==='222222222').pages,1100)
  // Both partners see the same orders, grouped by actual owner. Each sees their own first.
  const joeView=await joe('partners'),elView=await el('partners')
  const render=view=>run('CACHE.partners='+JSON.stringify(view)+';register8(CACHE.partners.list)')
  function owners(html){
   return [...html.matchAll(/data-owner="(Joe|Elijah)"/g)].map(m=>m[1])
  }
  function section(html,name){
   return html.split('data-owner="'+name+'"')[1].split('</section>')[0]
  }
  let html=render(joeView)
  assert.deepEqual(owners(html),['Joe','Elijah'])
  assert.match(section(html,'Joe'),/123456789/)
  assert.match(section(html,'Joe'),/012345678/)
  assert.match(section(html,'Joe'),/LEGACY-01/)
  assert.doesNotMatch(section(html,'Joe'),/222222222/)
  assert.match(section(html,'Joe'),/x8:addpages:123456789/)
  assert.match(section(html,'Elijah'),/222222222/)
  assert.doesNotMatch(section(html,'Elijah'),/123456789|x8:addpages|x8:correct|x8:change/)
  html=render(elView)
  assert.deepEqual(owners(html),['Elijah','Joe'])
  assert.match(section(html,'Elijah'),/x8:addpages:222222222/)
  assert.doesNotMatch(section(html,'Joe'),/x8:addpages|x8:correct|x8:change/)
  await run("submit8({id:'v8filter'},{show:'All',partner:'Joe',q:'012345678',from:'',to:''})")
  assert.deepEqual(owners(register.innerHTML),['Joe'])
  assert.match(register.innerHTML,/012345678/)
  assert.doesNotMatch(register.innerHTML,/222222222/)
  assert.equal(run('CACHE.filtered.length'),1)
  await run("submit8({id:'v8filter'},{show:'All',partner:'Both',q:'not found',from:'',to:''})")
  assert.deepEqual(owners(register.innerHTML),['Elijah','Joe'])
  assert.equal(register.innerHTML.match(/No matching orders/g).length,2)
  assert.equal(run('CACHE.filtered.length'),0)
  // Summary shortcuts are real buttons using the same filter and export state.
  const stats=run('partners8(CACHE.partners)')
  for(const owner of ['Joe','Elijah','Both'])assert.match(stats,new RegExp('data-act="x8:register:'+owner+'"'))
  assert.equal((stats.match(/class="partner-stat8"/g)||[]).length,3)
  for(const view of [joeView,elView]){
   render(view)
   for(const owner of ['Joe','Elijah','Both']){
    filterFields.q.value='no matching ID'
    filterFields.show.value='Cancelled'
    filterFields.from.value='2099-01-01'
    await run("action('x8:register:"+owner+"',{})")
    assert.deepEqual(owners(register.innerHTML),owner==='Both'?[view.me,view.me==='Joe'?'Elijah':'Joe']:[owner])
    assert.equal(filterFields.partner.value,owner)
    assert.equal(filterFields.q.value,'')
    assert.equal(filterFields.show.value,'All')
    assert.equal(filterFields.from.value,'')
    assert.equal(filterFields.to.value,'')
    assert.equal(run('CACHE.filtered.length'),owner==='Both'?view.list.length:view.list.filter(r=>r.who===owner).length)
   }
  }
  assert.equal(register.focused,6)
  assert.equal(register.scrolled,6)
  assert.equal(run("pcHundredths8('10')"),1000)
  assert.equal(run("pcHundredths8('10.5')"),1050)
  assert.equal(run("pcHundredths8('9.97')"),997)
  assert.equal(run("parsePartnerRows8('Order 123456789 - 10 pages')[0].pages"),'10')
  assert.throws(()=>run("parsePartnerRows8('123456789 10\\nABC123456 10')"),/Line 2/)
  assert.throws(()=>run("parsePartnerRows8('123456789 10\\n123456789 10')"),/Duplicate order ID/)
 }finally{proc.kill();await delay(150);rmSync(data,{recursive:true,force:true})}
})
