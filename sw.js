const CACHE='espora-3f37687740db',ESPERAS=[400,1000,2000,4000,8000];
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('espora-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
async function pedir(request){
 for(let i=0;;i++){
  let r,error;try{r=await fetch(request.clone());}catch(e){error=e;}
  if(r&&r.status!==429&&r.status<500)return r;
  if(i===ESPERAS.length||request.signal.aborted){if(r)return r;throw error;}
  await new Promise(ok=>setTimeout(ok,ESPERAS[i]*(.75+Math.random()/2)));
 }
}
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);
 if(q.method!=='GET'||u.origin!==location.origin||q.headers.has('range'))return;
 if(q.mode==='navigate'){e.respondWith(pedir(q));return;}
 e.respondWith((async()=>{
  const c=await caches.open(CACHE).catch(()=>null),guardado=await c?.match(q).catch(()=>null);if(guardado)return guardado;
  const r=await pedir(q);
  if(c&&r.status===200&&Number(r.headers.get('content-length')||Infinity)<1e6)e.waitUntil(c.put(q,r.clone()).catch(()=>{}));
  return r;
 })());
});
