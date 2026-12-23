// Angi chat core helpers (v124) — pure, testable, no DOM.
// Procedure learned from Telegram random_id / Signal ticks / WhatsApp
// client_msg_id + offline outbox research (see CHAT-CORE.md).
(function(root){
 'use strict';
 function newCid(){
  try{const a=new Uint8Array(16);
   (root.crypto||require('crypto').webcrypto).getRandomValues(a);
   a[6]=(a[6]&0x0f)|0x40;a[8]=(a[8]&0x3f)|0x80;
   const h=[...a].map(b=>b.toString(16).padStart(2,'0')).join('');
   return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
  }catch(e){return 'cid-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);}
 }
 const CID_RE=/^[a-zA-Z0-9-]{8,64}$/;
 function validCid(c){return typeof c==='string'&&CID_RE.test(c);}
 // Exponential backoff with full jitter: attempt1 ~1-2s, doubling, cap 60s.
 function backoffMs(attempt,rand){
  const a=Math.max(1,parseInt(attempt,10)||1);
  const ceil=Math.min(60000,2000*Math.pow(2,a-1));
  const r=(typeof rand==='number')?rand:Math.random();
  return Math.round(ceil*(0.5+0.5*Math.min(1,Math.max(0,r))));
 }
 // Message state only moves forward: sending<failed? no — failed is a
 // side state the user can retry back to sending; sent/seen never regress.
 const RANK={sending:1,failed:1,sent:2,seen:3};
 function advanceState(cur,next){
  if(cur==='seen')return 'seen';
  if(cur==='sent'&&(next==='sending'||next==='failed'))return 'sent';
  return RANK[next]>=RANK[cur||'sending']?next:cur;
 }
 // v130 queue isolation: a stuck voice/photo must NEVER block text.
 // Dead items are skipped; ready text goes first, then ready media in
 // order; if nothing is ready, wait for the earliest retry time.
 function nextItem(queue,now){
  const q=(queue||[]).filter(it=>it&&!it.dead);
  if(!q.length)return null;
  const ready=q.filter(it=>(it.nextAt||0)<=now);
  if(ready.length){
   const text=ready.find(it=>it.payload&&it.payload.t==='text');
   return{wait:0,item:text||ready[0]};
  }
  const soon=q.reduce((a,b)=>((a.nextAt||0)<=(b.nextAt||0)?a:b));
  return{wait:Math.max(0,(soon.nextAt||0)-now),item:soon};
 }
 function dedupeQueue(queue){
  const seen=new Set(),out=[];
  for(const it of queue||[]){if(!it||!it.cid||seen.has(it.cid))continue;seen.add(it.cid);out.push(it);}
  return out;
 }
 // v124 seen receipts: a read cursor is a max_id (Telegram readHistory
 // procedure). It only ever moves forward — an empty/degraded poll, a
 // DB switch, or a reopen can never un-see a message.
 function mergeSeen(current,incoming){
  const a=Math.max(0,parseInt(current,10)||0),b=Math.max(0,parseInt(incoming,10)||0);
  return Math.max(a,b);
 }
 function tickFor(id,seenUpTo){
  const i=parseInt(id,10)||0,s=parseInt(seenUpTo,10)||0;
  return (i>0&&s>=i)?'✓✓':'✓';
 }
 // Highest OTHER-person message actually inside the viewport counts as
 // seen; messages below the fold do not. rects: [{id,sender,top,bottom}]
 function visibleSeenUpTo(rects,me,viewTop,viewBottom){
  let best=0;
  for(const r of rects||[]){
   if(!r||r.sender===me)continue;
   if(r.bottom>viewTop&&r.top<viewBottom)best=Math.max(best,parseInt(r.id,10)||0);
  }
  return best;
 }
 // v124 attachments: honest limits. Payload travels base64 in the DB
 // row; server cap 3.9M chars, Vercel request cap ~4.5MB, so a file
 // must stay <=2.8MB binary. No fake 'unlimited' promise.
 const ATTACH_MAX_BYTES=2800000;
 function attachmentKind(mime,name){
  const m=String(mime||'').toLowerCase(),n=String(name||'').toLowerCase();
  if(m.startsWith('audio/')||/\.(mp3|m4a|aac|ogg|wav|flac)$/.test(n))return 'audio';
  if(m.startsWith('video/')||/\.(mp4|mov|webm|mkv)$/.test(n))return 'video';
  if(m.startsWith('image/'))return 'photo';
  return 'file';
 }
 function attachmentOk(bytes){const b=parseInt(bytes,10)||0;return b>0&&b<=ATTACH_MAX_BYTES;}
 function formatBytes(b){b=parseInt(b,10)||0;
  if(b<1024)return b+' B';if(b<1048576)return (b/1024).toFixed(0)+' KB';
  return (b/1048576).toFixed(1)+' MB';}
 function formatDuration(sec){sec=Math.round(parseFloat(sec)||0);
  if(!sec)return '';const m=Math.floor(sec/60),s2=sec%60;
  return m+':'+String(s2).padStart(2,'0');}
 // v126 realtime delta (Telegram pts/seq procedure): the client holds a
 // cursor (last server id applied) + a state signature (seen/typing/
 // status/mood/hug/bio/pin rows). The server long-polls and answers the
 // moment a message lands OR the signature changes — no fixed-interval
 // guessing, no 3-4 message burst after a silent gap. last_active and
 // avatar are excluded: heartbeat must not wake the loop every 25s.
 function stateSig(state,deletedCount,extra){
  const rows=(Array.isArray(state)?state:[]).slice()
   .sort((a,b)=>String(a.sender)<String(b.sender)?-1:1)
   .map(r=>[r.sender,r.last_seen||0,r.typing_until||'',r.status||'',r.avatar_len||0].join(':'));
  return rows.join('|')+'#'+(parseInt(deletedCount,10)||0)+'@'+(extra||'');
 }
 // Apply a delta batch: sort by server id, drop ids at/below cursor and
 // duplicates inside the batch, return {fresh,cursor} — cursor only
 // moves forward, a replayed batch applies nothing twice.
 function mergeDelta(cursor,messages){
  let cur=Math.max(0,parseInt(cursor,10)||0);
  const seen=new Set(),fresh=[];
  const sorted=(Array.isArray(messages)?messages:[]).slice()
   .sort((a,b)=>(parseInt(a.id,10)||0)-(parseInt(b.id,10)||0));
  for(const m of sorted){
   const id=parseInt(m&&m.id,10)||0;
   if(!id||id<=cur||seen.has(id))continue;
   seen.add(id);fresh.push(m);cur=Math.max(cur,id);
  }
  return{fresh,cursor:cur};
 }
 // Next poll delay. Long-poll success = reconnect almost immediately
 // (the wait already happened server-side). Failure = jittered backoff
 // capped 15s, never the old silent 30s. Hidden tab = slow badge check.
 function pollDelayMs(opts){
  const o=opts||{};
  if(o.hidden)return 20000;
  if(o.degraded)return 5000;
  const fails=parseInt(o.fails,10)||0;
  if(fails>0){
   const ceil=Math.min(15000,1000*Math.pow(2,fails-1));
   const r=(typeof o.rand==='number')?o.rand:Math.random();
   return Math.round(ceil*(0.6+0.4*Math.min(1,Math.max(0,r))));
  }
  if(o.lowData)return 4000;
  return 120; // long-poll reconnect gap
 }
 const api={newCid,validCid,backoffMs,advanceState,nextItem,dedupeQueue,mergeSeen,tickFor,visibleSeenUpTo,ATTACH_MAX_BYTES,attachmentKind,attachmentOk,formatBytes,formatDuration,stateSig,mergeDelta,pollDelayMs};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.AngiCore=api;
})(typeof window!=='undefined'?window:globalThis);
