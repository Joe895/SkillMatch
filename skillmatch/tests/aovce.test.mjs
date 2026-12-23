import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {randomInt} from 'node:crypto';
const port=randomInt(40000,46000),base='http://127.0.0.1:'+port;
const data=mkdtempSync(join(tmpdir(),'sm-update-test-'));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function client(){let cookie='';return async(path,body,expected=200)=>{const r=await fetch(base+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{...(cookie?{Cookie:cookie}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const d=await r.json();assert.equal(r.status,expected,`${path}: ${JSON.stringify(d)}`);return d}}
const file=(name,text)=>({name,content:Buffer.from(text).toString('base64')});
test('AOVCE intake, privacy, restricted downloads, revisions and complete package release',async()=>{
 const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:String(port),SKILLMATCH_DATA:data,SKILLMATCH_AI_ALLOW_TEST_DOCUMENTS:'0'}});
 try{
  for(let i=0;i<80;i++){try{await fetch(base+'/api/me');break}catch{await wait(75)}}
  const customer=client(),writer=client(),support=client();
  let w;
  for(const [role,c] of Object.entries({customer,writer,support})){
   const result=await c('login',{email:role+'@skillmatch.demo',password:'SkillMatchDemo!2026'});
   if(role==='writer')w=result.user;
  }
  const form={title:'Update a business notice',service:'Proofreading',subject:'Business',scope:'Check the office schedule',words:4,pages:1,quantity:2,format:'TXT',style:'As supplied',language:'English',due:new Date(Date.now()+6*86400000).toISOString(),agree:true};
  await customer('orders',{...form,scope:'My email is me at mail dot com'},400);
  const {id}=await customer('orders',{...form,attachments:[file('brief.txt','Office schedule (100 marks)'),file('other.txt','Contact me on 0712345678')]});
  const ep='orders/'+id;
  const intake=(await support(ep)).intake;
  assert.equal(intake.files.length,2);assert.equal(intake.files[1].screen,'Flagged');
  await customer(ep+'/pay',{});
  const bad=(await support('moderation')).files.find(f=>f.order_id===id);
  await support('moderate-file',{id:bad.id,approve:true,reviewed:true},400);
  await support('moderate-file',{id:bad.id,approve:false,reason:'Remove private details'});
  await support(ep+'/assign',{writer:w.id,reviewed:true});await writer(ep+'/accept',{});
  assert.equal((await writer(ep)).files.length,1);
  assert.equal((await writer(ep)).intake,undefined);
  await writer(ep+'/message',{body:'My number is zero seven one two three four five six seven eight'});
  await writer(ep+'/message',{body:'The revised office schedule is attached.'});
  assert.equal((await customer(ep)).messages.length,1);
  const upload=(kind,name,text,status=200)=>writer(ep+'/upload',{kind,...file(name,text)},status);
  await upload('attachment','notes.txt','Call me at +254712345678',400);
  await upload('final','first.txt','Office schedule starts today.');
  const report=async()=>(await support('moderation')).qa.find(q=>q.order_id===id);
  const q=await report();
  assert.ok(q.report.critical.length);assert.equal(q.report.profile.hash,intake.hash);
  const decision={approve:true,mark0:99,similarity:1,reviewed:true,instructions:true,specialist:true,notes:'Verified the full package.',exception:'The rejected file did not contain instructions.'};
  await support('qa-decision',{id:q.id,...decision},400);
  await support('qa-decision',{id:q.id,approve:false,notes:'Please attach the source sheet.'});
  await upload('attachment','source.txt','Schedule source sheet');
  const part=(await writer(ep)).files.find(f=>f.kind==='attachment');
  await customer('files/'+part.id,undefined,404);
  await upload('final','second.txt','Office schedule starts on Monday.');
  const next=await report();
  assert.equal(next.report.previous.id,q.id);assert.equal(next.report.parts.length,1);
  await customer('files/'+next.file_id,undefined,404);
  await support('qa-decision',{id:next.id,...decision,mark0:95},400);
  await writer('qa-decision',{id:next.id,...decision},403);
  await support('qa-decision',{id:next.id,...decision});
  const delivered=await customer(ep);
  assert.equal(delivered.order.status,'Delivered');
  assert.deepEqual(delivered.files.filter(x=>x.kind!=='instructions').map(f=>f.name).sort(),['second.txt','source.txt']);
 }finally{proc.kill();await wait(150);rmSync(data,{recursive:true,force:true})}
});
import http from 'node:http';
test('Configured automatic model holds release on outage and retries with human sign-off',async()=>{
 const mock=http.createServer(async(req,res)=>{
  let body='';for await(const chunk of req)body+=chunk;
  if(!body.includes('local fixture')){res.writeHead(503);res.end();return}
  calls++;
  if(calls===1){res.writeHead(503);res.end();return}
  const finding={requirement:'Office schedule',status:'met',evidence:'Office schedule',explanation:'Found'};
  res.end(JSON.stringify({choices:[{message:{content:JSON.stringify({summary:'Verify schedule',findings:[finding]})}}]}));
 });
 let calls=0;
 await new Promise(done=>mock.listen(0,'127.0.0.1',done));
 const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:String(port),SKILLMATCH_DATA:data,SKILLMATCH_AI_ALLOW_TEST_DOCUMENTS:'1',SKILLMATCH_AI_URL:'http://127.0.0.1:'+mock.address().port,SKILLMATCH_AI_MODEL:'mock',SKILLMATCH_AI_TOKEN:''}});
 try{
  for(let i=0;i<80;i++){try{await fetch(base+'/api/me');break}catch{await wait(75)}}
  const customer=client(),writer=client(),support=client();
  const login=(c,role)=>c('login',{email:role+'@skillmatch.demo',password:'SkillMatchDemo!2026'});
  await login(customer,'customer');await login(support,'support');const w=await login(writer,'writer');
  const {id}=await customer('orders',{title:'Schedule review',service:'Proofreading',subject:'Business',scope:'Office schedule local fixture',words:3,quantity:1,format:'TXT',language:'English',due:new Date(Date.now()+5*86400000).toISOString(),agree:true});
  const ep='orders/'+id;
  await customer(ep+'/pay',{});await support(ep+'/assign',{writer:w.user.id,reviewed:true});await writer(ep+'/accept',{});
  await writer(ep+'/upload',{kind:'final',...file('schedule.txt','Office schedule Monday')});
  const report=async()=>(await support('moderation')).qa.find(q=>q.order_id===id);
  let q=await report();
  for(let i=0;i<30&&q.report.modelState==='running';i++){await wait(50);q=await report()}
  assert.equal(q.report.modelState,'failed');assert.equal(calls,1);
  const decision={id:q.id,approve:true,similarity:1,reviewed:true,instructions:true,specialist:true,notes:'Checked original schedule'};
  await support('qa-decision',decision,400);
  await support('qa-ai-review',{id:q.id,confirm:true});
  assert.equal((await report()).report.modelState,'complete');
  assert.equal((await customer(ep)).files.length,0);
  await support('qa-decision',decision);
  assert.equal((await customer(ep)).files.length,1);
 }finally{proc.kill();mock.close();await wait(150);rmSync(data,{recursive:true,force:true})}
});
