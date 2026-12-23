import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {randomInt} from 'node:crypto';
import vm from 'node:vm';
test('render each portal and all primary navigation links against a fresh server',async()=>{
 const port=randomInt(31000,35000),base='http://127.0.0.1:'+port;
 const data=mkdtempSync(join(tmpdir(),'sm-render-'));
 const proc=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),SKILLMATCH_DATA:data},stdio:'inherit'});
 const read=f=>readFileSync('public/'+f,'utf8'),screens={};
 try{
  for(let i=0;i<80;i++){try{await fetch(base);break}catch{await new Promise(r=>setTimeout(r,80))}}
  for(const role of ['admin','writer','customer','support']){
   let cookie='',app={},modal={querySelector:()=>null};
   const submit={},form={querySelectorAll:()=>[],querySelector:q=>q==='[type=submit]'?submit:{remove(){}},closest:()=>({})};
   const ctx=vm.createContext({console,localStorage:{getItem(){return null},setItem(){}},fetch:async(url,opts)=>{
    const r=await fetch(base+url,{...opts,headers:{...opts.headers,Cookie:cookie}});
    if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return r
   },document:{querySelector:q=>q==='#app'?app:q==='#modal-root'?modal:q==='#modal-form'?form:null,addEventListener(){}},window:{addEventListener(){},scrollTo(){}},history:{pushState(){},replaceState(){}},location:{href:base,hash:''},setInterval(){},clearInterval(){}});
   const run=x=>vm.runInContext(x,ctx);
   run(read('app.js').trim().slice(0,-7));
   run('toast=(s,err)=>{if(err)throw Error(s)}');
   await run("action('demo:"+role+"')");
   assert.ok(run('S.me'),role);
   if(role==='admin'){
    await run("api('partners',{rows:[{ref:'100000410',pages:'4.5'},{ref:'100000412',pages:'2'}]})")
   }
   let pages=run('navConfig().flatMap(g=>g[1].map(i=>i[0]))');
   for(const page of pages){
    await run("nav('"+page+"')");
    assert.equal(run('S.page'),page);assert.ok(app.innerHTML.includes('sidebar'));
    screens[role+'-'+page]=app.innerHTML;
    if(page==='jobs'){run("shell(editor8({title:'Review a finance report',ext:'EX-312',subject:'Finance',pages:9,words:2700}))");screens['admin-editor']=app.innerHTML;assert.match(app.innerHTML,/Paper details/)}
    if(page==='invoices'&&role==='admin'){run("shell(single8(CACHE.invoices.bills[0]))");screens['admin-invoice']=app.innerHTML}
    if(page==='invoices'&&role==='writer'){
     run("shell(single8({...CACHE.invoices.bills[0],status:'Manual',method:'M-Pesa',reference:'EXAMPLE-123',paid:new Date().toISOString(),history:[{actor:'Admin',state:'Awaiting confirmation',created:new Date().toISOString(),detail:''}]}))")
     screens['writer-confirm']=app.innerHTML
     assert.match(app.innerHTML,/Amount differs/);assert.doesNotMatch(app.innerHTML,/Mark as paid|No money is transferred/)
    }
    if(page==='partners'){
     assert.match(app.innerHTML,/ahead by 6[.]5 pages/)
     assert.doesNotMatch(app.innerHTML,/USD|Order value|name="amount"|Amount \(/)
     assert.match(app.innerHTML,/name="pages" type="text"/)
     assert.match(app.innerHTML,/pattern="\[0-9\]\{9\}"/)
     assert.equal(run("pcHundredths8('10')"),1000)
     assert.equal(run("pcHundredths8('10.5')"),1050)
     assert.equal(run("parsePartnerRows8('123456789 10.5')[0].pages"),'10.5')
     assert.throws(()=>run("parsePartnerRows8('123456789 10\\n12345678 2')"),/Line 2/)
     assert.doesNotMatch(app.innerHTML,/Shared|Check split/)
     assert.match(app.innerHTML,/Add pages/)
     assert.match(app.innerHTML,/Correct total/)
     await run("action('x8:addpages:100000410')")
     assert.match(modal.innerHTML,/Additional pages completed/)
     await run("S.modal({pages:'2'})")
     assert.match(app.innerHTML,/4[.]5 pages → 6[.]5 pages/)
     assert.match(app.innerHTML,/awaiting your partner/)
     const incoming=run("pendingApproval8({...CACHE.partners,me:'Elijah'})")
     assert.match(incoming,/Action required: 1 request awaiting your approval/)
     assert.match(incoming,/Approve/)
     assert.ok(app.innerHTML.indexOf('awaiting your partner')<app.innerHTML.indexOf('COMPLETED PAGES'))
     screens['admin-pending']=app.innerHTML
     run('closeModal()')
     await run("action('x8:correct:100000410')")
     assert.match(modal.innerHTML,/Correct total pages/)
     run('closeModal()')
    }
   }
   for(const tab of ['overview','chat','files','history',...(role==='admin'?['qa']:[])]){
    await run("nav('detail',{id:S.data.orders.find(o=>o.ref==='"+(tab==='qa'?'SM-1051':'SM-1041')+"').id,tab:'"+tab+"'})");
    screens[role+'-'+tab]=app.innerHTML;
   }
   if(role==='customer'){
    assert.match(screens['customer-orders'],/Finding a Writer/);
    assert.match(screens['customer-create'],/Writing from scratch/);
    assert.match(screens['customer-create'],/APA 7th edition/);
    assert.match(screens['customer-create'],/Humanize AI/);
    assert.match(screens['customer-create'],/<select name="subject"/);
    assert.doesNotMatch(screens['customer-create'],/Category \*/);
    assert.equal(run('(()=>{const words={value:301},pages={};words.form={elements:{words,pages}};syncLength(words);return pages.value})()'),2);
    assert.match(screens['customer-create'],/MLA 9th edition/);
    assert.doesNotMatch(screens['customer-orders'],/Awaiting [Aa]ssignment/);
   }
   if(role==='writer'){
    assert.ok(screens['writer-dashboard'].includes('class="instant6"'));assert.ok(!screens['writer-dashboard'].includes('data-act="take:'));
    assert.doesNotMatch(screens['writer-dashboard'],/Auto-Take Orders|Order documents|nav:taken|nav:files/);
    assert.match(screens['writer-dashboard'],/text-anchor="middle"[^>]*>100%<\/text>/);
    for(const max of [0,1,2,3]){
     const rendered=run('(()=>{const saved=S.data;S.data={...saved,available:saved.available.map(o=>({...o,auto:false})),trust:{...saved.trust,max:'+max+',remaining:0,used:'+max+'}};const html=writerHome()+trustPage();S.data=saved;return html})()');
     assert.doesNotMatch(rendered,/Auto-Take|Auto take/);
    }
    await run("nav('available')");
    const fast=run('S.data.available.find(o=>o.auto)'); await run("offer('"+fast.id+"','apply')"); assert.match(app.innerHTML,/instant6/);screens['writer-auto']=app.innerHTML;assert.equal(run('urgent(new Date(14400000).toISOString(),0)'),false);assert.equal(run('urgent(new Date(7200000).toISOString(),0)'),true);
    const item=run('S.data.available.find(o=>!o.auto)');
    await run("offer('"+item.id+"','apply')");
    assert.doesNotMatch(app.innerHTML,/instant6/);
    assert.match(app.innerHTML,/class="rush6"  title/);
    assert.match(app.innerHTML,/name="message"[^>]+required/);
    const snapshot=()=>app.innerHTML;
    assert.equal(run('S.page'),'brief');
    assert.doesNotMatch(app.innerHTML,/modal-overlay|brief-tab:/);
    assert.match(app.innerHTML,/Messages with Support/);
    assert.match(app.innerHTML,/Instruction files/);
    screens['writer-apply']=snapshot();
    await run("submitBrief('apply6',{message:'I can check your survey responses, document missing values and explain the results clearly.'})");
    await run("action('segment:applied')");
    assert.match(app.innerHTML,/Withdraw/);
    screens['writer-applied']=app.innerHTML;
    await run("offer('"+item.id+"','withdraw')");
    screens['writer-withdraw']=snapshot();
    assert.match(screens['writer-withdraw'],/I can check your survey responses/);
    await run("submitBrief('withdraw6',{})");
    assert.equal(run('S.data.available.some(o=>o.applied)'),false);
    await run("action('segment:all')");
    await run("action('layout:cards')");
    await run("action('filters')");
    screens['writer-cards']=app.innerHTML;
    await run("action('star:"+item.id+"')");
    await run("action('segment:saved')");
    assert.ok(app.innerHTML.includes(item.title));
    assert.equal(run('preferences().stars.length'),1);
    await run("offer('"+fast.id+"','apply')");await run("submitBrief('apply6',{message:'I have the necessary experience',read:'on',skills:'on',terms:'on'})");assert.equal(run('S.detail.order.id'),fast.id);assert.equal(run('S.detail.order.status'),'In progress');assert.doesNotMatch(run('writerHome()+trustPage()'),/Auto-Take slots|Auto take|>Auto-Take</);
   }
  }
  assert.match(screens['admin-qa'],/AOVCE/);
  assert.match(screens['admin-qa'],/Weighted Rubric/);
  assert.match(screens['customer-create'],/initial-files/);
  assert.match(screens['customer-chat'],/Writer conversation/);
  if(process.env.SM_PREVIEW){
   const names={"admin-partners":"Partnership","admin-pending":"Page change","writer-invoices":"My invoices","writer-confirm":"Confirm receipt","admin-editor":"Post a job","admin-jobs":"My Jobs","admin-invoices":"Invoices","admin-invoice":"Invoice detail","admin-monitor":"Monitor",'writer-dashboard':'Dashboard','writer-available':'Available orders','writer-cards':'Filters & cards','writer-auto':'Auto-Take application','writer-apply':'Regular application','writer-applied':'My applications','writer-withdraw':'Withdraw','writer-orders':'My orders','writer-performance':'Performance','writer-finance':'Wallet','admin-dashboard':'Admin','customer-dashboard':'Customer','customer-create':'New order','customer-chat':'Conversation','admin-finance':'Finance','admin-qa':'QA report','support-dashboard':'Support'};
   const logo='data:image/svg+xml;base64,'+Buffer.from(read('favicon.svg')).toString('base64');
   const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SkillMatch · Screen preview</title><style>${read('styles.css')}body{padding-top:48px}.sidebar{top:48px}.topbar{position:static}.chooser{position:fixed;inset:0 0 auto;height:48px;background:#fff;display:flex;align-items:center;padding:0 14px;gap:12px;z-index:300;overflow:auto;white-space:nowrap;border-bottom:1px solid #abc}.chooser button{background:#e4eeff;color:#0149af;border:none;border-radius:7px;padding:7px 14px}.chooser .picked{background:#005cf0;color:white}.snapshot{pointer-events:none}.snapshot .modal-overlay{top:48px;pointer-events:auto}.snapshot .modal{max-height:calc(100vh - 76px)}.snapshot .modal input,.snapshot .modal textarea,.snapshot .modal select{pointer-events:none}.snapshot .table-wrap{pointer-events:auto}.snapshot button,.snapshot a{pointer-events:none}</style><body><nav class="chooser"><strong>SkillMatch · Preview</strong>${Object.entries(names).map(([k,v])=>'<button data-id="'+k+'">'+v+'</button>').join('')}</nav>${Object.keys(names).map((k,i)=>'<div class="snapshot" id="'+k+'" '+(i?'hidden':'')+'>'+screens[k].replaceAll('/favicon.svg',logo)+'</div>').join('')}<script>const buttons=document.querySelectorAll('.chooser button');buttons.forEach(b=>b.onclick=()=>{buttons.forEach(x=>{document.getElementById(x.dataset.id).hidden=x!==b;x.classList.toggle('picked',x===b)});window.scrollTo(0,0)});buttons[0].click()</script></body></html>`;
   writeFileSync(process.env.SM_PREVIEW,html);
  }
 }finally{proc.kill();await new Promise(r=>setTimeout(r,160));rmSync(data,{recursive:true,force:true})}
});
