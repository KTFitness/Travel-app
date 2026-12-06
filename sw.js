// Offline first: open instantly from the saved copy, then refresh the saved copy in the background.
// A new version of the app shows up the next time it is opened.
const CACHE='trips-v2';
const CORE=['./','./index.html','./manifest.json','./icon-180.png','./icon-192.png','./icon-512.png'];
const FONTS='https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,500..800&family=Figtree:wght@400;500;600&display=swap';

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(async c=>{
    await c.addAll(CORE);
    // Fonts are nice to have; never let them block the install.
    try{const r=await fetch(FONTS);if(r.ok){await c.put(FONTS,r.clone());
      const css=await r.text();const urls=[...css.matchAll(/url\((https:[^)]+)\)/g)].map(m=>m[1]);
      await Promise.all(urls.map(u=>fetch(u).then(f=>f.ok&&c.put(u,f)).catch(()=>{})))}}catch(err){}
  }));
  self.skipWaiting();
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

self.addEventListener('message',e=>{
  if(e.data==='status')caches.open(CACHE).then(c=>c.keys()).then(k=>e.source&&e.source.postMessage({cache:CACHE,files:k.length}));
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  const mine=url.origin===self.location.origin;
  const font=url.host==='fonts.googleapis.com'||url.host==='fonts.gstatic.com';
  if(!mine&&!font)return;
  const key=req.mode==='navigate'?'./index.html':req;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(key,{ignoreSearch:mine});
    const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(key,r.clone());return r}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    const r=await net;
    return r||c.match('./index.html')||new Response('Offline',{status:503});
  }));
});
