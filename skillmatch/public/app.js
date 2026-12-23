'use strict';
const cloudPilot=document.documentElement?.dataset?.cloud==='true';
const $=s=>document.querySelector(s),app=$('#app'),modalRoot=$('#modal-root');
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>'KSh '+(Number(v||0)/100).toLocaleString('en-KE',{minimumFractionDigits:0,maximumFractionDigits:2});
const date=v=>v?new Intl.DateTimeFormat('en-KE',{timeZone:'Africa/Nairobi',day:'numeric',month:'short',year:'numeric'}).format(new Date(v)):'—';
const time=v=>v?new Intl.DateTimeFormat('en-KE',{timeZone:'Africa/Nairobi',hour:'numeric',minute:'2-digit'}).format(new Date(v)):'';
const registrationServices=['Writing from scratch','Humanize AI','Rewriting','Editing and proofreading','Content writing','Creative writing','Report writing','Technical writing','Proposal writing','Business planning','Resume and cover letter writing','Literature search','Research and summaries','Presentation creation','Transcription','Statistical analysis','Data entry','Website content','Scriptwriting','Book editing','Formatting only','Other','Proofreading','Copy editing','Formatting & references','Research coaching','Writing consultation','Business & professional writing','Tutoring & feedback','Data analysis','Programming & technology','Design & presentation','Academic editing','Research support','Translation'];
const serviceChecks=(options,chosen=[])=>'<div class="multi-services">'+options.map(service=>'<label class="checkline"><input type="checkbox" name="skills" value="'+E(service)+'" '+(chosen.includes(service)?'checked':'')+'> '+E(service)+'</label>').join('')+'</div>';
const caps=s=>s?s.charAt(0).toUpperCase()+s.slice(1):'';
const icons={dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',orders:'M7 3h10l3 3v15H4V3h3 M8 9h8 M8 13h8 M8 17h5',plus:'M12 5v14 M5 12h14',users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-4 M16 3a4 4 0 0 1 0 8',writer:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2',chat:'M21 11.5a8.4 8.4 0 0 1-9 8.5 9 9 0 0 1-4-.9L3 21l1.9-5A8.5 8.5 0 1 1 21 11.5z M8 12h8',files:'M3 7h7l2 2h9v11H3z M3 7V4h7l2 2h7',wallet:'M3 6h17v14H3z M3 6l13-3v3 M20 11h-6v5h6 M16 13.5h.1',chart:'M3 3v18h18 M7 15l4-5 4 3 6-8',shield:'M12 2l8 4v6c0 5-4 9-8 10-4-1-8-5-8-10V6z M8 12l3 3 5-6',check:'M5 12l4 4L19 6',star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',headset:'M3 13v-2a9 9 0 0 1 18 0v2 M3 13h4v6H3z M17 13h4v6h-4z M21 19c0 2-4 3-7 3',settings:'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M19 13l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2l-2-2 2-4 3 1 2-1 1-3h4l1 3 2 1 3-1 2 4-2 2z',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l6 6',logout:'M10 3H4v18h6 M9 12h13 M17 7l5 5-5 5',arrow:'M4 12h16 M14 6l6 6-6 6',left:'M20 12H4 M10 6l-6 6 6 6',clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20 M12 6v6l4 2',calendar:'M3 5h18v16H3z M7 2v6 M17 2v6 M3 10h18',bank:'M3 9l9-6 9 6z M5 11v7 M10 11v7 M14 11v7 M19 11v7 M3 21h18',receipt:'M4 3l3 2 3-2 3 2 3-2 4 2v16l-3-2-3 2-3-2-3 2-4-2z M8 9h8 M8 13h8 M8 17h4',alert:'M12 3L2 20h20z M12 9v4 M12 17h.1',spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',upload:'M12 16V3 M6 9l6-6 6 6 M3 16v5h18v-5',download:'M12 3v13 M6 10l6 6 6-6 M3 18v3h18v-3',close:'M6 6l12 12 M18 6L6 18',menu:'M3 6h18 M3 12h18 M3 18h18',lock:'M5 10h14v11H5z M8 10V6a4 4 0 0 1 8 0v4 M12 14v3',award:'M12 2l3 2 4 1 1 4 2 3-2 3-1 4-4 1-3 2-3-2-4-1-1-4-2-3 2-3 1-4 4-1z M8 12l3 3 5-6',book:'M3 4h7a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H3z M13 7a3 3 0 0 1 3-3h5v14h-5a4 4 0 0 0-3 3',edit:'M4 20h4L20 8l-4-4L4 16z M13 7l4 4',send:'M3 3l18 9-18 9 4-9z M7 12h14',refresh:'M20 8a8 8 0 1 0 0 8 M20 3v5h-5',filter:'M3 5h18l-7 8v6l-4 2v-8z'};
const icon=(n,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[n]||icons.orders}"/></svg>`;
let S={me:null,services:[],checks:[],detectors:[],attachments:[],settings:{},data:null,page:'dashboard',order:null,detail:null,tab:'overview',query:'',status:'All',modal:null,reg:false,loaded:false,createPref:'',writerList:[],refresh:null};
const staff=()=>S.me&&!['customer','writer'].includes(S.me.role),role=()=>S.me?.role,can=(...r)=>role()==='admin'||r.includes(role());
const btn=(text,act,cls='primary',ico='')=>`<button type="button" class="btn ${cls}" data-act="${E(act)}">${ico?icon(ico,'sm'):''}${E(text)}</button>`;
const pill=(text,c)=>`<span class="pill ${c||({Completed:'green',Delivered:'teal','In progress':'blue','Awaiting assignment':'amber','Awaiting payment':'amber',Assigned:'purple','QA review':'purple',Revision:'amber',Cancelled:'red',Approved:'green',Simulated:'blue',Pending:'amber',Active:'green',Verified:'green',Suspended:'red',Proposed:'amber',Rejected:'red',Accepted:'blue'}[text]||'gray')}">${E(text)}</span>`;
const empty=(title,desc='',ico='orders')=>`<div class="empty">${icon(ico)}<h3>${E(title)}</h3><p>${E(desc)}</p></div>`;
const card=(title,body,action='',sub='')=>`<section class="card"><div class="card-head"><div><h2>${E(title)}</h2>${sub?`<p>${E(sub)}</p>`:''}</div>${action}</div>${body}</section>`;
const field=(label,input,help='')=>`<div class="field"><label>${E(label)}</label>${input}${help?`<small>${E(help)}</small>`:''}</div>`;
const input=(name,val='',type='text',extra='')=>`<input name="${E(name)}" type="${type}" value="${E(val)}" ${extra}>`;
const textarea=(name,val='',extra='')=>`<textarea name="${E(name)}" ${extra}>${E(val)}</textarea>`;
const select=(name,opts,val='',extra='')=>`<select name="${name}" ${extra}>${opts.map(o=>{let [v,l]=Array.isArray(o)?o:[o,o];return `<option value="${E(v)}" ${String(v)===String(val)?'selected':''}>${E(l)}</option>`}).join('')}</select>`;
const check=(name,text,checked=false)=>`<label class="checkline"><input type="checkbox" name="${name}" ${checked?'checked':''}>${E(text)}</label>`;
const table=(heads,rows)=>rows.length?`<div class="table-wrap"><table><thead><tr>${heads.map(h=>`<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty('Nothing to show yet','New records will appear here.');
const kv=(k,v)=>`<div class="kv"><span>${E(k)}</span><strong>${E(v)}</strong></div>`;
const presence=(u,label)=>`<span class="presence"><span class="dot ${label==='support'?'support':u?.online?'online':'offline'}"></span>${label==='support'?'24/7 service':u?.online?'Online':'Offline'}</span>`;
const brand=()=>`<div class="brand"><img class="brand-logo" src="/favicon.svg" alt=""><div><div class="brand-name">Skill<b>Match</b></div><div class="brand-sub">CONNECT. MANAGE. GROW.</div></div></div>`;
const metric=(label,value,desc,i,c='')=>`<div class="card metric"><div class="metric-icon ${c}">${icon(i,'big')}</div><div><div class="metric-title">${E(label)}</div><div class="metric-value num">${E(value)}</div><div class="metric-detail">${E(desc)}</div></div></div>`;
const header=(title,sub,action='')=>`<div class="page-title"><div><h1>${E(title)}</h1><p>${E(sub)}</p></div>${action}</div>`;
function toast(text,error=false){let x=document.createElement('div');x.className='toast-msg'+(error?' error':'');x.innerHTML=icon(error?'alert':'check')+'<span>'+E(text)+'</span>';$('#toast').append(x);setTimeout(()=>x.remove(),4200)}
async function api(path,body){const r=await fetch('/api/'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});let d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d}
function showModal(title,html,handler){S.modal=handler;modalRoot.innerHTML=`<div class="modal-overlay"><section class="modal" role="dialog" aria-modal="true" aria-label="${E(title)}"><div class="modal-head"><h2>${E(title)}</h2><button type="button" data-act="close-modal" aria-label="Close">${icon('close')}</button></div><form id="modal-form">${html}<div class="form-actions">${btn('Cancel','close-modal','ghost')}<button class="btn primary" type="submit">Confirm</button></div></form></section></div>`;modalRoot.querySelector('input,textarea,select')?.focus()}
function closeModal(){modalRoot.innerHTML='';S.modal=null}
const vals=form=>Object.fromEntries(new FormData(form));
const callout=(t,type='')=>`<div class="callout ${type}">${icon(type==='warn'?'alert':type==='good'?'check':'shield')}<span>${E(t)}</span></div>`;
async function refresh(){S.data=await api('dashboard');if(S.data.level!=null)S.me.level=S.data.level;return S.data}
async function init(){const token=location.hash.match(/^#reset=([a-f0-9]{64})$/)?.[1];if(token){S.resetToken=token;S.authMode='reset';S.authMessage='';history.replaceState(null,'',location.href.split('#')[0]);return loginScreen()}try{const d=await api('me');S.me=d.user;S.services=d.services;S.checks=d.checks;S.detectors=d.detectors||[];S.settings=d.settings;await api('heartbeat',{});await refresh();await restoreRoute()}catch{loginScreen()}}
function authPassword(label,autocomplete,min=1){
 return `<div class="field auth-field"><label for="auth-password">${E(label)}</label><div class="auth-password-wrap"><input id="auth-password" name="password" type="password" required autocomplete="${autocomplete}" minlength="${min}" maxlength="200" placeholder="${autocomplete==='new-password'?'Enter a new password':'Enter password'}"><button type="button" class="auth-password-toggle" data-act="toggle-password" aria-controls="auth-password" aria-pressed="false" aria-label="Show password"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><span>Show</span></button></div></div>`
}
function authEmail(value=''){return `<div class="field auth-field"><label for="auth-email">Email address</label><input id="auth-email" name="email" type="email" value="${E(value)}" required maxlength="254" autocomplete="email" placeholder="name@example.com"></div>`}
function loginScreen(){
 S.me=null;S.market=null;CACHE={};S.settings={};S.writerList=[];S.topic='';S.data=null;S.detail=null;reportsByID.clear();clearInterval(S.refresh)
 const recovery=S.authMode==='forgot',reset=S.authMode==='reset',reg=S.reg&&!recovery&&!reset
 const title=reset?'Create a new password':recovery?'Forgot your password?':reg?'Create your account':'Welcome to SkillMatch'
 const sub=reset?'Choose a strong new password for your account.':recovery?'Recover access to your SkillMatch account.':reg?'Join the platform and start your workspace.':'Sign in to manage your orders and activities.'
 const signIn=`<form id="login-form">${reg?field('Full name',input('name','','text','required autocomplete="name"'))+field('Account type',select('role',['customer','writer']))+`<div id="writer-fields" hidden>${field('Primary services · select all that apply',serviceChecks(registrationServices),'Choose one or more services. You can select as many as you offer.')}${field('Subject specialities',input('topics','','text','maxlength="500"'))}</div>`:''}${authEmail(S.authEmail||'')}${authPassword('Password',reg?'new-password':'current-password',reg?12:1)}
 ${reg?check('agree','I agree to use SkillMatch for legitimate editing, guidance and professional services. Authorised administrators can access my account details for account management. Messages and files are reviewed for safety and privacy.'):`<div class="auth-options"><label class="auth-remember"><input type="checkbox" name="remember"> <span>Remember me</span></label><button type="button" class="auth-link" data-act="forgot-password">Forgot password?</button></div>`}
 <button class="btn primary auth-submit" type="submit">${reg?'Create account':'Sign in'} ${icon('arrow','sm')}</button></form><div class="auth-switch"><span class="muted">${reg?'Already registered?':'New to SkillMatch?'}</span>${btn(reg?'Sign in':'Create account','toggle-register','ghost')}</div>`
 const recoveryForm=S.recoveryEnabled===undefined?'<p class="auth-notice" role="status">Checking recovery availability…</p>':S.recoveryEnabled?`<form id="forgot-form">${authEmail(S.authEmail||'')}<button class="btn primary auth-submit" type="submit">Send reset link ${icon('arrow','sm')}</button></form>`:'<p class="auth-notice" role="status">Email recovery is not yet available. Please contact your SkillMatch administrator to regain access.</p>'
 const resetForm=`<form id="reset-form">${authPassword('New password','new-password',12)}<div class="field auth-field"><label for="confirm-password">Confirm new password</label><input id="confirm-password" name="confirm" type="password" required minlength="12" maxlength="200" autocomplete="new-password" placeholder="Repeat new password"></div><p class="auth-hint">Use at least 12 characters. Existing sessions will be signed out.</p><button class="btn primary auth-submit" type="submit">Reset password ${icon('arrow','sm')}</button></form>`
 app.innerHTML=`<div class="login-layout"><div class="login-side">${brand()}<div class="auth-hero"><div class="pill blue">A smarter way to get work done</div><h1>Great work starts with the right match.</h1><p>Connect customers and writers in one trusted, professionally managed workspace. Every order organised. Every payment accounted for.</p><div class="login-illustration"><div class="mini-window"><div class="row between"><strong>Workspace overview</strong><span class="pill green">Connected</span></div><div class="grid grid-3 mt"><div class="mini-card">${icon('orders')}<b>Orders</b><span>Track from start to finish</span></div><div class="mini-card">${icon('shield')}<b>Quality</b><span>Reviewed by support</span></div><div class="mini-card">${icon('wallet')}<b>Wallet</b><span>Clear financial records</span></div></div><div class="auth-progress"><span></span></div></div></div></div><div class="login-meta">SKILLMATCH • KENYA<br>Secure workspace concept | Customer · Writer · Administration</div></div><main class="login-main"><div class="login-form"><div class="auth-heading"><div class="auth-heading-icon">${icon(recovery||reset?'lock':'writer')}</div><h2>${title}</h2><p>${sub}</p></div>${S.authMessage?`<p class="auth-message" role="status">${E(S.authMessage)}</p>`:''}<div id="auth-error" role="alert" class="auth-error" hidden></div>${reset?resetForm:recovery?recoveryForm:signIn}${recovery||reset?`<button type="button" class="auth-link auth-back" data-act="back-login">${icon('left','sm')} Back to sign in</button>`:''}${cloudPilot?'<p class="auth-preview">Public preview · Create a customer or writer account, or sign in.</p>':`<div class="demo-login"><h3>Explore the working pilot</h3><p>Choose a sample account. Use sample information only.</p><div class="row wrap">${btn('Elijah','demo:elijah','ghost','shield')}${btn('Joe · Admin','demo:admin','ghost','shield')}${btn('Customer','demo:customer','ghost','writer')}${btn('Writer','demo:writer','ghost','edit')}${btn('Support','demo:support','ghost','headset')}</div></div>`}<p class="auth-footer">${icon('lock','sm')} SkillMatch workspace preview</p></div></main></div>`
}
const ORDER_VIEWS=[
 ['orders-payment','Awaiting payment','Awaiting Payment','wallet','amber','Complete payment to submit the order.'],
 ['orders-assignment','Awaiting assignment','Finding a Writer','users','purple','Your order is open to writers.'],
 ['orders-assigned','Assigned','Assigned','users','blue','Assigned to a writer, awaiting acceptance.'],
 ['orders-progress','In progress','In Progress','clock','blue','The writer is working on the order.'],
 ['orders-review','QA review','Quality Review','shield','purple','Final work awaiting support verification.'],
 ['orders-delivered','Delivered','Delivered','files','teal','Verified work delivered; customer review pending.'],
 ['orders-revision','Revision','Revision In Progress','edit','amber','Work being corrected or revised.'],
 ['orders-completed','Completed','Completed','check','green','Approved or automatically completed after review.'],
 ['orders-disputed','Disputed','Disputed','alert','red','Open disputes requiring support resolution.'],
 ['orders-cancelled','Cancelled','Cancelled','close','gray','Cancelled requests and applicable refund records.']
];
const orderRoute=p=>p==='orders'||ORDER_VIEWS.some(v=>v[0]===p);
const orderLabel=status=>ORDER_VIEWS.find(v=>v[1]===status)?.[2]||status;
const orderPill=o=>pill(orderLabel(o.status),ORDER_VIEWS.find(v=>v[1]===o.status)?.[4]||'gray');
const orderCount=status=>S.data.orders.filter(o=>o.status===status).length;
const visibleViews=()=>ORDER_VIEWS.filter(v=>role()!=='writer'||!['Awaiting payment','Awaiting assignment'].includes(v[1])||orderCount(v[1])>0);
function routeFromHash(){try{const [page,id,tab]=location.hash.slice(1).split('/').map(decodeURIComponent);return {page:page||'dashboard',id,tab}}catch{return {page:'dashboard'}}}
function routeAllowed(page){return page==='brief'&&role()==='writer'||page==='detail'||orderRoute(page)&&navConfig().flatMap(x=>x[1]).some(x=>x[0]==='orders')||navConfig().flatMap(x=>x[1]).some(x=>x[0]===page)||page==='moderation'&&staff()&&can('support','operations','qa','compliance')||page==='users'&&staff()&&can('support','operations','hr','compliance')}
async function restoreRoute(){const r=routeFromHash();await nav(r.page,{id:r.id,tab:r.tab,noHistory:true})}
function setRoute(page,opts){if(opts.keep||opts.noHistory)return;const hash='#'+[page,...(page==='brief'?[S.order]:page==='detail'?[opts.id||S.order,opts.tab||'overview']:[])].map(encodeURIComponent).join('/');if(location.hash!==hash)history.pushState(null,'',hash)}
window.addEventListener('popstate',()=>{if(S.me){S.query='';restoreRoute()}});
function navConfig(){
 if(role()==='customer')return [['GET STARTED',[['dashboard','Dashboard','dashboard'],['create','Post an order','plus'],['orders','My orders','orders']]],['COMMUNICATION',[['messages','Messages','chat'],['writers','Find a writer','users']]],['ACCOUNT',[['payments','Payments & receipts','wallet'],['refunds','Refunds','receipt'],['notifications','Notifications','bell'],['tickets','Help & support','headset'],['profile','Profile settings','settings']]]];
 if(role()==='writer')return [['WORKSPACE',[['dashboard','Dashboard','dashboard'],['available','Available Orders','files'],['orders','My Orders','orders'],['performance','Performance & Trust Score','award'],['cases','Account Standing','shield']]],['COMMUNICATION',[['messages','Messages','chat']]],['EARNINGS',[['finance','My wallet','wallet'],['ledger','Earnings history','receipt'],['payouts','Payouts','bank'],['invoices','My invoices','receipt'],['penalties','Fines & appeals','alert']]],['ACCOUNT',[['notifications','Notifications','bell'],['tickets','Help & support','headset'],['profile','Profile & availability','settings']]]];
 const groups=[['OPERATIONS',[['dashboard','Dashboard','dashboard']]]],ops=groups[0][1];if(can('support','operations'))ops.push(['monitor','Deadlines','bell']);
 if(can('support','operations','qa','compliance','finance'))ops.push(['orders','All orders','orders']);
 if(can('support','operations','compliance','finance'))ops.push(['tickets','Support centre','headset']);
 if(can('support','operations','qa','compliance')){const reviews=[];if(can('support','operations','compliance'))reviews.push(['message-review','Message review','chat']);reviews.push(['file-review','File verification','files'],['qa','AOVCE & Quality','shield']);if(can('support','operations','qa'))reviews.push(['revision-requests','Revision requests','edit']);groups.push(['REVIEW QUEUES',reviews])}
 if(can('support','operations','hr','compliance'))groups.push(['PEOPLE',[['customers','Customers','users'],['writer-accounts','Writers','edit'],...(role()==='admin'?[['staff-accounts','Staff accounts','shield']]:[])]]);
 if(can('support','operations','compliance','hr'))ops.push(['cases','Account Standing','shield']);const fin=[];if(can('finance','support'))fin.push(['refunds','Refunds','receipt']);if(role()==='admin')fin.push(['finance','Finance overview','wallet'],['payments','Invoices & billing','receipt'],['ledger','Transaction ledger','orders'],['payouts','Payouts','bank'],['expenses','Business expenses','receipt']);if(can('finance','operations','compliance','hr'))fin.push(['penalties','Fines & appeals','alert']);if(fin.length)groups.push(['FINANCE',fin]);
 const manage=[['reports','Reports & analytics','chart']];if(can('compliance'))manage.push(['audit','Audit log','lock']);if(role()==='admin')manage.push(['settings','System settings','settings']);groups.push(['MANAGEMENT',manage]);groups.push(['ACCOUNT',[['notifications','Notifications','bell'],['profile','My account','writer']]]);if(role()==='admin'){
 ops.push(['jobs','My Jobs','files'],['partners','Partnership Centre','users'],['invoices','Writer invoices','receipt']);const order=['dashboard','jobs','partners','monitor','invoices','writer-accounts','customers','staff-accounts','orders','finance','payments','refunds','payouts','reports','tickets','qa','message-review','file-review','revision-requests','cases','penalties','settings','audit','ledger','expenses','notifications','profile'];
 return [['Admin',groups.flatMap(g=>g[1]).sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0]))]];
 }
 return groups;
}
function shell(body){let unread=S.data.notifications.filter(n=>!n.read_at).length,nav=mainMenu();const current=ORDER_VIEWS.find(v=>v[0]===S.page)?.[2]||nav.flatMap(x=>x[1]).find(x=>x[0]===S.page)?.[1]||'Order workspace';app.innerHTML=`<div class="layout ${role()}-layout"><aside class="sidebar">${brand()}${nav.map(([label,items])=>`<div class="nav-section">${label}</div>${items.map(([p,t,i])=>`<button class="nav ${(S.page==='brief'&&p==='available')||groupTabs(S.page)[0]?.[0]===p||((S.page==='detail'||orderRoute(S.page))&&p==='orders')?'active':''}" data-act="nav:${p}">${icon(i)}<span>${t}</span>${p==='available'?`<span class="count">${S.data.available?.length||0}</span>`:p==='notifications'&&unread?`<span class="count">${unread}</span>`:''}</button>`).join('')}`).join('')}<div class="sidebar-bottom"><div class="support-tile"><div class="row">${icon('headset','big')}<strong>SkillMatch Support</strong></div><p>Professional help, whenever you need it. 24/7 service.</p>${btn('Support centre','nav:'+ (staff()&&!can('support','operations','compliance','finance')?'dashboard':'tickets'),'ghost')}</div><button class="nav" data-act="logout">${icon('logout')} Sign out</button></div></aside><div class="mobile-scrim" data-act="mobile-close"></div><main class="main"><header class="topbar"><button class="mobile-menu" data-act="mobile-open" aria-label="Menu">${icon('menu')}</button><span class="breadcrumb">${staff()?'Management':caps(role())} / ${E(current)}</span><form class="search" id="global-search">${icon('search','sm')}<input name="q" aria-label="Search orders" placeholder="Search orders, references..." value="${E(S.query)}"></form><div class="top-right"><button class="top-icon" data-act="nav:notifications" aria-label="Notifications">${icon('bell')}${unread?`<span class="notice-count">${unread}</span>`:''}</button><button class="profile-top" data-act="nav:profile"><div class="avatar ${staff()?'dark':''}">${E(staff()?'SM':role()==='writer'?'W':'C')}</div><div class="profile-text"><strong>${E(S.data.partner||S.me.name)}</strong><span>${E(caps(role())+' · '+S.me.code)}</span></div></button></div></header><div class="content" id="content">${pageGroup()}${body}<footer class="footer"><span>© 2026 SkillMatch · Connected. Managed. Delivered.</span><span>SkillMatch · Kenya · EAT</span></footer></div></main></div>`}
function banner(title,text,action,eyebrow='YOUR WORKSPACE',ico='shield'){return `<div class="banner"><div><div class="eyebrow">${E(eyebrow)}</div><h1>${E(title)}</h1><p>${E(text)}</p></div><div class="abstract">${icon(ico)}</div><div class="banner-action">${action}</div></div>`}
const colors=['#0064f5','#00b77b','#8345ee','#ffac00','#45aaff','#50ACFF','#009F67','#94a3b8'];
function donut(entries,label){const total=entries.reduce((a,x)=>a+x[1],0);let n=0;const seg=entries.map((x,i)=>{let st=n;n+=total?x[1]/total*100:0;return `${colors[i%colors.length]} ${st}% ${n}%`});return `<div class="donut-wrap"><div class="donut" role="img" aria-label="${E(label)} breakdown" style="background:${total?'conic-gradient('+seg.join(',')+')':'#e8edf4'}"><div class="donut-hole"><strong>${total}</strong><span>${E(label)}</span></div></div><div class="donut-legend">${entries.map(([k,v],i)=>`<div class="row between"><div class="row"><span class="dot" style="background:${colors[i%colors.length]}"></span><span>${E(k)}</span></div><strong>${v}</strong></div>`).join('')||'<span class="muted">No data</span>'}</div></div>`}
function trend(orders,kind='orders'){const count=7,dates=Array.from({length:count},(_,i)=>{let d=new Date();d.setDate(d.getDate()-(count-1-i));return d.toISOString().slice(0,10)});const values=dates.map(d=>orders.filter(o=>o.created.slice(0,10)===d));const A=values.map(v=>kind==='money'?v.reduce((n,o)=>n+(o.paid?(o.total||o.comp||0)/100:0),0):v.length),B=values.map(v=>kind==='money'?v.reduce((n,o)=>n+(o.status==='Completed'?(o.comp||o.total||0)/100:0),0):v.filter(o=>o.status==='Completed').length);let max=kind==='money'?Math.max(100,Math.ceil(Math.max(0,...A,...B)/400)*400):Math.max(4,Math.ceil(Math.max(0,...A,...B)/4)*4),top=22,bot=177,left=49,right=540;const x=i=>left+((i+.5)*(right-left)/count),y=v=>bot-(bot-top)*v/max;const line=B.map((v,i)=>`${x(i)},${y(v)}`).join(' ');return `<svg class="chart" viewBox="0 0 564 211" role="img" aria-label="Last seven days ${kind==='money'?'payment totals':'order activity'}">${[0,.25,.5,.75,1].map(r=>`<line x1="${left}" y1="${y(max*r)}" x2="${right}" y2="${y(max*r)}" stroke="#e7edf5" stroke-dasharray="4 3"/><text x="41" y="${y(max*r)+4}" text-anchor="end" class="chart-label">${Math.round(max*r).toLocaleString()}</text>`).join('')}${A.map((v,i)=>`<rect x="${x(i)-14}" y="${y(v)}" width="28" height="${bot-y(v)}" rx="4" fill="#008FFF"/>`).join('')}<polyline points="${line}" fill="none" stroke="#00BEAA" stroke-width="2.5" stroke-linejoin="round"/>${B.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="#fff" stroke="#00BEAA" stroke-width="2"/>`).join('')}${dates.map((d,i)=>`<text x="${x(i)}" y="201" text-anchor="middle" class="chart-label">${new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</text>`).join('')}</svg><div class="legend"><span><i class="dot" style="background:#008FFF"></i>${kind==='money'?'Paid order value (KSh)':'Orders created'}</span><span><i class="dot" style="background:#00BEAA"></i>${kind==='money'?'Completed writer earnings (KSh)':'Completed orders'}</span></div>`}
function ordersTable(orders,small=false){return table(['Order / service',...(staff()?['Writer']:[]),'Status','Deadline',role()==='writer'?'Earnings':'Value',''],orders.slice(0,small?5:orders.length).map(o=>[`<div class="table-ref">${E(o.ref)}</div><div class="table-title" style="white-space:normal;min-width:160px">${E(o.title)}</div><div class="table-sub">${E(o.service)}</div>`,...(staff()?[o.writer?E(o.writer.code):o.applicants?.length?pill(o.applicants.length+' applied','blue'):'<span class="muted">No writer yet</span>']:[]),orderPill(o)+marks(o),E(date(o.due))+(wt8(o)?'<br>'+clock8(o.due):''),`<strong class="num">${money(role()==='writer'||o.personal?o.comp:o.total)}</strong>`,btn('View','order:'+o.id,'ghost','arrow')]))}
function queueRow(title,desc,num,i,c,act){return `<div class="queue-row"><div class="metric-icon ${c}">${icon(i)}</div><div><strong>${E(title)}</strong><p>${E(desc)}</p></div><span class="queue-number">${num}</span>${btn('Open',act,'ghost')}</div>`}
function performanceBody(p){return `<div class="row between"><div class="performance-ring" style="--p:${p.onTime??0}%"><div><strong>${p.onTime===null?'—':p.onTime+'%'}</strong><span>On time</span></div></div><div style="flex:1;max-width:190px">${kv('Completed',p.completed)}${kv('First-pass QA',p.firstPass===null?'—':p.firstPass+'%')}${kv('Rating',p.rating===null?'Not rated':p.rating.toFixed(1)+' / 5')}</div></div><p class="tiny muted mt">First-pass QA uses reviewed submissions only. Ratings are optional; insufficient samples are not treated as failure.</p>`}
const jump=(p,t='View all →')=>btn(t,'nav:'+p,'textlink');
const group=(cls,...items)=>`<div class="board ${cls}">${items.join('')}</div>`;
const tile=(title,value,desc,i,c,p)=>`<button class="stat ${c}" data-act="nav:${p}"><span>${icon(i)}</span><div>${E(title)}<b>${E(value)}</b><small>${E(desc)}</small></div></button>`;
function hero(title,highlight,desc,action=''){
 return `<div class="hero"><svg class="seal" viewBox="0 0 64 70"><path d="M32 4 Q46 13 60 14 V32 Q60 53 32 66 Q4 53 4 32 V14 Q18 13 32 4" fill="#00bb83" stroke="#bbffdf" stroke-width="4"/><path d="M18 34l10 10 18-21" stroke="white" fill="none" stroke-width="7" stroke-linecap="round"/></svg><div><h1>${E(title)} <em>${E(highlight)}</em></h1><p>${E(desc)}</p></div><div class="hero-end">${action}</div></div>`
}
function growth(orders,n=12){
 const dt=new Date(Date.now()+10800000);
 const buckets=Array.from({length:n},(_,i)=>{
  const d=new Date(Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth(),dt.getUTCDate()+i+1-n));
  const rows=orders.filter(o=>new Date(Date.parse(o.created)+10800000).toISOString().slice(0,10)===d.toISOString().slice(0,10));
  return [d.getUTCDate(),rows.length,rows.reduce((s,o)=>s+(o.paid?o.total:0),0)/100];
 });
 const max=Math.max(1,...buckets.map(x=>x[1])),cash=Math.max(1,...buckets.map(x=>x[2])),step=412/n;
 const px=i=>28+(i+.5)*step,py=v=>154-129*v/cash;
 return `<div class="chartkey">● Orders <b>● Payments (KSh)</b></div><svg class="growth" viewBox="0 0 490 186" role="img" aria-label="Orders and payments per day">${[0,.25,.5,.75,1].map(v=>`<path stroke="#dee8f6" d="M28 ${154-v*129}h412"/><text x="24" y="${158-v*129}" text-anchor="end">${+(v*max).toFixed(2)}</text><text x="447" y="${158-v*129}">${Math.round(v*cash)}</text>`).join('')}
 ${buckets.map(([d,count,amt],i)=>`<rect x="${px(i)-step*.26}" y="${154-129*count/max}" width="${step*.52}" height="${129*count/max}" fill="#0668ef" rx="2"><title>${count} orders · KSh ${amt}</title></rect><text x="${px(i)}" y="175" text-anchor="middle">${d}</text>`).join('')}
 <polyline points="${buckets.map((b,i)=>px(i)+','+py(b[2])).join(' ')}" fill="none" stroke="#00aa78" stroke-width="3"/>
 ${buckets.map((b,i)=>`<circle cx="${px(i)}" cy="${py(b[2])}" r="3.6" stroke="#00aa78" stroke-width="2.5" fill="white"><title>KSh ${b[2]}</title></circle>`).join('')}</svg>`
}
const quick=(p,i,t,n='')=>`<button class="qrow" data-act="nav:${p}">${icon(i)}${E(t)}<b>${E(n)}</b></button>`;
function dashboard(){
 const d=S.data,os=d.orders,m=d.metrics,c=d.counts,done=c.Completed||0,active=os.filter(o=>!['Completed','Cancelled'].includes(o.status)).length;
 if(role()==='writer')return writerHome();
 const customer=!staff(),admin=role()==='admin';
 const recent=card('Recent Orders',table(['Order','Service','KSh','Status',''],os.slice(0,5).map(o=>[E(o.ref),E(o.service),money(o.total).slice(4),orderPill(o),btn('View','order:'+o.id,'outline')])),jump('orders'));
 const cats=Object.entries(os.reduce((s,o)=>{s[o.service]=(s[o.service]||0)+1;return s},{})).sort((a,b)=>b[1]-a[1]);
 if(cats.length>5)cats.push(['Other',cats.splice(4).reduce((s,b)=>s+b[1],0)]);
 const overview=card('Orders by Category',donut(cats,'Total orders'));
 const moneyChart=card(admin?'Platform Growth Overview':'Order Activity',growth(os),select('period',[[12,'Last 12 days'],[7,'Last 7 days']],12,'aria-label="Chart period" id="period"'));
 const welcome=hero('Welcome back,',admin?'Super Admin!':caps(role())+'!',customer?'Track orders, messages and payments in one place.':'Here’s what’s happening on SkillMatch today.',customer?btn('Post an order','nav:create','gold','plus'):`Last updated<br><b>${time(d.date)} EAT</b>`);
 if(customer)return welcome+group('four',tile('My Orders',os.length,active+' active','orders','blue','orders'),tile('Completed',done,'Review your orders','check','green','orders-completed'),tile('Total Paid',money(d.spent),'After refunds','wallet','violet','payments'),tile('Delivered',c.Delivered||0,'Awaiting approval','files','golden','orders-delivered'))+
 group('two',recent,overview)+group('three',moneyChart,card('Quick Actions',quick('create','plus','Post an order')+quick('messages','chat','Order messages')+quick('orders','files','Orders & files')+quick('refunds','wallet','Refund requests')),card('Updates',notices(d.notifications.slice(0,3)),jump('notifications')));
 const queue=card('Moderation Queues',quick('message-review','chat','Messages for review',m.pendingMessages)+quick('file-review','files','Files for verification',m.pendingFiles)+quick('qa','shield','Deliveries for QA',m.pendingQA)+quick('file-review','alert','Flagged files',d.flags)+btn('Review files →','nav:file-review'),pill((m.pendingFiles+m.pendingMessages+m.pendingQA)+' pending','red'));
 const stats=group('five',tile('Total Users',m.customers+m.writers,m.customers+' customers • '+m.writers+' writers','users','blue','customers'),tile('Total Orders',os.length,active+' active','orders','green','orders'),admin?tile('Total Revenue',money(m.earned),'SkillMatch allocation','wallet','violet','finance'):tile('Support Requests',d.openTickets,'Open tickets','headset','violet','tickets'),tile('Customer Rating',d.rating.mean?d.rating.mean.toFixed(1)+' / 5':'—',d.rating.n+' reviews','award','golden','reports'),tile('Completion',os.length?Math.round(done/os.length*100)+'%':'—',done+' orders completed','check','aqua','orders-completed'));
 if(!admin&&role()!=='support')return welcome+card('Your workspace',navConfig().flatMap(g=>g[1]).slice(1).map(([p,t,i])=>quick(p,i,t)).join(''));
 const top=card('Top Performing Writers',d.writers.sort((a,b)=>b.rating-a.rating||b.completed-a.completed).slice(0,4).map(w=>`<div class="leader"><span class="avatar">${icon('writer')}</span><div><b>${E(w.code)}</b><small>★ ${w.rating?.toFixed(1)||'—'} · ${w.completed} completed</small></div><strong>${levelName(w.level)}</strong></div>`).join(''),jump('writer-accounts'));
 const summary=admin?card('Financial Overview',kv('Net payments',money(m.paid))+kv('Held for orders',money(m.held))+kv('Writer balances due',money(m.payables))+kv('Total payouts',money(d.paidOut))+kv('Operating expenses',money(m.expenses)),jump('finance')):card('Support',quick('tickets','headset','Open tickets',d.openTickets)+quick('refunds','wallet','Review refunds'));
 return welcome+stats+group('three',moneyChart,overview,queue)+group('second',recent,top,summary)+
 group('four',card('Support & Quality',quick('qa','shield','AOVCE reports',m.pendingQA)+quick('tickets','headset','Open tickets',d.openTickets)),card('System Alerts',quick('orders-assignment','clock','Finding a Writer',c['Awaiting assignment']||0)+quick('orders-disputed','alert','Disputes',c.Disputed||0)),card('Quick Actions',`<div class="shortcuts">${[['customers','users','Users'],['reports','chart','Reports'],['cases','shield','Standing'],[admin?'settings':'profile','settings','Settings']].map(([p,i,l])=>quick(p,i,l)).join('')}</div>`),`<div class="safe">${icon('shield')}<div><b>Keep SkillMatch<br>Safe & Trusted</b>${btn(admin?'Audit log →':'Review files →',admin?'nav:audit':'nav:file-review','ghost')}</div></div>`)
}
// The order board and the dashboard use the same filters and order actions.
const defaults=()=>({term:'',topic:'',service:'',within:'',min:'',sort:'due',section:'all',view:'rows',expand:false});
function preferences(){
 if(S.market?.user===S.me.id)return S.market;
 let data={};
 try{data=JSON.parse(localStorage.getItem('sm.board.'+S.me.id)||'{}')}catch{}
 return S.market={user:S.me.id,filters:{...defaults(),view:data.view||'rows'},stars:data.stars||[],saved:data.saved||null};
}
function persistMarket(){
 const m=preferences();
 try{localStorage.setItem('sm.board.'+S.me.id,JSON.stringify({stars:m.stars,saved:m.saved,view:m.filters.view}))}
 catch{toast('Browser storage unavailable. Changes last for this session.',true)}
}
function timeLeft(o){
 const mins=Math.ceil((Date.parse(o.due)-Date.now())/60000);
 if(mins<=0)return 'Deadline passed';
 const days=Math.floor(mins/1440),hours=Math.floor(mins%1440/60);
 return (days?days+'d ':'')+(hours||days?hours+'h ':'')+(!days?mins%60+'m':'')+' left'
}
function urgent(due,now=Date.now()){
 const left=Date.parse(due)-now;
 return left>0&&left<=7200000;
}
function countdown(due){
 const mins=Math.ceil((Date.parse(due)-Date.now())/60000);
 if(mins<=0)return 'Overdue';
 return [Math.floor(mins/1440),Math.floor(mins%1440/60),mins%60].map((n,i)=>String(n).padStart(2,'0')+['d','h','m'][i]).join(' ')+' left';
}
function marks(o){
 return `<span class="marks6">${o.auto?'<span class="instant6" title="Apply to start immediately">Auto take</span>':''}<span  class="rush6" ${o.urgent?'':'hidden'} title="Original turnaround of two hours or less">Urgent</span></span>`
}
setInterval(()=>{
 
 for(const el of document.querySelectorAll('[data-clock]')){el.textContent=countdown(el.dataset.clock);el.className=tone8(el.dataset.clock)}
},10000);
function actionButtons(o){
 return `<div class="op-actions">${o.applied?btn('Withdraw','withdraw:'+o.id,'withdraw'):btn('Apply','apply:'+o.id)}</div>`
}
function row4(o){
 const starred=preferences().stars.includes(o.id);
 return `<article class="offerline">
 <button type="button" class="savejob" title="${starred?'Remove from saved':'Save order'}" aria-label="Save ${E(o.ref)}" aria-pressed="${starred}" data-act="star:${o.id}">${starred?'★':'☆'}</button>
 <div class="offername"><button type="button" data-act="peek:${o.id}">${E(o.title)}</button> ${marks(o)}<div>${E(o.ref)} · ${E(o.subject)} ${o.applied?pill('Applied','green'):''}</div></div>
 <div class="offerwork">${E(o.service)}<small>${o.words.toLocaleString()} words${o.pages?' · '+o.pages+' pp':''} · ${E(o.format)}</small></div>
 <div class="offerdue ${urgent(o.due)?'soon':''}"><span class="${tone8(o.due)}" data-clock="${o.due}">${countdown(o.due)}</span><small>${date(o.due)} · ${time(o.due)}</small></div>
 <div class="offerfee">${money(o.comp)}<small>Your fee</small></div>
 <div class="op-actions">${btn('Details','peek:'+o.id,'ghost')}${actionButtons(o)}</div></article>`
}
function list4(compact=false){
 const {filters:f,stars}=preferences();
 let rows=S.data.available.filter(o=>Date.parse(o.due)>Date.now());
 if(!compact){
  rows=rows.filter(o=>(f.section==='all'||(f.section==='saved'?stars.includes(o.id):o.applied))&&
    (!f.topic||o.subject===f.topic)&&(!f.service||o.service===f.service)&&
    (!f.within||(+f.within===4?o.urgent:Date.parse(o.due)-Date.now()<=+f.within*3600000))&&o.comp>=100*Number(f.min||0)&&
    [o.title,o.subject,o.service,o.ref,o.scope].join(' ').toLowerCase().includes(f.term.trim().toLowerCase()));
  rows.sort((a,b)=>f.sort==='fee'?b.comp-a.comp:f.sort==='new'?b.created.localeCompare(a.created):a.due.localeCompare(b.due));
 }
 const view=compact?'rows':f.view;
 return `<div class="market-result"><div class="row between wrap"><strong>${compact?'Available Orders':rows.length+' '+(rows.length===1?'order':'orders')+' found'}</strong>${compact?jump('available','Browse all →'):`<div class="row wrap">${select('sort',[['due','Closest deadline'],['new','Newest first'],['fee','Highest fee']],f.sort,'aria-label="Sort orders"')}${btn('List','layout:rows',view==='rows'?'primary':'ghost')}${btn('Cards','layout:cards',view==='cards'?'primary':'ghost')}</div>`}</div>
 <div class="offers ${view}">${rows.length?rows.slice(0,compact?5:rows.length).map(row4).join(''):empty(compact?'No available orders':'No matching orders',compact?'New opportunities will appear here.':'Change your filters or view all orders.')}</div></div>`
}
function availablePanel(){
 const market=preferences(),f=market.filters,os=S.data.available;
 const sections=[['all','All',os.length],['applied','My applications',os.filter(o=>o.applied).length],['saved','Saved',os.filter(o=>market.stars.includes(o.id)).length]];
 return `<section class="board4">
 <div class="heading4"><h1>Available Orders</h1>${btn('Refresh','refresh','ghost','refresh')}</div>
 <div class="card"><div class="tabs4">${sections.map(([id,label,count])=>btn(label+'  '+count,'segment:'+id,f.section===id?'on':'')).join('')}</div>
 <form id="filters4"><div class="row wrap">${input('term',f.term,'search','placeholder="Search by keyword, subject or order ID" aria-label="Search available orders"')}${btn('Filters','filters','ghost','settings')}${btn('Clear','reset-market','ghost')}${btn('Save search','save-search','ghost') }${market.saved?btn('Use saved search','load-search','ghost'):''}</div>
 <div class="filtermore" ${f.expand?'':'hidden'}>${field('Subject',select('topic',[['','All subjects'],...new Set(os.map(o=>o.subject))],f.topic))}${field('Service',select('service',[['','All services'],...new Set(os.map(o=>o.service))],f.service))}${field('Time left',select('within',[['','Any deadline'],[4,'Urgent · up to 2 hours'],[24,'Within 24 hours'],[72,'Within 3 days'],[168,'Within a week']],f.within))}${field('Minimum fee (KSh)',input('min',f.min,'number','min="0" placeholder="Any"'))}</div></form></div>
 <div id="market-list">${list4()}</div></section>`
}
function updateBoard(e){
 const el=e.target;
 if(!el.closest('#filters4,#market-list')||!el.name)return;
 const f=preferences().filters;
 if(f[el.name]!==el.value){f[el.name]=el.value;$('#market-list').innerHTML=list4()}
}
document.addEventListener('input',updateBoard);
document.addEventListener('change',updateBoard);
function scoreRing(score){
 const n=score==null?'—':score+'%';
 return `<svg class="trust-circle" viewBox="0 0 64 64" role="img" aria-label="Trust score ${n}">
 <circle cx="32" cy="32" r="28" stroke="#497fc0" fill="none" stroke-width="6"/>
 <circle cx="32" cy="32" r="28" pathLength="100" stroke="#15e69c" fill="none" stroke-width="6" stroke-dasharray="${score||0} 100" transform="rotate(-90 32 32)"/>
 <text x="32" y="32" dy=".35em" text-anchor="middle" fill="#fff" style="font:700 15px Arial,sans-serif">${n}</text></svg>`
}
function writerHome(){
 const d=S.data,t=d.trust,p=d.performance,issues=t.cases.filter(c=>c.active).length;
 const auto=t.max>0&&t.remaining>0&&!t.reason;
 const jobs=d.orders.filter(o=>['Assigned','Revision','In progress'].includes(o.status)).sort((a,b)=>a.due.localeCompare(b.due));
 const fact=(i,title,value,note,target,tone)=>`<button class="fact4 ${tone}" data-act="nav:${target}">${icon(i)}<span>${E(title)}<b>${E(value)}</b><small>${E(note)}</small></span></button>`;
 return `<div class="writer4"><div class="heading4"><div><h1>Welcome back, ${E(S.me.name)}!</h1><small>${date(d.date)} · Nairobi time</small></div>${btn('Browse orders','nav:available','primary','files')}</div>
 <div class="strip4"><button class="fact4 score4" data-act="nav:performance">${scoreRing(t.score)}<span>Trust score<b>${t.score===null?'New':t.score>=90?'Excellent':t.score>=80?'Very good':'View progress'}</b><small>Performance details →</small></span></button>
 ${fact('award','Writer level',levelName(S.me.level),p.completed+' completed','performance','lavender4')}
 ${auto?fact('clock','Auto-Take',t.remaining+' of '+t.max+' free','Eligible orders only','available','mint4'):''}
 ${fact('shield','Account standing',issues?'Review notices':'Good standing',issues?issues+' active':'No restrictions','cases','sky4')}
 ${fact('wallet','Wallet balance',money(d.wallet),'Payouts on 5th & 20th','finance','mint4')}</div>
 ${list4(true)}
 <div class="lower4">${card('Upcoming deadlines',jobs.slice(0,5).map(o=>`<button class="duedetail" data-act="order:${o.id}"><span>${E(o.title)}<small>${E(o.ref)} · ${orderLabel(o.status)}</small></span>${clock8(o.due)}</button>`).join('')||empty('No active assignments'),jump('orders'))}
 ${card('Performance',t.parts.map(([k,n,v])=>`<div class="component4"><span>${E(k)}</span><progress max="100" value="${v||0}"></progress><b>${v===null?'—':v+'%'}</b></div>`).join(''),jump('performance','Details →'))}
 ${card('Latest updates',d.notifications.slice(0,3).map(x=>`<p class="upd4"><b>${E(x.title)}</b><small>${date(x.created)} · ${time(x.created)}</small></p>`).join('')||'<p>No new updates.</p>',jump('notifications'))}</div></div>`
}
document.addEventListener('change',e=>{
 if(e.target.id==='period')e.target.closest('.card').querySelector('.growth').outerHTML=growth(S.data.orders,+e.target.value).split('</div>')[1]
});
function groupTabs(page){
 const groups=role()==='writer'?[['performance','cases','penalties'],['finance','ledger','payouts']]:role()==='customer'?[['payments','refunds']]:[['finance','ledger','payments','payouts','expenses','refunds'],['qa','file-review','message-review','revision-requests'],['writer-accounts','customers','staff-accounts'],['cases','penalties']];
 const entries=navConfig().flatMap(g=>g[1]);
 return (groups.find(group=>group.includes(page))||[page]).map(k=>entries.find(a=>a[0]===k)).filter(Boolean)
}
function pageGroup(){
 const tabs=groupTabs(S.page);
 return tabs.length>1?`<nav class="tabs4 sub4" aria-label="Related pages">${tabs.map(([page,label])=>btn(label,'nav:'+page,S.page===page?'on':'')).join('')}</nav>`:'';
}
function mainMenu(){
 const labels={finance:staff()?'Finance':'Wallet & payments',performance:'Performance',payments:'Payments',qa:'Quality & moderation','writer-accounts':'Writers',cases:'Compliance'};
 return navConfig().map(([g,items])=>[g,items.filter(([k])=>groupTabs(k)[0]?.[0]===k).map(([k,t,i])=>[k,groupTabs(k).length>1?labels[k]||t:t,i])])
}
function applicationsPanel(){
 const apps=S.detail.applications||[];
 const qs=S.detail.questions||[];
 return (qs.length?card('Writer questions',qs.map(q=>`<article class="pitch"><b>${E(q.code)}</b><p>${E(q.question)}</p>${q.answer?E(q.answer):S.detail.order.writer?'Closed':btn('Reply','answer:'+q.id)}</article>`).join('')):'')+(apps.length?card('Writer applications · '+apps.length,apps.map(a=>`<article class="pitch"><b>${E(a.code)}</b> · ${date(a.created)} ${time(a.created)}<p>${E(a.message||'Submitted before messages were required.')}</p></article>`).join('')):'');
}

function trustPage(){
 const t=S.data.trust;
 return group('two',card('Writer Performance & Trust Score',table(['Indicator','Weight','Result'],t.parts.map(([k,n,v])=>[k,n+'%',v===null?'No sample':v+'%']))+callout('Missing samples are excluded. Ratings are optional. Scores inform eligibility, never automatic fines.')),card('Score History',t.history.map(h=>kv(date(h.created)+' '+time(h.created),h.score+'%')).join('')+(t.max&&t.remaining&&!t.reason?kv('Auto-Take slots used',t.used+' / '+t.max)+kv('Availability',t.reason||'Eligible for matching orders'):kv('Order access','Apply for available orders'))+jump('profile','Change skills & availability →')))
}
function casesPage(d){
 const manage=can('compliance','operations','hr');
 return header('Account Standing & Compliance','Every action requires evidence and a documented decision.',manage?btn('Record action','new-case'):'')+
 d.writers.map(w=>card(w.code+' · '+(w.trust.reason||'Good standing'),w.trust.cases.map(c=>`<div class="review-card">${pill(c.kind,c.active?'amber':'gray')} ${date(c.created)} · ${c.closed?'Closed':c.until_date?'Until '+date(c.until_date):'Until reviewed'}${kv('Reason',c.reason)}${kv('Evidence',c.evidence)}${c.appeal?kv('Appeal',c.appeal):''}${c.closed?kv('Resolution',c.resolution):manage?btn('Resolve & lift','case-review:'+c.id):!staff()&&!c.appeal?btn('Appeal','case-review:'+c.id):''}</div>`).join('')||callout('No disciplinary actions recorded.'),pill('WPTS · '+(w.trust.score??'—'),'blue'))).join('')
}
function refundsPage(rows){
 return header('Refund Management','Full refunds before assignment. Later requests require review.',!staff()?jump('orders','Choose order →'):'')+
 group('three',...['Requests','Approved','Pending'].map((k,i)=>tile(k,rows.filter(r=>!i||r.status===k).length,'Refunds','wallet',['blue','green','golden'][i],'refunds')))+
 card('Request History',table(['Order','Reason','Requested','Refunded',...(role()==='admin'?['Allocation reversal']:[]),'Status','Decision'],rows.map(r=>[btn(r.ref,'order:'+r.oid,'textlink'),`<div class="summarytext">${E(r.reason)}</div>`,money(r.requested),money(r.amount),...(role()==='admin'?[r.status==='Approved'&&r.stage!=='Awaiting assignment'?money(r.amount-r.share)+' / '+money(r.share):'—']:[]),pill(r.status),r.status==='Pending'&&staff()?btn('Review','refund-review:'+r.id):`<div class="summarytext">${E(r.decision)}</div>`])))
}
function allocation(){
 const rows=S.data.orders.filter(o=>o.released&&o.total),total=rows.reduce((a,o)=>a+o.total,0),pay=rows.reduce((a,o)=>a+o.comp,0);
 return header('Revenue Allocation & Financial Overview','Net released payments after refunds. Operating expenses are recorded separately.',jump('refunds','Refunds →'))+
 group('four',tile('Released payments',money(total),'Net of refunds','wallet','blue','ledger'),tile('SkillMatch · '+S.data.allocation.platform+'%',money(total-pay),'Before expenses','bank','green','expenses'),tile('Writers · '+S.data.allocation.writer+'%',money(pay),'Allocated earnings','users','violet','payouts'),tile('Orders',rows.length,'Released','orders','golden','orders'))+
 group('two',card('Allocation Breakdown',donut([['SkillMatch',total?Math.round(100*(1-pay/total)):0],['Writers',total?Math.round(100*pay/total):0]],'Percent')),card('Recent Transactions',table(['Order','Net paid','SkillMatch','Writer'],rows.slice(0,6).map(o=>[E(o.ref),money(o.total),money(o.total-o.comp),money(o.comp)]))))
}
const reportsByID=new Map();
function intakeCard(p){
 if(!p)return '';
 return card('Original order · AOVCE',kv('Recorded',date(p.created)+' · '+time(p.created))+kv('Source',p.legacy?'Reconstructed from existing records':'Captured at intake')+kv('Record fingerprint',p.hash.slice(0,16))+
 kv('Scope',p.words+' words · '+p.quantity+' × '+p.format)+kv('Subject',p.subject)+
 (p.files||[]).map(f=>kv(f.name,f.screen+' · '+f.characters+' characters')).join('')+
 p.findings.map(x=>callout(x,'warn')).join(''));
}
function reviewStatus(r){
 const blocked=r.critical?.length||['failed','running','queued'].includes(r.modelState);
 const status={local:'Local checks only',failed:'Model review failed · delivery locked',queued:'Waiting for model',running:'Model reviewing files',complete:'Model findings ready'};
 return card('Submission review',kv('AOVCE',r.version||'Earlier report')+
 kv('Analysis',status[r.modelState]||'Manual verification')+
 kv('Main file fingerprint',r.hash?.slice(0,16)||'Legacy')+
 (r.critical||[]).map(x=>callout(x,'warn')).join('')+
 (r.recommendation?callout(r.recommendation,blocked?'warn':'info'):'')+
 (r.additional||[]).map(x=>kv('Later instruction',x.name)).join('')+
 (r.parts||[]).map(x=>`<a class="doc4" href="/api/files/${E(x.id)}">${icon('download')} ${E(x.name)} · ${x.characters} characters</a>`).join('')+
 (r.previous?kv('Previous review',r.previous.id.slice(0,12))+kv('Word count change',String(r.previous.wordDelta))+kv('Main file',r.previous.unchanged?'Unchanged':'Compare versions')+kv('Prior decision',r.previous.notes||'No notes'):''));
}
function verification(q,ref){
 reportsByID.set(q.id,q);
 const r=q.report,v=r.evaluation;
 return `<article class="verification" id="qa-${q.id}">
 ${hero('AOVCE','Verification Report',(ref||q.ref)+' · '+(r.file||q.name||'Final submission'),btn('Print / PDF','print:'+q.id,'ghost','download'))}
 <div class="steps">${['Order received','Read brief','Compare evidence','Review scores','Human decision'].map((x,i)=>`<span><b>${i+1}</b>${x}</span>`).join('')}</div>
 ${group('three',card('Report Details',kv('Report',q.id.slice(0,12))+kv('File',r.file||'Document')+kv('Created',date(q.created)+' '+time(q.created))+kv('Local analysis',(r.duration??'—')+' ms')+kv('Status',caps(q.decision))),card('Readiness & Findings',(r.issues||[]).map(x=>`<p class="flag">${E(x)}</p>`).join('')||'Manual verification required.'),card('Review Results',kv('Similarity',v?.similarity!=null?v.similarity+'%':'Unverified')+kv('Rubric attainment',v?.attainment!=null?v.attainment.toFixed(1)+'%':'Unassessed')+(v?.results||[]).map(x=>kv(x.name,x.value+'%')).join('')+(v?.at?kv('Reviewed',date(v.at)+' '+time(v.at)):'')))}
 ${group('two',intakeCard(r.profile),reviewStatus(r))}
 ${card('Original Requirements',`<p>${E(r.scope)}</p>`+kv('Requested format',r.formatRequired||'—')+kv('Citation style',r.style||'—')+(r.docs||[]).map(x=>kv(x.name,x.status+' · '+(x.readable?'readable':'manual inspection'))).join('')+kv('Citation candidates',(r.citations||[]).join(', ')||'Inspect source list manually'))}
 ${r.rubric?.length?card('Weighted Rubric · verify extracted criteria',table(['Criterion','Available','Awarded'],r.rubric.map((x,i)=>[`<div class="summarytext">${E(x.criterion)}</div>`,x.max,v?.rubric?.[i]?.earned??'—']))):''}
 ${(r.escalations||[]).map(x=>callout('Specialist review · '+x.actor+' · '+date(x.created)+' · '+x.note,'warn')).join('')}
 ${qaReport(q,ref)}
 ${v?.reviewer?card('Decision record',kv('Reviewer',v.reviewer)+kv('Decision time',date(v.at)+' · '+time(v.at))+kv('Decision',caps(q.decision))+kv('Resolution',v.exception||'No exception recorded')):''}
 </article>`
}
function reviewForm(q){
 const r=q.report;
 const score=(key,label)=>field(label,input(key,'','number','required step="0.01" min="0" max="100"'));
 return callout('Review every file. Similarity must be below 5%, each selected detector below 7% and rubric attainment above 95%. Resolve all findings in writing.')+
 score('similarity','Similarity (%)')+r.detectors.map((x,i)=>score('det'+i,x.name+' (%)')).join('')+
 (r.rubric||[]).map((x,i)=>field(x.criterion+' / '+x.max,input('mark'+i,'','number','required min="0" max="'+x.max+'"'))).join('')+
 field('Verification evidence & decision',textarea('notes','','required maxlength="3000"'))+
 field('Resolution of flagged findings or specialist assessment',textarea('exception','',(r.needsReview||r.escalations?.length?'required ':'')+'maxlength="1000"'),'Required for outstanding findings. Record the evidence you checked.')+
 check('instructions','I verified the instructions, rubric and all deliverables.')+
 check('specialist','I resolved all alerts and checked sources, calculations and formatting with a specialist where needed.')+
 check('reviewed','I verified privacy and safety and approve customer release.');
}
function briefPage(o){
 const labels={requirements:'Extra requirements',paperType:'Document type',spacing:'Spacing',experience:'Experience level',sources:'Sources'};
 const specs=Object.entries(o.details).filter(([k,v])=>labels[k]&&v).map(([k,v])=>kv(labels[k],v)).join('');
 const files=o.documents.map(f=>`<a class="doc4" href="/api/brief-file/${o.id}/${f.id}">${icon('download')} ${E(f.name)} · ${displaySize(f.size)}</a>`).join('');
 const checks=o.auto?['read','skills','terms'].map((key,i)=>check(key,['I have read the instructions.','I have the skills and time to finish by the deadline.','I accept responsibility and agree to the policies.'][i]).replace('type="checkbox"','type="checkbox" required')).join(''):'';
 const application=o.applied?`<h2>Application sent</h2><p>Support will review your application.</p><p class="scope4">${E(o.application?.message||'')}</p><form id="withdraw6"><button class="btn withdraw" type="submit">Withdraw application</button></form>`:
 `<form id="apply6"><h2>Apply for this order</h2><p>${o.auto?'Applying starts the order immediately.':'Support will review your application. You can withdraw while the order is open.'}</p>
 ${field('Reason for application *',textarea('message','','required maxlength="1500" aria-label="Reason for application" placeholder="How will you meet the requirements?"'),'At least three words. Keep contact details private.')}
 ${checks}<button class="btn primary" type="submit">Apply</button></form>`;
 return `<div class="brief6">
 <div class="row between wrap">${btn('Available orders','nav:available','ghost','left')}<span class="muted">Order details · ${E(o.ref)}</span></div>
 <header class="briefhead6"><div><div>${E(o.ref)} ${marks(o)}</div><h1>${E(o.title)}</h1><span>Due ${date(o.due)} · ${time(o.due)} EAT</span></div>
 <div><small>Your fee · ${o.personal?"Direct":"Funded"}</small><b>${money(o.comp)}</b><strong class="${tone8(o.due)}" data-clock="${o.due}">${countdown(o.due)}</strong></div></header>
 <div class="briefcols6"><div class="stack">
 <section class="card"><h2>Order requirements</h2><div class="briefgrid">
 ${kv('Service',o.service)}${kv('Subject',o.subject)}${kv('Words',o.words||'Not specified')}${kv('Pages',o.pages||'Not specified')}

 ${kv('Deliverables',o.quantity+' × '+o.format)}${kv('Language',o.language)}${kv('Citation style',o.style||'As supplied')}${kv('Customer ID',o.customerCode)}${specs}</div>
 <h2>Instructions</h2><p class="scope4">${E(o.scope)}</p>
 ${kv('AI detectors',o.detectors.join(', ')||'None selected')}${o.checks.length?kv('Additional checks',o.checks.join(', ')):''}</section>
 <section class="card"><h2>Instruction files (${o.documents.length})</h2>${files||'<p>No verified files attached.</p>'}${o.pendingFiles?callout(o.pendingFiles+' file(s) awaiting Support verification.'):''}</section>
 </div><aside class="stack"><section class="card action6">${application}</section>
 <section class="card"><h2>Messages with ${o.personal?'Admin':'Support'}</h2>
 ${o.questions.map(q=>`<div class="pitch"><b>You</b><p>${E(q.question)}</p><b>Support</b><p>${E(q.answer||'Awaiting a reply')}</p></div>`).join('')}
 ${o.questions.some(q=>!q.answer)?'':`<form id="ask6">${field('Need more information?',textarea('question','','required maxlength="1000" aria-label="Question to Support" placeholder="Ask about the instructions or files"'))}<button type="submit" class="btn ghost">Ask Support</button></form>`}</section>
 </aside></div></div>`
}
function offer(id){return nav('brief',{id})}
async function submitBrief(form,x){
 const o=S.offer,act={apply6:'apply',withdraw6:'withdraw',ask6:'ask'}[form];
 if(act==='apply'&&(!x.message||x.message.split(/\s+/).filter(w=>/\p{L}/u.test(w)).length<3))throw Error('Your reason must contain at least three words.');
 const result=await api(act,{id:o.id,fingerprint:o.fingerprint,...x,auto:o.auto});
 await refresh();
 toast(result.assigned?'Order assigned to you.':act==='withdraw'?'Application withdrawn.':act==='ask'?'Question sent to Support.':'Application sent to Support.');
 if(result.assigned)return nav('detail',{id:o.id,tab:'overview'});
 if(act==='ask')return nav('brief',{id:o.id,keep:true});
 return nav('available');
}

document.addEventListener('change',e=>{
 if(e.target.name==='style'&&$('#custom5')){
 const other=e.target.value==='Other';
 $('#custom5').hidden=!other;$('#custom5 input').required=other;
 }
});
function levelName(l){return ['New Writer','Verified Writer','Skilled Writer','Senior Writer','Elite Writer'][l]||'New Writer'}
function notices(ns){return ns.length?ns.map(n=>`<div class="list-item"><div class="metric-icon light">${icon('bell')}</div><div><strong>${E(n.title)}</strong><p>${E(n.body)}</p><p class="tiny muted">${E(date(n.created))} · ${E(time(n.created))}</p></div>${n.order_id?`<span class="right">${btn('Open','order:'+n.order_id,'ghost')}</span>`:''}</div>`).join(''):empty('You are all caught up','Updates will appear here.','bell')}
function filterOrders(){const status=ORDER_VIEWS.find(v=>v[0]===S.page)?.[1];return S.data.orders.filter(o=>(!status||o.status===status)&&(!S.query||[o.ref,o.title,o.service,o.writer?.code,o.customer?.code].join(' ').toLowerCase().includes(S.query.toLowerCase())))}
function orderTabs(){return `<nav class="order-tabs" aria-label="Order status pages">${[['orders','', 'All orders'],...visibleViews()].map(v=>`<button class="order-tab ${S.page===v[0]?'selected':''}" data-act="nav:${v[0]}" ${S.page===v[0]?'aria-current="page"':''}>${E(v[2])}<span>${v[0]==='orders'?S.data.orders.length:orderCount(v[1])}</span></button>`).join('')}</nav>`}
function ordersPage(){const v=ORDER_VIEWS.find(v=>v[0]===S.page),os=filterOrders(),allTitle=staff()?'Orders & assignments':'My Orders';return header(v?v[2]:allTitle,v?v[5]:'Choose an order status below, or search your complete order history.',role()==='customer'?btn('Post an order','nav:create','primary','plus'):btn('Refresh','refresh','ghost','refresh'))+orderTabs()+`<div class="section-gap">${card(v?v[2]:'All order records',`<div class="table-tools"><input id="order-search" aria-label="Search this order list" placeholder="Search by title or reference" value="${E(S.query)}"><span id="order-count" class="muted small">${os.length} records</span></div><div id="order-table">${os.length?ordersTable(os):empty('No orders found',v?'Orders in this category will appear here.':'Try a different search or create a new order.')}</div>`)}</div>`}

const fileLimit=8*1024*1024,totalFileLimit=16*1024*1024,allowedExt=/\.(pdf|docx|pptx|xlsx|txt|md|csv|png|jpe?g)$/i;
const displaySize=n=>n>=1024*1024?(n/(1024*1024)).toFixed(1)+' MB':Math.max(1,Math.ceil(n/1024))+' KB';
function selectedAttachments(){return S.attachments.length?S.attachments.map((f,i)=>`<div class="attachment-row"><div class="file-ico">${icon('files')}</div><div class="attachment-info"><strong>${E(f.name)}</strong><span>${displaySize(f.size)} · Ready to attach</span></div>${btn('Remove','remove-attachment:'+i,'ghost','close')}</div>`).join(''):'<p class="muted small">No files attached yet.</p>'}
function addAttachments(files){const next=[...S.attachments];for(const f of files){if(!allowedExt.test(f.name)||!f.size||f.size>fileLimit){toast('Unsupported or oversized file: '+f.name+'. Use a supported file under 8 MB.',true);continue}if(next.some(x=>x.name===f.name&&x.size===f.size&&x.lastModified===f.lastModified))continue;if(next.length>=5||next.reduce((n,x)=>n+x.size,0)+f.size>totalFileLimit){toast('Attach up to 5 files, 16 MB combined.',true);break}next.push(f)}S.attachments=next;renderAttachments()}
function renderAttachments(){if($('#attachment-list'))$('#attachment-list').innerHTML=selectedAttachments();if($('#attachment-count'))$('#attachment-count').textContent=S.attachments.length+'/5 files · '+(S.attachments.length?displaySize(S.attachments.reduce((n,f)=>n+f.size,0)):'0 KB')}
async function encodeAttachment(file){const a=new Uint8Array(await file.arrayBuffer());let text='';for(let i=0;i<a.length;i+=16384)text+=String.fromCharCode(...a.subarray(i,i+16384));return {name:file.name,content:btoa(text)}}
function detectorPicker(){return `<div class="detector-picker"><div class="row between wrap"><p class="muted small">Choose up to 5 of the ${S.detectors.length} named detectors for this order. Optional.</p><span class="selection-counter" id="detector-count">0 / 5 selected</span></div><details class="detector-details"><summary><span>${icon('search','sm')} Choose AI detectors</span><span class="small muted" id="detector-summary">None selected</span></summary><div class="detector-inner"><input id="detector-search" type="search" placeholder="Search detector names…" aria-label="Search AI detectors"><div class="detector-options">${S.detectors.map(c=>`<label class="checkline detector-option" data-detector="${E(c.toLowerCase())}"><input type="checkbox" name="detectors" value="${E(c)}">${E(c)}</label>`).join('')}<p id="detector-no-results" class="muted small" hidden>No matching detectors.</p></div></div></details><div id="selected-detectors" class="row wrap selected-detectors"></div><small class="muted">Preferences only: external detector services are not connected in this pilot. No detector score or authorship guarantee is provided. Human QA and instruction checks apply to every order.</small></div>`}
function updateDetectors(){const selected=[...document.querySelectorAll('#create-form [name=detectors]:checked')].map(x=>x.value);if($('#detector-count'))$('#detector-count').textContent=selected.length+' / 5 selected';if($('#detector-summary'))$('#detector-summary').textContent=selected.length?selected.length+' selected':'None selected';if($('#selected-detectors'))$('#selected-detectors').innerHTML=selected.map(n=>pill(n,'blue')).join('');for(const cb of document.querySelectorAll('#create-form [name=detectors]'))cb.disabled=selected.length>=5&&!cb.checked}
function sectionTitle(n,title,sub){return `<div class="form-section-title"><span>${n}</span><div><h2>${E(title)}</h2><p>${E(sub)}</p></div></div>`}
const citationStyles=['As provided','No citation style','APA 7th edition','APA 6th edition','MLA 9th edition','MLA 8th edition','Chicago (notes and bibliography)','Chicago (author-date)','Turabian','Harvard','Harvard Cite Them Right','Harvard Anglia','Vancouver','IEEE','AMA','ACS','ACM','AIP','APS','ASCE','ASME','ASA','APSA','CSE Name-Year','CSE Citation-Sequence','CSE Citation-Name','NLM','ICMJE','OSCOLA','Bluebook','ALWD','AGLC','McGill Guide','MHRA','Oxford','SBL','AAA','AAAS / Science','Nature','Cell','BMJ','Lancet','Elsevier Harvard','Springer Basic','RSC','SIAM','AMS','Linguistic Society of America','ISO 690','DIN 1505','GOST','GB/T 7714','ABNT NBR 6023','ICONTEC','AFNOR','Other'];
const disciplines={
 'Business and economics':['Accounting','Business administration','Business law','Economics','Entrepreneurship','Finance','Human resources','International business','Leadership','Management','Marketing','Operations management','Project management','Supply chain and logistics','Tourism and hospitality'],
 'Health and medicine':['Nursing','Medicine','Healthcare management','Public health','Anatomy and physiology','Dentistry','Epidemiology','Mental health','Nutrition','Pharmacy','Physiotherapy','Veterinary science'],
 'Social sciences and education':['Anthropology','Criminology','Education','Gender studies','Geography','International relations','Law','Political science','Psychology','Public administration','Social work','Sociology','Special education'],
 'Arts and humanities':['Art history','Communications','Creative writing','English','Film studies','History','Journalism','Languages','Linguistics','Literature','Media studies','Music','Philosophy','Religious studies','Theatre'],
 'Science and mathematics':['Agriculture','Astronomy','Biochemistry','Biology','Chemistry','Environmental science','Geology','Mathematics','Microbiology','Physics','Statistics','Sustainability'],
 'Computing and engineering':['Artificial intelligence','Architecture','Biomedical engineering','Chemical engineering','Civil engineering','Computer science','Cybersecurity','Data science','Electrical engineering','Engineering','Information technology','Mechanical engineering','Programming','Software engineering'],
 'Professional services':['Business communications','Content writing','Digital marketing','Graphic design','Research methods','Technical writing','Translation','Web design']
};
function subjects6(){
 return `<select name="subject" aria-label="Subject or specialisation" required><option value="">Choose a subject</option>${Object.entries(disciplines).map(([group,items])=>`<optgroup label="${E(group)}">${items.map(x=>`<option>${E(x)}</option>`).join('')}</optgroup>`).join('')}<option value="Other">Other · enter your subject</option></select><span id="subject6" hidden>${input('customSubject','','text','maxlength="150" aria-label="Other subject" placeholder="Enter your specialisation"')}</span>`
}
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.name==='subject'&&$('#subject6')){
  $('#subject6').hidden=t.value!=='Other';$('#subject6 input').required=t.value==='Other';
 }
 if(t.name==='service'&&$('#editing6'))$('#editing6').hidden=t.value!=='Humanize AI';
});
function syncLength(t){
 const {words,pages}=t.form.elements;
 if(t===words)pages.value=Math.ceil(+words.value/300);
 if(t===pages)words.value=300*(+pages.value);
}
function createPage(){const nowDate=new Date(Date.now()+3*3600000+2*86400000).toISOString().slice(0,16);return hero('Create a','Service Request','Tell us what you need. We’ll match your order with a qualified writer.',btn('My orders','nav:orders','ghost','left'))+`<div class="detail-grid create-layout"><form id="create-form" class="stack"><div class="steps">${['Service','Scope','Instructions','Review'].map((k,i)=>`<button type="button" data-act="step:${i===3?4:i}"><b>${i+1}</b>${k}</button>`).join('')}</div><section class="card">${sectionTitle(1,'Service details','Choose the service and give your request a clear title.')}${field('Order title *',input('title','','text','required maxlength="150" placeholder="e.g. Proofread a business proposal"'))}<div class="fields-2">${field('Service type *',select('service',S.services,S.createPref||S.services[0],'required')+`<small id="editing6" ${S.createPref==='Humanize AI'?'':'hidden'}>Edit an AI draft for clarity, tone and natural language.</small>`)}${field('Subject or specialisation *',subjects6())}</div><div class="fields-2">${field('Deliverable format *',select('format',['DOCX','PDF','TXT','PPTX','XLSX','Other']))}${field('Language *',select('language',['English','US English','UK English','Australian English','Canadian English','Kiswahili','Other']))}${field('Document type',select('paperType',['As specified in instructions','Article','Essay','Report','Case study','Research paper','Proposal','Business plan','Presentation','Book','Thesis','Dissertation','Other']))}</div></section><section class="card">${sectionTitle(2,'Scope & deadline','Specify the amount of work and when you need it.')}<div class="fields-3">${field('Quantity *',input('quantity',1,'number','required min="1" max="100"'))}${field('Word count',input('words',600,'number','min="0" max="300000"'),'Enter an exact count or use 0 for non-text work.')}${field('Pages',input('pages',2,'number','min="0" max="1000"'),'Up to 300 words per page. Editing pages sets the word count.')}</div><div class="fields-2">${field('Page spacing',select('spacing',['As provided','Double spaced','Single spaced','1.5 lines']))}${field('Experience level',select('experience',['Any','Undergraduate','Postgraduate','Specialist']))}${field('Sources required',input('sources',0,'number','min="0" max="999"'))}${field('Formatting / citation style',select('style',citationStyles)+`<span id="custom5" hidden>${input('customStyle','','text','maxlength="100" placeholder="Specify your style or university guide"')}</span>`)}${field('Deadline (East Africa Time) *',input('due',nowDate,'datetime-local','required')+'<small id="hint8"></small>')}</div></section><section class="card">${sectionTitle(3,'Instructions & supporting files','Provide everything your writer needs to understand the request.')}${field('Detailed instructions *',textarea('scope','','required maxlength="6000" placeholder="Describe your original material, required edits or guidance, and all relevant requirements."'),'Keep personal contact information out of your instructions and attachments.')}<div class="upload-zone" id="upload-zone"><div class="upload-icon">${icon('upload','big')}</div><div><strong>Attach supporting files</strong><p>Drag and drop files here or choose from your device.</p><p class="tiny muted">PDF, Word, Excel, PowerPoint, TXT, MD, CSV, PNG, JPG · 8 MB each · 16 MB total</p></div><label class="btn ghost upload-label" for="initial-files">${icon('plus','sm')} Choose files</label><input id="initial-files" type="file" multiple accept=".pdf,.docx,.xlsx,.pptx,.txt,.md,.csv,.png,.jpg,.jpeg" class="accessible-file"></div><div class="row between mt"><h3>Attachments</h3><span id="attachment-count" class="small muted">${S.attachments.length}/5 files</span></div><div id="attachment-list" class="attachment-list">${selectedAttachments()}</div>${callout('SkillMatch screens each file. Clean text instructions become available after payment. Support checks files that need further review.')}</section><section class="card">${sectionTitle(4,'AI detectors & writer preference','Choose your optional detector preferences and a preferred writer, if any.')}${field('Preferred writer (optional)',select('preferred',[['','Match an eligible writer'],...S.writerList.map(w=>[w.id,w.code+' · '+levelName(w.level)])]),'Support confirms the writer’s availability.')}<div class="field"><label>AI detectors (maximum 5)</label>${detectorPicker()}</div></section><section class="card">${sectionTitle(5,'Review & submit','Check your details and review your price before confirming.')}<label class="checkline"><input type="checkbox" name="agree" required>I confirm this is a legitimate professional service, editing, guidance or feedback request; not completion of graded work for submission as my own.</label><div class="form-actions"><button class="btn primary" type="submit">Review & create order ${icon('arrow','sm')}</button></div></section></form><aside class="stack order-summary">${card('Order estimate',`<div class="metric-value" id="estimate">${money(S.settings.baseFee+S.settings.unitFee*2)}</div><p class="muted small mt">Illustrative pricing · KES</p><div class="divider"></div>${kv('Payment','Full amount required')}${kv('Assignment','Writer matching')}${kv('Approval period','20 days after delivery')}${callout('Payment is simulated in this pilot. No money will be collected.')}`)}${card('Your order journey',`<div class="timeline">${['Submit request & pay','AOVCE screens your instructions','Writer submits work','Quality assurance & delivery','Approve completed work'].map((t,i)=>`<div class="event"><strong>${i+1}. ${E(t)}</strong></div>`).join('')}</div>`)}${card('Privacy by design',callout('Your writer sees your order reference, not your personal name or contact details.'))}</aside></div>`}

function detailPage(){const {order:o,messages,files,history,qa,revisions,review}=S.detail,st=staff(),customer=role()==='customer',writer=role()==='writer',assignable=st&&can('support','operations')&&['Awaiting assignment','Assigned','In progress','Revision'].includes(o.status)&&o.paid&&!o.released;let actions=[];if(customer&&o.paid&&o.status!=='Cancelled')actions.push(btn('Request refund','refund:'+o.id,'ghost'));if(customer&&o.status==='Awaiting payment')actions.push(btn('Pay '+money(o.total),'pay:'+o.id,'primary','wallet'));if(assignable)actions.push(btn(o.writer?'Reassign writer':'Assign writer','assign:'+o.id,'primary','users'));if(writer&&o.status==='Assigned')actions.push(btn('Accept assignment','accept:'+o.id),btn('Decline','decline:'+o.id,'ghost'));if(writer&&['In progress','Revision'].includes(o.status))actions.push(btn('Submit final work','submit-file:final','primary','upload'));if(customer&&o.status==='Delivered'&&!o.hold)actions.push(btn('Approve completed work','approve:'+o.id,'primary','check'));if(customer&&['Delivered','Completed'].includes(o.status)&&!o.hold)actions.push(btn('Request revision','revision:'+o.id,'ghost','edit'));if(customer&&o.status==='Completed')actions.push(btn(review?'Update rating':'Rate your writer','rate:'+o.id,'ghost','star'));if(!st&&o.paid&&!o.hold&&o.status!=='Cancelled')actions.push(btn('Raise a dispute','dispute:'+o.id,'ghost','alert'));if(st&&can('support','operations','compliance')&&o.status==='Disputed')actions.push(btn('Resolve dispute','resolve-dispute:'+o.id,'primary','check'));if(st&&can('support','operations','finance','compliance')&&o.status!=='Disputed')actions.push(btn(o.hold?'Remove hold':'Place hold','hold:'+o.id,'ghost','lock'));if(st&&can('support','operations','finance')&&!o.released&&!['Cancelled','Completed','Disputed'].includes(o.status))actions.push(btn('Cancel order','cancel:'+o.id,'danger'));let tabs=[['overview','Order details','orders'],['files','Files','files'],['chat',customer?'Writer conversation':writer?'Customer conversation':'Order conversation','chat'],['support','SkillMatch Support','headset'],['history','Activity','clock'],['disputes','Disputes','alert']];if(st&&role()!=='support')tabs=tabs.filter(t=>t[0]!=='support');if(!st&&['chat','support'].includes(S.tab))tabs.sort((a,b)=>['chat','support','files','overview','history','disputes'].indexOf(a[0])-['chat','support','files','overview','history','disputes'].indexOf(b[0]));if(st&&role()==='finance')tabs=tabs.filter(t=>!['files','chat','support'].includes(t[0]));if(st&&role()!=='finance')tabs.push(['qa','QA reports','shield']);let t='';if(S.tab==='overview'){t=intakeCard(S.detail.intake)+applicationsPanel()+card('Requirements',`${Object.entries(o.details).map(([k,v])=>v?kv(caps(k),v):'').join('')}<div class="fields-2">${kv('Service',o.service)}${kv('Subject',o.subject)}${kv('Word count',o.words||'Not specified')}${kv('Full pages',o.pages||'Not specified')}${kv('Quantity',o.quantity)}${kv('Deliverable format',o.format)}${kv('Language',o.language)}${kv('Style',o.style||'As provided')}</div><div class="divider"></div><h3>Detailed instructions</h3><p style="white-space:pre-wrap;margin-top:10px;overflow-wrap:anywhere">${E(o.scope)}</p><div class="divider"></div><h3>Selected AI detectors</h3><div class="row wrap mt">${(o.detectors||[]).map(c=>pill(c,'blue')).join('')||'<span class="muted">None selected</span>'}</div><p class="small muted mt">Recorded preferences only; external detector results are not connected.</p>${o.checks.length?`<div class="divider"></div><h3>Previous quality-check preferences</h3><div class="row wrap mt">${o.checks.map(c=>pill(c,'gray')).join('')}</div>`:''}`);if(revisions.length)t+=`<div class="section-gap">${card('Revision requests',revisions.map(r=>`<div class="review-card"><div class="row between"><strong>${E(date(r.created))}</strong>${pill(r.status)}</div><p class="body">${E(r.reason)}</p>${r.decision?`<p class="small muted">${E(r.decision)}</p>`:''}${st&&can('support','operations','qa')&&r.status==='Pending'?`<div class="row wrap mt">${btn('Accept eligible revision','revision-yes:'+r.id)}${btn('Reject request','revision-no:'+r.id,'danger')}</div>`:''}</div>`).join(''))}</div>`}else if(S.tab==='chat'||S.tab==='support'){const channel=S.tab==='chat'?'order':'support',ms=messages.filter(m=>m.channel===channel);t=card(channel==='order'?'Order conversation':'Private support conversation',`${channel==='order'&&!o.writer?callout('This conversation becomes available after support assigns your writer.'):`<div class="chat" id="chat-log">${ms.length?ms.map(m=>{let mine=st?m.sender===S.me.id:m.mine;let who=mine?'You':m.role==='customer'?'Customer':m.role==='writer'?'Writer':'SkillMatch Support';return `<div class="message ${mine?'mine':''}"><div class="avatar ${m.role==='writer'?'purple':''}">${E(who[0])}</div><div class="bubble"><div class="strong tiny text-blue">${E(who)} ${mine?'':E(m.code||'')}</div>${E(m.body)}<div class="meta"><span>${E(time(m.created))}</span>${st?pill(m.status,'gray'):mine?`<span class="tick ${m.read?'read':''}" aria-label="${m.read?'Read':'Sent'}">${m.read?'✓✓':'✓'}</span>`:''}</div></div></div>`}).join(''):empty('No messages yet','Start the conversation.','chat')}</div>`}${(!st||channel==='support')&&(channel==='support'||o.writer)?`<form id="message-form">${files.slice(0,2).map(f=>`<div class="file-note">${icon('files')} ${E(f.name)} · ${f.status==='removed'?'Removed':f.status==='staged'?'With your final submission':f.status==='pending'?'Pending verification by Support':f.status==='approved'?(writer&&f.kind==='final'?'File successfully delivered to Customer':'Verified'):'Not accepted'}</div>`).join('')}<input type="hidden" name="channel" value="${channel}">${st?field('Reply privately to',select('owner',[[o.customer.id,'Customer '+o.customer.code],...(o.writer?[[o.writer.id,'Writer '+o.writer.code]]:[])])):''}${!st?btn(writer?'Add to submission':'Attach file','submit-file:attachment','ghost','files'):''}<div class="row"><textarea name="body"  rows="2" style="min-height:52px" required maxlength="3000" placeholder="Type your message..."></textarea><button class="btn primary" type="submit" aria-label="Send message">${icon('send')}</button></div></form>`:''}`,btn('Refresh','refresh-detail','ghost','refresh'),channel==='support'?'Only you and authorised support staff can see this conversation.':'Messages are linked to this order only. Keep personal contact details private.') }else if(S.tab==='files'){t=card('Order documents',files.length?files.map(f=>`<div class="file-row"><div class="file-ico">${icon('files','big')}</div><div style="flex:1;min-width:0"><div class="file-name">${E(f.name)}</div><p>${E(f.kind)} · ${Math.ceil(f.size/1024)} KB · ${E(date(f.created))}</p><div class="mt">${pill(f.status==='removed'?'Removed from submission':f.status==='staged'?'Private until final review':f.status==='pending'?'Pending verification by Support':f.status==='approved'?'Verified and released':'Not accepted',f.status==='approved'?'green':f.status==='pending'?'amber':'red')}</div>${st?`<p>${E(f.scan)} ${E(f.flag)}</p>`:''}</div>${writer&&f.status==='staged'&&['In progress','Revision'].includes(o.status)?btn('Remove from submission','unstage:'+f.id,'ghost'):''}${f.status==='approved'||st||f.mine?`<a class="btn ghost" href="/api/files/${E(f.id)}">${icon('download','sm')} Download</a>`:''}</div>`).join(''):empty('No order documents','Upload supporting material or a final submission.','files'),!st&&(o.paid||customer)&&!['Cancelled','Completed','Disputed'].includes(o.status)?btn(writer?'Add to submission':'Upload document','submit-file:attachment','primary','upload'):'');if(writer&&['In progress','Revision'].includes(o.status))t+=`<div class="section-gap">${callout('Final work is sent to SkillMatch QA first. The customer only receives it after human approval.')}</div>`}else if(S.tab==='disputes'){t=card('Order disputes',(S.detail.disputes||[]).length?(S.detail.disputes||[]).map(d=>`<div class="review-card"><div class="row between"><strong>${E(date(d.created))}</strong>${pill(d.status,d.status==='Open'?'red':'green')}</div><p class="body">${E(d.reason)}</p>${d.decision?`<p class="small muted">Support decision: ${E(d.decision)}</p>`:''}</div>`).join(''):empty('No disputes','You can raise an issue with support if needed.','alert'));}else if(S.tab==='history'){t=card('Order activity',`<div class="timeline">${history.map(h=>`<div class="event"><strong>${E(orderLabel(h.action.replaceAll('_',' ')))}</strong><p>${E(date(h.created))} · ${E(time(h.created))}</p>${st?`<p>${E(h.detail)}</p>`:''}</div>`).join('')}</div>`)}else if(S.tab==='qa'){t=card('Quality assurance history',qa.length?qa.map(q=>verification(q,o.ref)).join(''):empty('No quality reports','Reports appear when a writer submits final work.','shield'))}let remaining=o.delivered?Math.max(0,20-Math.floor((Date.now()-Date.parse(o.delivered))/86400000)):null;return header(o.ref+' · '+o.title,['chat','support'].includes(S.tab)?'Order communication · Messages are screened for contact sharing.':'Order workspace · '+o.service,btn('Back to orders','nav:orders','ghost','left'))+`<div class="row wrap mb">${orderPill(o)}${o.hold?pill('Financial hold','amber'):''}${actions.join('')}</div>${o.status==='Disputed'?`<div class="mb">${callout('This order is under dispute. Workflow and new earnings release are paused until Support resolves it.','warn')}</div>`:''}<div class="detail-grid"><div><div class="tabs">${tabs.map(([id,label,i])=>`<button class="tab ${S.tab===id?'active':''}" data-act="tab:${id}">${icon(i,'sm')}${label}</button>`).join('')}</div>${t}</div><aside class="stack">${card('Order overview',kv('Order ID',o.ref)+kv('Service',o.service)+kv('Word count',o.words)+kv('Status',orderLabel(o.status))+kv('Deadline',date(o.due)+' '+time(o.due)+' EAT')+kv('Payment',o.paid?'Confirmed (demo)':'Required')+kv(role()==='writer'?'Agreed earnings':'Order value',money(role()==='writer'||o.personal?o.comp:o.total))+(role()==='admin'?kv('Writer compensation',money(o.comp)):'')+(o.delivered&&o.status==='Delivered'?kv('Review days remaining',remaining):'')+(o.refunded?kv('Refunded',money(o.refunded)):'')+(o.revision_hold&&o.comp?kv('Revision reserve',money(o.comp)):'')+(o.preferred?kv('Preferred writer',o.preferred):''))}${card('Participants',`<div class="list-item"><div class="avatar">C</div><div><strong>Customer ${E(o.customer.code)}</strong>${presence(o.customer)}${st&&o.customerName?`<p>${E(o.customerName)}</p>`:''}</div></div><div class="list-item"><div class="avatar purple">W</div><div><strong>${o.writer?'Writer '+E(o.writer.code):'Not assigned'}</strong>${o.writer?presence(o.writer):'<p>Match an eligible writer.</p>'}${st&&o.writerName?`<p>${E(o.writerName)}</p>`:''}</div></div><div class="list-item"><div class="avatar dark">SM</div><div><strong>SkillMatch Support</strong>${presence(null,'support')}</div></div>`)}${card('Protection & delivery',callout('All documents are reviewed before release. Your personal contact information is protected.')+kv('Payment release','Automatic on approval / day 20')+kv('Revision requests','Reviewed by support'))}</aside></div>`}
function qaReport(q,ref){const r=q.report;return `<div class="review-card"><div class="row between wrap"><div><strong class="text-blue">${E(ref||q.ref)}</strong><p class="small muted">${E(q.name||'Final submission')} · ${E(date(q.created))}</p></div>${pill(caps(q.decision||'pending'))}</div><div class="divider"></div>${callout(r.method)}<div class="fields-2 mt">${kv('Words extracted',r.wordCount)}${kv('Requested words',r.requestedWords)}${kv('Extraction',r.extraction)}${kv('File format',r.format)}</div><h3 class="mt">Requested AI detectors</h3>${(r.detectors||[]).length?(r.detectors||[]).map(d=>kv(d.name,d.status)).join(''):'<p class="muted small">No detector preferences recorded.</p>'}<h3 class="mt">Checks & evidence</h3>${r.checks.map(c=>kv(c.name,c.result)).join('')}<h3 class="mt">Instruction checklist</h3>${r.items.map(i=>`<div class="list-item"><div class="metric-icon light">${icon('check','sm')}</div><div><strong>${E(i.requirement)}</strong><p>${E(i.finding)}</p>${i.evidence?`<blockquote>${E(i.evidence)}</blockquote>`:''}</div></div>`).join('')}<p class="small muted mt">${E(r.summary)}</p>${r.ai?`<div class="divider"></div><h3>AI-assisted findings (verify against source)</h3><p class="small mt">${E(r.ai.summary)}</p>${r.ai.findings.map(f=>`<div class="list-item"><div>${pill(f.status,f.status==='met'?'green':'amber')}</div><div><strong>${E(f.requirement)}</strong><p>${E(f.explanation)}</p>${f.evidence?`<p><b>Evidence:</b> ${E(f.evidence)}</p>`:''}</div></div>`).join('')}<div class="callout mt"><div><strong>Suggested revision message</strong><p>${E(r.ai.revisionDraft)}</p></div></div>`:''}${q.notes?`<div class="callout mt">${E(q.notes)}</div>`:''}<div class="row wrap mt"><a class="btn ghost" href="/api/files/${E(q.file_id)}">${icon('download','sm')} Open document</a>${q.decision==='pending'?`${S.settings.aiConfigured&&!r.critical?.length&&['failed','local'].includes(r.modelState||'local')?btn('Run model check','qa-ai:'+q.id,'ghost','spark'):''}${can('support')&&r.hash&&r.profile&&!r.critical?.length&&!['running','queued','failed'].includes(r.modelState)?btn('Approve & deliver','qa-yes:'+q.id,'primary','check'):pill('Delivery locked','amber')}${btn('Request corrections','qa-no:'+q.id,'danger','edit')}${btn('Specialist review','escalate:'+q.id,'ghost')}`:''}${q.order_id?btn('Order workspace','order:'+q.order_id,'ghost'):''}</div></div>`}
function moderationPage(d,mode){const refreshBtn=btn('Refresh','refresh','ghost','refresh');if(mode==='moderation')mode='message-review';if(mode==='qa')return header('AOVCE · Quality Assurance','Check the evidence and resolve flagged requirements. Only Support or Admin can deliver final files.',refreshBtn)+group('four',metric('Reports',d.stats.total,'All submissions','files','blue'),metric('In review',d.stats.waiting||0,'Awaiting a decision','clock','gold'),metric('Released',d.stats.approved||0,'Human approval','check','green'),metric('Returned',d.stats.revisions||0,'Corrections requested','edit','purple'))+card('Final submissions · '+d.qa.length,d.qa.length?d.qa.map(q=>verification(q,q.ref)).join(''):empty('All caught up','New final submissions will appear here.','shield'))+card('Report history',table(['Order','Submitted','Decision',''],d.archive.map(r=>[E(r.ref),date(r.created),pill(caps(r.decision)),btn('View versions','versions:'+r.order_id,'ghost')])));if(mode==='revision-requests')return header('Revision requests','Review customer requests and confirm eligibility within the original scope.',refreshBtn)+card('Awaiting eligibility review · '+d.revisions.length,d.revisions.length?d.revisions.map(r=>`<div class="review-card"><strong>${E(r.ref)} · ${E(r.title)}</strong><p class="body">${E(r.reason)}</p>${btn('Review order','order:'+r.order_id,'primary')}</div>`).join(''):empty('No pending revisions'));
 if(mode==='file-review')return header('File verification','Check flagged or unreadable customer files. Contact-sharing flags prevent release.',refreshBtn)+card('Documents awaiting verification · '+d.files.length,d.files.length?d.files.map(f=>`<div class="review-card"><div class="row between"><strong>${E(f.ref)} · ${E(f.code)}</strong>${pill('Pending','amber')}</div><div class="file-row"><div class="file-ico">${icon('files')}</div><div><div class="file-name">${E(f.name)}</div><p>${Math.ceil(f.size/1024)} KB · ${E(f.kind)}</p></div></div><p class="small muted">${E(f.scan)}</p>${f.flag?callout(f.flag,'warn'):''}<div class="row wrap mt"><a class="btn ghost" href="/api/files/${E(f.id)}">${icon('download','sm')} Inspect</a>${f.flag||f.scan.startsWith('Quarantined')||f.kind==='attachment'?pill('Delivery blocked','red'):btn('Verify & release','file-yes:'+f.id)}${btn('Reject','file-no:'+f.id,'danger')}${btn('Open order','order:'+f.order_id,'ghost')}</div></div>`).join(''):empty('File queue clear','New paid-order uploads will appear here.','files'));
 return header('Message review','Review uncertain messages. Contact flags block delivery.',refreshBtn)+card('Messages awaiting review · '+d.messages.length,d.messages.length?d.messages.map(m=>`<div class="review-card"><div class="row between"><strong>${E(m.ref)} · ${E(m.code)}</strong>${pill('Pending','amber')}</div><p class="body">${E(m.body)}</p>${m.flag?callout(m.flag,'warn'):''}<p class="tiny muted">${E(date(m.created))} · ${E(time(m.created))}</p><div class="row wrap mt">${m.flag?pill('Delivery blocked','red'):btn('Approve & deliver','msg-yes:'+m.id,'primary','check')}${btn('Reject','msg-no:'+m.id,'danger')}${btn('Open order','order:'+m.order_id,'ghost')}</div></div>`).join(''):empty('Message queue clear','There are no waiting messages.','chat'))}

function writersPage(){return header('Find your preferred writer','Browse anonymous writer profiles. Support confirms availability and assignment.',btn('Post an order','nav:create','primary','plus'))+`<div class="grid grid-3">${S.writerList.map(w=>card(w.code,`<div class="row"><div class="avatar purple" style="width:48px;height:48px">W</div><div><strong>${E(levelName(w.level))}</strong><div class="mt">${presence(w)}</div></div></div><div class="divider"></div><div class="row wrap">${w.skills.map(s=>pill(s,'blue')).join('')||pill('Skills under review')}</div>${kv('Orders completed',w.performance.completed)}${kv('Customer rating',w.performance.rating===null?'Not yet rated':w.performance.rating.toFixed(1)+' / 5')}${kv('Availability',w.available?'Accepting assignments':'Paused')}${btn('Request this writer','prefer:'+w.id,'primary','plus')}`)).join('')||empty('No verified writers')}</div>`}
function usersPage(users){
 const writers=S.page==='writer-accounts',staffList=S.page==='staff-accounts',admin=role()==='admin'
 users=users.filter(u=>staffList?!['writer','customer'].includes(u.role):u.role===(writers?'writer':'customer'))
 const title=writers?'Writers':staffList?'Staff accounts':'Customers'
 return header(title,'Manage registered '+title.toLowerCase()+' and account access.',row8(btn('Refresh','refresh','ghost','refresh'),staffList&&admin?btn('Create staff account','staff-create'):''))+
 card('Registered accounts · '+users.length,table(['Account','Role','Verification','Level','Performance','Status','Actions'],users.map(u=>[
  '<div class="table-ref">'+E(u.code)+'</div><div class="table-title">'+E(u.name)+'</div><div class="table-sub">'+E(u.email)+'</div>',
  E(caps(u.role)),pill(u.verified?'Verified':'Pending'),u.role==='writer'?E(levelName(u.level)):'—',
  u.role==='writer'?u.performance.completed+' completed · '+(u.performance.rating===null?'not rated':u.performance.rating.toFixed(1)+'★'):'—',
  pill(u.archived_at?'Archived':u.active?'Active':'Suspended',u.archived_at?'gray':undefined),
  row8(admin?btn('View details','account-details:'+u.id,'ghost'):'',
   !u.archived_at&&u.role!=='admin'&&(admin||['customer','writer'].includes(u.role)&&can('support','operations','hr'))?btn('Manage','manage-user:'+u.id,'ghost'):'',
   role()==='support'?btn('Identity','identity:'+u.id,'ghost'):'')
 ])), '',admin?'Personal information is restricted to authenticated administrators. Detailed access and security actions are audited.':'')
}
function accountDetailBody(u){
 return kv('Full name',u.name)+kv('Email address',u.email)+kv('Phone',u.phone||'Not provided')+kv('Account reference',u.code)+kv('Role',caps(u.role))+kv('Account status',u.archived_at?'Archived':u.active?'Active':'Suspended')+kv('Verification',u.verified?'Verified':'Pending')+kv('Registered',date(u.created))+
 kv('Last seen',date(u.last_seen)+' '+time(u.last_seen))+kv('Biography',u.bio||'Not provided')+(u.role==='writer'?kv('Primary services',u.skills.join(', ')||'None')+kv('Subject specialities',u.topics||'Not provided')+kv('Payment method label',u.payment_method||'Not provided')+kv('Availability',u.available?'Available':'Unavailable')+kv('Assignment capacity',u.capacity)+kv('Level',levelName(u.level)):'')+
 callout(u.role==='admin'?'This administrator controls their own login. No administrator can change the other administrator’s password, email or account status through this console.':'Password hashes and authentication tokens are never displayed.')+
 (u.role==='admin'?'':row8(u.archived_at?btn('Restore account','account-operation:restore:'+u.id,'ghost'):btn('Edit details','account-edit:'+u.id,'ghost'),u.archived_at?'':btn('Archive account','account-operation:archive:'+u.id,'danger'),btn('Revoke sessions','account-operation:revoke:'+u.id,'ghost')))
}
function financePage(f){const st=staff(),bal=st?f.writers.reduce((n,w)=>n+Math.max(0,w.balance),0):f.balance,liability=st?f.writers.reduce((n,w)=>n+Math.min(0,w.balance),0):Math.min(0,bal);const warn=!st?'':callout('All financial transactions in this pilot are simulated. No real money is transferred.','warn');if(S.page==='ledger')return header(st?'Transaction ledger':'Earnings history','Review each order-linked financial transaction.',btn('Export CSV','csv:finance','ghost','download'))+warn+`<div class="section-gap">${card('Ledger entries',table(['Date','Reference','Description','Wallet change'],f.entries.map(j=>[E(date(j.created)),E(j.order_ref||j.ref.slice(0,25)),`<span style="white-space:normal">${E(j.description)}</span>`,`<strong class="${j.wallet_delta<0?'text-red':'text-green'}">${j.wallet_delta>0?'+':''}${money(j.wallet_delta)}</strong>`])))}</div>`;
 if(S.page==='payouts')return header('Payouts','Consolidated earnings are scheduled for the 5th and 20th.',st&&can('finance')?btn('Writer invoices','nav:invoices','primary','bank'):'')+warn+`<div class="section-gap">${card('Payout history',table(['Batch date','Writer','Amount','Method','Status',''],f.payouts.map(p=>[E(p.batch),E(p.code||S.me.code),money(p.amount),E(p.method),pill(p.status),btn('Statement','payout-statement:'+p.id,'ghost','download')])))}</div>`;
 if(S.page==='expenses')return header('Business expenses','Record and review business operating expenses.',can('finance')?btn('Record expense','expense','primary','plus'):'')+warn+`<div class="section-gap">${card('Expense history',table(['Date','Category','Amount','Note'],f.expenses.map(e=>[E(date(e.created)),E(e.category),money(e.amount),E(e.note)])))}</div>`;
 return header(st?'Finance overview':'My wallet',st?'Review writer balances and access each financial module separately.':'View your balance and access earnings and payouts separately.')+`<div class="grid grid-3 mb">${metric(st?'Writer payables':'Available wallet',money(bal),bal<0?'Outstanding negative balance':'Cleared ledger balance','wallet','purple')}${metric('Negative balances',money(liability),'Revision / penalty liabilities','alert','gold')}${metric('Payout schedule','5th & 20th','Consolidated monthly runs','calendar','green')}</div>${warn}<div class="grid grid-2 section-gap">${card(st?'Writer wallet balances':'Your payout method',st?f.writers.map(w=>kv(w.code,money(w.balance))).join(''):kv('Payment destination',S.me.payment_method||'Not set')+kv('Payout cadence','5th and 20th')+btn('Edit payment preference','nav:profile','ghost'))}${card('Financial records',`<div class="module-links">${btn(st?'Transaction ledger':'Earnings history','nav:ledger','ghost','receipt')}${btn('Payout history','nav:payouts','ghost','bank')}${st?btn('Invoices & billing','nav:payments','ghost','receipt')+btn('Business expenses','nav:expenses','ghost','orders'):''}</div>`)}</div>${st?`<div class="section-gap">${card('Accounting accounts',table(['Account','Debit / credit balance'],f.accounts.map(a=>[E(a.label),money(a.balance)])))}</div>`:''}`}

function performancePage(){const p=S.data.performance,levels=[['New Writer',0,'Onboarding and starter assignments'],['Verified Writer',5,'More suitable opportunities'],['Skilled Writer',20,'Priority consideration and specialist work'],['Senior Writer',50,'Complex work and mentorship'],['Elite Writer',100,'Priority for suitable high-value assignments']];return header('Performance & writer level','Your work history, optional customer feedback and progression.')+`<div class="grid grid-3 mb">${metric('Current level',levelName(S.me.level),''+(p.paused?'Automatic promotion paused':'Automatic promotion enabled')+'','award','gold')}${metric('Completed orders',p.completed,'Lifetime completed','check','green')}${metric('Customer rating',p.rating===null?'—':p.rating.toFixed(1)+' / 5',p.ratingCount+' optional ratings','star','purple')}</div><div class="grid grid-2">${card('Performance summary',performanceBody(p)+callout(p.recommendationNote+' Suggested level: '+levelName(p.recommendation)+'.'))}${card('Progression guide',levels.map(([l,n,b],i)=>`<div class="list-item"><div class="metric-icon ${i===S.me.level?'gold':'light'}">${icon('award')}</div><div><strong>${E(l)} ${i===S.me.level?'· Current':''}</strong><p>${n} completed orders minimum · ${E(b)}</p></div></div>`).join(''),'', 'Quality and on-time delivery also count')}</div><div class="section-gap">${card('Customer feedback',p.reviews.length?p.reviews.map(r=>`<div class="list-item"><div class="metric-icon gold">${icon('star')}</div><div><strong>${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</strong><p>${E(r.body||'No written feedback')}</p><p class="tiny muted">${E(date(r.created))}</p></div></div>`).join(''):empty('No customer ratings yet','Customers can choose whether to leave feedback.','star'))}</div>`}
function ticketsPage(ts){return header('Help & support','Get assistance from SkillMatch or manage the support queue.',staff()&&role()!=='support'?'':btn('New ticket','new-ticket','primary','plus'))+card('Support tickets',ts.length?ts.map(t=>`<div class="review-card"><div class="row between wrap"><div><div class="table-ref">${E(t.ref)} · ${E(t.category)}</div><h3 class="mt">${E(t.subject)}</h3></div>${pill(t.status,t.status==='Resolved'||t.status==='Closed'?'green':'blue')}</div><p class="body">${E(t.body)}</p><p class="tiny muted">${E(date(t.created))} · ${E(t.priority)} priority${staff()?' · '+E(t.code):''}</p>${t.replies.map(r=>`<div class="list-item"><div class="avatar">${r.role==='customer'?'C':r.role==='writer'?'W':'S'}</div><div><strong>${E(caps(r.role))} ${r.internal?'· Internal note':''}</strong><p style="white-space:pre-wrap">${E(r.body)}</p></div></div>`).join('')}<div class="row wrap mt">${t.restricted?'':btn('Reply','ticket-reply:'+t.id,'ghost','chat')}</div></div>`).join(''):empty('No support tickets','Open a ticket for help with your account.','headset'))}
function penaltiesPage(ps){return header('Fines & appeals','Evidence-based review of policy incidents and financial adjustments.',staff()&&can('operations','finance','compliance')?btn('Propose penalty','new-penalty','primary','plus'):'')+callout('No penalty is issued automatically. Every adjustment needs evidence, approval, an appeal route and legal review before production use.','warn')+`<div class="section-gap">${card('Penalty records',ps.length?ps.map(p=>`<div class="review-card"><div class="row between"><strong>${E(p.code)} · ${money(p.amount)}</strong>${pill(p.status)}</div><p class="body">${E(p.reason)}</p><p class="small muted">Evidence: ${E(p.evidence)}</p>${p.appeal?`<p class="mt">Appeal: ${E(p.appeal)}</p>`:''}<div class="row wrap mt">${staff()&&can('finance','compliance')?`${p.status==='Proposed'?btn('Approve','fine-approve:'+p.id,'danger'):''}${['Proposed','Approved','Appealed'].includes(p.status)?btn('Dismiss / reverse','fine-dismiss:'+p.id,'ghost'):''}`:role()==='writer'&&['Proposed','Approved'].includes(p.status)?btn('Submit appeal','fine-appeal:'+p.id,'ghost'):''}</div></div>`).join(''):empty('No penalties recorded','Incidents and decisions will appear here.','shield'))}</div>`}
function profilePage(){const u=S.me;return header('My account','Manage private account information and your preferences.')+`<div class="grid grid-main"><section class="card"><form id="profile-form"><div class="row mb"><div class="avatar dark" style="width:54px;height:54px">${E(u.role[0].toUpperCase())}</div><div><h2>${E(u.code)}</h2><p class="muted small">${E(caps(u.role))} · ${u.verified?'Verified':'Pending verification'}</p></div></div>${field('Private full name',input('name',u.name,'text','required'))}${field('Email address',input('email',u.email,'email','disabled'))}${field('Contact number (private)',input('phone',u.phone||''))}${field('Biography',textarea('bio',u.bio||''))}${role()==='writer'?`${field('Preferred payment method (demo label)',input('payment_method',u.payment_method||''),'Do not enter real account details in this pilot.')}${field('Subject specialities',input('topics',S.data.trust?.topics||''),'Separate subjects with commas.')}${field('Maximum concurrent assignments',input('capacity',u.capacity,'number','min="1" max="20" required'))}${check('available','Available for new assignments',u.available)}<div class="field mt"><label>Skills and specialisations</label><div class="field-checks">${S.services.map(s=>`<label class="checkline"><input type="checkbox" name="skills" value="${E(s)}" ${u.skills.includes(s)?'checked':''}>${E(s)}</label>`).join('')}</div></div>`:''}<div class="form-actions"><button type="submit" class="btn primary">Save changes</button></div></form></section><aside>${card('Account protection',callout('Your personal name, email and telephone number are not shown to other customers or writers.')+kv('Account reference',u.code)+kv('Account status',u.active?'Active':'Suspended')+kv('Service currency','Kenyan shillings'))+card('Login security',kv('Current login email',u.email)+callout('Only you can change your login using your current password. Changing it signs out all your sessions.')+btn('Change email or password','change-login','primary','lock'))}</aside></div>`}
function settingsPage(){const s=S.settings;return header('System settings','Manage provisional pricing and review fixed operating rules.')+`<div class="grid grid-2"><section class="card"><h2 class="mb">Pricing configuration</h2><form id="settings-form">${field('Base fee (KSh)',input('baseFee',s.baseFee/100,'number','min="0" step="0.01" required'))}${field('Unit fee (KSh)',input('unitFee',s.unitFee/100,'number','min="0.01" step="0.01" required'))}${field('Writer compensation (%)',input('writerPercent',s.writerPercent,'number','readonly'))}${callout('Pilot formula: base fee plus the maximum of word units (300 words), pages or item quantity. These are editable illustrative pricing assumptions.','warn')}<div class="form-actions"><button class="btn primary" type="submit">Save pricing</button></div></form></section>${card('Operating rules',kv('Currency','KES only')+kv('Approval period','20 days')+kv('Payout schedule','5th & 20th')+kv('Payout cut-off','09:00 EAT (pilot)')+kv('Message moderation','Local AI screening and Support review')+kv('Files','Automatic screening · final Support approval')+kv('AI services',S.settings.aiConfigured?'Test connector enabled':'Not connected')+kv('External payments','Not connected')+btn('Check review expiries','maintenance','ghost','clock'))}</div><div class="grid grid-2 section-gap">${card('Staff management',`<p class="small muted">Create role-scoped local staff accounts for operations, support, QA, finance, HR, marketing and compliance.</p><div class="mt">${btn('Create staff account','staff-create','primary','plus')}</div>`)}${card('Design system',`<div class="grid grid-4">${[['Navy','#021B48'],['Royal','#005CF0'],['Blue','#008FFF'],['Sky','#50ACFF'],['Pale','#E2EFFF'],['White','#FFFFFF'],['Grey','#F5F8FE'],['Slate','#536785'],['Charcoal','#081C41'],['Green','#009F67'],['Mint','#CDF9E7'],['Teal','#00BEAA'],['Purple','#8041EA'],['Gold','#FFD128'],['Amber','#FFA600'],['Coral','#DC243E']].map(([n,c])=>`<div><div style="height:34px;border:1px solid #dde5f0;border-radius:7px;background:${c}"></div><div class="tiny mt">${n}</div><span class="tiny muted">${c}</span></div>`).join('')}</div>`,'','Approved colour family')}</div>`}
function paymentsPage(){return header(staff()?'Invoices & billing':'Payments & receipts','Review the value and payment status of all your requests.')+card('Order payment records',table(['Reference','Service','Amount','Payment',''],S.data.orders.filter(o=>!o.personal).map(o=>[E(o.ref),E(o.title),money(o.total),pill(o.status==='Cancelled'?'Cancelled':o.paid?'Confirmed (demo)':'Unpaid',o.paid?'green':'amber'),`<div class="row">${btn('Record','receipt:'+o.id,'ghost','receipt')}<a class="btn ghost" href="/api/invoices/${E(o.id)}" target="_blank" rel="noopener">Invoice</a></div>`]))) }
function reportsPage(){let d=S.data;return header('Reports & analytics','Track marketplace activity and financial performance from local records.',btn('Export orders','csv:orders','ghost','download'))+`<div class="grid grid-2">${card('Order activity',trend(d.orders),'','Last seven days')}${card('Status distribution',donut(Object.entries(d.counts).map(([k,n])=>[orderLabel(k),n]),'Orders'))}${card('Order value trends',trend(d.orders,'money'),'','Grouped by order creation date; not cash-flow timing')}${card('Operational measures',kv('Total orders',d.orders.length)+kv('Completed',d.counts.Completed||0)+kv('Finding a Writer',d.counts['Awaiting assignment']||0)+kv('Revision',d.counts.Revision||0)+kv('Writer accounts',d.metrics.writers)+kv('Customer accounts',d.metrics.customers))}</div>`}
function fileListPage(){return header('Order conversations','Open an assigned order’s private conversation, or contact SkillMatch Support.')+card('Your conversations',table(['Reference','Order','Status',''],S.data.orders.filter(o=>o.writer).map(o=>[E(o.ref),E(o.title),orderPill(o),`<div class="row wrap">${btn('Open conversation','chat-order:'+o.id,'ghost','chat')}${btn('Support','support-order:'+o.id,'ghost','headset')}</div>`])))}
let CACHE={};
async function nav(page,opts={}){if(page==='taken')page='available';if(page==='files')page='orders';if(!routeAllowed(page))page='dashboard';if(page==='create'&&S.page!=='create')S.attachments=[];S.page=page;if(page!=='detail')S.order=null;try{if(!S.data)await refresh();let body='';if(page==='dashboard'){body=dashboard();if(role()==='admin'){const p=await api('partners');body=`<button class="partner8" data-act="nav:partners">${partnerMsg(p)}   ·   Partnership Centre →${p.log.some(x=>!x.approved&&x.who!==p.me)?' · '+p.log.filter(x=>!x.approved&&x.who!==p.me).length+' awaiting your approval':''}</button>`+body}}
else if(page==='jobs'){await refresh();CACHE.saved=await api('jobs');CACHE.writers=await api('writers');body=jobs8()}
else if(page==='partners')body=partners8(CACHE.partners=await api('partners'))
else if(page==='monitor'){await refresh();body=monitor8()}
else if(page==='invoices')body=invoice8(CACHE.invoices=await api('invoices'))
else if(page==='available')body=availablePanel();
else if(page==='brief'){
 const id=opts.id;
 if(!id)throw Error('Select an available order.');
 S.requested=id;const item=await api('opportunity/'+encodeURIComponent(id));
 if(S.page!=='brief'||S.requested!==id)return;
 S.order=item.id;S.offer=item;body=briefPage(item);
}
else if(page==='cases')body=casesPage(CACHE.cases=await api('cases'));
else if(page==='refunds')body=refundsPage(CACHE.refunds=await api('refunds'));
else if(orderRoute(page))body=ordersPage();else if(page==='create'){S.writerList=await api('writers');body=createPage()}else if(page==='detail'){S.order=opts.id||S.order;if(!S.order)throw Error('Select an order.');S.tab=opts.tab||S.tab;S.detail=await api('orders/'+S.order);if((!staff()||role()==='support'||S.detail.order.personal)&&['chat','support'].includes(S.tab)&&!document.hidden){await api('orders/'+S.order+'/read',{channel:S.tab==='support'?'support':'order'});S.detail=await api('orders/'+S.order)}body=S.detail.order.personal?private8():strip8(S.detail.order)+detailPage()}else if(['moderation','message-review','file-review','qa','revision-requests'].includes(page)){CACHE.mod=await api('moderation');body=moderationPage(CACHE.mod,page)}else if(page==='writers'){S.writerList=await api('writers');body=writersPage()}else if(['users','customers','writer-accounts','staff-accounts'].includes(page)){CACHE.users=await api('users');body=usersPage(CACHE.users)}else if(['finance','ledger','payouts','expenses'].includes(page)){CACHE.finance=await api('finance');body=(role()==='admin'&&page==='finance'?allocation():'')+financePage(CACHE.finance)}else if(page==='performance')body=trustPage()+performancePage();else if(page==='tickets'){CACHE.tickets=await api('tickets');body=ticketsPage(CACHE.tickets)}else if(page==='penalties'){CACHE.penalties=await api('penalties');body=penaltiesPage(CACHE.penalties)}else if(page==='profile')body=profilePage();else if(page==='settings')body=settingsPage();else if(page==='payments')body=paymentsPage();else if(page==='reports')body=reportsPage();else if(page==='audit'){let a=await api('audit');body=header('Audit log','Review recorded actions, actors and timestamps.')+card('Recent activity',table(['Date','Actor','Action','Entity','Detail'],a.map(x=>[E(date(x.created)+' '+time(x.created)),E(x.code||'System'),E(x.action),E(x.entity.slice(0,18)),`<span style="white-space:normal;max-width:300px;display:block">${E(x.detail)}</span>`])))}else if(page==='notifications')body=header('Notifications','Your recent account and order updates.',btn('Mark all as read','mark-read','ghost','check'))+card('Activity feed',notices(S.data.notifications));else if(page==='messages')body=fileListPage();else body=empty('Page not available');shell(body);setRoute(page,opts);if(page==='create'&&S.createPref){S.createPref=''}if(page==='detail'){let log=$('#chat-log');if(log)log.scrollTop=log.scrollHeight}if(!opts.keep)window.scrollTo(0,0)}catch(e){toast(e.message,true);if(S.me){S.page='dashboard';shell(dashboard())}}}
async function redraw(){const page=S.page,oid=S.order,tab=S.tab;await refresh();await nav(page,{id:oid,tab,keep:true})}
async function mutate(path,data,msg='Saved successfully.'){await api(path,data);closeModal();toast(msg);await redraw()}
function reasonModal(title,help,handler){showModal(title,field('Reason',textarea('reason','','required maxlength="2000"'),help),async v=>handler(v.reason))}
function exportCSV(name,rows){const text=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));a.download='SkillMatch-'+name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function action(a,el){if(a.startsWith('x8:'))return action8(a.slice(3),el);const [act,...parts]=a.split(':'),v=parts.join(':');switch(act){
 case 'step':return document.querySelectorAll('#create-form section')[+v]?.scrollIntoView({behavior:'smooth'});case 'nav':S.query='';S.status='All';if(v!=='create')await refresh();return nav(v);
 case 'order':S.tab='overview';return nav('detail',{id:v,tab:'overview'});
 case 'chat-order':return nav('detail',{id:v,tab:'chat'});
 case 'support-order':return nav('detail',{id:v,tab:'support'});
 case 'files-order':return nav('detail',{id:v,tab:'files'});
 case 'tab':return nav('detail',{id:S.order,tab:v});
 case 'remove-attachment':S.attachments.splice(Number(v),1);return renderAttachments();
 case 'dispute':return reasonModal('Raise a dispute','Explain the issue. Support will investigate. New earnings release is paused while the dispute is open.',reason=>mutate('orders/'+v+'/dispute',{reason},'Dispute opened.'));
 case 'resolve-dispute':return reasonModal('Resolve dispute','Record the outcome. The order returns to its previous state; this does not automatically reverse any past payout.',reason=>mutate('orders/'+v+'/dispute-resolve',{reason},'Dispute resolved.'));
 case 'service':S.createPref=v;return nav('create');
 case 'prefer':S.preferredWriter=v;await nav('create');$('select[name=preferred]').value=v;return;
 case 'toggle-register':S.reg=!S.reg;S.authMode='';S.authMessage='';return loginScreen();
 case 'toggle-password':{const el=$('#auth-password'),button=$('.auth-password-toggle');if(!el||!button)return;const visible=el.type==='password';el.type=visible?'text':'password';button.setAttribute('aria-pressed',String(visible));button.setAttribute('aria-label',visible?'Hide password':'Show password');button.querySelector('span').textContent=visible?'Hide':'Show';return}
 case 'forgot-password':{S.authEmail=$('#auth-email')?.value||'';S.reg=false;S.authMode='forgot';S.authMessage='';S.recoveryEnabled=undefined;loginScreen();try{S.recoveryEnabled=(await api('runtime')).passwordRecovery===true}catch{S.recoveryEnabled=false}if(S.authMode==='forgot')loginScreen();return}
 case 'back-login':S.authMode='';S.resetToken='';S.authMessage='';S.reg=false;return loginScreen();
 case 'demo':if(cloudPilot)throw Error('Demo sign-in is disabled in the cloud preview.');history.replaceState(null,'',location.href.split('#')[0]);await api('login',{email:v+'@skillmatch.demo',password:'SkillMatchDemo!2026'});return init();
 case 'logout':await api('logout',{});history.replaceState(null,'',location.href.split('#')[0]);S.attachments=[];S.data=null;S.reg=false;S.order=null;S.query='';S.status='All';return loginScreen();
 case 'mobile-open':$('.sidebar').classList.add('open');$('.mobile-scrim').classList.add('open');return;
 case 'mobile-close':$('.sidebar').classList.remove('open');$('.mobile-scrim').classList.remove('open');return;
 case 'close-modal':return closeModal();
 case 'refresh':case 'refresh-detail':return redraw();
 case 'pay':return showModal('Confirm demo payment',callout('This is a simulated full payment. No real funds will be transferred.')+`<div class="invoice-box mt">${kv('Order',S.detail.order.ref)}${kv('Total payable',money(S.detail.order.total))}${kv('Currency','KES')}</div>`,async()=>mutate('orders/'+v+'/pay',{},'Demo payment confirmed. Order sent to support.'));
 case 'assign':{const writers=await api('writers');const o=S.detail.order;const sorted=writers.filter(w=>w.available).sort((a,b)=>Number(o.applicants?.includes(b.id))-Number(o.applicants?.includes(a.id))||Number(b.skills.includes(o.service))-Number(a.skills.includes(o.service))||a.performance.active-b.performance.active||b.level-a.level);return showModal('Assign a writer',applicationsPanel()+field('Available writer',select('writer',sorted.map(w=>[w.id,(o.applicants?.includes(w.id)?'Applied · ':'')+w.code+' · '+levelName(w.level)+' · '+w.performance.active+'/'+w.capacity+' active · WPTS '+(w.trustScore==null?'new':w.trustScore+'%')+(w.skills.includes(o.service)?' · Skill match':'')]),o.writer?.id||sorted.find(w=>w.code===o.preferred)?.id||sorted[0]?.id||'','required'))+field('Assignment / reassignment reason',textarea('reason','','maxlength="1000"'))+check('reviewed','I have reviewed the scope, files, eligibility, availability and acceptable-use policy.'),async x=>mutate('orders/'+v+'/assign',{...x,reassign:!!o.writer,appliedAt:S.detail.applications?.find(a=>a.writer===x.writer)?.created},'Writer assigned.'))}
 case 'accept':return mutate('orders/'+v+'/accept',{},'Assignment accepted.');
 case 'decline':return reasonModal('Decline assignment','The order will return to the support queue.',reason=>mutate('orders/'+v+'/decline',{reason},'Assignment returned to support.'));
 case 'unstage':return mutate('orders/'+S.order+'/unstage',{id:v},'Removed from submission.');
 case 'submit-file':return showModal(v==='final'?'Submit final work':'Upload order document',`<div class="field"><label>Choose a file (maximum 8 MB)</label><input type="file" name="file" required accept=".txt,.md,.pdf,.docx,.xlsx,.pptx,.csv,.png,.jpg,.jpeg"><small>Use only safe test files. External antivirus is not configured by default.</small></div>${callout(S.detail.order.personal?'Direct private delivery to the other party.':v==='final'?'AOVCE checks your submission and attached work. Support must approve the complete package before delivery.':role()==='writer'?'This supporting file stays private until Support approves the final package.':'Clean text files are shared automatically. Other files go to Support.')}`,async(x,f)=>{const file=f.elements.file.files[0];if(!file||file.size>8*1024*1024)throw Error('Choose a file under 8 MB.');const a=new Uint8Array(await file.arrayBuffer());let text='';for(let i=0;i<a.length;i+=16384)text+=String.fromCharCode(...a.subarray(i,i+16384));await mutate('orders/'+S.order+'/upload',{name:file.name,content:btoa(text),kind:v},S.detail.order.personal?'Delivered directly.':v==='final'?'Final submission received for QA.':'Document received for screening.');S.tab='files';await nav('detail',{id:S.order,tab:'files',keep:true})});
 case 'approve':return showModal('Approve completed work',callout('Approving completes the order and automatically credits the writer’s eligible earnings. This pilot uses simulated money.','good'),()=>mutate('orders/'+v+'/approve',{},'Order completed. Thank you!'));
 case 'revision':return reasonModal('Request revision','Describe which original requirements need correction. Support will review eligibility.',reason=>mutate('orders/'+v+'/revision',{reason},'Revision request sent to support.'));
 case 'revision-yes':return showModal('Accept eligible revision',callout('An approved paid order will reserve the original agreed writer earnings, even if the wallet becomes negative.','warn')+`<div class="mt">${check('eligible','I verified that this revision is within the original scope and is eligible under the agreed policy.')}</div>`,x=>mutate('orders/'+S.order+'/revision-decision',{revision:v,approve:true,eligible:!!x.eligible},'Revision accepted and financial reserve applied if needed.'));
 case 'revision-no':return reasonModal('Reject revision request','Record the reason clearly.',reason=>mutate('orders/'+S.order+'/revision-decision',{revision:v,approve:false,reason},'Revision request rejected.'));
 case 'rate':return showModal('Rate your writer',field('Rating',select('rating',[[5,'★★★★★ Excellent'],[4,'★★★★ Good'],[3,'★★★ Satisfactory'],[2,'★★ Needs improvement'],[1,'★ Poor']],S.detail.review?.rating||5))+field('Optional feedback',textarea('body',S.detail.review?.body||'','maxlength="1000"')),x=>mutate('orders/'+v+'/rate',x,'Thank you for your feedback.'));
 case 'hold':return reasonModal(S.detail.order.hold?'Remove financial hold':'Place financial hold','Provide a documented reason. Release is paused while the hold is active.',reason=>mutate('orders/'+v+'/hold',{hold:!S.detail.order.hold,reason},'Financial hold updated.'));
 case 'cancel':return reasonModal('Cancel order','Unreleased simulated payment will be refunded. This cannot be undone.',reason=>mutate('orders/'+v+'/cancel',{reason},'Order cancelled.'));
 case 'msg-yes':return showModal('Release message',callout('Confirm this message has been checked for contact details and inappropriate content.'),()=>mutate('moderate-message',{id:v,approve:true},'Message delivered.'));
 case 'msg-no':return reasonModal('Reject message','The sender receives a neutral delivery issue notice.',reason=>mutate('moderate-message',{id:v,approve:false,reason},'Message rejected.'));
 case 'file-yes':return showModal('Verify and release document',callout('Inspect the document for private information and unsafe content. Use safe test documents only.','warn')+`<div class="mt">${check('reviewed','I manually verified the file and authorise its release.')}</div>`,x=>mutate('moderate-file',{id:v,approve:true,reviewed:!!x.reviewed},'Document verified and released.'));
 case 'file-no':return reasonModal('Reject document','Explain what needs to be corrected.',reason=>mutate('moderate-file',{id:v,approve:false,reason},'Document rejected.'));
 case 'qa-ai':return showModal('AI-assisted document review',callout('This sends the selected synthetic test brief and document text to the configured AI provider. Do not use real customer or writer information. Human QA remains required.','warn')+check('confirm','I confirm that this order contains only synthetic test data.'),x=>mutate('qa-ai-review',{id:v,confirm:!!x.confirm},'Model review complete. Check the cited evidence.'));
 case 'answer':return showModal('Reply to writer',field('Clarification',textarea('answer','','required maxlength="1000"')),x=>mutate('answer',{id:v,...x},'Clarification sent.'));
 case 'apply':case 'peek':return offer(v);
 case 'withdraw':return showModal('Withdraw application?',callout('Remove your application from the shortlist?'),()=>mutate('withdraw',{id:v},'Application withdrawn.'));
 case 'star':{
  const m=preferences();m.stars=m.stars.includes(v)?m.stars.filter(id=>id!==v):[...m.stars,v];persistMarket();
  return nav(S.page,{keep:true})
 }
 case 'layout':case 'filters':case 'load-search':case 'save-search':case 'reset-market':case 'segment':{
  const m=preferences(),f=m.filters;
  if(act==='segment')f.section=v;
  if(act==='layout')f.view=v;
  if(act==='filters')f.expand=!f.expand;
  if(act==='save-search'){m.saved={...f};toast('Search saved on this device.')}
  if(act==='load-search')m.filters={...m.saved};
  if(act==='reset-market')m.filters={...defaults(),view:f.view};
  persistMarket();return nav('available',{keep:true})
 }
 case 'refund':return reasonModal('Request refund','Before assignment a full refund cancels your order immediately. Otherwise Support reviews the request.',reason=>mutate('refunds',{oid:v,reason},'Refund recorded.'));
 case 'refund-review':{
 const r=CACHE.refunds.find(x=>x.id===v);
 return showModal('Refund · '+r.ref,kv('Stage',orderLabel(r.stage))+kv('Reason',r.reason)+field('Refund amount (KSh)',input('amount',r.total/100,'number','required min="0" step="0.01" max="'+r.total/100+'"'),'Enter zero to decline. Before work starts only full refunds are allowed.')+field('Decision & evidence',textarea('reason','','required')),x=>mutate('refunds',{...x,id:v,amount:Math.round(x.amount*100)}))}
 case 'new-case':return showModal('Record a compliance decision',field('Writer',select('writer',CACHE.cases.writers.map(x=>[x.id,x.code])))+field('Action',select('kind',CACHE.cases.kinds))+field('Days until review ends',input('days',0,'number','min="0" max="365"'),'Zero keeps the restriction until a decision. Termination blocks assignments. Disable sign-in separately after appeal review.')+field('Policy, reason & next steps',textarea('reason','','required'))+field('Evidence shared with writer',textarea('evidence','','required'))+check('verified','I have investigated and verified the evidence.'),x=>mutate('cases',x));
 case 'case-review':return reasonModal(staff()?'Resolve case':'Appeal decision',staff()?'Record findings and lift this restriction.':'Explain why this action should be reconsidered.',reason=>mutate('cases',{id:v,reason}));
 case 'identity':return reasonModal('Restricted Support access','Your reason and account access will be recorded.',async reason=>{const x=await api('identity',{id:v,reason});showModal(x.code,kv('Name',x.name)+kv('Email',x.email)+kv('Phone',x.phone),closeModal)});
 case 'escalate':return reasonModal('Request specialist review','Describe the uncertainty. QA and Support will be notified. Delivery remains blocked.',reason=>mutate('escalate',{id:v,reason}));case 'versions':return nav('detail',{id:v,tab:'qa'});case 'print':{
 const node=document.getElementById('qa-'+v);
 node.classList.add('printing');document.body.classList.add('print-report');window.print();node.classList.remove('printing');document.body.classList.remove('print-report');return}
 case 'qa-yes':return showModal('Approve and deliver the complete submission',reviewForm(reportsByID.get(v)),x=>mutate('qa-decision',{id:v,...x,approve:true},'Final file released.'));
 case 'qa-no':{
 const r=reportsByID.get(v).report;
 return showModal('Request corrections',field('Review the draft before sending',textarea('notes',r.ai?.revisionDraft||r.draft||'','required maxlength="3000"')),x=>mutate('qa-decision',{id:v,approve:false,notes:x.notes},'Corrections requested.'))}

 case 'change-login':return showModal('Change your login',callout('Use your own current password. Check the email carefully; email verification is not yet connected. All sessions will be signed out. Never share your new password with anyone.')+field('Current password',input('currentPassword','','password','required autocomplete="current-password" maxlength="200"'))+field('New login email',input('email',S.me.email,'email','required'))+field('Confirm login email',input('confirmEmail',S.me.email,'email','required'))+field('New password (leave blank to keep current)',input('newPassword','','password','autocomplete="new-password" maxlength="200" minlength="'+(role()==='admin'?16:12)+'"'))+field('Confirm new password',input('confirmPassword','','password','autocomplete="new-password" maxlength="200"')),async x=>{
  if(x.email.toLowerCase().trim()!==x.confirmEmail.toLowerCase().trim()||x.newPassword!==x.confirmPassword)throw Error('Confirmation does not match.')
  await api('change-login',{...x,email:x.email.trim().toLowerCase(),confirmEmail:x.confirmEmail.trim().toLowerCase()});closeModal();S.me=null;S.data=null;S.reg=false;S.authEmail=x.email;S.authMessage='Login changed. Sign in using your updated credentials.';history.replaceState(null,'',location.href.split('#')[0]);return loginScreen()
 })
 case 'account-details':{const u=await api('admin-account',{id:v,action:'details'});return showModal('Account details · '+u.code,accountDetailBody(u),closeModal)}
 case 'account-edit':{const u=await api('admin-account',{id:v,action:'details'});return showModal('Edit account · '+u.code,
  field('Full name',input('name',u.name,'text','required maxlength="100"'))+field('Phone',input('phone',u.phone,'text','maxlength="40"'))+field('Biography',textarea('bio',u.bio,'maxlength="1000"'))+
  (u.role==='writer'?field('Primary services',serviceChecks(S.services,u.skills))+field('Subject specialities',input('topics',u.topics,'text','maxlength="500"')):'')+
  field('Reason',textarea('reason','','required maxlength="500"'))+field('Your administrator password',input('currentPassword','','password','required autocomplete="current-password"')),
  (x,f)=>mutate('admin-account',{...x,id:v,action:'profile',skills:new FormData(f).getAll('skills')},'Account details updated.'))}
 case 'account-operation':{const [kind,uid]=v.split(':');const titles={archive:'Archive account',restore:'Restore account',revoke:'Revoke sessions'};return showModal(titles[kind],callout(kind==='archive'?'This removes the account from active use and revokes sessions. Historical orders and audit records are retained. Resolve active orders and balances first.':kind==='restore'?'Restores the account record to suspended status. Use Manage to reactivate it after review.':'Signs the user out of all sessions and invalidates password reset links.')+field('Reason',textarea('reason','','required maxlength="500"'))+field('Your administrator password',input('currentPassword','','password','required autocomplete="current-password"')),x=>mutate('admin-account',{...x,id:uid,action:kind},'Account action recorded.'))}
 case 'manage-user':{const u=CACHE.users.find(x=>x.id===v);return showModal('Manage '+u.code,kv('Account role',caps(u.role))+check('active','Account active',u.active)+check('verified','Account verified',u.verified)+(u.role==='writer'?check('pausePromotion','Pause automatic promotions. Demoting a writer also pauses promotions.',u.performance.paused)+field('Writer level',select('level',Array.from({length:5},(_,i)=>[i,levelName(i)]),u.level)):'')+(u.role==='writer'?callout(u.performance.recommendationNote+' Suggested level: '+levelName(u.performance.recommendation)+'.'):'')+field('Evidence for suspension or demotion',textarea('evidence'))+field('Reason for change',textarea('reason','','required maxlength="500"')),x=>mutate('user-update',{id:v,active:!!x.active,verified:!!x.verified,level:x.level||0,pausePromotion:!!x.pausePromotion,reason:x.reason,evidence:x.evidence},'Account updated.'))}
 case 'payout-run':return showModal('Run consolidated demo payout',callout('Simulation only. All eligible positive wallet balances are consolidated into one record per writer. The normal schedule is 5th and 20th.','warn'),async()=>{let r=await api('payout-run',{});closeModal();toast(r.count+' payout(s) recorded · '+money(r.total));await redraw()});
 case 'expense':return showModal('Record expense',field('Amount (KSh)',input('amount','','number','required min="0.01" step="0.01"'))+field('Category',input('category','','text','required maxlength="100"'))+field('Description',textarea('note','','required maxlength="400"')),x=>mutate('expense',{...x,amount:Math.round(Number(x.amount)*100)},'Expense recorded.'));
 case 'payout-statement':{const f=CACHE.finance,p=f.payouts.find(x=>x.id===v),items=f.payoutItems.filter(x=>x.payout_id===v);exportCSV('payout-'+p.batch,[['Batch','Writer','Order','Description','Amount KES'],...items.map(j=>[p.batch,p.code||S.me.code,j.order_ref||'Adjustment',j.description,j.wallet_delta/100]),[p.batch,p.code||S.me.code,'NET PAYOUT','Consolidated payment record',p.amount/100]]);return}
 case 'csv':{if(v==='orders'){exportCSV('orders',[['Reference','Title','Service','Status','Deadline','KES'],...S.data.orders.map(o=>[o.ref,o.title,o.service,orderLabel(o.status),o.due,(o.total??o.comp)/100])]);return}const f=CACHE.finance;exportCSV('ledger',[['Date','Reference','Description','Wallet change KES'],...f.entries.map(j=>[j.created,j.order_ref||j.ref,j.description,j.wallet_delta/100])]);return}
 case 'new-ticket':return showModal('Create support ticket',field('Category',select('category',['Orders','Payments','Account','Privacy','Technical','Dispute','Other']))+field('Subject',input('subject','','text','required maxlength="150"'))+field('Description',textarea('body','','required maxlength="3000"'))+field('Priority',select('priority',['Normal','Urgent'])),x=>mutate('tickets',x,'Support ticket created.'));
 case 'ticket-reply':{const t=CACHE.tickets.find(x=>x.id===v);return showModal('Reply to '+t.ref,field('Message',textarea('body','','required maxlength="3000"'))+(staff()?field('Ticket status',select('status',['New','Assigned','In Progress','Waiting for User','Escalated','Resolved','Closed'],t.status))+check('internal','Internal staff note (not visible to user)'):''),x=>mutate('ticket-reply',{id:v,...x},'Reply saved.'))}
 case 'new-penalty':{const w=await api('writers');return showModal('Propose a penalty',callout('This is a proposed, simulated financial adjustment. Do not approve without evidence and policy authorisation.','warn')+field('Writer',select('writer',w.map(x=>[x.id,x.code]),'','required'))+field('Amount (KSh)',input('amount','','number','required min="0.01" step="0.01"'))+field('Reason',textarea('reason','','required maxlength="500"'))+field('Evidence',textarea('evidence','','required maxlength="2000"')),x=>mutate('penalties',{...x,amount:Math.round(Number(x.amount)*100)},'Penalty proposal recorded.'))}
 case 'fine-approve':return showModal('Approve simulated penalty',field('Decision reason',textarea('reason','','required maxlength="500"'))+check('confirm','I have reviewed the evidence and policy and authorise this simulated debit.'),x=>mutate('penalty-decision',{id:v,action:'approve',...x},'Penalty approved.'));
 case 'fine-dismiss':return reasonModal('Dismiss or reverse penalty','Record the decision and explanation.',reason=>mutate('penalty-decision',{id:v,action:'dismiss',reason},'Penalty dismissed / reversed.'));
 case 'fine-appeal':return reasonModal('Appeal penalty','Explain why the decision should be reconsidered.',appeal=>mutate('penalty-decision',{id:v,appeal},'Appeal submitted.'));
 case 'staff-create':return showModal('Create staff account',field('Name',input('name','','text','required'))+field('Email',input('email','','email','required'))+field('Role',select('role',['support','operations','qa','finance','hr','marketing','compliance']))+field('Temporary password',input('password','','password','required minlength="12"')),x=>mutate('staff-create',x,'Staff account created.'));
 case 'maintenance':{const r=await api('maintenance',{});toast(r.completed+' eligible order(s) completed.');return redraw()}
 case 'mark-read':return mutate('notifications-read',{},'Notifications marked as read.');
 case 'receipt':{const o=S.data.orders.find(x=>x.id===v);return showModal('Order payment record',`<div class="invoice-box"><h2>SkillMatch</h2><p class="small muted">Simulated payment record · Not a tax invoice</p>${kv('Order',o.ref)}${kv('Service',o.title)}${kv('Original amount',money(o.total+(o.refunded||0)))}${kv('Refunds',money(o.refunded))}${kv('Net amount',money(o.total))}${kv('Status',o.status==='Cancelled'?'Cancelled':o.paid?'Confirmed (demo)':'Awaiting payment')}${kv('Order date',date(o.created))}</div>`,async()=>{exportCSV('receipt-'+o.ref,[['Order','Service','Amount KES','Paid'],[o.ref,o.title,o.total/100,o.paid?'Demo confirmed':'No']]);closeModal()})}
 default:return;
}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;e.preventDefault();let prev=b.disabled;b.disabled=true;try{await action(b.dataset.act,b)}catch(err){toast(err.message,true)}finally{if(document.contains(b))b.disabled=prev}});
document.addEventListener('submit',async e=>{const f=e.target;if(!f.id)return;e.preventDefault();const submit=f.querySelector('button[type=submit],button:not([type])'),old=submit?.disabled;if(submit)submit.disabled=true;try{let x=vals(f);if(f.id.startsWith('v8'))return await submit8(f,x);if(['apply6','ask6','withdraw6'].includes(f.id))return await submitBrief(f.id,x);if(f.id==='filters4'){return}else if(f.id==='login-form'){history.replaceState(null,'',location.href.split('#')[0]);x.remember=x.remember==='on';if(S.reg&&x.role==='writer'){x.skills=new FormData(f).getAll('skills');if(!x.skills.length)throw Error('Select at least one primary service.')}await api(S.reg?'register':'login',x);S.authMode='';S.authMessage='';S.authEmail='';await init()}else if(f.id==='forgot-form'){S.authEmail=x.email;const r=await api('forgot-password',{email:x.email});S.authMessage=r.message;loginScreen()}else if(f.id==='reset-form'){if(x.password!==x.confirm)throw Error('Passwords do not match.');await api('reset-password',{token:S.resetToken,password:x.password});S.resetToken='';S.authMode='';S.reg=false;S.authMessage='Password updated. Please sign in with your new password.';loginScreen()}else if(f.id==='modal-form'){if(S.modal)await S.modal(x,f)}else if(f.id==='global-search'){S.query=x.q;S.status='All';
 if(role()==='writer'&&(S.page==='available'||S.page==='dashboard'&&S.query&&!filterOrders().length)){
 preferences().filters={...defaults(),term:S.query};await nav('available')
 }else await nav('orders')}else if(f.id==='create-form'){const fd=new FormData(f);x.detectors=fd.getAll('detectors');x.due=x.due+':00+03:00';if(!x.agree)throw Error('Confirm the acceptable-use policy.');if(x.detectors.length>5)throw Error('Choose a maximum of five AI detectors.');const attachments=[...S.attachments],q=await api('quote',x);showModal('Review your order',`<div class="invoice-box"><h3>${E(x.title)}</h3>${kv('Service',x.service)}${kv('Subject',x.subject==='Other'?x.customSubject:x.subject)}${kv('Words',x.words||0)}${kv('Pages',q.pages)}${kv('Deadline',date(x.due)+' '+time(x.due)+' EAT')}${kv('Total',money(q.total))}${kv('Supporting files',attachments.length)}<div class="mt">${attachments.map(file=>`<p class="small">${E(file.name)} · ${displaySize(file.size)}</p>`).join('')}</div>${kv('AI detector preferences',x.detectors.length?x.detectors.join(', '):'None')}</div><div class="mt">${callout('Files are saved with the request. Full simulated payment is required before support review and assignment.')}</div>`,async()=>{const payload={...x,attachments:await Promise.all(attachments.map(encodeAttachment))};const r=await api('orders',payload);S.attachments=[];closeModal();await refresh();toast('Order and '+r.attachments+' attachment(s) saved. Complete payment to continue.');await nav('detail',{id:r.id,tab:'overview'})})}else if(f.id==='message-form'){await api('orders/'+S.order+'/message',x);await nav('detail',{id:S.order,tab:S.tab,keep:true})}else if(f.id==='profile-form'){x.skills=new FormData(f).getAll('skills');if(role()!=='writer'){x.available=true;x.capacity=S.me.capacity;x.payment_method=S.me.payment_method||''}await api('profile',x);S.me=(await api('me')).user;toast('Profile updated.');await redraw()}else if(f.id==='settings-form'){await api('settings',{baseFee:Math.round(Number(x.baseFee)*100),unitFee:Math.round(Number(x.unitFee)*100),writerPercent:Number(x.writerPercent)});S.settings=(await api('me')).settings;toast('Pricing updated.');await redraw()}}catch(err){const box=['login-form','forgot-form','reset-form'].includes(f.id)&&$('#auth-error');if(box){box.textContent=err.message;box.hidden=false}else toast(err.message,true)}finally{if(submit&&document.contains(submit))submit.disabled=old}});
let quoteTimer;document.addEventListener('input',e=>{const t=e.target;if(t.id==='order-search'){S.query=t.value;const os=filterOrders();$('#order-table').innerHTML=os.length?ordersTable(os):empty('No matching orders','Try a different title or reference.');if($('#order-count'))$('#order-count').textContent=os.length+' records'}if(t.id==='detector-search'){let visible=0;for(const el of document.querySelectorAll('.detector-option')){el.hidden=!el.dataset.detector.includes(t.value.toLowerCase().trim());if(!el.hidden)visible++}$('#detector-no-results').hidden=visible!==0}if(t.closest('#create-form')&&['words','pages','quantity'].includes(t.name)){syncLength(t);clearTimeout(quoteTimer);quoteTimer=setTimeout(async()=>{try{const q=await api('quote',vals($('#create-form')));if($('#estimate'))$('#estimate').textContent=money(q.total)}catch{}},250)}});
document.addEventListener('change',e=>{const t=e.target;if(t.name==='role'&&$('#writer-fields'))$('#writer-fields').hidden=t.value!=='writer';if(t.id==='initial-files'){addAttachments(t.files);t.value=''}if(t.name==='detectors'&&t.closest('#create-form')){if(document.querySelectorAll('#create-form [name=detectors]:checked').length>5){t.checked=false;toast('Choose up to five AI detectors.',true)}updateDetectors()}});
for(const event of ['dragenter','dragover','dragleave','drop'])document.addEventListener(event,e=>{const zone=e.target.closest('#upload-zone');if(!zone)return;e.preventDefault();if(event==='dragenter'||event==='dragover')zone.classList.add('dragging');else zone.classList.remove('dragging');if(event==='drop')addAttachments(e.dataTransfer.files)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
setInterval(()=>{if(S.me)api('heartbeat',{}).catch(()=>{})},30000);
// Refresh only when a listing changes, keeping filters and dialogs intact.
setInterval(async()=>{
 if(!S.me||role()!=='writer'||!['dashboard','available','performance','brief'].includes(S.page)||S.modal||document.hidden)return;
 const page=S.page,uid=S.me.id,prior=S.offer;
 try{
 const d=await api('dashboard');
 if(page==='brief'){
  if(S.me?.id!==uid||S.page!==page||prior!==S.offer||!prior||S.modal)return;
  const item=d.available.find(x=>x.id===prior.id);
  S.data=d;S.me.level=d.level;
  if(!item){toast('This order is no longer available.');return nav('available')}
  if(item.auto!==prior.auto||item.applied!==prior.applied||item.fingerprint!==prior.fingerprint){
   const message=$('#apply6 textarea')?.value,question=$('#ask6 textarea')?.value;
   await nav('brief',{id:item.id,keep:true});
   if(message&&$('#apply6 textarea'))$('#apply6 textarea').value=message;
   if(question&&$('#ask6 textarea'))$('#ask6 textarea').value=question;
   toast('Order updated. Review the assignment terms before applying.');
  }
  return;
 }
 if(S.me?.id===uid&&S.page===page&&!S.modal&&!document.activeElement?.closest('#filters4,#global-search')&&(S.me.level!==d.level||d.trust.remaining!==S.data.trust.remaining||JSON.stringify(d.available)!==JSON.stringify(S.data.available)||Math.floor(Date.parse(d.date)/60000)!==Math.floor(Date.parse(S.data.date)/60000))){
 S.data=d;S.me.level=d.level;await nav(page,{keep:true})
 }
 }catch{}
},8000);
// Refresh order presence and messages unobtrusively while the conversation is open.
setInterval(async()=>{if(S.me&&S.page==='detail'&&!$('#v8message textarea:focus')&&!$('#v8message textarea')?.value&&['chat','support'].includes(S.tab)&&!S.modal&&!document.querySelector('#message-form textarea:focus')&&!$('#message-form textarea')?.value){try{await nav('detail',{id:S.order,tab:S.tab,keep:true})}catch{}}},20000);

const pageCount=n=>(n/100).toLocaleString('en-US',{maximumFractionDigits:2})+(n===100?' page':' pages')
const sum8=(a,f)=>a.reduce((n,x)=>n+f(x),0)
const box8=(...s)=>'<div class="panels8">'+s.join('')+'</div>'
const cells8=rows=>'<div class="stats8">'+rows.map(([a,b,c,owner])=>{
 const content=`<small>${E(a)}</small><b>${E(b)}</b><small>${E(c)}</small>`
 return owner?`<button type="button" class="partner-stat8" data-act="x8:register:${E(owner)}" aria-controls="reg8" aria-label="View ${E(owner==='Both'?'both partners’':owner+'’s')} orders — ${E(b)}">${content}<span class="partner-stat-link8">View orders ${icon('arrow','sm')}</span></button>`:`<div>${content}</div>`
}).join('')+'</div>'
const row8=(...a)=>'<div class="row wrap gap8">'+a.join('')+'</div>'
const form8=(id,body,label)=>`<form id="v8${id}">${body}<button type="submit" class="btn primary">${label}</button></form>`
const req8=(n,v='',type='text',extra='')=>input(n,v,type,'required '+extra)
const num8=(n,v='')=>req8(n,v,'number','step=".01" min=".01"')
const day8=t=>new Date(Date.parse(t)+10800000).toISOString().slice(0,10)
const wrap8=x=>'<div class="workspace8">'+x+'</div>'
const bar8=(x,y)=>`<div class="balance8"><i style="width:${x+y?100*x/(x+y):50}%"></i></div>`
const clock8=due=>`<b class="${tone8(due)}" data-clock="${due}">${countdown(due)}</b>`
function tone8(due){const h=(Date.parse(due)-Date.now())/3600000;return h<=.5?'alarm8':h<=2?'red8':h<=6?'amber8':h<=12?'green8':'blue8'}
const wt8=o=>['Assigned','Awaiting assignment','In progress','Revision'].includes(o.status)
function strip8(o){
 if(!o)return ''
 const s=o.schedule
 return row8(marks(o),wt8(o)?clock8(o.due):'',s?'Writer · '+date(o.due)+' '+time(o.due)+' EAT   /   Delivery · '+date(s.deadline)+' '+time(s.deadline)+' EAT   /   Extensions · '+s.used+' min':'',o.extend&&role()==='writer'?btn('Request extension','x8:extend','ghost'):'')
}
function partnerMsg(p){
 const n=p.me==='Joe'?p.gap:-p.gap
 return E(p.me)+', '+(n?'you are '+(n>0?'ahead':'behind')+' by '+pageCount(Math.abs(n))+'.':'your contributions are balanced.')
}
const pcPages=(v='')=>req8('pages',v,'text','aria-label="Pages" inputmode="decimal" pattern="[0-9]{1,7}([.][0-9]{1,2})?" title="Enter pages such as 10 or 4.5" autocomplete="off"')
function partRow8(ref='',pages=''){
 return '<div class="work8">'+req8('ref',ref,'text','aria-label="Order ID (9 digits)" inputmode="numeric" pattern="[0-9]{9}" title="Enter exactly 9 digits (0–9)" placeholder="9-digit Order ID" autocomplete="off"')+pcPages(pages)+btn('×','x8:drop','ghost')+'</div>'
}
async function mutatePartner8(data,msg='Saved successfully.'){
 const draft=$('#v8work')?rows8():null
 await mutate('partners',data,msg)
 if(draft&&S.page==='partners'&&$('#rows8')){
  $('#rows8').innerHTML=draft.map(r=>partRow8(r.ref,r.pages)).join('')
  recalc8()
 }
}
function pcRequestChange8(x){
 const pages=pageCount(x.before)+' → '+pageCount(x.values.pages)
 const status=x.beforeStatus?x.beforeStatus+' → '+x.values.status:x.values.status
 return pages+' · '+status
}
function pcRequest(x,p){
 const change=E(pcRequestChange8(x))
 return [E(x.ref),x.who,E(x.kind),change,E(x.note)+(x.attachment?btn('Evidence','x8:proof:'+x.id,'ghost'):''),x.approved?(x.approved==='Yes'?'Approved':'Declined')+' by '+(x.who==='Joe'?'Elijah':'Joe')+' · '+date(x.decided):x.who===p.me?'Awaiting partner':row8(x.values.review||p.list.find(r=>r.ref===x.ref)?.who!==x.who?'':btn('Approve','x8:yes:'+x.id),btn('Decline','x8:no:'+x.id,'ghost'))]
}
function pendingApproval8(p){
 const pending=p.log.filter(x=>!x.approved),incoming=pending.filter(x=>x.who!==p.me),outgoing=pending.length-incoming.length
 const plural=n=>n===1?'request':'requests'
 return (incoming.length?'<div class="approval-alert8" role="alert">'+icon('alert','big')+'<div><strong>Action required: '+incoming.length+' '+plural(incoming.length)+' awaiting your approval</strong><p>Review '+incoming.length+' '+plural(incoming.length)+' from '+E(incoming[0].who)+' below. Your decision is needed before the page balance changes.</p></div></div>':'')+
 (outgoing?'<div class="approval-wait8" role="status">'+icon('clock')+'<div><strong>'+outgoing+' '+plural(outgoing)+' awaiting your partner</strong><p>These changes will take effect only after approval.</p></div></div>':'')+
 (pending.length?card('Pending approval',table(['Order ID','From','Request','Current → proposed','Reason','Decision'],pending.map(x=>pcRequest(x,p)))):'')
}
function partners8(p){
 CACHE.partnerPending=p
 const a=sum8(p.list,r=>r.joe),b=sum8(p.list,r=>r.elijah)
 const pa=sum8(p.list,r=>r.who==='Joe'&&r.status==='Active'?r.pages:0),pb=sum8(p.list,r=>r.who==='Elijah'&&r.status==='Active'?r.pages:0)
 const pct=n=>(a+b?(100*n/(a+b)).toFixed(2):'0')+'% of work'
 const info=(name,n)=>[name,pageCount(n),pct(n),name]
 return wrap8(header('Partnership Centre','Joe & Elijah   /   Continuous page balance',row8(btn('Refresh','refresh','ghost'),btn('Excel','x8:excel'),btn('CSV','x8:export','ghost'),btn('Print / PDF','x8:print','ghost')))+
 '<div id="partner-approvals8" class="partner-approvals8">'+pendingApproval8(p)+'</div>'+
 `<div class="banner8"><small>COMPLETED PAGES   /   ALL TIME</small><h2>${partnerMsg(p)}</h2>${bar8(a,b)}<div class="row between"><b>Joe · ${pct(a)}</b><b>Elijah · ${pct(b)}</b></div></div>`+
 cells8([info('Joe',a),info('Elijah',b),['Combined',pageCount(a+b),'Personal work only','Both'],['Projected gap',pageCount(Math.abs(p.gap+pa-pb)),p.gap+pa-pb===0?'Balanced':(p.gap+pa-pb>0?'Elijah':'Joe')+' should take the next job']])+
 box8(card('Record work · '+p.me,form8('work',`<div class="work8"><b>Order ID (9 digits)</b><b>Pages</b></div><div id="rows8">${partRow8()}</div><div class="row between gap8">${btn('+ Add row','x8:row','ghost')}<strong id="sum8">0 pages</strong></div>`,'Save all orders'),btn('Paste records','x8:paste','ghost')),
 card('Work comparison',kv('Joe · completed pages',pageCount(a))+kv('Elijah · completed pages',pageCount(b))+kv('Difference',pageCount(Math.abs(p.gap)))+kv('Total orders recorded',p.list.length),'','Only completed pages count. The projected gap includes active orders.'))+
 (p.list.some(x=>x.review)?callout('The balance excludes these older entries. The person who logged each one can request a corrected total for their own completed pages. '+p.list.filter(x=>x.review).map(x=>E(x.ref)).join(', ')+'.','warn'):'')+
 card('Work register',form8('filter',row8(field('Find order',input('q')),field('Order owner',select('partner',['Both','Joe','Elijah'])),field('Show',select('show',['All','Urgent','Technical','Review','Active','Completed','Outsourced','Refund','Dispute','Cancelled'])),field('From',input('from','','date')),field('To',input('to','','date'))),'Filter')+'<div id="reg8" class="partner-register8" tabindex="-1" aria-label="Partner work registers">'+register8(p.list)+'</div>')+
 card('Contribution analysis',table(['Partner','Work in progress','Urgent*','Technical*','Unclassified','Average / order'],['joe','elijah'].map((key,i)=>{const rows=p.list.filter(x=>x[key]);return [caps(key),pageCount(i?pb:pa),rows.filter(x=>x.urgent).length,rows.filter(x=>x.technical).length,rows.filter(x=>x.urgent===undefined).length,pageCount(rows.length?Math.round(sum8(rows,x=>x[key])/rows.length):0)]}))+'<p>* From matching My Jobs IDs only. Order ID and pages alone cannot identify urgency or complexity.</p>')+
 '<details><summary>Weekly and monthly contributions</summary>'+box8(card('Weekly work',periods8(p,'Week')),card('Monthly work',periods8(p,'Month')))+'</details>'+
 card('Change history',table(['Requested','Order ID','From','Request','Previous → proposed','Reason','Decision'],p.log.filter(x=>x.approved).reverse().map(x=>[date(x.created)+' '+time(x.created),...pcRequest(x,p)]))))
}
function register8(rows,owner='Both'){
 const me=CACHE.partners.me
 // Ownership is independent of completed-page credit: even cancelled, active
 // and legacy review orders stay in the register of the partner who logged them.
 const owners=owner==='Both'?[me,me==='Joe'?'Elijah':'Joe']:[owner]
 const groups=owners.map(name=>({name,rows:rows.filter(x=>x.who===name)}))
 CACHE.filtered=groups.flatMap(g=>g.rows)
 return groups.map(({name,rows:orders})=>{
  const own=name===me,key=name.toLowerCase()
  const count=orders.length,recorded=sum8(orders,x=>x.pages),completed=sum8(orders,x=>x[key])
  const actions=x=>x.pending?pill('Pending approval','amber'):own?row8(x.status==='Completed'?btn('Add pages','x8:addpages:'+x.ref):'',btn('Correct total','x8:correct:'+x.ref,'ghost'),btn('Status','x8:change:'+x.ref,'ghost')):pill('View only','blue')
  return '<section class="partner-register-group8" data-owner="'+E(name)+'" aria-label="'+E(name+' orders')+'">'+
   '<div class="partner-register-head8"><div><h3>'+E(name+'’s orders')+'</h3><span class="partner-register-owner8">'+(own?'Your orders':'Partner’s orders')+'</span></div>'+
   '<div class="partner-register-totals8"><div><small>Orders shown</small><strong>'+count+'</strong></div><div><small>Recorded pages</small><strong>'+E(pageCount(recorded))+'</strong></div><div><small>Completed pages</small><strong>'+E(pageCount(completed))+'</strong></div></div></div>'+
   (count?table(['Order ID','Date · EAT','Pages','Status','Actions'],orders.map(x=>[E(x.ref),date(x.created)+' '+time(x.created),x.pages/100,pill(x.status,'blue'),actions(x)])):empty('No matching orders','No orders for '+name+' match the current filter.'))+
   '</section>'
 }).join('')
}
const state9=x=>x.status==='Manual'?(x.history.at(-1)?.state||'Awaiting confirmation'):x.status
const issue9=x=>['Not received','Amount differs'].includes(state9(x))
function invoice8(d){
 const admin=staff(),b=d.bills,pending=d.writers.flatMap(w=>w.pending.map(x=>({...x,code:w.code})))
 const total=a=>money(sum8(a,x=>x.amount))
 const ready=b.filter(x=>x.status==='Ready')
 const action=b.filter(x=>admin?issue9(x):['Awaiting confirmation','Please check again'].includes(state9(x)))
 const tools=row8(btn('Refresh','refresh','ghost'),btn('Print / PDF','x8:print','ghost'),btn('Excel','x8:billxl'),btn('CSV','x8:billcsv','ghost'),admin?btn(d.automatic?'Marketplace simulation on':'Marketplace simulation off','x8:Schedule','ghost')+btn('Add bonus','x8:Bonus','ghost'):'')
 const history=rows=>table(['Invoice','Writer','Cutoff','Amount','Status','Reference',''],rows.map(x=>[x.id,d.writers.find(w=>w.id===x.writer)?.code,x.period.slice(0,10),money(x.amount),pill(state9(x)==="Awaiting confirmation"?"Paid · awaiting confirmation":state9(x),issue9(x)?'red':state9(x)==='Received'?'green':'blue'),E(x.reference||'—'),btn('View','x8:bill:'+x.id,'ghost')]))
 return wrap8(header(admin?'Writer invoices':'My invoices','Invoices close on the 5th and 20th at 6 PM EAT. Only approved work contributes to earnings.',tools)+
 cells8([['Current approved balance',money(sum8(pending,x=>x.cents)),'Before invoice closing'],['Next cutoff',d.cycle,'East Africa time'],['Ready',total(ready),ready.length+' invoices'],[admin?'Reported issues':'Confirm receipt',action.length,'Open the invoice to respond']])+
 (action.length?card(admin?'Review reported payments':'Did you receive these payments?',history(action)):'')+
 card('Current statement · Approved work and adjustments',table(['Writer','Cutoff','Order','Description','Date','Amount'],pending.map(x=>[x.code,x.period,E(x.ref),E(x.kind.replaceAll('_',' ')),date(x.created)+' '+time(x.created),money(x.cents)])),btn('Export statement','x8:current','ghost'),'Updated on refresh. Work awaiting approval stays in Orders.')+
 card('Invoice history',history(b))+
 (admin?card('Payment audit',table(['When','Actor','Invoice / reference','Event','Reason'],d.log.map(x=>[date(x.created)+' '+time(x.created),E(x.actor),E(x.bill),E(x.action),E(x.note)]))):''))
}
function single8(x){
 const actions={Ready:['Manual','Processing','Rebuild'],Processing:['Manual','Failed','Unknown'],Unknown:['Manual','Failed'],Failed:['Ready','Rebuild']}
 const admin=staff(),state=state9(x)
 const confirm=x.status==='Manual'&&['Awaiting confirmation','Please check again'].includes(state)
 const controls=admin?row8(...(actions[x.status]||[]).map(a=>btn(({Manual:'Mark as paid',Processing:'Reserve for payment',Unknown:'Result unknown',Ready:'Return to queue',Rebuild:'Release unpaid reservation'})[a]||a,'x8:'+a+':'+x.id,a==='Manual'?'primary':'ghost')),!x.personal&&x.status==='Ready'?btn('Simulate marketplace payout','x8:Simulated:'+x.id,'ghost'):'',issue9(x)?btn('Send reconciliation update','x8:Please check again:'+x.id):''):
 confirm?row8(btn('Confirm received','x8:Received:'+x.id),btn('Not received','x8:Not received:'+x.id,'ghost'),btn('Amount differs','x8:Amount differs:'+x.id,'ghost')):''
 return wrap8(header(admin?'Writer invoice':'My invoice',x.id,row8(btn('Back','nav:invoices','ghost'),btn('Print / PDF','x8:print'),btn('Excel','x8:billxl:'+x.id),btn('CSV','x8:billcsv:'+x.id,'ghost')))+
 card(state==='Voided'?'Voided reservation':state==='Received'?'Confirmed receipt':x.paid?'Payment record':'Approved earnings',cells8([['Writer',CACHE.invoices.writers.find(w=>w.id===x.writer)?.code,x.method||'—'],['Cutoff',x.period.slice(0,10),date(x.created)],['Invoice total',money(x.amount),state],['Reference',x.reference||'—',x.paid?date(x.paid)+' '+time(x.paid):'Awaiting payment']])+
 table(['Order','Cycle','Entry','Pages','Effective date','Amount'],x.items.map(r=>[E(r.ref),r.period,E(r.kind.replaceAll('_',' '))+'<br><small>'+E(r.description)+'</small>',r.pages||'—',date(r.created),money(r.cents)]))+kv('Total',money(x.amount))+
 (admin&&x.status==='Processing'?callout('Reserved by '+E(CACHE.invoices.log.find(h=>h.bill===x.id&&h.action==='Processing')?.actor||'Admin')+'. Check with the person who reserved this invoice before taking further action.','warn'):'')+
 (issue9(x)?callout(admin?'Check the original transfer before replying. This invoice remains locked.':'Your report is recorded. You will be notified when the team replies.','warn'):'')+controls)+
 (x.history.length?card('Receipt history',table(['Time','By','Status','Message'],x.history.map(y=>[date(y.created)+' '+time(y.created),E(admin?y.actor:y.actor==='Writer'?'You':'Admin'),E(y.state),E(y.detail)]))):''))
}

function jobs8(){
 const list=S.data.orders.filter(o=>o.personal),f=CACHE.jobsFilter||'All'
 const os=list.filter(o=>f==='All'||o.status===f||f==='Applications'&&o.applicants?.length||f==='Archived'&&o.job.externalStatus==='Archived')
 return wrap8(header('My Jobs','Private assignments · Direct delivery · No customer commission',row8(btn('Bulk entry','x8:bulk','ghost'),btn('Quick paste','x8:quick','ghost'),btn('Post a job','x8:new','primary','plus')))+
 cells8([['Open',list.filter(x=>!x.writer&&x.status!=='Cancelled').length,'Taking applications'],['In progress',money(sum8(list.filter(wt8),o=>o.writer?o.comp:0)),'Committed'],['Submitted',money(sum8(list.filter(x=>x.status==='Delivered'),x=>x.comp)),'Awaiting approval'],['Completed',money(sum8(list.filter(x=>x.status==='Completed'),x=>x.comp)),'Approved earnings']])+
 card('Assignments',row8(...['All','Applications','Awaiting assignment','Assigned','In progress','Revision','Delivered','Completed','Cancelled','Archived'].map(x=>btn(x==='Delivered'?'Submitted':orderLabel(x),'x8:filter:'+x,x===f?'primary':'ghost')))+
 table(['External ID','Job','Writer','Status','Writer deadline','Fee','External',''],os.map(o=>[E(o.job.ext),btn(o.title,'order:'+o.id,'textlink')+marks(o),E(o.writer?.code||o.applicants.length+' applied'),orderPill(o),wt8(o)?clock8(o.due):date(o.due),money(o.comp),E(o.job.externalStatus),btn('Duplicate','x8:copy:'+o.id,'ghost')])) )+
 '<details id="cal8"><summary>Assignment calendar · EAT</summary>'+calendar8()+'</details>'+
 card('Drafts, templates & private writer notes',table(['Saved as','Name',''],CACHE.saved.map(x=>[x.kind,E(x.data.title),row8(x.kind==='Writer note'?E(x.data.note):btn('Load','x8:load:'+x.id,'ghost'),btn('Remove','x8:remove:'+x.id,'ghost'))])),btn('Add writer note','x8:note','ghost')))
}
function editor8(x={}){
 const t=(n,label,def='',required=true)=>field(label,input(n,x[n]??def,'text',required?'required':'')),pick=(n,label,options)=>field(label,select(n,options,x[n]))
 const writers=CACHE.writers.map(w=>[w.id,w.code+' · '+levelName(w.level)+' · '+w.performance.active+' active · '+(w.trustScore??'New')+'%'])
 const set=(...a)=>'<div class="inputs8">'+a.join('')+'</div>'
 const list=(n,label)=>field(label,select(n,writers,'','multiple size="3"'),'Optional · Ctrl + click to select several')
 return wrap8(header('Post a job','Private workspace   /   Assignment details   /   East Africa time',btn('My Jobs','nav:jobs','ghost'))+
 `<form id="v8job"><div class="layout8"><section>`+
 card('01   Assignment details',set(t('ext','External order ID'),t('source','Source · private','WriterBay'),field('Subject',req8('subject',x.subject,'text','list="subjects8"')+'<datalist id="subjects8">'+Object.values(disciplines).flat().map(v=>'<option>'+E(v)+'</option>').join('')+'</datalist>'),field('Amount of work · pages',num8('pages',x.pages||1)),field('Words',req8('words',x.words||300,'number','min="1"')),pick('spacing','Spacing',['Double','Single','1.5','Other']),t('paperType','Type of paper','Essay'),pick('service','Type of work',S.services),pick('style','Paper format',citationStyles),pick('experience','Academic level',['Undergraduate','High school','College','Masters','PhD','Professional']),t('sources','Sources needed','As provided'),t('language','Preferred language style','US English'),t('format','Deliverable','DOCX'))+t('title','Topic')+field('Paper details',textarea('scope',x.scope,'required rows="5"'))+field('Extra requirements · software, slides, figures, sources',textarea('requirements',x.requirements)))+
 card('02   Files',field('Brief, rubric, templates and readings',input('files','','file','multiple'))+field('Private files · partners only',input('private','','file','multiple'))+'<div id="uploads8"></div>','','8 MB per file · 16 MB combined · Saved drafts exclude files')+
 card('03   Distribution',set(pick('writer','Assign directly',[['','Open applications'],...writers]),pick('second','Second writer · optional',[['','Single writer'],...writers]),field('First writer share %',req8('split',x.split||50,'number','min="1" max="99"')),field('Second writer section',textarea('secondScope',x.secondScope)),pick('level','Minimum level',[0,1,2,3,4].map(i=>[i,levelName(i)])),check('auto','Allow eligible Auto take',x.auto!==false),list('invites','Invite only'),list('exclude','Exclude writers'))+'<p id="match8"></p>'+field('Private admin notes',textarea('notes',x.notes)))+
 `</section><aside>`+card('Deadline & rate',field('External deadline · EAT',req8('due',x.due||new Date(Date.now()+27*3600000).toISOString().slice(0,16),'datetime-local'))+field('Writer allocation %',req8('percent',x.percent||85,'number','min="1" max="100"'))+field('Manual writer deadline · optional',input('manual',x.manual||'','datetime-local'))+check('disable','Disable extensions',!!x.disable)+pick('mode','Price per',['Page','Word','Slide','Question','Calculation','Fixed'])+field('Units for other pricing',num8('units',x.units||1))+field('Writer rate · KSh',num8('rate',x.rate||250))+field('Private external value · KSh',input('income',x.income,'number','min="0" step=".01"')))+
 card('Job summary','<div id="summary8"></div>'+row8(btn('Save draft','x8:Draft','ghost'),btn('Template','x8:Template','ghost'))+'<button class="btn primary" type="submit">Review & publish →</button>')+'</aside></div></form>')
}
function calc8(f){
 if(!f)return
 const x=vals(f),end=Date.parse(x.due+':00+03:00'),ms=end-Date.now(),due=x.manual?Date.parse(x.manual+':00+03:00'):Date.now()+ms*x.percent/100
 const total=Math.round(x.rate*100*(x.mode==='Page'?x.pages:x.mode==='Word'?x.words:x.mode==='Fixed'?1:x.units))
 $('#summary8').innerHTML=Number.isFinite(due)?(ms<=7200000?pill('Urgent','red'):pill('Normal','blue'))+kv('Writer due',date(due)+' '+time(due))+kv('Reserve',Math.floor((end-due)/60000)+' min')+kv('Extension ceiling',Math.max(0,x.disable||ms<36000000?0:Math.min(Math.ceil(ms/86400000)*60,Math.floor((end-due)/60000)))+' min')+kv('Writer fee',money(total))+(x.income?kv('Estimated profit',money(Math.round(x.income*100)-total)):''):'Select a deadline'
 $('#match8').textContent='Skill matches · '+(CACHE.writers.filter(w=>w.available&&w.skills.includes(x.service)&&w.level>=+x.level&&w.performance.active<w.capacity).sort((a,b)=>b.trustScore-a.trustScore).map(w=>w.code).join(', ')||'No available matches')
}
function private8(){
 const {order:o,messages,files,history}=S.detail,admin=staff(),j=o.job
 const controls=[]
 if(admin){
  if(wt8(o)&&!o.released)controls.push(btn(o.writer?'Reassign':'Assign','assign:'+o.id))
  if(o.status==='Delivered')controls.push(btn('Approve & credit','x8:approve'))
  if(['Completed','Delivered'].includes(o.status))controls.push(btn('Request revision','x8:revision','ghost'))
  if(o.status==='Completed')controls.push(btn('Rate writer','rate:'+o.id,'ghost'))
  if(!o.released&&o.status!=='Cancelled')controls.push(btn('Cancel job','x8:cancel','ghost'))
  controls.push(btn('Update tracking','x8:track','ghost'))
 }else if(o.status==='Assigned')controls.push(btn('Accept','accept:'+o.id),btn('Decline','decline:'+o.id,'ghost'))
 else if(['In progress','Revision'].includes(o.status))controls.push(btn('Submit final work','submit-file:final'))
 const tabs=row8(...[['overview','Details'],['chat','Messages'],['files','Files ('+files.length+')'],['history','Activity']].map(([k,t])=>btn(t,'tab:'+k,S.tab===k?'primary':'ghost')))
 const body=S.tab==='chat'?card('Direct messages',o.writer?'<div id="chat-log">'+messages.map(m=>`<div class="bubble8"><b>${m.role==='admin'?'Admin':'Writer'} · ${time(m.created)}</b><p>${E(m.body)}</p>${m.read_at||m.read?'✓✓':'✓'}</div>`).join('')+'</div>'+form8('message',textarea('body','','required rows="3"'),'Send'):'Opens after assignment.',btn('Refresh','refresh-detail','ghost')):
 S.tab==='files'?card('Files',table(['Document','Type','Sent',''],files.map(x=>[E(x.name),E(x.kind),date(x.created)+' '+time(x.created),`<a href="/api/files/${x.id}" download>Download</a>`])),(admin&&!['Completed','Cancelled'].includes(o.status)||!admin&&['In progress','Revision'].includes(o.status))?btn('Attach file','submit-file:attachment'):'',files.length?'Use Download all for a ZIP archive.':'')+ (files.length?btn('Download all','x8:allfiles','ghost'):''):
 S.tab==='history'?card('Activity',history.map(h=>kv(date(h.created)+' '+time(h.created),h.action+(h.detail?' · '+h.detail:''))).join('')):
 box8(card('Assignment',kv('Amount of work',o.pages+' pages · '+o.words+' words')+kv('Subject',o.subject)+kv('Type of paper',o.details.paperType)+kv('Type of work',o.service)+kv('Paper format',o.style)+kv('Spacing',o.details.spacing)+kv('Academic level',o.details.experience)+kv('Sources',o.details.sources)+kv('Language',o.language)+kv('Deliverable',o.format)),
 card('Paper details','<p class="notes8">'+E(o.scope)+'</p><p>'+E(o.details.requirements)+'</p>'+kv('Agreed fee',money(o.comp))+kv('Writer deadline',date(o.due)+' '+time(o.due))+(j?kv('External ID',j.ext)+kv('External status',j.externalStatus)+kv('Private notes',j.notes):'')+S.detail.revisions.map(r=>kv('Revision',r.reason)).join('')))+(admin?applicationsPanel():'')
 return wrap8(header(o.title,o.ref+' · '+money(o.comp)+' · Direct delivery',btn('Back',admin?'nav:jobs':'nav:orders','ghost'))+row8(orderPill(o),...controls)+strip8(o)+tabs+body)
}


function rows8(){
 const fd=new FormData($('#v8work'))
 return fd.getAll('ref').map((ref,i)=>({ref,pages:fd.getAll('pages')[i]}))
}
// Use the same exact fixed-point parsing rule as the server.
function pcHundredths8(value){
 const m=/^([0-9]{1,7})(?:\.([0-9]{1,2}))?$/.exec(String(value).trim())
 if(!m)return null
 const n=Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'))
 return n>0?n:null
}
function recalc8(){
 const a=rows8(),invalid=a.some(x=>x.pages.trim()&&pcHundredths8(x.pages)===null)
 $('#sum8').textContent=invalid?'Check page values':pageCount(sum8(a,x=>pcHundredths8(x.pages)||0))
}
function validatePartnerRows8(rows){
 if(!rows.length||rows.length>500)throw Error('Enter 1–500 rows.')
 const seen=new Set()
 for(const [i,row] of rows.entries()){
  if(!/^[0-9]{9}$/.test(row.ref))throw Error('Row '+(i+1)+': Order ID must contain exactly 9 digits.')
  if(pcHundredths8(row.pages)===null)throw Error('Row '+(i+1)+': Enter positive pages with up to two decimal places.')
  if(seen.has(row.ref))throw Error('Duplicate order ID '+row.ref+' in this batch.')
  seen.add(row.ref)
 }
 return rows
}
function parsePartnerRows8(text){
 const rows=[]
 for(const [i,line] of String(text).split(/\r?\n/).entries()){
  const l=line.trim()
  if(!l||/^\s*(total|ahead|behind)\b/i.test(l)||/^order id\s*[,\t ]+pages$/i.test(l))continue
  const m=l.match(/^Order(?: ID)?[\s_]+([0-9]{9})\s*[:;–—-]?\s*([0-9]+(?:\.[0-9]+)?)\s*pages?\s*$/i)||l.match(/^([0-9]{9})[,\t ]+([0-9]+(?:\.[0-9]+)?)$/)
  if(!m)throw Error('Line '+(i+1)+': use a 9-digit Order ID followed by pages. No rows imported.')
  rows.push({ref:m[1],pages:m[2]})
 }
 if(!rows.length)throw Error('No order rows recognised.')
 return validatePartnerRows8(rows)
}
document.addEventListener('input',e=>{
 const t=e.target,f=t.form
 if(f?.id==='v8work')recalc8()
 if(f?.id==='modal-form'&&t.name==='pages'&&$('#pcTotal')){
  const out=$('#pcTotal')
  const n=pcHundredths8(t.value)
  out.textContent=t.validity.valid&&n!==null?'Proposed total · '+pageCount(Number(out.dataset.base)+n):''
 }
 if(f?.id==='v8job'){
  if(['pages','words'].includes(t.name))syncLength(t)
  if(t.name==='due'&&f.elements.mode.value==='Page')f.elements.rate.value=urgent(t.value+':00+03:00')?300:250
  calc8(f)
 }
 if(f?.id==='create-form'&&t.name==='due')$('#hint8').textContent=urgent(t.value+':00+03:00')?'Urgent · Priority review · No extensions':'Normal turnaround'
})
function edit8(x){
 shell(editor8(x));calc8($('#v8job'));window.scrollTo(0,0)
}
function jobData8(){
 const f=$('#v8job'),fd=new FormData(f)
 return {...vals(f),files:undefined,private:undefined,invites:fd.getAll('invites'),exclude:fd.getAll('exclude'),auto:fd.has('auto'),disable:fd.has('disable')}
}
async function submit8(f,x){
 if(f.id==='v8work'){const r=validatePartnerRows8(rows8());const saved=await api('partners',{rows:r});await redraw();toast('Saved '+saved.recorded.length+' '+(saved.recorded.length===1?'order':'orders')+' · '+pageCount(sum8(saved.recorded,x=>x.pages)));$('#rows8 input')?.focus();return}
 if(f.id==='v8filter'){
  const list=CACHE.partners.list.filter(r=>(x.show==='All'||(x.show==='Urgent'?r.urgent:x.show==='Technical'?r.technical:(r.status||'Completed')===x.show))&&r.ref.includes(x.q.trim().toUpperCase())&&(x.partner==='Both'||r.who===x.partner)&&(!x.from||day8(r.created)>=x.from)&&(!x.to||day8(r.created)<=x.to))
  $('#reg8').innerHTML=register8(list,x.partner);return
 }
 if(f.id==='v8message')return mutate('orders/'+S.order+'/message',{body:x.body},'Sent')
 if(f.id==='v8job'){
  const data=jobData8()
  const files=['files','private'].flatMap(k=>[...f.elements[k].files].map((file,i)=>({file,private:k==='private',name:(x['must'+k+i]?'Required - ':'')+(x['category'+k+i]||'Brief')+' - '+(x['rename'+k+i]||file.name)})))
  if(files.some(x=>x.file.size>8388608)||sum8(files,x=>x.file.size)>16777216)throw Error('8 MB per file, 16 MB combined.')
  data.attachments=await Promise.all(files.map(async y=>({...await encodeAttachment(y.file),name:y.name,private:y.private})))
  data.due+=':00+03:00';if(data.manual)data.manual+=':00+03:00'
  return showModal('Review job',kv('Topic',x.title)+kv('ID',x.ext)+kv('Files',files.length)+(x.second?kv('Writer split',x.split+'% / '+(100-x.split)+'%'):'')+$('#summary8').innerHTML,async()=>{
   const r=await api('jobs',{jobs:[data]});closeModal();await refresh();return nav('detail',{id:r.ids[0],tab:'overview'})
  })
 }
}
async function action8(v,e){
 const [k,key]=v.split(':'),o=S.detail?.order,ep='orders/'+S.order+'/'
 const note=field('Reason',textarea('note','','required'))
 if(k==='allfiles'){
  const parts=[]
  for(const f of S.detail.files){const r=await fetch('/api/files/'+f.id);if(!r.ok)throw Error('File unavailable.');parts.push([parts.length+1+'-'+f.name.replace(/[^a-zA-Z0-9_. -]/g,'_'),new Uint8Array(await r.arrayBuffer())])}
  return download8(o.ref+'.zip',archive8(parts))
 }
 if(k==='proof'){const f=await api('partners',{proofId:key});return download8(f.name,new Blob([Uint8Array.from(atob(f.data),c=>c.charCodeAt(0))]))}
 if(k==='month'){const d=new Date((CACHE.month8||day8(new Date().toISOString()).slice(0,7))+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+Number(key));CACHE.month8=d.toISOString().slice(0,7);shell(jobs8());$('#cal8').open=true;return}
 if(k==='register'){
  if(S.page!=='partners'||!['Joe','Elijah','Both'].includes(key))return
  const form=$('#v8filter'),register=$('#reg8')
  if(!form||!register)return
  const filters={q:'',partner:key,show:'All',from:'',to:''}
  for(const [name,value] of Object.entries(filters))form.elements.namedItem(name).value=value
  await submit8(form,filters)
  register.focus({preventScroll:true})
  register.scrollIntoView({block:'start'})
  return
 }
 if(k==='print')return window.print()
 if(k==='extend')return showModal('Request extension',field('Minutes · up to '+o.extend,req8('minutes',o.extend,'number','min="1" max="'+o.extend+'"'))+field('Reason',textarea('reason','','required')),x=>mutate(ep+'extend',x,'Deadline extended'))
 if(k==='row'){$('#rows8').insertAdjacentHTML('beforeend',partRow8());return}
 if(k==='drop'){if(rows8().length>1)e.closest('.work8').remove();recalc8();return}
 if(k==='paste')return showModal('Paste WhatsApp or spreadsheet rows',field('Order ID and pages · one order per line',textarea('text','','required rows="8"')),x=>{
  const rows=parsePartnerRows8(x.text)
  $('#rows8').innerHTML=rows.map(m=>partRow8(m.ref,m.pages)).join('');closeModal();recalc8()
 })
 if(k==='export'||k==='excel')return (k==='excel'?excel8:exportCSV)('partnership',[['ID','Partner','Pages','Joe pages','Elijah pages','Date','Status'],...CACHE.filtered.map(x=>[x.ref,x.who,x.pages/100,x.joe/100,x.elijah/100,x.created,x.status])])
 if(['yes','no'].includes(k)){
  const x=(CACHE.partnerPending||CACHE.partners).log.find(v=>v.id===key&&!v.approved)
  if(!x)throw Error('This request has already been decided. Refresh the register.')
  return showModal(k==='yes'?'Approve request':'Decline request',kv('Order',x.ref)+kv('Requested by',x.who)+kv(x.kind,pcRequestChange8(x))+kv('Reason',x.note),()=>mutatePartner8({decision:k==='yes'?'Yes':'No',id:key}))
 }
 if(['addpages','correct','change'].includes(k)){
  const r=CACHE.partners.list.find(x=>x.ref===key)
  const add=k==='addpages',status=k==='change'
  const title=add?'Add pages':status?'Change status':'Correct total'
  const fields=kv('Order ID',key)+kv('Current total',pageCount(r.pages))+(status?field('Status',select('kind',['Active','Completed','Refund','Cancelled','Dispute','Outsourced'].filter(v=>v!==r.status))):field(add?'Additional pages completed':'Correct total pages',pcPages(add?'':r.pages/100))+'<p id="pcTotal" data-base="'+(add?r.pages:0)+'"></p>')+callout('The current balance stays in place until '+(r.who==='Joe'?'Elijah':'Joe')+' approves.')
  return showModal(title,fields+(add?'':note)+field('Evidence · optional',input('proof','','file')),async x=>mutatePartner8({...x,kind:status?x.kind:add?'Add pages':'Correction',ref:key,before:r.pages,note:add?'Client requested extra pages':x.note,attachment:x.proof?.size?await encodeAttachment(x.proof):undefined},'Sent for partner approval'))
 }
 if(k==='current')return excel8('Current-statement',[['Writer','Order','Approved / adjusted','Entry','Cutoff','KSh'],...CACHE.invoices.writers.flatMap(w=>w.pending.map(x=>[w.code,x.ref,x.created,x.kind,x.period,x.cents/100]))])
 if(k==='Processing')return showModal('Reserve for payment',kv('Invoice',key)+callout('Reserve this invoice before starting a transfer. Your partner will see who is handling it. If the transfer outcome is uncertain, choose Result unknown.')+field('Your password',req8('password','','password')),x=>mutate('invoices',{id:key,action:k,...x},'Reserved for payment'))
 if(k==='Manual'){
  const bill=CACHE.invoices.bills.find(x=>x.id===key)
  return showModal('Mark invoice as paid',callout('Record the completed M-Pesa or bank transfer here. Check the original payment reference before confirming.')+kv('Invoice',key)+kv('Amount due',money(bill.amount))+field('Method',select('method',['M-Pesa','Bank']))+field('Transaction reference',req8('reference'))+field('Re-enter amount paid (KSh)',num8('amount'))+field('Your password',req8('password','','password')),x=>mutate('invoices',{id:key,action:k,...x},'Payment recorded. Writer confirmation requested.'))
 }
 if(['Received','Not received','Amount differs','Please check again'].includes(k)){
  const bill=CACHE.invoices.bills.find(x=>x.id===key)
  return showModal(k==='Received'?'Confirm receipt of '+money(bill.amount):k,kv('Reference',bill.reference)+kv('Method',bill.method)+kv('Invoice amount',money(bill.amount))+(k==='Received'?callout('Confirm only after you have received the full amount.'):field(k==='Please check again'?'Reconciliation update for the writer':k==='Amount differs'?'What amount arrived?':'Additional information (optional)',textarea('note','',k==='Not received'?'':'required'),'Do not include private banking details.')),x=>mutate('invoices',{id:key,response:k,...x},'Response recorded'))
 }

 if(k==='Schedule')return showModal(CACHE.invoices.automatic?'Disable automatic simulation':'Enable automatic simulation',callout('When the pilot is running after 6 PM EAT on the 5th and 20th, new marketplace invoices for that payday will be settled with simulated money. No external transfer occurs.')+field('Your password',req8('password','','password')),x=>mutate('invoices',{action:'Schedule',enabled:!CACHE.invoices.automatic,...x}))
 if(k==='bill')return shell(single8(CACHE.invoices.bills.find(x=>x.id===key)))
 if(k==='billcsv'||k==='billxl')return (k==='billxl'?excel8:exportCSV)('invoices',[['Invoice','Writer','Period','State','Paid','Payment reference','Order','Type','Pages','KSh'],...CACHE.invoices.bills.filter(b=>!key||key===b.id).flatMap(b=>b.items.map(x=>[b.id,CACHE.invoices.writers.find(w=>w.id===b.writer)?.code,b.period,state9(b),b.paid,b.reference,x.ref,x.kind,x.pages,x.cents/100]))])
 if(['Processing','Unknown','Failed','Ready','Bonus','Simulated','Rebuild'].includes(k)){
  const ids=key==='all'?CACHE.invoices.bills.filter(x=>x.status==='Ready').map(x=>x.id):[key]
  return showModal(k==='Bonus'?'Award bonus':'Confirm '+k+' · '+ids.length+' invoice(s)',callout('Pilot only. No money is transferred. Check your reference and payment records first.')+(k==='Bonus'?field('Completed order',select('oid',S.data.orders.filter(o=>o.status==='Completed').map(o=>[o.id,o.ref])))+field('KSh',num8('amount')):'')+(['Manual','Bonus'].includes(k)?field('Unique reference',req8('reference')):'')+(!['Processing','Simulated'].includes(k)?note:'')+field('Your password',req8('password','','password')),x=>mutate('invoices',{action:k,ids,...x}))
 }
 if(k==='new')return edit8({})
 if(k==='filter'){CACHE.jobsFilter=key;return shell(jobs8())}
 if(k==='copy')return edit8({...S.data.orders.find(x=>x.id===key).job,ext:'',due:'',manual:'',writer:'',second:''})
 if(k==='load')return edit8(CACHE.saved.find(x=>x.id===key).data)
 if(k==='remove')return mutate('jobs',{remove:key})
 if(['Draft','Template'].includes(k))return mutate('jobs',{save:k,data:jobData8()})
 if(k==='note')return showModal('Private writer note',field('Writer',select('title',CACHE.writers.map(w=>w.code)))+note,data=>mutate('jobs',{save:'Writer note',data}))
 if(k==='track')return showModal('External progress',field('Status',select('status',['Received','Awaiting writer','Ready for submission','Submitted externally','External revision','Payment received','Archived'],o.job.externalStatus)),x=>mutate(ep+'track',x))
 if(k==='approve')return showModal('Approve writer earnings',kv('Writer credit',money(o.comp)),()=>mutate(ep+'approve',{}))
 if(['revision','cancel'].includes(k))return reasonModal(k==='revision'?'Request revision':'Cancel job','',reason=>mutate(ep+k,{reason}))
 if(k==='quick')return showModal('Quick paste',field('Paste assignment details',textarea('text','','required rows="10"')),x=>{
  const data={}
  const keys={'order id':'ext','subject':'subject','type of paper':'paperType','type of work':'service','paper format':'style','academic level':'experience','sources needed':'sources','preferred language style':'language','topic':'title','paper details':'scope'}
  for(const line of x.text.split('\n')){
   const [label,...v]=line.split(':'),value=v.join(':').trim(),key=keys[label.trim().toLowerCase()]
   if(key)data[key]=value
   if(/amount of work/i.test(label)){data.pages=parseFloat(value);data.words=data.pages*300;data.spacing=/single/i.test(value)?'Single':'Double'}
  }
  closeModal();edit8(data)
 })
 if(k==='example')return excel8('Job-template',[['External ID','Topic','Subject','Pages','Deadline EAT','Instructions']])
 if(k==='bulk')return showModal('Bulk entry',btn('Download template','x8:example','ghost')+field('Select Excel workbook · first sheet',input('book','','file','accept=".xlsx"'))+field('Columns · External ID, Topic, Subject, Pages, EAT deadline (YYYY-MM-DD HH:MM), Instructions',textarea('text','','rows="8"'))+callout('Tab-separated · Writing from scratch · 85% · Standard page rates · Open applications'),async x=>{
  if(x.book?.size)x.text=await sheet8(x.book);if(!x.text.trim())throw Error('Paste rows or choose an Excel workbook.')
  const jobs=x.text.trim().split(/\r?\n/).map(l=>{const [ext,title,subject,pages,due,scope]=l.split('\t');return {ext,title,subject,pages,due:due?.replace(' ','T')+':00+03:00',scope,service:'Writing from scratch',source:'WriterBay'}})
  return showModal('Review bulk jobs',table(['ID','Title','Pages','Due'],jobs.map(j=>[E(j.ext),E(j.title),E(j.pages),E(j.due)])),()=>mutate('jobs',{jobs}))
 })
}
function monitor8(){
 const os=S.data.orders.filter(x=>wt8(x)||x.status==='QA review').sort((a,b)=>a.due.localeCompare(b.due))
 return wrap8(header('Deadline monitor','Live writer countdowns · EAT · Urgency fixed at posting')+cells8([['Urgent',os.filter(x=>x.urgent).length,'Original duration ≤ 2 h'],['Unassigned urgent',os.filter(x=>x.urgent&&!x.writer).length,'Needs a writer'],['Due within 2 h',os.filter(x=>urgent(x.due)).length,'All active orders'],['Overdue',os.filter(x=>x.due<new Date().toISOString()&&wt8(x)).length,'Writer deadline']])+card('Active orders',table(['Order','Stage','Writer','Writer time','Customer / external due','Extended',''],os.map(x=>[E(x.ref)+marks(x),orderPill(x),E(x.writer?.code||'—'),wt8(x)?clock8(x.due):'Submitted',date(x.schedule?.deadline||x.due)+' '+time(x.schedule?.deadline||x.due),(x.schedule?.used||0)+' min',btn('View','order:'+x.id,'ghost')]))))
}



function download8(name,blob){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function archive8(files){
 const parts=[],dir=[],enc=new TextEncoder()
 let pos=0
 for(const [name,v] of files){
  const n=enc.encode(name),data=typeof v==='string'?enc.encode(v):v
  let crc=-1
  for(const byte of data){crc^=byte;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const h=new Uint8Array(30),w=new DataView(h.buffer)
  w.setUint32(0,0x04034b50,true);w.setUint16(4,20,true);w.setUint16(6,2048,true);w.setUint16(12,33,true);w.setUint32(14,crc ^ -1,true)
  w.setUint32(18,data.length,true);w.setUint32(22,data.length,true);w.setUint16(26,n.length,true)
  parts.push(h,n,data)
  const d=new Uint8Array(46),vw=new DataView(d.buffer)
  vw.setUint32(0,0x02014b50,true);vw.setUint16(4,20,true);d.set(h.slice(4),6);vw.setUint32(42,pos,true);dir.push(d,n)
  pos+=30+n.length+data.length
 }
 const h=new DataView(new ArrayBuffer(22))
 h.setUint32(0,0x06054b50,true);h.setUint16(8,files.length,true);h.setUint16(10,files.length,true);h.setUint32(12,sum8(dir,x=>x.length),true);h.setUint32(16,pos,true)
 return new Blob([...parts,...dir,h])
}
function excel8(name,rows){
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
 const links=(type,to)=>`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${to}"/></Relationships>`
 const files=[
 ['[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
 ['_rels/.rels',links('officeDocument','xl/workbook.xml')],
 ['xl/workbook.xml',`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="SkillMatch" sheetId="1" r:id="rId1"/></sheets></workbook>`],
 ['xl/_rels/workbook.xml.rels',links('worksheet','worksheets/sheet1.xml')],
 ['xl/worksheets/sheet1.xml',`<worksheet xmlns="${ns}"><cols><col min="1" max="16" width="24" customWidth="1"/></cols><sheetData>${rows.map(row=>'<row>'+row.map(v=>typeof v==='number'?'<c><v>'+v+'</v></c>':'<c t="inlineStr"><is><t>'+E(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'')+'</t></is></c>').join('')+'</row>').join('')}</sheetData></worksheet>`]]
 download8('SkillMatch-'+name+'.xlsx',archive8(files))
}
async function sheet8(file){
 if(file.size>4e6)throw Error('Choose an XLSX file below 4 MB.')
 const a=new Uint8Array(await file.arrayBuffer()),d=new DataView(a.buffer),u16=i=>d.getUint16(i,true),u32=i=>d.getUint32(i,true),xml={},dec=new TextDecoder()
 let tail=a.length-22
 while(tail>0&&u32(tail)!==0x06054b50)tail--
 for(let i=u32(tail+16);i<tail;){
  if(u32(i)!==0x02014b50)throw Error('Invalid Excel archive.')
  const name=dec.decode(a.slice(i+46,i+46+u16(i+28)))
  if(['xl/sharedStrings.xml','xl/worksheets/sheet1.xml'].includes(name)){
   const off=u32(i+42),start=off+30+u16(off+26)+u16(off+28)
   let stream=new Blob([a.slice(start,start+u32(i+20))]).stream()
   if(u16(i+10)===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
   const reader=stream.getReader(),parts=[]
   let size=0
   while(true){const {value,done}=await reader.read();if(done)break;if((size+=value.length)>8e6){reader.cancel();throw Error('Sheet too large.')}parts.push(value)}
   xml[name]=new DOMParser().parseFromString(await new Blob(parts).text(),'application/xml')
  }
  i+=46+u16(i+28)+u16(i+30)+u16(i+32)
 }
 const ss=Array.from(xml['xl/sharedStrings.xml']?.querySelectorAll('si')||[],x=>x.textContent)
 const rows=Array.from(xml['xl/worksheets/sheet1.xml'].querySelectorAll('row'),r=>{
  const row=[]
  for(const c of r.querySelectorAll('c')){
   const n=c.getAttribute('r')?.charCodeAt(0)-65
   const val=c.textContent.trim()
   row[Number.isInteger(n)?n:row.length]=c.getAttribute('t')==='s'?ss[+val]:val
  }
  if(+row[4]>30000)row[4]=new Date(Math.round((+row[4]-25569)*86400000)).toISOString().slice(0,16)
  return row.join('\t')
 })
 if(/external|order id/i.test(rows[0]))rows.shift()
 return rows.join('\n')
}


document.addEventListener('change',e=>{
 const t=e.target
 if(t.form?.id!=='v8job'||!['files','private'].includes(t.name))return
 const f=t.form
 $('#uploads8').innerHTML=['files','private'].flatMap(k=>[...f.elements[k].files].map((file,i)=>`<div class="inputs8">${field(k==='private'?'Private filename':'Shared filename',req8('rename'+k+i,file.name))}${field('File purpose',select('category'+k+i,['Brief','Rubric','Readings','Dataset','Template','Sample','Other']))}${check('must'+k+i,'Required reading')}</div>`)).join('')
})
setInterval(async()=>{
 if(!S.me||document.hidden||S.modal||S.page!=='partners')return
 try{
  const me=S.me.id,original=CACHE.partners,p=await api('partners')
  if(S.me?.id!==me||S.page!=='partners'||S.modal||CACHE.partners!==original)return
  const approvals=$('#partner-approvals8')
  if(approvals&&JSON.stringify(p.log.filter(x=>!x.approved))!==JSON.stringify((CACHE.partnerPending||original).log.filter(x=>!x.approved)))approvals.innerHTML=pendingApproval8(p)
  CACHE.partnerPending=p
  const alert=$('.banner8 h2')
  if(alert)alert.textContent=partnerMsg(p)
  if(JSON.stringify(p)!==JSON.stringify(CACHE.partners)&&!$('.partner-refresh8')){
   $('.banner8')?.insertAdjacentHTML('afterend','<div class="partner-refresh8">New entries available. Save any edits before refreshing. '+btn('Refresh register','refresh','ghost')+'</div>')
  }
 }catch{}
},5000)


function periods8(p,kind){
 const groups=new Map()
 for(const r of p.list){
  const t=new Date(day8(r.created)+'T00:00:00Z')
  t.setUTCDate(t.getUTCDate()-(t.getUTCDay()+6)%7)
  const key=kind==='Week'?t.toISOString().slice(0,10):day8(r.created).slice(0,7)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(r)
 }
 return table([kind+' starting','Joe','Elijah','Difference'],Array.from(groups,([key,list])=>{
  const a=sum8(list,x=>x.joe),b=sum8(list,x=>x.elijah)
  return [key,pageCount(a),pageCount(b),(a===b?'Balanced':(a>b?'Joe +':'Elijah +')+pageCount(Math.abs(a-b)))]
 }))
}
function calendar8(){
 const m=CACHE.month8||day8(new Date().toISOString()).slice(0,7),first=new Date(m+'-01T00:00:00Z'),count=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate()
 const orders=S.data.orders.filter(o=>o.personal&&o.status!=='Cancelled')
 const cells=Array.from({length:count},(_,i)=>{
  const day=m+'-'+String(i+1).padStart(2,'0')
  return `<div><b>${i+1}</b>${orders.filter(o=>day8(o.schedule.deadline)===day).map(o=>btn(time(o.schedule.deadline)+' '+o.job.ext,'order:'+o.id,'textlink')).join('')}</div>`
 })
 return card('External deadlines · '+m,`<div class="cal8"><b>Mon</b><b>Tue</b><b>Wed</b><b>Thu</b><b>Fri</b><b>Sat</b><b>Sun</b>${'<span></span>'.repeat((first.getUTCDay()+6)%7)}${cells.join('')}</div>`,row8(btn('‹','x8:month:-1','ghost'),btn('›','x8:month:1','ghost')))
}

init();
