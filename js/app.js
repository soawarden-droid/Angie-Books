try{if(new URLSearchParams(location.search).has('reset')){['angi-pin-hash','angi-chat-code','angi-chat-who'].forEach(k=>localStorage.removeItem(k));history.replaceState(null,'','/');}}catch(e){}
const safeParse=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'');return v==null?d:v;}catch(e){return d;}};
let today=[],library=[],filter='today',currentId=null,fs=18.5;
const $=id=>document.getElementById(id);window.$=$;
// v164 audit: new panels (Knowledge/Physics/Boxing/Noor/TRX/BH/Quadrantids)
// join the phone-back stack + covered-chat + GPS-pill rules like older pages.
const ANGI_VERSION=218;
const ANGI_PANELS=['feedPage','trxPage','noorPage','boxPage','labPage','knowPage','bhScene','quadScene'];
function angiPanelOpen(id){try{if(!(history.state&&history.state.panel===id))history.pushState({panel:id},'','#'+id);}catch(e){}angiPanelsChanged();}
function angiPanelClose(id,hide){if(history.state&&history.state.panel===id){window.__angiPanelHide=hide;history.back();}else{hide();angiPanelsChanged();}}
function angiAnyPanelOpen(){return ANGI_PANELS.some(id=>{const el=$(id);return el&&!el.hidden;});}
function angiPanelsChanged(){if(typeof gpsPillSync==='function')angiSafe(gpsPillSync);angiMaybeApplyUpdate();}
function angiUpdateSafe(){try{
 if(angiAnyPanelOpen())return false;
 if(!$('chatMain').hidden)return false; // never yank chat (typing/call/reading)
 for(const id of ['drawPage','handPage','dreamPage','skyPage','universePage','earthPage','aiWrap','callScreen']){const el=$(id);if(el&&!el.hidden)return false;}
 if($('reader')&&$('reader').style.display==='block')return false;
 const inp=$('chatInput');if(inp&&inp.value.trim())return false;
 return true;}catch(e){return false;}}
function angiMaybeApplyUpdate(){try{if(!window.__angiUpdatePending)return;if(angiUpdateSafe()){window.__angiUpdatePending=false;angiUpdateReload();}}catch(e){}}
const saved=()=>safeParse('angi-saved',[]);
const readSet=()=>safeParse('angi-read',[]);

const FEELS=[['beautiful','✿ Beautiful'],['good','♡ Good'],['boring','🥱 Boring'],['notforme','✕ Not for me']];
const feelMap=()=>safeParse('angi-feel',{});
function setFeel(f){const m=feelMap();if(m[currentId]===f)delete m[currentId];else m[currentId]=f;localStorage.setItem('angi-feel',JSON.stringify(m));render();syncFeel();}
function syncFeel(){const cur=feelMap()[currentId];const html=FEELS.map(([k,label])=>`<button class="feel${cur===k?' on':''}" onclick="setFeel('${k}')">${label}</button>`).join('');$('feelRow').innerHTML=html;const t=$('feelRowTop');if(t)t.innerHTML=html;}
function feelBadge(it){const f=feelMap()[idOf(it)];const found=FEELS.find(x=>x[0]===f);return found?`<span class="feelbadge">${found[1]}</span>`:'';}

function toggleRead(id){let r=readSet();r=r.includes(id)?r.filter(x=>x!==id):[...r,id];localStorage.setItem('angi-read',JSON.stringify(r));render();syncRead();renderReadCount();renderRoads();}
function readStats(){const seen=new Set(),read=new Set(readSet());let total=0,done=0;const cats={};for(const it of library){const id=idOf(it);if(seen.has(id))continue;seen.add(id);total++;const c=it.category||'Book';if(!cats[c])cats[c]={total:0,done:0};cats[c].total++;if(read.has(id)){done++;cats[c].done++;}}return{total,done,left:total-done,pct:total?Math.round(done/total*100):0,cats};}
function renderReadCount(){const el=$('readCard');if(!el)return;const s=readStats();if(!s.total){el.hidden=true;return;}el.hidden=false;$('readBig').textContent=s.done+' of '+s.total+' read';$('readLeft').textContent=s.left===0?'All read \u271f Beautiful.':s.left+' left to read';$('readPct').textContent=s.pct+'%';$('readBar').style.width=s.pct+'%';$('readCats').innerHTML=['Novel','Science','Medical','Improvement'].filter(c=>s.cats[c]).map(c=>'<span>'+c+' <b>'+s.cats[c].done+'/'+s.cats[c].total+'</b></span>').join('');const ls=$('libReadSub');if(ls)ls.textContent=s.done+' of '+s.total+' read \u00b7 '+s.left+' left';}
function syncRead(){const done=readSet().includes(currentId);$('rRead').textContent=done?'✓ Read':'○ Mark read';$('rRead').classList.toggle('done',done);const _rs=library.length?readStats():null;$('bigDone').textContent=done?('✓ Read — done ✿'+(_rs?' · '+_rs.done+' of '+_rs.total+' read, '+_rs.left+' left':'')):'✓ I read this — done';$('bigDone').classList.toggle('done',done);}
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const idOf=it=>(it.date||'today')+'|'+it.title;
function toggleSave(id){let s=saved();s=s.includes(id)?s.filter(x=>x!==id):[...s,id];localStorage.setItem('angi-saved',JSON.stringify(s));render();syncSave();}
function syncSave(){$('rSave').textContent=saved().includes(currentId)?'♥ Saved':'♡ Save';}
let archiveLoadedAt=0,archiveLoading=false;
// v210: every book fetch has a deadline + one retry. A hanging fetch used
// to leave today/library empty forever (and archiveLoading stuck true).
async function fetchJsonDeadline(url,ms){
 for(let attempt=0;attempt<2;attempt++){
  const ctl=('AbortController' in window)?new AbortController():null;
  const to=ctl?setTimeout(()=>ctl.abort(),ms):null;
  try{const r=await fetch(url,{signal:ctl?ctl.signal:undefined});if(!r.ok)throw new Error('http '+r.status);return await r.json();}
  catch(e){if(attempt===1)throw e;await new Promise(r=>setTimeout(r,900));}
  finally{if(to)clearTimeout(to);}
 }
}
async function loadArchive(force){
 if(archiveLoading)return;
 if(!force&&library.length&&Date.now()-archiveLoadedAt<30*60*1000)return;
 archiveLoading=true;
 try{const a=await fetchJsonDeadline('/data/archive.json'+(force?'?t='+Date.now():''),30000);library=a.items||[];archiveLoadedAt=Date.now();}
 catch(e){setTimeout(()=>angiSafe(()=>loadArchive(false)),20000);} // heal when net returns
 finally{archiveLoading=false;}
 $('stBooks').textContent=library.length;
 $('stDays').textContent=new Set(library.map(i=>i.date)).size;
 angiSafe(renderRoads);angiSafe(render);angiSafe(renderContinue);
}
async function load(force){
 // v210: last good today's books paint instantly from this phone, then
 // fresh copy replaces them. Weak/filtered net can no longer blank home.
 if(!today.length){try{const c=JSON.parse(localStorage.getItem('angi-daily-cache')||'null');
  if(c&&c.items&&c.items.length){today=c.items.map(it=>({...it,date:it.date||c.date}));$('todayLabel').textContent=c.label||c.date||'';angiSafe(render);}}catch(e){}}
 try{const d=await fetchJsonDeadline('/data/daily.json'+(force?'?t='+Date.now():''),15000);today=(d.items||[]).map(it=>({...it,date:it.date||d.date}));$('todayLabel').textContent=d.label||d.date||'';
  try{localStorage.setItem('angi-daily-cache',JSON.stringify(d));}catch(e){}}
 catch(e){if(!today.length)setTimeout(()=>angiSafe(()=>load(false)),15000);}
 angiSafe(renderRoads);angiSafe(render);
 // archive (200KB, every book body) loads AFTER first paint, cached by SW
 if(force)await loadArchive(true);
 else if(window.requestIdleCallback)requestIdleCallback(()=>loadArchive(false),{timeout:900});
 else setTimeout(()=>loadArchive(false),600);
}
function renderRoads(){
 const roads=[['Novel','Stories that stay in the heart'],['Science','The universe, simply'],['Medical','Your body, simply'],['Improvement','A better life, step by step']];
 $('roads').innerHTML=roads.map(([c,sub])=>{const n=library.filter(i=>i.category===c).length;
 const rd=library.filter(i=>i.category===c&&readSet().includes(idOf(i))).length;return `<div class="tile" onclick="setFilter('${c}')"><img loading="lazy" decoding="async" src="/assets/section-${c.toLowerCase()}.jpg" alt=""><div class="shade"><h3>${c}</h3><span>${sub} · ${rd}/${n} read</span></div></div>`}).join('');
}
function setFilter(f){if(f!=='today'){const r=$('libRows');if(r.hidden)toggleDoor('lib');}else closeDoors();if($('reader').style.display==='block')closeReader();filter=f;document.querySelectorAll('#nav button,#bottomNav button').forEach(b=>b.classList.toggle('on',b.dataset.f===f));
 $('todaySec').style.display=(f==='today')?'':'none';
 $('libTitle').textContent=f==='today'?'The Library':f==='all'?'The Library':f==='saved'?'Saved books':f;
 $('libSub').textContent=f==='saved'?'Your saved books, kept on this phone.':'Every book, newest first.';
 render();document.getElementById('libSec').scrollIntoView({behavior:'smooth'});}
document.querySelectorAll('#nav button,#bottomNav button').forEach(b=>b.onclick=()=>setFilter(b.dataset.f));
function doSearch(){const q=$('q').value.trim().toLowerCase();if(!q)return;filter='search:'+q;if($('libRows').hidden)toggleDoor('lib');if(!library.length)loadArchive(false).then(()=>render());render();
 document.getElementById('libSec').scrollIntoView({behavior:'smooth'});}
$('q').addEventListener('keydown',e=>{if(e.key==='Enter')doSearch();});
function visible(){
 if(filter==='today'||filter==='all')return library;
 if(filter==='saved')return library.filter(i=>saved().includes(idOf(i)));
 if(filter.startsWith('search:')){const q=filter.slice(7);return library.filter(i=>(i.title+' '+i.category+' '+(i.subtitle||'')).toLowerCase().includes(q));}
 return library.filter(i=>i.category===filter);
}
function render(){renderReadCount();
 $('todayGrid').innerHTML=today.map((it,i)=>`<div class="tcard" onclick="openToday(${i})"><span class="tag">${esc(it.category)}</span><h3>${esc(it.title)}</h3><p>${esc(it.summary||it.subtitle||'')}</p><div class="read">${readSet().includes(idOf(it))?'✓ Read':'Read the full book →'}</div></div>`).join('');
 if($('libRows').hidden&&filter==='today'){$('empty').hidden=true;return;}
 const list=visible();
 $('empty').hidden=list.length>0;
 $('libRows').innerHTML=list.map((it,i)=>{const idx=library.indexOf(it);const sv=saved().includes(idOf(it));
 return `<div class="row" onclick="openBook(${idx})"><div class="num">${String(i+1).padStart(2,'0')}</div>
 <div><h3>${esc(it.title)}${readSet().includes(idOf(it))?'<span class="readbadge">✓ Read</span>':'<span class="unreaddot"></span>'}${feelBadge(it)}</h3><p>${esc(it.subtitle||'')} ${it.date?'· '+it.date:''}</p></div>
 <span class="tag">${esc(it.category)}</span>
 <button class="bookmark ${sv?'saved':''}" onclick="event.stopPropagation();toggleSave('${idOf(it).replace(/'/g,"\\'")}')">${sv?'♥':'♡'}</button>
 <span class="go">Read →</span></div>`}).join('');
}
function show(it){currentId=idOf(it);history.pushState({reader:currentId},'', '#book');$('home').style.display='none';$('reader').style.display='block';$('bottomNav').style.visibility='hidden';$('installBar').style.visibility='hidden';window.scrollTo(0,0);
 $('rcat').textContent=it.category+(it.date?' · '+it.date:'');$('rtitle').textContent=it.title;$('rsub').textContent=it.subtitle||'';
 $('rbody').innerHTML=(it.body||[]).map((p,i)=>`<p data-i="${i}">${esc(p)}</p>`).join('');if(typeof rtOnBookShown==='function')rtOnBookShown();
 const _vb=$('rvoicebox'),_db=$('rdebatebox');
 if(_vb&&_db){const va=$('rvoice'),da=$('rdebate');try{va.pause();da.pause();}catch(e){}
  _vb.hidden=!it.voice;_db.hidden=!it.debate;const _xb=$('rvisualbox');if(_xb){_xb.hidden=!it.visual;const xf=$('rvisual');if(it.visual)xf.src=it.visual;else xf.removeAttribute('src');}$('rlisten').hidden=!(it.voice||it.debate||it.visual);
  if(it.voice)va.src=it.voice;else va.removeAttribute('src');
  if(it.debate)da.src=it.debate;else da.removeAttribute('src');
  const dl=$('rdebatelines');if(dl)dl.innerHTML=(it.debateLines||[]).map(l=>`<p><b>${esc(l[0])}:</b> ${esc(l[1])}</p>`).join('');
  const dw=$('rdebatewords');if(dw)dw.hidden=!(it.debateLines&&it.debateLines.length);}
 if(it.terms&&it.terms.length){$('rterms').hidden=false;$('rtermslist').innerHTML=it.terms.map(t=>`<li><b>${esc(t[0])}</b> — ${esc(t[1])}</li>`).join('');}else $('rterms').hidden=true;
 if(it.note){$('rnote').hidden=false;$('rnote').textContent=it.note;}else $('rnote').hidden=true;
 syncSave();syncRead();syncFeel();}
function openBook(i){show(library[i]);}
function openToday(i){const t=today[i];const full=library.find(x=>x.title===t.title);show(full?{...full,note:t.note||full.note,terms:t.terms||full.terms,voice:t.voice||full.voice,debate:t.debate||full.debate,debateLines:t.debateLines||full.debateLines,visual:t.visual||full.visual}:t);}
function closeReader(){if(history.state&&history.state.reader){history.back();return;}hideReader();}
function hideReader(){try{$('rvoice').pause();$('rdebate').pause();const xf=$('rvisual');if(xf)xf.removeAttribute('src');}catch(e){}if(typeof rtStop==='function')rtStop(true);$('reader').style.display='none';$('home').style.display='';$('bottomNav').style.visibility='';$('installBar').style.visibility='';$('progress').style.width='0';}
function fontSize(d){fs=Math.min(24,Math.max(15,fs+d));document.documentElement.style.setProperty('--fs',fs+'px');}
window.addEventListener('scroll',()=>{if($('reader').style.display==='block'){const h=document.documentElement;const p=h.scrollTop/(h.scrollHeight-h.clientHeight)*100;$('progress').style.width=p+'%';}},{passive:true});

function toggleTheme(){document.body.classList.toggle('dark');const d=document.body.classList.contains('dark');localStorage.setItem('angi-theme',d?'dark':'light');$('themeBtn').textContent=d?'☀':'☾';}
if(localStorage.getItem('angi-theme')==='dark'||(!localStorage.getItem('angi-theme')&&matchMedia('(prefers-color-scheme: dark)').matches)){document.body.classList.add('dark');$('themeBtn').textContent='☀';}
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;showInstall();});
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
function showInstall(){if(standalone||localStorage.getItem('angi-install-dismissed')||localStorage.getItem('angi-installed'))return;$('installBar').style.display='flex';
 if(isIOS&&!deferredPrompt){$('installText').innerHTML='Tap <b>Share</b> below, then <b>Add to Home Screen</b>.';$('installBtn').textContent='How?';}}
function dismissInstall(){$('installBar').style.display='none';localStorage.setItem('angi-install-dismissed','1');}
$('installBtn').onclick=async()=>{if(deferredPrompt){const dp=deferredPrompt;deferredPrompt=null;dp.prompt();const c=await dp.userChoice;if(c&&c.outcome==='accepted')localStorage.setItem('angi-installed','1');dismissInstall();}
 else{toast('To install Angi on iPhone:\n\n1. Tap the Share button in Safari\n2. Tap "Add to Home Screen"\n3. Tap Add\n\nAngi will live on your home screen like an app.');}};
if(isIOS)setTimeout(showInstall,2500);
async function footInstallTap(){if(deferredPrompt){const dp=deferredPrompt;deferredPrompt=null;dp.prompt();const c=await dp.userChoice;if(c&&c.outcome==='accepted'){localStorage.setItem('angi-installed','1');toast('Angi installed ✿');}return;}
 toast(isIOS?'To install Angi on iPhone: tap Share below, then Add to Home Screen, then Add.':'To install: tap Chrome menu ⋮ at the top, then Add to Home screen / Install app.');}
if(standalone){const _fi=document.getElementById('footInstall');if(_fi)_fi.style.display='none';}
window.addEventListener('appinstalled',()=>{localStorage.setItem('angi-installed','1');$('installBar').style.display='none';});
async function shareBook(){const it=library.find(x=>idOf(x)===currentId)||today.find(x=>idOf(x)===currentId);const title=it?it.title:'Angi';
 const data={title:'Angi — '+title,text:'"'+title+'" on Angi. Beautiful books, in simple words.',url:location.origin+'/'};
 if(navigator.share){try{await navigator.share(data);}catch(e){}}else{await navigator.clipboard.writeText(data.text+' '+data.url);toast('Link copied. Share it with someone you love.');}}
function markRead(it){let r=JSON.parse(localStorage.getItem('angi-reading')||'[]');r=r.filter(x=>x!==idOf(it));r.unshift(idOf(it));localStorage.setItem('angi-reading',JSON.stringify(r.slice(0,3)));renderContinue();}
function renderContinue(){const r=JSON.parse(localStorage.getItem('angi-reading')||'[]');const items=r.map(id=>library.find(i=>idOf(i)===id)).filter(Boolean);
 $('contSec').hidden=!items.length;
 $('contRows').innerHTML=items.map(it=>`<div class="row" onclick="openBook(${library.indexOf(it)})"><div><h3>${esc(it.title)}${readSet().includes(idOf(it))?'<span class="readbadge">✓ Read</span>':'<span class="unreaddot"></span>'}${feelBadge(it)}</h3><p>${esc(it.category)} · continue</p></div><span class="go">Continue →</span></div>`).join('');}
const _show=show;show=function(it){_show(it);markRead(it);const w=(it.body||[]).join(' ').split(/\s+/).length;$('rTime').textContent=Math.max(1,Math.round(w/180))+' min read';};

function toggleDoor(which){const rows=$(which==='lib'?'libRows':'verseRows');const arrow=$(which==='lib'?'libArrow':'verseArrow');const open=rows.hidden;rows.hidden=!open;if(which==='lib'){$('libHead').hidden=!open;if(open){if(!library.length)loadArchive(false);angiSafe(render);}}arrow.textContent=open?'‹':'›';if(open){history.pushState({door:which},'','#'+which);rows.scrollIntoView({behavior:'smooth',block:'start'});}}
function closeDoors(){$('libRows').hidden=true;$('libHead').hidden=true;$('verseRows').hidden=true;$('libArrow').textContent='›';$('verseArrow').textContent='›';}

window.addEventListener('popstate',()=>{
 const _fm=$('chatMenu');if(_fm&&!_fm.hidden&&_fm.classList.contains('featDrawer')){closeFeaturesDrawer(true);return;}
 const _ab0=$('askBox');if(_ab0&&!_ab0.hidden){askDone(false);return;}
 if(typeof aiIsOpen==='function'&&aiIsOpen()){closeAI();
  const _pn=ANGI_PANELS.some(id=>{const el=$(id);return el&&!el.hidden;});
  if(!_pn&&document.body.classList.contains('chat-open'))history.pushState({chat:1},'','#chat');
  return;}
 const _panel=ANGI_PANELS.find(id=>{const el=$(id);return el&&!el.hidden;});
 if(_panel){const hide=window.__angiPanelHide;window.__angiPanelHide=null;
  if(hide)hide();else{const el=$(_panel);el.classList.remove('open');el.hidden=true;
   if(_panel==='bhScene')angiSafe(closeBlackHoleDrama);if(_panel==='quadScene')angiSafe(closeQuadrantids);}
  angiPanelsChanged();return;}
 const _pv=$('photoViewer');if(_pv&&_pv.classList.contains('open')){closeViewer();if(document.body.classList.contains('chat-open'))history.pushState({chat:1},'','#chat');return;}
 const _ab=$('askBox');if(_ab&&!_ab.hidden){askDone(false);if(document.body.classList.contains('chat-open'))history.pushState({chat:1},'','#chat');return;}
 const _pp2=$('pinPad');if(_pp2&&!_pp2.hidden){pinCancel();if(document.body.classList.contains('chat-open'))history.pushState({chat:1},'','#chat');return;}
 if(typeof aiIsOpen==='function'&&aiIsOpen()){closeAI();if(document.body.classList.contains('chat-open'))history.pushState({chat:1},'','#chat');return;}if(!$('drawPage').hidden){closeDraw();if(document.body.classList.contains('chat-open'))history.pushState({chat:1},'','#chat');return;}if(!$('earthPage').hidden){closeEarth();if(document.body.classList.contains('chat-open'))history.pushState({chat:1},'','#chat');return;}if(!$('universePage').hidden){closeUniverse();if(document.body.classList.contains('chat-open'))history.pushState({chat:1},'','#chat');return;}if(!$('skyPage').hidden){closeSky();if(document.body.classList.contains('chat-open'))history.pushState({chat:1},'','#chat');return;}if(!$('dreamPage').hidden){closeJournal();if(document.body.classList.contains('chat-open'))history.pushState({chat:1},'','#chat');return;}if(!$('handPage').hidden){closeHand();if(document.body.classList.contains('chat-open'))history.pushState({chat:1},'','#chat');return;}if(document.body.classList.contains('chat-open'))closeChatPage();else if(!$('moviePage').hidden)hideMovie();else if($('reader').style.display==='block')hideReader();else closeDoors();});
async function refreshAll(){const b=$('refreshBtn');if(b.disabled)return;b.disabled=true;b.textContent='↻ …';try{showVerse(true);loadWeather();await load(true);loadMovies(true);renderContinue();}finally{b.disabled=false;b.textContent='↻ Refresh';}}
async function showVerse(force){const el=document.getElementById('dailyVerse');try{const d=await fetchJsonDeadline('data/verses.json'+(force?'?t='+Date.now():''),12000);const v=d.items[0];el.innerHTML=`<div class="vk">✿ Verse of the day</div><div class="va" dir="rtl" lang="ar">${v.arabic}</div><div class="vt">“${v.translation}”</div><div class="vs">${v.source}</div><div class="vmean"><b>Deep meaning, in simple words</b><br>${v.meaning}</div>`;renderVerses(d.items);}catch(_){}}
function renderVerses(items){const box=document.getElementById('verseRows');if(!box)return;box.innerHTML=items.map(v=>`<div class="vrow"><div class="vdate">${v.date}</div><div class="va" dir="rtl" lang="ar">${v.arabic}</div><div class="vt">“${v.translation}”</div><div class="vs">${v.source}</div><div class="vmean">${v.meaning}</div></div>`).join('');}
angiSafe(()=>showVerse());


let lastMyId=0,typingSent=0,bulkLoading=false,emojiOpen=false;
// v124 seen receipts, rebuilt: otherSeenUpTo is monotonic, persisted per
// identity, and merged — never replaced — by every poll. ROOT of Zain's
// 'seen disappears on rejoin': bubbles rebuilt with ✓ on reopen while
// updateTicks early-returned because the seen value had not changed.
let otherSeenUpTo=0,otherSeenAt=null,readTimes={}; // v187 exact per-message seen_at
function seenCacheKey(){return 'angi-seen-other-'+(chatWho||'');}
function loadSeenCache(){try{otherSeenUpTo=Math.max(otherSeenUpTo||0,parseInt(localStorage.getItem(seenCacheKey())||'0')||0);}catch(e){}}
function saveSeenCache(){try{localStorage.setItem(seenCacheKey(),String(otherSeenUpTo));if(otherSeenAt)localStorage.setItem(seenCacheKey()+'-at',String(otherSeenAt));}catch(e){}}
function loadReadTimes(){try{readTimes=JSON.parse(localStorage.getItem('angi-readtimes-'+(chatWho||''))||'{}')||{};otherSeenAt=localStorage.getItem(seenCacheKey()+'-at')||otherSeenAt;}catch(e){readTimes={};}}
function saveReadTimes(){try{const ks=Object.keys(readTimes).sort((a,b)=>parseInt(a)-parseInt(b)).slice(-300);const o={};ks.forEach(k=>o[k]=readTimes[k]);readTimes=o;localStorage.setItem('angi-readtimes-'+(chatWho||''),JSON.stringify(o));}catch(e){}}
function applyReads(reads){if(!Array.isArray(reads)||!reads.length)return;let ch=false;for(const r of reads){const id=String(r.msg_id||r.id||'');if(id&&r.seen_at&&readTimes[id]!==r.seen_at){readTimes[id]=r.seen_at;ch=true;if(msgStore[id])msgStore[id].seen_at=r.seen_at;}}if(ch)saveReadTimes();}
function fmtExactTime(ts){const d=new Date(ts);if(isNaN(d))return'';const t=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false});const now=new Date(),day=x=>x.getFullYear()+'-'+x.getMonth()+'-'+x.getDate();if(day(d)===day(now))return t;const y=new Date(now);y.setDate(now.getDate()-1);if(day(d)===day(y))return'Yesterday '+t;return d.toLocaleDateString([],{day:'numeric',month:'short',year:d.getFullYear()===now.getFullYear()?undefined:'numeric'})+' '+t;}
function msgSeenInfo(m){const id=parseInt(m.id)||0;const exact=m.seen_at||readTimes[String(id)]||(id&&id===otherSeenUpTo?otherSeenAt:null);const seen=!!exact||(id>0&&id<=otherSeenUpTo);return{seen,exact:seen?exact:null};}
function handleState(state){
 if(!Array.isArray(state)||!state.length)return;
 const other=chatWho==='Zain'?'Angi':'Zain';const o=state.find(x=>x.sender===other);
 if(o){
  const merged=AngiCore.mergeSeen(otherSeenUpTo,o.last_seen);
  if(merged!==otherSeenUpTo){otherSeenUpTo=merged;saveSeenCache();}
  if(o.seen_at)otherSeenAt=o.seen_at;
 }
 if($('seenLine'))$('seenLine').textContent=(lastMyId&&otherSeenUpTo>=lastMyId)?'✓✓ Seen':'';
 updateTicks(otherSeenUpTo);
 if($('typingLine'))$('typingLine').textContent=(o&&o.typing_until&&new Date(o.typing_until)>new Date())?(other+' is typing…'):'';}
// Mark seen ONLY for other-person messages actually in the viewport,
// chat open + page visible. Failed POST retries; 60s heartbeat re-sends
// the same cursor so a DB1/DB2 switch cannot strand the receipt.
let _seenSent=0,_seenAckAt=0,_seenBusy=false,_seenTimer=null,_seenFails=0,_seenQueued=false;
function chatCovered(){return ['drawPage','handPage','dreamPage','skyPage','universePage','earthPage','aiWrap','knowPage','labPage','boxPage','noorPage','trxPage','feedPage','bhScene','quadScene'].some(id=>{const el=$(id);return el&&!el.hidden;})||!!document.querySelector('#photoViewer.open,#pinPad:not([hidden])');}
function viewedSeenUpTo(){
 const box=$('chatMsgs');if(!box||$('chatMain').hidden||document.hidden||chatCovered())return 0;
 const br=box.getBoundingClientRect();
 const rects=Object.values(msgEls).map(el=>{const r=el.getBoundingClientRect();
  return{id:el.dataset.id,sender:el.dataset.sender,top:r.top,bottom:r.bottom};});
 let v=AngiCore.visibleSeenUpTo(rects,chatWho,br.top,br.bottom);
 if(box.scrollHeight-box.scrollTop-box.clientHeight<80){
  for(const el of Object.values(msgEls))if(el.dataset.sender!==chatWho&&el.isConnected)v=Math.max(v,parseInt(el.dataset.id)||0);
 }
 return v;
}
async function markSeen(force){
 if(_seenBusy){_seenQueued=true;return;}
 if(!chatWho||$('chatMain').hidden||document.hidden)return;
 const viewed=viewedSeenUpTo();
 const due=viewed>_seenSent||(force&&viewed>0&&Date.now()-_seenAckAt>60000);
 if(!viewed||!due)return;
 _seenBusy=true;
 try{
  const d=await chatFetch('POST',{sender:chatWho,action:'seen',seen:viewed},null,6000);
  _seenSent=Math.max(_seenSent,viewed,(d&&parseInt(d.last_seen))||0);
  _seenAckAt=Date.now();_seenFails=0;
 }catch(e){
  _seenFails++;
  clearTimeout(_seenTimer);
  _seenTimer=setTimeout(()=>angiSafe(()=>markSeen(true)),Math.min(30000,3000*Math.pow(2,_seenFails-1)));
 }finally{_seenBusy=false;if(_seenQueued){_seenQueued=false;scheduleMarkSeen();}}
}
let _seenDeb=null;
setTimeout(()=>{const b=$('chatMsgs');if(b&&!b._seenBound){b._seenBound=1;b.addEventListener('scroll',scheduleMarkSeen,{passive:true});}},0);
function scheduleMarkSeen(){clearTimeout(_seenDeb);_seenDeb=setTimeout(()=>angiSafe(()=>markSeen(false)),350);}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.body.classList.contains('chat-open')){scheduleMarkSeen();angiSafe(()=>pollChat());}});
window.addEventListener('focus',()=>{if(document.body.classList.contains('chat-open')){scheduleMarkSeen();angiSafe(pollChat);}});

let chatTimer=null,chatLast=0,chatWho=localStorage.getItem('angi-chat-who')||'';
function setWho(w){const lock=localStorage.getItem('angi-chat-who');if(lock&&w&&lock!==w){w=lock;$('chatErr').textContent='This phone is '+lock+' 🔒 — identity is locked on this phone.';}chatWho=w;if(w)localStorage.setItem('angi-chat-who',w);$('whoZain').classList.toggle('on',w==='Zain');$('whoAngi').classList.toggle('on',w==='Angi');const _wl=$('chatWhoLabel');if(_wl)_wl.textContent=w||'';if(w)$('chatErr').textContent='';$('whoZain').disabled=!!w&&w!=='Zain';$('whoAngi').disabled=!!w&&w!=='Angi';$('whoZain').style.opacity=$('whoZain').disabled?.35:1;$('whoAngi').style.opacity=$('whoAngi').disabled?.35:1;document.querySelectorAll('#chatMsgs .msg').forEach(d=>{d.classList.toggle('me',d.dataset.sender===w);d.classList.toggle('her',d.dataset.sender!==w);});}
function savedWho(){const w=localStorage.getItem('angi-chat-who');return (w==='Zain'||w==='Angi')?w:'';}
function savedCode(){return (localStorage.getItem('angi-chat-code')||'').replace(/[^a-zA-Z0-9-]/g,'').toLowerCase();}
function restoreIdentity(){if(!chatWho){const w=savedWho();if(w)chatWho=w;}return chatWho;}
function changeWho(){stopChatSnow();if(typeof resetDrawState==='function')resetDrawState();document.body.classList.remove('chat-open');document.body.style.overflow='';clearTimeout(chatTimer);emojiOpen=false;$('emojiBar').hidden=true;$('emojiBar').classList.remove('open');$('chatMain').hidden=true;$('chatBox').hidden=false;$('chatSetup').hidden=false;localStorage.removeItem('angi-chat-who');setWho('');}

// v65: every open/close starts clean — no panel, menu or overlay from before may show
function resetChatUI(){
 ['chatMenu','statusPanel','moodPanel','wallPanel','galleryPanel','selectBar','emojiBar','replyBar','pinnedBar','summaryPanel','fontPanel','profilePanel','capsulePanel'].forEach(id=>{const el=$(id);if(el)el.hidden=true;});
 if(typeof closeAI==='function')closeAI(true);
 emojiOpen=false;const _eb=$('emojiBar');if(_eb)_eb.classList.remove('open');const _ebtn=$('emojiBtn');if(_ebtn)_ebtn.textContent='😊';
 closeActions();closeViewer();const _hc=$('hugCard');if(_hc)_hc.hidden=true;const _hr=$('heartRain');if(_hr){_hr.hidden=true;_hr.innerHTML='';}
 const pp=$('pinPad');if(pp)pp.hidden=true;if(pinResolve){const r=pinResolve;pinResolve=null;r(null);}
 const ab=$('askBox');if(ab)ab.hidden=true;if(askResolve){const r=askResolve;askResolve=null;r(false);}
 const dp=$('drawPage');if(dp&&!dp.hidden)closeDraw();
 const hp=$('handPage');if(hp&&!hp.hidden)closeHand();
 const jp=$('dreamPage');if(jp&&!jp.hidden)closeJournal();
 const sp=$('skyPage');if(sp&&!sp.hidden)closeSky();const up=$('universePage');if(up&&!up.hidden)closeUniverse();
 selectMode=false;selected.clear();
 document.querySelectorAll('#chatMsgs .msg.selected').forEach(el=>el.classList.remove('selected'));
 replyTo=null;editId=null;const sb=$('sendBtn');if(sb)sb.textContent='➤';growComposer();
}
function exitChat(){closeChatPage();try{if(history.state&&history.state.chat)history.replaceState(null,'','/');}catch(e){}}
function chatBack(){exitChat();}
// v74: chat-open must NEVER be a silent dead-end. Visible opening card,
// watchdog, and a retry card with a screenshot-able error code.
let openWatchdog=null,enterBusy=false;
function showOpening(){const c=$('chatOpenCard');if(!c)return;$('openSpin').textContent='✿';$('openTitle').textContent='Opening Our chat…';$('openMsg').textContent='One moment ✿';$('openBtns').hidden=true;$('openCode').textContent='';c.hidden=false;
 clearTimeout(openWatchdog);openWatchdog=setTimeout(()=>{if(!$('chatMain').hidden){hideOpenCard();return;}showOpenFail('E-TIMEOUT','It is taking too long. Check internet, then tap retry.');},window.__angiOpenTimeoutMs||20000);}
function hideOpenCard(){clearTimeout(openWatchdog);const c=$('chatOpenCard');if(c)c.hidden=true;}
function showOpenFail(code,msg){clearTimeout(openWatchdog);const c=$('chatOpenCard');if(!c)return;$('openSpin').textContent='🥀';$('openTitle').textContent='Chat could not open';$('openMsg').textContent=msg||'Check internet, then tap retry.';$('openBtns').hidden=false;$('openCode').textContent='Error code: '+code+' · Angi v218';c.hidden=false;}
function chatOpenRetry(){showOpening();enterChat();}
function chatOpenUseCode(){hideOpenCard();const b=$('chatBox');b.hidden=false;$('chatSetup').hidden=false;$('chatArrow').textContent='‹';setWho(chatWho);const c=savedCode();if(c&&!$('chatCode').value)$('chatCode').value=c;b.scrollIntoView({behavior:'smooth'});}
async function toggleChat(){try{await toggleChatInner();}catch(e){showOpenFail('E-OPEN','Something stopped the chat opening. Tap retry.');}}
let pendingPinReset=false;
async function toggleChatInner(){const b=$('chatBox');
 if(!$('chatMain').hidden){exitChat();return;}
 restoreIdentity();
 const pinOk=await checkPin();if(!pinOk)return;
 updDis();
 if(pinOk==='forgot'){pendingPinReset=true;b.hidden=false;$('chatSetup').hidden=false;setWho(chatWho);$('chatCode').value='';$('chatErr').textContent='Type the secret code to remove the PIN lock.';$('chatArrow').textContent='‹';b.scrollIntoView({behavior:'smooth'});return;}
 const c=savedCode();
 // v71 PIN-only: identity + code were entered once and saved on this phone.
 // After the PIN, go STRAIGHT into chat — never show the identity/code form.
 if(c&&chatWho){$('chatCode').value=c;setWho(chatWho);await enterChat();return;}
 b.hidden=false;$('chatSetup').hidden=false;$('chatArrow').textContent='‹';
 setWho(chatWho);
 if(c)$('chatCode').value=c;
 b.scrollIntoView({behavior:'smooth'});}
async function chatFetch(method,body,qs,timeoutMs,extSignal){const typed=($('chatCode').value||'').replace(/[^a-zA-Z0-9-]/g,'').toLowerCase();const code=typed||savedCode();
 const ctl=('AbortController' in window)?new AbortController():null;const to=ctl?setTimeout(()=>ctl.abort(),timeoutMs||25000):null;
 if(ctl&&extSignal){if(extSignal.aborted)ctl.abort();else extSignal.addEventListener('abort',()=>ctl.abort(),{once:true});}
 try{const r=await fetch('/api/chat'+(method==='GET'?('?'+(qs||('after='+chatLast))):''),{method,cache:'no-store',signal:ctl?ctl.signal:undefined,headers:{'Content-Type':'application/json','x-angi-code':code},body:body?JSON.stringify(body):undefined});
 if(r.status===500&&method==='GET'&&!window.__angiRetried500){window.__angiRetried500=1;await new Promise(x=>setTimeout(x,1800));try{return await chatFetch(method,body,qs,timeoutMs);}finally{window.__angiRetried500=0;}}
 if(!r.ok){let stage='',diag='';try{const j=await r.clone().json();if(j&&j.stage)stage='-'+j.stage;if(j&&(j.category||j.dbCode||j.dbStatus))diag=' '+(j.category||'db')+(j.dbStatus?' db'+j.dbStatus:'')+(j.dbCode?' '+j.dbCode:'');}catch(_){}const e=new Error(r.status===401?'wrong secret code':r.status===400?'too big or invalid':'E'+r.status+stage+diag);e.status=r.status;e.stage=stage;e.diag=diag.trim();throw e;}
 return await r.json();}catch(e){if(e&&e.name==='AbortError')throw new Error('internet too slow');throw e;}finally{if(to)clearTimeout(to);}}
async function enterChat(){if(enterBusy)return;enterBusy=true;try{await enterChatInner();}finally{enterBusy=false;}}
// v115: degraded-empty is NOT an empty chat. Show loading + safe diag code,
// poll keeps retrying (after=0) and refills; first-word only when truly empty.
let chatDegraded=false;
function diagText(dg){return dg?((dg.category||'db')+(dg.dbStatus?' db'+dg.dbStatus:'')+(dg.dbCode?' '+dg.dbCode:'')):'';}
function showChatLoading(dg){const box=$('chatMsgs');if(!box||box.querySelector('.msg:not(.sending):not(.failed)'))return;
 box.querySelectorAll('#chatEmpty').forEach(el=>el.remove());
 const div=document.createElement('div');div.id='chatEmpty';
 div.innerHTML='<div class="big">✿</div><b>Loading your messages…</b><p>Your messages are safe.<br>Retrying automatically.'+(dg?'<br><small>'+esc(diagText(dg))+' · Angi v218</small>':'')+'</p>';
 box.appendChild(div);}
function showChatFirstWord(){const box=$('chatMsgs');if(!box||box.querySelector('.msg'))return;
 box.innerHTML='<div id="chatEmpty"><div class="big">✿</div><b>Your little world</b><p>Only you two are here.<br>Write the first word, send a photo,<br>or draw together from the ⋯ menu.</p></div>';}
async function enterChatInner(){restoreIdentity();if(!chatWho){hideOpenCard();$('chatBox').hidden=false;$('chatSetup').hidden=false;$('chatErr').textContent='Tap Zain or Angi first.';return;}showOpening();try{let d;try{d=await chatFetch('GET',null,'after=0&limit=50'+(lowData?'&lite=1':'&mediaRecent=2'));}
catch(e1){if(e1&&e1.status===401)throw e1;d=await chatFetch('GET',null,'after=0&limit=20&lite=1');}
 // v114: server degraded (tier fallback) — one quiet retry, then open anyway;
 // poll refills. Never an error card for a degraded-but-answered open.
 if(d&&d.degraded){try{await new Promise(x=>setTimeout(x,1500));const d2=await chatFetch('GET',null,'after=0&limit=50'+(lowData?'&lite=1':'&mediaRecent=2'));if(d2&&!d2.degraded)d=d2;}catch(_){}}const _typed=($('chatCode').value||'').replace(/[^a-zA-Z0-9-]/g,'').toLowerCase();if(_typed)localStorage.setItem('angi-chat-code',_typed);localStorage.setItem('angi-chat-who',chatWho);
 if(pendingPinReset){pendingPinReset=false;localStorage.removeItem('angi-pin-hash');toast('PIN lock removed. Set a new PIN in ⋯ menu if you want.');}
 $('chatSetup').hidden=true;$('chatBox').hidden=false;resetChatUI();angiFitViewport();$('chatMain').hidden=false;document.body.style.overflow='hidden';document.body.classList.add('chat-open');askNotify();unreadCount=0;const _b=$('chatBadge');if(_b)_b.hidden=true;if(!(history.state&&history.state.chat))history.pushState({chat:1},'','#chat');$('chatErr').textContent='';
 $('chatMsgs').innerHTML='';msgStore={};msgEls={};daySeps=new Set();chatLast=0;lastMyId=0;_seenSent=0;_seenAckAt=0;_seenFails=0;capsuleEls={};capsuleData={};pinnedFetchId=null;pollFails=0;chatSession++;loadSeenCache();loadReadTimes();
 chatStateSig='';chatDeletedCount=-1;bulkLoading=true;(d.messages||[]).slice().sort((a,b)=>(Date.parse(a.created_at)||0)-(Date.parse(b.created_at)||0)||parseInt(a.id)-parseInt(b.id)).forEach(m=>angiSafe(()=>addMsg(m)));bulkLoading=false;
 chatDegraded=!!d.degraded;
 if(!$('chatMsgs').querySelector('.msg')){if(d.degraded)showChatLoading(d.diag);else showChatFirstWord();}
 [()=>handleState(d.state),()=>applyReads(d.reads),()=>applyAvatars(d.state),()=>applyMoods(d.moods),()=>applyPresence(d.state),()=>applyPinned(d.pinned),showMyStatus,heartbeat,applyFont,applyLowDataUI,applyWallpaper,applyChatSnow,loadMyMood,()=>applyMoods(d.moods),applyAura,()=>applyCounts(d.counts),()=>applyHugs(d.hugs),()=>applyBios(d.bios),()=>applyGiftPins(d.giftPins),()=>applyCapsules(d.capsules),updateSky,()=>applyDeleted(d.deleted)].forEach(f=>angiSafe(f));angiSafe(renderQueued);angiSafe(restoreDraft);scrollChatBottom();updateTicks(otherSeenUpTo);setTimeout(scheduleMarkSeen,450);restartPoll();startMetaSync();angiSafe(flushOutbox);hideOpenCard();}catch(e){const code=e&&e.status?('E'+e.status+(e.stage||'')):(/slow/.test(e&&e.message||'')?'E-TIMEOUT':'E-NET');showOpenFail(code,e&&e.status===401?'The saved secret code was not accepted. Tap Secret code and type it once more.':'Check internet, then tap retry. Your messages are safe.');}}
// v126 realtime: long-poll delta loop. Server holds ?wait=1 up to 18s
// and answers the moment a message/seen/typing lands; client reconnects
// in ~120ms. A slow request can no longer silently block delivery for
// 25s while messages pile into a burst: wait fetch timeout is bounded,
// focus/visibility/online queue an instant catch-up, and heavy meta
// (edits/reactions/deletes/capsules) syncs separately every 40s, never
// on the delivery path.
let pollFails=0,pollBusy=false,pollQueued=false,pollCount=0,lastChatActivity=Date.now(),chatSession=0,metaQueued=false,pollCtl=null,pollYielded=false;
let chatStateSig='',chatDeletedCount=-1,metaTimer=null,metaBusy=false;
function schedulePoll(ms){clearTimeout(chatTimer);if($('chatMain').hidden)return;
 const delay=(typeof ms==='number')?ms:AngiCore.pollDelayMs({fails:pollFails,degraded:chatDegraded,lowData:lowData,hidden:document.hidden});
 chatTimer=setTimeout(()=>angiSafe(pollChat),delay);}
async function renderDelta(messages){
 const merged=AngiCore.mergeDelta(chatLast,messages);
 chatLast=Math.max(chatLast,merged.cursor||0); // hidden/expired newest must not stall cursor into a tight poll loop
 const fresh=merged.fresh;
 for(let i=0;i<fresh.length;i++){
  angiSafe(()=>addMsg(fresh[i]));
  // a catch-up batch lands in written order, one bubble at a time —
  // never one silent gap then 3-4 at once with no order feeling.
  if(fresh.length>2&&i<fresh.length-1)await new Promise(r=>setTimeout(r,55));
 }
 return fresh.length;
}
function applyDeltaState(d){
 if(d.stateSig!=null)chatStateSig=d.stateSig;
 if(d.callSig&&window.__angiCallWake)angiSafe(window.__angiCallWake); // v131 ring wakes instantly
 if(d.deletedCount!=null&&chatDeletedCount>=0&&d.deletedCount!==chatDeletedCount)angiSafe(()=>metaSync());
 if(d.deletedCount!=null)chatDeletedCount=d.deletedCount;
 [()=>handleState(d.state),()=>applyReads(d.reads),()=>applyMoods(d.moods),()=>applyPresence(d.state),()=>applyPinned(d.pinned),()=>applyHugs(d.hugs),()=>applyBios(d.bios),()=>applyGiftPins(d.giftPins),updateSky].forEach(f=>angiSafe(f));
}
async function pollChat(){
 if($('chatMain').hidden)return;
 if(pollBusy){pollQueued=true;return;}
 pollBusy=true;
 try{
  pollCount++;
  const qs='wait=1&after='+chatLast+'&sig='+encodeURIComponent(chatStateSig)+(lowData?'&lite=1':'');
  pollCtl=('AbortController' in window)?new AbortController():null;
  const d=await chatFetch('GET',null,qs,24000,pollCtl?pollCtl.signal:null);
  if(d.degraded){chatDegraded=true;showChatLoading(d.diag);}
  else{
   chatDegraded=false;pollFails=0;
   const had=await renderDelta(d.messages||[]);
   if(had)lastChatActivity=Date.now();
   if(!$('chatMsgs').querySelector('.msg'))showChatFirstWord();
   applyDeltaState(d);scheduleMarkSeen();
  }
 }catch(e){
  if(pollYielded){pollYielded=false;} // v210: send took the road, not a failure
  else{pollFails++;
  if(pollFails===3)toast('Connection weak — new messages will arrive when internet returns.');}
 }finally{
  pollBusy=false;pollCtl=null;
  if(pollQueued&&!$('chatMain').hidden){pollQueued=false;schedulePoll(0);}
  else schedulePoll();
 }
}
// Edits/reactions/deletes/pin/capsules: slower lane, off delivery path.
async function metaSync(){
 if(metaBusy){metaQueued=true;return;} if($('chatMain').hidden)return;metaBusy=true;
 try{
  const d=await chatFetch('GET',null,'after='+chatLast+'&meta=1&full=1'+(lowData?'&lite=1':'&mediaRecent=2'),15000);
  if(d.degraded)return;
  await renderDelta(d.messages||[]);
  (d.meta||[]).forEach(m=>{if(msgEls[m.id])angiSafe(()=>addMsg(m));}); // gallery-only rows must not resurrect as bubbles
  [()=>applyReads(d.reads),()=>applyAvatars(d.state),()=>{if(d.capsules)applyCapsules(d.capsules);},()=>{if(d.deleted)applyDeleted(d.deleted);}].forEach(f=>angiSafe(f));
 }catch(e){}finally{metaBusy=false;if(metaQueued&&!$('chatMain').hidden){metaQueued=false;angiSafe(metaSync);}}
}
function startMetaSync(){clearInterval(metaTimer);metaTimer=setInterval(()=>angiSafe(metaSync),40000);}
function pollNow(){if(document.body.classList.contains('chat-open'))angiSafe(pollChat);}
window.addEventListener('online',()=>{pollFails=0;pollNow();angiSafe(flushOutbox);});
window.addEventListener('pageshow',pollNow);
function normalizeMsg(m){try{const p=JSON.parse(m.body);if(['photo','voice','audio','video','file'].includes(p.t)&&msgStore[m.id]){const op=JSON.parse(msgStore[m.id].body);let ch=false;if(!p.d&&op.d){p.d=op.d;ch=true;}if(!p.th&&op.th){p.th=op.th;ch=true;}if(ch)m.body=JSON.stringify(p);}}catch(e){}return m;}
function scrollChatBottom(smooth){const box=$('chatMsgs');if(!box)return;const go=()=>{try{box.scrollTo({top:box.scrollHeight,behavior:smooth?'smooth':'auto'});}catch(e){box.scrollTop=box.scrollHeight;}};requestAnimationFrame(go);if(!smooth)setTimeout(go,80);}
function chatImgLoaded(){const box=$('chatMsgs');if(!box||!document.body.classList.contains('chat-open'))return;if(box.scrollHeight-box.scrollTop-box.clientHeight<700)box.scrollTop=box.scrollHeight;}
function msgDayLabel(ts){const d=new Date(ts),now=new Date();const day=x=>x.getFullYear()+'-'+x.getMonth()+'-'+x.getDate();if(day(d)===day(now))return'Today';const y=new Date(now);y.setDate(now.getDate()-1);if(day(d)===day(y))return'Yesterday';return d.toLocaleDateString([],{day:'numeric',month:'long',year:d.getFullYear()===now.getFullYear()?undefined:'numeric'});}
function bubbleMeta(m){const seen=m.sender===chatWho&&AngiCore.tickFor(m.id,otherSeenUpTo)==='✓✓';return '<small><span class="mtime">'+new Date(m.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+'</span>'+(m.sender===chatWho?'<span class="ticks'+(seen?' seen':'')+'">'+AngiCore.tickFor(m.id,otherSeenUpTo)+'</span>':'')+'</small>';}
function updateTicks(seenUpTo){otherSeenUpTo=AngiCore.mergeSeen(otherSeenUpTo,seenUpTo);Object.values(msgEls).forEach(el=>{if(!el.classList.contains('me'))return;const t=el.querySelector('.ticks');if(!t)return;const txt=AngiCore.tickFor(el.dataset.id,otherSeenUpTo);if(t.textContent!==txt)t.textContent=txt;t.classList.toggle('seen',txt==='✓✓');});
 if($('seenLine'))$('seenLine').textContent=(lastMyId&&otherSeenUpTo>=lastMyId)?'✓✓ Seen':'';}

// v177 swipe-to-reply (Telegram/Messenger feel): horizontal lock only,
// vertical scroll and long-press keep working. Threshold 55px.
function swipeReplyDecision(dx,dy){const ax=Math.abs(dx),ay=Math.abs(dy);
 const locked=ax>10&&ax>ay*1.4;
 return {locked,trigger:locked&&ax>=55,offset:Math.max(-76,Math.min(76,dx))};}
function attachSwipeReply(div,m){
 let sx=0,sy=0,pid=null,locked=false,triggered=false;
 const reset=()=>{div.style.transition='transform .28s cubic-bezier(.22,1.35,.36,1)';
  div.style.transform='';div.style.removeProperty('--swipe-o');
  div.classList.remove('swiping','swipe-left','swipe-right');
  setTimeout(()=>{div.style.transition='';},300);};
 div.addEventListener('pointerdown',e=>{
  if(selectMode||e.button>0)return;
  if(e.target&&e.target.closest&&e.target.closest('audio,video,button,a,input,textarea'))return;
  sx=e.clientX;sy=e.clientY;pid=e.pointerId;locked=false;triggered=false;});
 div.addEventListener('pointermove',e=>{
  if(pid!==e.pointerId)return;
  const dx=e.clientX-sx,dy=e.clientY-sy,d=swipeReplyDecision(dx,dy);
  if(!locked&&!d.locked)return;
  if(!locked){locked=true;div.dataset.swiping='1';closeActions();
   try{div.setPointerCapture(pid);}catch(_){}}
  e.preventDefault();
  div.classList.add('swiping');
  div.classList.toggle('swipe-right',dx>0);div.classList.toggle('swipe-left',dx<0);
  div.style.transition='none';
  div.style.transform='translateX('+d.offset+'px)';
  div.style.setProperty('--swipe-o',Math.min(1,Math.abs(dx)/55));
  if(d.trigger&&!triggered){triggered=true;
   try{if(navigator.vibrate)navigator.vibrate(12);}catch(_){}}});
 const end=e=>{
  if(pid!==e.pointerId)return;pid=null;
  if(locked){div.dataset.swipedAt=Date.now();delete div.dataset.swiping;reset();
   if(triggered)startReply(m.id);}
  locked=false;triggered=false;};
 div.addEventListener('pointerup',end);
 div.addEventListener('pointercancel',end);}

// v178 reply jump (Zain): tap quoted reply -> go straight to original.
// New replies carry reply.id; old replies (sender+text only) match the
// nearest earlier message, loading older pages until found or gone.
function quoteHtml(reply,fromId){if(!reply)return'';
 const id=parseInt(reply.id);
 return '<div class="quote quotejump" dir="auto" role="button" tabindex="0" title="Go to original message"'
  +' data-reply-id="'+(isNaN(id)?'':id)+'" data-from-id="'+esc(fromId==null?'':fromId)+'"'
  +' data-reply-sender="'+esc(encodeURIComponent(reply.sender||''))+'"'
  +' data-reply-text="'+esc(encodeURIComponent(reply.text||''))+'"'
  +' onclick="jumpQuoteTap(this,event)" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();jumpQuoteTap(this,event);}">'
  +esc(reply.sender)+': '+esc(reply.text)+'</div>';}
function replyTextMatch(full,quoted){const a=String(full||'').trim(),b=String(quoted||'').trim();
 if(!a||!b)return false;return a===b||a.startsWith(b)||b.startsWith(a);}
function findReplyTarget(reply,fromId,store,textOf){
 const from=parseInt(fromId);let best=null;
 for(const m of Object.values(store||{})){
  const id=parseInt(m.id);if(isNaN(id))continue;
  if(!isNaN(from)&&id>=from)continue; // original is always earlier
  if(reply.sender&&m.sender!==reply.sender)continue;
  if(!replyTextMatch(textOf(m),reply.text))continue;
  if(!best||id>parseInt(best.id))best=m;} // nearest earlier match
 return best;}
function flashMsg(el){if(!el)return false;closeActions();
 try{el.scrollIntoView({behavior:'smooth',block:'center'});}catch(e){el.scrollIntoView();}
 el.classList.remove('jumpflash');void el.offsetWidth;el.classList.add('jumpflash');
 setTimeout(()=>el.classList.remove('jumpflash'),1800);return true;}
let jumpBusy=false;
async function jumpToReply(reply,fromId){
 if(jumpBusy)return;jumpBusy=true;
 try{
  const id=parseInt(reply&&reply.id);
  if(!isNaN(id)&&id!==0){
   if(msgEls[id]){flashMsg(msgEls[id]);return;}
   if(hiddenSet().has(String(id))){toast('That message is deleted on this phone.');return;}
   try{const d=await chatFetch('GET',null,'one='+id,10000);
    if(d.message){const wasBulk=bulkLoading;bulkLoading=true;
     try{addMsg(d.message);}finally{bulkLoading=wasBulk;}
     if(msgEls[id]){flashMsg(msgEls[id]);return;}}
    toast('That message is gone — it may have been deleted.');return;
   }catch(e){
    if(e&&e.status===404)toast('That message is gone — it may have been deleted.');
    else toast('Could not load that message. Check internet.','Retry',()=>jumpToReply(reply,fromId));
    return;}}
  // old reply without id: match loaded, then page older history in
  let target=findReplyTarget(reply,fromId,msgStore,msgText);
  if(target&&msgEls[target.id]){flashMsg(msgEls[target.id]);return;}
  toast('Finding the original message…');
  for(let page=0;page<8&&!target;page++){
   const ids=Object.keys(msgStore).map(x=>parseInt(x)).filter(x=>x>0);
   if(!ids.length)break;
   const before=Math.min(...ids);
   let d;try{d=await chatFetch('GET',null,'before='+before+'&limit=50',12000);}
   catch(e){toast('Could not load older messages. Check internet.','Retry',()=>jumpToReply(reply,fromId));return;}
   const rows=(d.messages||[]).filter(m=>!msgEls[m.id]);
   if(!rows.length)break;
   const wasBulk=bulkLoading;bulkLoading=true;
   try{rows.slice().sort((a,b)=>parseInt(a.id)-parseInt(b.id)).forEach(m=>angiSafe(()=>addMsg(m)));}
   finally{bulkLoading=wasBulk;}
   target=findReplyTarget(reply,fromId,msgStore,msgText);}
  if(target&&msgEls[target.id])flashMsg(msgEls[target.id]);
  else toast('Original message not found — it may have been deleted.');
 }finally{jumpBusy=false;}}
function jumpQuoteTap(el,ev){if(ev){ev.stopPropagation();ev.preventDefault();}
 const bubble=el.closest?el.closest('.msg'):null;
 if(bubble&&bubble.dataset.swipedAt&&Date.now()-parseInt(bubble.dataset.swipedAt)<700)return;
 let sender='',text='';
 try{sender=decodeURIComponent(el.dataset.replySender||'');}catch(e){}
 try{text=decodeURIComponent(el.dataset.replyText||'');}catch(e){}
 jumpToReply({id:el.dataset.replyId||null,sender,text},el.dataset.fromId||null);}
function bubbleInner(m,div){try{const p=JSON.parse(m.body);
 if(p.t==='gift')return giftCardHtml(p.gift||{},m.id)+reactHtml(p);
 if(p.t==='call')return '<span class="callentry">'+esc(p.d||'📞 Voice call')+'</span>'+reactHtml(p);
 if(p.t==='text')return quoteHtml(p.reply,m.id)+'<span class="msgtext" dir="auto">'+esc(p.d)+'</span>'+(p.edited?' <span class="edited">(edited)</span>':'')+reactHtml(p);
 if(p.t==='feed'){const link=/^https:\/\//.test(p.link||'')?p.link:'#';const img=/^https:\/\//.test(p.img||'')?p.img:'';
  return '<a class="feedmsgcard" href="'+esc(link)+'" target="_blank" rel="noopener">'+(img?'<img src="'+esc(img)+'" alt="" loading="lazy" onerror="this.remove()">':'')+'<span class="feedmsgcat">🌻 Angi Feed'+(p.cat?' · '+esc(p.cat):'')+'</span><b>'+esc(p.title||'Story')+'</b>'+(p.simple?'<span class="feedmsgsimple">🌸 '+esc(p.simple)+'</span>':'')+'<small>'+esc(p.source||'')+' ↗</small></a>'+reactHtml(p);}
 if(['photo','voice','audio','video','file'].includes(p.t)){if(div){div.classList.toggle('photo',p.t==='photo'&&!!(p.d||p.th));div.classList.toggle('attach',p.t!=='photo');}return mediaInner(p,m.id)+reactHtml(p);}
 return '<span class="msgtext">✿ Message</span>'+reactHtml(p);
}catch(e){const b=String(m.body||'');if(/^\s*[{[]/.test(b)||b.startsWith('data:'))return '<span class="msgtext">✿ Message</span>';
 return '<span class="msgtext" dir="auto">'+esc(b)+'</span>';}}
function addMsg(m){m=normalizeMsg(m);chatLast=Math.max(chatLast,parseInt(m.id)||0);const _empty=$('chatEmpty');if(_empty)_empty.remove();if(hiddenSet().has(String(m.id)))return;try{const _p=JSON.parse(m.body);if(_p.exp&&Date.now()>_p.exp){const _el=msgEls[m.id];if(_el){_el.remove();delete msgEls[m.id];}return;}}catch(e){}const _prevLast=chatLast;chatLast=Math.max(chatLast,parseInt(m.id));try{const _cp=JSON.parse(m.body);if(_cp.cid){removeTmpBubble(_cp.cid);const _dup=Object.values(msgStore).find(x=>String(x.id)!==String(m.id)&&(()=>{try{return JSON.parse(x.body).cid===_cp.cid;}catch(e){return false;}})());if(_dup)return;}}catch(e){}if(msgEls[m.id]){if(!msgStore[m.id]||msgStore[m.id].body!==m.body)refreshMsg(m);return;}if(m.sender===chatWho)lastMyId=m.id;const div=document.createElement('div');div.dataset.sender=m.sender;div.dataset.id=m.id;msgStore[m.id]=m;msgEls[m.id]=div;let pressTimer;div.addEventListener('touchstart',()=>{pressTimer=setTimeout(()=>{if(div.dataset.swiping)return;div.dataset.longpress=Date.now();showActions(msgStore[m.id]||m,div);},450);},{passive:true});div.addEventListener('touchend',()=>clearTimeout(pressTimer));div.addEventListener('touchmove',()=>clearTimeout(pressTimer),{passive:true});div.addEventListener('contextmenu',e=>{e.preventDefault();showActions(msgStore[m.id]||m,div);});div.onclick=e=>{if(e&&e.target&&e.target.closest&&e.target.closest('audio,video,button,a,input'))return;if(div.dataset.swipedAt&&Date.now()-parseInt(div.dataset.swipedAt)<700)return;if(div.dataset.longpress&&Date.now()-parseInt(div.dataset.longpress)<700)return;if(selectMode){if(m.sender!==chatWho){$('selCount').textContent='Only your own messages can be deleted';return;}const id=parseInt(m.id);if(selected.has(id)){selected.delete(id);div.classList.remove('selected');}else{selected.add(id);div.classList.add('selected');}updSel();}else{try{const pp=JSON.parse(m.body);if(pp.t==='gift'){openGiftDetail(m.id);return;}if(pp.t==='photo'&&(pp.d||pp.th)){if(pp.d)openViewer(pp.d);else revealMedia(m.id).then(mm=>{try{openViewer(JSON.parse(mm.body).d);}catch(e){}});return;}}catch(e){}showActions(msgStore[m.id]||m,div);}};attachSwipeReply(div,m);div.className='msg '+(m.sender===chatWho?'me':'her')+(bulkLoading?' noanim':'');div.innerHTML=bubbleInner(m,div)+bubbleMeta(m);try{const _pw=div.querySelector('.photowrap');if(_pw&&_pw.style.getPropertyValue('--pw'))div.style.setProperty('--pw',_pw.style.getPropertyValue('--pw'));}catch(e){}
 const box=$('chatMsgs');const nearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<240;
 let ref=null;
 if(parseInt(m.id)<=_prevLast){for(const el of box.children){if(el.classList.contains('msg')&&parseInt(el.dataset.id)>parseInt(m.id)){ref=el;break;}}}
 const dayKey=new Date(m.created_at).toDateString();
 if(!daySeps.has(dayKey)){daySeps.add(dayKey);const sep=document.createElement('div');sep.className='datesep';sep.dataset.day=dayKey;sep.textContent=msgDayLabel(m.created_at);if(ref)box.insertBefore(sep,ref);else box.appendChild(sep);}
 if(ref)box.insertBefore(div,ref);else box.appendChild(div);
 if(!bulkLoading&&(m.sender===chatWho||nearBottom))scrollChatBottom(true);angiSafe(()=>maybeGiftCelebrate(m));}

// v123 chat core: ONE FIFO queue for text/photo/voice. Client UUID (cid)
// created before first send, unchanged on retry; server dedupes by cid.
// Head blocks queue (order preserved), pacing prevents burst, backoff+jitter.
let outboxMem=null,outboxBusy=false,outboxTimer=null;
function outboxGet(){if(outboxMem)return outboxMem;
 try{outboxMem=JSON.parse(localStorage.getItem('angi-outbox')||'[]');}catch(e){outboxMem=[];}
 outboxMem=AngiCore.dedupeQueue((outboxMem||[]).map(it=>{
  if(!it||!it.payload)return null;
  const cid=it.cid||it.payload.cid||AngiCore.newCid();
  return{cid,payload:Object.assign({cid},it.payload),ts:it.ts||Date.now(),attempts:it.attempts||0,nextAt:it.dead?Number.MAX_SAFE_INTEGER:0,dead:!!it.dead};
 }).filter(Boolean));
 return outboxMem;}
function outboxSave(){const q=outboxGet().slice(-50);try{localStorage.setItem('angi-outbox',JSON.stringify(q));}catch(e){try{localStorage.setItem('angi-outbox',JSON.stringify(q.filter(it=>it.payload&&it.payload.t==='text')));}catch(_){}/* big voice/photo: stays in memory queue, text still saved */}}
function tmpBubble(cid){return document.querySelector('#chatMsgs .msg.tmp[data-cid="'+cid+'"]');}
function removeTmpBubble(cid){const el=tmpBubble(cid);if(el)el.remove();}
function setBubbleState(cid,state){
 const el=tmpBubble(cid);if(!el)return;
 el.classList.toggle('sending',state==='sending');el.classList.toggle('failed',state==='failed');
 const t=el.querySelector('.ticks');if(t)t.textContent=state==='failed'?'⚠':'🕐';
 const st=el.querySelector('.phstate')||el.querySelector('.qstate');
 if(st){st.hidden=false;st.innerHTML=state==='failed'?'⚠ Not sent yet — it retries itself <button class="qretry">Retry now</button> <button class="qdel">Delete</button>':'<span class="phspin"></span>Sending…';}
 el.onclick=null;
 if(state==='failed'){const rb=el.querySelector('.qretry'),db=el.querySelector('.qdel');if(rb)rb.onclick=e=>{e.stopPropagation();retryQueued(cid);};if(db)db.onclick=e=>{e.stopPropagation();deleteQueued(cid);};}}
function deleteQueued(cid){outboxMem=outboxGet().filter(x=>x.cid!==cid);outboxSave();removeTmpBubble(cid);toast('Removed. Chat is free again.');flushOutbox();}
function retryQueued(cid){const it=outboxGet().find(x=>x.cid===cid);if(it){it.nextAt=0;it.attempts=0;delete it.dead;outboxSave();}setBubbleState(cid,'sending');flushOutbox();}
function makeTmpBubble(payload){
 if(tmpBubble(payload.cid))return tmpBubble(payload.cid);
 const box=$('chatMsgs');if(!box)return null;
 const div=document.createElement('div');
 div.dataset.cid=payload.cid;div.dataset.sender=chatWho;
 const time=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
 if(payload.t==='photo'){
  const b=photoBox(payload.w,payload.h,Math.min(innerWidth||390,520));
  div.className='msg me photo sending tmp';div.style.setProperty('--pw',b.width+'px');
  div.innerHTML='<span class="photowrap" style="--pw:'+b.width+'px;--par:'+b.ar+'"><img alt="photo" src="'+(payload.th||payload.d)+'"><span class="phstate"><span class="phspin"></span>Sending…</span></span><small><span class="mtime">'+time+'</span><span class="ticks">🕐</span></small>';
 }else if(payload.t==='gift'){
  div.className='msg me giftmsg sending tmp';
  div.innerHTML=giftCardHtml(payload.gift||{},null)+'<small><span class="mtime">'+time+'</span><span class="ticks">🕐</span></small>';
 }else if(['voice','audio','video','file'].includes(payload.t)){
  div.className='msg me attach sending tmp';
  div.innerHTML=attachCardHtml(payload,null,true)+'<small><span class="mtime">'+time+'</span><span class="ticks">🕐</span></small>';
 }else{
  div.className='msg me sending tmp';
  div.innerHTML=quoteHtml(payload.reply,null)
   +'<span class="msgtext" dir="auto">'+esc(payload.d)+'</span>'
   +'<span class="qstate" hidden></span>'
   +'<small><span class="mtime">'+time+'</span><span class="ticks">🕐</span></small>';
 }
 const _empty=$('chatEmpty');if(_empty)_empty.remove();
 box.appendChild(div);scrollChatBottom(true);return div;}
function renderQueued(){outboxGet().forEach(it=>angiSafe(()=>{makeTmpBubble(it.payload);if(it.attempts>0||it.dead)setBubbleState(it.cid,'failed');}));}
function queueSend(payload){
 const cid=payload.cid||AngiCore.newCid();
 const ordered=Object.assign({cid},payload);ordered.cid=cid;
 const q=outboxGet();
 if(!q.some(x=>x.cid===cid)){q.push({cid,payload:ordered,ts:Date.now(),attempts:0,nextAt:0});outboxSave();}
 lastChatActivity=Date.now();flushOutbox();return cid;}
function scheduleOutbox(ms){clearTimeout(outboxTimer);outboxTimer=setTimeout(()=>angiSafe(flushOutbox),Math.max(300,ms));}
async function flushOutbox(){
 if(outboxBusy)return;
 if(!chatWho||!savedCode())return; // also sends while chat page closed
 // v211: peek first — 30s interval/visibility flush must NEVER abort the
 // long-poll when outbox empty/nothing due (v210 churned delivery on the
 // working phone). Only a real due send yields the poll.
 const _q0=outboxGet();if(!_q0.length)return;
 const _nx0=AngiCore.nextItem(_q0,Date.now());if(!_nx0)return;
 if(_nx0.wait>0){scheduleOutbox(_nx0.wait);return;}
 outboxBusy=true;
 if(pollBusy&&pollCtl){pollYielded=true;try{pollCtl.abort();}catch(e){}}
 try{
  while(true){
   const q=outboxGet();if(!q.length)break;
   const nx=AngiCore.nextItem(q,Date.now());
   if(!nx)break;
   if(nx.wait>0){scheduleOutbox(nx.wait);break;}
   const item=nx.item;setBubbleState(item.cid,'sending');
   try{
    const msg=await postChatOnce(item.payload);
    outboxMem=outboxGet().filter(x=>x.cid!==item.cid);outboxSave();
    removeTmpBubble(item.cid);if(!$('chatMain').hidden){addMsg(msg);scrollChatBottom(true);}lastChatActivity=Date.now();
    if(outboxGet().length)await new Promise(r=>setTimeout(r,350)); // pacing: no burst
   }catch(e){
    if(e&&(e.status===400||e.status===401)){item.dead=true;item.nextAt=Number.MAX_SAFE_INTEGER;outboxSave();setBubbleState(item.cid,'failed');toast('One message cannot send ('+(e.message||'error')+'). Others still send. Tap it to retry.');continue;}
    item.attempts=(item.attempts||0)+1;
    item.nextAt=Date.now()+AngiCore.backoffMs(item.attempts);outboxSave();
    setBubbleState(item.cid,'failed');
    if(!outboxGet().some(x=>!x.dead&&x.cid!==item.cid&&(x.nextAt||0)<=Date.now())){scheduleOutbox(item.nextAt-Date.now());break;}
    continue; // v130: stuck media never blocks text behind it
   }
  }
 }finally{outboxBusy=false;}}
setInterval(()=>angiSafe(flushOutbox),30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)angiSafe(flushOutbox);});
async function sendChat(){restoreIdentity();if(!chatWho){changeWho();return;}
 const v=$('chatInput').value.trim();if(!v)return;
 if(editId){const old=msgStore[editId];let payload={t:'text',d:v,edited:true};
  try{const op=JSON.parse(old.body);if(op.reply)payload.reply=op.reply;if(op.cid)payload.cid=op.cid;}catch(e){}
  $('chatInput').value='';growComposer();clearDraft();
  try{const d=await chatFetch('POST',{sender:chatWho,action:'edit',id:editId,body:JSON.stringify(payload)});refreshMsg(d.message);cancelReply();}
  catch(e){$('chatInput').value=v;growComposer();toast('Edit did not save ('+(e.message||'error')+').');}
  return;}
 const payload={t:'text',d:v};
 if(disappearHrs)payload.exp=Date.now()+disappearHrs*3600000;
 if(replyTo)payload.reply={id:replyTo.id,sender:replyTo.sender,text:msgText(replyTo).slice(0,80)};
 payload.cid=AngiCore.newCid();
 try{(v.match(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu)||[]).slice(0,8).reverse().forEach(emojiTouchRecent);}catch(_){}
 $('chatInput').value='';growComposer();clearDraft();cancelReplyKeepInput();
 makeTmpBubble(payload);queueSend(payload);}


let emojiCloseTimer=null;
function openEmoji(){const b=$('emojiBar');if(!b||emojiOpen)return;emojiOpen=true;clearTimeout(emojiCloseTimer);try{if(emojiFavorites().length)emojiCat='favorites';else if(emojiRecent().length)emojiCat='recent';}catch(_){}renderEmoji();
 $('chatInput').blur();b.hidden=false;requestAnimationFrame(()=>b.classList.add('open'));
 const btn=$('emojiBtn');if(btn)btn.textContent='⌨️';
 const box=$('chatMsgs');if(box&&box.scrollHeight-box.scrollTop-box.clientHeight<320)setTimeout(()=>scrollChatBottom(true),300);}
function closeEmoji(){const b=$('emojiBar');if(!b||!emojiOpen)return;emojiOpen=false;b.classList.remove('open');
 const btn=$('emojiBtn');if(btn)btn.textContent='😊';
 clearTimeout(emojiCloseTimer);emojiCloseTimer=setTimeout(()=>{if(!emojiOpen)b.hidden=true;},320);}
function toggleEmoji(){if(emojiOpen){closeEmoji();$('chatInput').focus();}else openEmoji();}
// tapping the message form always closes the emoji panel (Telegram behaviour)
['pointerdown','focus','click'].forEach(ev=>{const inp=$('chatInput');if(inp)inp.addEventListener(ev,()=>closeEmoji());});
function closeChatPage(){stopChatSnow();angiSafe(()=>markSeen(false));chatSession++;clearTimeout(_seenTimer);clearTimeout(_seenDeb);clearTimeout(outboxTimer);resetChatUI();document.body.classList.remove('chat-open');$('chatMain').hidden=true;const b=$('chatBox');b.hidden=true;$('chatArrow').textContent='›';clearTimeout(chatTimer);chatTimer=null;clearInterval(metaTimer);metaTimer=null;document.body.style.overflow='';if(window.__angiUpdatePending&&angiReloadAllowed()){window.__angiUpdatePending=false;location.reload();}}
async function unsend(id,el){if(!(await askBox('Unsend this message? It will disappear for both.')))return;try{await chatFetch('POST',{sender:chatWho,action:'delete',id});delete msgStore[id];el.remove();}catch(e){toast('Could not unsend.');}}
function applyDeleted(ids){if(!ids)return;ids.forEach(id=>{delete msgStore[id];const el=msgEls[id];if(el){el.remove();delete msgEls[id];}});}


let replyTo=null,editId=null,msgStore={},msgEls={},daySeps=new Set(),hiddenCache=null;
function hiddenSet(){if(!hiddenCache){try{hiddenCache=new Set(JSON.parse(localStorage.getItem('angi-hidden')||'[]').map(String));}catch(e){hiddenCache=new Set();}}return hiddenCache;}
function msgText(m){try{const p=JSON.parse(m.body);return p.t==='call'?(p.d||'📞 Voice call'):p.t==='text'?p.d:p.t==='gift'?('🎁 '+((p.gift&&p.gift.name)||'Gift')):p.t==='feed'?('🌻 '+(p.title||'Angi Feed')):(p.t==='photo'?'📷 Photo':p.t==='audio'?'🎵 '+(p.n||'Music'):p.t==='video'?'🎬 '+(p.n||'Video'):p.t==='file'?'📄 '+(p.n||'File'):'🎤 Voice');}catch(e){return m.body;}}
let actionForId=null,actionOutsideHandler=null;
function showActions(m,el){
 if(actionForId===String(m.id)&&$('actionBar')){closeActions();return;}
 closeActions();actionForId=String(m.id);el.classList.add('actopen');
 const mine=m.sender===chatWho;let isText=false;try{isText=JSON.parse(m.body).t==='text';}catch(e){}
 const bar=document.createElement('div');bar.className='actionbar';bar.id='actionBar';bar.dataset.forId=m.id;
 const _si=mine?msgSeenInfo(m):null;
 const _info=mine?('<div class="actinfo"><span>Sent '+fmtExactTime(m.created_at)+'</span><b>'+(_si.seen?('Seen ✓✓'+(_si.exact?' '+fmtExactTime(_si.exact):'')):'Not seen yet ✓')+'</b></div>')
  :('<div class="actinfo"><span>Received '+fmtExactTime(m.created_at)+'</span></div>');
 bar.innerHTML=_info+'<div class="actreact">'
  +['❤️','😂','🥺','😍','👍','✿'].map(e=>'<button onclick="reactMsg('+m.id+',\''+e+'\')" aria-label="React '+e+'">'+e+'</button>').join('')
  +'</div><div class="actrow">'
  +'<button onclick="startReply('+m.id+')">↩ Reply</button>'
  +(mine&&isText?'<button onclick="startEdit('+m.id+')">✏️ Edit</button>':'')
  +'<button onclick="copyMsg('+m.id+')">Copy</button>'
  +(isText?'<button onclick="askAIAbout('+m.id+')">✨ Ask AI</button>':'')
  +'<button onclick="startSelect('+m.id+')">Select</button>'
  +'<button onclick="pinMsg('+m.id+')">📌 Pin</button>'
  +'<button onclick="deleteForMe('+m.id+')">Delete for me</button>'
  +(mine?'<button class="danger" onclick="unsend('+m.id+',document.querySelector(\'#chatMsgs .msg[data-id=&quot;'+m.id+'&quot;]\'))">Delete for both</button>':'')
  +'</div>';
 document.body.appendChild(bar);
 // anchor the pill to THIS bubble, flip below when near the top
 const r=el.getBoundingClientRect(),bw=bar.offsetWidth||300,bh=bar.offsetHeight||110;
 let left=mine?r.right-bw:r.left;
 left=Math.max(8,Math.min(left,window.innerWidth-bw-8));
 let top=r.top-bh-8;
 if(top<64){top=r.bottom+8;bar.classList.add('flip');}
 top=Math.max(8,Math.min(top,window.innerHeight-bh-8));
 bar.style.left=left+'px';bar.style.top=top+'px';
 actionOutsideHandler=e=>{if(bar.contains(e.target)||el.contains(e.target))return;closeActions();};
 setTimeout(()=>document.addEventListener('pointerdown',actionOutsideHandler),0);
 const box=$('chatMsgs');if(box)box.addEventListener('scroll',closeActions,{once:true,passive:true});
}
function closeActions(){const b=$('actionBar');if(b)b.remove();actionForId=null;
 document.querySelectorAll('#chatMsgs .msg.actopen').forEach(el=>el.classList.remove('actopen'));
 if(actionOutsideHandler){document.removeEventListener('pointerdown',actionOutsideHandler);actionOutsideHandler=null;}}
async function copyMsg(id){closeActions();const text=msgText(msgStore[id]);
 try{await navigator.clipboard.writeText(text);toast('Copied ✿');}
 catch(e){const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Copied ✿');}catch(_){toast('Copy did not work on this phone.');}ta.remove();}}
function startSelect(id){closeActions();if(!selectMode)toggleSelect();
 const m=msgStore[id];const el=document.querySelector('#chatMsgs .msg[data-id="'+id+'"]');
 if(m&&m.sender===chatWho&&el&&!selected.has(parseInt(id))){selected.add(parseInt(id));el.classList.add('selected');}
 updSel();}
function startReply(id){closeActions();replyTo=msgStore[id];$('replyBar').hidden=false;$('replyText').textContent='↩ '+replyTo.sender+': '+msgText(replyTo).slice(0,60);$('chatInput').focus();}
function cancelReply(){replyTo=null;editId=null;$('replyBar').hidden=true;$('chatInput').value='';$('sendBtn').textContent='➤';growComposer();}
function cancelReplyKeepInput(){replyTo=null;editId=null;$('replyBar').hidden=true;$('sendBtn').textContent='➤';growComposer();}
function startEdit(id){closeActions();const m=msgStore[id];try{const p=JSON.parse(m.body);if(p.t!=='text'){toast('Only text messages can be edited.');return;}editId=id;$('chatInput').value=p.d;$('replyBar').hidden=false;$('replyText').textContent='✏️ Editing your message';$('sendBtn').textContent='✓';$('chatInput').focus();growComposer();}catch(e){}}


function refreshMsg(m){m=normalizeMsg(m);const _old=msgStore[m.id];msgStore[m.id]=m;const el=msgEls[m.id];if(!el)return;
 try{const a=JSON.parse((_old||{}).body||'{}'),b=JSON.parse(m.body||'{}');
  if(a.t===b.t&&a.d===b.d&&a.th===b.th&&JSON.stringify(a.react||null)===JSON.stringify(b.react||null)&&!!a.edited===!!b.edited&&a.exp===b.exp)return;
  const playing=el.querySelector('audio,video');if(playing&&!playing.paused&&a.d===b.d)return;}catch(e){}el.innerHTML=bubbleInner(m,el)+bubbleMeta(m);try{const _pw=el.querySelector('.photowrap');if(_pw&&_pw.style.getPropertyValue('--pw'))el.style.setProperty('--pw',_pw.style.getPropertyValue('--pw'));}catch(e){}}


// auto-update: new version takes over, but NEVER reload-loop and never yank
// the page mid-chat (v68 crash report). One guarded reload per minute max,
// and only when chat/draw/hand are closed; otherwise reload on chat close.
function angiReloadAllowed(manual){try{const target=parseInt(window.__angiServerVersion||ANGI_VERSION);
 // v212 rescue: auto-reload AT MOST ONCE per target version, remembered in
 // localStorage. sessionStorage reset on every installed-app open, so a
 // stale shell + hanging navigate became an endless white-screen loop.
 if(!manual&&parseInt(localStorage.getItem('angi-auto-reloaded-to')||'0')>=target)return false;
 const last=parseInt(localStorage.getItem('angi-update-reload-at')||'0');
 if(!manual&&Date.now()-last<60000)return false;
 localStorage.setItem('angi-update-reload-at',String(Date.now()));
 if(!manual)localStorage.setItem('angi-auto-reloaded-to',String(target));
 return true;}catch(e){return !!manual;}}
function angiUpdateReload(manual){if(angiReloadAllowed(manual)){try{localStorage.setItem('angi-updated-to',String(window.__angiServerVersion||ANGI_VERSION));}catch(e){}location.reload();}}
function angiHideUpdateBar(){const bar=$('angiUpdateBar');if(bar)bar.hidden=true;}
function angiDismissUpdate(v){try{localStorage.setItem('angi-update-later',String(v));}catch(e){}window.__angiUpdatePending=false;angiHideUpdateBar();}
function angiShowUpdateBar(v){v=parseInt(v);if(!(v>ANGI_VERSION)){window.__angiUpdatePending=false;angiHideUpdateBar();return;}
 try{if(parseInt(localStorage.getItem('angi-update-later')||'0')===v)return;}catch(e){}
 let bar=$('angiUpdateBar');if(!bar){bar=document.createElement('div');bar.id='angiUpdateBar';document.body.appendChild(bar);}
 bar.innerHTML='<span>✿ Angi v'+v+' ready</span><button onclick="angiApplyUpdateNow()">Update</button><button class="ghost" onclick="angiDismissUpdate('+v+')">Later</button>';bar.hidden=false;}
function angiApplyUpdateNow(){const inp=$('chatInput');const call=$('callScreen');
 if((call&&!call.hidden)||(inp&&inp.value.trim())){toast('Finish your call / message first, then update ✿');return;}
 window.__angiUpdatePending=false;angiUpdateReload(true);}
let _angiUpdCheckAt=0,_angiUpdBusy=false;
async function angiCheckUpdate(force){ // v187: internet on = check itself, update itself
 if(_angiUpdBusy||!navigator.onLine)return;
 if(!force&&Date.now()-_angiUpdCheckAt<20000)return;
 _angiUpdCheckAt=Date.now();_angiUpdBusy=true;
 try{
  if('serviceWorker' in navigator){const reg=await navigator.serviceWorker.getRegistration();if(reg)angiSafe(()=>reg.update());}
  const _uc=('AbortController' in window)?new AbortController():null;const _ut2=_uc?setTimeout(()=>_uc.abort(),6000):null;
  let r;try{r=await fetch('/sw.js?check='+Date.now(),{cache:'no-store',signal:_uc?_uc.signal:undefined});}finally{if(_ut2)clearTimeout(_ut2);}
  if(!r.ok)return;const txt=await r.text();const m=txt.match(/angi-v(\d+)/);
  const serverV=m?parseInt(m[1]):0;window.__angiServerVersion=serverV||ANGI_VERSION;
  if(serverV>ANGI_VERSION){let later=0;try{later=parseInt(localStorage.getItem('angi-update-later')||'0');}catch(e){}
   if(later!==serverV){window.__angiUpdatePending=true;angiShowUpdateBar(serverV);
    setTimeout(()=>angiSafe(angiMaybeApplyUpdate),1200);}}
  else{window.__angiUpdatePending=false;angiHideUpdateBar();}
 }catch(e){}finally{_angiUpdBusy=false;}}
window.addEventListener('online',()=>angiSafe(()=>angiCheckUpdate(true)));
window.addEventListener('focus',()=>angiSafe(()=>angiCheckUpdate(false)));
window.addEventListener('pageshow',()=>angiSafe(()=>angiCheckUpdate(false)));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)angiSafe(()=>angiCheckUpdate(false));});
setInterval(()=>angiSafe(()=>angiCheckUpdate(false)),60000);
setInterval(()=>angiSafe(angiMaybeApplyUpdate),10000);
try{const _ut=parseInt(localStorage.getItem('angi-updated-to')||'0');
 if(_ut&&ANGI_VERSION>=_ut){localStorage.removeItem('angi-updated-to');
  setTimeout(()=>angiSafe(()=>toast('Angi updated to v'+ANGI_VERSION+' ✿')),900);}}catch(e){}
if('serviceWorker' in navigator){const hadController=!!navigator.serviceWorker.controller;let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadController||reloaded)return;
 const sv=parseInt(window.__angiServerVersion||'0');if(!(sv>ANGI_VERSION)){angiSafe(()=>angiCheckUpdate(true));return;}
 if(!angiUpdateSafe()){window.__angiUpdatePending=true;angiShowUpdateBar(sv);return;}reloaded=true;angiUpdateReload();});}
// v69: fit chat to the VISUAL viewport (Android URL bar / keyboard / nav bar)
function angiFitViewport(){try{const vv=window.visualViewport;const h=vv?vv.height:window.innerHeight;const t=vv?(vv.offsetTop||0):0;if(h>0){document.documentElement.style.setProperty('--vvh',Math.round(h)+'px');document.documentElement.style.setProperty('--vvt',Math.round(t)+'px');}}catch(e){}}
angiFitViewport();
let _fitQueued=false;function angiFitSoon(){if(_fitQueued)return;_fitQueued=true;requestAnimationFrame(()=>{_fitQueued=false;const box=$('chatMsgs');const near=box&&(box.scrollHeight-box.scrollTop-box.clientHeight<320);angiFitViewport();if(near&&document.body.classList.contains('chat-open'))scrollChatBottom();});}
if(window.visualViewport){visualViewport.addEventListener('resize',angiFitSoon);visualViewport.addEventListener('scroll',angiFitSoon);}
window.addEventListener('resize',angiFitSoon);window.addEventListener('orientationchange',()=>setTimeout(angiFitViewport,120));
// notifications + unread badge (works while Angi is open or in background tab)
let notifyLast=parseInt(localStorage.getItem('angi-notify-last')||'0'),notifyBusy=false,unreadCount=0;
async function checkNotify(){if(document.hidden)return;const code=localStorage.getItem('angi-chat-code');const who=localStorage.getItem('angi-chat-who');if(!code||!who||notifyBusy)return;
 if(document.body.classList.contains('chat-open'))return; // pollChat already covers it
 notifyBusy=true;
 try{const r=await fetch('/api/chat?notify='+notifyLast,{cache:'no-store',headers:{'x-angi-code':code}});if(!r.ok)return;const d=await r.json();
 const fresh=d.messages.filter(m=>m.sender!==who);
 if(notifyLast===0&&d.messages.length){notifyLast=Math.max(...d.messages.map(m=>parseInt(m.id)));localStorage.setItem('angi-notify-last',String(notifyLast));return;}
 if(fresh.length){const last=fresh[fresh.length-1];notifyLast=parseInt(last.id);localStorage.setItem('angi-notify-last',String(notifyLast));
  unreadCount+=fresh.length;
  const b=$('chatBadge');if(b&&!document.body.classList.contains('chat-open')){b.hidden=false;b.textContent=unreadCount>99?'99+':unreadCount;}
  if('Notification' in window&&Notification.permission==='granted'&&document.hidden){new Notification('Angi ✿',{body:'New message in Our chat',icon:'/assets/icon-192.png'});}}
 else if(d.messages.length){notifyLast=Math.max(notifyLast,...d.messages.map(m=>parseInt(m.id)));localStorage.setItem('angi-notify-last',String(notifyLast));}
 }catch(e){}finally{notifyBusy=false;}}
setInterval(()=>angiSafe(checkNotify),8000);setTimeout(()=>angiSafe(checkNotify),3000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)angiSafe(checkNotify);});
function askNotify(){/* v139: permission only from the clear Allow button in ⋯ menu, never surprise-asked */}

// v139 closed-app notifications (opt-in): Allow -> subscribe -> server sends
// a generic alert to this phone for the other person's new messages, even
// when Angi is closed. No message text ever leaves in the alert.
function pushSupported(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;}
function pushIsIOS(){return /iPhone|iPad|iPod/.test(navigator.userAgent);}
function isStandalone(){return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;}
function b64uToBytes(s){const pad='='.repeat((4-s.length%4)%4);const raw=atob((s+pad).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(raw,c=>c.charCodeAt(0));}
async function pushRefresh(){
 const line=$('pushLine'),btn=$('pushBtn');if(!line||!btn)return;
 try{
  if(pushIsIOS()&&!isStandalone()){line.textContent='🔔 Notifications: waiting — on iPhone first Safari → Share → Add to Home Screen, open Angi from the Home Screen, then Allow here.';btn.textContent='🔔 How to allow on iPhone';return;}
  if(!pushSupported()){line.textContent='🔔 Notifications: not supported on this browser.';btn.hidden=true;return;}
  btn.hidden=false;
  const reg=await navigator.serviceWorker.ready;
  const sub=await reg.pushManager.getSubscription();
  let other=null;try{const d=await chatFetch('GET',null,'push=1&sender='+encodeURIComponent(chatWho));other=d.other;}catch(e){}
  if(Notification.permission==='granted'&&sub){line.textContent='🔔 Notifications: ON for this phone'+(other===0?' · waiting: '+otherWho()+' has not allowed yet on their phone.':other>0?' · '+otherWho()+' allowed too ✿':'');btn.textContent='🔕 Turn off notifications';}
  else if(Notification.permission==='denied'){line.textContent='🔔 Notifications: OFF — blocked in phone settings. Allow Angi notifications in Settings, then tap here.';btn.textContent='🔔 Allow notifications';}
  else{line.textContent='🔔 Notifications: waiting for your Allow — then a new message can reach this phone even when Angi is closed. No message text is shown.';btn.textContent='🔔 Allow notifications';}
 }catch(e){line.textContent='🔔 Notifications: could not check on this phone.';}
}
async function togglePush(){
 try{
  if(pushIsIOS()&&!isStandalone()){toast('iPhone: Safari → Share → Add to Home Screen. Open Angi from Home Screen, open Our chat, ⋯ menu, Allow notifications.');return;}
  if(!pushSupported()){toast('This browser cannot do closed-app notifications.');return;}
  const reg=await navigator.serviceWorker.ready;
  const existing=await reg.pushManager.getSubscription();
  if(existing&&Notification.permission==='granted'){
   await chatFetch('POST',{sender:chatWho,action:'pushUnsubscribe',endpoint:existing.endpoint}).catch(()=>{});
   await existing.unsubscribe().catch(()=>{});
   toast('Notifications off for this phone.');pushRefresh();return;}
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){toast('Notifications not allowed. You can allow later in phone Settings.');pushRefresh();return;}
  const d=await chatFetch('GET',null,'push=1&sender='+encodeURIComponent(chatWho));
  const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uToBytes(d.publicKey)});
  await chatFetch('POST',{sender:chatWho,action:'pushSubscribe',subscription:sub.toJSON()});
  toast('🔔 Notifications ON — new messages can reach this phone when Angi is closed ✿');
  pushRefresh();
 }catch(e){toast('Could not turn notifications on. Check internet and try again.');pushRefresh();}
}
if('serviceWorker' in navigator){navigator.serviceWorker.addEventListener('message',e=>{
 if(e.data&&e.data.type==='angi-push-rotate'&&Notification.permission==='granted'){
  // silent re-subscribe after browser rotation, only if already allowed
  (async()=>{try{const reg=await navigator.serviceWorker.ready;
   const d=await chatFetch('GET',null,'push=1&sender='+encodeURIComponent(chatWho));
   const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uToBytes(d.publicKey)});
   await chatFetch('POST',{sender:chatWho,action:'pushSubscribe',subscription:sub.toJSON()});}catch(_){}})();
 }});}
// tap on a notification opens straight into Our chat
try{if(new URLSearchParams(location.search).has('chat')){history.replaceState(null,'','/');
 setTimeout(()=>{angiSafe(()=>{if(typeof toggleChat==='function'&&$('chatMain').hidden)toggleChat();});},600);}}catch(e){}



let selectMode=false,selected=new Set();
function toggleSelect(){selectMode=!selectMode;selected.clear();document.querySelectorAll('#chatMsgs .msg').forEach(el=>el.classList.remove('selected'));$('selectBar').hidden=!selectMode;updSel();}
function updSel(){$('selCount').textContent=selected.size+' selected';}
function selectAllMine(){selected.clear();document.querySelectorAll('#chatMsgs .msg').forEach(el=>{const m=msgStore[el.dataset.id];if(m&&m.sender===chatWho){selected.add(parseInt(el.dataset.id));el.classList.add('selected');}});updSel();}
async function deleteSelected(){if(!selected.size)return;if(!(await askBox('Delete '+selected.size+' selected messages for both?')))return;
 try{const d=await chatFetch('POST',{sender:chatWho,action:'deleteMany',ids:[...selected]});selected.forEach(id=>{const el=document.querySelector('#chatMsgs .msg[data-id="'+id+'"]');if(el)el.remove();});toggleSelect();}catch(e){toast('Delete failed.');}}
async function clearMine(){if(!(await askBox('Delete ALL your messages in this chat, for both?')))return;
 try{const d=await chatFetch('POST',{sender:chatWho,action:'clearMine'});document.querySelectorAll('#chatMsgs .msg').forEach(el=>{const m=msgStore[el.dataset.id];if(m&&m.sender===chatWho)el.remove();});toggleSelect();}catch(e){toast('Clear failed.');}}


function shrink(file,max,q,cb){const img=new Image();img.onerror=()=>toast('That picture could not open on this phone. Try another.');img.onload=()=>{const c=document.createElement('canvas');const sc=Math.min(1,max/Math.max(img.width,img.height));c.width=img.width*sc;c.height=img.height*sc;c.getContext('2d').drawImage(img,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',q));};img.src=URL.createObjectURL(file);}

function wallPrefs(){try{return JSON.parse(localStorage.getItem('angi-wallprefs-'+chatWho)||'{}');}catch(e){return{};}}
function toggleWallPanel(){const p=openOnlyPanel('wallPanel');const pr=wallPrefs();$('wallBright').value=pr.b??100;$('wallBlur').value=pr.bl??0;$('wallDark').value=pr.d??20;}
function wallAdjust(){const pr={b:+$('wallBright').value,bl:+$('wallBlur').value,d:+$('wallDark').value};localStorage.setItem('angi-wallprefs-'+chatWho,JSON.stringify(pr));applyWallpaper();}
function resetWall(){localStorage.removeItem('angi-wall-'+chatWho);localStorage.removeItem('angi-wallprefs-'+chatWho);applyWallpaper();toggleWallPanel();}

function applyWallpaper(){const w=localStorage.getItem('angi-wall-'+chatWho);const layer=$('wallLayer');if(!layer)return;
 if(lowData){layer.style.backgroundImage='linear-gradient(180deg,#2b1622,#180d14)';layer.style.filter='none';return;}const pr=wallPrefs();const b=pr.b??100,bl=pr.bl??0,d=pr.d??20;const img=w||'/assets/section-novel.jpg';
 layer.style.backgroundImage='linear-gradient(180deg,rgba(20,10,16,'+(d/100)+'),rgba(20,10,16,'+Math.min(1,(d+12)/100)+')),url("'+img+'")';
 layer.style.backgroundSize='cover';layer.style.backgroundPosition='center';
 layer.style.filter=(b===100&&bl===0)?'none':'brightness('+(b/100)+') blur('+bl+'px)';}
// v204: tiny glowing snow over the chat wallpaper, under every bubble.
// One small canvas, pre-drawn sprites, ~30fps, paused when covered/hidden.
// Toggle is per phone identity and respects Low data + reduced motion.
let chatSnowRaf=0,chatSnowLast=0,chatSnowFlakes=[],chatSnowSprites=null,chatSnowW=0,chatSnowH=0;
function chatSnowOn(){try{return localStorage.getItem('angi-snow-'+(chatWho||'phone'))!=='0';}catch(e){return true;}}
function chatSnowReduced(){try{return window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}}
function chatSnowSprite(crystal){const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');x.translate(24,24);
 const g=x.createRadialGradient(0,0,0,0,0,22);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.28,'rgba(225,244,255,.62)');g.addColorStop(.62,'rgba(178,220,255,.18)');g.addColorStop(1,'rgba(178,220,255,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,22,0,7);x.fill();
 if(crystal){x.strokeStyle='rgba(255,255,255,.96)';x.lineWidth=1.7;x.lineCap='round';x.shadowColor='rgba(190,230,255,.95)';x.shadowBlur=5;
  for(let i=0;i<6;i++){x.save();x.rotate(i*Math.PI/3);x.beginPath();x.moveTo(0,0);x.lineTo(0,-13);x.moveTo(0,-8);x.lineTo(-4,-12);x.moveTo(0,-8);x.lineTo(4,-12);x.stroke();x.restore();}}
 else{x.fillStyle='#fff';x.shadowColor='rgba(205,238,255,1)';x.shadowBlur=7;x.beginPath();x.arc(0,0,3.2,0,7);x.fill();}
 return c;}
function chatSnowMake(w,h){const target=(typeof lowData!=='undefined'&&lowData)?18:Math.max(34,Math.min(58,Math.round(w*h/15000)));
 chatSnowFlakes=Array.from({length:target},()=>{const z=.32+Math.random()*.68;return{x:Math.random()*w,y:Math.random()*h,z,r:(.75+z*1.55),v:12+z*27,sway:5+z*13,phase:Math.random()*7,spin:(Math.random()-.5)*.55,rot:Math.random()*7,crystal:Math.random()<.2,a:.34+z*.58};});}
function chatSnowSize(){const cv=$('chatSnow'),main=$('chatMain');if(!cv||!main)return false;const r=main.getBoundingClientRect();const w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));const dpr=Math.min(1.5,window.devicePixelRatio||1);
 if(w!==chatSnowW||h!==chatSnowH){chatSnowW=w;chatSnowH=h;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cv.style.width=w+'px';cv.style.height=h+'px';chatSnowMake(w,h);}
 const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);return ctx;}
function chatSnowDraw(now,still){const ctx=chatSnowSize();if(!ctx)return;if(!chatSnowSprites)chatSnowSprites=[chatSnowSprite(false),chatSnowSprite(true)];
 const dt=still?0:Math.min(.05,Math.max(0,(now-chatSnowLast)/1000||0));chatSnowLast=now;ctx.clearRect(0,0,chatSnowW,chatSnowH);
 for(const f of chatSnowFlakes){if(dt){f.y+=f.v*dt;f.x+=Math.sin(now/1500+f.phase)*f.sway*dt;f.rot+=f.spin*dt;
   if(f.y>chatSnowH+18){f.y=-18;f.x=Math.random()*chatSnowW;}if(f.x<-20)f.x=chatSnowW+20;if(f.x>chatSnowW+20)f.x=-20;}
  const size=f.crystal?f.r*8.5:f.r*7;ctx.save();ctx.globalAlpha=f.a;ctx.translate(f.x,f.y);if(f.crystal)ctx.rotate(f.rot);
  ctx.drawImage(chatSnowSprites[f.crystal?1:0],-size/2,-size/2,size,size);ctx.restore();}}
function chatSnowLoop(now){chatSnowRaf=0;const main=$('chatMain');
 if(!chatSnowOn()||!main||main.hidden||document.hidden)return;
 if(!chatCovered()&&now-chatSnowLast>=32)chatSnowDraw(now,false);chatSnowRaf=requestAnimationFrame(chatSnowLoop);}
function stopChatSnow(){if(chatSnowRaf)cancelAnimationFrame(chatSnowRaf);chatSnowRaf=0;const cv=$('chatSnow');if(cv){const x=cv.getContext('2d');if(x)x.clearRect(0,0,cv.width,cv.height);}}
function applyChatSnow(){const on=chatSnowOn();document.querySelectorAll('.snowLabel').forEach(el=>el.textContent=on?'on':'off');
 const cv=$('chatSnow');if(cv)cv.hidden=!on;stopChatSnow();if(!on)return;
 const main=$('chatMain');if(!main||main.hidden||document.hidden)return;
 if(chatSnowReduced()){chatSnowDraw(performance.now(),true);return;}
 chatSnowLast=performance.now();chatSnowDraw(chatSnowLast,false);chatSnowRaf=requestAnimationFrame(chatSnowLoop);}
function toggleChatSnow(){const next=!chatSnowOn();try{localStorage.setItem('angi-snow-'+(chatWho||'phone'),next?'1':'0');}catch(e){}
 applyChatSnow();toast(next?'❄️ Snow on':'❄️ Snow off');}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopChatSnow();else angiSafe(applyChatSnow);});
window.addEventListener('resize',()=>{if(!$('chatMain').hidden)angiSafe(applyChatSnow);});

function setWallpaper(input){const f=input.files[0];if(!f)return;shrink(f,1200,.78,d=>{try{localStorage.setItem('angi-wall-'+chatWho,d);}catch(e){toast('Picture too big for this phone.');return;}applyWallpaper();});input.value='';}
function setAvatar(input){const f=input.files[0];if(!f)return;if(!chatWho){toast('Open Our chat first, then choose your picture.');input.value='';return;}shrink(f,256,.8,async d=>{try{localStorage.setItem('angi-avatar-'+chatWho,d);}catch(e){toast('Picture too big for this phone.');return;}$('chatAvatar').src=d;const _ta=$('topAvatar');if(_ta)_ta.src=d;try{await chatFetch('POST',{sender:chatWho,action:'avatar',avatar:d});}catch(e){toast('Picture saved here — '+otherWho()+' will see it when internet is back.','Retry',()=>chatFetch('POST',{sender:chatWho,action:'avatar',avatar:localStorage.getItem('angi-avatar-'+chatWho)}));}});input.value='';}
function applyAvatars(state){const other=chatWho==='Zain'?'Angi':'Zain';const o=(state||[]).find(x=>x.sender===other);const mine=localStorage.getItem('angi-avatar-'+chatWho);
 // header shows the other person's picture, like Telegram; tap it to change yours
 const want=(o&&o.avatar)||(!o?mine:null);const av=$('chatAvatar');if(want&&av&&av.src!==want)av.src=want;
 const pa=$('profAvatar');if(want&&pa&&pa.src!==want)pa.src=want;}


let myStatus=localStorage.getItem('angi-status')||'online';
function openOnlyPanel(id){['chatMenu','statusPanel','moodPanel','wallPanel','galleryPanel','profilePanel','capsulePanel','summaryPanel','fontPanel'].forEach(x=>{const el=$(x);if(el&&x!==id)el.hidden=true;});const p=$(id);if(p)p.hidden=!p.hidden;return p;}

// v199 features drawer: full-height side page, grouped quick choices.
function buildFeaturesDrawer(){const m=$('chatMenu');if(!m||m.dataset.drawer)return;m.dataset.drawer='1';m.classList.add('featDrawer');m.setAttribute('aria-label','Our features');
 const bd=document.createElement('div');bd.id='featBackdrop';bd.hidden=true;bd.onclick=()=>closeFeaturesDrawer();m.parentNode.insertBefore(bd,m);
 const old=m.firstElementChild;const head=document.createElement('div');head.className='featHead';head.innerHTML='<button class="featBack" onclick="closeFeaturesDrawer()" aria-label="Back to chat">←</button><div><b>Our world ✿</b><small>Everything, one tap away</small></div><button class="featBack" onclick="closeFeaturesDrawer()" aria-label="Close">✕</button>';
 const search=document.createElement('input');search.id='featSearch';search.placeholder='Search features…';search.autocomplete='off';search.oninput=()=>filterFeatures(search.value);
 m.insertBefore(head,old);m.insertBefore(search,old);
 const info=[...old.querySelectorAll(':scope > div')];const infoBox=document.createElement('div');infoBox.className='featInfo';info.forEach(x=>{x.removeAttribute('style');infoBox.appendChild(x)});old.insertBefore(infoBox,old.firstChild);
 const groups=[['Together',['Draw','Handwriting','Time capsule','Dream','Magic jar','Together sky','Shared gallery']],['Explore',['WAR INTELLIGENCE','Sirin','Boxing','Noor','TRX','Feed','Human','summary']],['You & mood',['Status','Mood','Profile','profile picture']],['Chat & phone',['notifications','Wallpaper','Snow','Font','Low data','Select','lock PIN','Disappearing']]];
 const btns=[...old.querySelectorAll(':scope > button')];const used=new Set();
 groups.forEach(([name,keys])=>{const sec=document.createElement('section');sec.className='featGroup';sec.innerHTML='<h3>'+name+'</h3><div class="featGrid"></div>';const grid=sec.querySelector('.featGrid');
  btns.forEach(b=>{if(!used.has(b)&&keys.some(k=>b.textContent.toLowerCase().includes(k.toLowerCase()))){used.add(b);b.classList.add('featCard');grid.appendChild(b)}});
  if(grid.children.length)old.appendChild(sec);});
 const rest=btns.filter(b=>!used.has(b));if(rest.length){const sec=document.createElement('section');sec.className='featGroup';sec.innerHTML='<h3>More</h3><div class="featGrid"></div>';rest.forEach(b=>{b.classList.add('featCard');sec.querySelector('.featGrid').appendChild(b)});old.appendChild(sec);}
 old.classList.add('featBody');old.removeAttribute('style');
 m.addEventListener('click',e=>{const b=e.target.closest('button.featCard');if(b)setTimeout(()=>closeFeaturesDrawer(true),30);});
}
function filterFeatures(q){q=(q||'').trim().toLowerCase();document.querySelectorAll('#chatMenu .featGroup').forEach(g=>{let any=false;g.querySelectorAll('.featCard').forEach(b=>{const show=!q||b.textContent.toLowerCase().includes(q);b.style.display=show?'':'none';if(show)any=true});g.style.display=any?'':'none'});}
function closeFeaturesDrawer(instant){const m=$('chatMenu'),bd=$('featBackdrop');if(!m||m.hidden)return;if(history.state&&history.state.features&&!instant){history.back();return;}m.classList.remove('open');if(bd)bd.hidden=true;setTimeout(()=>{m.hidden=true},instant?0:260);}
function toggleChatMenu(){buildFeaturesDrawer();const m=$('chatMenu'),bd=$('featBackdrop');if(m&&!m.hidden){closeFeaturesDrawer();return;}
 ['statusPanel','moodPanel','wallPanel','galleryPanel','profilePanel','capsulePanel','summaryPanel','fontPanel'].forEach(x=>{const el=$(x);if(el)el.hidden=true});
 m.hidden=false;if(bd)bd.hidden=false;requestAnimationFrame(()=>m.classList.add('open'));try{history.pushState({chat:1,features:1},'','#features')}catch(e){}
 const s=$('featSearch');if(s){s.value='';filterFeatures('')}refreshLove();angiSafe(pushRefresh);}

function toggleStatus(){openOnlyPanel('statusPanel');}
async function setStatus(st){myStatus=st;localStorage.setItem('angi-status',st);showMyStatus();$('statusPanel').hidden=true;try{await chatFetch('POST',{sender:chatWho,action:'presence',status:st});}catch(e){}}
let heartbeatBusy=false;
async function heartbeat(){if(heartbeatBusy||!chatWho||!localStorage.getItem('angi-chat-code'))return;if($('chatMain').hidden||document.hidden)return;heartbeatBusy=true;try{await chatFetch('POST',{sender:chatWho,action:'presence',status:myStatus},null,6000);}catch(e){}finally{heartbeatBusy=false;}angiSafe(()=>markSeen(true));}
setInterval(()=>angiSafe(heartbeat),25000);
function showMyStatus(){const el=$('myStatusLine');if(el)el.textContent=(STATUS_LABEL[myStatus]||myStatus);}
const STATUS_LABEL={online:'🟢 online',offline:'⚪ offline',sleeping:'🌙 sleeping',busy:'🔴 busy',working:'💼 working'};
function applyPresence(state){if(!Array.isArray(state)||!state.length)return;const other=chatWho==='Zain'?'Angi':'Zain';const o=(state||[]).find(x=>x.sender===other);const el=$('presenceLine');if(!el)return;
 const reallyOnline=o&&o.last_active&&(Date.now()-new Date(o.last_active).getTime()<60000);
 const shown=(o&&o.status)||'online';
 // secret hint: tiny ✿ after the status means really here, whatever the status says
 const _cn=$('chatName');if(_cn)_cn.textContent=other+' ✿';
 const _pm=$('profMeta');if(_pm)_pm.textContent=(STATUS_LABEL[shown]||shown)+(herMood&&herMood!=='none'&&MOODS[herMood]?' · '+MOODS[herMood].label+' '+MOODS[herMood].word:'');
 const _pn=$('profName');if(_pn)_pn.textContent=other+' ✿';
 const html=(reallyOnline?'<span class="heartdot"></span> ':'')+other+' · '+(STATUS_LABEL[shown]||shown)+(reallyOnline&&shown!=='online'?' ✿':'')+(herMood&&herMood!=='none'&&MOODS[herMood]?' · <span class="mooddot" style="background:'+MOODS[herMood].c+';color:'+MOODS[herMood].c+'"></span>'+MOODS[herMood].label:'');
 if(el._lastHtml!==html){el._lastHtml=html;el.innerHTML=html;}renderBioLine();}



// --- v67: mood aura (feature 7) — each picks a colour, both phones glow ---
const MOODS={
 rose:{label:'Rose',word:'love',c:'#ff5f8f'},
 violet:{label:'Violet',word:'dream',c:'#9a6bff'},
 blue:{label:'Blue',word:'calm',c:'#4aa8ff'},
 green:{label:'Green',word:'peace',c:'#3fd68f'},
 amber:{label:'Amber',word:'happy',c:'#ffb347'},
 grey:{label:'Grey',word:'tired',c:'#9aa3ad'},
 none:{label:'None',word:'off',c:'transparent'}};
let myMood='none',herMood='none',moodSetAt=0;
function moodKey(){return 'angi-mood-'+chatWho;}
function loadMyMood(){const m=localStorage.getItem(moodKey());myMood=MOODS[m]?m:'none';}
function otherWho(){return chatWho==='Zain'?'Angi':'Zain';}
function buildMoodGrid(){const g=$('moodGrid');if(!g||g.children.length)return;
 g.innerHTML=Object.keys(MOODS).map(k=>{const m=MOODS[k];
  const orb=k==='none'
   ?'background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)'
   :'background:radial-gradient(circle at 35% 32%,#ffffffcc,'+m.c+' 46%,'+m.c+'55 78%,transparent);box-shadow:0 0 22px '+m.c+'88';
  return '<button class="moodorb" data-mood="'+k+'" onclick="setMood(\''+k+'\')"><i style="'+orb+'"></i>'+m.label+'<small>'+m.word+'</small></button>';}).join('');}
function toggleMood(){buildMoodGrid();applyAura();const p=openOnlyPanel('moodPanel');if(!p.hidden){$('statusPanel').hidden=true;$('chatMenu').hidden=true;}}
function moodLabel(m){return MOODS[m]&&m!=='none'?MOODS[m].label+' · '+MOODS[m].word:'none';}
function applyAura(){
 const me=$('auraMe'),her=$('auraHer');
 const glow=c=>'radial-gradient(closest-side,'+c+' 0%,'+c+'99 42%,transparent 74%)';
 if(me){if(myMood!=='none'&&MOODS[myMood]){me.style.background=glow(MOODS[myMood].c);me.style.opacity=lowData?'0.18':'0.6';}else me.style.opacity='0';}
 if(her){if(herMood!=='none'&&MOODS[herMood]){her.style.background=glow(MOODS[herMood].c);her.style.opacity=lowData?'0.18':'0.6';}else her.style.opacity='0';}
 const av=$('chatAvatar');
 if(av)av.style.boxShadow=(herMood!=='none'&&MOODS[herMood])?'0 0 0 2px '+MOODS[herMood].c+',0 0 18px '+MOODS[herMood].c:'';
 const ml=$('myMoodLine');if(ml)ml.textContent=moodLabel(myMood);
 const hl=$('herMoodLine');if(hl)hl.textContent=moodLabel(herMood);
 const hn=$('herMoodName');if(hn)hn.textContent=otherWho();
 const note=$('moodNote');if(note)note.textContent='You: '+moodLabel(myMood)+'  ✿  '+otherWho()+': '+moodLabel(herMood);
 document.querySelectorAll('#moodGrid .moodorb').forEach(b=>b.classList.toggle('on',b.dataset.mood===myMood));
 // Aura Sky: both moods blend into a living sky behind the chat
 const sky=document.documentElement.style;
 const hc=(herMood!=='none'&&MOODS[herMood])?MOODS[herMood].c+'55':'rgba(64,28,58,.35)';
 const mc=(myMood!=='none'&&MOODS[myMood])?MOODS[myMood].c+'44':'rgba(24,10,28,.30)';
 sky.setProperty('--sky1',hc);sky.setProperty('--sky2',mc);
 updateSky();
}
function applyMoods(moods){if(!moods)return;const other=otherWho();
 if(moods[other]&&MOODS[moods[other]]&&moods[other]!==herMood){herMood=moods[other];applyAura();}
 // server is truth for my mood too (other phone), but never fight a just-tapped local change
 if(moods[chatWho]&&MOODS[moods[chatWho]]&&moods[chatWho]!==myMood&&Date.now()-moodSetAt>10000){
  myMood=moods[chatWho];localStorage.setItem(moodKey(),myMood);applyAura();}}
async function saveMood(m){try{await chatFetch('POST',{sender:chatWho,action:'mood',mood:m});}
 catch(e){toast('Aura did not save. Check internet.','Retry',()=>saveMood(m));}}
function setMood(m){if(!MOODS[m])return;myMood=m;moodSetAt=Date.now();
 localStorage.setItem(moodKey(),m);applyAura();
 $('moodPanel').hidden=true;$('chatMenu').hidden=true;
 toast(m==='none'?'🌈 Your aura is off.':'🌈 Your aura: '+MOODS[m].label+' ✿ — '+otherWho()+' will see it glow.');
 saveMood(m);}

// --- v75: Instagram profile + bio, Aura Sky, Time Capsule ---
let myBio='',herBio='',capsuleEls={},capsuleData={},capDays=1;
function bioKey(){return 'angi-bio-'+chatWho;}
function renderBioLine(){const el=$('bioLine');if(!el)return;
 const fallback=(herMood&&herMood!=='none'&&MOODS[herMood])?('🌈 '+MOODS[herMood].label+' · '+MOODS[herMood].word):'only two people ✿';
 el.textContent=herBio||fallback;
 const pb=$('profBio');if(pb)pb.textContent=herBio||fallback;}
function applyBios(bios){if(!bios)return;const other=otherWho();
 if(typeof bios[other]==='string'&&bios[other]!==herBio){herBio=bios[other];renderBioLine();}
 if(typeof bios[chatWho]==='string'&&bios[chatWho]!==myBio){myBio=bios[chatWho];
  try{localStorage.setItem(bioKey(),myBio);}catch(e){}
  const bi=$('bioInput');if(bi&&document.activeElement!==bi)bi.value=myBio;}}
function openProfile(){const p=$('profilePanel');if(!p)return;
 $('chatMenu').hidden=true;$('capsulePanel').hidden=true;
 const other=otherWho();
 const pn=$('profName');if(pn)pn.textContent=other+' ✿';
 const cn=$('chatName');if(cn)cn.textContent=other+' ✿';
 const bi=$('bioInput');if(bi)bi.value=myBio||localStorage.getItem(bioKey())||'';
 renderBioLine();applyAura();refreshLove();angiSafe(renderGiftShelf);
 p.hidden=false;}
async function saveBio(){const bi=$('bioInput');const bio=(bi?bi.value:'').trim().slice(0,80);
 myBio=bio;try{localStorage.setItem(bioKey(),bio);}catch(e){}
 try{await chatFetch('POST',{sender:chatWho,action:'bio',bio});
  toast(bio?'🌸 Your bio is saved ✿':'🌸 Bio cleared ✿');}
 catch(e){toast('Bio did not save. Check internet.','Retry',saveBio);}}
// Aura Sky stars: more/brighter stars as today's messages grow
function buildStars(){const box=$('auraStars');if(!box||box.children.length)return;
 let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 for(let i=0;i<70;i++){const st=document.createElement('i');
  const sz=(1+rnd()*2.2).toFixed(1);
  st.style.left=(rnd()*100)+'%';st.style.top=(rnd()*100)+'%';
  st.style.width=sz+'px';st.style.height=sz+'px';
  st.style.animationDelay=(rnd()*3.4).toFixed(2)+'s';
  box.appendChild(st);}}
function todayMsgCount(){const now=new Date();let n=0;
 for(const m of Object.values(msgStore||{})){const d=new Date(m.created_at);
  if(d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()&&d.getDate()===now.getDate())n++;}
 return n;}
function updateSky(){buildStars();const box=$('auraStars');if(!box)return;
 const n=todayMsgCount();
 const visible=lowData?18:Math.min(70,12+n*2);
 const bright=lowData?0.35:Math.min(1,0.45+n*0.02);
 box.dataset.stars=visible;box.dataset.today=n;
 [...box.children].forEach((st,i)=>{st.style.display=i<visible?'block':'none';
  st.style.opacity=bright;});}
// Time Capsule
function toggleCapsule(){const p=openOnlyPanel('capsulePanel');
 if(!p.hidden){$('chatMenu').hidden=true;$('profilePanel').hidden=true;}}
function capPick(btn,days){capDays=days;const w=$('capsuleWhen');if(w)w.value='';
 document.querySelectorAll('.capchip').forEach(b=>b.classList.toggle('on',b===btn));}
function capCustom(){capDays=0;document.querySelectorAll('.capchip').forEach(b=>b.classList.remove('on'));}
let capsuleCid=null;
async function sealCapsule(){const ta=$('capsuleText');const text=(ta?ta.value:'').trim();
 if(!text){toast('Write something for the future first ✿');return;}
 let openAt;
 if(capDays>0)openAt=Date.now()+capDays*86400000;
 else{const w=$('capsuleWhen');openAt=w&&w.value?new Date(w.value).getTime():0;}
 if(!openAt||openAt<=Date.now()){toast('Choose a future day for the capsule 🕰️');return;}
 if(!capsuleCid)capsuleCid='cap-'+Date.now().toString(36)+Math.random().toString(36).slice(2,9);
 try{const d=await chatFetch('POST',{sender:chatWho,action:'capsule',text:text.slice(0,500),openAt,cid:capsuleCid});capsuleCid=null;
  if(ta)ta.value='';$('capsulePanel').hidden=true;
  toast('🕰️ Sealed ✿ It opens '+new Date(openAt).toLocaleDateString([],{day:'numeric',month:'long'})+'.');
  if(d.capsule)applyCapsules([{...d.capsule,created_at:new Date().toISOString()}]);
  pollChat();}
 catch(e){toast('Capsule did not seal. Check internet.','Retry',sealCapsule);}}
function capCountdown(openAt){const ms=new Date(openAt).getTime()-Date.now();
 if(ms<=0)return'opening…';
 const mins=Math.floor(ms/60000),hrs=Math.floor(mins/60);
 if(ms>=20*3600000){const days=Math.ceil(ms/86400000);return'opens in '+days+(days===1?' day':' days');}
 if(hrs>=1)return'opens in '+hrs+(hrs===1?' hour':' hours');
 return'opens in '+Math.max(1,mins)+(mins===1?' minute':' minutes');}
function capsuleHtml(c){
 if(c.opened&&c.text!=null)return '<div class="capico">🕰️✿</div><b>Time capsule from '+esc(c.sender)+'</b><small>opened '+new Date(c.open_at).toLocaleDateString([],{day:'numeric',month:'long'})+'</small><div class="captext">'+esc(c.text)+'</div>';
 return '<div class="capico">🕰️</div><b>Sealed time capsule</b><small>from '+esc(c.sender)+' · <span class="capcount" data-open="'+esc(String(c.open_at))+'">'+capCountdown(c.open_at)+'</span></small><div class="captext">🔒</div>';}
function applyCapsules(list){if(!list)return;const box=$('chatMsgs');if(!box)return;
 for(const c of list){capsuleData[c.id]=c;
  let el=capsuleEls[c.id];if(el&&!el.isConnected)el=null;
  const wasOpened=el&&el.classList.contains('opened');
  if(!el){el=document.createElement('div');el.className='capsule';el.dataset.capsuleId=c.id;
   capsuleEls[c.id]=el;
   // insert in time order among messages, never disturb message order
   const ct=new Date(c.created_at||c.open_at).getTime();let ref=null;
   for(const child of box.children){if(child.classList.contains('msg')&&msgStore[child.dataset.id]
     &&new Date(msgStore[child.dataset.id].created_at).getTime()>ct){ref=child;break;}}
   if(ref)box.insertBefore(el,ref);else box.appendChild(el);}
  el.classList.toggle('opened',!!(c.opened&&c.text!=null));
  el.innerHTML=capsuleHtml(c);
  if(c.opened&&c.text!=null&&!wasOpened&&el.dataset.revealed!=='1'){
   el.dataset.revealed='1';el.classList.add('opened');}}}
function updateCapsuleCountdowns(){let due=false;
 document.querySelectorAll('.capcount').forEach(el=>{
  el.textContent=capCountdown(el.dataset.open);
  if(new Date(el.dataset.open).getTime()<=Date.now())due=true;});
 if(due&&!$('chatMain').hidden)angiSafe(metaSync);}
setInterval(()=>angiSafe(updateCapsuleCountdowns),30000);

// --- v82: Dream Journal + Gratitude Jar (shared, both can add) ---
let journalData={dream:[],grat:[]},journalTabName='dream',journalTimer=null,journalBusy=false,dreamMood='',jarLastAdded=null,jarLabel='🌻',jarOpenId=null,jarPhoto='',jarPhotoBusy=false;const jarMediaCache={},jarMediaLoading=new Set();
const DREAM_MOODS=[['','✿ just a dream'],['☀️','☀️ happy'],['💗','💗 love'],['🌧️','🌧️ sad'],['😱','😱 scary'],['🌀','🌀 strange']];
const JAR_LABEL_GROUPS=[['Flowers',[['🌻','sunflower'],['🌹','rose'],['🌸','flower'],['🌷','tulip'],['🌼','daisy'],['🪷','lotus']]],
['Animals',[['🦋','butterfly'],['🐱','cat'],['🐶','dog'],['🦊','fox'],['🐰','rabbit'],['🕊️','dove']]],
['Stars & sky',[['✨','magic'],['⭐','star'],['🌙','hidden'],['☀️','sun'],['🌈','rainbow'],['☁️','cloud']]],
['Instruments',[['🎻','violin'],['🎸','guitar'],['🎹','piano'],['🪕','banjo'],['🥁','drum'],['🎺','trumpet']]],
['Feelings',[['💔','painful'],['💌','letter'],['❤️','love'],['🫧','bubble'],['🍀','luck'],['🔥','fire']]]];
const JAR_LABELS=JAR_LABEL_GROUPS.flatMap(g=>g[1]);
const NOTE_COLORS=['#ffd7e8','#fff3c9','#d9f2e2','#d7e9ff','#e9dcff','#ffe3d3','#ffd9d9','#e2f5f0'];
function noteColor(id){return NOTE_COLORS[Math.abs(parseInt(id)||0)%NOTE_COLORS.length];}
function jDate(ts){const d=new Date(ts);return msgDayLabel(ts)+' · '+d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});}
function openJournal(tab){$('chatMenu').hidden=true;const pp=$('profilePanel');if(pp)pp.hidden=true;
 $('dreamPage').hidden=false;journalTab(tab||'dream');loadJournal();
 clearInterval(journalTimer);journalTimer=setInterval(()=>{if(!$('dreamPage').hidden)loadJournal(true);},9000);}
function closeJournal(){$('dreamPage').hidden=true;clearInterval(journalTimer);journalTimer=null;}
function journalTab(tab){journalTabName=tab;
 $('jtabDream').classList.toggle('on',tab==='dream');$('jtabJar').classList.toggle('on',tab==='jar');
 $('dreamPane').hidden=tab!=='dream';$('jarPane').hidden=tab!=='jar';
 $('dreamTitle').firstChild.textContent=tab==='dream'?'Dream journal 🌙':'Magic jar ✨';
 $('dreamSub').textContent=tab==='dream'?'your dreams, kept together ✿':'hidden notes, folded pockets ✿';
 const sc=$('dreamScroll');if(sc)sc.scrollTop=0;renderJournal();}
async function loadJournal(quiet){if(journalBusy)return;journalBusy=true;
 try{const d=await chatFetch('GET',null,'journal=1',15000);
  journalData={dream:d.dreams||[],grat:d.grat||[]};renderJournal();}
 catch(e){if(!quiet)toast('Journal did not load. Check internet.','Retry',()=>loadJournal());}
 finally{journalBusy=false;}}
function renderJournal(){renderDreams();renderJar();}
function renderDreams(){const box=$('dreamList');if(!box)return;
 const mg=$('dreamMoods');
 if(mg&&!mg.children.length)mg.innerHTML=DREAM_MOODS.map(m=>'<button data-mood="'+m[0]+'" class="'+(m[0]===dreamMood?'on':'')+'" onclick="pickDreamMood(this)">'+m[1]+'</button>').join('');
 const list=journalData.dream||[];
 if(!list.length){box.innerHTML='<div class="jempty"><div class="big">🌙</div>No dreams yet.<br>Write the first one — even a small piece of it ✿</div>';return;}
 box.innerHTML=list.map(e=>'<div class="jentry"><span class="jmoon">'+(e.mood||'🌙')+'</span>'
  +(e.sender===chatWho?'<button class="jdel" aria-label="Delete dream" onclick="deleteJournal('+e.id+')">🗑</button>':'')
  +'<b dir="auto">'+esc(e.title||'A dream')+'</b><small>'+esc(e.sender)+' · '+jDate(e.created_at)+'</small>'
  +'<p dir="auto">'+esc(e.text)+'</p></div>').join('');}
function pickDreamMood(btn){dreamMood=btn.dataset.mood||'';
 document.querySelectorAll('#dreamMoods button').forEach(b=>b.classList.toggle('on',b===btn));}
async function saveDream(){const ta=$('dreamText'),ti=$('dreamName');
 const text=(ta?ta.value:'').trim();if(!text){toast('Write the dream first 🌙');return;}
 const btn=$('dreamSave');btn.disabled=true;
 try{const d=await chatFetch('POST',{sender:chatWho,action:'journalAdd',kind:'dream',title:(ti?ti.value:'').trim().slice(0,80),text:text.slice(0,1000),mood:dreamMood});
  if(ta)ta.value='';if(ti)ti.value='';dreamMood='';
  document.querySelectorAll('#dreamMoods button').forEach(b=>b.classList.toggle('on',!b.dataset.mood));
  if(d.entry&&!journalData.dream.some(e=>String(e.id)===String(d.entry.id)))journalData.dream.unshift(d.entry);renderDreams();
  toast('🌙 Dream kept, for both of you ✿');}
 catch(e){toast('Dream did not save. Check internet.','Retry',saveDream);}
 finally{btn.disabled=false;}}
function jarNoteStyle(e,i,total){
 // deterministic pile: notes stack in layers from the jar floor up
 const seed=(parseInt(e.id)||i+1)*2654435761%1000/1000;
 const layer=Math.floor(i/3),col=i%3;
 const left=8+col*62+(seed*14-7),bottom=8+layer*21+(seed*6);
 const rot=Math.round(seed*36-18);
 return 'left:'+left+'px;bottom:'+Math.min(bottom,196)+'px;transform:rotate('+rot+'deg);--jr:'+rot+'deg;background:linear-gradient(160deg,'+noteColor(e.id)+',#fff8ee);z-index:'+(i+1);}
function jarLabelOf(e){const hit=JAR_LABELS.find(l=>l[0]===e.mood);if(hit)return hit;
 const flowers=JAR_LABELS.slice(0,4);return flowers[Math.abs(parseInt(e.id)||0)%flowers.length];}
function renderJarLabels(){const box=$('jarLabels');if(!box||box.children.length)return;
 box.innerHTML=JAR_LABEL_GROUPS.map(g=>'<div class="jarlabelgroup"><small>'+g[0]+'</small><div class="jarlabelrow">'
  +g[1].map(l=>'<button type="button" data-label="'+l[0]+'" data-name="'+l[1]+'" class="'+(l[0]===jarLabel?'on':'')+'" onclick="pickJarLabel(this)" aria-label="'+l[1]+' label" title="'+l[1]+'">'+l[0]+'</button>').join('')
  +'</div></div>').join('');}
function pickJarLabel(btn){jarLabel=btn.dataset.label||'🌻';
 document.querySelectorAll('#jarLabels button').forEach(b=>b.classList.toggle('on',b===btn));
 const nm=$('jarLabelName');if(nm)nm.textContent=jarLabel+' '+(btn.dataset.name||'');}
function jarHasMedia(e){return !!(e&&(e.has_media===true||e.has_media==='true'||e.has_media===1||jarMediaCache[e.id]));}
async function ensureJarMedia(e){if(!e||!jarHasMedia(e)||jarMediaCache[e.id]||jarMediaLoading.has(String(e.id)))return;
 jarMediaLoading.add(String(e.id));
 try{const d=await chatFetch('GET',null,'journalOne='+encodeURIComponent(e.id),45000);
  if(d.entry&&d.entry.media)jarMediaCache[e.id]=d.entry.media;}
 catch(err){/* opened pocket keeps a gentle retry note */}
 finally{jarMediaLoading.delete(String(e.id));if(String(jarOpenId)===String(e.id))renderJarPick();}}
function renderJarPick(){const box=$('jarPick');if(!box)return;
 const e=(journalData.grat||[]).find(x=>String(x.id)===String(jarOpenId));
 if(!e){jarOpenId=null;box.innerHTML='';return;}
 const lab=jarLabelOf(e),media=jarMediaCache[e.id]||'',hasMedia=jarHasMedia(e),loading=jarMediaLoading.has(String(e.id));
 box.innerHTML='<div class="jpick"><button class="jpickclose" aria-label="Fold it back" onclick="closeJarNote()">✕</button>'
  +'<div class="jpicklabel"><span style="background:'+noteColor(e.id)+'">'+lab[0]+'</span>'+lab[1]+' pocket</div>'
  +(media?'<figure class="jpickphoto"><img src="'+esc(media)+'" alt="Hidden picture in this pocket" loading="lazy" decoding="async" onclick="openViewer(jarMediaCache['+e.id+'])"><figcaption>tap picture to see it big ✿</figcaption></figure>'
    :hasMedia?'<div class="jpickphotoload">'+(loading?'✨ Opening the hidden picture…':'📷 Hidden picture is resting — <button type="button" onclick="retryJarMedia('+e.id+')">tap to load</button>')+'</div>':'')
  +(e.text?'<p dir="auto">'+esc(e.text)+'</p>':'')
  +'<small>'+esc(e.sender)+' · '+jDate(e.created_at)+'</small>'
  +(e.sender===chatWho?'<button class="jpickdel" onclick="deleteJournal('+e.id+')">🗑 Take this pocket out</button>':'')
  +'</div>';}
function retryJarMedia(id){const e=(journalData.grat||[]).find(x=>String(x.id)===String(id));ensureJarMedia(e);renderJarPick();}
function openJarNote(id){jarOpenId=id;renderJarPick();ensureJarMedia((journalData.grat||[]).find(x=>String(x.id)===String(id)));
 const box=$('jarPick');if(box)box.scrollIntoView({behavior:'smooth',block:'nearest'});}
function closeJarNote(){jarOpenId=null;renderJarPick();}
function renderJar(){const list=journalData.grat||[];const n=list.length;
 renderJarLabels();
 const notes=$('jarNotes'),count=$('jarCount'),sub=$('jarSub'),box=$('jarList'),head=$('jarPocketsHead');
 if(notes){const shown=list.slice(-42);
  notes.innerHTML=shown.map((e,i)=>'<div class="jarnote'+(String(e.id)===String(jarLastAdded)?' drop':'')+'" style="'+jarNoteStyle(e,i,shown.length)+'"><span class="jarnotelabel">'+jarLabelOf(e)[0]+'</span></div>').join('');}
 if(count)count.textContent=n===0?'Your magic jar ✨':n+(n===1?' hidden note ✨':' hidden notes ✨');
 if(sub)sub.textContent=n===0?'The jar is waiting for the first folded note.':
  'Every note and picture stays hidden. Tap a pocket below to open it ✿';
 if(head)head.hidden=!n;
 if(box){if(!n){box.innerHTML='<div class="jempty"><div class="big">✨</div>No pockets yet.<br>Thankful, painful, hidden — words, a picture, or both ✿</div>';}
  else box.innerHTML='<div class="jarpockets">'+[...list].reverse().map(e=>{const lab=jarLabelOf(e);
   return '<button type="button" class="jarpocket'+(String(e.id)===String(jarOpenId)?' open':'')+'" style="--pc:'+noteColor(e.id)+'" onclick="openJarNote('+e.id+')" aria-label="Open '+lab[1]+' pocket"><span class="jarpocketfold"></span><span class="jarpocketlabel">'+lab[0]+'</span><small>'+lab[1]+'</small></button>';}).join('')+'</div>';}
 renderJarPick();}
function renderJarPhotoPreview(){const box=$('jarPhotoPreview'),btn=$('jarPhotoBtn');if(!box)return;
 if(!jarPhoto){box.hidden=true;box.innerHTML='';if(btn)btn.textContent='📷 Hide a picture in this pocket';return;}
 box.hidden=false;
 box.innerHTML='<figure class="jarpolaroid"><img src="'+esc(jarPhoto)+'" alt="Picture ready to hide in the pocket"><figcaption>ready to fold away ✿</figcaption></figure>'
  +'<div class="jarphotoacts"><button type="button" onclick="editJarPhoto()">✏️ Edit picture</button><label class="jarphotochange" for="jarPhotoInput">Change picture</label>'
  +'<button type="button" onclick="clearJarPhoto()">Remove</button></div>';
 if(btn)btn.textContent='📷 Picture chosen — hidden until opened';}
function clearJarPhoto(){jarPhoto='';renderJarPhotoPreview();}
function editJarPhoto(){if(jarPhoto)openPhotoEditor(jarPhoto,'Use picture',jarPhotoFromCanvas);}
async function pickJarPhoto(input){const f=input.files&&input.files[0];input.value='';if(!f||jarPhotoBusy)return;
 if(!/^image\//.test(f.type||'')){toast('Choose a picture for this pocket 📷');return;}
 openPhotoEditor(f,'Use picture',jarPhotoFromCanvas);}
async function jarPhotoFromCanvas(srcC){
 if(jarPhotoBusy)return;
 jarPhotoBusy=true;const btn=$('jarPhotoBtn');if(btn){btn.disabled=true;btn.textContent='✨ Making the picture small…';}
 try{
  const maxDim=(typeof lowData!=='undefined'&&lowData)?900:1280;
  const maxChars=(typeof lowData!=='undefined'&&lowData)?240000:450000;
  const sc=Math.min(1,maxDim/Math.max(srcC.width,srcC.height));
  let c=document.createElement('canvas');c.width=Math.max(1,Math.round(srcC.width*sc));c.height=Math.max(1,Math.round(srcC.height*sc));
  c.getContext('2d').drawImage(srcC,0,0,c.width,c.height);
  let d=shrinkDataUrl(c,maxChars);
  while(d.length>maxChars&&c.width>320&&c.height>320){const c2=document.createElement('canvas');
   c2.width=Math.max(1,Math.round(c.width*.72));c2.height=Math.max(1,Math.round(c.height*.72));
   c2.getContext('2d').drawImage(c,0,0,c2.width,c2.height);c=c2;d=shrinkDataUrl(c,maxChars);}
  if(d.length>maxChars)throw new Error('picture still too big');
  jarPhoto=d;renderJarPhotoPreview();toast('📷 Picture ready — tap Fold it into the jar ✨');
  const pv=$('jarPhotoPreview');if(pv)pv.scrollIntoView({behavior:'smooth',block:'center'});}
 catch(e){toast('That picture could not be folded in. Try another.');}
 finally{jarPhotoBusy=false;if(btn)btn.disabled=false;renderJarPhotoPreview();}}
async function saveJarNote(){const ta=$('jarText');const text=(ta?ta.value:'').trim();
 if(jarPhotoBusy){toast('Wait a moment — picture is getting small ✨');return;}
 if(!text&&!jarPhoto){toast('Write a note or hide a picture first ✨');return;}
 const btn=$('jarSave'),photo=jarPhoto;btn.disabled=true;btn.textContent='✨ Folding into the jar…';
 try{const d=await chatFetch('POST',{sender:chatWho,action:'journalAdd',kind:'grat',text:text.slice(0,280),mood:jarLabel,media:photo||''},null,photo?60000:25000);
  if(ta)ta.value='';clearJarPhoto();
  if(d.entry){d.entry.has_media=!!photo;if(photo)jarMediaCache[d.entry.id]=photo;
   if(!journalData.grat.some(e=>String(e.id)===String(d.entry.id)))journalData.grat.push(d.entry);jarLastAdded=d.entry.id;}
  renderJar();toast(photo?'✨ Picture folded into the magic jar':'✨ Folded into the magic jar');
  setTimeout(()=>{jarLastAdded=null;},1200);}
 catch(e){toast('Pocket did not save. Check internet.','Retry',saveJarNote);}
 finally{btn.disabled=false;btn.textContent='✨ Fold it into the jar';}}
function pickJarNote(){const list=journalData.grat||[];const wrap=$('jarWrap');
 if(wrap){wrap.classList.remove('shake');void wrap.offsetWidth;wrap.classList.add('shake');}
 if(!list.length){toast('The jar is empty — fold the first note in ✨');return;}
 const e=list[Math.floor(Math.random()*list.length)];openJarNote(e.id);}
async function deleteJournal(id){const isDream=journalData.dream.some(e=>String(e.id)===String(id));
 if(!(await askBox(isDream?'Delete this dream for both of you?':'Take this pocket out of the magic jar for both of you?')))return;
 try{await chatFetch('POST',{sender:chatWho,action:'journalDelete',id});
  journalData.dream=journalData.dream.filter(e=>String(e.id)!==String(id));
  journalData.grat=journalData.grat.filter(e=>String(e.id)!==String(id));
  delete jarMediaCache[id];if(String(jarOpenId)===String(id))jarOpenId=null;renderJournal();toast('Removed ✿');}
 catch(e){toast(e&&e.status===403?'Only the person who put this pocket can take it out 🫙':'Did not delete. Check internet.');}}


// --- v83: Together Sky — same seeded stars on both phones; tap = shine
// synced live through the server; both mood auras colour the sky. ---
let skyTimer=null,skyShootTimer=null,skyLastId=0,skyBusy=false,skySeen=new Set(),skyStarsBuilt=false;
function skySeedRand(seed){let t=seed;return function(){t+=0x6D2B79F5;let r=Math.imul(t^t>>>15,1|t);r^=r+Math.imul(r^r>>>7,61|r);return((r^r>>>14)>>>0)/4294967296;};}
function buildSkyStars(){if(skyStarsBuilt)return;skyStarsBuilt=true;const box=$('skyStars');if(!box)return;
 const rnd=skySeedRand(20261220);let html='';
 for(let i=0;i<150;i++){const x=(rnd()*98+1).toFixed(2),y=(Math.pow(rnd(),1.35)*82+2).toFixed(2);
  const sz=rnd()<.08?3.4:rnd()<.3?2.4:1.5, big=sz>3?' big':'', cross=rnd()<.07?' cross':'';
  const tint=rnd()<.16?'#ffd7e8':rnd()<.30?'#cfe4ff':'#ffffff';
  html+='<span class="skystar'+big+cross+'" style="left:'+x+'%;top:'+y+'%;width:'+sz+'px;height:'+sz+'px;background:'+tint+';--td:'+(2.2+rnd()*3.4).toFixed(2)+'s;--tdl:'+(-rnd()*4).toFixed(2)+'s"></span>';}
 box.innerHTML=html;}
function skyMoodColor(who){const m=who===chatWho?myMood:herMood;
 return (m&&m!=='none'&&MOODS[m])?MOODS[m].c:(who===chatWho?'#ffd76a':'#ff8fb8');}
function renderSkyMoods(){const page=$('skyPage');if(!page)return;
 const mc=skyMoodColor(chatWho),hc=skyMoodColor(otherWho());
 page.style.setProperty('--skyMe',mc+'4d');page.style.setProperty('--skyHer',hc+'55');
 const mo=$('skyMyOrb'),ho=$('skyHerOrb');
 if(mo){mo.style.background='radial-gradient(circle at 35% 32%,#fff,'+mc+' 55%)';mo.style.color=mc;}
 if(ho){ho.style.background='radial-gradient(circle at 35% 32%,#fff,'+hc+' 55%)';ho.style.color=hc;}
 const mm=$('skyMyMood'),hm=$('skyHerMood'),hn=$('skyHerName'),hw=$('skyHintWho');
 if(mm)mm.textContent=moodLabel(myMood);if(hm)hm.textContent=moodLabel(herMood);
 if(hn)hn.textContent=otherWho();if(hw)hw.textContent=otherWho();}
function openSky(){$('chatMenu').hidden=true;const pp=$('profilePanel');if(pp)pp.hidden=true;
 buildSkyStars();renderSkyMoods();$('skyPage').hidden=false;
 loadSky(true);clearInterval(skyTimer);
 skyTimer=setInterval(()=>{if(!$('skyPage').hidden)loadSky();},2000);
 clearInterval(skyShootTimer);
 skyShootTimer=setInterval(()=>{if(!$('skyPage').hidden&&Math.random()<.55)skyShooting();},9000);
 setTimeout(()=>{if(!$('skyPage').hidden)skyShooting();},1600);}
function closeSky(){$('skyPage').hidden=true;clearInterval(skyTimer);skyTimer=null;
 clearInterval(skyShootTimer);skyShootTimer=null;}
function skyShooting(){const b=$('skyBoard');if(!b||$('skyPage').hidden)return;
 const el=document.createElement('div');el.className='skyshoot';
 el.style.left=(58+Math.random()*34)+'%';el.style.top=(4+Math.random()*26)+'%';
 b.appendChild(el);setTimeout(()=>el.remove(),1500);}
function skyShineAt(x,y,who,quiet){const box=$('skyShines');if(!box)return;
 const el=document.createElement('div');el.className='skyshine';
 el.style.left=(x*100)+'%';el.style.top=(y*100)+'%';
 el.style.setProperty('--sc',skyMoodColor(who));
 el.innerHTML='<span class="ring"></span><span class="ring r2"></span>'
  +(who!==chatWho?'<span class="who">'+esc(who)+' touched a star ✿</span>':'');
 box.appendChild(el);setTimeout(()=>el.remove(),2700);
 const last=$('skyLast');
 if(last&&!quiet)last.textContent=who===chatWho
  ?'✨ Your star is shining on '+otherWho()+'’s sky too'
  :'✨ '+who+' touched a star, just now ✿';}
async function skySend(x,y){skyShineAt(x,y,chatWho);
 for(let i=0;i<3;i++){try{const d=await chatFetch('POST',{sender:chatWho,action:'skyShine',x:x,y:y},null,8000);
  if(d&&d.id){skySeen.add(String(d.id));skyLastId=Math.max(skyLastId,parseInt(d.id)||0);}return;}
 catch(e){await new Promise(r=>setTimeout(r,700*(i+1)));}}
 const last=$('skyLast');if(last)last.textContent='Star shone here — internet is weak, tap again ✿';}
function skyTap(ev){const b=$('skyBoard');if(!b)return;const r=b.getBoundingClientRect();
 const x=Math.min(.98,Math.max(.02,(ev.clientX-r.left)/r.width));
 const y=Math.min(.94,Math.max(.03,(ev.clientY-r.top)/r.height));
 skySend(x,y);}
function skyRandom(){skySend(.12+Math.random()*.76,.08+Math.random()*.55);}
async function loadSky(first){if(skyBusy||$('skyPage').hidden)return;skyBusy=true;
 try{const d=await chatFetch('GET',null,'sky=1&skyAfter='+skyLastId,8000);
  if(d.moods)applyMoods(d.moods);
  renderSkyMoods();
  const dot=$('skyDot');if(dot)dot.classList.remove('off');const lt=$('skyLiveText');if(lt)lt.textContent='same stars, two phones ✿';
  (d.shines||[]).forEach(sh=>{if(sh.obj)return;const id=parseInt(sh.id)||0;
   skyLastId=Math.max(skyLastId,id);
   if(skySeen.has(String(sh.id)))return;skySeen.add(String(sh.id));
   const age=Date.now()-new Date(sh.created_at).getTime();
   if(sh.sender!==chatWho&&age<180000)
    skyShineAt(parseFloat(sh.x)||.5,parseFloat(sh.y)||.3,sh.sender,!!first&&age>60000);});
  if(skySeen.size>400)skySeen=new Set([...skySeen].slice(-200));}
 catch(e){const dot=$('skyDot');if(dot)dot.classList.add('off');
  const t=$('skyLiveText');if(t)t.textContent='waiting for internet…';}
 finally{skyBusy=false;}}



// --- v84: Sirin Universe — Stage 1 real 3D explorer ---
// Solar positions: NASA/JPL Keplerian elements & rates (Table 1, J2000,
// valid 1800-2050). Planet facts: NASA Planetary Fact Sheet.
// Milky Way: NASA ~100,000 ly across, Sun ~26,000 ly from centre, Orion arm.
// Visual planet sizes are enlarged (true scale would make planets invisible);
// orbital distances use a soft log scale so inner + outer planets share a screen.
// The math underneath (a,e,I,L,perihelion,node -> Kepler equation) is real.
const UNI_PLANETS=[
{name:'Mercury',c:'#c9b8a6',d:4879,period:88.0,moons:0,temp:'167°C mean',el:[0.38709927,0.20563593,7.00497902,252.25032350,77.45779628,48.33076593],rate:[0.00000037,0.00001906,-0.00594749,149472.67411175,0.16047689,-0.12534081],fact:'Fastest planet. A year is 88 Earth days, yet one solar day lasts 176 Earth days.'},
{name:'Venus',c:'#f2c879',d:12104,period:224.7,moons:0,temp:'464°C mean',el:[0.72333566,0.00677672,3.39467605,181.97909950,131.60246718,76.67984255],rate:[0.00000390,-0.00004107,-0.00078890,58517.81538729,0.00268329,-0.27769418],fact:'Hottest planet. Thick CO₂ air traps heat; it spins backwards, slowly.'},
{name:'Earth',c:'#5aa7ff',d:12756,period:365.2,moons:1,temp:'15°C mean',el:[1.00000261,0.01671123,-0.00001531,100.46457166,102.93768193,0.0],rate:[0.00000562,-0.00004392,-0.01294668,35999.37244981,0.32327364,0.0],fact:'Our home. The only known world with liquid-water oceans and life.'},
{name:'Mars',c:'#ff7a4d',d:6792,period:687.0,moons:2,temp:'-65°C mean',el:[1.52371034,0.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891],rate:[0.00001847,0.00007882,-0.00813131,19140.30268499,0.44441088,-0.29257343],fact:'Red desert world. Olympus Mons is the tallest volcano known.'},
{name:'Jupiter',c:'#e8b07d',d:142984,period:4331,moons:115,temp:'-110°C mean',el:[5.20288700,0.04838624,1.30439695,34.39644051,14.72847983,100.47390909],rate:[-0.00011607,-0.00013253,-0.00183714,3034.74612775,0.21252668,0.20469106],fact:'King of planets — 318 Earth masses. The Great Red Spot is a storm wider than Earth.'},
{name:'Saturn',c:'#f4d79a',d:120536,period:10747,moons:293,temp:'-140°C mean',el:[9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448],rate:[-0.00125060,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794],fact:'Ring world. Its rings are ice and rock, wide yet only about 10 metres thick in places.'},
{name:'Uranus',c:'#8fe3e0',d:51118,period:30589,moons:29,temp:'-195°C mean',el:[19.18916464,0.04725744,0.77263783,313.23810451,170.95427630,74.01692503],rate:[-0.00196176,-0.00004397,-0.00242939,428.48202785,0.40805281,0.04240589],fact:'Ice giant tipped on its side — axial tilt 98°, so it rolls around the Sun.'},
{name:'Neptune',c:'#5f7dff',d:49528,period:60190,moons:16,temp:'-200°C mean',el:[30.06992276,0.00859048,1.77004347,-55.12002969,44.96476227,131.78422574],rate:[0.00026291,0.00005105,0.00035372,218.45945325,-0.32241464,-0.00508664],fact:'Farthest planet. Fastest winds known: up to about 2,100 km/h.'}];
const UNI_STARS=[ // name, RA hours, Dec deg, distance ly, colour, fact
['Alpha Centauri',14.66,-60.83,4.37,'#ffe9b8','Nearest star system. Proxima Centauri, its red dwarf, holds a rocky planet in the habitable zone.'],
['Sirius',6.75,-16.72,8.60,'#dbeaff','Brightest star in our night sky. A white star with a tiny white-dwarf companion.'],
['Procyon',7.66,5.22,11.46,'#fff3d6','Bright star in Canis Minor, only 11.5 light-years away.'],
['Vega',18.62,38.78,25.3,'#cfe0ff','Blue-white star in Lyra. In about 12,000 years it will be our north pole star.'],
['Arcturus',14.26,19.18,36.7,'#ffb37a','Orange giant, brightest star of the northern sky.'],
['Capella',5.28,45.99,42.9,'#ffe6a8','A pair of yellow giants dancing around each other.'],
['Aldebaran',4.60,16.51,65.3,'#ff9d6b','The red eye of Taurus the Bull.'],
['Altair',19.85,8.87,16.7,'#eaf2ff','Fast-spinning star in Aquila; it bulges at its equator.'],
['Canopus',6.40,-52.70,310,'#fff0c8','Second-brightest star in the sky, a southern giant spacecraft use for navigation.'],
['Betelgeuse',5.92,7.41,550,'#ff8a5c','Red supergiant shoulder of Orion. One day it will explode as a supernova.'],
['Rigel',5.24,-8.20,860,'#bcd6ff','Blue supergiant foot of Orion, tens of thousands of times brighter than the Sun.'],
['Polaris',2.53,89.26,447,'#fff6da','The North Star — almost exactly above Earth’s north pole.']];
let uniMode='solar',uniYaw=-0.6,uniPitch=0.85,uniZoomVal=1,uniRAF=null,uniSimDays=0,uniSpeed=0,uniLastT=0;
let uniTrail=false,uniJourneyDays=0;
let uniSel=null,uniFocus=null,uniFocusT=0,uniFocusZoom=1,uniHits=[],uniPointers=new Map(),uniPinch=0,uniMoved=0,uniSyncTimer=null,uniLastSyncId=0,uniSyncSeen=new Set(),uniHighlight=null,uniGalaxy=null,uniBelt=null,uniHomeT=-1,uniGalaxyT0=Date.now(),uniJourney=0,uniHomeFrom=0;
function uniJulian(ms){return ms/86400000+2440587.5;}
function uniKepler(Mdeg,e){let M=((Mdeg+180)%360+360)%360-180;const eStar=57.29578*e;let E=M+eStar*Math.sin(M*Math.PI/180);
 for(let i=0;i<12;i++){const dM=M-(E-eStar*Math.sin(E*Math.PI/180));const dE=dM/(1-e*Math.cos(E*Math.PI/180));E+=dE;if(Math.abs(dE)<1e-7)break;}return E;}
function uniPlanetPos(p,ms){const T=(uniJulian(ms)-2451545.0)/36525;const el=p.el.map((v,i)=>v+p.rate[i]*T);
 const[a,e,I,L,peri,node]=el;const w=(peri-node)*Math.PI/180;const M=L-peri;const E=uniKepler(M,e)*Math.PI/180;
 const xp=a*(Math.cos(E)-e),yp=a*Math.sqrt(1-e*e)*Math.sin(E);
 const cw=Math.cos(w),sw=Math.sin(w),cO=Math.cos(node*Math.PI/180),sO=Math.sin(node*Math.PI/180),cI=Math.cos(I*Math.PI/180),sI=Math.sin(I*Math.PI/180);
 return{x:(cw*cO-sw*sO*cI)*xp+(-sw*cO-cw*sO*cI)*yp,y:(cw*sO+sw*cO*cI)*xp+(-sw*sO+cw*cO*cI)*yp,z:(sw*sI)*xp+(cw*sI)*yp,a:a,e:e,r:Math.hypot(xp,yp)};}
function uniScaleAU(r){return 26+Math.log10(1+r)*118;} // soft log: all 8 planets share screen
function uniProject(x,y,z,cx,cy,scale){const cyaw=Math.cos(uniYaw),syaw=Math.sin(uniYaw),cp=Math.cos(uniPitch),sp=Math.sin(uniPitch);
 const X=x*cyaw-y*syaw,Y=x*syaw+y*cyaw;const Y2=Y*cp-z*sp,Z=Y*sp+z*cp;const f=900/(900+Z*scale*0.35);
 return[sx(cx+X*scale*f),sy(cy+Y2*scale*f),Z,f];function sx(v){return v}function sy(v){return v}}
function uniBuildGalaxy(){if(uniGalaxy)return uniGalaxy;const rnd=skySeedRand(26000);const pts=[];
 const gauss=()=>(rnd()+rnd()+rnd()-1.5)/1.5;
 // Barred spiral (NASA Spitzer): two major arms Scutum-Centaurus + Perseus,
 // two minor arms Norma + Sagittarius, central bar, golden bulge, faint halo.
 // Colours are real stellar populations: blue young stars + pink HII nurseries
 // in the arms, gold/white older stars in bar+bulge, red giants sprinkled.
 const arms=[{a:0,w:1},{a:Math.PI,w:1},{a:Math.PI*0.52,w:.45},{a:Math.PI*1.52,w:.45}];
 for(let i=0;i<11500;i++){const pick=rnd();let arm=arms[0],acc=0;
  for(const A of arms){acc+=A.w/2.9;if(pick<=acc){arm=A;break;}}
  const t=Math.pow(rnd(),0.68);const R=5.5+t*45;
  const wind=2.85; // logarithmic spiral winding
  const ang=arm.a+t*wind+gauss()*(0.34-t*0.10);
  const spread=gauss()*(2.4+t*5.2);
  const x=Math.cos(ang)*R-Math.sin(ang)*spread;
  const y=Math.sin(ang)*R+Math.cos(ang)*spread;
  const z=gauss()*(1.15-t*0.75);
  const u=rnd();let c,a;
  if(u<.10){c='#ff9ecf';a=.5;}            // pink star nurseries (HII)
  else if(u<.34){c='#a9c8ff';a=.75;}      // young blue stars
  else if(u<.62){c='#ffffff';a=.8;}
  else if(u<.88){c='#ffe3b3';a=.75;}      // older gold
  else{c='#ffb37a';a=.8;}                 // red/orange giants
  pts.push({x,y,z,R,c,a:a*(0.35+rnd()*0.65),s:rnd()<.012?2.6:rnd()<.09?1.8:rnd()<.35?1.25:0.85});}
 // disc field: stars between the arms, density falling with radius
 for(let i=0;i<5200;i++){const R=4+Math.pow(rnd(),0.62)*47,a=rnd()*Math.PI*2;
  pts.push({x:Math.cos(a)*R,y:Math.sin(a)*R,z:gauss()*(1.5-R/60),R,
   c:rnd()<.45?'#fff3e0':rnd()<.75?'#dbe6ff':'#ffe0b8',a:.16+rnd()*.42,
   s:rnd()<.06?1.6:0.9});}
 // central bar (elongated, gold) — the Milky Way is a barred spiral
 for(let i=0;i<2600;i++){const bx=gauss()*11,by=gauss()*3.1;
  const ca=Math.cos(.62),sa=Math.sin(.62);
  pts.push({x:bx*ca-by*sa,y:bx*sa+by*ca,z:gauss()*2.1,R:Math.hypot(bx,by),
   c:rnd()<.7?'#ffe0ae':'#fff3da',a:.35+rnd()*.6,s:rnd()<.1?1.7:1.05});}
 // bulge: dense golden heart
 for(let i=0;i<2400;i++){const R=Math.pow(rnd(),1.9)*10.5,a=rnd()*Math.PI*2;
  pts.push({x:Math.cos(a)*R,y:Math.sin(a)*R,z:gauss()*3.4*(1-R/14),R,
   c:rnd()<.75?'#ffdf9e':'#fff6e0',a:.4+rnd()*.6,s:rnd()<.12?1.8:1.1});}
 // halo: sparse old stars + globular clusters around the disc
 for(let i=0;i<900;i++){const R=14+Math.pow(rnd(),1.4)*42,a=rnd()*Math.PI*2;
  pts.push({x:Math.cos(a)*R,y:Math.sin(a)*R,z:gauss()*13,R,
   c:rnd()<.5?'#dfe8ff':'#ffe9c4',a:.18+rnd()*.4,s:rnd()<.03?2.2:0.9});}
 // dark dust lanes hugging the inner edge of each major arm
 const dust=[];
 for(let i=0;i<1500;i++){const arm=arms[i%2];const t=Math.pow(rnd(),0.7);const R=7+t*40;
  const ang=arm.a+t*2.85-0.14+gauss()*0.07;
  dust.push({x:Math.cos(ang)*R,y:Math.sin(ang)*R,z:gauss()*0.7,R});}
 uniGalaxy={pts,dust};return uniGalaxy;}
function uniBuildBelt(){if(uniBelt)return uniBelt;const rnd=skySeedRand(3200);const pts=[];
 for(let i=0;i<900;i++){const a=rnd()*Math.PI*2,R=2.2+rnd()*1.0;pts.push({x:Math.cos(a)*R,y:Math.sin(a)*R,z:(rnd()-0.5)*0.08});}
 uniBelt=pts;return pts;}

// --- v155: REAL star depth (Gaia DR3 sample, lazy-loaded) ---
// Distances from Gaia DR3 parallaxes (distance ly = 3261.56 / parallax mas).
// SpecCLIP (Dec 2026, arXiv:2612.41001) sharpened distances for 1.37B Gaia
// stars, but its catalog needs NADC access, so this sample is Gaia DR3 and
// is labelled so. Directions are true (RA/Dec -> galactic J2000 rotation);
// radial depth is soft-log compressed so near and far share one screen —
// order and direction stay true, spacing is compressed (said in info).
let uniRealStars=null,uniRealLoading=false;
const UNI_GAL_ROT=[[-0.0548755604,-0.8734370902,-0.4838350155],[0.4941094279,-0.4448296300,0.7469822445],[-0.8676661490,-0.1980763734,0.4559837762]];
function uniEqToGal(raDeg,decDeg,distLy){
 const ra=raDeg*Math.PI/180,dec=decDeg*Math.PI/180;
 const x=Math.cos(dec)*Math.cos(ra),y=Math.cos(dec)*Math.sin(ra),z=Math.sin(dec);
 const R=UNI_GAL_ROT;
 return[(R[0][0]*x+R[0][1]*y+R[0][2]*z)*distLy,
        (R[1][0]*x+R[1][1]*y+R[1][2]*z)*distLy,
        (R[2][0]*x+R[2][1]*y+R[2][2]*z)*distLy];}
function uniStarDepthR(distLy){return 0.55*Math.log10(1+Math.max(0,distLy)/10);}
function uniStarColor(bpRp){
 if(bpRp==null||bpRp==='')return'#ffffff';
 const c=+bpRp;
 return c<0?'#a9c8ff':c<0.4?'#dbeaff':c<0.8?'#ffffff':c<1.2?'#ffe9b8':c<1.8?'#ffb37a':'#ff8a5c';}
function uniPrepareRealStars(list){
 const out=[];
 for(const a of list||[]){
  const name=a[0]||'',ra=+a[1],dec=+a[2],dist=+a[3],mag=+a[4],bp=a[5];
  if(!(dist>0)||!isFinite(ra)||!isFinite(dec))continue;
  const g=uniEqToGal(ra,dec,dist);
  const gl=Math.hypot(g[0],g[1],g[2])||1;
  const rr=uniStarDepthR(dist)/gl; // compressed radius, true direction
  out.push({name,ra,dec,dist,mag,bpRp:bp,src:a[6]||'g',gx:g[0]*rr,gy:g[1]*rr,gz:g[2]*rr,
   c:uniStarColor(bp),r:Math.min(3.4,Math.max(0.8,3.2-mag*0.35))});}
 out.sort((a,b)=>b.dist-a.dist); // far first, near drawn last (on top)
 return out;}
function uniLoadRealStars(){
 if(uniRealStars||uniRealLoading)return;uniRealLoading=true;
 fetch('/data/real-stars.json').then(r=>r.ok?r.json():null).then(d=>{
  uniRealLoading=false;
  if(d&&Array.isArray(d.stars))uniRealStars=uniPrepareRealStars(d.stars);
 }).catch(()=>{uniRealLoading=false;});}
function uniShowRealStar(h){
 const st=h.star;const nm=st.name||'Gaia star';
 const light=st.dist<10?st.dist.toFixed(2):st.dist<100?st.dist.toFixed(1):Math.round(st.dist).toLocaleString();
 uniInfo('<h3>✨ '+esc(nm)+' — a real star</h3>'
 +'<p>This star is <b>'+light+' light-years</b> from our Sun. '
 +'The light you see from it left <b>'+light+' years ago</b> — you are looking into its past.</p>'
 +'<div class="facts"><span>📏 '+light+' light-years</span><span>Brightness '+st.mag.toFixed(2)+'</span>'
 +'<span>Direction RA '+st.ra.toFixed(2)+'° · Dec '+st.dec.toFixed(2)+'°</span></div>'
 +'<p style="font-size:11px;color:#bda8dd">Distance measured by '+(st.src==='h'?'Hipparcos/Yale catalogues (HYG database)':'ESA Gaia DR3 parallax')+'. '
 +'Newer research: SpecCLIP (Dec 2026) sharpened distances for 1.37 billion Gaia stars — '
 +'this phone sample is Gaia DR3 + HYG, honestly labelled per star. Depth spacing on screen is compressed so near and far fit together; direction and order are true.</p>'
 +'<div class="uniactions"><button class="ghost" onclick="uniInfoHide()">← Back to the galaxy</button></div>',true);
 uniHighlight={name:nm,until:Date.now()+5000};}
function uniDrawRealStars(ctx,W,H,cx,cy,scale,sunX,sunY,home){
 if(!uniRealStars)return;
 const aIn=uniSmooth(0.30,0.52,home),aOut=1-uniSmooth(0.90,0.995,home);
 const alpha=aIn*aOut;if(alpha<0.02)return;
 const sunAng=4.44,sunR=26;
 const sunUx=Math.cos(sunAng)*sunR,sunUy=Math.sin(sunAng)*sunR;
 const Ix=-Math.cos(sunAng),Iy=-Math.sin(sunAng);   // toward galactic centre
 const Tx=-Math.sin(sunAng),Ty=Math.cos(sunAng);   // rotation direction
 const spread=0.55+home*1.15; // pinch spreads the neighbourhood: parallax
 ctx.save();ctx.globalCompositeOperation='lighter';
 let labels=0;
 for(const st of uniRealStars){
  const nearBoost=1+26/(26+st.dist); // near stars drift past faster
  const k=spread*nearBoost;
  const ux=sunUx+(st.gx*Ix+st.gy*Tx)*k;
  const uy=sunUy+(st.gx*Iy+st.gy*Ty)*k;
  const[sx,sy]=uniProject(ux,uy,st.gz*k,cx,cy,scale);
  if(sx<-12||sx>W+12||sy<-12||sy>H+12)continue;
  const bright=st.mag<2.6||st.name;
  ctx.globalAlpha=alpha*(bright?0.95:0.55);
  ctx.fillStyle=st.c;
  const r=st.r*(0.75+home*0.8);
  if(bright){ctx.beginPath();ctx.arc(sx,sy,r,0,7);ctx.fill();}
  else ctx.fillRect(sx-r/2,sy-r/2,r,r);
  if(alpha>0.35)uniHits.push({kind:'realstar',name:st.name||'Gaia star',x:sx,y:sy,star:st});
  if(st.name&&labels<9&&home>0.42&&home<0.92&&(st.dist<110||st.mag<1.6)){
   ctx.globalAlpha=alpha*0.95;uniLabel(ctx,sx,sy-15,st.name+' · '+(st.dist<10?st.dist.toFixed(2):Math.round(st.dist))+' ly',st.c);labels++;}
 }
 ctx.restore();ctx.globalAlpha=1;}
let uniInfoOpen=false;
function uniInfoSync(){const pg=$('universePage');if(pg)pg.classList.toggle('infohidden',!uniInfoOpen);
 const b=$('uniInfoBtn');if(b){b.classList.toggle('on',uniInfoOpen);b.setAttribute('aria-pressed',uniInfoOpen?'true':'false');}}
function uniInfoShow(){uniInfoOpen=true;uniInfoSync();}
function uniInfoHide(){uniInfoOpen=false;uniInfoSync();}
function uniInfoToggle(){uniInfoOpen=!uniInfoOpen;uniInfoSync();}
function uniInfo(html,show){const el=$('uniInfo');
 if(el)el.innerHTML='<button class="earthinfox" onclick="uniInfoHide()" aria-label="Hide information">✕</button>'+html;
 if(show)uniInfoShow();}
function uniCenterY(H){return H*(uniInfoOpen?0.42:0.53);}
function uniDefaultInfo(){if(uniMode==='solar')uniInfo('<h3>☀️ Solar System — today, real positions</h3><p>Drag to fly around. Pinch to zoom. <b>Tap the Sun, a planet or a star to fly close</b> — '+esc(otherWho())+' sees it shine too ✿</p><div class="facts"><span>📅 '+uniDateStr()+(uniSpeed?' · time flowing':' · today, paused')+'</span><span>Math: NASA/JPL Kepler elements</span><span>1 AU = 149.6M km</span></div>'+uniTimeHtml()+uniQuran('Al-Anbiya 21:33','And it is He who created the night and the day and the sun and the moon; all [heavenly bodies] in an orbit are swimming.','Every planet here truly swims in its own orbit — held by gravity, moving sideways forever, never falling in and never flying away. The positions above are computed with Kepler’s laws from NASA/JPL data.'));
 else if(uniMode==='galaxy')uniInfo('<h3>🌌 Milky Way — our galaxy</h3><p>About 100,000 light-years across, 100–400 billion stars. We live in the Orion arm, ~26,000 light-years from the centre, where Sagittarius A* — a black hole of ~4 million Suns — sleeps. Drag to turn the galaxy. <b>Pinch in, and keep pinching — you zoom through the galaxy, stars fade past you, and you arrive in our Solar System. Pinch out to return.</b></p><div class="facts"><span>☀️ = our Sun</span><span>Barred spiral</span><span>One galactic year ≈ 230M years</span><span>Sun speed 828,000 km/h</span><span>✨ Real star distances: Gaia DR3 + HYG sample — pinch in, tap a bright star</span></div>'+'<div class="uniactions"><button onclick="uniGoHome()">☀️ Or fly home slowly</button></div>'+uniQuran('Adh-Dhariyat 51:47','And the heaven We constructed with strength, and indeed, We are [its] expander.','Telescopes measure the universe expanding — distant galaxies move away, faster the farther they are (Hubble’s law, confirmed by the cosmic microwave background). Translators render the last word as expanding / making vast; either way the heaven is not small and not finished in our sight.'));
 else uniInfo('<h3>✨ Near Stars — real neighbours</h3><p>True directions and distances from the Sun. Tap a star to learn it — and to make it shine on '+esc(otherWho())+'’s phone.</p><div class="facts"><span>Nearest: Alpha Centauri 4.37 ly</span><span>Light-year = 9.46 trillion km</span></div>'+uniQuran('An-Nahl 16:16','And landmarks. And by the stars they are [also] guided.','For thousands of years travellers and sailors found their way by stars — Polaris marks north, and star angles give latitude. Spacecraft still navigate by star trackers today.'));}
function uniDateStr(){const d=new Date(Date.now()+uniSimDays*86400000);return d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});}
function uniTimeHtml(){const sp=[[0,'⏸ Now'],[1,'1 day/s'],[30,'30 days/s'],[365,'1 year/s']];
 return '<div class="unitime">'+sp.map(([v,l])=>'<button class="'+(uniSpeed===v?'on':'')+'" onclick="uniSetSpeed('+v+')">'+l+'</button>').join('')+'<button onclick="uniToday()">↺ Today</button></div>';}
function uniSetSpeed(v){uniSpeed=v;if(uniSel&&uniSel.kind==='planet')uniShowPlanet(uniSel.p);else uniDefaultInfo();}
function uniToday(){uniSimDays=0;uniSpeed=0;uniDefaultInfo();}
function uniShowPlanet(p){const ms=Date.now()+uniSimDays*86400000;const pos=uniPlanetPos(p,ms);
 uniInfo('<h3><span style="color:'+p.c+'">●</span> '+p.name+'</h3><p>'+p.fact+'</p><div class="facts"><span>☀️ '+pos.r.toFixed(3)+' AU now</span><span>⌀ '+p.d.toLocaleString()+' km</span><span>Year '+p.period.toLocaleString()+' days</span><span>Moons '+p.moons+'</span><span>'+p.temp+'</span></div>'+uniTimeHtml());}
function uniSunJourneyInfo(){uniInfo('<h3>☀️ The Sun is travelling — it never sits still</h3>'
 +'<p>Our Sun flies around the centre of the Milky Way at about <b>828,000 km/h</b> (230 km every second). One full circle — one <b>galactic year</b> — takes about <b>230 million years</b>. In its 4.6-billion-year life the Sun has made only about 20 such circles. The last time we were on this side of the galaxy, dinosaurs still walked the Earth.</p>'
 +'<p>Because the Sun moves, the planets do not draw flat circles in space. They chase the Sun and draw <b>helical trails — corkscrew paths</b>, like springs flying through the galaxy. No planet ever returns to the same place. Watch Earth’s blue spring behind the Sun.</p>'
 +'<div class="facts"><span>🚀 828,000 km/h around the galaxy</span><span>🌀 1 galactic year ≈ 230M years</span><span>📍 ~26,000 ly from centre</span><span>↕️ Sun also bobs up/down through the galaxy disc</span></div>'
 +uniTheory('Which way?','Around the galaxy we travel roughly toward the constellation Cygnus. Compared with our nearby stars, the Sun drifts toward the “solar apex”, near the bright star Vega in Lyra — that is the arrow in this view. The drawing compresses the spring: in truth the Sun moves ~48 AU in one Earth year, so the real helix is stretched far longer than this picture. Planet positions still come from the real NASA/JPL math.')
 +uniQuran('Ya-Sin 36:38','And the sun runs [on course] toward its stopping point. That is the determination of the Exalted in Might, the Knowing.','The Sun is truly running — 828,000 km/h around the Milky Way, carrying Earth and every planet with it in helical trails. Some translators say “appointed term/place” for its stopping point; the running itself is plain in the words.')
 +uniQuran('Ya-Sin 36:40','It is not allowable for the sun to reach the moon, nor does the night overtake the day, but each, in an orbit, is swimming.','Sun, Moon and planets each keep their own orbit and speed — that is why eclipses are rare and predictable to the second, years ahead.')
 +'<div class="uniactions"><button class="ghost" onclick="uniToggleTrail()">← Back to flat Solar System</button><button onclick="uniFlySun()">☀️ Sun close</button></div>',true);}
function uniToggleTrail(){uniTrail=!uniTrail;uniMode='solar';uniFocus=null;uniFocusT=0;uniJourneyDays=0;
 const b=$('uniTrailBtn');if(b)b.classList.toggle('on',uniTrail);
 ['Solar','Galaxy','Stars'].forEach(k=>{const x=$('uniMode'+k);if(x)x.classList.toggle('on',k==='Solar');});
 if(uniTrail)uniSunJourneyInfo();else{uniInfoHide();uniDefaultInfo();}}
function uniSyncChips(){['Solar','Galaxy','Stars'].forEach(k=>{const b=$('uniMode'+k);if(b)b.classList.toggle('on',k.toLowerCase()===uniMode);});}
function uniSmooth(a,b,x){const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);}
function uniSetMode(m){if(m==='galaxy')uniLoadRealStars();uniHomeT=-1;uniJourney=m==='galaxy'?0:m==='solar'?1:uniJourney;uniMode=m;if(m!=='solar'){uniTrail=false;const tb=$('uniTrailBtn');if(tb)tb.classList.remove('on');}uniSel=null;uniFocus=null;uniFocusT=0;uniInfoHide();uniReset(true);
 ['Solar','Galaxy','Stars'].forEach(k=>{const b=$('uniMode'+k);if(b)b.classList.toggle('on',k.toLowerCase()===m||(m==='solar'&&k==='Solar'));});
 uniDefaultInfo();}
function uniReset(keep){uniHomeT=-1;uniJourney=uniMode==='galaxy'?0:uniMode==='solar'?1:uniJourney;uniYaw=uniMode==='galaxy'?-0.4:-0.6;uniPitch=uniMode==='galaxy'?0.60:0.85;uniZoomVal=1;uniFocusZoom=1;if(!keep){uniFocus=null;uniFocusT=0;uniInfoHide();uniDefaultInfo();}}
function uniZoom(f){if(!(f>0)||f===1)return;uniHomeT=-1;
 if(uniFocus){uniFocusZoom=Math.min(3.2,Math.max(0.55,uniFocusZoom*f));return;}
 const step=Math.log(f)*0.30; // one continuous road: galaxy <-> Solar System
 if(uniMode==='galaxy'){
  if(f>1&&uniZoomVal<1){uniZoomVal=Math.min(1,uniZoomVal*f);return;}
  if(f<1&&uniJourney<=0){uniZoomVal=Math.max(0.45,uniZoomVal*f);return;}
  uniJourney=Math.min(1,Math.max(0,uniJourney+step));
  if(uniJourney>=1){uniMode='solar';uniZoomVal=1;uniSyncChips();uniInfoHide();uniDefaultInfo();}
  return;}
 if(uniMode==='solar'&&!uniTrail){
  if(f<1&&uniZoomVal<=1.001){uniMode='galaxy';uniLoadRealStars();uniZoomVal=1;uniJourney=Math.max(0,0.995+step);uniSyncChips();uniInfoHide();uniDefaultInfo();return;}
  uniZoomVal=Math.min(14,Math.max(1,uniZoomVal*f));return;}
 uniZoomVal=Math.min(14,Math.max(0.3,uniZoomVal*f));}
function openUniverse(){$('chatMenu').hidden=true;const pp=$('profilePanel');if(pp)pp.hidden=true;
 $('universePage').hidden=false;if(uniMode==='galaxy')uniLoadRealStars();uniSimDays=0;uniSpeed=0;uniFocus=null;uniFocusT=0;uniInfoHide();uniDefaultInfo();uniBind();uniLastT=performance.now();
 cancelAnimationFrame(uniRAF);uniRAF=requestAnimationFrame(uniFrame);
 gpsPillSync();clearInterval(uniSyncTimer);uniLoadSync(true);uniSyncTimer=setInterval(()=>{if(!$('universePage').hidden)uniLoadSync();},2500);if(typeof gpsMaybeResume==='function'){gpsEnsureTimers();gpsMaybeResume();gpsPoll();}}
function uniFlySaturn(){const p=UNI_PLANETS.find(x=>x.name==='Saturn');if(p){uniMode='solar';uniFlyTo({kind:'planet',name:'Saturn',p:p});}}
function closeUniverse(){if(typeof gpsHideNow==='function')angiSafe(gpsHideNow);if(typeof closeEarth==='function'&&!$('earthPage').hidden)closeEarth();$('universePage').hidden=true;if(typeof gpsPillSync==='function')gpsPillSync();cancelAnimationFrame(uniRAF);uniRAF=null;clearInterval(uniSyncTimer);uniSyncTimer=null;angiMaybeApplyUpdate();}
function uniBind(){const cv=$('uniCanvas');if(!cv||cv.__uniBound)return;cv.__uniBound=true;
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);uniPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});uniMoved=0;
  if(uniPointers.size===2){const a=[...uniPointers.values()];uniPinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}});
 cv.addEventListener('pointermove',e=>{if(!uniPointers.has(e.pointerId))return;const prev=uniPointers.get(e.pointerId);
  uniPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(uniPointers.size===2){const a=[...uniPointers.values()];const d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);
   if(uniPinch>0)uniZoom(d/uniPinch);uniPinch=d;uniMoved+=10;return;}
  const dx=e.clientX-prev.x,dy=e.clientY-prev.y;uniMoved+=Math.abs(dx)+Math.abs(dy);
  uniYaw+=dx*0.006;uniPitch=Math.min(1.5,Math.max(0.05,uniPitch+dy*0.005));});
 const up=e=>{const wasTap=uniPointers.size===1&&uniMoved<9;uniPointers.delete(e.pointerId);
  if(wasTap)uniTap(e.clientX,e.clientY);};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>uniPointers.delete(e.pointerId));
 cv.addEventListener('wheel',e=>{e.preventDefault();uniZoom(e.deltaY<0?1.12:0.89);},{passive:false});}
function uniTap(cx,cy){if(uniHomeT>=0)return;if(uniFocus){uniInfoHide();return;}
 let best=null,bd=1e9;for(const h of uniHits){const d=Math.hypot(h.x-cx,h.y-cy);if(d<bd){bd=d;best=h;}}
 // real stars are small: a close tap on one wins over the big home beacon
 let rs=null,rd=1e9;for(const h of uniHits){if(h.kind!=='realstar')continue;
  const d=Math.hypot(h.x-cx,h.y-cy);if(d<rd){rd=d;rs=h;}}
 if(rs&&rd<34){uniShowRealStar(rs);return;}
 if(!best||bd>58){uniInfoHide();return;}if(best.kind==='home'){uniGoHome();return;}uniFlyTo(best);}
function uniFlySun(){uniMode='solar';uniFlyTo({kind:'sun',name:'Sun',fact:'Our star.'});}
function uniFlyBlackHole(){uniMode='galaxy';uniLoadRealStars();uniFlyTo({kind:'blackhole',name:'Sagittarius A*',fact:'The black hole at the heart of the Milky Way.'});}
function uniGoHome(){if(uniMode!=='galaxy'){uniSetMode('galaxy');}
 uniFocus=null;uniInfoHide();uniHomeFrom=uniJourney;uniHomeT=0;uniSendSync('Milky Way');}
function uniFlyTo(best){uniSel=best;uniFocus=best;uniFocusT=0;uniFocusZoom=1;uniHighlight={name:best.name,until:Date.now()+5000};
 uniShowFocusInfo(best);uniSendSync(best.name);}
function uniUnfocus(){uniFocus=null;uniFocusT=0;uniFocusZoom=1;uniInfoHide();uniDefaultInfo();}
function uniTheory(title,body){return '<div class="theory"><b>🔭 Theory · '+title+'</b><p>'+body+'</p></div>';}
// Qur'an parallel hints (Zain's permission): verse beside the science, respectful,
// accurate translation (Saheeh International), never claiming more than the words say.
function uniQuran(ref,quote,note){return '<div class="theory"><b>📖 Qur’an · '+ref+'</b><p><i>“'+quote+'”</i></p><p>🔭 <b>Science beside it:</b> '+note+'</p><p style="font-size:11px;color:#bda8dd">Translation of the meaning: Saheeh International. Reflect, and Allah knows best. ✿</p></div>';}
function uniBackBtn(){return '<div class="uniactions"><button class="ghost" onclick="uniUnfocus()">← Fly back out</button><button onclick="uniZoom(1.35)">🔍 Closer</button><button class="ghost" onclick="uniZoom(.74)">Farther</button></div>';}
const UNI_STAR_DATA={'Alpha Centauri':['G2V + K1V + red dwarf','~5,790 K','1.1 R☉','Hydrogen fusion, like the Sun'],'Sirius':['A1V white star','9,940 K','1.71 R☉','25× brighter than the Sun'],'Procyon':['F5IV-V','6,530 K','2.05 R☉','Beginning to swell toward giant'],'Vega':['A0V blue-white','9,600 K','2.36 R☉','Spins in ~12.5 hours; poles hotter than equator'],'Arcturus':['K1.5III orange giant','4,286 K','25 R☉','An old star, ~7 billion years'],'Capella':['Two G giants','~5,700 K','~12 R☉ each','Two giants orbiting every 104 days'],'Aldebaran':['K5III orange giant','3,900 K','45 R☉','~44× wider than the Sun'],'Altair':['A7V','7,550 K','1.79 R☉','Spins so fast it is egg-shaped'],'Canopus':['F0 supergiant','7,350 K','71 R☉','~10,000× brighter than the Sun'],'Betelgeuse':['M1-M2 red supergiant','~3,600 K','~700–900 R☉','Would swallow Mars’ orbit; future supernova'],'Rigel':['B8 blue supergiant','12,100 K','~79 R☉','~120,000× brighter than the Sun'],'Polaris':['F7 supergiant Cepheid','6,015 K','~37 R☉','Pulses — brightness breathes every ~4 days']};
const UNI_PLANET_THEORY={Mercury:'Gravity 3.7 m/s². No real atmosphere, so day and night differ by ~600°C. Its huge iron core is ~85% of its radius.',Venus:'Gravity 8.9 m/s². Runaway greenhouse: CO₂ + sulphuric-acid clouds. Surface pressure ~92× Earth — like 900 m under our ocean.',Earth:'Gravity 9.8 m/s², escape velocity 11.2 km/s. Liquid water + oxygen + magnetic field shield make life possible.',Mars:'Gravity 3.7 m/s². Thin CO₂ air, ancient river beds, polar ice. Olympus Mons is ~2.5× Everest height.',Jupiter:'Gravity 24.8 m/s². Mostly hydrogen/helium; deep inside, hydrogen becomes metallic and makes a huge magnetic field.',Saturn:'Gravity 10.4 m/s². Average density lower than water. Rings span ~280,000 km yet are often only ~10 m thick.',Uranus:'Gravity 8.9 m/s². Methane gives the cyan colour. Tilted 98°, probably by an ancient giant collision.',Neptune:'Gravity 11.2 m/s². Internal heat drives supersonic winds; it radiates ~2.6× the heat it receives from the Sun.'};
function uniShowFocusInfo(best){
 if(best.kind==='sun'){uniInfo('<h3>☀️ The Sun — real star, close</h3><p>A G2V yellow dwarf, 4.6 billion years old. The boiling surface you see is the <b>photosphere</b> at 5,772 K; above it the corona reaches 1–3 million K — hotter farther out, still a deep mystery of solar physics.</p><div class="facts"><span>⌀ 1,391,400 km · 109 Earths wide</span><span>Mass 333,000 Earths</span><span>Core ~15.7M K</span><span>Light to Earth 8m 20s</span></div>'+'<p>And the Sun itself is running: around the Milky Way at <b>828,000 km/h</b>, one galactic year ≈ 230 million years. Tap <b>Sun’s journey</b> below to see the planets’ helical trails.</p>'
 +uniTheory('Fusion','In the core, 4 hydrogen nuclei fuse into helium (proton–proton chain). ~600 million tonnes of hydrogen fuse every second; the lost mass becomes light by E = mc². That energy takes ~170,000 years to fight outward, then 8 minutes to reach us.')+uniQuran('Yunus 10:5','It is He who made the sun a shining light and the moon a derived light and determined for it phases — that you may know the number of years and account [of time].','Two different words: the Sun is diya — a shining, burning light of its own (fusion). The Moon is nur — a softer light, reflected from the Sun. Exactly what physics measures: the Moon makes no light; it mirrors the Sun.')
 +'<div class="uniactions"><button onclick="uniUnfocus();if(!uniTrail)uniToggleTrail()">🌀 Sun’s journey — helical trails</button></div>'+uniBackBtn(),true);}
 else if(best.kind==='blackhole'||best.name==='Sagittarius A*'){uniInfo('<h3>🕳️ Sagittarius A* — our black hole</h3><p>4.297 million Suns of mass, ~27,000 light-years away. The black disc is the <b>shadow</b>; the bright ring is hot gas orbiting near light-speed, bent by gravity. First imaged by the Event Horizon Telescope in 2022.</p><div class="facts"><span>Event horizon ⌀ ~25M km</span><span>Schwarzschild radius ~12M km</span><span>Ring seen: 51.8 µas</span><span>Star S2 orbits in ~16 years</span></div>'+uniTheory('General relativity','Rs = 2GM/c². Inside the event horizon every path leads inward — not even light escapes. The side of the disk spinning toward us looks brighter (relativistic beaming); gravity bends the far side of the disk above and below the shadow, so we see it wrapped around.')
 +uniQuran('At-Takwir 81:15–16','So I swear by the retreating stars — those that run [their courses] and disappear.','Honest note: classical scholars explained these as stars/planets that appear, run their course and hide (by day or setting). Some people today think of black holes — things that run and vanish from sight. We do not claim the verse definitely means black holes; Allah knows best. What science knows: Sagittarius A* truly hides — no light escapes it, we see only the glowing gas around it.')
 +uniBackBtn(),true);}
 else if(best.kind==='planet'){const p=best.p;const ms=Date.now()+uniSimDays*86400000;const pos=uniPlanetPos(p,ms);
  const doors=p.name==='Earth'
   ?'<div class="uniactions"><button onclick="openEarth(\'globe\')">🌍 Open real Earth — zoom to streets</button><button class="ghost" onclick="openEarth(\'moon\')">🌙 Moon close</button></div>'
   :p.name==='Saturn'
   ?'<div class="uniactions"><button onclick="openEarth(\'globe\')">🌍 Real Earth</button><button class="ghost" onclick="openEarth(\'moon\')">🌙 Moon close</button></div>'
   :'';
  const extra=p.name==='Saturn'
   ?'<div class="theory"><b>🪐 Rings & moons</b><p>The rings are almost pure water ice — pieces from dust to house-size. The dark gap is the <b>Cassini Division</b>. Saturn has <b>293 known moons</b>. Titan has lakes of liquid methane. Enceladus sprays water from a hidden ocean. NASA’s Cassini ship studied Saturn from 2004 to 2017.</p></div>'
   :'';
  uniInfo('<h3><span style="color:'+p.c+'">●</span> '+p.name+' — close</h3><p>'+p.fact+'</p><div class="facts"><span>☀️ '+pos.r.toFixed(3)+' AU now</span><span>⌀ '+p.d.toLocaleString()+' km</span><span>Year '+p.period.toLocaleString()+' days</span><span>Moons '+p.moons+'</span><span>'+p.temp+'</span></div>'+doors+extra+uniTheory('Physics',UNI_PLANET_THEORY[p.name]||'')
   +(p.name==='Earth'?uniQuran('Al-Anbiya 21:30','…and made from water every living thing.','Life on Earth is built on water: your body is about 60% water, every cell works in water, and scientists searching for life on other worlds first search for liquid water.')
     :uniQuran('Al-Anbiya 21:33','…all [heavenly bodies] in an orbit are swimming.','This world too swims in its own orbit around the Sun — its year, seasons and distance above are measured by spacecraft and telescopes.'))
   +'<p style="font-size:11px;color:#bda8dd">Real picture map: Solar System Scope (CC BY 4.0), made from NASA photos. Facts: NASA Planetary Fact Sheet. Drag to turn it.</p>'+uniBackBtn(),true);}
 else if(best.kind==='star'){const d=UNI_STAR_DATA[best.name]||['Star','—','—','Hydrogen fusion'];
  uniInfo('<h3>✨ '+esc(best.name)+' — real star, close</h3><p>'+esc(best.fact)+'</p><div class="facts"><span>'+best.dist+' light-years away</span><span>Type '+d[0]+'</span><span>Surface '+d[1]+'</span><span>Size '+d[2]+'</span></div>'+(best.name==='Sirius'?uniQuran('An-Najm 53:49','And that it is He who is the Lord of Sirius.','Sirius (ash-Shi‘ra) is named in the Qur’an. It is the brightest star in our night sky, 8.6 light-years away, with a tiny white-dwarf companion — some ancient Arabs worshipped it, and the verse turns hearts from the star to its Lord.')
   :uniQuran('An-Nahl 16:16','And landmarks. And by the stars they are [also] guided.','Stars like this one guided travellers on land and sea for thousands of years, and still guide spacecraft.'))
 +uniTheory('Star physics',d[3]+'. Colour is temperature: blue = hottest, white, yellow, orange, red = coolest surface. Its light left '+Math.round(best.dist)+' years ago — you see its past.')+uniBackBtn(),true);}
 else{uniInfo('<h3>'+esc(best.name)+'</h3><p>'+esc(best.fact||'')+'</p>'+uniTheory('Scale','The Milky Way is a barred spiral ~100,000 light-years across. Nobody has photographed it from outside — this is a scientific reconstruction from star positions, gas maps and infrared surveys.')+uniBackBtn(),true);}
 const sc=$('uniScale');if(sc)sc.textContent='🔍 Close: '+best.name+' · pinch / drag to explore';}
async function uniSendSync(name){try{const d=await chatFetch('POST',{sender:chatWho,action:'skyShine',x:0.5,y:0.5,obj:name},null,8000);
  if(d&&d.id){uniSyncSeen.add(String(d.id));uniLastSyncId=Math.max(uniLastSyncId,parseInt(d.id)||0);}
  uniSyncToast('🌌 '+name+' is shining on '+otherWho()+'’s universe too');}catch(e){}}
function uniSyncToast(t){const el=$('uniSync');if(!el)return;el.textContent=t;el.classList.add('show');
 clearTimeout(el.__t);el.__t=setTimeout(()=>el.classList.remove('show'),3400);}
async function uniLoadSync(first){if($('universePage').hidden)return;
 try{const d=await chatFetch('GET',null,'sky=1&skyAfter='+uniLastSyncId,8000);
  (d.shines||[]).forEach(sh=>{const id=parseInt(sh.id)||0;uniLastSyncId=Math.max(uniLastSyncId,id);
   if(uniSyncSeen.has(String(sh.id)))return;uniSyncSeen.add(String(sh.id));
   const age=Date.now()-new Date(sh.created_at).getTime();
   if(sh.sender!==chatWho&&sh.obj&&age<180000&&!(first&&age>60000)){
    uniHighlight={name:sh.obj,until:Date.now()+5000};
    uniSyncToast('✨ '+sh.sender+' touched '+sh.obj+' ✿');}});}catch(e){}}
function uniFrame(now){if($('universePage').hidden)return;const dt=Math.min(0.05,(now-uniLastT)/1000);uniLastT=now;
 if(uniMode==='solar'&&uniSpeed)uniSimDays+=uniSpeed*dt;if(uniTrail&&!uniFocus)uniJourneyDays+=dt*45;if(uniFocus&&uniFocusT<1)uniFocusT=Math.min(1,uniFocusT+dt*0.9);
 if(uniHomeT>=0){uniHomeT+=dt/7.5;uniJourney=uniHomeFrom+(1-uniHomeFrom)*uniEase(Math.min(1,uniHomeT));if(uniHomeT>=1){uniHomeT=-1;uniSetMode('solar');uniSyncChips();
  uniInfo('<h3>☀️ Home — our Solar System</h3><p>You flew from the whole Milky Way, through the Orion arm, past our near stars, to this one small family: the Sun and its eight planets, in their <b>real positions today</b>. Tap a world to fly close.</p><div class="facts"><span>🌌 100,000 ly → 1 star</span><span>📍 Orion arm</span><span>🚀 Sun: 828,000 km/h</span></div>',true);}}
 uniDraw();uniRAF=requestAnimationFrame(uniFrame);}
function uniDraw(){const cv=$('uniCanvas');if(!cv)return;const dpr=Math.min(2,window.devicePixelRatio||1);
 const W=cv.clientWidth,H=cv.clientHeight;if(cv.width!==W*dpr){cv.width=W*dpr;cv.height=H*dpr;}
 const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 const bg=ctx.createRadialGradient(W*0.5,H*0.42,40,W*0.5,H*0.5,Math.max(W,H)*0.75);
 bg.addColorStop(0,'#0a1030');bg.addColorStop(0.55,'#05071a');bg.addColorStop(1,'#010208');
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 // distant background stars (seeded, same both phones)
 const rnd=skySeedRand(777);ctx.fillStyle='#ffffff';
 for(let i=0;i<220;i++){ctx.globalAlpha=0.25+rnd()*0.7;const s=rnd()<0.06?1.8:1;ctx.fillRect(rnd()*W,rnd()*H,s,s);}
 ctx.globalAlpha=1;uniHits=[];
 if(uniFocus)uniDrawFocus(ctx,W,H);
 else if(uniMode==='solar')uniDrawSolar(ctx,W,H);
 else if(uniMode==='galaxy')uniDrawGalaxy(ctx,W,H);
 else uniDrawStars(ctx,W,H);
 const sc=$('uniScale');if(sc&&!uniFocus)sc.textContent=uniMode==='solar'?(uniTrail?'🌀 Sun flying 828,000 km/h · planets draw springs · i = information':'☀️ Real positions today · tap a world · pinch out to Milky Way · i = information'):uniMode==='galaxy'?(uniJourney>0.03?'✨ Zooming through the universe… pinch in home · pinch out to galaxy':'🌌 Pinch in — zoom through the Milky Way to our Solar System · i = information'):'✨ Real stars · tap one · i = information';}
function uniGlow(ctx,x,y,r,color){const g=ctx.createRadialGradient(x,y,0,x,y,r*3.2);
 g.addColorStop(0,color);g.addColorStop(0.35,color+'55');g.addColorStop(1,'transparent');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3.2,0,7);ctx.fill();}
function uniLabel(ctx,x,y,text,color){ctx.font='700 12px system-ui';ctx.textAlign='center';
 ctx.fillStyle='rgba(0,0,10,.65)';const w=ctx.measureText(text).width+12;
 ctx.beginPath();ctx.roundRect(x-w/2,y-10,w,19,9);ctx.fill();ctx.fillStyle=color||'#fff';ctx.fillText(text,x,y+4);}
function uniRing(ctx,x,y,r){ctx.strokeStyle='rgba(255,215,106,.95)';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(x,y,r+7+Math.sin(Date.now()/240)*2,0,7);ctx.stroke();}
function uniDrawSolar(ctx,W,H,opts){opts=opts||{};const cx=opts.cx!=null?opts.cx:W/2,cy=opts.cy!=null?opts.cy:uniCenterY(H);const scale=(Math.min(W,H)/330)*(opts.scaleMul!=null?opts.scaleMul:uniZoomVal);ctx.save();if(opts.alpha!=null)ctx.globalAlpha*=opts.alpha;
 const ms=Date.now()+(uniSimDays+(uniTrail?uniJourneyDays:0))*86400000;
 // Sun's galactic journey: Sun flies +X, planets chase it in helices.
 // Real pitch is ~48 AU per Earth year; compressed here so springs are visible.
 const pitch=85,sunWX=uniTrail?pitch*0.42:0;
 const[sunSx,sunSy]=uniProject(sunWX,0,0,cx,cy,scale);
 if(!uniTrail){ // asteroid belt
 ctx.fillStyle='rgba(210,190,170,.55)';
 for(const b of uniBuildBelt()){const rr=uniScaleAU(Math.hypot(b.x,b.y))/Math.hypot(b.x,b.y);
  const[x,y]=uniProject(b.x*rr,b.y*rr,b.z*rr,cx,cy,scale);ctx.fillRect(x,y,1.2,1.2);}}
 // orbits + planets
 const drawn=[];
 for(const p of UNI_PLANETS){
  if(uniTrail){ // helical trail: past positions around the moving Sun
   const span=Math.min(p.period*1.7,1000),steps=110;let prev=null;
   for(let i=steps;i>=0;i--){const back=span*i/steps;
    const pp=uniPlanetPos(p,ms-back*86400000);const rr2=Math.hypot(pp.x,pp.y,pp.z)||1,k2=uniScaleAU(rr2)/rr2;
    const[sx2,sy2]=uniProject(sunWX-(back/365.25)*pitch+pp.x*k2,pp.y*k2,pp.z*k2,cx,cy,scale);
    if(prev){ctx.strokeStyle=p.c;ctx.globalAlpha=0.06+0.5*(1-i/steps);ctx.lineWidth=p.name==='Earth'?2.2:1.4;
     ctx.beginPath();ctx.moveTo(prev[0],prev[1]);ctx.lineTo(sx2,sy2);ctx.stroke();}
    prev=[sx2,sy2];}
   ctx.globalAlpha=1;
  }else{ctx.strokeStyle='rgba(170,180,255,.28)';ctx.lineWidth=1;ctx.beginPath();
  for(let i=0;i<=140;i++){const E=i/140*Math.PI*2;const fake={...p};
   // orbit path: same elements, sweep eccentric anomaly
   const T=(uniJulian(ms)-2451545.0)/36525;const el=p.el.map((v,j)=>v+p.rate[j]*T);
   const[a,e,I,L,peri,node]=el;const w=(peri-node)*Math.PI/180;
   const xp=a*(Math.cos(E)-e),yp=a*Math.sqrt(1-e*e)*Math.sin(E);
   const cw=Math.cos(w),sw=Math.sin(w),cO=Math.cos(node*Math.PI/180),sO=Math.sin(node*Math.PI/180),cI=Math.cos(I*Math.PI/180),sI=Math.sin(I*Math.PI/180);
   let X=(cw*cO-sw*sO*cI)*xp+(-sw*cO-cw*sO*cI)*yp,Y=(cw*sO+sw*cO*cI)*xp+(-sw*sO+cw*cO*cI)*yp,Z=(sw*sI)*xp+(cw*sI)*yp;
   const rr=Math.hypot(X,Y,Z)||1,k=uniScaleAU(rr)/rr;const[sx,sy]=uniProject(X*k,Y*k,Z*k,cx,cy,scale);
   i?ctx.lineTo(sx,sy):ctx.moveTo(sx,sy);}
  ctx.stroke();}
  const pos=uniPlanetPos(p,ms);const rr=Math.hypot(pos.x,pos.y,pos.z)||1,k=uniScaleAU(rr)/rr;
  const[sx,sy,depth]=uniProject(sunWX+pos.x*k,pos.y*k,pos.z*k,cx,cy,scale);
  const rad=Math.max(2.2,Math.sqrt(p.d)/26)*Math.min(1.6,opts.scaleMul!=null?Math.max(0.25,opts.scaleMul):uniZoomVal);
  drawn.push({p,sx,sy,depth,rad});}
 drawn.sort((a,b)=>b.depth-a.depth);
 // Sun
 uniGlow(ctx,sunSx,sunSy,17*scale,'#ffd76a');ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.arc(sunSx,sunSy,11*scale,0,7);ctx.fill();
 uniLabel(ctx,sunSx,sunSy-24*scale,'☀️ Sun','#ffe9a8');
 if(uniTrail){const[ax,ay]=uniProject(sunWX+pitch*0.95,0,0,cx,cy,scale);
  ctx.strokeStyle='rgba(255,215,106,.9)';ctx.lineWidth=2.4;ctx.setLineDash([7,6]);
  ctx.beginPath();ctx.moveTo(sunSx,sunSy);ctx.lineTo(ax,ay);ctx.stroke();ctx.setLineDash([]);
  const ang=Math.atan2(ay-sunSy,ax-sunSx);ctx.fillStyle='#ffd76a';ctx.beginPath();
  ctx.moveTo(ax,ay);ctx.lineTo(ax-Math.cos(ang-0.42)*13,ay-Math.sin(ang-0.42)*13);
  ctx.lineTo(ax-Math.cos(ang+0.42)*13,ay-Math.sin(ang+0.42)*13);ctx.closePath();ctx.fill();
  uniLabel(ctx,ax,ay-18,'✨ toward Vega · 828,000 km/h','#ffe9a8');}
 uniHits.push({kind:'sun',name:'Sun',x:sunSx,y:sunSy,fact:'Our star. 99.86% of all mass in the solar system. Light takes 8 minutes 20 seconds to reach Earth.'});
 for(const d of drawn){uniGlow(ctx,d.sx,d.sy,d.rad,d.p.c);
  const g=ctx.createRadialGradient(d.sx-d.rad*0.4,d.sy-d.rad*0.4,d.rad*0.1,d.sx,d.sy,d.rad);
  g.addColorStop(0,'#ffffff');g.addColorStop(0.35,d.p.c);g.addColorStop(1,'#141428');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(d.sx,d.sy,d.rad,0,7);ctx.fill();
  if(d.p.name==='Saturn'){ctx.strokeStyle='rgba(244,215,154,.9)';ctx.lineWidth=2.4;
   ctx.beginPath();ctx.ellipse(d.sx,d.sy,d.rad*2.15,d.rad*0.62,-0.32,0,7);ctx.stroke();
   ctx.strokeStyle='rgba(244,215,154,.45)';ctx.beginPath();ctx.ellipse(d.sx,d.sy,d.rad*2.6,d.rad*0.78,-0.32,0,7);ctx.stroke();}
  if(d.p.name==='Earth'){ctx.fillStyle='#cfe4ff';ctx.beginPath();ctx.arc(d.sx+d.rad*1.7,d.sy-d.rad*1.2,1.8,0,7);ctx.fill();}
  uniLabel(ctx,d.sx,d.sy-d.rad-13,d.p.name);
  if(uniHighlight&&uniHighlight.name===d.p.name&&Date.now()<uniHighlight.until)uniRing(ctx,d.sx,d.sy,d.rad);
  uniHits.push({kind:'planet',name:d.p.name,p:d.p,x:d.sx,y:d.sy});}
 const date=new Date(ms);ctx.font='700 12.5px system-ui';ctx.textAlign='center';ctx.fillStyle='rgba(230,220,255,.9)';
 if(!opts.quiet){ctx.fillText(uniTrail?'🌀 Sun’s journey · '+(uniJourneyDays/365.25).toFixed(1)+' years of flight shown':'📅 '+date.toISOString().slice(0,10)+(uniSpeed?' · time ×'+uniSpeed+' day/s':' · real time'),cx,118);}ctx.restore();}
function uniDrawGalaxy(ctx,W,H){
 const t=(Date.now()-uniGalaxyT0)/1000;
 // home journey: ease camera from whole galaxy into the Sun marker
 const home=uniJourney; // 0 whole galaxy -> 1 Solar System, driven by pinch
 const sunAng=4.44,sunR=26; // on a spiral arm (Orion spur side) // ~26,000 ly from centre, Orion arm
 const baseScale=(Math.min(W,H)/108)*uniZoomVal;
 const zoomMul=Math.exp(home*home*3.45); // log road: each pinch crosses similar scale
 const scale=baseScale*zoomMul;
 // centre drifts so the Sun marker ends exactly screen-centre at any scale
 const drift=uniSmooth(0.04,0.92,home);
 const[sunOffX,sunOffY]=uniProject(Math.cos(sunAng)*sunR,Math.sin(sunAng)*sunR,0,W/2,uniCenterY(H),scale);
 const cx=W/2-(sunOffX-W/2)*drift, cy=uniCenterY(H)-(sunOffY-uniCenterY(H))*drift;
 const galFade=1-uniSmooth(0.60,0.94,home)*0.94; // galaxy fades as we fall into home
 const G=uniBuildGalaxy();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // soft nebula glow: bulge heart + arm sheen (additive, very low alpha)
 const heart=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.min(W,H)*0.34*zoomMul);
 heart.addColorStop(0,'rgba(255,214,150,.34)');heart.addColorStop(.35,'rgba(255,190,120,.13)');
 heart.addColorStop(.7,'rgba(150,140,255,.05)');heart.addColorStop(1,'transparent');
 ctx.globalAlpha=galFade;ctx.fillStyle=heart;ctx.fillRect(0,0,W,H);
 const sheen=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.min(W,H)*0.62*zoomMul);
 sheen.addColorStop(0,'rgba(120,150,255,.07)');sheen.addColorStop(.75,'rgba(255,160,210,.035)');sheen.addColorStop(1,'transparent');
 ctx.fillStyle=sheen;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
 // stars: differential rotation — inner stars orbit faster (real galaxy physics,
 // time hugely sped up; one visible turn is not a real galactic year)
 for(const pt of G.pts){
  const om=0.020/(0.35+pt.R/26);const rot=om*t;
  const cr=Math.cos(rot),sr=Math.sin(rot);
  const x=pt.x*cr-pt.y*sr,y=pt.x*sr+pt.y*cr;
  const[sx,sy]=uniProject(x,y,pt.z,cx,cy,scale);
  if(sx<-8||sx>W+8||sy<-8||sy>H+8)continue;
  ctx.globalAlpha=pt.a*galFade;ctx.fillStyle=pt.c;
  const s=pt.s*Math.min(3.4,0.75+zoomMul*0.16);
  ctx.fillRect(sx-s/2,sy-s/2,s,s);}
 ctx.restore();ctx.globalAlpha=1;
 // dark dust lanes over the glow (silhouette, like real galaxy photos)
 ctx.save();
 for(const d of G.dust){const om=0.020/(0.35+d.R/26);const rot=om*t;
  const cr=Math.cos(rot),sr=Math.sin(rot);
  const[sx,sy]=uniProject(d.x*cr-d.y*sr,d.x*sr+d.y*cr,d.z,cx,cy,scale);
  if(sx<-10||sx>W+10||sy<-10||sy>H+10)continue;
  ctx.globalAlpha=0.07*galFade;ctx.fillStyle='#05030d';
  const s=Math.min(6,(1.4+zoomMul*0.35));
  ctx.beginPath();ctx.arc(sx,sy,s,0,7);ctx.fill();}
 ctx.restore();ctx.globalAlpha=1;
 // bright heart + Sagittarius A*
 if(home<0.55){uniGlow(ctx,cx,cy,15*baseScale,'#ffe2b0');
  ctx.fillStyle='#fff8e6';ctx.beginPath();ctx.arc(cx,cy,3.2,0,7);ctx.fill();
  uniLabel(ctx,cx,cy-24*baseScale-8,'Sagittarius A* 🕳️','#ffd9a8');
  uniHits.push({kind:'blackhole',name:'Sagittarius A*',x:cx,y:cy,fact:'The black hole at the heart of the Milky Way — about 4 million times the mass of the Sun. First imaged in 2022.'});}
 // OUR SUN — pulsing beacon, tap to fly home
 const[sunX,sunY]=uniProject(Math.cos(sunAng)*sunR,Math.sin(sunAng)*sunR,0,cx,cy,scale);
 const pulse=1+Math.sin(Date.now()/380)*0.22;
 ctx.save();ctx.globalAlpha*=1-uniSmooth(0.70,0.92,home);
 uniGlow(ctx,sunX,sunY,(10+home*16)*pulse,'#ffd76a');
 ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(sunX,sunY,3.6+home*5,0,7);ctx.fill();
 ctx.strokeStyle='rgba(255,215,106,.95)';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(sunX,sunY,(13+home*22)*pulse,0,7);ctx.stroke();
 ctx.strokeStyle='rgba(255,215,106,.35)';
 ctx.beginPath();ctx.arc(sunX,sunY,(21+home*34)*pulse,0,7);ctx.stroke();ctx.restore();
 if(home<0.72){uniLabel(ctx,sunX,sunY-30,home<0.05?'☀️ You are here — pinch in, zoom home':'☀️ Home — keep pinching in','#ffe9a8');
  uniHits.push({kind:'home',name:'Milky Way',x:sunX,y:sunY,fact:'Our home in the Orion arm.'});}
 if(uniHighlight&&Date.now()<uniHighlight.until&&uniHighlight.name==='Sagittarius A*')uniRing(ctx,cx,cy,16*baseScale);
 // stars streaming past as we fall inward (the fading-into-universe feel)
 if(home>0.10&&home<0.97){const srnd=skySeedRand(4242);ctx.save();ctx.globalCompositeOperation='lighter';
  const streakA=Math.sin(Math.min(1,(home-0.10)/0.87)*Math.PI);
  for(let i=0;i<170;i++){const a=srnd()*Math.PI*2;const rr0=Math.pow(srnd(),1.6);
   const rad=(0.06+rr0*0.95)*Math.max(W,H)*(0.35+home*1.15);
   const len=(6+srnd()*46)*home*home+2;
   const x1=sunX+Math.cos(a)*rad,y1=sunY+Math.sin(a)*rad*0.82;
   ctx.strokeStyle=srnd()<0.7?'rgba(255,244,214,':'rgba(190,214,255,';
   ctx.globalAlpha=streakA*(0.10+srnd()*0.5);ctx.lineWidth=srnd()<0.08?2:1;
   ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x1+Math.cos(a)*len,y1+Math.sin(a)*len*0.82);ctx.stroke();}
  ctx.restore();ctx.globalAlpha=1;}
 // REAL stars (Gaia DR3) at true direction/depth around the Sun
 uniDrawRealStars(ctx,W,H,cx,cy,scale,sunX,sunY,home);
 // Solar System itself fades in around the Sun marker — no jump, no link
 const solA=uniSmooth(0.74,0.985,home);
 if(solA>0.01){const hitsBefore=uniHits.length;
  uniDrawSolar(ctx,W,H,{cx:sunX,cy:sunY,alpha:solA,quiet:true,
   scaleMul:0.16+0.84*uniSmooth(0.74,1,home)});
  if(solA<0.95)uniHits.length=hitsBefore;}
 // journey stage captions — the zoom road home, scale honest at every step
 ctx.font='700 13px system-ui';ctx.textAlign='center';
 if(home>0.03){const st=home<0.30?'🌌 The Milky Way — 100,000 light-years, 100–400 billion stars'
   :home<0.58?'🌀 Orion arm — our quiet street of the galaxy, ~26,000 ly from the centre'
   :home<0.82?'✨ Near stars — Alpha Centauri is 4.37 light-years from us'
   :'☀️ One star, eight planets — home';
  ctx.fillStyle='rgba(5,5,20,.55)';const w=ctx.measureText(st).width+22;
  ctx.beginPath();ctx.roundRect(W/2-w/2,104,w,26,13);ctx.fill();
  ctx.fillStyle='#ffeec9';ctx.fillText(st,W/2,122);}
 else{ctx.fillStyle='rgba(230,220,255,.92)';
  ctx.fillText('🌌 Milky Way · ~100,000 light-years across',W/2,118);}}
function uniDrawStars(ctx,W,H){const cx=W/2,cy=uniCenterY(H);const scale=(Math.min(W,H)/2.6)*uniZoomVal;
 uniGlow(ctx,cx,cy,9,'#ffd76a');ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.arc(cx,cy,5,0,7);ctx.fill();
 uniLabel(ctx,cx,cy-19,'☀️ Sun','#ffe9a8');
 for(const[name,ra,dec,dist,color,fact]of UNI_STARS){
  const rar=ra*15*Math.PI/180,decr=dec*Math.PI/180;const R=Math.log10(1+dist)*0.62;
  const X=R*Math.cos(decr)*Math.cos(rar),Y=R*Math.cos(decr)*Math.sin(rar),Z=R*Math.sin(decr);
  const[sx,sy]=uniProject(X,Y,Z,cx,cy,scale*0.42);
  ctx.strokeStyle='rgba(160,180,255,.16)';ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(sx,sy);ctx.stroke();
  uniGlow(ctx,sx,sy,5,color);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(sx,sy,2.8,0,7);ctx.fill();
  uniLabel(ctx,sx,sy-15,name+' · '+dist+' ly',color);
  if(uniHighlight&&uniHighlight.name===name&&Date.now()<uniHighlight.until)uniRing(ctx,sx,sy,6);
  uniHits.push({kind:'star',name,x:sx,y:sy,dist,fact});}
 ctx.font='700 12.5px system-ui';ctx.textAlign='center';ctx.fillStyle='rgba(230,220,255,.9)';
 ctx.fillText('✨ Real directions + distances (log scale)',cx,118);}


// --- v85 Stage 2: fly-close renderers (Sun / stars / black hole / planets) ---
function uniEase(t){return 1-Math.pow(1-t,3);}
function uniGranules(ctx,cx,cy,R,seed,hot,cool,t){const rnd=skySeedRand(seed);ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.clip();
 const g=ctx.createRadialGradient(cx-R*.35,cy-R*.35,R*.05,cx,cy,R);g.addColorStop(0,hot);g.addColorStop(.72,cool);g.addColorStop(1,'rgba(60,10,0,.92)');
 ctx.fillStyle=g;ctx.fillRect(cx-R,cy-R,R*2,R*2);
 for(let i=0;i<520;i++){const a=rnd()*Math.PI*2,rr=Math.sqrt(rnd())*R*.985;const x=cx+Math.cos(a)*rr+Math.sin(t*.7+i)*2,y=cy+Math.sin(a)*rr+Math.cos(t*.6+i*1.3)*2;
  const s=(2.5+rnd()*8)*(R/190);ctx.globalAlpha=.10+rnd()*.30;ctx.fillStyle=rnd()<.62?'#fff7cf':'#ff7a1a';
  ctx.beginPath();ctx.ellipse(x,y,s*1.5,s,rnd()*3,0,7);ctx.fill();}
 ctx.globalAlpha=.5;for(let i=0;i<7;i++){const a=rnd()*Math.PI*2,rr=rnd()*R*.72;const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;
  ctx.fillStyle='rgba(70,20,0,.75)';ctx.beginPath();ctx.ellipse(x,y,(7+rnd()*15)*(R/190),(4+rnd()*8)*(R/190),a,0,7);ctx.fill();}
 ctx.globalAlpha=1;const limb=ctx.createRadialGradient(cx,cy,R*.62,cx,cy,R);limb.addColorStop(0,'rgba(0,0,0,0)');limb.addColorStop(1,'rgba(80,18,0,.48)');
 ctx.fillStyle=limb;ctx.fillRect(cx-R,cy-R,R*2,R*2);ctx.restore();}
function uniCorona(ctx,cx,cy,R,color,t){ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<90;i++){const a=i/90*Math.PI*2+Math.sin(t*.35+i)*.025;const len=R*(1.18+((i*37)%43)/43*.75+Math.sin(t*1.4+i*2.1)*.06);
  const gr=ctx.createLinearGradient(cx+Math.cos(a)*R*.92,cy+Math.sin(a)*R*.92,cx+Math.cos(a)*len,cy+Math.sin(a)*len);
  gr.addColorStop(0,color);gr.addColorStop(1,'transparent');ctx.strokeStyle=gr;ctx.globalAlpha=.16;ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*R*.92,cy+Math.sin(a)*R*.92);ctx.quadraticCurveTo(cx+Math.cos(a+.16)*R*1.12,cy+Math.sin(a+.16)*R*1.12,cx+Math.cos(a+.28)*len,cy+Math.sin(a+.28)*len);ctx.stroke();}
 // prominences: magnetic loops
 ctx.globalAlpha=.85;ctx.strokeStyle='rgba(255,110,60,.9)';ctx.lineWidth=Math.max(2,R*.018);ctx.shadowColor='#ff6a2a';ctx.shadowBlur=16;
 [[-.7,.55],[2.45,.42],[.9,.34]].forEach(([a,h],i)=>{const x1=cx+Math.cos(a)*R*.98,y1=cy+Math.sin(a)*R*.98,x2=cx+Math.cos(a+.42)*R*.98,y2=cy+Math.sin(a+.42)*R*.98;
  const mx=cx+Math.cos(a+.21)*R*(1+h+Math.sin(t*1.8+i)*.035),my=cy+Math.sin(a+.21)*R*(1+h+Math.sin(t*1.8+i)*.035);
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.quadraticCurveTo(mx,my,x2,y2);ctx.stroke();});
 ctx.restore();}
function uniDrawStarClose(ctx,W,H,name,color,seed){const t=Date.now()/1000;const cx=W/2,cy=uniCenterY(H);
 const R=Math.min(W,H)*.34*uniEase(uniFocusT)*uniFocusZoom;
 uniGlow(ctx,cx,cy,R*1.25,color);uniCorona(ctx,cx,cy,R,color,t);
 const cool=name==='Sun'?'#ff9a1f':color;uniGranules(ctx,cx,cy,R,seed,'#fffbe8',cool,t);
 // diffraction spikes for stars
 if(name!=='Sun'){ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=color;ctx.globalAlpha=.5;ctx.lineWidth=2;
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const gr=ctx.createLinearGradient(cx,cy,cx+dx*R*2.5,cy+dy*R*2.5);gr.addColorStop(0,'#fff');gr.addColorStop(1,'transparent');ctx.strokeStyle=gr;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+dx*R*2.5,cy+dy*R*2.5);ctx.stroke();});ctx.restore();}
 uniLabel(ctx,cx,cy-R-30,(name==='Sun'?'☀️ ':'✨ ')+name,'#ffe9a8');}
function uniDrawBlackHole(ctx,W,H){const t=Date.now()/1000;const cx=W/2,cy=uniCenterY(H);
 const R=Math.min(W,H)*.20*uniEase(uniFocusT)*uniFocusZoom; // shadow radius
 // faint jets
 ctx.save();ctx.globalCompositeOperation='lighter';
 [-1,1].forEach(dir=>{const gr=ctx.createLinearGradient(cx,cy,cx,cy+dir*H*.42);gr.addColorStop(0,'rgba(150,200,255,.34)');gr.addColorStop(1,'transparent');
  ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(cx-R*.16,cy);ctx.lineTo(cx+R*.16,cy);ctx.lineTo(cx+R*.65,cy+dir*H*.42);ctx.lineTo(cx-R*.65,cy+dir*H*.42);ctx.closePath();ctx.fill();});
 ctx.restore();
 // accretion disk particles: Keplerian omega ~ r^-1.5, Doppler beaming left bright
 const rnd=skySeedRand(4242);const parts=[];
 for(let i=0;i<1500;i++){const rr=R*(1.28+Math.pow(rnd(),1.7)*2.5);const a0=rnd()*Math.PI*2;
  const om=2.4*Math.pow(R*1.5/rr,1.5);const a=a0+t*om;
  const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr*.34;const behind=Math.sin(a)<0;
  const beam=.35+Math.max(0,-Math.cos(a))*1.25; // approaching side brighter
  parts.push({x,y,behind,beam,s:.7+rnd()*2.1,hot:rr<R*1.9});}
 const drawP=pt=>{ctx.globalAlpha=Math.min(1,.28*pt.beam);ctx.fillStyle=pt.hot?'#fff1cf':pt.beam>1?'#ffd76a':'#ff8a3d';
  ctx.beginPath();ctx.arc(pt.x,pt.y,pt.s,0,7);ctx.fill();};
 ctx.save();ctx.globalCompositeOperation='lighter';parts.filter(p=>p.behind).forEach(drawP);ctx.restore();
 // lensed far side of disk: arcs above + below shadow
 ctx.save();ctx.globalCompositeOperation='lighter';
 [[-1],[1]].forEach(([dir])=>{for(let k=0;k<26;k++){const rr=R*(1.22+k*.035);ctx.globalAlpha=.20-k*.006;
   ctx.strokeStyle=k<7?'#fff3d0':'#ff9a3d';ctx.lineWidth=2.2;ctx.beginPath();
   ctx.ellipse(cx,cy,rr,rr*.96,0,dir<0?Math.PI*1.08:Math.PI*.08,dir<0?Math.PI*1.92:Math.PI*.92);ctx.stroke();}});
 ctx.restore();
 // shadow + photon ring
 ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.fill();
 ctx.save();ctx.shadowColor='#ffd76a';ctx.shadowBlur=26;ctx.strokeStyle='rgba(255,226,160,.98)';ctx.lineWidth=Math.max(2,R*.045);
 ctx.beginPath();ctx.arc(cx,cy,R*1.06,0,7);ctx.stroke();ctx.strokeStyle='rgba(255,150,60,.55)';ctx.lineWidth=R*.11;
 ctx.beginPath();ctx.arc(cx,cy,R*1.14,0,7);ctx.stroke();ctx.restore();
 ctx.save();ctx.globalCompositeOperation='lighter';parts.filter(p=>!p.behind).forEach(drawP);ctx.restore();ctx.globalAlpha=1;
 uniLabel(ctx,cx,cy-R*2.15,'🕳️ Sagittarius A* · shadow + photon ring','#ffd9a8');
 ctx.font='700 11.5px system-ui';ctx.textAlign='center';ctx.fillStyle='rgba(255,220,180,.85)';
 ctx.fillText('◀ approaching gas: brighter (relativistic beaming)',cx,cy+R*1.85);}
function uniDrawSaturnRings(ctx,cx,cy,R,front){
 uniRingTexture();
 const tilt=-0.24,inner=1.24,outer=2.27,steps=64;
 ctx.save();ctx.translate(cx,cy);ctx.rotate(tilt);
 for(let i=0;i<steps;i++){
  const f=i/steps,rr=R*(inner+(outer-inner)*f);
  let col='rgba(226,204,160,.75)';
  if(ringColors&&ringColors.length){
   const c=ringColors[Math.min(ringColors.length-1,Math.floor(f*ringColors.length))];
   if(c[3]<0.03)continue;
   col='rgba('+c[0]+','+c[1]+','+c[2]+','+(c[3]*0.96)+')';
  }
  ctx.strokeStyle=col;
  ctx.lineWidth=R*(outer-inner)/steps+1.2;
  ctx.beginPath();
  // front half = lower half of ellipse (toward viewer), back = upper
  if(front)ctx.ellipse(0,0,rr,rr*0.30,0,0.06*Math.PI,0.94*Math.PI);
  else ctx.ellipse(0,0,rr,rr*0.30,0,1.06*Math.PI,1.94*Math.PI);
  ctx.stroke();
 }
 if(!front){
  // planet shadow falling on the rings behind
  ctx.save();ctx.globalAlpha=.42;ctx.fillStyle='#05030e';
  ctx.beginPath();ctx.ellipse(R*0.55,-R*0.16,R*1.05,R*0.30,0,Math.PI*1.02,Math.PI*1.98);
  ctx.lineTo(R*1.6,-R*0.16);ctx.closePath();ctx.fill();ctx.restore();
 }
 ctx.restore();
}
function uniDrawPlanetClose(ctx,W,H,p){const t=Date.now()/1000;const cx=W/2,cy=uniCenterY(H);
 const R=Math.min(W,H)*.32*uniEase(uniFocusT)*uniFocusZoom;
 uniGlow(ctx,cx,cy,R*1.05,p.c);
 const tex=uniTexture(p.name);
 const texReady=tex&&tex.complete&&tex.naturalWidth>0;
 const rotLon=((uniYaw*57.3+t*2.2)%360+360)%360-180;
 if(p.name==='Saturn')uniDrawSaturnRings(ctx,cx,cy,R,false);
 if(texReady){
  drawTexDisc(ctx,tex,cx,cy,R,rotLon,p.name==='Uranus'?18:6);
  if(p.name==='Saturn'){
   // ring shadow across the planet
   ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.clip();
   ctx.translate(cx,cy);ctx.rotate(-0.24);
   ctx.fillStyle='rgba(20,12,4,.34)';
   ctx.beginPath();ctx.ellipse(0,R*0.10,R*1.02,R*0.13,0,0,7);ctx.fill();
   ctx.fillStyle='rgba(20,12,4,.20)';
   ctx.beginPath();ctx.ellipse(0,R*0.24,R*1.02,R*0.09,0,0,7);ctx.fill();
   ctx.restore();
  }
 }else{
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.clip();
  const g=ctx.createRadialGradient(cx-R*.42,cy-R*.42,R*.08,cx,cy,R);g.addColorStop(0,'#ffffff');g.addColorStop(.38,p.c);g.addColorStop(1,'#0a0a20');
  ctx.fillStyle=g;ctx.fillRect(cx-R,cy-R,R*2,R*2);
  const rnd=skySeedRand(p.d);const rot=(uniYaw+t*.03)%(Math.PI*2);
  if(['Jupiter','Saturn','Uranus','Neptune'].includes(p.name)){
   for(let i=0;i<15;i++){const y=cy-R+(i+.5)/15*R*2;ctx.globalAlpha=.13+((i*29)%10)/55;
    ctx.fillStyle=i%2?'#ffffff':'#3a2415';ctx.beginPath();ctx.ellipse(cx+Math.sin(rot+i)*R*.12,y,R*1.05,R*.075,0,0,7);ctx.fill();}
   if(p.name==='Jupiter'){ctx.globalAlpha=.9;ctx.fillStyle='#d94f30';ctx.beginPath();ctx.ellipse(cx+R*.34,cy+R*.24,R*.24,R*.13,-.08,0,7);ctx.fill();
    ctx.fillStyle='#ff9a70';ctx.beginPath();ctx.ellipse(cx+R*.34,cy+R*.24,R*.15,R*.075,-.08,0,7);ctx.fill();}
  }else{for(let i=0;i<130;i++){const a=rnd()*Math.PI*2,rr=Math.sqrt(rnd())*R*.96;
    ctx.globalAlpha=.08+rnd()*.22;ctx.fillStyle=p.name==='Earth'?(rnd()<.45?'#3fae6a':'#ffffff'):rnd()<.5?'#000000':'#ffffff';
    ctx.beginPath();ctx.ellipse(cx+Math.cos(a+rot*.2)*rr,cy+Math.sin(a)*rr,(4+rnd()*22)*(R/180),(3+rnd()*12)*(R/180),rnd()*3,0,7);ctx.fill();}}
  const night=ctx.createLinearGradient(cx-R,cy,cx+R,cy);night.addColorStop(0,'rgba(0,0,20,0)');night.addColorStop(.72,'rgba(0,0,24,.18)');night.addColorStop(1,'rgba(0,0,18,.78)');
  ctx.globalAlpha=1;ctx.fillStyle=night;ctx.fillRect(cx-R,cy-R,R*2,R*2);ctx.restore();
 }
 ctx.save();ctx.strokeStyle=p.c;ctx.globalAlpha=.65;ctx.lineWidth=2;ctx.shadowColor=p.c;ctx.shadowBlur=18;
 ctx.beginPath();ctx.arc(cx,cy,R,Math.PI*.75,Math.PI*1.75);ctx.stroke();ctx.restore();
 if(p.name==='Saturn')uniDrawSaturnRings(ctx,cx,cy,R,true);
 if(p.name==='Earth'){const mx=cx+R*1.55,my=cy-R*1.05;uniGlow(ctx,mx,my,10,'#cfe4ff');
  const mt=uniTexCache['Moon']||(uniTexCache['Moon']=(()=>{const i=new Image();i.src='/assets/sirin-moon.jpg';return i;})());
  if(mt.complete&&mt.naturalWidth)drawTexDisc(ctx,mt,mx,my,R*.13,0,0);
  else{ctx.fillStyle='#e8eef8';ctx.beginPath();ctx.arc(mx,my,R*.11,0,7);ctx.fill();}
  uniLabel(ctx,mx,my-R*.13-14,'Moon — tap Earth button below','#cfe4ff');}
 uniLabel(ctx,cx,cy-R-30,'● '+p.name,p.c);}
function uniDrawFocus(ctx,W,H){const f=uniFocus;if(!f)return;
 if(f.kind==='sun')uniDrawStarClose(ctx,W,H,'Sun','#ffb03a',5772);
 else if(f.kind==='blackhole'||f.name==='Sagittarius A*')uniDrawBlackHole(ctx,W,H);
 else if(f.kind==='planet')uniDrawPlanetClose(ctx,W,H,f.p);
 else if(f.kind==='star'){const row=UNI_STARS.find(r=>r[0]===f.name);uniDrawStarClose(ctx,W,H,f.name,row?row[4]:'#ffe9b8',f.name.length*137);}
 else uniDrawGalaxy(ctx,W,H);
 const sc=$('uniScale');if(sc)sc.textContent='🔍 Close: '+f.name+' · drag to turn · pinch to zoom';}


// --- v87 Sirin Stage 3: Earth deep zoom + real Moon/Saturn + secret GPS ---
// Real pictures first, simple words, source + date on every claim.
// Earth globe: NASA GIBS Blue Marble (day) + NASA VIIRS City Lights 2012
// (night), blended by the real Sun position for this minute (terminator).
// Map: Esri World Imagery / boundaries / transportation, OpenStreetMap
// streets, Esri dark night map. Satellite photos are NOT live: they are
// usually a few years old. Moon: NASA LRO WAC mosaic tiles (Moon Trek).
// Planets: Solar System Scope textures (CC BY 4.0, made from NASA photos),
// kept in /assets so they load fast and only when a world is opened.
// GPS dots: secret between the two phones only. Off by default. Each phone
// must tap Share and allow GPS itself — nobody can turn it on hiddenly.
// Coordinates are encrypted on the phone (AES-GCM, key made from the shared
// secret code on that phone) — the server stores only locked text, the
// latest dot only, deleted on Stop and after 5 minutes of silence.
let earthMode='globe',earthLayer='sat',earthRAF=null,earthLastT=0;
let globeLat=26,globeLon=58,globeZoom=1,moonLat=0,moonLon=0,moonZoom=1;
let globeZoomT=1,moonZoomT=1,earthPinchVel=0,earthLastPinchT=0,earthTransAt=0,earthLastTapT=0; // v149 damped continuous zoom
let mapLat=30,mapLon=58,mapZoom=3.4,mapFly=null;
let earthPointers=new Map(),earthPinch=0,earthMoved=0,earthDownAt=0;
let earthPin=null,earthPlaceTz=null,liveIss=false,liveQuake=false;
let issData=null,quakeData=null,quakeMeta=null,wxAgeData=null,earthTimers=[];
const EARTH_ATTRIB={
 globe:'Day: NASA Blue Marble · Night lights: NASA Black Marble, newest daily (about 2 days old) · Sun line: real for this minute',
 mapSat:'Powered by Esri · Satellite: Esri, Maxar, Earthstar Geographics · Berlin close photo: Geoportal Berlin TrueDOP summer 2025 (20 cm) · Bavaria close photo: Bayerische Vermessungsverwaltung DOP20, CC BY 4.0 · Names/buildings: OpenFreeMap © OpenMapTiles, data © OpenStreetMap contributors · Photos are not live',
 mapStreets:'OpenFreeMap © OpenMapTiles · Data © OpenStreetMap contributors',
 mapNight:'OpenFreeMap © OpenMapTiles · Data © OpenStreetMap contributors',
 mapDaily:'Clouds now: GOES + Meteosat + Himawari weather satellites, new picture every 10–15 min (about 1 km, not streets) over NASA VIIRS yesterday (newest complete day) · Contains modified EUMETSAT Meteosat data 2026 · NASA/NOAA/JMA · Names: OpenFreeMap © OpenMapTiles, data © OpenStreetMap contributors',
 mapRecent:'Recent: Copernicus Sentinel-2 (ESA), 10 m, clearest picture from the last 30 days via Microsoft Planetary Computer · Names: OpenFreeMap © OpenMapTiles, data © OpenStreetMap contributors',
 moon:'Moon photo map: NASA Lunar Reconnaissance Orbiter (LRO) WAC mosaic · NASA Moon Trek'};
function earthClampLat(v){return Math.max(-85,Math.min(85,v));}
function earthNormLon(v){return ((v+540)%360)-180;}
function earthRad(d){return d*Math.PI/180;}
function earthDeg(r){return r*180/Math.PI;}
// Real Sun position: where the Sun is straight overhead right now.
function sunSubPoint(date){
 const d=date||new Date();
 const start=Date.UTC(d.getUTCFullYear(),0,0);
 const doy=Math.floor((Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-start)/86400000);
 const frac=(d.getUTCHours()*3600+d.getUTCMinutes()*60+d.getUTCSeconds())/86400;
 const gamma=2*Math.PI/365*(doy-1+frac);
 const decl=0.006918-0.399912*Math.cos(gamma)+0.070257*Math.sin(gamma)
  -0.006758*Math.cos(2*gamma)+0.000907*Math.sin(2*gamma)
  -0.002697*Math.cos(3*gamma)+0.00148*Math.sin(3*gamma);
 const eqtime=229.18*(0.000075+0.001868*Math.cos(gamma)-0.032077*Math.sin(gamma)
  -0.014615*Math.cos(2*gamma)-0.040849*Math.sin(2*gamma)); // minutes
 const utcMin=d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60;
 let lon=180-(utcMin+eqtime)/4; lon=earthNormLon(lon);
 return{lat:earthDeg(decl),lon:lon};
}
function moonPhase(date){
 const synodic=29.53058867;
 const known=Date.UTC(2000,0,6,18,14)/86400000;
 const age=((date||new Date()).getTime()/86400000-known)%synodic;
 const a=age<0?age+synodic:age;
 const illum=(1-Math.cos(2*Math.PI*a/synodic))/2;
 const names=[[1.8,'New Moon 🌑'],[5.5,'Young crescent 🌒'],[9.2,'Half Moon, growing 🌓'],
  [12.9,'Almost full, growing 🌔'],[16.6,'Full Moon 🌕'],[20.3,'Almost full, shrinking 🌖'],
  [24,'Half Moon, shrinking 🌗'],[27.7,'Old crescent 🌘'],[99,'New Moon 🌑']];
 return{age:a,illum:illum,name:names.find(n=>a<n[0])[1],angle:2*Math.PI*a/synodic};
}
function haversineKm(a,b,c,d){
 const R=6371,dLa=earthRad(c-a),dLo=earthRad(d-b);
 const h=Math.sin(dLa/2)**2+Math.cos(earthRad(a))*Math.cos(earthRad(c))*Math.sin(dLo/2)**2;
 return 2*R*Math.asin(Math.sqrt(h));
}
function fmtDist(km){if(km<1)return Math.round(km*1000)+' m';if(km<10)return km.toFixed(1)+' km';return Math.round(km).toLocaleString()+' km';}
function agoStr(ts){const s=Math.max(0,Math.round((Date.now()-ts)/1000));
 if(s<8)return'just now';if(s<60)return s+' seconds ago';
 const m=Math.round(s/60);if(m<90)return m+(m===1?' minute ago':' minutes ago');
 const h=Math.round(m/60);return h+(h===1?' hour ago':' hours ago');}
// v129 Sirin data age: judged from the timestamp INSIDE the data, never
// from a successful fetch. Stale/missing/contradicted = old, not live.
function dataAge(ts,freshMs,checkOk){
 const now=Date.now();
 if(!isFinite(ts)||!ts)return{stale:true,cls:'old',text:'time missing — not live'};
 const age=now-ts;
 if(age<-5*60000)return{stale:true,cls:'old',text:'time looks wrong — not live'};
 if(checkOk===false)return{stale:true,cls:'old',text:'sources disagree — not live · '+agoStr(ts)};
 if(age>freshMs)return{stale:true,cls:'old',text:'old · '+agoStr(ts)+' — not live'};
 return{stale:false,cls:'new',text:'new · '+agoStr(ts)};
}
function agePill(icon,name,ts,freshMs,checkOk){
 const a=dataAge(ts,freshMs,checkOk);
 return '<span class="agepill '+a.cls+'">'+icon+' '+name+': '+a.text+'</span>';
}
function earthAgeRefresh(){
 const el=$('earthAge');if(!el)return;
 const pills=[];
 if(liveIss)pills.push(agePill('🛰️','Space station',issData&&issData.ts,120000,issData&&issData.checkOk));
 if(liveQuake)pills.push(agePill('🌋','Earthquakes',quakeMeta&&quakeMeta.generated,15*60000,quakeMeta&&quakeMeta.checkOk));
 if(wxAgeData)pills.push(agePill('🌤️','Weather',wxAgeData.ts,90*60000,wxAgeData.checkOk));
 const html=pills.join('');if(el.__html!==html){el.__html=html;el.innerHTML=html;}el.hidden=!pills.length;
}
// Web Mercator (the map math every street map uses)
function mercX(lon,z){return (lon+180)/360*256*Math.pow(2,z);}
function mercY(lat,z){const s=Math.sin(earthRad(earthClampLat(lat)));
 return (0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*256*Math.pow(2,z);}
function mercLon(x,z){return x/(256*Math.pow(2,z))*360-180;}
function mercLat(y,z){const n=Math.PI-2*Math.PI*y/(256*Math.pow(2,z));
 return earthDeg(Math.atan(Math.sinh(n)));}

// ---------- texture stitching (NASA tiles -> one globe picture) ----------
function loadImg(src,cors){return new Promise((res,rej)=>{const i=new Image();
 if(cors)i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=rej;i.src=src;});}
async function loadImgRetry(src,cors){
 try{return await loadImg(src,cors);}
 catch(e){await new Promise(r=>setTimeout(r,700));return loadImg(src,cors);}}
// GIBS EPSG:4326 grid: zoom z, tile spans 360/2.5/2^(z-1) degrees at z>=1
async function stitchGibs(layer,time,z,ext){
 const span=z===0?180:144/Math.pow(2,z-1);
 const cols=Math.ceil(360/span),rows=Math.ceil(180/span);
 const W=z>=3?4096:2048,H=W/2,cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const ctx=cv.getContext('2d');ctx.fillStyle='#06121f';ctx.fillRect(0,0,W,H);
 // v149: a lower-zoom picture underneath first — if one sharp tile
 // fails, the place is softer, never a black staircase block or a
 // dark polar cap (Zain's screenshot: stepped terminator edge).
 if(z>1){try{const under=await stitchGibs(layer,time,z-1,ext);
  ctx.drawImage(under,0,0,W,H);}catch(e){}}
 const jobs=[];let got=0;
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const url='https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/'+layer+'/default/'+time+'/500m/'+z+'/'+r+'/'+c+'.'+(ext||'jpg');
  jobs.push(loadImgRetry(url,true).then(img=>{got++;
   ctx.drawImage(img,c*span/360*W,r*span/180*H,span/360*W+1,span/180*H+1);
  }).catch(()=>{}));}
 await Promise.all(jobs);
 if(got<cols*rows*0.6)throw new Error('tiles missing');
 // poles: stretch the nearest real row over the cap — no dark ellipse
 try{ctx.drawImage(cv,0,Math.round(H*0.03),W,2,0,0,W,Math.round(H*0.03));
  ctx.drawImage(cv,0,H-Math.round(H*0.03)-2,W,2,0,H-Math.round(H*0.03),W,Math.round(H*0.03));}catch(e){}
 return cv;
}
async function stitchMoon(z){
 const cols=Math.pow(2,z+1),rows=Math.pow(2,z);
 const W=2048,H=1024,cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const ctx=cv.getContext('2d');ctx.fillStyle='#111';ctx.fillRect(0,0,W,H);
 const jobs=[];let got=0;
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const url='https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0//default/default028mm/'+z+'/'+r+'/'+c+'.jpg';
  jobs.push(loadImgRetry(url,true).then(img=>{got++;
   ctx.drawImage(img,c*W/cols,r*H/rows,W/cols+1,H/rows+1);
  }).catch(()=>{}));}
 await Promise.all(jobs);
 if(got<cols*rows*0.6)throw new Error('tiles missing');
 return cv;
}
let earthTex={day:null,night:null,moon:null,loading:false,moonLoading:false,src:'NASA'};
async function earthLoadTextures(){
 if(earthTex.loading)return;earthTex.loading=true;
 // fast open: the small local real picture shows at once; the sharper
 // NASA stitch replaces it quietly behind — never a stuck loading screen
 if(!earthTex.day){
  try{earthTex.day=await loadImg('/assets/sirin-earth-day.jpg');
      earthTex.night=await loadImg('/assets/sirin-earth-night.jpg');
      earthTex.src='Solar System Scope (CC BY 4.0)';glUploadTextures();}catch(_){}
 }
 if(earthTex.src==='NASA GIBS'){earthTex.loading=false;return;}
 const z=(window.innerWidth>900&&!(typeof lowData!=='undefined'&&lowData))?3:2;
 try{
  const[day,night]=await Promise.all([
   stitchGibs('BlueMarble_NextGeneration','default',z),
   // newest night lights (v150): NOAA-21 daily Black Marble (picture
   // 2026-12-25 when checked 2026-12-27; SNPP stopped 2026-11-02),
   // SNPP then 2012 only as fallbacks — never blank
   stitchGibs('VIIRS_NOAA21_GapFilled_BRDF_Corrected_DayNightBand_Radiance','default',z,'png')
    .catch(()=>stitchGibs('VIIRS_SNPP_GapFilled_BRDF_Corrected_DayNightBand_Radiance','default',z,'png'))
    .catch(()=>stitchGibs('VIIRS_CityLights_2012','2012-01-01',z))]);
  earthTex.day=day;earthTex.night=night;earthTex.src='NASA GIBS';glUploadTextures();
 }catch(e){/* local picture already showing — honest, never blank */}
 earthTex.loading=false;earthLoading(false);
}
async function moonLoadTexture(){
 if(earthTex.moon||earthTex.moonLoading)return;earthTex.moonLoading=true;
 earthLoading(true,'Loading real NASA Moon pictures…');
 try{earthTex.moon=await stitchMoon((typeof lowData!=='undefined'&&lowData)?1:2);}
 catch(e){try{earthTex.moon=await loadImg('/assets/sirin-moon.jpg');}catch(_){}}
 earthTex.moonLoading=false;earthLoading(false);glUploadTextures();
}
function earthLoading(on,text,retry){const el=$('earthLoading');if(!el)return;
 el.hidden=!on;if(text)el.textContent=text;
 el.style.cursor=retry?'pointer':'';
 el.onclick=retry?()=>{el.onclick=null;earthLoading(false);mlRetry();}:null;}

// ---------- WebGL globe (Earth day/night + Moon phase) ----------
let gl=null,glProg=null,glTexDay=null,glTexNight=null,glTexMoon=null,glTexBlank=null,glBuf=null,glCount=0;
function glInit(){
 if(gl!==null)return !!gl;
 try{
  const cv=$('glCanvas');gl=cv.getContext('webgl',{alpha:true,antialias:true})||cv.getContext('experimental-webgl');
  if(!gl){gl=false;return false;}
  const vs='attribute vec3 p;attribute vec2 uv;varying vec2 vUv;varying vec3 vN;varying float vZ;'
   +'uniform mat3 rot;uniform vec2 scale;uniform vec2 off;'
   +'void main(){vec3 q=rot*p;vN=p;vUv=uv;vZ=q.z;'
   +'gl_Position=vec4(q.x*scale.x+off.x,q.y*scale.y+off.y,-q.z*0.5,1.0);}';
  const fs='precision mediump float;varying vec2 vUv;varying vec3 vN;varying float vZ;'
   +'uniform sampler2D dayT;uniform sampler2D nightT;uniform vec3 sunDir;uniform float moonMode;'
   +'void main(){vec3 day=texture2D(dayT,vUv).rgb;vec3 night=texture2D(nightT,vUv).rgb;'
   +'float s=dot(normalize(vN),normalize(sunDir));'
   +'float dayMix=smoothstep(-0.20,0.24,s);'
   +'vec3 col=mix(night*1.35+vec3(0.012,0.02,0.05),day,dayMix);'
   +'if(moonMode>0.5){col=mix(day*0.035+vec3(0.004,0.006,0.014),day,smoothstep(-0.06,0.10,s));}'
   +'float sunset=exp(-abs(s)*7.0)*(1.0-moonMode);'
   +'col+=vec3(0.55,0.22,0.05)*sunset*0.35;'
   +'float rim=pow(1.0-max(vZ,0.0),2.6);'
   +'col+=vec3(0.25,0.45,0.95)*rim*(0.25+0.75*dayMix)*(1.0-moonMode*0.85);'
   +'gl_FragColor=vec4(col,1.0);}';
  function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
  glProg=gl.createProgram();
  gl.attachShader(glProg,sh(gl.VERTEX_SHADER,vs));
  gl.attachShader(glProg,sh(gl.FRAGMENT_SHADER,fs));
  gl.linkProgram(glProg);gl.useProgram(glProg);
  // sphere geometry: position from lat/lon, uv = equirect
  const NLAT=56,NLON=84,pos=[],uvs=[],idx=[];
  for(let i=0;i<=NLAT;i++){const lat=90-i/NLAT*180;
   for(let j=0;j<=NLON;j++){const lon=-180+j/NLON*360;
    const la=earthRad(lat),lo=earthRad(lon);
    pos.push(Math.cos(la)*Math.sin(lo),Math.sin(la),Math.cos(la)*Math.cos(lo));
    uvs.push(j/NLON,i/NLAT);}}
  for(let i=0;i<NLAT;i++)for(let j=0;j<NLON;j++){
   const a=i*(NLON+1)+j,b=a+NLON+1;idx.push(a,b,a+1,b,b+1,a+1);}
  glCount=idx.length;
  function buf(data,type){const b=gl.createBuffer();gl.bindBuffer(type,b);
   gl.bufferData(type,data,gl.STATIC_DRAW);return b;}
  glBuf={p:buf(new Float32Array(pos),gl.ARRAY_BUFFER),
         uv:buf(new Float32Array(uvs),gl.ARRAY_BUFFER),
         idx:buf(new Uint16Array(idx),gl.ELEMENT_ARRAY_BUFFER)};
  const lp=gl.getAttribLocation(glProg,'p'),lu=gl.getAttribLocation(glProg,'uv');
  gl.bindBuffer(gl.ARRAY_BUFFER,glBuf.p);gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,glBuf.uv);gl.enableVertexAttribArray(lu);gl.vertexAttribPointer(lu,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,glBuf.idx);
  gl.enable(gl.DEPTH_TEST);
  return true;
 }catch(e){gl=false;return false;}
}
function glMakeTex(src){
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 if(src)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src);
 else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([10,30,60]));
 return t;
}
function glUploadTextures(){
 if(!glInit())return;
 if(earthTex.day)glTexDay=glMakeTex(earthTex.day);
 if(earthTex.night)glTexNight=glMakeTex(earthTex.night);
 if(earthTex.moon)glTexMoon=glMakeTex(earthTex.moon);
}
function rotMatrix(centerLat,centerLon){
 // Ry(-lon) then Rx(lat), column-major mat3
 const la=earthRad(centerLat),lo=earthRad(centerLon);
 const cl=Math.cos(la),sl=Math.sin(la),co=Math.cos(lo),so=Math.sin(lo);
 // Rx(la)*Ry(-lo): Ry(-lo)=[co,0,so; 0,1,0; -so,0,co] rows
 // result rows: [co,0,so] [sl*so,cl,-sl*co] [-cl*so,sl,cl*co]
 return new Float32Array([co,-sl*so,cl*so, 0,cl,sl, -so,-sl*co,cl*co]);
}
function projectGlobe(lat,lon,centerLat,centerLon,cx,cy,R){
 const la=earthRad(lat),lo=earthRad(lon);
 let x=Math.cos(la)*Math.sin(lo),y=Math.sin(la),z=Math.cos(la)*Math.cos(lo);
 const clo=Math.cos(earthRad(centerLon)),slo=Math.sin(earthRad(centerLon));
 let x1=x*clo-z*slo,z1=x*slo+z*clo,y1=y;
 const cla=Math.cos(earthRad(centerLat)),sla=Math.sin(earthRad(centerLat));
 let y2=y1*cla-z1*sla,z2=y1*sla+z1*cla;
 return{x:cx+x1*R,y:cy-y2*R,z:z2};
}
function drawGlobeGL(W,H){
 const cv=$('glCanvas');const dpr=Math.min(2,window.devicePixelRatio||1);
 if(cv.width!==Math.round(W*dpr)){cv.width=W*dpr;cv.height=H*dpr;}
 if(!glInit())return false;
 gl.viewport(0,0,cv.width,cv.height);
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const isMoon=earthMode==='moon';
 const cLat=isMoon?moonLat:globeLat,cLon=isMoon?moonLon:globeLon;
 const zoom=isMoon?moonZoom:globeZoom;
 const R=Math.min(W,H)*0.36*zoom,cx=W/2,cy=earthCenterY(H);
 const u=n=>gl.getUniformLocation(glProg,n);
 gl.uniformMatrix3fv(u('rot'),false,rotMatrix(cLat,cLon));
 gl.uniform2f(u('scale'),2*R/W,2*R/H);gl.uniform2f(u('off'),0,2*(0.5-cy/H));
 let sun;
 if(isMoon){const ph=moonPhase(new Date());
  // Sun direction in Moon-fixed coords from phase angle (near side = lon 0)
  const a=ph.angle;sun=[Math.sin(a),0.12,-Math.cos(a)];}
 else{const sp=sunSubPoint(new Date());const la=earthRad(sp.lat),lo=earthRad(sp.lon);
  sun=[Math.cos(la)*Math.sin(lo),Math.sin(la),Math.cos(la)*Math.cos(lo)];}
 gl.uniform3f(u('sunDir'),sun[0],sun[1],sun[2]);
 gl.uniform1f(u('moonMode'),isMoon?1:0);
 gl.activeTexture(gl.TEXTURE0);
 if(!glTexBlank)glTexBlank=glMakeTex(null);
 gl.bindTexture(gl.TEXTURE_2D,isMoon?(glTexMoon||glTexBlank):(glTexDay||glTexBlank));
 gl.uniform1i(u('dayT'),0);
 gl.activeTexture(gl.TEXTURE1);
 gl.bindTexture(gl.TEXTURE_2D,glTexNight||glTexBlank);
 gl.uniform1i(u('nightT'),1);
 gl.drawElements(gl.TRIANGLES,glCount,gl.UNSIGNED_SHORT,0);
 return{cx:cx,cy:cy,R:R};
}

// ---------- street map (real tiles, zoom to buildings) ----------
// v150: NASA VIIRS daily picture pinned to YESTERDAY (UTC). The
// "default/today" road rolls to the new day at midnight UTC before the
// satellite has flown over most places — checked 2026-12-27 03:00Z the
// Kabul tile was a blank placeholder while 2026-12-26 was a real
// picture. Yesterday is the newest COMPLETE day; the weather
// satellites on top are minutes old. Honest label: yesterday.
function viirsDateStr(){return new Date(Date.now()-86400000).toISOString().slice(0,10);}
function viirsTileUrl(){return 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/'
 +'VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/'+viirsDateStr()
 +'/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg';}
const TILE_LAYERS={
 sat:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],
 streets:['https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png'],
 night:['https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png'],
 daily:[viirsTileUrl()],
 recent:[viirsTileUrl()]};
const TILE_MAXZ={sat:18,streets:19,night:19,daily:9,recent:14}; // v148 caps = real data, overzoom stretches
function dailyDateStr(){const d=new Date(Date.now()-86400000);return d.toISOString().slice(0,10);}
const tileCache=new Map();
function tileImg(layer,li,z,x,y){
 const key=layer+li+'/'+z+'/'+x+'/'+y;
 let t=tileCache.get(key);
 if(t)return t;
 t={img:new Image(),ok:false};t.img.crossOrigin='anonymous';
 t.img.onload=()=>{t.ok=true;};t.img.onerror=()=>{t.ok=false;t.dead=true;};
 t.img.src=TILE_LAYERS[layer][li].replace('{z}',z).replace('{x}',x).replace('{y}',y);
 tileCache.set(key,t);
 if(tileCache.size>260){const first=tileCache.keys().next().value;tileCache.delete(first);}
 return t;
}
let earthUiHidden=false;
function mapCenterY(H){return earthUiHidden?H/2:(typeof earthInfoOpen!=='undefined'&&earthInfoOpen?H*0.46:H*0.53);}
function mapProject(lat,lon,W,H){
 const cx=mercX(mapLon,mapZoom),cy=mercY(mapLat,mapZoom);
 let dx=mercX(lon,mapZoom)-cx;
 const world=256*Math.pow(2,mapZoom);
 if(dx>world/2)dx-=world;if(dx<-world/2)dx+=world;
 return{x:W/2+dx,y:mapCenterY(H)+(mercY(lat,mapZoom)-cy)};
}
function mapUnproject(px,py,W,H){
 const cx=mercX(mapLon,mapZoom)+(px-W/2);
 const cy=mercY(mapLat,mapZoom)+(py-mapCenterY(H));
 return{lat:earthClampLat(mercLat(cy,mapZoom)),lon:earthNormLon(mercLon(cx,mapZoom))};
}
function earthToggleUi(force){
 earthUiHidden=(force!==undefined)?force:!earthUiHidden;
 const pg=$('earthPage');if(pg)pg.classList.toggle('uihidden',earthUiHidden);
 const b=$('earthUiBtn');if(b){b.textContent=earthUiHidden?'👁 Tools':'⛶';b.classList.toggle('toolspill',earthUiHidden);b.setAttribute('aria-label',earthUiHidden?'Show map tools':'Hide tools');}
}
let earthInfoOpen=false;
function earthInfoSync(){const pg=$('earthPage');if(pg)pg.classList.toggle('infohidden',!earthInfoOpen);
 const b=$('earthInfoBtn');if(b){b.classList.toggle('on',earthInfoOpen);b.setAttribute('aria-pressed',earthInfoOpen?'true':'false');}}
function earthInfoShow(){earthInfoOpen=true;earthInfoSync();}
function earthInfoHide(){earthInfoOpen=false;earthInfoSync();}
function earthInfoToggle(){earthInfoOpen=!earthInfoOpen;earthInfoSync();}
function earthCenterY(H){return H*(earthInfoOpen?0.44:0.53);}
let earthInfoKeepHidden=false;
function earthInfoSet(html,tall){if(!earthInfoKeepHidden)earthInfoShow();earthInfoKeepHidden=false;$('earthInfo').classList.toggle('tall',!!tall);$('earthInfo').innerHTML='<button class="earthinfox" onclick="earthInfoHide()" aria-label="Hide">✕</button>'+html;}
function drawMap(ctx,W,H){
 const iz=Math.max(2,Math.min(TILE_MAXZ[earthLayer],Math.round(mapZoom)));
 const scale=Math.pow(2,mapZoom-iz),ts=256*scale;
 const cx=mercX(mapLon,iz),cy=mercY(mapLat,iz);
 const x0=Math.floor((cx-W/2/scale)/256),x1=Math.floor((cx+W/2/scale)/256);
 const cyp=mapCenterY(H);
 const y0=Math.floor((cy-cyp/scale)/256),y1=Math.floor((cy+(H-cyp)/scale)/256);
 const n=Math.pow(2,iz);
 ctx.fillStyle=earthLayer==='night'?'#0b0e1a':'#0a1a2a';ctx.fillRect(0,0,W,H);
 for(let li=0;li<TILE_LAYERS[earthLayer].length;li++)
  for(let ty=y0;ty<=y1;ty++){if(ty<0||ty>=n)continue;
   for(let tx=x0;tx<=x1;tx++){
    const wx=((tx%n)+n)%n;
    const t=tileImg(earthLayer,li,iz,wx,ty);
    const px=W/2+(tx*256-cx)*scale,py=cyp+(ty*256-cy)*scale;
    if(t.ok){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
     ctx.drawImage(t.img,px,py,ts+1,ts+1);}
    else if(li===0){
     // parent tile while the sharp one loads — never a blank messy map
     let done=false;
     for(let pz=iz-1;pz>=2&&!done;pz--){
      const f=Math.pow(2,iz-pz),pt=tileImg(earthLayer,0,pz,Math.floor(wx/f),Math.floor(ty/f));
      if(pt.ok){const sx=(wx%f)/f*pt.img.naturalWidth,sy=(ty%f)/f*pt.img.naturalHeight;
       const sw=pt.img.naturalWidth/f,sh=pt.img.naturalHeight/f;
       ctx.drawImage(pt.img,sx,sy,sw,sh,px,py,ts+1,ts+1);done=true;}}
     if(!done){ctx.fillStyle='rgba(255,255,255,.05)';ctx.fillRect(px,py,ts,ts);}}
   }}
}
function drawMarker(ctx,x,y,color,label,pulse){
 const t=Date.now()/1000;
 if(pulse){ctx.save();ctx.globalAlpha=.45;ctx.strokeStyle=color;ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(x,y,13+5*Math.sin(t*3.2),0,7);ctx.stroke();ctx.restore();}
 ctx.save();ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=8;
 ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fill();
 ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,4,0,7);ctx.fill();
 ctx.lineWidth=2.5;ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.stroke();ctx.restore();
 if(label)uniLabel(ctx,x,y-20,label,'#ffffff');
}
const MOON_SPOTS=[
 ['Ocean of Storms',18,-57],['Sea of Rains',32.8,-15.6],['Sea of Serenity',28,17.5],
 ['Sea of Tranquility',8.5,31.4],['Sea of Clouds',-21,-17],['Tycho crater',-43.3,-11.2],
 ['Kepler crater',8.1,-38],['Copernicus crater',9.6,-20]];
let earthHitMarks=[];
function earthDraw(){
 const cv=$('earthCanvas');if(!cv||$('earthPage').hidden)return;
 const dpr=Math.min(2,window.devicePixelRatio||1);
 const W=cv.clientWidth,H=cv.clientHeight;
 if(cv.width!==Math.round(W*dpr)){cv.width=W*dpr;cv.height=H*dpr;}
 const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.clearRect(0,0,W,H);
 earthHitMarks=[];
 if(earthMode==='map'&&mlReady){
  $('glCanvas').style.display='none';
  $('earthCanvas').style.display='none';
  mlSyncOverlays();
  return;
 }
 if(earthMode==='map'){
  $('glCanvas').style.display='none';
  $('earthCanvas').style.display='block';
  drawMap(ctx,W,H);earthScaleSync();
  const P=(lat,lon)=>mapProject(lat,lon,W,H);
  if(liveQuake&&quakeData)for(const q of quakeData){
   const p=P(q.lat,q.lon);if(p.x<-30||p.x>W+30||p.y<-30||p.y>H+30)continue;
   const r=4+q.mag*2.2;
   ctx.save();ctx.globalAlpha=.75;ctx.fillStyle=q.mag>=6?'#ff3b30':q.mag>=5?'#ff9500':'#ffd60a';
   ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.fill();
   ctx.globalAlpha=.9;ctx.strokeStyle='#fff';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();
   earthHitMarks.push({x:p.x,y:p.y,kind:'quake',q:q});}
  if(earthPin){const p=P(earthPin.lat,earthPin.lon);
   ctx.save();ctx.fillStyle='#ff5f8f';ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=8;
   ctx.beginPath();ctx.arc(p.x,p.y-14,10,0,7);ctx.fill();
   ctx.beginPath();ctx.moveTo(p.x-7,p.y-8);ctx.lineTo(p.x+7,p.y-8);ctx.lineTo(p.x,p.y+2);ctx.closePath();ctx.fill();
   ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(p.x,p.y-14,4,0,7);ctx.fill();ctx.restore();}
  if(liveIss&&issData){const p=P(issData.lat,issData.lon);
   drawMarker(ctx,p.x,p.y,'#38bdf8','🛰️ Space station',true);
   earthHitMarks.push({x:p.x,y:p.y,kind:'iss'});}
  // secret GPS dots (only here, only while this page is open)
  if(gpsOther&&gpsFresh(gpsOther)){const p=P(gpsOther.lat,gpsOther.lon);
   if(gpsOther.acc){const mpp=156543.03*Math.cos(earthRad(gpsOther.lat))/Math.pow(2,mapZoom);
    ctx.save();ctx.globalAlpha=.16;ctx.fillStyle='#ff5f8f';
    ctx.beginPath();ctx.arc(p.x,p.y,Math.min(220,gpsOther.acc/mpp),0,7);ctx.fill();ctx.restore();}
   drawMarker(ctx,p.x,p.y,'#ff5f8f','💗',true);
   earthHitMarks.push({x:p.x,y:p.y,kind:'other'});}
  if(gpsMe){const p=P(gpsMe.lat,gpsMe.lon);
   if(gpsMe.acc){const mpp=156543.03*Math.cos(earthRad(gpsMe.lat))/Math.pow(2,mapZoom);
    ctx.save();ctx.globalAlpha=.16;ctx.fillStyle='#4ade80';
    ctx.beginPath();ctx.arc(p.x,p.y,Math.min(220,gpsMe.acc/mpp),0,7);ctx.fill();ctx.restore();}
   drawMarker(ctx,p.x,p.y,'#22c55e','',gpsSharing);
   earthHitMarks.push({x:p.x,y:p.y,kind:'me'});}
 }else{
  $('earthCanvas').style.display='block';
  $('glCanvas').style.display='block';
  // star background
  const bg=ctx.createRadialGradient(W*.5,H*.42,40,W*.5,H*.5,Math.max(W,H)*.75);
  bg.addColorStop(0,'rgba(10,16,48,0)');bg.addColorStop(1,'rgba(1,2,8,.88)');
  const rnd=skySeedRand(777);ctx.fillStyle='#fff';
  for(let i=0;i<180;i++){ctx.globalAlpha=.2+rnd()*.7;ctx.fillRect(rnd()*W,rnd()*H,rnd()<.06?1.8:1,1);}
  ctx.globalAlpha=1;ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  const g=drawGlobeGL(W,H);
  if(g){
   // atmosphere glow ring
   ctx.save();ctx.strokeStyle=earthMode==='moon'?'rgba(200,210,255,.35)':'rgba(90,160,255,.55)';
   ctx.lineWidth=2;ctx.shadowColor=earthMode==='moon'?'#aab':'#4d9fff';ctx.shadowBlur=26;
   ctx.beginPath();ctx.arc(g.cx,g.cy,g.R,0,7);ctx.stroke();ctx.restore();
   if(earthMode==='globe'){
    if(liveIss&&issData){const p=projectGlobe(issData.lat,issData.lon,globeLat,globeLon,g.cx,g.cy,g.R*1.06);
     if(p.z>0.02){drawMarker(ctx,p.x,p.y,'#38bdf8','🛰️',true);earthHitMarks.push({x:p.x,y:p.y,kind:'iss'});}}
    if(gpsOther&&gpsFresh(gpsOther)){const p=projectGlobe(gpsOther.lat,gpsOther.lon,globeLat,globeLon,g.cx,g.cy,g.R);
     if(p.z>0.02){drawMarker(ctx,p.x,p.y,'#ff5f8f','💗',true);earthHitMarks.push({x:p.x,y:p.y,kind:'other'});}}
    if(gpsMe){const p=projectGlobe(gpsMe.lat,gpsMe.lon,globeLat,globeLon,g.cx,g.cy,g.R);
     if(p.z>0.02){drawMarker(ctx,p.x,p.y,'#22c55e','',gpsSharing);earthHitMarks.push({x:p.x,y:p.y,kind:'me'});}}
    if(earthPin){const p=projectGlobe(earthPin.lat,earthPin.lon,globeLat,globeLon,g.cx,g.cy,g.R);
     if(p.z>0.02)drawMarker(ctx,p.x,p.y,'#ffd76a',earthPin.name||'',false);}
   }else{
    ctx.font='700 11px system-ui';ctx.textAlign='center';
    for(const[name,la,lo]of MOON_SPOTS){if(name==='Copernicus crater'&&W<520)continue;
     const p=projectGlobe(la,lo,moonLat,moonLon,g.cx,g.cy,g.R);
     if(p.z<0.25)continue;
     ctx.fillStyle='rgba(255,215,106,.95)';ctx.beginPath();ctx.arc(p.x,p.y,2.6,0,7);ctx.fill();
     ctx.fillStyle='rgba(0,0,10,.55)';const w=ctx.measureText(name).width+10;
     ctx.beginPath();ctx.roundRect(p.x-w/2,p.y-24,w,16,8);ctx.fill();
     ctx.fillStyle='#ffe9a8';ctx.fillText(name,p.x,p.y-12.5);}
   }
  }else{
   // No WebGL: simple real-picture disc fallback
   const img=earthMode==='moon'?earthTex.moon:earthTex.day;
   const R=Math.min(W,H)*.36*(earthMode==='moon'?moonZoom:globeZoom);
   if(img)drawTexDisc(ctx,img,W/2,H*.44,R,earthMode==='moon'?moonLon:globeLon,earthMode==='moon'?moonLat:globeLat);
   else{ctx.fillStyle='#cbb8e8';ctx.font='700 15px system-ui';ctx.textAlign='center';
    ctx.fillText('Pictures are loading…',W/2,H*.44);}
  }
 }
}
function earthGlobeCrossfade(){
 const fade=Math.max(0,Math.min(1,(globeZoom-2.05)/0.85));
 const sm=$('sirinMap'),glc=$('glCanvas'),ec=$('earthCanvas');
 if(fade>0&&mlReady&&sm){if(!earthTransAt)earthTransAt=performance.now();
  sm.hidden=false;sm.style.opacity=String(fade);
  try{mlMap.jumpTo({center:[globeLon,globeLat],zoom:1.5+fade*1.4,pitch:0});}catch(e){}
  if(glc)glc.style.opacity=String(1-fade*0.92);
  if(ec)ec.style.opacity=String(1-fade*0.92);
 }else if(fade<=0){earthTransAt=0;
  if(sm&&earthMode==='globe')sm.hidden=true;
  if(glc)glc.style.opacity='';if(ec)ec.style.opacity='';}
}
let earthLastDraw=0,earthFrameTimer=null;
function earthFrame(now){
 if($('earthPage').hidden)return;
 if(earthMode==='map'&&mlReady){ // MapLibre draws itself; wake rarely
  earthFrameTimer=setTimeout(()=>requestAnimationFrame(earthFrame),400);return;}
 if(now-earthLastDraw<33&&!mapFly){earthRAF=requestAnimationFrame(earthFrame);return;}
 earthLastDraw=now;
 const dt=Math.min(.05,(now-earthLastT)/1000);earthLastT=now;
 // v149 continuous zoom: current scale eases toward the finger target
 // (damped, slow alive feel); globe crossfades into the map instead of
 // the old hard jump at 2.35x that left Zain stuck on one picture.
 if(earthMode==='globe'||earthMode==='moon'){
  const k=1-Math.exp(-dt*6.5);
  if(earthMode==='moon')moonZoom+=(moonZoomT-moonZoom)*k;
  else{globeZoom+=(globeZoomT-globeZoom)*k;
   earthGlobeCrossfade();
   if(globeZoom>=2.92&&globeZoomT>2.9){ // arrived: same road into streets
    mapLat=globeLat;mapLon=globeLon;mapZoom=3.9;globeZoom=2.2;globeZoomT=2.2;
    earthSetMode('map');if(mlReady)mlMap.jumpTo({center:[mapLon,mapLat],zoom:2.9,pitch:0});}
   if(earthTransAt&&now-earthTransAt>4500){earthTransAt=0; // watchdog: never wedged mid-fade
    ['glCanvas','earthCanvas','sirinMap'].forEach(id=>{const e=$(id);if(e)e.style.opacity='';});
    if(globeZoomT>2.9)globeZoomT=2.2;}}
 }
 if(mapFly){
  const t=Math.min(1,(now-mapFly.t0)/mapFly.dur),e=1-Math.pow(1-t,3);
  mapLat=mapFly.la0+(mapFly.la1-mapFly.la0)*e;
  let dLon=earthNormLon(mapFly.lo1-mapFly.lo0);
  mapLon=earthNormLon(mapFly.lo0+dLon*e);
  mapZoom=mapFly.z0+(mapFly.z1-mapFly.z0)*e;
  if(t>=1)mapFly=null;
 }
 earthDraw();
 earthRAF=requestAnimationFrame(earthFrame);
}
function earthFlyMap(lat,lon,zoom){
 const z=Math.max(2,Math.min(TILE_MAXZ[earthLayer],zoom));
 if(mlReady&&earthMode==='map'){
  mapFly=null;
  const pitch=z>=16?42:z>=14?32:z<10?0:mlMap.getPitch();
  if(pitch>8)mlAutoPitchDone=true;
  mlMap.flyTo({center:[lon,earthClampLat(lat)],zoom:z-1,pitch:pitch,
   duration:1500,curve:1.35,essential:true});
  return;
 }
 mapFly={la0:mapLat,lo0:mapLon,z0:mapZoom,la1:earthClampLat(lat),lo1:lon,
  z1:z,t0:performance.now(),dur:950};
}
function earthSetMode(m){
 earthMode=m;earthTransAt=0;
 ['glCanvas','earthCanvas','sirinMap'].forEach(id=>{const e=$(id);if(e)e.style.opacity='';});
 if(m==='globe')globeZoomT=globeZoom;if(m==='moon')moonZoomT=moonZoom;
 const pg=$('earthPage');if(pg)pg.classList.toggle('mapmode',m==='map');
 earthInfoHide();
 ['Globe','Map','Moon'].forEach(k=>{const b=$('echip'+k);
  if(b)b.classList.toggle('on',k.toLowerCase()===m);});
 $('earthLayers').hidden=m!=='map';
 const ep=$('earthPlaces');if(ep)ep.hidden=m!=='map';
 const es=$('earthScale');if(es)es.hidden=m!=='map';
 $('earthSearchRow').style.display=m==='moon'?'none':'flex';
 $('earthLive').style.display=m==='moon'?'none':'flex';
 $('earthTitle').textContent=m==='moon'?'Moon 🌙':m==='map'?'Earth map 🗺️':'Earth 🌍';
 $('earthSub').textContent=m==='moon'?'real NASA Moon pictures · today’s phase'
  :m==='map'?'zoom in — countries, seas, cities, streets, buildings'
  :'real NASA pictures · real night side · pinch to zoom in';
 $('earthAttrib').textContent=m==='moon'?EARTH_ATTRIB.moon
  :m==='map'?EARTH_ATTRIB[earthLayer==='sat'?'mapSat':earthLayer==='streets'?'mapStreets':earthLayer==='daily'?'mapDaily':earthLayer==='recent'?'mapRecent':'mapNight']
  :EARTH_ATTRIB.globe;
 if(m!=='map'){const sm=$('sirinMap');if(sm)sm.hidden=true;
  if(mlMap)mlMap.stop();mlSyncOverlays();}
 if(m==='moon'){moonLoadTexture();moonInfo();}
 else if(m==='map'){mapInfo();mlEnsure();earthScaleSync();}
 else{earthLoadTextures();earthInfoDefault();mlPreloadIdle();} // map engine loads in idle time, never blocking Earth
}
function earthSetLayer(l){
 earthLayer=l;
 if(l==='recent')pcRecentEnsure();
 document.querySelectorAll('#earthLayers button').forEach(b=>b.classList.toggle('on',b.dataset.layer===l));
 mapZoom=Math.min(mapZoom,TILE_MAXZ[l]);
 $('earthAttrib').textContent=EARTH_ATTRIB[l==='sat'?'mapSat':l==='streets'?'mapStreets':l==='daily'?'mapDaily':l==='recent'?'mapRecent':'mapNight'];
 mlApplyLayer();
 mapInfo();
}
function earthZoomBtn(f){
 if(earthMode==='map'&&mlReady){
  const z=mlMap.getZoom()+Math.log2(f);
  if(z<=1.35&&f<1){globeLat=mapLat;globeLon=mapLon;globeZoom=2.75;globeZoomT=1.85;earthSetMode('globe');return;}
  mlMap.easeTo({zoom:Math.max(1.15,Math.min(19.25,z)),duration:320});
 }
 else if(earthMode==='map'){mapFly=null;mapZoom=Math.max(2,Math.min(TILE_MAXZ[earthLayer],mapZoom+Math.log2(f)));
  if(mapZoom<=2.35&&f<1)earthSetMode('globe');}
 else if(earthMode==='moon')moonZoomT=Math.max(.55,Math.min(3,moonZoomT*f));
 else globeZoomT=Math.max(.5,Math.min(3.1,globeZoomT*f)); // frame eases + crossfades
}
function earthHome(){
 if(earthMode==='map'&&mlReady){mlMap.flyTo({center:[58,30],zoom:2.4,pitch:0,bearing:0,duration:1300,essential:true});}
 else if(earthMode==='map'){earthFlyMap(30,58,3.4);}
 else if(earthMode==='moon'){moonLat=0;moonLon=0;moonZoom=1;earthInfoHide();moonInfo();}
 else{globeLat=26;globeLon=58;globeZoom=1;globeZoomT=1;earthInfoHide();earthInfoDefault();}
}
function earthGoSaturn(){
 closeEarth();
 const p=UNI_PLANETS.find(x=>x.name==='Saturn');
 if(p)uniFlyTo({kind:'planet',name:'Saturn',p:p});
}
function openEarth(mode){
 cancelAnimationFrame(uniRAF);uniRAF=null; // Earth full-screen: universe loop must not burn battery behind it
 $('universePage').hidden=false;if(uniMode==='galaxy')uniLoadRealStars();
 $('earthPage').hidden=false;
 earthToggleUi(false);gpsPillRefresh();
 earthBind();
 earthSetMode(mode||'globe');
 earthLastT=performance.now();
 cancelAnimationFrame(earthRAF);earthRAF=requestAnimationFrame(earthFrame);
 earthTimers.forEach(clearInterval);earthTimers=[];
 earthTimers.push(setInterval(()=>{if(!$('earthPage').hidden)gpsPoll();},8000));
 earthTimers.push(setInterval(()=>{if(!$('earthPage').hidden&&liveIss)fetchIss();},10000));
 earthTimers.push(setInterval(()=>{if(!$('earthPage').hidden&&liveRain)fetchRain();},300000));
 earthTimers.push(setInterval(()=>{if(!$('earthPage').hidden)gpsRefreshPanel();},5000));
 earthTimers.push(setInterval(()=>{if(!$('earthPage').hidden)earthAgeRefresh();},1000));
 gpsPoll();gpsMaybeResume();
 uniSendSync(mode==='moon'?'Moon':'Earth');
}
function closeEarth(){
 $('earthPage').hidden=true;gpsPillSync();
 cancelAnimationFrame(earthRAF);earthRAF=null;clearTimeout(earthFrameTimer);
 earthTimers.forEach(clearInterval);earthTimers=[];
 $('earthResults').hidden=true;
 if(mlMap)mlMap.stop();
 mlSyncOverlays();
 // dots are secret: leaving Sirin hides them from the screen at once
}
function earthBind(){
 const cv=$('earthCanvas');if(!cv||cv.__earthBound)return;cv.__earthBound=true;
 cv.addEventListener('pointerdown',e=>{
  cv.setPointerCapture(e.pointerId);
  earthPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  earthMoved=0;earthDownAt=Date.now();mapFly=null;
  if(earthPointers.size===2){const a=[...earthPointers.values()];
   earthPinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}
 });
 cv.addEventListener('pointermove',e=>{
  if(!earthPointers.has(e.pointerId))return;
  const prev=earthPointers.get(e.pointerId);
  earthPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const W=cv.clientWidth,H=cv.clientHeight;
  if(earthPointers.size===2){
   const a=[...earthPointers.values()];
   const d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);
   if(earthPinch>0)earthPinchZoom(d/earthPinch,(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2,W,H);
   earthPinch=d;earthMoved+=10;return;}
  const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
  earthMoved+=Math.abs(dx)+Math.abs(dy);
  if(earthMode==='map'){
   const c=mapUnproject(W/2-dx,mapCenterY(H)-dy,W,H);mapLat=c.lat;mapLon=c.lon;
  }else if(earthMode==='moon'){
   moonLon=earthNormLon(moonLon-dx*.28/moonZoom);
   moonLat=Math.max(-55,Math.min(55,moonLat+dy*.22/moonZoom));
  }else{
   globeLon=earthNormLon(globeLon-dx*.30/globeZoom);
   globeLat=Math.max(-72,Math.min(72,globeLat+dy*.24/globeZoom));
  }
 });
 const up=e=>{
  const wasTap=earthPointers.size===1&&earthMoved<9&&Date.now()-earthDownAt<600;
  const wasPinch=earthPointers.size===2;
  earthPointers.delete(e.pointerId);
  if(wasPinch&&Math.abs(earthPinchVel)>0.25){ // gentle inertia, same road
   const boost=Math.max(.72,Math.min(1.45,Math.exp(earthPinchVel*0.22)));
   if(earthMode==='globe')globeZoomT=Math.max(.5,Math.min(3.1,globeZoomT*boost));
   else if(earthMode==='moon')moonZoomT=Math.max(.55,Math.min(3,moonZoomT*boost));
   earthPinchVel=0;}
  if(wasTap){
   const now=Date.now();
   if(now-earthLastTapT<360){earthLastTapT=0; // double-tap: one smooth step
    earthPinchZoom(1.7,e.clientX,e.clientY,cv.clientWidth,cv.clientHeight);}
   else{earthLastTapT=now;earthTap(e.clientX,e.clientY);}}
 };
 cv.addEventListener('pointerup',up);
 cv.addEventListener('pointercancel',e=>earthPointers.delete(e.pointerId));
 cv.addEventListener('wheel',e=>{e.preventDefault();
  earthPinchZoom(e.deltaY<0?1.09:.92,e.clientX,e.clientY,cv.clientWidth,cv.clientHeight);
 },{passive:false});
}
function earthGlobePoint(px,py,W,H){
 const R=Math.min(W,H)*.36*globeZoom,cx=W/2,cy=earthCenterY(H);
 const dx=(px-cx)/R,dy=(cy-py)/R;
 if(dx*dx+dy*dy>1)return{lat:globeLat,lon:globeLon};
 const rho=Math.hypot(dx,dy),cAng=Math.asin(Math.min(1,rho)),lat0=earthRad(globeLat);
 const lat=earthDeg(Math.asin(Math.cos(cAng)*Math.sin(lat0)+(rho?dy*Math.sin(cAng)*Math.cos(lat0)/rho:0)));
 const lon=globeLon+earthDeg(Math.atan2(dx*Math.sin(cAng),rho*Math.cos(lat0)*Math.cos(cAng)-dy*Math.sin(lat0)*Math.sin(cAng)));
 return{lat:earthClampLat(lat),lon:earthNormLon(lon)};
}
function earthFlyPlace(lat,lon,zoom){
 if(earthMode!=='map')earthSetMode('map');
 earthPin={lat:lat,lon:lon,name:''};earthInfoHide();
 earthFlyMap(lat,lon,zoom);
}
function earthScaleSync(){
 const el=$('earthScale');if(!el||earthMode!=='map')return;
 const z=mapZoom;
 const stage=z<4.5?'🌍 Planet — oceans & continents':z<7?'🗺️ Country — land, jungle, lakes':z<10?'🏙️ Region — cities appear':z<13?'🌆 City — roads & rivers':z<15.5?'🛣️ Streets — neighbourhoods':z<17.5?'🏢 Buildings — tap one for height':'🏠 Rooftops — closest real photos';
 const km=40075*Math.cos(earthRad(mapLat))/Math.pow(2,z-1);
 const wide=km>=100?Math.round(km).toLocaleString()+' km across':km>=1?km.toFixed(1)+' km across':Math.round(km*1000)+' m across';
 el.textContent=stage+' · about '+wide;
}
function earthPinchZoom(f,px,py,W,H){
 if(earthMode==='globe'&&globeZoomT>1.3)mlEnsure(); // wake map early, crossfade needs it
 const now=performance.now();
 if(earthLastPinchT&&now-earthLastPinchT<120&&f>0)
  earthPinchVel=0.7*earthPinchVel+0.3*(Math.log(f)/Math.max(1,now-earthLastPinchT)*1000);
 earthLastPinchT=now;
 const fd=Math.pow(f,0.82); // slower, heavier feel — zoom you can savour
 if(earthMode==='map'){
  const before=mapUnproject(px,py,W,H);
  mapZoom=Math.max(2,Math.min(TILE_MAXZ[earthLayer],mapZoom+Math.log2(fd)));
  const after=mapProject(before.lat,before.lon,W,H);
  const c=mapUnproject(W/2-(after.x-px),mapCenterY(H)-(after.y-py),W,H);
  mapLat=c.lat;mapLon=c.lon;
  if(mapZoom<=2.35&&f<1){globeLat=mapLat;globeLon=mapLon;globeZoom=2.7;globeZoomT=1.9;earthSetMode('globe');}
 }else if(earthMode==='moon'){
  moonZoomT=Math.max(.55,Math.min(3,moonZoomT*fd));
 }else{
  // focal point stays under the fingers: centre drifts toward the pinch
  const fp=earthGlobePoint(px,py,W,H);
  const pull=Math.max(-0.35,Math.min(0.35,(1-1/fd)*0.8));
  globeLat=Math.max(-72,Math.min(72,globeLat+(fp.lat-globeLat)*pull));
  globeLon=earthNormLon(globeLon+earthNormLon(fp.lon-globeLon)*pull);
  globeZoomT=Math.max(.5,Math.min(3.1,globeZoomT*fd));
 }
}
function earthTap(px,py){
 if(earthUiHidden){earthToggleUi(false);return;}
 const cv=$('earthCanvas'),W=cv.clientWidth,H=cv.clientHeight;
 let best=null,bd=1e9;
 for(const m of earthHitMarks){const d=Math.hypot(m.x-px,m.y-py);if(d<bd){bd=d;best=m;}}
 if(best&&bd<34){
  if(best.kind==='iss')issInfo();
  else if(best.kind==='quake')quakeInfo(best.q);
  else if(best.kind==='other')gpsOtherInfo();
  else if(best.kind==='me')gpsMeInfo();
  return;
 }
 if(earthInfoOpen){earthInfoHide();return;}
 if(earthMode==='moon'){return;}
 if(earthMode==='map'){
  const c=mapUnproject(px,py,W,H);
  earthPin={lat:c.lat,lon:c.lon,name:''};earthPlaceTz=null;
  placeInfo(c.lat,c.lon,null);
 }else if(earthMode==='globe'){
  const R=Math.min(W,H)*.36*globeZoom,cx=W/2,cy=earthCenterY(H);
  const dx=(px-cx)/R,dy=(cy-py)/R;
  if(dx*dx+dy*dy>1){earthInfoHide();return;}
  // unproject orthographic -> lat/lon
  const rho=Math.hypot(dx,dy),cAng=Math.asin(Math.min(1,rho));
  const lat0=earthRad(globeLat);
  const lat=earthDeg(Math.asin(Math.cos(cAng)*Math.sin(lat0)+(rho?dy*Math.sin(cAng)*Math.cos(lat0)/rho:0)));
  const lon=globeLon+earthDeg(Math.atan2(dx*Math.sin(cAng),
   rho*Math.cos(lat0)*Math.cos(cAng)-dy*Math.sin(lat0)*Math.sin(cAng)));
  earthPin={lat:lat,lon:earthNormLon(lon),name:''};earthPlaceTz=null;
  placeInfo(lat,earthNormLon(lon),null);
 }
}


// ---------- v89: Sirin live vector map (MapLibre GL + OpenFreeMap) ----------
// Million-dollar engine, free real data: MapLibre GL renders OpenFreeMap
// vector tiles (OpenMapTiles schema, OpenStreetMap data, refreshed weekly)
// on the GPU — sharp street/shop/POI names at every zoom, 3D buildings
// with real heights, smooth pinch/tilt/rotate. Satellite = Esri World
// Imagery under the same vector names. Night = same vector map recoloured
// dark. Live overlays: ISS (wheretheiss.at), earthquakes (USGS), rain
// radar (RainViewer). If the library or WebGL fails, the old canvas tile
// map above takes over — the map never dies.
let mlMap=null,mlReady=false,mlLoading=false,mlFailed=false,mlWatchdog=null,mlPreloadTimer=null,mlAutoPitchDone=false,mlTerrainOn=false;
let mlLibertyIds=[],mlOrigPaint={},liveRain=false,rainTime=null;
let mlMarkers={},mlOverlaySig='',issTrail=[],mlEnterAt=0,mlUserTilted=false;
const ML_LIB=[
 ['https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css',
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js'],
 ['https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css',
  'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js']];
function mlLoadOne(url,isCss){
 return new Promise((res,rej)=>{
  const el=document.createElement(isCss?'link':'script');
  const to=setTimeout(()=>rej(new Error('timeout '+url)),9000);
  if(isCss){el.rel='stylesheet';el.href=url;}
  else{el.src=url;el.async=true;}
  el.onload=()=>{clearTimeout(to);res();};
  el.onerror=()=>{clearTimeout(to);rej(new Error(url));};
  document.head.appendChild(el);
 });
}
function mlPreloadIdle(){
 clearTimeout(mlPreloadTimer);
 mlPreloadTimer=setTimeout(()=>{if(!$('earthPage').hidden)mlEnsure();},2800);
}
function mlRetry(){mlFailed=false;mlLoading=false;mlEnsure();}
async function mlLoadLib(){
 if(window.maplibregl)return;
 let lastErr=null;
 for(const pair of ML_LIB){
  try{await mlLoadOne(pair[0],true);await mlLoadOne(pair[1],false);
   if(window.maplibregl)return;}catch(e){lastErr=e;}
 }
 throw lastErr||new Error('map library');
}
async function mlBuildStyle(){
 const ctl=('AbortController' in window)?new AbortController():null;
 const to=ctl?setTimeout(()=>ctl.abort(),9000):null;
 const r=await fetch('https://tiles.openfreemap.org/styles/liberty',ctl?{signal:ctl.signal}:undefined);
 if(to)clearTimeout(to);
 if(!r.ok)throw new Error('style '+r.status);
 const style=await r.json();
 mlLibertyIds=style.layers.map(l=>l.id);
 mlOrigPaint={};
 for(const l of style.layers)mlOrigPaint[l.id]=JSON.parse(JSON.stringify(l.paint||{}));
 style.sources['sirin-sat']={type:'raster',tileSize:256,maxzoom:18, // v148: z19 Esri tiles are grey 'Map data not yet available' where no photo exists — cap+stretch, never grey
  tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}']};
 // Germany close photos: official 20 cm aerial pictures, open licence.
 // Berlin TrueDOP summer 2025 (dl-de/zero-2.0); Bavaria DOP20 (CC BY 4.0,
 // flown in parts each year). Only inside their bounds, only when close.
 const wms=(base,layer)=>base+'?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS='+layer
  +'&STYLES=&FORMAT=image/jpeg&TRANSPARENT=false&SRS=EPSG:3857&WIDTH=256&HEIGHT=256&BBOX={bbox-epsg-3857}';
 style.sources['sirin-dop-berlin']={type:'raster',tileSize:256,minzoom:13,maxzoom:19,
  bounds:[13.08,52.33,13.77,52.68],
  tiles:[wms('https://gdi.berlin.de/services/wms/truedop_2025_sommer','truedop_2025_sommer_rgb')]};
 style.sources['sirin-dop-bavaria']={type:'raster',tileSize:256,minzoom:13,maxzoom:19,
  bounds:[8.95,47.25,13.85,50.57],
  tiles:[wms('https://geoservices.bayern.de/od/wms/dop/v1/dop20','by_dop20c')]};
 style.sources['sirin-daily']={type:'raster',tileSize:256,maxzoom:9,
  tiles:[viirsTileUrl()],
  attribution:'NASA GIBS VIIRS NOAA-20, yesterday (newest complete day)'};
 // Clouds now (v147): five weather satellites watching Earth every
 // 10-15 min, ~1 km. GOES-East/West + Himawari via NASA GIBS (CORS *,
 // layer-time-actual header gives the real picture time), Meteosat
 // MTG + Indian Ocean via EUMETView WMS (CC BY 4.0, CORS *). Each only
 // inside the half of Earth it sees. Kabul/Tehran: Meteosat Indian Ocean.
 const gibs=(layer,level,ext)=>'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/'
  +layer+'/default/default/GoogleMapsCompatible_Level'+level+'/{z}/{y}/{x}.'+ext;
 // v197 repair (2026-12-31 hunt): EUMETView without TIME does NOT
 // serve the newest picture (proof: MTG true-colour Berlin at night
 // returned a daylight picture; IODC natural Kabul was transparent
 // while the explicit newest time showed dawn). Pin TIME explicitly:
 // newest complete slot, ~35 min behind now (MTG 10 min, IODC 15 min).
 const eumTime=(mins)=>{const step=mins*60000;
  return new Date(Math.floor((Date.now()-35*60000)/step)*step)
   .toISOString().slice(0,19)+'Z';};
 const eum=(layer,mins)=>'https://view.eumetsat.int/geoserver/wms?SERVICE=WMS&VERSION=1.1.1'
  +'&REQUEST=GetMap&LAYERS='+layer+'&STYLES=&FORMAT=image/png&TRANSPARENT=true'
  +'&TIME='+eumTime(mins)
  +'&SRS=EPSG:3857&WIDTH=256&HEIGHT=256&BBOX={bbox-epsg-3857}';
 style.sources['sirin-geo-goesw']={type:'raster',tileSize:256,maxzoom:7,
  bounds:[-180,-62,-104,62],tiles:[gibs('GOES-West_ABI_GeoColor',7,'jpg')]};
 style.sources['sirin-geo-goese']={type:'raster',tileSize:256,maxzoom:7,
  bounds:[-104,-62,-32,62],tiles:[gibs('GOES-East_ABI_GeoColor',7,'jpg')]};
 style.sources['sirin-geo-mtg']={type:'raster',tileSize:256,maxzoom:8,
  bounds:[-32,-62,24,68],tiles:[eum('mtg_fd:rgb_geocolour',10)]};
 // IODC natural colour is transparent at night (Kabul/Tehran before
 // sunrise = blank). rgb_eview (HRV day + blue IR night, same
 // satellite, verified 2026-12-31) sits UNDER it: day keeps natural
 // colours, night shows real clouds instead of nothing.
 style.sources['sirin-geo-iodc-night']={type:'raster',tileSize:256,maxzoom:8,
  bounds:[24,-62,94,68],tiles:[eum('msg_iodc:rgb_eview',15)]};
 style.sources['sirin-geo-iodc']={type:'raster',tileSize:256,maxzoom:8,
  bounds:[24,-62,94,68],tiles:[eum('msg_iodc:rgb_natural',15)]};
 style.sources['sirin-geo-hima']={type:'raster',tileSize:256,maxzoom:6,
  bounds:[94,-62,180,62],tiles:[gibs('Himawari_AHI_Band13_Clean_Infrared',6,'png')]};
 // Recent (v147): Copernicus Sentinel-2 10 m, clearest scene of the
 // last 30 days, mosaicked free by Microsoft Planetary Computer.
 // Tiles start as yesterday's VIIRS; pcRecentEnsure() swaps in the real
 // Sentinel mosaic after registering the search (keyless, CORS *).
 style.sources['sirin-recent']={type:'raster',tileSize:256,maxzoom:14, // Sentinel 10m ~z14 native; stretch beyond, never request empty tiles
  tiles:[viirsTileUrl()],
  attribution:'Copernicus Sentinel-2 (ESA) via Microsoft Planetary Computer'};
 style.sources['sirin-dem']={type:'raster-dem',tileSize:256,maxzoom:15,encoding:'terrarium',
  tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
  attribution:'Terrain: AWS Terrain Tiles'};
 style.sources['sirin-rain']={type:'raster',tileSize:256,maxzoom:12,
  tiles:['https://tilecache.rainviewer.com/v2/radar/0/256/{z}/{x}/{y}/2/1_1.png']};
 const empty={type:'FeatureCollection',features:[]};
 style.sources['sirin-quakes']={type:'geojson',data:empty};
 style.sources['sirin-acc']={type:'geojson',data:empty};
 style.sources['sirin-trail']={type:'geojson',data:empty};
 // satellite photo under the vector names; rain above roads, under names
 const satIdx=style.layers.findIndex(l=>l.id==='natural_earth');
 style.layers.splice(satIdx+1,0,{id:'sirin-sat-layer',type:'raster',
  source:'sirin-sat',layout:{visibility:'none'},
  paint:{'raster-fade-duration':0}});
 style.layers.splice(satIdx+2,0,
  {id:'sirin-dop-berlin-layer',type:'raster',source:'sirin-dop-berlin',minzoom:13.5,
   layout:{visibility:'none'},paint:{'raster-fade-duration':0}},
  {id:'sirin-dop-bavaria-layer',type:'raster',source:'sirin-dop-bavaria',minzoom:13.5,
   layout:{visibility:'none'},paint:{'raster-fade-duration':0}},
  {id:'sirin-daily-layer',type:'raster',source:'sirin-daily',
   layout:{visibility:'none'},paint:{'raster-fade-duration':0}},
  {id:'sirin-recent-layer',type:'raster',source:'sirin-recent',
   layout:{visibility:'none'},paint:{'raster-fade-duration':0}},
  {id:'sirin-geo-goesw-layer',type:'raster',source:'sirin-geo-goesw',
   layout:{visibility:'none'},paint:{'raster-fade-duration':0,'raster-opacity':0.92}},
  {id:'sirin-geo-goese-layer',type:'raster',source:'sirin-geo-goese',
   layout:{visibility:'none'},paint:{'raster-fade-duration':0,'raster-opacity':0.92}},
  {id:'sirin-geo-mtg-layer',type:'raster',source:'sirin-geo-mtg',
   layout:{visibility:'none'},paint:{'raster-fade-duration':0,'raster-opacity':0.92}},
  {id:'sirin-geo-iodc-night-layer',type:'raster',source:'sirin-geo-iodc-night',
   layout:{visibility:'none'},paint:{'raster-fade-duration':0,'raster-opacity':0.92}},
  {id:'sirin-geo-iodc-layer',type:'raster',source:'sirin-geo-iodc',
   layout:{visibility:'none'},paint:{'raster-fade-duration':0,'raster-opacity':0.92}},
  {id:'sirin-geo-hima-layer',type:'raster',source:'sirin-geo-hima',
   layout:{visibility:'none'},paint:{'raster-fade-duration':0,'raster-opacity':0.85}});
 style.layers.splice(satIdx+11,0,{id:'sirin-hillshade',type:'hillshade',source:'sirin-dem',maxzoom:13.5,
  paint:{'hillshade-shadow-color':'#06101f','hillshade-highlight-color':'#ffffff',
   'hillshade-accent-color':'#2c4a2c','hillshade-exaggeration':0.45}});
 const firstSymbol=style.layers.findIndex(l=>l.type==='symbol');
 style.layers.splice(firstSymbol,0,{id:'sirin-rain-layer',type:'raster',
  source:'sirin-rain',layout:{visibility:'none'},
  paint:{'raster-opacity':0.72,'raster-fade-duration':0}});
 // buildings: real heights, taller = deeper colour
 const b3=style.layers.find(l=>l.id==='building-3d');
 if(b3){b3.paint=b3.paint||{};
  b3.paint['fill-extrusion-color']=['interpolate',['linear'],
   ['coalesce',['get','render_height'],6],
   0,'#eadfce',40,'#dec9ac',120,'#c3a8c8',300,'#8f7fc0'];
  b3.paint['fill-extrusion-vertical-gradient']=true;
  b3.paint['fill-extrusion-opacity']=0.96;}
 style.layers.push(
  {id:'sirin-acc-layer',type:'fill',source:'sirin-acc',
   paint:{'fill-color':['get','color'],'fill-opacity':0.16}},
  {id:'sirin-trail-layer',type:'line',source:'sirin-trail',
   layout:{'line-cap':'round','line-join':'round'},
   paint:{'line-color':'#38bdf8','line-width':2.4,'line-opacity':0.75,
    'line-dasharray':[1.6,1.4]}},
  {id:'sirin-quake-layer',type:'circle',source:'sirin-quakes',
   paint:{'circle-radius':['interpolate',['linear'],['get','mag'],2.5,5,5,10,6,15,8,24],
    'circle-color':['step',['get','mag'],'#ffd60a',5,'#ff9500',6,'#ff3b30'],
    'circle-opacity':0.78,'circle-stroke-color':'#ffffff','circle-stroke-width':1.4}});
 return style;
}
async function mlEnsure(){
 const sm=$('sirinMap');
 if(mlReady){if(sm)sm.hidden=earthMode!=='map';
  if(earthMode==='map'){mlMap.resize();
   mlMap.jumpTo({center:[mapLon,mapLat],zoom:Math.max(1.15,mapZoom-1)});
   mlApplyLayer();mlSyncOverlays(true);}
  return;}
 if(mlLoading||mlFailed)return;
 mlLoading=true;mlEnterAt=Date.now();
 if(earthMode==='map')earthLoading(true,'Loading live map… ✿');
 clearTimeout(mlWatchdog);
 mlWatchdog=setTimeout(()=>{ // watchdog: the map can never sit stuck
  if(mlReady)return;
  mlFailed=true;mlLoading=false;
  if(earthMode==='map'){$('earthCanvas').style.display='block';
   const sm2=$('sirinMap');if(sm2)sm2.hidden=true;
   earthLoading(true,'Map is slow — showing simple map. Tap here to try the live map again ✿',true);}
 },15000);
 try{
  await mlLoadLib();
  const style=await mlBuildStyle();
  if(mlFailed)return; // watchdog already fell back; retry tap starts clean
  mlInit(style);
 }catch(e){
  clearTimeout(mlWatchdog);
  mlFailed=true;mlLoading=false;
  // honest fallback: canvas tile map keeps working
  if(earthMode==='map'){$('earthCanvas').style.display='block';
   earthLoading(true,'Live map could not load — simple map is on. Tap here to try again ✿',true);}
 }
}

// v148 speed: adaptive pixels + idle prefetch. Language was never the
// bottleneck (MapLibre already runs on the GPU) — tile bytes are:
// Berlin z14 vector tile measured 238 KB, Esri photo tile ~16-25 KB.
let mlFpsOn=false,mlDprTimer=null,mlPrefetchTimer=null;
function mlBaseDpr(){return Math.min(window.devicePixelRatio||1,
 (typeof lowData!=='undefined'&&lowData)?1:1.5);}
function mlFpsWatch(){
 if(mlFpsOn||!mlMap)return;mlFpsOn=true;
 let frames=0;const t0=performance.now();
 const step=()=>{frames++;
  if(performance.now()-t0<900){requestAnimationFrame(step);return;}
  mlFpsOn=false;
  const fps=frames*1000/(performance.now()-t0);
  if(fps<24&&mlMap&&mlBaseDpr()>1){try{mlMap.setPixelRatio(1);}catch(e){}}
 };
 requestAnimationFrame(step);
}
function mlDprRestoreSoon(){
 clearTimeout(mlDprTimer);
 mlDprTimer=setTimeout(()=>{if(mlMap&&mlReady){try{mlMap.setPixelRatio(mlBaseDpr());}catch(e){}}},3500);
}
function mlPrefetchIdle(){
 clearTimeout(mlPrefetchTimer);
 mlPrefetchTimer=setTimeout(()=>{
  if(!mlReady||!mlMap||earthMode!=='map'||$('earthPage').hidden)return;
  if(navigator.connection&&(navigator.connection.saveData||
   /2g/.test(navigator.connection.effectiveType||'')))return;
  const z=Math.floor(mlMap.getZoom())+1;
  if(z<3||z>18)return;
  const c=mlMap.getCenter(),n=Math.pow(2,z);
  const cx=Math.floor((c.lng+180)/360*n);
  const cy=Math.floor((1-Math.asinh(Math.tan(c.lat*Math.PI/180))/Math.PI)/2*n);
  const urls=[];
  if(earthLayer==='sat')
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)
    urls.push('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'
     +z+'/'+(cy+dy)+'/'+(((cx+dx)%n)+n)%n);
  try{const vs=mlMap.getSource('openmaptiles');
   if(vs&&vs.tiles&&vs.tiles[0]&&z<=14)
    for(let dy=0;dy<=1;dy++)for(let dx=0;dx<=1;dx++)
     urls.push(vs.tiles[0].replace('{z}',z).replace('{x}',(((cx+dx)%n)+n)%n).replace('{y}',cy+dy));
  }catch(e){}
  // idle, low priority: these land in the service-worker tile cache,
  // so the next pinch step paints instantly instead of waiting
  urls.slice(0,13).forEach(u=>{try{fetch(u,{priority:'low'}).catch(()=>{});}catch(e){}});
 },900);
}
function mlInit(style){
 const sm=$('sirinMap');if(sm)sm.hidden=false;
 mlMap=new maplibregl.Map({
  container:'sirinMap',style:style,
  center:[mapLon,mapLat],zoom:Math.max(1.15,mapZoom-1),
  minZoom:1.15,maxZoom:19.25,maxPitch:65,
  // phone-crush guard: cap pixels (DPR 3 = 3M px/frame with 3D+terrain)
  pixelRatio:Math.min(window.devicePixelRatio||1,
   (typeof lowData!=='undefined'&&lowData)?1:1.5),
  maxTileCacheSize:80,collectResourceTiming:false,
  attributionControl:false,antialias:false,fadeDuration:0,
  dragRotate:true,touchPitch:true,pitchWithRotate:true,
  localIdeographFontFamily:'system-ui, sans-serif'});
 mlMap.touchZoomRotate.enableRotation();
 mlMap.on('pitchstart',e=>{if(e&&e.originalEvent)mlUserTilted=true;});
 mlMap.addControl(new maplibregl.ScaleControl({maxWidth:90,unit:'metric'}),'bottom-left');
 mlMap.on('load',()=>{
  clearTimeout(mlWatchdog);
  mlReady=true;mlLoading=false;mlFailed=false;earthLoading(false);
  if(earthMode==='map'){sm.hidden=false;$('earthCanvas').style.display='none';
   mlMap.jumpTo({center:[mapLon,mapLat],zoom:Math.max(1.15,mapZoom-1)});
   mlMap.resize();}
  if(window.__pcRecentTiles&&mlMap.getSource('sirin-recent'))mlMap.getSource('sirin-recent').setTiles(window.__pcRecentTiles);
  mlApplyLayer();mlPruneLayers();mlSyncOverlays(true);earthScaleSync();
  if(liveRain)fetchRain();
 });
 let mlMoveRaf=false;
 mlMap.on('move',()=>{
  const c=mlMap.getCenter();
  mapLat=earthClampLat(c.lat);mapLon=earthNormLon(c.lng);
  mapZoom=mlMap.getZoom()+1;
  if(mlMoveRaf)return;mlMoveRaf=true;
  requestAnimationFrame(()=>{mlMoveRaf=false;
   const b=$('ml3dBtn');if(b)b.classList.toggle('on',mlMap.getPitch()>12);
   const nb=$('mlNorthBtn');
   if(nb)nb.style.transform='rotate('+(-mlMap.getBearing())+'deg)';
   earthScaleSync();});
 });
 // Buildings rise once as you come close. NEVER ease inside 'move':
 // that restarted the tilt on every move event and fought the fingers —
 // the Germany 100 m freeze. Once per visit to high zoom, on moveend.
 mlMap.on('movestart',()=>{mlFpsWatch();const b3=mlMap.getLayer('building-3d');
  if(b3)mlMap.setLayoutProperty('building-3d','visibility','none');}); // 3D rises when zoom settles, not mid-pinch
 mlMap.on('moveend',()=>{
  const zz=mlMap.getZoom();
  if(zz<13.5)mlAutoPitchDone=false;
  else if(zz>14.5&&mlMap.getPitch()<8&&!mlUserTilted&&!mlAutoPitchDone){
   mlAutoPitchDone=true;
   mlMap.easeTo({pitch:42,duration:650});}
  mlPruneLayers();mlAttribSync();mlPrefetchIdle();mlDprRestoreSoon();
 });
 mlMap.on('zoomend',()=>{
  if(earthMode==='map'&&mlMap.getZoom()<=1.22&&Date.now()-mlEnterAt>2500){
   globeLat=mapLat;globeLon=mapLon;globeZoom=2.75;globeZoomT=1.85;earthSetMode('globe');}
 });
 mlMap.on('click',e=>{
  if(earthUiHidden){earthToggleUi(false);return;}
  const qf=mlMap.queryRenderedFeatures(e.point,{layers:['sirin-quake-layer']});
  if(qf&&qf.length){const pr=qf[0].properties;
   quakeInfo({mag:+pr.mag,place:pr.place,time:+pr.time,depth:+pr.depth,
    lat:qf[0].geometry.coordinates[1],lon:qf[0].geometry.coordinates[0]});
   return;}
  if(earthInfoOpen){earthInfoHide();return;}
  const lat=e.lngLat.lat,lon=earthNormLon(e.lngLat.lng);
  let name='';
  try{
   const feats=mlMap.queryRenderedFeatures(e.point);
   for(const f of feats){
    const id=f.layer&&f.layer.id||'';
    if(!/^(poi_|label_|airport|highway-name)/.test(id))continue;
    const pr=f.properties||{};
    name=pr['name:en']||pr['name:latin']||pr.name||'';
    if(name)break;
   }
  }catch(err){}
  earthPin={lat:lat,lon:lon,name:name};earthPlaceTz=null;
  mlSyncOverlays(true);
  if(mlBuildingInfo(e.point,lat,lon,name))return;
  placeInfo(lat,lon,name||null);
 });
 mlMap.on('error',e=>{
  if(!mlReady&&e&&e.error&&/webgl|context/i.test(String(e.error.message||e.error))){
   mlFailed=true;mlLoading=false;earthLoading(false);
   if(sm)sm.hidden=true;
   if(earthMode==='map'){$('earthCanvas').style.display='block';mapInfo();}
  }
 });
 const cv=mlMap.getCanvas();
 cv.addEventListener('webglcontextlost',e=>{
  e.preventDefault();
  mlReady=false;mlFailed=true;mlMap=null;
  if(sm)sm.hidden=true;
  if(earthMode==='map'){$('earthCanvas').style.display='block';
   earthLoading(true,'Map picture rested — simple map is on. Tap here to bring the live map back ✿',true);}
 });
}
const EARTH_LANDMARKS=[
 ['Burj Khalifa',25.1972,55.2744,828,163,'Tallest building on Earth. Finished in 2010.'],
 ['Empire State Building',40.7484,-73.9857,443,102,'Roof 381 m; with its antenna 443 m. Finished in 1931.'],
 ['One World Trade Center',40.7127,-74.0134,541,94,'Tallest building in the Western Hemisphere.'],
 ['Merdeka 118',3.1418,101.7007,679,118,'Second-tallest building on Earth, in Kuala Lumpur.'],
 ['Shanghai Tower',31.2335,121.5055,632,128,'Tallest building in China; it twists as it rises.'],
 ['Abraj Al-Bait Clock Tower',21.4188,39.8257,601,120,'Beside the Grand Mosque in Makkah; its clock faces are among the largest on Earth.']];
function mlBuildingInfo(point,lat,lon,name){
 let f=null;
 try{
  const layers=['building-3d','building'].filter(id=>mlMap.getLayer(id));
  const feats=layers.length?mlMap.queryRenderedFeatures(point,{layers:layers}):[];
  if(feats&&feats.length)f=feats[0];
 }catch(e){}
 const lm=EARTH_LANDMARKS.find(x=>haversineKm(lat,lon,x[1],x[2])<0.45);
 if(!f&&!lm)return false;
 const pr=(f&&f.properties)||{};
 let h=lm?lm[3]:parseFloat(pr.render_height||pr.height||0);
 if(!isFinite(h)||h<=0)h=0;
 const floors=lm?lm[4]:(h?Math.max(1,Math.round(h/3.2)):0);
 const title=lm?lm[0]:(name||pr['name:en']||pr.name||'This building');
 earthInfoSet('<h3>🏢 '+esc(title)+'</h3>'
  +(lm?'<p>'+esc(lm[5])+'</p>':'<p>A real building, drawn from OpenStreetMap and raised in 3D by its mapped height. Tilt with two fingers to walk around it.</p>')
  +'<div class="facts">'
  +(h?'<span>📏 About '+Math.round(h)+' m tall</span>':'<span>📏 Height not mapped</span>')
  +(floors?'<span>🏢 About '+floors+' floors</span>':'')
  +(h?'<span>🧍 '+Math.round(h/1.7)+' people tall</span>':'')
  +'</div>'
  +'<div class="uniactions"><button onclick="placeInfo('+lat+','+lon+',null)">📍 Place, time & weather</button>'
  +'<button class="ghost" onclick="mapInfo()">← Map</button></div>'
  +'<p class="src">Building shape/height: OpenFreeMap © OpenMapTiles, data © OpenStreetMap contributors. '
  +(lm?'Landmark height/floors: published building facts. ':'Floors are estimated from height (about 3.2 m per floor) when the map has no floor count. ')
  +'Satellite photo: Powered by Esri — not live, usually a few years old.</p>'+gpsPanelHtml(),true);
 return true;
}
function mlNightPaint(id,type){
 if(id==='background')return{'background-color':'#0b1026'};
 if(id==='water')return{'fill-color':'#0a2148'};
 if(id.indexOf('waterway')===0&&type==='line')return{'line-color':'#16407c'};
 if(id==='park'||id.indexOf('landcover_wood')===0)return{'fill-color':'#12291e','fill-opacity':0.85};
 if(id.indexOf('landcover')===0||id.indexOf('landuse')===0||id==='aeroway_fill')
  return{'fill-color':'#161c33','fill-opacity':0.9};
 if(id==='building')return{'fill-color':'#1e2748','fill-outline-color':'#2a3560'};
 if(id==='building-3d')return{'fill-extrusion-color':
  ['interpolate',['linear'],['coalesce',['get','render_height'],6],
   0,'#232f57',60,'#2d3a6e',180,'#4a3f7d'],
  'fill-extrusion-opacity':0.95};
 if(id.indexOf('boundary')===0)return{'line-color':'#5b6bb0'};
 if(type==='line'){
  if(/motorway|trunk/.test(id)&&!/casing/.test(id))return{'line-color':'#d99a45'};
  if(/primary|secondary|tertiary|link/.test(id)&&!/casing/.test(id))return{'line-color':'#8a6f45'};
  if(/casing/.test(id))return{'line-color':'#131a30'};
  if(/rail/.test(id))return{'line-color':'#3a456e'};
  return{'line-color':'#2c3760'};
 }
 if(type==='symbol'){
  if(/water/.test(id))return{'text-color':'#7fb2ff','text-halo-color':'#0b1026','text-halo-width':1.4};
  if(/^poi/.test(id))return{'text-color':'#b9c4ff','text-halo-color':'#0b1026','text-halo-width':1.2};
  if(/highway-name/.test(id))return{'text-color':'#cfd6ff','text-halo-color':'#0b1026','text-halo-width':1.2};
  return{'text-color':'#f2efff','text-halo-color':'#0b1026','text-halo-width':1.5};
 }
 return null;
}
function mlInBounds(lat,lon,b){return lon>=b[0]&&lat>=b[1]&&lon<=b[2]&&lat<=b[3];}
const ML_DOP_BOUNDS={berlin:[13.08,52.33,13.77,52.68],bavaria:[8.95,47.25,13.85,50.57]};
function mlPhotoCredit(){
 if(earthLayer!=='sat'||mapZoom<14.5)return null;
 if(mlInBounds(mapLat,mapLon,ML_DOP_BOUNDS.berlin))
  return 'Close photo: Geoportal Berlin, TrueDOP summer 2025 — real aerial photo, 20 cm, not live · dl-de/zero-2.0';
 if(mlInBounds(mapLat,mapLon,ML_DOP_BOUNDS.bavaria))
  return 'Close photo: Bayerische Vermessungsverwaltung, DOP20 aerial photo, 20 cm, flown in parts each year, not live · CC BY 4.0';
 return null;
}
function mlAttribSync(){
 const el=$('earthAttrib');if(!el||earthMode!=='map')return;
 el.textContent=mlPhotoCredit()||EARTH_ATTRIB[earthLayer==='sat'?'mapSat':earthLayer==='streets'?'mapStreets':earthLayer==='daily'?'mapDaily':earthLayer==='recent'?'mapRecent':'mapNight'];
}
// Keep the phone alive at 100 m: heavy layers only where they earn it.
function mlPruneLayers(){
 if(!mlReady||!mlMap)return;
 const z=mlMap.getZoom(),pitch=mlMap.getPitch();
 const wantTerrain=pitch>5&&z>=9&&z<15.5&&(earthLayer==='streets'||earthLayer==='night');
 if(wantTerrain!==mlTerrainOn){
  mlTerrainOn=wantTerrain;
  try{mlMap.setTerrain(wantTerrain?{source:'sirin-dem',exaggeration:1.15}:null);}catch(e){}
 }
 const hs=mlMap.getLayer('sirin-hillshade');
 if(hs)mlMap.setLayoutProperty('sirin-hillshade','visibility',
  ((earthLayer==='streets'||earthLayer==='night')&&z<13.5)?'visible':'none');
 // top-down satellite already shows roofs; glass 3D only when tilted
 const b3=mlMap.getLayer('building-3d');
 if(b3&&(earthLayer==='sat'||earthLayer==='daily'||earthLayer==='recent'))
  mlMap.setLayoutProperty('building-3d','visibility',pitch>8?'visible':'none');
 // v148 label diet: tiny POI/street names only when truly close —
 // collision layout is phone CPU on every frame of a pinch
 const poiDiet={'poi_r1':15.5,'poi_r7':14,'highway-name-minor':14,'poi_transit':13.5};
 for(const id in poiDiet)if(mlMap.getLayer(id))
  mlMap.setLayoutProperty(id,'visibility',z>=poiDiet[id]?'visible':'none');
 for(const id of ['sirin-dop-berlin-layer','sirin-dop-bavaria-layer'])
  if(mlMap.getLayer(id))
   mlMap.setLayoutProperty(id,'visibility',earthLayer==='sat'?'visible':'none');
}
function mlApplyLayer(){
 if(!mlReady||!mlMap)return;
 const mode=earthLayer;
 for(const id of mlLibertyIds){
  const layer=mlMap.getLayer(id);if(!layer)continue;
  const type=layer.type;
  let vis='visible';
  if(mode==='sat'||mode==='daily'||mode==='recent'){
   vis=(type==='symbol'||id.indexOf('boundary')===0||id==='building-3d')
    ?'visible':'none';
  }else if(id==='natural_earth'&&mode==='night')vis='none';
  mlMap.setLayoutProperty(id,'visibility',vis);
  // paint: night recolours, other modes restore the original
  const orig=mlOrigPaint[id]||{};
  if(mode==='night'){
   const np=mlNightPaint(id,type);
   if(np)for(const k in np)try{mlMap.setPaintProperty(id,k,np[k]);}catch(e){}
  }else{
   const np=mlNightPaint(id,type);
   if(np)for(const k in np){
    try{mlMap.setPaintProperty(id,k,(k in orig)?orig[k]:null);}catch(e){}
   }
   if(id==='building-3d'){
    try{mlMap.setPaintProperty(id,'fill-extrusion-opacity',0.96);
        mlMap.setPaintProperty(id,'fill-extrusion-color',
         ['interpolate',['linear'],['coalesce',['get','render_height'],6],
          0,'#eadfce',40,'#dec9ac',120,'#c3a8c8',300,'#8f7fc0']);}catch(e){}
   }
  }
 }
 if(mlMap.getLayer('sirin-sat-layer'))
  mlMap.setLayoutProperty('sirin-sat-layer','visibility',mode==='sat'?'visible':'none');
 if(mlMap.getLayer('sirin-daily-layer'))
  mlMap.setLayoutProperty('sirin-daily-layer','visibility',mode==='daily'?'visible':'none');
 if(mlMap.getLayer('sirin-recent-layer'))
  mlMap.setLayoutProperty('sirin-recent-layer','visibility',mode==='recent'?'visible':'none');
 for(const gid of ['sirin-geo-goesw-layer','sirin-geo-goese-layer','sirin-geo-mtg-layer','sirin-geo-iodc-night-layer','sirin-geo-iodc-layer','sirin-geo-hima-layer'])
  if(mlMap.getLayer(gid))
   mlMap.setLayoutProperty(gid,'visibility',mode==='daily'?'visible':'none');
 if(mlMap.getLayer('sirin-rain-layer'))
  mlMap.setLayoutProperty('sirin-rain-layer','visibility',liveRain?'visible':'none');
 mlPruneLayers();mlAttribSync();
}
function mlToggle3d(){
 if(!mlReady){earthZoomBtn(1.6);return;}
 if(earthMode!=='map')earthSetMode('map');
 const pitch=mlMap.getPitch()>12?0:55;
 const zoom=Math.max(mlMap.getZoom(),pitch?14.6:mlMap.getZoom());
 mlMap.easeTo({pitch:pitch,zoom:zoom,duration:900,essential:true});
}
function mlNorth(){
 if(!mlReady)return;
 mlMap.easeTo({bearing:0,pitch:0,duration:700,essential:true});
}
function mlMarker(key,lat,lon,cls,inner,onTap){
 let m=mlMarkers[key];
 if(!m){
  const el=document.createElement('div');
  el.className=cls;el.innerHTML=inner||'';
  if(onTap)el.addEventListener('click',ev=>{ev.stopPropagation();onTap();});
  m=new maplibregl.Marker({element:el,anchor:'center'})
   .setLngLat([lon,lat]).addTo(mlMap);
  mlMarkers[key]=m;
 }else m.setLngLat([lon,lat]);
 return m;
}
function mlRemoveMarker(key){
 if(mlMarkers[key]){mlMarkers[key].remove();delete mlMarkers[key];}
}
function mlAccCircle(lat,lon,accM,color){
 if(!accM||accM<8)return null;
 const pts=[];const dLat=accM/111320;
 const dLon=accM/(111320*Math.max(0.2,Math.cos(earthRad(lat))));
 for(let i=0;i<=48;i++){const a=i/48*Math.PI*2;
  pts.push([lon+Math.cos(a)*dLon,lat+Math.sin(a)*dLat]);}
 return{type:'Feature',properties:{color:color},
  geometry:{type:'Polygon',coordinates:[pts]}};
}
function mlSyncOverlays(force){
 if(!mlReady||!mlMap||!window.maplibregl)return;
 const pageOpen=!$('earthPage').hidden&&earthMode==='map';
 const sig=[pageOpen,liveIss,liveQuake,
  issData?issData.lat.toFixed(3)+','+issData.lon.toFixed(3):'',
  quakeData?quakeData.length:'',
  earthPin?earthPin.lat.toFixed(4)+','+earthPin.lon.toFixed(4):'',
  gpsMe?gpsMe.lat.toFixed(5)+','+gpsMe.lon.toFixed(5)+','+Math.round(gpsMe.acc||0):'',
  gpsOther&&gpsFresh(gpsOther)?gpsOther.lat.toFixed(5)+','+gpsOther.lon.toFixed(5):''
 ].join('|');
 if(!force&&sig===mlOverlaySig)return;
 mlOverlaySig=sig;
 if(!pageOpen){
  // secret dots leave the screen at once when Sirin closes
  mlRemoveMarker('me');mlRemoveMarker('other');
  const acc=mlMap.getSource('sirin-acc');
  if(acc)acc.setData({type:'FeatureCollection',features:[]});
  return;
 }
 // pin
 if(earthPin)mlMarker('pin',earthPin.lat,earthPin.lon,'ml-pin','📍',()=>placeInfo(earthPin.lat,earthPin.lon,earthPin.name||null));
 else mlRemoveMarker('pin');
 // space station + its road across the sky
 if(liveIss&&issData){
  mlMarker('iss',issData.lat,issData.lon,'ml-dot iss pulse','',()=>issInfo());
  const last=issTrail[issTrail.length-1];
  if(!last||Math.abs(last[0]-issData.lon)>180)issTrail=[[issData.lon,issData.lat]];
  else if(Math.hypot(last[0]-issData.lon,last[1]-issData.lat)>0.35){
   issTrail.push([issData.lon,issData.lat]);
   if(issTrail.length>140)issTrail.shift();
  }
 }else mlRemoveMarker('iss');
 const trail=mlMap.getSource('sirin-trail');
 if(trail)trail.setData({type:'FeatureCollection',features:
  issTrail.length>1?[{type:'Feature',properties:{},
   geometry:{type:'LineString',coordinates:issTrail}}]:[]});
 // earthquakes
 const qs=mlMap.getSource('sirin-quakes');
 if(qs)qs.setData({type:'FeatureCollection',features:
  (liveQuake&&quakeData?quakeData:[]).map(q=>({type:'Feature',
   properties:{mag:q.mag,place:q.place||'',time:q.time,depth:q.depth||0},
   geometry:{type:'Point',coordinates:[q.lon,q.lat]}}))});
 // secret dots: only here, only while this page is open
 const accFeats=[];
 if(gpsOther&&gpsFresh(gpsOther)){
  mlMarker('other',gpsOther.lat,gpsOther.lon,'ml-dot other pulse',
   '<span class="ml-heart">💗</span>',()=>gpsOtherInfo());
  const c=mlAccCircle(gpsOther.lat,gpsOther.lon,gpsOther.acc,'#ff5f8f');
  if(c)accFeats.push(c);
 }else mlRemoveMarker('other');
 if(gpsMe){
  mlMarker('me',gpsMe.lat,gpsMe.lon,'ml-dot me'+(gpsSharing?' pulse':''),
   '',()=>gpsMeInfo());
  const c=mlAccCircle(gpsMe.lat,gpsMe.lon,gpsMe.acc,'#22c55e');
  if(c)accFeats.push(c);
 }else mlRemoveMarker('me');
 const acc=mlMap.getSource('sirin-acc');
 if(acc)acc.setData({type:'FeatureCollection',features:accFeats});
}

// ---------- search, place info, live sky ----------
async function earthDoSearch(){
 const q=$('earthSearch').value.trim();if(!q)return;
 const box=$('earthResults');box.hidden=false;
 box.innerHTML='<button>Searching…</button>';
 try{
  const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name='+encodeURIComponent(q));
  const d=await r.json();const res=d.results||[];
  if(!res.length){box.innerHTML='<button>No place found. Try another name.</button>';return;}
  box.innerHTML='';
  res.forEach(p=>{
   const b=document.createElement('button');
   b.innerHTML=esc(p.name)+'<small>'+esc([p.admin1,p.country].filter(Boolean).join(', '))+'</small>';
   b.onclick=()=>{
    box.hidden=true;$('earthSearch').blur();
    earthPin={lat:p.latitude,lon:p.longitude,name:p.name};
    earthPlaceTz=p.timezone||null;
    if(earthMode!=='map')earthSetMode('map');
    mapLat=p.latitude;mapLon=p.longitude;
    earthFlyMap(p.latitude,p.longitude,12);
    placeInfo(p.latitude,p.longitude,p.name,p.timezone);
   };
   box.appendChild(b);});
 }catch(e){box.innerHTML='<button>Search could not load. Check internet and try again.</button>';}
}
function weatherWords(code){
 if(code===0)return'☀️ clear sky';if(code<=2)return'🌤️ mostly clear';
 if(code===3)return'☁️ cloudy';if(code===45||code===48)return'🌫️ fog';
 if(code>=51&&code<=57)return'🌦️ light rain';if(code>=61&&code<=67)return'🌧️ rain';
 if(code>=71&&code<=77)return'❄️ snow';if(code>=80&&code<=82)return'🌧️ rain showers';
 if(code>=95)return'⛈️ thunderstorm';return'🌤️ weather';
}
// ---------- v95 place details: general -> smallest + history ----------
const placeCache={};
async function fetchJsonT(url,ms){
 const ctl=('AbortController' in window)?new AbortController():null;
 const to=ctl?setTimeout(()=>ctl.abort(),ms||9000):null;
 try{const r=await fetch(url,ctl?{signal:ctl.signal}:undefined);
  if(!r.ok)throw new Error(r.status);return await r.json();}
 finally{if(to)clearTimeout(to);}
}
function dmsStr(v,pos,neg){
 const a=Math.abs(v),d=Math.floor(a),mF=(a-d)*60,m=Math.floor(mF),sec=((mF-m)*60);
 return d+'° '+String(m).padStart(2,'0')+'′ '+sec.toFixed(1).padStart(4,'0')+'″ '+(v>=0?pos:neg);
}
function coordHtml(lat,lon,extra){
 return '<div class="coordbox"><small style="color:#ffd76a;font-weight:800;letter-spacing:.07em">🧭 COORDINATES</small>'
  +'<p><b>'+lat.toFixed(6)+'°, '+lon.toFixed(6)+'°</b><br>'
  +dmsStr(lat,'N','S')+' · '+dmsStr(lon,'E','W')
  +(extra?'<br>'+extra:'')+'</p>'
  +'<div class="uniactions"><button class="ghost" onclick="copyCoords('+lat+','+lon+')">📋 Copy coordinates</button></div></div>';
}
function copyCoords(lat,lon){
 const t=lat.toFixed(6)+', '+lon.toFixed(6);
 if(navigator.clipboard)navigator.clipboard.writeText(t).catch(()=>{});
}
function placeRows(a,d){
 const rows=[],seen=new Set();
 const add=(icon,label,val)=>{
  if(!val)return;const v=String(val).trim();if(!v)return;
  const k=v.toLowerCase();if(seen.has(k))return;seen.add(k);
  rows.push({icon:icon,label:label,value:v});};
 add('🌍','Continent',a.continent);
 add('🏳️','Country',a.country);
 add('🗺️','Province / State',a.state||a.province);
 add('🧭','Region',a.region);
 add('🏛️','State district',a.state_district);
 add('📍','County / District',a.county||a.district);
 add('🏙️','Municipality',a.municipality);
 // settlement: city -> town -> village -> smallest hamlet
 const settle=[['city','City'],['town','Town'],['village','Village'],
  ['hamlet','Village / Hamlet'],['isolated_dwelling','Small settlement'],
  ['croft','Small settlement'],['allotments','Allotments']];
 for(const [k,label] of settle){if(a[k]){add('🏘️',label,a[k]);break;}}
 add('🧩','City district',a.city_district||a.borough);
 add('🏡','Suburb / Area',a.suburb);
 add('🌿','Neighbourhood',a.neighbourhood||a.quarter);
 add('🏠','Residential area',a.residential);
 add('🛣️','Street',a.road||a.pedestrian||a.footway||a.path||a.cycleway||a.bridleway);
 // smallest: the named building / place itself, then house number
 const named=(d&&d.name)||a.amenity||a.shop||a.tourism||a.leisure||a.office||a.building||a.house_name;
 if(named&&(!a.road||named!==a.road))add('📌','Place / Building',named);
 add('🔢','House number',a.house_number);
 add('✉️','Postcode',a.postcode);
 return rows;
}
async function fetchPlaceHistory(lat,lon,settlement){
 try{
  const g=await fetchJsonT('https://en.wikipedia.org/w/api.php?action=query&list=geosearch'
   +'&gscoord='+lat.toFixed(5)+'|'+lon.toFixed(5)
   +'&gsradius=10000&gslimit=8&format=json&origin=*',8000);
  const list=(g.query&&g.query.geosearch)||[];
  if(!list.length)return null;
  let pick=list[0];
  if(settlement){const m=list.find(x=>x.title.toLowerCase()===settlement.toLowerCase());
   if(m)pick=m;}
  const q=await fetchJsonT('https://en.wikipedia.org/w/api.php?action=query&prop=extracts|info'
   +'&exintro=1&explaintext=1&exsentences=5&inprop=url&format=json&origin=*&pageids='+pick.pageid,8000);
  const page=q.query&&q.query.pages&&q.query.pages[pick.pageid];
  if(!page||!page.extract)return null;
  let text=page.extract.replace(/\s+/g,' ').trim();
  if(text.length>700)text=text.slice(0,700).replace(/\s+\S*$/,'')+'…';
  return{title:page.title,text:text,url:page.fullurl||'',
   distKm:(pick.dist!=null?pick.dist/1000:null)};
 }catch(e){return null;}
}
async function fetchPlaceDetails(lat,lon){
 const key=lat.toFixed(4)+','+lon.toFixed(4);
 if(placeCache[key])return placeCache[key];
 let out={rows:[],display:'',placeName:'',country:'',settlement:'',history:null};
 try{
  const d=await fetchJsonT('https://nominatim.openstreetmap.org/reverse?format=jsonv2'
   +'&zoom=18&addressdetails=1&namedetails=1&lat='+lat.toFixed(6)+'&lon='+lon.toFixed(6),10000);
  const a=d.address||{};
  out.rows=placeRows(a,d);
  out.display=d.display_name||'';
  out.country=a.country||'';
  out.settlement=a.city||a.town||a.village||a.hamlet||a.county||a.state||'';
  out.placeName=d.name||out.settlement||(out.display?out.display.split(',')[0]:'');
 }catch(e){}
 out.history=await fetchPlaceHistory(lat,lon,out.settlement);
 placeCache[key]=out;
 return out;
}
function placeDetailsHtml(d){
 if(!d)return'';
 let h='';
 if(d.rows&&d.rows.length){
  h+='<div class="placepath">'+d.rows.map(r=>
   '<div class="placerow"><span class="pic">'+r.icon+'</span><span><small>'
   +esc(r.label)+'</small><b dir="auto">'+esc(r.value)+'</b></span></div>').join('')
   +'</div>';
 }else{
  h+='<p>No street names are mapped here yet — the coordinates below are exact.</p>';
 }
 if(d.history){
  h+='<div class="histbox"><b>📖 History &amp; about</b>'
   +'<p><b dir="auto">'+esc(d.history.title)+'</b>'
   +(d.history.distKm!=null?' · '+fmtDist(d.history.distKm)+' from this point':'')
   +'</p><p dir="auto">'+esc(d.history.text)+'</p>'
   +(d.history.url?'<p><a href="'+esc(d.history.url)+'" target="_blank" rel="noopener">Read more on Wikipedia ↗</a></p>':'')
   +'</div>';
 }
 return h;
}
async function placeInfo(lat,lon,name,tz){
 const el=$('earthInfo');
 earthInfoSet('<h3>📍 '+(name?esc(name):'This place')+'</h3>'
  +'<p>Finding every detail — country to street, and its history…</p>'
  +coordHtml(lat,lon)+gpsPanelHtml(),true);
 let details=null;
 const jobs=[(async()=>{details=await fetchPlaceDetails(lat,lon);})()];
 let wx=null,wxSrc='';
 jobs.push((async()=>{
  const reads=await Promise.allSettled([
   (async()=>{const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+lat.toFixed(3)
    +'&longitude='+lon.toFixed(3)+'&current=temperature_2m,wind_speed_10m,weather_code&timezone=auto');
    const d=await r.json();if(!d.current||!d.current.time)throw new Error('no current');
    const ts=Date.parse(d.current.time+'Z')-(d.utc_offset_seconds||0)*1000;
    return{t:d.current.temperature_2m,w:d.current.wind_speed_10m,c:d.current.weather_code,
     ts:ts,src:'Open-Meteo',tz:d.timezone};})(),
   (async()=>{const r=await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat='+lat.toFixed(3)+'&lon='+lon.toFixed(3));
    const d=await r.json();const now=d.properties.timeseries[0];
    return{t:now.data.instant.details.air_temperature,
     w:now.data.instant.details.wind_speed*3.6,c:null,
     ts:Date.parse(now.time),src:'MET Norway (Yr)'};})()
  ]);
  const ok=reads.filter(x=>x.status==='fulfilled').map(x=>x.value)
   .filter(x=>isFinite(x.ts)).sort((a,b)=>b.ts-a.ts);
  if(ok.length){
   wx=ok[0];wxSrc=wx.src;if(!tz&&wx.tz)tz=wx.tz;
   // cross-check: second source must be near in time and temperature
   const other=ok[1];
   wx.checkOk=!other||(Math.abs(other.ts-wx.ts)<=2*3600000&&Math.abs(other.t-wx.t)<=6);
   wxAgeData={ts:wx.ts,checkOk:wx.checkOk};earthAgeRefresh();
  }
 })());
 await Promise.all(jobs);
 if($('earthPage').hidden)return;
 let timeStr='';
 try{if(tz)timeStr=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:tz})+' there now';
 }catch(e){}
 if(!timeStr){const off=Math.round(lon/15);
  const t=new Date(Date.now()+off*3600000);
  timeStr='about '+t.toUTCString().slice(17,22)+' there now';}
 const sp=sunSubPoint(new Date());
 const sunHere=Math.cos(earthRad(lat))*Math.cos(earthRad(sp.lat))*Math.cos(earthRad(lon-sp.lon))
  +Math.sin(earthRad(lat))*Math.sin(earthRad(sp.lat));
 const title=name||(details&&details.placeName)||'This place';
 const country=details?details.country:'';
 earthInfoSet('<h3>📍 '+esc(title)+(country&&title!==country?', '+esc(country):'')+'</h3>'
  +'<p>'+(sunHere>0.08?'☀️ It is <b>day</b> there now.':sunHere<-0.08?'🌙 It is <b>night</b> there now.':'🌅 The Sun is rising or setting there now.')
  +(wx?' Weather: <b>'+Math.round(wx.t)+'°C</b>'+(wx.c!=null?', '+weatherWords(wx.c):'')
    +', wind '+Math.round(wx.w)+' km/h ('+dataAge(wx.ts,90*60000,wx.checkOk).text+').':' Weather could not load.')
  +' 🕐 '+timeStr+'.</p>'
  +placeDetailsHtml(details)
  +coordHtml(lat,lon)
  +'<div class="uniactions"><button onclick="earthZoomPlace('+lat+','+lon+')">🔍 Zoom to streets</button>'
  +'<button class="ghost" onclick="earthInfoDefault()">← Earth</button></div>'
  +'<p class="src">Place, street &amp; district: OpenStreetMap (Nominatim), general to smallest. '
  +(details&&details.history?'History: Wikipedia, nearest article. ':'')
  +'Weather: '+(wxSrc||'—')+(wx?', data '+dataAge(wx.ts,90*60000,wx.checkOk).text:'')+'. '
  +'Satellite photos are not live — usually a few years old.</p>'+gpsPanelHtml(),true);
}
function earthZoomPlace(lat,lon){
 if(earthMode!=='map')earthSetMode('map');
 earthFlyMap(lat,lon,17);
}
async function fetchIss(){
 try{const r=await fetch('https://api.wheretheiss.at/v1/satellites/25544');
  const d=await r.json();
  const ts=d.timestamp*1000;
  const daynumTs=isFinite(d.daynum)?(d.daynum-2440587.5)*86400000:NaN;
  issData={lat:d.latitude,lon:d.longitude,alt:d.altitude,vel:d.velocity,ts:ts,
   checkOk:isFinite(daynumTs)&&Math.abs(daynumTs-ts)<=120000};
  earthAgeRefresh();mlSyncOverlays();
 }catch(e){earthAgeRefresh();}
}
async function fetchQuakes(){
 try{
  const [d,d2]=await Promise.all([
   fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson').then(r=>r.json()),
   fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson').then(r=>r.json()).catch(()=>null)
  ]);
  quakeData=(d.features||[]).map(f=>({mag:f.properties.mag,place:f.properties.place,
   time:f.properties.time,updated:f.properties.updated,lat:f.geometry.coordinates[1],lon:f.geometry.coordinates[0],
   depth:f.geometry.coordinates[2]})).filter(q=>isFinite(q.lat));
  const gen=d.metadata&&d.metadata.generated;
  const gen2=d2&&d2.metadata&&d2.metadata.generated;
  quakeMeta={generated:gen,
   checkOk:isFinite(gen)&&(!isFinite(gen2)||Math.abs(gen-gen2)<=15*60000)};
  earthAgeRefresh();mlSyncOverlays();
 }catch(e){quakeData=[];quakeMeta={generated:NaN,checkOk:false};earthAgeRefresh();}
}
function earthToggleLive(kind){
 if(kind==='iss'){liveIss=!liveIss;$('liveIssBtn').classList.toggle('on',liveIss);
  earthAgeRefresh();if(liveIss){fetchIss().then(()=>issInfo());}else{mlSyncOverlays();earthInfoDefault();}}
 else if(kind==='rain'){liveRain=!liveRain;$('liveRainBtn').classList.toggle('on',liveRain);
  if(liveRain){fetchRain().then(()=>rainInfo());}else{mlApplyLayer();mapInfo();}}
 else{liveQuake=!liveQuake;$('liveQuakeBtn').classList.toggle('on',liveQuake);
  earthAgeRefresh();if(liveQuake){fetchQuakes().then(()=>quakeSummary());}else{mlSyncOverlays();earthInfoDefault();}}
}
async function fetchRain(){
 try{const r=await fetch('https://api.rainviewer.com/public/weather-maps.json');
  const d=await r.json();const past=(d.radar&&d.radar.past)||[];
  const last=past[past.length-1];if(!last)return;
  rainTime=last.time*1000;
  if(mlReady){const src=mlMap.getSource('sirin-rain');
   if(src&&src.setTiles)src.setTiles([d.host+last.path+'/256/{z}/{x}/{y}/2/1_1.png']);}
  mlApplyLayer();
 }catch(e){}
}
function rainInfo(){
 earthInfoSet('<h3>🌧️ Rain — live radar</h3>'
  +'<p>Colour on the map is real rain, seen by weather radar. '
  +'Green is light rain. Yellow and red are heavy rain. '
  +'It is new every 10 minutes.</p>'
  +'<div class="facts"><span>'+(rainTime?'Radar: '+agoStr(rainTime):'Finding rain…')+'</span></div>'
  +'<p class="src">Live data: RainViewer radar. Radar shows rain that is falling now — '
  +'it is not a promise about tomorrow.</p>'+gpsPanelHtml());
}
function issInfo(){
 if(!issData){earthInfoSet('<h3>🛰️ Space station</h3><p>Finding it…</p>'+gpsPanelHtml());return;}
 earthInfoSet('<h3>🛰️ Space station (ISS)</h3>'
  +'<p>People live and work up there. It flies around Earth every <b>93 minutes</b> — '
  +'about 16 sunrises every day. This dot is its real place, updated every 10 seconds.</p>'
  +'<div class="facts"><span>Height '+Math.round(issData.alt)+' km</span>'
  +'<span>Speed '+Math.round(issData.vel).toLocaleString()+' km/h</span>'
  +'<span>Data: '+dataAge(issData.ts,120000,issData.checkOk).text+'</span></div>'
  +'<div class="uniactions"><button onclick="earthFollowIss()">🗺️ See it on the map</button>'
  +'<button class="ghost" onclick="earthInfoDefault()">← Earth</button></div>'
  +'<p class="src">Data: wheretheiss.at, time checked inside the data.  The station is 109 m wide — too small to see in satellite photos.</p>'
  +gpsPanelHtml());
}
function earthFollowIss(){if(!issData)return;
 if(earthMode!=='map')earthSetMode('map');
 earthFlyMap(issData.lat,issData.lon,4);}
function quakeSummary(){
 const q=quakeData||[];
 const big=q.length?q.reduce((a,b)=>b.mag>a.mag?b:a):null;
 earthInfoSet('<h3>🌋 Earthquakes — last 24 hours</h3>'
  +'<p>'+(q.length?'<b>'+q.length+'</b> earthquakes of size 2.5 or more. '
    +'The biggest was <b>'+big.mag.toFixed(1)+'</b> — '+esc(big.place||'')+', '+agoStr(big.time)+'. '
    +'Tap a dot on the map to learn it.'
    :'No earthquakes of size 2.5 or more in the last day. Good and quiet.')
  +'</p><div class="facts"><span>Data: '+dataAge(quakeMeta&&quakeMeta.generated,15*60000,quakeMeta&&quakeMeta.checkOk).text+'</span><span>Yellow = smaller</span><span>Orange = 5+</span><span>Red = 6+</span></div>'
  +'<p class="src">Data: USGS (United States Geological Survey), feed time checked inside the data. '
  +'Size means magnitude — each +1 is about 32 times more energy.</p>'+gpsPanelHtml());
}
function quakeInfo(q){
 earthInfoSet('<h3>🌋 Earthquake '+q.mag.toFixed(1)+'</h3>'
  +'<p>'+esc(q.place||'Far away')+'. It happened <b>'+agoStr(q.time)+'</b>, '
  +Math.round(q.depth)+' km under the ground. '
  +(q.mag>=6?'This is a strong one.':q.mag>=5?'This is a medium one — people near it feel it well.'
    :'This is a small one — most people do not feel it.')+'</p>'
  +'<div class="facts"><span>Size '+q.mag.toFixed(1)+'</span><span>Depth '+Math.round(q.depth)+' km</span><span>Feed: '+dataAge(quakeMeta&&quakeMeta.generated,15*60000,quakeMeta&&quakeMeta.checkOk).text+'</span></div>'
  +'<p class="src">Data: USGS, feed time checked inside the data.</p>'+gpsPanelHtml());
}

// ---------- info panels (simple words, source + date) ----------
function earthInfoDefault(){
 earthInfoKeepHidden=true;
 const sp=sunSubPoint(new Date());
 const now=new Date();
 const utc=now.toUTCString().slice(17,25);
 earthInfoSet('<h3>🌍 Earth — real, now</h3>'
  +'<p>This is a real NASA picture of Earth. The bright side is <b>day</b>. '
  +'The dark side is <b>night</b> — the little lights are real cities. '
  +'The line between them is real for this minute. Drag to turn Earth. '
  +'Pinch to zoom in — you will fly down to countries, seas, cities, streets and buildings.</p>'
  +'<div class="facts"><span>☀️ Sun is over '+Math.abs(sp.lat).toFixed(0)+'°'+(sp.lat>=0?'N':'S')
  +', '+Math.abs(sp.lon).toFixed(0)+'°'+(sp.lon>=0?'E':'W')+'</span>'
  +'<span>🕐 '+utc+' UTC</span><span>🌡️ Earth mean 15°C</span></div>'
  +gpsPanelHtml()
  +'<div class="uniactions"><button onclick="earthSetMode(\'map\')">🗺️ Fly to the map</button>'
  +'<button class="ghost" onclick="earthSetMode(\'moon\')">🌙 Moon close</button></div>'
  +uniQuran('Al-Anbiya 21:30','…and made from water every living thing.','From space you see it: Earth is the blue water world — oceans cover about 71% of it, and every living thing we know needs water. The day/night line above is real for this minute.')
  +'<p class="src">Day picture: NASA Blue Marble. Night lights: NASA Black Marble, newest daily (about 2 days old). '
  +'Satellite photos are not live — usually a few years old. Weather, space station '
  +'and earthquakes show their data age — old data is marked old, never live.</p>');
}
function mapInfo(){
 earthInfoKeepHidden=true;
 const z=mapZoom;
 const what=z<5?'You see countries and seas. Keep zooming in.'
  :z<9?'You see a country and its cities. Keep zooming in.'
  :z<13?'You see a city. Keep zooming in for streets.'
  :z<16?'You see streets and big buildings. Zoom more.'
  :'You see streets, houses and buildings — as close as the photos go.';
 earthInfoSet('<h3>🗺️ Earth map — '+(earthLayer==='sat'?'satellite photos':earthLayer==='streets'?'streets':earthLayer==='daily'?'clouds now':earthLayer==='recent'?'recent Sentinel-2':'night')+'</h3>'
  +'<p>'+what+' Drag to move. Pinch to zoom. Two fingers tilt the world — '
  +'zoom close and buildings stand up in <b>3D</b> by themselves. <b>Tap a building</b> for its height and floors. <b>Tap any place</b> for name, time and weather. Try Dubai or New York above. '
  +'Tap ⛶ to hide everything and see the whole map. Tap the map to bring it back.</p>'
  +'<div class="facts"><span>Zoom '+z.toFixed(0)+' / '+TILE_MAXZ[earthLayer]+'</span>'
  +(mlReady?'<span>🏙️ 3D buildings</span><span>✨ Sharp names</span>':'')+'</div>'
  +'<p class="src">'+(earthLayer==='sat'
    ?(mlPhotoCredit()?mlPhotoCredit()+'. ':'Photos: Powered by Esri / Maxar. They are not live — usually a few years old, and some places are newer than others. ')+'Names: OpenFreeMap, data © OpenStreetMap contributors. Tap a building for height and floors; tap any place for its road, history, time and weather.'
    :earthLayer==='streets'
    ?'Live vector map: OpenFreeMap © OpenMapTiles, data © OpenStreetMap contributors. New map data comes every week.'
    :earthLayer==='daily'
    ?'Clouds now: five weather satellites (GOES, Meteosat, Himawari) send a new picture every 10–15 minutes, about 1 km sharp — clouds and storms, not streets. Under them: NASA VIIRS yesterday, the newest complete day picture. Contains modified EUMETSAT Meteosat data 2026.'
    :earthLayer==='recent'
    ?'Recent: Copernicus Sentinel-2 (ESA) 10 m pictures, clearest scene of the last 30 days, served free by Microsoft Planetary Computer. Sharp, but days old and clouds can hide places.'
    :'Night vector map: OpenFreeMap © OpenMapTiles, data © OpenStreetMap contributors.')
  +'</p>'+uniQuran('An-Nahl 16:16','And landmarks. And by the stars they are [also] guided.','This map is the modern landmark: streets, shops and buildings measured by satellites. Before it, people found their way by mountains, rivers — and by the stars at night.')
  +gpsPanelHtml());
}

// ---------- newest pictures (v147): Sentinel-2 recent + picture ages ----------
// Microsoft Planetary Computer: keyless mosaic of Copernicus Sentinel-2
// (ESA, 10 m). Registering a search returns a tile road; the clearest
// scene of the last 30 days wins each place. If it fails, the layer
// quietly stays on yesterday's NASA VIIRS — never blank, never stuck.
let pcRecentState='idle';
async function pcRecentEnsure(){
 if(pcRecentState==='done'||pcRecentState==='loading')return;
 pcRecentState='loading';
 try{
  const end=new Date(),start=new Date(Date.now()-30*86400000);
  const body={collections:['sentinel-2-l2a'],'filter-lang':'cql2-json',
   filter:{op:'and',args:[
    {op:'<=',args:[{property:'eo:cloud_cover'},25]},
    {op:'t_intersects',args:[{property:'datetime'},
     {interval:[start.toISOString(),end.toISOString()]}]}]},
   sortby:[{field:'eo:cloud_cover',direction:'asc'},
           {field:'datetime',direction:'desc'}]};
  const ctl=('AbortController' in window)?new AbortController():null;
  const to=ctl?setTimeout(()=>ctl.abort(),15000):null;
  const r=await fetch('https://planetarycomputer.microsoft.com/api/data/v1/mosaic/register',
   {method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),signal:ctl?ctl.signal:undefined});
  if(to)clearTimeout(to);
  if(!r.ok)throw new Error('pc '+r.status);
  const j=await r.json();
  if(!j.searchid)throw new Error('pc no id');
  const tiles=['https://planetarycomputer.microsoft.com/api/data/v1/mosaic/'
   +j.searchid+'/tiles/WebMercatorQuad/{z}/{x}/{y}@1x.png?assets=visual'];
  if(mlReady&&mlMap&&mlMap.getSource('sirin-recent'))
   mlMap.getSource('sirin-recent').setTiles(tiles);
  else window.__pcRecentTiles=tiles;
  pcRecentState='done';
 }catch(e){pcRecentState='failed';/* VIIRS yesterday stays — honest fallback */}
}
// Real picture time from NASA GIBS itself (layer-time-actual header).
async function gibsActualTime(layer,level,ext,date){
 try{
  const r=await fetch('https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/'
   +layer+'/default/'+(date||'default')+'/GoogleMapsCompatible_Level'+level+'/2/1/2.'+ext,
   {method:'HEAD'});
  const t=r.headers.get('layer-time-actual');
  return t?Date.parse(t):NaN;
 }catch(e){return NaN;}
}

// ---------- Earth Today: daily real pictures + events (auto, no manual update) ----------
// Sources verified live 2026-12-26: NASA EPIC/DSCOVR full-Earth pictures
// (api CORS *, newest can be days old — labelled honestly, red when old),
// NASA EONET open natural events (CORS *), NASA GIBS VIIRS NOAA-20 daily
// true-colour tiles for yesterday (the "Yesterday" layer). Cached by date
// on the phone; last good copy kept with its age — never fake "today".
const TODAY_ICONS={'Wildfires':'🔥','Severe Storms':'🌀','Volcanoes':'🌋',
 'Sea and Lake Ice':'🧊','Floods':'🌊','Earthquakes':'🌋','Drought':'☀️',
 'Dust and Haze':'🌫️','Snow':'❄️','Temperature Extremes':'🌡️','Manmade':'🏭','Water Color':'🌊'};
function todayEventPoint(ev){
 const g=(ev.geometry||[]).slice(-1)[0];if(!g)return null;
 let c=g.coordinates;if(!c)return null;
 while(Array.isArray(c[0]))c=c[0];
 if(typeof c[0]!=='number')return null;
 return{lat:c[1],lon:c[0],date:g.date||''};
}
async function earthToday(){
 earthInfoShow();
 earthInfoSet('<h3>🌍 Earth today</h3><p>Asking NASA for the newest real pictures of Earth… ✿</p>',true);
 const dayKey=new Date().toISOString().slice(0,10);
 let cached=null;
 try{cached=JSON.parse(localStorage.getItem('angi-earth-today-'+dayKey)||'null');}catch(e){}
 let data=cached;
 if(!data){
  try{
   const ctl=('AbortController' in window)?new AbortController():null;
   const to=ctl?setTimeout(()=>ctl.abort(),12000):null;
   const opt=ctl?{signal:ctl.signal}:undefined;
   const[epicR,eonetR]=await Promise.all([
    fetch('https://epic.gsfc.nasa.gov/api/natural',opt),
    fetch('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=40&days=21',opt)]);
   const[geoTs,viirsTs]=await Promise.all([
    gibsActualTime('GOES-East_ABI_GeoColor',7,'jpg'),
    gibsActualTime('VIIRS_NOAA20_CorrectedReflectance_TrueColor',9,'jpg',viirsDateStr())]);
   if(to)clearTimeout(to);
   const epic=await epicR.json();const eonet=await eonetR.json();
   const last=(epic||[]).slice(-1)[0]||null;
   const events=(eonet.events||[]).map(ev=>{
     const pt=todayEventPoint(ev);if(!pt)return null;
     return{title:ev.title,cat:(ev.categories&&ev.categories[0]&&ev.categories[0].title)||'',
      lat:pt.lat,lon:pt.lon,date:pt.date};}).filter(Boolean).slice(0,14);
   data={fetchedAt:Date.now(),
    epic:last?{date:last.date,image:last.image,
     url:'https://epic.gsfc.nasa.gov/archive/natural/'+last.date.slice(0,10).replace(/-/g,'/')
      +'/jpg/'+last.image+'.jpg'}:null,
    events:events,geoTs:isFinite(geoTs)?geoTs:null,viirsTs:isFinite(viirsTs)?viirsTs:null};
   try{localStorage.setItem('angi-earth-today-'+dayKey,JSON.stringify(data));
       localStorage.setItem('angi-earth-today-last',JSON.stringify(data));}catch(e){}
  }catch(e){
   try{data=JSON.parse(localStorage.getItem('angi-earth-today-last')||'null');}catch(_){}
  }
 }
 if(!data){earthInfoSet('<h3>🌍 Earth today</h3><p>NASA pictures could not load. '
  +'Check internet and tap 🌍 Earth today again. The map still works.</p>'
  +'<div class="uniactions"><button onclick="earthToday()">Try again</button></div>',true);return;}
 const epicTs=data.epic?Date.parse(data.epic.date.replace(' ','T')+'Z'):NaN;
 const age=dataAge(epicTs,48*3600000,true);
 const evHtml=(data.events||[]).map((ev,i)=>
  '<button onclick="earthTodayGo('+i+')">'+(TODAY_ICONS[ev.cat]||'🌍')+' '+esc(ev.title)
  +'<small>'+esc(ev.cat)+(ev.date?' · '+esc(ev.date.slice(0,10)):'')+' · tap to fly there</small></button>').join('');
 window.__todayEvents=data.events||[];
 earthInfoSet('<h3>🌍 Earth today</h3>'
  +'<p>Newest full picture of our whole Earth, from NASA\'s EPIC camera on the '
  +'DSCOVR satellite, far away between Earth and the Sun. It updates by itself — '
  +'you do nothing.</p>'
  +(data.epic?'<img class="todayimg" src="'+data.epic.url+'" alt="Newest full Earth picture from NASA EPIC" loading="lazy">'
   +'<div class="facts"><span>📷 Picture: '+esc(data.epic.date.slice(0,16))+' UTC</span>'
   +'<span class="agepill '+age.cls+'">'+(age.stale?'🔴 ':'🟢 ')+age.text+'</span></div>'
   :'<p>No EPIC picture right now.</p>')
  +'<div class="facts">'
  +(data.geoTs?'<span class="agepill '+(Date.now()-data.geoTs>3*3600000?'old':'ok')+'">☁️ Weather satellites: picture '+(Date.now()-data.geoTs>3*3600000?'🔴 ':'🟢 ')+agoStr(data.geoTs)+'</span>':'')
  +(data.viirsTs?'<span class="agepill '+(Date.now()-data.viirsTs>48*3600000?'old':'ok')+'">🛰️ NASA daily: '+new Date(data.viirsTs).toISOString().slice(0,10)+'</span>':'')
  +'</div>'
  +'<div class="uniactions"><button onclick="earthSetMode(\'map\');earthSetLayer(\'daily\')">'
  +'☁️ Clouds now — weather satellites, every 10 min</button>'
  +'<button class="ghost" onclick="earthSetMode(\'map\');earthSetLayer(\'recent\')">'
  +'🛰️ Recent — Sentinel-2, last 30 days, 10 m</button></div>'
  +'<p>Newest truth, simple: clouds are minutes old but soft (about 1 km). '
  +'Sentinel-2 is sharp (10 m) but days old. Street photos are sharpest '
  +'and oldest — flown about once a year. No free road gives a live '
  +'street camera; every picture here shows its real age.</p>'
  +'<p><b>Happening on Earth now</b> — real fires, storms and volcanoes NASA is '
  +'watching. Tap one and the map flies there.</p>'
  +'<div class="todayev">'+(evHtml||'<p>No open events from NASA right now.</p>')+'</div>'
  +'<p class="src">Pictures: NASA EPIC / DSCOVR. Events: NASA EONET. Clouds now: '
  +'GOES + Meteosat + Himawari weather satellites over NASA VIIRS yesterday. '
  +'Recent: Copernicus Sentinel-2 (ESA) via Microsoft Planetary Computer. Satellite pictures '
  +'are not live video — each one shows its real date. Old data is marked old, never today.</p>'
  +gpsPanelHtml(),true);
}
function earthTodayGo(i){
 const ev=(window.__todayEvents||[])[i];if(!ev)return;
 if(earthMode!=='map')earthSetMode('map');
 earthPin={lat:ev.lat,lon:ev.lon,name:ev.title};earthPlaceTz=null;
 earthFlyMap(ev.lat,ev.lon,7);
 placeInfo(ev.lat,ev.lon,ev.title);
}

function moonInfo(){
 earthInfoKeepHidden=true;
 const ph=moonPhase(new Date());
 earthInfoSet('<h3>🌙 The Moon — real NASA pictures</h3>'
  +'<p>Tonight the Moon is <b>'+ph.name+'</b> — '+Math.round(ph.illum*100)+'% lit, '
  +ph.age.toFixed(1)+' days old in its month. The dark seas are old lava plains. '
  +'The bright land is old, broken rock. Drag to turn it a little. Pinch to come close.</p>'
  +'<div class="facts"><span>☀️ Day up to 127°C</span><span>🌙 Night down to −173°C</span>'
  +'<span>Far: 384,400 km</span><span>Gravity: 6× weaker than Earth</span></div>'
  +'<div class="theory"><b>🪨 Rocks of the Moon</b><p>The dark plains are <b>basalt</b> — black lava rock, '
  +'like on Earth. The bright high land is <b>anorthosite</b> — pale rock from the Moon’s first crust. '
  +'Over everything lies <b>regolith</b> — grey dust and broken rock, made by billions of years of '
  +'space rocks hitting it. There is no wind and no rain, so footprints stay for millions of years.</p></div>'
  +uniQuran('Ya-Sin 36:39','And the moon — We have determined for it phases, until it returns [appearing] like the old date stalk.','The thin crescent truly looks like an old dried date stalk. The phases above are real math for today — the Moon’s lit face grows and shrinks as it orbits Earth every 29.5 days.')
  +uniQuran('Yunus 10:5','It is He who made the sun a shining light and the moon a derived light and determined for it phases…','Moonlight is derived light — sunlight reflected off grey rock. That is why the Moon is bright yet cold: it shines, but it does not burn.')
  +'<p class="src">Picture map: NASA Lunar Reconnaissance Orbiter (LRO), Moon Trek. '
  +'Phase: real math for today. Temperature: NASA. We always see the same face of the Moon.</p>'
  +gpsPanelHtml());
}

// ---------- secret GPS dots (encrypted on the phone) ----------
let gpsSharing=false,gpsWatchId=null,gpsMe=null,gpsOther=null,gpsLastPost=0,gpsKeyPromise=null,gpsDenied=false,gpsTimer=null;
let gpsWantFly=false,gpsWaiting=false,gpsRetried=false,gpsPostOkAt=0;
function gpsWish(){try{return localStorage.getItem('angi-gps-share')==='1';}catch(e){return false;}}
function gpsSetWish(on){try{on?localStorage.setItem('angi-gps-share','1'):localStorage.removeItem('angi-gps-share');}catch(e){}}
function gpsFresh(p){return p&&(Date.now()-p.ts)<5*60*1000;}
function b64enc(buf){let s='';const b=new Uint8Array(buf);
 for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s);}
function b64dec(s){const bin=atob(s);const b=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b;}
async function gpsKey(){
 if(gpsKeyPromise)return gpsKeyPromise;
 gpsKeyPromise=(async()=>{
  const code=savedCode();if(!code||!window.crypto||!crypto.subtle)return null;
  const enc=new TextEncoder();
  const base=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey(
   {name:'PBKDF2',salt:enc.encode('angi-sirin-gps-v1'),iterations:100000,hash:'SHA-256'},
   base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 })();
 return gpsKeyPromise;
}
async function gpsEncrypt(obj){
 const key=await gpsKey();if(!key)throw new Error('no key');
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,
  new TextEncoder().encode(JSON.stringify(obj)));
 return{iv:b64enc(iv),ct:b64enc(ct)};
}
async function gpsDecrypt(row){
 const key=await gpsKey();if(!key)throw new Error('no key');
 const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64dec(row.iv)},key,b64dec(row.ct));
 const o=JSON.parse(new TextDecoder().decode(pt));
 if(!isFinite(o.lat)||!isFinite(o.lon)||Math.abs(o.lat)>90||Math.abs(o.lon)>180)throw new Error('bad');
 return{lat:o.lat,lon:o.lon,acc:o.acc||null,alt:(o.alt!=null?o.alt:null),ts:o.ts||Date.now()};
}
function gpsIsOn(){return gpsSharing;} // Apple only when really asking/live; a saved wish alone shows Orange so a tap starts
function gpsPanelHtml(){
 const on=gpsIsOn();
 const otherOn=!!(gpsOther&&gpsFresh(gpsOther));
 let dist='';
 if(gpsMe&&otherOn)
  dist='<div class="grow">💗 <b>'+fmtDist(haversineKm(gpsMe.lat,gpsMe.lon,gpsOther.lat,gpsOther.lon))+'</b></div>';
 return '<div class="gpsbox" id="gpsBox">'
  +'<button class="gpsswitch'+(on?' on':'')+'" onclick="gpsPillTap()" aria-label="Apple or Orange">'
  +'<span class="sw"></span><span>'+(on?'🍎 Apple':'🍊 Orange')+'</span>'
  +(gpsSharing&&!gpsMe?'<span style="font-weight:700;color:#ffd76a">…</span>':'')
  +'</button>'
  +(otherOn?'<button class="gpsswitch" onclick="earthFlyOther()" aria-label="Apple"><span class="gpsdot live"></span>💗 🍎 Apple · '+agoStr(gpsOther.ts)+' · 🗺️</button>'
   :'<div class="grow"><span class="gpsdot"></span>💗 🍊 Orange</div>')
  +dist
  +(gpsDenied?'<div class="gpsnote">Blocked on this phone. Allow it in phone Settings, then tap 🍎 Apple.</div>':'')
  +'<div class="gpsnote">🔒 Only two phones. Locked with your secret code on this phone — '
  +'even the server cannot read it. Only the newest dot is kept, never a history. '
  +'It hides 5 minutes after 🍊 Orange or closing Angi, then it is deleted.</div></div>';
}
function gpsFlyToMe(){if(!gpsMe)return;if($('earthPage').hidden)openEarth('map');if(earthMode!=='map')earthSetMode('map');earthFlyMap(gpsMe.lat,gpsMe.lon,16);}
function gpsPillTap(){if(gpsSharing)gpsStop(true);else gpsStart(true);}
function gpsPillSync(){const pill=$('gpsPill');if(!pill)return;const open=((!$('universePage').hidden)||(!$('earthPage').hidden))&&!angiAnyPanelOpen();pill.hidden=!open;}
function gpsPillRefresh(){
 const pill=$('gpsPill');if(!pill)return;gpsPillSync();
 const on=gpsIsOn();
 pill.classList.toggle('on',on);
 pill.classList.toggle('wait',gpsWaiting&&!gpsMe);
 const t=$('gpsPillTxt');if(t)t.textContent=on?('🍎 Apple'+((gpsWaiting&&!gpsMe)||(gpsMe&&!gpsPostOkAt)?' …':'')):'🍊 Orange';
 const tb=$('gpsToolBtn');if(tb){tb.textContent=on?'🍎':'🍊';tb.classList.toggle('on',on);}
 const h=$('gpsPillHeart');if(h)h.hidden=!(gpsOther&&gpsFresh(gpsOther));
}
function gpsRefreshPanel(){
 gpsPillRefresh();
 // v103: sync the map dots FIRST and always. Before, a closed info panel
 // (no gpsBox in the page) returned early and her 💗 dot was received but
 // never drawn on the vector map — one phone saw, the other did not.
 try{mlSyncOverlays();}catch(e){}
 const box=$('gpsBox');if(!box||$('earthPage').hidden||!earthInfoOpen)return;
 const html=gpsPanelHtml();if(box.__html===html)return;
 const tmp=document.createElement('div');tmp.innerHTML=html;
 if(tmp.firstChild){tmp.firstChild.__html=html;box.replaceWith(tmp.firstChild);}
 const tb=$('gpsToolBtn');if(tb)tb.classList.toggle('on',gpsSharing);
}
// v96 mutual dots: a still phone may send no new GPS tick for minutes, so
// Apple must heartbeat its newest dot or the other phone loses it after 5
// minutes. Same timer polls the other dot in Solar/Galaxy too, not Earth only.
function gpsEnsureTimers(){
 if(gpsTimer)return;
 gpsTimer=setInterval(()=>{
  if(document.hidden)return;
  if(gpsSharing&&gpsMe)gpsPost();
  const sirinOpen=(($('universePage')&&!$('universePage').hidden)||($('earthPage')&&!$('earthPage').hidden));
  if(sirinOpen)gpsPoll();
 },20000);
}
async function gpsPost(force){
 if(!chatWho&&typeof restoreIdentity==='function')restoreIdentity();
 if(!gpsSharing||!gpsMe||!chatWho)return;
 if(Date.now()-(gpsMe.ts||0)>180000)return; // never heartbeat a stale fix as fresh
 if(!force&&Date.now()-gpsLastPost<7000)return;
 gpsLastPost=Date.now();
 try{const sealed=await gpsEncrypt({lat:gpsMe.lat,lon:gpsMe.lon,acc:gpsMe.acc,alt:gpsMe.alt,ts:Date.now()});
  await chatFetch('POST',{sender:chatWho,action:'gpsShare',iv:sealed.iv,ct:sealed.ct},null,8000);
  gpsPostOkAt=Date.now();
 }catch(e){gpsLastPost=0;/* weak signal: heartbeat/next tick retries at once, quietly */}
}
async function gpsPoll(){
 if(!chatWho&&typeof restoreIdentity==='function')restoreIdentity();
 if(!chatWho)return;
 try{const d=await chatFetch('GET',null,'gps=1',8000);
  let found=null,sameFar=null;
  for(const row of(d.gps||[])){
   let dec=null;
   try{dec=await gpsDecrypt(row);}catch(e){dec=null;}
   if(!dec)continue; // one bad row must never wipe a good dot
   // v103: freshness by SERVER time, not the sending phone's clock.
   // A phone clock a few minutes behind made its dot look dead to the
   // other phone while it still saw theirs — exactly one-way.
   const srv=row.updated_at?Date.parse(row.updated_at):NaN;
   if(isFinite(srv))dec.ts=srv;
   if(row.sender!==chatWho){if(!found||dec.ts>found.ts)found=dec;}
   else if(gpsSharing&&gpsMe&&gpsFresh(dec)
     &&haversineKm(gpsMe.lat,gpsMe.lon,dec.lat,dec.lon)>5){
    // Same name on both phones: the row is far from my own live dot,
    // so it can only be the other phone overwriting the shared row.
    sameFar=dec;
   }
  }
  const best=found||sameFar;
  gpsOther=best&&gpsFresh(best)?best:null;
  gpsRefreshPanel();
 }catch(e){}
}
function gpsOnPos(pos){
 gpsDenied=false;gpsWaiting=false;gpsRetried=false;
 gpsMe={lat:pos.coords.latitude,lon:pos.coords.longitude,
  acc:pos.coords.accuracy||null,alt:(pos.coords.altitude!=null?pos.coords.altitude:null),
  speed:(pos.coords.speed!=null?pos.coords.speed:null),
  heading:(pos.coords.heading!=null?pos.coords.heading:null),ts:Date.now()};
 if(gpsWantFly){gpsWantFly=false;gpsFlyToMe();gpsMeInfo();} // tapped Apple: fly to dot + full place details
 gpsPost();gpsRefreshPanel();
}
function gpsOnErr(err){
 if(err&&err.code===1){gpsDenied=true;gpsSharing=false;gpsWaiting=false;gpsWantFly=false;gpsMe=null;gpsSetWish(false);angiSafe(()=>chatFetch('POST',{sender:chatWho,action:'gpsOff'},null,8000));
  if(gpsWatchId!=null&&navigator.geolocation)navigator.geolocation.clearWatch(gpsWatchId);
  gpsWatchId=null;gpsRefreshPanel();
  if(!$('earthPage').hidden)earthInfoSet('<h3>🍊 Orange</h3>'+gpsPanelHtml());return;}
 // weak signal (code 2/3): one gentle low-accuracy retry, watch keeps trying
 if(!gpsMe&&!gpsRetried&&navigator.geolocation){gpsRetried=true;
  navigator.geolocation.getCurrentPosition(gpsOnPos,function(){},
   {enableHighAccuracy:false,maximumAge:300000,timeout:12000});}
 gpsRefreshPanel();
}
function gpsStart(fromTap){
 if(!navigator.geolocation){gpsDenied=true;gpsRefreshPanel();
  if(!$('earthPage').hidden)earthInfoSet('<h3>🍊 Orange</h3>'+gpsPanelHtml());return;}
 gpsSetWish(true);gpsSharing=true;gpsDenied=false;gpsRetried=false;gpsEnsureTimers();
 if(fromTap)gpsWantFly=true;
 if(gpsMe&&Date.now()-(gpsMe.ts||0)<120000){gpsWaiting=false;gpsPost(true);gpsRefreshPanel();
  if(gpsWantFly){gpsWantFly=false;gpsFlyToMe();gpsMeInfo();}
  if(gpsWatchId==null&&navigator.geolocation)gpsWatchId=navigator.geolocation.watchPosition(gpsOnPos,gpsOnErr,{enableHighAccuracy:true,maximumAge:10000,timeout:20000});
  return;}
 gpsWaiting=true;gpsRefreshPanel();
 // ask NOW (permission popup + first dot fast), then keep watching live
 navigator.geolocation.getCurrentPosition(gpsOnPos,gpsOnErr,
  {enableHighAccuracy:true,maximumAge:60000,timeout:15000});
 if(gpsWatchId!=null)return;
 gpsWatchId=navigator.geolocation.watchPosition(gpsOnPos,gpsOnErr,
  {enableHighAccuracy:true,maximumAge:10000,timeout:20000});
}
async function gpsStop(fromTap){
 gpsSetWish(false);gpsSharing=false;gpsWaiting=false;gpsWantFly=false;
 if(gpsWatchId!=null&&navigator.geolocation)navigator.geolocation.clearWatch(gpsWatchId);
 gpsWatchId=null;gpsMe=null;gpsPostOkAt=0;gpsRefreshPanel();
 try{await chatFetch('POST',{sender:chatWho,action:'gpsOff'},null,8000);}catch(e){}
}
function gpsToolTap(){
 if(gpsMe){ // fly to my dot
  gpsFlyToMe();
  gpsMeInfo();
 }else if(!gpsSharing){gpsStart(true);}
 else{gpsWantFly=true;gpsRefreshPanel();}
}
async function gpsMeInfo(){
 if(!gpsMe)return;
 const me=gpsMe;
 const extra=(me.acc?'🎯 Sure within about <b>'+Math.round(me.acc)+' m</b>':'')
  +(me.alt!=null?' · ⛰️ Height about <b>'+Math.round(me.alt)+' m</b>':'')
  +(me.speed!=null&&me.speed>0.5?' · 🚶 <b>'+(me.speed*3.6).toFixed(1)+' km/h</b>':'')
  +' · '+agoStr(me.ts);
 earthInfoSet('<h3>🍎 ●</h3><p>Finding every detail — country to street, and its history…</p>'
  +coordHtml(me.lat,me.lon,extra)+gpsPanelHtml(),true);
 const d=await fetchPlaceDetails(me.lat,me.lon);
 if($('earthPage').hidden||!gpsMe)return;
 earthInfoSet('<h3>🍎 '+(d.placeName?esc(d.placeName):'●')+'</h3>'
  +placeDetailsHtml(d)+coordHtml(me.lat,me.lon,extra)
  +'<p class="src">Place, street &amp; district: OpenStreetMap (Nominatim), general to smallest.'
  +(d.history?' History: Wikipedia, nearest article.':'')+'</p>'
  +gpsPanelHtml(),true);
}
async function gpsOtherInfo(){
 if(!gpsOther)return;
 const other=gpsOther;
 const dist=gpsMe?fmtDist(haversineKm(gpsMe.lat,gpsMe.lon,other.lat,other.lon)):null;
 const extra='<b>'+agoStr(other.ts)+'</b>'+(dist?' · 💗 <b>'+dist+'</b> from you':'')
  +(other.acc?' · 🎯 about '+Math.round(other.acc)+' m':'')
  +(other.alt!=null?' · ⛰️ about '+Math.round(other.alt)+' m':'');
 earthInfoSet('<h3>💗</h3><p>Finding every detail — country to street, and its history…</p>'
  +coordHtml(other.lat,other.lon,extra)
  +'<div class="uniactions"><button onclick="earthFlyOther()">🗺️ Fly there</button></div>'
  +gpsPanelHtml(),true);
 const d=await fetchPlaceDetails(other.lat,other.lon);
 if($('earthPage').hidden||!gpsOther)return;
 earthInfoSet('<h3>💗 '+(d.placeName?esc(d.placeName):'')+'</h3>'
  +placeDetailsHtml(d)+coordHtml(other.lat,other.lon,extra)
  +'<div class="uniactions"><button onclick="earthFlyOther()">🗺️ Fly there</button></div>'
  +'<p class="src">Place, street &amp; district: OpenStreetMap (Nominatim), general to smallest.'
  +(d.history?' History: Wikipedia, nearest article.':'')+'</p>'
  +gpsPanelHtml(),true);
}
function earthFlyOther(){if(!gpsOther)return;
 if(earthMode!=='map')earthSetMode('map');
 earthFlyMap(gpsOther.lat,gpsOther.lon,15);}
// Auto-resume: only if this phone already said yes before AND the browser
// permission is already granted. Never a surprise popup, never hidden.
async function gpsMaybeResume(){
 if(!gpsWish()||gpsSharing)return;
 // v103: iPhone Safari may not answer permissions.query for geolocation
 // (it throws or is missing). Before, that silently killed Apple after
 // any background/lock on her phone, while Android resumed fine — she
 // saw his dot, he never saw hers. Her saved wish means SHE tapped
 // 🍎 Apple herself before, so resume directly when we cannot ask.
 try{
  if(navigator.permissions&&navigator.permissions.query){
   const st=await navigator.permissions.query({name:'geolocation'});
   if(st.state==='granted')gpsStart(false);
   else if(st.state==='denied'){gpsDenied=true;gpsRefreshPanel();}
   else if(/iPhone|iPad|iPod/.test(navigator.userAgent||''))gpsStart(false);
   // Android 'prompt': wait quietly for their own tap
  }else gpsStart(false);
 }catch(e){gpsStart(false);}
}
// Lock / background: dots leave the screen at once, sharing pauses,
// server dot is deleted. The wish stays, so opening Angi resumes quietly.
function gpsHideNow(){
 if(gpsWatchId!=null&&navigator.geolocation)navigator.geolocation.clearWatch(gpsWatchId);
 gpsWatchId=null;
 const wasSharing=gpsSharing;gpsSharing=false;gpsWaiting=false;gpsWantFly=false;gpsMe=null;gpsOther=null;
 mlSyncOverlays();
 if(wasSharing&&chatWho){
  try{chatFetch('POST',{sender:chatWho,action:'gpsOff'},null,4000).catch(()=>{});}catch(e){}
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)gpsHideNow();
 else if(!$('earthPage').hidden||!$('universePage').hidden){gpsMaybeResume();gpsPoll();}
});

// ---------- realistic planet pictures (texture disc) ----------
const UNI_TEX={Mercury:'sirin-mercury',Venus:'sirin-venus',Earth:'sirin-earth-day',
 Mars:'sirin-mars',Jupiter:'sirin-jupiter',Saturn:'sirin-saturn',
 Uranus:'sirin-uranus',Neptune:'sirin-neptune'};
const uniTexCache={};
function uniTexture(name){
 if(uniTexCache[name])return uniTexCache[name];
 const file=UNI_TEX[name];if(!file)return null;
 const img=new Image();img.src='/assets/'+file+'.jpg';
 uniTexCache[name]=img;return img;
}
let ringTex=null,ringColors=null;
function uniRingTexture(){
 if(ringTex)return ringTex;
 ringTex=new Image();ringTex.src='/assets/sirin-saturn-ring.png';
 ringTex.onload=()=>{
  try{const cv=document.createElement('canvas');
   cv.width=ringTex.naturalWidth;cv.height=1;
   const ctx=cv.getContext('2d');
   ctx.drawImage(ringTex,0,0,cv.width,1);
   const data=ctx.getImageData(0,0,cv.width,1).data;
   ringColors=[];
   for(let x=0;x<cv.width;x++)
    ringColors.push([data[x*4],data[x*4+1],data[x*4+2],data[x*4+3]/255]);
  }catch(e){}
 };
 return ringTex;
}
function drawTexDisc(ctx,img,cx,cy,R,centerLon,centerLat){
 // equirect picture -> round world, column by column with latitude bands
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
 if(!iw)return;
 ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.clip();
 ctx.fillStyle='#0a0a20';ctx.fillRect(cx-R,cy-R,R*2,R*2);
 const step=Math.max(2,R/90),bands=14;
 const clat=earthRad(centerLat||0);
 for(let x=-R;x<R;x+=step){
  const dx=x/R,sinLon=dx;
  const lon=centerLon+earthDeg(Math.asin(Math.max(-1,Math.min(1,sinLon))));
  let u=((lon+180)%360+360)%360/360*iw;
  const chord=R*Math.sqrt(Math.max(0,1-dx*dx));
  const srcW=Math.max(1,iw*step/(2*Math.PI*R*Math.sqrt(Math.max(.08,1-dx*dx))));
  for(let b=0;b<bands;b++){
   const latTop=90-b*180/bands,latBot=90-(b+1)*180/bands;
   // screen y of a latitude at this column (orthographic, tilted centre)
   const yOf=lat=>{
    const la=earthRad(lat);
    const y=Math.sin(la)*Math.cos(clat)
     -Math.cos(la)*Math.cos(earthRad(lon-centerLon))*Math.sin(clat);
    return cy-y*R;};
   const y1=yOf(latTop),y2=yOf(latBot);
   const top=Math.min(y1,y2),h=Math.max(1,Math.abs(y2-y1));
   if(top>cy+chord||top+h<cy-chord)continue;
   ctx.drawImage(img,u,ih*b/bands,srcW,ih/bands,cx+x,top,step+1,h+1);
   if(u+srcW>iw)ctx.drawImage(img,u-iw,ih*b/bands,srcW,ih/bands,cx+x,top,step+1,h+1);
  }
 }
 // soft night edge + rim light
 const night=ctx.createLinearGradient(cx-R,cy,cx+R,cy);
 night.addColorStop(0,'rgba(0,0,20,0)');night.addColorStop(.74,'rgba(0,0,24,.14)');
 night.addColorStop(1,'rgba(0,0,18,.66)');
 ctx.fillStyle=night;ctx.fillRect(cx-R,cy-R,R*2,R*2);
 ctx.restore();
}


// --- v72: hug + heart rain, fonts, today summary (on-phone only),
// low-data mode, love counter. No external AI/API: summary is computed
// on this phone from loaded messages; private chat never leaves Angi. ---
let lowData=localStorage.getItem('angi-lowdata')==='1';
let lastCounts=null,hugCooldownUntil=0;
function pollMs(){return chatDegraded?30000:(lowData?15000:6000);}
function restartPoll(){schedulePoll();}
function photoMaxDim(){return lowData?900:1600;}
function photoMaxChars(){return lowData?250000:700000;}
function applyLowDataUI(){const m=$('chatMain');if(m)m.classList.toggle('lowdata',lowData);
 const l=$('lowDataLabel');if(l)l.textContent=lowData?'on':'off';}
function toggleLowData(){lowData=!lowData;localStorage.setItem('angi-lowdata',lowData?'1':'0');
 applyLowDataUI();applyWallpaper();applyChatSnow();applyAura();
 if(!$('chatMain').hidden)restartPoll();
 toast(lowData?'📉 Low data on — slower sync, photos load when tapped.':'📉 Low data off — full Angi.');}
// tap-to-load media (low-data lite payloads have no data until tapped)
const revealedMedia=new Set();
function photoBox(w,h,vw){vw=vw||390;const ar=(w>0&&h>0)?w/h:4/3;const maxW=Math.min(vw*0.78,340);const width=Math.round(Math.max(110,Math.min(maxW,420*ar)));return{ar,width,height:Math.round(width/ar)};}
function attachIcon(p){return p.t==='audio'?'🎵':p.t==='video'?'🎬':p.t==='voice'?'🎤':'📄';}
function attachMeta(p){const bits=[];if(p.dur)bits.push(AngiCore.formatDuration(p.dur));if(p.sz)bits.push(AngiCore.formatBytes(p.sz));return bits.join(' · ');}
function attachCardHtml(p,id,sending){
 const name=esc(p.n||(p.t==='audio'?'Music':p.t==='video'?'Video':p.t==='voice'?'Voice':'File'));
 const meta=attachMeta(p);
 let head='<span class="attachhead"><span class="attachico">'+attachIcon(p)+'</span><span class="attachname" dir="auto">'+name+'</span>'+(meta?'<span class="attachmeta">'+meta+'</span>':'')+'</span>';
 if(sending)return head+'<span class="phstate attachstate"><span class="phspin"></span>Sending…</span>';
 if(p.t==='audio'||p.t==='voice'){
  if(p.d)return head+'<audio class="attachplayer" controls preload="metadata" src="'+esc(safeData(p.d,'audio'))+'" onerror="voiceFail(this,'+id+')"></audio>';
  return head+'<button class="mediatap" onclick="revealMedia('+id+')">▶ Tap to load '+(p.t==='audio'?'music':'voice')+'</button>';
 }
 if(p.t==='video'){
  if(p.d)return head+'<video class="attachvideo" controls playsinline preload="metadata" '+(p.th?'poster="'+esc(safeData(p.th,'image'))+'" ':'')+'src="'+esc(safeData(p.d,'video'))+'"></video>';
  return head+(p.th?'<img class="attachposter" alt="video" src="'+esc(safeData(p.th,'image'))+'">':'')+'<button class="mediatap" onclick="revealMedia('+id+')">▶ Tap to load video</button>';
 }
 if(p.t==='file'){
  if(p.d&&/^data:/.test(p.d))return head+'<a class="attachdl" download="'+name+'" href="'+esc(p.d)+'">⬇ Download</a>';
  return head+'<button class="mediatap" onclick="revealMedia('+id+')">⬇ Tap to load file</button>';
 }
 return head;
}
function safeData(u,kind){return (typeof u==='string'&&new RegExp('^data:'+kind+'/').test(u))?u:'';}
function mediaInner(p,id){
 if(p.t==='photo'&&(p.th||p.d)){
  const has=p.w>0&&p.h>0,b=photoBox(p.w,p.h,Math.min(innerWidth||390,520));
  return '<span class="photowrap'+(has?'':' noar')+'" style="--pw:'+b.width+'px;--par:'+b.ar+'"><img loading="lazy" decoding="async" alt="photo" src="'+esc(safeData(p.th||p.d,'image'))+'" onload="photoLoaded(this)"></span>';}
 if(['audio','video','file','voice'].includes(p.t))return attachCardHtml(p,id,false);
 return '<button class="mediatap" onclick="revealMedia('+id+')">📷 Photo — tap to load</button>';}
// v124 📎 music/video/file. Honest limit: file <=2.8MB (base64 in DB
// row, Vercel request cap). No browser transcoding promise.
function mediaMeta(file,kind){return new Promise(res=>{
 if(kind!=='audio'&&kind!=='video'){res({});return;}
 const el=document.createElement(kind);const url=URL.createObjectURL(file);
 el.preload='metadata';el.muted=true;
 el.onloadedmetadata=()=>{const out={dur:Math.round(el.duration)||0,w:el.videoWidth||0,h:el.videoHeight||0};
  if(kind==='video'&&el.videoWidth){el.currentTime=Math.min(1,(el.duration||2)/2);
   el.onseeked=()=>{try{const c=document.createElement('canvas');const sc=Math.min(1,360/Math.max(el.videoWidth,el.videoHeight));
    c.width=Math.round(el.videoWidth*sc);c.height=Math.round(el.videoHeight*sc);
    c.getContext('2d').drawImage(el,0,0,c.width,c.height);out.th=c.toDataURL('image/jpeg',0.62);}catch(e){}
    URL.revokeObjectURL(url);res(out);};
   setTimeout(()=>{URL.revokeObjectURL(url);res(out);},2500);return;}
  URL.revokeObjectURL(url);res(out);};
 el.onerror=()=>{URL.revokeObjectURL(url);res({});};
 setTimeout(()=>res({}),4000);
 el.src=url;});}
async function sendAttachmentFile(f){
 const kind=AngiCore.attachmentKind(f.type,f.name);
 if(kind==='photo'){sendPhotoFile(f);return;}
 if(!AngiCore.attachmentOk(f.size)){
  toast('Too big: '+AngiCore.formatBytes(f.size)+'. Max here is 2.8 MB — send a shorter music/video or smaller file.');
  return;}
 const meta=await mediaMeta(f,kind);
 const r=new FileReader();
 r.onload=()=>{const payload={cid:AngiCore.newCid(),t:kind,d:r.result,
   n:String(f.name||'file').replace(/[<>"']/g,'').slice(0,100),sz:f.size,
   mime:String(f.type||'application/octet-stream').slice(0,60)};
  if(meta.dur)payload.dur=meta.dur;if(meta.w){payload.w=meta.w;payload.h=meta.h;}
  if(meta.th)payload.th=meta.th;
  if(disappearHrs)payload.exp=Date.now()+disappearHrs*3600000;
  makeTmpBubble(payload);queueSend(payload);};
 r.onerror=()=>toast('File could not be read on this phone.');
 r.readAsDataURL(f);}
function sendAttachment(input){const f=input.files[0];input.value='';if(f)sendAttachmentFile(f);}
function photoLoaded(img){try{const wrap=img.closest('.photowrap'),bub=img.closest('.msg.photo');if(wrap&&img.naturalWidth){const b=photoBox(img.naturalWidth,img.naturalHeight,Math.min(innerWidth||390,520));wrap.classList.remove('noar');wrap.style.setProperty('--par',b.ar);wrap.style.setProperty('--pw',b.width+'px');if(bub)bub.style.setProperty('--pw',b.width+'px');}}catch(e){}chatImgLoaded();}
function voiceFail(el,id){const d=document.createElement('div');d.className='voicefail';d.innerHTML='🎤 Voice could not play <button>Retry</button>';d.querySelector('button').onclick=()=>revealMedia(id);el.replaceWith(d);}
async function revealMedia(id){try{const d=await chatFetch('GET',null,'one='+id);
  if(d.message){revealedMedia.add(String(id));refreshMsg(d.message);return d.message;}}catch(e){toast('Could not load. Check internet.');}return null;}
// hug + heart rain
async function sendHug(){if(Date.now()<hugCooldownUntil){toast('🤗 Wait a few seconds, then hug again.');return;}
 hugCooldownUntil=Date.now()+4000;
 try{await chatFetch('POST',{sender:chatWho,action:'hug'});
  $('chatMenu').hidden=true;heartRain();toast('🤗 Hug sent to '+otherWho()+' ✿');}
 catch(e){hugCooldownUntil=0;toast('Hug did not send. Check internet.','Retry',sendHug);}}
function hugSeenKey(){return 'angi-hug-seen-'+chatWho;}
function applyHugs(hugs){if(!hugs||chatCovered())return; // celebrate only when chat is actually seen; unseen hug must not be marked seen behind Drawconst other=otherWho();const at=parseInt(hugs[other])||0;if(!at)return;
 const seen=parseInt(localStorage.getItem(hugSeenKey())||'0');
 if(at<=seen)return;
 localStorage.setItem(hugSeenKey(),String(at));
 // only a FRESH hug fires — never on every poll, never on reopen hours later
 if(Date.now()-at>60000||$('chatMain').hidden)return;
 try{if(navigator.vibrate)navigator.vibrate([90,60,90,60,180]);}catch(e){}
 heartRain();
 const card=$('hugCard');if(card){card.textContent=other+' sent you a hug 🤗';card.hidden=false;
  clearTimeout(card._t);card._t=setTimeout(()=>card.hidden=true,4200);}}
function heartRain(){const box=$('heartRain');if(!box)return;box.innerHTML='';box.hidden=false;
 const glyphs=['❤️','💗','🌸','✿','💖','🩷'];
 for(let i=0;i<26;i++){const s=document.createElement('span');
  s.textContent=glyphs[i%glyphs.length];
  s.style.left=(Math.random()*96)+'%';
  s.style.fontSize=(16+Math.random()*22)+'px';
  s.style.animationDuration=(2.2+Math.random()*1.8)+'s';
  s.style.animationDelay=(Math.random()*0.7)+'s';
  box.appendChild(s);}
 clearTimeout(box._t);box._t=setTimeout(()=>{box.hidden=true;box.innerHTML='';},5200);}
// fonts (system stacks only — nothing downloads, works in low-data too)
const FONTS={
 clean:{label:'Clean',stack:'-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif'},
 elegant:{label:'Elegant',stack:'Georgia,"Playfair Display","Times New Roman",serif'},
 soft:{label:'Soft rounded',stack:'ui-rounded,"SF Pro Rounded","Segoe UI",system-ui,sans-serif'},
 hand:{label:'Handwritten',stack:'"Segoe Script","Bradley Hand","Comic Sans MS",cursive'},
 classic:{label:'Classic',stack:'"Palatino Linotype",Palatino,Georgia,serif'}};
const FONT_SIZES={s:'14px',m:'15.5px',l:'17.5px'};
function curFont(){const f=localStorage.getItem('angi-font');return FONTS[f]?f:'clean';}
function curFontSize(){const s=localStorage.getItem('angi-fontsize');return FONT_SIZES[s]?s:'m';}
function applyFont(){const r=document.documentElement.style;
 r.setProperty('--chatfont',FONTS[curFont()].stack);
 r.setProperty('--chatfs',FONT_SIZES[curFontSize()]);
 document.querySelectorAll('#fontGrid .fontopt').forEach(b=>b.classList.toggle('on',b.dataset.font===curFont()));
 document.querySelectorAll('[data-fsize]').forEach(b=>b.classList.toggle('on',b.dataset.fsize===curFontSize()));}
function buildFontGrid(){const g=$('fontGrid');if(!g||g.children.length)return;
 g.innerHTML=Object.keys(FONTS).map(k=>{const st=FONTS[k].stack.replace(/"/g,"'");
  return '<button class="fontopt" data-font="'+k+'" onclick="setFont(\''+k+'\')">'
  +'<span class="faa" style="font-family:'+st+'">Aa</span>'
  +'<span class="fname">'+FONTS[k].label+'<span class="fprev" style="font-family:'+st+'">Beautiful words for you ✿</span></span></button>';}).join('');}
function toggleFont(){buildFontGrid();applyFont();const p=openOnlyPanel('fontPanel');
 if(!p.hidden){$('chatMenu').hidden=true;$('summaryPanel').hidden=true;}}
function setFont(k){if(!FONTS[k])return;localStorage.setItem('angi-font',k);applyFont();
 toast('Aa Font: '+FONTS[k].label+' ✿');}
function setFontSize(s){if(!FONT_SIZES[s])return;localStorage.setItem('angi-fontsize',s);applyFont();}
// love counter (real server totals)
function applyCounts(c){if(!c)return;lastCounts=c;const el=$('loveLine');if(!el)return;
 let days=1;if(c.first_at){days=Math.max(1,Math.floor((Date.now()-new Date(c.first_at).getTime())/86400000)+1);}
 el.textContent='💗 Day '+days+' together · '+(c.total||0)+' messages · '+(c.photos||0)+' photos';
 const pd=$('profDays'),pm2=$('profMsgs'),pp=$('profPhotos');
 if(pd)pd.textContent=days;if(pm2)pm2.textContent=c.total||0;if(pp)pp.textContent=c.photos||0;}
async function refreshLove(){try{const d=await chatFetch('GET',null,'after='+chatLast+'&counts=1');
 applyCounts(d.counts);applyHugs(d.hugs);}catch(e){}}
// today summary — computed ON THIS PHONE, no API, nothing sent anywhere
function toggleSummary(){const p=openOnlyPanel('summaryPanel');
 if(!p.hidden){$('chatMenu').hidden=true;$('fontPanel').hidden=true;renderSummary();}}
function todaySummaryData(){
 const now=new Date();const sameDay=d=>d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()&&d.getDate()===now.getDate();
 const msgs=Object.values(msgStore).filter(m=>sameDay(new Date(m.created_at)))
  .sort((a,b)=>parseInt(a.id)-parseInt(b.id));
 const by={Zain:0,Angi:0};let photos=0,voices=0,texts=0,longest=null;const emojis={};
 for(const m of msgs){if(by[m.sender]!=null)by[m.sender]++;
  let p=null;try{p=JSON.parse(m.body);}catch(e){}
  if(p&&p.t==='photo')photos++;else if(p&&p.t==='voice')voices++;
  else{texts++;const t=p&&p.t==='text'?String(p.d||''):String(m.body||'');
   if(!longest||t.length>longest.len)longest={sender:m.sender,len:t.length,text:t};
   const found=t.match(/\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*/gu)||[];
   for(const e of found)emojis[e]=(emojis[e]||0)+1;}}
 const topEmojis=Object.entries(emojis).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]+' ×'+x[1]).join('  ');
 return{total:msgs.length,by,photos,voices,texts,longest,topEmojis,
  first:msgs.length?new Date(msgs[0].created_at):null,
  last:msgs.length?new Date(msgs[msgs.length-1].created_at):null,
  drawToday:lastCounts&&lastCounts.draw_today!=null?lastCounts.draw_today:null};}
function renderSummary(){const s=todaySummaryData();const other=otherWho();
 const time=d=>d?d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'—';
 const moodLine='You: '+moodLabel(myMood)+' · '+other+': '+moodLabel(herMood);
 let warm;
 if(s.total===0)warm='A quiet day so far. One small word can open it ✿';
 else if(s.total<10)warm='A gentle day — '+s.total+' messages between two hearts ✿';
 else if(s.total<40)warm='A warm day. You two talked '+s.total+' times today ✿';
 else warm='A full, alive day — '+s.total+' messages. Your little world is busy ✿';
 const rows=[
  ['Messages today',s.total+'  (Zain '+s.by.Zain+' · Angi '+s.by.Angi+')'],
  ['Photos & notes',s.photos],
  ['Voice messages',s.voices],
  ['Draw lines today',s.drawToday==null?'—':s.drawToday],
  ['First word',time(s.first)],['Last word',time(s.last)],
  ['Moods',moodLine],
  ['Most used',s.topEmojis||'—'],
  ['Longest message',s.longest?(s.longest.sender+', '+s.longest.len+' letters'):'—']];
 $('summaryBody').innerHTML='<h3>✨ Today in your little world</h3>'
  +rows.map(r=>'<div class="srow"><span>'+esc(r[0])+'</span><span>'+esc(String(r[1]))+'</span></div>').join('')
  +'<div class="swarm">'+esc(warm)+'</div>'
  +'<div class="snote">Private summary, made on this phone only. No AI company, no API — your chat never leaves Angi.</div>';}

async function reactMsg(id,emoji){closeActions();try{emojiTouchRecent(emoji);}catch(_){}try{const d=await chatFetch('POST',{sender:chatWho,action:'react',id,emoji});refreshMsg(d.message);}catch(e){}}
function reactHtml(p){if(!p.react)return'';const vals=Object.values(p.react);return vals.length?'<div class="reactline">'+vals.map(esc).join(' ')+'</div>':'';}


// lock
async function hashPin(pin){try{if(window.crypto&&crypto.subtle){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('angi-pin-'+pin));return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');}}catch(e){}
 let h=5381;const str='angi-pin-'+pin;for(let i=0;i<str.length;i++)h=((h<<5)+h+str.charCodeAt(i))>>>0;return 'fb'+h.toString(16);}
async function setPin(){try{$('chatMenu').hidden=true;const cur=localStorage.getItem('angi-pin-hash');
 if(cur){const old=await pinAsk('Enter current PIN',null,{verify:async p=>(await hashPin(p))===cur,wrong:'Wrong PIN — try again ✿'});if(old===null)return;}
 const pin=await pinAsk('Choose new 4-digit PIN',cur?'Remove lock':null);
 if(pin===null)return;if(pin===''){localStorage.removeItem('angi-pin-hash');toast('Chat lock removed.');return;}
 const again=await pinAsk('Enter new PIN again',null,{verify:p=>p===pin,wrong:'PINs did not match — try again ✿'});if(again===null)return;
 localStorage.setItem('angi-pin-hash',await hashPin(pin));toast('🔐 Chat lock is on. It asks before Our chat opens.');}catch(e){toast('PIN error: '+e.message);}}
async function checkPin(){try{const h=localStorage.getItem('angi-pin-hash');if(!h)return true;
 const pin=await pinAsk('🔐 Enter PIN for Our chat','Forgot PIN?',{verify:async p=>(await hashPin(p))===h,wrong:'Wrong PIN — try again ✿'});
 if(pin===null)return false;if(pin==='')return 'forgot';return true;}catch(e){toast('PIN error: '+e.message);return false;}}
// gallery
function galleryRender(){const g=$('galleryGrid');if(!g)return;
 const photos=Object.values(msgStore).filter(m=>{try{const p=JSON.parse(m.body);return p.t==='photo'&&(p.d||p.th);}catch(e){return false;}})
  .sort((a,b)=>parseInt(a.id)-parseInt(b.id));
 g.innerHTML=photos.length?photos.slice(-60).map(m=>{const p=JSON.parse(m.body);
  return '<img loading="lazy" decoding="async" src="'+esc(safeData(p.th||p.d,'image'))+'" onclick="galleryTap('+m.id+')" style="width:100%;height:110px;object-fit:cover;border-radius:12px;cursor:pointer">';}).join(''):'<p>No photos yet.</p>';}
async function galleryTap(id){const m=msgStore[id];if(!m)return;
 try{const p=JSON.parse(m.body);if(p.d){openViewer(p.d);return;}
  const mm=await revealMedia(id);openViewer(JSON.parse(mm.body).d);}catch(e){toast('Photo did not load. Check internet.');}}
async function openGallery(){$('galleryPanel').hidden=false;$('chatMenu').hidden=true;galleryRender();
 // v125: gallery must not depend on which messages happen to be loaded —
 // fetch a wider window (thumbnails travel, full photo loads on tap).
 try{const d=await chatFetch('GET',null,'after=0&limit=200&mediaRecent=8',15000);
  (d.messages||[]).forEach(m=>{msgStore[m.id]=normalizeMsg(m);});galleryRender();}catch(e){}}
// translate + read aloud
async function translateMsg(id){closeActions();const m=msgStore[id];const text=msgText(m);const isDari=/[\u0600-\u06FF]/.test(text);
 try{const r=await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(text)+'&langpair='+(isDari?'fa|en':'en|fa'));const d=await r.json();
 toast((isDari?'English: ':'Dari: ')+(d.responseData&&d.responseData.translatedText||'could not translate'));}catch(e){toast('Translate needs internet.');}}
function readAloud(id){closeActions();const text=msgText(msgStore[id]);const u=new SpeechSynthesisUtterance(text);u.lang=/[\u0600-\u06FF]/.test(text)?'fa-IR':'en-US';u.rate=.92;speechSynthesis.cancel();speechSynthesis.speak(u);}
// pinned
async function pinMsg(id){closeActions();try{await chatFetch('POST',{sender:chatWho,action:'pin',id});toast('📌 Pinned for both.');pollChat();}catch(e){toast('Pin did not save. Check internet.','Retry',()=>pinMsg(id));}}
// disappearing
let disappearHrs=parseInt(localStorage.getItem('angi-disappear')||'0');
function toggleDisappear(){const opts=[0,1,24,168];disappearHrs=opts[(opts.indexOf(disappearHrs)+1)%opts.length];localStorage.setItem('angi-disappear',String(disappearHrs));updDis();}
function updDis(){const el=$('disLabel');if(el)el.textContent=disappearHrs===0?'off':disappearHrs===1?'1 hour':disappearHrs===24?'1 day':'7 days';}


let pinnedFetchId=null;
function applyPinned(id){const bar=$('pinnedBar');if(!id){bar.hidden=true;return;}
 if(!msgStore[id]){bar.hidden=true;
  // v125: pinned message may be older than the loaded window — fetch it.
  if(pinnedFetchId!==String(id)){pinnedFetchId=String(id);
   chatFetch('GET',null,'one='+id,10000).then(d=>{if(d.message){msgStore[d.message.id]=normalizeMsg(d.message);applyPinned(id);}}).catch(()=>{});}
  return;}
 bar.hidden=false;$('pinnedText').textContent=msgStore[id].sender+': '+msgText(msgStore[id]).slice(0,80);}


['pinPad','toast','askBox','chatOpenCard'].forEach(id=>{const el=document.getElementById(id);if(el)document.body.appendChild(el);});
let pinResolve=null,pinEntered='',pinOpts=null,pinBusy=false,pinLongTimer=null,pinLongFired=false;
// v70: wrong PIN shakes + clears IN THE SAME pad and he retries immediately —
// no closing/reopening the section, unlimited calm retries, ⌫ deletes one
// digit, long-press ⌫ clears all. Validator runs inside the pad.
function pinAsk(title,alt,opts){return new Promise(res=>{if(pinResolve){const old=pinResolve;pinResolve=null;old(null);}pinResolve=res;pinOpts=opts||null;pinBusy=false;pinEntered='';$('pinTitle').textContent=title;pinSay('');updPinDots();
 const k=$('pinKeys');k.innerHTML=[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(n=>{
  if(n==='')return '<button class="pinghost" aria-hidden="true" tabindex="-1"></button>';
  if(n==='⌫')return '<button class="pinback" aria-label="Delete last number" onclick="pinKey(\'⌫\')" onpointerdown="pinBackDown()" onpointerup="pinBackUp()" onpointerleave="pinBackUp()" oncontextmenu="return false">⌫</button>';
  return '<button onclick="pinKey(\''+n+'\')">'+n+'</button>';}).join('');
 const a=$('pinAlt');a.hidden=!alt;a.textContent=alt||'';
 $('pinPad').hidden=false;});}
function pinSay(t){const el=$('pinMsg');if(el)el.textContent=t||'';}
function pinDone(v){$('pinPad').hidden=true;pinOpts=null;pinBusy=false;const r=pinResolve;pinResolve=null;if(r)r(v);}
function pinAltTap(){pinDone('');}
function updPinDots(){const d=$('pinDots');if(!d)return;d.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('on',i<pinEntered.length));}
function pinBackDown(){pinLongFired=false;clearTimeout(pinLongTimer);pinLongTimer=setTimeout(()=>{pinLongFired=true;pinEntered='';pinSay('');updPinDots();},450);}
function pinBackUp(){clearTimeout(pinLongTimer);}
async function pinKey(n){if(pinBusy)return;
 if(n==='⌫'){if(pinLongFired){pinLongFired=false;return;}pinEntered=pinEntered.slice(0,-1);pinSay('');updPinDots();return;}
 if(n===''||pinEntered.length>=4)return;
 pinEntered+=n;pinSay('');updPinDots();
 if(pinEntered.length<4)return;
 const v=pinEntered;
 if(pinOpts&&pinOpts.verify){pinBusy=true;let ok=false;try{ok=await pinOpts.verify(v);}catch(e){ok=false;}pinBusy=false;
  if(!ok){const d=$('pinDots');d.classList.remove('shake');void d.offsetWidth;d.classList.add('shake');
   pinEntered='';updPinDots();pinSay((pinOpts&&pinOpts.wrong)||'Wrong PIN — try again ✿');return;}}
 pinDone(v);}
function pinCancel(){pinDone(null);}
document.addEventListener('keydown',e=>{const pad=$('pinPad');if(!pad||pad.hidden)return;
 if(/^[0-9]$/.test(e.key))pinKey(e.key);
 else if(e.key==='Backspace'){e.preventDefault();pinKey('⌫');}
 else if(e.key==='Escape')pinCancel();});


let toastTimer=null;
function toast(msg,actionLabel,actionFn){const t=$('toast');t.innerHTML='';const sp=document.createElement('span');sp.textContent=msg;t.appendChild(sp);
 if(actionLabel&&actionFn){const b=document.createElement('button');b.className='retry';b.textContent=actionLabel;b.onclick=()=>{t.hidden=true;actionFn();};t.appendChild(b);}
 t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,actionLabel?9000:3200);}
let askResolve=null;
function askBox(msg){return new Promise(res=>{if(askResolve){const p=askResolve;askResolve=null;p(false);}askResolve=res;$('askText').textContent=msg;$('askBox').hidden=false;});}
function askDone(v){$('askBox').hidden=true;const r=askResolve;askResolve=null;if(r)r(v);}


function instantLock(){if(typeof gpsHideNow==='function')gpsHideNow();exitChat();toast('🔒 Locked');}
let pickerOpen=false,hiddenAt=0;
document.querySelectorAll('input[type=file]').forEach(i=>{i.addEventListener('click',()=>{pickerOpen=true;setTimeout(()=>pickerOpen=false,120000);});i.addEventListener('change',()=>{pickerOpen=false;});});
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=Date.now();}else if(hiddenAt&&Date.now()-hiddenAt>180000&&!pickerOpen&&!$('chatMain').hidden&&localStorage.getItem('angi-pin-hash'))closeChatPage();});
let shakeLast=0;
window.addEventListener('devicemotion',e=>{const a=e.accelerationIncludingGravity;if(!a)return;const m=Math.abs(a.x)+Math.abs(a.y)+Math.abs(a.z);if(m>38&&Date.now()-shakeLast>2000){shakeLast=Date.now();if(!$('chatMain').hidden)instantLock();}});


function deleteForMe(id){closeActions();hiddenSet().add(String(id));localStorage.setItem('angi-hidden',JSON.stringify([...hiddenCache].slice(-500)));const el=msgEls[id];if(el){el.remove();delete msgEls[id];}toast('Deleted for you');}



// --- v72: full emoji categories (Recent, Smileys, People, Animals,
// Food & fruits, Travel, Activities, Objects, Symbols, Flags) ---
const EMOJI_CATS=[
 {id:'favorites',icon:'❤️',label:'Favorites',list:''},
 {id:'recent',icon:'🕘',label:'Recent',list:''},
 {id:'smileys',icon:'😀',label:'Smileys',list:'😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 ☹️ 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🤭 🤫 🤥 😶 😐 😑 😬 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😵 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🤑 🤠 😈 👿 👹 👺 🤡 💩 👻 💀 ☠️ 👽 👾 🤖 🎃 😺 😸 😹 😻 😼 😽 🙀 😿 😾 🫠 🫡 🫥 🫤 🥹 🫣'},
 {id:'people',icon:'👋',label:'People',list:'👋 🤚 🖐️ ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ 🫵 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 🦾 🦵 🦶 👂 🦻 👃 🧠 🫀 👀 👁️ 👅 👄 🫦 👶 🧒 👦 👧 🧑 👱 👨 🧔 👩 🧓 👴 👵 🙍 🙎 🙅 🙆 💁 🙋 🧏 🙇 🤦 🤷 👮 🕵️ 💂 🥷 👷 🤴 👸 👳 👲 🧕 🤵 👰 🤰 🤱 👼 🎅 🤶 🦸 🦹 🧙 🧚 🧛 🧜 🧝 🧞 🧟 💆 💇 🚶 🧍 🧎 🏃 💃 🕺 👯 🧖 🧗 🤺 🏇 ⛷️ 🏂 🏌️ 🏄 🚣 🏊 ⛹️ 🏋️ 🚴 🚵 🤸 🤼 🤽 🤾 🤹 🧘 🛀 🛌 👭 👫 👬 💏 💑 👪 🗣️ 👤 👥 🫂'},
 {id:'animals',icon:'🐶',label:'Animals',list:'🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐻‍❄️ 🐨 🐯 🦁 🐮 🐷 🐽 🐸 🐵 🙈 🙉 🙊 🐒 🐔 🐧 🐦 🐤 🐣 🐥 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🪱 🐛 🦋 🐌 🐞 🐜 🪰 🪲 🪳 🦟 🦗 🕷️ 🕸️ 🦂 🐢 🐍 🦎 🦖 🦕 🐙 🦑 🦐 🦞 🦀 🐡 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐅 🐆 🦓 🦍 🦧 🐘 🦛 🦏 🐪 🐫 🦒 🦘 🦬 🐃 🐂 🐄 🐎 🐖 🐏 🐑 🦙 🐐 🦌 🐕 🐩 🦮 🐕‍🦺 🐈 🐈‍⬛ 🪶 🐓 🦃 🦤 🦚 🦜 🦢 🦩 🕊️ 🐇 🦝 🦨 🦡 🦫 🦦 🦥 🐁 🐀 🐿️ 🦔 🐾 🐉 🐲 🌸 🌹 🌺 🌻 🌼 🌷 🥀 💐 🌱 🌲 🌳 🌴 🌵 🌾 🌿 🍀 🍁 🍂 🍃 🍄 🪴 🎄'},
 {id:'food',icon:'🍎',label:'Food & fruits',list:'🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶️ 🫑 🌽 🥕 🫒 🧄 🧅 🥐 🥯 🍞 🥖 🥨 🧀 🥚 🍳 🧈 🥞 🧇 🥓 🥩 🍗 🍖 🦴 🌭 🍔 🍟 🍕 🫓 🥪 🥙 🧆 🌮 🌯 🫔 🥗 🥘 🫕 🥫 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🦪 🍤 🍙 🍚 🍘 🍥 🥠 🥮 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🌰 🥜 🍯 🥛 🍼 🫖 ☕ 🍵 🧃 🥤 🧋 🍶 🧊 🥄 🍴 🍽️ 🥣 🥡 🥢 🧂'},
 {id:'travel',icon:'✈️',label:'Travel',list:'🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🏍️ 🛵 🚲 🛴 🛹 🚏 🛣️ 🛤️ 🚦 🚥 🗺️ 🗿 🗽 🗼 🏰 🏯 🏟️ 🎡 🎢 🎠 ⛲ ⛱️ 🏖️ 🏝️ 🏜️ 🌋 ⛰️ 🏔️ 🗻 🏕️ ⛺ 🏠 🏡 🏘️ 🏚️ 🏗️ 🏭 🏢 🏬 🏣 🏤 🏥 🏦 🏨 🏪 🏫 🏩 💒 🏛️ ⛪ 🕌 🕍 🛕 ⛩️ 🕋 ⛲ ⛺ 🌁 🌃 🏙️ 🌄 🌅 🌆 🌇 🌉 ♨️ 🎑 🛫 🛬 🛩️ 💺 🚁 🚟 🚠 🚡 🛰️ 🚀 🛸 🛶 ⛵ 🚤 🛥️ 🛳️ ⛴️ 🚢 ⚓ 🪝 ⛽ 🚧 🚨'},
 {id:'activities',icon:'⚽',label:'Activities',list:'⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🥏 🎱 🪀 🏓 🏸 🏒 🏑 🥍 🏏 🪃 🥅 ⛳ 🪁 🏹 🎣 🤿 🥊 🥋 🎽 🛹 🛼 🛷 ⛸️ 🥌 🎿 ⛷️ 🏂 🪂 🏋️ 🤼 🤸 ⛹️ 🤺 🤾 🏌️ 🏇 🧘 🏄 🏊 🚣 🧗 🚵 🚴 🤹 🎭 🩰 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🪘 🎷 🎺 🪗 🎸 🪕 🎻 🎲 ♟️ 🎯 🎳 🎮 🎰 🧩'},
 {id:'objects',icon:'💡',label:'Objects',list:'⌚ 📱 📲 💻 ⌨️ 🖥️ 🖨️ 🖱️ 💽 💾 💿 📀 📷 📸 📹 🎥 📽️ 🎞️ 📞 ☎️ 📟 📠 📺 📻 🎙️ 🎚️ 🎛️ 🧭 ⏰ ⏱️ ⏲️ 🕰️ ⌛ ⏳ 📡 🔋 🪫 🔌 💡 🔦 🕯️ 🪔 🧯 🛢️ 💸 💵 💴 💶 💷 🪙 💰 💳 💎 ⚖️ 🪜 🧰 🔧 🔨 ⚒️ 🛠️ ⛏️ 🪓 🪚 🔩 ⚙️ 🪤 🧱 ⛓️ 🧲 🔫 💣 🧨 🪓 🔪 🗡️ ⚔️ 🛡️ 🚬 ⚰️ 🪦 ⚱️ 🏺 🔮 📿 🧿 💈 ⚗️ 🔭 🔬 🕳️ 🩹 🩺 💊 💉 🩸 🧬 🦠 🧫 🧪 🌡️ 🧹 🪠 🧺 🧻 🚽 🚰 🚿 🛁 🛀 🧼 🪥 🪒 🧽 🪣 🧴 🛎️ 🔑 🗝️ 🚪 🪑 🛋️ 🛏️ 🧸 🪆 🖼️ 🪞 🪟 🎁 🎈 🎉 🎊 🪅 🧧 ✉️ 📩 📨 📧 💌 📥 📤 📦 🏷️ 📪 📫 📬 📭 📮 📯 📜 📃 📄 📑 🧾 📊 📈 📉 🗒️ 🗓️ 📆 📅 🗑️ 📇 🗃️ 🗳️ 🗄️ 📋 📁 📂 🗂️ 🗞️ 📰 📓 📔 📒 📕 📗 📘 📙 📚 📖 🔖 🧷 🔗 📎 🖇️ 📐 📏 🧮 📌 📍 ✂️ 🖊️ 🖋️ ✒️ 🖌️ 🖍️ 📝 ✏️ 🔍 🔎 🔏 🔐 🔒 🔓'},
 {id:'symbols',icon:'💟',label:'Symbols',list:'❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ☮️ ✝️ ☪️ 🕉️ ☸️ ✡️ 🔯 🕎 ☯️ ☦️ 🛐 ⛎ ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓ 🆔 ⚛️ 🉑 ☢️ ☣️ 📴 📳 🈶 🈚 🈸 🈺 🈷️ ✴️ 🆚 💮 🉐 ㊙️ ㊗️ 🈴 🈵 🈹 🈲 🅰️ 🅱️ 🆎 🆑 🅾️ 🆘 ❌ ⭕ 🛑 ⛔ 📛 🚫 💯 💢 ♨️ 🚷 🚯 🚳 🚱 🔞 📵 🚭 ❗ ❕ ❓ ❔ ‼️ ⁉️ 🔅 🔆 〽️ ⚠️ 🚸 🔱 ⚜️ 🔰 ♻️ ✅ 🈯 💹 ❇️ ✳️ ❎ 🌐 💠 Ⓜ️ 🌀 💤 🏧 🚾 ♿ 🅿️ 🈳 🈂️ 🛂 🛃 🛄 🛅 🚹 🚺 🚼 ⚧️ 🚻 🚮 🎦 📶 🈁 🔣 ℹ️ 🔤 🔡 🔠 🆖 🆗 🆙 🆒 🆕 🆓 0️⃣ 1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ 🔟 🔢 #️⃣ *️⃣ ⏏️ ▶️ ⏸️ ⏯️ ⏹️ ⏺️ ⏭️ ⏮️ ⏩ ⏪ ⏫ ⏬ ◀️ 🔼 🔽 ➡️ ⬅️ ⬆️ ⬇️ ↗️ ↘️ ↙️ ↖️ ↕️ ↔️ ↪️ ↩️ ⤴️ ⤵️ 🔀 🔁 🔂 🔄 🔃 🎵 🎶 ➕ ➖ ➗ ✖️ ♾️ 💲 💱 ™️ ©️ ®️ 〰️ ➰ ➿ 🔚 🔙 🔛 🔝 🔜 ✔️ ☑️ 🔘 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟤 🔺 🔻 🔸 🔹 🔶 🔷 🔳 🔲 ▪️ ▫️ ◾ ◽ ◼️ ◻️ 🟥 🟧 🟨 🟩 🟦 🟪 ⬛ ⬜ 🟫 🔈 🔇 🔉 🔊 🔔 🔕 📣 📢 💬 💭 🗯️ ♠️ ♣️ ♥️ ♦️ 🃏 🎴 🀄 🕐 🕑 🕒 🕓 🕔 🕕 🕖 🕗 🕘 🕙 🕚 🕛 🌙 ⭐ 🌟 ✨ ⚡ ☀️ 🌤️ ⛅ 🌥️ ☁️ 🌦️ 🌧️ ⛈️ 🌩️ 🌨️ ❄️ ☃️ ⛄ 🌬️ 💨 🌪️ 🌫️ 🌈 ☂️ ☔ 💧 💦 🌊 🔥'},
 {id:'flags',icon:'🏳️',label:'Flags',list:'🏳️ 🏴 🏁 🚩 🏳️‍🌈 🏳️‍⚧️ 🏴‍☠️ 🇦🇫 🇮🇷 🇵🇰 🇮🇳 🇹🇷 🇸🇦 🇦🇪 🇶🇦 🇰🇼 🇮🇶 🇸🇾 🇱🇧 🇯🇴 🇪🇬 🇱🇾 🇲🇦 🇩🇿 🇹🇳 🇾🇪 🇴🇲 🇧🇭 🇵🇸 🇮🇱 🇨🇳 🇯🇵 🇰🇷 🇹🇭 🇻🇳 🇮🇩 🇲🇾 🇸🇬 🇵🇭 🇧🇩 🇳🇵 🇱🇰 🇲🇲 🇰🇭 🇱🇦 🇲🇳 🇰🇿 🇺🇿 🇹🇲 🇹🇯 🇰🇬 🇦🇿 🇬🇪 🇦🇲 🇷🇺 🇺🇦 🇧🇾 🇵🇱 🇩🇪 🇫🇷 🇮🇹 🇪🇸 🇵🇹 🇳🇱 🇧🇪 🇨🇭 🇦🇹 🇸🇪 🇳🇴 🇩🇰 🇫🇮 🇮🇪 🇬🇧 🇺🇸 🇨🇦 🇲🇽 🇧🇷 🇦🇷 🇨🇱 🇨🇴 🇵🇪 🇿🇦 🇳🇬 🇰🇪 🇪🇹 🇬🇭 🇦🇺 🇳🇿'}
];
let emojiCat='smileys';
function emojiListGet(key){try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'):[];}catch(e){return[];}}
function emojiRecent(){return emojiListGet('angi-emoji-recent');}
function emojiFavorites(){return emojiListGet('angi-emoji-favorites');}
function emojiRecentAdd(list,e){return [e,...(list||[]).filter(x=>x!==e)].slice(0,24);}
function emojiFavToggleList(list,e){return (list||[]).includes(e)?list.filter(x=>x!==e):[e,...(list||[])].slice(0,48);}
function emojiTouchRecent(e){try{localStorage.setItem('angi-emoji-recent',JSON.stringify(emojiRecentAdd(emojiRecent(),e)));}catch(_){}}
function toggleEmojiFav(e,ev){if(ev){ev.preventDefault();ev.stopPropagation();}
 try{const favs=emojiFavToggleList(emojiFavorites(),e);
  localStorage.setItem('angi-emoji-favorites',JSON.stringify(favs));
  toast(favs.includes(e)?'❤️ Saved to favorites':'Removed from favorites');}catch(_){}
 Object.keys(emojiGridCache).forEach(k=>delete emojiGridCache[k]);renderEmoji();}
async function clearEmojiList(kind){
 const label=kind==='favorites'?'favorites':'recent emojis';
 if(!(await askBox('Remove all '+label+'?')))return;
 try{localStorage.removeItem(kind==='favorites'?'angi-emoji-favorites':'angi-emoji-recent');}catch(_){}
 Object.keys(emojiGridCache).forEach(k=>delete emojiGridCache[k]);
 toast(kind==='favorites'?'Favorites cleared':'Recent emojis cleared');renderEmoji();}
function emojiCatList(id){
 if(id==='recent')return emojiRecent();
 if(id==='favorites')return emojiFavorites();
 const c=EMOJI_CATS.find(x=>x.id===id);return c?c.list.split(' ').filter(Boolean):[];}
const emojiGridCache={};
function emojiCellHtml(e,favs){
 const fav=favs.includes(e);
 return '<span class="emojicell"><button class="emojimain" onclick="addEmoji(\''+e+'\')" aria-label="emoji '+e+'">'+e+'</button>'
 +'<button class="emojifav'+(fav?' on':'')+'" onclick="toggleEmojiFav(\''+e+'\',event)" aria-label="'+(fav?'Remove from favorites':'Add to favorites')+'" title="Favorite">'+(fav?'♥':'♡')+'</button></span>';}
function renderEmoji(){
 const tabs=$('emojiTabs'),grid=$('emojiGrid');if(!tabs||!grid)return;
 if(emojiCat==='recent'&&!emojiRecent().length&&emojiFavorites().length)emojiCat='favorites';
 if(emojiCat==='favorites'&&!emojiFavorites().length&&emojiRecent().length)emojiCat='recent';
 if((emojiCat==='recent'&&!emojiRecent().length)||(emojiCat==='favorites'&&!emojiFavorites().length))emojiCat='smileys';
 if(!tabs.children.length)tabs.innerHTML=EMOJI_CATS.map(c=>'<button data-cat="'+c.id
  +'" title="'+c.label+'" aria-label="'+c.label+'" onclick="setEmojiCat(\''+c.id+'\')">'+c.icon+'</button>').join('');
 tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.cat===emojiCat));
 const dynamic=(emojiCat==='recent'||emojiCat==='favorites');
 if(!dynamic&&emojiGridCache[emojiCat]){grid.innerHTML=emojiGridCache[emojiCat];}
 else{const list=emojiCatList(emojiCat),favs=emojiFavorites();
  let head='';
  if(emojiCat==='favorites')head='<div class="emojihead"><span>❤️ Favorites</span>'+(list.length?'<button onclick="clearEmojiList(\'favorites\')">🗑 Clear favorites</button>':'')+'</div>';
  if(emojiCat==='recent')head='<div class="emojihead"><span>🕘 Recent</span>'+(list.length?'<button onclick="clearEmojiList(\'recent\')">🗑 Clear recent</button>':'')+'</div>';
  const html=head+(list.length?list.map(e=>emojiCellHtml(e,favs)).join('')
   :'<div class="emojinote">'+(emojiCat==='favorites'?'No favorites yet — tap ♡ on any emoji ✿':'No recent emojis yet — pick one ✿')+'</div>');
  if(!dynamic)emojiGridCache[emojiCat]=html;
  grid.innerHTML=html;}
 grid.scrollTop=0;}
function setEmojiCat(id){emojiCat=id;renderEmoji();}
const EMOJIS=EMOJI_CATS.slice(2).flatMap(c=>c.list.split(' '));
function addEmoji(e){emojiTouchRecent(e);
 if(emojiCat==='recent')renderEmoji();
 const inp=$('chatInput');const st=(inp.selectionStart==null?inp.value.length:inp.selectionStart);
 const en=(inp.selectionEnd==null?st:inp.selectionEnd);
 inp.value=inp.value.slice(0,st)+e+inp.value.slice(en);
 const pos=st+e.length;try{inp.setSelectionRange(pos,pos);}catch(_){}
 inp.dispatchEvent(new Event('input',{bubbles:true}));growComposer();}
async function postChatOnce(payload){const big=['photo','voice','audio','video','file'].includes(payload.t);const tmo=big?60000:14000;try{const d=await chatFetch('POST',{sender:chatWho,body:JSON.stringify(payload)},null,tmo);return d.message;}catch(e){if(e&&(e.status===400||e.status===401))throw e;await new Promise(r=>setTimeout(r,800));const d=await chatFetch('POST',{sender:chatWho,body:JSON.stringify(payload)},null,tmo);return d.message;}} // v210 text: 10s+retry same cid, honest failed state sooner // v203 same cid retry: server dedupes, no double
async function postChat(payload){payload.cid=payload.cid||AngiCore.newCid();makeTmpBubble(payload);return queueSend(payload);}
function shrinkDataUrl(canvas,maxChars){let q=0.82,d=canvas.toDataURL('image/jpeg',q);while(d.length>maxChars&&q>0.45){q-=0.12;d=canvas.toDataURL('image/jpeg',q);}return d;}
function loadImgEl(f){return new Promise((res,rej)=>{const img=new Image();const url=URL.createObjectURL(f);img.onload=()=>res(img);img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('photo format not supported on this phone'));};img.src=url;});}
function loadBitmap(f){if(!window.createImageBitmap)return loadImgEl(f);
 return createImageBitmap(f,{imageOrientation:'from-image'}).catch(()=>createImageBitmap(f)).catch(()=>loadImgEl(f));}
// --- v209 photo editor: manual crop frame (drag corners/edges, Telegram-like),
// draw, write — small professional menu, preview before send —
// before sending in main chat AND before folding into a Magic Jar pocket.
// Confirm (Done/Send) hands an edited canvas to the existing send paths,
// which keep their weak-internet compression. Cancel sends nothing.
const PE_COLORS=['#ffffff','#fde047','#f472b6','#fb7185','#a78bfa','#38bdf8','#4ade80','#111111'];
let pe=null;
function peBuildColors(){document.querySelectorAll('[data-pecolors]').forEach(box=>{
 if(box.dataset.done)return;box.dataset.done='1';
 box.innerHTML=PE_COLORS.map(c=>'<button type="button" aria-label="Colour '+c+'" style="background:'+c+'" data-pecolor="'+c+'" onclick="peColor(\''+c+'\')"></button>').join('');});}
function peColor(c){if(!pe)return;pe.color=c;if(pe.mode==='text')pe.text.color=c;peSyncColors();peRender();}
function peSyncColors(){const cur=pe?(pe.mode==='text'?pe.text.color:pe.color):'#ffffff';
 document.querySelectorAll('[data-pecolor]').forEach(b=>b.classList.toggle('on',b.dataset.pecolor===cur));}
async function openPhotoEditor(src,doneLabel,cb){
 try{let bmp;
  if(typeof src==='string'){const r=await fetch(src);bmp=await loadBitmap(await r.blob());}
  else bmp=await loadBitmap(src);
  const sc=Math.min(1,1600/Math.max(bmp.width,bmp.height));
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(bmp.width*sc));c.height=Math.max(1,Math.round(bmp.height*sc));
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);if(bmp.close)bmp.close();
  pe={src:c,rotC:c,rot:0,aspect:0,crop:{x:0,y:0,w:1,h:1},strokes:[],mode:'crop',color:'#ffffff',
      text:{s:'',color:'#ffffff',size:7,x:.5,y:.88},cb};
  peBuildColors();
  $('peDoneBtn').textContent=doneLabel||'Send';
  $('peTextInput').value='';$('peTextSize').value=7;
  document.querySelectorAll('#pePanelCrop .pe-chips button').forEach((b,i)=>b.classList.toggle('on',i===0));
  $('photoEditor').hidden=false;peMode('crop');peRender();
 }catch(e){toast('That picture could not open on this phone. Try another.');}}
function peClose(){$('photoEditor').hidden=true;pe=null;}
function peCancel(){peClose();}
function peMode(m){if(!pe)return;pe.mode=m;
 ['Crop','Draw','Text'].forEach(k=>{$('peTab'+k).classList.toggle('on',k.toLowerCase()===m);
  $('pePanel'+k).hidden=k.toLowerCase()!==m;});
 const hint=$('peHint');hint.textContent=m==='crop'?'Drag the corners':m==='draw'?'Draw on the picture':'Drag the words';hint.style.opacity=1;
 clearTimeout(pe._hintT);pe._hintT=setTimeout(()=>{hint.style.opacity=0;},2600);
 $('peCanvas').style.cursor=m==='draw'?'crosshair':'default';peSyncColors();peRender();}
function peNormRatio(){return pe.aspect?pe.aspect*pe.rotC.height/pe.rotC.width:0;} // crop w/h in normalized coords
function peFitAspect(){const r=peNormRatio();if(!r){pe.crop={x:0,y:0,w:1,h:1};return;}
 let w=1,h=w/r;if(h>1){h=1;w=h*r;}
 const cx=pe.crop.x+pe.crop.w/2,cy=pe.crop.y+pe.crop.h/2;
 pe.crop={x:Math.min(Math.max(cx-w/2,0),1-w),y:Math.min(Math.max(cy-h/2,0),1-h),w,h};}
function peAspect(btn,a){if(!pe)return;pe.aspect=a;
 btn.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===btn));
 if(a)peFitAspect();peRender();}
function peResetCrop(){if(!pe)return;if(pe.aspect)peFitAspect();else pe.crop={x:0,y:0,w:1,h:1};peRender();}
function peRotate(){if(!pe)return;pe.rot=(pe.rot+1)%4;const s=pe.src,swap=pe.rot%2===1;
 const c=document.createElement('canvas');c.width=swap?s.height:s.width;c.height=swap?s.width:s.height;
 const x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(pe.rot*Math.PI/2);x.drawImage(s,-s.width/2,-s.height/2);
 pe.rotC=c;pe.crop={x:0,y:0,w:1,h:1};if(pe.aspect)peFitAspect();peRender();}
function peRect(){const W=pe.rotC.width,H=pe.rotC.height,c=pe.crop;
 return{x:c.x*W,y:c.y*H,w:Math.max(8,c.w*W),h:Math.max(8,c.h*H)};}
function peClampCrop(){const c=pe.crop,MIN=.07;
 c.w=Math.min(1,Math.max(MIN,c.w));c.h=Math.min(1,Math.max(MIN,c.h));
 c.x=Math.min(Math.max(c.x,0),1-c.w);c.y=Math.min(Math.max(c.y,0),1-c.h);}
function pePaint(cv,maxDim){const r=peRect();const sc=Math.min(1,maxDim/Math.max(r.w,r.h));
 cv.width=Math.max(1,Math.round(r.w*sc));cv.height=Math.max(1,Math.round(r.h*sc));
 const x=cv.getContext('2d');x.fillStyle='#111';x.fillRect(0,0,cv.width,cv.height);
 x.drawImage(pe.rotC,r.x,r.y,r.w,r.h,0,0,cv.width,cv.height);
 x.lineCap='round';x.lineJoin='round';
 pe.strokes.forEach(st=>{if(st.pts.length<2)return;x.strokeStyle=st.color;
  x.lineWidth=Math.max(2,cv.width*.008);x.beginPath();
  st.pts.forEach((p,i)=>i?x.lineTo(p[0]*cv.width,p[1]*cv.height):x.moveTo(p[0]*cv.width,p[1]*cv.height));x.stroke();});
 const t=pe.text;
 if(t.s.trim()){let fs=cv.width*t.size/100;x.textAlign='center';x.textBaseline='middle';
  const setF=()=>x.font='800 '+fs+'px system-ui,sans-serif';setF();
  while(x.measureText(t.s).width>cv.width*.92&&fs>10){fs*=.92;setF();}
  const tx=t.x*cv.width,ty=t.y*cv.height;
  x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=fs*.22;x.lineWidth=Math.max(2,fs*.14);
  x.strokeStyle='rgba(0,0,0,.55)';x.strokeText(t.s,tx,ty);
  x.fillStyle=t.color;x.fillText(t.s,tx,ty);x.shadowBlur=0;}
 return cv;}
function pePaintFull(cv,maxDim){const W=pe.rotC.width,H=pe.rotC.height;
 const sc=Math.min(1,maxDim/Math.max(W,H));
 cv.width=Math.max(1,Math.round(W*sc));cv.height=Math.max(1,Math.round(H*sc));
 const x=cv.getContext('2d');x.drawImage(pe.rotC,0,0,cv.width,cv.height);
 const c=pe.crop,ox=c.x*cv.width,oy=c.y*cv.height,ow=c.w*cv.width,oh=c.h*cv.height;
 x.lineCap='round';x.lineJoin='round';
 pe.strokes.forEach(st=>{if(st.pts.length<2)return;x.strokeStyle=st.color;
  x.lineWidth=Math.max(2,ow*.008);x.beginPath();
  st.pts.forEach((p,i)=>i?x.lineTo(ox+p[0]*ow,oy+p[1]*oh):x.moveTo(ox+p[0]*ow,oy+p[1]*oh));x.stroke();});
 const t=pe.text;
 if(t.s.trim()){let fs=ow*t.size/100;x.textAlign='center';x.textBaseline='middle';
  const setF=()=>x.font='800 '+fs+'px system-ui,sans-serif';setF();
  while(x.measureText(t.s).width>ow*.92&&fs>10){fs*=.92;setF();}
  x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=fs*.22;x.lineWidth=Math.max(2,fs*.14);
  x.strokeStyle='rgba(0,0,0,.55)';x.strokeText(t.s,ox+t.x*ow,oy+t.y*oh);
  x.fillStyle=t.color;x.fillText(t.s,ox+t.x*ow,oy+t.y*oh);x.shadowBlur=0;}
 return cv;}
function pePlaceFrame(){const stage=$('peStage'),cv=$('peCanvas'),fr=$('peFrame');if(!stage||!cv||!fr)return;
 if(!pe||pe.mode!=='crop'){fr.hidden=true;return;}
 const sr=stage.getBoundingClientRect(),cr=cv.getBoundingClientRect(),c=pe.crop;
 fr.hidden=false;
 fr.style.left=(cr.left-sr.left+c.x*cr.width)+'px';
 fr.style.top=(cr.top-sr.top+c.y*cr.height)+'px';
 fr.style.width=(c.w*cr.width)+'px';fr.style.height=(c.h*cr.height)+'px';}
function peRender(){if(!pe)return;const stage=$('peStage'),cv=$('peCanvas');if(!stage||!cv)return;
 const full=pe.mode==='crop';
 const asp=full?pe.rotC.width/pe.rotC.height:(()=>{const r=peRect();return r.w/r.h;})();
 const sw=stage.clientWidth-28,sh=stage.clientHeight-28; // inset: crop handles never clipped at screen edge
 let w=sw,h=w/asp;if(h>sh){h=sh;w=h*asp;}
 cv.style.width=Math.max(60,w)+'px';cv.style.height=Math.max(60,h)+'px';
 const dim=Math.min(1400,Math.max(320,Math.round(w*2)));
 if(full)pePaintFull(cv,dim);else pePaint(cv,dim);
 pePlaceFrame();}
function peTextSet(v){if(!pe)return;pe.text.s=v;peRender();}
function peTextSizeSet(v){if(!pe)return;pe.text.size=+v;peRender();}
function peUndo(){if(!pe)return;pe.strokes.pop();peRender();}
function peClearDraw(){if(!pe)return;pe.strokes=[];peRender();}
function peDone(){if(!pe)return;const cb=pe.cb;
 const out=pePaint(document.createElement('canvas'),1600);peClose();if(cb)cb(out);}
(function(){let drag=null;
 function canvasPos(e){const r=$('peCanvas').getBoundingClientRect();
  return{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
 document.addEventListener('pointerdown',e=>{
  if(!pe||$('photoEditor').hidden)return;
  const hEl=e.target.closest?e.target.closest('.pe-h'):null;
  const fr=e.target.closest?e.target.closest('#peFrame'):null;
  if(pe.mode==='crop'&&(hEl||fr)){e.preventDefault();
   drag={kind:'crop',h:hEl?hEl.dataset.h:'move',p:canvasPos(e),c0:{...pe.crop}};
   try{(hEl||fr).setPointerCapture(e.pointerId);}catch(_){}
   return;}
  if(e.target.id!=='peCanvas'||pe.mode==='crop')return;
  e.preventDefault();const p=canvasPos(e);
  drag={kind:pe.mode,p,tx:pe.text.x,ty:pe.text.y};
  if(pe.mode==='draw'){pe.strokes.push({color:pe.color,pts:[[p.x,p.y]]});peRender();}
  try{e.target.setPointerCapture(e.pointerId);}catch(_){}});
 document.addEventListener('pointermove',e=>{if(!pe||!drag)return;
  const p=canvasPos(e);
  if(drag.kind==='crop'){const c0=drag.c0,dx=p.x-drag.p.x,dy=p.y-drag.p.y,MIN=.07;
   let{x,y,w,h}=c0;const right=c0.x+c0.w,bottom=c0.y+c0.h;
   if(drag.h==='move'){x=c0.x+dx;y=c0.y+dy;}
   else{
    if(drag.h.includes('w')){x=Math.min(c0.x+dx,right-MIN);w=right-x;}
    if(drag.h.includes('e')){w=Math.max(MIN,c0.w+dx);}
    if(drag.h.includes('n')){y=Math.min(c0.y+dy,bottom-MIN);h=bottom-y;}
    if(drag.h.includes('s')){h=Math.max(MIN,c0.h+dy);}
    const ratio=peNormRatio();
    if(ratio){ // keep chosen shape while dragging
     if(drag.h==='e'||drag.h==='w'){h=w/ratio;y=c0.y+c0.h/2-h/2;}
     else if(drag.h==='n'||drag.h==='s'){w=h*ratio;x=c0.x+c0.w/2-w/2;}
     else{h=w/ratio;if(drag.h.includes('n'))y=bottom-h;}
     if(w>1){w=1;h=w/ratio;if(drag.h.includes('w'))x=right-w;if(drag.h.includes('n'))y=bottom-h;}
     if(h>1){h=1;w=h*ratio;if(drag.h.includes('w'))x=right-w;if(drag.h.includes('n'))y=bottom-h;}
    }
   }
   pe.crop={x,y,w,h};peClampCrop();peRender();return;}
  if(drag.kind==='draw'){const st=pe.strokes[pe.strokes.length-1];
   if(st){st.pts.push([Math.min(1,Math.max(0,p.x)),Math.min(1,Math.max(0,p.y))]);peRender();}}
  else if(drag.kind==='text'){pe.text.x=Math.min(.95,Math.max(.05,drag.tx+(p.x-drag.p.x)));
   pe.text.y=Math.min(.97,Math.max(.03,drag.ty+(p.y-drag.p.y)));peRender();}});
 const end=()=>{drag=null;};
 document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
 window.addEventListener('resize',()=>{if(pe)peRender();});})();

function sendPhotoFile(f){openPhotoEditor(f,'Send',sendPhotoCanvas);}
async function sendPhotoCanvas(srcC){
 try{const sc=Math.min(1,photoMaxDim()/Math.max(srcC.width,srcC.height));
 let c=document.createElement('canvas');c.width=Math.max(1,Math.round(srcC.width*sc));c.height=Math.max(1,Math.round(srcC.height*sc));
 c.getContext('2d').drawImage(srcC,0,0,c.width,c.height);
 let d=shrinkDataUrl(c,photoMaxChars());
 if(d.length>photoMaxChars()){const c2=document.createElement('canvas');c2.width=Math.max(1,Math.round(c.width*0.7));c2.height=Math.max(1,Math.round(c.height*0.7));c2.getContext('2d').drawImage(c,0,0,c2.width,c2.height);c=c2;d=shrinkDataUrl(c,photoMaxChars());}
 // thumbnail travels in list placeholder: bubble always shows the picture,
 // full image loads lazy on tap (Signal attachment-pointer procedure).
 const tc=document.createElement('canvas');const tsc=Math.min(1,360/Math.max(c.width,c.height));
 tc.width=Math.max(1,Math.round(c.width*tsc));tc.height=Math.max(1,Math.round(c.height*tsc));
 tc.getContext('2d').drawImage(c,0,0,tc.width,tc.height);
 const th=tc.toDataURL('image/jpeg',0.62);
 const payload={cid:AngiCore.newCid(),t:'photo',d,th,w:c.width,h:c.height};
 makeTmpBubble(payload);queueSend(payload);}
 catch(e){toast('Photo did not send ('+e.message+').');}}
function sendPhoto(input){const f=input.files[0];input.value='';if(f)sendPhotoFile(f);}
let recorder=null,chunks=[];
async function toggleVoice(){const btn=$('voiceBtn');
 if(recorder&&recorder.state==='recording'){recorder.stop();return;}
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});chunks=[];const _mt=['audio/mp4','audio/aac','audio/webm;codecs=opus','audio/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t));const _opts={audioBitsPerSecond:32000};if(_mt)_opts.mimeType=_mt;try{recorder=new MediaRecorder(stream,_opts);}catch(e){recorder=new MediaRecorder(stream);}
 recorder.ondataavailable=e=>chunks.push(e.data);
 recorder.onstop=()=>{btn.classList.remove('rec');btn.textContent='🎤';stream.getTracks().forEach(t=>t.stop());const blob=new Blob(chunks,{type:recorder.mimeType});if(blob.size>900000){toast('Voice too long for this internet — send a shorter one (under about 2 minutes).');return;}const r=new FileReader();r.onload=()=>{const payload={cid:AngiCore.newCid(),t:'voice',d:r.result,sz:blob.size};makeTmpBubble(payload);queueSend(payload);};r.onerror=()=>toast('Voice could not be read. Try again.');r.readAsDataURL(blob);};
 setTimeout(()=>{if(recorder&&recorder.state==='recording')recorder.stop();},120000);
 recorder.start();btn.classList.add('rec');btn.textContent='⏹';}catch(e){toast('Microphone permission needed for voice.');}}

function growComposer(){const inp=$('chatInput');if(!inp)return;inp.style.height='auto';inp.style.height=Math.min(132,inp.scrollHeight)+'px';const sb=$('sendBtn');if(sb&&!editId)sb.disabled=!inp.value.trim();else if(sb)sb.disabled=false;}
function draftKey(){return 'angi-draft-'+(chatWho||'');}
function clearDraft(){try{localStorage.removeItem(draftKey());}catch(e){}}
function restoreDraft(){try{const d=localStorage.getItem(draftKey());if(d&&!$('chatInput').value){$('chatInput').value=d;growComposer();}}catch(e){}}
document.addEventListener('input',e=>{if(e.target.id==='chatInput'){growComposer();try{localStorage.setItem(draftKey(),e.target.value);}catch(_){}}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&document.activeElement&&document.activeElement.id==='chatInput'&&!e.shiftKey&&!window.matchMedia('(pointer:coarse)').matches){e.preventDefault();sendChat();}});
let typingBusy=false;
document.addEventListener('input',e=>{if(e.target.id==='chatInput'&&!typingBusy&&Date.now()-typingSent>4000){typingSent=Date.now();typingBusy=true;chatFetch('POST',{sender:chatWho,action:'typing'},null,4000).catch(()=>{}).finally(()=>{typingBusy=false;});}}); // v210 typing never stacks hanging POSTs against send


const SYM={clearsky:['☀️','Sunny'],fair:['🌤️','Mostly sunny'],partlycloudy:['⛅','Partly cloudy'],cloudy:['☁️','Cloudy'],fog:['🌫️','Foggy'],lightrain:['🌦️','Light rain'],rain:['🌧️','Rainy'],heavyrain:['🌧️','Heavy rain'],lightsnow:['🌨️','Light snow'],snow:['❄️','Snowy'],heavysnow:['❄️','Heavy snow'],sleet:['🌨️','Sleet'],rainshowers:['🌦️','Rain showers'],snowshowers:['🌨️','Snow showers'],thunder:['⛈️','Thunderstorm']};
function symInfo(code){const k=(code||'').replace(/_(day|night|polartwilight)$/,'');for(const key in SYM)if(k.includes(key))return SYM[key];return['🌤️','—'];}
async function weatherOne(id,name,lat,lon){try{const _wc=('AbortController' in window)?new AbortController():null;const _wt=_wc?setTimeout(()=>_wc.abort(),12000):null;let d;try{d=await(await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`,{signal:_wc?_wc.signal:undefined})).json();}finally{if(_wt)clearTimeout(_wt);}const ts=d.properties.timeseries;const now=ts[0];const temp=Math.round(now.data.instant.details.air_temperature);const code=(now.data.next_1_hours||now.data.next_6_hours||{}).summary?.symbol_code;const[e,t]=symInfo(code);
const byDay={};ts.forEach(x=>{const day=x.time.slice(0,10);(byDay[day]=byDay[day]||[]).push(x)});const days=Object.keys(byDay).sort();
const mm=day=>{const a=byDay[day].map(x=>x.data.instant.details.air_temperature);return[Math.round(Math.min(...a)),Math.round(Math.max(...a))]};
const[lo,hi]=mm(days[0]);
const next=days.slice(1,4).map(day=>{const mid=byDay[day][Math.floor(byDay[day].length/2)];const c=(mid.data.next_6_hours||mid.data.next_1_hours||{}).summary?.symbol_code;const[de]=symInfo(c);const dn=new Date(day+'T12:00').toLocaleDateString('en',{weekday:'short'});return `<span>${dn} ${de} ${mm(day)[1]}°</span>`}).join('');
document.getElementById(id).innerHTML=`<div class="city">${name}</div><div class="big">${e}</div><div class="temp">${temp}°C</div><div class="cond">${t} · today ${lo}° – ${hi}°</div><div class="days">${next}</div>`;}catch(_){document.getElementById(id).querySelector('.cond').textContent='weather could not load';}}
function loadWeather(){weatherOne('w-kabul','Kabul',34.53,69.17);weatherOne('w-tehran','Tehran',35.69,51.42);}
angiSafe(loadWeather);angiSafe(()=>{const w=localStorage.getItem('angi-chat-who');const av=w&&localStorage.getItem('angi-avatar-'+w);if(av&&$('topAvatar'))$('topAvatar').src=av;});

angiSafe(()=>load(false));window.__angiBooted=true;try{clearTimeout(window.__angiBootTimer);const _bf=$('angiBoot');if(_bf)_bf.remove();}catch(e){}
if(window.__angiChatQueued){window.__angiChatQueued=false;setTimeout(()=>toggleChat(),60);}setTimeout(()=>angiSafe(renderContinue),800);setInterval(()=>angiSafe(()=>load(false)),15*60*1000);
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(r=>{angiSafe(()=>r.update());angiSafe(()=>angiCheckUpdate(true));}).catch(()=>{});else angiSafe(()=>angiCheckUpdate(true));
function angiFileName(){const d=new Date(),z=n=>String(n).padStart(2,'0');return 'Angi-'+d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())+'-'+z(d.getHours())+z(d.getMinutes())+'.jpg';}
let pvData='',pvScale=1,pvX=0,pvY=0;
function pvApply(){const im=document.getElementById('pvImg');if(im)im.style.transform='translate('+pvX+'px,'+pvY+'px) scale('+pvScale+')';}
function openViewer(d){pvData=d;pvScale=1;pvX=0;pvY=0;const im=document.getElementById('pvImg');im.src=d;pvApply();document.getElementById('photoViewer').style.display='flex';}
function closeViewer(){document.getElementById('photoViewer').style.display='none';pvScale=1;pvX=0;pvY=0;pvApply();}
(function(){const v=document.getElementById('photoViewer');if(!v)return;const pts=new Map();let lastDist=0,lastTap=0,startY=0,moved=false;
 v.addEventListener('pointerdown',e=>{if(e.target.closest('.pvbar'))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=false;startY=e.clientY;if(pts.size===2){const a=[...pts.values()];lastDist=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}v.setPointerCapture&&v.setPointerCapture(e.pointerId);});
 v.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const prev=pts.get(e.pointerId);const dx=e.clientX-prev.x,dy=e.clientY-prev.y;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===2){const a=[...pts.values()];const dist=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(lastDist>0)pvScale=Math.max(1,Math.min(5,pvScale*dist/lastDist));lastDist=dist;if(pvScale===1){pvX=0;pvY=0;}}
  else if(pts.size===1&&pvScale>1){pvX+=dx;pvY+=dy;}
  pvApply();});
 const end=e=>{const wasOne=pts.size===1;pts.delete(e.pointerId);lastDist=0;
  if(wasOne&&!moved){const now=Date.now();if(now-lastTap<320){pvScale=pvScale>1?1:2.5;pvX=0;pvY=0;pvApply();lastTap=0;}else lastTap=now;}
  else if(wasOne&&pvScale===1&&e.clientY-startY>90)closeViewer();};
 v.addEventListener('pointerup',end);v.addEventListener('pointercancel',end);
 v.addEventListener('wheel',e=>{e.preventDefault();pvScale=Math.max(1,Math.min(5,pvScale*(e.deltaY<0?1.12:0.89)));if(pvScale===1){pvX=0;pvY=0;}pvApply();},{passive:false});})();
function saveViewer(){const a=document.createElement('a');a.href=pvData;a.download=angiFileName();document.body.appendChild(a);a.click();a.remove();}
async function shareViewer(){try{const r=await fetch(pvData);const b=await r.blob();const f=new File([b],angiFileName(),{type:'image/jpeg'});if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});else saveViewer();}catch(e){}}

// ===== v65: Draw together LIVE + Handwriting =====
// ===== v100: Draw together rebuilt (Zain: lines/dots shrink, undo/redo,
// clear brings back dirty strokes on reopen) =====
// Root causes fixed: (1) every finger-move used to be its OWN stroke object,
// so redraw/undo/redo merged hundreds of tiny segments and the look changed
// between live paint and redraw; now ONE stroke per finger-touch, chunks only
// on the wire, merged by gid on both phones. (2) Clear had no server guard,
// so strokes queued on the other phone before Clear landed AFTER it and
// resurrected on reopen; now every stroke carries the clear-epoch it started
// in and the server drops pre-clear chunks. (3) No repaint when the board
// resized (zoom / URL bar / rotation), so the bitmap was stretched/shrunk by
// CSS; now ResizeObserver + visualViewport repaint from normalized points.
const DRAW_COLORS=['#ff8fb8','#ff5f8f','#e63946','#ff7b54','#ffb703','#ffd166','#f9f871','#8fe3c0','#2ec4b6','#06d6a0','#8fc7ff','#4cc9f0','#4361ee','#7209b7','#c39bff','#f72585','#ffffff','#e0e0e0','#9d9d9d','#5a4a5a','#8a5a2b','#ffe5d9','#caffbf','#bdb2ff'];
const DRAW_STAMPS=[['earth','🌍'],['moon','🌙'],['jupiter','🪐'],['saturn','💫'],['sun','☀️'],['star','⭐'],['heart','💗'],['rocket','🚀']];
const HAND_COLORS=['#4a2c3a','#c24d74','#7a4a9a','#2b4a8a','#1a1a1a','#b8862f'];
let drawColor=DRAW_COLORS[0],drawBrush=0.012,drawStrokes=[],drawLastId=0,drawTimer=null,drawSeen=new Set(),drawQueue=Promise.resolve(),drawPending=[],drawOverlapOnly=false,drawDrawing=false,drawLastPt=null,drawFlushAt=0,drawFails=0,drawClearSeen=0,drawGid=null,drawRedoStack=[],drawUndoBusy=false,drawEpoch=0,drawPointerId=null,drawStyle=null,drawFlushTimer=null,drawLastActivity=0,drawReady=false,drawBase=0,drawStartedAt=0,drawTool='pen',drawStamp='earth',drawCurrent=null,drawSynced=false,drawClearAt=0,drawNeedsPaint=true,drawResync=false,drawOutbox=[],drawOutboxBusy=false,drawChunkSeq=0,drawCacheLoaded=false,drawSnapshotNeeded=true,drawCacheTimer=null;
function newGid(){return 'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,9);}
let handColor=HAND_COLORS[0],handBrush=0.012,handStrokes=[],handCurrent=null,handPointerId=null,handLastActivity=0;
function artTools(el,colors,getColor,setColor,getBrush,setBrush,extra){
 el.innerHTML=colors.map(c=>'<button class="swatch'+(c===getColor()?' on':'')+'" style="background:'+c+'" data-c="'+c+'" aria-label="colour"></button>').join('')
 +'<span class="sep"></span>'
 +[0.006,0.012,0.024].map(w=>'<button class="brush'+(w===getBrush()?' on':'')+'" data-w="'+w+'" aria-label="brush size"><i style="width:'+Math.max(4,w*700)+'px;height:'+Math.max(4,w*700)+'px"></i></button>').join('')
 +(extra||'');
 el.querySelectorAll('.swatch').forEach(b=>b.onclick=()=>{setColor(b.dataset.c);artTools(el,colors,getColor,setColor,getBrush,setBrush,extra);});
 el.querySelectorAll('.brush').forEach(b=>b.onclick=()=>{setBrush(parseFloat(b.dataset.w));artTools(el,colors,getColor,setColor,getBrush,setBrush,extra);});
 const u=el.querySelector('[data-act="undo"]');if(u)u.onclick=handUndo;
 const c=el.querySelector('[data-act="clear"]');if(c)c.onclick=()=>{handStrokes=[];handSave();redrawHand();};
}
function drawToolsRender(){
 const el=$('drawTools');if(!el)return;
 el.innerHTML='<div class="drawrow colors">'+DRAW_COLORS.map(c=>'<button class="swatch'+(drawTool==='pen'&&c===drawColor?' on':'')+'" style="background:'+c+'" data-c="'+c+'" aria-label="colour"></button>').join('')+'</div>'
 +'<div class="drawrow">'
 +DRAW_STAMPS.map(s=>'<button class="stampbtn'+(drawTool==='stamp'&&drawStamp===s[0]?' on':'')+'" data-stamp="'+s[0]+'" aria-label="'+s[0]+' stamp">'+s[1]+'</button>').join('')
 +'<span class="sep"></span>'
 +[0.006,0.012,0.024,0.04].map(w=>'<button class="brush'+(w===drawBrush?' on':'')+'" data-w="'+w+'" aria-label="brush size"><i style="width:'+Math.max(4,Math.min(20,w*700))+'px;height:'+Math.max(4,Math.min(20,w*700))+'px"></i></button>').join('')
 +'<span class="sep"></span><button class="artbtn wide" id="drawMorseBtn">•− Morse</button><button class="artbtn wide" id="drawUndoBtn">↩ Undo</button><button class="artbtn wide" id="drawRedoBtn">↪ Redo</button><button class="artbtn wide" id="drawSaveBtn" aria-label="Save drawing">⬇</button></div>';
 el.querySelectorAll('.swatch').forEach(b=>b.onclick=()=>{drawColor=b.dataset.c;drawTool='pen';drawToolsRender();});
 el.querySelectorAll('.stampbtn').forEach(b=>b.onclick=()=>{drawStamp=b.dataset.stamp;drawTool='stamp';drawToolsRender();toast('Tap the board to place it ✿');});
 el.querySelectorAll('.brush').forEach(b=>b.onclick=()=>{drawBrush=parseFloat(b.dataset.w);drawToolsRender();});
 const u=$('drawUndoBtn');if(u)u.onclick=drawUndo;
 const r=$('drawRedoBtn');if(r)r.onclick=drawRedo;
 const s=$('drawSaveBtn');if(s)s.onclick=saveDraw;
 const mb=$('drawMorseBtn');if(mb)mb.onclick=()=>toggleMorse();
}
// ===== v105: Morse helper — tap letters, dots/dashes guide, then put
// the word on the board as real synced strokes in the chosen colour =====
const MORSE={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.','0':'-----'};
let morseWord='',morsePlace=0;
function morsePretty(code){return code.replace(/\./g,'•').replace(/-/g,'−');}
function morseGuideText(word){return [...word].map(ch=>ch===' '?'/':morsePretty(MORSE[ch]||'')).join('  ');}
function morseRender(){
 const w=$('morseWord'),g=$('morseGuide');if(!w||!g)return;
 w.textContent=morseWord;g.textContent=morseGuideText(morseWord);
}
function morseBuildGrid(){
 const grid=$('morseGrid');if(!grid||grid.children.length)return;
 grid.innerHTML=Object.keys(MORSE).map(ch=>'<button class="morsekey" data-morse="'+ch+'">'+ch+'<small>'+morsePretty(MORSE[ch])+'</small></button>').join('');
 grid.querySelectorAll('.morsekey').forEach(b=>b.onclick=()=>{
  if(morseWord.replace(/ /g,'').length>=14){toast('That is a long word already ✿');return;}
  morseWord+=b.dataset.morse;morseRender();});
}
function toggleMorse(force){
 const p=$('morsePanel');if(!p)return;
 const show=force!==undefined?force:p.hidden;
 if(show)morseBuildGrid();
 p.hidden=!show;if(show)morseRender();
}
function morseSpace(){if(morseWord&&!morseWord.endsWith(' ')){morseWord+=' ';morseRender();}}
function morseBack(){morseWord=morseWord.slice(0,-1);morseRender();}
function morseClearWord(){morseWord='';morseRender();}
// Pure layout (harness-tested): symbols for a word, wrapped to board rows.
// Returns [{dot:bool,x,y,len}] in normalized board coordinates.
function morseLayout(word,startY){
 const out=[];let x=0.08,y=startY;
 const dotW=0.035,dashW=0.095,gap=0.028,letterGap=0.055,rowH=0.13;
 for(const ch of word){
  if(ch===' '){x+=0.07;continue;}
  const code=MORSE[ch];if(!code)continue;
  const letterW=[...code].reduce((a,s)=>a+(s==='-'?dashW:dotW)+gap,0)-gap;
  if(x+letterW>0.94&&x>0.09){x=0.08;y+=rowH;}
  if(y>0.93)y=0.10;
  for(const s of code){
   out.push({dot:s==='.',x,y,len:s==='-'?dashW:0});
   x+=(s==='-'?dashW:dotW)+gap;}
  x+=letterGap-gap;}
 return out;
}
function morseDrawWord(){
 const word=morseWord.trim();
 if(!word){toast('Tap some letters first ✿');return;}
 drawTool='pen';drawRedoStack=[];drawBase=drawClearSeen;
 const startY=0.12+(morsePlace%4)*0.19;morsePlace++;
 const brush=Math.max(drawBrush,0.014);
 for(const sym of morseLayout(word,startY)){
  const gid=newGid();
  const pts=sym.dot?[[sym.x,sym.y]]:[[sym.x,sym.y],[sym.x+sym.len,sym.y]];
  drawStrokes.push({c:drawColor,w:brush,pts,gid,_sender:chatWho,_at:Date.now()});
  postDrawStroke({c:drawColor,w:brush,pts,gid},drawEpoch,Date.now());}
 redrawDraw();toggleMorse(false);
 toast('“'+word+'” is on the board •− ✿');
}
function fitCanvas(cv){const pe=cv.parentElement;const r={width:pe.offsetWidth||pe.getBoundingClientRect().width,height:pe.offsetHeight||pe.getBoundingClientRect().height};if(r.width<40||r.height<40)return{w:0,h:0,dpr:1};const dpr=Math.min(2,window.devicePixelRatio||1);const W=Math.round(r.width*dpr),H=Math.round(r.height*dpr);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}return{w:r.width,h:r.height,dpr};}
function strokePath(ctx,pts,w,h){if(!pts.length)return;ctx.beginPath();ctx.moveTo(pts[0][0]*w,pts[0][1]*h);if(pts.length===1)ctx.lineTo(pts[0][0]*w+0.01,pts[0][1]*h+0.01);else for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0]*w,pts[i][1]*h);ctx.stroke();}
function paintStamp(ctx,st,w,h){
 const cx=st.pts[0][0]*w,cy=st.pts[0][1]*h;let R=Math.max(10,(st.s||0.13)*w/2);
 if(st.stamp==='star')R*=0.2; // v107: star stamp tiny like a real sky star (old big stars shrink too); other stamps unchanged
 ctx.save();ctx.translate(cx,cy);
 // v102: soft blurry cozy glow, not a hard sharp sticker
 const glowC={earth:'rgba(76,201,240,',moon:'rgba(240,235,220,',jupiter:'rgba(255,190,130,',saturn:'rgba(255,220,160,',sun:'rgba(255,190,70,',star:'rgba(255,217,61,',heart:'rgba(255,95,143,',rocket:'rgba(170,200,255,'}[st.stamp]||'rgba(255,200,220,';
 const halo=ctx.createRadialGradient(0,0,R*.35,0,0,R*2.05);
 halo.addColorStop(0,glowC+'0.34)');halo.addColorStop(.55,glowC+'0.16)');halo.addColorStop(1,glowC+'0)');
 ctx.fillStyle=halo;ctx.beginPath();ctx.arc(0,0,R*2.05,0,7);ctx.fill();
 const disc=(stops)=>{const g=ctx.createRadialGradient(-R*.35,-R*.4,R*.1,0,0,R);stops.forEach(s=>g.addColorStop(s[0],s[1]));ctx.save();ctx.shadowColor=glowC+'0.85)';ctx.shadowBlur=R*.5;ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R,0,7);ctx.fill();ctx.restore();
  const rim=ctx.createRadialGradient(0,0,R*.72,0,0,R*1.04);rim.addColorStop(0,'rgba(255,255,255,0)');rim.addColorStop(.82,'rgba(255,255,255,0.10)');rim.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=rim;ctx.beginPath();ctx.arc(0,0,R*1.04,0,7);ctx.fill();};
 const clipDisc=()=>{ctx.beginPath();ctx.arc(0,0,R,0,7);ctx.clip();};
 if(st.stamp==='saturn'){ctx.save();ctx.rotate(-.32);ctx.strokeStyle='rgba(240,214,160,.9)';ctx.lineWidth=R*.34;ctx.beginPath();ctx.ellipse(0,0,R*1.55,R*.42,0,Math.PI,Math.PI*2);ctx.stroke();ctx.restore();}
 if(st.stamp==='sun'){ctx.strokeStyle='rgba(255,190,70,.95)';ctx.lineWidth=R*.16;ctx.lineCap='round';for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(Math.cos(a)*R*1.08,Math.sin(a)*R*1.08);ctx.lineTo(Math.cos(a)*R*1.38,Math.sin(a)*R*1.38);ctx.stroke();}}
 if(st.stamp==='earth'){disc([[0,'#bfe9ff'],[.45,'#4cc9f0'],[1,'#1d6fb8']]);ctx.save();clipDisc();ctx.fillStyle='#3ecf7a';[[-.4,-.25,.42],[.28,-.45,.3],[.05,.3,.38],[-.55,.35,.26],[.6,.15,.24]].forEach(b=>{ctx.beginPath();ctx.ellipse(b[0]*R,b[1]*R,b[2]*R,b[2]*R*.72,b[0]*2,0,7);ctx.fill();});ctx.fillStyle='rgba(255,255,255,.75)';[[-.2,.55,.5],[.45,-.1,.42]].forEach(b=>{ctx.beginPath();ctx.ellipse(b[0]*R,b[1]*R,b[2]*R,b[2]*R*.3,0,0,7);ctx.fill();});ctx.restore();}
 else if(st.stamp==='moon'){disc([[0,'#ffffff'],[.6,'#e8e4da'],[1,'#b9b2a4']]);ctx.save();clipDisc();ctx.fillStyle='rgba(160,152,138,.55)';[[-.35,-.3,.2],[.3,-.05,.26],[-.05,.45,.17],[.55,.4,.13],[-.6,.25,.12]].forEach(b=>{ctx.beginPath();ctx.arc(b[0]*R,b[1]*R,b[2]*R,0,7);ctx.fill();});ctx.restore();}
 else if(st.stamp==='jupiter'||st.stamp==='saturn'){disc(st.stamp==='jupiter'?[[0,'#ffe9d2'],[1,'#d9a066']]:[[0,'#fff3d6'],[1,'#e3c07f']]);ctx.save();clipDisc();const bands=st.stamp==='jupiter'?['rgba(190,120,70,.55)','rgba(255,240,220,.6)','rgba(170,95,55,.5)','rgba(255,235,210,.55)']:['rgba(210,175,110,.5)','rgba(255,248,225,.6)','rgba(200,160,95,.45)'];bands.forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(-R,-R+(i+.5)*(2*R/(bands.length+1)),2*R,R*.34);});if(st.stamp==='jupiter'){ctx.fillStyle='#e4572e';ctx.beginPath();ctx.ellipse(R*.34,R*.3,R*.3,R*.18,0,0,7);ctx.fill();}ctx.restore();}
 else if(st.stamp==='sun'){disc([[0,'#fff7c4'],[.55,'#ffd166'],[1,'#ff9e2c']]);ctx.fillStyle='#8a4b12';ctx.beginPath();ctx.arc(-R*.3,-R*.12,R*.09,0,7);ctx.arc(R*.3,-R*.12,R*.09,0,7);ctx.fill();ctx.strokeStyle='#8a4b12';ctx.lineWidth=R*.09;ctx.lineCap='round';ctx.beginPath();ctx.arc(0,R*.12,R*.42,.25,Math.PI-.25);ctx.stroke();}
 else if(st.stamp==='star'){ctx.shadowColor=glowC+'0.95)';ctx.shadowBlur=R*.9;ctx.fillStyle='#ffe98a';ctx.beginPath();ctx.moveTo(0,-R);ctx.quadraticCurveTo(R*.16,-R*.16,R,0);ctx.quadraticCurveTo(R*.16,R*.16,0,R);ctx.quadraticCurveTo(-R*.16,R*.16,-R,0);ctx.quadraticCurveTo(-R*.16,-R*.16,0,-R);ctx.closePath();ctx.fill();ctx.fillStyle='#fffdf2';ctx.beginPath();ctx.arc(0,0,Math.max(1,R*.2),0,7);ctx.fill();}
 else if(st.stamp==='heart'){ctx.shadowColor=glowC+'0.9)';ctx.shadowBlur=R*.5;ctx.fillStyle='#ff5f8f';ctx.beginPath();ctx.moveTo(0,R*.82);ctx.bezierCurveTo(-R*1.25,-R*.05,-R*.72,-R*1.05,0,-R*.42);ctx.bezierCurveTo(R*.72,-R*1.05,R*1.25,-R*.05,0,R*.82);ctx.fill();ctx.fillStyle='rgba(255,255,255,.5)';ctx.beginPath();ctx.ellipse(-R*.38,-R*.42,R*.2,R*.12,-.6,0,7);ctx.fill();}
 else if(st.stamp==='rocket'){ctx.rotate(.6);ctx.shadowColor=glowC+'0.9)';ctx.shadowBlur=R*.5;ctx.fillStyle='#f4f6ff';ctx.beginPath();ctx.moveTo(0,-R);ctx.quadraticCurveTo(R*.55,-R*.25,R*.42,R*.45);ctx.lineTo(-R*.42,R*.45);ctx.quadraticCurveTo(-R*.55,-R*.25,0,-R);ctx.fill();ctx.fillStyle='#ff5f8f';ctx.beginPath();ctx.moveTo(-R*.42,R*.2);ctx.lineTo(-R*.85,R*.85);ctx.lineTo(-R*.3,R*.62);ctx.closePath();ctx.moveTo(R*.42,R*.2);ctx.lineTo(R*.85,R*.85);ctx.lineTo(R*.3,R*.62);ctx.closePath();ctx.fill();ctx.fillStyle='#4cc9f0';ctx.beginPath();ctx.arc(0,-R*.25,R*.24,0,7);ctx.fill();ctx.fillStyle='#ffb703';ctx.beginPath();ctx.moveTo(-R*.25,R*.5);ctx.lineTo(0,R*1.15);ctx.lineTo(R*.25,R*.5);ctx.closePath();ctx.fill();}
 if(st.stamp==='saturn'){ctx.save();ctx.rotate(-.32);ctx.strokeStyle='rgba(250,228,180,.95)';ctx.lineWidth=R*.34;ctx.beginPath();ctx.ellipse(0,0,R*1.55,R*.42,0,0,Math.PI);ctx.stroke();ctx.restore();}
 ctx.restore();
}
function paintStroke(ctx,st,w,h,glow){
 if(!st||!Array.isArray(st.pts)||!st.pts.length)return;
 const p0c=st.pts[0];if(!p0c||!isFinite(p0c[0])||!isFinite(p0c[1]))return;
 if(st.stamp){paintStamp(ctx,st,w,h);return;}
 ctx.save();ctx.strokeStyle=st.c;ctx.fillStyle=st.c;ctx.lineCap='round';ctx.lineJoin='round';
 const lw=Math.max(1.5,(st.w||0.012)*w);ctx.lineWidth=lw;
 if(glow){ctx.shadowColor=st.c;ctx.shadowBlur=Math.min(7,w*0.018);}
 const p0=st.pts[0];
 let extX=0,extY=0;
 if(st.pts.length<8){let mnx=1,mxx=0,mny=1,mxy=0;
  for(const q of st.pts){if(q[0]<mnx)mnx=q[0];if(q[0]>mxx)mxx=q[0];if(q[1]<mny)mny=q[1];if(q[1]>mxy)mxy=q[1];}
  extX=(mxx-mnx)*w;extY=(mxy-mny)*h;}
 if(st.pts.length===1||(st.pts.length<4&&extX<Math.max(2,lw*.55)&&extY<Math.max(2,lw*.55))){
  ctx.beginPath();ctx.arc(p0[0]*w,p0[1]*h,lw/2,0,7);ctx.fill();ctx.restore();return;}
 strokePath(ctx,st.pts,w,h);ctx.restore();
}
// v110 (Zain: close + open again = blank board, again): repaint must
// SELF-HEAL. Old code painted only at open+rAF+120+360ms; if the board
// had no size yet then (layout/keyboard/animation) or the canvas context
// was lost while hidden, every later poll saw "nothing changed" and never
// repainted — data present, board blank forever. Now a failed paint sets
// drawNeedsPaint, poll/open/ResizeObserver retry until a paint succeeds,
// and a lost context gets a FRESH canvas element (same id, rebound).
function redrawDraw(){try{const cv=$('drawCanvas');if(!cv||$('drawPage').hidden)return false;
 const ctx0=cv.getContext('2d');
 if(ctx0&&ctx0.isContextLost&&ctx0.isContextLost()){
  const fresh=document.createElement('canvas');fresh.id='drawCanvas';
  cv.replaceWith(fresh);if(typeof bindDrawCanvas==='function')bindDrawCanvas(fresh);
  drawNeedsPaint=true;return redrawDraw();}
 const{w,h,dpr}=fitCanvas(cv);if(!w){drawNeedsPaint=true;return false;}
 const ctx=cv.getContext('2d');if(!ctx){drawNeedsPaint=true;return false;}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const glow=drawStrokes.length<=160;
 for(const st of drawStrokes){try{paintStroke(ctx,st,w,h,glow);}catch(e){}}
 drawNeedsPaint=false;return true;}catch(e){drawNeedsPaint=true;return false;}}
function scheduleDrawPaint(){redrawDraw();requestAnimationFrame(()=>{redrawDraw();
 setTimeout(redrawDraw,120);setTimeout(redrawDraw,360);
 [700,1400,2400].forEach(ms=>setTimeout(()=>{if(drawNeedsPaint&&!$('drawPage').hidden)redrawDraw();},ms));});}
function setDrawLive(ok){const dot=$('drawDot'),tx=$('drawLiveText');if(dot)dot.classList.toggle('off',!ok);if(tx)tx.textContent=ok?'live — you both see every stroke':'connection weak — trying again…';}
// v101: sanitize a wire stroke on THIS phone too — one corrupt row must
// never break the whole board on every reopen.
function cleanDrawClient(st){
 if(!st||!Array.isArray(st.pts)||!st.pts.length)return null;
 const pts=[];
 for(const pt of st.pts.slice(0,600)){
  if(!pt||!isFinite(pt[0])||!isFinite(pt[1]))continue;
  pts.push([Math.min(1,Math.max(0,+pt[0])),Math.min(1,Math.max(0,+pt[1]))]);}
 if(!pts.length)return null;
 const gid=(typeof st.gid==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(st.gid))?st.gid:null;
 const cid=(typeof st.cid==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(st.cid))?st.cid:null;
 if(DRAW_STAMPS.some(x=>x[0]===st.stamp))
  return{stamp:st.stamp,s:Math.min(0.3,Math.max(0.05,parseFloat(st.s)||0.16)),pts:[pts[0]],gid,cid};
 return{c:/^#[0-9a-fA-F]{6}$/.test(st.c||'')?st.c:'#ff8fb8',
  w:Math.min(0.05,Math.max(0.002,parseFloat(st.w)||0.012)),pts,gid,cid};
}
// Pure helpers (harness-tested): merge a wire chunk into the stroke list.
function mergeDrawStroke(list,st,sender,id){
 if(st.gid){const ex=list.find(x=>x.gid===st.gid&&x._sender===sender);
  if(ex){if(!Array.isArray(ex._ids))ex._ids=ex._id?[String(ex._id)]:[];
   // v125: snapshot-on-open replays every chunk row; a row already merged
   // must never append its points a second time.
   if(id&&ex._ids.includes(String(id)))return ex;
   if(id){ex._ids.push(String(id));if(!ex._id)ex._id=id;}
   if(st.pts&&ex.pts){const last=ex.pts[ex.pts.length-1];
    const add=(last&&st.pts.length&&last[0]===st.pts[0][0]&&last[1]===st.pts[0][1])?st.pts.slice(1):st.pts;
    ex.pts.push(...add);}
   return ex;}}
 const copy={...st,pts:st.pts?st.pts.slice():[],_sender:sender,_id:id,_ids:id?[String(id)]:[]};list.push(copy);return copy;
}
// v125 (Zain: close -> chat -> reopen = drawing gone, again): durability.
// Root holes: (1) a stroke POST retried only twice then was DROPPED — the
// stroke lived only in page memory, and closeDraw can trigger the SW
// update reload, so it vanished forever; (2) no board cache across reload;
// (3) reopen polled only incrementally, so any cursor/seen poisoning hid
// the board; (4) chunk retries had no client id, so a timeout-after-insert
// duplicated chunk points. Now: persistent outbox (retry until ACK, same
// cid, server dedupes), board+outbox cached in localStorage, and every
// open loads a full post-clear snapshot before incremental polling.
function drawStore(){try{return (typeof localStorage!=='undefined')?localStorage:null;}catch(e){return null;}}
function drawSerializeStroke(x){return{c:x.c,w:x.w,stamp:x.stamp,s:x.s,gid:x.gid,
 pts:(x.pts||[]).map(q=>[Math.round(q[0]*10000)/10000,Math.round(q[1]*10000)/10000]),
 _sender:x._sender,_id:x._id||null,_ids:Array.isArray(x._ids)?x._ids.slice(-40):(x._id?[String(x._id)]:[]),_at:x._at||0};}
function drawCacheSaveNow(){const ls=drawStore();if(!ls)return;
 const payload=keep=>JSON.stringify({v:1,strokes:drawStrokes.slice(-keep).map(drawSerializeStroke),
  lastId:drawLastId,clearSeen:drawClearSeen,clearAt:drawClearAt,outbox:drawOutbox.slice(-120)});
 try{ls.setItem('angi-draw-v1',payload(400));}
 catch(e){try{ls.setItem('angi-draw-v1',payload(140));}catch(_){}}}
function drawCacheSave(){if(drawCacheTimer)return;
 drawCacheTimer=setTimeout(()=>{drawCacheTimer=null;drawCacheSaveNow();},250);}
function drawCacheLoad(){if(drawCacheLoaded)return;drawCacheLoaded=true;
 const ls=drawStore();if(!ls)return;
 try{const d=JSON.parse(ls.getItem('angi-draw-v1')||'null');if(!d)return;
  if(!drawStrokes.length&&Array.isArray(d.strokes)){
   for(const raw of d.strokes.slice(-400)){const clean=cleanDrawClient(raw);if(!clean)continue;
    drawStrokes.push({...clean,_sender:(raw._sender==='Zain'||raw._sender==='Angi')?raw._sender:chatWho,
     _id:raw._id||null,_ids:Array.isArray(raw._ids)?raw._ids.map(String):(raw._id?[String(raw._id)]:[]),_at:raw._at||0});}}
  drawLastId=Math.max(drawLastId,parseInt(d.lastId)||0);
  drawClearSeen=Math.max(drawClearSeen,parseInt(d.clearSeen)||0);
  drawClearAt=Math.max(drawClearAt,parseInt(d.clearAt)||0);
  if(Array.isArray(d.outbox))for(const it of d.outbox.slice(-120)){
   if(it&&it.st&&cleanDrawClient(it.st)&&!drawOutbox.some(o=>o.st.cid&&o.st.cid===it.st.cid))
    drawOutbox.push({st:it.st,base:parseInt(it.base)||0,ready:it.ready?1:0,startedAt:it.startedAt||0,tries:0});}
 }catch(e){}}
function chunkDrawPts(pts,size){const out=[];if(!pts||!pts.length)return out;
 for(let i=0;i<pts.length;i+=size-1){out.push(pts.slice(i,i+size));if(i+size>=pts.length)break;}return out;}
// v101 (Zain: close + reopen = drawing crashed/broken): the board is KEPT
// across close/reopen — strokes, lastId, seen, redo. Wiping it on every
// open raced the still-in-flight poll/post from before the close: the old
// poll swallowed the fresh full sync and only a fragment painted, and an
// own stroke posted while closing was marked seen but never shown. Now
// reopen paints the kept board instantly and polls only what is new;
// clear/undo done while closed arrive as rows and are applied by pollDraw.
function openDraw(){$('chatMenu').hidden=true;const _pp=$('profilePanel');if(_pp)_pp.hidden=true;$('drawPage').hidden=false;
 drawDrawing=false;drawPointerId=null;drawCurrent=null;drawFails=0;
 drawCacheLoad();drawSnapshotNeeded=true; // v125: cache paints instantly, snapshot heals
 // v110: an EMPTY board on reopen full-resyncs from the server. If a bad
 // clear-filter/clock race ever emptied the list, drawLastId+drawSeen had
 // already advanced past the real strokes, so incremental polls returned
 // nothing and every reopen stayed blank until a page reload. Resetting
 // the cursor when empty reloads the post-clear board; a truly cleared
 // board simply reloads empty. Only on open, never mid-drawing.
 if(!drawStrokes.length&&drawSynced){drawLastId=0;drawSeen=new Set();drawClearSeen=0;drawClearAt=0;drawBase=0;drawReady=false;drawResync=true;}
 angiSafe(drawToolsRender);
 if(!drawSynced){const tx=$('drawLiveText');if(tx)tx.textContent='connecting…';}
 else setDrawLive(true);
 drawNeedsPaint=true;scheduleDrawPaint();
 clearInterval(drawTimer);drawTimer=setInterval(()=>{if(!document.hidden)pollDraw();},2000);
 pollDraw();drainDrawOutbox();}
function closeDraw(){try{flushDraw(true);}catch(e){}drawDrawing=false;drawPointerId=null;drawCurrent=null;drawPending=[];drawOverlapOnly=false;drawStyle=null;toggleMorse(false);drawCacheSaveNow();drainDrawOutbox();$('drawPage').hidden=true;clearInterval(drawTimer);drawTimer=null;clearTimeout(drawFlushTimer);
 /* SW update applies on chat close, never yank mid-chat from Draw/Hand close */}
function resetDrawState(){drawEpoch++;drawOutbox=[];drawCacheLoaded=false;try{const ls=drawStore();if(ls)ls.removeItem('angi-draw-v1');}catch(e){}drawStrokes=[];drawSeen=new Set();drawLastId=0;drawClearSeen=0;drawBase=0;drawRedoStack=[];drawPending=[];drawCurrent=null;drawDrawing=false;drawPointerId=null;drawReady=false;drawSynced=false;drawClearAt=0;drawNeedsPaint=true;drawResync=false;}
let drawPollBusy=false,drawPollQueued=false,drawSyncWaiters=[];
function drawWaitSync(){if(!drawPollBusy&&!drawPollQueued)return Promise.resolve();
 return new Promise(r=>{drawSyncWaiters.push(r);setTimeout(r,4000);});}
async function pollDraw(){if($('drawPage').hidden)return;
 if(drawPollBusy){drawPollQueued=true;return;} // a poll from before close/reopen
 // must not swallow this open's sync: queue one more right after it.
 drawPollBusy=true;
 try{
  // v125: first poll after open is a FULL post-clear snapshot (paged),
  // merged into the kept/cached board — cursor poisoning can no longer
  // hide strokes. Later polls are incremental from drawLastId.
  let after=drawSnapshotNeeded?0:drawLastId;
  for(let page=0;page<12;page++){
   const d=await chatFetch('GET',null,'draw=1&drawAfter='+after,8000);drawFails=0;drawReady=true;drawSynced=true;setDrawLive(true);
   const clearId=parseInt(d.clearId||'0')||0;let changed=false;
   if(clearId>drawClearSeen){
    drawClearSeen=clearId;if(d.clearAt)drawClearAt=d.clearAt;
    // a clear happened: drop synced strokes from before it. No-id local
    // strokes stay until the server stale-ACK decides (phone-clock proof).
    drawStrokes=drawStrokes.filter(x=>!x._id||parseInt(x._id)>clearId);
    if(drawDrawing&&drawBase<clearId){drawDrawing=false;drawPointerId=null;drawPending=[];drawCurrent=null;drawEpoch++;}
    drawRedoStack=[];changed=true;}
   const rows=Array.isArray(d.draw)?d.draw:[];
   rows.forEach(row=>{try{const rid=parseInt(row.id);if(!isFinite(rid))return;drawLastId=Math.max(drawLastId,rid);
    if(rid<=drawClearSeen)return;
    let st;try{st=JSON.parse(row.stroke);}catch(e){drawSeen.add(String(row.id));return;}
    if(st.clear){drawStrokes=drawStrokes.filter(x=>!x._id||parseInt(x._id)>rid);drawRedoStack=[];changed=true;return;}
    if(st.undo){drawStrokes=drawStrokes.filter(x=>x.gid!==st.undo);changed=true;return;}
    if(st.undoId){drawStrokes=drawStrokes.filter(x=>String(x._id)!==String(st.undoId));changed=true;return;}
    const clean=cleanDrawClient(st);if(!clean)return;
    // merge even own echo: row-id dedupe inside mergeDrawStroke makes
    // snapshot replay exact, and a missing chunk is filled back in.
    const before=drawStrokes.length;
    const ex=clean.gid?drawStrokes.find(x=>x.gid===clean.gid&&x._sender===row.sender):null;
    const ptsBefore=ex&&ex.pts?ex.pts.length:0;
    mergeDrawStroke(drawStrokes,clean,row.sender,row.id);
    if(drawStrokes.length!==before||(ex&&ex.pts&&ex.pts.length!==ptsBefore))changed=true;
    drawSeen.add(String(row.id));
   }catch(e){}}); // one bad row never kills the sync
   if(clearId>drawLastId)drawLastId=clearId;
   if(!drawDrawing)drawBase=drawClearSeen;
   drawResync=false;
   if(changed||drawNeedsPaint)redrawDraw();
   drawCacheSave();
   if(rows.length<1000)break;
   after=parseInt(rows[rows.length-1].id)||after;
   if($('drawPage').hidden)break;
  }
  drawSnapshotNeeded=false;
 }catch(e){drawFails++;if(drawFails>=3)setDrawLive(false);}
 finally{drawPollBusy=false;
  if(drawNeedsPaint&&!$('drawPage').hidden)redrawDraw();
  const queued=drawPollQueued;drawPollQueued=false;
  if(queued&&!$('drawPage').hidden){pollDraw().then(()=>{const w=drawSyncWaiters;drawSyncWaiters=[];w.forEach(r=>r());});}
  else{const w=drawSyncWaiters;drawSyncWaiters=[];w.forEach(r=>r());}}}
// v110: an own stroke MUST carry its server id. Before, POST only marked
// the id "seen" and never set _id, so the clear filter judged own strokes
// by phone-clock _at vs server clearAt — a phone clock behind the server
// deleted post-clear strokes, and "seen" stopped them ever coming back.
function drawMarkPosted(st,id){if(!id)return;drawSeen.add(String(id));
 const ex=drawStrokes.find(x=>x.gid===st.gid&&x._sender===chatWho);
 if(ex){if(!ex._id)ex._id=id;if(!Array.isArray(ex._ids))ex._ids=[];if(!ex._ids.includes(String(id)))ex._ids.push(String(id));}
 else{mergeDrawStroke(drawStrokes,{...st,pts:st.pts?st.pts.slice():[]},chatWho,id);redrawDraw();}
 drawCacheSave();}
function postDrawStroke(st,epoch,startedAt){
 // v125: every chunk gets a client id and a PERSISTENT outbox seat. It is
 // removed only on server ACK (or definitive stale-clear), never dropped
 // after N tries, and survives close/reload/SW-update via localStorage.
 if(!st.cid)st.cid=(st.gid||newGid())+'-'+(++drawChunkSeq)+'-'+Date.now().toString(36);
 if(!drawOutbox.some(o=>o.st.cid===st.cid))
  drawOutbox.push({st,base:drawBase,ready:drawReady?1:0,startedAt:startedAt||Date.now(),tries:0,epoch:drawEpoch});
 drawCacheSaveNow();drainDrawOutbox();}
async function drainDrawOutbox(){
 if(drawOutboxBusy||!drawOutbox.length)return;drawOutboxBusy=true;
 try{while(drawOutbox.length){
  const item=drawOutbox[0];
  await drawWaitSync();
  try{
   const d=await chatFetch('POST',{sender:chatWho,action:'draw',stroke:JSON.stringify(item.st),base:item.base,ready:item.ready},null,8000);
   if(d&&d.stale){ // board was cleared while this stroke was in flight
    const clearAt=parseInt(d.clearAt||'0')||0;
    if(item.startedAt&&clearAt&&item.startedAt>clearAt+2500&&item.base<(parseInt(d.clearId||'0')||0)){
     // fresh stroke that only raced the clear news: repost in new epoch
     drawClearSeen=Math.max(drawClearSeen,parseInt(d.clearId||'0')||0);drawBase=drawClearSeen;
     item.base=drawClearSeen;item.ready=1;drawCacheSaveNow();continue;}
    drawOutbox.shift();
    if(!drawOutbox.some(o=>o.st.gid===item.st.gid))
     drawStrokes=drawStrokes.filter(x=>!(x.gid===item.st.gid&&x._sender===chatWho));
    redrawDraw();drawCacheSaveNow();pollDraw();continue;}
   if(d&&d.id&&(item.epoch==null||item.epoch===drawEpoch))drawMarkPosted(item.st,d.id); // ACK from before a Clear must not resurrect a ghost stroke
   drawOutbox.shift();drawCacheSaveNow();setDrawLive(true);
  }catch(e){
   item.tries=(item.tries||0)+1;drawCacheSaveNow();
   if(item.tries===3){setDrawLive(false);toast('Drawing connection weak — your stroke is saved on this phone and will send itself.');}
   await new Promise(r=>setTimeout(r,Math.min(15000,600*Math.pow(2,Math.min(5,item.tries)))));
   if(!$('drawPage').hidden)pollDraw();
  }
 }}finally{drawOutboxBusy=false;}}
if(typeof window!=='undefined'&&window.addEventListener)
 window.addEventListener('online',()=>{drainDrawOutbox();if(!$('drawPage').hidden)pollDraw();});
function flushDraw(force){if(!drawPending.length||(drawPending.length<2&&drawOverlapOnly))return;
 if(!force&&Date.now()-drawFlushAt<180&&drawPending.length<40){clearTimeout(drawFlushTimer);drawFlushTimer=setTimeout(()=>flushDraw(true),200);return;}
 clearTimeout(drawFlushTimer);drawFlushAt=Date.now();
 const pts=drawPending;drawPending=[pts[pts.length-1]];drawOverlapOnly=true;
 const sty=drawStyle||{c:drawColor,w:drawBrush};
 postDrawStroke({c:sty.c,w:sty.w,pts,gid:drawGid},drawEpoch,drawStartedAt);}
async function clearDraw(){if(!(await askBox('Clear the whole drawing for both of you?')))return;
 drawEpoch++;drawPending=[];drawDrawing=false;drawPointerId=null;drawCurrent=null;clearTimeout(drawFlushTimer);
 drawOutbox=[];drawCacheSaveNow();
 const keepEpoch=drawEpoch;
 try{const d=await chatFetch('POST',{sender:chatWho,action:'drawClear'},null,8000);
  if(keepEpoch!==drawEpoch)return;
  drawStrokes=[];drawRedoStack=[];redrawDraw();drawCacheSaveNow();
  if(d&&d.id){drawSeen.add(String(d.id));drawClearSeen=Math.max(drawClearSeen,parseInt(d.id));drawBase=drawClearSeen;drawLastId=Math.max(drawLastId,parseInt(d.id));}
  drawCacheSaveNow();toast('Board cleared for both ✿');
 }catch(e){setDrawLive(false);toast('Clear did not reach. Check internet.','Retry',clearDraw);pollDraw();}}
async function drawUndo(){if(drawUndoBusy)return;drawUndoBusy=true;
 // Snapshot MY latest stroke BEFORE the server round-trip: the poll may
 // apply the undo tombstone first, and redo must still remember the line.
 const mine=[...drawStrokes].reverse().find(x=>x._sender===chatWho);
 try{flushDraw(true);
  for(let i=0;i<40&&drawOutbox.length;i++)await new Promise(r=>setTimeout(r,200));
  if(drawOutbox.length){toast('Your line is still sending — undo in a moment ✿');return;}
  const d=await chatFetch('POST',{sender:chatWho,action:'drawUndo'},null,8000);
  if(!d||!d.undone){toast('Nothing of yours to undo ✿');return;}
  if(d.id)drawSeen.add(String(d.id));
  let removed=null;
  if(d.gid){removed=(mine&&mine.gid===d.gid)?mine:drawStrokes.find(x=>x.gid===d.gid);
   drawStrokes=drawStrokes.filter(x=>x.gid!==d.gid);}
  else if(d.undoId){removed=(mine&&String(mine._id)===String(d.undoId))?mine:drawStrokes.find(x=>String(x._id)===String(d.undoId));
   drawStrokes=drawStrokes.filter(x=>String(x._id)!==String(d.undoId));}
  if(removed)drawRedoStack.push({c:removed.c,w:removed.w,pts:removed.pts?removed.pts.slice():[],stamp:removed.stamp,s:removed.s});
  redrawDraw();drawCacheSaveNow();toast('Your last line is undone ↩');
 }catch(e){toast('Undo did not reach. Check internet.','Retry',drawUndo);}
 finally{drawUndoBusy=false;}}
async function drawRedo(){if(drawUndoBusy)return;const item=drawRedoStack.pop();
 if(!item){toast('Nothing to redo ✿');return;}
 drawUndoBusy=true;const gid=newGid();drawBase=drawClearSeen;
 try{const chunks=item.stamp?[item.pts]:chunkDrawPts(item.pts,200);
  for(const pts of chunks){const st=item.stamp?{stamp:item.stamp,s:item.s,pts,gid}:{c:item.c,w:item.w,pts,gid};
   mergeDrawStroke(drawStrokes,{...st,pts:pts.slice()},chatWho,null);
   postDrawStroke(st,drawEpoch,Date.now());}
  redrawDraw();drawCacheSaveNow();toast('Line is back ↪');
 }catch(e){drawRedoStack.push(item);toast('Redo did not reach. Check internet.','Retry',drawRedo);}
 finally{drawUndoBusy=false;}}
function saveDraw(){try{const W=900,H=1200,c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
 const g=ctx.createRadialGradient(W/2,0,80,W/2,H*.6,H);g.addColorStop(0,'#3a1d30');g.addColorStop(1,'#21101c');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 drawStrokes.forEach(st=>paintStroke(ctx,st,W,H,true));
 const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='angi-drawing.png';document.body.appendChild(a);a.click();a.remove();toast('Drawing saved ⬇');}catch(e){toast('Save did not work on this phone.');}}
function artPoint(e,cv){const r=cv.getBoundingClientRect();return[Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))];}
function bindArtInput(cv,down,move,up){
 if(window.PointerEvent){
  cv.addEventListener('pointerdown',e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(_){}down(e);});
  cv.addEventListener('pointermove',e=>{if(e.isPrimary===false)return;move(e);});
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('lostpointercapture',up);
 }else{
  const conv=t=>({clientX:t.clientX,clientY:t.clientY,pointerId:t.identifier});
  cv.addEventListener('touchstart',e=>{e.preventDefault();down(conv(e.changedTouches[0]));},{passive:false});
  cv.addEventListener('touchmove',e=>{e.preventDefault();move(conv(e.changedTouches[0]));},{passive:false});
  cv.addEventListener('touchend',e=>{e.preventDefault();up(conv(e.changedTouches[0]));},{passive:false});
  cv.addEventListener('touchcancel',e=>up(conv(e.changedTouches[0])),{passive:false});
 }
 cv.addEventListener('gesturestart',e=>e.preventDefault());
}
function bindDrawCanvas(cv){
 bindArtInput(cv,
  e=>{if(drawDrawing&&drawPointerId!==null&&e.pointerId!==undefined&&e.pointerId!==drawPointerId){if(Date.now()-drawLastActivity<1500)return;flushDraw(true);}
   drawLastActivity=Date.now();drawStartedAt=Date.now();drawBase=drawClearSeen;
   const pt=artPoint(e,cv);
   if(drawTool==='stamp'){const gid=newGid();drawRedoStack=[];
    const st={stamp:drawStamp,s:0.16,pts:[pt],gid,_sender:chatWho,_at:Date.now()};drawStrokes.push(st);redrawDraw();
    postDrawStroke({stamp:drawStamp,s:0.16,pts:[pt],gid},drawEpoch,drawStartedAt);return;}
   drawDrawing=true;drawPointerId=(e.pointerId===undefined?null:e.pointerId);drawGid=newGid();drawRedoStack=[];drawStyle={c:drawColor,w:drawBrush};
   drawLastPt=pt;drawPending=[pt];drawOverlapOnly=false;
   drawCurrent={c:drawStyle.c,w:drawStyle.w,pts:[pt],gid:drawGid,_sender:chatWho,_at:Date.now()};drawStrokes.push(drawCurrent);
   redrawDraw();},
  e=>{if(!drawDrawing||!drawCurrent)return;if(drawPointerId!==null&&e.pointerId!==undefined&&e.pointerId!==drawPointerId)return;drawLastActivity=Date.now();const pt=artPoint(e,cv);
   const prev=drawCurrent.pts[drawCurrent.pts.length-1];
   const r=cv.parentElement.getBoundingClientRect();
   if(Math.abs(pt[0]-prev[0])*r.width<1.2&&Math.abs(pt[1]-prev[1])*r.height<1.2)return;
   drawCurrent.pts.push(pt);
   const ctx=cv.getContext('2d');const dpr=Math.min(2,window.devicePixelRatio||1);ctx.setTransform(dpr,0,0,dpr,0,0);
   paintStroke(ctx,{c:drawCurrent.c,w:drawCurrent.w,pts:[prev,pt]},r.width,r.height,false);
   drawPending.push(pt);drawOverlapOnly=false;drawLastPt=pt;if(drawPending.length>=240)flushDraw(true);else flushDraw(false);},
  e=>{if(!drawDrawing)return;if(e&&drawPointerId!==null&&e.pointerId!==undefined&&e.pointerId!==drawPointerId)return;
   drawDrawing=false;drawPointerId=null;flushDraw(true);drawCurrent=null;redrawDraw();});
 // Board resize (zoom, URL bar, rotation, tools wrapping) must repaint from
 // normalized points, never leave a CSS-stretched bitmap behind.
 cv.addEventListener('contextlost',e=>{try{e.preventDefault();}catch(_){}drawNeedsPaint=true;
  setTimeout(()=>{if(!$('drawPage').hidden)redrawDraw();},60);});
 cv.addEventListener('contextrestored',()=>{if(!$('drawPage').hidden)redrawDraw();});
 if(window.ResizeObserver){let lastW=0,lastH=0,rt=null;
  new ResizeObserver(()=>{const r=cv.parentElement.getBoundingClientRect();
   if(Math.abs(r.width-lastW)<2&&Math.abs(r.height-lastH)<2&&!drawNeedsPaint)return;lastW=r.width;lastH=r.height;
   clearTimeout(rt);rt=setTimeout(()=>{if(!$('drawPage').hidden)redrawDraw();},40);}).observe(cv.parentElement);}
}
bindDrawCanvas($('drawCanvas'));

// --- handwriting ---
function handPaper(ctx,w,h){const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fffaf2');g.addColorStop(1,'#fdf1e3');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='rgba(194,77,116,.16)';ctx.lineWidth=1;for(let y=h*0.10;y<h;y+=h*0.075){ctx.beginPath();ctx.moveTo(w*0.07,y);ctx.lineTo(w*0.93,y);ctx.stroke();}
 ctx.fillStyle='rgba(194,77,116,.35)';ctx.font=(w*0.045)+'px Georgia';ctx.textAlign='center';ctx.fillText('✿',w/2,h*0.055);}
function redrawHand(){const cv=$('handCanvas');const{w,h,dpr}=fitCanvas(cv);const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);handPaper(ctx,w,h);handStrokes.forEach(st=>paintStroke(ctx,st,w,h,true));if(handCurrent)paintStroke(ctx,handCurrent,w,h,true);}
let handLoaded=false;
function handSave(){try{localStorage.setItem('angi-hand-v1',JSON.stringify(handStrokes.slice(-300)));}catch(e){}}
function handLoad(){if(handLoaded)return;handLoaded=true;
 try{const d=JSON.parse(localStorage.getItem('angi-hand-v1')||'[]');
  if(Array.isArray(d))handStrokes=d.filter(st=>st&&Array.isArray(st.pts)&&st.pts.length).slice(-300);}catch(e){}}
function openHand(){$('chatMenu').hidden=true;const _pp=$('profilePanel');if(_pp)_pp.hidden=true;$('handPage').hidden=false;handCurrent=null;handPointerId=null;handLoad();
 artTools($('handTools'),HAND_COLORS,()=>handColor,c=>handColor=c,()=>handBrush,w=>handBrush=w,
  '<span class="sep"></span><button class="artbtn wide" data-act="undo">↩ Undo</button><button class="artbtn wide" data-act="clear">Clear</button>');
 redrawHand();requestAnimationFrame(()=>{if(!$('handPage').hidden)redrawHand();});}
function closeHand(){if(handCurrent&&handCurrent.pts&&handCurrent.pts.length){handStrokes.push(handCurrent);handSave();}$('handPage').hidden=true;handCurrent=null;
 /* SW update applies on chat close, never yank mid-chat from Draw/Hand close */}
function handUndo(){handStrokes.pop();handSave();redrawHand();}
let handSending=false;
async function sendHand(){if(handSending)return;if(!handStrokes.length){toast('Write something first ✿');return;}
 handSending=true;const btn=$('handSendBtn');if(btn){btn.disabled=true;btn.textContent='Sending…';}
 try{const W=900,H=1200,c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
 handPaper(ctx,W,H);handStrokes.forEach(st=>paintStroke(ctx,st,W,H,true));
 const d=shrinkDataUrl(c,700000);
 await postChat({t:'photo',d,w:c.width,h:c.height});handStrokes=[];handSave();closeHand();toast('Note queued — it sends itself when internet is back ✿');}
 catch(e){toast('Note did not send ('+e.message+'). Your writing is still here.','Retry',sendHand);}
 finally{handSending=false;if(btn){btn.disabled=false;btn.textContent='Send ✿';}}}
(function(){const cv=$('handCanvas');
 bindArtInput(cv,
  e=>{if(handCurrent&&handPointerId!==null&&e.pointerId!==undefined&&e.pointerId!==handPointerId){if(Date.now()-handLastActivity<1500)return;handStrokes.push(handCurrent);handCurrent=null;}
   handLastActivity=Date.now();
   handPointerId=(e.pointerId===undefined?null:e.pointerId);
   handCurrent={c:handColor,w:handBrush,pts:[artPoint(e,cv)]};redrawHand();},
  e=>{if(!handCurrent)return;if(handPointerId!==null&&e.pointerId!==undefined&&e.pointerId!==handPointerId)return;handLastActivity=Date.now();const pt=artPoint(e,cv);const prev=handCurrent.pts[handCurrent.pts.length-1];handCurrent.pts.push(pt);
   const r=cv.parentElement.getBoundingClientRect();const ctx=cv.getContext('2d');const dpr=Math.min(2,window.devicePixelRatio||1);ctx.setTransform(dpr,0,0,dpr,0,0);
   paintStroke(ctx,{c:handCurrent.c,w:handCurrent.w,pts:[prev,pt]},r.width,r.height,false);},
  e=>{if(!handCurrent)return;if(e&&handPointerId!==null&&e.pointerId!==undefined&&e.pointerId!==handPointerId)return;handStrokes.push(handCurrent);handCurrent=null;handPointerId=null;handSave();redrawHand();});
})();
window.addEventListener('resize',()=>{if(!$('drawPage').hidden)redrawDraw();if(!$('handPage').hidden)redrawHand();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(!$('drawPage').hidden)pollDraw();if(document.body.classList.contains('chat-open'))pollChat();});

// ===== v76 Angi AI sidebar — automatic provider detection + free model =====
// The key lives ONLY in this phone's localStorage and travels per-request in
// a header. It is never sent in chat with Muse, never stored on the server.
let aiHistory=[],aiBusy=false,aiPickedProvider='',aiCloseToken=0,aiSwipeBound=false,aiAnswers=[],aiSetupForced=false;
const AI_INFO={
 gemini:{label:'Gemini',free:'free model: Gemini Flash-Lite · up to ~500/day'},
 groq:{label:'Groq',free:'free model: GPT-OSS 120B'},
 openrouter:{label:'OpenRouter',free:'free model: auto-chosen free'},
 vaaya:{label:'Vaaya',free:'free model: Vaaya free · 200k tokens/day · no training'},
 tensornet:{label:'TensorNet',free:'free backup: Qwen3 14B · no key · slower'},
 openai:{label:'OpenAI',free:'mini model',warn:'OpenAI has no free tier — this uses your paid balance.'}};
function extractAIKey(raw){const s=String(raw||'').replace(/[\u200B-\u200D\uFEFF]/g,'').trim();
 // He may copy the whole Telegram message, not only the key. Find the key
 // inside the paste, on this phone only; the rest of the message is dropped
 // and never sent anywhere. Order matters: sk-or- before sk-.
 const pats=[/vaaya_sk_[0-9A-Za-z_-]{10,}/,/AIza[0-9A-Za-z_-]{20,}/,/AQ\.[0-9A-Za-z_-]{10,}/,/gsk_[0-9A-Za-z_-]{20,}/,/sk-or-[0-9A-Za-z_-]{20,}/,/sk-(?:proj-)?[0-9A-Za-z_-]{20,}/];
 for(const p of pats){const m=s.match(p);if(m)return m[0];}
 // Key broken across lines/spaces by Telegram copying: join and retry.
 const compact=s.replace(/\s+/g,'');
 for(const p of pats){const m=compact.match(p);if(m)return /^AIza/.test(m[0])?m[0].slice(0,39):m[0];}
 // Unknown company: inside a whole message, the key is the longest token.
 if(/\s/.test(s)){const toks=s.match(/[A-Za-z0-9][A-Za-z0-9._-]{19,}/g)||[];
  if(toks.length)return toks.sort((a,b)=>b.length-a.length)[0];}
 return s.replace(/^["'`\u201C\u201D\u2018\u2019<(\[]+|["'`\u201C\u201D\u2018\u2019>)\].,;:]+$/g,'');}
function aiKeyPaste(e){
 // v80 root-cause fix: this is a one-line password box, so a pasted
 // multi-line Telegram message was cut at the first line break and the
 // key on a later line never arrived. Catch the paste before the box
 // sees it, keep only the key, drop the rest of the message.
 const t=e.clipboardData&&e.clipboardData.getData('text');
 if(!t)return;
 const k=extractAIKey(t);
 if(k&&k!==t.trim()){e.preventDefault();$('aiKeyInput').value=k;aiKeyTyped();
  toast('\u273f Angi found the key inside your paste');}}
function detectAIProvider(k){k=extractAIKey(k);
 if(/^vaaya_sk_/.test(k))return'vaaya';
 if(/^AIza/.test(k)||/^AQ\./.test(k))return'gemini';
 if(/^gsk_/.test(k))return'groq';
 if(/^sk-or-/.test(k))return'openrouter';
 if(/^sk-/.test(k))return'openai';
 return null;}
function aiSaved(){return{key:localStorage.getItem('angi-ai-key')||'',provider:localStorage.getItem('angi-ai-provider')||'',model:localStorage.getItem('angi-ai-model')||''};}
function aiSharedInfo(){try{const d=JSON.parse(localStorage.getItem('angi-ai-shared')||'null');return d&&d.shared&&AI_INFO[d.provider]?d:null;}catch(e){return null;}}
function setAiShared(d){try{if(d&&d.shared)localStorage.setItem('angi-ai-shared',JSON.stringify({shared:true,provider:d.provider,providerLabel:d.providerLabel||'',freeLabel:d.freeLabel||''}));else localStorage.removeItem('angi-ai-shared');}catch(e){}}
function aiBackupOn(){try{return localStorage.getItem('angi-ai-backup')==='tensornet';}catch(e){return false;}}
function aiEffectiveProvider(){if(aiBackupOn())return'tensornet';const s=aiSaved();if(s.key&&s.provider&&AI_INFO[s.provider])return s.provider;const sh=aiSharedInfo();return sh?sh.provider:'';}
function aiToday(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function aiCount(){try{const c=JSON.parse(localStorage.getItem('angi-ai-count')||'{}');return c.date===aiToday()?(parseInt(c.n)||0):0;}catch(e){return 0;}}
function aiCountBump(){const n=aiCount()+1;try{localStorage.setItem('angi-ai-count',JSON.stringify({date:aiToday(),n}));}catch(e){}updateAISub();return n;}
// v153 app-awareness bridge (Zain order): AI knows today's books, verse,
// movie and library titles. PUBLIC app content only — no chat messages,
// no secret code/key/PIN/GPS, no personal notes. Compact, hard-capped.
/*AI-CTX-PURE-START*/
function aiBuildContext(d){d=d||{};const cut=(x,n)=>String(x==null?'':x).replace(/\s+/g,' ').trim().slice(0,n);
 const lines=[];const items=Array.isArray(d.today)?d.today:[];
 if(d.date||d.label)lines.push('Angi app today: '+cut([d.date,d.label].filter(Boolean).join(' · '),160));
 if(items.length){lines.push("Today's books:");
  for(const it of items.slice(0,6)){if(!it||!it.title)continue;
   const about=cut(it.summary||(Array.isArray(it.body)?it.body.join(' '):it.body),600);
   let line='- ['+cut(it.category||'Book',30)+'] '+cut(it.title,140)+(it.subtitle?' — '+cut(it.subtitle,140):'')+(about?'. '+about:'');
   if(Array.isArray(it.terms)&&it.terms.length){const t=it.terms.slice(0,5).map(x=>cut(x&&x[0],40)+' = '+cut(x&&x[1],90)).filter(x=>x.length>3).join('; ');if(t)line+=' Words: '+cut(t,300);}
   lines.push(line);}}
 const v=d.verse;
 if(v&&(v.translation||v.source))lines.push('Verse of the day: '+cut(v.source,80)+' — "'+cut(v.translation,400)+'"'+(v.meaning?' Deep meaning: '+cut(v.meaning,500):''));
 const m=d.movie;
 if(m&&m.title)lines.push("Today's movie: "+cut(m.title,120)+(m.year?' ('+cut(m.year,10)+')':'')+(m.genre?' · '+cut(m.genre,60):'')+(m.point?'. Point: '+cut(m.point,350):'')+(m.moral?' Moral: '+cut(m.moral,350):''));
 const lib=Array.isArray(d.library)?d.library:[];
 if(lib.length)lines.push('Library: '+lib.length+' books. Newest: '+lib.slice(0,12).map(it=>'['+cut((it&&it.category)||'Book',30)+'] '+cut(it&&it.title,110)+((it&&it.date)?' ('+cut(it.date,12)+')':'')).join('; '));
 return lines.join('\n').slice(0,6000);}
/*AI-CTX-PURE-END*/
let aiCtxExtra=null,aiCtxPromise=null,aiCtxCache={key:'',text:''};
function aiMoviesNow(){try{return (typeof movies!=='undefined'&&Array.isArray(movies))?movies:[];}catch(e){return[];}}
function aiWarmContext(){if(aiCtxPromise)return aiCtxPromise;
 aiCtxPromise=(async()=>{const extra={verse:null,movie:null,daily:null,library:null};
  const grab=async url=>{try{return await(await fetch(url)).json();}catch(e){return null;}};
  const jobs=[grab('/data/verses.json').then(d=>{if(d&&d.items&&d.items[0])extra.verse=d.items[0];})];
  if(!today.length)jobs.push(grab('/data/daily.json').then(d=>{if(d)extra.daily=d;}));
  if(!aiMoviesNow().length)jobs.push(grab('/data/movies.json').then(d=>{if(d&&d.items&&d.items.length)extra.movie=d.items.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];}));
  if(!library.length)jobs.push(grab('/data/archive.json').then(d=>{if(d&&d.items)extra.library=d.items;}));
  await Promise.all(jobs);aiCtxExtra=extra;return extra;})().catch(()=>null);
 return aiCtxPromise;}
async function aiAppContext(){
 try{await Promise.race([aiWarmContext(),new Promise(r=>setTimeout(r,2500))]);}catch(e){}
 const ex=aiCtxExtra||{};const mv=aiMoviesNow();
 const items=today.length?today:((ex.daily&&ex.daily.items)||[]);
 const date=(items[0]&&items[0].date)||(ex.daily&&ex.daily.date)||aiToday();
 const label=(($('todayLabel')&&$('todayLabel').textContent)||'').trim()||(ex.daily&&ex.daily.label)||'';
 const verse=ex.verse||null;const movie=mv[0]||ex.movie||null;
 const lib=library.length?library:(ex.library||[]);
 const key=[date,verse&&verse.date,movie&&movie.date,lib.length,items.map(i=>i.title).join('|')].join('~');
 if(aiCtxCache.key===key&&aiCtxCache.text)return aiCtxCache.text;
 const text=aiBuildContext({date,label,today:items,verse,movie,library:lib});
 aiCtxCache={key,text};return text;}
async function aiPrivacyOk(){if(localStorage.getItem('angi-ai-privacy-ok')==='1')return true;
 const s=aiSaved();const ep=aiEffectiveProvider();const label=ep?AI_INFO[ep].label:'the AI company';
 const vaayaNote=ep==='vaaya'?' Vaaya says your asks are never used to train AI, but Vaaya still receives them to answer.':ep==='tensornet'?' TensorNet needs no sign-up and says asks are not stored, but do not send personal things, passwords or secrets there.':' On a free key, '+label+' may keep it, review it, or use it to improve its models.';
 const keyNote=ep==='tensornet'?' No key is used for the backup. Your saved key stays safe on this phone.':s.key?' Your key itself stays only on this phone.':' The shared key is locked on the Angi server — it is not on this phone, and you never see it.';
 const ok=await askBox('Privacy first ✿ What you ask here goes to '+label+'. Today\'s public book and verse titles go with your ask so AI can answer about them.'+vaayaNote+' Do not send secrets, passwords, or very private things.'+keyNote+' Send anyway?');
 if(ok)try{localStorage.setItem('angi-ai-privacy-ok','1');}catch(e){}
 return ok;}
function aiIsOpen(){const w=$('aiWrap');return!!w&&!w.hidden&&w.classList.contains('open');}
function updateAISub(){const s=aiSaved(),el=$('aiSub');if(!el)return;const sh=aiSharedInfo();
 if(aiBackupOn())el.textContent='TensorNet backup · free · today '+aiCount()+' asks';
 else if(s.key&&s.provider&&AI_INFO[s.provider])el.textContent=AI_INFO[s.provider].label+(s.model?' · '+s.model:'')+(s.provider==='openai'?' · paid':' · free')+(sh?' · shared 💞':'')+' · today '+aiCount()+' asks';
 else if(sh)el.textContent=AI_INFO[sh.provider].label+' · shared for both 💞 · '+(sh.provider==='openai'?'paid':'free')+' · today '+aiCount()+' asks';
 else el.textContent='free model · auto · today '+aiCount()+' asks';}
function refreshAISetup(force){const s=aiSaved();const sh=aiSharedInfo();const bk=aiBackupOn();
 if(force)aiSetupForced=true;
 $('aiSetup').hidden=!(aiSetupForced||(!s.key&&!sh&&!bk));
 if($('aiBackupBtn'))$('aiBackupBtn').hidden=bk;
 if($('aiBackKeyBtn'))$('aiBackKeyBtn').hidden=!bk;
 if($('aiBackupState'))$('aiBackupState').textContent=bk?'🆓 TensorNet backup is ON — free Qwen, no key, slower, sometimes pauses. Do not send personal things or secrets. Your saved key is still safe on this phone.':'';
 $('aiKeyRemove').hidden=!s.key;
 if($('aiShareBtn'))$('aiShareBtn').hidden=!!sh;
 if($('aiUnshareBtn'))$('aiUnshareBtn').hidden=!sh;
 if($('aiSharedState'))$('aiSharedState').textContent=sh?'💞 Shared AI is on — '+AI_INFO[sh.provider].label+' works on both phones. She never sees the key. Only the key and daily limit are shared. Your AI chats stay on your phone — she cannot see your asks, and you cannot see hers.':'';
 if(s.key&&s.provider&&AI_INFO[s.provider]&&!$('aiKeyState').dataset.keep)$('aiKeyState').textContent='✓ '+AI_INFO[s.provider].label+' key saved on this phone'+(s.model?' · '+s.model:'')+'. Paste a new key to change it.';
 updateAISub();}
function toggleAISetup(){const p=$('aiSetup');const show=p.hidden;aiSetupForced=show;refreshAISetup(show);if(show){checkSharedAI();$('aiKeyInput').focus();}}
function openAI(prefill){const w=$('aiWrap');if(!w)return;angiFitViewport();
 aiCloseToken++;w.hidden=false;aiSetupForced=false;
 requestAnimationFrame(()=>requestAnimationFrame(()=>w.classList.add('open')));
 refreshAISetup(false);checkSharedAI();aiWarmContext();
 if(!$('aiMsgs').children.length)aiHello();
 if(prefill!=null){$('aiInput').value=prefill;}
 if(!aiSwipeBound){aiSwipeBound=true;let sx=null;const side=$('aiSide');
  side.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;},{passive:true});
  side.addEventListener('touchend',e=>{if(sx!=null&&e.changedTouches[0].clientX-sx>72)closeAI();sx=null;},{passive:true});}
 setTimeout(()=>{if(prefill!=null)$('aiInput').focus();},420);}
function closeAI(instant){const w=$('aiWrap');if(!w||w.hidden)return;
 w.classList.remove('open');
 if(instant){w.hidden=true;return;}
 const tok=++aiCloseToken;setTimeout(()=>{if(tok===aiCloseToken)w.hidden=true;},420);}
function aiHello(){$('aiMsgs').innerHTML='<div class="aihello"><div class="big">✨</div>Assalamu alaikum ✿<br>I know the books, verse and movie of today 📚<br>Tap 🔭 Sources and ask about the universe —<br>I answer from real NASA, arXiv and open books.</div>';}
function clearAI(){aiHistory=[];aiAnswers=[];aiHello();toast('AI chat cleared');}
function aiKeyTyped(){const raw=$('aiKeyInput').value.trim();const k=extractAIKey(raw);const det=$('aiDetect'),pick=$('aiPicker');
 if(!raw){det.textContent='';pick.hidden=true;aiPickedProvider='';return;}
 const p=detectAIProvider(k);
 if(p){aiPickedProvider='';pick.hidden=true;
  det.innerHTML='✓ <b>'+AI_INFO[p].label+' key</b> — '+esc(AI_INFO[p].free)+(k!==raw?' · Angi found the key inside your paste ✿':'')+(AI_INFO[p].warn?' <span class="warn">⚠ '+esc(AI_INFO[p].warn)+'</span>':'');
 }else if(k.length>8){det.textContent='Angi could not tell which company this key belongs to — choose it, Angi will remember ✿';pick.hidden=false;}
 else{det.textContent='Keep pasting the whole key…';pick.hidden=true;}}
function aiPickProvider(p){aiPickedProvider=p;$('aiPicker').hidden=true;
 $('aiDetect').innerHTML='✓ <b>'+AI_INFO[p].label+' key</b> (your choice) — '+esc(AI_INFO[p].free)+(AI_INFO[p].warn?' <span class="warn">⚠ '+esc(AI_INFO[p].warn)+'</span>':'');}
async function aiActionFetch(payload,keyOverride,providerOverride){
 const s=aiSaved();
 // Manual backup tap only (v154): asks go to TensorNet with NO key sent.
 // Test/share/status pass an explicit keyOverride and are never rerouted.
 const useBackup=aiBackupOn()&&keyOverride===undefined;
 const key=useBackup?'':(keyOverride!==undefined?keyOverride:s.key);
 // No local key: send no key and no provider — server uses the shared key.
 const provider=useBackup?'tensornet':(providerOverride||(key?(s.provider||detectAIProvider(key)||'') :''));
 const typed=($('chatCode')&&$('chatCode').value||'').replace(/[^a-zA-Z0-9-]/g,'').toLowerCase();
 const headers={'Content-Type':'application/json','x-angi-code':typed||savedCode()};
 if(key)headers['x-ai-key']=key;
 const ctl=('AbortController' in window)?new AbortController():null;
 const to=ctl?setTimeout(()=>ctl.abort(),provider==='tensornet'?50000:30000):null;
 try{const r=await fetch('/api/ai',{method:'POST',cache:'no-store',signal:ctl?ctl.signal:undefined,headers,
   body:JSON.stringify({...payload,provider:provider||undefined})});
  let d=null;try{d=await r.json();}catch(e){}
  if(!r.ok){const e=new Error((d&&d.message)||'The AI could not answer. Try again.');e.code=d&&d.error;e.status=r.status;throw e;}
  return d;
 }catch(e){if(e&&e.name==='AbortError')throw new Error('The AI is taking too long. Check internet and try again.');throw e;}
 finally{if(to)clearTimeout(to);}}
async function aiFetch(payload,keyOverride,providerOverride){aiCountBump();return aiActionFetch(payload,keyOverride,providerOverride);}
async function checkSharedAI(){try{const d=await aiActionFetch({action:'shared-status'},'','');
  setAiShared(d&&d.shared?d:null);refreshAISetup(false);}catch(e){/* quiet: setup shows as before */}}
async function shareKeyWithAngi(){const state=$('aiKeyState');const s=aiSaved();
 const typed=extractAIKey($('aiKeyInput').value);const k=typed||s.key;
 if(!k){state.textContent='Paste the key first, then tap Share with Angi 💞';return;}
 const provider=detectAIProvider(k)||aiPickedProvider||s.provider;
 if(!provider){$('aiPicker').hidden=false;state.textContent='Choose which company this key is from — Angi will remember.';return;}
 const ok=await askBox('Share this '+AI_INFO[provider].label+' key with Angi? 💞\n\nThe key will be locked (encrypted) on the Angi server. She never sees it — her ✨ just works. Only the key and daily limit are shared. Your AI chats stay on your phone — she cannot see your asks, and you cannot see hers. You can stop sharing anytime.');
 if(!ok)return;
 const btn=$('aiShareBtn');if(btn){btn.disabled=true;btn.textContent='Sharing…';}
 try{const d=await aiActionFetch({action:'share-key'},k,provider);
  setAiShared(d);
  localStorage.setItem('angi-ai-key',k);localStorage.setItem('angi-ai-provider',provider);
  $('aiKeyInput').value='';$('aiDetect').textContent='';
  refreshAISetup(true);
  state.dataset.keep='1';state.textContent='✓ Shared AI on — works on both phones 💞';
  toast('💞 Shared AI on — both phones');
  setTimeout(()=>{delete state.dataset.keep;aiSetupForced=false;refreshAISetup(false);},3200);
 }catch(e){state.textContent='🥀 '+e.message;}
 finally{if(btn){btn.disabled=false;btn.textContent='💞 Share with Angi';}}}
async function unshareAI(){const state=$('aiKeyState');
 const ok=await askBox('Stop sharing AI? Her ✨ will stop working until a key is shared again. Your key stays on this phone.');
 if(!ok)return;
 try{await aiActionFetch({action:'unshare-ai'},'','');setAiShared(null);refreshAISetup(true);
  state.textContent='Sharing stopped. The key is only on this phone now.';toast('Sharing stopped');
 }catch(e){state.textContent='🥀 '+e.message;}}
async function useTensorNetBackup(){
 const ok=await askBox('Use TensorNet backup? 🆓\n\nFree Qwen AI, no sign-up, no key. It is slower and sometimes pauses. Your asks go to TensorNet — they say asks are not stored, but do not send personal things, passwords or secrets.\n\nYour saved key stays safe on this phone. Tap Back to my key anytime to return.');
 if(!ok)return;
 try{localStorage.setItem('angi-ai-backup','tensornet');}catch(e){}
 aiSetupForced=false;refreshAISetup(false);updateAISub();
 toast('🆓 TensorNet backup on — ask below');}
function backToMyKey(){try{localStorage.removeItem('angi-ai-backup');}catch(e){}
 refreshAISetup(true);updateAISub();
 const st=$('aiKeyState');if(st)st.textContent=aiSaved().key?'Back to your saved key ✿':'Backup off. Paste a key, or share one for both phones 💞';
 toast('Back to my key ✿');}
async function testSaveKey(){const k=extractAIKey($('aiKeyInput').value);const state=$('aiKeyState');
 if(!k){state.textContent='Paste the key first ✿';return;}
 const provider=detectAIProvider(k)||aiPickedProvider;
 if(!provider){$('aiPicker').hidden=false;state.textContent='Choose which company this key is from — Angi will remember.';return;}
 const btn=$('aiKeyTest');btn.disabled=true;btn.textContent='Testing…';
 try{const d=await aiFetch({test:true},k,provider);
  try{localStorage.removeItem('angi-ai-backup');}catch(e){}
  localStorage.setItem('angi-ai-key',k);
  localStorage.setItem('angi-ai-provider',d.provider||provider);
  if(d.model)localStorage.setItem('angi-ai-model',d.model);
  $('aiKeyInput').value='';$('aiDetect').textContent='';
  refreshAISetup(true);updateAISub();
  state.textContent='✓ '+AI_INFO[provider].label+' key works — '+AI_INFO[provider].free+(d.model?' ('+d.model+')':'')+'. It answered: “'+String(d.answer||'OK').slice(0,40)+'”';
  toast('✨ Angi AI is ready');
  setTimeout(()=>{aiSetupForced=false;refreshAISetup(false);},2600);
 }catch(e){state.textContent='🥀 '+e.message;}
 finally{btn.disabled=false;btn.textContent='Test & save key';}}
function removeKey(){localStorage.removeItem('angi-ai-key');localStorage.removeItem('angi-ai-provider');localStorage.removeItem('angi-ai-model');localStorage.removeItem('angi-ai-privacy-ok');
 $('aiKeyInput').value='';$('aiDetect').textContent='';aiPickedProvider='';
 refreshAISetup(true);$('aiKeyState').textContent=aiSharedInfo()?'Key removed from this phone. Shared AI still works for both 💞 — tap Stop sharing to end it.':'Key removed from this phone.';updateAISub();}
function aiBubble(cls,text){const box=$('aiMsgs');const hello=box.querySelector('.aihello');if(hello)hello.remove();
 const div=document.createElement('div');div.className='aimsg '+cls;div.textContent=text;
 box.appendChild(div);box.scrollTop=box.scrollHeight;return div;}
function aiAnswerBubble(text,provider){const div=aiBubble('ai',text);const idx=aiAnswers.push(text)-1;
 if(provider==='tensornet'){const lab=document.createElement('div');lab.className='aibackuplab';lab.textContent='· TensorNet backup';div.appendChild(lab);}
 const b=document.createElement('button');b.className='aicopy';b.textContent='Copy answer';
 b.onclick=()=>copyAIAnswer(idx);div.appendChild(b);
 $('aiMsgs').scrollTop=$('aiMsgs').scrollHeight;return div;}
async function copyAIAnswer(idx){const text=aiAnswers[idx]||'';
 try{await navigator.clipboard.writeText(text);toast('Copied ✿');}
 catch(e){const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();
  try{document.execCommand('copy');toast('Copied ✿');}catch(_){toast('Copy did not work on this phone.');}ta.remove();}}
function aiKeyDown(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendAI();}}
async function sendAI(promptOverride,displayText,opts){
 if(aiBusy){toast('✨ AI is answering — one moment, then tap again');return;}
 const prompt=String(promptOverride!=null?promptOverride:$('aiInput').value).trim();
 if(!prompt)return;
 if(!(await aiPrivacyOk())){toast('AI not sent — privacy choice is yours ✿');return;}
 if(promptOverride==null)$('aiInput').value='';
 aiBubble('me',displayText||prompt);
 const load=aiBubble('ai','');load.innerHTML='<span class="aipetals"><i></i><i></i><i></i></span>';
 aiBusy=true;$('aiSend').disabled=true;
 try{const context=await aiAppContext().catch(()=>'');
  // v157 Sirin Knowledge: 🔭 sources only for normal asks / explicit
  // Explain — Summarize-today (displayText marker) never sends topic
  // words to sources, and private chat never goes to source roads.
  const wantSources=!!((opts&&opts.sources)||(promptOverride==null&&typeof aiSourcesOn==='function'&&aiSourcesOn()));
  let srcPack=null;
  if(wantSources){load.innerHTML='<span class="aipetals"><i></i><i></i><i></i></span> 🔭 searching real sources…';
   srcPack=typeof aiFetchSources==='function'?await aiFetchSources(prompt):null;
   if(!srcPack)load.innerHTML='<span class="aipetals"><i></i><i></i><i></i></span> sources quiet — answering from memory, honestly';}
  const d=await aiFetch({prompt,history:aiHistory,context:context||undefined,sources:srcPack?srcPack.pack:undefined});
  load.remove();const ansDiv=aiAnswerBubble(d.answer,d.provider);
  if(srcPack&&typeof aiRenderSourceLinks==='function')aiRenderSourceLinks(ansDiv,srcPack.links);
  aiHistory.push({role:'user',text:prompt.slice(0,4000)},{role:'model',text:String(d.answer).slice(0,4000)});
  aiHistory=aiHistory.slice(-12);
  if(d.shared&&d.provider)setAiShared(d);
  if(aiSaved().key&&d.provider&&d.provider!=='tensornet')localStorage.setItem('angi-ai-provider',d.provider);
  if(aiSaved().key&&d.model&&d.provider!=='tensornet')localStorage.setItem('angi-ai-model',d.model);
  updateAISub();
 }catch(e){load.remove();const eb=aiBubble('err','🥀 '+e.message);
  if((e.code==='quota'||e.code==='no-key'||e.code==='bad-key'||e.code==='unknown-provider')&&!aiBackupOn()){
   const b=document.createElement('button');b.className='aicopy';
   b.textContent='🆓 Use TensorNet backup (no key) & ask again';
   b.onclick=async()=>{b.disabled=true;await useTensorNetBackup();
    if(aiBackupOn())sendAI(prompt,displayText,opts);};
   eb.appendChild(b);$('aiMsgs').scrollTop=$('aiMsgs').scrollHeight;}
  if(e.code==='no-key'||e.code==='unknown-provider'||e.code==='bad-key')refreshAISetup(true);
 }finally{aiBusy=false;$('aiSend').disabled=false;}}
function aiChip(kind){
 if(kind==='today'){sendAI("What is in Angi today? Tell me today's books, verse and movie in simple words.",'📚 Today in Angi');return;}
 if(kind==='summary'){aiSummarizeToday();return;}
 const pre={
  meaning:'What does the word "" mean? Simple meaning, one easy example, and Dari meaning.',
  translate:'Translate this Dari ⇄ English, simple and beautiful: ',
  poem:'Make a short poem for Angi about ',
  reply:'Help me reply to this message. Give 3 short beautiful choices: ',
  verse:'Explain the deep meaning of this Qur\'an verse in simple words: '}[kind]||'';
 $('aiInput').value=pre;$('aiInput').focus();
 try{const pos=kind==='meaning'?pre.indexOf('""')+1:pre.length;$('aiInput').setSelectionRange(pos,pos);}catch(e){}}
async function aiSummarizeToday(){
 const ep=aiEffectiveProvider();const label=ep?AI_INFO[ep].label:'your AI provider';
 if(ep==='tensornet'){
  const okB=await askBox('Careful 🆓 Today\'s messages would go to the TensorNet backup — a free no-key service. Do not send personal things there. Continue, or tap Back to my key first?');
  if(!okB)return;
 }else if(localStorage.getItem('angi-ai-summary-ok')!=='1'){
  const ok=await askBox('Today\'s messages will go to '+label+' — Continue?');
  if(!ok)return;localStorage.setItem('angi-ai-summary-ok','1');}
 const now=new Date();const sameDay=d=>d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()&&d.getDate()===now.getDate();
 const lines=Object.values(msgStore||{})
  .filter(m=>sameDay(new Date(m.created_at)))
  .sort((a,b)=>parseInt(a.id)-parseInt(b.id))
  .map(m=>{try{const p=JSON.parse(m.body);return p.t==='text'?m.sender+': '+p.d:null;}catch(e){return null;}})
  .filter(Boolean).slice(-120);
 if(!lines.length){aiBubble('err','No text messages today yet to summarize ✿');return;}
 let transcript=lines.join('\n');if(transcript.length>12000)transcript=transcript.slice(-12000);
 sendAI('Summarize today\'s chat between Zain and Angi in simple warm words. What did they talk about, what was the feeling of the day, one sweet moment. Messages:\n\n'+transcript,
  '✨ Summarize today');}
function askAIAbout(id){closeActions();const m=msgStore[id];if(!m)return;
 openAI('Explain this message in simple words, and translate it if it is Dari: "'+msgText(m).slice(0,500)+'"');}

// v108 Read Together live — same book, same paragraph, two phones.
// No link: tap Read together in the reader; server state syncs like Draw.
// Whoever scrolls or taps a paragraph leads; the other follows (toggle).
/*RT-PURE-START*/
function rtOtherRow(rows,me){return (rows||[]).find(r=>r&&r.sender&&r.sender!==me&&r.age<15)||null;}
function rtShouldFollow(other,me,book,followOn){return !!(followOn&&other&&other.leader&&other.book===book&&other.sender!==me);}
function rtBookTitle(bookId){const t=String(bookId||'');const i=t.indexOf('|');return i>=0?t.slice(i+1):t;}
/*RT-PURE-END*/
let rtOn=false,rtFollow=true,rtLeader=false,rtPoll=null,rtBeat=null,rtSendAt=0,rtProgUntil=0,rtOther=null,rtMyPara=0;
function rtParas(){return [...document.querySelectorAll('#rbody p[data-i]')];}
function rtCurrentPara(){const ps=rtParas();let cur=0;for(const el of ps){if(el.getBoundingClientRect().top<=140)cur=parseInt(el.dataset.i)||0;else break;}return cur;}
function rtHighlight(){rtParas().forEach(el=>{const i=parseInt(el.dataset.i)||0;
 el.classList.toggle('rt-me',rtOn&&rtLeader&&i===rtMyPara);
 el.classList.toggle('rt-her',rtOn&&!!rtOther&&rtOther.book===currentId&&i===(parseInt(rtOther.para)||0)&&!(rtLeader&&i===rtMyPara));});}
function rtBarText(){const t=$('rtText');if(!t)return;const other=otherWho();
 if(!rtOther)t.textContent='Waiting for '+other+' — tell her tap 📖 Read together ✿';
 else if(rtOther.book!==currentId)t.textContent=other+' is reading “'+rtBookTitle(rtOther.book)+'” ✿';
 else if(rtLeader)t.textContent='You lead — '+other+' follows your page ✿';
 else t.textContent=other+' is here — '+(rtFollow?'following her page':'follow is off')+' ✿';
 $('rtJoin').hidden=!(rtOther&&rtOther.book!==currentId);
 $('rtFollow').textContent='Follow: '+(rtFollow?'on':'off');}
async function rtSend(force){if(!rtOn||!currentId)return;const now=Date.now();
 if(!force&&now-rtSendAt<700)return;rtSendAt=now;rtMyPara=rtCurrentPara();
 try{await chatFetch('POST',{sender:chatWho,action:'readSync',book:currentId,para:rtMyPara,frac:0,leader:rtLeader},null,8000);}catch(e){}
 rtHighlight();rtBarText();}
async function rtPollNow(){if(!rtOn)return;
 try{const d=await chatFetch('GET',null,'read=1',8000);rtOther=rtOtherRow(d.read,chatWho);}catch(e){return;}
 rtBarText();rtHighlight();
 if(rtShouldFollow(rtOther,chatWho,currentId,rtFollow)){
  rtLeader=false;const target=rtParas()[parseInt(rtOther.para)||0];
  if(target&&Math.abs(target.getBoundingClientRect().top-110)>90){
   rtProgUntil=Date.now()+1100;
   window.scrollTo({top:window.scrollY+target.getBoundingClientRect().top-110,behavior:'smooth'});}
  rtHighlight();}}
function rtOnBookShown(){if(!rtOn)return;rtMyPara=0;rtSend(true);rtPollNow();}
function rtToggleFollow(){rtFollow=!rtFollow;rtBarText();if(rtFollow)rtPollNow();}
async function rtJoinOther(){if(!rtOther)return;const id=rtOther.book;
 let it=library.find(x=>idOf(x)===id)||today.find(x=>idOf(x)===id);
 if(!it){await loadArchive(true);it=library.find(x=>idOf(x)===id);}
 if(!it){toast('That book is not on this phone yet. Tap Refresh ✿');return;}
 rtLeader=false;show(it);rtFollow=true;rtBarText();setTimeout(()=>rtPollNow(),350);}
function rtStop(silent){if(!rtOn)return;rtOn=false;clearInterval(rtPoll);clearInterval(rtBeat);rtPoll=rtBeat=null;rtOther=null;rtLeader=false;
 const b=$('rtBtn');if(b){b.classList.remove('on');b.setAttribute('aria-pressed','false');}
 const bar=$('rtBar');if(bar)bar.hidden=true;rtHighlight();
 if(chatWho&&savedCode())chatFetch('POST',{sender:chatWho,action:'readOff'},null,5000).catch(()=>{});
 if(!silent)toast('Read together off ✿');}
function toggleReadTogether(){
 if(rtOn){rtStop(false);return;}
 restoreIdentity();
 if(!chatWho||!savedCode()){toast('First open Our chat once and enter the secret code — then Read together works here ✿');return;}
 if(!currentId)return;
 rtOn=true;rtFollow=true;rtLeader=false;rtMyPara=rtCurrentPara();
 $('rtBtn').classList.add('on');$('rtBtn').setAttribute('aria-pressed','true');$('rtBar').hidden=false;
 rtBarText();rtSend(true);rtPollNow();
 clearInterval(rtPoll);clearInterval(rtBeat);
 rtPoll=setInterval(rtPollNow,2000);
 rtBeat=setInterval(()=>rtSend(true),4000);
 toast('Read together on 📖 Scroll or tap a paragraph to lead ✿');}
window.addEventListener('scroll',()=>{if(!rtOn||$('reader').style.display!=='block')return;
 if(Date.now()<rtProgUntil){rtProgUntil=Date.now()+600;return;}
 const p=rtCurrentPara();
 if(p!==rtMyPara||!rtLeader){rtMyPara=p;if(!rtLeader){rtLeader=true;rtBarText();}rtSend(false);rtHighlight();}
},{passive:true});
document.addEventListener('click',e=>{if(!rtOn)return;const el=e.target.closest&&e.target.closest('#rbody p[data-i]');
 if(!el)return;rtMyPara=parseInt(el.dataset.i)||0;rtLeader=true;rtProgUntil=Date.now()+400;rtSend(true);rtHighlight();rtBarText();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&rtOn)rtSend(true);});

// Quadrantid peak scene (inside Sirin, whole-screen sky, tap to reveal)

function romanStatusText(){const start=Date.UTC(2027,0,1),now=Date.now();
 if(now>=start)return '✨ Full science operations: begun by 1 January 2027 (NASA)';
 const ms=start-now,d=Math.floor(ms/86400000),hh=Math.floor(ms%86400000/3600000);
 return '⏳ Full science begins by 1 January 2027 — about '+(d>0?d+' day'+(d===1?'':'s')+' ':'')+hh+' hours from now';}
function openRoman(){uniInfo('<h3>🔭 Nancy Grace Roman Space Telescope</h3>'
 +'<p><b>'+romanStatusText()+'.</b> Roman is already at <b>L2</b>, about <b>1.5 million km from Earth</b> opposite the Sun — the same quiet neighbourhood as Webb. It arrived on <b>8 December 2026</b> after a final burn of only <b>6 seconds</b>, using less than <b>1 kg of fuel</b>.</p>'
 +'<p><b>Fuel for at least 22 years.</b> Roman was planned with fuel for 10 years (5-year main mission + 5 more). A very precise launch, a first course correction on 31 August that used about <b>18 kg instead of the 200 kg budgeted</b> (more than 99% accurate), and a lighter spacecraft than planned (8,056 kg vs 9,800 kg budget) let NASA fill the tanks — more than double the planned life, if the telescope stays healthy and NASA extends the mission. Fuel alone does not promise 22 years.</p>'
 +'<div class="romanfuel" aria-label="Fuel: planned 10 years, now at least 22 years"><div class="romanfuelrow"><span>Planned</span><div class="romanbar"><i style="width:45%"></i></div><b>10 years</b></div><div class="romanfuelrow"><span>Now</span><div class="romanbar gold"><i style="width:100%"></i></div><b>≥22 years</b></div></div>'
 +'<p><b>Hubble’s wide-eyed cousin.</b> Roman’s mirror is 2.4 m — Hubble’s size — but its 300-megapixel Wide Field camera sees a sky area <b>at least 100 times larger</b> than Hubble’s, surveying up to 1,000 times faster. It will measure light from <b>a billion galaxies</b>, hunt exoplanets by microlensing (watching 100 million stars; about 2,500 planets expected), and test a coronagraph that blocks a star’s light to photograph faint planets directly.</p>'
 +'<p><b>Why:</b> to learn what dark energy is — the unexplained pressure making the universe expand faster — and how planets, stars and galaxies grow. Roman was built with a refuelling door for a future robot, but NASA cannot service telescopes at L2 yet.</p>'
 +'<div class="facts"><span>📍 L2 · ~1.5M km</span><span>⛽ ≥22 years fuel</span><span>🪞 2.4 m mirror</span><span>📷 300 megapixels</span><span>🌌 100× Hubble view</span></div>'
 +'<p class="quadsrc">Sources: NASA Roman blog, 14 Sep 2026 (fuel ≥22 years) and 11 Dec 2026 (arrived L2, science by 1 Jan 2027); NASA About Roman / Roman and Webb (mirror, camera, surveys). <a href="https://science.nasa.gov/blogs/roman/2026/12/11/nasas-roman-completes-orbital-insertion-burn-arrives-at-l2/" target="_blank" rel="noopener">NASA: Roman arrives at L2</a> · <a href="https://science.nasa.gov/blogs/roman/2026/09/14/fuel-savings-double-potential-lifetime-for-nasas-roman-mission" target="_blank" rel="noopener">NASA: 22 years of fuel</a></p>',true);}
let quadRAF=null,quadTimer=null,quadMeteors=[],quadStars=null;
function quadCountdownText(){const peak=Date.UTC(2027,0,4,3,30,0),now=Date.now(),end=Date.UTC(2027,0,12,23,59,0);
 if(now>end)return 'This shower has passed. The next Quadrantids come next January.';
 if(now>=peak-6*3600000&&now<=peak+6*3600000)return '✨ Peak time is now — look up tonight.';
 const ms=peak-now,d=Math.floor(ms/86400000),hh=Math.floor(ms%86400000/3600000),mm=Math.floor(ms%3600000/60000),ss=Math.floor(ms%60000/1000);
 return '⏳ '+d+' days '+hh+' hours '+mm+' min '+ss+' sec to the peak';}
function openQuadrantids(){const s=$('quadScene');if(!s)return;s.hidden=false;angiPanelOpen('quadScene');$('quadInfo').hidden=true;$('quadHint').hidden=false;
 const tick=()=>{const c=$('quadCount');if(c)c.textContent=quadCountdownText();};tick();clearInterval(quadTimer);quadTimer=setInterval(tick,1000);
 cancelAnimationFrame(quadRAF);quadMeteors=[];quadStars=null;const frame=t=>{if($('quadScene').hidden)return;quadDraw(t);quadRAF=requestAnimationFrame(frame);};quadRAF=requestAnimationFrame(frame);}
function closeQuadrantids(){angiPanelClose('quadScene',()=>{$('quadScene').hidden=true;cancelAnimationFrame(quadRAF);quadRAF=null;clearInterval(quadTimer);quadTimer=null;angiPanelsChanged();});}
function quadTap(e){const info=$('quadInfo');info.hidden=!info.hidden;$('quadHint').hidden=!info.hidden;}
function quadDraw(t){const cv=$('quadCanvas');if(!cv)return;const dpr=Math.min(2,window.devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;
 if(cv.width!==Math.round(W*dpr)){cv.width=W*dpr;cv.height=H*dpr;}
 const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#02041a');g.addColorStop(.55,'#07102e');g.addColorStop(1,'#0b1230');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 if(!quadStars){const r=skySeedRand(20270104);quadStars=Array.from({length:340},()=>({x:r(),y:r(),s:r()<.05?1.9:1,a:.3+r()*.7,p:r()*6.28}));}
 for(const st of quadStars){ctx.globalAlpha=st.a*(0.75+0.25*Math.sin(t/700+st.p));ctx.fillStyle='#fff';ctx.fillRect(st.x*W,st.y*H,st.s,st.s);}
 ctx.globalAlpha=1;
 // Big Dipper handle hint, upper right (radiant near its end, in Boötes)
 const dip=[[0.58,0.30],[0.64,0.27],[0.70,0.25],[0.76,0.20],[0.83,0.17],[0.89,0.12],[0.94,0.08]];
 ctx.strokeStyle='rgba(190,210,255,.35)';ctx.lineWidth=1;ctx.beginPath();dip.forEach((p,i)=>i?ctx.lineTo(p[0]*W,p[1]*H):ctx.moveTo(p[0]*W,p[1]*H));ctx.stroke();
 for(const p of dip){ctx.fillStyle='#eaf2ff';ctx.beginPath();ctx.arc(p[0]*W,p[1]*H,2.2,0,6.29);ctx.fill();}
 ctx.fillStyle='rgba(255,215,106,.9)';ctx.beginPath();ctx.arc(0.90*W,0.22*H,3,0,6.29);ctx.fill();
 // meteors radiating outward from near the radiant
 if(Math.random()<0.035&&quadMeteors.length<7){const a=Math.random()*6.28;quadMeteors.push({x:0.90*W+(Math.random()-0.5)*40,y:0.22*H+(Math.random()-0.5)*40,vx:Math.cos(a)*(4+Math.random()*5),vy:Math.abs(Math.sin(a))*(3+Math.random()*4)+1.5,life:1});}
 quadMeteors=quadMeteors.filter(m=>m.life>0&&m.x>-160&&m.x<W+160&&m.y<H+80);
 for(const m of quadMeteors){const tail=90;m.x+=m.vx;m.y+=m.vy;m.life-=0.012;
  const tg=ctx.createLinearGradient(m.x,m.y,m.x-m.vx*tail/6,m.y-m.vy*tail/6);tg.addColorStop(0,'rgba(255,255,255,'+(0.95*m.life)+')');tg.addColorStop(1,'rgba(255,215,150,0)');
  ctx.strokeStyle=tg;ctx.lineWidth=2.2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x-m.vx*tail/6,m.y-m.vy*tail/6);ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,'+m.life+')';ctx.beginPath();ctx.arc(m.x,m.y,2,0,6.29);ctx.fill();}
 // dark horizon
 ctx.fillStyle='#010208';ctx.beginPath();ctx.moveTo(0,H);ctx.quadraticCurveTo(W*0.3,H*0.93,W*0.55,H*0.965);ctx.quadraticCurveTo(W*0.8,H*0.99,W,H*0.95);ctx.lineTo(W,H);ctx.closePath();ctx.fill();}

// Black hole drama (inside Sirin, whole-screen 3D, tap to reveal)
// Real-time WebGL model: shadow, photon ring, lensed accretion disk,
// Doppler beaming (approaching side brighter), polar jets, lensed stars.
// Drag turns the view (inclination), pinch zooms, tap toggles the story.
let bhRAF=null,bhGL=null,bhProg=null,bhYaw=0,bhIncl=0.34,bhZoom=1,bhPtrs=new Map(),bhDown=null,bhPinch=0;
const BH_VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const BH_FS=`precision highp float;uniform vec2 uRes;uniform float uT,uYaw,uIncl,uZoom;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 ramp(float x){ // white-hot -> gold -> orange -> deep red
 vec3 c=mix(vec3(1.,.98,.92),vec3(1.,.82,.42),smoothstep(0.,.35,x));
 c=mix(c,vec3(1.,.48,.16),smoothstep(.35,.7,x));
 return mix(c,vec3(.55,.12,.03),smoothstep(.7,1.,x));}
void main(){
 vec2 uv=(2.*gl_FragCoord.xy-uRes)/min(uRes.x,uRes.y);
 uv/=(uZoom*.62); float r=length(uv);
 // gravitational lensing of the background stars: bend sample point outward near shadow
 vec2 lp=uv*(1.+.55/(r*r*3.+.35));
 vec3 col=vec3(.004,.005,.016);
 vec2 g=floor(lp*22.); float h=hash(g);
 if(h>.965){vec2 c=fract(lp*22.)-.5;float s=smoothstep(.16,.0,length(c))*(.35+.65*hash(g+7.));
  col+=vec3(.85,.9,1.)*s*smoothstep(.95,1.25,r);}
 col+=vec3(.05,.03,.10)*noise(lp*3.+4.)*.5; // faint nebula
 // polar jets (gentle: Sgr A* is quiet today; M87 jet is the famous one)
 float jetW=.045+.10*abs(uv.y);
 float jet=exp(-pow(uv.x/jetW,2.))*exp(-abs(uv.y)*1.15)*smoothstep(.55,1.05,abs(uv.y));
 jet*=.55+.45*noise(vec2(uv.x*40.,uv.y*7.-uT*2.2*sign(uv.y)));
 col+=vec3(.45,.65,1.)*jet*.55;
 // accretion disk in its own plane (squashed by inclination)
 vec2 q=vec2(uv.x,uv.y/max(uIncl,.12));
 float rd=length(q); float ang=atan(q.y,q.x);
 float kepler=uT*1.9*pow(1.45/max(rd,.4),1.5); // inner gas orbits faster
 float streak=noise(vec2(ang*4.5-kepler*2.2+uYaw*3.,rd*7.5));
 float streak2=noise(vec2(ang*11.-kepler*4.5+uYaw*5.,rd*16.));
 float diskBand=smoothstep(1.28,1.5,rd)*exp(-(rd-1.5)*1.05);
 float beam=.38+1.25*max(0.,-q.x/max(rd,.001)); // approaching (left) brighter+whiter
 float diskI=diskBand*(.35+.85*streak+.5*streak2)*beam;
 vec3 diskCol=ramp(clamp((rd-1.35)/1.9-(beam-.9)*.35,0.,1.))*diskI*1.9;
 bool front=uv.y<0.; // near side of disk passes in front of shadow
 if(!front)col+=diskCol;
 // lensed far side of disk: arcs wrapped above and below the shadow
 float rl=length(vec2(uv.x,uv.y*.94));
 float arc=exp(-pow((rl-1.24)/.11,2.))*pow(abs(uv.y)/max(r,.001),1.6);
 float arcStreak=.5+.7*noise(vec2(atan(uv.y,uv.x)*6.-uT*1.4,rl*14.));
 col+=ramp(.25)*arc*arcStreak*.5;
 // shadow (event horizon silhouette, ~2x horizon) + photon ring
 float shadow=smoothstep(1.02,.985,r);
 col*=1.-shadow;
 float ring=exp(-pow((r-1.045)/.018,2.));
 float ring2=exp(-pow((r-1.10)/.05,2.));
 col+=vec3(1.,.9,.72)*ring*2.4+vec3(1.,.62,.28)*ring2*.8;
 if(front)col+=diskCol*mix(.45,1.,smoothstep(.9,1.15,r)); // near disk over shadow
 // hot corona glow
 col+=vec3(1.,.66,.32)*exp(-max(r-1.,0.)*2.6)*.20*smoothstep(.97,1.12,r);
 col=col/(1.+col*.55); // soft tone map
 gl_FragColor=vec4(pow(col,vec3(.92)),1.);}`;
function bhInitGL(){const cv=$('bhCanvas');if(!cv)return false;
 if(bhGL)return true;
 const gl=cv.getContext('webgl',{antialias:true})||cv.getContext('experimental-webgl');
 if(!gl)return false;
 const sh=(ty,src)=>{const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn('bh shader',gl.getShaderInfoLog(s));return null;}return s;};
 const vs=sh(gl.VERTEX_SHADER,BH_VS),fs=sh(gl.FRAGMENT_SHADER,BH_FS);
 if(!vs||!fs)return false;
 const pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return false;
 gl.useProgram(pr);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 bhGL=gl;bhProg=pr;return true;}
function bhDraw(t){const cv=$('bhCanvas');if(!cv||$('bhScene').hidden)return;
 const dpr=Math.min(2,window.devicePixelRatio||1);
 const W=Math.round(cv.clientWidth*dpr),H=Math.round(cv.clientHeight*dpr);
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
 if(bhGL){const gl=bhGL;gl.viewport(0,0,W,H);gl.useProgram(bhProg);
  const u=n=>gl.getUniformLocation(bhProg,n);
  gl.uniform2f(u('uRes'),W,H);gl.uniform1f(u('uT'),t/1000);
  gl.uniform1f(u('uYaw'),bhYaw);gl.uniform1f(u('uIncl'),bhIncl);gl.uniform1f(u('uZoom'),bhZoom);
  gl.drawArrays(gl.TRIANGLES,0,3);}
 if(typeof bhLabFrame==='function')bhLabFrame(t);
 bhRAF=requestAnimationFrame(bhDraw);}
function openBlackHoleDrama(){const s=$('bhScene');if(!s)return;s.hidden=false;angiPanelOpen('bhScene');
 $('bhInfo').hidden=true;$('bhHint').hidden=false;if(typeof bhSetMode==='function')bhSetMode(bhMode);
 if(!bhInitGL()){$('bhHint').textContent='🕳️ This phone could not start 3D — tap for the story';}
 cancelAnimationFrame(bhRAF);bhRAF=requestAnimationFrame(bhDraw);}
function closeBlackHoleDrama(){angiPanelClose('bhScene',()=>{$('bhScene').hidden=true;cancelAnimationFrame(bhRAF);bhRAF=null;bhPtrs.clear();angiPanelsChanged();});}
function bhToggleInfo(){const i=$('bhInfo');i.hidden=!i.hidden;$('bhHint').hidden=!i.hidden;}
(()=>{const s=$('bhScene');if(!s)return;
 s.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.target.closest('#bhInfo'))return;
  bhPtrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(bhPtrs.size===1)bhDown={x:e.clientX,y:e.clientY,t:Date.now(),moved:false};
  if(bhPtrs.size===2){const p=[...bhPtrs.values()];bhPinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);}});
 s.addEventListener('pointermove',e=>{if(!bhPtrs.has(e.pointerId))return;
  const prev=bhPtrs.get(e.pointerId);bhPtrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(bhPtrs.size===2){const p=[...bhPtrs.values()];const d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
   if(bhPinch>0)bhZoom=Math.min(2.4,Math.max(.55,bhZoom*d/bhPinch));bhPinch=d;
   if(bhDown)bhDown.moved=true;return;}
  const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
  if(bhDown&&Math.hypot(e.clientX-bhDown.x,e.clientY-bhDown.y)>9)bhDown.moved=true;
  bhYaw+=dx*.008;bhIncl=Math.min(.85,Math.max(.16,bhIncl+dy*.0022));});
 const up=e=>{const wasTap=bhDown&&!bhDown.moved&&Date.now()-bhDown.t<450&&bhPtrs.size===1;
  bhPtrs.delete(e.pointerId);if(bhPtrs.size<2)bhPinch=0;
  if(wasTap&&!e.target.closest('button')&&!e.target.closest('#bhInfo'))bhToggleInfo();
  if(bhPtrs.size===0)bhDown=null;};
 s.addEventListener('pointerup',up);s.addEventListener('pointercancel',up);})();

// ---------- v149 Black Hole practical lab + wormhole + time gap ----------
// Honest label: a simulation from Einstein's math, not a photograph.
// Throw real things with your finger and watch gravity decide: orbit,
// slingshot away, stretch, burn in the disk, or cross the horizon —
// the one-way door even light cannot leave. Two clocks show the time
// gap: far clock vs falling clock, rate = sqrt(1 - Rs/r).
let bhMode='drama',bhObjs=[],bhParts=[],bhHeat=0,bhFarClock=0,bhLastKind='rock';
let bhDrag=null,bhWormT=0,bhWormSpeed=1,bhLabLastT=0,bhMsg='',bhMsgUntil=0;
const BH_LAB_INFO={
 lab:'<h3>🧪 Throw &amp; eat — you do it</h3><p><b>Drag anywhere, pull back, let go</b> — like a slingshot. Or tap 🪨 ⭐ 💡 🚀. Slow throw far away: it <b>orbits</b>. Fast throw: it <b>slingshots away</b> and escapes. Too close: the black hole <b>eats</b> it.</p><p><b>🪨 Rock</b> stretches into spaghetti — gravity pulls its near side harder than its far side. <b>⭐ Star</b> is torn into a glowing stream that feeds the disk. <b>💡 Light</b> bends, can loop around the photon ring — but inside the black circle, <b>even light cannot escape</b>: every road points in.</p><p><b>🚀 Two clocks:</b> the far clock (top) and the ship clock. Near the hole, ship time runs <b>slower</b> — rate = √(1 − Rs/r). From far away the falling ship reddens, its signals stretch apart, and it seems to freeze at the edge. For the ship, crossing feels like passing an invisible line.</p><p class="quadsrc">Simulation from Einstein’s general relativity (Rs = 2GM/c²), sizes/speeds enlarged for your phone — not a photograph. Real picture: Event Horizon Telescope, Sagittarius A*, 2022. Tap sky to hide.</p>',
 worm:'<h3>🌀 Wormhole — a shortcut in space?</h3><p>Imagine space as a sheet of paper. Two far places are two dots. A wormhole is a <b>tunnel through the sheet</b> joining them — step in one mouth, step out the other, across the galaxy in moments. You are flying that tunnel now.</p><p><b>Honest truth:</b> the math allows it (Einstein–Rosen bridge, 1935), but holding a tunnel open needs <b>exotic matter with negative energy</b> — nobody has found such matter, and <b>no wormhole has ever been seen</b>. Theory only, not proven. A black hole is real; a wormhole is a beautiful maybe.</p><p><b>Time gap:</b> if one mouth travelled fast or sat near a black hole, its clock would run slower — then the tunnel could join two different times. That is why scientists argue about wormholes and time machines. Beautiful, unproven.</p><p class="quadsrc">Drag up/down to fly faster or slower. Tap sky to hide this.</p>'};
function bhSetMode(m){bhMode=m;
 document.querySelectorAll('#bhTools button').forEach(b=>b.classList.toggle('on',b.dataset.bhmode===m));
 $('bhLabCanvas').hidden=m==='drama';
 $('bhThrow').hidden=m!=='lab';
 $('bhInfo').hidden=true;$('bhLabInfo').hidden=true;
 $('bhHint').hidden=false;
 $('bhHint').textContent=m==='lab'?'🧪 Drag, pull back, let go — throw it in':m==='worm'?'🌀 Flying the wormhole · drag = speed · tap = story':'🕳️ Drag · pinch · tap for story';
 if(m==='lab'&&!bhObjs.length){bhThrowThing('rock');bhThrowThing('light');}
 bhLabLastT=0;}
function bhLabClear(){bhObjs=[];bhParts=[];bhHeat=0;}
function bhGeom(){const cv=$('bhLabCanvas');const W=cv.clientWidth,H=cv.clientHeight;
 const Rs=Math.max(30,Math.min(58,Math.min(W,H)*0.115));
 return{W:W,H:H,cx:W/2,cy:H*0.44,Rs:Rs,mu:544500*(Rs/44)*(Rs/44)};}
function bhSay(t){bhMsg=t;bhMsgUntil=Date.now()+3400;}
function bhThrowThing(kind){bhLastKind=kind;const g=bhGeom();const R=g.Rs;
 const spawn={
  rock:{x:g.cx-R*4.6,y:g.cy-R*2.5,vx:34,vy:26},
  star:{x:g.cx+R*5.2,y:g.cy-R*3.1,vx:-30,vy:20},
  light:{x:g.cx-R*6.4,y:g.cy-R*1.62,vx:190,vy:0},
  ship:{x:g.cx-R*5.4,y:g.cy+R*2.2,vx:44,vy:-30}}[kind];
 bhObjs.push({kind:kind,x:spawn.x,y:spawn.y,vx:spawn.vx,vy:spawn.vy,
  trail:[],clock:0,sig:0,dead:false,born:Date.now()});
 if(bhObjs.length>14)bhObjs.splice(0,bhObjs.length-14);
 bhSay(kind==='light'?'💡 Light thrown — watch it bend':kind==='ship'?'🚀 Ship clock vs far clock — watch the gap':'Thrown! Gravity decides now');}
function bhLabStep(dt){
 const g=bhGeom();bhFarClock+=dt;bhHeat*=Math.exp(-dt*0.5);
 for(const o of bhObjs){if(o.dead)continue;
  const steps=4,h=dt/steps;
  for(let i=0;i<steps;i++){
   const dx=g.cx-o.x,dy=g.cy-o.y,r=Math.max(6,Math.hypot(dx,dy));
   const k=o.kind==='light'?4.4:1;
   const a=g.mu*k/(r*r);
   o.vx+=dx/r*a*h;o.vy+=dy/r*a*h;
   if(o.kind==='light'){const sp=Math.hypot(o.vx,o.vy)||1;o.vx*=190/sp;o.vy*=190/sp;}
   o.x+=o.vx*h;o.y+=o.vy*h;
   if(r<g.Rs){o.dead=true;bhHeat=Math.min(1.6,bhHeat+(o.kind==='star'?1.2:0.55));
    bhSay(o.kind==='light'?'💡 Even light cannot escape — eaten':'🕳️ Crossed the horizon — gone, no road back');
    for(let j=0;j<26;j++)bhParts.push({x:o.x,y:o.y,vx:(Math.random()-.5)*70,vy:(Math.random()-.5)*70,life:1,hue:35+Math.random()*25});
    break;}
  }
  const r=Math.hypot(g.cx-o.x,g.cy-o.y);
  o.r=r;o.rate=Math.sqrt(Math.max(0,1-g.Rs/Math.max(r,g.Rs+0.01)));
  if(o.kind==='ship')o.clock+=dt*o.rate;
  if(o.kind==='star'&&r<g.Rs*3.4&&Math.random()<0.55) // tidal stream feeds disk
   bhParts.push({x:o.x,y:o.y,vx:-o.vx*0.25+(Math.random()-.5)*26,vy:-o.vy*0.25+(Math.random()-.5)*26,life:1.4,hue:42});
  o.trail.push([o.x,o.y]);if(o.trail.length>46)o.trail.shift();
  if(o.x<-160||o.x>g.W+160||o.y<-160||o.y>g.H+160){o.dead=true;
   if(o.kind!=='light')bhSay('✨ It escaped — slingshot! Gravity let go');}
 }
 bhObjs=bhObjs.filter(o=>!o.dead||Date.now()-o.born<60000&&o.trail.length>2);
 for(const pt of bhParts){const dx=g.cx-pt.x,dy=g.cy-pt.y,r=Math.max(8,Math.hypot(dx,dy));
  pt.vx+=dx/r*g.mu/(r*r)*dt*0.6;pt.vy+=dy/r*g.mu/(r*r)*dt*0.6;
  pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.life-=dt*0.55;}
 bhParts=bhParts.filter(pt=>pt.life>0&&Math.hypot(g.cx-pt.x,g.cy-pt.y)>g.Rs*0.92);
}
function bhDrawObj(ctx,o,g){
 const dx=g.cx-o.x,dy=g.cy-o.y,r=Math.max(1,Math.hypot(dx,dy));
 const ang=Math.atan2(dy,dx);
 ctx.save();
 if(o.trail.length>1){ctx.strokeStyle=o.kind==='light'?'rgba(255,240,170,.75)':'rgba(190,210,255,.4)';
  ctx.lineWidth=o.kind==='light'?2.4:1.6;ctx.beginPath();
  o.trail.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();}
 ctx.translate(o.x,o.y);
 const stretch=o.kind==='light'?1:1+Math.max(0,(g.Rs*3.2-r)/(g.Rs*3.2))*2.6; // spaghettification
 ctx.rotate(ang);ctx.scale(stretch,1/Math.sqrt(stretch));
 const red=o.kind==='ship'?Math.max(0,1-(o.rate||1)):0; // redshift near horizon
 if(o.kind==='rock'){ctx.fillStyle='#b8a58e';ctx.beginPath();
  ctx.moveTo(-9,-6);ctx.lineTo(2,-10);ctx.lineTo(10,-2);ctx.lineTo(6,8);ctx.lineTo(-6,9);ctx.lineTo(-11,1);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(70,55,40,.55)';ctx.beginPath();ctx.arc(-2,-1,3.4,0,7);ctx.arc(5,3,2.4,0,7);ctx.fill();}
 else if(o.kind==='star'){const gr=ctx.createRadialGradient(0,0,0,0,0,26);
  gr.addColorStop(0,'rgba(255,252,230,1)');gr.addColorStop(.35,'rgba(255,205,90,.9)');gr.addColorStop(1,'rgba(255,140,40,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,26,0,7);ctx.fill();
  ctx.fillStyle='#fff7dd';ctx.beginPath();ctx.arc(0,0,9,0,7);ctx.fill();}
 else if(o.kind==='light'){ctx.fillStyle='#fff3b0';ctx.shadowColor='#ffd76a';ctx.shadowBlur=16;
  ctx.beginPath();ctx.arc(0,0,4.6,0,7);ctx.fill();}
 else{ctx.rotate(-ang);ctx.font='26px system-ui';ctx.textAlign='center';
  ctx.fillText('🚀',0,9);
  if(red>0.25){ctx.globalAlpha=red*0.55;ctx.fillStyle='#ff3b30';
   ctx.beginPath();ctx.arc(0,0,17,0,7);ctx.fill();ctx.globalAlpha=1;}}
 ctx.restore();
 if(o.kind==='ship'){ // escape cone: roads out shrink as you near the edge
  const away=Math.atan2(o.y-g.cy,o.x-g.cx);
  const half=Math.max(0.06,Math.PI*0.5*(o.rate||1));
  ctx.save();ctx.strokeStyle='rgba(120,255,170,.65)';ctx.lineWidth=1.6;ctx.setLineDash([5,5]);
  for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(o.x,o.y);
   ctx.lineTo(o.x+Math.cos(away+s*half)*74,o.y+Math.sin(away+s*half)*74);ctx.stroke();}
  ctx.setLineDash([]);ctx.fillStyle='rgba(190,255,215,.95)';
  ctx.font='700 11px system-ui';ctx.textAlign='center';
  ctx.fillText('roads out',o.x+Math.cos(away)*92,o.y+Math.sin(away)*92);ctx.restore();}
}
function bhLabFrame(t){
 if(bhMode==='drama')return;
 const cv=$('bhLabCanvas');if(!cv||cv.hidden)return;
 const dpr=Math.min(1.5,window.devicePixelRatio||1);
 const W=cv.clientWidth,H=cv.clientHeight;
 if(cv.width!==Math.round(W*dpr)){cv.width=W*dpr;cv.height=H*dpr;}
 const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 const dt=bhLabLastT?Math.min(0.05,(t-bhLabLastT)/1000):0.016;bhLabLastT=t;
 if(bhMode==='worm'){bhDrawWormhole(ctx,W,H,dt,t);return;}
 bhLabStep(dt);
 const g=bhGeom();ctx.clearRect(0,0,W,H);
 // photon sphere + horizon guides (honest labels, hidden info is in tap panel)
 ctx.save();ctx.strokeStyle='rgba(255,215,106,.4)';ctx.setLineDash([4,7]);ctx.lineWidth=1.4;
 ctx.beginPath();ctx.arc(g.cx,g.cy,g.Rs*1.5,0,7);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle='rgba(255,225,170,.9)';ctx.font='700 11px system-ui';ctx.textAlign='center';
 ctx.fillText('photon ring — light can loop here',g.cx,g.cy-g.Rs*1.5-8);
 ctx.fillText('event horizon — no road back',g.cx,g.cy+g.Rs+20);ctx.restore();
 if(bhHeat>0.03){const gr=ctx.createRadialGradient(g.cx,g.cy,g.Rs,g.cx,g.cy,g.Rs*(2.6+bhHeat));
  gr.addColorStop(0,'rgba(255,190,90,'+(0.5*bhHeat)+')');gr.addColorStop(1,'rgba(255,90,20,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(g.cx,g.cy,g.Rs*(2.6+bhHeat),0,7);ctx.fill();}
 for(const pt of bhParts){ctx.fillStyle='hsla('+pt.hue+',100%,68%,'+Math.max(0,pt.life)+')';
  ctx.beginPath();ctx.arc(pt.x,pt.y,2.4,0,7);ctx.fill();}
 for(const o of bhObjs)if(!o.dead)bhDrawObj(ctx,o,g);
 // two clocks: the time gap, always visible in lab
 const ship=bhObjs.find(o=>o.kind==='ship'&&!o.dead);
 ctx.save();ctx.font='900 15px system-ui';ctx.textAlign='left';
 ctx.fillStyle='rgba(6,8,24,.72)';ctx.beginPath();ctx.roundRect(12,64,238,ship?58:34,14);ctx.fill();
 ctx.fillStyle='#cfe4ff';ctx.fillText('🕐 Far clock  '+bhFarClock.toFixed(1)+' s',22,86);
 if(ship){ctx.fillStyle=ship.rate<0.75?'#ff9d7a':'#ffe9a8';
  ctx.fillText('🚀 Ship clock '+ship.clock.toFixed(1)+' s · ×'+ship.rate.toFixed(2),22,110);}
 ctx.restore();
 if(bhDrag){ctx.save();ctx.strokeStyle='rgba(255,215,106,.9)';ctx.lineWidth=2.4;ctx.setLineDash([6,5]);
  ctx.beginPath();ctx.moveTo(bhDrag.x0,bhDrag.y0);ctx.lineTo(bhDrag.x,bhDrag.y);ctx.stroke();ctx.setLineDash([]);
  ctx.font='24px system-ui';ctx.textAlign='center';
  ctx.fillText({rock:'🪨',star:'⭐',light:'💡',ship:'🚀'}[bhLastKind],bhDrag.x0,bhDrag.y0+8);ctx.restore();}
 if(bhMsg&&Date.now()<bhMsgUntil){ctx.save();ctx.font='900 15px system-ui';ctx.textAlign='center';
  const w=ctx.measureText(bhMsg).width+30;
  ctx.fillStyle='rgba(6,8,24,.78)';ctx.beginPath();ctx.roundRect(W/2-w/2,124,w,36,18);ctx.fill();
  ctx.fillStyle='#fff3e2';ctx.fillText(bhMsg,W/2,147);ctx.restore();}
}
function bhDrawWormhole(ctx,W,H,dt,t){
 bhWormT+=dt*bhWormSpeed;
 const cx=W/2,cy=H*0.46,phase=(bhWormT%16)/16;
 const g=ctx.createRadialGradient(cx,cy,10,cx,cy,Math.max(W,H)*0.75);
 g.addColorStop(0,'#1b0f3d');g.addColorStop(.45,'#070418');g.addColorStop(1,'#010208');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // tunnel rings rushing past — space bent into a tube
 for(let i=0;i<26;i++){
  const z=((i/26)+(bhWormT*0.14)%(1/26)*26)%1;
  const r=8+Math.pow(z,2.1)*Math.max(W,H)*0.72;
  const hue=255-z*70;
  ctx.strokeStyle='hsla('+hue+',90%,'+(72-z*34)+'%,'+(0.16+z*0.6)+')';
  ctx.lineWidth=1+z*5;
  ctx.beginPath();ctx.ellipse(cx,cy,r,r*0.82,0.35*Math.sin(bhWormT*0.4),0,7);ctx.stroke();}
 // star streaks
 const rnd=skySeedRand(4242);
 for(let i=0;i<130;i++){const a=rnd()*6.283,rr0=20+rnd()*Math.max(W,H)*0.55;
  const sp=1+((bhWormT*(0.5+rnd()))%1)*0.35;
  ctx.strokeStyle='rgba(220,232,255,'+(0.25+rnd()*0.65)+')';ctx.lineWidth=rnd()<.08?2:1;
  ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*rr0,cy+Math.sin(a)*rr0*0.82);
  ctx.lineTo(cx+Math.cos(a)*rr0*sp,cy+Math.sin(a)*rr0*sp*0.82);ctx.stroke();}
 // far mouth light + honest labels
 const mouth=ctx.createRadialGradient(cx,cy,0,cx,cy,90);
 mouth.addColorStop(0,'rgba(255,246,220,.95)');mouth.addColorStop(.35,'rgba(190,160,255,.55)');mouth.addColorStop(1,'rgba(120,80,255,0)');
 ctx.fillStyle=mouth;ctx.beginPath();ctx.arc(cx,cy,90,0,7);ctx.fill();
 ctx.fillStyle='#fff';ctx.font='900 16px system-ui';ctx.textAlign='center';
 const label=phase<0.3?'🌀 Mouth A — our side of space':phase<0.72?'✨ Inside the tunnel — space folded':'🌌 Mouth B — the far side';
 ctx.fillText(label,cx,H*0.16);
 ctx.font='700 12.5px system-ui';ctx.fillStyle='rgba(220,210,255,.9)';
 ctx.fillText('theory only — no wormhole has ever been seen',cx,H*0.16+24);
}
// lab touch: drag = slingshot throw, tap = story, worm drag = speed
(()=>{const cv=$('bhLabCanvas');if(!cv)return;let down=null;
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);
  down={x:e.clientX,y:e.clientY,t:Date.now()};
  if(bhMode==='lab')bhDrag={x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY};});
 cv.addEventListener('pointermove',e=>{if(!down)return;
  if(bhMode==='lab'&&bhDrag){bhDrag.x=e.clientX;bhDrag.y=e.clientY;}
  if(bhMode==='worm')bhWormSpeed=Math.max(0.25,Math.min(3,bhWormSpeed+(down.y-e.clientY)*0.004)),down.y=e.clientY;});
 const up=e=>{if(!down)return;
  const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y);
  if(bhMode==='lab'&&bhDrag&&moved>26){
   const g=bhGeom();
   let vx=(bhDrag.x0-bhDrag.x)*1.15,vy=(bhDrag.y0-bhDrag.y)*1.15;
   if(bhLastKind==='light'){const sp=Math.hypot(vx,vy)||1;vx*=190/sp;vy*=190/sp;}
   bhObjs.push({kind:bhLastKind,x:bhDrag.x0,y:bhDrag.y0,vx:vx,vy:vy,trail:[],clock:0,sig:0,dead:false,born:Date.now()});
   bhSay('Thrown by your hand ✿');}
  else if(moved<10&&Date.now()-down.t<500){
   const info=$('bhLabInfo');
   if(info.hidden){info.innerHTML=BH_LAB_INFO[bhMode]||'';info.hidden=false;$('bhHint').hidden=true;}
   else{info.hidden=true;$('bhHint').hidden=false;}}
  bhDrag=null;down=null;};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);})();

// --- v192 Angi Gifts: original glowing collections, rarity, shelf ---
const GIFT_COLLECTIONS=[
 {id:'sunflower',name:'🌻 Sunflower Garden',gifts:[
  {id:'sunflower',name:'Golden Sunflower',model:'Sunrise',symbol:'🌻',c1:'#facc15',c2:'#f97316',bg:'#3a2a05'},
  {id:'rose',name:'Velvet Rose',model:'First Love',symbol:'🌹',c1:'#fb7185',c2:'#be123c',bg:'#330a18'},
  {id:'tulip',name:'Dawn Tulip',model:'Spring Promise',symbol:'🌷',c1:'#f9a8d4',c2:'#db2777',bg:'#2b0a1e'},
  {id:'butterfly',name:'Sky Butterfly',model:'Free Heart',symbol:'🦋',c1:'#67e8f9',c2:'#2563eb',bg:'#071a33'}]},
 {id:'night',name:'🌙 Night Sky',gifts:[
  {id:'moon',name:'Crescent Moon',model:'Quiet Night',symbol:'🌙',c1:'#fde68a',c2:'#f59e0b',bg:'#111827'},
  {id:'comet',name:'Wish Comet',model:'Make a Wish',symbol:'☄️',c1:'#a5f3fc',c2:'#7c3aed',bg:'#160b33'},
  {id:'slippers',name:'Star Slippers',model:'Dream Walk',symbol:'✨',c1:'#93c5fd',c2:'#db2777',bg:'#101a3a'},
  {id:'lantern',name:'Moon Lantern',model:'Warm Light',symbol:'🏮',c1:'#fca5a5',c2:'#dc2626',bg:'#2b0d12'}]},
 {id:'dream',name:'🫧 Dream Glass',gifts:[
  {id:'globe',name:'Snow Globe',model:'Little Winter',symbol:'❄️',c1:'#bae6fd',c2:'#38bdf8',bg:'#082f49'},
  {id:'shell',name:'Pearl Shell',model:'Sea Secret',symbol:'🐚',c1:'#fbcfe8',c2:'#a855f7',bg:'#2e1065'},
  {id:'crystal',name:'Crystal Heart',model:'Clear Love',symbol:'💎',c1:'#67e8f9',c2:'#ec4899',bg:'#1e1b4b'},
  {id:'rainbow',name:'Rainbow Drop',model:'After Rain',symbol:'🌈',c1:'#fda4af',c2:'#22c55e',bg:'#052e22'}]},
 {id:'home',name:'☕ Warm Home',gifts:[
  {id:'teapot',name:'Golden Teapot',model:'Tea for Two',symbol:'🫖',c1:'#fcd34d',c2:'#b45309',bg:'#2a1804'},
  {id:'cup',name:'Honey Cup',model:'Warm Morning',symbol:'☕',c1:'#fdba74',c2:'#ea580c',bg:'#2b1206'},
  {id:'book',name:'Star Book',model:'Our Story',symbol:'📚',c1:'#c4b5fd',c2:'#6d28d9',bg:'#1e1038'},
  {id:'candle',name:'Wish Candle',model:'Soft Flame',symbol:'🕯️',c1:'#fde68a',c2:'#f97316',bg:'#241006'}]}];
const GIFT_BACKDROPS=[['Battleship Grey','1.5%'],['Midnight Silk','2.0%'],['Rose Mist','3.0%'],['Golden Hour','2.5%'],['Deep Ocean','1.8%'],['Lavender Dream','4.0%']];
const GIFT_SYMBOLS=[['Lovebirds','0.7%'],['Sunflower','1.2%'],['Moon','0.9%'],['Butterfly','1.5%'],['Star','2.0%'],['Heart','1.0%']];
function giftById(id){for(const c of GIFT_COLLECTIONS)for(const g of c.gifts)if(g.id===id)return{...g,collection:c.name};return{...GIFT_COLLECTIONS[0].gifts[0],collection:GIFT_COLLECTIONS[0].name};}
function giftRarityRoll(r){const x=(typeof r==='number'?r:Math.random())*100;
 if(x<1)return{name:'One-of-Two',pct:'1%'};if(x<5)return{name:'Legendary',pct:'4%'};if(x<15)return{name:'Epic',pct:'10%'};if(x<40)return{name:'Rare',pct:'25%'};return{name:'Common',pct:'60%'};}
function giftAuraClass(r){return 'rar-'+String(r||'mystery').toLowerCase().replace(/[^a-z]+/g,'-').replace(/^-+|-+$/g,'');}
function giftVars(base){return `--giftbg:${base.bg};--giftc1:${base.c1};--giftc2:${base.c2}`;}
function giftPattern(sym,shine){return `<span class="giftpattern" aria-hidden="true">${esc(sym).repeat(12)}</span>`+(shine?'<span class="giftshine" aria-hidden="true"></span>':'');}
function giftArt(g,big){const base=giftById(g.id||'sunflower');const c1=base.c1,c2=base.c2;const u='g'+Math.random().toString(36).slice(2,8);
 const petals=()=>Array.from({length:12},(_,i)=>`<ellipse cx="60" cy="28" rx="9" ry="24" fill="url(#${u})" stroke="rgba(255,255,255,.45)" stroke-width="1.1" transform="rotate(${i*30} 60 60)"/>`).join('');
 const shapes={
 sunflower:()=>`${petals()}<circle cx="60" cy="60" r="23" fill="#78350f"/><circle cx="60" cy="60" r="16" fill="#92400e"/><circle cx="53" cy="53" r="3" fill="#fbbf24"/><circle cx="67" cy="57" r="3" fill="#fbbf24"/><circle cx="59" cy="68" r="3" fill="#fbbf24"/><path d="M44 48a20 20 0 0 1 14-10" stroke="#fff7cc" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`,
 rose:()=>`<path d="M60 18c24 0 36 18 30 38-5 18-24 27-39 18C35 65 31 38 45 25c12-11 31-6 36 8 4 12-6 24-18 22-10-2-14-14-7-21 6-6 16-3 18 5" fill="none" stroke="url(#${u})" stroke-width="13" stroke-linecap="round"/><path d="M60 18c24 0 36 18 30 38-5 18-24 27-39 18C35 65 31 38 45 25c12-11 31-6 36 8" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3.5" stroke-linecap="round"/><path d="M60 82c0 14-3 24-9 32M60 94c12-8 24-8 34 1-10 9-24 9-34-1" stroke="#22c55e" stroke-width="7" fill="none" stroke-linecap="round"/>`,
 tulip:()=>`<path d="M35 25c8 14 15 14 25-8 10 22 17 22 25 8 4 35-8 55-25 55S31 60 35 25z" fill="url(#${u}r)" stroke="rgba(255,255,255,.4)" stroke-width="1.2"/><path d="M47 34c-2 18 1 34 8 44M73 34c2 18-1 34-8 44" stroke="rgba(255,255,255,.55)" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M60 80v34M60 96c-18-12-30-10-40 2 14 9 30 8 40-2M60 104c16-13 29-13 40-3-13 10-29 11-40 3" stroke="#16a34a" stroke-width="7" fill="none" stroke-linecap="round"/>`,
 butterfly:()=>`<ellipse cx="38" cy="45" rx="28" ry="20" fill="url(#${u}r)" stroke="rgba(255,255,255,.45)" transform="rotate(-28 38 45)"/><ellipse cx="82" cy="45" rx="28" ry="20" fill="url(#${u}r)" stroke="rgba(255,255,255,.45)" transform="rotate(28 82 45)"/><ellipse cx="42" cy="78" rx="23" ry="17" fill="${c2}" opacity=".85" transform="rotate(25 42 78)"/><ellipse cx="78" cy="78" rx="23" ry="17" fill="${c2}" opacity=".85" transform="rotate(-25 78 78)"/><circle cx="34" cy="42" r="5" fill="#fff" opacity=".85"/><circle cx="86" cy="42" r="5" fill="#fff" opacity=".85"/><circle cx="44" cy="76" r="3.5" fill="#fff" opacity=".7"/><circle cx="76" cy="76" r="3.5" fill="#fff" opacity=".7"/><rect x="56" y="34" width="8" height="58" rx="4" fill="url(#${u})"/><path d="M58 36C48 22 40 16 30 14M62 36c10-14 18-20 28-22" stroke="#e0f2fe" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="30" cy="14" r="3.5" fill="#fff"/><circle cx="90" cy="14" r="3.5" fill="#fff"/>`,
 moon:()=>`<path d="M82 14a48 48 0 1 0 24 70A38 38 0 0 1 82 14z" fill="url(#${u}r)" stroke="rgba(255,255,255,.5)" stroke-width="1.2"/><circle cx="52" cy="48" r="6" fill="${c2}" opacity=".28"/><circle cx="44" cy="72" r="4.5" fill="${c2}" opacity=".28"/><circle cx="66" cy="88" r="3.5" fill="${c2}" opacity=".28"/><path d="M88 28l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM102 66l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff7cc"/>`,
 comet:()=>`<path d="M70 48L18 92M78 58L34 104M62 38L10 62" stroke="url(#${u})" stroke-width="9" stroke-linecap="round" opacity=".55"/><path d="M72 50L26 88M80 60L42 100" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".7"/><circle cx="82" cy="38" r="21" fill="url(#${u}a)"/><circle cx="82" cy="38" r="17" fill="url(#${u}r)" stroke="rgba(255,255,255,.6)"/><circle cx="76" cy="31" r="5" fill="#fff"/>`,
 slippers:()=>`<path d="M28 82c18-30 28-42 38-44l8 42c1 12-8 20-22 20H38c-12 0-16-8-10-18zM66 82c18-30 28-42 38-44l8 42c1 12-8 20-22 20H76c-12 0-16-8-10-18z" fill="url(#${u}r)" stroke="rgba(255,255,255,.45)" transform="translate(-8 -8) scale(.92)"/><path d="M45 48l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM84 42l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff7cc"/>`,
 lantern:()=>`<path d="M60 12v14M42 26h36M42 96h36M60 96v14" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/><ellipse cx="60" cy="61" rx="40" ry="38" fill="url(#${u}a)"/><ellipse cx="60" cy="61" rx="38" ry="36" fill="url(#${u}r)" stroke="rgba(255,255,255,.5)"/><ellipse cx="60" cy="61" rx="17" ry="22" fill="#fff7cc" opacity=".75"/><path d="M35 34c14 12 36 12 50 0M29 61h62M35 88c14-12 36-12 50 0M60 25v72" stroke="#fff7cc" stroke-width="3" fill="none" opacity=".8"/>`,
 globe:()=>`<circle cx="60" cy="58" r="42" fill="rgba(186,230,253,.24)" stroke="url(#${u})" stroke-width="5"/><path d="M28 84c18-18 46-18 64 0l4 16H24z" fill="#e0f2fe"/><path d="M60 38l4 10 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z" fill="url(#${u}r)"/><circle cx="42" cy="48" r="3" fill="#fff"/><circle cx="78" cy="42" r="3" fill="#fff"/><circle cx="70" cy="72" r="3" fill="#fff"/><path d="M34 34a34 34 0 0 1 20-13" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/><rect x="30" y="100" width="60" height="12" rx="5" fill="url(#${u})"/>`,
 shell:()=>`<path d="M22 78C22 42 42 22 60 22s38 20 38 56c-14 10-62 10-76 0z" fill="url(#${u}r)" stroke="rgba(255,255,255,.45)"/><path d="M60 24v58M42 32l10 50M78 32L68 82M28 52l24 30M92 52L68 82" stroke="#fff" stroke-width="3" opacity=".65"/><circle cx="60" cy="76" r="19" fill="url(#${u}a)"/><circle cx="60" cy="76" r="15" fill="#fff7ed"/><circle cx="54" cy="70" r="4.5" fill="#fff"/>`,
 crystal:()=>`<path d="M60 108C25 82 18 55 34 38c13-14 26-8 26 4 0-12 13-18 26-4 16 17 9 44-26 70z" fill="url(#${u}r)" stroke="rgba(255,255,255,.55)" stroke-width="1.4"/><path d="M60 42L34 38l26 70z" fill="#ffffff" opacity=".28"/><path d="M60 42l26-4-26 70z" fill="#000000" opacity=".14"/><path d="M60 42v66M34 38l26 70 26-70M25 58h70" stroke="#fff" stroke-width="3" opacity=".65" fill="none"/>`,
 rainbow:()=>`<path d="M18 88a42 42 0 0 1 84 0" fill="none" stroke="#a855f7" stroke-width="9" opacity=".9"/><path d="M22 88a38 38 0 0 1 76 0" fill="none" stroke="#ef4444" stroke-width="10"/><path d="M32 88a28 28 0 0 1 56 0" fill="none" stroke="#facc15" stroke-width="10"/><path d="M42 88a18 18 0 0 1 36 0" fill="none" stroke="#22c55e" stroke-width="10"/><path d="M22 84a38 38 0 0 1 30-36" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".7"/><ellipse cx="28" cy="92" rx="20" ry="12" fill="#f8fafc"/><ellipse cx="92" cy="92" rx="20" ry="12" fill="#f8fafc"/><ellipse cx="24" cy="88" rx="10" ry="5" fill="#ffffff"/>`,
 teapot:()=>`<path d="M35 55h50l8 38H27z" fill="url(#${u}r)" stroke="rgba(255,255,255,.45)"/><path d="M35 62C16 58 12 42 24 34c8 12 14 16 18 18M85 60c18-4 24 10 12 20" fill="none" stroke="url(#${u})" stroke-width="10" stroke-linecap="round"/><path d="M30 68h60" stroke="rgba(255,255,255,.55)" stroke-width="3"/><path d="M48 55c2-14 22-14 24 0" fill="none" stroke="#fde68a" stroke-width="7"/><circle cx="60" cy="38" r="8" fill="url(#${u}a)"/><circle cx="60" cy="38" r="6" fill="#fde68a"/><circle cx="58" cy="36" r="2" fill="#fff"/>`,
 cup:()=>`<path d="M28 42h58v34c0 18-12 28-29 28S28 94 28 76z" fill="url(#${u}r)" stroke="rgba(255,255,255,.45)"/><path d="M86 52c20-4 26 22 4 28" fill="none" stroke="url(#${u})" stroke-width="9"/><ellipse cx="57" cy="110" rx="34" ry="6" fill="url(#${u})" opacity=".85"/><path d="M45 30c-6-8 6-10 0-18M66 30c-6-8 6-10 0-18" stroke="#fde68a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M57 82c-14-10-16-22-8-28 6-5 8 2 8 5 0-3 2-10 8-5 8 6 6 18-8 28z" fill="#fff7ed"/>`,
 book:()=>`<path d="M60 34C48 24 32 22 20 28v72c12-6 28-4 40 6 12-10 28-12 40-6V28c-12-6-28-4-40 6z" fill="url(#${u}r)" stroke="rgba(255,255,255,.45)"/><path d="M60 34v72" stroke="#fff" stroke-width="4"/><path d="M30 44c8-2 16-1 22 3M30 58c8-2 16-1 22 3M68 47c6-4 14-5 22-3M68 61c6-4 14-5 22-3" stroke="rgba(255,255,255,.6)" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M60 48l3 8 8 1-6 6 2 8-7-5-7 5 2-8-6-6 8-1z" fill="#fde68a"/>`,
 candle:()=>`<circle cx="60" cy="34" r="26" fill="url(#${u}a)"/><rect x="42" y="52" width="36" height="58" rx="8" fill="url(#${u}r)" stroke="rgba(255,255,255,.45)"/><path d="M42 62c10 8 14-6 24 2 8 6 10-4 12-2v-10H42z" fill="#fff7ed"/><path d="M60 18c12 14 12 26 0 34-12-8-12-20 0-34z" fill="url(#${u}r)"/><circle cx="60" cy="42" r="5" fill="#fff7cc"/><circle cx="58" cy="38" r="2" fill="#fff"/>`};
 const sparks=big?[[18,28,1],[102,24,.8],[98,94,.9],[24,96,.7]].map((q,i)=>`<g transform="translate(${q[0]} ${q[1]}) scale(${q[2]})"><path class="giftparticle" style="animation-delay:${(i*.6).toFixed(2)}s" d="M0-7L1.8-1.8L7 0L1.8 1.8L0 7L-1.8 1.8L-7 0L-1.8-1.8Z" fill="#fff7cc"/></g>`).join(''):'';
 return `<svg class="giftart${big?' big':''}" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="${c1}"/><stop offset=".68" stop-color="${c2}"/><stop offset="1" stop-color="${c2}"/></linearGradient><radialGradient id="${u}r" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".34" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient><radialGradient id="${u}a"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".28" stop-color="${c1}" stop-opacity=".78"/><stop offset=".62" stop-color="${c2}" stop-opacity=".34"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></radialGradient></defs><circle class="gifthalo" cx="60" cy="58" r="56" fill="url(#${u}a)"/><circle class="giftring" cx="60" cy="58" r="50" fill="none" stroke="url(#${u})" stroke-width="1.6"/><path class="giftrim" d="M22 34a50 50 0 0 1 34-24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><ellipse class="giftshadow" cx="60" cy="110" rx="35" ry="6.5" fill="#000000"/><g class="giftfloat">${(shapes[base.id]||shapes.sunflower)()}</g><ellipse class="giftglass" cx="43" cy="28" rx="26" ry="10" transform="rotate(-24 43 29)" fill="#ffffff"/><ellipse class="giftglass2" cx="36" cy="24" rx="9" ry="3.6" transform="rotate(-24 36 24)" fill="#ffffff"/>${sparks}</svg>`;}

function giftCardHtml(g,id){const base=giftById(g.id);const name=g.name||base.name;
 return `<span class="giftcard ${giftAuraClass(g.rarity)}" style="${giftVars(base)}" ${id?`data-gift-id="${id}"`:''}>${giftPattern(g.symbol||base.symbol)}${giftArt(g)}<b>${esc(name)}${g.serial?' #'+esc(g.serial):''}</b><small><span class="giftrarity">✦ ${esc(g.rarity||'Gift')}</span> ${esc(g.model||base.model)}</small>${g.note?`<span class="giftnote">“${esc(g.note)}”</span>`:''}</span>`;}
let giftPick=null,giftPins={Zain:[],Angi:[]};
function closeGiftLayer(){const l=$('giftLayer');if(l){l.hidden=true;l.innerHTML='';}}
let giftColIO=null;
function openGiftCatalog(){closeEmoji();const l=$('giftLayer');if(!l)return;
 l.innerHTML=`<div class="giftback" onclick="closeGiftLayer()"></div><div class="giftsheet"><div class="giftgrab"></div><div class="gifthead"><div><b>🎁 Angi Gifts</b><small>Choose a glowing gift for ${esc(otherWho())} ✿</small></div><button onclick="closeGiftLayer()">✕</button></div>`+
 GIFT_COLLECTIONS.map((c,i)=>`<section class="giftcol" data-col="${i}"><h3>${esc(c.name)}</h3><div class="giftgrid"></div></section>`).join('')+`</div>`;
 l.hidden=false;
 const fill=sec=>{if(!sec||sec.dataset.done)return;sec.dataset.done=1;const c=GIFT_COLLECTIONS[+sec.dataset.col];
  sec.querySelector('.giftgrid').innerHTML=c.gifts.map(g=>`<button class="giftpick" style="${giftVars(g)}" onclick="previewGift('${g.id}')">${giftPattern(g.symbol)}${giftArt(g)}<b>${esc(g.name)}</b><small>${esc(g.model)}</small></button>`).join('');};
 const secs=[...l.querySelectorAll('.giftcol')];fill(secs[0]);
 if('IntersectionObserver' in window){if(giftColIO)giftColIO.disconnect();
  giftColIO=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){fill(e.target);giftColIO.unobserve(e.target);}},{rootMargin:'240px'});
  secs.slice(1).forEach(s=>giftColIO.observe(s));}
 else secs.forEach(fill);}
function previewGift(id){giftPick=giftById(id);const l=$('giftLayer');if(!l)return;
 l.innerHTML=`<div class="giftback" onclick="closeGiftLayer()"></div><div class="giftsheet giftpreview giftbig rar-mystery" style="${giftVars(giftPick)}"><button class="giftclose" onclick="openGiftCatalog()">←</button>${giftPattern(giftPick.symbol,true)}${giftArt(giftPick,true)}<h2>${esc(giftPick.name)}</h2><p>${esc(giftPick.collection)} · ${esc(giftPick.model)}</p><p class="giftchance">Rarity is a surprise when you send ✨</p><input id="giftNote" maxlength="120" placeholder="Write a little note… (optional)"><button class="giftsend" onclick="sendGift()">Send gift 🎁</button></div>`;}
function makeGift(id,note){const base=giftById(id);const r=giftRarityRoll();const bd=GIFT_BACKDROPS[Math.floor(Math.random()*GIFT_BACKDROPS.length)];const sy=GIFT_SYMBOLS[Math.floor(Math.random()*GIFT_SYMBOLS.length)];
 return{id:base.id,name:base.name,collection:base.collection,model:base.model,symbol:sy[0],symbolPct:sy[1],backdrop:bd[0],backdropPct:bd[1],rarity:r.name,rarityPct:r.pct,serial:String(100+Math.floor(Math.random()*900)),note:String(note||'').trim().slice(0,120)};}
function sendGift(){if(!giftPick)return;const note=($('giftNote')||{}).value||'';const gift=makeGift(giftPick.id,note);
 const payload={t:'gift',gift,cid:AngiCore.newCid()};closeGiftLayer();makeTmpBubble(payload);queueSend(payload);giftCelebrate(gift,'You sent');}
function giftFromMsg(m){try{const p=JSON.parse(m.body);return p.t==='gift'?p.gift:null;}catch(e){return null;}}
function maybeGiftCelebrate(m){if(bulkLoading||!m||m.sender===chatWho)return;const g=giftFromMsg(m);if(!g)return;
 const key='angi-gift-seen-'+chatWho;let seen=[];try{seen=JSON.parse(localStorage.getItem(key)||'[]');}catch(e){}
 if(seen.includes(String(m.id)))return;seen.push(String(m.id));try{localStorage.setItem(key,JSON.stringify(seen.slice(-100)));}catch(e){}
 giftCelebrate(g,m.sender+' sent you');}
function giftCelebrate(g,who){const l=$('giftCelebrate');if(!l)return;const base=giftById(g.id);
 l.innerHTML=`<div class="giftburst">${Array.from({length:14},(_,i)=>`<i style="--i:${i}"></i>`).join('')}</div><div class="giftcelecard giftbig ${giftAuraClass(g.rarity)}" style="${giftVars(base)}">${giftPattern(g.symbol||base.symbol,true)}<small>${esc(who)} a gift 🎁</small>${giftArt(g,true)}<h2>${esc(g.name||base.name)} #${esc(g.serial||'')}</h2><p>${esc(g.rarity||'')} · ${esc(g.model||base.model)}</p><button onclick="document.getElementById('giftCelebrate').hidden=true">Beautiful ✿</button></div>`;
 l.hidden=false;try{if(navigator.vibrate)navigator.vibrate([30,50,30]);}catch(e){}
 setTimeout(()=>{if(l)l.hidden=true;},5200);}
function openGiftDetail(id){const m=msgStore[id];if(!m)return;const g=giftFromMsg(m);if(!g)return;const base=giftById(g.id);
 const owner=m.sender===chatWho?otherWho():chatWho;const mine=owner===chatWho;
 const pinned=(giftPins[chatWho]||[]).some(x=>String(x.msgId)===String(id));
 const l=$('giftLayer');if(!l)return;
 const row=(k,v,p)=>`<div class="giftrow"><span>${k}</span><b>${esc(v||'—')}${p?` <em>${esc(p)}</em>`:''}</b></div>`;
 l.innerHTML=`<div class="giftback" onclick="closeGiftLayer()"></div><div class="giftsheet giftdetail giftbig ${giftAuraClass(g.rarity)}" style="${giftVars(base)}"><button class="giftclose" onclick="closeGiftLayer()">✕</button>${giftPattern(g.symbol||base.symbol,true)}${giftArt(g,true)}<h2>${esc(g.name||base.name)} #${esc(g.serial||'')}</h2><p>${esc(g.collection||base.collection)}</p>${g.note?`<p class="giftdnote">“${esc(g.note)}”</p>`:''}<div class="giftrows">${row('Owner',owner)}${row('Model',g.model,g.rarityPct)}${row('Rarity',g.rarity,g.rarityPct)}${row('Symbol',g.symbol,g.symbolPct)}${row('Backdrop',g.backdrop,g.backdropPct)}${row('From',m.sender)}${row('Date',new Date(m.created_at).toLocaleDateString([],{day:'numeric',month:'long',year:'numeric'}))}</div>${mine?`<button class="giftsend" onclick="toggleGiftPin(${id})">${pinned?'Remove from my shelf':'📌 Put on my shelf'}</button>`:`<p class="giftchance">Only ${esc(owner)} can put it on their shelf ✿</p>`}</div>`;
 l.hidden=false;}
function applyGiftPins(pins){if(!pins)return;for(const who of['Zain','Angi'])if(Array.isArray(pins[who]))giftPins[who]=pins[who].slice(0,3);
 angiSafe(renderGiftShelf);}
async function toggleGiftPin(id){const m=msgStore[id];const g=m&&giftFromMsg(m);if(!g)return;
 let mine=(giftPins[chatWho]||[]).slice();const has=mine.some(x=>String(x.msgId)===String(id));
 if(has)mine=mine.filter(x=>String(x.msgId)!==String(id));
 else{if(mine.length>=3){toast('Your shelf holds 3 pinned gifts. Remove one first ✿');return;}mine.push({msgId:String(id),gift:g,from:m.sender,at:m.created_at});}
 giftPins[chatWho]=mine;renderGiftShelf();closeGiftLayer();toast(has?'Removed from your shelf':'📌 On your shelf ✿');
 try{await chatFetch('POST',{sender:chatWho,action:'giftpin',pins:mine});}
 catch(e){toast('Shelf did not sync. Check internet.','Retry',()=>chatFetch('POST',{sender:chatWho,action:'giftpin',pins:giftPins[chatWho]}));}}
function renderGiftShelf(){const box=$('giftShelf');if(!box||!chatWho)return;const other=otherWho();
 const shelf=(who,label)=>{const pins=giftPins[who]||[];return `<div class="giftshelf"><b>🎁 ${esc(label)} gift shelf</b>${pins.length?`<div class="giftshelfrow">${pins.map(x=>`<button class="giftshelfitem ${giftAuraClass(x.gift&&x.gift.rarity)}" style="${giftVars(giftById(x.gift&&x.gift.id))}" onclick="openGiftDetail(${parseInt(x.msgId)||0})">${giftPattern((x.gift&&x.gift.symbol)||giftById(x.gift&&x.gift.id).symbol)}${giftArt(x.gift||{})}<small>${esc((x.gift&&x.gift.name)||'Gift')}</small></button>`).join('')}</div>`:'<small>No pinned gift yet ✿</small>'}</div>`;};
 box.innerHTML=shelf(other,other+'’s')+shelf(chatWho,'My');}
// v194 light gifts: run gift animation only while on screen and tab visible.
let giftIO=null;
function giftWatch(){const els=document.querySelectorAll('.giftcard:not([data-gw]),.giftbig:not([data-gw])');
 if(!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('gift-live'));return;}
 if(!giftIO)giftIO=new IntersectionObserver(es=>{for(const e of es)e.target.classList.toggle('gift-live',e.isIntersecting);},{rootMargin:'60px'});
 els.forEach(e=>{e.dataset.gw=1;giftIO.observe(e);});}
document.addEventListener('visibilitychange',()=>{document.body.classList.toggle('gift-hidden',document.hidden);});
try{let giftRaf=0;const giftMO=new MutationObserver(ms=>{if(giftRaf)return;
  if(!ms.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&(n.classList.contains('giftcard')||n.classList.contains('giftbig')||(n.querySelector&&n.querySelector('.giftcard,.giftbig'))))))return;
  giftRaf=requestAnimationFrame(()=>{giftRaf=0;giftWatch();});});
 ['chatMsgs','giftLayer','giftCelebrate','giftShelf'].forEach(id=>{const el=$(id);if(el)giftMO.observe(el,{childList:true,subtree:true});});
 giftWatch();}catch(e){}
