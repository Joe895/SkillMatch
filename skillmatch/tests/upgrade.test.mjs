import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { randomInt } from 'node:crypto';
const port=randomInt(39020,40000),base='http://127.0.0.1:'+port;
const data=mkdtempSync(join(tmpdir(),'sm-test-'));
function client(){let cookie='';return async(path,body,expected=200)=>{const r=await fetch(base+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{...(cookie?{Cookie:cookie}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];let d=await r.json();assert.equal(r.status,expected,`${path}: ${JSON.stringify(d)}`);return d}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
import {timing,cycle} from '../operations.mjs'
test('EAT cutoffs include the exact cutoff, carry forward across calendar years',()=>{
 for(const [date,target] of [['2026-12-05T15:00:00Z','2026-12-05'],['2026-12-05T15:00:00.001Z','2026-12-20'],['2026-12-20T15:00:00Z','2026-12-20'],['2026-12-20T15:00:01Z','2027-01-05'],['2026-12-31T23:59:00Z','2027-01-05'],['2027-01-06T00:00:00Z','2027-01-20']])assert.equal(cycle(date),target)
})
test('Posted urgency, split clocks, and extension bands',()=>{
 for(const [hours,urgent,minutes] of [[1,true,0],[2,true,0],[2.01,false,0],[9.99,false,0],[10,false,60],[24,false,60],[25,false,120],[72,false,180]]){
 const t=timing(0,hours*3600000);assert.equal(t.urgent,urgent);assert.equal(t.allowance,minutes);assert.equal(Date.parse(t.due),Math.floor(hours*3600000*85/100))
 }
})
test('Shared register, privacy, job limits, direct delivery, revision hold and two-party decisions',async()=>{
 const preload=`import {registerHooks} from 'node:module'; registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url.endsWith('/operations.mjs'))return {...r,source:String(r.source).replaceAll('cycle(now())',"cycle('2099-01-01')")};return r}})`
 const proc=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(preload),'server.mjs'],{env:{...process.env,PORT:String(port),SKILLMATCH_DATA:data},stdio:'inherit'})
 try{
 for(let i=0;i<60;i++){try{await fetch(base);break}catch{await wait(100)}}
 const [joe,el,w,c,s]=Array.from({length:5},client)
 const pw='SkillMatchDemo!2026'
 async function login(fn,name){return (await fn('login',{email:name+'@skillmatch.demo',password:pw})).user}
 await login(joe,'admin');await login(el,'elijah');const writer=await login(w,'writer');await login(c,'customer');await login(s,'support')
 for(const fn of [w,c,s])await fn('partners',undefined,403)
 const x={ref:'430791088',pages:'22'},ref='431196389'
 await joe('partners',{rows:[x]})
 await el('partners',{rows:[{...x,ref:'100000001'},x]},409)
 assert.equal((await el('partners')).list.length,1)
 await el('partners',{rows:[{ref,pages:'9.97'}]})
 assert.equal((await joe('partners')).gap,1203)
 assert.ok(!('cents' in (await el('partners')).list[0]))
 await joe('partners',{kind:'Shared',ref:x.ref,joePages:4,elijahPages:1,note:'Old request'},400)
 const fix={kind:'Correction',ref,pages:'10',note:'Entered wrong value'}
 await joe('partners',fix,403)
 await el('partners',fix)
 const eid=(await joe('partners')).log[0].id
 await el('partners',{decision:'Yes',id:eid},403)
 assert.equal((await joe('partners')).gap,1203)
 await joe('partners',{decision:'Yes',id:eid})
 assert.equal((await el('partners')).gap,1200)
 const add={kind:'Add pages',ref,pages:'2',before:1000,note:'Client requested more'}
 await el('partners',add)
 await el('partners',add,409)
 let proposal=(await joe('partners')).log.at(-1)
 assert.equal(proposal.values.pages,1200)
 assert.equal((await el('partners')).gap,1200)
 await joe('partners',{decision:'No',id:proposal.id})
 assert.equal((await joe('partners')).gap,1200)
 await el('partners',add)
 proposal=(await joe('partners')).log.at(-1)
 await joe('partners',{decision:'Yes',id:proposal.id})
 await joe('partners',{decision:'Yes',id:proposal.id},403)
 await el('partners',add,409)
 assert.equal((await el('partners')).gap,1000)
 await el('partners',{rows:[{ref:'100000002',pages:'10'}]})
 assert.equal((await el('partners')).gap,0)
 await el('partners',{kind:'Outsourced',ref:'100000002',note:'Writer completed this'})
 const proposed=(await joe('partners')).log.at(-1)
 await joe('partners',{decision:'Yes',id:proposed.id})
 assert.equal((await el('partners')).gap,1000)
 await joe('partners',{rows:[{...x,ref:'100000003',pages:'1.001'}]},400)
 const job={ext:'test101',pages:'4.5',rate:250,title:'Company brief',subject:'Business',service:'Proofreading',scope:'Review the file',writer:writer.id,notes:'secret',due:new Date(Date.now()+86400000).toISOString(),attachments:[{name:'private.txt',content:'YWJj',private:true}]}
 await joe('jobs',{jobs:[{...job,rate:251}]},400)
 const ep='orders/'+(await joe('jobs',{jobs:[job]})).ids[0]
 await el('jobs',{jobs:[job]},409)
 for(const fn of [s,c])await fn(ep,undefined,403)
 const d=await w(ep)
 assert.equal(d.files.length,0);assert.equal(d.order.job,undefined);assert.equal(d.order.schedule,undefined);assert.equal(d.order.comp,112500)
 await w(ep+'/accept',{});await w(ep+'/extend',{minutes:30,reason:'Extra sources'})
 await w(ep+'/extend',{minutes:31,reason:'Extra sources'},400)
 assert.equal((await el(ep)).order.schedule.used,30)
 const body='joe@example.invalid'
 await w(ep+'/message',{body});assert.equal((await el(ep)).messages[0].body,body)
 const f={name:'work.txt',content:Buffer.from(body).toString('base64'),kind:'final'}
 await w(ep+'/upload',f)
 assert.equal((await joe(ep)).order.status,'Delivered');assert.equal((await joe(ep)).qa.length,0)
 assert.equal((await w('invoices')).bills.some(x=>x.personal),false)
 const before=(await w('finance')).balance
 await joe(ep+'/approve',{});assert.equal((await w('finance')).balance,before+112500)
 await el(ep+'/revision',{reason:'Check sources'});assert.equal((await w('finance')).balance,before)
 await w(ep+'/upload',f);await joe(ep+'/approve',{})
 assert.equal((await w('finance')).balance,before+112500)
 const urgent={...job,ext:'fast',rate:300,due:new Date(Date.now()+7200000).toISOString()}
 const up='orders/'+(await el('jobs',{jobs:[urgent]})).ids[0]
 assert.equal((await w(up)).order.urgent,true)
 await w(up+'/accept',{});await w(up+'/extend',{minutes:1,reason:'urgent'},400)
 const w2=await login(client(),'writer2')
 const split={...job,ext:'split',second:w2.id,split:60,secondScope:'Second part'}
 await joe('jobs',{jobs:[split]})
 const both=(await el('dashboard')).orders.filter(o=>o.job?.ext==='split')
 assert.equal(both.length,2);assert.deepEqual(both.map(x=>x.comp).sort(),[45000,67500])
 await joe('invoices',{action:'Schedule',enabled:true,password:'wrong'},403)
 await joe('invoices',{action:'Schedule',enabled:true,password:pw})
 assert.equal((await el('invoices')).automatic,true)
 const screen=await w('invoices')
 const chosen=screen.bills.filter(x=>x.personal&&x.status==='Ready')
 assert.equal(chosen.length,1);const bill=chosen[0];assert.equal(bill.amount,112500)
 const payment={id:bill.id,action:'Manual',password:pw,amount:'1125.00',method:'M-Pesa',reference:'TEST-123'}
 await joe('invoices',{...payment,action:'Simulated'},409)
 await el('invoices',{...payment,amount:'1124'},400)
 await joe('invoices',{...payment,action:'Processing'})
 await el('invoices',{...payment,action:'Processing'},409)
 await el('invoices',payment);await joe('invoices',payment,409)
 const bal=(await w('finance')).balance
 await c('invoices',{id:bill.id,response:'Received'},403)
 await w('invoices',{id:bill.id,response:'Not received'})
 await joe('invoices',{id:bill.id,response:'Please check again',note:'Checked transfer'})
 await w('invoices',{id:bill.id,response:'Received'})
 await w('invoices',{id:bill.id,response:'Received'},409)
 assert.equal((await w('finance')).balance,bal)
 const history=(await joe('invoices')).bills.find(x=>x.id===bill.id).history
 assert.deepEqual(history.map(h=>h.actor),['Elijah','Writer','Joe','Writer'])
 assert.equal(history.at(-1).state,'Received')
 await w(up+'/upload',f)
 await el(up+'/approve',{})
 const nextBill=(await w('invoices')).bills.find(x=>x.personal&&x.status==='Ready')
 assert.equal(nextBill.amount,135000)
 assert.equal(nextBill.items.length,1)
 const pay2={...payment,id:nextBill.id,amount:'1350',method:'Bank'}
 await joe('invoices',pay2,409)
 await joe('invoices',{...pay2,reference:'BANK-222'})
 await w('invoices',{id:pay2.id,response:'Amount differs',note:'Received 1000'})
 await el('invoices',{...pay2,reference:'BANK-333'},409)
 assert.equal((await el('invoices')).bills.find(x=>x.id===pay2.id).history.at(-1).state,'Amount differs')
 await joe('partners',{kind:'Close period',note:'Attempt'},400);assert.ok(!('period' in (await el('partners')).list[0]))
 const db=new DatabaseSync(join(data,'skillmatch.sqlite'))
 assert.equal(db.prepare("SELECT count(*) n FROM journal WHERE kind='job_earning'").get().n,2)
 db.close()
 }finally{proc.kill();await wait(150);rmSync(data,{recursive:true,force:true})}
})
