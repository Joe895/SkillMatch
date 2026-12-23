import {backup} from 'node:sqlite'
import {join} from 'node:path'
const H=3600000, iso=t=>new Date(t).toISOString()
export function cycle(t){
 const d=new Date(+new Date(t)+3*H-1)
 const day=d.getUTCDate()+(d.getUTCHours()>=18?1:0)
 return iso(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+(day>20?1:0),day<=5||day>20?5:20)).slice(0,10)
}
export function timing(start,end,percent=85){
 const span=end-start
 return {urgent:span<=2*H,allowance:span<10*H?0:Math.ceil(span/(24*H))*60,due:iso(start+Math.floor(span*percent/100))}
}
export function operations({db,get,all,run,tx,now,id,fail,str,int,addUser,notice,hist,order,state,prepareUpload,settle,acceptRevision,blocked,verify,journal,wallet,DATA,cloudMode=false,partnerEmails=null}){
 db.exec(`
 CREATE TABLE IF NOT EXISTS schedule(oid TEXT PRIMARY KEY, deadline TEXT, original TEXT, urgent INTEGER, allowance INTEGER, used INTEGER DEFAULT 0, requests INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS jobs(oid TEXT PRIMARY KEY,ext TEXT UNIQUE,meta TEXT);
 CREATE TABLE IF NOT EXISTS reminders(key TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS saved(id TEXT PRIMARY KEY,owner TEXT,kind TEXT,data TEXT);
 CREATE TABLE IF NOT EXISTS work(ref TEXT PRIMARY KEY,who TEXT,pages INTEGER,created TEXT);
 CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,who TEXT,kind TEXT,data TEXT,created TEXT,approved TEXT,decided TEXT);
 CREATE TABLE IF NOT EXISTS bills(id TEXT PRIMARY KEY,writer TEXT,period TEXT,amount INTEGER,status TEXT,method TEXT,reference TEXT UNIQUE,created TEXT,paid TEXT, UNIQUE(writer,period));
 CREATE TABLE IF NOT EXISTS lines(jid TEXT PRIMARY KEY,bill TEXT,detail TEXT);
 CREATE TABLE IF NOT EXISTS billing_log(id TEXT PRIMARY KEY,bill TEXT,actor TEXT,action TEXT,note TEXT,created TEXT);
 CREATE TABLE IF NOT EXISTS proof(event TEXT PRIMARY KEY,name TEXT,content BLOB);
 CREATE TABLE IF NOT EXISTS confirmations(id TEXT PRIMARY KEY,bill TEXT REFERENCES bills(id),actor TEXT,state TEXT,detail TEXT,created TEXT);
 CREATE INDEX IF NOT EXISTS confirmation_bill ON confirmations(bill);
 CREATE TABLE IF NOT EXISTS automation(id INTEGER PRIMARY KEY,enabled INTEGER,actor TEXT);
 CREATE TABLE IF NOT EXISTS manual_bonus(ref TEXT PRIMARY KEY);
 `)
 const partnerId=(name,email)=>{
  const mapped=get('SELECT user_id FROM partner_identities WHERE name=?',name)
  if(mapped)return mapped.user_id
  const u=get('SELECT id FROM users WHERE email=?',email)||(!cloudMode&&name==='Elijah'&&addUser(email,'Elijah','admin','SkillMatchDemo!2026'))
  if(!u)fail('Missing partner identity.')
  run('INSERT INTO partner_identities VALUES(?,?)',name,u.id);return u.id
 }
 const joe=partnerId('Joe',partnerEmails?.[0]||'admin@skillmatch.demo')
 const elijah=partnerId('Elijah',partnerEmails?.[1]||'elijah@skillmatch.demo')
 run("UPDATE users SET name='Joe' WHERE id=? AND name='Demo Administrator'",joe)
 const partner=u=>u.id===joe?'Joe':u.id===elijah?'Elijah':''
 function owner(u){if(!partner(u)||u.role!=='admin')fail('Partner access only.',403)}
 const decimal=(v,zero=false)=>{
  const m=/^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(String(v).trim())
  if(!m)fail('Use a positive number with up to two decimal places.')
  return int(+m[1]*100+Number((m[2]||'').padEnd(2,'0')),zero?0:1)
 }
 for(const table of ['confirmations','work','billing_log','payout_items','payouts'])for(const op of ['DELETE','UPDATE'])db.exec('CREATE TRIGGER IF NOT EXISTS protect_'+table+'_'+op+' BEFORE '+op+' ON '+table+" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;")
 db.exec("CREATE TRIGGER IF NOT EXISTS settled_invoice BEFORE UPDATE ON bills WHEN OLD.paid IS NOT NULL BEGIN SELECT RAISE(ABORT,'Locked invoice'); END;")
 const job=o=>JSON.parse(get('SELECT meta FROM jobs WHERE oid=?',o.id)?.meta||'null')
 function plan(o,p=85,manual,disable=false){
  const t=timing(Date.parse(o.created),Date.parse(o.due),p)
  const due=manual?iso(manual):t.due
  if(due<=o.created||due>o.due)fail('Check the writer deadline.')
  run('INSERT INTO schedule(oid,deadline,original,urgent,allowance) VALUES(?,?,?,?,?)',o.id,o.due,due,+t.urgent,disable?0:t.allowance)
  run('UPDATE orders SET due=? WHERE id=?',due,o.id)
 }
 const schedule=o=>get('SELECT * FROM schedule WHERE oid=?',o.id)
 function view(o,u){
  const s=schedule(o), j=job(o),urgent=!!(s?s.urgent:Date.parse(o.due)-Date.parse(o.created)<=2*H)
  if(u.role==='customer')return {urgent,due:s?.deadline||o.due}
  const left=s?Math.min(s.allowance-s.used,Math.floor((Date.parse(s.deadline)-Date.parse(o.due))/60000)-(j?0:30)):0
  return {urgent,personal:!!j,extend:s&&s.requests<3&&!urgent&&o.due>now()&&o.status==='In progress'&&!o.hold?Math.max(0,left):0,...(u.role==='writer'?{}:{schedule:s,job:j})}
 }
 function allowed(o,w){
  const j=job(o)
  return !j||w.level>=j.level&&(!j.invites.length||j.invites.includes(w.id))&&!j.exclude.includes(w.id)
 }
 function upload(o,u,b,kind){
  const f=prepareUpload(b,true)
  if(f.scan.startsWith('Quarantined'))fail('Unsafe upload.')
  run("INSERT INTO files VALUES(?,?,?,?,?,?,?,?,?,'approved','',?,'',?,?,?)",id(),o.id,u.id,o.writer_id,kind,f.name,'application/octet-stream',f.buf,f.buf.length,f.scan,now(),now(),u.id)
 }
 function create(u,b,second=false,started=Date.now()){
  if(b.second&&(!b.writer||b.second===b.writer||!str(b.secondScope,6000,true)))fail("Choose two different writers and specify their sections.")
  const start=started,end=Date.parse(b.due)
  if(b.manual&&!Number.isFinite(Date.parse(b.manual)))fail('Enter the manual deadline.')
  if(!Number.isFinite(end)||end-start<30*60000-1000)fail('Choose a deadline at least 30 minutes away.')
  const oid=id(),ref='SM-'+oid.slice(0,8).toUpperCase(),ext=str(b.ext,80,true).toUpperCase()
  const hundredths=decimal(b.pages), pages=hundredths/100, words=int(b.words||Math.round(pages*300),1,300000)
  if(words>pages*300)fail('Allow up to 300 words per page.')
  const urgent=end-start<=2*H,cap=urgent?30000:25000,rate=decimal(b.rate||cap/100)
  const mode=str(b.mode,30)||'Page',qty=mode==='Page'?pages:mode==='Word'?words:mode==='Fixed'?1:int(b.units,1,100000)
  const gross=int(mode==='Page'?Number((BigInt(rate)*BigInt(hundredths)+50n)/100n):Math.round(rate*qty),1)
  const share=b.second?Math.round(gross*int(b.split,1,99)/100):gross
  const comp=int(second?gross-share:share,1)
  if(mode==='Page'&&rate>cap)fail('Page rate exceeds KSh '+cap/100)
  if(!['Page','Word','Fixed','Slide','Question','Calculation'].includes(mode))fail('Invalid pricing method.')
  const meta={...b,attachments:undefined,level:int(b.level||0,0,4),invites:b.invites||[],exclude:b.exclude||[],rate:rate/100,mode,auto:!!b.auto,externalStatus:'Awaiting writer'}
  if(!Array.isArray(meta.invites)||!Array.isArray(meta.exclude))fail('Check invitations.')
  const w=b.writer&&get("SELECT * FROM users WHERE id=? AND verified AND active AND available AND role='writer'",b.writer)
  const label=[str(b.source,80),ext+(second?'#2':'')].join('/').toUpperCase()
  if(get('SELECT 1 FROM jobs WHERE ext=?',label))fail('Duplicate external job '+ext,409)
  run('INSERT INTO jobs VALUES(?,?,?)',oid,label,JSON.stringify(meta))
  if(b.writer&&(!w||blocked(w.id)||!allowed({id:oid},w)||get("SELECT count(*) n FROM orders WHERE writer_id=? AND status IN ('Assigned','In progress','Revision')",w.id).n>=w.capacity))fail('Writer is unavailable or at capacity.')
  run(`INSERT INTO orders(id,ref,customer_id,writer_id,title,service,subject,scope,words,pages,quantity,format,style,language,due,checks,total,comp,status,created,updated,paid) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'[]',0,?,?,?,?,1)`,oid,ref,u.id,w?.id||null,...['title','service','subject','scope'].map(k=>str(b[k],k==='scope'?6000:150,true)),words,pages,1,str(b.format,40)||'DOCX',str(b.style,100),str(b.language,60),iso(end),comp,w?'Assigned':'Awaiting assignment',iso(start),iso(start))
  run('INSERT INTO briefs VALUES(?,?)',oid,JSON.stringify(Object.fromEntries(['spacing','sources','experience','paperType','requirements'].map(k=>[k,str(b[k],2000)]))))
  const o=order(oid)
  plan(o,int(b.percent||85,1,100),b.manual?Date.parse(b.manual):0,b.disable)
  for(const f of b.attachments||[])upload(o,u,f,f.private?'private':'instructions')
  hist(oid,u,'Job published')
  if(w)notice(w.id,'New assignment',ref,oid)
  if(b.second&&!second)create(u,{...b,writer:b.second,second:b.writer,split:b.split,scope:b.secondScope,secondScope:b.scope,income:'',title:str(b.title,140)+' · Part 2'},true,started)
  return oid
 }
 function action(u,o,a,b){
  const j=job(o),admin=u.role==='admin'
  if(a==='extend'){
   const v=view(o,u)
   if(u.id!==o.writer_id||!v.extend)fail('Extension unavailable.')
   const n=int(b.minutes,1,v.extend),reason=str(b.reason,500,true)
   const due=iso(Date.parse(o.due)+n*60000)
   run('UPDATE schedule SET used=used+?,requests=requests+1 WHERE oid=?',n,o.id)
   run('UPDATE orders SET due=?,updated=? WHERE id=?',due,now(),o.id)
   hist(o.id,u,'Extension granted · '+n+' min',reason+' · '+o.due+' → '+due)
   notice(u.id,'Deadline extended',o.ref+' · '+n+' min',o.id)
   return true
  }
  if(!j)return false
  if(admin)owner(u)
  if(['accept','decline','rate'].includes(a))return false
  if(a==='assign'){if(!allowed(o,get('SELECT * FROM users WHERE id=?',b.writer)||{}))fail('Writer outside invitation list.');return false}
  if(a==='read')run("UPDATE messages SET read_at=coalesce(read_at,?) WHERE order_id=? AND sender<>? AND writer_id=?",now(),o.id,u.id,o.writer_id)
  else if(a==='message'&&o.writer_id){
   run("INSERT INTO messages(id,order_id,sender,writer_id,channel,body,status,created,released) VALUES(?,?,?,?,'order',?,'approved',?,?)",id(),o.id,u.id,o.writer_id,str(b.body,3000,true),now(),now())
   for(const recipient of admin?[o.writer_id]:[joe,elijah])notice(recipient,'New message',o.ref,o.id)
  }else if(a==='upload'&&!['Completed','Cancelled'].includes(o.status)){
   if(!admin&&!['In progress','Revision'].includes(o.status))fail('Accept the job before submitting.')
   const kind=admin?'instructions':b.kind==='final'?'final':'attachment'
   upload(o,u,b,kind)
   if(kind==='final'){
    run('UPDATE orders SET delivered=? WHERE id=?',now(),o.id)
    state(o,'Delivered',u,'Direct delivery')
    notice(u.id,'File delivered to Admin',o.ref,o.id)
   }
   for(const recipient of admin?[o.writer_id]:[joe,elijah])notice(recipient,'File delivered',o.ref,o.id)
  }else if(admin&&a==='approve')settle(o,u,'Approved by partner')
  else if(admin&&a==='revision'){
   const r={id:id(),status:'Pending',reason:str(b.reason,2000,true)}
   run("INSERT INTO revisions VALUES(?,?,?,?,'Pending','',?)",r.id,o.id,u.id,r.reason,now())
   acceptRevision(o,r,u)
  }else if(admin&&a==='cancel'&&!o.released&&o.status!=='Cancelled')state(o,'Cancelled',u,str(b.reason,500,true))
  else if(admin&&a==='track'){
   j.externalStatus=str(b.status,80,true)
   run('UPDATE jobs SET meta=? WHERE oid=?',JSON.stringify(j),o.id)
   hist(o.id,u,'External status updated',j.externalStatus)
  }else fail('Action unavailable for private jobs.',403)
  return true
 }


 function partnership(u,b){
  owner(u)
  const me=partner(u)
  const rows=()=>all('SELECT ref,who,pages,created FROM work ORDER BY created DESC,rowid DESC')
  const events=()=>all('SELECT * FROM events ORDER BY rowid').map(e=>({...e,...JSON.parse(e.data)}))
  const refOf=v=>{const r=str(v,60,true).toUpperCase();if(!/^[A-Z0-9][A-Z0-9_-]*$/.test(r))fail('Check order ID.');return r}
  if(b.proofId){
   const f=get('SELECT * FROM proof WHERE event=?',str(b.proofId,80,true))
   if(!f)fail('Missing attachment.')
   return {name:f.name,data:Buffer.from(f.content).toString('base64')}
  }
  const recorded=[]
  if(b.rows){
   if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>500)fail('Enter 1–500 rows.')
   for(const x of b.rows){
    // New partnership IDs are exactly nine ASCII digits. Keep legacy IDs
    // accessible for corrections without permitting any new invalid IDs.
    const ref=str(x?.ref,60,true)
    if(!/^[0-9]{9}$/.test(ref))fail('Order ID must contain exactly 9 digits (0–9).')
    if(get('SELECT 1 FROM work WHERE ref=?',ref))fail('Order '+ref+' already recorded. No rows saved.',409)
    const pages=decimal(x.pages)
    run('INSERT INTO work(ref,who,pages,created) VALUES(?,?,?,?)',ref,me,pages,now())
    recorded.push({ref,pages})
   }
  }
  const list=rows(),log=events()
  const linked=new Map(all('SELECT j.meta,o.title,o.service,o.subject,s.urgent FROM jobs j JOIN orders o ON o.id=j.oid JOIN schedule s ON s.oid=o.id').map(x=>[String(JSON.parse(x.meta).ext).toUpperCase(),x]))
  for(const r of list){
   const x=linked.get(r.ref)
   if(x){r.urgent=!!x.urgent;r.technical=/technical|engineering|programming|statistics|data analysis/i.test(x.service+' '+x.subject+' '+x.title);r.subject=x.subject}
  }
  // All comparisons use integer hundredths of a page. Never infer work from historical prices.
  function credit(who,pages,status){
   const done=status==='Completed'
   return {pages,status,joe:done&&who==='Joe'?pages:0,elijah:done&&who==='Elijah'?pages:0,review:status==='Review',unit:'pages'}
  }
  const index=new Map(list.map(r=>[r.ref,Object.assign(r,credit(r.who,r.pages,'Completed'))]))
  const changes=log.filter(e=>e.values&&index.has(e.ref))
  for(const e of changes){
   const r=index.get(e.ref)
   delete e.data
   e.before??=r.pages
   const status=e.kind==='Shared'?'Review':e.values.status==='Correction'?'Completed':e.values.status
   e.values=credit(r.who,e.values.pages,status)
   if(e.approved==='Yes')Object.assign(r,e.values)
   if(!e.approved)r.pending=true
  }
  const gap=list.reduce((s,x)=>s+x.joe-x.elijah,0)
  if(b.kind){
   const kind=str(b.kind,40,true),data={note:str(b.note,400,true)}
   if(!['Add pages','Correction','Outsourced','Refund','Active','Completed','Dispute','Cancelled'].includes(kind))fail('Unknown proposal.')
   const r=index.get(refOf(b.ref))
   if(!r)fail('Unknown order.')
   if(r.who!==me)fail('Only the person who logged this order can request changes.',403)
   if(r.pending)fail('Wait for your partner to decide the existing request.',409)
   if(b.before!==undefined&&b.before!==r.pages)fail('Refresh to see the latest total.',409)
   const add=kind==='Add pages',correct=kind==='Correction'
   if(add&&r.status!=='Completed')fail('Extra pages require a completed order.',409)
   const pages=add?int(r.pages+decimal(b.pages),1,999999999):correct?decimal(b.pages):r.pages
   const status=add||correct?(r.review?'Completed':r.status):kind
   if(status===r.status&&pages===r.pages)fail('The order is unchanged.')
   data.ref=r.ref
   data.before=r.pages
   data.beforeStatus=r.status
   data.values=credit(r.who,pages,status)
   data.version=changes.filter(e=>e.ref===data.ref&&e.approved==='Yes').length
   const eid=id()
   if(b.attachment){
    const f=prepareUpload(b.attachment,true)
    if(f.scan.startsWith('Quarantined'))fail('Unsafe attachment.')
    run('INSERT INTO proof VALUES(?,?,?)',eid,f.name,f.buf)
    data.attachment=f.name
   }
   run('INSERT INTO events VALUES(?,?,?,?,?,NULL,NULL)',eid,me,kind,JSON.stringify(data),now())
  }
  if(b.decision){
   const e=changes.find(x=>x.id===b.id&&!x.approved)
   if(!e||e.who===me)fail('The other partner must decide.',403)
   if(!['Yes','No'].includes(b.decision))fail('Choose approve or decline.')
   if(b.decision==='Yes'&&(e.values.review||index.get(e.ref).who!==e.who))fail('Decline this older request. The order owner can submit a new one.',409)
   if(b.decision==='Yes'&&e.version!==changes.filter(x=>x.ref===e.ref&&x.approved==='Yes').length)fail('Record changed. Decline and submit again.',409)
   run('UPDATE events SET approved=?,decided=? WHERE id=?',b.decision==='Yes'?'Yes':'No',now(),e.id)
  }
  if(b.rows||b.kind||b.decision){
   const recipient=u.id===joe?elijah:joe
   if(b.kind)notice(recipient,'Partnership approval required',me+' requested '+b.kind+' for order '+refOf(b.ref)+'. Open Partnership Centre to review.')
   else if(b.decision){
    const e=changes.find(x=>x.id===b.id)
    notice(recipient,'Partnership decision recorded',me+' '+(b.decision==='Yes'?'approved':'declined')+' '+e.kind+' for order '+e.ref+'.')
   }else notice(recipient,'Partnership update',me+' · '+recorded.length+' new orders')
   return {ok:true,...(b.rows?{recorded}:{})}
  }
  return {me,list,log:changes,gap}
 }
 const direct=i=>!!get('SELECT 1 FROM lines l JOIN journal j ON j.id=l.jid JOIN jobs k ON k.oid=j.order_id WHERE l.bill=?',i)
 const ineligible=i=>!!get(`SELECT 1 FROM lines l JOIN journal j ON j.id=l.jid JOIN orders o ON o.id=j.order_id WHERE l.bill=? AND json_extract(l.detail,'$.cents')>0 AND (o.status!='Completed' OR o.released=0 OR o.revision_hold OR o.hold)`,i)
 const responses=i=>all('SELECT * FROM confirmations WHERE bill=? ORDER BY rowid',i)
 function respond(u,b){
  const x=get("SELECT * FROM bills WHERE id=? AND status='Manual' AND paid IS NOT NULL",str(b.id,120,true))
  if(!x||!(x.writer===u.id||partner(u)))fail('Invoice unavailable.',403)
  const last=responses(x.id).at(-1)
  const writer=x.writer===u.id
  const options=writer?['Received','Not received','Amount differs']:['Please check again']
  if(!options.includes(b.response)||last?.state==='Received'||(writer&&last&&!['Awaiting confirmation','Please check again'].includes(last.state))||(!writer&&!['Not received','Amount differs'].includes(last?.state)))fail('Response already recorded or unavailable.',409)
  const note=str(b.note,400,b.response==='Amount differs'||!writer)
  run('INSERT INTO confirmations VALUES(?,?,?,?,?,?)',id(),x.id,writer?'Writer':partner(u),b.response,note,now())
  if(writer)for(const a of [joe,elijah])notice(a,'Invoice · '+b.response,x.id)
  else notice(x.writer,'Please check your payment again',x.id+' · '+note)
  logBill(x.id,u,b.response,note)
  return {ok:true}
 }
 const logBill=(i,u,a,n='')=>run('INSERT INTO billing_log VALUES(?,?,?,?,?,?)',id(),i,(u&&partner(u))||u?.code||'Scheduler',a,n,now())
 function unpaid(w){
  return all(`SELECT EXISTS(SELECT 1 FROM jobs k WHERE k.oid=j.order_id) personal,o.released,j.id,j.created,j.kind,j.description,o.ref,o.pages,o.comp,o.hold,o.status,o.revision_hold,-e.amount cents FROM entries e JOIN journal j ON j.id=e.journal_id LEFT JOIN orders o ON j.order_id=o.id WHERE e.account_id=? AND j.kind!='payout' AND NOT EXISTS(SELECT 1 FROM payout_items p WHERE p.journal_id=j.id) AND NOT EXISTS(SELECT 1 FROM lines l WHERE l.jid=j.id) ORDER BY j.created,e.id`,'writer:'+w).map(x=>({...x,period:cycle(x.created),blocked:!!(x.cents>0&&x.ref&&(x.hold||x.revision_hold||!x.released||x.status!=='Completed'))}))
 }
 function eligibleEntries(w){
  const entries=unpaid(w)
  const held=new Set(entries.filter(x=>x.blocked).map(x=>x.ref))
  // Keep an unpaid original and its revision adjustments together at reapproval.
  const released=new Map(entries.filter(x=>x.kind==='revision_release').map(x=>[x.ref,x.period]))
  for(const x of entries)if(released.has(x.ref)&&['job_earning','earnings_release','revision_reserve','revision_release'].includes(x.kind)&&x.period<released.get(x.ref))x.period=released.get(x.ref)
  return entries.filter(x=>!held.has(x.ref)).sort((a,b)=>a.period.localeCompare(b.period))
 }
 function generate(){
  for(const x of all("SELECT id FROM bills WHERE status='Ready'")){
   if(!ineligible(x.id))continue
   run('UPDATE lines SET jid=jid||bill WHERE bill=?',x.id)
   run("UPDATE bills SET status='Voided',paid=? WHERE id=?",now(),x.id)
   logBill(x.id,null,'Voided','Order reopened or held before payment')
  }
  for(const w of all("SELECT * FROM users WHERE role='writer'")){
   const entries=eligibleEntries(w.id)
   for(const source of [0,1]){
   const pending=entries.filter(x=>x.personal===source)
   let group=[]
   for(const period of new Set(pending.map(x=>x.period))){
    if(period>=cycle(now()))break
    group.push(...pending.filter(x=>x.period===period&&!x.blocked))
    const amount=group.reduce((n,x)=>n+x.cents,0)
    if(amount<=0)continue
    const num=(source?'SM-JOB-':'SM-INV-')+period.replaceAll('-','')+'-'+w.code+'-'+id().slice(0,8)
    const count=get("SELECT count(*) n FROM bills WHERE writer=? AND period LIKE ?",w.id,period+'%').n
    run('INSERT INTO bills VALUES(?,?,?,?,?,?,NULL,?,NULL)',num,w.id,period+(source?'-J':'')+(count?'-R'+count:''),amount,'Ready',w.payment_method,now())
    for(const x of group)run('INSERT INTO lines VALUES(?,?,?)',x.id,num,JSON.stringify(x))
    logBill(num,null,'Reserved')
    notice(w.id,'Invoice ready',num)
   
    group=[]
   }
   }
  }
 }
 function invoices(u,b,scheduled=false){
  const admin=u.role==='admin'
  if(!admin&&u.role!=='writer')fail('Access denied.',403)
  if(b.response)return respond(u,b)
  if(b.action){
   owner(u)
   if(!scheduled&&!verify(b.password||'',u.password))fail('Confirm your password.',403)
   if(b.action==='Schedule'){
    run('INSERT OR REPLACE INTO automation VALUES(1,?,?)',b.enabled?1:0,u.id)
    logBill('Schedule',u,b.enabled?'Enabled':'Disabled','Simulated payments')
    return {ok:true}
   }
   if(b.action==='Bonus'){
    const o=order(b.oid),amount=decimal(b.amount),ref=str(b.reference,80,true).toUpperCase()
    if(!o.writer_id||o.status!=='Completed'||get('SELECT 1 FROM manual_bonus WHERE ref=?',ref))fail('Choose a completed order and a unique reference.')
    run('INSERT INTO manual_bonus VALUES(?)',ref)
    journal('bonus','bonus:'+ref,o.id,o.writer_id,str(b.note,400,true),[['expense:bonus',amount],['writer:'+o.writer_id,-amount]])
    logBill(ref,u,'Bonus',o.ref)
    return {ok:true}
   }
   const ids=b.ids||[b.id]
   if(!Array.isArray(ids)||!ids.length||ids.length>1&&b.action!=='Simulated')fail('Select an invoice.')
   for(const i of ids){
    const x=get('SELECT * FROM bills WHERE id=?',i)
    const permitted={Ready:['Simulated','Processing','Manual','Rebuild'],Processing:['Unknown','Failed','Manual'],Unknown:['Manual','Failed'],Failed:['Ready','Rebuild']}
    if(!x||!permitted[x.status]?.includes(b.action))fail('Invoice locked or action unavailable.',409)
    if(b.action==='Simulated'&&direct(i))fail('Private job invoices require a payment reference.',409)
    if(['Manual','Simulated','Processing'].includes(b.action)&&ineligible(i))fail('Refresh to remove held or reopened items.',409)
    const note=str(b.note,300,['Failed','Unknown','Ready'].includes(b.action))
    if(b.action==='Rebuild'){if(!note)fail('Reason required.');run("UPDATE lines SET jid=jid||bill WHERE bill=?",i);run('UPDATE bills SET status=?,paid=? WHERE id=?','Voided',now(),i);logBill(i,u,'Voided',note+' · '+x.amount);continue}
    const settled=['Manual','Simulated'].includes(b.action)
    if(settled||b.action==='Processing'){
     const w=get('SELECT * FROM users WHERE id=?',x.writer)
     const reserved=get("SELECT coalesce(sum(amount),0) n FROM bills WHERE writer=? AND paid IS NULL",x.writer).n
     const method=b.action==='Manual'?str(b.method,40,true):w.payment_method
     if(b.action==='Manual'&&(!['M-Pesa','Bank'].includes(method)||decimal(b.amount)!==x.amount))fail('Check method and exact invoice total.')
     if(!w.verified||!w.active||(!method&&b.action==='Simulated')||reserved>wallet(x.writer)||get('SELECT coalesce(sum(json_extract(detail,\'$.cents\')),0) n FROM lines WHERE bill=?',i).n!==x.amount||get(`SELECT 1 FROM lines l JOIN journal j ON j.id=l.jid JOIN orders o ON o.id=j.order_id WHERE bill=? AND (o.hold OR o.revision_hold) AND json_extract(l.detail,'$.cents')>0`,i))fail('Reconcile outstanding holds, writer status, payment method or balance first.')
     run('UPDATE bills SET method=? WHERE id=?',method,i)
     if(settled){
      const ref=b.action==='Manual'?str(b.reference,80,true).toUpperCase():'SIM-'+i
      if(get('SELECT 1 FROM bills WHERE reference=?',ref))fail('Payment reference already used.',409)
      run('UPDATE bills SET reference=?,paid=?,status=? WHERE id=?',ref,now(),b.action,i)
      run('INSERT INTO payouts VALUES(?,?,?,?,?,?,?)',i,w.id,x.period,x.amount,b.action,method,now())
      run('INSERT INTO payout_items SELECT ?,jid FROM lines WHERE bill=?',i,i)
      if(!journal('payout','payout:'+i,null,w.id,b.action+' · '+ref,[['writer:'+w.id,x.amount],['cash:demo',-x.amount]]))fail('Already settled.',409)
      if(b.action==='Manual'){
       run('INSERT INTO confirmations VALUES(?,?,?,?,?,?)',id(),i,partner(u),'Awaiting confirmation','',now())
       notice(w.id,'Payment recorded · confirm receipt',i+' · '+method)
      }else notice(w.id,'Demo payment recorded',i)
     }
    }
    if(!settled)run('UPDATE bills SET status=? WHERE id=?',b.action,i)
    logBill(i,u,b.action,note)
    if(!scheduled)notice(u.id===joe?elijah:joe,'Invoice update · '+partner(u),i+' · '+(b.action==='Manual'?'Marked paid':b.action))
   }
   return {count:ids.length}
  }
  generate()
  const writers=all("SELECT id,code FROM users WHERE role='writer'"+(admin?'':' AND id=?'),...(admin?[]:[u.id]))
  const bills=all('SELECT * FROM bills'+(admin?'':' WHERE writer=?')+' ORDER BY created DESC',...(admin?[]:[u.id])).map(x=>({...x,personal:direct(x.id),history:responses(x.id).map(h=>admin||h.actor==="Writer"?h:{...h,actor:"Admin"}),items:all('SELECT detail FROM lines WHERE bill=?',x.id).map(y=>JSON.parse(y.detail))}))
  return {automatic:admin&&!!get('SELECT enabled FROM automation WHERE id=1')?.enabled,bills,writers:writers.map(w=>({...w,balance:wallet(w.id),pending:eligibleEntries(w.id)})),log:admin?all('SELECT * FROM billing_log ORDER BY rowid DESC'):[],cycle:cycle(now())}
 }


 function route(u,path,b){
  if(path==='partners')return partnership(u,b)
  if(path==='invoices')return invoices(u,b)
  owner(u)
  if(b.save){
   if(!['Template','Draft','Writer note'].includes(b.save))fail('Invalid selection.')
   run('INSERT INTO saved VALUES(?,?,?,?)',id(),u.id,b.save,JSON.stringify(b.data))
  }else if(b.remove)run('DELETE FROM saved WHERE id=?',b.remove)
  else if(b.jobs){
   if(!Array.isArray(b.jobs)||!b.jobs.length||b.jobs.length>100)fail('Enter 1–100 jobs.')
   return {ids:b.jobs.map(x=>create(u,x))}
  }
  return all('SELECT * FROM saved ORDER BY rowid DESC').map(x=>({...x,data:JSON.parse(x.data)}))
 }
 let backed='',busy=false
 function tick(){
  tx(()=>{
   generate()
   for(const o of all("SELECT * FROM orders WHERE paid AND status IN ('Assigned','Awaiting assignment','In progress','Revision','QA review')")){
    const s=schedule(o),j=job(o),qa=o.status==='QA review',due=qa?s?.deadline||o.due:o.due
    const min=(Date.parse(due)-Date.now())/60000
    const step=[0,5,15,30,60,120,180,360,720].find(x=>min<=x)
    const unassigned=!o.writer_id&&view(o,{}).urgent
    const alert=unassigned?(Date.now()-Date.parse(o.created)>300000?'Unassigned for 5 minutes':'Urgent order'):step===undefined?'':step?'Due within '+step+' min':'Overdue'
    if(!alert||!run('INSERT OR IGNORE INTO reminders VALUES(?)',[o.id,due,o.writer_id,qa,alert].join('/')).changes)continue
    if(!qa&&o.writer_id)notice(o.writer_id,alert,o.ref,o.id)
    if(step<=120||unassigned)for(const a of all("SELECT id,role FROM users WHERE role IN ('support','admin')"))if(!j||a.role==='admin')notice(a.id,alert,o.ref+(qa?' · Review':''),o.id)
   }
  })
  const day=iso(Date.now()+3*H).slice(0,10)
  const a=get('SELECT * FROM automation WHERE id=1 AND enabled=1')
  if(a&&['05','20'].includes(day.slice(-2))&&day<cycle(now())){
   const admin=get('SELECT * FROM users WHERE id=? AND active=1',a.actor)
   if(admin)for(const x of all("SELECT * FROM bills WHERE status='Ready' AND period=? AND created>=?",day,day+'T15:00:00.000Z')){
    if(direct(x.id))continue
    if(get("SELECT 1 FROM billing_log WHERE bill=? AND action='Simulation held'",x.id))continue
    try{tx(()=>invoices(admin,{id:x.id,action:'Simulated'},true))}catch(e){logBill(x.id,null,'Simulation held',String(e.message))}
   }
  }
  if(!cloudMode&&!busy&&backed!==day){
   busy=true
   backup(db,join(DATA,'backup-'+day+'.sqlite')).then(()=>backed=day).catch(console.error).finally(()=>busy=false)
  }
 }
 return {route,plan,view,allowed,job,action,tick,partner}
}

