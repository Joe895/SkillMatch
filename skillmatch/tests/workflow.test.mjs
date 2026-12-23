import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { randomInt } from 'node:crypto';
const port=randomInt(25000,28000),base='http://127.0.0.1:'+port;
const data=mkdtempSync(join(tmpdir(),'sm-test-'));
function client(){let cookie='';return async(path,body,expected=200)=>{const r=await fetch(base+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{...(cookie?{Cookie:cookie}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];let d=await r.json();assert.equal(r.status,expected,`${path}: ${JSON.stringify(d)}`);return d}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
test('end-to-end: paid order, assignment, moderated messages, human QA, automatic wallet release, payout and negative revision reserve',async()=>{
 const preload=`import {registerHooks} from 'node:module'; registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url.endsWith('/operations.mjs'))return {...r,source:String(r.source).replaceAll('cycle(now())',"cycle('2099-01-01')")};return r}})`
 const process=spawn(globalThis.process.execPath,['--import','data:text/javascript,'+encodeURIComponent(preload),'server.mjs'],{cwd:new URL('..',import.meta.url),env:{...globalThis.process.env,PORT:String(port),SKILLMATCH_DATA:data},stdio:['ignore','pipe','pipe']});let output='';process.stderr.on('data',b=>output+=b);try{
  for(let i=0;i<50;i++){try{await fetch(base+'/api/me');break}catch{await wait(100)}}
  const admin=client(),customer=client(),writer=client(),other=client();const pw='SkillMatchDemo!2026';
  const a=await admin('login',{email:'admin@skillmatch.demo',password:pw});const c=await customer('login',{email:'customer@skillmatch.demo',password:pw});const w=await writer('login',{email:'writer@skillmatch.demo',password:pw});await other('login',{email:'writer2@skillmatch.demo',password:pw});
  const form={title:'Proofread a company notice',service:'Proofreading',subject:'Business communications',scope:'Correct punctuation and grammar; preserve original ideas.',words:20,pages:1,quantity:1,format:'TXT',style:'As supplied',language:'English',due:new Date(Date.now()+4*86400000).toISOString(),checks:['Word count','Spelling & grammar'],agree:true};
  await customer('orders',{...form,checks:['a','b','c','d','e','f']},400);
  const created=await customer('orders',form),oid=created.id,ep='orders/'+oid;
  assert.equal((await customer(ep)).order.status,'Awaiting payment');
  await admin(ep+'/assign',{writer:w.user.id,reviewed:true},400);
  await customer(ep+'/pay',{});await customer(ep+'/pay',{});
  await admin(ep+'/assign',{writer:w.user.id,reviewed:true});await writer(ep+'/accept',{});
  await other(ep,undefined,404);
  let view=await writer(ep);assert.equal(view.order.customer.name,undefined);assert.equal(view.order.customer.email,undefined);assert.equal(view.order.total,undefined);
  await customer(ep+'/message',{channel:'order',body:'Please preserve the original meaning.'});assert.equal((await writer(ep)).messages.length,1);
  await customer(ep+'/message',{channel:'order',body:'Call me on 0712 345 678'});let mod=await admin('moderation'),msg=mod.messages.find(x=>x.order_id===oid);assert.ok(msg.flag);await admin('moderate-message',{id:msg.id,approve:true},400);assert.equal((await writer(ep)).messages.length,1);await admin('moderate-message',{id:msg.id,approve:false,reason:'Contact sharing'});
  await writer(ep+'/read',{});assert.equal((await customer(ep)).messages[0].read,true);
  await customer(ep+'/upload',{name:'brief.txt',content:Buffer.from('Original notice: Our office is open on Monday.').toString('base64'),kind:'attachment'});assert.equal((await writer(ep)).files.length,1);
  await writer(ep+'/upload',{name:'edited-notice.txt',content:Buffer.from('Our office will be open on Monday. Please review the notice for clarity.').toString('base64'),kind:'final'});assert.equal((await customer(ep)).order.status,'QA review');assert.equal((await customer(ep)).files.filter(f=>f.kind==='final').length,0);
  mod=await admin('moderation');let qa=mod.qa.find(x=>x.order_id===oid);assert.ok(qa.report.wordCount>0);await admin('qa-decision',{id:qa.id,approve:true,reviewed:false},400);await admin('qa-decision',{id:qa.id,approve:true,exception:'Checked original source and scope',reviewed:true,instructions:true,specialist:true,similarity:2,det0:1,det1:2,det2:1,det3:2,det4:3,notes:'Reviewed the editorial change.'});assert.equal((await customer(ep)).order.status,'Delivered');
  const before=(await writer('finance')).balance;await customer(ep+'/approve',{});assert.equal((await writer('finance')).balance,before+Math.round(created.quote.total/4));await customer(ep+'/approve',{},400);
  await customer(ep+'/rate',{rating:5,body:'Helpful editorial changes.'});
  const ids=(await admin('invoices')).bills.filter(i=>i.writer===w.user.id).map(i=>i.id);
  const setState=(action,status=200)=>admin('invoices',{id:ids[0],action,note:'Checked the demo record',password:pw},status)
  await setState('Processing');await setState('Unknown');await setState('Simulated',409);await setState('Failed');await setState('Ready')
  const payout=await admin('invoices',{action:'Simulated',ids,password:pw});await admin('invoices',{action:'Simulated',ids,password:pw},409);assert.ok(payout.count>0);assert.equal((await writer('finance')).balance,0);
  await customer(ep+'/revision',{reason:'Please correct a punctuation issue in the original scope.'});let rev=(await customer(ep)).revisions[0];await admin(ep+'/revision-decision',{revision:rev.id,approve:true,eligible:true});assert.equal((await writer(ep)).order.status,'Revision');assert.equal((await writer('finance')).balance,-Math.round(created.quote.total/4));
  await writer(ep+'/upload',{name:'revision.txt',content:Buffer.from('Our office will open on Monday. Thank you for your review.').toString('base64'),kind:'final'});qa=(await admin('moderation')).qa.find(x=>x.order_id===oid);await admin('qa-decision',{id:qa.id,approve:true,exception:'Checked original source and scope',reviewed:true,instructions:true,specialist:true,similarity:2,det0:1,det1:2,det2:1,det3:2,det4:3,notes:'Reviewed original scope.'});
  const db=new DatabaseSync(join(data,'skillmatch.sqlite'));db.prepare('UPDATE orders SET delivered=? WHERE id=?').run(new Date(Date.now()-21*86400000).toISOString(),oid);await admin('maintenance',{});assert.equal((await customer(ep)).order.status,'Completed');assert.equal((await writer('finance')).balance,0);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM (SELECT journal_id,SUM(amount) s FROM entries GROUP BY journal_id HAVING s<>0)').get().n,0);assert.equal(db.prepare('SELECT COUNT(*) n FROM journal WHERE ref=?').get('pay:'+oid).n,1);db.close();
  await customer('finance',undefined,403);await writer('moderation',undefined,403);
 }finally{process.kill();await wait(200);rmSync(data,{recursive:true,force:true});if(output)console.log(output.trim())}
});
