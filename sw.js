const C='angi-v211';
const TILEC='angi-tiles-v1'; // v148: map tiles cached on phone — repeat zoom paints instantly
// v164 audit: precache the whole app shell + panel scripts/data so a
// first offline open after an update never has dead chips/panels.
const PRECACHE=['/','/index.html','/manifest.webmanifest','/css/angi.css?v=211',
 '/js/boot.js?v=211','/js/chat-core.js?v=211','/js/app.js?v=211','/js/call.js?v=211',
 '/js/movie.js?v=211','/js/yalda.js?v=211','/js/knowledge.js?v=211','/js/physics-lab.js?v=211',
 '/js/boxing.js?v=211','/js/noor.js?v=211','/js/trx.js?v=211','/js/feed.js?v=211','/js/milestones.js?v=211',
 '/data/daily.json','/data/archive.json','/data/verses.json','/data/movies.json',
 '/data/milestones.json','/data/boxing.json','/data/noor-surahs.json','/data/trx.json','/data/real-stars.json','/data/molecules.json',
 '/assets/icon-192.png','/assets/icon-512.png'];
// v211 ROLLBACK: v210 light precache + old-cache wipe left Library/Movie/
// Noor/TRX/Sirin data off-phone, re-download on weak net = broken. Full
// v209-proven precache restored.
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
if(e.request.mode==='navigate'||u.pathname==='/'||u.pathname==='/index.html'){e.respondWith(fetch(e.request).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put('/',cp));}return res;}).catch(()=>caches.match('/')));return;}
// v211 ROLLBACK: v210 3.5s navigate race could serve stale/mixed shell
// (old index + new JS) on slow net and strand phone there. v209 network-first.
if(u.pathname==='/sw.js'){e.respondWith(fetch(e.request));return;}
if(['/data/daily.json','/data/movies.json','/data/archive.json','/data/verses.json'].includes(u.pathname)){e.respondWith(fetch(e.request).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(u.pathname,cp));}return res;}).catch(()=>caches.match(u.pathname)));return;}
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
