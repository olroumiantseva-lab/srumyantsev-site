'use strict';
const {createHmac,timingSafeEqual,randomInt,randomUUID}=require('node:crypto');
const {Driver,TokenAuthService,TypedData,Types,TypedValues,StatusCode}=require('ydb-sdk');
const ops=require('./operations.json');
const byId=new Map(Object.values(ops).map(o=>[o.id,o]));
const S={};for(const [sql,o] of Object.entries(ops)) S[sql]=o;
const utc=n=>new Date(n).toISOString().slice(0,19).replace('T',' ');
const quiet={fatal(){},error(){},warn(){},info(){},debug(){},trace(){}};
const reply=(statusCode,result)=>({statusCode,headers:{'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8'},body:JSON.stringify(statusCode===200?{ok:true,result}:{ok:false,error:'STORAGE_UNAVAILABLE'}),isBase64Encoded:false});
const validInt=x=>Number.isSafeInteger(x);
const validString=x=>typeof x==='string'&&Buffer.byteLength(x)<=300000;
function auth(secret,ts,sig,body,now){
 if(!/^[a-f0-9]{64}$/.test(secret||'')||!/^\d{13}$/.test(ts||'')||Math.abs(Number(ts)-now)>60000||!(/^[a-f0-9]{64}$/.test(sig||'')))return false;
 const e=createHmac('sha256',Buffer.from(secret,'hex')).update(ts+'\n'+body).digest();
 return timingSafeEqual(e,Buffer.from(sig,'hex'));
}
function typed(type,value){
 const nullable=type.endsWith('?'), base=type.replace('?','');
 if(value===null){if(!nullable)throw Error('PARAM');return TypedValues.optionalNull(Types[base.toUpperCase()]);}
 if(base==='Utf8'?!validString(value):!validInt(value))throw Error('PARAM');
 const tv=base==='Utf8'?TypedValues.utf8(value):TypedValues.int64(value);
 return nullable?TypedValues.optional(tv):tv;
}
function native(x){
 if(x===undefined||x===null)return null;
 if(typeof x==='bigint'||typeof x==='object'&&typeof x.toNumber==='function'){const n=Number(x.toString());if(!Number.isSafeInteger(n))throw Error('INTEGER_RANGE');return n;}
 if(typeof x==='object')return Object.fromEntries(Object.entries(x).map(([k,v])=>[k,native(v)]));
 return x;
}
function buildQuery(o,args,now){
 if(!Array.isArray(args)||args.length!==o.types.length)throw Error('PARAM_COUNT');
 const values={},decl=[];
 function add(k,type,v){values[k]=typed(type,v);decl.push('DECLARE '+k+' AS '+type+';');}
 args.forEach((v,i)=>{if(!o.auto.some(a=>a[0]==='expiry'&&a[1]===i))add('$p'+i,o.types[i],v);else if(!validInt(v)||v<1||v>365)throw Error('DAYS');});
 if(o.query.includes('$now'))add('$now','Utf8',utc(now));
 if(o.query.includes('$yesterday'))add('$yesterday','Utf8',utc(now-86400000));
 let id=0;
 for(const a of o.auto){if(a[0]==='newid'){id=randomInt(1000000000,9000000000000);add('$newid','Int64',id);}if(a[0]==='expiry')add('$expiry','Utf8',utc(now+args[a[1]]*86400000));}
 return {query:decl.join('\n')+'\n'+o.query,values,id};
}
async function createDb(env,ctx){
 if(!/^grpcs:\/\/[^/]+\.yandexcloud\.net:\d+$/.test(env.YDB_ENDPOINT||'')||!/^\/ru-central1\//.test(env.YDB_DATABASE||'')||!ctx?.token?.access_token)throw Error('CONFIG');
 const driver=new Driver({endpoint:env.YDB_ENDPOINT,database:env.YDB_DATABASE,authService:new TokenAuthService(ctx.token.access_token),poolSettings:{minLimit:0,maxLimit:4},logger:quiet});
 if(!await driver.ready(5000)){await driver.destroy();throw Error('READY');}
 async function transact(fn){
  for(let n=0;;n++){try{return await driver.tableClient.withSessionRetry(async session=>{
   const meta=await session.beginTransaction({serializableReadWrite:{}});const control={txId:meta.id};
   if(!control.txId)throw Error('TX');
   const now=Date.now();
   const query=async(o,args)=>{
    const q=buildQuery(o,args,now);
    if(o.guard){const g=S['SELECT telegram_user_id FROM '+o.guard+' WHERE telegram_user_id = ?'];if((await query(g,[args[0]])).rows.length)return {rows:[],meta:{last_row_id:0}};}
    const r=await session.executeQuery(q.query,q.values,control);
    return {rows:r.resultSets?.[0]?TypedData.createNativeObjects(r.resultSets[0]).map(native):[],meta:{last_row_id:q.id}};
   };
   try {const result=await fn(query);await session.commitTransaction(control);return result;}catch(e){try{await session.rollbackTransaction(control);}catch{}throw e;}
  },5000,3);}catch(e){if(n>=3||e?.constructor?.status!==StatusCode.ABORTED)throw e;await new Promise(r=>setTimeout(r,40*(2**n)));}}
 }
 return {transact,close:()=>driver.destroy()};
}
const one=async(q,s,args)=>{if(!S[s])throw Error('OP');return (await q(S[s],args)).rows[0]||null;};
const run=async(q,s,args)=>{if(!S[s])throw Error('OP');return q(S[s],args);};
const orderSQL='SELECT o.id, o.product_id, o.run_id, o.email, o.amount_kopecks, o.status, o.is_test, o.access_code, o.tg_chat_id, p.entitlement_type, p.duration_days FROM orders o JOIN products p ON p.id = o.product_id WHERE o.id = ?';
async function dispatch(db,b){
 if(b.op==='query'&&byId.has(b.id))return db.transact(q=>q(byId.get(b.id),b.args));
 if(b.op==='fulfill'&&validInt(b.id)&&b.id>=1000000000&&validInt(b.amount)&&b.amount>0&&typeof b.isTest==='boolean')return db.transact(async q=>{
  const o=await one(q,orderSQL,[b.id]);
  if(!o||o.amount_kopecks!==b.amount||Boolean(o.is_test)!==b.isTest)throw Error('ORDER');
  if(o.status==='succeeded')return {changed:false,access_code:o.access_code||null};
  if(o.status!=='pending')throw Error('ORDER_STATUS');
  let code=null;
  if(o.entitlement_type==='subscription'){
   for(let i=0;i<10;i++){const c=String(randomInt(100000,1000000));if(!await one(q,'SELECT id FROM subscriptions WHERE access_code = ? LIMIT 1',[c])){code=c;break;}}
   if(!code)throw Error('NO_CODE');
   await run(q,"INSERT INTO subscriptions (id, order_id, product_id, email, access_code, status, expires_at) VALUES (?, ?, ?, ?, ?, 'active', datetime('now', '+' || ? || ' days'))",[randomUUID(),o.id,o.product_id,o.email,code,o.duration_days||30]);
  }else if(o.run_id&&await one(q,'SELECT id FROM runs WHERE id = ?',[o.run_id])){
   if(o.entitlement_type==='run_unlock')await run(q,"UPDATE runs SET status = 'paid', paid_at = datetime('now') WHERE id = ?",[o.run_id]);
   else if(o.entitlement_type==='upsell_letter')await run(q,'UPDATE runs SET upsell_paid = 1 WHERE id = ?',[o.run_id]);
   else throw Error('ENTITLEMENT');
  }else throw Error('RUN_NOT_FOUND');
  await run(q,"UPDATE orders SET status = 'succeeded', access_code = ?, paid_at = datetime('now') WHERE id = ?",[code,o.id]);
  return {changed:true,access_code:code};
 });
 if(b.op==='claimFree'&&typeof b.email==='string'&&b.email.length<=320&&['document','letter'].includes(b.kind)&&validString(b.runId)&&validString(b.clientToken)&&/^[a-f0-9]{64}$/.test(b.ipHash||''))return db.transact(async q=>{
  const row=await one(q,"SELECT id, kind, full_json, upsell_letter_json, status, upsell_paid FROM runs WHERE id = ? AND client_token = ?",[b.runId,b.clientToken]);
  if(!row||row.kind!==b.kind)return 'missing';
  if(row.status==='paid')return 'ok';
  if(await one(q,'SELECT id FROM free_trials WHERE email = ? AND kind = ? LIMIT 1',[b.email,b.kind]))return 'used';
  if((await one(q,"SELECT COUNT(*) AS cnt FROM free_trials WHERE ip_hash = ? AND created_at > datetime('now', '-24 hours')",[b.ipHash])).cnt>=4)return 'rate';
  await run(q,'INSERT INTO free_trials (email, kind, run_id, ip_hash) VALUES (?, ?, ?, ?)',[b.email,b.kind,b.runId,b.ipHash]);
  await run(q,"UPDATE runs SET status = 'paid', paid_at = COALESCE(paid_at, datetime('now')) WHERE id = ?",[b.runId]);return 'ok';
 });
 throw Error('BAD_OP');
}
function buildHandler({env=process.env,dbFactory=createDb}={}){
 return async(event,ctx)=>{
  let db;try{
   if(env.DED_HYBRID_STORAGE_ENABLED!=='1')return reply(503);
   if(event?.httpMethod!=='POST'||(event.path&&event.path!=='/'))return reply(404);
   const h=Object.fromEntries(Object.entries(event.headers||{}).map(([k,v])=>[k.toLowerCase(),v]));
   if(Object.entries(event.multiValueHeaders||{}).some(([k,v])=>['x-ded-ts','x-ded-signature'].includes(k.toLowerCase())&&(!Array.isArray(v)||v.length!==1)))return reply(403);
   const body=event.isBase64Encoded?Buffer.from(event.body,'base64').toString('utf8'):event.body;
   if(typeof body!=='string'||Buffer.byteLength(body)>2000000||!auth(env.DED_STORAGE_SECRET,h['x-ded-ts'],h['x-ded-signature'],body,Date.now()))return reply(403);
   const b=JSON.parse(body);
   db=await dbFactory(env,ctx);
   return reply(200,await dispatch(db,b));
  }catch{return reply(503);}finally{if(db)try{await db.close();}catch{}}
 };
}
module.exports={handler:buildHandler(),buildHandler,buildQuery,dispatch,auth,ops,createDb};
