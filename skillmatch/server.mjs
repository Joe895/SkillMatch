import {operations} from './operations.mjs'
import {cloudConfig,CloudStore,bufferedResponse} from './cloud-store.mjs'
import {screen} from './screen.mjs';
import http from 'node:http';
import {aiEnabled,aiReview} from './ai-review.mjs';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT=dirname(fileURLToPath(import.meta.url));
const CLOUD=cloudConfig()
const RESET_MAIL=(()=>{
 const key=process.env.SKILLMATCH_RESEND_API_KEY||'',from=process.env.SKILLMATCH_RESET_FROM||'',site=process.env.SKILLMATCH_PUBLIC_URL||''
 if(!key||!from||!site)return null
 try{const u=new URL(site);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||!from.includes('@'))return null;return {key,from,origin:u.origin}}catch{return null}
})()
const digestToken=t=>createHash('sha256').update(t).digest('hex')
async function deliverReset(email,token){
 const link=RESET_MAIL.origin+'/#reset='+token
 try{
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+RESET_MAIL.key,'Content-Type':'application/json'},body:JSON.stringify({from:RESET_MAIL.from,to:[email],subject:'Reset your SkillMatch password',text:'A password reset was requested for your SkillMatch account. Open this link within 30 minutes: '+link+'\nIf you did not request a reset, you can ignore this message.'}),redirect:'error',signal:AbortSignal.timeout(10000)})
  if(!r.ok)console.warn('Password reset email delivery rejected; check email provider configuration.')
 }catch{console.warn('Password reset email delivery unavailable; check email provider configuration.')}
}

if(CLOUD&&aiEnabled())throw Error('External AI is disabled for the free cloud preview. Use local review and manual QA.')
const DATA=process.env.SKILLMATCH_DATA || (CLOUD?join(tmpdir(),'skillmatch-cloud-runtime'):join(ROOT,'data')); mkdirSync(DATA,{recursive:true,mode:0o700});
const cloudStore=CLOUD?new CloudStore(CLOUD,DATA):null
if(cloudStore)await cloudStore.restore()
let dirty=!!CLOUD,healthy=true,queue=Promise.resolve()
function enqueue(fn){const next=queue.then(fn);queue=next.catch(()=>{});return next}
const db=new DatabaseSync(join(DATA,'skillmatch.sqlite')); db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
const now=()=>new Date().toISOString(), id=()=>randomUUID(), DAY=86400000;
const get=(s,...p)=>db.prepare(s).get(...p), all=(s,...p)=>db.prepare(s).all(...p), run=(s,...p)=>{const r=db.prepare(s).run(...p);if(CLOUD&&r.changes)dirty=true;return r};
const tx=f=>{db.exec('BEGIN IMMEDIATE');try{const r=f();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}};
function fail(m,s=400){throw Object.assign(new Error(m),{status:s})}
function str(v,n=2000,required=false){if(typeof v!=='string')v='';v=v.trim();if(required&&!v)fail('Required information is missing.');if(v.length>n)fail('Text is too long.');return v}
function int(v,min=0,max=1000000000){const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)fail('Invalid number.');return n}
function pass(p){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(p,salt,64).toString('hex')}
function verify(p,h){try{const [s,x]=h.split(':');return timingSafeEqual(Buffer.from(x,'hex'),scryptSync(p,s,64))}catch{return false}}
const STAFF=['admin','support','operations','qa','finance','hr','marketing','compliance'];
const isStaff=u=>STAFF.includes(u.role);
const permits=(u,roles)=>{if(u.role!=='admin'&&!roles.includes(u.role))fail('You do not have permission for this action.',403)};
const services=['Writing from scratch','Humanize AI','Rewriting','Editing and proofreading','Content writing','Creative writing','Report writing','Technical writing','Proposal writing','Business planning','Resume and cover letter writing','Literature search','Research and summaries','Presentation creation','Transcription','Statistical analysis','Data entry','Website content','Scriptwriting','Book editing','Formatting only','Other','Proofreading','Copy editing','Formatting & references','Research coaching','Writing consultation','Business & professional writing','Tutoring & feedback','Data analysis','Programming & technology','Design & presentation','Academic editing','Research support','Translation'];
const checks=['Word count','Document structure','Formatting','Spelling & grammar','Readability','Citation consistency','Reference completeness','Accessibility','Terminology consistency','Language consistency','Heading hierarchy','Table & figure labels','Broken links','Duplicate text','Missing sections','File format','Page layout','Instruction coverage','Source attribution','Factual claims','Privacy & contact details','Document metadata'];
const detectors=["Turnitin", "GPTZero", "Copyleaks", "Originality AI", "Pangram AI", "Winston AI", "ZeroGPT", "QuillBot", "Scribbr", "Grammarly", "Sapling AI", "TraceGPT", "Smodin", "Quetext", "Isgen AI", "AI Detector Pro", "Detecting AI", "Decopy AI", "SciSpace", "Paperpal", "Trinka AI", "GPTKit", "Compilatio", "JustDone AI", "Surfer AI Detector", "Phrasly AI", "Monica AI Detector", "NoteGPT", "Merlin AI", "IvyPanda AI Detector"];
const contactPattern=/(?:[\w.+-]+\s*@\s*[\w.-]+\.[a-z]{2,}|(?:\+?254|0)[\s().-]*(?:\d[\s().-]*){9}|\b(?:whatsapp|telegram|signal|instagram)\b|https?:\/\/(?:wa\.me|t\.me)\/)/i;
const prohibitedPattern=/\b(?:do|complete|write|take|answer)\b.{0,55}\b(?:my|our|graded|assessed)\b.{0,35}\b(?:exam|test|assignment|coursework|thesis|dissertation|homework)\b|\b(?:bypass|beat|evade|fool|undetectable)\b.{0,35}\b(?:detector|turnitin|plagiarism|ai detection)\b/i;
const schema=`
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,password TEXT NOT NULL,role TEXT NOT NULL,code TEXT UNIQUE NOT NULL,active INTEGER DEFAULT 1,verified INTEGER DEFAULT 1,level INTEGER DEFAULT 0,skills TEXT DEFAULT '[]',bio TEXT DEFAULT '',phone TEXT DEFAULT '',payment_method TEXT DEFAULT '',available INTEGER DEFAULT 1,capacity INTEGER DEFAULT 4,last_seen TEXT,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),expires TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS password_resets(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL UNIQUE REFERENCES users(id),expires TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,ref TEXT UNIQUE NOT NULL,customer_id TEXT NOT NULL REFERENCES users(id),writer_id TEXT REFERENCES users(id),preferred_id TEXT REFERENCES users(id),title TEXT NOT NULL,service TEXT NOT NULL,subject TEXT NOT NULL,scope TEXT NOT NULL,words INTEGER NOT NULL,pages INTEGER NOT NULL,quantity INTEGER NOT NULL,format TEXT NOT NULL,style TEXT NOT NULL,language TEXT NOT NULL,due TEXT NOT NULL,checks TEXT NOT NULL,total INTEGER NOT NULL,comp INTEGER NOT NULL,status TEXT NOT NULL,paid INTEGER DEFAULT 0,released INTEGER DEFAULT 0,revision_hold INTEGER DEFAULT 0,hold INTEGER DEFAULT 0,delivered TEXT,created TEXT NOT NULL,updated TEXT NOT NULL,revision_count INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS history(id TEXT PRIMARY KEY,order_id TEXT NOT NULL REFERENCES orders(id),actor TEXT,action TEXT NOT NULL,detail TEXT NOT NULL,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY,order_id TEXT NOT NULL REFERENCES orders(id),sender TEXT NOT NULL REFERENCES users(id),writer_id TEXT,channel TEXT NOT NULL,owner_id TEXT,body TEXT NOT NULL,status TEXT NOT NULL,flag TEXT DEFAULT '',created TEXT NOT NULL,released TEXT,read_at TEXT,reviewer TEXT);
CREATE TABLE IF NOT EXISTS intake(oid TEXT PRIMARY KEY,profile TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY,order_id TEXT NOT NULL REFERENCES orders(id),uploader TEXT NOT NULL REFERENCES users(id),writer_id TEXT,kind TEXT NOT NULL,name TEXT NOT NULL,mime TEXT NOT NULL,content BLOB NOT NULL,size INTEGER NOT NULL,status TEXT NOT NULL,extracted TEXT NOT NULL,scan TEXT NOT NULL,flag TEXT NOT NULL,created TEXT NOT NULL,released TEXT,reviewer TEXT);
CREATE TABLE IF NOT EXISTS qa(id TEXT PRIMARY KEY,order_id TEXT NOT NULL REFERENCES orders(id),file_id TEXT NOT NULL REFERENCES files(id),report TEXT NOT NULL,decision TEXT NOT NULL DEFAULT 'pending',notes TEXT DEFAULT '',reviewer TEXT,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS revisions(id TEXT PRIMARY KEY,order_id TEXT NOT NULL REFERENCES orders(id),customer_id TEXT NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL,decision TEXT DEFAULT '',created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS disputes(id TEXT PRIMARY KEY,order_id TEXT NOT NULL REFERENCES orders(id),opened_by TEXT NOT NULL REFERENCES users(id),reason TEXT NOT NULL,status TEXT NOT NULL,created TEXT NOT NULL,resolved TEXT,decision TEXT DEFAULT '',reviewer TEXT);
CREATE UNIQUE INDEX IF NOT EXISTS dispute_open_order ON disputes(order_id) WHERE status='Open';
CREATE TABLE IF NOT EXISTS reviews(order_id TEXT PRIMARY KEY REFERENCES orders(id),customer_id TEXT NOT NULL,writer_id TEXT NOT NULL,rating INTEGER NOT NULL,body TEXT NOT NULL,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,label TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS journal(id TEXT PRIMARY KEY,kind TEXT NOT NULL,ref TEXT UNIQUE NOT NULL,order_id TEXT,writer_id TEXT,description TEXT NOT NULL,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY AUTOINCREMENT,journal_id TEXT NOT NULL REFERENCES journal(id),account_id TEXT NOT NULL REFERENCES accounts(id),amount INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS payouts(id TEXT PRIMARY KEY,writer_id TEXT NOT NULL REFERENCES users(id),batch TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL,method TEXT NOT NULL,created TEXT NOT NULL,UNIQUE(writer_id,batch));
CREATE TABLE IF NOT EXISTS payout_items(payout_id TEXT NOT NULL REFERENCES payouts(id),journal_id TEXT NOT NULL REFERENCES journal(id),PRIMARY KEY(payout_id,journal_id));
CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY,ref TEXT UNIQUE NOT NULL,user_id TEXT NOT NULL REFERENCES users(id),category TEXT NOT NULL,subject TEXT NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL,priority TEXT NOT NULL,assigned TEXT,created TEXT NOT NULL,updated TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ticket_replies(id TEXT PRIMARY KEY,ticket_id TEXT NOT NULL REFERENCES tickets(id),sender TEXT NOT NULL REFERENCES users(id),body TEXT NOT NULL,internal INTEGER NOT NULL DEFAULT 0,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),title TEXT NOT NULL,body TEXT NOT NULL,order_id TEXT,read_at TEXT,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS penalties(id TEXT PRIMARY KEY,writer_id TEXT NOT NULL REFERENCES users(id),order_id TEXT,amount INTEGER NOT NULL,reason TEXT NOT NULL,evidence TEXT NOT NULL,status TEXT NOT NULL,appeal TEXT DEFAULT '',created TEXT NOT NULL,reviewer TEXT);
CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,actor TEXT,action TEXT NOT NULL,entity TEXT NOT NULL,detail TEXT NOT NULL,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS expenses(id TEXT PRIMARY KEY,amount INTEGER NOT NULL,category TEXT NOT NULL,note TEXT NOT NULL,created TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS order_customer ON orders(customer_id,status); CREATE INDEX IF NOT EXISTS order_writer ON orders(writer_id,status); CREATE INDEX IF NOT EXISTS message_order ON messages(order_id,created); CREATE INDEX IF NOT EXISTS file_order ON files(order_id); CREATE INDEX IF NOT EXISTS entries_account ON entries(account_id); CREATE INDEX IF NOT EXISTS notice_user ON notifications(user_id,created);
`;db.exec(schema);
// Additive migration: existing local databases and legacy quality preferences are preserved.
if(!all('PRAGMA table_info(users)').some(c=>c.name==='archived_at'))db.exec("ALTER TABLE users ADD COLUMN archived_at TEXT");
db.exec("CREATE TABLE IF NOT EXISTS partner_identities(name TEXT PRIMARY KEY CHECK(name IN ('Joe','Elijah')),user_id TEXT UNIQUE NOT NULL REFERENCES users(id))");

if(!all('PRAGMA table_info(orders)').some(c=>c.name==='detectors'))db.exec("ALTER TABLE orders ADD COLUMN detectors TEXT NOT NULL DEFAULT '[]'");
run("INSERT INTO settings(key,value) VALUES('version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",JSON.stringify('0.9.9-cloud-public-preview'));for(const t of ['journal','entries','audit'])for(const op of ['UPDATE','DELETE'])db.exec(`CREATE TRIGGER IF NOT EXISTS protect_${t}_${op} BEFORE ${op} ON ${t} BEGIN SELECT RAISE(ABORT,'Posted financial and audit records cannot be changed'); END;`);
const defaultSettings={baseFee:40000,unitFee:30000,writerPercent:25,reviewDays:20,assignmentLimit:4,payoutDays:[5,20],qaMode:'Human approval required',supportHours:'24/7',version:'0.9.9-cloud-public-preview'};
for(const [k,v] of Object.entries(defaultSettings))run('INSERT OR IGNORE INTO settings VALUES(?,?)',k,JSON.stringify(v));
const settings=()=>Object.fromEntries(all("SELECT * FROM settings WHERE key NOT LIKE 'reminder:%' AND key NOT LIKE 'payout_done_%'").map(x=>[x.key,JSON.parse(x.value)]));
function account(a,label=a){run('INSERT OR IGNORE INTO accounts VALUES(?,?)',a,label);return a}
function journal(kind,ref,orderId,writerId,description,items,date=now()){
 if(items.reduce((n,x)=>n+x[1],0)!==0||items.some(x=>!Number.isSafeInteger(x[1])))throw Error('Unbalanced journal');
 if(get('SELECT id FROM journal WHERE ref=?',ref))return null;
 const j=id();run('INSERT INTO journal VALUES(?,?,?,?,?,?,?)',j,kind,ref,orderId||null,writerId||null,description,date);
 for(const [a,amount] of items){account(a);run('INSERT INTO entries(journal_id,account_id,amount) VALUES(?,?,?)',j,a,amount)}return j;
}
// Debit-positive accounting. Writer liabilities have credit balances, displayed as positive earnings.
const wallet=w=>-(get('SELECT COALESCE(SUM(amount),0) AS n FROM entries WHERE account_id=?','writer:'+w).n);
function audit(u,a,e,d=''){run('INSERT INTO audit VALUES(?,?,?,?,?,?)',id(),u?.id||null,a,e,typeof d==='string'?d:JSON.stringify(d),now())}
function hist(o,u,a,d=''){run('INSERT INTO history VALUES(?,?,?,?,?,?)',id(),o,u?.id||null,a,d,now());audit(u,a,o,d)}
function notice(u,t,b,o=null){if(u)run('INSERT INTO notifications VALUES(?,?,?,?,?,?,?)',id(),u,t,b,o,null,now())}
function order(o){const r=get('SELECT * FROM orders WHERE id=?',o);if(!r)fail('Order not found.',404);return r}
function access(u,o){if(ops.job(o)&&u.role!=='admin'&&o.writer_id!==u.id)fail('Private job.',403);if(!isStaff(u)&&u.id!==o.customer_id&&u.id!==o.writer_id)fail('Order not found.',404);if(isStaff(u)&&!['admin','support','operations','qa','finance','compliance'].includes(u.role))fail('Order access not permitted.',403)}
function openDispute(o){return get("SELECT * FROM disputes WHERE order_id=? AND status='Open'",o.id)}
function state(o,s,u,d=''){run('UPDATE orders SET status=?,updated=? WHERE id=?',s,now(),o.id);hist(o.id,u,s,d)}
const pageCount=o=>o.pages%1?o.pages:Math.max(Number(o.pages)||0,Math.ceil(o.words/300));
function quote(b){const s=settings(),words=int(b.words||0,0,300000),pages=int(b.pages||0,0,1000)||Math.ceil(words/300),quantity=int(b.quantity||1,1,100);if(words>pages*300)fail('Each page holds up to 300 words. Increase the page count.');const units=Math.max(1,pages,quantity);const total=s.baseFee+s.unitFee*units;return {total,comp:Math.round(total*s.writerPercent/100),units,words,pages,quantity}}
function pay(o,u){if(o.paid)return; if(o.status!=='Awaiting payment')fail('Order is not awaiting payment.');journal('customer_payment','pay:'+o.id,o.id,null,'Simulated customer payment',[['cash:demo',o.total],['held:'+o.id,-o.total]]);run('UPDATE orders SET paid=1 WHERE id=?',o.id);state(o,'Awaiting assignment',u,'Demo payment confirmed; no money moved.');notice(o.customer_id,'Payment recorded','Your order is ready for support review.',o.id)}
function settle(o,u,reason,creditDate=now()){if(o.status!=='Delivered'||o.hold)fail('Order cannot be completed while it is on hold.');if(!o.paid||!o.writer_id)fail('Missing payment or writer.');
 if(o.revision_hold){journal('revision_release','rev-release:'+o.id+':'+o.revision_count,o.id,o.writer_id,'Revision reserve released',[['reserve:'+o.id,o.comp],['writer:'+o.writer_id,-o.comp]]);run('UPDATE orders SET revision_hold=0 WHERE id=?',o.id)}
 else if(!o.released){if(get('SELECT 1 FROM jobs WHERE oid=?',o.id))journal('job_earning','release:'+o.id,o.id,o.writer_id,'Private job approved',[['expense:jobs',o.comp],['writer:'+o.writer_id,-o.comp]]);else journal('earnings_release','release:'+o.id,o.id,o.writer_id,'Writer earnings credited',[['held:'+o.id,o.total],['writer:'+o.writer_id,-o.comp],['revenue',-(o.total-o.comp)]],creditDate);run('UPDATE orders SET released=1 WHERE id=?',o.id)}
 run("UPDATE revisions SET status='Completed' WHERE order_id=? AND status='Accepted'",o.id);state(o,'Completed',u,reason);promote(o.writer_id);notice(o.writer_id,'Earnings released','Approved earnings for '+o.ref+' are in your wallet.',o.id);notice(o.customer_id,'Order completed','Thank you. Optional feedback helps us improve.',o.id);
}
function expire(date=new Date()){const cutoff=new Date(date.getTime()-20*DAY).toISOString();return tx(()=>{let n=0;for(const o of all("SELECT * FROM orders WHERE status='Delivered' AND id NOT IN (SELECT oid FROM jobs) AND hold=0 AND delivered IS NOT NULL AND delivered<=?",cutoff)){settle(o,null,'20-day customer review period expired');n++}return n})}
function acceptRevision(o,r,u){if(!['Delivered','Completed'].includes(o.status)||r.status!=='Pending')fail('Revision is no longer eligible.');const count=o.revision_count+1; if(o.released&&!o.revision_hold){journal('revision_reserve','reserve:'+o.id+':'+count,o.id,o.writer_id,'Eligible revision: earnings reserved',[['writer:'+o.writer_id,o.comp],['reserve:'+o.id,-o.comp]]);run('UPDATE orders SET revision_hold=1 WHERE id=?',o.id)}run('UPDATE orders SET revision_count=?,hold=0 WHERE id=?',count,o.id);run("UPDATE revisions SET status='Accepted',decision=? WHERE id=?",'Approved by support',r.id);state(o,'Revision',u,r.reason);notice(o.writer_id,'Revision required','Review the accepted revision request in your order.',o.id);notice(o.customer_id,'Revision accepted','Your writer has been notified.',o.id)}
function addUser(email,name,role,pw,verified=1){const uid=id();const prefix=role==='customer'?'C':role==='writer'?'W':'S';const code=prefix+'-'+randomBytes(3).toString('hex').toUpperCase();run('INSERT INTO users(id,email,name,password,role,code,verified,created) VALUES(?,?,?,?,?,?,?,?)',uid,email,name,pass(pw),role,code,verified,now());return get('SELECT * FROM users WHERE id=?',uid)}
function validatedSkills(value,required=false){
 if(!Array.isArray(value)||value.length>services.length||value.some(x=>!services.includes(x)))fail('Select listed services only.');
 const chosen=[...new Set(value)];if(required&&!chosen.length)fail('Choose at least one primary service.');return chosen
}
function revokeCredentials(uid){run('DELETE FROM sessions WHERE user_id=?',uid);run('DELETE FROM password_resets WHERE user_id=?',uid)}
function reauth(u,b){limit('reauth:'+u.id,8,60000);if(!verify(str(b.currentPassword,200,true),u.password))fail('Current password is incorrect.',403)}
function validEmail(value){const email=str(value,254,true).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||(CLOUD&&email.endsWith('@skillmatch.demo')))fail('Enter a valid email address.');return email}
function accountDetails(x){return {...cleanUser(x,true),created:x.created,last_seen:x.last_seen,archived_at:x.archived_at,topics:get('SELECT topics FROM subjects WHERE writer=?',x.id)?.topics||''}}
function seed(){
 if(CLOUD){
  tx(()=>{
   const existing=get('SELECT id FROM users LIMIT 1')
   for(const [email,name,pw] of [[CLOUD.joeEmail,'Joe',CLOUD.joePassword],[CLOUD.elijahEmail,'Elijah',CLOUD.elijahPassword]]){
    const mapped=get('SELECT user_id FROM partner_identities WHERE name=?',name)
    let u=mapped?get('SELECT * FROM users WHERE id=?',mapped.user_id):get('SELECT * FROM users WHERE email=?',email)
    if(!u){if(existing||mapped)throw Error('Partner account missing from checkpoint. Restore the existing identity.');u=addUser(email,name,'admin',pw)}
    if(u.role!=='admin'||!u.active||u.archived_at)throw Error('Partner account is not an active administrator.')
    run('INSERT OR IGNORE INTO partner_identities VALUES(?,?)',name,u.id)
    // The configured passwords are bootstrap credentials, never resets of living accounts.
   }
  })
  return
 }
 if(get('SELECT id FROM users LIMIT 1'))return;tx(()=>{
 const a=addUser('admin@skillmatch.demo','Demo Administrator','admin','SkillMatchDemo!2026');const c=addUser('customer@skillmatch.demo','Demo Customer','customer','SkillMatchDemo!2026');const w=addUser('writer@skillmatch.demo','Demo Writer','writer','SkillMatchDemo!2026');const w2=addUser('writer2@skillmatch.demo','Demo Writer Two','writer','SkillMatchDemo!2026');const s=addUser('support@skillmatch.demo','Demo Support','support','SkillMatchDemo!2026');
 run('UPDATE users SET level=2,skills=?,payment_method=?,bio=? WHERE id=?',JSON.stringify(['Proofreading','Research coaching','Copy editing','Business & professional writing','Formatting & references']),'Demo M-Pesa (not connected)','Editorial and business document specialist.',w.id);
 run('UPDATE users SET level=1,skills=?,payment_method=? WHERE id=?',JSON.stringify(['Research coaching','Tutoring & feedback']),'Demo bank account (not connected)',w2.id);
 const titles=[['Edit a business proposal','Copy editing','In progress',1500],['Proofread a personal statement','Proofreading','Delivered',750],['Format a community report','Formatting & references','Completed',1200],['Review a research plan','Research coaching','Awaiting assignment',500],
 ['Polish an annual report','Copy editing','Awaiting assignment',1200],
 ['Check a survey dataset','Data analysis','Awaiting assignment',1800],
 ['Proofread a press release','Proofreading','Awaiting assignment',650],
 ['Review a product roadmap','Business & professional writing','Awaiting assignment',950],['Edit an organisation newsletter','Copy editing','Completed',1000],['Review presentation speaker notes','Writing consultation','Revision',650],['Proofread a project update','Proofreading','QA review',25]];
 for(let i=0;i<titles.length;i++){const [title,service,st,words]=titles[i],oid=id(),created=new Date(Date.now()-(i===8?18:i+1)*DAY).toISOString(),due=new Date(Date.now()+(i+2)*DAY).toISOString(),q=quote({words,pages:0,quantity:1});run(`INSERT INTO orders(id,ref,customer_id,writer_id,title,service,subject,scope,words,pages,quantity,format,style,language,due,checks,total,comp,status,created,updated) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,oid,'SM-'+(1041+i),c.id,st==='Awaiting assignment'?null:w.id,title,service,['Business','Personal writing','Community','Education','Business','Statistics','Media','Strategy','Media','Presentations','Business'][i],'Review the provided draft, preserve the original author’s ideas, improve clarity and flag any unclear passages.',words,q.pages,1,'DOCX','As provided','English',due,JSON.stringify(['Word count','Document structure','Instruction coverage']),q.total,q.comp,'Awaiting payment',created,created);pay(order(oid),c);if(st!=='Awaiting assignment'){state(order(oid),st==='Completed'||st==='Delivered'?'Delivered':st,a,'Seeded demonstration order');if(st==='Completed'||st==='Delivered')run('UPDATE orders SET delivered=? WHERE id=?',created,oid);if(st==='Completed'){settle(order(oid),c,'Demo customer approved',created);run('INSERT INTO reviews VALUES(?,?,?,?,?,?)',oid,c.id,w.id,5,'Clear, helpful editorial feedback.',created)}if(i===0){run('INSERT INTO messages VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',id(),oid,c.id,w.id,'order',null,'Please preserve the original meaning and use a professional tone.','approved','',created,created,created,a.id);run('INSERT INTO messages VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',id(),oid,w.id,w.id,'order',null,'Understood. I will focus on clarity and consistency.','approved','',created,created,null,a.id);run('INSERT INTO messages VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',id(),oid,c.id,w.id,'order',null,'Please flag any missing information in the draft.','pending','',now(),null,null,null)}}}
 for(const o of all("SELECT * FROM orders WHERE status IN ('Delivered','Completed')")){const text='Illustrative editorial review for '+o.title+'.\n\nSuggested improvement: use a consistent professional tone and preserve the original author’s meaning. This is sample feedback for the local demonstration.';const f=id();run('INSERT INTO files(id,order_id,uploader,writer_id,kind,name,mime,content,size,status,extracted,scan,flag,created,released,reviewer) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',f,o.id,o.writer_id,o.writer_id,'final','editorial-feedback.txt','text/plain',Buffer.from(text),Buffer.byteLength(text),'approved',text,'Synthetic example only','',o.created,o.delivered,a.id);}
 run("UPDATE orders SET created=strftime('%Y-%m-%dT%H:%M:%fZ','now'),due=? WHERE service='Data analysis' AND status='Awaiting assignment'",new Date(Date.now()+1.75*3600000).toISOString());
 const pending=get("SELECT * FROM orders WHERE ref='SM-1051'");
 run("UPDATE orders SET format='TXT', scope=?,detectors=? WHERE id=?", 'Preserve the author’s meaning (60 marks)\nUse clear, consistent wording (40 marks)',JSON.stringify(['GPTZero','Copyleaks']),pending.id);
 const content='Our community project is on schedule. The team completed the first review on Monday. Please send feedback by Friday so we can publish the update.';
 const fid=insertUpload(pending,w,'final',{name:'project-update.txt',buf:Buffer.from(content),extracted:content,scan:'Synthetic demonstration file',flag:''});
 intake(order(pending.id));const report=evidenceReport(order(pending.id),get('SELECT * FROM files WHERE id=?',fid));
 run('INSERT INTO qa(id,order_id,file_id,report,created) VALUES(?,?,?,?,?)',id(),pending.id,fid,JSON.stringify(report),now());
 const demo=get("SELECT * FROM orders WHERE ref='SM-1049'");
 const sample=get("SELECT * FROM files WHERE order_id=?",demo.id);
 if(sample)run("INSERT INTO qa(id,order_id,file_id,report,created,decision,notes,reviewer) VALUES(?,?,?,?,?,'approved',?,?)",id(),demo.id,sample.id,JSON.stringify(inspect(demo,sample)),demo.created,'Historical demonstration only. No external checks performed.',a.id);
 const tid=id();run('INSERT INTO tickets VALUES(?,?,?,?,?,?,?,?,?,?,?)',tid,'TKT-1001',c.id,'Orders','Question about document format','Could I receive the edited document in Word format?','New','Normal',s.id,now(),now());audit(a,'demo_seed','platform','Illustrative data only');
 })}
db.exec(`
CREATE TABLE IF NOT EXISTS questions(id TEXT PRIMARY KEY,oid TEXT,writer TEXT,question TEXT,answer TEXT,created TEXT);
CREATE INDEX IF NOT EXISTS questions_order ON questions(oid);
CREATE TABLE IF NOT EXISTS manual_level(writer TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS applications(oid TEXT, writer TEXT, created TEXT, PRIMARY KEY(oid,writer));
CREATE TABLE IF NOT EXISTS takes(oid TEXT PRIMARY KEY, writer TEXT, created TEXT);
CREATE TABLE IF NOT EXISTS trust(writer TEXT, score INTEGER, created TEXT);
CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY, writer TEXT, kind TEXT, reason TEXT, evidence TEXT, until_date TEXT, actor TEXT, created TEXT, appeal TEXT, resolution TEXT, closed TEXT);
CREATE TABLE IF NOT EXISTS refunds(id TEXT PRIMARY KEY,oid TEXT,reason TEXT,requested INTEGER,amount INTEGER,share INTEGER,status TEXT,created TEXT,reviewer TEXT,decision TEXT);
CREATE TABLE IF NOT EXISTS briefs(oid TEXT PRIMARY KEY,details TEXT);
CREATE TABLE IF NOT EXISTS subjects(writer TEXT PRIMARY KEY,topics TEXT);
CREATE INDEX IF NOT EXISTS orders_writer ON orders(writer_id,status);
CREATE INDEX IF NOT EXISTS qa_orders ON qa(order_id);
CREATE INDEX IF NOT EXISTS files_orders ON files(order_id);
`);
run("UPDATE settings SET value='25' WHERE key='writerPercent'");
if(!all("PRAGMA table_info(applications)").some(c=>c.name==='message')){
 db.exec("ALTER TABLE applications ADD COLUMN message TEXT NOT NULL DEFAULT ''");
}
const sanctions=['Warning','Final warning','Probation','Retraining','Improvement plan','Auto-Take restriction','Assignment suspension','Termination'];
function standing(w){
 return all("SELECT * FROM cases WHERE writer=? ORDER BY created DESC",w).map(x=>({...x,active:!x.closed&&(!x.until_date||x.until_date>now())}));
}
const blocked=w=>standing(w).some(x=>x.active&&['Assignment suspension','Termination'].includes(x.kind));
function trust(w){
 const p=performance(w.id), cases=standing(w.id),active=cases.filter(x=>x.active);
 const list=all('SELECT * FROM orders WHERE writer_id=?',w.id);
 const jobs=list.filter(o=>['Assigned','Revision','In progress'].includes(o.status));
 const qa=all("SELECT q.* FROM qa q JOIN files f ON q.file_id=f.id WHERE f.uploader=? AND q.decision!='pending'",w.id);
 const sampler=qa.map(q=>JSON.parse(q.report).evaluation).filter(Boolean);
 const ratio=(n,d)=>d?Math.round(n*100/d):null;
 const finished=list.filter(o=>o.status==='Completed');
 const sent=finished.map(o=>[get("SELECT MIN(created) t FROM files WHERE order_id=? AND kind='final' AND uploader=?",o.id,w.id).t||o.delivered,o.due]).filter(x=>x[0]);
 const past=list.filter(o=>o.status==='Completed'||(o.status==='In progress'&&o.due<now()&&!o.hold));
 const parts=[
 ['Quality assurance',25,ratio(qa.filter(q=>q.decision==='approved').length,qa.length)],
 ['On-time delivery',20,ratio(sent.filter(([a,b])=>a<=b).length,sent.length)],
 ['Instruction compliance',15,ratio(sampler.filter(x=>x.instructions).length,sampler.length)],
 ['Revision record',10,ratio(finished.filter(o=>!o.revision_count).length,finished.length)],
 ['Completion',10,ratio(finished.length,past.length)],
 ['Customer feedback',10,p.rating?Math.round(p.rating*20):null],
 ['Policy compliance',10,Math.max(0,100-active.length*20)]];
 const weights=parts.reduce((s,[,n,v])=>s+(v===null?0:n),0);
 const score=weights===10?null:Math.round(parts.reduce((s,[,n,v])=>s+n*v,0)/weights);
 const history=all('SELECT score,created FROM trust WHERE writer=? ORDER BY rowid DESC LIMIT 20',w.id);
 if(score!=null&&history[0]?.score!==score){
  const created=now();run('INSERT INTO trust VALUES(?,?,?)',w.id,score,created);history.unshift({score,created});
 }
 const taken=all('SELECT oid FROM takes WHERE writer=?',w.id).map(x=>x.oid);
 const used=jobs.filter(o=>taken.includes(o.id)).length;
 const max=[0,0,1,2,3][w.level]??0;
 const cap=Math.min(max,score===null||score<80?1:max);
 const remaining=Math.max(0,Math.min(cap-used,w.capacity-jobs.length));
 const reason=!max?'Application only':!w.verified?'Verification needed':!w.available?'Unavailable':active.some(x=>!['Warning','Improvement plan'].includes(x.kind))?'Restricted':score!==null&&score<70?'Performance review':!remaining?'At capacity':'';
 return {parts,score,history,cases,max,used,remaining,reason,taken,work:jobs.reduce((n,o)=>n+Math.max(o.words,300*o.pages),0),sample:finished.length,topics:get('SELECT topics FROM subjects WHERE writer=?',w.id)?.topics||''};
}
function listing(w,o,t){
 const hours=(Date.parse(o.due)-Date.now())/3600000;
 const load=Math.max(o.words,o.pages*300,300*o.quantity);
 const topics=t.topics.toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
 const technical=/engineering|coding|programming|statistics|data analysis|technical/i.test(o.subject+' '+o.service+' '+o.title);
 const docs=all("SELECT id,name,status,flag,scan,size,length(extracted) AS chars FROM files WHERE order_id=? AND kind='instructions' ORDER BY id",o.id);
 const match=JSON.parse(w.skills).includes(o.service);
 const pending=!!get('SELECT 1 FROM questions WHERE oid=? AND answer IS NULL',o.id);
 const applied=!!get('SELECT 1 FROM applications WHERE oid=? AND writer=?',o.id,w.id);
 const privateJob=ops.job(o);const eligible=(!privateJob||privateJob.auto)&&!pending&&!applied&&pageCount(o)<=10&&t.remaining>0&&!t.reason&&match&&(!o.preferred_id||o.preferred_id===w.id)&&
  !docs.some(d=>d.status!=='approved'||d.flag||d.scan.startsWith('Quarantined')||!privateJob&&(!d.chars||d.chars>30000))&&
  !prohibitedPattern.test(o.title+' '+o.scope)&&!contactPattern.test(o.scope)&&
  (!technical||w.level>=2&&t.score>=85&&topics.some(x=>o.subject.toLowerCase().includes(x)))&&
  (hours>=24||w.level>=3&&t.score>=90&&t.sample>=5)&&
  load<=[750,1500,3000,6000,15000][w.level]&&
  (load<=2000||t.score>=85&&t.sample>=3)&&(ops.view(o,w).urgent?hours>0.25&&load<=Math.max(300,hours*600)&&t.work<=3000:hours>2+(load+t.work)/300)&&
  online(w);
 return {...ops.view(o,w),id:o.id,ref:o.ref,title:o.title,service:o.service,subject:o.subject,words:o.words,pages:pageCount(o),quantity:o.quantity,due:o.due,comp:o.comp,style:o.style,format:o.format,language:o.language,scope:o.scope,detectors:JSON.parse(o.detectors),details:brief(o.id),technical,
  fingerprint:createHash('sha256').update(JSON.stringify([o.id,o.updated,o.comp,docs,pending])).digest('hex'),
  auto:!!eligible,applied,
  created:o.created,checks:JSON.parse(o.checks||'[]'),
  documents:docs.filter(d=>d.status==='approved'&&!d.flag&&!d.scan.startsWith('Quarantined')).map(({id,name,size})=>({id,name,size})),
  pendingFiles:docs.filter(d=>d.status==='pending').length};
}
function brief(oid){return JSON.parse(get('SELECT details FROM briefs WHERE oid=?',oid)?.details||'{}')}
function available(w,t){
 if(!w.verified||blocked(w.id))return [];
 return all("SELECT * FROM orders WHERE paid=1 AND status='Awaiting assignment' AND writer_id IS NULL AND hold=0 AND due>? ORDER BY due",now()).filter(o=>ops.allowed(o,w)&&!openDispute(o)).map(o=>listing(w,o,t));
}
// Only order-specific, approved instructions can be viewed during recruitment.
function publicBrief(w,oid){
 if(w.role!=='writer'||!w.verified||blocked(w.id))fail('Verified writer access required.',403);
 const o=order(oid);
 if(!ops.allowed(o,w)||!o.paid||o.writer_id||o.status!=='Awaiting assignment'||o.hold||openDispute(o)||o.due<=now())fail('This opportunity is no longer available.',409);
 return listing(w,o,trust(w));
}
function withdraw(w,b){
 if(w.role!=='writer')fail('Writer account required.',403);
 return tx(()=>{
  const o=order(str(b.id,80,true));
  if(o.writer_id||o.status!=='Awaiting assignment')fail('The order is already closed to applications.',409);
  if(!run('DELETE FROM applications WHERE oid=? AND writer=?',o.id,w.id).changes)fail('Application no longer pending.',409);
  audit(w,'application_withdrawn',o.id);
 });
}
function requestOrder(w,b){
 if(w.role!=='writer')fail('Writer account required.',403);
 return tx(()=>{
  const o=order(str(b.id,80,true));
  if(!ops.allowed(o,w)||!w.verified||blocked(w.id)||!o.paid||o.hold||o.writer_id||o.status!=='Awaiting assignment'||openDispute(o)||o.due<=now())fail('This order is no longer available.',409);
  const message=str(b.message,1500,true);
  if(message.split(/\s+/).filter(x=>/\p{L}/u.test(x)).length<3)fail('Enter at least three words explaining why you are applying.');
  if(!ops.job(o)&&privacy(message)!=='pass')fail('Remove contact details from the application.');
  if(b.bid!=null||b.price!=null)fail('This order has a fixed fee.');
  const offer=listing(w,o,trust(w));
  if(offer.applied||offer.auto!==(b.auto===true)||(offer.auto||b.fingerprint)&&offer.fingerprint!==b.fingerprint)fail('Availability or terms changed. Reopen this order.',409);
  if(offer.auto&&![b.read,b.skills,b.terms].every(x=>x===true||x==='on'))fail('Confirm all three statements.');
  run('INSERT INTO applications(oid,writer,created,message) VALUES(?,?,?,?)',o.id,w.id,now(),message);
  audit(w,'application',o.id);
  if(!offer.auto){notice(o.customer_id,'New application',o.ref,o.id);return {assigned:false}}
  run('UPDATE orders SET writer_id=? WHERE id=?',w.id,o.id);
  run('INSERT OR REPLACE INTO takes VALUES(?,?,?)',o.id,w.id,now());
  state(o,'In progress',w,'Auto-Take confirmed');
  notice(w.id,'Auto-Take confirmed',o.ref+' is in your assigned orders.',o.id);
  notice(o.customer_id,'Writer assigned',o.ref+' is in progress.',o.id);
  audit(w,'auto_take',o.id,{brief:offer.fingerprint,confirmed:true});
  return {assigned:true};
 });
}
function reversed(oid){return get("SELECT COALESCE(sum(amount),0) total,COALESCE(sum(share),0) comp FROM refunds WHERE oid=? AND status='Approved'",oid)}
function refundDecision(u,r,amount,note){
 const o=order(r.oid);
 if(r.status!=='Pending'||o.status==='Cancelled'||o.hold||o.revision_hold||openDispute(o))fail('Resolve existing holds or disputes before processing this refund.');
 if(amount){
  if(amount>o.total||amount>r.requested)fail('Refund exceeds the requested or remaining amount.');
  if(['Assigned','Awaiting assignment'].includes(o.status)&&amount!==o.total)fail('A full refund is required before work starts.');
  const prev=reversed(o.id);
  const share=o.comp-Math.round((o.total-amount)*(o.comp+prev.comp)/(o.total+prev.total));
  journal('refund','refund:'+r.id,o.id,o.released?o.writer_id:null,'Simulated order refund',
    [...(o.released?[['writer:'+o.writer_id,share],['revenue',amount-share]]:[['held:'+o.id,amount]]),['cash:demo',-amount]]);
  run('UPDATE orders SET total=total-?,comp=comp-? WHERE id=?',amount,share,o.id);
  run('UPDATE refunds SET share=? WHERE id=?',share,r.id);
  if(amount===o.total){
   state(o,'Cancelled',u,'Full refund recorded');
   run("UPDATE qa SET decision='cancelled' WHERE order_id=? AND decision='pending'",o.id);
  }
  notice(o.writer_id,'Order adjustment',o.ref+' · Earnings reduced by KSh '+share/100,o.id);
 }
 const status=amount?'Approved':'Declined';
 run('UPDATE refunds SET status=?,amount=?,decision=?,reviewer=? WHERE id=?',status,amount,note,u.id,r.id);
 notice(o.customer_id,'Refund '+status.toLowerCase(),o.ref+' · KSh '+amount/100+' · '+note,o.id);
 hist(o.id,u,'Refund '+status,note);audit(u,'refund_'+status,r.id,{amount,note});
}
function requestRefund(u,o,reason,staff=false){if(ops.job(o))fail('Private jobs do not use refunds.');
 if(!o.paid||o.status==='Cancelled'||get("SELECT 1 FROM refunds WHERE oid=? AND status='Pending'",o.id))fail('Order is unpaid, cancelled or already under review.');
 const rid=id();
 run("INSERT INTO refunds VALUES(?,?,?,?,0,0,'Pending',?,NULL,NULL)",rid,o.id,reason,o.total,now());
 audit(u,'refund_requested',rid,reason);
 if(o.status==='Awaiting assignment'||staff)refundDecision(u,get('SELECT * FROM refunds WHERE id=?',rid),o.total,reason);
}

function profileFor(oid){
 const stored=get('SELECT profile FROM intake WHERE oid=?',oid);
 return stored?JSON.parse(stored.profile):null;
}
function digest(data){return createHash('sha256').update(data).digest('hex')}
function intake(o,legacy=false){
 if(profileFor(o.id))return;
 const inputs=all("SELECT id,name,content,extracted,flag,status FROM files WHERE order_id=? AND kind='instructions' ORDER BY rowid",o.id);
 const files=inputs.map(f=>({id:f.id,name:f.name,hash:digest(f.content),characters:f.extracted.length,screen:f.flag?'Flagged':f.status==='approved'?'Cleared':'Check manually'}));
 const findings=[];
 if(/rubric/i.test(o.scope)&&!inputs.some(f=>/rubric/i.test(f.name+' '+f.extracted)))findings.push('Confirm where to find the requested rubric.');
 if(!files.length&&/\b(attached|attachment|enclosed)\b/i.test(o.scope))findings.push('Instructions mention an attachment but none was supplied.');
 if(files.some(f=>!f.characters))findings.push('Some source material needs manual reading.');
 const data={created:now(),legacy,scope:o.scope,title:o.title,service:o.service,subject:o.subject,words:o.words,pages:pageCount(o),quantity:o.quantity,format:o.format,style:o.style,language:o.language,due:o.due,details:brief(o.id),checks:JSON.parse(o.checks),detectors:JSON.parse(o.detectors),files,findings};
 data.hash=digest(JSON.stringify(data));
 run('INSERT INTO intake VALUES(?,?)',o.id,JSON.stringify(data));
 audit(null,'aovce_intake',o.id,{hash:data.hash,findings,legacy});
}
function privacy(text){
 // Ignore conventional DOI identifiers in scholarly references.
 text=text.replace(/\b(?:https?:\/\/(?:dx\.)?doi\.org\/)?10\.\d{4,9}\/[-a-z0-9._;()/:]+/gi,' citation ');
 const normalized=text.normalize('NFKC').replace(/\p{Cf}/gu,'');
 if(contactPattern.test(normalized)||/\b(?:www\.|https?:\/\/|[\w.-]+\s*(?:@|\[at\]|\(at\))\s*[\w.-]+)|(?:\p{Nd}[\s.()+-]*){7,}/iu.test(normalized))return 'block';
 // Score bounded passages so a contact request cannot be diluted by a long paper.
 for(const paragraph of normalized.split(/\n+/)){
  const pieces=paragraph.match(/.{1,350}/gu)||[];
  for(const piece of pieces){
   const verdict=screen(piece);
   if(verdict==='block')return 'block';
  }
 }
 return /[\u0000-\u0008\uFFFD]|\p{Cf}/u.test(text)||!normalized.trim()?'review':'pass';
}
function bundle(o){
 return all("SELECT id,name,extracted,flag,scan,status FROM files WHERE order_id=? AND writer_id=? AND kind='attachment' AND status='staged' ORDER BY rowid",o.id,o.writer_id);
}
function evidenceReport(o,f){
 const r=inspect(o,f),profile=profileFor(o.id),parts=bundle(o);
 const prev=get("SELECT id,report,notes FROM qa WHERE order_id=? ORDER BY rowid DESC LIMIT 1",o.id);
 const prior=prev?JSON.parse(prev.report):null;
 const critical=[];
 if(parts.length+1<o.quantity)critical.push('Missing deliverables. Submit the complete package.');
 if(f.flag||f.scan.startsWith('Quarantined')||parts.some(p=>p.flag||p.scan.startsWith('Quarantined')))critical.push('Privacy or file safety issue. Replace the flagged material.');
 if(!f.extracted.trim()&&/\.(txt|md|csv)$/i.test(f.name))critical.push('The submission is empty.');
 if(!profile)critical.push('An original requirements record is required.');
 if(profile&&profile.scope!==o.scope)critical.push('The original instructions changed. Escalate before release.');
 if(parts.some(p=>!p.extracted.trim()))r.issues.push('Open and inspect each unreadable supporting file.');
 if(profile?.findings.length)r.issues.push(...profile.findings);
 const additional=all("SELECT id,name FROM files WHERE order_id=? AND kind='instructions' AND status='approved'",o.id).filter(x=>!profile?.files.some(a=>a.id===x.id));
 const record=parts.map(p=>({id:p.id,name:p.name,characters:p.extracted.length}));
 const previous=prev?{id:prev.id,notes:prev.notes,wordDelta:r.wordCount-prior.wordCount,unchanged:prior.hash===digest(f.content)}:null;
 if(previous?.unchanged)r.issues.push('Same main file as the last submission. Verify corrections.');
 if(r.technical)r.checks.push({name:'Technical accuracy',result:'Independent specialist confirmation required'});
 const sourceCount=Number(r.details?.sources);
 if(sourceCount>0)r.checks.push({name:'References',result:sourceCount+' requested. Check against the original publications.'});
 const missing=r.items.filter(i=>!i.evidence).length;
 const needsReview=!!(missing||r.issues.length);
 return {...r,profile,previous,additional,parts:record,critical,hash:digest(f.content),version:'AOVCE 0.7',needsReview,
  recommendation:critical.length?'Return for correction':needsReview?'Resolve findings before release':'Ready for Support verification',
  summary:r.items.length+' requirements checked for matching text. '+missing+' without matching passages. Confirm meaning, sources and technical accuracy manually.',
  draft:[...critical,r.draft].filter(Boolean).join('\n').slice(0,2800),
  modelState:aiEnabled()&&!critical.length?'queued':'local'};
}
async function runModel(qid){
 const q=get("SELECT * FROM qa WHERE id=? AND decision='pending'",qid);
 if(!q)return;
 const r=JSON.parse(q.report);
 if(!['queued','failed','local'].includes(r.modelState||'local')||r.critical?.length)return;
 r.modelState='running';
 run('UPDATE qa SET report=? WHERE id=?',JSON.stringify(r),qid);
 let ai=null;
 try{
  const o=order(q.order_id),file=get('SELECT * FROM files WHERE id=?',q.file_id);
  const instructions=all("SELECT extracted FROM files WHERE order_id=? AND kind='instructions' AND status='approved'",o.id).map(x=>x.extracted).join('\n');
  const submission=[file.extracted,...bundle(o).map(x=>x.extracted)].join('\n');
  if(file.flag||r.critical?.length||!submission.trim()||privacy(instructions+'\n'+submission+'\n'+o.scope)!=='pass'||instructions.length>40000||submission.length>70000)throw Error();
  ai=await aiReview({scope:o.scope,service:o.service,instructions,submission,words:o.words});
  if(!ai.summary.trim()||!ai.findings.length||!ai.findings.every(x=>x.requirement.trim()))ai=null;
 }catch{}
 const last=get("SELECT report FROM qa WHERE id=? AND decision='pending'",qid);
 if(!last)return;
 const next=JSON.parse(last.report);
 if(ai){
  next.ai=ai;
  if(ai.findings.some(x=>x.status!=='met')){
   next.needsReview=true;
   next.recommendation='Resolve AI findings before release';
  }
 }
 next.modelState=ai?'complete':'failed';
 run("UPDATE qa SET report=? WHERE id=?",JSON.stringify(next),qid);
 audit(null,'aovce_model_'+next.modelState,qid);
}
function recover(){
 for(const q of all("SELECT id,report FROM qa WHERE decision='pending'")){
  const r=JSON.parse(q.report);
  if(!['queued','running'].includes(r.modelState))continue;
  r.modelState=aiEnabled()?'queued':'failed';
  run('UPDATE qa SET report=? WHERE id=?',JSON.stringify(r),q.id);
  if(aiEnabled())void runModel(q.id);
 }
}

function inspect(o,f){
 const start=Date.now(),r=makeReport(o,f);
 const docs=all("SELECT id,name,status,extracted,kind FROM files WHERE order_id=? AND (kind='instructions' OR (kind='attachment' AND status='staged' AND uploader=?))",o.id,o.writer_id);
 const text=[f.extracted,...bundle(o).map(x=>x.extracted)].join('\n');
 const issues=[];
 if(!f.extracted.trim())issues.push('Final file unreadable. Inspect manually.');
 if(docs.some(d=>!d.extracted||!['approved','staged'].includes(d.status)))issues.push('Check missing, unreadable or unverified supporting files.');
 if(f.flag||f.scan.startsWith('Quarantined'))issues.push('Privacy or safety flag. Do not release.');
 if(o.format!=='Other'&&r.format!==o.format)issues.push('Requested format '+o.format+' differs from '+r.format+'.');
 if(o.pages&&r.wordCount>o.pages*300)issues.push('Check page limit. '+r.wordCount+' words exceeds '+o.pages*300+' for '+o.pages+' pages.');
 if(o.words&&r.wordCount<o.words)issues.push('Check length. '+r.wordCount+' words extracted against '+o.words+' requested.');
 if(o.quantity>1+docs.filter(d=>d.kind==='attachment'&&d.status==='staged').length)issues.push('Check missing deliverables.');
 if(/rubric/i.test(o.scope)&&!docs.some(d=>/rubric/i.test(d.name+' '+d.extracted)))issues.push('Locate the referenced rubric or request clarification.');
 const lines=text.split(/[.!?\n]+/).map(s=>s.trim()).filter(Boolean).slice(0,2000);
 for(const item of r.items){
  const tokens=[...new Set(item.requirement.toLowerCase().match(/[\p{L}\d]{5,}/gu)||[])].slice(0,12);
  let best=0;
  for(const line of lines){
   const norm=line.slice(0,2400).toLowerCase(),n=tokens.filter(t=>norm.includes(t)).length;
   if(n>best){best=n;item.evidence=line.slice(0,260)}
  }
  item.finding=best?'Possible evidence · unverified':'No matching passage located · check manually';
 }
 const rubric=r.items.filter(i=>/\d+\s*(%|marks?\b)/i.test(i.requirement)).map(i=>({criterion:i.requirement.slice(0,300),max:Number(i.requirement.match(/(\d+)\s*(%|marks?\b)/i)[1])})).filter(x=>x.max>0&&x.max<=1000);
 if(r.items.length===60)issues.push('Checklist may be truncated. Verify the entire original brief.');
 if(docs.some(d=>d.extracted?.length>=250000)||text.length>=250000)issues.push('Extracted text reached the local limit. Inspect the original file.');
 const technical=/data|technical|engineering|code|statistics|programming/i.test(o.subject+' '+o.service+' '+o.scope);
 if(technical)issues.push('Specialist review needed for technical claims, calculations and outputs.');
 return {...r,scope:o.scope,formatRequired:o.format,style:o.style,details:brief(o.id),file:f.name,issues,rubric,
  docs:docs.map(({name,status,kind,extracted})=>({name,status,kind,readable:!!extracted})),
  citations:(text.match(/\([^()\n]{0,65}(?:19|20)\d\d[a-z]?\)|\[\d+\]/g)||[]).slice(0,25),
  duration:Date.now()-start,technical,version:'AOVCE 0.3',
  draft:issues.concat(r.items.filter(i=>!i.evidence).map(i=>'Please clarify where you addressed: '+i.requirement)).join('\n').slice(0,2600)};
}
function evaluate(q,b){
 const r=JSON.parse(q.report);
 if(b.approve!==true||![true,'on'].includes(b.reviewed))fail('Confirm manual review.');
 const percent=v=>{if(!['number','string'].includes(typeof v)||String(v).trim()===''||!Number.isFinite(+v)||+v<0||+v>100)fail('Record every required percentage.');return Number(v)};
 const similarity=percent(b.similarity);
 const results=r.detectors.map(({name},i)=>({name,value:percent(b['det'+i])}));
 const rubric=(r.rubric||[]).map(({criterion,max},i)=>({criterion,max,earned:int(String(b['mark'+i]??'').trim()||-1,0,max)}));
 const attainment=rubric.length?rubric.reduce((s,x)=>s+x.earned,0)*100/rubric.reduce((s,x)=>s+x.max,0):null;
 if(b.approve&&(similarity>=5||results.some(x=>x.value>=7)))fail('Outside release thresholds. Request corrections or specialist review.');
 if(b.approve&&(b.instructions!=='on'&&b.instructions!==true||b.specialist!=='on'&&b.specialist!==true))fail('Record your manual verification.');
 if(b.approve&&(!b.instructions||!b.specialist||!b.notes?.trim()))fail('Verify all findings and document your review.');
 if(b.approve&&attainment!==null&&attainment<=95)fail('Rubric attainment must exceed 95%. Return for corrections.');
 return {similarity,results,rubric,attainment,instructions:!!b.instructions,exception:str(b.exception,1000),at:now()};
}

db.exec('CREATE TABLE IF NOT EXISTS jobs(oid TEXT PRIMARY KEY,ext TEXT UNIQUE,meta TEXT)');
seed();
const ops=operations({db,get,all,run,tx,now,id,fail,str,int,addUser,notice,hist,order,state,prepareUpload,settle,acceptRevision,blocked,verify,journal,wallet,DATA,cloudMode:!!CLOUD,partnerEmails:CLOUD?[CLOUD.joeEmail,CLOUD.elijahEmail]:null});

for(const o of all('SELECT * FROM orders WHERE id NOT IN (SELECT oid FROM intake) AND id NOT IN (SELECT oid FROM jobs)'))intake(o,true);
recover();
const livePresence=new Map()
const online=u=>CLOUD?Date.now()-(livePresence.get(u.id)||0)<75000:!!(u.last_seen&&Date.now()-Date.parse(u.last_seen)<75000)
function setPresence(uid,active){if(CLOUD){if(active)livePresence.set(uid,Date.now());else livePresence.delete(uid)}else run('UPDATE users SET last_seen=? WHERE id=?',active?now():null,uid)}
function cleanUser(u,self=false){return {id:u.id,code:u.code,role:u.role,level:u.level,active:!!u.active,verified:!!u.verified,skills:JSON.parse(u.skills||'[]'),available:!!u.available,capacity:u.capacity,online:online(u),...(self?{name:u.name,email:u.email,bio:u.bio,phone:u.phone,payment_method:u.payment_method}:{} )}}
function orderView(o,u){const c=get('SELECT * FROM users WHERE id=?',o.customer_id),w=o.writer_id&&get('SELECT * FROM users WHERE id=?',o.writer_id);const {customer_id,writer_id,preferred_id,...rest}=o;return {...rest,...ops.view(o,u),pages:pageCount(o),details:brief(o.id),refunded:u.role==='writer'?undefined:reversed(o.id).total,
 applicants:['support','admin','operations'].includes(u.role)?all('SELECT writer FROM applications WHERE oid=?',o.id).map(x=>x.writer):undefined,
 status:openDispute(o)?'Disputed':o.status,underlyingStatus:o.status,detectors:JSON.parse(o.detectors||'[]'),checks:JSON.parse(o.checks),customer:cleanUser(c),writer:w?cleanUser(w):null,preferred:preferred_id?get('SELECT code FROM users WHERE id=?',preferred_id)?.code:null,...(isStaff(u)?{customer_id,writer_id}:{}),...(u.role==='admin'?{}:u.role==='writer'?{total:undefined}:{comp:undefined})}}
function messagesFor(o,u){return all('SELECT m.*,u.code,u.role FROM messages m JOIN users u ON u.id=m.sender WHERE order_id=? ORDER BY created',o.id).filter(m=>isStaff(u)?(m.channel!=='support'||u.role==='support'):(m.channel==='support'?(m.owner_id===u.id):(u.role==='customer'||m.writer_id===u.id)&&(m.sender===u.id||m.status==='approved'))).map(m=>{if(isStaff(u))return m;return {id:m.id,channel:m.channel,body:m.body,created:m.created,code:m.code,role:m.role,mine:m.sender===u.id,ticks:m.status==='approved'&&m.read_at?2:1,read:!!m.read_at}})}
function filesFor(o,u){return all('SELECT id,order_id,uploader,writer_id,kind,name,mime,size,status,scan,flag,created,released FROM files WHERE order_id=? ORDER BY created DESC',o.id).filter(f=>isStaff(u)||(f.uploader===u.id)||f.kind!=='private'&&f.status==='approved'&&(u.role==='customer'||f.kind==='instructions'||f.writer_id===u.id)).map(f=>isStaff(u)?f:{id:f.id,kind:f.kind,name:f.name,size:f.size,status:f.status,mine:f.uploader===u.id,created:f.created,released:f.released})}
function getText(name,buf){const ext=extname(name).toLowerCase();if(['.txt','.md','.csv'].includes(ext))return buf.toString('utf8').slice(0,250000);if(!['.pdf','.docx','.xlsx','.pptx','.jpg','.jpeg','.png'].includes(ext))return '';const dir=mkdtempSync(join(tmpdir(),'skillmatch-'));try{const path=join(dir,'upload'+ext);writeFileSync(path,buf);if(['.jpg','.jpeg','.png'].includes(ext))return execFileSync('tesseract',[path,'stdout'],{timeout:8000,maxBuffer:500000,stdio:['ignore','pipe','pipe']}).toString().slice(0,250000);if(ext==='.pdf')return execFileSync('pdftotext',['-layout',path,'-'],{timeout:6000,maxBuffer:500000}).toString().slice(0,250000);return execFileSync(process.platform==='win32'?'python':'python3',[join(ROOT,'extract.py'),path],{timeout:6000,maxBuffer:500000}).toString().slice(0,250000)}catch{return ''}finally{rmSync(dir,{recursive:true,force:true})}}
function makeReport(o,file){const t=file.extracted,words=t.trim()?t.trim().split(/\s+/).length:0;const instructionText=all("SELECT extracted FROM files WHERE order_id=? AND kind='instructions' AND status='approved'",o.id).map(f=>f.extracted).join('\n');const req=(o.scope+'\n'+instructionText).split(/[\n;]+/).map(x=>x.trim()).filter(Boolean).slice(0,60);const items=req.map(r=>({requirement:r.slice(0,1200),finding:'Human verification required',evidence:''}));return {method:'Local text checks · Human review required',wordCount:words,requestedWords:o.words,extraction:t?'Text extracted':'No readable text extracted',format:file.name.split('.').pop().toUpperCase(),checks:[{name:'File text extraction',result:t?'Read text':'Manual review needed'},{name:'Word count',result:words?`${words} words${o.words?' / '+o.words+' requested':''}`:'Not measurable'},{name:'Contact information',result:file.flag?'Review flagged text':'No simple pattern detected; manual review required'},{name:'Safety scan',result:file.scan}],items,summary:'Compare the original instructions and draft against the extracted text. Automated checks cannot confirm instruction compliance, originality or authorship. Human QA is mandatory.',optional:JSON.parse(o.checks),detectors:JSON.parse(o.detectors||'[]').map(name=>({name,status:'Not connected — preference recorded; no result'}))}}
// Shared validation for initial instructions and subsequent order files.
function prepareUpload(b,direct=false){const name=str(b.name,180,true).replace(/[\\/\x00-\x1f]/g,'_'),ext=extname(name).toLowerCase();if(!['.pdf','.docx','.txt','.md','.csv','.xlsx','.pptx','.png','.jpg','.jpeg'].includes(ext))fail('Unsupported file type.');const encoded=str(b.content,11500000,true);if(!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)||encoded.length%4!==0)fail('Invalid file encoding.');const buf=Buffer.from(encoded,'base64');if(!buf.length||buf.length>8*1024*1024)fail('File must be between 1 byte and 8 MB.');const extracted=direct===true?'':getText(name,buf);const flag=direct!==true&&[name,extracted].some(x=>privacy(x)==='block')?'Potential contact details; replace or redact before release':'';let scan='Not scanned: local pilot (manual inspection only)';try{execFileSync('clamscan',['--version'],{timeout:1500,stdio:'ignore'});const dir=mkdtempSync(join(tmpdir(),'sm-scan-'));try{const p=join(dir,'upload');writeFileSync(p,buf);execFileSync('clamscan',['--no-summary',p],{timeout:15000,stdio:'ignore'});scan='ClamAV scan passed'}catch{scan='Quarantined: scan failed or unsafe'}finally{rmSync(dir,{recursive:true,force:true})}}catch{}return {name,buf,extracted,flag,scan};}
function insertUpload(o,u,kind,f){const fid=id();run('INSERT INTO files(id,order_id,uploader,writer_id,kind,name,mime,content,size,status,extracted,scan,flag,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',fid,o.id,u.id,o.writer_id,kind,f.name,'application/octet-stream',f.buf,f.buf.length,'pending',f.extracted,f.scan,f.flag,now());const textFile=/\.(txt|md|csv)$/i.test(f.name)&&f.buf.toString('utf8')===f.extracted&&
  !(/\.csv$/i.test(f.name)&&/(?:^|[,;\n])\s*"?[=+@-]/m.test(f.extracted));
 const safe=!f.flag&&!f.scan.startsWith('Quarantined')&&textFile&&privacy(f.extracted)==='pass';
 if(kind==='instructions'&&safe)run("UPDATE files SET status='approved',released=? WHERE id=?",now(),fid);
 if(kind==='attachment'){
  if(f.flag||f.scan.startsWith('Quarantined'))fail('Remove contact information or unsafe material and upload again.');
  run("UPDATE files SET status='staged' WHERE id=?",fid);
 }
 audit(u,'file_uploaded',fid,kind);
 audit(u,'aovce_screen',fid,{kind,route:kind==='instructions'?(safe?'cleared':f.flag?'blocked':'manual'):'final review'});
 return fid;}
const limits=new Map();
const rateCleanup=setInterval(()=>{const t=Date.now();for(const [k,v] of limits)if(v.end<=t)limits.delete(k)},60000);rateCleanup.unref();
let cloudPending=0;
const authPaths=new Set(['/api/login','/api/register','/api/forgot-password','/api/reset-password']);

function limit(key,max=20,period=60000){if(!limits.has(key)&&limits.size>=10000)fail('Too many requests. Please try again later.',429);const x=limits.get(key)||{n:0,end:Date.now()+period};if(Date.now()>x.end){x.n=0;x.end=Date.now()+period}x.n++;limits.set(key,x);if(x.n>max)fail('Too many requests. Please try again later.',429)}
function sessionUser(req){const tok=(req.headers.cookie||'').match(/(?:^|;\s*)sm_session=([a-f0-9]+)/)?.[1];if(!tok)return null;return get('SELECT u.* FROM sessions s JOIN users u ON s.user_id=u.id WHERE s.token=? AND s.expires>? AND u.active=1',createHash('sha256').update(tok).digest('hex'),now())||null}
function login(res,u,remember=false){const token=randomBytes(32).toString('hex'),duration=remember?7*DAY:12*3600000;run('INSERT INTO sessions VALUES(?,?,?)',digestToken(token),u.id,new Date(Date.now()+duration).toISOString());res.setHeader('Set-Cookie',`sm_session=${token}; HttpOnly; SameSite=Strict; Path=/${remember?'; Max-Age=604800':''}${CLOUD?'; Secure':''}`);setPresence(u.id,true)}

async function body(req,maxBytes=12*1024*1024){let len=0,parts=[];for await(const p of req){len+=p.length;if(len>maxBytes)fail('Request too large.',413);parts.push(p)}try{return JSON.parse(Buffer.concat(parts).toString()||'{}')}catch{fail('Invalid JSON.')}}
function send(res,d,status=200){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(d))}
function financial(u){const staff=isStaff(u);if(staff)permits(u,[]);const filter=staff?'':' WHERE j.writer_id=?';const params=staff?[]:[u.id];const rows=all('SELECT j.*,o.ref AS order_ref,(SELECT COALESCE(SUM(-e.amount),0) FROM entries e WHERE e.journal_id=j.id AND e.account_id LIKE \'writer:%\') AS wallet_delta FROM journal j LEFT JOIN orders o ON j.order_id=o.id'+filter+' ORDER BY j.created DESC LIMIT 250',...params);return {balance:staff?undefined:wallet(u.id),entries:rows,payouts:all('SELECT p.*,u.code FROM payouts p JOIN users u ON u.id=p.writer_id'+(staff?'':' WHERE writer_id=?')+' ORDER BY created DESC',...params).map(x=>staff?{...x,method:undefined}:x),accounts:staff?all('SELECT a.id,a.label,COALESCE(SUM(e.amount),0) AS balance FROM accounts a LEFT JOIN entries e ON a.id=e.account_id GROUP BY a.id'):[],writers:staff?all("SELECT id,code FROM users WHERE role='writer'").map(w=>({...w,balance:wallet(w.id)})):[],expenses:staff?all('SELECT * FROM expenses ORDER BY created DESC'):[],payoutItems:all("SELECT pi.payout_id,j.id,j.kind,j.description,j.created,o.ref AS order_ref,COALESCE((SELECT SUM(-e.amount) FROM entries e WHERE e.journal_id=j.id AND e.account_id LIKE 'writer:%'),0) AS wallet_delta FROM payout_items pi JOIN payouts p ON p.id=pi.payout_id JOIN journal j ON j.id=pi.journal_id LEFT JOIN orders o ON o.id=j.order_id"+(staff?'':' WHERE p.writer_id=?')+" ORDER BY j.created",...params)}}
function reviewLevels(){for(const w of all("SELECT id FROM users WHERE role='writer' AND active=1 AND verified=1 AND level<4"))tx(()=>promote(w.id));}
function promote(writer){
 const w=get("SELECT * FROM users WHERE id=? AND role='writer' AND verified=1 AND active=1 AND level<4",writer);
 if(!w||get('SELECT 1 FROM manual_level WHERE writer=?',writer)||standing(writer).some(c=>c.active))return;
 const p=performance(writer);
 if(p.recommendation<=w.level)return;
 run('UPDATE users SET level=? WHERE id=?',p.recommendation,writer);
 audit(null,'automatic_promotion',writer,{from:w.level,to:p.recommendation,completed:p.completed});
 notice(writer,'Writer promotion','You reached '+['New','Verified','Skilled','Senior','Elite'][p.recommendation]+' Writer based on your completed orders and quality record.');
}
function performance(w){const orders=all('SELECT * FROM orders WHERE writer_id=?',w),completed=orders.filter(o=>o.status==='Completed'),ratings=all('SELECT rating,body,created,order_id FROM reviews WHERE writer_id=?',w),qaOrders=completed.filter(o=>get('SELECT id FROM qa WHERE order_id=?',o.id)),first=qaOrders.filter(o=>!get("SELECT id FROM qa WHERE order_id=? AND decision='revision'",o.id)).length,ontime=completed.filter(o=>{const sent=get("SELECT min(created) t FROM files WHERE order_id=? AND kind='final' AND uploader=?",o.id,w).t||o.delivered;return sent&&sent<=o.due}).length,rate=ratings.length?ratings.reduce((a,r)=>a+r.rating,0)/ratings.length:null;const onTime=completed.length?Math.round(ontime/completed.length*100):null,firstPass=qaOrders.length?Math.round(first/qaOrders.length*100):null;const thresholds=[[0,0,0,0],[5,85,70,4.2],[20,90,80,4.5],[50,95,90,4.7],[100,97,95,4.8]];let recommendation=0;for(let i=1;i<=4;i++){const [min,ontimeMin,qaMin,ratingMin]=thresholds[i];if(completed.length>=min&&qaOrders.length>=Math.min(min,5)&&onTime>=ontimeMin&&firstPass>=qaMin&&(ratings.length<5||rate>=ratingMin))recommendation=i}return {paused:!!get('SELECT 1 FROM manual_level WHERE writer=?',w),completed:completed.length,active:orders.filter(o=>['In progress','Revision','Assigned'].includes(o.status)).length,rating:rate,ratingCount:ratings.length,onTime,firstPass,qaSample:qaOrders.length,recommendation,recommendationNote:qaOrders.length<5?'Five reviewed orders are needed for automatic promotion.':'Eligible writers advance automatically. Ratings count after five reviews.',reviews:ratings,revisionCount:orders.reduce((a,o)=>a+o.revision_count,0)}}

async function api(req,res,path,preparsed){const method=req.method,ip=req.socket.remoteAddress;const b=preparsed??(method==='POST'?await body(req,['/api/orders','/api/jobs'].includes(path)?24*1024*1024:12*1024*1024):{});let u=sessionUser(req);
 if(method!=='GET'&&req.headers.origin){try{if(new URL(req.headers.origin).host!==req.headers.host)fail('Cross-origin request rejected.',403)}catch{fail('Cross-origin request rejected.',403)}}
 if(path==='/api/runtime'&&method==='GET')return send(res,{cloud:!!CLOUD,passwordRecovery:!!RESET_MAIL})
 if(path==='/api/login'&&method==='POST'){if(!CLOUD)limit('login:'+ip,12,60000);const email=str(b.email,254,true).toLowerCase();if(CLOUD)limit('account:'+email,8,60000);const usr=get('SELECT * FROM users WHERE email=? AND active=1',email);if(!usr||!verify(str(b.password,200,true),usr.password))fail('Invalid email or password.',401);login(res,usr,b.remember===true);return send(res,{user:cleanUser(usr,true)})}
 if(path==='/api/forgot-password'&&method==='POST'){
  if(!RESET_MAIL)fail('Email recovery is not yet configured. Contact the SkillMatch administrator.',503)
  if(!CLOUD)limit('forgot:'+ip,8,60000)
  const email=str(b.email,254,true).toLowerCase()
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail('Enter a valid email address.')
  limit('forgot-account:'+email,2,600000)
  const eligible=get("SELECT id,email FROM users WHERE email=? AND active=1 AND role IN ('writer','customer')",email)
  if(eligible){
   const token=randomBytes(32).toString('hex')
   tx(()=>{run('DELETE FROM password_resets WHERE user_id=? OR expires<=?',eligible.id,now());run('INSERT INTO password_resets VALUES(?,?,?)',digestToken(token),eligible.id,new Date(Date.now()+30*60000).toISOString())})
   // Persist before sending so the link is recoverable even if the service restarts.
   if(CLOUD)await checkpoint()
   void deliverReset(eligible.email,token)
  }
  return send(res,{ok:true,message:'If an eligible account exists, a reset link will be sent. Check your inbox and spam folder.'})
 }
 if(path==='/api/reset-password'&&method==='POST'){
  if(!CLOUD)limit('reset:'+ip,8,60000)
  const token=str(b.token,64,true),pw=str(b.password,200,true)
  if(!/^[a-f0-9]{64}$/.test(token)||pw.length<12)fail('Enter a valid reset link and a password of at least 12 characters.')
  const hash=digestToken(token)
  tx(()=>{
   const r=get("SELECT r.user_id FROM password_resets r JOIN users u ON u.id=r.user_id WHERE r.token_hash=? AND r.expires>? AND u.active=1 AND u.role IN ('writer','customer')",hash,now())
   if(!r)fail('This reset link is invalid or has expired. Request a new one.',400)
   run('UPDATE users SET password=? WHERE id=?',pass(pw),r.user_id)
   run('DELETE FROM password_resets WHERE user_id=?',r.user_id)
   run('DELETE FROM sessions WHERE user_id=?',r.user_id)
   audit(null,'password_reset',r.user_id,'Password recovery completed')
  })
  res.setHeader('Set-Cookie','sm_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'+(CLOUD?'; Secure':''))
  return send(res,{ok:true})
 }
 if(path==='/api/register'&&method==='POST'){if(!CLOUD)limit('register:'+ip,6,60000);const email=str(b.email,254,true).toLowerCase(),pw=str(b.password,200,true),name=str(b.name,100,true);if((CLOUD&&email.endsWith('@skillmatch.demo'))||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||pw.length<12)fail('Use a valid email and a password of at least 12 characters.');if(!['customer','writer'].includes(b.role)||!b.agree)fail('Select an account type and accept the service policy.');if(get('SELECT id FROM users WHERE email=?',email))fail('Email already registered.');const skills=b.role==='writer'?validatedSkills(b.skills??(b.skill?[b.skill]:[]),true):[],topics=b.role==='writer'?str(b.topics,500):'';
 u=tx(()=>{const created=addUser(email,name,b.role,pw,b.role==='writer'?0:1);if(created.role==='writer'){run('INSERT INTO subjects VALUES(?,?)',created.id,topics);run('UPDATE users SET skills=? WHERE id=?',JSON.stringify(skills),created.id)}return get('SELECT * FROM users WHERE id=?',created.id)});
 login(res,u);audit(u,'register',u.id);return send(res,{user:cleanUser(u,true)})}
 if(!u)fail('Please sign in.',401);
 if(path==='/api/change-login'&&method==='POST'){
  if(b.id!==undefined||b.user_id!==undefined)fail('Only your own login can be changed.',403);
  reauth(u,b);
  const email=validEmail(b.email),pw=str(b.newPassword,200);
  if(b.confirmEmail!==email)fail('Confirm the new email address.');
  if(pw&&(pw.length<(u.role==='admin'?16:12)||pw!==b.confirmPassword||verify(pw,u.password)||/SkillMatchDemo/i.test(pw)))fail('Choose a different strong password (16 characters for administrators, 12 for other users) and confirm it.');
  if(email===u.email&&!pw)fail('Change your email or password first.');
  if(get('SELECT id FROM users WHERE email=? AND id<>?',email,u.id))fail('Email already registered.',409);
  tx(()=>{
   run('UPDATE users SET email=?,password=? WHERE id=?',email,pw?pass(pw):u.password,u.id);
   revokeCredentials(u.id);audit(u,'login_changed',u.id,'Email changed: '+(email!==u.email?'yes':'no')+'; password changed: '+(pw?'yes':'no')+'; sessions revoked');
   if(u.role==='admin')for(const peer of all("SELECT id FROM users WHERE role='admin' AND id<>? AND active=1",u.id))notice(peer.id,'Administrator security update',(ops.partner(u)||u.code)+' changed their own login credentials. Previous sessions were revoked.');
  });
  res.setHeader('Set-Cookie','sm_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'+(CLOUD?'; Secure':''));
  return send(res,{ok:true})
 }

 if(['/api/jobs','/api/invoices','/api/partners'].includes(path))return send(res,tx(()=>ops.route(u,path.slice(5),b)));
  if(path==='/api/withdraw'&&method==='POST'){
  withdraw(u,b);return send(res,{ok:true});
 }
 if(path.startsWith('/api/opportunity/')&&method==='GET'){
  const item=publicBrief(u,path.split('/')[3]);
  item.questions=all('SELECT question,answer FROM questions WHERE oid=? AND writer=? ORDER BY created',item.id,u.id);
  item.customerCode=get('SELECT code FROM users WHERE id=?',order(item.id).customer_id).code;
  item.application=get('SELECT message,created FROM applications WHERE oid=? AND writer=?',item.id,u.id);
  audit(u,'brief_view',item.id);
  return send(res,item);
 }
 if(path.startsWith('/api/brief-file/')&&method==='GET'){
  const [, , ,oid,fid]=path.split('/');
  const item=publicBrief(u,oid);
  const f=item.documents.find(d=>d.id===fid);
  if(!f)fail('Document unavailable.',404);
  const data=get('SELECT content FROM files WHERE id=?',f.id);
  audit(u,'approved_brief_download',f.id);
  res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':`attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`,'Cache-Control':'no-store'});
  return res.end(data.content);
 }
 if(method==='POST'&&path==='/api/apply')return send(res,requestOrder(u,b));
 if(method==='POST'&&path==='/api/ask'){
  const o=publicBrief(u,str(b.id,80,true)),question=str(b.question,1000,true);
  if(!o.personal&&privacy(question)!=='pass')fail('Remove contact details.');
  if(get('SELECT 1 FROM questions WHERE oid=? AND writer=? AND answer IS NULL',o.id,u.id))fail('Wait for Support to respond.');
  run('INSERT INTO questions VALUES(?,?,?,?,NULL,?)',id(),o.id,u.id,question,now());
  for(const a of all("SELECT id FROM users WHERE active=1 AND role IN ('support','admin')"))notice(a.id,'Clarification requested',o.ref,o.id);
  audit(u,'question',o.id);return send(res,{ok:true});
 }
 if(method==='POST'&&path==='/api/answer'){
  permits(u,['support','operations']);
  const q=get('SELECT * FROM questions WHERE id=? AND answer IS NULL',str(b.id,80,true)),answer=str(b.answer,1000,true);
  if(q)access(u,order(q.oid));if(!q||order(q.oid).writer_id)fail('Question is closed.',409);
  if(!ops.job(order(q.oid))&&privacy(answer)!=='pass')fail('Remove contact details.');
  run('UPDATE questions SET answer=? WHERE id=?',answer,q.id);
  notice(q.writer,'Support answered your question',order(q.oid).ref+' · Open Messages in Available Orders.');
  audit(u,'answered',q.id);return send(res,{ok:true});
 }
 if(path==='/api/identity'&&method==='POST'){
  if(u.role!=='support')fail('Support access only.',403);
  const x=get("SELECT code,name,email,phone FROM users WHERE id=? AND role IN ('writer','customer')",str(b.id,80,true));
  if(!x)fail('Account unavailable.');
  audit(u,'identity_view',b.id,str(b.reason,400,true));return send(res,x);
 }
 if(path==='/api/cases'){
  if(method==='GET'){
   permits(u,['support','compliance','operations','hr','writer']);
   const writers=all("SELECT * FROM users WHERE role='writer'"+(u.role==='writer'?' AND id=?':''),...(u.role==='writer'?[u.id]:[]));
   return send(res,{kinds:sanctions,writers:writers.map(w=>({code:w.code,id:w.id,trust:trust(w)}))});
  }
  if(method!=='POST')fail('Invalid method.');
  tx(()=>{
   const note=str(b.reason,1200,true);
   if(b.id){
    const c=get('SELECT * FROM cases WHERE id=?',str(b.id,80,true));
    if(!c||c.closed)fail('Case is unavailable.');
    if(u.id===c.writer&&!c.appeal)run('UPDATE cases SET appeal=? WHERE id=?',note,c.id);
    else{
     permits(u,['compliance','hr','operations']);
     run('UPDATE cases SET resolution=?,closed=? WHERE id=?',note,now(),c.id);
     notice(c.writer,'Restriction lifted',note);
    }
    audit(u,'case_review',c.id,note);return;
   }
   permits(u,['compliance','hr','operations']);
   const cid=id(),writer=str(b.writer,80,true),days=int(b.days||0,0,365);
   if(!sanctions.includes(b.kind)||!b.verified||!get("SELECT 1 FROM users WHERE id=? AND role='writer'",writer))fail('Verify the writer and case evidence.');
   run('INSERT INTO cases VALUES(?,?,?,?,?,?,?,?,NULL,NULL,NULL)',cid,writer,b.kind,note,str(b.evidence,1200,true),days?new Date(Date.now()+days*DAY).toISOString():null,u.id,now());
   notice(writer,b.kind,note+' · See Account standing to appeal.');audit(u,'case_open',cid,note);
  });return send(res,{ok:true});
 }
 if(path==='/api/refunds'){
  if(method==='GET'){
   permits(u,['customer','support','finance']);
   const customer=u.role==='customer';
   return send(res,all("SELECT r.*,o.ref,o.status stage,o.total FROM refunds r JOIN orders o ON o.id=r.oid"+(customer?' WHERE o.customer_id=?':'')+" ORDER BY r.created DESC",...(customer?[u.id]:[])).map(x=>({...x,share:u.role==='admin'?x.share:undefined})));
  }
  if(method!=='POST')fail('Invalid method.');
  tx(()=>{
   const note=str(b.reason,600,true);
   if(u.role==='customer'){
    const o=order(str(b.oid,80,true));access(u,o);requestRefund(u,o,note);
   }else{
    permits(u,['support','finance']);
    const r=get('SELECT * FROM refunds WHERE id=?',str(b.id,80,true));
    if(!r)fail('Request missing.');
    refundDecision(u,r,int(b.amount),note);
   }
  });return send(res,{ok:true});
 }

 if(path==='/api/logout'&&method==='POST'){setPresence(u.id,false);const tok=(req.headers.cookie||'').match(/sm_session=([a-f0-9]+)/)?.[1];if(tok)run('DELETE FROM sessions WHERE token=?',createHash('sha256').update(tok).digest('hex'));res.setHeader('Set-Cookie','sm_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'+(CLOUD?'; Secure':''));return send(res,{ok:true})}
 if(path==='/api/me'&&method==='GET')return send(res,{user:cleanUser(u,true),services,checks,detectors,settings:{...settings(),...(u.role==='writer'?{baseFee:undefined,unitFee:undefined}:{}),writerPercent:u.role==='admin'?25:undefined,aiConfigured:aiEnabled()},mode:CLOUD?'Public cloud preview: test data and simulated money only':'Local pilot: simulated money; optional AI connector'});
 if(path==='/api/heartbeat'&&method==='POST'){setPresence(u.id,true);return send(res,{ok:true})}
 if(path==='/api/profile'&&method==='POST'){tx(()=>{const skills=u.role==='writer'?validatedSkills(b.skills??[]):[];if(u.role==='writer')run('INSERT OR REPLACE INTO subjects VALUES(?,?)',u.id,str(b.topics,500));run('UPDATE users SET name=?,bio=?,phone=?,skills=?,available=?,capacity=?,payment_method=? WHERE id=?',str(b.name,100,true),str(b.bio,1000),str(b.phone,40),JSON.stringify(skills),b.available?1:0,int(b.capacity||4,1,20),str(b.payment_method,100),u.id);audit(u,'profile_update',u.id)});return send(res,{ok:true})}
 if(path==='/api/dashboard'&&method==='GET'){expire();const orders=isStaff(u)?all('SELECT * FROM orders ORDER BY created DESC').filter(o=>u.role==='admin'||!ops.job(o)):all('SELECT * FROM orders WHERE customer_id=? OR writer_id=? ORDER BY created DESC',u.id,u.id);const vis=isStaff(u)&&!['admin','support','operations','qa','finance','compliance'].includes(u.role)?[]:orders.map(o=>orderView(o,u));const counts={};for(const o of orders){const status=openDispute(o)?'Disputed':o.status;counts[status]=(counts[status]||0)+1;}const d={orders:vis,counts,notifications:all('SELECT * FROM notifications WHERE user_id=? ORDER BY created DESC LIMIT 30',u.id),tickets:all('SELECT * FROM tickets WHERE user_id=? ORDER BY created DESC',u.id),date:now()};if(u.role==='admin')d.partner=ops.partner(u);if(u.role==='admin')d.allocation={platform:75,writer:25};if(isStaff(u)){d.metrics={customers:get("SELECT COUNT(*) n FROM users WHERE role='customer'").n,writers:get("SELECT COUNT(*) n FROM users WHERE role='writer'").n,staffOnline:all("SELECT id,last_seen FROM users WHERE role NOT IN ('customer','writer') AND active=1").filter(online).length,paid:orders.reduce((n,o)=>n+(o.paid&&o.status!=='Cancelled'?o.total:0),0),earned:orders.reduce((n,o)=>n+(o.released&&o.total?o.total-o.comp:0),0),pendingMessages:get("SELECT COUNT(*) n FROM messages WHERE status='pending'").n,pendingFiles:get("SELECT COUNT(*) n FROM files WHERE status='pending' AND kind<>'final' AND order_id IN (SELECT id FROM orders WHERE paid=1 AND status<>'Cancelled')").n,pendingQA:get("SELECT COUNT(*) n FROM qa WHERE decision='pending'").n,held:orders.reduce((n,o)=>n+(o.paid&&!o.released&&o.status!=='Cancelled'?o.total:0),0),payables:all("SELECT id FROM users WHERE role='writer'").reduce((n,w)=>n+Math.max(0,wallet(w.id)),0),expenses:get('SELECT COALESCE(SUM(amount),0) n FROM expenses').n};d.writers=all("SELECT * FROM users WHERE role='writer'").map(w=>({...cleanUser(w),...performance(w.id)}));}else if(u.role==='writer'){d.level=u.level;d.trust=trust(u);d.available=available(u,d.trust);d.wallet=wallet(u.id);d.performance=performance(u.id);d.payouts=all('SELECT * FROM payouts WHERE writer_id=? ORDER BY created DESC',u.id)}else{d.spent=orders.reduce((n,o)=>n+(o.paid&&o.status!=='Cancelled'?o.total:0),0)}
 if(isStaff(u)){
 d.rating=get('SELECT avg(rating) mean,count(*) n FROM reviews');
 d.flags=get("SELECT COUNT(*) n FROM files WHERE flag<>'' AND status='pending'").n;
 d.openTickets=get("SELECT COUNT(*) n FROM tickets WHERE status!='Closed'").n;
 if(u.role!=='admin')for(const k of ['earned','payables','expenses','held','paid'])delete d.metrics[k];
 if(u.role==='admin')d.paidOut=get('SELECT COALESCE(sum(amount),0) n FROM payouts').n;
 }
 return send(res,d)}
 if(path==='/api/my-files'&&method==='GET'){permits(u,['customer','writer']);const orders=all('SELECT * FROM orders WHERE customer_id=? OR writer_id=? ORDER BY created DESC',u.id,u.id);return send(res,orders.flatMap(o=>filesFor(o,u).map(f=>({...f,order_id:o.id,order_ref:o.ref,order_title:o.title,order_status:openDispute(o)?'Disputed':o.status}))))}
 if(path==='/api/writers'&&method==='GET')return send(res,all("SELECT * FROM users WHERE role='writer' AND verified=1 AND active=1").map(w=>({...cleanUser(w),trustScore:isStaff(u)?trust(w).score:undefined,performance:{...performance(w.id),reviews:undefined}})));
 if(path==='/api/quote'&&method==='POST'){if(u.role!=='customer')fail('Customers only.',403);const q=quote(b);return send(res,{total:q.total,pages:q.pages})}
 if(path==='/api/orders'&&method==='POST'){if(u.role!=='customer')fail('Only customers can create orders.',403);if(!b.agree)fail('Confirm the acceptable-use policy.');const title=str(b.title,150,true),scope=str(b.scope,6000,true),service=str(b.service,80,true),subject=str(b.subject==='Other'?b.customSubject:b.subject,150,true);if(!services.includes(service))fail('Select an available service.');if([title,scope,subject].some(x=>privacy(x)!=='pass'))fail('Remove personal contact information from the order instructions.');if(prohibitedPattern.test(title+' '+scope))fail('SkillMatch supports legitimate editing, guidance and professional services, not completing assessed work or evading detection.');const q=quote(b),due=new Date(b.due);if(!Number.isFinite(due.getTime())||due.getTime()<Date.now()+1799000)fail('Choose a future deadline at least 30 minutes away.');const selected=Array.isArray(b.checks)?[...new Set(b.checks)]:[];if(selected.length>5||selected.some(x=>!checks.includes(x)))fail('Select no more than five available quality checks.');const chosen=b.detectors===undefined?[]:b.detectors;if(!Array.isArray(chosen)||chosen.length>5||chosen.some(x=>!detectors.includes(x))||new Set(chosen).size!==chosen.length)fail('Choose up to five distinct listed AI detectors.');const uploads=b.attachments===undefined?[]:b.attachments;if(!Array.isArray(uploads)||uploads.length>5||uploads.some(x=>!x||typeof x!=='object'||typeof x.content!=='string'))fail('Attach up to five supporting files.');if(uploads.reduce((n,x)=>n+x.content.length,0)>Math.ceil(16*1024*1024/3)*4+20)fail('Combined attachments must not exceed 16 MB.');const prepared=uploads.map(prepareUpload);if(prepared.reduce((n,x)=>n+x.buf.length,0)>16*1024*1024)fail('Combined attachments must not exceed 16 MB.');const preferred=b.preferred?get("SELECT id FROM users WHERE id=? AND role='writer' AND active=1 AND verified=1",b.preferred):null;const oid=id();tx(()=>{const seq=get('SELECT COUNT(*) n FROM orders').n;const ref='SM-'+(1050+seq)+'-'+randomBytes(2).toString('hex').toUpperCase();run('INSERT INTO orders(id,ref,customer_id,preferred_id,title,service,subject,scope,words,pages,quantity,format,style,language,due,checks,total,comp,status,created,updated) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',oid,ref,u.id,preferred?.id||null,title,service,subject,scope,q.words,q.pages,q.quantity,str(b.format,30,true),str(b.style==='Other'?b.customStyle:b.style,100,b.style==='Other'),str(b.language,40,true),due.toISOString(),JSON.stringify(selected),q.total,q.comp,'Awaiting payment',now(),now());run('UPDATE orders SET detectors=? WHERE id=?',JSON.stringify(chosen),oid);const details=Object.fromEntries(['spacing','sources','experience','paperType'].map(k=>[k,str(b[k],80)]));
 if([...Object.values(details),b.format,b.style,b.customStyle,b.language].filter(Boolean).some(x=>privacy(String(x))!=='pass'))fail('Remove contact information.');
 run('INSERT INTO briefs VALUES(?,?)',oid,JSON.stringify(details));const createdOrder=order(oid);ops.plan(createdOrder);for(const file of prepared)insertUpload(createdOrder,u,'instructions',file);intake(createdOrder);hist(oid,u,'order_created','Order created; payment required')});return send(res,{id:oid,quote:{total:q.total},attachments:prepared.length})}
 const om=path.match(/^\/api\/orders\/([^/]+)(?:\/([a-z-]+))?$/);
 if(om){const o=order(om[1]),action=om[2];access(u,o);
  if(method==='GET'&&!action){const staff=isStaff(u);if(staff)permits(u,['support','operations','qa','compliance','finance']);return send(res,{order:orderView(o,u),intake:['admin','qa','support','operations'].includes(u.role)?profileFor(o.id):undefined,
 questions:['admin','support','operations'].includes(u.role)?all('SELECT q.*,w.code FROM questions q JOIN users w ON q.writer=w.id WHERE oid=? ORDER BY created',o.id):undefined,
 applications:['admin','support','operations'].includes(u.role)?all('SELECT a.writer,a.message,a.created,w.code FROM applications a JOIN users w ON a.writer=w.id WHERE a.oid=? ORDER BY a.created',o.id):undefined,messages:u.role==='finance'?[]:messagesFor(o,u),files:u.role==='finance'?[]:filesFor(o,u),qa:staff&&u.role!=='finance'?all('SELECT * FROM qa WHERE order_id=? ORDER BY created DESC',o.id).map(q=>({...q,report:JSON.parse(q.report)})):[],history:all('SELECT action,created,detail FROM history WHERE order_id=? ORDER BY created DESC',o.id).map(h=>staff?h:{action:h.action,created:h.created}),revisions:all('SELECT id,reason,status,decision,created FROM revisions WHERE order_id=? ORDER BY created DESC',o.id),disputes:all('SELECT id,reason,status,created,resolved,decision FROM disputes WHERE order_id=? ORDER BY created DESC',o.id),review:get('SELECT rating,body FROM reviews WHERE order_id=?',o.id)||null})}
  if(method==='POST'){
   if((ops.job(o)||action==='extend')&&tx(()=>ops.action(u,o,action,b)))return send(res,{ok:true});if(openDispute(o)&&!['message','read','dispute-resolve'].includes(action))fail('This order is disputed. Support must resolve the dispute before work or payment can continue.',409);
   if(action==='dispute'){if(privacy(str(b.reason,2500,true))!=='pass')fail('Remove private contact details.');if(isStaff(u)||!o.paid||o.status==='Cancelled'||o.hold)fail('A dispute is not available for this order. Contact Support if a hold is already active.');const reason=str(b.reason,2500,true);tx(()=>{run('INSERT INTO disputes(id,order_id,opened_by,reason,status,created) VALUES(?,?,?,?,?,?)',id(),o.id,u.id,reason,'Open',now());run('UPDATE orders SET hold=1 WHERE id=?',o.id);hist(o.id,u,'dispute_opened','Order held for support investigation');notice(o.customer_id,'Dispute opened','Support will review the issue.',o.id);if(o.writer_id)notice(o.writer_id,'Dispute opened','Support will review the issue.',o.id)});return send(res,{ok:true})}
   if(action==='dispute-resolve'){permits(u,['support','operations','compliance']);const d=openDispute(o);if(!d)fail('No open dispute.');const reason=str(b.reason,2500,true);tx(()=>{run("UPDATE disputes SET status='Resolved',resolved=?,decision=?,reviewer=? WHERE id=?",now(),reason,u.id,d.id);run('UPDATE orders SET hold=0 WHERE id=?',o.id);hist(o.id,u,'dispute_resolved',reason);notice(o.customer_id,'Dispute resolved','Review the support decision in your order.',o.id);if(o.writer_id)notice(o.writer_id,'Dispute resolved','Review the support decision in your order.',o.id)});return send(res,{ok:true})}
   if(action==='pay'){if(u.id!==o.customer_id)fail('Only the order customer may confirm a payment.',403);tx(()=>pay(o,u));return send(res,{ok:true})}
   if(action==='assign'){permits(u,['support','operations']);if(!['Awaiting assignment','Assigned','In progress','Revision'].includes(o.status)||!o.paid||o.released||o.revision_hold)fail('Order cannot be assigned in this state.');const w=get("SELECT * FROM users WHERE id=? AND role='writer' AND verified=1 AND active=1 AND available=1",str(b.writer,80,true));if(!w||blocked(w.id)||o.hold)fail('Choose an eligible available writer on an unrestricted order.');
 if(b.appliedAt&&!get('SELECT 1 FROM applications WHERE oid=? AND writer=? AND created=?',o.id,w.id,b.appliedAt))fail('This application has changed or been withdrawn. Refresh the order.',409);
 if(o.writer_id&&!b.reassign)fail('Order already assigned. Refresh to reassign.',409);const workload=get("SELECT COUNT(*) n FROM orders WHERE writer_id=? AND status IN ('Assigned','In progress','Revision') AND id<>?",w.id,o.id).n;if(workload>=w.capacity)fail('This writer is at capacity.');if(!b.reviewed)fail('Confirm review of the scope and permitted service.');if(get("SELECT id FROM files WHERE order_id=? AND kind='instructions' AND status='pending'",o.id))fail('Verify pending customer instruction files before assignment.');
 if(get('SELECT 1 FROM questions WHERE oid=? AND answer IS NULL',o.id))fail('Answer outstanding questions before assignment.');if(!ops.job(o)&&prohibitedPattern.test(o.title+' '+o.scope))fail('Scope not permitted.');const reason=str(b.reason,1000);if(o.writer_id&&!reason)fail('Reassignment requires a reason.');tx(()=>{run('DELETE FROM takes WHERE oid=?',o.id);run('UPDATE orders SET writer_id=? WHERE id=?',w.id,o.id);state(o,'Assigned',u,reason||'Support assigned writer '+w.code);notice(w.id,'New assignment','Review '+o.ref+' and accept if available.',o.id);notice(o.customer_id,'Writer assigned','Support has assigned a writer to your order.',o.id)});return send(res,{ok:true})}
   if(action==='accept'||action==='decline'){if(o.hold)fail('Order on hold.');if(u.id!==o.writer_id||o.status!=='Assigned')fail('Assignment not available.',403);tx(()=>{if(action==='accept'){state(o,'In progress',u,'Writer accepted');notice(o.customer_id,'Assignment accepted','Your order is in progress.',o.id)}else{const r=str(b.reason,500,true);run('UPDATE orders SET writer_id=NULL WHERE id=?',o.id);run('DELETE FROM applications WHERE oid=? AND writer=?',o.id,u.id);state(o,'Awaiting assignment',u,r)}});return send(res,{ok:true})}
   if(action==='message'){if(isStaff(u))permits(u,['support','operations','qa','compliance']);const channel=b.channel==='support'?'support':'order';if(channel==='support'&&isStaff(u)&&u.role!=='support')fail('Support only.',403);if(channel==='order'&&!o.writer_id)fail('Order conversation opens after assignment.');if(channel==='order'&&isStaff(u))fail('Use the private support channel for staff replies.');const text=str(b.body,3000,true);limit('msg:'+u.id,60,60000);const owner=channel==='support'?(isStaff(u)?str(b.owner,80,true):u.id):null;if(owner&&![o.customer_id,o.writer_id].includes(owner))fail('Invalid recipient.');const verdict=privacy(text);
   if(channel==='support'&&verdict!=='pass')fail('Remove contact information or unusual characters before sending.');
   const flag=verdict==='block'?'Potential contact information':'';
   const st=verdict==='pass'?'approved':'pending';
   audit(u,'message_screen',o.id,{verdict,st});run('INSERT INTO messages(id,order_id,sender,writer_id,channel,owner_id,body,status,flag,created,released) VALUES(?,?,?,?,?,?,?,?,?,?,?)',id(),o.id,u.id,o.writer_id,channel,owner,text,st,flag,now(),st==='approved'?now():null);audit(u,'message_sent',o.id,channel);return send(res,{ok:true})}
   if(action==='read'){
    const channel=b.channel==='support'?'support':'order';
    if(!isStaff(u))run("UPDATE messages SET read_at=COALESCE(read_at,?) WHERE order_id=? AND status='approved' AND sender<>? AND channel=? AND ((channel='order' AND (?='customer' OR writer_id=?)) OR (channel='support' AND owner_id=?))",now(),o.id,u.id,channel,u.role,u.id,u.id);
    else if(u.role==='support'&&channel==='support')run("UPDATE messages SET read_at=COALESCE(read_at,?) WHERE order_id=? AND channel='support' AND sender=owner_id",now(),o.id);
    return send(res,{ok:true})
   }
   if(action==='unstage'){
    if(u.id!==o.writer_id||!['Revision','In progress'].includes(o.status))fail('Submission is locked.');
    const fid=str(b.id,80,true);
    if(!run("UPDATE files SET status='removed' WHERE id=? AND order_id=? AND uploader=? AND kind='attachment' AND status='staged'",fid,o.id,u.id).changes)fail('File is not in this submission.');
    audit(u,'removed_from_package',fid);return send(res,{ok:true});
   }
   if(action==='upload'){if(o.status==='QA review')fail('The submission is locked during QA. Contact Support to reopen.');if(isStaff(u))fail('Only customers and assigned writers upload through this workspace.');if(['Cancelled','Completed'].includes(o.status)||(!o.paid&&u.role!=='customer'))fail('Uploads unavailable in this order state.');const kind=u.role==='customer'?'instructions':b.kind==='final'?'final':'attachment';if(kind==='final'&&!['In progress','Revision'].includes(o.status))fail('Final submission is not available in this order state.');if(kind==='attachment'&&!['In progress','Revision'].includes(o.status))fail('Add supporting work while the order is in progress or revision.');
 if(kind==='attachment'&&bundle(o).length>=10)fail('A submission can include up to ten supporting files.');
 const prepared=prepareUpload(b);
 if(kind==='final'&&get("SELECT id FROM files WHERE order_id=? AND kind='instructions' AND status='pending'",o.id))fail('Support must resolve pending instructions before submission.');
 if(kind==='final'&&/\.(txt|md|csv)$/i.test(prepared.name)&&!prepared.extracted.trim())fail('The final document cannot be empty.');
 let reviewId;tx(()=>{const fid=insertUpload(o,u,kind,prepared);if(kind==='final'){const f=get('SELECT * FROM files WHERE id=?',fid);const report=evidenceReport(o,f);
 reviewId=id();
 run('INSERT INTO qa(id,order_id,file_id,report,created) VALUES(?,?,?,?,?)',reviewId,o.id,fid,JSON.stringify(report),now());
 audit(null,'aovce_report',reviewId,{hash:report.hash,version:report.version});
 for(const a of all("SELECT id FROM users WHERE active=1 AND role IN ('support','qa','admin')"))notice(a.id,'AOVCE report',o.ref+' · '+report.recommendation,o.id);
 state(o,'QA review',u,'Final submission received for AOVCE and Support review')}});
 if(reviewId&&aiEnabled())void runModel(reviewId);
 return send(res,{ok:true})}
   if(action==='approve'){if(u.id!==o.customer_id)fail('Customer approval required.',403);tx(()=>settle(order(o.id),u,'Customer approved work'));return send(res,{ok:true})}
   if(action==='revision'){if(privacy(str(b.reason,3000,true))!=='pass')fail('Remove contact details.');if(u.id!==o.customer_id||!['Completed','Delivered'].includes(o.status))fail('Revision not available.');if(get("SELECT id FROM revisions WHERE order_id=? AND status IN ('Pending','Accepted')",o.id))fail('A revision already exists.');const reason=str(b.reason,2500,true);tx(()=>{run('INSERT INTO revisions(id,order_id,customer_id,reason,status,created) VALUES(?,?,?,?,?,?)',id(),o.id,u.id,reason,'Pending',now());run('UPDATE orders SET hold=1 WHERE id=?',o.id);hist(o.id,u,'revision_requested','Support must confirm scope and eligibility')});return send(res,{ok:true})}
   if(action==='revision-decision'){permits(u,['support','operations','qa']);const r=get('SELECT * FROM revisions WHERE id=? AND order_id=?',str(b.revision,80,true),o.id);if(!r||r.status!=='Pending')fail('Revision not pending.');tx(()=>{if(b.approve){if(!b.eligible)fail('Confirm the request is within the original scope.');acceptRevision(o,r,u)}else{run("UPDATE revisions SET status='Rejected',decision=? WHERE id=?",str(b.reason,500,true),r.id);run('UPDATE orders SET hold=0 WHERE id=?',o.id);hist(o.id,u,'revision_rejected',b.reason);notice(o.customer_id,'Revision decision','Support has reviewed your request.',o.id)}});return send(res,{ok:true})}
   if(action==='rate'){if(b.body&&privacy(b.body)!=='pass')fail('Remove contact details.');if((u.id!==o.customer_id&&!(ops.job(o)&&u.role==='admin'))||o.status!=='Completed'||!o.writer_id)fail('Rating available after completion.');run('INSERT INTO reviews VALUES(?,?,?,?,?,?) ON CONFLICT(order_id) DO UPDATE SET rating=excluded.rating,body=excluded.body,created=excluded.created',o.id,u.id,o.writer_id,int(b.rating,1,5),str(b.body,1000),now());return send(res,{ok:true})}
   if(action==='hold'){permits(u,['support','operations','finance','compliance']);const reason=str(b.reason,600,true);if(!b.hold&&get("SELECT id FROM revisions WHERE order_id=? AND status='Pending'",o.id))fail('Resolve the pending revision before removing the hold.');run('UPDATE orders SET hold=? WHERE id=?',b.hold?1:0,o.id);hist(o.id,u,b.hold?'hold_added':'hold_removed',reason);return send(res,{ok:true})}
   if(action==='cancel'){permits(u,['support','operations','finance']);if(o.released||!['Awaiting payment','Awaiting assignment','Assigned','In progress','QA review','Delivered','Revision'].includes(o.status))fail('This order requires a separate dispute settlement.');const reason=str(b.reason,600,true);tx(()=>{if(o.paid)requestRefund(u,o,reason,true);else state(o,'Cancelled',u,reason);notice(o.customer_id,'Order cancelled','A simulated refund was recorded where applicable.',o.id)});return send(res,{ok:true})}
  }
 }
 if(path==='/api/moderation'&&method==='GET'){permits(u,['support','operations','qa','compliance']);return send(res,{stats:get("SELECT COUNT(*) total,SUM(decision='approved') approved,SUM(decision='revision') revisions,SUM(decision='pending') waiting FROM qa"),archive:all("SELECT q.id,q.order_id,q.decision,q.created,o.ref FROM qa q JOIN orders o ON q.order_id=o.id WHERE q.decision!='pending' ORDER BY q.created DESC LIMIT 100"),messages:all("SELECT m.*,o.ref,u.code FROM messages m JOIN orders o ON o.id=m.order_id JOIN users u ON u.id=m.sender WHERE m.status='pending' ORDER BY m.created"),files:all("SELECT f.id,f.order_id,f.name,f.kind,f.size,f.scan,f.flag,f.created,o.ref,u.code FROM files f JOIN orders o ON o.id=f.order_id JOIN users u ON u.id=f.uploader WHERE f.status='pending' AND f.kind<>'final' AND o.paid=1 AND o.status<>'Cancelled' ORDER BY f.created"),qa:all("SELECT q.*,o.ref,o.title,f.name,f.flag,f.scan FROM qa q JOIN orders o ON o.id=q.order_id JOIN files f ON f.id=q.file_id WHERE q.decision='pending' ORDER BY (SELECT urgent FROM schedule WHERE oid=o.id) DESC,coalesce((SELECT deadline FROM schedule WHERE oid=o.id),o.due),q.created").map(q=>({...q,report:JSON.parse(q.report)})),revisions:all("SELECT r.*,o.ref,o.title FROM revisions r JOIN orders o ON o.id=r.order_id WHERE r.status='Pending'")})}
 if(path==='/api/moderate-message'&&method==='POST'){permits(u,['support','operations','compliance']);const m=get('SELECT * FROM messages WHERE id=?',str(b.id,80,true));if(!m||m.status!=='pending')fail('Message is no longer pending.');if(b.approve&&(m.flag||privacy(m.body)==='block'))fail('Contact-sharing flag: reject and ask the sender to remove private information.');if(b.approve&&get("SELECT id FROM messages WHERE order_id=? AND channel='order' AND status='pending' AND created<? AND writer_id=?",m.order_id,m.created,m.writer_id))fail('Review earlier messages in this order first.');const reason=str(b.reason,500,!b.approve);run('UPDATE messages SET status=?,released=?,reviewer=? WHERE id=?',b.approve?'approved':'rejected',b.approve?now():null,u.id,m.id);audit(u,b.approve?'message_approved':'message_rejected',m.id,reason);if(!b.approve)notice(m.sender,'Message needs attention','A message could not be delivered. Contact support for assistance.',m.order_id);return send(res,{ok:true})}
 if(path==='/api/moderate-file'&&method==='POST'){permits(u,['support','operations','qa','compliance']);const f=get('SELECT * FROM files WHERE id=?',str(b.id,80,true));if(!f||f.status!=='pending'||f.kind==='final')fail('Use the QA workflow for final submissions.');const fo=order(f.order_id);if(!fo.paid||fo.status==='Cancelled')fail('File review is available after confirmed payment for active orders.');if(b.approve&&(f.kind==='attachment'||f.flag||privacy(f.extracted)==='block'||f.scan.startsWith('Quarantined')))fail('This file cannot be released until the issue is resolved.');if(b.approve&&!b.reviewed)fail('Confirm manual verification.');const reason=str(b.reason,500,!b.approve);run('UPDATE files SET status=?,released=?,reviewer=? WHERE id=?',b.approve?'approved':'rejected',b.approve?now():null,u.id,f.id);audit(u,b.approve?'file_approved':'file_rejected',f.id,reason);notice(f.uploader,b.approve?'File verification complete':'File not accepted',b.approve?'Your attachment is available to the intended recipient.':reason,f.order_id);return send(res,{ok:true})}
 if(path==='/api/qa-ai-review'&&method==='POST'){
  permits(u,['qa','support','operations']);
  if(!aiEnabled()||!b.confirm)fail('Test model is disabled.');
  const q=get("SELECT * FROM qa WHERE id=? AND decision='pending'",str(b.id,80,true));
  if(!q)fail('Review not pending.');
  await runModel(q.id);
  if(JSON.parse(get('SELECT report FROM qa WHERE id=?',q.id).report).modelState!=='complete')fail('Model review did not complete. Delivery remains locked.',502);
  return send(res,{ok:true});
 }
 if(path==='/api/escalate'&&method==='POST'){
  permits(u,['support','operations','qa']);
  const q=get("SELECT * FROM qa WHERE id=? AND decision='pending'",str(b.id,80,true));
  if(!q)fail('Review not pending.');
  const note=str(b.reason,1500,true);
  const r=JSON.parse(q.report);
  r.escalations=[...(r.escalations||[]),{actor:u.code,note,created:now()}];
  tx(()=>{
   run('UPDATE qa SET report=? WHERE id=?',JSON.stringify(r),q.id);
   audit(u,'specialist_requested',q.id,note);
   for(const a of all("SELECT id FROM users WHERE role IN ('admin','qa','support') AND active=1"))notice(a.id,'Specialist review requested',order(q.order_id).ref+' · '+note,q.order_id);
  });
  return send(res,{ok:true})
 }
 if(path==='/api/qa-decision'&&method==='POST'){permits(u,['qa','support','operations']);const q=get('SELECT * FROM qa WHERE id=?',str(b.id,80,true));if(!q||q.decision!=='pending')fail('Review not pending.');const f=get('SELECT * FROM files WHERE id=?',q.file_id),o=order(q.order_id);if(o.status!=='QA review'||o.hold||!o.paid||f.uploader!==o.writer_id||openDispute(o))fail('Order is not available for QA release while disputed.');const notes=str(b.notes,3000,true);if(!b.approve&&privacy(notes)!=='pass')fail('Remove contact information from corrections.');
 const original=JSON.parse(q.report);
 if(b.approve){
  permits(u,['support']);
  if(!original.hash||!original.profile)fail('This report predates the current checks. Request a fresh submission.');
  if(JSON.stringify(bundle(o).map(x=>x.id))!==JSON.stringify(original.parts.map(x=>x.id)))fail('The submitted file list changed. Request a fresh submission.');
  if(original.critical?.length||['queued','running','failed'].includes(original.modelState))fail('Resolve all blocking AOVCE findings before delivery.');
  if(original.hash&&original.hash!==digest(f.content))fail('Submission changed. Request a fresh review.');
  if((original.technical||original.needsReview||original.ai?.findings?.some(x=>x.status!=='met'))&&!str(b.exception,1000))fail('Record how each outstanding finding was verified or request corrections.');
  if(bundle(o).some(a=>a.flag||a.scan.startsWith('Quarantined')))fail('Unsafe supporting file.');
  if(f.flag||privacy(f.extracted)==='block')fail('Remove contact information before delivery.');
 }
 if(b.approve&&get("SELECT 1 FROM files WHERE order_id=? AND status='pending' AND id<>?",o.id,f.id))fail('Review all related files first.');
 if(original.escalations?.length&&b.approve&&!str(b.exception,1000))fail('Document the specialist resolution before release.');
 const evaluation={...(b.approve?evaluate(q,b):{instructions:false,at:now()}),reviewer:u.code};
 if(b.approve&&(!b.reviewed||f.flag||f.scan.startsWith('Quarantined')))fail('Verify the original instructions, file safety and privacy before release.');tx(()=>{
 run('UPDATE qa SET report=? WHERE id=?',JSON.stringify({...original,evaluation}),q.id);
 for(const part of bundle(o))run('UPDATE files SET status=?,released=?,reviewer=? WHERE id=?',b.approve?'approved':'rejected',b.approve?now():null,u.id,part.id);
 audit(u,'qa_decision',q.id,{approved:!!b.approve,notes});
 run('UPDATE qa SET decision=?,notes=?,reviewer=? WHERE id=?',b.approve?'approved':'revision',notes,u.id,q.id);run('UPDATE files SET status=?,released=?,reviewer=? WHERE id=?',b.approve?'approved':'rejected',b.approve?now():null,u.id,f.id);if(b.approve){run('UPDATE orders SET delivered=? WHERE id=?',now(),o.id);state(o,'Delivered',u,'Human QA approved and released final file');notice(o.writer_id,'File successfully delivered to customer.','Your final work has been released.',o.id);notice(o.customer_id,'Your order is ready','Review your approved deliverable and optionally rate it after approval.',o.id)}else{state(o,'Revision',u,'QA requested corrections');notice(o.writer_id,'QA revision required',notes,o.id)}});return send(res,{ok:true})}
 if(path.startsWith('/api/files/')&&method==='GET'){const fid=path.split('/')[3],f=get('SELECT * FROM files WHERE id=?',fid);if(!f)fail('File not found.',404);const o=order(f.order_id);access(u,o);if(isStaff(u)){permits(u,['support','operations','qa','compliance']);audit(u,'file_access',fid)}if(!isStaff(u)&&!filesFor(o,u).some(x=>x.id===f.id))fail('File not found.',404);if(f.scan.startsWith('Quarantined'))fail('File quarantined.',403);audit(u,'file_download',fid);res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':`attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`,'Cache-Control':'no-store'});return res.end(f.content)}
 if(path.startsWith('/api/invoices/')&&method==='GET'){const o=order(path.split('/')[3]);access(u,o);if(ops.job(o))fail('Private job. Open Writer invoices.',403);if(u.role==='writer')fail('Writer invoices are not available here.',403);if(isStaff(u))permits(u,['finance','support','operations','compliance']);const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const kes=v=>'KSh '+(v/100).toLocaleString('en-KE',{minimumFractionDigits:2,maximumFractionDigits:2});const refunded=reversed(o.id).total;const invoice='INV-'+o.ref;const status=o.status==='Cancelled'?'Cancelled / refunded in pilot':o.paid?'Simulated payment confirmed':'Awaiting payment';const outstanding=o.status==='Cancelled'||o.paid?0:o.total;const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(invoice)}</title><style>body{font:15px system-ui;color:#263445;max-width:780px;margin:40px auto;padding:25px}header{background:#071D49;color:#fff;padding:25px;border-radius:12px}h1{margin:0}table{width:100%;border-collapse:collapse;margin:30px 0}td,th{text-align:left;border-bottom:1px solid #e3e9f1;padding:15px 8px}th{background:#f1f5f9}td:last-child,th:last-child{text-align:right}aside{padding:15px;background:#dcebff;border-radius:8px}@media print{body{margin:0}aside{border:1px solid #ccc}}</style></head><body><header><h1>SkillMatch</h1><p>Order invoice record · ${esc(invoice)}</p></header><p><b>Order:</b> ${esc(o.ref)}<br><b>Customer reference:</b> ${esc(get('SELECT code FROM users WHERE id=?',o.customer_id).code)}<br><b>Issued:</b> ${esc(o.created.slice(0,10))}<br><b>Currency:</b> KES</p><table><thead><tr><th>Service</th><th>Amount</th></tr></thead><tbody><tr><td>${esc(o.title)}<br>${esc(o.service)}</td><td>${kes(o.total+refunded)}</td></tr><tr><td>Refunds</td><td>−${kes(refunded)}</td></tr><tr><td>Net total</td><td><b>${kes(o.total)}</b></td></tr><tr><td>Outstanding</td><td><b>${kes(outstanding)}</b></td></tr></tbody></table><aside><b>${esc(status)}</b><p>Local pilot record only. This is not a tax invoice, payment-provider receipt, or evidence of a real payment. Use your browser's Print / Save as PDF function to retain this record.</p></aside></body></html>`;audit(u,'invoice_view',o.id);res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(html)}
 if(path==='/api/finance'&&method==='GET'){if(u.role==='customer')fail('Use order payment history.',403);return send(res,financial(u))}
 if(path==='/api/payout-run'&&method==='POST'){permits(u,[]);fail('Open Writer invoices to approve a closed cycle.',409)}
 if(path==='/api/expense'&&method==='POST'){permits(u,[]);const amount=int(b.amount,1,100000000),category=str(b.category,100,true),note=str(b.note,400,true);tx(()=>{const eid=id();run('INSERT INTO expenses VALUES(?,?,?,?,?)',eid,amount,category,note,now());journal('expense','expense:'+eid,null,null,note,[['expense:'+category,amount],['cash:demo',-amount]]);audit(u,'expense_recorded',eid,note)});return send(res,{ok:true})}
 if(path==='/api/users'&&method==='GET'){permits(u,['support','operations','hr','compliance']);return send(res,all('SELECT * FROM users ORDER BY role,created').map(x=>({...cleanUser(x,u.role==='admin'),...(u.role==='admin'?{archived_at:x.archived_at,created:x.created}:{}),...(x.role==='writer'?{performance:performance(x.id)}:{})})))}
 if(path==='/api/admin-account'&&method==='POST'){
  permits(u,[]);
  const target=get('SELECT * FROM users WHERE id=?',str(b.id,80,true));if(!target)fail('Account not found.',404);
  if(b.action==='details'){audit(u,'admin_account_view',target.id);return send(res,accountDetails(target))}
  if(target.role==='admin')fail('Administrator credentials and account status are independently protected.',403);
  reauth(u,b);const reason=str(b.reason,500,true);
  tx(()=>{
   if(b.action==='archive'){
    if(target.archived_at)fail('Account already archived.');
    if(get("SELECT id FROM orders WHERE (customer_id=? OR writer_id=?) AND status NOT IN ('Completed','Cancelled') LIMIT 1",target.id,target.id)||target.role==='writer'&&(wallet(target.id)!==0||get("SELECT id FROM bills WHERE writer=? AND status IN ('Ready','Processing','Unknown','Failed') LIMIT 1",target.id)))fail('Resolve open orders and outstanding wallet balances before archiving.',409);
    run('UPDATE users SET active=0,archived_at=? WHERE id=?',now(),target.id);revokeCredentials(target.id)
   }else if(b.action==='restore'){
    if(!target.archived_at)fail('Account is not archived.');
    run('UPDATE users SET archived_at=NULL,active=0 WHERE id=?',target.id);revokeCredentials(target.id)
   }else if(b.action==='revoke'){revokeCredentials(target.id)}
   else if(b.action==='profile'){
    if(target.archived_at)fail('Restore this account before editing.');
    const skills=target.role==='writer'?validatedSkills(b.skills??[]):JSON.parse(target.skills);
    run('UPDATE users SET name=?,phone=?,bio=?,skills=? WHERE id=?',str(b.name,100,true),str(b.phone,40),str(b.bio,1000),JSON.stringify(skills),target.id);
    if(target.role==='writer')run('INSERT OR REPLACE INTO subjects VALUES(?,?)',target.id,str(b.topics,500))
   }else fail('Unknown account action.');
   audit(u,'admin_account_'+b.action,target.id,reason);notice(target.id,'Administrator account action',reason);for(const peer of all("SELECT id FROM users WHERE role='admin' AND id<>? AND active=1",u.id))notice(peer.id,'Account administration update',(ops.partner(u)||u.code)+' performed '+b.action+' on '+target.code+'. Review the audit log.')
  });
  return send(res,{ok:true})
 }
 if(path==='/api/user-update'&&method==='POST'){permits(u,['hr','operations','support']);const target=get('SELECT * FROM users WHERE id=?',str(b.id,80,true));if(!target||target.role==='admin'||(isStaff(target)&&u.role!=='admin'))fail('Account cannot be managed by this role.',403);if(target.archived_at)fail('Restore this account before managing it.',409);const reason=str(b.reason,500,true);if((Number(b.level)<target.level||!b.active)&&!b.evidence)fail('Document evidence for this action.');if(b.evidence)audit(u,'account_evidence',target.id,str(b.evidence,1000,true));run('UPDATE users SET active=?,verified=?,level=? WHERE id=?',b.active?1:0,b.verified?1:0,int(b.level||0,0,4),target.id);if(target.role==='writer'){
 if(b.pausePromotion||Number(b.level)<target.level)run('INSERT OR IGNORE INTO manual_level VALUES(?)',target.id);
 else if(b.pausePromotion===false)run('DELETE FROM manual_level WHERE writer=?',target.id);
 }if(!b.active)revokeCredentials(target.id);audit(u,'account_update',target.id,reason);notice(target.id,'Account update',reason);return send(res,{ok:true})}
 if(path==='/api/staff-create'&&method==='POST'){permits(u,[]);if(!STAFF.includes(b.role)||b.role==='admin')fail('Choose a non-super-admin staff role.');const email=str(b.email,254,true).toLowerCase(),pw=str(b.password,200,true);if(pw.length<12||!email.includes('@')||get('SELECT id FROM users WHERE email=?',email))fail('Use a unique email and a 12-character password.');const staff=addUser(email,str(b.name,100,true),b.role,pw);audit(u,'staff_created',staff.id,b.role);return send(res,{ok:true})}
 if(path==='/api/tickets'&&method==='GET'){
 if(isStaff(u)&&u.role!=='support')return send(res,all("SELECT ref,id,category,status,created,priority,'Private · Support only' subject FROM tickets").map(x=>({...x,replies:[],restricted:true})));const staff=u.role==='support';if(staff)audit(u,'support_ticket_list','tickets');const rows=all('SELECT t.*,u.code FROM tickets t JOIN users u ON u.id=t.user_id'+(staff?'':' WHERE t.user_id=?')+' ORDER BY t.updated DESC',...(staff?[]:[u.id]));return send(res,rows.map(t=>({...t,replies:all('SELECT r.*,u.code,u.role FROM ticket_replies r JOIN users u ON u.id=r.sender WHERE ticket_id=?'+(staff?'':' AND internal=0')+' ORDER BY r.created',t.id)})))}
 if(path==='/api/tickets'&&method==='POST'){const t=id();run('INSERT INTO tickets VALUES(?,?,?,?,?,?,?,?,?,?,?)',t,'TKT-'+randomBytes(3).toString('hex').toUpperCase(),u.id,str(b.category,80,true),str(b.subject,150,true),str(b.body,3000,true),'New',b.priority==='Urgent'?'Urgent':'Normal',null,now(),now());audit(u,'ticket_created',t);return send(res,{ok:true})}
 if(path==='/api/ticket-reply'&&method==='POST'){const t=get('SELECT * FROM tickets WHERE id=?',str(b.id,80,true));if(!t||(u.role!=='support'&&(isStaff(u)||t.user_id!==u.id)))fail('Ticket not found.',404);if(isStaff(u))permits(u,['support','operations','compliance','finance']);const text=str(b.body,3000,true);run('INSERT INTO ticket_replies VALUES(?,?,?,?,?,?)',id(),t.id,u.id,text,isStaff(u)&&b.internal?1:0,now());run('UPDATE tickets SET updated=?,assigned=?,status=? WHERE id=?',now(),isStaff(u)?u.id:t.assigned,isStaff(u)&&['New','Assigned','In Progress','Waiting for User','Escalated','Resolved','Closed'].includes(b.status)?b.status:t.status,t.id);return send(res,{ok:true})}
 if(path==='/api/penalties'&&method==='GET'){if(isStaff(u))permits(u,['finance','operations','compliance','hr']);else permits(u,['writer']);return send(res,all('SELECT p.*,u.code FROM penalties p JOIN users u ON u.id=p.writer_id'+(isStaff(u)?'':' WHERE p.writer_id=?')+' ORDER BY created DESC',...(isStaff(u)?[]:[u.id])))}
 if(path==='/api/penalties'&&method==='POST'){permits(u,['operations','compliance','finance']);const w=get("SELECT id FROM users WHERE id=? AND role='writer'",str(b.writer,80,true));if(!w)fail('Writer not found.');run('INSERT INTO penalties(id,writer_id,amount,reason,evidence,status,created) VALUES(?,?,?,?,?,?,?)',id(),w.id,int(b.amount,1,100000000),str(b.reason,500,true),str(b.evidence,2000,true),'Proposed',now());return send(res,{ok:true})}
 if(path==='/api/penalty-decision'&&method==='POST'){const p=get('SELECT * FROM penalties WHERE id=?',str(b.id,80,true));if(!p)fail('Record not found.');if(u.role==='writer'){if(p.writer_id!==u.id||!['Proposed','Approved'].includes(p.status))fail('Appeal unavailable.');run("UPDATE penalties SET appeal=?,status='Appealed' WHERE id=?",str(b.appeal,2000,true),p.id);return send(res,{ok:true})}permits(u,['finance','compliance']);const action=str(b.action,40,true);tx(()=>{if(action==='approve'){if(p.status!=='Proposed'||!b.confirm)fail('Explicit human approval required for proposed penalties.');journal('fine','fine:'+p.id,null,p.writer_id,'Simulated approved penalty: '+p.reason,[['writer:'+p.writer_id,p.amount],['penalty_income',-p.amount]]);run("UPDATE penalties SET status='Approved',reviewer=? WHERE id=?",u.id,p.id)}else if(action==='dismiss'){if(get('SELECT id FROM journal WHERE ref=?','fine:'+p.id))journal('fine_reversal','fine-reversal:'+p.id,null,p.writer_id,'Penalty reversed',[['penalty_income',p.amount],['writer:'+p.writer_id,-p.amount]]);run("UPDATE penalties SET status='Dismissed',reviewer=? WHERE id=?",u.id,p.id)}else fail('Unknown decision.');audit(u,'penalty_'+action,p.id,str(b.reason,500,true))});return send(res,{ok:true})}
 if(path==='/api/audit'&&method==='GET'){permits(u,['compliance']);return send(res,all('SELECT a.*,u.code FROM audit a LEFT JOIN users u ON a.actor=u.id ORDER BY a.created DESC LIMIT 300'))}
 if(path==='/api/settings'&&method==='POST'){permits(u,[]);const updates={baseFee:int(b.baseFee,0,10000000),unitFee:int(b.unitFee,1,10000000),writerPercent:25};tx(()=>{for(const [k,v] of Object.entries(updates)){const old=settings()[k];run('UPDATE settings SET value=? WHERE key=?',JSON.stringify(v),k);audit(u,'setting_changed',k,{old,new:v})}});return send(res,{ok:true})}
 if(path==='/api/notifications-read'&&method==='POST'){run('UPDATE notifications SET read_at=COALESCE(read_at,?) WHERE user_id=?',now(),u.id);return send(res,{ok:true})}
 if(path==='/api/maintenance'&&method==='POST'){permits(u,[]);const completed=expire();reviewLevels();return send(res,{completed})}
 fail('Endpoint not found.',404)
}
const staticFiles={'/':'index.html','/index.html':'index.html','/styles.css':'styles.css','/app.js':'app.js','/favicon.svg':'favicon.svg'};
async function handle(req,res,path,preparsed){
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
 if(CLOUD)res.setHeader('Strict-Transport-Security','max-age=31536000')
 try{
  if(path.startsWith('/api/'))return await api(req,res,path,preparsed)
  if(!staticFiles[path])fail('Page not found.',404)
  const f=staticFiles[path],type=f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.css')?'text/css':f.endsWith('.js')?'text/javascript; charset=utf-8':'image/svg+xml'
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});res.end(CLOUD&&f==='index.html'?readFileSync(join(ROOT,'public',f),'utf8').replace('<html lang="en"','<html lang="en" data-cloud="true"'):readFileSync(join(ROOT,'public',f)))
 }catch(e){if(e.status)send(res,{error:e.message},e.status);else{console.error(e);if(!res.headersSent)send(res,{error:'An unexpected server error occurred. Check the server log.'},500);else res.end()}}
}
async function checkpoint(){
 if(cloudStore&&dirty){await cloudStore.persist(db);dirty=false}
}
function storageFailure(){
 healthy=false
 console.error('Durable checkpoint unavailable or conflicted. No success acknowledgement was sent; restarting from the remote checkpoint.')
 // Let the 503 response flush, then restart under the Render supervisor.
 setTimeout(()=>process.exit(1),1000).unref()
}
if(CLOUD){const check=get('PRAGMA quick_check');if(Object.values(check)[0]!=='ok')throw Error('Restored database integrity check failed.');await checkpoint()}
const server=http.createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 if(path==='/healthz'&&req.method==='GET')return send(res,{ok:healthy},healthy?200:503)
 if(!CLOUD||!path.startsWith('/api/'))return handle(req,res,path)
 // Public status contains no business data. Other API routes fail closed unless
 // they are explicit authentication endpoints or already have a valid session.
 const auth=req.method==='POST'&&authPaths.has(path)
 if(path==='/api/runtime'&&req.method==='GET')return handle(req,res,path)
 if(!auth&&!sessionUser(req))return send(res,{error:'Please sign in.'},401)
 if(cloudPending>=6)return send(res,{error:'Server busy. Please try again shortly.'},429)
 cloudPending++
 try{
  let parsed
  try{
   if(auth){limit('public:'+path,path==='/api/login'?60:12,60000);limit(path+':'+req.socket.remoteAddress,path==='/api/login'?30:8,60000)}
   if(req.method==='POST')parsed=await body(req,auth?16*1024:['/api/orders','/api/jobs'].includes(path)?24*1024*1024:12*1024*1024)
  }catch(e){return send(res,{error:e.message},e.status||400)}
  try{
   await enqueue(async()=>{
    if(!healthy)throw Error('Checkpoint unavailable.')
    // The private API and all mutations still pass the remote revision check.
    await cloudStore.assertCurrent()
    const buffered=bufferedResponse()
    await handle(req,buffered,path,parsed)
    await checkpoint()
    buffered.flush(res)
   })
  }catch(e){console.error('Cloud request failed:',e.message);storageFailure();if(!res.headersSent)send(res,{error:'Cloud storage is unavailable. Please refresh and check the register before retrying; no save has been confirmed.'},503)}
 }finally{cloudPending--}

})

function remind(){for(const o of all("SELECT * FROM orders WHERE status='Delivered' AND id NOT IN (SELECT oid FROM jobs) AND hold=0 AND delivered IS NOT NULL")){const elapsed=Math.floor((Date.now()-Date.parse(o.delivered))/DAY);for(const day of [5,10,15,19])if(elapsed>=day&&elapsed<20){const key='reminder:'+o.id+':'+o.delivered+':'+day;if(!get('SELECT key FROM settings WHERE key=?',key))tx(()=>{run('INSERT OR IGNORE INTO settings VALUES(?,?)',key,'true');notice(o.customer_id,'Order review reminder',`Please review ${o.ref}. The review period ends in ${20-elapsed} day(s).`,o.id)})}}}
const maintenance=()=>{expire();remind();reviewLevels();ops.tick();if(CLOUD){run('DELETE FROM sessions WHERE expires<=?',now());run('DELETE FROM password_resets WHERE expires<=?',now())}}
const timer=setInterval(()=>{if(CLOUD){if(healthy)void enqueue(async()=>{if(!healthy)return;await cloudStore.assertCurrent();maintenance();await checkpoint()}).catch(e=>{console.error('Cloud scheduler:',e.message);storageFailure()})}else{try{maintenance()}catch(e){console.error('Scheduled task:',e.message)}}},60000);timer.unref();
const port=Number(process.env.PORT||3000);server.listen(port,CLOUD?'0.0.0.0':'127.0.0.1',()=>console.log(`SkillMatch ${CLOUD?'public cloud preview':'local pilot'}: port ${port} (simulated money only)`));
