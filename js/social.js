// 💞 Our World (v179): private social platform for Zain + Angi only.
// Behind the same secret code as Our chat — never public, no third person.
// Profiles, timeline, reactions, comments, pin, memories, feed shares.
const SOCIAL_REACTIONS=['❤️','😂','😮','🥺'];
const SOCIAL_MOODS=['😊','🥰','😂','🥺','😴','🌙','☀️','💪','🌸','🔥','😌','🤍'];
const SOCIAL_COVERS=[['gold','🌻 Gold'],['rose','🌸 Rose'],['night','🌙 Night'],['sky','☁️ Sky'],['green','🌱 Green'],['violet','💜 Violet']];
let socialData=null,socialLoading=false,socialError='',socialMood='',socialPhoto='',
 socialCoverPick='gold',socialCoverPhoto='',socialFilter='',socialOpenComments=new Set();

function socialWho(){return (typeof savedWho==='function'&&savedWho())||'';}
function socialOther(){return socialWho()==='Angi'?'Zain':'Angi';}
function socialTimeAgo(at){
 const t=Date.parse(at);if(!t)return '';
 const s=Math.max(0,Math.floor((Date.now()-t)/1000));
 if(s<90)return 'just now';
 const m=Math.floor(s/60);if(m<60)return m+'m';
 const h=Math.floor(m/60);if(h<24)return h+'h';
 const d=Math.floor(h/24);if(d<7)return d+'d';
 return new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});}
function socialDayLabel(at){
 const d=new Date(at);if(isNaN(d))return '';
 const now=new Date(),y=new Date(now);y.setDate(now.getDate()-1);
 const same=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
 if(same(d,now))return 'Today';
 if(same(d,y))return 'Yesterday';
 return d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});}
function socialAvatar(p,size){
 if(p&&p.avatar)return '<img class="socavatar" style="width:'+size+'px;height:'+size+'px" src="'+esc(p.avatar)+'" alt="">';
 const letter=p&&p.name?p.name[0]:'💞';
 return '<span class="socavatar socletter" style="width:'+size+'px;height:'+size+'px;font-size:'+Math.round(size*.42)+'px">'+esc(letter)+'</span>';}
function socialProfileOf(name){
 const ps=(socialData&&socialData.profiles)||[];
 return ps.find(p=>p.name===name)||{name,bio:'',cover:'gold',avatar:''};}
function socialCoverStyle(p){
 if(p&&p.cover&&p.cover.startsWith('data:image'))
  return 'background-image:url("'+p.cover+'");background-size:cover;background-position:center';
 return '';}

async function socialFetch(method,body,qs){
 const code=(typeof savedCode==='function'&&savedCode())||'';
 const ctl=('AbortController' in window)?new AbortController():null;
 const to=ctl?setTimeout(()=>ctl.abort(),30000):null;
 try{
  const r=await fetch('/api/social'+(qs?'?'+qs:''),{method,cache:'no-store',
   signal:ctl?ctl.signal:undefined,
   headers:{'Content-Type':'application/json','x-angi-code':code},
   body:body?JSON.stringify(body):undefined});
  let d=null;try{d=await r.json();}catch(e){}
  if(!r.ok){const e=new Error((d&&d.error)||('E'+r.status));e.status=r.status;throw e;}
  return d;
 }catch(e){if(e&&e.name==='AbortError')throw new Error('internet too slow');throw e;}
 finally{if(to)clearTimeout(to);}
}
async function socialLoad(){
 const who=socialWho();
 if(!who||!(typeof savedCode==='function'&&savedCode())){renderSocial();return;}
 if(socialLoading)return;socialLoading=true;socialError='';renderSocial();
 try{
  const now=new Date();
  const md=String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  socialData=await socialFetch('GET',null,'sender='+encodeURIComponent(who)+'&md='+md+'&year='+now.getFullYear());
 }catch(e){socialError=e.status===401?'The saved secret code was not accepted. Open Our chat once and type it again.':String(e.message||e);}
 finally{socialLoading=false;renderSocial();}
}
function openOurWorld(){
 const p=$('socialPage');if(!p)return;
 p.hidden=false;angiPanelOpen('socialPage');
 requestAnimationFrame(()=>p.classList.add('open'));
 renderSocial();socialLoad();
}
function closeOurWorld(){
 const p=$('socialPage');if(!p)return;
 angiPanelClose('socialPage',()=>{p.classList.remove('open');
  setTimeout(()=>{p.hidden=true;angiPanelsChanged();},300);});
}
function socialGoChat(){
 closeOurWorld();
 setTimeout(()=>{const s=$('chatSec');if(s)s.scrollIntoView({behavior:'smooth'});toggleChat();},380);
}
function socialSetFilter(name){socialFilter=(socialFilter===name?'':name);renderSocial();
 const p=$('socialPage');if(p)p.scrollTop=0;}

function renderSocial(){
 const body=$('socialBody');if(!body)return;
 const who=socialWho(),code=(typeof savedCode==='function'&&savedCode())||'';
 if(!who||!code){
  body.innerHTML='<div class="soclocked"><div class="soclock">💞</div>'
   +'<h2>Our World is private</h2>'
   +'<p>Only Zain and Angi. Open Our chat once with your secret code — then Our World opens here, no code again.</p>'
   +'<button class="socbtn main" onclick="socialGoChat()">💬 Open Our chat</button></div>';
  return;
 }
 if(!socialData){
  body.innerHTML=socialLoading||!socialError
   ?'<div class="socskel"></div><div class="socskel"></div><div class="socskel"></div>'
   :'<div class="soclocked"><h2>Our World could not load</h2><p>'+esc(socialError)+'</p>'
    +'<button class="socbtn main" onclick="socialLoad()">↻ Try again</button></div>';
  return;
 }
 const me=socialProfileOf(who),other=socialProfileOf(socialOther());
 const posts=(socialData.posts||[]).filter(p=>!socialFilter||p.sender===socialFilter);
 const pinned=posts.filter(p=>p.pinned),rest=posts.filter(p=>!p.pinned);
 const memories=(socialData.memories||[]).filter(p=>!socialFilter||p.sender===socialFilter);
 let html='';
 // profiles — two people, one world
 html+='<div class="socprofiles">'+[me,other].map(p=>
  '<article class="socprofile cover-'+esc(String(p.cover||'gold').startsWith('data:')?'photo':p.cover)+'" style="'+socialCoverStyle(p)+'">'
  +'<div class="socprofileveil"></div><div class="socprofilein">'
  +socialAvatar(p,54)
  +'<b>'+esc(p.name)+(p.name===who?' · you':'')+'</b>'
  +'<p>'+esc(p.bio||'only two people ✿')+'</p>'
  +'<div class="socprofilebtns">'
  +'<button onclick="socialSetFilter(\''+p.name+'\')">'+(socialFilter===p.name?'✕ All posts':'Posts')+'</button>'
  +(p.name===who?'<button onclick="socialEditProfile()">✎ Edit profile</button>':'')
  +'</div></div></article>').join('')+'</div>';
 if(socialError)html+='<p class="socerror">⚠️ '+esc(socialError)+' Showing what was loaded.</p>';
 if(memories.length){
  html+='<section class="socsection"><h2>🕰️ On this day</h2>'
   +'<p class="socsectionsub">A memory from this same day, another year.</p>'
   +memories.map(p=>socialPostHtml(p,true)).join('')+'</section>';
 }
 // composer
 html+='<section class="soccomposer"><div class="soccomposerhead">'+socialAvatar(me,38)
  +'<textarea id="socialText" rows="2" maxlength="1200" placeholder="Share a moment with '+esc(socialOther())+'…"></textarea></div>'
  +(socialPhoto?'<div class="socpreview"><img src="'+esc(socialPhoto)+'" alt=""><button onclick="socialClearPhoto()" aria-label="Remove photo">✕</button></div>':'')
  +'<div class="socmoods" aria-label="Mood">'+SOCIAL_MOODS.map(m=>
    '<button class="'+(socialMood===m?'on':'')+'" onclick="socialPickMood(\''+m+'\')" aria-pressed="'+(socialMood===m)+'">'+m+'</button>').join('')+'</div>'
  +'<div class="soccomposerrow">'
  +'<button class="socbtn" onclick="document.getElementById(\'socialPhotoPick\').click()">📷 Photo</button>'
  +'<input id="socialPlace" maxlength="60" placeholder="📍 Place (optional, typed by you)">'
  +'<button class="socbtn main" id="socialPostBtn" onclick="socialPost()">Post 💞</button></div>'
  +'<p class="socnote">Place is only what you type — Our World never takes GPS.</p></section>';
 if(pinned.length)
  html+='<section class="socsection"><h2>📌 Pinned</h2>'+pinned.map(p=>socialPostHtml(p)).join('')+'</section>';
 html+='<section class="socsection"><h2>'+(socialFilter?esc(socialFilter)+'’s posts':'Our timeline')+'</h2>';
 if(!rest.length&&!pinned.length)
  html+='<div class="socempty"><div>💞</div><b>Your world starts here</b>'
   +'<p>Post the first moment — words, a photo, a mood. Only you two will ever see it.</p></div>';
 else{
  let lastDay='';
  for(const p of rest){
   const day=socialDayLabel(p.created_at);
   if(day!==lastDay){html+='<div class="socday">'+esc(day)+'</div>';lastDay=day;}
   html+=socialPostHtml(p);
  }
 }
 html+='</section>'
  +'<p class="socfoot">💞 Our World — private for Zain and Angi only. Nothing here is public. '
  +'New posts and comments send a quiet generic notification, never the words.</p>';
 body.innerHTML=html;
}
function socialPostHtml(p,isMemory){
 const who=socialWho(),prof=socialProfileOf(p.sender),mine=p.sender===who;
 const reacts=p.reactions||[],comments=p.comments||[];
 const open=socialOpenComments.has(p.id);
 let h='<article class="socpost" id="socpost-'+p.id+'"><header>'
  +socialAvatar(prof,40)
  +'<div class="socpostwho"><b>'+esc(p.sender)+'</b>'
  +'<small>'+esc(socialTimeAgo(p.created_at))
  +(p.mood?' · feeling '+esc(p.mood):'')
  +(p.place?' · 📍 '+esc(p.place):'')
  +(isMemory?' · 🕰️ memory':'')+'</small></div>'
  +'<div class="socposttools">'
  +'<button onclick="socialPin('+p.id+','+(!p.pinned)+')" aria-label="'+(p.pinned?'Unpin':'Pin')+' post" title="'+(p.pinned?'Unpin':'Pin')+'">📌</button>'
  +(mine?'<button onclick="socialDeletePost('+p.id+')" aria-label="Delete my post" title="Delete">🗑</button>':'')
  +'</div></header>';
 if(p.kind==='feed'){
  h+='<a class="socfeedcard" href="'+esc(p.link)+'" target="_blank" rel="noopener">'
   +(p.img?'<img loading="lazy" decoding="async" src="'+esc(p.img)+'" alt="" onerror="this.remove()">':'')
   +'<span class="socfeedcat">🌻 Angi Feed · '+esc(p.source)+'</span>'
   +'<b>'+esc(p.title)+'</b>'
   +(p.simple?'<span class="socfeedsimple">'+esc(p.simple)+'</span>':'')
   +'<small>Read at '+esc(p.source)+' ↗</small></a>';
  if(p.body)h+='<p class="socpostbody">'+esc(p.body)+'</p>';
 }else{
  if(p.body)h+='<p class="socpostbody">'+esc(p.body)+'</p>';
  if(p.photo)h+='<img class="socpostimg" loading="lazy" decoding="async" src="'+esc(p.photo)+'" alt="" onclick="socialViewPhoto(this.src)">';
 }
 h+='<div class="socactions"><span class="socreacts">'
  +SOCIAL_REACTIONS.map(e=>{
    const who2=reacts.filter(r=>r.emoji===e).map(r=>r.sender);
    const on=who2.includes(who);
    return '<button class="'+(on?'on':'')+'" onclick="socialReact('+p.id+',\''+e+'\')" aria-pressed="'+on+'" aria-label="React '+e+'">'
     +e+(who2.length?'<small>'+who2.length+'</small>':'')+'</button>';}).join('')
  +'</span><button class="soccommentbtn" onclick="socialToggleComments('+p.id+')">💬 '
  +(comments.length?comments.length+' comment'+(comments.length>1?'s':''):'Comment')+'</button></div>';
 if(reacts.length)
  h+='<p class="socreactwho">'+reacts.map(r=>esc(r.sender)+' '+esc(r.emoji)).join(' · ')+'</p>';
 if(open){
  h+='<div class="soccomments">'
   +comments.map(c=>'<div class="soccomment">'+socialAvatar(socialProfileOf(c.sender),28)
     +'<div><b>'+esc(c.sender)+'</b> <small>'+esc(socialTimeAgo(c.created_at))+'</small>'
     +'<p>'+esc(c.body)+'</p></div>'
     +(c.sender===who?'<button onclick="socialDeleteComment('+p.id+','+c.id+')" aria-label="Delete my comment">🗑</button>':'')
     +'</div>').join('')
   +'<div class="soccommentrow"><input id="soccomment-'+p.id+'" maxlength="600" placeholder="Write to '+esc(p.sender===who?socialOther():p.sender)+'…" enterkeyhint="send" onkeydown="if(event.key===\'Enter\')socialComment('+p.id+')">'
   +'<button onclick="socialComment('+p.id+')">Send</button></div></div>';
 }
 return h+'</article>';
}
function socialViewPhoto(src){
 const v=$('photoViewer');if(!v)return;
 const img=$('pvImg');if(img)img.src=src;
 v.classList.add('open');
}
function socialPickMood(m){socialMood=(socialMood===m?'':m);
 const t=$('socialText'),v=t?t.value:'',pl=$('socialPlace'),pv=pl?pl.value:'';
 renderSocial();
 const t2=$('socialText');if(t2)t2.value=v;
 const p2=$('socialPlace');if(p2)p2.value=pv;}
function socialClearPhoto(){socialPhoto='';renderSocial();}
function socialPhotoPicked(input){
 const f=input.files&&input.files[0];input.value='';if(!f)return;
 // Reuse the chat media road: shrink on the phone before it travels.
 shrink(f,1280,.8,d=>{
  if(d.length>950000){shrink(f,900,.68,d2=>{socialPhoto=d2;renderSocial();});return;}
  socialPhoto=d;renderSocial();});
}
async function socialPost(){
 const who=socialWho();if(!who)return;
 const t=$('socialText'),body=(t?t.value:'').trim();
 const pl=$('socialPlace'),place=(pl?pl.value:'').trim();
 if(!body&&!socialPhoto){toast('Write something, or add a photo 💞');return;}
 const btn=$('socialPostBtn');if(btn){btn.disabled=true;btn.textContent='Posting…';}
 try{
  const d=await socialFetch('POST',{sender:who,action:'post',kind:'post',
   body,photo:socialPhoto,mood:socialMood,place,cid:AngiCore.newCid()});
  socialPhoto='';socialMood='';
  if(socialData&&d.post)socialData.posts=[d.post,...(socialData.posts||[])];
  renderSocial();toast('💞 Posted in Our World');
  const p=$('socialPage');if(p)p.scrollTo({top:0,behavior:'smooth'});
 }catch(e){
  toast('Post did not go ('+e.message+'). Nothing was faked.','Retry',socialPost);
  if(btn){btn.disabled=false;btn.textContent='Post 💞';}
 }
}
async function socialReact(postId,emoji){
 const who=socialWho();if(!who)return;
 try{
  const d=await socialFetch('POST',{sender:who,action:'react',postId,emoji});
  const post=(socialData.posts||[]).find(p=>p.id===postId)
   ||(socialData.memories||[]).find(p=>p.id===postId);
  if(post){
   post.reactions=(post.reactions||[]).filter(r=>r.sender!==who);
   if(d.emoji)post.reactions.push({sender:who,emoji:d.emoji});
  }
  renderSocial();
 }catch(e){toast('Reaction did not save ('+e.message+')');}
}
function socialToggleComments(postId){
 if(socialOpenComments.has(postId))socialOpenComments.delete(postId);
 else socialOpenComments.add(postId);
 renderSocial();
 if(socialOpenComments.has(postId)){
  const inp=$('soccomment-'+postId);if(inp)inp.focus();}
}
async function socialComment(postId){
 const who=socialWho();if(!who)return;
 const inp=$('soccomment-'+postId),body=(inp?inp.value:'').trim();
 if(!body)return;
 try{
  const d=await socialFetch('POST',{sender:who,action:'comment',postId,body,cid:AngiCore.newCid()});
  const post=(socialData.posts||[]).find(p=>p.id===postId)
   ||(socialData.memories||[]).find(p=>p.id===postId);
  if(post&&d.comment)post.comments=[...(post.comments||[]),d.comment];
  renderSocial();
 }catch(e){toast('Comment did not go ('+e.message+').','Retry',()=>socialComment(postId));}
}
async function socialPin(postId,pinned){
 try{
  await socialFetch('POST',{sender:socialWho(),action:'pin',postId,pinned});
  const post=(socialData.posts||[]).find(p=>p.id===postId);
  if(post)post.pinned=pinned;
  if(socialData)socialData.posts.sort((a,b)=>
   (b.pinned-a.pinned)||(Date.parse(b.created_at)-Date.parse(a.created_at)));
  renderSocial();toast(pinned?'📌 Pinned in Our World':'📌 Unpinned');
 }catch(e){toast('Pin did not save ('+e.message+')');}
}
function socialConfirm(text,fn){
 if(typeof askBox==='function'){/* fall through to native confirm below */}
 if(window.confirm(text))fn();
}
async function socialDeletePost(postId){
 socialConfirm('Delete your post from Our World?',async()=>{
  try{
   await socialFetch('POST',{sender:socialWho(),action:'deletePost',postId});
   if(socialData){
    socialData.posts=(socialData.posts||[]).filter(p=>p.id!==postId);
    socialData.memories=(socialData.memories||[]).filter(p=>p.id!==postId);}
   renderSocial();toast('🗑 Post deleted');
  }catch(e){toast('Delete did not work ('+e.message+')');}
 });
}
async function socialDeleteComment(postId,commentId){
 socialConfirm('Delete your comment?',async()=>{
  try{
   await socialFetch('POST',{sender:socialWho(),action:'deleteComment',commentId});
   const post=(socialData.posts||[]).find(p=>p.id===postId);
   if(post)post.comments=(post.comments||[]).filter(c=>c.id!==commentId);
   renderSocial();toast('🗑 Comment deleted');
  }catch(e){toast('Delete did not work ('+e.message+')');}
 });
}
function socialEditProfile(){
 const who=socialWho(),me=socialProfileOf(who);
 socialCoverPick=String(me.cover||'gold').startsWith('data:')?'photo':(me.cover||'gold');
 socialCoverPhoto=String(me.cover||'').startsWith('data:')?me.cover:'';
 let s=$('socialSheet');
 if(!s){s=document.createElement('div');s.id='socialSheet';
  s.innerHTML='<div class="feedsheetback" onclick="socialCloseSheet()"></div><div class="feedsheetcard" role="dialog" aria-modal="true"></div>';
  $('socialPage').appendChild(s);}
 s.querySelector('.feedsheetcard').innerHTML=
  '<div class="feedsheetgrab"></div><h3>✎ Your profile</h3>'
  +'<label class="socfield">Bio<input id="socialBio" maxlength="120" value="'+esc(me.bio||'')+'" placeholder="A few words about you…"></label>'
  +'<p class="socfieldlabel">Cover</p><div class="soccoverpick">'
  +SOCIAL_COVERS.map(([k,label])=>'<button data-cover="'+k+'" class="cover-'+k+(socialCoverPick===k?' on':'')
    +'" onclick="socialPickCover(\''+k+'\')">'+label+'</button>').join('')
  +'<button data-cover="photo" class="'+(socialCoverPick==='photo'?'on':'')
    +'" onclick="document.getElementById(\'socialCoverPick\').click()">📷 Cover photo</button></div>'
  +(socialCoverPhoto?'<img class="soccoverpreview" src="'+esc(socialCoverPhoto)+'" alt="">':'')
  +'<button class="feedsheetbtn" onclick="document.getElementById(\'avatarPick\').click()">📷 Change my profile picture</button>'
  +'<button class="feedsheetbtn main" onclick="socialSaveProfile()">Save profile 💞</button>'
  +'<button class="feedsheetbtn quiet" onclick="socialCloseSheet()">Cancel</button>';
 s.hidden=false;requestAnimationFrame(()=>s.classList.add('open'));
}
function socialPickCover(k){socialCoverPick=k;
 document.querySelectorAll('.soccoverpick button').forEach(b=>
  b.classList.toggle('on',b.dataset.cover===k));}
function socialCoverPicked(input){
 const f=input.files&&input.files[0];input.value='';if(!f)return;
 shrink(f,1200,.76,d=>{
  if(d.length>650000){shrink(f,900,.64,d2=>{socialCoverPhoto=d2;socialCoverPick='photo';socialEditProfile();});return;}
  socialCoverPhoto=d;socialCoverPick='photo';socialEditProfile();});
}
function socialCloseSheet(){const s=$('socialSheet');if(!s)return;
 s.classList.remove('open');setTimeout(()=>{s.hidden=true;},220);}
async function socialSaveProfile(){
 const who=socialWho();if(!who)return;
 const bio=($('socialBio')?$('socialBio').value:'').trim().slice(0,120);
 const cover=socialCoverPick==='photo'?(socialCoverPhoto||'gold'):socialCoverPick;
 try{
  await socialFetch('POST',{sender:who,action:'profile',bio,cover});
  const me=socialProfileOf(who);me.bio=bio;me.cover=cover;
  if(socialData){const p=socialData.profiles.find(x=>x.name===who);
   if(p){p.bio=bio;p.cover=cover;}}
  socialCloseSheet();renderSocial();toast('💞 Profile saved');
 }catch(e){toast('Profile did not save ('+e.message+').','Retry',socialSaveProfile);}
}
// 🌻 Feed → Our World (called from the Feed share sheet)
async function socialPostFeed(it){
 const who=socialWho(),code=(typeof savedCode==='function'&&savedCode())||'';
 if(!who||!code){
  toast('💞 Open Our chat once with your code — then posting to Our World works.');
  return false;
 }
 const card=(typeof feedShareCard==='function')?feedShareCard(it)
  :{title:it.title,source:it.source,link:it.link,simple:'',img:it.img||''};
 try{
  await socialFetch('POST',{sender:who,action:'post',kind:'feed',
   title:card.title,source:card.source,link:card.link,simple:card.simple,
   img:card.img,body:'',cid:AngiCore.newCid()});
  socialData=null; // next open loads fresh, with the new post on top
  toast('💞 Posted to Our World');
  return true;
 }catch(e){
  toast('Not posted to Our World ('+e.message+'). Nothing was faked.');
  return false;
 }
}
