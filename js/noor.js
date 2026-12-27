// 🌙 Noor Quran (v159): read, listen, memorize, dua, dhikr, prayer.
// Quran text/audio fetched verbatim from AlQuran Cloud (free, no key);
// prayer from AlAdhan (free, no key). Gentle-days mode is private per
// phone: localStorage only, never sent anywhere, no ruling stated.
// No GPS here — city is a manual Kabul/Tehran choice only.
/*NOOR-PURE-START*/
const NOOR_TOTAL_AYAHS=6236;
const NOOR_RECITERS=[
 {id:'ar.alafasy',name:'Mishary Alafasy'},
 {id:'ar.husary',name:'Mahmoud Khalil Al-Husary'},
 {id:'ar.minshawi',name:'Mohamed Siddiq El-Minshawi'}];
const NOOR_DUAS=[
 {ref:'2:201',title:'Good in both worlds'},
 {ref:'2:255',title:'Ayat al-Kursi — the Throne Verse'},
 {ref:'3:8',title:'Keep our hearts firm'},
 {ref:'14:40',title:'Make me one who prays'},
 {ref:'20:25',title:'Open my chest (Musa, peace be upon him)'},
 {ref:'20:26',title:'Make my task easy'},
 {ref:'20:27',title:'Loosen the knot from my tongue'},
 {ref:'20:28',title:'That they may understand my words'},
 {ref:'25:74',title:'Coolness of our eyes'},
 {ref:'40:60',title:'Call upon Me, I will answer'}];
const NOOR_LAST3=[112,113,114];
const NOOR_DHIKR=[
 {id:'subhan',ar:'سُبْحَانَ ٱللَّٰهِ',en:'SubhanAllah',meaning:'Glory be to Allah'},
 {id:'hamd',ar:'ٱلْحَمْدُ لِلَّٰهِ',en:'Alhamdulillah',meaning:'All praise is for Allah'},
 {id:'akbar',ar:'ٱللَّٰهُ أَكْبَرُ',en:'Allahu Akbar',meaning:'Allah is the Greatest'}];
const NOOR_CITIES={
 kabul:{name:'Kabul',country:'Afghanistan',method:1,school:1,tz:'Asia/Kabul',
  methodName:'University of Islamic Sciences, Karachi · Hanafi Asr'},
 tehran:{name:'Tehran',country:'Iran',method:7,school:0,tz:'Asia/Tehran',
  methodName:'Institute of Geophysics, University of Tehran'}};
function noorAudioUrl(reciter,globalAyah){
 const r=NOOR_RECITERS.some(x=>x.id===reciter)?reciter:'ar.alafasy';
 const n=Math.max(1,Math.min(NOOR_TOTAL_AYAHS,Math.round(globalAyah)||1));
 return 'https://cdn.islamic.network/quran/audio/128/'+r+'/'+n+'.mp3';}
function noorKhatmPct(readCount){
 const n=Math.max(0,Math.min(NOOR_TOTAL_AYAHS,readCount||0));
 return Math.round((n/NOOR_TOTAL_AYAHS)*1000)/10;}
function noorTasbihNext(count,target){
 const c=(count||0)+1;
 return{count:c>=target?0:c,done:c>=target,left:Math.max(0,target-c)};}
function noorFirstWords(text,n){
 return String(text||'').trim().split(/\s+/).slice(0,n||3).join(' ')+' …';}
// timings: {Fajr:'05:29',...}; nowMin: minutes since midnight in city tz.
function noorNextPrayer(timings,nowMin){
 const order=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'];
 const list=order.filter(k=>timings&&/^\d{1,2}:\d{2}/.test(timings[k]||''))
  .map(k=>{const p=timings[k].split(':');return{name:k,time:timings[k].slice(0,5),
   min:(+p[0])*60+(+p[1])};});
 if(!list.length)return null;
 for(const p of list)if(p.min>nowMin)return{name:p.name,time:p.time,inMin:p.min-nowMin,tomorrow:false};
 const f=list[0];return{name:f.name,time:f.time,inMin:(1440-nowMin)+f.min,tomorrow:true};}
function noorStreakUpdate(streak,todayKey,yesterdayKey){
 const s=streak||{last:'',days:0};
 if(s.last===todayKey)return s;
 if(s.last===yesterdayKey)return{last:todayKey,days:(s.days||0)+1};
 return{last:todayKey,days:1};}
function noorStateEmpty(){return{bookmark:null,read:[],font:30,theme:'night',
 city:'tehran',gentle:false,reciter:'ar.alafasy',repeat:1,speed:1,
 tasbih:{date:'',counts:{},total:0},streak:{last:'',days:0},memorize:false};}
function noorStateParse(raw){
 const e=noorStateEmpty();
 try{const d=JSON.parse(raw||'null');if(!d||typeof d!=='object')return e;
  return{bookmark:(d.bookmark&&d.bookmark.surah)?d.bookmark:null,
   read:Array.isArray(d.read)?d.read.filter(n=>n>=1&&n<=NOOR_TOTAL_AYAHS).slice(-NOOR_TOTAL_AYAHS):[],
   font:Math.max(22,Math.min(44,+d.font||30)),
   theme:d.theme==='sepia'?'sepia':'night',
   city:NOOR_CITIES[d.city]?d.city:'tehran',
   gentle:!!d.gentle,
   reciter:NOOR_RECITERS.some(r=>r.id===d.reciter)?d.reciter:'ar.alafasy',
   repeat:[1,3,5].includes(+d.repeat)?+d.repeat:1,
   speed:[0.75,1,1.25].includes(+d.speed)?+d.speed:1,
   tasbih:(d.tasbih&&typeof d.tasbih==='object')?{date:String(d.tasbih.date||''),
    counts:(d.tasbih.counts&&typeof d.tasbih.counts==='object')?d.tasbih.counts:{},
    total:+d.tasbih.total||0}:e.tasbih,
   streak:(d.streak&&typeof d.streak==='object')?{last:String(d.streak.last||''),
    days:+d.streak.days||0}:e.streak,
   memorize:!!d.memorize};
 }catch(err){return e;}}

// ---- voice hifz (Say it): pure Arabic matching ----
function noorNormArabic(text){
 return String(text||'')
  .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'')
  .replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
  .replace(/ؤ/g,'و').replace(/ئ/g,'ي')
  .replace(/[^\u0621-\u064A\s]/g,' ')
  .replace(/\s+/g,' ').trim();}
function noorWords(text){
 const raw=String(text||'').trim().split(/\s+/).filter(Boolean);
 return raw.map(w=>({raw:w,norm:noorNormArabic(w)})).filter(w=>w.norm);}
function noorMatchSpoken(ayahText,transcript){
 const target=noorWords(ayahText).map(w=>w.norm);
 const spoken=noorNormArabic(transcript).split(' ').filter(Boolean);
 let i=0;
 for(const tok of spoken){
  if(i<target.length&&tok===target[i])i++;
  else if(i+1<target.length&&tok===target[i+1])i+=2; // skipped one word, recover
 }
 const total=target.length;
 return{matched:Math.min(i,total),total:total,
  pct:total?Math.round(Math.min(i,total)/total*100):0,
  complete:total>0&&i>=total};}
/*NOOR-PURE-END*/

let noorMeta=null,noorTab='read',noorSurah=null,noorAyahs=null,noorQuery='';
let noorCurrent=0,noorPlaying=false,noorRepeatLeft=0,noorDuaData=null;
let noorPrayer=null,noorPrayerTimer=null,noorRevealed={};
let noorSayAyah=-1,noorSayMatched=0,noorSayHint={},noorRec=null,noorListening=false,noorSayMsg='';
function noorState(){try{return noorStateParse(localStorage.getItem('angi-noor-v1'));}
 catch(e){return noorStateEmpty();}}
function noorSave(s){try{localStorage.setItem('angi-noor-v1',JSON.stringify(s));}catch(e){}}
function noorTodayKey(tz){try{return new Intl.DateTimeFormat('en-CA',
 {timeZone:tz||'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
 catch(e){return new Date().toISOString().slice(0,10);}}
function noorYesterdayKey(tz){const d=new Date(Date.now()-864e5);
 try{return new Intl.DateTimeFormat('en-CA',{timeZone:tz||'Asia/Tehran',
  year:'numeric',month:'2-digit',day:'2-digit'}).format(d);}
 catch(e){return d.toISOString().slice(0,10);}}

async function openNoor(){const p=$('noorPage');if(!p)return;p.hidden=false;angiPanelOpen('noorPage');
 requestAnimationFrame(()=>p.classList.add('open'));
 if(!noorMeta){try{noorMeta=await(await fetch('/data/noor-surahs.json')).json();}
  catch(e){noorMeta={surahs:[]};}}
 renderNoor();}
function closeNoor(){const p=$('noorPage');if(!p)return;noorStopSay();angiPanelClose('noorPage',()=>{noorStopAudio();
 if(noorPrayerTimer){clearInterval(noorPrayerTimer);noorPrayerTimer=null;}
 p.classList.remove('open');setTimeout(()=>{p.hidden=true;angiPanelsChanged();},320);});}
function noorSetTab(t){noorTab=t;noorStopAudio();noorStopSay();renderNoor();
 if(t==='prayer')noorLoadPrayer();
 if(t==='dua'&&!noorDuaData)noorLoadDuas();}
function noorSearch(v){noorQuery=String(v||'').toLowerCase();renderNoorList();}

function renderNoor(){
 document.querySelectorAll('#noorTabs button').forEach(b=>
  b.classList.toggle('on',b.dataset.tab===noorTab));
 const el=$('noorBody');if(!el)return;
 const s=noorState();
 const gentle=s.gentle?'<article class="knowcard noorgentle"><h3>🌸 Gentle days</h3>'
  +'<p>Rest is also worship of the heart — choose what brings you peace.</p>'
  +'<p class="knowby">Duas, dhikr, listening and meanings are here for you. '
  +'Scholars differ on some details; this page gives no ruling — your heart, your choice.</p>'
  +'<div class="knowbtns"><button class="knowbtn main" onclick="noorSetTab(\'dua\')">🤲 Duas &amp; dhikr</button>'
  +'<button class="knowbtn" onclick="noorSetTab(\'read\')">🎧 Listen &amp; meanings</button></div></article>':'';
 if(noorTab==='read')el.innerHTML=gentle+noorHtmlRead(s);
 else if(noorTab==='dua')el.innerHTML=gentle+noorHtmlDua(s);
 else if(noorTab==='prayer')el.innerHTML=noorHtmlPrayer(s);
 else el.innerHTML=gentle+noorHtmlRead(s);
 if(noorTab==='read'&&!noorSurah)renderNoorList();
}
function noorHtmlRead(s){
 const pct=noorKhatmPct(s.read.length);
 const bm=s.bookmark;
 let h='<div class="knowhero noorhero"><h1>🌙 Noor <em>Quran</em></h1>'
  +'<p>Read, listen, memorize — slowly, beautifully. Arabic (Uthmani), '
  +'English (Pickthall) and Persian (Makarem Shirazi), from AlQuran Cloud.</p>'
  +'<div class="noorkhatm"><div style="width:'+pct+'%"></div></div>'
  +'<p class="knowby">Khatm journey: '+s.read.length+' of 6,236 ayahs marked read · '+pct+'%'
  +(s.streak.days?' · 🔥 '+s.streak.days+' day streak':'')+'</p>'
  +'<div class="knowbtns">'
  +(bm?'<button class="knowbtn main" onclick="noorOpenSurah('+bm.surah+','+bm.ayah+')">▶ Continue: Surah '+bm.surah+', ayah '+bm.ayah+'</button>':'')
  +'<button class="knowbtn" onclick="noorToggleGentle()">🌸 Gentle days: '+(s.gentle?'ON':'OFF')+'</button>'
  +'<button class="knowbtn" onclick="noorToggleMemorize()">🧠 Memorize: '+(s.memorize?'ON':'OFF')+'</button>'
  +'</div></div>';
 if(noorSurah&&noorAyahs)h+=noorHtmlSurah(s);
 else h+='<input id="noorSearch" type="search" placeholder="Search surah name or number…" '
  +'oninput="noorSearch(this.value)" aria-label="Search surahs"><div id="noorList"></div>';
 return h;}
function renderNoorList(){
 const el=$('noorList');if(!el||!noorMeta)return;
 const q=noorQuery.trim();
 const list=(noorMeta.surahs||[]).filter(x=>!q||String(x.n)===q
  ||x.en.toLowerCase().includes(q)||x.tr.toLowerCase().includes(q)||x.ar.includes(q));
 el.innerHTML=list.map(x=>'<button class="noorsurah" onclick="noorOpenSurah('+x.n+',1)">'
  +'<span class="noornum">'+x.n+'</span><span class="noorsname"><b>'+esc(x.en)+'</b>'
  +'<small>'+esc(x.tr)+' · '+x.ayahs+' ayahs · '+esc(x.rev)+'</small></span>'
  +'<span class="noorar" dir="rtl" lang="ar">'+esc(x.ar)+'</span></button>').join('')
  ||'<p class="knowby">No surah found. Try a name or number 1–114.</p>';}
async function noorOpenSurah(n,ayah){
 noorStopAudio();noorCurrent=Math.max(0,(ayah||1)-1);noorRevealed={};
 const el=$('noorBody');if(el)el.innerHTML='<article class="knowcard"><p>Opening surah '+n+'… 🌙</p></article>';
 const cacheKey='angi-noor-surah-'+n;
 try{
  const r=await fetch('https://api.alquran.cloud/v1/surah/'+n
   +'/editions/quran-uthmani,en.pickthall,fa.makarem');
  const d=await r.json();
  if(!d||d.code!==200||!Array.isArray(d.data)||d.data.length<2)throw new Error('bad');
  noorSetSurah(n,d.data);
  try{const raw=JSON.stringify(d.data);
   if(raw.length<420000)localStorage.setItem(cacheKey,raw);}catch(e){}
 }catch(e){
  try{const raw=localStorage.getItem(cacheKey);
   if(raw){noorSetSurah(n,JSON.parse(raw));noorTab='read';renderNoor();
    noorNote('Offline — showing the copy saved on this phone.');return;}}catch(err){}
  noorSurah=null;noorAyahs=null;noorTab='read';renderNoor();
  noorNote('Could not load this surah. Check internet and tap again — audio and new surahs need internet.');return;}
 noorTab='read';renderNoor();
 const cur=$('noorAyah'+noorCurrent);
 if(cur)cur.scrollIntoView({block:'center'});}
function noorSetSurah(n,editions){
 const ar=editions.find(e=>e.edition&&e.edition.identifier==='quran-uthmani')||editions[0];
 const en=editions.find(e=>e.edition&&e.edition.identifier==='en.pickthall');
 const fa=editions.find(e=>e.edition&&e.edition.identifier==='fa.makarem');
 noorSurah={n:n,en:ar.englishName,tr:ar.englishNameTranslation,arName:ar.name,
  rev:ar.revelationType,count:ar.ayahs.length};
 noorAyahs=ar.ayahs.map((a,i)=>({global:a.number,inSurah:a.numberInSurah,ar:a.text,
  en:en&&en.ayahs[i]?en.ayahs[i].text:'',fa:fa&&fa.ayahs[i]?fa.ayahs[i].text:''}));}
function noorNote(msg){const el=$('noorBody');if(!el)return;
 const d=document.createElement('article');d.className='knowcard noorgentle';
 d.innerHTML='<p>'+esc(msg)+'</p>';el.prepend(d);}
function noorHtmlSurah(s){
 const readSet=new Set(s.read);
 let h='<article class="knowcard noorsurahhead"><div class="knowkick">Surah '+noorSurah.n
  +' · '+esc(noorSurah.rev)+' · '+noorSurah.count+' ayahs</div>'
  +'<h3>'+esc(noorSurah.en)+' — '+esc(noorSurah.tr)+'</h3>'
  +'<div class="noorbigar" dir="rtl" lang="ar">'+esc(noorSurah.arName)+'</div>'
  +'<div class="knowbtns"><button class="knowbtn" onclick="noorBackList()">← All surahs</button>'
  +'<button class="knowbtn main" id="noorPlayBtn" onclick="noorTogglePlay()">▶ Listen</button>'
  +'<button class="knowbtn" onclick="noorStep(-1)">⏮ Prev</button>'
  +'<button class="knowbtn" onclick="noorStep(1)">⏭ Next</button></div>'
  +'<div class="knowbtns"><button class="knowbtn" onclick="noorFont(-2)">A−</button>'
  +'<button class="knowbtn" onclick="noorFont(2)">A+</button>'
  +'<button class="knowbtn" onclick="noorTheme()">'+(s.theme==='sepia'?'🌙 Night':'📜 Sepia')+'</button>'
  +'<button class="knowbtn" onclick="noorCycleRepeat()">🔁 Repeat ayah ×'+s.repeat+'</button>'
  +'<button class="knowbtn" onclick="noorCycleSpeed()">Speed '+s.speed+'×</button>'
  +'<button class="knowbtn" onclick="noorCycleReciter()">🎙 '+esc((NOOR_RECITERS.find(r=>r.id===s.reciter)||{}).name||'')+'</button>'
  +'<button class="knowbtn" onclick="noorMarkSurahRead()">✓ Mark surah read</button></div>'
  +'<p class="knowby">Tap an ayah to select it. 🔖 saves your place. ✓ marks read for your khatm.'
  +(s.memorize?' 🧠 Memorize ON: words are hidden as dots. 🎙 Say it and matched words turn green. Tap a dot for a hint.':'')
  +'</p><audio id="noorAudio" preload="none"></audio></article>';
 h+=noorAyahs.map((a,i)=>{
  const hidden=s.memorize&&!noorRevealed[i];
  return '<article class="knowcard noorayah'+(s.theme==='sepia'?' sepia':'')
   +(i===noorCurrent?' current':'')+'" id="noorAyah'+i+'" onclick="noorSelectAyah('+i+')">'
   +'<div class="knowkick">Ayah '+a.inSurah+' · '+noorSurah.n+':'+a.inSurah+'</div>'
   +(hidden?noorHtmlSayWords(a,i,s)
     :'<div class="noorarb" dir="rtl" lang="ar" style="font-size:'+s.font+'px">'+esc(a.ar)+'</div>')
   +'<p class="noortr">'+esc(a.en)+'</p>'
   +(a.fa?'<p class="noorfa" dir="rtl" lang="fa">'+esc(a.fa)+'</p>':'')
   +'<div class="knowbtns">'
   +(hidden?'<button class="knowbtn main" id="noorSayBtn'+i+'" onclick="event.stopPropagation();noorSayIt('+i+')">'
     +(noorListening&&noorSayAyah===i?'⏹ Listening… tap to stop':'🎙 Say it')+'</button>'
     +'<button class="knowbtn" onclick="event.stopPropagation();noorSayReset('+i+')">↺ Reset</button>':'')
   +'<button class="knowbtn" onclick="event.stopPropagation();noorPlayAyah('+i+')">▶ Play</button>'
   +'<button class="knowbtn" onclick="event.stopPropagation();noorBookmark('+i+')">🔖 Bookmark</button>'
   +'<button class="knowbtn" onclick="event.stopPropagation();noorToggleRead('+i+')">'
   +(readSet.has(a.global)?'✓ Read':'○ Mark read')+'</button>'
   +'<button class="knowbtn" onclick="event.stopPropagation();noorAskAI('+i+')">✨ Ask Noor AI</button>'
   +'</div></article>';}).join('');
 return h;}
function noorBackList(){noorStopAudio();noorStopSay();noorSayAyah=-1;noorSayMatched=0;noorSayHint={};noorSurah=null;noorAyahs=null;renderNoor();}
function noorSelectAyah(i){noorCurrent=i;
 const s=noorState();
 if(s.memorize&&!noorRevealed[i]){noorCurrent=i;
  document.querySelectorAll('.noorayah').forEach((el,j)=>el.classList.toggle('current',j===i));return;}
 document.querySelectorAll('.noorayah').forEach((el,j)=>
  el.classList.toggle('current',j===i));}
function noorBookmark(i){const a=noorAyahs[i];if(!a)return;
 const s=noorState();s.bookmark={surah:noorSurah.n,ayah:a.inSurah,global:a.global};
 noorSave(s);noorNote('🔖 Saved your place: Surah '+noorSurah.n+', ayah '+a.inSurah+'. Only on this phone.');}
function noorToggleRead(i){const a=noorAyahs[i];if(!a)return;
 const s=noorState();const set=new Set(s.read);
 if(set.has(a.global))set.delete(a.global);else set.add(a.global);
 s.read=[...set];noorSave(s);renderNoor();
 const cur=$('noorAyah'+i);if(cur)cur.scrollIntoView({block:'center'});}
function noorMarkSurahRead(){if(!noorAyahs)return;
 const s=noorState();const set=new Set(s.read);
 noorAyahs.forEach(a=>set.add(a.global));s.read=[...set];noorSave(s);renderNoor();}
function noorFont(d){const s=noorState();s.font=Math.max(22,Math.min(44,s.font+d));
 noorSave(s);renderNoor();}
function noorTheme(){const s=noorState();s.theme=s.theme==='sepia'?'night':'sepia';
 noorSave(s);renderNoor();}
function noorToggleGentle(){const s=noorState();s.gentle=!s.gentle;noorSave(s);renderNoor();}
function noorToggleMemorize(){const s=noorState();s.memorize=!s.memorize;noorSave(s);
 noorRevealed={};noorSayAyah=-1;noorSayMatched=0;noorSayHint={};noorStopSay();renderNoor();}
function noorCycleRepeat(){const s=noorState();
 s.repeat=s.repeat===1?3:(s.repeat===3?5:1);noorSave(s);renderNoor();}
function noorCycleSpeed(){const s=noorState();
 s.speed=s.speed===1?1.25:(s.speed===1.25?0.75:1);noorSave(s);
 const au=$('noorAudio');if(au)au.playbackRate=s.speed;renderNoor();}
function noorCycleReciter(){const s=noorState();
 const i=NOOR_RECITERS.findIndex(r=>r.id===s.reciter);
 s.reciter=NOOR_RECITERS[(i+1)%NOOR_RECITERS.length].id;noorSave(s);renderNoor();}


// ---- 🎙 Say it: voice hifz test (Utlu pattern, honest privacy) ----
function noorSpeechSupported(){
 return typeof window!=='undefined'&&!!(window.SpeechRecognition||window.webkitSpeechRecognition);}
function noorHtmlSayWords(a,i,s){
 const words=noorWords(a.ar);
 const matched=(noorSayAyah===i)?noorSayMatched:0;
 const spans=words.map((w,j)=>{
  const hint=noorSayHint[i+':'+j];
  const cls=j<matched?'noorword ok':(hint?'noorword hint':'noorword');
  const label=j<matched||hint?esc(w.raw):'•••';
  return '<button type="button" class="'+cls+'" data-ayah="'+i+'" data-word="'+j+'" '
   +'onclick="event.stopPropagation();noorWordHint('+i+','+j+')" aria-label="word '+(j+1)+'">'+label+'</button>';}).join(' ');
 const pct=words.length?Math.round(matched/words.length*100):0;
 return '<div class="noorsay" dir="rtl" lang="ar" style="font-size:'+s.font+'px">'+spans+'</div>'
  +'<p class="knowby" id="noorSayScore'+i+'">🎙 Say it: '+matched+' / '+words.length+' words · '+pct+'%'
  +(matched>=words.length&&words.length?' · 🌙 Complete! Next ayah is ready.':'')+'</p>'
  +(noorSayAyah===i&&noorSayMsg?'<p class="knowby" id="noorSayMsg'+i+'">'+esc(noorSayMsg)+'</p>':'')
  +'<p class="knowby">Angi does not record or save your voice. Your phone browser does the listening — on some phones that uses internet.</p>';}
function noorWordHint(i,j){noorSayHint[i+':'+j]=true;renderNoor();
 const cur=$('noorAyah'+i);if(cur)cur.scrollIntoView({block:'center'});}
function noorSayReset(i){noorStopSay();noorSayAyah=i;noorSayMatched=0;noorSayMsg='';
 Object.keys(noorSayHint).forEach(k=>{if(k.startsWith(i+':'))delete noorSayHint[k];});
 renderNoor();const cur=$('noorAyah'+i);if(cur)cur.scrollIntoView({block:'center'});}
function noorStopSay(){if(noorRec){try{noorRec.onresult=null;noorRec.onerror=null;noorRec.onend=null;noorRec.stop();}catch(e){}noorRec=null;}
 noorListening=false;}
function noorSayPaint(i){
 const a=noorAyahs&&noorAyahs[i];if(!a)return;
 const words=noorWords(a.ar);
 document.querySelectorAll('.noorword[data-ayah="'+i+'"]').forEach((el,j)=>{
  if(j<noorSayMatched){el.classList.add('ok');el.textContent=words[j].raw;}});
 const sc=$('noorSayScore'+i);
 if(sc)sc.textContent='🎙 Say it: '+noorSayMatched+' / '+words.length+' words · '
  +(words.length?Math.round(noorSayMatched/words.length*100):0)+'%'
  +(noorSayMatched>=words.length&&words.length?' · 🌙 Complete! Next ayah is ready.':'');
 const mg=$('noorSayMsg'+i);if(mg)mg.textContent=noorSayMsg;}
function noorSayIt(i){
 if(noorListening&&noorSayAyah===i){noorStopSay();noorSayMsg='Stopped. Tap 🎙 Say it to try again.';renderNoor();return;}
 const a=noorAyahs&&noorAyahs[i];if(!a)return;
 noorStopAudio();noorCurrent=i;
 if(noorSayAyah!==i){noorSayAyah=i;noorSayMatched=0;}
 if(!noorSpeechSupported()){
  noorSayMsg='Voice listening is not available in this browser. Tap a dot to reveal a word hint — tap-reveal still works 🌙';
  renderNoor();const cur=$('noorAyah'+i);if(cur)cur.scrollIntoView({block:'center'});return;}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 let rec;try{rec=new SR();}catch(e){noorSayMsg='Voice listening could not start. Tap a dot for a hint 🌙';renderNoor();return;}
 noorRec=rec;rec.lang='ar-SA';rec.interimResults=true;rec.continuous=true;rec.maxAlternatives=1;
 let finalText='';
 rec.onresult=(ev)=>{
  let interim='';
  for(let k=ev.resultIndex;k<ev.results.length;k++){
   const t=ev.results[k][0].transcript;
   if(ev.results[k].isFinal)finalText+=' '+t;else interim+=' '+t;}
  const m=noorMatchSpoken(a.ar,finalText+' '+interim);
  if(m.matched>noorSayMatched)noorSayMatched=m.matched;
  noorSayMsg='Listening… keep going 🌙';
  noorSayPaint(i);
  if(m.complete){noorStopSay();noorSayMatched=m.total;
   noorSayMsg='🌙 Complete — beautiful. Next ayah is ready below.';
   try{if(navigator.vibrate)navigator.vibrate([60,40,60]);}catch(e){}
   renderNoor();
   const nxt=$('noorAyah'+(i+1))||$('noorAyah'+i);
   if(nxt)nxt.scrollIntoView({block:'center',behavior:'smooth'});}};
 rec.onerror=(ev)=>{
  noorListening=false;
  noorSayMsg=(ev&&ev.error==='not-allowed')
   ?'Microphone permission was not given. Allow the mic, or tap a dot for a hint 🌙'
   :'Listening stopped ('+((ev&&ev.error)||'error')+'). Tap 🎙 Say it to try again, or tap a dot for a hint.';
  renderNoor();};
 rec.onend=()=>{if(noorListening){noorListening=false;
  if(noorSayMatched<noorWords(a.ar).length)noorSayMsg='Stopped. Tap 🎙 Say it to continue from where you reached.';
  renderNoor();}};
 noorListening=true;noorSayMsg='Listening… say the ayah from your heart 🌙';
 renderNoor();
 const cur=$('noorAyah'+i);if(cur)cur.scrollIntoView({block:'center'});
 try{rec.start();}catch(e){noorListening=false;
  noorSayMsg='Voice listening could not start. Tap a dot for a hint 🌙';renderNoor();}}

// ---- audio ----
function noorAudioEl(){return $('noorAudio');}
function noorPlayAyah(i){
 if(!noorAyahs||!noorAyahs[i])return;
 noorCurrent=i;const s=noorState();noorRepeatLeft=s.repeat;
 noorStartCurrent();}
function noorStartCurrent(){
 const au=noorAudioEl();if(!au||!noorAyahs)return;
 const a=noorAyahs[noorCurrent];if(!a)return;
 const s=noorState();
 au.src=noorAudioUrl(s.reciter,a.global);au.playbackRate=s.speed;
 au.onended=()=>{noorRepeatLeft--;
  if(noorRepeatLeft>0){au.currentTime=0;au.play().catch(()=>{});return;}
  if(noorCurrent<noorAyahs.length-1){noorCurrent++;noorRepeatLeft=noorState().repeat;
   noorHighlight();noorStartCurrent();}
  else{noorPlaying=false;noorPlayBtn();}};
 au.onerror=()=>{noorPlaying=false;noorPlayBtn();
  noorNote('Audio could not load. Check internet — listening needs internet.');};
 noorPlaying=true;noorHighlight();noorPlayBtn();
 au.play().catch(()=>{noorPlaying=false;noorPlayBtn();
  noorNote('Tap ▶ Play again to start listening 🌙');});}
function noorHighlight(){
 document.querySelectorAll('.noorayah').forEach((el,j)=>
  el.classList.toggle('current',j===noorCurrent));
 const cur=$('noorAyah'+noorCurrent);
 if(cur)cur.scrollIntoView({block:'center',behavior:'smooth'});}
function noorPlayBtn(){const b=$('noorPlayBtn');
 if(b)b.textContent=noorPlaying?'⏸ Pause':'▶ Listen';}
function noorTogglePlay(){
 const au=noorAudioEl();if(!au)return;
 if(noorPlaying){au.pause();noorPlaying=false;noorPlayBtn();return;}
 if(au.src&&au.currentTime>0&&!au.ended){au.play().catch(()=>{});
  noorPlaying=true;noorPlayBtn();return;}
 noorPlayAyah(noorCurrent);}
function noorStep(d){if(!noorAyahs)return;
 const n=Math.max(0,Math.min(noorAyahs.length-1,noorCurrent+d));
 if(noorPlaying)noorPlayAyah(n);else{noorCurrent=n;noorHighlight();}}
function noorStopAudio(){const au=noorAudioEl();
 if(au){try{au.pause();au.removeAttribute('src');au.load();}catch(e){}}
 noorPlaying=false;}
function noorAskAI(i){const a=noorAyahs&&noorAyahs[i];if(!a)return;
 closeNoor();
 try{localStorage.setItem('angi-ai-sources','1');}catch(e){}
 if(typeof refreshSourcesBtn==='function')refreshSourcesBtn();
 openAI('Explain Quran '+noorSurah.n+':'+a.inSurah+' ('+noorSurah.en+') in simple words. '
  +'Translation: "'+a.en.slice(0,400)+'" What does it mean for the heart, and what is the kind lesson?');}

// ---- dua & dhikr ----
async function noorLoadDuas(){
 try{
  const refs=NOOR_DUAS.map(d=>d.ref);
  const results=await Promise.all(refs.map(ref=>
   fetch('https://api.alquran.cloud/v1/ayah/'+ref+'/editions/quran-uthmani,en.pickthall,fa.makarem')
    .then(r=>r.json()).catch(()=>null)));
  noorDuaData=NOOR_DUAS.map((d,i)=>{
   const r=results[i];
   if(!r||r.code!==200||!Array.isArray(r.data))return{...d,ar:'',en:'',fa:'',global:0};
   const ar=r.data.find(e=>e.edition.identifier==='quran-uthmani')||r.data[0];
   const en=r.data.find(e=>e.edition.identifier==='en.pickthall');
   const fa=r.data.find(e=>e.edition.identifier==='fa.makarem');
   return{...d,ar:ar.text,en:en?en.text:'',fa:fa?fa.text:'',global:ar.number};});
 }catch(e){noorDuaData=NOOR_DUAS.map(d=>({...d,ar:'',en:'',fa:'',global:0}));}
 if(noorTab==='dua')renderNoor();}
function noorHtmlDua(s){
 const today=noorTodayKey('Asia/Tehran');
 const counts=(s.tasbih.date===today)?s.tasbih.counts:{};
 let h='<div class="knowhero noorhero"><h1>🤲 Dua <em>&amp; Dhikr</em></h1>'
  +'<p>Quranic duas with meaning and voice. Dhikr counter stays only on this phone.</p></div>';
 h+='<article class="knowcard"><div class="knowkick">📿 Tasbih</div>'
  +NOOR_DHIKR.map(d=>'<div class="noordhikr"><div><div class="noorarb" dir="rtl" lang="ar">'
   +esc(d.ar)+'</div><b>'+esc(d.en)+'</b> <small>'+esc(d.meaning)+'</small></div>'
   +'<button class="noorcount" onclick="noorTasbih(\''+d.id+'\')" aria-label="Count '+esc(d.en)+'">'
   +(counts[d.id]||0)+'</button></div>').join('')
  +'<p class="knowby">Tap the circle. It completes at 33 and starts again. '
  +'Today total: '+((s.tasbih.date===today)?s.tasbih.total:0)+'</p>'
  +'<div class="knowbtns"><button class="knowbtn" onclick="noorTasbihReset()">↺ Reset today</button></div>'
  +'<audio id="noorAudio" preload="none"></audio></article>';
 h+='<h2 class="knowh">🌙 Last three surahs — protection</h2>'
  +'<article class="knowcard"><p>Al-Ikhlaas, Al-Falaq, An-Naas — read or listen, morning and evening.</p>'
  +'<div class="knowbtns">'+NOOR_LAST3.map(n=>
   '<button class="knowbtn main" onclick="noorOpenSurah('+n+',1)">Surah '+n+'</button>').join('')
  +'</div></article>';
 h+='<h2 class="knowh">🤲 Quranic duas</h2>';
 if(!noorDuaData)h+='<article class="knowcard"><p>Loading duas… 🌙</p></article>';
 else h+=noorDuaData.map((d,i)=>'<article class="knowcard noorayah">'
  +'<div class="knowkick">'+esc(d.ref)+' · '+esc(d.title)+'</div>'
  +(d.ar?'<div class="noorarb" dir="rtl" lang="ar" style="font-size:'+s.font+'px">'+esc(d.ar)+'</div>'
   +'<p class="noortr">'+esc(d.en)+'</p>'
   +(d.fa?'<p class="noorfa" dir="rtl" lang="fa">'+esc(d.fa)+'</p>':'')
   +'<div class="knowbtns"><button class="knowbtn" onclick="noorPlayDua('+i+')">▶ Listen</button></div>'
   :'<p class="knowby">Could not load — check internet and reopen this tab.</p>')
  +'</article>').join('');
 return h;}
function noorPlayDua(i){const d=noorDuaData&&noorDuaData[i];if(!d||!d.global)return;
 const au=noorAudioEl();if(!au)return;const s=noorState();
 au.src=noorAudioUrl(s.reciter,d.global);au.playbackRate=s.speed;
 au.onended=null;au.onerror=()=>noorNote('Audio could not load. Check internet.');
 au.play().catch(()=>{});}
function noorTasbih(id){
 const s=noorState();const today=noorTodayKey('Asia/Tehran');
 if(s.tasbih.date!==today)s.tasbih={date:today,counts:{},total:0};
 const next=noorTasbihNext(s.tasbih.counts[id]||0,33);
 s.tasbih.counts[id]=next.count;s.tasbih.total=(s.tasbih.total||0)+1;
 s.streak=noorStreakUpdate(s.streak,today,noorYesterdayKey('Asia/Tehran'));
 noorSave(s);
 try{if(navigator.vibrate)navigator.vibrate(next.done?[60,40,60]:18);}catch(e){}
 renderNoor();}
function noorTasbihReset(){const s=noorState();
 s.tasbih={date:noorTodayKey('Asia/Tehran'),counts:{},total:0};noorSave(s);renderNoor();}

// ---- prayer ----
function noorHtmlPrayer(s){
 const c=NOOR_CITIES[s.city];
 let h='<div class="knowhero noorhero"><h1>🕌 Prayer <em>times</em></h1>'
  +'<p>Choose your city by hand — no location is taken. '
  +'Times by AlAdhan; your local mosque may differ by a few minutes.</p>'
  +'<div class="knowbtns"><button class="knowbtn'+(s.city==='kabul'?' main':'')
  +'" onclick="noorCity(\'kabul\')">🏔️ Kabul</button>'
  +'<button class="knowbtn'+(s.city==='tehran'?' main':'')
  +'" onclick="noorCity(\'tehran\')">🌆 Tehran</button></div></div>';
 h+='<article class="knowcard" id="noorPrayerCard"><p>Loading '+esc(c.name)+' times… 🕌</p>'
  +'<p class="knowby">Method: '+esc(c.methodName)+'</p></article>';
 return h;}
function noorCity(city){const s=noorState();s.city=city;noorSave(s);
 noorPrayer=null;renderNoor();noorLoadPrayer();}
async function noorLoadPrayer(){
 const s=noorState();const c=NOOR_CITIES[s.city];
 const today=noorTodayKey(c.tz);
 const cacheKey='angi-noor-prayer-'+s.city+'-'+today;
 let data=null;
 try{const raw=localStorage.getItem(cacheKey);if(raw)data=JSON.parse(raw);}catch(e){}
 if(!data){
  try{
   const p=today.split('-');const dmy=p[2]+'-'+p[1]+'-'+p[0];
   const url='https://api.aladhan.com/v1/timingsByCity/'+dmy+'?city='
    +encodeURIComponent(c.name)+'&country='+encodeURIComponent(c.country)
    +'&method='+c.method+(c.school?'&school='+c.school:'');
   const r=await fetch(url);const d=await r.json();
   if(d&&d.code===200&&d.data&&d.data.timings){data=d.data;
    try{localStorage.setItem(cacheKey,JSON.stringify(data));}catch(e){}}
  }catch(e){}}
 noorPrayer=data;noorRenderPrayer();
 if(noorPrayerTimer)clearInterval(noorPrayerTimer);
 noorPrayerTimer=setInterval(()=>{if(noorTab==='prayer')noorRenderPrayer();},30000);}
function noorCityNowMin(tz){
 try{const parts=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',
   minute:'2-digit',hour12:false}).formatToParts(new Date());
  const hh=+parts.find(p=>p.type==='hour').value%24;
  const mm=+parts.find(p=>p.type==='minute').value;return hh*60+mm;}
 catch(e){const d=new Date();return d.getHours()*60+d.getMinutes();}}
function noorRenderPrayer(){
 const el=$('noorPrayerCard');if(!el)return;
 const s=noorState();const c=NOOR_CITIES[s.city];
 if(!noorPrayer){el.innerHTML='<p>Could not load prayer times. Check internet and reopen — '
  +'saved times for today stay on this phone after one load.</p>'
  +'<p class="knowby">Method: '+esc(c.methodName)+'</p>';return;}
 const t=noorPrayer.timings;const hijri=noorPrayer.date&&noorPrayer.date.hijri;
 const next=noorNextPrayer(t,noorCityNowMin(c.tz));
 const rows=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(k=>
  '<div class="noorprayrow'+(next&&next.name===k&&!next.tomorrow?' next':'')+'"><span>'
  +(k==='Sunrise'?'🌅 Sunrise':k)+'</span><b>'+esc(String(t[k]||'').slice(0,5))+'</b></div>').join('');
 el.innerHTML='<div class="knowkick">'+esc(c.name)+' · '
  +(hijri?esc(hijri.day+' '+hijri.month.en+' '+hijri.year+' AH'):'')+'</div>'
  +(next?'<h3>Next: '+esc(next.name)+' '+esc(next.time)
   +(next.tomorrow?' (tomorrow)':'')+' — in '
   +Math.floor(next.inMin/60)+'h '+(next.inMin%60)+'m</h3>':'')
  +rows+'<p class="knowby">Method: '+esc(c.methodName)
  +'. Local mosque may differ by a few minutes.</p>';}
