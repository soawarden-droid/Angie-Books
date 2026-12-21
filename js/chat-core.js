// Angi chat core helpers (v123) — pure, testable, no DOM.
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
 // FIFO: head blocks the queue (order Zain wrote = order she receives).
 function nextItem(queue,now){
  if(!queue||!queue.length)return null;
  const head=queue[0];
  if((head.nextAt||0)>now)return{wait:(head.nextAt||0)-now,item:head};
  return{wait:0,item:head};
 }
 function dedupeQueue(queue){
  const seen=new Set(),out=[];
  for(const it of queue||[]){if(!it||!it.cid||seen.has(it.cid))continue;seen.add(it.cid);out.push(it);}
  return out;
 }
 const api={newCid,validCid,backoffMs,advanceState,nextItem,dedupeQueue};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.AngiCore=api;
})(typeof window!=='undefined'?window:globalThis);
