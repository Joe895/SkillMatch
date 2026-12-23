import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { randomInt } from 'node:crypto';
const port=randomInt(19000,21000),base='http://127.0.0.1:'+port;
const data=mkdtempSync(join(tmpdir(),'sm-test-'));
function client(){let cookie='';return async(path,body,expected=200)=>{const r=await fetch(base+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{...(cookie?{Cookie:cookie}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];let d=await r.json();assert.equal(r.status,expected,`${path}: ${JSON.stringify(d)}`);return d}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
test('Order details, mandatory messages, withdrawal and 0-3 Auto-Take limits',async()=>{
 const process=spawn(globalThis.process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...globalThis.process.env,PORT:String(port),SKILLMATCH_DATA:data},stdio:['ignore','pipe','pipe']});let output='';process.stderr.on('data',b=>output+=b);try{
  for(let i=0;i<50;i++){try{await fetch(base+'/api/me');break}catch{await wait(100)}}
  const admin=client(),customer=client(),writer=client(),other=client();const pw='SkillMatchDemo!2026';
  const a=await admin('login',{email:'admin@skillmatch.demo',password:pw});const c=await customer('login',{email:'customer@skillmatch.demo',password:pw});const w=await writer('login',{email:'writer@skillmatch.demo',password:pw});await other('login',{email:'writer2@skillmatch.demo',password:pw});
  const form={title:'Proofread a company notice',service:'Proofreading',subject:'Business communications',scope:'Correct punctuation and grammar; preserve original ideas.',words:20,pages:1,quantity:1,format:'TXT',style:'As supplied',language:'English',due:new Date(Date.now()+4*86400000).toISOString(),checks:['Word count','Spelling & grammar'],agree:true};
const support=client();await support('login',{email:'support@skillmatch.demo',password:pw});
 await writer('heartbeat',{});await other('heartbeat',{});
 const db=new DatabaseSync(join(data,'skillmatch.sqlite'));
 const one=await customer('quote',{words:300});
 assert.equal(one.pages,1);
 const two=await customer('quote',{words:301});
 assert.equal(two.pages,2);assert.ok(two.total>one.total);
 await customer('orders',{...form,words:301,pages:1},400);
 const writing=await customer('orders',{...form,service:'Humanize AI',subject:'Other',customSubject:'Film editing',words:301,pages:0});
 const info6=(await customer('orders/'+writing.id)).order;
 assert.equal(info6.pages,2);assert.equal(info6.words,301);assert.equal(info6.subject,'Film editing');
 const current=async()=>await writer('dashboard');
 for(const [level,n] of [0,0,1,2,3].entries()){
   db.prepare('UPDATE users SET level=?,capacity=10 WHERE id=?').run(level,w.user.id);
   const d=await current();
   assert.equal(d.trust.max,n);
   assert.equal(d.trust.remaining,n);
   assert.equal(d.available.some(o=>o.auto),n>0);
   assert.ok(d.available.some(o=>!o.auto));
 }
 const fast=(await current()).available.find(o=>o.auto);
 const application={id:fast.id,auto:true,read:true,skills:true,terms:true,message:'I can complete this order',fingerprint:fast.fingerprint};
 await writer('apply',{...application,terms:false},400);
 await writer('apply',{...application,price:99},400);
 await writer('ask',{id:fast.id,question:'Which style should I use?'});
 const checkFast=()=>writer('opportunity/'+fast.id);
 assert.equal((await checkFast()).auto,false);
 assert.equal((await other('opportunity/'+fast.id)).questions.length,0);
 await writer('apply',application,409);
 const question=(await support('orders/'+fast.id)).questions[0];
 await support('answer',{id:question.id,answer:'Please use APA.'});
 assert.equal((await checkFast()).auto,true);
 assert.equal((await checkFast()).questions[0].answer,'Please use APA.');
 await customer("orders/"+(await current()).orders.find(o=>o.status==="Delivered").id+"/approve",{});
 db.prepare('UPDATE orders SET pages=11 WHERE id=?').run(fast.id);
 assert.equal((await checkFast()).auto,false);
 db.prepare('UPDATE orders SET pages=10 WHERE id=?').run(fast.id);
 assert.equal((await checkFast()).auto,true);
 db.prepare('UPDATE orders SET pages=? WHERE id=?').run(fast.pages,fast.id);
 const content=Buffer.from('Use UK spelling in the company announcement.').toString('base64');
 const created=await customer('orders',{...form,attachments:[{name:'brief.txt',content}],detectors:['GPTZero']});
 const id=created.id,ep='orders/'+id,brief='opportunity/'+id;
 await other(brief,undefined,409);
 await customer(ep+'/pay',{});
 const file=(await customer(ep)).files[0];
 const pending=await other(brief);
 assert.equal(pending.total,undefined);
 assert.equal(pending.pendingFiles,0);assert.equal(pending.documents.length,1);assert.equal(file.status,'approved');
 const info=await other(brief);
 assert.equal(info.documents[0].name,'brief.txt');
 assert.equal(info.auto,false);assert.equal(info.scope,form.scope);assert.deepEqual(info.detectors,['GPTZero']);
 await other('apply',{id,auto:true,message:'I have the experience',read:true,terms:true,skills:true,fingerprint:info.fingerprint},409);
 for(const message of [undefined,'   ','two words','Email me at writer@example.org','x'.repeat(1501)])await other('apply',{id,message},400);
 const message='I can review the notice and follow the UK spelling requirement.';
 await other('apply',{id,message,fingerprint:info.fingerprint});
 const after=await other(brief);
 assert.equal(after.application.message,message);assert.deepEqual(after.documents,info.documents);
 assert.equal((await writer(brief)).application,undefined);
 assert.equal((await customer(ep)).applications,undefined);
 const apps=(await support(ep)).applications;assert.equal(apps[0].message,message);
 await writer('withdraw',{id},409);await other('withdraw',{id});
 assert.equal((await other(brief)).applied,false);assert.equal((await support(ep)).applications.length,0);
 await support(ep+'/assign',{writer:apps[0].writer,reviewed:true,appliedAt:apps[0].created},409);
 await other('apply',{id,message});
 await support(ep+'/assign',{writer:apps[0].writer,reviewed:true});
 await writer(brief,undefined,409);await other('withdraw',{id},409);
 assert.ok((await other(ep)).files.some(f=>f.name==='brief.txt'));
 for(let i=0;i<3;i++){
   const d=await current(),o=d.available.find(x=>x.auto);
   assert.ok(o);const result=await writer('apply',{id:o.id,auto:true,message,read:true,skills:true,terms:true,fingerprint:o.fingerprint});
   assert.equal(result.assigned,true);assert.equal((await writer('orders/'+o.id)).order.status,'In progress');
 }
 const full=await current();assert.equal(full.trust.used,3);assert.ok(full.available.every(o=>!o.auto));
 await writer('apply',{id:full.available[0].id,message:'I can handle this request.'});
 const [first,second]=full.trust.taken;
 const upload=(id,kind)=>writer('orders/'+id+'/upload',{kind,name:'work.txt',content});
 await upload(first,'attachment');
 assert.equal((await current()).trust.remaining,0);
 await upload(first,'final');
 const oneFree=await current();
 assert.equal(oneFree.trust.remaining,1);
 assert.ok(oneFree.available.some(o=>o.auto));
 await upload(second,'final');
 assert.equal((await current()).trust.remaining,2);
 // Isolated synthetic performance history to exercise automatic and manual levels.
 const uid=w.user.id;
 const reviewed=db.prepare('SELECT file_id,report FROM qa LIMIT 1').get();
 const jobs=db.prepare('SELECT id FROM orders WHERE writer_id=? LIMIT 5').all(uid);
 for(const job of jobs){
   db.prepare("UPDATE orders SET status='Completed',delivered=due WHERE id=?").run(job.id);
   db.prepare("INSERT INTO qa(id,order_id,file_id,report,decision,created) VALUES(?,?,?,?,'approved',?)").run('test'+job.id,job.id,reviewed.file_id,reviewed.report,new Date().toISOString());
 }
 db.prepare('UPDATE users SET level=0 WHERE id=?').run(uid);
 await admin('maintenance',{});
 assert.equal((await current()).level,1);
 const edit={id:uid,active:true,verified:true,level:0,reason:'Manual review',evidence:'Pilot test'};
 await admin('user-update',edit);await admin('maintenance',{});
 assert.equal((await current()).level,0);
 await admin('user-update',{...edit,pausePromotion:false});await admin('maintenance',{});
 assert.equal((await current()).level,1);
 db.close();
 }finally{process.kill();await wait(200);rmSync(data,{recursive:true,force:true});if(output)console.log(output.trim())}
});
