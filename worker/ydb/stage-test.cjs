const tests=[]; const test=(label,fn)=>tests.push([label,fn]);
const assert=require('node:assert/strict');

const fs=require('node:fs');const crypto=require('node:crypto');
const {buildQuery,buildHandler,ops,createDb}=require('./storage-handler.cjs');
const path=require('node:path');
let actualDb,available=true;
const db={transact:fn=>{if(!available)throw Error('offline');return actualDb.transact(fn);},close:async()=>{}};
const secret='3a'.repeat(32), env={DED_HYBRID_STORAGE_ENABLED:'1',DED_STORAGE_SECRET:secret};
const handler=buildHandler({env,dbFactory:async()=>db});
const sign=(x,p)=>crypto.createHash('sha256').update(x.join(':')).digest('hex');
const bindings={APP_ENV:'production',OPENAI_API_KEY:'synthetic',OPENAI_MODEL:'gpt-4.1-mini',ROBOKASSA_MERCHANT_LOGIN:'fake',ROBOKASSA_PASSWORD_1:'p1',ROBOKASSA_PASSWORD_2:'p2',YDB_STORAGE_URL:'https://functions.yandexcloud.net/synthetic',YDB_STORAGE_SECRET:secret,TELEGRAM_WEBHOOK_SECRET:'tg-secret',TELEGRAM_BOT_TOKEN:'fake-bot',TELEGRAM_BOT_USERNAME:'fake'};
const telegram=[];
const mockedFetch=async (u,o={})=>{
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
let waiting=[];const ctx={waitUntil(p){waiting.push(p);}};
async function request(route,body,headers={}){
 worker||=(await import('./dist.mjs')).default;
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
 const email='stage-'+crypto.randomUUID()+'@example.invalid';
 for(const [kind,status] of [['document',200],['letter',200],['document',409]]){const run=await preview(kind);const r=await request('/api/claim-free',{run_id:run.run_id,client_token:run.client_token,email});assert.equal(r.status,status,JSON.stringify(r.data));if(status===200)assert.equal((await request('/api/result?run_id='+run.run_id+'&client_token='+run.client_token)).data.ready,true);}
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
  const read=await request('/api/result'+qs);assert.match(read.data.access_code,/^\d{6}$/);const rows=await actualDb.transact(q=>q(ops['SELECT id, product_id, telegram_user_id, expires_at FROM subscriptions WHERE order_id = ? LIMIT 1'],[Number(o.order_id)]));assert.equal(rows.rows.length,1);assert.equal((await request('/api/result?order_id='+o.order_id)).status,403);
  const r=await preview('document');const unlock=await request('/api/unlock-with-code',{access_code:read.data.access_code,run_id:r.run_id,client_token:r.client_token});assert.equal(unlock.status,product==='all_access_999'?200:403);
 }
});
test('telegram webhook without secret rejects; with secret session created',async()=>{
 const id=crypto.randomInt(10000000,90000000), update={update_id:id,message:{message_id:1,from:{id},chat:{id,type:'private'},text:'/start'}};
 assert.equal((await request('/api/telegram/webhook',update)).status,403);
 const r=await request('/api/telegram/webhook',update,{'X-Telegram-Bot-Api-Secret-Token':'tg-secret'});assert.equal(r.status,200);
 await Promise.all(waiting);waiting=[];const row=await actualDb.transact(q=>q(ops['SELECT telegram_user_id FROM telegram_sessions WHERE telegram_user_id = ?'],[String(id)]));assert.equal(row.rows.length,1);
});
test('old order cannot be confirmed',async()=>assert.equal((await request('/api/robokassa/result',result('4','99.00'))).status,409));
test('unavailable storage fails closed',async()=>{available=false;try{assert.equal((await request('/api/health')).status,500);}finally{available=true;}});

module.exports.handler=async(event,context)=>{if(!process.env.YDB_DATABASE?.endsWith('/etnitocp5ik3naimkiv0'))return {ok:false,error:'STAGE_ONLY'}; const original=global.fetch;let results=[];try{actualDb=await createDb(process.env,context);global.fetch=mockedFetch;for(const [label,fn] of tests){try{await fn();results.push({label,ok:true});}catch(e){results.push({label,ok:false,error:String(e.message).slice(0,400)});}} return {ok:results.every(r=>r.ok),results};}catch(e){return {ok:false,error:'STAGE_DB_UNAVAILABLE'};}finally{global.fetch=original;if(actualDb)await actualDb.close();}};
