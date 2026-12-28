// 🌍 Angi Feed (v165; v168 biggest; v169 😂 Laugh + 🌸 simple words):
// from 21 publishers via api/feed.js — never only BBC. For You and every
// section round-robin BY PUBLISHER inside freshness bands, so no single
// voice floods the river. Headlines verbatim. Saved/read/gentle on phone.
const FEED_CATS_UI=[
 ['foryou','✨ For You'],['world','🌍 World'],['science','🔬 Science'],
 ['space','🚀 Space'],['tech','💻 Technology'],['health','❤️ Health'],
 ['culture','🎭 Culture'],['sport','⚽ Sport'],['laugh','😂 Laugh'],['saved','🔖 Saved']];
const FEED_CAT_LABEL={world:'🌍 World',science:'🔬 Science',space:'🚀 Space',
 tech:'💻 Technology',health:'❤️ Health',culture:'🎭 Culture',sport:'⚽ Sport',laugh:'😂 Laugh'};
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
function feedPublisher(it){return it.publisher||it.source||'';}
function feedMix(items){
 // Round-robin by publisher inside each 6-hour freshness band: newest
 // band first, and inside it every publisher takes turns — BBC, then
 // Al Jazeera, then Guardian… — so the river is truly mixed and no
 // publisher can flood the first screen.
 const sorted=[...items].sort((a,b)=>(b.at||0)-(a.at||0));
 const out=[],used=new Set();let bandStart=0;
 while(bandStart<sorted.length){
  const newest=sorted[bandStart].at||0;
  let bandEnd=bandStart;
  while(bandEnd<sorted.length&&newest-(sorted[bandEnd].at||0)<6*3600*1000)bandEnd++;
  if(bandEnd-bandStart<10)bandEnd=Math.min(sorted.length,bandStart+10);
  const band=sorted.slice(bandStart,bandEnd),byPub={},pubOrder=[];
  for(const it of band){const p=feedPublisher(it);
   if(!byPub[p]){byPub[p]=[];pubOrder.push(p);}byPub[p].push(it);}
  let added=true;
  while(added){added=false;
   for(const p of pubOrder){const it=byPub[p].shift();
    if(it&&!used.has(it.link)){used.add(it.link);out.push(it);added=true;}}}
  bandStart=bandEnd;}
 return out;}
function feedForYou(items){return feedMix(items);}

// 🌸 Simple words (v169): headlines stay true verbatim; under them a
// short line from the source's own words + hard-word chips with simple
// meanings. News is never rewritten — only shortened and explained.
const FEED_GLOSSARY={ceasefire:'stop fighting',inflation:'prices go up',recession:'money time is bad',
economy:'money and work of a country',summit:'big leaders meeting',treaty:'written promise between countries',
sanctions:'punishment by stopping trade',tariff:'tax on things from other countries',election:'people choose leaders',
candidate:'person who wants the job',parliament:'people who make laws',minister:'big government helper',
president:'leader of a country',protest:'people show they are angry',strike:'workers stop work',
crisis:'very hard time',climate:'weather of the earth over years',emissions:'dirty air going out',
vaccine:'medicine that stops sickness',virus:'tiny germ that makes you sick',outbreak:'sickness starts spreading',
hospital:'place where doctors help sick people',surgery:'doctor cuts to fix the body',disease:'sickness',
researchers:'people who study to find truth',scientists:'people who study nature',discovery:'new thing found',
telescope:'tool to see far stars',satellite:'machine flying around earth',orbit:'road around earth or sun',
asteroid:'big rock flying in space',galaxy:'huge family of stars',universe:'everything that exists',
artificial:'made by people, not natural',intelligence:'smart thinking',software:'programs in phone/computer',
device:'machine or tool',privacy:'your private things stay yours',security:'keeping safe',
breach:'someone broke in',data:'information',billion:'1,000 million',million:'1,000 thousand',
percent:'parts of 100',budget:'plan for money',debt:'money you must pay back',loan:'money borrowed',
interest:'extra money paid for a loan',market:'place of buying and selling',stocks:'small parts of companies',
investors:'people who put money to grow',unemployment:'people have no work',poverty:'being very poor',
drought:'long time with no rain',flood:'water covers the land',earthquake:'ground shakes hard',
wildfire:'big fire in nature',rescue:'save people from danger',victims:'people who were hurt',
refugees:'people who ran from danger at home',border:'line between countries',troops:'soldiers',
military:'army',weapon:'thing used to fight',missile:'flying bomb',attack:'try to hurt',
defense:'keeping safe from attack',negotiations:'talks to agree',agreement:'both sides say yes',
court:'place where judges decide',trial:'court looks at a case',guilty:'did the bad thing',
prison:'place where bad people are locked',champion:'number one winner',tournament:'many games to find winner',
final:'last game',score:'points in a game',injury:'body is hurt',coach:'teacher of players',
festival:'happy days with music and food',museum:'house of old and beautiful things',
ancient:'very very old',species:'kind of animal or plant',extinct:'gone forever, none left',
habitat:'home of an animal in nature',pollution:'dirty air, water or land',renewable:'comes again and again, like sun',
solar:'from the sun',nuclear:'power from tiny atoms',summit2:'big meeting'};
function feedHardWords(it){
 const t=' '+((it.title||'')+' '+(it.desc||'')).toLowerCase()+' ';
 return Object.keys(FEED_GLOSSARY).filter(w=>w!=='summit2'&&
  new RegExp('[^a-z]'+w+'[^a-z]').test(t)).slice(0,4);}
function feedSimpleLine(it){
 // First short sentence of the source's own summary — shortened, never invented.
 let d=String(it.desc||'').replace(/\s+/g,' ').trim();
 if(!d)return '';
 const m=d.match(/^[^.!?]{20,}[.!?]/);
 let line=m?m[0]:d;
 if(line.length>150)line=line.slice(0,147).replace(/\s+\S*$/,'')+'…';
 return line;}
const FEED_GOOD_WORDS=['wins','won','rescued','saved','miracle','breakthrough','discovery','new hope','celebrat','record','first time','free','released','reunited','survives','survived','happy','joy','love','kindness','helps','helped','donates','gift','beautiful','amazing','wonderful','champion','gold medal','cured','recovery','planted','protected','returns home','good news'];
function feedIsGoodNews(it){
 const t=(' '+(it.title||'')+' '+(it.desc||'')+' ').toLowerCase();
 return FEED_GOOD_WORDS.some(w=>t.includes(w))&&feedIsGentleSafe(it);}
// 😂 Laugh cards mixed into For You: one after every 8 news cards.
function feedLaughMix(newsCount,laughCount){
 const spots=[];let li=0;
 for(let i=8;i<newsCount&&li<laughCount;i+=8)spots.push({after:i,laugh:li++});
 return spots;}

function feedExplainPrompt(it){
 return 'Explain this news in VERY simple words, like to a kind friend. Short sentences. Easy words only.\n\nHeadline: "'+it.title+'"\nSource: '+it.source+
  (it.desc?'\nThe source says: '+it.desc:'')+'\nLink: '+it.link+
  '\n\nAnswer in exactly this shape:\n🌍 What happened\n(2-3 short simple sentences)\n💡 Why it matters\n(1-2 short simple sentences)\n📖 Hard words\n(each hard word = simple meaning; if none, say: no hard words)\n'+
  'Use only the headline and words above — do not invent facts. '+
  'If something is not in them, say honestly: the source does not say yet.';}

// 𝕏 Black theme (v172: cards so big, make like X, completely
// black, try it — if not fit go back): compact timeline is the new
// default; 🌻 Classic keeps the v171 hero newspaper, one tap back,
// remembered on this phone.
function feedHandle(name){
 return '@'+String(name||'news').toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,20);}
function feedShortTime(at,now){
 if(!at)return '';
 const s=Math.max(0,Math.floor(((now||Date.now())-at)/1000));
 if(s<60)return 'now';
 const m=Math.floor(s/60);if(m<60)return m+'m';
 const h=Math.floor(m/60);if(h<24)return h+'h';
 const d=Math.floor(h/24);if(d<7)return d+'d';
 return new Date(at).toLocaleDateString(undefined,{month:'short',day:'numeric'});}
const FEED_AVATAR_COLORS=['#1c1c1c','#222222','#191919','#242424','#1e1e1e','#202020']; // v175 quiet greys, gold letter
function feedAvatarColor(name){
 let h=0;const t=String(name||'');
 for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))>>>0;
 return FEED_AVATAR_COLORS[h%FEED_AVATAR_COLORS.length];}
function feedAvatarLetter(name){
 const m=String(name||'🌻').trim().match(/[A-Za-z0-9]/);
 return m?m[0].toUpperCase():'🌻';}

let feedCat='foryou',feedData=null,feedQuery='',feedLoading=false,feedError='',feedSavedAt=0,feedPub='',feedGood=false,feedLaughShown=12;
function feedSaved(){try{return JSON.parse(localStorage.getItem('angi-feed-saved')||'[]');}catch(e){return[];}}
function feedReadSet(){try{return JSON.parse(localStorage.getItem('angi-feed-read')||'[]');}catch(e){return[];}}
function feedGentleOn(){try{return localStorage.getItem('angi-feed-gentle')==='1';}catch(e){return false;}}
function feedToggleGentle(){try{localStorage.setItem('angi-feed-gentle',feedGentleOn()?'0':'1');}catch(e){}
 toast(feedGentleOn()?'🌸 Gentle feed ON — hard news hidden':'🌍 Gentle feed OFF — everything shown');
 renderFeed();}

// 🌸 Simple words mode: ON by default (very simple words we can
// catch), remembered on this phone. 🌟 Good news filter, her choice.
function feedSimpleOn(){try{return localStorage.getItem('angi-feed-simple')!=='0';}catch(e){return true;}}
function feedToggleSimple(){try{localStorage.setItem('angi-feed-simple',feedSimpleOn()?'0':'1');}catch(e){}
 toast(feedSimpleOn()?'🌸 Simple words ON — easy lines + hard words explained':'Simple words OFF');
 renderFeed();}

function feedTheme(){try{return localStorage.getItem('angi-feed-theme')==='classic'?'classic':'x';}catch(e){return 'x';}}
function feedToggleTheme(){
 const next=feedTheme()==='x'?'classic':'x';
 try{localStorage.setItem('angi-feed-theme',next);}catch(e){}
 toast(next==='x'?'𝕏 Black — small posts, pure black':'🌻 Classic — big beautiful cards again');
 renderFeed();
 const el=$('feedPage');if(el)el.scrollTop=0;}
function feedToggleGood(){feedGood=!feedGood;
 toast(feedGood?'🌟 Good news only — happy stories':'🌍 All news again');renderFeed();
 const el=$('feedPage');if(el)el.scrollTop=0;}
function feedWordTap(w){toast('📖 '+w+' = '+(FEED_GLOSSARY[w]||''));}
// 😂 Laugh reactions + copy/share stay on this phone.
function feedLaughReacts(){try{return JSON.parse(localStorage.getItem('angi-feed-laugh')||'{}');}catch(e){return{};}}
function feedLaughReact(id){const r=feedLaughReacts();r[id]=(r[id]||0)+1;
 try{localStorage.setItem('angi-feed-laugh',JSON.stringify(r));}catch(e){}renderFeedGrid();}
function feedLaughItems(){const L=(feedData&&feedData.laugh)||{};
 return [...(L.jokes||[]),...(L.comics||[]),...(L.joy||[])];}
function feedLaughById(id){return feedLaughItems().find(x=>(x.id||x.link)===id);}
async function feedLaughShare(id){const it=feedLaughById(id);if(!it)return;
 const text=(it.setup?it.setup+' ':'')+(it.text||it.title||'')+' 😂 — via Angi Feed ('+it.source+')';
 try{if(navigator.share){await navigator.share({text,url:it.link});return;}}catch(e){if(e&&e.name==='AbortError')return;}
 try{await navigator.clipboard.writeText(text+' '+it.link);toast('😂 Joke copied — paste it anywhere');}
 catch(e){toast(text);}}
function feedReveal(id){const el=document.getElementById('punch-'+id);
 if(el){el.hidden=false;const b=document.getElementById('punchbtn-'+id);if(b)b.hidden=true;}}
async function feedNewJokes(){ // v173 public: no chat code
 toast('😂 Finding new jokes…');
 try{const r=await fetch('/api/feed',{method:'POST',cache:'no-store',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action:'laugh',force:true})});
  const d=await r.json().catch(()=>null);
  if(!r.ok||!d||!d.laugh)throw new Error('no');
  if(!feedData)feedData={items:[],laugh:d.laugh};
  else feedData.laugh=d.laugh;
  feedLaughShown=12;renderFeed();toast('😂 New jokes are here!');
 }catch(e){toast('😂 New jokes could not come. Try again in a little while.');}}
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
 feedMarkRead(it.link);
 // v173 outside chat: reading is free, no code. ✨ Explain uses the
 // shared AI, which still needs the chat code once — say it plainly
 // with a road, never silent, news reading never blocked.
 if(typeof savedCode==='function'&&!savedCode()){
  openAI();
  const eb=aiBubble('err','🌻 Reading Angi Feed is free — no code needed. ✨ Explain needs Our chat code once, so the AI knows it is you. The 🌸 simple-words line under the story already helps.');
  const b=document.createElement('button');b.className='aicopy';
  b.textContent='💬 Open Our chat';
  b.onclick=()=>{closeAI();closeFeed();setTimeout(()=>{const s=$('chatSec');if(s)s.scrollIntoView({behavior:'smooth'});toggleChat();},380);};
  eb.appendChild(b);const box=$('aiMsgs');if(box)box.scrollTop=box.scrollHeight;
  return;}
 // v168 fix: feed stays open behind AI (AI layer now sits above panels),
 // and the story itself is the context — no 🔭 sources search on a
 // headline prompt (that searched nonsense words and felt broken).
 openAI();
 sendAI(feedExplainPrompt(it),'✨ Explain: '+it.title.slice(0,80),{sources:false});}


// v176 own platform: Telegram reactions (small set, local only),
// Substack/Apple-News reader sheet inside the app, share sheet with
// Send to Angi in Our chat through the real authenticated chat road.
const FEED_REACTIONS=['❤️','😂','😮'];
function feedReacts(){try{return JSON.parse(localStorage.getItem('angi-feed-reacts')||'{}');}catch(e){return{};}}
function feedReact(link,emoji){const r=feedReacts();
 r[link]=(r[link]===emoji?'':emoji);if(!r[link])delete r[link];
 try{localStorage.setItem('angi-feed-reacts',JSON.stringify(r));}catch(e){}
 renderFeedGrid();const rd=$('feedReader');if(rd&&!rd.hidden)feedRenderReader();}
function feedReactHtml(it){const cur=feedReacts()[it.link]||'';
 return '<span class="feedreacts">'+FEED_REACTIONS.map(e=>
  '<button class="'+(cur===e?'on':'')+'" onclick="feedReact(\''+it.link.replace(/'/g,"\\'")+'\',\''+e+'\')" aria-label="React '+e+'" aria-pressed="'+(cur===e)+'">'+e+'</button>').join('')+'</span>';}
function feedShareCard(it){
 return {t:'feed',title:String(it.title||'').slice(0,220),source:String(it.source||''),
  link:String(it.link||''),simple:feedSimpleLine(it).slice(0,220),
  cat:FEED_CAT_LABEL[it.cat]||it.cat||'',img:it.img?feedImgCard(it.img):''};}
function feedShareText(it){const c=feedShareCard(it);
 return '🌻 Angi Feed\n'+c.title+'\n'+(c.simple?'🌸 '+c.simple+'\n':'')+'— '+c.source+'\n'+c.link;}
let feedSheetItem=null,feedReaderItem=null;
function feedSheet(html){let s=$('feedSheet');
 if(!s){s=document.createElement('div');s.id='feedSheet';
  s.innerHTML='<div class="feedsheetback" onclick="feedCloseSheet()"></div><div class="feedsheetcard" role="dialog" aria-modal="true"></div>';
  $('feedPage').appendChild(s);}
 s.querySelector('.feedsheetcard').innerHTML=html;s.hidden=false;
 requestAnimationFrame(()=>s.classList.add('open'));}
function feedCloseSheet(){const s=$('feedSheet');if(!s)return;
 s.classList.remove('open');setTimeout(()=>{s.hidden=true;},220);}
function feedShare(i){const it=feedVisible()[i];if(!it)return;feedSheetItem=it;
 const who=(typeof savedWho==='function'&&savedWho())||'';
 const other=who==='Angi'?'Zain':'Angi';
 feedSheet('<div class="feedsheetgrab"></div><h3>Share this story</h3>'
  +'<p class="feedsheettitle">'+esc(it.title)+'</p>'
  +'<button class="feedsheetbtn main" onclick="feedSendToAngi()">💬 Send to '+other+' in Our chat</button>'
  +'<button class="feedsheetbtn" onclick="feedPostToWorld()">💞 Post to Our World</button>'
  +'<button class="feedsheetbtn" onclick="feedCopyLink()">📋 Copy link</button>'
  +'<button class="feedsheetbtn" onclick="feedPhoneShare()">↗ Phone share…</button>'
  +'<button class="feedsheetbtn quiet" onclick="feedCloseSheet()">Cancel</button>');}
async function feedPostToWorld(){const it=feedSheetItem;if(!it)return;
 feedCloseSheet();
 if(typeof socialPostFeed==='function')await socialPostFeed(it);
 else toast('💞 Our World is still loading — try again in a breath.');}
async function feedCopyLink(){const it=feedSheetItem;if(!it)return;
 try{await navigator.clipboard.writeText(feedShareText(it));toast('📋 Copied — paste it anywhere');}
 catch(e){toast(it.link);}feedCloseSheet();}
async function feedPhoneShare(){const it=feedSheetItem;if(!it)return;feedCloseSheet();
 try{if(navigator.share){await navigator.share({title:it.title,text:feedShareText(it),url:it.link});return;}}
 catch(e){if(e&&e.name==='AbortError')return;}
 try{await navigator.clipboard.writeText(feedShareText(it));toast('↗ Story copied — paste it anywhere');}
 catch(e){toast(feedShareText(it));}}
async function feedSendToAngi(){const it=feedSheetItem;if(!it)return;
 const who=(typeof savedWho==='function'&&savedWho())||(typeof chatWho!=='undefined'?chatWho:'');
 const code=(typeof savedCode==='function'&&savedCode())||'';
 if(!who||!code){feedCloseSheet();
  toast('💬 Open Our chat once with your code — then sharing to Angi works from Feed.');
  closeFeed();setTimeout(()=>{const s=$('chatSec');if(s)s.scrollIntoView({behavior:'smooth'});toggleChat();},380);
  return;}
 const other=who==='Angi'?'Zain':'Angi';
 feedSheet('<div class="feedsheetgrab"></div><h3>Sending to '+other+'…</h3><p class="feedsheettitle">'+esc(it.title)+'</p>');
 try{
  const payload=Object.assign(feedShareCard(it),{cid:AngiCore.newCid()});
  const d=await chatFetch('POST',{sender:who,body:JSON.stringify(payload)},null,14000);
  if(!d||!d.message)throw new Error('no message came back');
  feedCloseSheet();toast('💬 Sent to '+other+' in Our chat 🌻');
  if(!$('chatMain').hidden&&typeof addMsg==='function')addMsg(d.message);
 }catch(e){
  feedSheet('<div class="feedsheetgrab"></div><h3>Not sent</h3>'
   +'<p class="feedsheettitle">The story did not reach Our chat ('+esc(String(e&&e.message||e))+'). Nothing was faked.</p>'
   +'<button class="feedsheetbtn main" onclick="feedSendToAngi()">Try again</button>'
   +'<button class="feedsheetbtn" onclick="feedCopyLink()">📋 Copy link instead</button>'
   +'<button class="feedsheetbtn quiet" onclick="feedCloseSheet()">Cancel</button>');}}
function feedReader(i){const it=feedVisible()[i];if(!it)return;
 feedReaderItem=it;feedMarkRead(it.link);feedRenderReader();}
function feedRenderReader(){const it=feedReaderItem;if(!it)return;
 let r=$('feedReader');
 if(!r){r=document.createElement('div');r.id='feedReader';$('feedPage').appendChild(r);}
 const i=feedVisible().indexOf(it),simple=feedSimpleOn(),words=feedHardWords(it);
 r.innerHTML='<div class="feedreaderbar"><button onclick="feedCloseReader()" aria-label="Back to feed">←</button>'
  +'<span>'+esc(it.source)+'</span>'
  +'<button onclick="feedShare('+i+')" aria-label="Share story">↗</button></div>'
  +'<div class="feedreaderbody">'
  +(it.img?'<img class="feedreaderimg" src="'+esc(it.img)+'" alt="" onerror="this.remove()">':'')
  +'<p class="feedreadermeta">'+esc(FEED_CAT_LABEL[it.cat]||it.cat||'')+' · '+esc(it.source)
  +(it.at?' · '+esc(feedTimeAgo(it.at))+' · published '+esc(feedClock(it.at)):'')+'</p>'
  +'<h1'+(it.rtl?' dir="rtl" lang="fa"':'')+'>'+esc(it.title)+'</h1>'
  +(simple&&feedSimpleLine(it)&&!it.rtl?'<p class="xsimple">'+esc(feedSimpleLine(it))+'</p>':'')
  +(it.desc?'<p class="feedreaderdesc"'+(it.rtl?' dir="rtl" lang="fa"':'')+'>'+esc(it.desc)+'</p>':'')
  +(words.length?'<div class="feedwords">'+words.map(w=>'<button class="feedword" onclick="feedWordTap(\''+w+'\')">'+esc(w)+' = '+esc(FEED_GLOSSARY[w])+'</button>').join('')+'</div>':'')
  +'<div class="feedreaderactions">'+feedReactHtml(it)
  +'<button onclick="feedExplain('+i+')">✨ Explain simple</button>'
  +'<button onclick="feedToggleSave(\''+it.link.replace(/'/g,"\\'")+'\')">'+(feedSaved().includes(it.link)?'🔖 Saved':'🔖 Save')+'</button>'
  +'<button onclick="feedShare('+i+')">↗ Share</button></div>'
  +'<button class="feedreaderread" onclick="feedOpenItem('+i+')">Read full story at '+esc(it.source)+' ↗</button>'
  +'<p class="feedreadernote">Headline and words are from '+esc(it.source)+' itself. Angi Feed never rewrites the news.</p>'
  +'</div>';
 r.hidden=false;r.scrollTop=0;requestAnimationFrame(()=>r.classList.add('open'));}
function feedCloseReader(){const r=$('feedReader');if(!r)return;
 r.classList.remove('open');setTimeout(()=>{r.hidden=true;},240);renderFeedGrid();}
// Reading progress + pull-to-refresh feel (Instagram/Substack calm).
function feedWireScroll(){const p=$('feedPage');if(!p||p.dataset.wired)return;p.dataset.wired='1';
 let bar=$('feedProgress');
 if(!bar){bar=document.createElement('div');bar.id='feedProgress';bar.innerHTML='<i></i>';p.appendChild(bar);}
 let pull=$('feedPull');
 if(!pull){pull=document.createElement('div');pull.id='feedPull';pull.textContent='🌻 Pull to refresh';p.appendChild(pull);}
 p.addEventListener('scroll',()=>{const max=p.scrollHeight-p.clientHeight;
  bar.firstChild.style.width=(max>0?Math.min(100,p.scrollTop/max*100):0)+'%';},{passive:true});
 let startY=0,pulling=false;
 p.addEventListener('touchstart',e=>{if(p.scrollTop<=0){startY=e.touches[0].clientY;pulling=true;}},{passive:true});
 p.addEventListener('touchmove',e=>{if(!pulling)return;
  const dy=e.touches[0].clientY-startY;
  if(dy>10&&p.scrollTop<=0){pull.classList.add('show');
   pull.textContent=dy>72?'🌻 Let go — fresh stories':'🌻 Pull to refresh';}},{passive:true});
 p.addEventListener('touchend',e=>{if(!pulling)return;pulling=false;
  const dy=(e.changedTouches[0].clientY-startY);pull.classList.remove('show');
  if(dy>72&&p.scrollTop<=0)feedRefresh();},{passive:true});}

async function feedFetch(force){
 if(feedLoading)return;feedLoading=true;feedError='';renderFeed();
 const ctl=('AbortController' in window)?new AbortController():null;
 const to=ctl?setTimeout(()=>ctl.abort(),25000):null;
 try{const r=await fetch('/api/feed',{method:'POST',cache:'no-store',
   signal:ctl?ctl.signal:undefined,
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action:'feed',force:!!force})});
  let d=null;try{d=await r.json();}catch(e){}
  if(!r.ok)throw new Error((d&&d.message)||'The feed could not be reached. Try refresh.');
  if(!d||!Array.isArray(d.items)||!d.items.length)
   throw new Error('No stories arrived. Try refresh in a little while.');
  feedData=d;feedSavedAt=Date.now();
  try{localStorage.setItem('angi-feed-cache',
   JSON.stringify({at:feedSavedAt,items:d.items.slice(0,120),laugh:d.laugh||null}));}catch(e){}
 }catch(e){feedError=String(e&&e.message||e);
  if(!feedData){try{const c=JSON.parse(localStorage.getItem('angi-feed-cache')||'null');
   if(c&&Array.isArray(c.items)&&c.items.length){
    feedData={items:c.items,sources:[],laugh:c.laugh||null,fetchedAt:c.at};feedSavedAt=c.at;}}catch(_){}}
 }finally{if(to)clearTimeout(to);feedLoading=false;renderFeed();}}
function feedRefresh(){feedFetch(true);}

function openFeed(){const p=$('feedPage');if(!p)return;p.hidden=false;angiPanelOpen('feedPage');feedWireScroll();
 requestAnimationFrame(()=>p.classList.add('open'));
 renderFeed();
 if(!feedData)feedFetch(false);
 else if(Date.now()-feedSavedAt>30*60*1000)feedFetch(false);}
function closeFeed(){const p=$('feedPage');if(!p)return;angiPanelClose('feedPage',()=>{
 p.classList.remove('open');setTimeout(()=>{p.hidden=true;angiPanelsChanged();},320);});}
function feedSetCat(c){feedCat=c;feedPub='';renderFeed();
 const p=$('feedPage');if(p)p.scrollTop=0;}
function feedSearch(v){feedQuery=String(v||'').toLowerCase();renderFeedGrid();}
function feedSetPub(p){feedPub=(feedPub===p?'':p);renderFeed();
 const el=$('feedPage');if(el)el.scrollTop=0;}

function feedVisible(){
 if(!feedData||!feedData.items)return[];
 let items=feedData.items;
 if(feedCat==='saved'){const s=feedSaved();items=items.filter(it=>s.includes(it.link));}
 else if(feedCat==='foryou')items=feedForYou(items);
 else items=feedMix(items.filter(it=>it.cat===feedCat));
 if(feedPub)items=items.filter(it=>feedPublisher(it)===feedPub);
 if(feedGentleOn()&&feedCat!=='saved')items=items.filter(feedIsGentleSafe);
 if(feedGood&&feedCat!=='saved')items=items.filter(feedIsGoodNews);
 if(feedQuery)items=items.filter(it=>
  (it.title+' '+(it.desc||'')+' '+it.source).toLowerCase().includes(feedQuery));
 return items;}

function renderFeed(){
 document.querySelectorAll('#feedTabs button').forEach(b=>
  b.classList.toggle('on',b.dataset.cat===feedCat));
 const g=$('feedGentleBtn');
 if(g){const on=feedGentleOn();g.textContent=on?'🌸 Gentle feed ON':'🌸 Gentle feed';
  g.classList.toggle('on',on);g.setAttribute('aria-pressed',on?'true':'false');}
 const sb=$('feedSimpleBtn');
 if(sb){const on=feedSimpleOn();sb.textContent=on?'🌸 Simple words ON':'🌸 Simple words';
  sb.classList.toggle('on',on);sb.setAttribute('aria-pressed',on?'true':'false');}
 const gb=$('feedGoodBtn');
 if(gb){gb.textContent=feedGood?'🌟 Good news ON':'🌟 Good news';
  gb.classList.toggle('on',feedGood);gb.setAttribute('aria-pressed',feedGood?'true':'false');}
 const page=$('feedPage');if(page){page.classList.toggle('simple',feedSimpleOn());
  page.classList.toggle('xtheme',feedTheme()==='x');}
 const tb=$('feedThemeBtn');
 if(tb){const x=feedTheme()==='x';
  tb.textContent=x?'🌻 Classic':'𝕏 Black';
  tb.title=x?'Go back to big beautiful cards':'Small black posts like X';
  tb.setAttribute('aria-pressed',x?'true':'false');}
 const st=$('feedStatus');
 if(st){let msg='';
  if(feedLoading)msg='Loading the world… 🌍';
  else if(feedError&&feedData)msg='⚠️ '+feedError+' Showing saved feed from '+
   new Date(feedSavedAt).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})+'.';
  else if(feedData){const live=feedData.publishersLive||
    new Set(feedData.items.map(feedPublisher)).size;
   msg=feedCat==='laugh'?feedLaughItems().length+' jokes, comics & happy pictures · family-safe · fetched '+feedClock(feedData.fetchedAt||feedSavedAt):feedData.items.length+' stories · '+live+' publishers live · fetched '+
    feedClock(feedData.fetchedAt||feedSavedAt)+' · '+feedTimeAgo(feedSavedAt);}
  st.textContent=msg;}
 renderFeedPubs();
 renderFeedGrid();}
function renderFeedPubs(){
 const el=$('feedPubs');if(!el)return;
 if(feedCat==='laugh'){el.innerHTML='';return;}
 if(!feedData||!feedData.items){el.innerHTML='';return;}
 const counts={};
 for(const it of feedData.items){const p=feedPublisher(it);counts[p]=(counts[p]||0)+1;}
 const pubs=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]);
 el.innerHTML='<button class="feedpub'+(feedPub===''?' on':'')+'" onclick="feedSetPub(\'\')">All publishers</button>'+
  pubs.map(p=>'<button class="feedpub'+(feedPub===p?' on':'')+'" onclick="feedSetPub(\''+
   p.replace(/'/g,"\\'")+'\')">'+esc(p)+' <small>'+counts[p]+'</small></button>').join('');}

function feedLaughCard(it){
 const id=it.id||it.link,reacts=feedLaughReacts(),n=reacts[id]||0;
 const btns='<div class="knowbtns"><button class="knowbtn main laughreact" onclick="feedLaughReact(\''+id.replace(/'/g,"\\'")+'\')">😂 Ha ha'+(n?' · '+n:'')+'</button>'
  +'<button class="knowbtn" onclick="feedLaughShare(\''+id.replace(/'/g,"\\'")+'\')">📋 Copy / share</button>'
  +(it.link?'<button class="knowbtn" onclick="window.open(\''+it.link.replace(/'/g,"\\'")+'\',\'_blank\',\'noopener\')">From '+esc(it.source)+' →</button>':'')+'</div>';
 if(it.kind==='comic'||it.kind==='joy'){
  return '<article class="feedcard laughcard">'
  +'<button class="feedimg laughimg" onclick="window.open(\''+it.link.replace(/'/g,"\\'")+'\',\'_blank\',\'noopener\')" aria-label="Open comic"><img loading="lazy" decoding="async" src="'+esc(it.img)+'" alt="'+esc(it.title)+'" onerror="this.parentNode.remove()"></button>'
  +'<div class="feedpad"><div class="feedmeta"><span class="feedcat">'+(it.kind==='comic'?'😂 Comic':'🌟 Happy picture')+'</span><span class="feedsrc">'+esc(it.source)+'</span></div>'
  +'<h3>'+esc(it.title)+'</h3>'
  +(it.text?'<p class="laughcaption">“'+esc(it.text)+'”</p>':'')
  +btns+'</div></article>';}
 const punch=it.setup?
  '<p class="laughsetup">'+esc(it.setup)+'</p>'
  +'<button class="knowbtn main" id="punchbtn-'+esc(id)+'" onclick="feedReveal(\''+id.replace(/'/g,"\\'")+'\')">😂 Show the funny part</button>'
  +'<p class="laughpunch" id="punch-'+esc(id)+'" hidden>'+esc(it.text)+'</p>'
  :'<p class="laughjoke">'+esc(it.text)+'</p>';
 return '<article class="feedcard laughcard jokecard"><div class="feedpad">'
  +'<div class="feedmeta"><span class="feedcat">😂 Joke</span><span class="feedsrc">'+esc(it.source)+'</span><span>family-safe</span></div>'
  +punch+btns+'</div></article>';}
function renderFeedLaugh(el){
 const all=feedLaughItems();
 if(!all.length){el.innerHTML='<article class="knowcard"><p>😂 No jokes arrived yet. Tap 🔄 New jokes.</p>'
  +'<div class="knowbtns"><button class="knowbtn main" onclick="feedNewJokes()">🔄 New jokes</button></div></article>';return;}
 const jokes=all.filter(x=>x.kind==='joke'),comics=all.filter(x=>x.kind==='comic'),
  joy=all.filter(x=>x.kind==='joy');
 // Interleave joke, joke, comic, joke, joy… so the river stays fresh.
 const river=[];let ji=0,ci=0,yi=0;
 while(ji<jokes.length||ci<comics.length||yi<joy.length){
  if(ji<jokes.length)river.push(jokes[ji++]);
  if(ji<jokes.length)river.push(jokes[ji++]);
  if(ci<comics.length)river.push(comics[ci++]);
  if(yi<joy.length)river.push(joy[yi++]);}
 const shown=river.slice(0,feedLaughShown);
 el.innerHTML='<article class="feedhero laughhero"><div class="feedheroshade"></div><div class="feedheropad">'
  +'<div class="feedmeta"><span class="feedcat">😂 Laugh</span><span>family-safe · no dirty jokes</span></div>'
  +'<h2>Time to smile ha ha 😂</h2><p>Jokes, comics and happy pictures — in simple words, for everyone.</p>'
  +'<div class="knowbtns"><button class="knowbtn main" onclick="feedNewJokes()">🔄 New jokes</button></div>'
  +'</div></article>'
  +shown.map(feedLaughCard).join('')
  +(river.length>feedLaughShown?'<article class="knowcard"><div class="knowbtns"><button class="knowbtn main" onclick="feedLaughShown+=12;renderFeedGrid()">😂 More laughs ('+(river.length-feedLaughShown)+' more)</button></div></article>':'');
}

function feedXHead(name,sub,at,emoji){
 return '<span class="xavatar" style="background:'+feedAvatarColor(name)+'">'
  +(emoji||esc(feedAvatarLetter(name)))+'</span>'
  +'<div class="xmain"><div class="xheadrow"><span class="xname">'+esc(name)+'</span>'
  +'<span class="xhandle">'+esc(feedHandle(name))+(sub?' · '+esc(sub):'')
  +(at?' · '+esc(feedShortTime(at)):'')+'</span></div>';}
function feedXLaughCard(it){
 const id=it.id||it.link,reacts=feedLaughReacts(),n=reacts[id]||0;
 const eid=id.replace(/'/g,"\\'");
 let body='';
 if(it.kind==='comic'||it.kind==='joy'){
  body='<p class="xtext"><b>'+esc(it.title)+'</b></p>'
   +(it.text?'<p class="xtext xdim">“'+esc(it.text)+'”</p>':'')
   +(it.img?'<button class="ximg laughximg" onclick="window.open(\''+it.link.replace(/'/g,"\\'")+'\',\'_blank\',\'noopener\')" aria-label="Open comic"><img loading="lazy" decoding="async" src="'+esc(it.img)+'" alt="'+esc(it.title)+'" onerror="this.parentNode.remove()"></button>':'');
 }else if(it.setup){
  body='<p class="xtext">'+esc(it.setup)+'</p>'
   +'<button class="xpunchbtn" id="punchbtn-'+esc(id)+'" onclick="feedReveal(\''+eid+'\')">😂 Show the funny part</button>'
   +'<p class="xtext xpunch" id="punch-'+esc(id)+'" hidden>'+esc(it.text)+'</p>';
 }else body='<p class="xtext">'+esc(it.text)+'</p>';
 return '<article class="xpost">'
  +feedXHead(it.source,it.kind==='comic'?'Comic':it.kind==='joy'?'Happy picture':'Joke',0,'😂')
  +'<div class="xbody">'+body
  +'<div class="xactions">'
  +'<button onclick="feedLaughReact(\''+eid+'\')" aria-label="Ha ha">😂'+(n?' '+n:'')+'</button>'
  +'<button onclick="feedLaughShare(\''+eid+'\')" aria-label="Share joke">↗</button>'
  +(it.link?'<button onclick="window.open(\''+it.link.replace(/'/g,"\\'")+'\',\'_blank\',\'noopener\')" aria-label="Open source">↗ '+esc(it.source)+'</button>':'')
  +'</div></div></div></article>';}
function renderFeedLaughX(el){
 const all=feedLaughItems();
 if(!all.length){el.innerHTML='<article class="xpost"><div class="xbody"><p class="xtext">😂 No jokes arrived yet.</p>'
  +'<div class="xactions"><button onclick="feedNewJokes()">🔄 New jokes</button></div></div></article>';return;}
 const jokes=all.filter(x=>x.kind==='joke'),comics=all.filter(x=>x.kind==='comic'),
  joy=all.filter(x=>x.kind==='joy');
 const river=[];let ji=0,ci=0,yi=0;
 while(ji<jokes.length||ci<comics.length||yi<joy.length){
  if(ji<jokes.length)river.push(jokes[ji++]);
  if(ji<jokes.length)river.push(jokes[ji++]);
  if(ci<comics.length)river.push(comics[ci++]);
  if(yi<joy.length)river.push(joy[yi++]);}
 const shown=river.slice(0,feedLaughShown);
 el.innerHTML='<div class="xbar"><span>😂 Laugh · family-safe</span>'
  +'<button onclick="feedNewJokes()">🔄 New jokes</button></div>'
  +shown.map(feedXLaughCard).join('')
  +(river.length>feedLaughShown?'<div class="xmore"><button onclick="feedLaughShown+=12;renderFeedGrid()">😂 More laughs ('+(river.length-feedLaughShown)+' more)</button></div>':'');
}
function renderFeedGridX(el,items,saved,read){
 const simple=feedSimpleOn();
 const simpleHtml=(it)=>{if(!simple||it.rtl)return '';
  const line=feedSimpleLine(it),words=feedHardWords(it);
  return (line?'<p class="xsimple">'+esc(line)+'</p>':'')
   +(words.length?'<div class="feedwords">'+words.map(w=>
     '<button class="feedword" onclick="feedWordTap(\''+w+'\')">'+esc(w)+' = '+esc(FEED_GLOSSARY[w])+'</button>').join('')+'</div>':'');};
 const posts=items.slice(0,120).map((it,i)=>{
  const isRead=read.includes(it.link),fresh=feedFreshLabel(it.at);
  return '<article class="xpost'+(isRead?' read':'')+'">'
  +feedXHead(feedPublisher(it)||it.source,(FEED_CAT_LABEL[it.cat]||it.cat||'').replace(/^\S+\s/,''),it.at)
  +'<div class="xbody">'
  +'<p class="xtitle"'+(it.rtl?' dir="rtl" lang="fa"':'')+'><button class="feedtitle" onclick="feedReader('+i+')">'+esc(it.title)+'</button></p>'
  +(it.desc?'<p class="xtext xclamp"'+(it.rtl?' dir="rtl" lang="fa"':'')+'>'+esc(it.desc)+'</p>':'')
  +simpleHtml(it)
  +(fresh?'<p class="xfresh">'+esc(fresh)+' · published '+esc(feedClock(it.at))+'</p>':'')
  +(it.img?'<button class="ximg" onclick="feedReader('+i+')" aria-label="Open story"><img loading="lazy" decoding="async" src="'+esc(feedImgCard(it.img))+'" alt="" onerror="this.parentNode.remove()"></button>':'')
  +'<div class="xactions">'
  +feedReactHtml(it)
  +'<button onclick="feedExplain('+i+')" aria-label="Explain in simple words">💬</button>'
  +'<button onclick="feedExplain('+i+')" aria-label="Explain in simple words">✨ Explain</button>'
  +'<button class="'+(saved.includes(it.link)?'on':'')+'" onclick="feedToggleSave(\''+it.link.replace(/'/g,"\\'")+'\')" aria-label="Save story">🔖'+(saved.includes(it.link)?' Saved':'')+'</button>'
  +'<button onclick="feedShare('+i+')" aria-label="Share story">↗</button>'
  +(isRead?'<span class="xread">✓ read</span>':'')
  +'<button class="xreadlink" onclick="feedOpenItem('+i+')" aria-label="Read at source">Read ↗</button>'
  +'</div></div></div></article>';});
 if(feedCat==='foryou'&&!feedQuery){
  const laughs=feedLaughItems();
  const spots=feedLaughMix(posts.length,laughs.length);
  for(let k=spots.length-1;k>=0;k--)
   posts.splice(spots[k].after,0,feedXLaughCard(laughs[spots[k].laugh]));}
 el.innerHTML=posts.join('');}


function renderFeedGrid(){
 const el=$('feedGrid');if(!el)return;
 if(!feedData){
  el.innerHTML=feedLoading?
   '<div class="feedskel hero" aria-label="Loading the world"></div>'+
   '<div class="feedskel"></div><div class="feedskel"></div><div class="feedskel"></div>':
   '<article class="knowcard"><p>'+esc(feedError||'Tap 🔄 to load Angi Feed.')+'</p></article>';
  return;}
 if(feedCat==='laugh'){if(feedTheme()==='x')renderFeedLaughX(el);else renderFeedLaugh(el);return;}
 const items=feedVisible(),saved=feedSaved(),read=feedReadSet();
 if(!items.length){
  el.innerHTML='<article class="knowcard"><p>'+(feedCat==='saved'?
   'No saved stories yet. Tap 🔖 on any story to keep it here.':
   feedGentleOn()?'🌸 Nothing gentle here right now. Try another section, or turn Gentle feed off.':
   'No stories here right now. Tap 🔄 refresh.')+'</p></article>';return;}
 if(feedTheme()==='x'){renderFeedGridX(el,items,saved,read);return;}
 const heroIdx=items.findIndex(it=>it.img);
 const hero=heroIdx>=0?items[heroIdx]:null;
 const rest=items.filter((_,i)=>i!==heroIdx).slice(0,119);
 const simple=feedSimpleOn();
 const simpleHtml=(it)=>{if(!simple||it.rtl)return '';
  const line=feedSimpleLine(it),words=feedHardWords(it);
  return (line?'<p class="feedsimple"><span>Simple words</span><br>'+esc(line)+'</p>':'')
   +(words.length?'<div class="feedwords">'+words.map(w=>
     '<button class="feedword" onclick="feedWordTap(\''+w+'\')">'+esc(w)+' = '+esc(FEED_GLOSSARY[w])+'</button>').join('')+'</div>':'');};
 const meta=(it)=>'<span class="feedcat">'+esc(FEED_CAT_LABEL[it.cat]||it.cat)+'</span>'
  +(feedFreshLabel(it.at)?'<span class="feedfresh">'+esc(feedFreshLabel(it.at))+'</span>':'')
  +'<span class="feedsrc">'+esc(it.source)+'</span><span>'+(it.at?'published '+esc(feedClock(it.at))+' · '+esc(feedTimeAgo(it.at)):'')+'</span>';
 const btns=(it,i)=>'<div class="knowbtns">'+feedReactHtml(it)
  +'<button class="knowbtn" onclick="feedExplain('+i+')" aria-label="Explain in simple words">💬</button>'
  +(simple?'<button class="knowbtn main feedexplainbig" onclick="feedExplain('+i+')">✨ Explain in very simple words</button>'
    :'<button class="knowbtn" onclick="feedExplain('+i+')">✨ Explain simple</button>')
  +'<button class="knowbtn" onclick="feedToggleSave(\''+it.link.replace(/'/g,"\\'")+'\')" aria-label="Save story">'+(saved.includes(it.link)?'🔖 Saved':'🔖 Save')+'</button>'
  +'<button class="knowbtn" onclick="feedShare('+i+')" aria-label="Share story">↗ Share</button>'
  +'<button class="knowbtn" style="margin-left:auto" onclick="feedOpenItem('+i+')">Read at '+esc(it.source)+' ↗</button></div>';
 let html='';
 if(hero){const i=heroIdx,isRead=read.includes(hero.link);
  html+='<article class="feedhero'+(isRead?' read':'')+'">'
  +'<img class="feedheroimg feedfade" src="'+esc(hero.img)+'" alt="" fetchpriority="high" decoding="async" onload="this.classList.add(\'in\')" onerror="this.remove()">'
  +'<div class="feedheroshade"></div><div class="feedheropad">'
  +'<div class="feedmeta">'+meta(hero)+(isRead?'<span>✓ read</span>':'')+'</div>'
  +'<h2'+(hero.rtl?' dir="rtl" lang="fa"':'')+'><button class="feedtitle" onclick="feedReader('+i+')">'+esc(hero.title)+'</button></h2>'
  +(hero.desc?'<p class="feeddesc"'+(hero.rtl?' dir="rtl" lang="fa"':'')+'>'+esc(hero.desc)+'</p>':'')
  +simpleHtml(hero)
  +btns(hero,i)+'</div></article>';}
 const cards=rest.map(it=>{const i=items.indexOf(it),isRead=read.includes(it.link);
  return '<article class="feedcard'+(isRead?' read':'')+'">'
  +(it.img?'<button class="feedimg" onclick="feedReader('+i+')" aria-label="Open story"><img loading="lazy" decoding="async" src="'+esc(feedImgCard(it.img))+'" alt="" onerror="this.parentNode.remove()"></button>'
    :'<div class="feednoimg" aria-hidden="true"><span>'+esc((FEED_CAT_LABEL[it.cat]||'🌍').split(' ')[0])+'</span></div>')
  +'<div class="feedpad"><div class="feedmeta">'+meta(it)+(isRead?'<span>✓ read</span>':'')+'</div>'
  +'<h3'+(it.rtl?' dir="rtl" lang="fa"':'')+'><button class="feedtitle" onclick="feedReader('+i+')">'+esc(it.title)+'</button></h3>'
  +(it.desc?'<p class="feeddesc"'+(it.rtl?' dir="rtl" lang="fa"':'')+'>'+esc(it.desc)+'</p>':'')
  +simpleHtml(it)
  +btns(it,i)+'</div></article>';});
 // 😂 one laugh card after every 8 news cards in For You
 if(feedCat==='foryou'&&!feedQuery){
  const laughs=feedLaughItems();
  const spots=feedLaughMix(rest.length,laughs.length);
  for(let k=spots.length-1;k>=0;k--)
   cards.splice(spots[k].after,0,feedLaughCard(laughs[spots[k].laugh]));}
 html+=cards.join('');
 el.innerHTML=html;}
