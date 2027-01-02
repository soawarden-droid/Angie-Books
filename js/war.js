// v221 WAR INTELLIGENCE — public journalism + think-tank sources only.
// City-level map, educational models, no tactical detail. Not radar.
let warData=null,warIntel=null,warArchive=null,warFilter='all',warTimer=null,warSel=null,warTab='live',warLayers={arcs:true,labels:true,local:true};
let warModel={phase:2,layer:1,alt:120,chain:1,pipe:1};let warSrcFilter='all';let warSecretFilter='all';
const WAR_TYPES={'strike-iran':{label:'Hit in Iran',color:'#ff4d3d'},'retaliation':{label:'Iran answered',color:'#ffb020'},'interception':{label:'Intercepted in sky',color:'#38b6ff'},'warning':{label:'Alert / debris',color:'#b78cff'}};
const WAR_TABS=[['live','LIVE MAP'],['models','MODELS'],['zero','ZERO → 100'],['israel','ISRAEL 0→100'],['arsenals','ARSENALS'],['aicyber','AI · CYBER · SPACE'],['economy','ECONOMY'],['people','PEOPLE · LEADERS'],['local','LOCAL VOICES'],['timeline','TIMELINE'],['scenarios','SCENARIOS'],['secret','🔒 SECRET PART'],['words','📖 WORDS']];
function warEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function warIcon(sz){sz=sz||22;return '<svg class="warIcon" width="'+sz+'" height="'+sz+'" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3 42 10v14c0 11-8 18-18 21C14 42 6 35 6 24V10Z" fill="#141a24" stroke="#ff4d3d" stroke-width="2.6"/><path d="M11 33a15 15 0 0 1 22-13" fill="none" stroke="#38b6ff" stroke-width="2.4"/><path d="M14 36a11 11 0 0 1 16-9" fill="none" stroke="#ffb020" stroke-width="2.2"/><path d="M33 8l3 9-8-3 8-1z" fill="#e8edf5"/><circle cx="17" cy="36" r="3" fill="#ff4d3d"/></svg>';}
function warXY(lat,lng){const x=(lng-32)/(66-32)*760+20,y=(42-lat)/(42-10)*520+20;return[x,y];}
const WAR_IRAN=[[44.0,39.7],[47.0,39.0],[48.9,38.4],[50.9,37.2],[54.0,37.9],[57.0,37.6],[60.0,36.8],[61.6,35.5],[61.0,33.0],[62.0,31.0],[61.7,29.5],[61.6,27.0],[61.6,25.2],[57.8,26.6],[56.3,27.1],[53.0,26.6],[50.8,29.0],[48.7,30.0],[47.8,31.8],[46.0,33.0],[45.0,35.0],[44.8,37.0],[44.0,38.5]];
const WAR_LAND=[
 // rough region landmass (schematic, city-level news map)
 [[32,42],[66,42],[66,30],[62,25],[58,23],[55,24],[52,25],[50,26],[48,28],[47,30],[44,29],[43,12],[39,15],[35,28],[34,31],[36,36],[32,37]],
 [[44,29],[48,28],[50,26],[52,25],[55,24],[58,23],[60,22],[55,17],[48,14],[43,12],[42,15],[39,21],[35,28],[38,30],[42,32]]
];
function warPath(pts){return pts.map((p,i)=>{const[x,y]=warXY(p[1],p[0]);return(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);}).join(' ')+' Z';}
function warVisible(){if(!warData)return[];return warData.events.filter(e=>warFilter==='all'||(warFilter==='iran'?e.type==='strike-iran':e.type!=='strike-iran'));}
function openWar(){const p=$('warPage');if(!p)return;p.hidden=false;angiPanelOpen('warPage');requestAnimationFrame(()=>p.classList.add('open'));warLoad();clearInterval(warTimer);warTimer=setInterval(()=>{if(!$('warPage').hidden)warLoad(true);},180000);}
function closeWar(){const p=$('warPage');if(!p)return;angiPanelClose('warPage',()=>{p.classList.remove('open');clearInterval(warTimer);setTimeout(()=>{p.hidden=true;angiPanelsChanged();},300);});}
async function warFetch(url,key){try{const r=await fetch(url+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;const j=await r.json();try{localStorage.setItem(key,JSON.stringify(j));}catch(e){}return j;}catch(e){try{return JSON.parse(localStorage.getItem(key)||'null');}catch(_){return null;}}}
async function warLoad(quiet){const st=$('warStatus');const[a,b,c]=await Promise.all([warFetch('/data/war.json','angi-war-cache'),warFetch('/data/war-intel.json','angi-war-intel-cache'),warFetch('/data/secret-archive.json','angi-secret-archive-cache')]);warData=a;warIntel=b;warArchive=c;if(st&&!quiet)st.textContent=warData?'':'Could not load reports. Check internet, then tap Refresh.';warRender();}
function warSetFilter(f){warFilter=f;warRender();}
function warSetTab(t){warTab=t;warRender();const b=$('warBody');if(b)b.scrollTop=0;window.scrollTo(0,0);}
function warToggleLayer(k){warLayers[k]=!warLayers[k];warRender();}
function warPick(id){warSel=id;warRenderDetail();document.querySelectorAll('.warmark').forEach(m=>m.classList.toggle('sel',m.dataset.id===id));const d=$('warDetail');if(d)d.scrollIntoView({behavior:'smooth',block:'nearest'});}
function warAge(){if(!warData||!warData.updatedAt)return'';const m=Math.max(0,Math.round((Date.now()-Date.parse(warData.updatedAt))/60000));return m<2?'just now':m<60?m+' min ago':Math.floor(m/60)+'h '+(m%60)+'m ago';}

/* ---------- WORDS IN SIMPLE MEANING (Zain rule 2027-01-02: ALL simple, every hard term explained) ---------- */
const WAR_WORDS={
'interceptor':'a missile that hits another missile in the sky',
'intercepted':'stopped in the sky before it landed',
'interception':'stopping a missile in the sky',
'sanctions':'rich countries block your money and trade, to make you weak',
'proxy':'a group in another country fighting for you, like a far hand',
'proxies':'groups in other countries fighting for someone',
'ballistic missile':'a missile that flies up into space, then falls down like a thrown stone',
'cruise missile':'a missile that flies low like a small plane, guided by maps',
'drone':'a flying machine with no pilot inside',
'radar':'a machine that sends radio waves to see far things in the sky',
'satellite':'a machine flying around Earth in space, taking photos or sending signals',
'cyber':'computer and internet war',
'AI':'computer brain that learns from data and can suggest answers',
'propaganda':'one-sided stories made to make you believe or fear',
'ceasefire':'both sides stop shooting, by agreement',
'refinery':'a factory that cleans oil into fuel',
'embassy':'a country office inside another country',
'consulate':'a smaller country office inside another country',
'diplomat':'a person who speaks for their country abroad',
'debris':'broken pieces falling after an explosion',
'province':'a big part of a country, like a state',
'retaliation':'hitting back after you were hit',
'arsenal':'all the weapons a country has',
'air defence':'systems that try to stop missiles and planes in the sky',
'GPS':'satellite signals that tell your phone where you are',
'jamming':'loud radio noise that blocks signals',
'spoofing':'fake signals that lie about place',
'carrier':'a huge ship that is a floating airport for war planes',
'strait':'narrow water between two lands',
'insurance':'paying a company so it pays you if bad things happen',
'inflation':'prices go up, money buys less',
'GDP':'all money a country makes in one year',
'budget':'money plan for a year',
'R&D':'research and development — inventing new things',
'startup':'a new small company trying to grow fast',
'unicorn':'a startup worth over $1 billion',
'intelligence':'secret information, and the people who collect it',
'spyware':'secret software that watches a phone',
'algorithm':'computer rules that decide what you see',
'attention economy':'companies fight for your eyes and time, to sell ads',
'false flag':'attack your own side, blame the enemy',
'documented secret':'it was secret, later papers proved it',
'claim':'someone says it, not proven yet',
'evidence':'proof you can check',
'verdict':'final judgement after seeing proof',
'unconfirmed':'not proven yet',
'casualties':'people killed and wounded',
'civilian':'normal person, not a soldier',
'militant':'a fighter in an armed group',
'nuclear':'using atom power; nuclear bomb is the strongest bomb',
'radiation':'invisible harmful rays from nuclear material',
'enrichment':'making uranium stronger, step toward a bomb',
'deterrence':'scaring enemy so they do not attack',
'escalation':'war getting bigger step by step',
'scenario':'one possible future story',
'prediction':'a guess about future, not fact',
'analyst':'a person who studies and explains',
'think tank':'a research group that studies war and politics',
'source':'where information came from',
'verification':'checking if something is true',
'geolocated':'place matched to real map points in a photo or video',
'brainwash':'pushing ideas into minds again and again until people believe',
'mind control':'controlling what people think',
'conspiracy':'a secret plan story; some are proven, many are not',
'retroreflector':'a mirror on the Moon that bounces laser light back to Earth',
'atmosphere':'the air around Earth',
'orbit':'the curved path around Earth or Moon',
'Kármán line':'100 km up, where space is said to begin',
'petrochemical':'chemicals made from oil and gas',
'reserves':'stored amounts kept for later use',
'exports':'things sold to other countries',
'genocide':'killing a whole people group; courts decide the legal word',
'torture':'hurting a prisoner on purpose',
'occupation':'one army controlling another people land',
'settlements':'towns built on occupied land',
'Zionism':'movement for a Jewish state in Israel land; many types exist',
'Haredi':'very religious Jewish people; many study Torah full time',
'secular':'not religious in daily life',
'conscription':'law forces young people to join army',
'reservist':'part-time soldier called back in war',
'shelter':'safe room people hide in during missiles',
'airspace':'the sky above a country',
'blockade':'blocking ships or goods from entering',
'leverage':'a strong card you can use in a fight or talk',
'stockpile':'stored weapons kept ready',
'warhead':'the exploding part of a missile',
'launcher':'machine that fires a missile',
'sensor':'a tool that sees, hears or feels',
'disinformation':'false stories spread on purpose',
'censorship':'power stops people seeing or saying things',
'surveillance':'watching people all the time',
'chemical weapon':'poison used as a weapon to hurt or kill people',
'fentanyl':'a very strong drug; a tiny amount can kill',
'redacted':'words blacked out so you cannot read them',
'fact check':'checking if a story or video is true',
'whistleblower':'inside person who tells secret wrongdoing to public',
'exile':'forced to live outside your country',
'treason':'betraying your country, in law',
'solitary':'alone in a cell, no people',
'pleaded guilty':'said in court: yes, I did it',
'inspector general':'official checker inside a government agency',
'compostite':'photo made by joining many photos',
'composite':'photo made by joining many photos',
'flat Earth':'claim Earth is flat; evidence shows Earth is a ball',
'matrix':'movie idea: world is a computer dream; no proof for real life',
'agent':'AI helper that can do steps by itself',
'data centre':'big building full of computers',
'compute':'computer power',
'semiconductor':'tiny chip that is the brain of machines',
'quantum':'very small physics of atoms; also new computer type',
'laser':'very strong focused light beam',
'hostage':'person held to force the other side',
'prisoner':'person kept locked by power',
'refugee':'person forced to leave home by war or danger',
'displaced':'forced from home',
'humanitarian':'help for suffering people: food, medicine, shelter',
'sovereignty':'a country right to rule itself',
'alliance':'countries promising to help each other',
'coalition':'group of countries acting together',
'regime':'the ruling power of a country',
'opposition':'people against the rulers',
'corruption':'power people stealing money or favours',
'monopoly':'one company controls everything',
'oligarch':'very rich man with political power',
'austerity':'government cuts spending, people suffer',
'recession':'economy shrinking, jobs lost',
'currency':'money of a country',
'exchange rate':'price of one money in another money',
'barrel':'oil measure, about 159 litres',
'Brent':'a main world oil price',
'tanker':'huge ship carrying oil',
'pipeline':'long pipe moving oil or gas',
'grid':'power network of a country',
'blackout':'electricity gone',
'internet shutdown':'power turns internet off for people',
'VPN':'tool that hides internet road; can pass some blocks',
'firewall':'computer wall that blocks traffic',
'malware':'bad software that harms or spies',
'hacker':'person who breaks into computers; some work for army, some crime',
'encryption':'locking messages so only receiver can read',
'backdoor':'secret hidden way into a system',
'zero-day':'new hole in software, maker had zero days to fix it',
'phishing':'fake message tricking you to give password',
'bot':'fake account run by computer',
'troll farm':'office making fake posts to fool people',
'deepfake':'AI fake video or voice of a real person',
};
let warWordOpen='';
function warTermTap(k){warWordOpen=warWordOpen===k?'':k;const b=$('warWordBox');if(b){b.innerHTML=warWordOpen?'<b>'+warEsc(k)+'</b> = '+warEsc(WAR_WORDS[k])+' <button onclick="warTermTap(\''+k+'\')">✕</button>':'';b.style.display=warWordOpen?'block':'none';}}
function warText(s){let out=warEsc(s);const keys=Object.keys(WAR_WORDS).sort((a,b)=>b.length-a.length);const done=new Set();
 keys.forEach(k=>{if(done.has(k.toLowerCase()))return;const re=new RegExp('(^|[^A-Za-z])('+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')(?=$|[^A-Za-z])','i');
  if(re.test(out)){out=out.replace(re,(m,pre,term)=>pre+'<button type="button" class="warTerm" onclick="warTermTap(\''+k.replace(/'/g,"\\'")+'\')" title="Tap: simple meaning">'+term+'</button>');done.add(k.toLowerCase());}});
 return out;}
function warWords(){const q=(window.warWordQ||'').toLowerCase();const keys=Object.keys(WAR_WORDS).sort().filter(k=>!q||k.toLowerCase().includes(q)||WAR_WORDS[k].includes(q));
 return '<div class="warSecHead"><h2>📖 Words in simple meaning</h2><p>Every hard word in this feature is explained here. In all tabs, tap a dotted word to see its meaning. Short sentences. Simple words. Depth stays.</p></div>'+
 '<section class="warCard2"><input class="warWordSearch" placeholder="Search a word…" value="'+warEsc(window.warWordQ||'')+'" oninput="window.warWordQ=this.value;warRender();const i=document.querySelector(\'.warWordSearch\');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}" aria-label="Search words">'+
 keys.map(k=>'<div class="warWordRow"><b>'+warEsc(k)+'</b><span>'+warEsc(WAR_WORDS[k])+'</span></div>').join('')+'</section>';}

function warSrc(c){if(!c||!c.source)return'';const inner=warEsc(c.source)+(c.time?' · '+warEsc(c.time):'')+(c.status?' · '+warEsc(c.status):'');return c.url?'<a class="warSrc" href="'+warEsc(c.url)+'" target="_blank" rel="noopener">'+inner+' ↗</a>':'<span class="warSrc">'+inner+'</span>';}
function warCard(c){return '<article class="warCard2"><div class="warCardTop"><span class="warTag">'+warEsc(c.tag||'')+'</span>'+warSrc(c)+'</div><h3>'+warEsc(c.title)+'</h3><p class="warSimple">'+warText(c.simple)+'</p>'+(c.detail?'<p>'+warText(c.detail)+'</p>':'')+'</article>';}
function warChart(ch){const max=Math.max(1,...ch.bars.map(b=>b.value));return '<section class="warCard2"><h3>'+warEsc(ch.title)+'</h3>'+(ch.simple?'<p class="warSimple">'+warText(ch.simple)+'</p>':'')+ch.bars.map(b=>'<div class="warBar"><span>'+warEsc(b.label)+'</span><i><b style="width:'+Math.max(2,Math.round(b.value/max*100))+'%;background:'+(b.color||'#38b6ff')+'"></b></i><em>'+warEsc(b.display||b.value)+'</em></div>'+(b.note?'<small class="warNote">'+warEsc(b.note)+'</small>':'')).join('')+warSrc(ch)+'</section>';}
function warSection(key){const s=warIntel&&warIntel.sections&&warIntel.sections[key];if(!s)return '<p class="warEmpty">Research loading… tap Refresh.</p>';
 return '<div class="warSecHead"><h2>'+warEsc(s.title)+'</h2><p>'+warText(s.simple)+'</p></div>'+(s.charts||[]).map(warChart).join('')+(s.cards||[]).map(warCard).join('');}
function warArcs(ev){if(!warLayers.arcs)return'';const[tx,ty]=warXY(35.69,51.39);return ev.filter(e=>e.type!=='strike-iran').map(e=>{const[x,y]=warXY(e.lat,e.lng);const mx=(x+tx)/2,my=Math.min(y,ty)-70;return '<path d="M'+tx+' '+ty+' Q'+mx+' '+my+' '+x+' '+y+'" fill="none" stroke="'+WAR_TYPES[e.type].color+'" stroke-width="1.4" opacity=".45" stroke-dasharray="5 6"><animate attributeName="stroke-dashoffset" values="44;0" dur="2.2s" repeatCount="indefinite"/></path>';}).join('')+
 ev.filter(e=>e.type==='strike-iran').slice(0,8).map(e=>{const[x,y]=warXY(e.lat,e.lng);const[sx,sy]=warXY(31.5,35);const mx=(x+sx)/2,my=Math.min(y,sy)-60;return '<path d="M'+sx+' '+sy+' Q'+mx+' '+my+' '+x+' '+y+'" fill="none" stroke="#ff4d3d" stroke-width="1.1" opacity=".28" stroke-dasharray="4 7"><animate attributeName="stroke-dashoffset" values="44;0" dur="2.8s" repeatCount="indefinite"/></path>';}).join('');}
function warLive(){const ev=warVisible();const counts={};warData.events.forEach(e=>counts[e.type]=(counts[e.type]||0)+1);const maxC=Math.max(1,...Object.values(counts));
 const bars=Object.keys(WAR_TYPES).map(k=>'<div class="warBar"><span>'+WAR_TYPES[k].label+'</span><i><b style="width:'+Math.round((counts[k]||0)/maxC*100)+'%;background:'+WAR_TYPES[k].color+'"></b></i><em>'+(counts[k]||0)+'</em></div>').join('');
 const marks=ev.map(e=>{const[x,y]=warXY(e.lat,e.lng);const c=WAR_TYPES[e.type].color;return '<g class="warmark'+(warSel===e.id?' sel':'')+'" data-id="'+warEsc(e.id)+'" onclick="warPick(\''+warEsc(e.id)+'\')" tabindex="0" role="button" aria-label="'+warEsc(e.place)+'"><circle cx="'+x+'" cy="'+y+'" r="16" fill="'+c+'" opacity=".18"><animate attributeName="r" values="10;21;10" dur="2.6s" repeatCount="indefinite"/><animate attributeName="opacity" values=".3;.04;.3" dur="2.6s" repeatCount="indefinite"/></circle><circle cx="'+x+'" cy="'+y+'" r="5.5" fill="'+c+'" stroke="#05080f" stroke-width="1.6"/>'+(warLayers.labels?'<text x="'+(x+9)+'" y="'+(y+4)+'" class="warLabel">'+warEsc(e.place)+'</text>':'')+'</g>';}).join('');
 const labels=[['IRAN',32.2,54],['IRAQ',33.2,43.6],['SAUDI ARABIA',22.5,45],['ISRAEL',30.6,34.2],['TURKEY',39.4,35],['AFGHANISTAN',34.2,63.5],['PAKISTAN',29.5,64.5],['PERSIAN GULF',26.8,51.8],['STRAIT OF HORMUZ',25.9,56.6],['OMAN',21.5,57]].map(l=>{const[x,y]=warXY(l[1],l[2]);return '<text x="'+x+'" y="'+y+'" class="warCountry">'+l[0]+'</text>';}).join('');
 const grid=Array.from({length:9},(_,i)=>'<line x1="'+(20+i*95)+'" y1="20" x2="'+(20+i*95)+'" y2="540" class="warGrid"/>').join('')+Array.from({length:7},(_,i)=>'<line x1="20" y1="'+(20+i*86)+'" x2="780" y2="'+(20+i*86)+'" class="warGrid"/>').join('');
 return '<div class="warSummary"><p>'+warText(warData.summary)+'</p><p class="warHonest">'+warText(warData.honestNote)+'</p>'+
 (warData.casualties?'<p class="warCas">'+warText(warData.casualties.text)+warSrc(warData.casualties)+'</p>':'')+
 (warData.internet?'<p class="warNet">📶 '+warText(warData.internet.text)+warSrc(warData.internet)+'</p>':'')+'</div>'+
 '<div class="warLayerRow"><button class="'+(warLayers.arcs?'on':'')+'" onclick="warToggleLayer(\'arcs\')">Flight arcs</button><button class="'+(warLayers.labels?'on':'')+'" onclick="warToggleLayer(\'labels\')">City names</button></div>'+
 '<div class="warMapWrap"><svg id="warMap" viewBox="0 0 800 560" role="img" aria-label="Map of reported strikes in Iran and retaliation in the region"><defs><radialGradient id="warGlow" cx="62%" cy="36%"><stop offset="0%" stop-color="#1b2a44"/><stop offset="100%" stop-color="#05080f"/></radialGradient></defs><rect width="800" height="560" fill="url(#warGlow)"/>'+grid+
 WAR_LAND.map(p=>'<path d="'+warPath(p)+'" fill="rgba(120,150,190,.10)" stroke="rgba(150,180,220,.35)" stroke-width="1.2"/>').join('')+
 '<path d="'+warPath(WAR_IRAN)+'" fill="rgba(255,77,61,.14)" stroke="#ff6a55" stroke-width="2" stroke-linejoin="round"/>'+warArcs(ev)+(warLayers.local?warLocalMarks():'')+labels+marks+'</svg>'+
 '<div class="warLegend">'+Object.keys(WAR_TYPES).map(k=>'<span><i style="background:'+WAR_TYPES[k].color+'"></i>'+WAR_TYPES[k].label+'</span>').join('')+'<span>Arcs = direction reported, city level, not flight paths</span></div></div>'+
 '<div id="warDetail"></div>'+
 '<section class="warCard2"><h3>Picture in numbers</h3>'+bars+
 '<p class="warNum"><b>'+warData.provincesClaimedHit+' of '+warData.provincesTotal+'</b> provinces targeted, Iran Red Crescent says. <b>'+warData.provincesReported.length+'</b> provinces named in reports checked so far.</p>'+
 '<h4>Provinces named in reports</h4><div class="warChips">'+warData.provincesReported.map(p=>'<span class="hit">'+warEsc(p)+'</span>').join('')+'</div>'+
 '<h4>Not named yet — this does not mean safe</h4><div class="warChips">'+warData.provincesNotNamedYet.map(p=>'<span>'+warEsc(p)+'</span>').join('')+'</div>'+
 '<h4>Iran answered toward</h4><div class="warChips">'+warData.retaliationCountries.map(c=>'<span class="ret">'+warEsc(c)+'</span>').join('')+'</div></section>';}
function warTimeline(){const ev=warVisible();return '<div class="warSecHead"><h2>Timeline</h2><p>Newest reports first. Tap any line to read it. Times are when news reported it, not always when it happened.</p></div><section class="warCard2"><div class="warTime">'+[...ev].reverse().map(e=>'<button class="warItem" onclick="warTab=\'live\';warPick(\''+warEsc(e.id)+'\');warRender();warPick(\''+warEsc(e.id)+'\')"><i style="background:'+WAR_TYPES[e.type].color+'"></i><span><b>'+warEsc(e.place)+'</b> — '+warEsc(e.title)+'<small>'+warEsc(e.time)+' · '+warEsc(e.status)+' · '+warEsc(e.source)+'</small></span></button>').join('')+'</div></section><div id="warDetail"></div>';}
/* ---------- MODELS (educational, public ranges, not to scale where labelled) ---------- */
const WAR_PHASES=[
 ['1 · Launch','The missile leaves the ground. Fire pushes it up. This is the brightest moment — satellites can see the hot flame.'],
 ['2 · Boost','Motors burn for about 1–3 minutes and push it faster than sound many times over. Then empty parts fall away.'],
 ['3 · Midcourse — in space','It coasts high above the air, sometimes 100+ km up, on a curved path gravity decides. No engine needed. This is the longest part.'],
 ['4 · Re-entry','It falls back into the air very fast and gets hot. Air defence has only a short time now.'],
 ['5 · Impact','It reaches the ground. Whole flight for ~1,500 km takes roughly 10–15 minutes.']];
const WAR_LAYERS=[
 ['Iron Dome','Short rockets & shells','about 4–70 km range, low sky','#38b6ff','Small fast rockets close to the border. The computer only shoots rockets it thinks will land on people — it lets empty-field rockets fall, to save interceptors.'],
 ['Patriot','Planes, cruise & ballistic (lower)','tens of km, low–medium sky','#7ee787','American system in Gulf states and Israel. Radar sees, computer decides, interceptor flies to meet the target.'],
 ['David\'s Sling','Medium missiles, cruise, drones','about 40–300 km, medium sky','#ffb020','Middle layer of Israel\'s shield. Built for bigger, faster threats than Iron Dome.'],
 ['Arrow 2 / 3 + THAAD','Ballistic missiles, very high','Arrow 3 hits above the air, in space','#ff4d3d','Top layer. It must hit a bullet with a bullet, outside the atmosphere, before re-entry. Each interceptor is very expensive and stocks are limited.']];
const WAR_CHAIN=[
 ['👁️ Sensors','Satellites, drones, radar and listening systems collect pictures and signals.'],
 ['🗄️ Data joins','Computers put many pictures and reports into one map. Palantir Maven is a public example.'],
 ['🤖 AI suggests','AI can rank what looks important. Reports about Lavender/Gospel are disputed — Israel says humans must check. No public logs prove accuracy.'],
 ['🧑 Human decides','Officially, a human officer approves. How real that check is under time pressure is the big public question.']];
function warModelSet(k,v){warModel[k]=v;warRender();}
function warModels(){
 const ph=WAR_PHASES[warModel.phase];const px=[70,190,400,610,730][warModel.phase],py=[430,300,90,300,430][warModel.phase];
 const lay=WAR_LAYERS[warModel.layer];
 const alt=warModel.alt;const seen=alt<60?'Radar may see it late — Earth curve hides low things.':alt<300?'Radar sees it sooner. More warning time.':'High and early — radar sees it far away.';
 const chain=WAR_CHAIN[warModel.chain];
 return '<div class="warSecHead"><h2>How the systems work</h2><p>Touch every model. Real public ranges, pictures not to scale. This teaches how things work — it is not a guide to use them.</p></div>'+
 // 1 ballistic
 '<section class="warCard2 warModel"><h3>🚀 Ballistic missile — the big arc</h3><p class="warSimple">Like throwing a stone very, very hard: up into space, then gravity pulls it down.</p>'+
 '<svg viewBox="0 0 800 500" class="warSvg"><defs><linearGradient id="sky1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#02040a"/><stop offset=".55" stop-color="#0d1d38"/><stop offset="1" stop-color="#274a73"/></linearGradient></defs><rect width="800" height="500" fill="url(#sky1)"/>'+
 [430,340,240,140].map((y,i)=>'<line x1="0" y1="'+y+'" x2="800" y2="'+y+'" stroke="rgba(255,255,255,.14)" stroke-dasharray="4 6"/><text x="10" y="'+(y-6)+'" class="warSvgTxt">'+['ground','10 km — planes fly here','50 km — thin air','100 km — space begins (Kármán line)'][i]+'</text>').join('')+
 '<path d="M0 452 Q200 428 400 446 T800 440 V500 H0Z" fill="#1c2b1e"/><path d="M0 452 Q200 428 400 446 T800 440" fill="none" stroke="#7ee787" stroke-width="2"/>'+
 '<path d="M70 430 Q400 -60 730 430" fill="none" stroke="#ffb020" stroke-width="3" stroke-dasharray="8 7"><animate attributeName="stroke-dashoffset" values="60;0" dur="2s" repeatCount="indefinite"/></path>'+
 WAR_PHASES.map((p,i)=>{const x=[70,190,400,610,730][i],y=[430,300,90,300,430][i];return '<g class="warmark" onclick="warModelSet(\'phase\','+i+')"><circle cx="'+x+'" cy="'+y+'" r="'+(warModel.phase===i?17:12)+'" fill="'+(warModel.phase===i?'#ff4d3d':'#ffb020')+'" stroke="#fff" stroke-width="2"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" class="warSvgNum">'+(i+1)+'</text></g>';}).join('')+
 '<circle cx="'+px+'" cy="'+py+'" r="26" fill="none" stroke="#ff4d3d" stroke-width="2"><animate attributeName="r" values="18;30;18" dur="1.6s" repeatCount="indefinite"/></circle></svg>'+
 '<div class="warBtnRow">'+WAR_PHASES.map((p,i)=>'<button class="'+(warModel.phase===i?'on':'')+'" onclick="warModelSet(\'phase\','+i+')">'+p[0]+'</button>').join('')+'</div>'+
 '<p><b>'+ph[0]+'.</b> '+warText(ph[1])+'</p><small class="warNote">Public ranges: Shahab-3 ~1,300–2,000 km, Sejjil ~2,000 km, Kheibar Shekan ~1,450 km (CSIS estimates). Height and time change with range.</small></section>'+
 // 2 layers
 '<section class="warCard2 warModel"><h3>🛡️ Layered air defence — a shield with floors</h3><p class="warSimple">No single shield stops everything. Layers catch different heights and speeds.</p>'+
 '<svg viewBox="0 0 800 420" class="warSvg"><rect width="800" height="420" fill="#07101f"/>'+
 WAR_LAYERS.map((l,i)=>{const r=90+i*72;return '<path d="M '+(400-r)+' 390 A '+r+' '+r+' 0 0 1 '+(400+r)+' 390" fill="none" stroke="'+l[3]+'" stroke-width="'+(warModel.layer===i?7:3)+'" opacity="'+(warModel.layer===i?1:.45)+'"/>';}).join('')+
 '<path d="M0 392 H800 V420 H0Z" fill="#1c2b1e"/><rect x="378" y="352" width="44" height="40" fill="#9db8d6"/><text x="400" y="412" text-anchor="middle" class="warSvgTxt">city</text>'+
 '<path d="M90 60 Q300 40 400 200" fill="none" stroke="#ff4d3d" stroke-width="2.5" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" values="48;0" dur="1.6s" repeatCount="indefinite"/></path><text x="80" y="48" class="warSvgTxt">incoming</text></svg>'+
 '<div class="warBtnRow">'+WAR_LAYERS.map((l,i)=>'<button class="'+(warModel.layer===i?'on':'')+'" onclick="warModelSet(\'layer\','+i+')">'+l[0]+'</button>').join('')+'</div>'+
 '<p><b>'+lay[0]+'</b> — '+lay[1]+' · '+lay[2]+'</p><p>'+warText(lay[4])+'</p><small class="warNote">Ranges are public estimates. Honest truth: interceptors cost far more than cheap drones, and stocks run out in a long war (RUSI/CSIS estimates).</small></section>'+
 // 3 low flight
 '<section class="warCard2 warModel"><h3>🛩️ Drone & cruise missile — flying low</h3><p class="warSimple">Drag the height. Low = hidden longer by Earth\'s curve, but slower and easier to shoot once seen.</p>'+
 '<svg viewBox="0 0 800 360" class="warSvg"><rect width="800" height="360" fill="#0a1626"/><path d="M0 330 Q400 285 800 330 V360 H0Z" fill="#1c2b1e"/>'+
 '<circle cx="660" cy="300" r="10" fill="#38b6ff"/><path d="M660 300 L120 '+(330-alt*.75)+'" stroke="#38b6ff" stroke-dasharray="5 6" opacity=".7"/><text x="630" y="285" class="warSvgTxt">radar</text>'+
 '<g transform="translate(120,'+(330-alt*.75)+')"><path d="M-26 0 L26 0 L10 -7 L-8 -7Z" fill="#ffb020"/><circle cx="0" cy="0" r="5" fill="#ff4d3d"/></g>'+
 '<text x="60" y="'+(300-alt*.75)+'" class="warSvgTxt">drone / cruise missile</text></svg>'+
 '<input type="range" min="10" max="320" value="'+alt+'" class="warRange" oninput="warModel.alt=+this.value;warRender()" aria-label="Flight height">'+
 '<p><b>Height: '+alt+' m</b> — '+seen+'</p><small class="warNote">Shahed-136: slow (~185 km/h public reports), range estimates 1,000–2,500 km (CSIS). Cruise missiles fly low and fast, guided by maps/GPS. GPS jamming can push them off course.</small></section>'+
 // 4 satellite GPS
 '<section class="warCard2 warModel"><h3>🛰️ Satellites & GPS war</h3><p class="warSimple">Eyes in space watch the ground. GPS signals are weak — loud fake signals can lie to ships and phones.</p>'+
 '<svg viewBox="0 0 800 400" class="warSvg"><rect width="800" height="400" fill="#02040a"/>'+
 Array.from({length:40},(_,i)=>'<circle cx="'+((i*197)%800)+'" cy="'+((i*89)%240)+'" r="1.6" fill="#cfe4ff" opacity=".7"/>').join('')+
 '<g><rect x="360" y="52" width="80" height="26" fill="#9db8d6"/><rect x="300" y="58" width="52" height="14" fill="#38b6ff"/><rect x="448" y="58" width="52" height="14" fill="#38b6ff"/><text x="400" y="42" text-anchor="middle" class="warSvgTxt">spy satellite (radar sees through cloud, day & night)</text></g>'+
 '<path d="M400 82 L250 340 L550 340Z" fill="rgba(56,182,255,.13)"/><path d="M0 348 Q400 322 800 348 V400 H0Z" fill="#16263a"/><text x="400" y="382" text-anchor="middle" class="warSvgTxt">ground — ships showed at airports in GPS spoofing reports (Lloyd\'s List, 2026)</text>'+
 '<path d="M120 120 q30 -24 60 0 M105 145 q45 -36 90 0" stroke="#ff4d3d" fill="none" stroke-width="3"/><text x="70" y="100" class="warSvgTxt">jammer / fake GPS</text></svg>'+
 '<p>Israel launched Ofek-19 radar satellite in Sept 2025; papers reported 50,000+ satellite photos of Iran in ~40 days of the 2026 war. Iran has Noor/Khayyam satellites, far fewer. Starlink is banned in Iran and jammed, experts told Al Jazeera.</p></section>'+
 // 5 carrier Hormuz
 '<section class="warCard2 warModel"><h3>⚓ Carrier group & Strait of Hormuz</h3><p class="warSimple">A carrier is a floating airport with guard ships. Hormuz is the narrow door where about 1/5 of world oil passed.</p>'+
 '<svg viewBox="0 0 800 420" class="warSvg"><rect width="800" height="420" fill="#07182b"/>'+
 '<path d="M0 0 H800 V110 Q560 150 470 210 Q400 255 330 210 Q220 140 0 170Z" fill="#24301f"/><text x="400" y="60" text-anchor="middle" class="warSvgTxt">IRAN</text>'+
 '<path d="M0 420 V330 Q260 300 380 300 Q560 300 800 340 V420Z" fill="#2b2a1c"/><text x="400" y="392" text-anchor="middle" class="warSvgTxt">OMAN / UAE</text>'+
 '<text x="400" y="262" text-anchor="middle" class="warSvgTxt">STRAIT OF HORMUZ — narrow water</text>'+
 '<g transform="translate(210,255)"><path d="M-70 0 H70 L52 16 H-52Z" fill="#9db8d6"/><rect x="-40" y="-14" width="80" height="12" fill="#c7d6ea"/><text y="38" text-anchor="middle" class="warSvgTxt">carrier + guard ships</text></g>'+
 '<g transform="translate(560,250)"><path d="M-55 0 H55 L40 14 H-40Z" fill="#ffb020"/><text y="36" text-anchor="middle" class="warSvgTxt">oil tanker</text></g>'+
 '<g fill="#ff4d3d">'+[0,1,2,3,4].map(i=>'<circle cx="'+(430+i*36)+'" cy="'+(215+(i%2)*22)+'" r="5"/>').join('')+'</g><text x="500" y="200" class="warSvgTxt">mines / fast boats reported risk</text></svg>'+
 '<p>US: 11 carriers in total; CENTCOM said two carrier groups launched jets + Tomahawks in this round. Iran\'s leverage is not a big navy — it is mines, fast boats, shore missiles and fear: insurance alone can stop tankers.</p></section>'+
 // 6 AI chain
 '<section class="warCard2 warModel"><h3>🤖 AI + cyber targeting chain</h3><p class="warSimple">Tap each step. This is public reporting, with big caveats.</p>'+
 '<div class="warChain">'+WAR_CHAIN.map((c,i)=>'<button class="'+(warModel.chain===i?'on':'')+'" onclick="warModelSet(\'chain\','+i+')">'+c[0]+'</button>'+(i<3?'<span>→</span>':'')).join('')+'</div>'+
 '<p><b>'+chain[0]+'.</b> '+warText(chain[1])+'</p>'+
 '<p>Cyber war runs beside it: Unit 8200 (Israel), APT33/34/35 + Handala (Iran-linked, public attribution), hack-and-leak, fake videos and bots to spread fear. 290 cyber incidents were counted in 5 days of Feb–Mar 2026 by one firm.</p></section>';
}

/* ---------- ISRAEL ZERO TO 100 ---------- */
const WAR_PIPE=[
 ['🎓 School + university','Technion, Weizmann, Hebrew U, Tel Aviv, Ben-Gurion. Maths/physics talent found early. Civilian R&D 6.3% of GDP (2023, CBS), OECD highest.'],
 ['🪖 Army tech units','At 18: Unit 8200 (listening/cyber), Talpiot (physics+officer), Mamram (computing). Real secrets, real systems, 3+ years.'],
 ['🚀 Startups + defence firms','Alumni found Check Point, Wiz, CyberArk — and IAI/Rafael/Elbit hire the same brains. Exports $19.2B in 2025.'],
 ['🛡️ Back into the shield','Money, AI, cyber and interceptors return to army. Loop repeats: school → army → company → army. Shadow: Pegasus spyware abuse documented.']];
function warIsrael(){const s=warIntel&&warIntel.sections&&warIntel.sections.israel;const z=(warIntel&&warIntel.israelZero)||[];
 if(!s)return '<p class="warEmpty">Israel research loading… tap Refresh.</p>';
 const pipe=WAR_PIPE[warModel.pipe];
 return '<div class="warSecHead"><h2>ISRAEL — ZERO TO 100</h2><p>'+warText(s.simple)+'</p></div>'+
 '<section class="warCard2 warModel"><h3>🔁 The power loop — touch it</h3><p class="warSimple">Why a small country is so strong in technology: one loop, turning for 70 years.</p>'+
 '<svg viewBox="0 0 800 300" class="warSvg"><rect width="800" height="300" fill="#07101f"/>'+
 WAR_PIPE.map((st,i)=>{const x=110+i*195;return '<g class="warmark" onclick="warModelSet(\'pipe\','+i+')"><circle cx="'+x+'" cy="130" r="'+(warModel.pipe===i?52:42)+'" fill="'+(warModel.pipe===i?'#ff4d3d':'#16263a')+'" stroke="#38b6ff" stroke-width="2.5"/><text x="'+x+'" y="122" text-anchor="middle" class="warSvgNum">'+(i+1)+'</text><text x="'+x+'" y="148" text-anchor="middle" class="warSvgTxt">'+['UNIVERSITY','8200 / TALPIOT','STARTUPS','SHIELD'][i]+'</text></g>'+(i<3?'<path d="M'+(x+58)+' 130 H'+(x+132)+'" stroke="#ffb020" stroke-width="3" stroke-dasharray="6 5"><animate attributeName="stroke-dashoffset" values="44;0" dur="1.4s" repeatCount="indefinite"/></path><path d="M'+(x+132)+' 130 l-12 -7 v14Z" fill="#ffb020"/>':'');}).join('')+
 '<path d="M695 185 Q400 285 110 185" fill="none" stroke="#7ee787" stroke-width="2.5" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" values="0;48" dur="2s" repeatCount="indefinite"/></path><text x="400" y="278" text-anchor="middle" class="warSvgTxt">money + skills return</text></svg>'+
 '<div class="warBtnRow">'+WAR_PIPE.map((st,i)=>'<button class="'+(warModel.pipe===i?'on':'')+'" onclick="warModelSet(\'pipe\','+i+')">'+st[0]+'</button>').join('')+'</div>'+
 '<p><b>'+pipe[0]+'.</b> '+warText(pipe[1])+'</p></section>'+
 (s.charts||[]).map(warChart).join('')+
 '<div class="warSecHead"><h2>Scroll 0 → 100</h2><p>Land, state, America, universities, hackers, weapons, beliefs, Gaza courts, money, today.</p></div>'+
 z.map(ch=>'<section class="warCard2 warChapter"><h3>'+warEsc(ch.chapter)+'</h3><p class="warSimple">'+warText(ch.simple)+'</p><div class="warSteps">'+ch.steps.map(st=>'<div class="warStep"><b>'+warEsc(st[0])+'</b><p>'+warText(st[1])+'</p></div>').join('')+'</div>'+warSrc(ch)+'</section>').join('')+
 '<div class="warSecHead"><h2>Deep cards</h2><p>Every card: source, time, status. Claim and denial shown together.</p></div>'+
 (s.cards||[]).map(warCard).join('');}
function warLocalMarks(){const lv=(warIntel&&warIntel.localVoices)||[];return lv.map(v=>{const[x,y]=warXY(v.lat,v.lng);const c=v.verify==='unverified'?'#888':v.verify==='single'?'#ffb020':'#7ee787';return '<g class="warmark" onclick="warSetTab(\'local\')"><rect x="'+(x-7)+'" y="'+(y-7)+'" width="14" height="14" transform="rotate(45 '+x+' '+y+')" fill="none" stroke="'+c+'" stroke-width="2.4"/><text x="'+(x+11)+'" y="'+(y-8)+'" class="warLabel">◆ '+warEsc(v.where)+'</text></g>';}).join('');}
function warLocal(){const lv=((warIntel&&warIntel.localVoices)||[]).filter(v=>warSrcFilter==='all'||v.kind===warSrcFilter);
 const kinds=[['all','All sources'],['local','Local people'],['official','Official'],['bigmedia','Big media'],['thinktank','Think tank']];
 return '<div class="warSecHead"><h2>Local voices</h2><p>People inside, public X/Telegram/social only. Local can be faster and truer — and can also be propaganda or old video. Every item shows who, where, time and verification. ◆ diamond on map = local claim, never fact until checked.</p></div>'+
 '<div class="warBtnRow">'+kinds.map(k=>'<button class="'+(warSrcFilter===k[0]?'on':'')+'" onclick="warSrcFilter=\''+k[0]+'\';warRender()">'+k[1]+'</button>').join('')+'</div>'+
 (lv.length?lv.map(v=>'<article class="warCard2"><div class="warCardTop"><span class="warTag" style="background:'+(v.verify==='unverified'?'#666':v.verify==='single'?'#b97a00':'#1d7a3a')+'">'+warEsc(v.verifyLabel)+'</span></div><h3>◆ '+warEsc(v.where)+'</h3><p class="warSimple">'+warText(v.claim)+'</p><p><b>Who:</b> '+warEsc(v.who)+'<br><b>Time:</b> '+warEsc(v.time)+'<br><b>Propaganda risk:</b> '+warText(v.risk)+'</p><a class="warSrc" href="'+warEsc(v.url)+'" target="_blank" rel="noopener">'+warEsc(v.source)+' ↗</a></article>').join(''):'<p class="warEmpty">No items in this source type yet. Official/think-tank items live in Arsenals + Economy tabs with source chips.</p>')+
 '<section class="warCard2"><h3>How to read a war video</h3><p>1) Same video from 6 accounts = 1 source, not 6. 2) Old videos return every war — check date, weather, clothes, shadows. 3) A real explosion video still does not prove who fired or what was hit. 4) When local and big media disagree, this page shows both and labels the disagreement.</p></section>';}
function warZero(){const z=(warIntel&&warIntel.zero100)||[];return '<div class="warSecHead"><h2>Zero → 100</h2><p>Scroll the whole story: how these systems are built, where the infrastructure lives in general, how the network works. Accuracy first — best evidence wins, whoever the source is.</p></div>'+
 z.map(ch=>'<section class="warCard2 warChapter"><h3>'+warEsc(ch.chapter)+'</h3><p class="warSimple">'+warText(ch.simple)+'</p><div class="warSteps">'+ch.steps.map(st=>'<div class="warStep"><b>'+warEsc(st[0])+'</b><p>'+warText(st[1])+'</p></div>').join('')+'</div>'+warSrc(ch)+'</section>').join('');}

/* ---------- SECRET PART (inside PIN chat; labels on every card) ---------- */
const WAR_LABELS={'FACT':'#1d7a3a','DOCUMENTED SECRET':'#7a1d1d','CLAIM':'#b97a00','NO EVIDENCE':'#555f6e'};
function warSecretCard(c){return '<article class="warCard2"><div class="warCardTop"><span class="warTag" style="background:'+(WAR_LABELS[c.label]||'#444')+'">'+warEsc(c.label)+'</span>'+warSrc(c)+'</div><h3>'+warEsc(c.title)+'</h3><p class="warSimple">'+warText(c.simple)+'</p>'+(c.detail?'<p>'+warText(c.detail)+'</p>':'')+(c.claim?'<p>🚩 <b>Claim:</b> '+warText(c.claim)+'</p><p>💰 <b>Who benefits:</b> '+warText(c.whoBenefits||'')+'</p><p>🔎 <b>Evidence:</b> '+warText(c.evidence||'')+'</p><p>⚖️ <b>Verdict:</b> '+warText(c.verdict||'')+'</p>':'')+(c.caution?'<p><b>Caution:</b> '+warText(c.caution)+'</p>':'')+'</article>';}

function warSecretSeen(){try{return JSON.parse(localStorage.getItem('angi-secret-seen')||'[]');}catch(e){return[];}}
function warSecretUnread(){const es=(warArchive&&warArchive.entries)||[];const seen=warSecretSeen();return es.filter(x=>!seen.includes(x.id));}
function warSecretMarkSeen(){const es=(warArchive&&warArchive.entries)||[];try{localStorage.setItem('angi-secret-seen',JSON.stringify(es.map(x=>x.id)));localStorage.setItem('angi-secret-lastseen',new Date().toISOString());}catch(e){}warRender();}
function warArchiveHtml(match){const es=((warArchive&&warArchive.entries)||[]).filter(match);if(!es.length)return '';
 const seen=warSecretSeen();const chapters=[...new Set(es.map(x=>x.chapter))];
 return chapters.map(ch=>'<div class="warSecHead"><h2>'+warEsc(ch)+'</h2><p>Archive — never deleted. New entries are added with dates; if you did not check, they stay here unread.</p></div>'+
 es.filter(x=>x.chapter===ch).map(x=>{const isNew=!seen.includes(x.id);
  return '<article class="warCard2"><div class="warCardTop"><span class="warTag" style="background:'+(WAR_LABELS[x.label]||'#444')+'">'+warEsc(x.label)+'</span>'+(isNew?'<span class="warTag" style="background:#ff4d3d">NEW</span>':'')+'<span class="warSrc">added '+warEsc(x.dateAdded)+'</span>'+warSrc(x)+'</div><h3>'+warEsc(x.title)+'</h3><p class="warSimple">'+warText(x.simple)+'</p><p>'+warText(x.detail)+'</p></article>';}).join('')).join('');}
function warSecret(){const sec=warIntel&&warIntel.secret;if(!sec)return '<p class="warEmpty">Secret part loading… tap Refresh.</p>';
 const filters=['all','FACT','DOCUMENTED SECRET','CLAIM','NO EVIDENCE'];
 const match=c=>warSecretFilter==='all'||c.label===warSecretFilter;
 const unread=warSecretUnread().length;
 return '<div class="warSecHead"><h2>🔒 SECRET PART</h2><p>'+warText(sec.simple)+'</p><p><b>Hourly scan, daily digest</b> · last '+warEsc(sec.updatedAt)+' · war map updates every 30 min</p>'+(unread?'<p><b>'+unread+' unread archive '+(unread===1?'entry':'entries')+'</b> — they stay until you mark them seen. Nothing is overwritten.</p><div class="warBtnRow"><button onclick="warSecretMarkSeen()">✓ Mark all seen</button></div>':'<p>All archive entries seen on this phone ✓</p>')+'</div>'+
 (sec.dailyFlag?warSecretCard(sec.dailyFlag):'')+
 '<div class="warBtnRow">'+filters.map(f=>'<button class="'+(warSecretFilter===f?'on':'')+'" onclick="warSecretFilter=\''+f+'\';warRender()">'+(f==='all'?'ALL LABELS':f)+'</button>').join('')+'</div>'+
 sec.sections.map(s=>{const cards=s.cards.filter(match);if(!cards.length)return '';return '<div class="warSecHead"><h2>'+warEsc(s.title)+'</h2><p>'+warText(s.simple)+'</p></div>'+cards.map(warSecretCard).join('');}).join('')+
 warArchiveHtml(match)+
 '<div class="warSecHead"><h2>📚 BOOKS SHELF</h2><p>Public books. Read slowly. Every book has a caution.</p></div>'+
 sec.books.filter(match).map(warSecretCard).join('')+
 '<section class="warCard2"><h3>How to help humanity see clearly</h3><p>1) Label before sharing: fact, documented secret, claim, or no evidence. 2) Two independent sources. 3) Follow money, but do not stop there. 4) Distrust is a start, not a finish — evidence is the finish.</p></section>';}

function warRender(){const body=$('warBody');if(!body)return;
 const tabs=$('warTabs');if(tabs)tabs.innerHTML=WAR_TABS.map(t=>{const badge=t[0]==='secret'&&warSecretUnread().length?' ('+warSecretUnread().length+' new)':'';return '<button data-t="'+t[0]+'" class="'+(warTab===t[0]?'on':'')+'" onclick="warSetTab(\''+t[0]+'\')">'+t[1]+badge+'</button>';}).join('');
 const filt=$('warFilters');if(filt)filt.style.display=(warTab==='live'||warTab==='timeline')?'flex':'none';
 if(!warData&&warTab!=='models'){body.innerHTML='<p class="warEmpty">No reports loaded yet. Tap Refresh when internet is back.</p>';return;}
 let html='';
 if(warTab==='live')html=warLive();
 else if(warTab==='local')html=warLocal();
 else if(warTab==='timeline')html=warTimeline();
 else if(warTab==='models')html=warModels();
 else if(warTab==='zero')html=warZero();
 else if(warTab==='israel')html=warIsrael();
 else if(warTab==='secret')html=warSecret();
 else if(warTab==='words')html=warWords();
 else html=warSection(warTab);
 html='<div id="warWordBox" class="warWordBox" style="display:none"></div>'+html;
 html+='<p class="warFoot">Public journalism, official statements labelled as claims, think tanks (CSIS, RUSI, SIPRI, IISS). City level only. Numbers carry source + time. Predictions are labelled prediction. If someone you love is there: a quiet phone can mean no internet, not the worst.</p>';
 body.innerHTML=html;
 const up=$('warUpdated');if(up&&warData)up.textContent='WAR INTELLIGENCE · updated '+warAge()+' · checked '+new Date(warData.updatedAt).toUTCString().slice(0,25)+' GMT · not radar';
 if(warTab==='live')warRenderDetail();}
function warRenderDetail(){const d=$('warDetail');if(!d||!warData)return;const e=warData.events.find(x=>x.id===warSel);if(!e){d.innerHTML='<p class="warTapHint">Tap a glowing point on the map to read what was reported there.</p>';return;}
 d.innerHTML='<article class="warDetailCard"><div class="warDetailHead"><i style="background:'+WAR_TYPES[e.type].color+'"></i><div><b>'+warEsc(e.place)+(e.province?' · '+warEsc(e.province):'')+' · '+warEsc(e.country)+'</b><small>'+WAR_TYPES[e.type].label+' · '+warEsc(e.status)+' · '+warEsc(e.time)+'</small></div></div><h3>'+warEsc(e.title)+'</h3><p>'+warText(e.detail)+'</p>'+warSrc(e)+'</article>';}
