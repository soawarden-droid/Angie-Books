const C='angi-v219';
const TILEC='angi-tiles-v1'; // v148: map tiles cached on phone — repeat zoom paints instantly
// v212 RESCUE (white/blank screen on installed Android after v210/v211):
// first paint must never wait on a hanging network, and an update must
// never strand the phone on a shell whose ?v= assets were deleted.
// - navigate/books: network-first WITH deadline, then last good copy.
// - activate keeps the newest older angi-v* cache as asset fallback
//   (v210/v211 deleted it; a cached index then pointed at dead assets).
// - asset miss falls back to same-path copy from older cache after a
//   deadline instead of resolving undefined (= dead script = blank).
// - skipWaiting only after the CORE shell is truly cached; otherwise the
//   old working SW keeps serving instead of a half-installed rescue.
const PRECACHE=['/','/index.html','/manifest.webmanifest','/css/angi.css?v=219',
 '/js/boot.js?v=219','/js/chat-core.js?v=219','/js/app.js?v=219','/js/call.js?v=219',
 '/js/movie.js?v=219','/js/yalda.js?v=219','/js/knowledge.js?v=219','/js/physics-lab.js?v=219',
 '/js/boxing.js?v=219','/js/noor.js?v=219','/js/trx.js?v=219','/js/feed.js?v=219','/js/milestones.js?v=219','/js/war.js?v=219',
 '/data/daily.json','/data/archive.json','/data/verses.json','/data/movies.json',
 '/data/milestones.json','/data/war.json','/data/war-intel.json','/data/secret-archive.json','/data/boxing.json','/data/noor-surahs.json','/data/trx.json','/data/real-stars.json','/data/molecules.json',
 '/assets/icon-192.png','/assets/icon-512.png'];
const CORE=['/','/css/angi.css?v=219','/js/boot.js?v=219','/js/app.js?v=219'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
 const c=await caches.open(C);
 await Promise.allSettled(PRECACHE.map(u=>c.add(u)));
 const coreOk=await Promise.all(CORE.map(u=>c.match(u)));
 if(coreOk.every(Boolean))await self.skipWaiting();
})());});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 const ks=await caches.keys();
 const older=ks.filter(k=>/^angi-v\d+$/.test(k)&&k!==C)
   .sort((a,b)=>parseInt(b.slice(7))-parseInt(a.slice(7)));
 const keep=new Set([C,TILEC,older[0]].filter(Boolean)); // newest older = fallback
 await Promise.all(ks.filter(k=>!keep.has(k)).map(k=>caches.delete(k)));
 await clients.claim();
})());});
function deadline(p,ms){return Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);}
async function netFirst(req,cacheKey,ms){
 const c=await caches.open(C);
 const net=fetch(req).then(res=>{if(res.ok)c.put(cacheKey,res.clone()).catch(()=>{});return res;}).catch(()=>null);
 const fast=await deadline(net,ms);
 if(fast)return fast;
 const hit=await caches.match(cacheKey,{ignoreSearch:true});
 if(hit)return hit;
 const late=await net;
 return late||new Response('Angi is offline. Reopen when internet returns.',{status:504,headers:{'Content-Type':'text/plain'}});
}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
if(e.request.method!=='GET')return;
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
if(u.pathname==='/sw.js'){e.respondWith(fetch(e.request));return;}
if(e.request.mode==='navigate'||u.pathname==='/'||u.pathname==='/index.html'){
 e.respondWith(netFirst(e.request,'/',4000));return;}
if(['/data/daily.json','/data/movies.json','/data/archive.json','/data/verses.json','/data/war.json','/data/war-intel.json','/data/secret-archive.json'].includes(u.pathname)){
 e.respondWith(netFirst(e.request,u.pathname,4000));return;}
if(u.pathname.startsWith('/data/')){
 e.respondWith((async()=>{const hit=await caches.match(e.request,{ignoreSearch:true});
  const net=fetch(e.request).then(res=>{if(res.ok)caches.open(C).then(c=>c.put(u.pathname,res.clone())).catch(()=>{});return res;}).catch(()=>null);
  return hit||(await net)||new Response('{}',{status:504,headers:{'Content-Type':'application/json'}});})());return;}
// js/css/assets: exact copy from ANY kept cache paints instantly; on a
// miss, network gets a deadline, then same-path older copy beats blank.
e.respondWith((async()=>{
 const hit=await caches.match(e.request);
 const net=fetch(e.request).then(res=>{if(res.ok)caches.open(C).then(c=>c.put(e.request,res.clone())).catch(()=>{});return res;}).catch(()=>null);
 if(hit)return hit;
 const fast=await deadline(net,6000);
 if(fast)return fast;
 const older=await caches.match(u.pathname,{ignoreSearch:true});
 if(older)return older;
 const late=await net;
 return late||new Response('',{status:504});
})());});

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
