const C='angi-v210';
const TILEC='angi-tiles-v1'; // v148: map tiles cached on phone — repeat zoom paints instantly
// v164 audit: precache the whole app shell + panel scripts/data so a
// first offline open after an update never has dead chips/panels.
const PRECACHE=['/','/index.html','/manifest.webmanifest','/css/angi.css?v=210',
 '/js/boot.js?v=210','/js/chat-core.js?v=210','/js/app.js?v=210','/js/call.js?v=210',
 '/js/movie.js?v=210','/js/yalda.js?v=210','/js/knowledge.js?v=210','/js/physics-lab.js?v=210',
 '/js/boxing.js?v=210','/js/noor.js?v=210','/js/trx.js?v=210','/js/feed.js?v=210','/js/milestones.js?v=210',
 '/data/daily.json','/data/verses.json',
 '/assets/icon-192.png','/assets/icon-512.png'];
// v210: precache ONLY the shell + today's books. Heavy data (archive/movies/
// stars/noor/trx ~1MB) used to download on every version bump and starve
// first open on weak networks; it now caches on first real use instead.
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.allSettled(PRECACHE.map(u=>c.add(u)))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!==TILEC).map(k=>caches.delete(k)))).then(()=>clients.claim()));});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
if(e.request.method!=='GET')return;
// v148 tile cache: photo/vector/label tiles are near-immutable —
// cache-first for 7 days, bounded. Live layers (clouds/rain/daily)
// are NOT cached here; they must stay fresh.
const TILE_HOSTS=['server.arcgisonline.com','tiles.openfreemap.org','basemaps.cartocdn.com','tiles.basemaps.cartocdn.com','gdi.berlin.de','geoservices.bayern.de','s3.amazonaws.com'];
if(TILE_HOSTS.includes(u.hostname)){
 e.respondWith(caches.open(TILEC).then(async c=>{
  const hit=await c.match(e.request);
  if(hit){const d=hit.headers.get('date');
   if(!d||Date.now()-Date.parse(d)<7*864e5)return hit;}
  try{const res=await fetch(e.request);
   if(res.ok){c.put(e.request,res.clone()).then(async()=>{
     const ks=await c.keys();
     if(ks.length>900)await Promise.all(ks.slice(0,ks.length-700).map(k=>c.delete(k)));
    }).catch(()=>{});}
   return res;
  }catch(err){if(hit)return hit;throw err;}
 }));return;}
if(u.origin!==self.location.origin||u.pathname.startsWith('/api/'))return;
if(e.request.mode==='navigate'||u.pathname==='/'||u.pathname==='/index.html'){
 // v210: network-first WITH a deadline. A filtered/hanging network must
 // never leave the installed app on a white screen: after 3.5s the last
 // good shell opens, and the update road refreshes it when net returns.
 e.respondWith((async()=>{const cache=await caches.open(C);const hit=await cache.match('/');
  const net=fetch(e.request).then(res=>{if(res.ok)cache.put('/',res.clone()).catch(()=>{});return res;});
  if(!hit)return net.catch(()=>caches.match('/index.html'));
  return Promise.race([net.catch(()=>hit),new Promise(r=>setTimeout(()=>r(hit),3500))]);})());return;}
if(u.pathname==='/sw.js'){e.respondWith(fetch(e.request));return;}
if(['/data/daily.json','/data/movies.json','/data/archive.json','/data/verses.json'].includes(u.pathname)){
 // v210: same deadline for books — last good copy beats a hanging fetch.
 e.respondWith((async()=>{const cache=await caches.open(C);const hit=await cache.match(u.pathname);
  const net=fetch(e.request).then(res=>{if(res.ok)cache.put(u.pathname,res.clone()).catch(()=>{});return res;});
  if(!hit)return net;
  return Promise.race([net.catch(()=>hit),new Promise(r=>setTimeout(()=>r(hit),4000))]);})());return;}
if(u.pathname.startsWith('/data/')){ // stale-while-revalidate: instant books, fresh copy behind
 e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(e.request);
  const net=fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone());return res;}).catch(()=>hit);
  return hit||net;}));return;}
// stale-while-revalidate for js/css/assets: instant, but never pinned stale forever
e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(e.request);
 const net=fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone()).catch(()=>{});return res;}).catch(()=>hit);
 return hit||net;}));});

// v139 closed-app notifications: generic text only, tap opens Our chat.
self.addEventListener('push',e=>{
 let d={title:'Angi ✿',body:'New message in Our chat',tag:'angi-chat',url:'/?chat=1'};
 try{const j=e.data&&e.data.json();if(j&&j.title)d={title:String(j.title).slice(0,60),body:String(j.body||d.body).slice(0,120),tag:'angi-chat',url:'/?chat=1'};}catch(_){}
 e.waitUntil(self.registration.showNotification(d.title,{body:d.body,tag:d.tag,icon:'/assets/icon-192.png',badge:'/assets/icon-192.png',data:{url:d.url}}));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
  for(const c of cs){if('focus' in c){try{c.navigate('/?chat=1');}catch(_){}return c.focus();}}
  return clients.openWindow('/?chat=1');
 }));
});
self.addEventListener('pushsubscriptionchange',e=>{
 // browser rotated the subscription: tell open pages to re-subscribe
 e.waitUntil(clients.matchAll({type:'window'}).then(cs=>cs.forEach(c=>c.postMessage({type:'angi-push-rotate'}))));
});
