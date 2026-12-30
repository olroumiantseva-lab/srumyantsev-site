import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=(p)=>fs.readFileSync(p,'utf8');
const handler=(kind,scenario)=>{
 const map=new Map(),storage=new Map(),requests=[],navigations=[],analytics=[];
 class El {
  constructor(id){this.id=id;this.value='';this.checked=false;this.disabled=false;this.files=[];this.handlers={};this.textContent='';this.classes=new Set();this.classList={contains:(x)=>this.classes.has(x),add:(x)=>this.classes.add(x),remove:(x)=>this.classes.delete(x),toggle:(x,v)=>v?this.classes.add(x):this.classes.delete(x)}}
  addEventListener(name,fn){this.handlers[name]=fn}
  querySelector(sel){return get(sel)}
  setAttribute(k,v){this[k]=v}
  checkValidity(){return true}
  reportValidity(){return true}
  focus(){this.focused=true}
  scrollIntoView(){}
 }
 function get(s){if(!map.has(s))map.set(s,new El(s));return map.get(s)}
 const document={getElementById:get,querySelector:get};
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v))};
 const isDoc=kind==='document', prefix=isDoc?'document':'letter';
 get(prefix+'-start-email').value='fixture@example.invalid';
 get(prefix+'-start-consent').checked=true;get(prefix+'-start-offer').checked=true;
 if(scenario==='code')get(prefix+'-start-code').value='123456';
 if(scenario==='invalid')get(prefix+'-start-email').value='';
 if(isDoc)get('source-paste').value='synthetic source document';
 else {get('recipient').value='Synthetic recipient';get('situation').value='A synthetic test situation';get('goal').value='Synthetic response';get('[name="tone"]:checked').value='neutral'}
 let window={__API_CONFIG__:{workerUrl:'https://mock.invalid'},ym:(...a)=>analytics.push(a),dedTrack:(...a)=>analytics.push(a)};
 const fetch=async(url,opt)=>{
 const route=new URL(url).pathname;const body=JSON.parse(opt.body);requests.push({route,body});
 let status=200,data={ready:true};
 if(route==='/api/preview'){if(scenario==='failure'){status=502;data={message:'Сервис недоступен'}}else data={run_id:'fixture-run',client_token:'fixture-token',preview:{title:'not displayed'}}}
 if(route==='/api/claim-free'&&scenario==='used'){status=409;data={message:'Бесплатная попытка использована'}}
 return {ok:status<400,status,json:async()=>data}
 };
 const loc={assign:u=>navigations.push(u),search:''};
 vm.runInNewContext(html('tools/assets/'+(isDoc?'document-preview':'important-letter')+'.js'),{window,document,localStorage,location:loc,fetch,FormData:class{get(){return 'plain'}},URLSearchParams,URL});
 return {get,storage,requests,navigations,analytics,submit:()=>get(isDoc?'document-preview-form':'important-letter-form').handlers.submit({preventDefault(){}})};
};
for(const kind of ['document','letter']){
 test(kind+' — free full, exactly one preparation', async()=>{
 let x=handler(kind,'free');await x.submit();
 assert.deepEqual(x.requests.map(r=>r.route),['/api/preview','/api/claim-free']);
 assert.equal(x.requests[1].body.client_token,'fixture-token');
 assert.equal(x.navigations[0],'/tools/payment/complete/?run_id=fixture-run&mode=free');
 assert.equal(x.analytics.length,0);
 });
 test(kind+' — 409 retains same run, no second preparation or payment',async()=>{
 let x=handler(kind,'used');await x.submit();
 assert.deepEqual(x.requests.map(r=>r.route),['/api/preview','/api/claim-free']);
 assert.equal(x.navigations.length,0);
 assert.equal(x.get(kind==='document'?'preview-paid':'letter-buy').classes.has('hidden'),false);
 assert.equal(x.get(kind==='document'?'#payment-email':'important-letter-email').value,'fixture@example.invalid');
 assert.equal(x.storage.get('ded_active_run_id'),'fixture-run');
 await x.submit();assert.equal(x.requests.length,2,'repeat submit cannot regenerate prepared task');
 });
 test(kind+' — code bypasses free claim',async()=>{
 let x=handler(kind,'code');await x.submit();
 assert.deepEqual(x.requests.map(r=>r.route),['/api/preview','/api/unlock-with-code']);
 assert.equal(x.requests[1].body.access_code,'123456');
 assert.equal(x.navigations[0],'/tools/payment/complete/?run_id=fixture-run');
 });
 test(kind+' — invalid email, zero API calls',async()=>{
 let x=handler(kind,'invalid');await x.submit();assert.equal(x.requests.length,0);
 assert.ok(x.get(kind==='document'?'preview-error':'letter-error').textContent);
 });
 test(kind+' — error visible, no checkout or claim',async()=>{
 let x=handler(kind,'failure');await x.submit();
 assert.deepEqual(x.requests.map(r=>r.route),['/api/preview']);
 assert.ok(x.get(kind==='document'?'preview-error':'letter-error').textContent);
 assert.equal(x.get(kind==='document'?'preview-submit':'letter-submit').disabled,false);
 });
}
test('Public service pages have no free-fragment claim',()=>{
 for(const page of ['index.html','tools/index.html','tools/document/index.html','tools/important-letter/index.html']){
  const content=html(page);assert.doesNotMatch(content,/бесплатн[а-яё]+ фрагмент|сначала покажем фрагмент|после фрагмента/i);
 }
});
test('Existing tariff product IDs, prices and duration preserved',()=>{
 const s=html('tools/subscription/index.html');assert.match(s,/data-product-id="tg_bot_299"/);assert.match(s,/399 ₽/);assert.match(s,/all_access_999/);assert.match(s,/999 ₽/);assert.match(s,/30 дней/);
});

test('service analytics whitelist, no IDs/email/codes/query',()=>{
 const events=[];
 const window={ym:(...a)=>events.push(a)};
 const location={search:'',hash:''};
 vm.runInNewContext(html('tools/assets/service-metrics.js'),{window,location});
 window.dedServiceTrack('checkout_start',{product:'all_access_999',email:'fixture@example.invalid',run_id:'fixture-run',access_code:'123456',source:'unknown',has_images:true});
 assert.equal(events.length,1);
 assert.equal(JSON.stringify(events[0][3]),JSON.stringify({product:'all_access_999',has_images:true}));
 location.search='?token=fixture';window.dedServiceTrack('checkout_start',{product:'all_access_999'});assert.equal(events.length,1);
});
