const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');const crypto=require('node:crypto');
const {buildQuery,buildHandler,ops}=require('./storage-handler.cjs');
const path=require('node:path');
const store=new DatabaseSync(':memory:');store.exec(fs.readFileSync(path.join(__dirname,'../schema.sql'),'utf8'));
store.exec("INSERT INTO sqlite_sequence (name,seq) VALUES ('orders',1000000000)");
const reverse=new Map(Object.entries(ops).map(([sql,v])=>[v.id,sql]));
let seq=Promise.resolve(), available=true;
const db={
 transact(fn){
  const next=seq.then(async()=>{
   if(!available)throw Error('offline');store.exec('BEGIN');try{
    const r=await fn(async(o,args)=>{
     buildQuery(o,args,Date.now());
     const sql=reverse.get(o.id),stmt=store.prepare(sql);
     if(o.select)return {rows:stmt.all(...args),meta:{last_row_id:0}};
     const r=stmt.run(...args);return {rows:[],meta:{last_row_id:Number(r.lastInsertRowid)}};
    });
    store.exec('COMMIT');return r;
   }catch(e){store.exec('ROLLBACK');throw e;}
  });seq=next.catch(()=>{});return next;
 },close:async()=>{}
};
const secret='3a'.repeat(32), env={DED_HYBRID_STORAGE_ENABLED:'1',DED_STORAGE_SECRET:secret};
const handler=buildHandler({env,dbFactory:async()=>db});
const sign=(x,p)=>crypto.createHash('sha256').update(x.join(':')).digest('hex');
const bindings={APP_ENV:'production',OPENAI_API_KEY:'synthetic',OPENAI_MODEL:'gpt-4.1-mini',ROBOKASSA_MERCHANT_LOGIN:'fake',ROBOKASSA_PASSWORD_1:'p1',ROBOKASSA_PASSWORD_2:'p2',YDB_STORAGE_URL:'https://functions.yandexcloud.net/synthetic',YDB_STORAGE_SECRET:secret,TELEGRAM_WEBHOOK_SECRET:'tg-secret',TELEGRAM_BOT_TOKEN:'fake-bot',TELEGRAM_BOT_USERNAME:'fake'};
const telegram=[];
global.fetch=async (u,o={})=>{
 if(u===bindings.YDB_STORAGE_URL){
  const res=await handler({httpMethod:'POST',path:'/',headers:o.headers,body:o.body},{});return new Response(res.body,{status:res.statusCode});
 }
 if(u==='https://api.openai.com/v1/responses'){
  const b=JSON.parse(o.body);assert.equal(b.model,'gpt-4.1-mini');assert.equal(b.store,false);const obj=b.text.format.name.includes('letter')?{title:'Synthetic letter',subject:'Topic',body:'Text',summary:'Summary',recipient:'Recipient',attachments:[],checklist:[],warnings:[]}:{
   document_type:'notice',title:'Synthetic notice',summary:'Summary',plain_points:['point'],deadlines:[],amounts:[],risks:[],next_steps:['step'],uncertainties:[]};
  return Response.json({output_text:JSON.stringify(obj)});
 }
 if(String(u).startsWith('https://api.telegram.org/')){telegram.push(JSON.parse(o.body||'{}'));return Response.json({ok:true,result:{}});}
 throw Error('Unexpected external request');
};
let worker;
const ctx={waitUntil(){}};
async function request(route,body,headers={}){
 worker||=(await import('../dist.mjs')).default;
 const req=new Request('https://synthetic.example'+route,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...headers},body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body)});
 const r=await worker.fetch(req,bindings,ctx), t=await r.text();let data;try{data=JSON.parse(t)}catch{data=t}return {status:r.status,data};
}
const preview=async kind=>{const r=await request('/api/preview',{kind,text:'Synthetic example, no personal data'});assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
const checkout=async(product,run)=>{const r=await request('/api/checkout',{email:'synthetic@example.invalid',product_id:product,run_id:run?.run_id,client_token:run?.client_token});assert.equal(r.status,200,JSON.stringify(r.data));assert.ok(Number(r.data.order_id)>1000000000);return r.data;};
const result=(id,amount,run,good=true)=>new URLSearchParams({InvId:id,OutSum:amount,SignatureValue:good?sign([amount,id,'p2',...(run?['Shp_run='+run.run_id]:[]) ]):'0'.repeat(64),...(run?{Shp_run:run.run_id}:{})}).toString();
test('typed parameters all allowed operations, including nulls',()=>{for(const o of Object.values(ops)){assert.ok(buildQuery(o,o.types.map(t=>t==='Int64'?2:t.endsWith('?')?null:'example'),Date.now()).query.includes(';'));}});
test('reject unsigned storage request',async()=>assert.equal((await handler({httpMethod:'POST',path:'/',headers:{},body:'{}'},{})).statusCode,403));
test('health sees five products',async()=>assert.deepEqual((await request('/api/health')).data,{ok:true,env:'production',products:5}));
test('free document and free letter, next document refused',async()=>{
 for(const kind of ['document','letter','document']){const run=await preview(kind);const r=await request('/api/claim-free',{run_id:run.run_id,client_token:run.client_token,email:'free@example.invalid'});assert.equal(r.status,kind==='document'&&store.prepare("SELECT COUNT(*) c FROM free_trials WHERE kind='document'").get().c===1&&!r.data.ready?409:200);if(r.status===200)assert.equal((await request('/api/result?run_id='+run.run_id+'&client_token='+run.client_token)).data.ready,true);}
 assert.equal(store.prepare('SELECT COUNT(*) c FROM free_trials').get().c,2);
});
test('checkout rejects wrong owner',async()=>{const r=await preview('document');assert.equal((await request('/api/checkout',{email:'fake@example.invalid',product_id:'doc_explain_299',run_id:r.run_id,client_token:'wrong'})).status,404);});
test('payment correct, wrong amount/signature fail, duplicate concurrent callback idempotent',async()=>{
 const r=await preview('document'),o=await checkout('doc_explain_299',r);
 assert.equal(o.amount_kopecks,9900);assert.equal((await request('/api/result?order_id='+o.order_id)).status,403);
 assert.equal((await request('/api/robokassa/result',result(o.order_id,'99.00',r,false))).status,403);
 assert.equal((await request('/api/robokassa/result',result(o.order_id,'100.00',r))).status,409);
 const rs=await Promise.all([request('/api/robokassa/result',result(o.order_id,'99.00',r)),request('/api/robokassa/result',result(o.order_id,'99.00',r))]);assert.ok(rs.every(x=>x.data==='OK'+o.order_id));
 assert.equal((await request('/api/result?order_id='+o.order_id+'&client_token='+r.client_token)).data.ready,true);
 assert.equal((await request('/api/result?order_id='+o.order_id+'&client_token=wrong')).status,403);
});
test('subscription 399 and 999, signed success before callback does not fulfill; duplicate callback one grant',async()=>{
 for(const [product,amount] of [['tg_bot_299','399.00'],['all_access_999','999.00']]){
  const o=await checkout(product,null);const qs='?order_id='+o.order_id+'&OutSum='+amount+'&SignatureValue='+sign([amount,o.order_id,'p1']);
  assert.equal((await request('/api/result'+qs)).data.ready,false);
  const rs=await Promise.all([request('/api/robokassa/result',result(o.order_id,amount)),request('/api/robokassa/result',result(o.order_id,amount))]);assert.ok(rs.every(x=>x.status===200));
  const read=await request('/api/result'+qs);assert.match(read.data.access_code,/^\d{6}$/);assert.equal(store.prepare('SELECT COUNT(*) c FROM subscriptions WHERE order_id=?').get(Number(o.order_id)).c,1);assert.equal((await request('/api/result?order_id='+o.order_id)).status,403);
  const r=await preview('document');const unlock=await request('/api/unlock-with-code',{access_code:read.data.access_code,run_id:r.run_id,client_token:r.client_token});assert.equal(unlock.status,product==='all_access_999'?200:403);
 }
});
test('telegram webhook without secret rejects; with secret session created',async()=>{
 const update={update_id:123,message:{message_id:1,from:{id:123},chat:{id:123,type:'private'},text:'/start'}};
 assert.equal((await request('/api/telegram/webhook',update)).status,403);
 const r=await request('/api/telegram/webhook',update,{'X-Telegram-Bot-Api-Secret-Token':'tg-secret'});assert.equal(r.status,200);
 await new Promise(r=>setTimeout(r,150));assert.ok(store.prepare('SELECT * FROM telegram_sessions WHERE telegram_user_id=?').get('123'));
});
test('old order cannot be confirmed',async()=>assert.equal((await request('/api/robokassa/result',result('4','99.00'))).status,409));
test('unavailable storage fails closed',async()=>{available=false;try{assert.equal((await request('/api/health')).status,500);}finally{available=true;}});
test('redirect from storage is rejected without following or forwarding signature',async()=>{
 const original=global.fetch;let calls=0;
 global.fetch=async (u,o)=>{calls++;assert.equal(u,bindings.YDB_STORAGE_URL);assert.equal(o.redirect,'manual');return new Response(null,{status:302,headers:{Location:'https://synthetic.example/redirect'}});};
 try{assert.equal((await request('/api/health')).status,500);assert.equal(calls,1);}finally{global.fetch=original;}
});
