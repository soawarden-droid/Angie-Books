const C='angi-v138';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>clients.claim()));});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
if(e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/'))return;
if(e.request.mode==='navigate'||u.pathname==='/'||u.pathname==='/index.html'){e.respondWith(fetch(e.request).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put('/',cp));}return res;}).catch(()=>caches.match('/')));return;}
if(u.pathname==='/sw.js'){e.respondWith(fetch(e.request));return;}
if(u.pathname==='/data/daily.json'){e.respondWith(fetch(e.request).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put('/data/daily.json',cp));}return res;}).catch(()=>caches.match('/data/daily.json')));return;}
if(u.pathname.startsWith('/data/')){ // stale-while-revalidate: instant books, fresh copy behind
 e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(e.request);
  const net=fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone());return res;}).catch(()=>hit);
  return hit||net;}));return;}
// stale-while-revalidate for js/css/assets: instant, but never pinned stale forever
e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(e.request);
 const net=fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone()).catch(()=>{});return res;}).catch(()=>hit);
 return hit||net;}));});
