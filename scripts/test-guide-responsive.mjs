import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(import.meta.dirname,'..');
const registry=JSON.parse(fs.readFileSync(path.join(root,'guides/guides-registry.json'),'utf8'));
const urls=registry.map(r=>r.url);
const newUrls=['/kak-polzovatsya-deepseek/','/kak-polzovatsya-kimi/','/kak-polzovatsya-qwen/','/kak-polzovatsya-perplexity/','/kak-nayti-istoriyu-chatov-deepseek/','/guides/neuroseti/','/guides/poisk-i-istochniki/','/guides/'];
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 let u=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
 let f=path.resolve(root,'.'+u);
 if(!f.startsWith(root+path.sep)&&f!==root){res.writeHead(403).end();return}
 if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
 if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end('Not found');return}
 res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
});
await new Promise(r=>server.listen(4174,'127.0.0.1',r));
const browser=await chromium.launch({headless:true});
const base='http://127.0.0.1:4174';
const widths=[320,360,375,430,540,640,760,761,768,820,900,901,1024,1280,1440,1920,2560,3840];
let scanned=0;
try{
 const ctx=await browser.newContext({deviceScaleFactor:1});
 await ctx.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.fulfill({status:200,contentType:'application/javascript',body:'window.ym=window.ym||function(){};'}));
 const page=await ctx.newPage();
 for(const width of widths){
  await page.setViewportSize({width,height:width<600?800:width<=1280?900:1080});
  const candidates=(width===360||width===1440)?[...new Set([...newUrls,...urls])]:newUrls;
  for(const u of candidates){
   await page.goto(base+u,{waitUntil:'load'});
   assert.equal(await page.locator('h1').count(),1,`${u} ${width}: H1`);
   assert.equal(await page.locator('.site-shared-footer').count(),1,`${u} ${width}: footer`);
   const isGuide=urls.includes(u);
   await page.locator('.guide-author-panel').scrollIntoViewIfNeeded();
   await page.locator('.guide-author-photo').evaluate(e=>e.decode());
   if(isGuide)assert.equal(await page.locator('h1 .hero-h1-accent').count(),1,`${u} ${width}: accent`);
   const issues=await page.evaluate(()=>{
    const w=innerWidth;const bad=[];
    if(document.documentElement.scrollWidth>w+2)bad.push('horizontal overflow '+document.documentElement.scrollWidth);
    const checks='.guide-hero-content,.guide-hero h1,.subpage-hero h1,.guide-author-panel,.guide-author-content,.calm-guide-cta,.geo-table-wrap,.guide-card,.site-shared-footer-inner';
    for(const e of document.querySelectorAll(checks)){
     if(!e.getClientRects().length)continue;
     const r=e.getBoundingClientRect();
     if(r.left< -2||r.right>w+2)bad.push(e.className+' ['+r.left+','+r.right+']');
    }
    for(const e of document.querySelectorAll('.guide-hero h1,.guide-author-content,.site-shared-footer-meta,.site-shared-footer-nav')){
      if(e.clientWidth>0 && e.scrollWidth>e.clientWidth+3)bad.push('clipped '+e.className+':'+e.scrollWidth+'/'+e.clientWidth);
    }
    const ap=document.querySelector('.guide-author-panel'), img=ap?.querySelector('.guide-author-photo');
    if(!ap||!img)bad.push('missing author');
    if(img){
      const style=getComputedStyle(img), pos=style.objectPosition.split(' ');
      if(pos[1]!=='0%')bad.push('portrait must be top aligned');
      const r=img.getBoundingClientRect(),iw=img.naturalWidth,ih=img.naturalHeight;
      if(!iw||!ih)bad.push('portrait did not load');
      else {
       const scale=Math.max(r.width/iw,r.height/ih),xp=parseFloat(pos[0])/100,yp=parseFloat(pos[1])/100;
       const ox=(r.width-iw*scale)*xp,oy=(r.height-ih*scale)*yp;
       const face={l:ox+830*scale,r:ox+1016*scale,t:oy+36*scale,b:oy+305*scale};
       if(face.l<0||face.r>r.width||face.t<0||face.b>r.height)bad.push('portrait face crop '+JSON.stringify(face));
      }
    }
    if(ap&&getComputedStyle(ap).backgroundColor!=='rgb(17, 36, 30)')bad.push('incorrect author color');
    return bad;
   });
   assert.deepEqual(issues,[],`${u} ${width}px`);
   scanned++;
  }
  console.log(`PASS ${width}px: ${candidates.length} pages`);
 }
 await page.goto(base+'/guides/',{waitUntil:'load'});
 assert.equal(await page.locator('[data-guide-card]').count(),registry.length);
 await page.locator('#guide-search-input').fill('Дипсик');
 assert.ok(await page.locator('[data-guide-card]:visible').count()>=1,'Russian model-name search');
 await page.locator('#guide-search-input').fill('Perplexity');
 assert.ok(await page.locator('[data-guide-card]:visible').count()>=1,'Perplexity search');
 await ctx.close();
 console.log(`PASS ${scanned} viewport/page combinations, catalogue filters and author/footer geometry`);
}finally{await browser.close();await new Promise(r=>server.close(r))}
