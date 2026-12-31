// Synthetic transport test only. No storage, AI, payments or request logging.
const MAX_BYTES = 12_100_000;
const HOST = "ded-test.zhitproshche.ru";
const origins = new Set(["https://" + HOST, "https://srumyantsev.ru"]);

const page = `<!doctype html><html lang="ru"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Проверка загрузки</title>
<body style="font:18px system-ui;max-width:640px;margin:40px auto;padding:16px">
<h1>Проверка загрузки</h1>
<p>Только искусственные данные. ИИ, база и платежи не используются.</p>
<label>Размер <select id="size"><option value="1024">1 КБ</option>
<option value="65536">64 КБ</option><option value="1048576">1 МБ</option>
<option value="4194304">4 МБ</option><option value="12000000">12 МБ</option></select></label>
<button id="run">Проверить</button><pre id="out" role="status"></pre>
<script>
document.getElementById('run').onclick=async function(){
  const out=document.getElementById('out'), n=Number(document.getElementById('size').value);
  this.disabled=true; out.textContent='Отправляем '+n+' байт…';
  try {
    const data=new Uint8Array(n);
    for(let i=0;i<n;i+=65536) crypto.getRandomValues(data.subarray(i,Math.min(i+65536,n)));
    const r=await fetch('/api/diagnostic/upload',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:data,credentials:'omit',cache:'no-store'});
    const j=await r.json(); out.textContent='HTTP '+r.status+'\\n'+JSON.stringify(j)+'\\n'+(r.ok && j.bytes===n?'Размер совпал':'Размер не подтверждён');
  } catch(e){out.textContent='Ошибка передачи: '+e.message;}
  finally{this.disabled=false;}
};
</script></body></html>`;

export async function uploadDiagnostic(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.hostname !== HOST) return null;
  const headers = { "Cache-Control":"no-store", "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer" };
  if (url.pathname === "/diagnostic/upload" && request.method === "GET") {
    return new Response(page, {headers:{...headers,"Content-Type":"text/html; charset=utf-8",
      "Content-Security-Policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"}});
  }
  if (url.pathname !== "/api/diagnostic/upload") return null;
  const origin = request.headers.get("Origin") || "";
  const reply = (data: unknown, status: number) => new Response(JSON.stringify(data), {status,headers:{
    ...headers,"Content-Type":"application/json; charset=utf-8", "Vary":"Origin",
    ...(origins.has(origin) ? {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type"} : {})
  }});
  if (!origins.has(origin)) return reply({error:"ORIGIN_NOT_ALLOWED"},403);
  if (request.method === "OPTIONS") return new Response(null,{status:204,headers:{
    ...headers,"Vary":"Origin","Access-Control-Allow-Origin":origin,
    "Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type"}});
  if (request.method !== "POST") return reply({error:"METHOD_NOT_ALLOWED"},405);
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/octet-stream")
    return reply({error:"UNSUPPORTED_TYPE"},415);
  if (Number(request.headers.get("Content-Length") || 0) > MAX_BYTES) return reply({error:"TOO_LARGE"},413);
  if (!request.body) return reply({error:"EMPTY_BODY"},400);
  const reader=request.body.getReader();
  let bytes=0;
  try {
    for (;;) {
      const part=await reader.read();
      if (part.done) break;
      bytes+=part.value.byteLength;
      if (bytes>MAX_BYTES) { await reader.cancel(); return reply({error:"TOO_LARGE"},413); }
    }
  } catch { return reply({error:"READ_FAILED"},400); }
  return reply({ok:true,bytes},200);
}
