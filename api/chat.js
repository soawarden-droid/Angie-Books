const crypto=require('crypto');
const BLOB="/pQf3Q1x/z/FCzwPYsv5S5C34vR3DsBsNyZAZE0DxnA2COv3InwasI0w4GkdpqXuJNvtMqqzmUZ4f1LDvMgjuuO86LIAS0Xn5lzDH4KYaojBDHoian0INi78yhNcI+usWDSh00vUeufEpJnC/iR08UQfZOYvHva9XybbtJy6hGOj5e+HgybQRNWlNIApU2WMb8/0b6glhUs0W64FUzkM+ZdC2VX81SgmS0oPbfaOPkxfJ9qBhYeiNCAWecRxOV3qF+c5Kz1uLLeytWml";
const CODE_HASH="41769ec600c038324bb55b308db4101ad2b4e913be8ba591e6347627d6fc135d";
function dbUrl(code){
 const raw=Buffer.from(BLOB,'base64');const salt=raw.subarray(0,16),nonce=raw.subarray(16,28),ct=raw.subarray(28);
 const key=crypto.pbkdf2Sync(code,salt,200000,32,'sha256');
 const decipher=crypto.createDecipheriv('aes-256-gcm',key,nonce);
 decipher.setAuthTag(ct.subarray(ct.length-16));
 return Buffer.concat([decipher.update(ct.subarray(0,ct.length-16)),decipher.final()]).toString();
}
async function sql(url,query,params){
 const host=new URL(url).hostname;
 const r=await fetch('https://'+host+'/sql',{method:'POST',headers:{'Neon-Connection-String':url,'Content-Type':'application/json'},body:JSON.stringify({query,params})});
 if(!r.ok)throw new Error('db '+r.status);
 return r.json();
}
module.exports=async(req,res)=>{
 try{
  const code=String(req.headers['x-angi-code']||'').trim().toLowerCase();
  if(crypto.createHash('sha256').update(code).digest('hex')!==CODE_HASH)return res.status(401).json({error:'wrong code'});
  const url=dbUrl(code);
  if(req.method==='GET'){
   const after=parseInt((req.query&&req.query.after)||'0',10)||0;
   const d=await sql(url,'SELECT id,sender,body,created_at FROM angi_chat WHERE id>$1 ORDER BY id ASC LIMIT 200',[after]);
   const st=await sql(url,'SELECT sender,last_seen,typing_until,avatar,status,last_active FROM angi_chat_state',[]);const pinRow=st.rows.find(r=>r.sender==='__pin__');
   const del=await sql(url,'SELECT id FROM angi_chat_deleted',[]);return res.json({messages:d.rows,state:st.rows.filter(r=>r.sender!=='__pin__'),pinned:pinRow?String(pinRow.last_seen):null,deleted:del.rows.map(r=>String(r.id))});
  }
  if(req.method==='POST'){
   const {sender,body,action,seen}=req.body||{};
   if(action==='edit'){
    const mid=parseInt(req.body.id,10);
    const d=await sql(url,'UPDATE angi_chat SET body=$1 WHERE id=$2 AND sender=$3 RETURNING id,sender,body,created_at',[String(body).slice(0,900000),mid,sender]);
    if(!d.rows.length)return res.status(403).json({error:'not yours'});
    return res.json({message:d.rows[0]});
   }
   if(action==='pin'){
    const mid=parseInt(req.body.id,10);
    await sql(url,"INSERT INTO angi_chat_state(sender,status) VALUES('__pin__',NULL) ON CONFLICT(sender) DO NOTHING",[]);
    await sql(url,'UPDATE angi_chat_state SET last_seen=$1 WHERE sender=$2',[mid,'__pin__']);
    return res.json({ok:true});
   }
   if(action==='react'){
    const mid=parseInt(req.body.id,10);const emoji=String(req.body.emoji||'').slice(0,8);
    const cur=await sql(url,'SELECT body FROM angi_chat WHERE id=$1',[mid]);
    if(!cur.rows.length)return res.status(404).json({error:'gone'});
    let payload;try{payload=JSON.parse(cur.rows[0].body);}catch(e){payload={t:'text',d:cur.rows[0].body};}
    payload.react=payload.react||{};if(payload.react[sender]===emoji)delete payload.react[sender];else payload.react[sender]=emoji;
    const d=await sql(url,'UPDATE angi_chat SET body=$1 WHERE id=$2 RETURNING id,sender,body,created_at',[JSON.stringify(payload),mid]);
    return res.json({message:d.rows[0]});
   }
   if(action==='presence'){
    const st=['online','offline','sleeping','busy','working'].includes(req.body.status)?req.body.status:'online';
    await sql(url,'INSERT INTO angi_chat_state(sender,status,last_active) VALUES($1,$2,now()) ON CONFLICT(sender) DO UPDATE SET status=$2,last_active=now()',[sender,st]);
    return res.json({ok:true});
   }
   if(action==='avatar'){
    const av=String(req.body.avatar||'');if(av.length>300000)return res.status(400).json({error:'too big'});
    await sql(url,'INSERT INTO angi_chat_state(sender,avatar) VALUES($1,$2) ON CONFLICT(sender) DO UPDATE SET avatar=$2',[sender,av]);
    return res.json({ok:true});
   }
   if(action==='deleteMany'){
    const ids=(req.body.ids||[]).map(x=>parseInt(x,10)).filter(Boolean).slice(0,500);
    if(!ids.length)return res.status(400).json({error:'none'});
    const own=await sql(url,'SELECT id FROM angi_chat WHERE sender=$1 AND id=ANY($2)',[sender,ids]);
    const ownIds=own.rows.map(r=>parseInt(r.id));
    if(ownIds.length){await sql(url,'DELETE FROM angi_chat WHERE id=ANY($1)',[ownIds]);
     for(const id of ownIds)await sql(url,'INSERT INTO angi_chat_deleted(id) VALUES($1) ON CONFLICT DO NOTHING',[id]);}
    return res.json({ok:true,deleted:ownIds.length});
   }
   if(action==='clearMine'){
    const own=await sql(url,'SELECT id FROM angi_chat WHERE sender=$1',[sender]);
    const ownIds=own.rows.map(r=>parseInt(r.id));
    if(ownIds.length){await sql(url,'DELETE FROM angi_chat WHERE sender=$1',[sender]);
     for(const id of ownIds)await sql(url,'INSERT INTO angi_chat_deleted(id) VALUES($1) ON CONFLICT DO NOTHING',[id]);}
    return res.json({ok:true,deleted:ownIds.length});
   }
   if(action==='delete'){
    const mid=parseInt(req.body.id,10);
    const own=await sql(url,'SELECT id FROM angi_chat WHERE id=$1 AND sender=$2',[mid,sender]);
    if(!own.rows.length)return res.status(403).json({error:'not yours'});
    await sql(url,'DELETE FROM angi_chat WHERE id=$1',[mid]);
    await sql(url,'INSERT INTO angi_chat_deleted(id) VALUES($1) ON CONFLICT DO NOTHING',[mid]);
    return res.json({ok:true});
   }
   if(action==='seen'||action==='typing'){
    if(!['Zain','Angi'].includes(sender))return res.status(400).json({error:'bad'});
    if(action==='seen')await sql(url,'INSERT INTO angi_chat_state(sender,last_seen) VALUES($1,$2) ON CONFLICT(sender) DO UPDATE SET last_seen=GREATEST(angi_chat_state.last_seen,$2)',[sender,parseInt(seen,10)||0]);
    else await sql(url,"INSERT INTO angi_chat_state(sender,typing_until) VALUES($1,now()+interval '6 seconds') ON CONFLICT(sender) DO UPDATE SET typing_until=now()+interval '6 seconds'",[sender]);
    return res.json({ok:true});
   }
   if(!['Zain','Angi'].includes(sender)||!body||String(body).length>900000)return res.status(400).json({error:'bad message'});
   const d=await sql(url,'INSERT INTO angi_chat(sender,body) VALUES($1,$2) RETURNING id,sender,body,created_at',[sender,String(body)]);
   return res.json({message:d.rows[0]});
  }
  return res.status(405).json({error:'method'});
 }catch(e){return res.status(500).json({error:'chat error'});}
};
