import {test} from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import vm from 'node:vm'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomInt,randomUUID} from 'node:crypto'
import {seal,unseal,cloudConfig} from '../cloud-store.mjs'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const secret='TestKeyForCloudOnly-NotARealPassword-0123456789'
test('encrypted checkpoint refuses wrong or modified ciphertext',()=>{
 const a=seal(Buffer.from('example database'),secret)
 assert.equal(unseal(a,secret).toString(),'example database')
 assert.throws(()=>unseal(a,'wrong key'))
 a[a.length-1]^=1;assert.throws(()=>unseal(a,secret))
 assert.throws(()=>cloudConfig({RENDER:'true'}),/requires/)
})
test('public cloud preview: anonymous homepage, restricted APIs, shared approvals and file evidence survive storage reset; failed upload cannot acknowledge an order',async()=>{
 let pointer={revision:'initial',path:null,previous_path:null},failUpload=false
 const objects=new Map(),emails=[]
 const mock=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://localhost'),parts=[]
  for await(const chunk of req)parts.push(chunk)
  const b=Buffer.concat(parts)
  const json=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(value))}
  if(u.pathname==='/emails'){assert.equal(req.headers.authorization,'Bearer '+mailKey);emails.push(JSON.parse(b));return json(200,{id:randomUUID()})}
  assert.equal(req.headers.apikey,key);assert.equal(req.headers.authorization,undefined)
  if(u.pathname==='/rest/v1/skillmatch_checkpoint'&&req.method==='GET')return json(200,[pointer])
  if(u.pathname==='/rest/v1/skillmatch_checkpoint'&&req.method==='PATCH'){
   if(u.searchParams.get('revision')!=='eq.'+pointer.revision)return json(200,[])
   pointer=JSON.parse(b);return json(200,[pointer])
  }
  const readPrefix='/storage/v1/object/authenticated/skillmatch-checkpoints/'
  const writePrefix='/storage/v1/object/skillmatch-checkpoints/'
  if(req.method==='GET'&&u.pathname.startsWith(readPrefix)){
   const d=objects.get(u.pathname.slice(readPrefix.length));if(!d)return json(404,{})
   res.writeHead(200,{'Content-Type':'application/octet-stream'});return res.end(d)
  }
  if(req.method==='POST'&&u.pathname.startsWith(writePrefix)){
   if(failUpload)return json(503,{})
   const path=u.pathname.slice(writePrefix.length)
   if(objects.has(path))return json(409,{})
   objects.set(path,b);return json(200,{Key:path})
  }
  if(req.method==='DELETE'&&u.pathname==='/storage/v1/object/skillmatch-checkpoints'){
   for(const p of JSON.parse(b).prefixes)objects.delete(p)
   return json(200,[])
  }
  json(404,{})
 })
 const key=['sb','secret','mock',randomUUID()].join('_'),mailKey=randomUUID()
 await new Promise(r=>mock.listen(0,'127.0.0.1',r))
 const mockUrl='http://127.0.0.1:'+mock.address().port
 const root=mkdtempSync(join(tmpdir(),'sm-cloud-test-'))
 const port=randomInt(44001,49000),base='http://127.0.0.1:'+port
 const preload='const original=globalThis.fetch;globalThis.fetch=(url,options)=>original(String(url).replace("https://testing.supabase.co",'+JSON.stringify(mockUrl)+').replace("https://api.resend.com",'+JSON.stringify(mockUrl)+'),options);'
 const env={...process.env,SKILLMATCH_CLOUD:'1',SKILLMATCH_RESEND_API_KEY:mailKey,SKILLMATCH_RESET_FROM:'SkillMatch <reset@example.test>',SKILLMATCH_PUBLIC_URL:'https://skillmatch.example.test',SKILLMATCH_SNAPSHOT_KEY:secret,SUPABASE_URL:'https://testing.supabase.co',SUPABASE_SECRET_KEY:key,SKILLMATCH_JOE_EMAIL:'joe@example.test',SKILLMATCH_ELIJAH_EMAIL:'elijah@example.test',SKILLMATCH_JOE_PASSWORD:'JoePrivatePilotPw-12345',SKILLMATCH_ELIJAH_PASSWORD:'ElijahPrivatePilotPw-67890',PORT:String(port),SKILLMATCH_DATA:join(root,'runtime')}
 delete env.SKILLMATCH_PILOT_PASSWORD
 let proc,exited
 async function start(){
  proc=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(preload),'server.mjs'],{env,stdio:'inherit'})
  exited=new Promise(r=>proc.once('exit',r))
  for(let i=0;i<120;i++){try{if((await fetch(base+'/healthz')).ok)return}catch{}await sleep(50)}
  throw Error('Cloud test server did not start')
 }
 async function stop(){if(proc?.exitCode===null){proc.kill();await exited}}
 function client(){
  let cookie=''
  return async(path,body,expected=200)=>{
   const r=await fetch(base+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{Cookie:cookie,...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)})
   const c=r.headers.get('set-cookie')
   if(c){assert.match(c,/; Secure/);if(path==='login')body.remember?assert.match(c,/Max-Age=604800/):assert.doesNotMatch(c,/Max-Age/);cookie=c.split(';')[0]}
   const d=await r.json();assert.equal(r.status,expected,JSON.stringify(d));return d
  }
 }
 try{
  await start()
  const home=await fetch(base)
  assert.equal(home.status,200)
  assert.equal(home.headers.get('www-authenticate'),null)
  assert.match(await home.text(),/data-cloud="true"/)
  for(const path of ['/app.js','/styles.css','/favicon.svg'])assert.equal((await fetch(base+path)).status,200)
  const app={},modal={},pwInput={type:'password'},toggle={attrs:{},label:{},setAttribute(k,v){this.attrs[k]=v},querySelector(){return this.label}}
  const ctx=vm.createContext({console,document:{documentElement:{dataset:{cloud:'true'}},querySelector:q=>q==='#app'?app:q==='#modal-root'?modal:q==='#auth-password'?pwInput:q==='.auth-password-toggle'?toggle:null,addEventListener(){}},window:{addEventListener(){},scrollTo(){}},localStorage:{getItem(){return null},setItem(){}},location:{href:base,hash:''},history:{pushState(){},replaceState(){}},fetch:(url,opts)=>fetch(base+url,opts),setInterval(){},clearInterval(){}})
  const js=await (await fetch(base+'/app.js')).text()
  vm.runInContext(js.trim().slice(0,-7),ctx)
  await vm.runInContext('init()',ctx)
  assert.match(app.innerHTML,/Welcome to SkillMatch/)
  assert.match(app.innerHTML,/Create account/)
  assert.match(app.innerHTML,/Remember me/)
  assert.match(app.innerHTML,/Forgot password/)
  assert.match(app.innerHTML,/Show password/)
  assert.doesNotMatch(app.innerHTML,/Use synthetic test data only/)
  await vm.runInContext("action('toggle-password')",ctx);assert.equal(pwInput.type,'text');assert.equal(toggle.attrs['aria-pressed'],'true')
  await vm.runInContext("action('toggle-password')",ctx);assert.equal(pwInput.type,'password')

  await vm.runInContext("action('forgot-password')",ctx)
  assert.match(app.innerHTML,/Send reset link/)
  await vm.runInContext("action('back-login')",ctx)
  assert.doesNotMatch(app.innerHTML,/data-act="demo:/)
  vm.runInContext('S.reg=true;loginScreen()',ctx)
  assert.match(app.innerHTML,/<option value="customer"/)
  assert.match(app.innerHTML,/<option value="writer"/)
  const revisionBeforeAnonymous=pointer.revision
  const stranger=client()
  for(const path of ['me','dashboard','partners','users','finance','invoices','jobs','orders','files/nonexistent','audit'])await stranger(path,undefined,401)
  await stranger('partners',{rows:[{ref:'999999999',pages:'7'}]},401)
  await stranger('register',{email:'imposter@example.test',name:'Imposter',role:'admin',password:'NotAdminTestPassword123',agree:true},400)
  assert.equal(pointer.revision,revisionBeforeAnonymous)
  const oversized=await fetch(base+'/api/login',{method:'POST',body:JSON.stringify({email:'x'.repeat(17000)})})
  assert.equal(oversized.status,413)


  const joe=client(),el=client(),writer=client(),customer=client()
  await joe('login',{email:'admin@skillmatch.demo',password:'SkillMatchDemo!2026'},401)
  await joe('login',{email:env.SKILLMATCH_JOE_EMAIL,password:env.SKILLMATCH_JOE_PASSWORD,remember:true})
  await el('login',{email:env.SKILLMATCH_ELIJAH_EMAIL,password:env.SKILLMATCH_ELIJAH_PASSWORD})
  const p=await joe('partners',{rows:[{ref:'430791088',pages:'10'},{ref:'012345678',pages:'10.5'}]})
  assert.deepEqual(p.recorded,[{ref:'430791088',pages:1000},{ref:'012345678',pages:1050}])
  await el('partners',{rows:[{ref:'430791088',pages:'1'}]},409)
  await joe('partners',{kind:'Add pages',ref:'430791088',before:1000,pages:'0.5',note:'Test extra work',attachment:{name:'proof.txt',content:Buffer.from('test evidence').toString('base64')}})
  const pending=(await el('partners')).log.at(-1)
  assert.equal(pending.values.pages,1050)
  await el('partners',{decision:'Yes',id:pending.id})
  assert.equal((await joe('partners')).list.find(x=>x.ref==='430791088').pages,1050)
  const allServices=(await joe('me')).services
  assert.equal(vm.runInContext('registrationServices.length',ctx),allServices.length)
  assert.equal((app.innerHTML.match(/name="skills"/g)||[]).length,allServices.length)
  await writer('register',{email:'writer@example.test',name:'Test Writer',role:'writer',password:'TestWriterPassword-123',agree:true,skills:allServices,topics:'Business'})
  await customer('register',{email:'customer@example.test',name:'Test Customer',role:'customer',password:'TestCustomerPassword-123',agree:true})
  await writer('partners',undefined,403)
  await customer('partners',undefined,403)
  await customer('users',undefined,403)
  await writer('staff-create',{name:'Escalation'},403)
  await customer('finance',undefined,403)
  await writer('logout',{})
  await writer('me',undefined,401)
  await writer('login',{email:'writer@example.test',password:'TestWriterPassword-123'})
  assert.equal((await customer('dashboard')).orders.length,0)
  const w=(await writer('me')).user
  assert.deepEqual(w.skills,allServices)
  const elID=(await el('me')).user.id
  const joeID=(await joe('me')).user.id
  const ownList=await joe('users')
  assert.equal(ownList.find(x=>x.id===w.id).email,'writer@example.test')
  assert.equal(ownList.find(x=>x.id===w.id).name,'Test Writer')
  assert.ok(ownList.every(x=>!('password' in x)))
  const details=await el('admin-account',{id:w.id,action:'details'})
  assert.equal(details.topics,'Business');assert.equal(details.email,'writer@example.test')
  assert.ok(!('password' in details))
  await customer('admin-account',{id:w.id,action:'details'},403)
  await writer('admin-account',{id:joeID,action:'details'},403)
  await joe('admin-account',{id:elID,action:'archive',currentPassword:env.SKILLMATCH_JOE_PASSWORD,reason:'Test forbidden'},403)
  await joe('user-update',{id:elID,active:false,reason:'Test forbidden',evidence:'test'},403)
  await joe('change-login',{id:elID,currentPassword:env.SKILLMATCH_JOE_PASSWORD,email:'another@example.test',confirmEmail:'another@example.test'},403)
  await el('change-login',{currentPassword:'incorrect-password',email:'elijah-new@example.test',confirmEmail:'elijah-new@example.test',newPassword:'IndependentTestPassword-9876',confirmPassword:'IndependentTestPassword-9876'},403)
  const newElEmail='elijah-new@example.test',newElPw='IndependentTestPassword-9876'
  const elOther=client();await elOther('login',{email:env.SKILLMATCH_ELIJAH_EMAIL,password:env.SKILLMATCH_ELIJAH_PASSWORD})
  await el('change-login',{currentPassword:env.SKILLMATCH_ELIJAH_PASSWORD,email:newElEmail,confirmEmail:newElEmail,newPassword:newElPw,confirmPassword:newElPw})
  await elOther('me',undefined,401)
  await el('me',undefined,401)
  await el('login',{email:newElEmail,password:env.SKILLMATCH_ELIJAH_PASSWORD},401)
  await el('login',{email:newElEmail,password:newElPw})
  assert.equal((await el('partners')).me,'Elijah')
  await joe('admin-account',{id:w.id,action:'profile',currentPassword:env.SKILLMATCH_JOE_PASSWORD,reason:'Verified profile',name:'Test Writer',phone:'0000000000',bio:'Test profile',topics:'Business',skills:w.skills})
  assert.equal((await el('admin-account',{id:w.id,action:'details'})).phone,'0000000000')
  const unused=client()
  const unusedUser=(await unused('register',{email:'archive@example.test',name:'Unused Test',role:'customer',password:'UnusedTestPassword-123',agree:true})).user
  await joe('admin-account',{id:unusedUser.id,action:'archive',currentPassword:'wrong-password',reason:'Archive unused account'},403)
  await joe('admin-account',{id:unusedUser.id,action:'archive',currentPassword:env.SKILLMATCH_JOE_PASSWORD,reason:'Archive unused account'})
  await unused('me',undefined,401)
  await unused('login',{email:'archive@example.test',password:'UnusedTestPassword-123'},401)
  await joe('user-update',{id:unusedUser.id,active:true,verified:true,reason:'Test blocked archive'},409)
  await el('admin-account',{id:unusedUser.id,action:'restore',currentPassword:newElPw,reason:'Restore unused account'})
  await joe('user-update',{id:unusedUser.id,active:true,verified:true,reason:'Reactivated after review'})
  await unused('login',{email:'archive@example.test',password:'UnusedTestPassword-123'})
  assert.ok((await joe('audit')).some(x=>x.action==='login_changed'&&x.entity===elID))
  await joe('user-update',{id:w.id,level:2,reason:'Verified synthetic test writer',verified:true,active:true})
  const form={title:'Proofread a company notice',service:'Proofreading',subject:'Business communications',scope:'Correct punctuation and grammar; preserve original ideas.',words:20,pages:1,quantity:1,format:'TXT',style:'As supplied',language:'English',due:new Date(Date.now()+4*86400000).toISOString(),checks:['Word count','Spelling & grammar'],agree:true}
  const created=await customer('orders',form),ep='orders/'+created.id
  await stranger(ep,undefined,401)
  await writer(ep,undefined,404)
  await customer(ep+'/pay',{})
  await joe(ep+'/assign',{writer:w.id,reviewed:true})
  await writer(ep+'/accept',{})
  await customer(ep+'/message',{channel:'order',body:'Please preserve the original meaning.'})
  await writer(ep+'/upload',{name:'edited-notice.txt',content:Buffer.from('Our office will open on Monday. Please review the notice for clarity.').toString('base64'),kind:'final'})
  const qa=(await joe('moderation')).qa.find(x=>x.order_id===created.id)
  await joe('qa-decision',{id:qa.id,approve:true,exception:'Checked original source and scope',reviewed:true,instructions:true,specialist:true,similarity:2,det0:1,det1:2,det2:1,det3:2,det4:3,notes:'Reviewed the editorial change.'})
  const before=(await writer('finance')).balance
  await customer(ep+'/approve',{})
  const expectedBalance=before+Math.round(created.quote.total/4)
  assert.equal((await writer('finance')).balance,expectedBalance)
  assert.equal(objects.size,2)
  const revision=pointer.revision
  // A restart must restore everything with a totally empty runtime filesystem.
  await stop();rmSync(env.SKILLMATCH_DATA,{recursive:true,force:true});assert.equal(existsSync(env.SKILLMATCH_DATA),false)
  await start()
  assert.notEqual(pointer.revision,revision)
  await el('login',{email:newElEmail,password:newElPw})
  assert.equal((await el('partners')).me,'Elijah')
  await el('login',{email:env.SKILLMATCH_ELIJAH_EMAIL,password:env.SKILLMATCH_ELIJAH_PASSWORD},401)
  const restored=await joe('partners')
  assert.equal(restored.gap,2100);assert.equal(restored.log.at(-1).approved,'Yes')
  assert.equal(Buffer.from((await joe('partners',{proofId:pending.id})).data,'base64').toString(),'test evidence')
  assert.equal((await writer('me')).user.role,'writer')
  assert.equal((await customer(ep)).order.status,'Completed')
  assert.equal((await writer('finance')).balance,expectedBalance)
  assert.equal((await writer(ep)).messages[0].body,'Please preserve the original meaning.')
  // The database service rejects uploading a new checkpoint. No caller sees success.
  failUpload=true
  await joe('partners',{rows:[{ref:'999999999',pages:'3'}]},503)
  await exited
  failUpload=false
  rmSync(env.SKILLMATCH_DATA,{recursive:true,force:true});await start()
  assert.ok(!(await joe('partners')).list.some(x=>x.ref==='999999999'))
  assert.equal((await joe('partners')).gap,2100)
  for(let n=0;n<8;n++)await stranger('login',{email:'throttle-test@example.test',password:'WrongPassword123'},401)
  await stranger('login',{email:'throttle-test@example.test',password:'WrongPassword123'},429)
  const generic=await stranger('forgot-password',{email:'nobody@example.test'})
  const staffReset=await stranger('forgot-password',{email:env.SKILLMATCH_JOE_EMAIL})
  assert.deepEqual(staffReset,generic);assert.equal(emails.length,0)
  assert.deepEqual(await stranger('forgot-password',{email:'writer@example.test'}),generic)
  for(let i=0;i<40&&!emails.length;i++)await sleep(25)
  assert.equal(emails.length,1);assert.deepEqual(emails[0].to,['writer@example.test'])
  const token=emails[0].text.match(/#reset=([a-f0-9]{64})/)[1]
  await stop();rmSync(env.SKILLMATCH_DATA,{recursive:true,force:true});await start()
  await stranger('reset-password',{token,password:'UpdatedWriterPassword-456'})
  await writer('me',undefined,401)
  await stranger('reset-password',{token,password:'ReplayPassword-456'},400)
  await writer('login',{email:'writer@example.test',password:'TestWriterPassword-123'},401)
  await writer('login',{email:'writer@example.test',password:'UpdatedWriterPassword-456',remember:true})
  assert.equal((await writer('finance')).balance,expectedBalance)
  // Recovery UI and API remain honest when a provider hasn't been configured.
  await stop();delete env.SKILLMATCH_RESEND_API_KEY;await start()
  assert.equal((await stranger('runtime')).passwordRecovery,false)
  await stranger('forgot-password',{email:'writer@example.test'},503)
  await vm.runInContext("action('forgot-password')",ctx)
  assert.match(app.innerHTML,/Email recovery is not yet available/)
  // Stale instance cannot read/overwrite state if the remote revision has changed.
  pointer={...pointer,revision:randomUUID()}
  await joe('partners',undefined,503)
  await exited
 }finally{await stop();await new Promise(r=>mock.close(r));rmSync(root,{recursive:true,force:true})}
})
