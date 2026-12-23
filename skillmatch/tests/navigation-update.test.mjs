import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {randomInt} from 'node:crypto';
const port=randomInt(35000,38000),base='http://127.0.0.1:'+port;
const data=mkdtempSync(join(tmpdir(),'sm-update-test-'));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function client(){let cookie='';return async(path,body,expected=200)=>{const r=await fetch(base+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{...(cookie?{Cookie:cookie}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const d=await r.json();assert.equal(r.status,expected,`${path}: ${JSON.stringify(d)}`);return d}}
const file=(name,text)=>({name,content:Buffer.from(text).toString('base64')});
test('new order attachments, detector selection, independent dispute category and automatic release protection',async()=>{
 const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:String(port),SKILLMATCH_DATA:data},stdio:['ignore','pipe','pipe']});let log='';proc.stderr.on('data',b=>log+=b);
 try{
  for(let i=0;i<80;i++){try{await fetch(base+'/api/me');break}catch{await wait(75)}}
  const admin=client(),customer=client(),writer=client(),other=client(),password='SkillMatchDemo!2026';
  await admin('login',{email:'admin@skillmatch.demo',password});await customer('login',{email:'customer@skillmatch.demo',password});const w=await writer('login',{email:'writer@skillmatch.demo',password});await other('login',{email:'writer2@skillmatch.demo',password});
  const me=await customer('me');assert.equal(me.detectors.length,30);assert.equal(new Set(me.detectors).size,30);
  const form={title:'Review an editorial style guide',service:'Proofreading',subject:'Editorial standards',scope:'Check grammar and clarity; preserve original meaning.',words:25,pages:1,quantity:1,format:'TXT',style:'As supplied',language:'English',due:new Date(Date.now()+4*86400000).toISOString(),detectors:['Turnitin','GPTZero','Copyleaks','Originality AI','Pangram AI'],agree:true,attachments:[file('brief.txt','Use consistent punctuation.'),file('sample.txt','A sample business style guide.')]};
  const initial=(await customer('dashboard')).orders.length;
  await customer('orders',{...form,detectors:me.detectors.slice(0,6)},400);await customer('orders',{...form,detectors:['Unknown']},400);await customer('orders',{...form,detectors:['GPTZero','GPTZero']},400);await customer('orders',{...form,attachments:[file('valid.txt','Instructions'),file('bad.exe','Bad')]},400);
  assert.equal((await customer('dashboard')).orders.length,initial,'Invalid upload must not leave a partial order');
  const r=await customer('orders',form),ep='orders/'+r.id;assert.equal(r.attachments,2);let d=await customer(ep);assert.equal(d.order.status,'Awaiting payment');assert.deepEqual(d.order.detectors,form.detectors);assert.equal(d.files.length,2);assert.equal((await customer('my-files')).filter(f=>f.order_id===r.id).length,2);assert.ok(!(await other('my-files')).some(f=>f.order_id===r.id));assert.ok(d.files.every(f=>f.status==='approved'));
  assert.ok(!(await admin('moderation')).files.some(f=>f.order_id===r.id));await admin('moderate-file',{id:d.files[0].id,reviewed:true,approve:true},400);await other(ep,undefined,404);
  await customer(ep+'/pay',{});
  assert.equal((await admin('moderation')).files.filter(f=>f.order_id===r.id).length,0);assert.equal((await admin(ep)).intake.files.length,2);
  await admin(ep+'/assign',{writer:w.user.id,reviewed:true});await writer(ep+'/accept',{});assert.equal((await writer(ep)).files.length,2);assert.equal((await writer('my-files')).filter(f=>f.order_id===r.id).length,2);
  await writer(ep+'/upload',{...file('edited.txt','The editorial guide is clearer with consistent punctuation.'),kind:'final'});const qa=(await admin('moderation')).qa.find(q=>q.order_id===r.id);assert.deepEqual(qa.report.detectors.map(d=>d.name),form.detectors);assert.ok(qa.report.detectors.every(d=>d.status.includes('Not connected')));
  const evidence={id:qa.id,approve:true,exception:'Reviewer checked the original',reviewed:true,instructions:true,specialist:true,similarity:2,det0:1,det1:2,det2:1,det3:2,notes:'Synthetic test'};
  await admin('qa-decision',evidence,400);
  await admin('qa-decision',{...evidence,det4:7},400);
  await admin('qa-decision',{id:qa.id,approve:true,exception:'Reviewer checked the original',reviewed:true,instructions:true,specialist:true,similarity:2,det0:1,det1:2,det2:1,det3:2,det4:3,notes:'Verified the editing scope.'});
  const before=(await writer('finance')).balance;await customer(ep+'/dispute',{reason:'Please clarify whether the style guide has been reviewed.'});assert.equal((await customer(ep)).order.status,'Disputed');assert.equal((await writer(ep)).order.status,'Disputed');assert.equal((await admin('dashboard')).counts.Disputed,1);await customer(ep+'/approve',{},409);await admin(ep+'/hold',{hold:false,reason:'Unsafe bypass'},409);
  const db=new DatabaseSync(join(data,'skillmatch.sqlite'));db.prepare('UPDATE orders SET delivered=? WHERE id=?').run(new Date(Date.now()-21*86400000).toISOString(),r.id);await admin('maintenance',{});assert.equal((await writer('finance')).balance,before);assert.equal((await customer(ep)).order.status,'Disputed');
  await admin(ep+'/dispute-resolve',{reason:'Support clarified the requested review.'});await admin('maintenance',{});assert.equal((await customer(ep)).order.status,'Completed');assert.equal((await writer('finance')).balance,before+Math.round(r.quote.total/4));assert.equal((await customer(ep)).disputes[0].status,'Resolved');assert.equal(db.prepare('SELECT COUNT(*) n FROM (SELECT journal_id,SUM(amount) s FROM entries GROUP BY journal_id HAVING s<>0)').get().n,0);db.close();
 }finally{proc.kill();await wait(200);rmSync(data,{recursive:true,force:true});if(log)console.log(log.trim())}
});
