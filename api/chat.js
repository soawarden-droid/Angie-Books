// Angi v210 weak-network rescue (was v185) chat garbage-render fix
// Angi v180
const crypto=require('crypto');
const BLOB="/pQf3Q1x/z/FCzwPYsv5S5C34vR3DsBsNyZAZE0DxnA2COv3InwasI0w4GkdpqXuJNvtMqqzmUZ4f1LDvMgjuuO86LIAS0Xn5lzDH4KYaojBDHoian0INi78yhNcI+usWDSh00vUeufEpJnC/iR08UQfZOYvHva9XybbtJy6hGOj5e+HgybQRNWlNIApU2WMb8/0b6glhUs0W64FUzkM+ZdC2VX81SgmS0oPbfaOPkxfJ9qBhYeiNCAWecRxOV3qF+c5Kz1uLLeytWml";
const CODE_HASH="41769ec600c038324bb55b308db4101ad2b4e913be8ba591e6347627d6fc135d";
let _dbUrlCache=null;
function dbUrl(code){
 if(_dbUrlCache)return _dbUrlCache;
 const raw=Buffer.from(BLOB,'base64');const salt=raw.subarray(0,16),nonce=raw.subarray(16,28),ct=raw.subarray(28);
 const key=crypto.pbkdf2Sync(code,salt,200000,32,'sha256');
 const decipher=crypto.createDecipheriv('aes-256-gcm',key,nonce);
 decipher.setAuthTag(ct.subarray(ct.length-16));
 _dbUrlCache=Buffer.concat([decipher.update(ct.subarray(0,ct.length-16)),decipher.final()]).toString();return _dbUrlCache;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// v115: safe diagnostic category from a DB error — codes/category ONLY,
// never raw message/host/connection text in any response.
function dbCategory(e){
 const m=String((e&&e.message)||'').toLowerCase(),c=String((e&&e.pgCode)||'');
 if(/quota|compute.*(limit|exceed)|exceeded.*(quota|limit)|suspend|disabled|inactive/.test(m))return 'quota';
 if(c==='28P01'||c==='28000'||/password authentication|authentication failed|invalid authorization/.test(m))return 'auth';
 if(c==='42P01'||/relation .* does not exist/.test(m))return 'no-table';
 if(c==='42703'||/column .* does not exist/.test(m))return 'no-column';
 if(c==='53300'||/too many connections|remaining connection slots/.test(m))return 'connections';
 if(c==='57P03'||/starting up|not yet accepting/.test(m))return 'waking';
 if(/abort|timeout|timed out/.test(m))return 'timeout';
 if(/fetch failed|econn|enotfound|network|socket/.test(m))return 'connection';
 if(e&&e.status===401||e&&e.status===403)return 'auth';
 if(e&&e.status===404)return 'no-endpoint';
 if(e&&e.status===429)return 'quota';
 return 'db';
}
function dbDiag(e){return e?{dbStatus:e.status||0,dbCode:e.pgCode||'',category:dbCategory(e)}:{dbStatus:0,dbCode:'',category:'db'};}
// v118: Neon console copy can be `psql 'postgresql://...-pooler...?channel_binding=require'`.
// The HTTP /sql endpoint needs the DIRECT host (strip -pooler); channel_binding
// breaks the HTTP proxy parser. Normalize every URL before use. Never logged.
function cleanDbUrl(raw){
 let u=String(raw||'').trim();
 const m=u.match(/postgres(?:ql)?:\/\/[^\s'"]+/); if(m)u=m[0];
 u=u.replace(/^['"]|['"]$/g,'');
 try{const x=new URL(u);
  x.hostname=x.hostname.replace('-pooler.','.');
  x.searchParams.delete('channel_binding');
  return x.toString();
 }catch(e){return u;}
}
function dbUrlShape(raw){
 const u=String(raw||'');
 let parseable=false,pooled=false,channelBinding=false,masked=false;
 try{const x=new URL((u.match(/postgres(?:ql)?:\/\/[^\s'"]+/)||[u])[0]);
  parseable=true;pooled=x.hostname.includes('-pooler.');
  channelBinding=x.searchParams.has('channel_binding');
  masked=/\u2022|\*{3}|xxxx/i.test(decodeURIComponent(x.password||''));
 }catch(e){}
 let userLen=0,passLen=0,dbLen=0,hostLabels=0,sslmode=false;
 try{const x=new URL((u.match(/postgres(?:ql)?:\/\/[^\s'"]+/)||[u])[0]);
  userLen=decodeURIComponent(x.username||'').length;
  passLen=decodeURIComponent(x.password||'').length;
  dbLen=x.pathname.replace(/^\//,'').length;
  hostLabels=x.hostname.split('.').length;sslmode=x.searchParams.has('sslmode');
 }catch(e){}
 return{present:!!u.trim(),parseable,pooled,channelBinding,masked,userLen,passLen,dbLen,hostLabels,sslmode,
  psqlPrefix:/^\s*psql\b/.test(u),quoted:/^\s*['"]/.test(u)};
}
async function sql(rawUrl,query,params,opts){
 const url=cleanDbUrl(rawUrl);
 const host=new URL(url).hostname;
 const attempts=(opts&&opts.attempts)||2,timeoutMs=(opts&&opts.timeoutMs)||6000;
 let lastErr=null;
 // v111 retry transient; v115 bounded: per-attempt timeout so a hanging
 // DB can never leave send stuck on 'sending...' or blow the function limit.
 for(let attempt=0;attempt<attempts;attempt++){
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),timeoutMs);
  try{
   // v119: Neon HTTP endpoint variants — direct host first, then the
   // regional api. host the official driver derives. 400/404 on one
   // variant = query never ran, safe to try the next.
   const hosts=[host];
   if(host.startsWith('ep-'))hosts.push('api.'+host.split('.').slice(1).join('.'));
   let r=null;
   for(const h of hosts){
    r=await fetch('https://'+h+'/sql',{method:'POST',signal:ctl.signal,headers:{'Neon-Connection-String':url,'Content-Type':'application/json'},body:JSON.stringify({query,params})});
    if(r.ok||![400,404].includes(r.status))break;
   }
   if(r.ok)return r.json();
   let detail='',pgCode='';try{const j=await r.json();pgCode=String(j.code||'').slice(0,12);detail=String((j.code?j.code+' ':'')+(j.message||j.error||'')).slice(0,160);}catch(e){}
   lastErr=new Error('db '+r.status+(detail?' '+detail:''));lastErr.status=r.status;lastErr.pgCode=pgCode;
   if(![429,500,502,503,504].includes(r.status))throw lastErr;
  }catch(e){lastErr=e;if(e&&e.status&&![429,500,502,503,504].includes(e.status))throw e;}
  finally{clearTimeout(to);}
  if(attempt<attempts-1)await sleep(600);
 }
 throw lastErr||new Error('db unavailable');
}

// v116 dual-home: old Neon project quota-suspended (402). If a second free
// DB is configured (ANGI_DB2_URL env, set once in Vercel), fall back to it
// while old is down; old messages stay untouched for merge after reset.
// v127 PIN: once DB2 is configured it is THE database until a deliberate
// merge+cutover. Auto-flip-back when DB1 quota resets would hide every
// DB2 message/drawing (bare BIGSERIAL cursors collide across DBs) and
// per-instance probe caches split traffic across both DBs. DB1 old
// messages stay untouched for the owed merge-read; never auto-return.
async function pickUrl(code){
 const db2=cleanDbUrl(process.env.ANGI_DB2_URL||'');
 if(db2)return db2;
 return dbUrl(code);
}
let coreReadyHosts=new Set(),coreEnsureP={};
async function ensureCore(url){
 const _h=new URL(url).hostname;if(coreReadyHosts.has(_h))return;
 if(coreEnsureP[_h])return coreEnsureP[_h];
 coreEnsureP[_h]=ensureCoreInner(url,_h).catch(e=>{delete coreEnsureP[_h];throw e;});
 return coreEnsureP[_h];
}
async function ensureCoreInner(url,_h){
 // v203 fast path: tables already exist in production. One probe query
 // instead of ~12 DDL round-trips on every cold serverless instance,
 // which made sends slow and burned DB compute. DDL below still repairs
 // a fresh/missing schema.
 try{const probe=await sql(url,"SELECT (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='angi_chat' AND column_name IN ('client_id','rev'))::int AS cols,to_regclass('public.angi_chat_state') IS NOT NULL AS state,to_regclass('public.angi_chat_deleted') IS NOT NULL AS deleted,to_regclass('public.angi_chat_reads') IS NOT NULL AS reads",[],{attempts:1,timeoutMs:6000});
  const r=(probe.rows&&probe.rows[0])||{};
  if(r.cols>=2&&r.state&&r.deleted&&r.reads){coreReadyHosts.add(_h);return;}}catch(e){if(dbCategory(e)==='quota'||dbCategory(e)==='auth')throw e;}
 // v111 self-repair: a missing table/column in an extra must never 500 login.
 await sql(url,'CREATE TABLE IF NOT EXISTS angi_chat(id BIGSERIAL PRIMARY KEY,sender TEXT NOT NULL,body TEXT NOT NULL,created_at TIMESTAMPTZ DEFAULT now())',[]);
 await sql(url,'CREATE TABLE IF NOT EXISTS angi_chat_state(sender TEXT PRIMARY KEY,last_seen BIGINT DEFAULT 0,seen_at TIMESTAMPTZ,typing_until TIMESTAMPTZ,avatar TEXT,status TEXT,last_active TIMESTAMPTZ)',[]);
 for(const col of ['last_seen BIGINT DEFAULT 0','seen_at TIMESTAMPTZ','typing_until TIMESTAMPTZ','avatar TEXT','status TEXT','last_active TIMESTAMPTZ'])
  await sql(url,'ALTER TABLE angi_chat_state ADD COLUMN IF NOT EXISTS '+col,[]);
 await sql(url,'CREATE TABLE IF NOT EXISTS angi_chat_deleted(id BIGINT PRIMARY KEY)',[]);
 // v187 per-message seen time (Zain: tap message, exact seen time like Telegram)
 try{await sql(url,'CREATE TABLE IF NOT EXISTS angi_chat_reads(reader TEXT NOT NULL,msg_id BIGINT NOT NULL,seen_at TIMESTAMPTZ DEFAULT now(),PRIMARY KEY(reader,msg_id))',[]);
  await sql(url,'CREATE INDEX IF NOT EXISTS angi_chat_reads_msg_idx ON angi_chat_reads(msg_id)',[]);}catch(e){console.error('angi reads ensure',e&&e.message);}
 // v123 client message id: additive, old rows keep client_id NULL.
 try{await sql(url,'ALTER TABLE angi_chat ADD COLUMN IF NOT EXISTS rev BIGINT DEFAULT 0',[]);}catch(e){}
 try{await sql(url,'ALTER TABLE angi_chat ADD COLUMN IF NOT EXISTS client_id TEXT',[]);
  await sql(url,'CREATE UNIQUE INDEX IF NOT EXISTS angi_chat_client_id_uniq ON angi_chat(sender,client_id) WHERE client_id IS NOT NULL',[]);}catch(e){console.error('angi cid ensure',e&&e.message);}
 coreReadyHosts.add(_h);
}
const _readyHosts={draw:new Set(),capsule:new Set(),journal:new Set(),sky:new Set(),gps:new Set(),read:new Set(),call:new Set(),push:new Set()};
function _hostOf(u){try{return new URL(cleanDbUrl(u)).hostname;}catch(e){return '';}}
async function ensureCapsule(url){const _h=_hostOf(url);if(_readyHosts.capsule.has(_h))return;await sql(url,'CREATE TABLE IF NOT EXISTS angi_capsule(id BIGSERIAL PRIMARY KEY,sender TEXT NOT NULL,text TEXT NOT NULL,open_at TIMESTAMPTZ NOT NULL,opened BOOLEAN DEFAULT false,created_at TIMESTAMPTZ DEFAULT now())',[]);
 try{await sql(url,'ALTER TABLE angi_capsule ADD COLUMN IF NOT EXISTS cid TEXT',[]);
  await sql(url,'CREATE UNIQUE INDEX IF NOT EXISTS angi_capsule_cid_uniq ON angi_capsule(sender,cid) WHERE cid IS NOT NULL',[]);}catch(e){console.error('angi capsule cid ensure',e&&e.message);}
 _readyHosts.capsule.add(_h);}
async function ensureDraw(url){const _h=_hostOf(url);if(_readyHosts.draw.has(_h))return;await sql(url,'CREATE TABLE IF NOT EXISTS angi_draw(id BIGSERIAL PRIMARY KEY,sender TEXT NOT NULL,stroke TEXT NOT NULL,created_at TIMESTAMPTZ DEFAULT now())',[]);
 // v125 chunk client-id dedupe: retry after timeout-after-insert returns
 // the original row instead of duplicating chunk points on the board.
 try{await sql(url,'ALTER TABLE angi_draw ADD COLUMN IF NOT EXISTS stroke_cid TEXT',[]);
  await sql(url,'CREATE UNIQUE INDEX IF NOT EXISTS angi_draw_cid_uniq ON angi_draw(sender,stroke_cid) WHERE stroke_cid IS NOT NULL',[]);}catch(e){console.error('angi draw cid ensure',e&&e.message);}
 _readyHosts.draw.add(_h);}
async function ensureJournal(url){const _h=_hostOf(url);if(_readyHosts.journal.has(_h))return;await sql(url,'CREATE TABLE IF NOT EXISTS angi_journal(id BIGSERIAL PRIMARY KEY,kind TEXT NOT NULL,sender TEXT NOT NULL,title TEXT DEFAULT \'\',text TEXT NOT NULL,mood TEXT DEFAULT \'\',media TEXT DEFAULT \'\',created_at TIMESTAMPTZ DEFAULT now())',[]);await sql(url,"ALTER TABLE angi_journal ADD COLUMN IF NOT EXISTS media TEXT DEFAULT ''",[]);_readyHosts.journal.add(_h);}
async function ensureSky(url){const _h=_hostOf(url);if(_readyHosts.sky.has(_h))return;await sql(url,'CREATE TABLE IF NOT EXISTS angi_sky(id BIGSERIAL PRIMARY KEY,sender TEXT NOT NULL,x REAL NOT NULL,y REAL NOT NULL,created_at TIMESTAMPTZ DEFAULT now())',[]);await sql(url,"ALTER TABLE angi_sky ADD COLUMN IF NOT EXISTS obj TEXT DEFAULT ''",[]);_readyHosts.sky.add(_h);}
// v87 Sirin GPS: server stores ONLY locked text (AES-GCM ciphertext made on
// the phone from the shared secret code). No readable coordinates ever reach
// the server, the database, or logs. Latest dot per person only; deleted on
// Stop and after 5 minutes of silence. No history.
async function ensureGps(url){const _h=_hostOf(url);if(_readyHosts.gps.has(_h))return;await sql(url,'CREATE TABLE IF NOT EXISTS angi_gps(sender TEXT PRIMARY KEY,iv TEXT NOT NULL,ct TEXT NOT NULL,updated_at TIMESTAMPTZ DEFAULT now())',[]);_readyHosts.gps.add(_h);}
// v108 Read Together: one live row per person — book id, paragraph, leader.
async function ensureRead(url){const _h=_hostOf(url);if(_readyHosts.read.has(_h))return;await sql(url,'CREATE TABLE IF NOT EXISTS angi_read(sender TEXT PRIMARY KEY,book TEXT NOT NULL,para INT DEFAULT 0,frac REAL DEFAULT 0,leader BOOLEAN DEFAULT false,updated_at TIMESTAMPTZ DEFAULT now())',[]);_readyHosts.read.add(_h);}

// v131 voice call (Zain order 2026-12-23): WebRTC audio only, two people.
// Signaling rides the existing authenticated chat API + DB2 — offer /
// answer / trickle ICE rows, call state ringing/accepted/declined/ended/
// missed/busy. Media is peer-to-peer DTLS-SRTP (encrypted by WebRTC);
// the server never sees audio. STUN always; TURN from env if Zain ever
// adds his own, else the public OpenRelay TURN as best-effort fallback
// (shared public credentials can be rate-limited/revoked — honest limit,
// direct/STUN paths are tried first by ICE anyway).
async function ensureCall(url){const _h=_hostOf(url);if(_readyHosts.call.has(_h))return;
 await sql(url,'CREATE TABLE IF NOT EXISTS angi_call(id TEXT PRIMARY KEY,caller TEXT NOT NULL,callee TEXT NOT NULL,state TEXT NOT NULL,offer TEXT,answer TEXT,seq INT DEFAULT 1,end_reason TEXT DEFAULT \'\',duration_sec INT DEFAULT 0,created_at TIMESTAMPTZ DEFAULT now(),updated_at TIMESTAMPTZ DEFAULT now(),answered_at TIMESTAMPTZ,ended_at TIMESTAMPTZ)',[]);
 try{await sql(url,"ALTER TABLE angi_call ADD COLUMN IF NOT EXISTS hold_by TEXT DEFAULT ''",[]);}catch(e){}
 await sql(url,'CREATE TABLE IF NOT EXISTS angi_call_ice(id BIGSERIAL PRIMARY KEY,call_id TEXT NOT NULL,sender TEXT NOT NULL,seq INT DEFAULT 1,candidate TEXT NOT NULL,created_at TIMESTAMPTZ DEFAULT now())',[]);
 try{await sql(url,'CREATE INDEX IF NOT EXISTS angi_call_ice_idx ON angi_call_ice(call_id,id)',[]);}catch(e){}
 _readyHosts.call.add(_h);}
function cleanCallId(v){return (typeof v==='string'&&/^[a-zA-Z0-9-]{8,64}$/.test(v))?v:null;}
function cleanSdp(v,wantType){
 if(!v||typeof v!=='object'||v.type!==wantType||typeof v.sdp!=='string')return null;
 const sdp=v.sdp.slice(0,30000);
 if(!sdp.startsWith('v=0')||!/(^|\n)m=audio /.test(sdp)||/(^|\n)m=video /.test(sdp))return null;
 return {type:wantType,sdp};}
function cleanIce(v){
 if(!v||typeof v!=='object'||typeof v.candidate!=='string')return null;
 const c=v.candidate.slice(0,1000);
 if(c&&!/^candidate:/.test(c))return null;
 return {candidate:c,sdpMid:typeof v.sdpMid==='string'?v.sdpMid.slice(0,32):null,
  sdpMLineIndex:Number.isInteger(v.sdpMLineIndex)?v.sdpMLineIndex:0,
  usernameFragment:typeof v.usernameFragment==='string'?v.usernameFragment.slice(0,64):null};}
function callIceServers(){
 const servers=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
 const tu=String(process.env.ANGI_TURN_URLS||'').split(',').map(x=>x.trim()).filter(x=>/^turns?:/.test(x));
 if(tu.length&&process.env.ANGI_TURN_USERNAME&&process.env.ANGI_TURN_CREDENTIAL){
  servers.push({urls:tu,username:process.env.ANGI_TURN_USERNAME,credential:process.env.ANGI_TURN_CREDENTIAL});
  return{iceServers:servers,turn:'own'};}
 servers.push({urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turns:openrelay.metered.ca:443?transport=tcp'],
  username:'openrelayproject',credential:'openrelayproject'});
 return{iceServers:servers,turn:'public-best-effort'};}
// Pure state machine (harness-tested): returns next state or null = reject.
function nextCallState(cur,event,actor,caller,callee){
 const terminal=['declined','ended','missed','busy','failed'];
 if(terminal.includes(cur))return null;
 if(event==='accept')return(cur==='ringing'&&actor===callee)?'accepted':null;
 if(event==='decline')return(cur==='ringing'&&actor===callee)?'declined':null;
 if(event==='busy')return(cur==='ringing'&&actor===callee)?'busy':null;
 if(event==='timeout')return(cur==='ringing')?'missed':null;
 if(event==='end'){
  if(cur==='accepted'&&(actor===caller||actor===callee))return'ended';
  if(cur==='ringing'&&actor===caller)return'missed'; // caller cancelled
  if(cur==='ringing'&&actor===callee)return'declined';
  return null;}
 if(event==='fail')return'failed';
 return null;}
async function expireStaleCalls(url){
 try{await sql(url,"UPDATE angi_call SET state='missed',end_reason='timeout',ended_at=now(),updated_at=now() WHERE state='ringing' AND updated_at<now()-interval '45 seconds'",[]);
 await sql(url,"UPDATE angi_call SET state='ended',end_reason='lost',ended_at=now(),updated_at=now() WHERE state='accepted' AND updated_at<now()-interval '120 seconds'",[]);}catch(e){}}
function publicCall(r,me){
 if(!r)return null;
 return{id:r.id,caller:r.caller,callee:r.callee,state:r.state,seq:parseInt(r.seq)||1,
  offer:(me===r.callee&&r.offer)?safeJson(r.offer):null,
  answer:(me===r.caller&&r.answer)?safeJson(r.answer):null,
  endReason:r.end_reason||'',holdBy:r.hold_by||'',durationSec:parseInt(r.duration_sec)||0,
  createdAt:r.created_at,updatedAt:r.updated_at,answeredAt:r.answered_at,endedAt:r.ended_at};}
function safeJson(t){try{return JSON.parse(t);}catch(e){return null;}}

function cleanReadState(b){
 if(!b||typeof b.book!=='string')return null;
 const book=b.book.replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,160);
 if(!book)return null;
 const para=Math.min(5000,Math.max(0,parseInt(b.para,10)||0));
 let frac=parseFloat(b.frac); if(!isFinite(frac))frac=0; frac=Math.min(1,Math.max(0,frac));
 return {book,para,frac,leader:b.leader===true};
}
function gpsValidSealed(iv,ct){
 return typeof iv==='string'&&typeof ct==='string'
  &&/^[A-Za-z0-9+/=]{8,64}$/.test(iv)&&/^[A-Za-z0-9+/=]{16,512}$/.test(ct);}

// v100 draw stroke cleaning (exported for harness tests). A stamp is a
// planet/heart placed by tap; a pen stroke is normalized points.
const DRAW_STAMP_NAMES=['earth','moon','jupiter','saturn','sun','star','heart','rocket'];
function cleanDrawStroke(st){
 if(!st||!Array.isArray(st.pts)||!st.pts.length||st.pts.length>600)return null;
 const pts=st.pts.map(pt=>[Math.min(1,Math.max(0,parseFloat(pt[0])||0)),Math.min(1,Math.max(0,parseFloat(pt[1])||0))]);
 let clean;
 if(DRAW_STAMP_NAMES.includes(st.stamp)){
  clean={stamp:st.stamp,s:Math.min(0.3,Math.max(0.05,parseFloat(st.s)||0.16)),pts:[pts[0]]};
 }else{
  clean={c:/^#[0-9a-fA-F]{6}$/.test(st.c||'')?st.c:'#ff8fb8',
   w:Math.min(0.05,Math.max(0.002,parseFloat(st.w)||0.012)),pts};
 }
 if(typeof st.gid==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(st.gid))clean.gid=st.gid;
 if(typeof st.cid==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(st.cid))clean.cid=st.cid;
 return clean;
}
function stripHeavy(row){try{const p=JSON.parse(row.body);if((p.t==='photo'||p.t==='voice')&&p.d){delete p.d;return{...row,body:JSON.stringify(p)};}}catch(e){}return row;}
// v113: never pull photo/voice base64 out of Neon just to strip it in JS;
// only the newest `keep` heavy payloads travel, rest tap-to-load.
// v114 ROOT FIX: v113 stripped with (body::jsonb-'d') — ONE malformed or
// truncated heavy body in the window makes that cast throw, the whole
// core query 500s, and the lite fallback casts the same rows so it fails
// too (E500-core-messages on Zain's phone, reproduced in PGlite). Also
// left(body,12) throws if body is a jsonb column. So: NO jsonb cast and
// NO bare left(body) anywhere on the open path. Stripped heavy rows get a
// synthetic placeholder body built by string ops only, preserving react/
// exp extracted by regex from the last 2000 chars (they sit after `d`).
const HEAVY_TYPES=['photo','voice','audio','video','file'];
const HEAVY="((left(body::text,20) LIKE '{\"t\":\"photo\"%' OR left(body::text,20) LIKE '{\"t\": \"photo\"%'"
 +" OR left(body::text,20) LIKE '{\"t\":\"voice\"%' OR left(body::text,20) LIKE '{\"t\": \"voice\"%'"
 +" OR left(body::text,20) LIKE '{\"t\":\"audio\"%' OR left(body::text,20) LIKE '{\"t\":\"video\"%'"
 +" OR left(body::text,20) LIKE '{\"t\":\"file\"%'"
 +" OR (left(body::text,8)='{\"cid\":\"' AND (left(body::text,200) LIKE '%\"t\":\"photo\"%' OR left(body::text,200) LIKE '%\"t\":\"voice\"%'" 
 +" OR left(body::text,200) LIKE '%\"t\":\"audio\"%' OR left(body::text,200) LIKE '%\"t\":\"video\"%'"
 +" OR left(body::text,200) LIKE '%\"t\":\"file\"%')))"
 // jsonb column: keys reordered, {"d": "data:...", "t": "photo"} — t near end
 +" OR (left(body::text,9)='{\"d\": \"da' AND (right(body::text,3000) LIKE '%\"t\": \"photo\"%'"
 +" OR right(body::text,3000) LIKE '%\"t\": \"voice\"%' OR right(body::text,3000) LIKE '%\"t\": \"audio\"%'" 
 +" OR right(body::text,3000) LIKE '%\"t\": \"video\"%' OR right(body::text,3000) LIKE '%\"t\": \"file\"%'" 
 +" OR right(body::text,3000) LIKE '%\"th\":%')))";
function placeholder(withThumb){
 return "('{\"t\":\"'||(CASE"
 +" WHEN left(body::text,200) LIKE '%\"t\":\"audio\"%' OR right(body::text,3000) LIKE '%\"t\": \"audio\"%' THEN 'audio'"
 +" WHEN left(body::text,200) LIKE '%\"t\":\"video\"%' OR right(body::text,3000) LIKE '%\"t\": \"video\"%' THEN 'video'"
 +" WHEN left(body::text,200) LIKE '%\"t\":\"file\"%' OR right(body::text,3000) LIKE '%\"t\": \"file\"%' THEN 'file'"
 +" WHEN left(body::text,200) LIKE '%photo%' OR right(body::text,3000) LIKE '%\"t\": \"photo\"%' THEN 'photo' ELSE 'voice' END)"
 +"||'\",\"d\":\"\"'"
 +"||COALESCE(',\"cid\":\"'||(regexp_match(left(body::text,300),'\"cid\": ?\"([a-zA-Z0-9-]{8,64})\"'))[1]||'\"','')"
 +"||COALESCE(',\"react\":'||(regexp_match(right(body::text,2000),'\"react\": ?(\\{[^{}]*\\})'))[1],'')"
 +"||COALESCE(',\"exp\":'||(regexp_match(right(body::text,2000),'\"exp\": ?([0-9]{10,})'))[1],'')"
 +"||COALESCE(',\"w\":'||(regexp_match(right(body::text,2000),'\"w\": ?([0-9]{1,5})'))[1],'')"
 +"||COALESCE(',\"h\":'||(regexp_match(right(body::text,2000),'\"h\": ?([0-9]{1,5})'))[1],'')"
 +"||COALESCE(',\"n\":\"'||(regexp_match(right(body::text,3000),'\"n\": ?\"([^\"]{1,120})\"'))[1]||'\"','')"
 +"||COALESCE(',\"sz\":'||(regexp_match(right(body::text,3000),'\"sz\": ?([0-9]{1,9})'))[1],'')"
 +"||COALESCE(',\"dur\":'||(regexp_match(right(body::text,3000),'\"dur\": ?([0-9]{1,6})'))[1],'')"
 +"||COALESCE(',\"mime\":\"'||(regexp_match(right(body::text,3000),'\"mime\": ?\"([a-z0-9.+-]+/[a-z0-9.+-]+)\"'))[1]||'\"','')"
 +(withThumb?"||COALESCE(',\"th\":\"'||(regexp_match(body::text,'\"th\": ?\"(data:image/[a-z]+;base64,[A-Za-z0-9+/=]+)\"'))[1]||'\"','')":"")
 +"||'}')";
}
const PLACEHOLDER=placeholder(false);
const PLACEHOLDER_THUMB=placeholder(true);
function listQuery(where,order,lim,keep){
 const inner='SELECT id,sender::text AS sender,body::text AS body,created_at,('+HEAVY+') AS heavy FROM angi_chat '+where+' ORDER BY '+order+' LIMIT '+lim;
 return 'SELECT id,sender,created_at,CASE WHEN heavy AND keep_rank>'+keep
  +' THEN '+PLACEHOLDER_THUMB+' ELSE body END AS body FROM ('
  +'SELECT *,SUM(CASE WHEN heavy THEN 1 ELSE 0 END) OVER (ORDER BY id DESC) AS keep_rank FROM ('+inner+') b) r ORDER BY id ASC';
}
function metaQuery(){
 return 'SELECT id,sender::text AS sender,created_at,CASE WHEN '+HEAVY+' THEN '+PLACEHOLDER
  +' ELSE left(body::text,20000) END AS body FROM angi_chat ORDER BY id DESC LIMIT 60';
}
// v114 tier-2: no window function, no payloads at all — every heavy row is
// a placeholder, text capped. Tier-3: does not even reference body.
function simpleQuery(after,lim){
 return 'SELECT id,sender::text AS sender,created_at,CASE WHEN '+HEAVY+' THEN '+PLACEHOLDER
  +' ELSE left(body::text,20000) END AS body FROM angi_chat'
  +(after>0?' WHERE id>$1::bigint ORDER BY id ASC':' ORDER BY id DESC')+' LIMIT '+lim;
}
function bareQuery(after){
 return "SELECT id,sender::text AS sender,created_at,'{\"t\":\"text\",\"d\":\"\"}' AS body FROM angi_chat"
  +(after>0?' WHERE id>$1::bigint ORDER BY id ASC':' ORDER BY id DESC')+' LIMIT 20';
}
// v114: chat open must NEVER 500. Three query tiers, then degraded empty
// (client retries, poll refills) instead of an error card.
async function fetchCoreMessages(sqlFn,url,after,lim,keep,ensureFn){
 const params=after>0?[after]:[],one={attempts:1,timeoutMs:6000};
 let lastErr=null;
 try{
  const d=after===0?await sqlFn(url,listQuery('','id DESC',lim,keep),[],one)
   :await sqlFn(url,listQuery('WHERE id>$1::bigint','id ASC',lim,keep),params,one);
  return{rows:d.rows||[],tier:1,degraded:false};
 }catch(e1){
  lastErr=e1;console.error('angi core tier1',e1&&e1.message);
  if(ensureFn&&/42P01|42703|does not exist/i.test(String(e1&&e1.message||''))){
   try{await ensureFn(url);
    const d=after===0?await sqlFn(url,listQuery('','id DESC',lim,keep),[],one)
     :await sqlFn(url,listQuery('WHERE id>$1::bigint','id ASC',lim,keep),params,one);
    return{rows:d.rows||[],tier:1,degraded:false};
   }catch(e){lastErr=e;console.error('angi core tier1-repair',e&&e.message);}
  }
 }
 // v115: DB itself down/rejecting (auth/quota/endpoint/connection) — tiers
 // 2/3 hit the same DB and only burn the function clock. Fail fast with
 // a safe diag so the phone shows WHY, not an empty 'first word' chat.
 if(['auth','quota','no-endpoint','connection','connections'].includes(dbCategory(lastErr)))
  return{rows:[],tier:0,degraded:true,diag:dbDiag(lastErr)};
 try{
  const d=await sqlFn(url,simpleQuery(after,lim),params,one);
  const rows=d.rows||[];if(after===0)rows.reverse();
  return{rows,tier:2,degraded:true,diag:dbDiag(lastErr)};
 }catch(e2){lastErr=e2;console.error('angi core tier2',e2&&e2.message);}
 try{
  const d=await sqlFn(url,bareQuery(after),params,one);
  const rows=d.rows||[];if(after===0)rows.reverse();
  return{rows,tier:3,degraded:true,diag:dbDiag(lastErr)};
 }catch(e3){console.error('angi core tier3',e3&&e3.message);
  return{rows:[],tier:0,degraded:true,diag:dbDiag(e3)};}
}
// v115 send path + v123 idempotent insert: same (sender,cid) retry
// returns the ORIGINAL row, never a second copy (Telegram random_id
// procedure). Missing table self-repairs once. Never deletes anything.
function cleanCid(body){
 try{const p=JSON.parse(String(body));const c=p&&p.cid;
  return (typeof c==='string'&&/^[a-zA-Z0-9-]{8,64}$/.test(c))?c:null;}catch(e){return null;}
}
async function insertMessage(sqlFn,url,sender,body,ensureFn){
 const cid=cleanCid(body);
 const attempt=async()=>{
  if(!cid){
   const d=await sqlFn(url,'INSERT INTO angi_chat(sender,body) VALUES($1,$2) RETURNING id,sender,body,created_at',[sender,String(body)]);
   return d.rows[0];
  }
  const d=await sqlFn(url,'INSERT INTO angi_chat(sender,body,client_id) VALUES($1,$2,$3) ON CONFLICT (sender,client_id) WHERE client_id IS NOT NULL DO NOTHING RETURNING id,sender,body,created_at',[sender,String(body),cid]);
  if(d.rows&&d.rows.length)return d.rows[0];
  const ex=await sqlFn(url,'SELECT id,sender,body,created_at FROM angi_chat WHERE sender=$1 AND client_id=$2',[sender,cid]);
  if(ex.rows&&ex.rows.length)return ex.rows[0];
  throw new Error('insert conflict without row');
 };
 try{return await attempt();}
 catch(e){
  if(ensureFn&&(dbCategory(e)==='no-table'||dbCategory(e)==='no-column')){
   await ensureFn(url);return attempt();
  }
  throw e;
 }
}
// v187: one statement — prev cursor snapshot, monotonic cursor update, and
// a per-message read row (exact seen_at) for every other-person message in
// (prev, new]. Replays/backward cursors insert nothing; ON CONFLICT keeps
// the FIRST seen time forever.
const SEEN_SQL=`WITH prev AS (SELECT COALESCE((SELECT last_seen FROM angi_chat_state WHERE sender=$1),0) AS v),
upd AS (INSERT INTO angi_chat_state(sender,last_seen,seen_at,last_active)
 VALUES($1,$2::bigint,CASE WHEN $2::bigint>0 THEN now() END,now())
 ON CONFLICT(sender) DO UPDATE SET
  seen_at=CASE WHEN $2::bigint>angi_chat_state.last_seen THEN now() ELSE angi_chat_state.seen_at END,
  last_seen=GREATEST(angi_chat_state.last_seen,$2::bigint),last_active=now()
 RETURNING last_seen,seen_at,last_active),
ins AS (INSERT INTO angi_chat_reads(reader,msg_id,seen_at)
 SELECT $1,m.id,now() FROM angi_chat m,prev
 WHERE m.sender<>$1 AND m.id>prev.v AND m.id<=$2::bigint
 ON CONFLICT(reader,msg_id) DO NOTHING RETURNING msg_id)
SELECT last_seen,seen_at,last_active,(SELECT COUNT(*)::int FROM ins) AS reads_added FROM upd`;
// v127 merge-history (Zain approved): DB1 old + DB2 new = ONE timeline.
// Writes stay pinned to DB2; DB1 is read-only here, neither DB deleted.
// Old ids are offset negative (id-1e9) so client id-order = chronology
// (all DB1 era precedes DB2 era), DB2 cursor/seen stay untouched, and
// old-message actions route back to DB1 by sign. While DB1 is quota-
// suspended the read fails fast (cached 5 min) and chat opens on DB2
// alone; when DB1 is readable again the old timeline auto-includes on
// next enter. Dedupe by cid, then sender+body+minute (flip-era resends).
const OLD_OFFSET=1000000000;
let _oldCache={at:0,rows:null,info:null};
function mergeTimelines(oldRows,newRows){
 const seenCid=new Set(),seenKey=new Set(),out=[];
 const keyOf=m=>{try{const p=JSON.parse(m.body);if(p.cid)return'cid:'+p.cid;}catch(e){}
  return m.sender+'|'+String(m.body).slice(0,200)+'|'+String(m.created_at||'').slice(0,16);};
 // new first for dedupe priority, then sort chronologically
 for(const m of [...(newRows||[]),...(oldRows||[])]){
  const k=keyOf(m);if(seenKey.has(k))continue;seenKey.add(k);out.push(m);}
 out.sort((a,b)=>{const ta=Date.parse(a.created_at)||0,tb=Date.parse(b.created_at)||0;
  return ta-tb||(parseInt(a.id)||0)-(parseInt(b.id)||0);});
 return out;
}
async function fetchOldHistory(sqlFn,oldUrl){
 const now=Date.now();
 if(_oldCache.info&&now-_oldCache.at<300000)return _oldCache;
 let rows=[],info;
 try{
  const core=await fetchCoreMessages(sqlFn,oldUrl,0,1000,0,null);
  if(core.degraded&&core.tier===0){const e=new Error('old '+(core.diag&&core.diag.category||'unreadable'));e.status=core.diag&&core.diag.dbStatus;throw e;}
  rows=(core.rows||[]).map(r=>({...r,id:(parseInt(r.id)||0)-OLD_OFFSET,src:'old'}));
  let deleted=[];
  try{const dd=await sqlFn(oldUrl,'SELECT id FROM angi_chat_deleted ORDER BY id DESC LIMIT 500',[],{attempts:1,timeoutMs:4000});
   deleted=(dd.rows||[]).map(r=>String((parseInt(r.id)||0)-OLD_OFFSET));}catch(e){}
  const times=rows.map(r=>r.created_at).filter(Boolean).sort();
  info={oldStatus:'readable',oldCount:rows.length,
   oldFirst:times[0]||null,oldLast:times[times.length-1]||null,deleted};
 }catch(e){
  info={oldStatus:dbCategory(e),oldCount:0,oldFirst:null,oldLast:null,deleted:[]};rows=[];
 }
 _oldCache={at:now,rows,info};return _oldCache;
}
function routeId(id,url,oldUrl){
 const n=parseInt(id,10)||0;
 return n<0?{url:oldUrl,id:n+OLD_OFFSET,old:true}:{url,id:n,old:false};
}
// v126 realtime delta long-poll (Zain 2026-12-22: 'she messages, I cannot
// see, suddenly 3-4 burst'). ROOT: client poll was schedule-after-finish
// 2.5/5s, one slow poll (25s client timeout, meta-60 every 6th, stacked
// DB retries) blocked every later poll (pollBusy), so messages piled up
// server-side and rendered as one burst. Telegram procedure instead:
// cursor + state signature, server holds the request and answers the
// moment a message/seen/typing change lands. One combined query per
// check (messages delta + state + deleted count), 800ms step, 18s hold
// (function maxDuration 30s), client reconnects immediately. No new
// service/account; WebSocket/Supabase/Pusher/Ably/Cloudflare all need a
// new account+keys — long-poll is the reliable free road on Vercel+Neon.
function stateSigOf(state,deletedCount,extra){
 const rows=(Array.isArray(state)?state:[]).slice()
  .sort((a,b)=>String(a.sender)<String(b.sender)?-1:1)
  .map(r=>[r.sender,r.last_seen||0,r.typing_until||'',r.status||'',r.avatar_len||0].join(':'));
 return rows.join('|')+'#'+(parseInt(deletedCount,10)||0)+'@'+(extra||'');
}
function deltaQuery(keep){
 return "SELECT COALESCE((SELECT json_agg(x ORDER BY x.id) FROM ("
  +listQuery('WHERE id>$1::bigint','id ASC',50,keep)
  +") x),'[]'::json) AS messages,"
  +"COALESCE((SELECT json_agg(s) FROM (SELECT sender,last_seen,seen_at,typing_until,status,last_active,length(COALESCE(avatar,'')) AS avatar_len FROM angi_chat_state) s),'[]'::json) AS state,"
  +"(SELECT COUNT(*)::int FROM angi_chat_deleted) AS deleted_count,"
  +"COALESCE((SELECT json_agg(r) FROM (SELECT msg_id,seen_at FROM angi_chat_reads ORDER BY seen_at DESC LIMIT 50) r),'[]'::json) AS reads,"
  +"COALESCE((SELECT MAX(rev) FROM angi_chat),0)::bigint AS rev_max,"
  +"COALESCE((SELECT MAX(id) FROM angi_capsule),0)::bigint AS capsule_max,"
  +"COALESCE((SELECT id||':'||state||':'||seq||':'||EXTRACT(EPOCH FROM updated_at)::bigint FROM angi_call ORDER BY updated_at DESC LIMIT 1),'') AS call_sig";
}
function deriveExtras(stateRows){
 const moods={},hugs={},bios={},giftPins={};let pinned=null;
 const MOODS=['rose','violet','blue','green','amber','grey','none'];
 for(const r of stateRows||[]){
  if(r.sender==='__pin__')pinned=String(r.last_seen);
  if(String(r.sender).startsWith('__mood__')){const who=String(r.sender).slice(8);if(['Zain','Angi'].includes(who)&&MOODS.includes(r.status))moods[who]=r.status;}
  if(String(r.sender).startsWith('__hug__')){const who=String(r.sender).slice(7);const at=parseInt(r.status)||0;if(['Zain','Angi'].includes(who)&&at)hugs[who]=at;}
  if(String(r.sender).startsWith('__bio__')){const who=String(r.sender).slice(7);if(['Zain','Angi'].includes(who))bios[who]=String(r.status||'').slice(0,80);}
  if(String(r.sender).startsWith('__giftpin__')){const who=String(r.sender).slice(11);if(['Zain','Angi'].includes(who)){try{const v=JSON.parse(r.status||'[]');if(Array.isArray(v))giftPins[who]=v.slice(0,3);}catch(e){}}}
 }
 return{moods,hugs,bios,giftPins,pinned,
  state:(stateRows||[]).filter(r=>!String(r.sender).startsWith('__'))};
}
async function waitDelta(sqlFn,url,after,keep,clientSig,opts){
 const o=opts||{};
 const waitMs=Math.min(20000,Math.max(0,o.waitMs==null?18000:o.waitMs));
 const stepMs=Math.min(3000,Math.max(200,o.stepMs||1500)); // v127 quota: 800ms step burned Neon compute; 1.5s still near-instant
 const nowFn=o.now||Date.now,sleepFn=o.sleep||sleep;
 const t0=nowFn();let checks=0;
 while(true){
  checks++;
  let row;
  try{
   const d=await sqlFn(url,deltaQuery(keep),[after],{attempts:1,timeoutMs:4000});
   row=(d.rows&&d.rows[0])||{};
  }catch(e){
   return{messages:[],state:[],stateSig:clientSig||'',deletedCount:0,
    degraded:true,diag:dbDiag(e),waitedMs:nowFn()-t0,checks};
  }
  const messages=Array.isArray(row.messages)?row.messages:[];
  const stateRows=Array.isArray(row.state)?row.state:[];
  const deletedCount=parseInt(row.deleted_count,10)||0;
  const sig=stateSigOf(stateRows,deletedCount,(row.rev_max||0)+':'+(row.capsule_max||0)+':'+(row.call_sig||''));
  const elapsed=nowFn()-t0;
  if(messages.length||sig!==(clientSig||'')||elapsed>=waitMs){
   const ex=deriveExtras(stateRows);
   return{messages,state:ex.state,moods:ex.moods,hugs:ex.hugs,bios:ex.bios,giftPins:ex.giftPins,
    pinned:ex.pinned,stateSig:sig,callSig:row.call_sig||'',deletedCount,degraded:false,
    reads:Array.isArray(row.reads)?row.reads:[],
    waitedMs:elapsed,checks};
  }
  await sleepFn(Math.min(stepMs,Math.max(0,waitMs-elapsed)));
 }
}

// v139 closed-app Web Push (Zain Idea 2026-12-26): opt-in only, generic
// lock-screen text (never message content/sender), dedupe per message id.
// VAPID: env ANGI_VAPID_PUBLIC/PRIVATE wins; else keypair derived server-side
// from the shared code in the authenticated request (private never stored,
// never sent to any client; only the public key goes to an authenticated
// phone). Rotating the code invalidates old subscriptions -> Allow again.
const b64u=b=>Buffer.from(b).toString('base64url');
const unb64u=s=>Buffer.from(String(s),'base64url');
function vapidKeys(code){
 const ep=process.env.ANGI_VAPID_PUBLIC,ev=process.env.ANGI_VAPID_PRIVATE;
 if(ep&&ev)return{pub:unb64u(ep),priv:unb64u(ev)};
 const seed=crypto.hkdfSync('sha256',Buffer.from(String(code)),Buffer.from('angi-vapid-v1'),Buffer.from('vapid'),32);
 const ecdh=crypto.createECDH('prime256v1');
 // keep scalar in [1,n-1]
 const n=BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
 let d=BigInt('0x'+Buffer.from(seed).toString('hex'))%(n-1n)+1n;
 const priv=Buffer.from(d.toString(16).padStart(64,'0'),'hex');
 ecdh.setPrivateKey(priv);
 return{pub:ecdh.getPublicKey(null,'uncompressed'),priv};
}
function vapidJwt(endpoint,keys){
 const aud=new URL(endpoint).origin;
 const head=b64u(JSON.stringify({typ:'JWT',alg:'ES256'}));
 const body=b64u(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+12*3600,sub:'https://angie-books.vercel.app'}));
 const data=head+'.'+body;
 const keyObj=crypto.createPrivateKey({key:{kty:'EC',crv:'P-256',d:b64u(keys.priv),
  x:b64u(keys.pub.subarray(1,33)),y:b64u(keys.pub.subarray(33,65))},format:'jwk'});
 const sig=crypto.sign('sha256',Buffer.from(data),{key:keyObj,dsaEncoding:'ieee-p1363'});
 return data+'.'+b64u(sig);
}
function hkdf(salt,ikm,info,len){return Buffer.from(crypto.hkdfSync('sha256',ikm,salt,info,len));}
// RFC 8291 aes128gcm encryption of the generic payload.
function encryptPush(sub,payload){
 const uaPub=unb64u(sub.p256dh),auth=unb64u(sub.auth);
 if(uaPub.length!==65||uaPub[0]!==4||auth.length<16)throw new Error('bad sub keys');
 const eph=crypto.createECDH('prime256v1');eph.generateKeys();
 const asPub=eph.getPublicKey(null,'uncompressed');
 const secret=eph.computeSecret(uaPub);
 const ikm=hkdf(auth,secret,Buffer.concat([Buffer.from('WebPush: info\0'),uaPub,asPub]),32);
 const salt=crypto.randomBytes(16);
 const cek=hkdf(salt,ikm,Buffer.from('Content-Encoding: aes128gcm\0'),16);
 const nonce=hkdf(salt,ikm,Buffer.from('Content-Encoding: nonce\0'),12);
 const cipher=crypto.createCipheriv('aes-128-gcm',cek,nonce);
 const ct=Buffer.concat([cipher.update(Buffer.concat([Buffer.from(payload),Buffer.from([2])])),cipher.final(),cipher.getAuthTag()]);
 const rs=Buffer.alloc(4);rs.writeUInt32BE(4096);
 return Buffer.concat([salt,rs,Buffer.from([65]),asPub,ct]);
}
const PUSH_PAYLOAD=JSON.stringify({title:'Angi ✿',body:'New message in Our chat',tag:'angi-chat',url:'/?chat=1'});
async function ensurePush(url){const _h=_hostOf(url);if(_readyHosts.push&&_readyHosts.push.has(_h))return;
 await sql(url,'CREATE TABLE IF NOT EXISTS angi_push(endpoint TEXT PRIMARY KEY,sender TEXT NOT NULL,p256dh TEXT NOT NULL,auth TEXT NOT NULL,last_notified BIGINT DEFAULT 0,created_at TIMESTAMPTZ DEFAULT now(),updated_at TIMESTAMPTZ DEFAULT now())',[]);
 (_readyHosts.push=_readyHosts.push||new Set()).add(_h);}
function cleanSubscription(sub){
 if(!sub||typeof sub!=='object')return null;
 const ep=String(sub.endpoint||'');
 let u;try{u=new URL(ep);}catch(e){return null;}
 if(u.protocol!=='https:'||ep.length>2000)return null;
 const k=sub.keys||{};const p256dh=String(k.p256dh||''),auth=String(k.auth||'');
 try{if(unb64u(p256dh).length!==65||unb64u(auth).length<16)return null;}catch(e){return null;}
 return{endpoint:ep,p256dh,auth};}
async function sendPushToOther(url,code,fromSender,messageId,fetchFn){
 const other=fromSender==='Zain'?'Angi':'Zain';
 const mid=parseInt(messageId)||0;if(!mid)return{sent:0};
 await ensurePush(url);
 const rows=(await sql(url,'SELECT endpoint,p256dh,auth,last_notified FROM angi_push WHERE sender=$1',[other])).rows||[];
 const keys=vapidKeys(code);let sent=0;
 for(const row of rows){
  // claim this message for this phone first: retries never double-notify
  const claim=await sql(url,'UPDATE angi_push SET last_notified=$2,updated_at=now() WHERE endpoint=$1 AND last_notified<$2 RETURNING endpoint',[row.endpoint,mid]);
  if(!claim.rows||!claim.rows.length)continue;
  try{
   const body=encryptPush(row,PUSH_PAYLOAD);
   const r=await (fetchFn||fetch)(row.endpoint,{method:'POST',headers:{
    'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'86400',Urgency:'high',
    Authorization:'vapid t='+vapidJwt(row.endpoint,keys)+', k='+b64u(keys.pub)},body});
   if(r.status===404||r.status===410){await sql(url,'DELETE FROM angi_push WHERE endpoint=$1',[row.endpoint]);continue;}
   if(!r.ok)throw new Error('push '+r.status);
   sent++;
  }catch(e){ // release claim so a later message/retry can still notify
   try{await sql(url,'UPDATE angi_push SET last_notified=$2 WHERE endpoint=$1 AND last_notified=$3',[row.endpoint,parseInt(row.last_notified)||0,mid]);}catch(_){}
   console.error('angi push send',e&&e.message);}
 }
 return{sent,phones:rows.length};
}

module.exports=async(req,res)=>{
 let stage='auth';
 try{
  res.setHeader('Cache-Control','no-store');
  // v118 public diag: booleans/categories ONLY — no host/user/pass/messages.
  if(req.method==='GET'&&req.query&&req.query.diag){
   const _dc0=String(req.headers['x-angi-code']||'').trim().toLowerCase();
   if(crypto.createHash('sha256').update(_dc0).digest('hex')!==CODE_HASH){
    // v203 safe health: DB2 SELECT 1 only, category/status, cached 60s.
    // No host/shape/messages/code. Lets us tell DB-down from phone-down.
    const now=Date.now();
    if(global.__angiDiagCache&&now-global.__angiDiagCache.at<60000)return res.json(global.__angiDiagCache.out);
    let db2Probe={ok:false,category:'no-db2',dbStatus:0};
    const rawD=process.env.ANGI_DB2_URL||'';
    if(rawD){try{await sql(cleanDbUrl(rawD),'SELECT 1 AS ok',[],{attempts:1,timeoutMs:5000});db2Probe={ok:true,category:'ok',dbStatus:200};}catch(e){db2Probe={ok:false,...dbDiag(e)};}}
    const out={version:'v212',db2Probe};
    global.__angiDiagCache={at:now,out};return res.json(out);}
   const raw2=process.env.ANGI_DB2_URL||'';
   const out={version:'v212',db2:dbUrlShape(raw2),db2Probe:null,db2Tables:null,db1:'needs-code'};
   if(raw2){const u2=cleanDbUrl(raw2);
    try{await sql(u2,'SELECT 1 AS ok',[],{attempts:1,timeoutMs:5000});
     out.db2Probe={ok:true,category:'ok',dbStatus:200};
     try{const t=await sql(u2,"SELECT to_regclass('public.angi_chat') IS NOT NULL AS chat,to_regclass('public.angi_chat_state') IS NOT NULL AS state",[],{attempts:1,timeoutMs:5000});
      out.db2Tables={chat:!!(t.rows[0]&&t.rows[0].chat),state:!!(t.rows[0]&&t.rows[0].state)};}catch(e){out.db2Tables={error:dbCategory(e)};}
    }catch(e){out.db2Probe={ok:false,...dbDiag(e)};}
   }
   const dc=String(req.headers['x-angi-code']||'').trim().toLowerCase();
   if(crypto.createHash('sha256').update(dc).digest('hex')===CODE_HASH){
    try{await sql(dbUrl(dc),'SELECT 1 AS ok',[],{attempts:1,timeoutMs:5000});
     out.db1={ok:true,category:'ok',dbStatus:200};}
    catch(e){out.db1={ok:false,...dbDiag(e)};}
   }
   if(raw2&&out.db2Probe&&!out.db2Probe.ok){
    out.db2Variants={};
    const variants={raw:raw2.trim(),noParams:(()=>{try{const x=new URL(cleanDbUrl(raw2));x.search='';return x.toString();}catch(e){return '';}})()};
    for(const[k,v]of Object.entries(variants)){if(!v)continue;
     try{await sql(v,'SELECT 1 AS ok',[],{attempts:1,timeoutMs:5000});
      out.db2Variants[k]={ok:true};}
     catch(e){out.db2Variants[k]={ok:false,...dbDiag(e)};}}
   }
   return res.json(out);
  }
  const code=String(req.headers['x-angi-code']||'').trim().toLowerCase();
  if(crypto.createHash('sha256').update(code).digest('hex')!==CODE_HASH)return res.status(401).json({error:'wrong code'});
  const url=await pickUrl(code);stage='db-open';
  // v118: fresh DB2 has no tables; presence/seen/state actions assumed
  // they exist. Create core tables once per host before any routing.
  try{await ensureCore(url);}catch(e){console.error('angi ensureCore',e&&e.message);
   if(req.method==='POST')throw e;}
  if(req.method==='GET'){
   if(req.query&&req.query.one){const r=routeId(req.query.one,url,dbUrl(code));
    const od=await sql(r.url,'SELECT id,sender,body,created_at FROM angi_chat WHERE id=$1',[r.id]);
    if(!od.rows.length)return res.status(404).json({error:'gone'});
    const msg=od.rows[0];if(r.old)msg.id=(parseInt(msg.id)||0)-OLD_OFFSET;
    return res.json({message:msg});}
   if(req.query&&req.query.before){ // v178 reply jump: older page before id
    const beforeId=parseInt(req.query.before,10)||0;
    const blim=Math.min(100,Math.max(10,parseInt(req.query.limit||'50',10)||50));
    if(beforeId<=0)return res.json({messages:[],before:beforeId});
    const bd=await sql(url,listQuery('WHERE id<$1::bigint','id DESC',blim,0),[beforeId],{attempts:1,timeoutMs:6000});
    return res.json({messages:bd.rows||[],before:beforeId});}
   if(req.query&&req.query.journalOne){await ensureJournal(url);
    const jid=parseInt(req.query.journalOne,10)||0;
    const jo=await sql(url,"SELECT id,kind,sender,title,text,mood,media,(media IS NOT NULL AND media<>'') AS has_media,created_at FROM angi_journal WHERE id=$1 AND kind='grat' LIMIT 1",[jid]);
    if(!jo.rows.length)return res.status(404).json({error:'gone'});
    return res.json({entry:jo.rows[0]});}
   if(req.query&&req.query.journal){await ensureJournal(url);
    const jd=await sql(url,"SELECT id,kind,sender,title,text,mood,false AS has_media,created_at FROM angi_journal WHERE kind='dream' ORDER BY id DESC LIMIT 200",[]);
    // v206: pocket list stays light + hidden — never ship image bytes in the list.
    const jg=await sql(url,"SELECT id,kind,sender,title,text,mood,(media IS NOT NULL AND media<>'') AS has_media,created_at FROM angi_journal WHERE kind='grat' ORDER BY id ASC LIMIT 500",[]);
    return res.json({dreams:jd.rows,grat:jg.rows});}
   if(req.query&&req.query.sky){await ensureSky(url);
    const sa=parseInt(req.query.skyAfter||'0',10)||0;
    const sr=sa>0
     ?await sql(url,'SELECT id,sender,x,y,obj,created_at FROM angi_sky WHERE id>$1 ORDER BY id ASC LIMIT 100',[sa])
     :await sql(url,"SELECT id,sender,x,y,obj,created_at FROM angi_sky WHERE created_at>now()-interval '3 minutes' ORDER BY id ASC LIMIT 100",[]);
    const mst=await sql(url,"SELECT sender,status FROM angi_chat_state WHERE sender LIKE '__mood__%'",[]);
    const smoods={};for(const r of mst.rows){const who=String(r.sender).slice(8);
     if(['Zain','Angi'].includes(who))smoods[who]=r.status;}
    return res.json({shines:sr.rows,moods:smoods});}
   if(req.query&&req.query.gps){await ensureGps(url);
     await sql(url,"DELETE FROM angi_gps WHERE updated_at<now()-interval '5 minutes'",[]);
     const gr=await sql(url,'SELECT sender,iv,ct,updated_at FROM angi_gps',[]);
     return res.json({gps:gr.rows});}
    if(req.query&&req.query.draw){await ensureDraw(url);
    const da=parseInt(req.query.drawAfter||'0',10)||0;
    const clr=await sql(url,'SELECT id,EXTRACT(EPOCH FROM created_at)*1000 AS at FROM angi_draw WHERE stroke=$1 ORDER BY id DESC LIMIT 1',['{"clear":true}']);
    const clearId=clr.rows.length?parseInt(clr.rows[0].id)||0:0;
    const from=Math.max(da,clearId);
    const dr=await sql(url,'SELECT id,sender,stroke FROM angi_draw WHERE id>$1 ORDER BY id ASC LIMIT 1000',[from]);
    return res.json({draw:dr.rows,clearId,clearAt:clr.rows.length?Math.round(parseFloat(clr.rows[0].at)||0):0});}
   if(req.query&&req.query.read){await ensureRead(url);
    await sql(url,"DELETE FROM angi_read WHERE updated_at<now()-interval '2 minutes'",[]);
    const rr=await sql(url,'SELECT sender,book,para,frac,leader,EXTRACT(EPOCH FROM (now()-updated_at)) AS age FROM angi_read',[]);
    return res.json({read:rr.rows.map(r=>({sender:r.sender,book:r.book,para:parseInt(r.para)||0,frac:parseFloat(r.frac)||0,leader:!!r.leader,age:Math.max(0,parseFloat(r.age)||0)}))});}

   if(req.query&&req.query.call){
    const me=['Zain','Angi'].includes(req.query.sender)?req.query.sender:null;
    if(!me)return res.status(400).json({error:'bad sender'});
    await ensureCall(url);await expireStaleCalls(url);
    const cd=await sql(url,"SELECT * FROM angi_call WHERE (caller=$1 OR callee=$1) AND (state IN ('ringing','accepted') OR updated_at>now()-interval '3 minutes') ORDER BY updated_at DESC LIMIT 1",[me]);
    const call=cd.rows[0]||null;
    let ice=[];
    if(call){
     const iceAfter=parseInt(req.query.iceAfter||'0',10)||0;
     const id2=await sql(url,'SELECT id,sender,candidate FROM angi_call_ice WHERE call_id=$1 AND sender<>$2 AND seq=$3 AND id>$4 ORDER BY id ASC LIMIT 100',
      [call.id,me,parseInt(call.seq)||1,iceAfter]);
     ice=id2.rows.map(r=>({id:parseInt(r.id),sender:r.sender,candidate:safeJson(r.candidate)}));
    }
    const iceCfg=callIceServers();
    return res.json({call:publicCall(call,me),ice,iceServers:iceCfg.iceServers,turn:iceCfg.turn,serverNow:new Date().toISOString()});
   }
   if(req.query&&req.query.push){
    const me=['Zain','Angi'].includes(req.query.sender)?req.query.sender:null;
    if(!me)return res.status(400).json({error:'bad sender'});
    await ensurePush(url);
    const pc=await sql(url,'SELECT sender,COUNT(*)::int AS n FROM angi_push GROUP BY sender',[]);
    const counts={Zain:0,Angi:0};for(const r of pc.rows||[])if(r.sender in counts)counts[r.sender]=r.n;
    return res.json({publicKey:b64u(vapidKeys(code).pub),mine:counts[me],other:counts[me==='Zain'?'Angi':'Zain']});}
   if(req.query&&req.query.notify!=null){
    const na=parseInt(req.query.notify,10)||0;
    const nd=await sql(url,'SELECT id,sender FROM angi_chat WHERE id>$1 ORDER BY id ASC LIMIT 200',[na]);
    return res.json({messages:nd.rows});}
   if(req.query&&req.query.wait){
    stage='wait-delta';await ensureCapsule(url);await ensureCall(url); // deltaQuery reads capsule_max + call_sig; tables must exist
    const wAfter=parseInt(req.query.after||'0',10)||0;
    const wKeep=(req.query.lite)?0:2;
    const wSig=String(req.query.sig||'').slice(0,2000);
    const out=await waitDelta(sql,url,wAfter,wKeep,wSig,{});
    return res.json({...out,wait:true,serverNow:new Date().toISOString()});
   }
   stage='core-messages';
   const after=parseInt((req.query&&req.query.after)||'0',10)||0;
   const lim=Math.min(200,Math.max(20,parseInt((req.query&&req.query.limit)||'200',10)||200));
   const keep=(req.query&&req.query.lite)?0:Math.min(8,Math.max(0,parseInt((req.query&&req.query.mediaRecent)||'4',10)||0));
   const wantAvatar=after===0||(req.query&&req.query.avatar);
   // v114: tiered core fetch — never throws, never 500s chat open.
   const core=await fetchCoreMessages(sql,url,after,lim,keep,ensureCore);
   const d={rows:core.rows};
   // v114: ALL optional processing is fenced — a JS/SQL failure in state,
   // deleted, meta or capsules can no longer take chat open down with it.
   let state=[],deleted=null,meta=null,capsules=null,pinned=null,reads=[];
   const moods={},hugs={},bios={},giftPins={};
   try{
   const opt=async(q,params)=>{if(core.degraded)return{rows:[]};try{const r=await sql(url,q,params||[],{attempts:1});return{rows:(r&&r.rows)||[]};}catch(e){console.error('angi optional',e&&e.message);return{rows:[]};}};
   const [st,del,metaQ,capsuleQ,readsQ]=await Promise.all([
    opt('SELECT sender,last_seen,seen_at,typing_until,'+(wantAvatar?'avatar':'NULL AS avatar')+',status,last_active FROM angi_chat_state'),
    (req.query&&req.query.full)?opt('SELECT id FROM angi_chat_deleted ORDER BY id DESC LIMIT 500'):Promise.resolve({rows:[]}),
    (req.query&&req.query.meta)?opt(metaQuery()):Promise.resolve({rows:[]}),
    (req.query&&(req.query.full||after===0))?opt('SELECT id,sender,text,open_at,opened,created_at FROM angi_capsule ORDER BY id DESC LIMIT 50'):Promise.resolve({rows:[]}),
    opt('SELECT msg_id,seen_at FROM angi_chat_reads ORDER BY seen_at DESC LIMIT 200'),
   ]);
   const pinRow=st.rows.find(r=>r.sender==='__pin__');
   pinned=pinRow?String(pinRow.last_seen):null;
   const MOODS=['rose','violet','blue','green','amber','grey','none'];
   for(const r of st.rows){if(String(r.sender).startsWith('__mood__')){const who=String(r.sender).slice(8);if(['Zain','Angi'].includes(who)&&MOODS.includes(r.status))moods[who]=r.status;}
    if(String(r.sender).startsWith('__hug__')){const who=String(r.sender).slice(7);const at=parseInt(r.status)||0;if(['Zain','Angi'].includes(who)&&at)hugs[who]=at;}
    if(String(r.sender).startsWith('__bio__')){const who=String(r.sender).slice(7);if(['Zain','Angi'].includes(who))bios[who]=String(r.status||'').slice(0,80);}
    if(String(r.sender).startsWith('__giftpin__')){const who=String(r.sender).slice(11);if(['Zain','Angi'].includes(who)){try{const v=JSON.parse(r.status||'[]');if(Array.isArray(v))giftPins[who]=v.slice(0,3);}catch(e){}}}}
   meta=(req.query&&req.query.meta)?metaQ.rows.reverse():null;
   state=st.rows.filter(r=>!String(r.sender).startsWith('__'));
   deleted=(req.query&&req.query.full)?del.rows.map(r=>String(r.id)):null;
   // v75 time capsules: sealed text is NEVER sent before its open time.
   capsules=(req.query&&(req.query.full||after===0))?capsuleQ.rows.reverse().map(r=>{const opened=!!r.opened||new Date(r.open_at)<=new Date();
    return{id:r.id,sender:r.sender,open_at:r.open_at,opened,created_at:r.created_at,text:opened?r.text:null};}):null;
   reads=(readsQ&&readsQ.rows)||[];
   }catch(e){console.error('angi optionals fenced',e&&e.message);}
   // v72 love counter: real totals from the server, never fake numbers.
   // Only on first load / explicit counts request, not every poll.
   let counts=null;
   if(req.query&&req.query.counts){
    try{    const cq=await sql(url,"SELECT COUNT(*)::int AS total,COUNT(*) FILTER (WHERE body LIKE '%\"t\":\"photo\"%')::int AS photos,COUNT(*) FILTER (WHERE body LIKE '%\"t\":\"voice\"%')::int AS voices,MIN(created_at) AS first_at FROM angi_chat",[]);
        counts=cq.rows[0]||null;}catch(e){counts=null;console.error('angi counts optional',e&&e.message);}
    if(counts){try{await ensureDraw(url);const dq=await sql(url,"SELECT COUNT(*)::int AS n FROM angi_draw WHERE created_at>=date_trunc('day',now()) AND stroke LIKE '{\"c\":%'",[]);counts.draw_today=dq.rows[0]?dq.rows[0].n:0;}catch(e){counts.draw_today=0;}}
   }
   // v72 low-data: lite strips photo/voice payloads until tap-to-load.
   // v73: mediaRecent=N keeps only the newest N photo/voice payloads full;
   // older media arrive as tap-to-load placeholders (chat-open payload cap).
   let messages=d.rows; // SQL-stripped except newest `keep` (tier 1)
   let merge=null;
   if(after===0&&process.env.ANGI_DB2_URL){
    const old=await fetchOldHistory(sql,dbUrl(code));
    messages=mergeTimelines(old.rows,messages);
    if(deleted&&old.info.deleted.length)deleted=[...deleted,...old.info.deleted];
    merge={oldStatus:old.info.oldStatus,oldCount:old.info.oldCount,
     oldFirst:old.info.oldFirst,oldLast:old.info.oldLast,newCount:d.rows.length};
   }
   return res.json({messages,meta,state,reads,moods,hugs,bios,giftPins,capsules,counts,pinned,deleted,merge,
    degraded:core.degraded,tier:core.tier,diag:core.diag||null});
  }
  if(req.method==='POST'){stage='post';
   const {sender,body,action,seen}=req.body||{};
   if(action==='draw'||action==='drawClear'||action==='drawUndo'){
    if(!['Zain','Angi'].includes(sender))return res.status(400).json({error:'bad'});
    await ensureDraw(url);
    if(action==='drawClear'){
     const d=await sql(url,'INSERT INTO angi_draw(sender,stroke) VALUES($1,$2) RETURNING id',[sender,'{"clear":true}']);
     await sql(url,'DELETE FROM angi_draw WHERE id<$1',[d.rows[0].id]);
     return res.json({ok:true,id:d.rows[0].id});}
    if(action==='drawUndo'){
     // undo MY latest stroke only (grouped by gid); tombstone syncs to other phone
     const last=await sql(url,"SELECT id,stroke FROM angi_draw WHERE sender=$1 AND stroke NOT LIKE '{\"clear\":%' AND stroke NOT LIKE '{\"undo%' ORDER BY id DESC LIMIT 1",[sender]);
     if(!last.rows.length)return res.json({ok:true,undone:0});
     let gid=null;try{gid=JSON.parse(last.rows[0].stroke).gid||null;}catch(e){}
     if(gid&&/^[a-zA-Z0-9-]{1,64}$/.test(gid)){
      const del=await sql(url,"DELETE FROM angi_draw WHERE sender=$1 AND right(stroke,1)='}' AND stroke LIKE '%\"gid\":\"'||$2||'\"%' RETURNING id",[sender,gid]);
      const t=await sql(url,'INSERT INTO angi_draw(sender,stroke) VALUES($1,$2) RETURNING id',[sender,JSON.stringify({undo:gid,by:sender})]);
      return res.json({ok:true,undone:del.rows.length,gid,id:t.rows[0].id});}
     const mid=last.rows[0].id;
     await sql(url,'DELETE FROM angi_draw WHERE id=$1 AND sender=$2',[mid,sender]);
     const t2=await sql(url,'INSERT INTO angi_draw(sender,stroke) VALUES($1,$2) RETURNING id',[sender,JSON.stringify({undoId:mid,by:sender})]);
     return res.json({ok:true,undone:1,undoId:mid,id:t2.rows[0].id});}
    let st;try{st=JSON.parse(String(req.body.stroke||''));}catch(e){return res.status(400).json({error:'bad stroke'});}
    const clean=cleanDrawStroke(st);
    if(!clean)return res.status(400).json({error:'bad stroke'});
    // v100 clear-epoch guard: a chunk that started before the latest Clear
    // (queued on the other phone) must not resurrect after the clear.
    // ready=1 means the phone had synced once, so its base epoch is real.
    if(parseInt(req.body.ready,10)===1){
     const clr=await sql(url,'SELECT id,EXTRACT(EPOCH FROM created_at)*1000 AS at FROM angi_draw WHERE stroke=$1 ORDER BY id DESC LIMIT 1',['{"clear":true}']);
     const clearId=clr.rows.length?parseInt(clr.rows[0].id)||0:0;
     const base=parseInt(req.body.base,10)||0;
     if(clearId>base)return res.json({ok:true,stale:true,clearId,clearAt:Math.round(parseFloat(clr.rows[0].at)||0)});}
    if(clean.cid){
     const d=await sql(url,'INSERT INTO angi_draw(sender,stroke,stroke_cid) VALUES($1,$2,$3) ON CONFLICT (sender,stroke_cid) WHERE stroke_cid IS NOT NULL DO NOTHING RETURNING id',[sender,JSON.stringify(clean),clean.cid]);
     if(d.rows.length)return res.json({ok:true,id:d.rows[0].id});
     const ex=await sql(url,'SELECT id FROM angi_draw WHERE sender=$1 AND stroke_cid=$2 LIMIT 1',[sender,clean.cid]);
     return res.json({ok:true,id:ex.rows.length?ex.rows[0].id:null,deduped:true});}
    const d=await sql(url,'INSERT INTO angi_draw(sender,stroke) VALUES($1,$2) RETURNING id',[sender,JSON.stringify(clean)]);
    return res.json({ok:true,id:d.rows[0].id});
   }
    if(action&&!['Zain','Angi'].includes(sender))return res.status(400).json({error:'bad sender'});
    if(action==='gpsShare'){
     if(!gpsValidSealed(req.body.iv,req.body.ct))return res.status(400).json({error:'bad dot'});
     await ensureGps(url);
     await sql(url,'INSERT INTO angi_gps(sender,iv,ct,updated_at) VALUES($1,$2,$3,now()) ON CONFLICT(sender) DO UPDATE SET iv=$2,ct=$3,updated_at=now()',[sender,req.body.iv,req.body.ct]);
     return res.json({ok:true});}
    if(action==='gpsOff'){
     await ensureGps(url);
     await sql(url,'DELETE FROM angi_gps WHERE sender=$1',[sender]);
     return res.json({ok:true});}
   if(action==='readSync'){
     const clean=cleanReadState(req.body);
     if(!clean)return res.status(400).json({error:'bad read'});
     await ensureRead(url);
     if(clean.leader)await sql(url,'UPDATE angi_read SET leader=false WHERE sender<>$1',[sender]);
     await sql(url,'INSERT INTO angi_read(sender,book,para,frac,leader,updated_at) VALUES($1,$2,$3,$4,$5,now()) ON CONFLICT(sender) DO UPDATE SET book=$2,para=$3,frac=$4,leader=$5,updated_at=now()',[sender,clean.book,clean.para,clean.frac,clean.leader]);
     return res.json({ok:true});}
    if(action==='readOff'){
     await ensureRead(url);
     await sql(url,'DELETE FROM angi_read WHERE sender=$1',[sender]);
     return res.json({ok:true});}
   if(action==='edit'){
    const _r=routeId(req.body.id,url,dbUrl(code));const mid=_r.id;
    if(!mid||String(body||'').length>3900000)return res.status(400).json({error:'bad edit'});
    let d;try{d=await sql(_r.url,'UPDATE angi_chat SET body=$1,rev=EXTRACT(EPOCH FROM now())*1000 WHERE id=$2 AND sender=$3 RETURNING id,sender,body,created_at',[String(body),mid,sender]);}catch(e){if(_r.old&&/rev|42703/.test(String(e.message||'')))d=await sql(_r.url,'UPDATE angi_chat SET body=$1 WHERE id=$2 AND sender=$3 RETURNING id,sender,body,created_at',[String(body),mid,sender]);else throw e;}
    if(!d.rows.length)return res.status(403).json({error:'not yours'});
    if(_r.old){_oldCache={at:0,rows:null,info:null};d.rows[0].id=(parseInt(d.rows[0].id)||0)-OLD_OFFSET;}
    return res.json({message:d.rows[0]});
   }
   if(action==='pin'){
    const mid=parseInt(req.body.id,10);
    await sql(url,"INSERT INTO angi_chat_state(sender,status) VALUES('__pin__',NULL) ON CONFLICT(sender) DO NOTHING",[]);
    await sql(url,'UPDATE angi_chat_state SET last_seen=$1 WHERE sender=$2',[mid,'__pin__']);
    return res.json({ok:true});
   }
   if(action==='react'){
    const _r=routeId(req.body.id,url,dbUrl(code));const mid=_r.id;const emoji=String(req.body.emoji||'').slice(0,8);
    const cur=await sql(_r.url,'SELECT body FROM angi_chat WHERE id=$1',[mid]);
    if(!cur.rows.length)return res.status(404).json({error:'gone'});
    let payload;try{payload=JSON.parse(cur.rows[0].body);}catch(e){payload={t:'text',d:cur.rows[0].body};}
    payload.react=payload.react||{};if(payload.react[sender]===emoji)delete payload.react[sender];else payload.react[sender]=emoji;
    let d;try{d=await sql(_r.url,'UPDATE angi_chat SET body=$1,rev=EXTRACT(EPOCH FROM now())*1000 WHERE id=$2 RETURNING id,sender,body,created_at',[JSON.stringify(payload),mid]);}catch(e){if(_r.old&&/rev|42703/.test(String(e.message||'')))d=await sql(_r.url,'UPDATE angi_chat SET body=$1 WHERE id=$2 RETURNING id,sender,body,created_at',[JSON.stringify(payload),mid]);else throw e;}
    if(_r.old){_oldCache={at:0,rows:null,info:null};d.rows[0].id=(parseInt(d.rows[0].id)||0)-OLD_OFFSET;}
    return res.json({message:d.rows[0]});
   }
   if(action==='presence'){
    const st=['online','offline','sleeping','busy','working'].includes(req.body.status)?req.body.status:'online';
    await sql(url,'INSERT INTO angi_chat_state(sender,status,last_active) VALUES($1,$2,now()) ON CONFLICT(sender) DO UPDATE SET status=$2,last_active=now()',[sender,st]);
    return res.json({ok:true});
   }
   if(action==='mood'){
    const mood=String(req.body.mood||'');
    if(!['rose','violet','blue','green','amber','grey','none'].includes(mood))return res.status(400).json({error:'bad mood'});
    await sql(url,'INSERT INTO angi_chat_state(sender,status) VALUES($1,$2) ON CONFLICT(sender) DO UPDATE SET status=$2',['__mood__'+sender,mood]);
    return res.json({ok:true,mood});
   }
   if(action==='hug'){
    const at=Date.now();
    await sql(url,'INSERT INTO angi_chat_state(sender,status) VALUES($1,$2) ON CONFLICT(sender) DO UPDATE SET status=$2',['__hug__'+sender,String(at)]);
    return res.json({ok:true,at});
   }
   if(action==='bio'){
    const bio=String(req.body.bio||'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,80);
    await sql(url,'INSERT INTO angi_chat_state(sender,status) VALUES($1,$2) ON CONFLICT(sender) DO UPDATE SET status=$2',['__bio__'+sender,bio]);
    return res.json({ok:true,bio});
   }
   if(action==='giftpin'){
    const pins=Array.isArray(req.body.pins)?req.body.pins.slice(0,3).map(x=>({msgId:String(x&&x.msgId||'').slice(0,20),gift:(x&&x.gift&&typeof x.gift==='object')?x.gift:{},from:String(x&&x.from||'').slice(0,20),at:String(x&&x.at||'').slice(0,40)})).filter(x=>x.msgId):[];
    const raw=JSON.stringify(pins);if(raw.length>6000)return res.status(400).json({error:'too big'});
    await sql(url,'INSERT INTO angi_chat_state(sender,status) VALUES($1,$2) ON CONFLICT(sender) DO UPDATE SET status=$2',['__giftpin__'+sender,raw]);
    return res.json({ok:true,pins});
   }
   if(action==='skyShine'){
    const x=Math.min(1,Math.max(0,parseFloat(req.body.x)));
    const y=Math.min(1,Math.max(0,parseFloat(req.body.y)));
    if(!isFinite(x)||!isFinite(y))return res.status(400).json({error:'bad star'});
    await ensureSky(url);
    const obj=String(req.body.obj||'').replace(/[<>&"']/g,'').trim().slice(0,60);
    const d=await sql(url,'INSERT INTO angi_sky(sender,x,y,obj) VALUES($1,$2,$3,$4) RETURNING id',[sender,x,y,obj]);
    try{await sql(url,"DELETE FROM angi_sky WHERE created_at<now()-interval '2 days'",[]);}catch(e){}
    return res.json({ok:true,id:d.rows[0].id});}
   if(action==='journalAdd'){
    const kind=req.body.kind==='grat'?'grat':req.body.kind==='dream'?'dream':null;
    const text=String(req.body.text||'').trim().slice(0,kind==='grat'?280:1000);
    const title=String(req.body.title||'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,80);
    const mood=['☀️','💗','🌧️','😱','🌀','🌻','🌹','🌸','🌷','🌼','🪷','🦋','🐱','🐶','🦊','🐰','🕊️','✨','⭐','🌙','🌈','☁️','🎻','🎸','🎹','🪕','🥁','🎺','💔','💌','❤️','🫧','🍀','🔥'].includes(req.body.mood)?req.body.mood:'';
    const mediaRaw=kind==='grat'?String(req.body.media||''):'';
    const media=/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(mediaRaw)&&mediaRaw.length<=520000?mediaRaw:'';
    if(mediaRaw&&!media)return res.status(400).json({error:'bad picture'});
    if(!kind||(kind==='dream'?!text:(!text&&!media)))return res.status(400).json({error:'bad entry'});
    await ensureJournal(url);
    const d=await sql(url,'INSERT INTO angi_journal(kind,sender,title,text,mood,media) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,kind,sender,title,text,mood,(media IS NOT NULL AND length(media)>0) AS has_media,created_at',[kind,sender,kind==='dream'?title:'',text,mood,media]);
    return res.json({ok:true,entry:d.rows[0]});
   }
   if(action==='journalDelete'){
    const mid=parseInt(req.body.id,10);
    await ensureJournal(url);
    const d=await sql(url,'DELETE FROM angi_journal WHERE id=$1 AND sender=$2 RETURNING id',[mid,sender]);
    if(!d.rows.length)return res.status(403).json({error:'not yours'});
    return res.json({ok:true});
   }
   if(action==='capsule'){
    const text=String(req.body.text||'').trim().slice(0,500);
    const openAt=parseInt(req.body.openAt,10)||0;
    if(!text||openAt<=Date.now()||openAt>Date.now()+366*86400000)return res.status(400).json({error:'bad capsule'});
    await ensureCapsule(url);
    const ccid=(typeof req.body.cid==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(req.body.cid))?req.body.cid:null;
    if(ccid){
     const d=await sql(url,'INSERT INTO angi_capsule(sender,text,open_at,cid) VALUES($1,$2,to_timestamp($3/1000.0),$4) ON CONFLICT (sender,cid) WHERE cid IS NOT NULL DO NOTHING RETURNING id,sender,open_at,opened,created_at',[sender,text,openAt,ccid]);
     if(d.rows.length)return res.json({ok:true,capsule:{...d.rows[0],text:null}});
     const ex=await sql(url,'SELECT id,sender,open_at,opened,created_at FROM angi_capsule WHERE sender=$1 AND cid=$2 LIMIT 1',[sender,ccid]);
     return res.json({ok:true,capsule:ex.rows.length?{...ex.rows[0],text:null}:null,deduped:true});}
    const d=await sql(url,'INSERT INTO angi_capsule(sender,text,open_at) VALUES($1,$2,to_timestamp($3/1000.0)) RETURNING id,sender,open_at,opened,created_at',[sender,text,openAt]);
    return res.json({ok:true,capsule:{...d.rows[0],text:null}});
   }
   if(action==='avatar'){
    const av=String(req.body.avatar||'');if(av.length>300000)return res.status(400).json({error:'too big'});
    await sql(url,'INSERT INTO angi_chat_state(sender,avatar) VALUES($1,$2) ON CONFLICT(sender) DO UPDATE SET avatar=$2',[sender,av]);
    return res.json({ok:true});
   }
   if(action==='deleteMany'){
    const ids=(req.body.ids||[]).map(x=>parseInt(x,10)).filter(Boolean).slice(0,500);
    if(!ids.length)return res.status(400).json({error:'none'});
    let total=0;
    for(const part of [{u:url,ids:ids.filter(x=>x>0)},{u:dbUrl(code),ids:ids.filter(x=>x<0).map(x=>x+OLD_OFFSET)}]){
     if(!part.ids.length)continue;
     const del=await sql(part.u,'DELETE FROM angi_chat WHERE sender=$1 AND id=ANY($2::bigint[]) RETURNING id',[sender,'{'+part.ids.join(',')+'}']);
     const ownIds=del.rows.map(r=>parseInt(r.id));total+=ownIds.length;
     if(ownIds.length)try{await sql(part.u,'INSERT INTO angi_chat_deleted(id) SELECT unnest($1::bigint[]) ON CONFLICT DO NOTHING',['{'+ownIds.join(',')+'}']);}catch(e){}
    }
    _oldCache={at:0,rows:null,info:null};
    return res.json({ok:true,deleted:total});
   }
   if(action==='clearMine'){
    let total=0;
    for(const u of [url,dbUrl(code)]){
     try{const del=await sql(u,'DELETE FROM angi_chat WHERE sender=$1 RETURNING id',[sender]);
      const ownIds=del.rows.map(r=>parseInt(r.id));total+=ownIds.length;
      if(ownIds.length)try{await sql(u,'INSERT INTO angi_chat_deleted(id) SELECT unnest($1::bigint[]) ON CONFLICT DO NOTHING',['{'+ownIds.join(',')+'}']);}catch(e){}
     }catch(e){if(u===url)throw e;/* DB1 suspended: clear new now, old clears when readable */}
    }
    _oldCache={at:0,rows:null,info:null};
    return res.json({ok:true,deleted:total});
   }
   if(action==='delete'){
    const _r=routeId(req.body.id,url,dbUrl(code));const mid=_r.id;
    const own=await sql(_r.url,'SELECT id FROM angi_chat WHERE id=$1 AND sender=$2',[mid,sender]);
    if(!own.rows.length)return res.status(403).json({error:'not yours'});
    await sql(_r.url,'DELETE FROM angi_chat WHERE id=$1',[mid]);
    try{await sql(_r.url,'INSERT INTO angi_chat_deleted(id) VALUES($1) ON CONFLICT DO NOTHING',[mid]);}catch(e){}
    if(_r.old)_oldCache={at:0,rows:null,info:null};
    return res.json({ok:true});
   }

   if(typeof action==='string'&&action.startsWith('call')){
    await ensureCall(url);await expireStaleCalls(url);
    const other=sender==='Zain'?'Angi':'Zain';
    const callId=cleanCallId(req.body.callId);
    if(action==='callInvite'){
     const offer=cleanSdp(req.body.offer,'offer');
     if(!callId||!offer)return res.status(400).json({error:'bad call'});
     const ex=await sql(url,'SELECT * FROM angi_call WHERE id=$1',[callId]);
     if(ex.rows.length)return res.json({ok:true,call:publicCall(ex.rows[0],sender),deduped:true});
     const active=await sql(url,"SELECT * FROM angi_call WHERE state IN ('ringing','accepted') AND updated_at>now()-interval '60 seconds' ORDER BY updated_at DESC LIMIT 1",[]);
     if(active.rows.length)return res.json({ok:false,busy:true,call:publicCall(active.rows[0],sender)});
     try{await sql(url,"DELETE FROM angi_call_ice WHERE created_at<now()-interval '7 days'",[]);
         await sql(url,"DELETE FROM angi_call WHERE updated_at<now()-interval '30 days'",[]);}catch(e){}
     const ins=await sql(url,"INSERT INTO angi_call(id,caller,callee,state,offer,seq) VALUES($1,$2,$3,'ringing',$4,1) RETURNING *",
      [callId,sender,other,JSON.stringify(offer)]);
     return res.json({ok:true,call:publicCall(ins.rows[0],sender)});
    }
    if(!callId)return res.status(400).json({error:'bad call id'});
    const curD=await sql(url,'SELECT * FROM angi_call WHERE id=$1',[callId]);
    const cur=curD.rows[0];
    if(!cur)return res.status(404).json({error:'call gone'});
    if(sender!==cur.caller&&sender!==cur.callee)return res.status(403).json({error:'not your call'});
    if(action==='callHeartbeat'){
     if(['ringing','accepted'].includes(cur.state))
      await sql(url,'UPDATE angi_call SET updated_at=now() WHERE id=$1',[callId]);
     return res.json({ok:true,call:publicCall(cur,sender)});}
    if(action==='callHold'){
     if(cur.state!=='accepted')return res.json({ok:false,call:publicCall(cur,sender)});
     const up=await sql(url,'UPDATE angi_call SET hold_by=$2,updated_at=now() WHERE id=$1 RETURNING *',
      [callId,req.body.hold?sender:'']);
     return res.json({ok:true,call:publicCall(up.rows[0],sender)});}
    if(action==='callIce'){
     const seq=Math.max(1,parseInt(req.body.seq,10)||1);
     const list=(Array.isArray(req.body.candidates)?req.body.candidates:[]).slice(0,40)
       .map(cleanIce).filter(Boolean);
     for(const c of list)
      await sql(url,'INSERT INTO angi_call_ice(call_id,sender,seq,candidate) VALUES($1,$2,$3,$4)',
       [callId,sender,seq,JSON.stringify(c)]);
     return res.json({ok:true,added:list.length});}
    if(action==='callAccept'||action==='callAnswer'){
     const answer=cleanSdp(req.body.answer,'answer');
     if(!answer)return res.status(400).json({error:'bad answer'});
     if(action==='callAccept'){
      const nx=nextCallState(cur.state,'accept',sender,cur.caller,cur.callee);
      if(!nx)return res.json({ok:false,call:publicCall(cur,sender)});
      const up=await sql(url,"UPDATE angi_call SET state='accepted',answer=$2,answered_at=now(),updated_at=now() WHERE id=$1 AND state='ringing' RETURNING *",
       [callId,JSON.stringify(answer)]);
      return res.json({ok:!!up.rows.length,call:publicCall(up.rows[0]||cur,sender)});}
     // ICE-restart answer (callee answers caller's restart offer, same seq)
     if(sender!==cur.callee||cur.state!=='accepted'||(parseInt(req.body.seq,10)||0)!==(parseInt(cur.seq)||1))
      return res.json({ok:false,call:publicCall(cur,sender)});
     const up2=await sql(url,'UPDATE angi_call SET answer=$2,updated_at=now() WHERE id=$1 RETURNING *',
      [callId,JSON.stringify(answer)]);
     return res.json({ok:true,call:publicCall(up2.rows[0],sender)});}
    if(action==='callRestart'){
     if(sender!==cur.caller||cur.state!=='accepted')return res.json({ok:false,call:publicCall(cur,sender)});
     const offer=cleanSdp(req.body.offer,'offer');
     if(!offer)return res.status(400).json({error:'bad offer'});
     const up=await sql(url,'UPDATE angi_call SET offer=$2,answer=NULL,seq=seq+1,updated_at=now() WHERE id=$1 RETURNING *',
      [callId,JSON.stringify(offer)]);
     return res.json({ok:true,call:publicCall(up.rows[0],sender)});}
    if(action==='callDecline'||action==='callEnd'){
     const reason=String(req.body.reason||'').replace(/[^a-z-]/g,'').slice(0,24);
     const ev=action==='callDecline'?(reason==='busy'?'busy':'decline'):(reason==='timeout'?'timeout':reason==='failed'?'fail':'end');
     const nx=nextCallState(cur.state,ev,sender,cur.caller,cur.callee);
     if(!nx)return res.json({ok:true,call:publicCall(cur,sender),already:cur.state});
     const dur=Math.min(86400,Math.max(0,parseInt(req.body.durationSec,10)||0));
     const up=await sql(url,'UPDATE angi_call SET state=$2,end_reason=$3,duration_sec=GREATEST(duration_sec,$4),ended_at=now(),updated_at=now() WHERE id=$1 RETURNING *',
      [callId,nx,reason||ev,dur]);
     return res.json({ok:true,call:publicCall(up.rows[0],sender)});}
    return res.status(400).json({error:'unknown call action'});
   }
   if(action==='pushSubscribe'||action==='pushUnsubscribe'){
    if(!['Zain','Angi'].includes(sender))return res.status(400).json({error:'bad'});
    await ensurePush(url);
    if(action==='pushUnsubscribe'){
     const ep=String(req.body.endpoint||'').slice(0,2000);
     if(ep)await sql(url,'DELETE FROM angi_push WHERE endpoint=$1 AND sender=$2',[ep,sender]);
     return res.json({ok:true});}
    const sub=cleanSubscription(req.body.subscription);
    if(!sub)return res.status(400).json({error:'bad subscription'});
    await sql(url,'INSERT INTO angi_push(endpoint,sender,p256dh,auth,updated_at) VALUES($1,$2,$3,$4,now()) ON CONFLICT(endpoint) DO UPDATE SET sender=$2,p256dh=$3,auth=$4,updated_at=now()',[sub.endpoint,sender,sub.p256dh,sub.auth]);
    return res.json({ok:true,publicKey:b64u(vapidKeys(code).pub)});}
   if(action==='seen'||action==='typing'){
    if(!['Zain','Angi'].includes(sender))return res.status(400).json({error:'bad'});
    if(action==='seen'){
     // v124: monotonic cursor + seen_at + honest last_active, and the
     // persisted value is returned so the phone can confirm the ACK.
     const sv=Math.max(0,parseInt(seen,10)||0);
     const d=await sql(url,SEEN_SQL,[sender,sv]);
     const row=(d.rows&&d.rows[0])||{};
     return res.json({ok:true,last_seen:parseInt(row.last_seen)||sv,seen_at:row.seen_at||null,last_active:row.last_active||null});
    }
    await sql(url,"INSERT INTO angi_chat_state(sender,typing_until,last_active) VALUES($1,now()+interval '6 seconds',now()) ON CONFLICT(sender) DO UPDATE SET typing_until=now()+interval '6 seconds',last_active=now()",[sender]);
    return res.json({ok:true});
   }
   if(action)return res.status(400).json({error:'unknown action'});
   if(!['Zain','Angi'].includes(sender)||!body||String(body).length>3900000)return res.status(400).json({error:'too big — max about 2.8 MB file'});
   stage='post-insert';
   const message=await insertMessage(sql,url,sender,body,ensureCore);
   // v139: notify the other phone even if Angi is closed. Generic text
   // only; failure never fails the send (message waits inside Angi).
   let push=null;try{push=await sendPushToOther(url,code,sender,message&&message.id);}catch(e){console.error('angi push',e&&e.message);}
   return res.json({message,push});
  }
  return res.status(405).json({error:'method'});
 }catch(e){console.error('angi chat error',stage,e&&e.message);
  // v115: safe diag only (status/PG code/category) — no raw DB text out.
  return res.status(500).json({error:'chat error',stage,...dbDiag(e)});}
};
module.exports._gpsValidSealed=gpsValidSealed;
module.exports._cleanDrawStroke=cleanDrawStroke;
module.exports._cleanReadState=cleanReadState;
module.exports._listQuery=listQuery;
module.exports._metaQuery=metaQuery;
module.exports._simpleQuery=simpleQuery;
module.exports._bareQuery=bareQuery;
module.exports._fetchCoreMessages=fetchCoreMessages;
module.exports._insertMessage=insertMessage;
module.exports._dbCategory=dbCategory;
module.exports._dbDiag=dbDiag;
module.exports._cleanDbUrl=cleanDbUrl;
module.exports._dbUrlShape=dbUrlShape;
module.exports._cleanCid=cleanCid;
module.exports._placeholder=placeholder;
module.exports._seenSql=SEEN_SQL;

module.exports._waitDelta=waitDelta;
module.exports._deltaQuery=deltaQuery;
module.exports._stateSigOf=stateSigOf;
module.exports._deriveExtras=deriveExtras;
module.exports._mergeTimelines=mergeTimelines;
module.exports._fetchOldHistory=fetchOldHistory;
module.exports._routeId=routeId;
module.exports._cleanCallId=cleanCallId;
module.exports._cleanSdp=cleanSdp;
module.exports._cleanIce=cleanIce;
module.exports._nextCallState=nextCallState;
module.exports._callIceServers=callIceServers;
module.exports._publicCall=publicCall;
module.exports._OLD_OFFSET=OLD_OFFSET;

module.exports._vapidKeys=vapidKeys;
module.exports._vapidJwt=vapidJwt;
module.exports._encryptPush=encryptPush;
module.exports._cleanSubscription=cleanSubscription;
module.exports._sendPushToOther=sendPushToOther;
module.exports._PUSH_PAYLOAD=PUSH_PAYLOAD;
