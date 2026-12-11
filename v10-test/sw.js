const CACHE='typsy-preview-shell-v1', OCR='typsy-go-ocr-v1';
const FILES=['./manifest.webmanifest','./icon-192.png','./icon-512.png','./logo.webp'];
const OCR_FILES=["./vendor/ocr/tesseract.min.js","./vendor/ocr/worker.min.js","./vendor/ocr/tesseract-core-lstm.wasm.js","./vendor/ocr/tesseract-core-lstm.wasm","./vendor/ocr/eng.traineddata.gz","./vendor/ocr/chi_sim.traineddata.gz"];
const shellURL=new URL('./index.html',self.registration.scope).href;
const rootURL=new URL('./',self.registration.scope).href;
async function validShell(res){return res.ok&&(res.headers.get('content-type')||'').includes('text/html')&&(await res.clone().text()).includes('App version 10 · Simplified travel journal');}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 const res=await fetch(shellURL,{cache:'no-store'});
 if(!await validShell(res))throw Error('Version 10 shell not available');
 await c.put(shellURL,res.clone());await c.put(rootURL,res);
 await c.addAll(FILES.map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 // Only old shell caches are removed. IndexedDB trip records and OCR cache are untouched.
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('typsy-preview-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 const u=new URL(e.request.url);
 if(OCR_FILES.some(p=>new URL(p,self.registration.scope).pathname===u.pathname)){e.respondWith(caches.open(OCR).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const res=await fetch(e.request);if(res.ok)try{await c.put(e.request,res.clone());}catch(_){}return res;}));return;}
 if(e.request.mode==='navigate'&&(u.pathname===new URL(rootURL).pathname||u.pathname===new URL(shellURL).pathname)){
 e.respondWith((async()=>{
  const c=await caches.open(CACHE);
  if(self.navigator.onLine!==false){try{
   const res=await fetch(e.request,{cache:'no-store'});
   if(!await validShell(res))throw Error('Unexpected app shell');
   try{await c.put(shellURL,res.clone());await c.put(rootURL,res.clone());}catch(_){}
   return res;
  }catch(_){}}
  return (await c.match(shellURL))||Response.error();
 })());return;}
 e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request))||fetch(e.request)));
});
