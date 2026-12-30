import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const root=path.resolve(import.meta.dirname,"..");
const artifacts=path.resolve(process.env.GUIDE_TEST_ARTIFACTS||path.join(root,"artifacts"));
fs.mkdirSync(artifacts,{recursive:true});
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"application/javascript; charset=utf-8",".mjs":"application/javascript; charset=utf-8",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,"index.html");
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404).end();return}
 res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"});
 fs.createReadStream(file).pipe(res);
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port;
const browser=await chromium.launch({headless:true});
try {
 for(const [w,h] of [[390,844],[1366,900]]){
  for(const kind of ["document","letter"]){
   for(const scenario of ["free","used"]){
    const page=await browser.newPage({viewport:{width:w,height:h}});
    const counts={preview:0,claim:0,checkout:0};
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",async route=>{
     const url=new URL(route.request().url());
     if(url.origin===origin) return route.continue();
     const headers={"access-control-allow-origin":"*","access-control-allow-methods":"POST,GET,OPTIONS","access-control-allow-headers":"content-type"};
     if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});
     if(url.pathname==="/api/preview"){counts.preview++;return route.fulfill({status:200,headers,json:{run_id:"synthetic-run",client_token:"synthetic-token",preview:{}}});}
     if(url.pathname==="/api/claim-free"){counts.claim++;return route.fulfill({status:scenario==="used"?409:200,headers,json:scenario==="used"?{message:"Первая бесплатная задача уже использована. Выберите тариф."}:{ready:true}});}
     if(url.pathname==="/api/result")return route.fulfill({status:200,headers,json:{ready:true,kind,result:kind==="letter"?{subject:"Синтетическое письмо",body:"Текст локальной проверки."}:{title:"Синтетический разбор",summary:"Локальный результат без обращения к ИИ."}}});
     if(url.pathname==="/api/checkout"){counts.checkout++;return route.fulfill({status:500,headers,json:{message:"Checkout forbidden in mock"}});}
     return route.fulfill({status:200,contentType:"application/javascript",body:""});
    });
    const base=kind==="document"?"document":"important-letter";
    await page.goto(origin+"/tools/"+base+"/",{waitUntil:"load"});
    const form=page.locator(kind==="document"?"#document-preview-form":"#important-letter-form");
    if(kind==="document")await page.locator("#source-paste").fill("Синтетический текст документа для проверки формы.");
    else {await page.locator("#recipient").fill("Тестовая организация");await page.locator("#situation").fill("Синтетическая ситуация для проверки формы.");await page.locator("#goal").fill("Получить ответ.");}
    await page.locator("#"+kind+"-start-email").fill("fixture@example.invalid");
    await page.locator("#"+kind+"-start-consent").check();
    await page.locator("#"+kind+"-start-offer").check();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
    if(scenario==="used")await form.screenshot({path:path.join(artifacts,"service-"+kind+"-"+w+"-before.png"),style:".site-header,.back-to-top{visibility:hidden!important}"});
    const submit=page.locator(kind==="document"?"#preview-submit":"#letter-submit");
    await submit.click();
    if(scenario==="free"){await page.waitForURL("**/tools/payment/complete/**");await page.locator("#result-box").waitFor({state:"visible"});await page.screenshot({path:path.join(artifacts,"service-"+kind+"-"+w+"-free.png"),fullPage:true});}
    else{
     const paid=page.locator(kind==="document"?"#preview-paid":"#letter-buy");
     await paid.waitFor({state:"visible"});
     assert.equal(await submit.isDisabled(),true);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
     await paid.evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));
     const separation=await paid.evaluate(el=>el.getBoundingClientRect().top-document.querySelector(".site-header").getBoundingClientRect().bottom);
     assert.ok(separation>=-1,"Access choices obscured by sticky header: "+separation);
     await page.screenshot({path:path.join(artifacts,"service-"+kind+"-"+w+"-viewport.png")});
     await paid.screenshot({path:path.join(artifacts,"service-"+kind+"-"+w+"-tariffs.png"),style:".site-header,.back-to-top{visibility:hidden!important}"});
    }
    assert.deepEqual(counts,{preview:1,claim:1,checkout:0});
    assert.deepEqual(errors,[]);
    await page.close();
   }
  }
  const plan=await browser.newPage({viewport:{width:w,height:h}});
  await plan.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await plan.goto(origin+"/tools/subscription/",{waitUntil:"load"});
  assert.equal(await plan.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
  await plan.locator(".plans-grid").screenshot({path:path.join(artifacts,"service-subscription-"+w+".png")});
  await plan.close();
 }
 console.log("PASS: mock service frontends, full first result / pay fallback, 390/1366, no live or paid calls");
} finally{await browser.close(); await new Promise(r=>server.close(r));}
