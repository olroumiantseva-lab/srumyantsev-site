/* Test-only bridge: legacy fixture databases behind the same HTTP RPC contract used by production.
 * No D1 fallback or test injection exists in the deployed Worker.
 */
import deployedWorker from "../verified-release.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {createHmac,randomUUID} from "node:crypto";
const operations = JSON.parse(readFileSync(new URL("../ydb/operations.json",import.meta.url),"utf8"));
const sqlById = new Map(Object.entries(operations).map(([sql,v])=>[v.id,{sql,select:v.select}]));
const endpoint="https://functions.yandexcloud.net/testfixture";
const secret="3a".repeat(32);
async function query(db, sql,args){const q=db.prepare(sql).bind(...args);if(sql.startsWith("SELECT")){const row=await q.first();return {rows:row?[row]:[],meta:{last_row_id:0}};}return {rows:[],meta:(await q.run()).meta};}
export default {
 async fetch(request,env,ctx){
  const db=env.DB, original=globalThis.fetch, pending=[];
  globalThis.fetch=async (u,o={})=>{
   if(u!==endpoint)return original(u,o);
   assert.equal(o.redirect,"manual");
   assert.equal(o.headers["X-Ded-Signature"],createHmac("sha256",Buffer.from(secret,"hex")).update(o.headers["X-Ded-Ts"]+"\n"+o.body).digest("hex"));
   const b=JSON.parse(o.body);let result;
   if(b.op==="query"){
    const q=sqlById.get(b.id);assert.ok(q);result=await query(db,q.sql,b.args);
   }else if(b.op==="fulfill"){
    const o=db.orders.get(b.id);assert.ok(o);assert.equal(o.amount_kopecks,b.amount);assert.equal(Boolean(o.is_test),b.isTest);
    if(o.status==="succeeded")result={changed:false,access_code:o.access_code};
    else {
     const sub=["tg_bot_299","all_access_999"].includes(o.product_id);
     const code=sub?"681234":null;
     if(sub)await query(db,"INSERT INTO subscriptions (id, order_id, product_id, email, access_code, status, expires_at) VALUES (?, ?, ?, ?, ?, 'active', datetime('now', '+' || ? || ' days'))",[randomUUID(),o.id,o.product_id,o.email,code,30]);
     else if(o.product_id==="letter_upsell_99")await query(db,"UPDATE runs SET upsell_paid = 1 WHERE id = ?",[o.run_id]);
     else await query(db,"UPDATE runs SET status = 'paid', paid_at = datetime('now') WHERE id = ?",[o.run_id]);
     await query(db,"UPDATE orders SET status = 'succeeded', access_code = ?, paid_at = datetime('now') WHERE id = ?",[code,o.id]);
     result={changed:true,access_code:code};
    }
   }else if(b.op==="claimFree"){
    const r=db.runs.get(b.runId);
    if(!r||r.client_token!==b.clientToken||r.kind!==b.kind)result="missing";
    else if(r.status==="paid")result="ok";
    else if(db.freeTrials.some(t=>t.email===b.email&&t.kind===b.kind))result="used";
    else if(db.freeTrials.filter(t=>t.ip_hash===b.ipHash).length>=4)result="rate";
    else {await query(db,"INSERT INTO free_trials (email, kind, run_id, ip_hash) VALUES (?, ?, ?, ?)",[b.email,b.kind,b.runId,b.ipHash]);await query(db,"UPDATE runs SET status = 'paid', paid_at = COALESCE(paid_at, datetime('now')) WHERE id = ?",[b.runId]);result="ok";}
   }else throw Error("Unexpected RPC");
   return Response.json({ok:true,result});
  };
  try {const response=await deployedWorker.fetch(request,{...env,YDB_STORAGE_URL:endpoint,YDB_STORAGE_SECRET:secret},{...ctx,waitUntil(p){pending.push(p);}});await Promise.all(pending);return response;}
  finally {globalThis.fetch=original;}
 }
};
