// Angi v179 — 💞 Our World: private social platform for Zain + Angi only.
// Behind the same secret code as Our chat (401 without it, never public).
// Identity is the existing chat identity (Zain / Angi). New tables only;
// chat data is read for avatar/bio and never otherwise touched.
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
function cleanDbUrl(raw){
 let u=String(raw||'').trim();
 const m=u.match(/postgres(?:ql)?:\/\/[^\s'"]+/); if(m)u=m[0];
 u=u.replace(/^['"]|['"]$/g,'');
 try{const x=new URL(u);x.hostname=x.hostname.replace('-pooler.','.');x.searchParams.delete('channel_binding');return x.toString();}
 catch(e){return u;}
}
async function pickUrl(code){
 const db2=cleanDbUrl(process.env.ANGI_DB2_URL||'');
 if(db2)return db2;
 return dbUrl(code);
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function sql(rawUrl,query,params){
 const url=cleanDbUrl(rawUrl),host=new URL(url).hostname;
 let lastErr=null;
 for(let attempt=0;attempt<2;attempt++){
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),8000);
  try{
   const hosts=[host];
   if(host.startsWith('ep-'))hosts.push('api.'+host.split('.').slice(1).join('.'));
   let r=null;
   for(const h of hosts){
    r=await fetch('https://'+h+'/sql',{method:'POST',signal:ctl.signal,
     headers:{'Neon-Connection-String':url,'Content-Type':'application/json'},
     body:JSON.stringify({query,params})});
    if(r.ok||![400,404].includes(r.status))break;
   }
   if(r.ok)return r.json();
   let detail='';try{const j=await r.json();detail=String((j.code?j.code+' ':'')+(j.message||j.error||'')).slice(0,160);}catch(e){}
   lastErr=new Error('db '+r.status+(detail?' '+detail:''));lastErr.status=r.status;
   if(![429,500,502,503,504].includes(r.status))throw lastErr;
  }catch(e){lastErr=e;if(e&&e.status&&![429,500,502,503,504].includes(e.status))throw e;}
  finally{clearTimeout(to);}
  if(attempt<1)await sleep(600);
 }
 throw lastErr||new Error('db unavailable');
}

// ---------- pure validation (harness-tested) ----------
const PEOPLE=['Zain','Angi'];
const MOODS=['','😊','🥰','😂','🥺','😴','🌙','☀️','💪','🌸','🔥','😌','🤍'];
const REACTIONS=['❤️','😂','😮','🥺'];
const COVERS=['gold','rose','night','sky','green','violet'];
const cleanText=(v,max)=>String(v||'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim().slice(0,max);
function cleanPhoto(v){
 const s=String(v||'');
 if(!s)return '';
 if(s.length>950000)return null;
 if(!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s))return null;
 return s;
}
function cleanCover(v){
 const s=String(v||'gold');
 if(COVERS.includes(s))return s;
 const p=cleanPhoto(s);
 return p&&p.length<=650000?p:null;
}
function cleanLink(v){
 const s=cleanText(v,600);
 if(!s)return '';
 try{const u=new URL(s);return (u.protocol==='https:'||u.protocol==='http:')?u.toString():null;}
 catch(e){return null;}
}
function cleanPost(b){
 if(!b||typeof b!=='object')return null;
 const kind=b.kind==='feed'?'feed':'post';
 const body=cleanText(b.body,1200);
 const photo=cleanPhoto(b.photo);if(photo===null)return null;
 const mood=MOODS.includes(b.mood)?b.mood:'';
 const place=cleanText(b.place,60); // typed by hand only — never GPS
 const cid=(typeof b.cid==='string'&&/^[a-zA-Z0-9-]{6,64}$/.test(b.cid))?b.cid:null;
 if(kind==='feed'){
  const title=cleanText(b.title,220),source=cleanText(b.source,80),
   simple=cleanText(b.simple,260),link=cleanLink(b.link);
  if(!title||link===null||!link)return null;
  const img=cleanLink(b.img);if(img===null)return null;
  return{kind,body,photo:'',mood,place:'',cid,title,source,simple,link,img:img||''};
 }
 if(!body&&!photo)return null;
 return{kind,body,photo,mood,place,cid,title:'',source:'',simple:'',link:'',img:''};
}
function cleanComment(b){
 if(!b||typeof b!=='object')return null;
 const postId=parseInt(b.postId,10)||0;
 const body=cleanText(b.body,600);
 const cid=(typeof b.cid==='string'&&/^[a-zA-Z0-9-]{6,64}$/.test(b.cid))?b.cid:null;
 if(postId<=0||!body)return null;
 return{postId,body,cid};
}
function cleanReaction(b){
 if(!b||typeof b!=='object')return null;
 const postId=parseInt(b.postId,10)||0;
 if(postId<=0||!REACTIONS.includes(b.emoji))return null;
 return{postId,emoji:b.emoji};
}
function cleanProfile(b){
 if(!b||typeof b!=='object')return null;
 const bio=cleanText(b.bio,120);
 const cover=cleanCover(b.cover);if(cover===null)return null;
 return{bio,cover};
}
function canDelete(owner,me){return PEOPLE.includes(me)&&owner===me;}
function isMemoryDay(createdIso,md,year){
 // On this day: same month-day, an earlier year (client sends its local md)
 if(!/^\d{2}-\d{2}$/.test(String(md||'')))return false;
 const d=new Date(createdIso);if(isNaN(d))return false;
 const local=new Date(d.getTime());
 const m=String(local.getMonth()+1).padStart(2,'0'),day=String(local.getDate()).padStart(2,'0');
 return (m+'-'+day)===md&&local.getFullYear()<(parseInt(year,10)||9999);
}

// ---------- tables (new only, merge-safe) ----------
let _ready=new Set();
async function ensureSocial(url){
 const h=new URL(cleanDbUrl(url)).hostname;
 if(_ready.has(h))return;
 await sql(url,'CREATE TABLE IF NOT EXISTS angi_social_profiles(sender TEXT PRIMARY KEY,bio TEXT DEFAULT \'\',cover TEXT DEFAULT \'gold\',updated_at TIMESTAMPTZ DEFAULT now())',[]);
 await sql(url,`CREATE TABLE IF NOT EXISTS angi_social_posts(
  id BIGSERIAL PRIMARY KEY,sender TEXT NOT NULL,kind TEXT DEFAULT 'post',
  body TEXT DEFAULT '',photo TEXT DEFAULT '',mood TEXT DEFAULT '',place TEXT DEFAULT '',
  title TEXT DEFAULT '',source TEXT DEFAULT '',simple TEXT DEFAULT '',link TEXT DEFAULT '',img TEXT DEFAULT '',
  pinned BOOLEAN DEFAULT false,deleted BOOLEAN DEFAULT false,cid TEXT,
  created_at TIMESTAMPTZ DEFAULT now())`,[]);
 try{await sql(url,'CREATE UNIQUE INDEX IF NOT EXISTS angi_social_posts_cid_uniq ON angi_social_posts(sender,cid) WHERE cid IS NOT NULL',[]);}catch(e){}
 await sql(url,`CREATE TABLE IF NOT EXISTS angi_social_comments(
  id BIGSERIAL PRIMARY KEY,post_id BIGINT NOT NULL,sender TEXT NOT NULL,body TEXT NOT NULL,
  deleted BOOLEAN DEFAULT false,cid TEXT,created_at TIMESTAMPTZ DEFAULT now())`,[]);
 try{await sql(url,'CREATE UNIQUE INDEX IF NOT EXISTS angi_social_comments_cid_uniq ON angi_social_comments(sender,cid) WHERE cid IS NOT NULL',[]);}catch(e){}
 await sql(url,`CREATE TABLE IF NOT EXISTS angi_social_reactions(
  post_id BIGINT NOT NULL,sender TEXT NOT NULL,emoji TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),PRIMARY KEY(post_id,sender))`,[]);
 _ready.add(h);
}

// ---------- push: existing subscriptions, generic text only ----------
const b64u=b=>Buffer.from(b).toString('base64url');
const unb64u=s=>Buffer.from(String(s),'base64url');
function vapidKeys(code){
 const ep=process.env.ANGI_VAPID_PUBLIC,ev=process.env.ANGI_VAPID_PRIVATE;
 if(ep&&ev)return{pub:unb64u(ep),priv:unb64u(ev)};
 const seed=crypto.hkdfSync('sha256',Buffer.from(String(code)),Buffer.from('angi-vapid-v1'),Buffer.from('vapid'),32);
 const ecdh=crypto.createECDH('prime256v1');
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
const PUSH_PAYLOAD=JSON.stringify({title:'Angi ✿',body:'Something new in Our World 💞',tag:'angi-chat',url:'/?chat=1'});
async function notifyOther(url,code,fromSender,eventId){
 // Best-effort, never blocks the post. Separate claim column so social
 // ids can never collide with chat message ids in last_notified.
 try{
  const other=fromSender==='Zain'?'Angi':'Zain';
  const eid=parseInt(eventId)||0;if(!eid)return;
  await sql(url,'CREATE TABLE IF NOT EXISTS angi_push(endpoint TEXT PRIMARY KEY,sender TEXT NOT NULL,p256dh TEXT NOT NULL,auth TEXT NOT NULL,last_notified BIGINT DEFAULT 0,created_at TIMESTAMPTZ DEFAULT now(),updated_at TIMESTAMPTZ DEFAULT now())',[]);
  try{await sql(url,'ALTER TABLE angi_push ADD COLUMN IF NOT EXISTS social_notified BIGINT DEFAULT 0',[]);}catch(e){}
  const rows=(await sql(url,'SELECT endpoint,p256dh,auth,social_notified FROM angi_push WHERE sender=$1',[other])).rows||[];
  const keys=vapidKeys(code);
  for(const row of rows){
   const claim=await sql(url,'UPDATE angi_push SET social_notified=$2,updated_at=now() WHERE endpoint=$1 AND COALESCE(social_notified,0)<$2 RETURNING endpoint',[row.endpoint,eid]);
   if(!claim.rows||!claim.rows.length)continue;
   try{
    const body=encryptPush(row,PUSH_PAYLOAD);
    const r=await fetch(row.endpoint,{method:'POST',headers:{
     'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'86400',Urgency:'high',
     Authorization:'vapid t='+vapidJwt(row.endpoint,keys)+', k='+b64u(keys.pub)},body});
    if(r.status===404||r.status===410){await sql(url,'DELETE FROM angi_push WHERE endpoint=$1',[row.endpoint]);continue;}
    if(!r.ok)throw new Error('push '+r.status);
   }catch(e){
    try{await sql(url,'UPDATE angi_push SET social_notified=$2 WHERE endpoint=$1 AND social_notified=$3',[row.endpoint,parseInt(row.social_notified)||0,eid]);}catch(_){}
    console.error('angi social push',e&&e.message);}
  }
 }catch(e){console.error('angi social notify',e&&e.message);}
}

// ---------- shaping ----------
function publicPost(r,comments,reactions){
 return{id:parseInt(r.id),sender:r.sender,kind:r.kind||'post',body:r.body||'',
  photo:r.photo||'',mood:r.mood||'',place:r.place||'',title:r.title||'',
  source:r.source||'',simple:r.simple||'',link:r.link||'',img:r.img||'',
  pinned:!!r.pinned,created_at:r.created_at,
  comments:(comments||[]).filter(c=>parseInt(c.post_id)===parseInt(r.id))
   .map(c=>({id:parseInt(c.id),sender:c.sender,body:c.body,created_at:c.created_at})),
  reactions:(reactions||[]).filter(x=>parseInt(x.post_id)===parseInt(r.id))
   .map(x=>({sender:x.sender,emoji:x.emoji}))};
}
async function loadWorld(url,md,year){
 const prof=(await sql(url,'SELECT sender,bio,cover FROM angi_social_profiles',[])).rows||[];
 let avatars={},bios={};
 try{
  const st=(await sql(url,"SELECT sender,avatar,status FROM angi_chat_state WHERE sender IN ('Zain','Angi','__bio__Zain','__bio__Angi')",[])).rows||[];
  for(const r of st){
   if(PEOPLE.includes(r.sender)&&r.avatar)avatars[r.sender]=r.avatar;
   if(String(r.sender).startsWith('__bio__'))bios[String(r.sender).slice(7)]=String(r.status||'').slice(0,120);
  }
 }catch(e){/* chat state absent on a fresh DB — profiles still work */}
 const profiles=PEOPLE.map(name=>{
  const p=prof.find(x=>x.sender===name)||{};
  return{name,bio:p.bio||bios[name]||'',cover:p.cover||'gold',avatar:avatars[name]||''};
 });
 const posts=(await sql(url,`SELECT id,sender,kind,body,photo,mood,place,title,source,simple,link,img,pinned,created_at
  FROM angi_social_posts WHERE deleted=false ORDER BY pinned DESC,created_at DESC,id DESC LIMIT 120`,[])).rows||[];
 const ids=posts.map(p=>parseInt(p.id));
 let comments=[],reactions=[];
 if(ids.length){
  comments=(await sql(url,`SELECT id,post_id,sender,body,created_at FROM angi_social_comments
   WHERE deleted=false AND post_id=ANY($1::bigint[]) ORDER BY created_at ASC,id ASC LIMIT 600`,[ids])).rows||[];
  reactions=(await sql(url,`SELECT post_id,sender,emoji FROM angi_social_reactions
   WHERE post_id=ANY($1::bigint[])`,[ids])).rows||[];
 }
 const shaped=posts.map(p=>publicPost(p,comments,reactions));
 // Memories: same month-day in an earlier year, from a wider window.
 let memories=[];
 if(/^\d{2}-\d{2}$/.test(String(md||''))){
  const old=(await sql(url,`SELECT id,sender,kind,body,photo,mood,place,title,source,simple,link,img,pinned,created_at
   FROM angi_social_posts WHERE deleted=false ORDER BY created_at DESC LIMIT 400`,[])).rows||[];
  memories=old.filter(p=>isMemoryDay(p.created_at,md,year))
   .slice(0,12).map(p=>publicPost(p,comments,reactions));
 }
 return{profiles,posts:shaped,memories};
}

async function handler(req,res){
 try{
  res.setHeader('Cache-Control','no-store');
  const code=String(req.headers['x-angi-code']||'').trim().toLowerCase();
  if(crypto.createHash('sha256').update(code).digest('hex')!==CODE_HASH)
   return res.status(401).json({error:'wrong code'});
  const url=await pickUrl(code);
  await ensureSocial(url);
  if(req.method==='GET'){
   const me=PEOPLE.includes(req.query&&req.query.sender)?req.query.sender:null;
   if(!me)return res.status(400).json({error:'bad sender'});
   const world=await loadWorld(url,req.query.md,req.query.year);
   return res.json({me,...world});
  }
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  const b=req.body||{},me=b.sender,action=b.action;
  if(!PEOPLE.includes(me))return res.status(400).json({error:'bad sender'});

  if(action==='post'){
   const p=cleanPost(b);if(!p)return res.status(400).json({error:'empty or invalid post'});
   let d;
   if(p.cid){
    d=await sql(url,`INSERT INTO angi_social_posts(sender,kind,body,photo,mood,place,title,source,simple,link,img,cid)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     ON CONFLICT (sender,cid) WHERE cid IS NOT NULL DO NOTHING
     RETURNING id,sender,kind,body,photo,mood,place,title,source,simple,link,img,pinned,created_at`,
     [me,p.kind,p.body,p.photo,p.mood,p.place,p.title,p.source,p.simple,p.link,p.img,p.cid]);
    if(!d.rows.length)
     d=await sql(url,'SELECT id,sender,kind,body,photo,mood,place,title,source,simple,link,img,pinned,created_at FROM angi_social_posts WHERE sender=$1 AND cid=$2',[me,p.cid]);
   }else{
    d=await sql(url,`INSERT INTO angi_social_posts(sender,kind,body,photo,mood,place,title,source,simple,link,img)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     RETURNING id,sender,kind,body,photo,mood,place,title,source,simple,link,img,pinned,created_at`,
     [me,p.kind,p.body,p.photo,p.mood,p.place,p.title,p.source,p.simple,p.link,p.img]);
   }
   const post=publicPost(d.rows[0],[],[]);
   notifyOther(url,code,me,post.id*10+1);
   return res.json({ok:true,post});
  }
  if(action==='comment'){
   const c=cleanComment(b);if(!c)return res.status(400).json({error:'empty comment'});
   const target=(await sql(url,'SELECT id,sender FROM angi_social_posts WHERE id=$1 AND deleted=false',[c.postId])).rows||[];
   if(!target.length)return res.status(404).json({error:'post gone'});
   let d;
   if(c.cid){
    d=await sql(url,`INSERT INTO angi_social_comments(post_id,sender,body,cid) VALUES($1,$2,$3,$4)
     ON CONFLICT (sender,cid) WHERE cid IS NOT NULL DO NOTHING
     RETURNING id,post_id,sender,body,created_at`,[c.postId,me,c.body,c.cid]);
    if(!d.rows.length)
     d=await sql(url,'SELECT id,post_id,sender,body,created_at FROM angi_social_comments WHERE sender=$1 AND cid=$2',[me,c.cid]);
   }else{
    d=await sql(url,'INSERT INTO angi_social_comments(post_id,sender,body) VALUES($1,$2,$3) RETURNING id,post_id,sender,body,created_at',[c.postId,me,c.body]);
   }
   const row=d.rows[0];
   notifyOther(url,code,me,c.postId*10+2);
   return res.json({ok:true,comment:{id:parseInt(row.id),postId:parseInt(row.post_id),sender:row.sender,body:row.body,created_at:row.created_at}});
  }
  if(action==='react'){
   const r=cleanReaction(b);if(!r)return res.status(400).json({error:'bad reaction'});
   const target=(await sql(url,'SELECT id FROM angi_social_posts WHERE id=$1 AND deleted=false',[r.postId])).rows||[];
   if(!target.length)return res.status(404).json({error:'post gone'});
   const cur=(await sql(url,'SELECT emoji FROM angi_social_reactions WHERE post_id=$1 AND sender=$2',[r.postId,me])).rows||[];
   if(cur.length&&cur[0].emoji===r.emoji){
    await sql(url,'DELETE FROM angi_social_reactions WHERE post_id=$1 AND sender=$2',[r.postId,me]);
    return res.json({ok:true,emoji:''});
   }
   await sql(url,`INSERT INTO angi_social_reactions(post_id,sender,emoji) VALUES($1,$2,$3)
    ON CONFLICT(post_id,sender) DO UPDATE SET emoji=$3,created_at=now()`,[r.postId,me,r.emoji]);
   return res.json({ok:true,emoji:r.emoji});
  }
  if(action==='pin'){
   const id=parseInt(b.postId,10)||0;if(id<=0)return res.status(400).json({error:'bad post'});
   const d=await sql(url,'UPDATE angi_social_posts SET pinned=$1 WHERE id=$2 AND deleted=false RETURNING id,pinned',[b.pinned===true,id]);
   if(!d.rows.length)return res.status(404).json({error:'post gone'});
   return res.json({ok:true,pinned:!!d.rows[0].pinned});
  }
  if(action==='deletePost'){
   const id=parseInt(b.postId,10)||0;if(id<=0)return res.status(400).json({error:'bad post'});
   const rows=(await sql(url,'SELECT sender FROM angi_social_posts WHERE id=$1 AND deleted=false',[id])).rows||[];
   if(!rows.length)return res.status(404).json({error:'post gone'});
   if(!canDelete(rows[0].sender,me))return res.status(403).json({error:'only your own post'});
   await sql(url,'UPDATE angi_social_posts SET deleted=true,pinned=false WHERE id=$1',[id]);
   return res.json({ok:true});
  }
  if(action==='deleteComment'){
   const id=parseInt(b.commentId,10)||0;if(id<=0)return res.status(400).json({error:'bad comment'});
   const rows=(await sql(url,'SELECT sender FROM angi_social_comments WHERE id=$1 AND deleted=false',[id])).rows||[];
   if(!rows.length)return res.status(404).json({error:'comment gone'});
   if(!canDelete(rows[0].sender,me))return res.status(403).json({error:'only your own comment'});
   await sql(url,'UPDATE angi_social_comments SET deleted=true WHERE id=$1',[id]);
   return res.json({ok:true});
  }
  if(action==='profile'){
   const p=cleanProfile(b);if(!p)return res.status(400).json({error:'invalid profile'});
   await sql(url,`INSERT INTO angi_social_profiles(sender,bio,cover,updated_at) VALUES($1,$2,$3,now())
    ON CONFLICT(sender) DO UPDATE SET bio=$2,cover=$3,updated_at=now()`,[me,p.bio,p.cover]);
   // Keep chat bio in sync (same person, same words).
   try{
    await sql(url,'CREATE TABLE IF NOT EXISTS angi_chat_state(sender TEXT PRIMARY KEY,last_seen BIGINT DEFAULT 0,seen_at TIMESTAMPTZ,typing_until TIMESTAMPTZ,avatar TEXT,status TEXT,last_active TIMESTAMPTZ)',[]);
    await sql(url,'INSERT INTO angi_chat_state(sender,status) VALUES($1,$2) ON CONFLICT(sender) DO UPDATE SET status=$2',['__bio__'+me,p.bio.slice(0,80)]);
   }catch(e){console.error('angi social bio sync',e&&e.message);}
   return res.json({ok:true,profile:{name:me,bio:p.bio,cover:p.cover}});
  }
  return res.status(400).json({error:'bad action'});
 }catch(e){
  console.error('angi social',e&&e.message);
  return res.status(500).json({error:'Our World could not load. Try again.'});
 }
}
module.exports=handler;
module.exports.__test={cleanPost,cleanComment,cleanReaction,cleanProfile,cleanPhoto,cleanCover,cleanLink,canDelete,isMemoryDay,publicPost,PEOPLE,MOODS,REACTIONS,COVERS};
