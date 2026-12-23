// Durable single-instance pilot store. Supabase Storage holds encrypted SQLite
// checkpoints; its private Postgres pointer provides optimistic concurrency control.
import {randomBytes,randomUUID,createCipheriv,createDecipheriv,createHash,timingSafeEqual} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {backup} from 'node:sqlite'
import {readFileSync,writeFileSync,rmSync,mkdirSync,statSync} from 'node:fs'
import {join} from 'node:path'

const LIMIT=30*1024*1024, RAW_LIMIT=80*1024*1024
const BUCKET='skillmatch-checkpoints'
const MAGIC=Buffer.from('SMC1')
const hash=value=>createHash('sha256').update(value).digest()
export const equal=(a,b)=>timingSafeEqual(hash(String(a)),hash(String(b)))
function required(env,key,min=1){
 const v=env[key]||''
 if(v.length<min)throw Error('Missing or too short environment variable: '+key)
 return v
}
export function cloudConfig(env=process.env){
 if(env.RENDER==='true'&&env.SKILLMATCH_CLOUD!=='1')throw Error('Render requires SKILLMATCH_CLOUD=1; the local demo is not safe to expose.')
 if(env.SKILLMATCH_CLOUD!=='1')return null
 const url=new URL(required(env,'SUPABASE_URL'))
 if(url.protocol!=='https:'||!url.hostname.endsWith('.supabase.co')||url.pathname!=='/'||url.search||url.hash||url.username||url.password)throw Error('Set SUPABASE_URL to your HTTPS Supabase project URL.')
 const joeEmail=required(env,'SKILLMATCH_JOE_EMAIL').trim().toLowerCase(),elijahEmail=required(env,'SKILLMATCH_ELIJAH_EMAIL').trim().toLowerCase()
 for(const email of [joeEmail,elijahEmail])if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.endsWith('@skillmatch.demo'))throw Error('Use real, distinct partner login emails.')
 const joePassword=required(env,'SKILLMATCH_JOE_PASSWORD',16),elijahPassword=required(env,'SKILLMATCH_ELIJAH_PASSWORD',16),gate=required(env,'SKILLMATCH_PILOT_PASSWORD',20),key=required(env,'SKILLMATCH_SNAPSHOT_KEY',32)
 const secrets=[joePassword,elijahPassword,gate,key]
 if(joeEmail===elijahEmail||new Set(secrets).size!==secrets.length||secrets.some(x=>/SkillMatchDemo/i.test(x)||x.length>200))throw Error('Use unique strong credentials, never the public demo password.')
 const serviceKey=env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY||''
 if(serviceKey.startsWith('sb_secret_')&&serviceKey.length>=20){}else{
  try{if(JSON.parse(Buffer.from(serviceKey.split('.')[1],'base64url')).role!=='service_role')throw Error()}catch{throw Error('Set SUPABASE_SECRET_KEY to a server-only sb_secret_ key (or a legacy service_role JWT). Never use a publishable/anon key.')}
 }
 return {url:url.origin,serviceKey,key,gate,joeEmail,elijahEmail,joePassword,elijahPassword}
}
export function pilotAuthorized(header,config){
 if(!config)return true
 try{
  if(!header?.startsWith('Basic '))return false
  const decoded=Buffer.from(header.slice(6),'base64').toString('utf8'),i=decoded.indexOf(':')
  return i>=0&&equal(decoded.slice(0,i),'pilot')&&equal(decoded.slice(i+1),config.gate)
 }catch{return false}
}
export function seal(bytes,key){
 if(bytes.length>RAW_LIMIT)throw Error('Pilot database size limit reached. Upgrade storage before entering more records.')
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',hash(key),iv);c.setAAD(MAGIC)
 const encrypted=Buffer.concat([c.update(gzipSync(bytes)),c.final()]);const out=Buffer.concat([MAGIC,iv,c.getAuthTag(),encrypted])
 if(out.length>LIMIT)throw Error('Pilot encrypted checkpoint exceeds 30 MiB. Upgrade storage before entering more records.')
 return out
}
export function unseal(buffer,key){
 if(buffer.length>LIMIT||buffer.length<32||!buffer.subarray(0,4).equals(MAGIC))throw Error('Invalid checkpoint format or size.')
 const d=createDecipheriv('aes-256-gcm',hash(key),buffer.subarray(4,16));d.setAAD(MAGIC);d.setAuthTag(buffer.subarray(16,32))
 return gunzipSync(Buffer.concat([d.update(buffer.subarray(32)),d.final()]),{maxOutputLength:RAW_LIMIT})
}
export class CloudStore{
 constructor(config,data,fetcher=fetch){this.c=config;this.data=data;this.fetcher=fetcher;this.head=null}
 async request(path,opts={},allowed=[]){
  const response=await this.fetcher(this.c.url+path,{...opts,headers:{apikey:this.c.serviceKey,...(this.c.serviceKey.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+this.c.serviceKey}),...opts.headers},redirect:'error',signal:AbortSignal.timeout(40000)})
  if(!response.ok&&!allowed.includes(response.status))throw Error('Cloud checkpoint service HTTP '+response.status+' ('+path.split('?')[0]+').')
  return response
 }
 async pointer(){
  const r=await this.request('/rest/v1/skillmatch_checkpoint?id=eq.1&select=revision,path,previous_path')
  const rows=await r.json()
  if(!Array.isArray(rows)||rows.length!==1||typeof rows[0].revision!=='string')throw Error('Supabase setup.sql must be applied first; checkpoint pointer is missing.')
  for(const p of [rows[0].path,rows[0].previous_path])if(p!==null&&!/^snapshots\/[a-f0-9-]{36}\.smc$/.test(p))throw Error('Invalid checkpoint path.')
  return rows[0]
 }
 async restore(){
  this.head=await this.pointer()
  mkdirSync(this.data,{recursive:true})
  const path=join(this.data,'skillmatch.sqlite')
  for(const suffix of ['', '-wal','-shm'])rmSync(path+suffix,{force:true})
  if(this.head.path){
   const r=await this.request('/storage/v1/object/authenticated/'+BUCKET+'/'+this.head.path)
   const data=unseal(Buffer.from(await r.arrayBuffer()),this.c.key)
   if(data.subarray(0,16).toString()!=='SQLite format 3\0')throw Error('Restored checkpoint is not SQLite.')
   writeFileSync(path,data,{mode:0o600})
  }
 }
 async remove(path){
  if(!path)return
  try{await this.request('/storage/v1/object/'+BUCKET,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:[path]})})}
  catch{console.warn('Could not remove an obsolete checkpoint. Check bucket use in Supabase.')}
 }
 async persist(db){
  if(!this.head)throw Error('Checkpoint store not initialized.')
  const revision=randomUUID(),path='snapshots/'+revision+'.smc',temp=join(this.data,'checkpoint-'+revision+'.sqlite')
  let sealed
  try{await backup(db,temp);if(statSync(temp).size>RAW_LIMIT)throw Error('Pilot database size limit reached.');sealed=seal(readFileSync(temp),this.c.key)}finally{rmSync(temp,{force:true})}
  await this.request('/storage/v1/object/'+BUCKET+'/'+path,{method:'POST',headers:{'Content-Type':'application/octet-stream','x-upsert':'false'},body:sealed})
  // Immutable object first, then conditional pointer update. Never overwrite
  // a newer revision. If an acknowledgement is lost, leave candidate intact.
  const prior=this.head
  const r=await this.request('/rest/v1/skillmatch_checkpoint?id=eq.1&revision=eq.'+encodeURIComponent(prior.revision),{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({revision,path,previous_path:prior.path})})
  const rows=await r.json()
  if(rows.length!==1||rows[0].revision!==revision)throw Error('Checkpoint conflict: another instance advanced the database. Stop and restart from the latest durable checkpoint.')
  this.head={revision,path,previous_path:prior.path}
  await this.remove(prior.previous_path)
 }
 async assertCurrent(){
  const c=await this.pointer()
  if(c.revision!==this.head.revision)throw Error('Checkpoint changed on another instance. Restart is required.')
 }
}
// Buffer the small pilot's response until the durable checkpoint is accepted.
// A failed persistence operation can therefore never look like a successful save.
export function bufferedResponse(){
 return {status:200,headers:{},payload:undefined,headersSent:false,
  setHeader(k,v){this.headers[k.toLowerCase()]=v},
  writeHead(status,headers={}){this.status=status;this.headersSent=true;for(const [k,v] of Object.entries(headers))this.setHeader(k,v);return this},
  end(data){this.payload=data},
  flush(res){res.writeHead(this.status,this.headers);res.end(this.payload)}
 }
}
