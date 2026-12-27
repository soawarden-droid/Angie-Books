// 🌍 Angi Feed (v165, Zain order 2026-12-28): the world, about everything.
// Real RSS via api/feed.js (BBC, Al Jazeera, NASA, ScienceDaily).
// Headlines verbatim from source. Saved/read/gentle stay on this phone.
const FEED_CATS_UI=[
 ['foryou','✨ For You'],['world','🌍 World'],['science','🔬 Science'],
 ['space','🚀 Space'],['tech','💻 Technology'],['health','❤️ Health'],
 ['culture','🎭 Culture'],['sport','⚽ Sport'],['saved','🔖 Saved']];
const FEED_CAT_LABEL={world:'🌍 World',science:'🔬 Science',space:'🚀 Space',
 tech:'💻 Technology',health:'❤️ Health',culture:'🎭 Culture',sport:'⚽ Sport'};
// 🌸 Gentle feed: simple keyword filter, her choice, default OFF (everything).
const FEED_GENTLE_WORDS=['war','killed','killing','dead','death','dies','died','attack','bomb','missile','strike','shooting','shot','murder','terror','hostage','earthquake','flood','fire kills','crash kills','explosion','genocide','massacre','suicide','rape','abuse','funeral','airstrike','invasion','troops','soldiers killed','victims'];
function feedIsGentleSafe(it){
 const t=(' '+(it.title||'')+' '+(it.desc||'')+' ').toLowerCase();
 return !FEED_GENTLE_WORDS.some(w=>t.includes(w));}
function feedTimeAgo(at,now){
 if(!at)return '';
 const s=Math.max(0,Math.floor(((now||Date.now())-at)/1000));
 if(s<90)return 'just now';
 const m=Math.floor(s/60);if(m<60)return m+' min ago';
 const h=Math.floor(m/60);if(h<24)return h+(h===1?' hour ago':' hours ago');
 const d=Math.floor(h/24);if(d<7)return d+(d===1?' day ago':' days ago');
 return new Date(at).toLocaleDateString(undefined,{day:'numeric',month:'short'});}
function feedFreshLabel(at,now){
 if(!at)return '';
 const m=Math.floor(((now||Date.now())-at)/60000);
 if(m<15)return '● Just in';
 if(m<60)return '● Fresh';
 return '';}
function feedClock(at){
 if(!at)return '';
 return new Date(at).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});}
function feedImgCard(u){return (u||'').replace('/standard/1280/','/standard/800/');}
function feedForYou(items){
 // Mixed river: newest first, but no category may flood — round-robin
 // by category inside each 3-hour freshness band keeps it "everything".
 const sorted=[...items].sort((a,b)=>(b.at||0)-(a.at||0));
 const out=[],used=new Set();let bandStart=0;
 while(bandStart<sorted.length){
  const bandEnd=bandStart+Math.max(8,sorted.slice(bandStart).filter(
   it=>(sorted[bandStart].at||0)-(it.at||0)<3*3600*1000).length);
  const band=sorted.slice(bandStart,bandEnd),byCat={};
  for(const it of band){(byCat[it.cat]=byCat[it.cat]||[]).push(it);}
  let added=true;
  while(added){added=false;
   for(const c of Object.keys(byCat)){
    const it=byCat[c].shift();
    if(it&&!used.has(it.link)){used.add(it.link);out.push(it);added=true;}}}
  bandStart=bandEnd;}
 return out;}

let feedCat='foryou',feedData=null,feedQuery='',feedLoading=false,feedError='',feedSavedAt=0;
function feedSaved(){try{return JSON.parse(localStorage.getItem('angi-feed-saved')||'[]');}catch(e){return[];}}
function feedReadSet(){try{return JSON.parse(localStorage.getItem('angi-feed-read')||'[]');}catch(e){return[];}}
function feedGentleOn(){try{return localStorage.getItem('angi-feed-gentle')==='1';}catch(e){return false;}}
function feedToggleGentle(){try{localStorage.setItem('angi-feed-gentle',feedGentleOn()?'0':'1');}catch(e){}
 toast(feedGentleOn()?'🌸 Gentle feed ON — hard news hidden':'🌍 Gentle feed OFF — everything shown');
 renderFeed();}
function feedToggleSave(link){let s=feedSaved();
 s=s.includes(link)?s.filter(x=>x!==link):[link,...s].slice(0,200);
 try{localStorage.setItem('angi-feed-saved',JSON.stringify(s));}catch(e){}
 renderFeed();}
function feedMarkRead(link){let r=feedReadSet();
 if(!r.includes(link)){r=[link,...r].slice(0,400);
  try{localStorage.setItem('angi-feed-read',JSON.stringify(r));}catch(e){}}}
function feedOpenItem(i){const it=feedVisible()[i];if(!it)return;
 feedMarkRead(it.link);window.open(it.link,'_blank','noopener');renderFeed();}
function feedExplain(i){const it=feedVisible()[i];if(!it)return;
 feedMarkRead(it.link);closeFeed();
 try{localStorage.setItem('angi-ai-sources','1');}catch(e){}
 if(typeof refreshSourcesBtn==='function')refreshSourcesBtn();
 openAI();
 sendAI('Explain this news in simple words: "'+it.title+'" ('+it.source+'). '+
  (it.desc?('The source says: '+it.desc+' '):'')+
  'What happened, why does it matter, and what is still not known?',
  '✨ Explain news',{sources:true});}

async function feedFetch(force){
 if(feedLoading)return;feedLoading=true;feedError='';renderFeed();
 const typed=($('chatCode')&&$('chatCode').value||'').replace(/[^a-zA-Z0-9-]/g,'').toLowerCase();
 const ctl=('AbortController' in window)?new AbortController():null;
 const to=ctl?setTimeout(()=>ctl.abort(),25000):null;
 try{const r=await fetch('/api/feed',{method:'POST',cache:'no-store',
   signal:ctl?ctl.signal:undefined,
   headers:{'Content-Type':'application/json','x-angi-code':typed||savedCode()},
   body:JSON.stringify({action:'feed',force:!!force})});
  let d=null;try{d=await r.json();}catch(e){}
  if(!r.ok)throw new Error(r.status===401?
   'Open Our chat once with your code, then Angi Feed will load.':
   ((d&&d.message)||'The feed could not be reached.'));
  if(!d||!Array.isArray(d.items)||!d.items.length)
   throw new Error('No stories arrived. Try refresh in a little while.');
  feedData=d;feedSavedAt=Date.now();
  try{localStorage.setItem('angi-feed-cache',
   JSON.stringify({at:feedSavedAt,items:d.items.slice(0,120)}));}catch(e){}
 }catch(e){feedError=String(e&&e.message||e);
  if(!feedData){try{const c=JSON.parse(localStorage.getItem('angi-feed-cache')||'null');
   if(c&&Array.isArray(c.items)&&c.items.length){
    feedData={items:c.items,sources:[],fetchedAt:c.at};feedSavedAt=c.at;}}catch(_){}}
 }finally{if(to)clearTimeout(to);feedLoading=false;renderFeed();}}
function feedRefresh(){feedFetch(true);}

function openFeed(){const p=$('feedPage');if(!p)return;p.hidden=false;angiPanelOpen('feedPage');
 requestAnimationFrame(()=>p.classList.add('open'));
 renderFeed();
 if(!feedData)feedFetch(false);
 else if(Date.now()-feedSavedAt>30*60*1000)feedFetch(false);}
function closeFeed(){const p=$('feedPage');if(!p)return;angiPanelClose('feedPage',()=>{
 p.classList.remove('open');setTimeout(()=>{p.hidden=true;angiPanelsChanged();},320);});}
function feedSetCat(c){feedCat=c;renderFeed();
 const p=$('feedPage');if(p)p.scrollTop=0;}
function feedSearch(v){feedQuery=String(v||'').toLowerCase();renderFeedGrid();}

function feedVisible(){
 if(!feedData||!feedData.items)return[];
 let items=feedData.items;
 if(feedCat==='saved'){const s=feedSaved();items=items.filter(it=>s.includes(it.link));}
 else if(feedCat==='foryou')items=feedForYou(items);
 else items=items.filter(it=>it.cat===feedCat);
 if(feedGentleOn()&&feedCat!=='saved')items=items.filter(feedIsGentleSafe);
 if(feedQuery)items=items.filter(it=>
  (it.title+' '+(it.desc||'')+' '+it.source).toLowerCase().includes(feedQuery));
 return items;}

function renderFeed(){
 document.querySelectorAll('#feedTabs button').forEach(b=>
  b.classList.toggle('on',b.dataset.cat===feedCat));
 const g=$('feedGentleBtn');
 if(g){const on=feedGentleOn();g.textContent=on?'🌸 Gentle feed ON':'🌸 Gentle feed';
  g.classList.toggle('on',on);g.setAttribute('aria-pressed',on?'true':'false');}
 const st=$('feedStatus');
 if(st){let msg='';
  if(feedLoading)msg='Loading the world… 🌍';
  else if(feedError&&feedData)msg='⚠️ '+feedError+' Showing saved feed from '+
   new Date(feedSavedAt).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})+'.';
  else if(feedData)msg=feedData.items.length+' stories · fetched '+feedClock(feedData.fetchedAt||feedSavedAt)+' · '+feedTimeAgo(feedSavedAt);
  st.textContent=msg;}
 renderFeedGrid();}
function renderFeedGrid(){
 const el=$('feedGrid');if(!el)return;
 if(!feedData){
  el.innerHTML='<article class="knowcard"><p>'+(feedLoading?
   'Loading the world… 🌍':esc(feedError||'Tap 🔄 to load Angi Feed.'))+'</p></article>';
  return;}
 const items=feedVisible(),saved=feedSaved(),read=feedReadSet();
 if(!items.length){
  el.innerHTML='<article class="knowcard"><p>'+(feedCat==='saved'?
   'No saved stories yet. Tap 🔖 on any story to keep it here.':
   feedGentleOn()?'🌸 Nothing gentle here right now. Try another section, or turn Gentle feed off.':
   'No stories here right now. Tap 🔄 refresh.')+'</p></article>';return;}
 const heroIdx=items.findIndex(it=>it.img);
 const hero=heroIdx>=0?items[heroIdx]:null;
 const rest=items.filter((_,i)=>i!==heroIdx).slice(0,79);
 const meta=(it)=>'<span class="feedcat">'+esc(FEED_CAT_LABEL[it.cat]||it.cat)+'</span>'
  +(feedFreshLabel(it.at)?'<span class="feedfresh">'+esc(feedFreshLabel(it.at))+'</span>':'')
  +'<span>'+esc(it.source)+(it.at?' · published '+esc(feedClock(it.at))+' · '+esc(feedTimeAgo(it.at)):'')+'</span>';
 const btns=(it,i)=>'<div class="knowbtns"><button class="knowbtn main" onclick="feedOpenItem('+i+')">Read at '+esc(it.source)+' →</button>'
  +'<button class="knowbtn" onclick="feedExplain('+i+')">✨ Explain simple</button>'
  +'<button class="knowbtn" onclick="feedToggleSave(\''+it.link.replace(/'/g,"\\'")+'\')" aria-label="Save story">'+(saved.includes(it.link)?'🔖 Saved':'🔖 Save')+'</button></div>';
 let html='';
 if(hero){const i=heroIdx,isRead=read.includes(hero.link);
  html+='<article class="feedhero'+(isRead?' read':'')+'">'
  +'<img class="feedheroimg" src="'+esc(hero.img)+'" alt="" fetchpriority="high" decoding="async" onerror="this.remove()">'
  +'<div class="feedheroshade"></div><div class="feedheropad">'
  +'<div class="feedmeta">'+meta(hero)+(isRead?'<span>✓ read</span>':'')+'</div>'
  +'<h2'+(hero.rtl?' dir="rtl" lang="fa"':'')+'><button class="feedtitle" onclick="feedOpenItem('+i+')">'+esc(hero.title)+'</button></h2>'
  +(hero.desc?'<p'+(hero.rtl?' dir="rtl" lang="fa"':'')+'>'+esc(hero.desc)+'</p>':'')
  +btns(hero,i)+'</div></article>';}
 html+=rest.map(it=>{const i=items.indexOf(it),isRead=read.includes(it.link);
  return '<article class="feedcard'+(isRead?' read':'')+'">'
  +(it.img?'<button class="feedimg" onclick="feedOpenItem('+i+')" aria-label="Open story"><img loading="lazy" decoding="async" src="'+esc(feedImgCard(it.img))+'" alt="" onerror="this.parentNode.remove()"></button>'
    :'<div class="feednoimg" aria-hidden="true"><span>'+esc((FEED_CAT_LABEL[it.cat]||'🌍').split(' ')[0])+'</span></div>')
  +'<div class="feedpad"><div class="feedmeta">'+meta(it)+(isRead?'<span>✓ read</span>':'')+'</div>'
  +'<h3'+(it.rtl?' dir="rtl" lang="fa"':'')+'><button class="feedtitle" onclick="feedOpenItem('+i+')">'+esc(it.title)+'</button></h3>'
  +(it.desc?'<p'+(it.rtl?' dir="rtl" lang="fa"':'')+'>'+esc(it.desc)+'</p>':'')
  +btns(it,i)+'</div></article>';}).join('');
 el.innerHTML=html;}
