// Sirin Knowledge Stage 1 (v156, Zain order 2026-12-27): frontier shelf.
// Open books (OpenStax/LibreTexts CC, Feynman link-only), best lecturers
// (YouTube, IDs verified 2026-12-27), live arXiv research, NASA APOD,
// and 🔭 Ask-with-sources for Angi AI. Topic words only go to sources;
// private chat never does. Summarize-today never uses sources.
/*KNOW-DATA-START*/
const KNOW_BOOKS=[
 {shelf:'Universe',title:'Astronomy 2e',by:'OpenStax · Rice University',level:'Beginner → deep',learn:'Stars, planets, galaxies and the whole universe story, in clear words with real pictures.',license:'CC BY-NC-SA 4.0 · free open book',url:'https://openstax.org/details/books/astronomy-2e'},
 {shelf:'Universe',title:'LibreTexts Physics — Astronomy & Cosmology',by:'LibreTexts',level:'All levels',learn:'A whole library shelf: cosmology, relativity, quantum and particle physics books.',license:'CC BY-NC-SA · open library',url:'https://phys.libretexts.org/'},
 {shelf:'Physics',title:'University Physics Volume 1',by:'OpenStax',level:'University',learn:'Motion, energy, sound, oscillations and waves — how the physical world moves.',license:'CC BY-NC-SA 4.0 · free open book',url:'https://openstax.org/details/books/university-physics-volume-1'},
 {shelf:'Physics',title:'University Physics Volume 2',by:'OpenStax',level:'University',learn:'Heat, electricity, magnetism and circuits — the invisible forces.',license:'CC BY-NC-SA 4.0 · free open book',url:'https://openstax.org/details/books/university-physics-volume-2'},
 {shelf:'Physics',title:'University Physics Volume 3',by:'OpenStax',level:'University · frontier',learn:'Light, relativity, quantum physics and atoms — where reality gets strange.',license:'CC BY-NC-SA 4.0 · free open book',url:'https://openstax.org/details/books/university-physics-volume-3'},
 {shelf:'Physics',title:'College Physics 2e',by:'OpenStax',level:'Beginner friendly',learn:'All of physics with gentle mathematics. The best first physics book.',license:'CC BY-NC-SA 4.0 · free open book',url:'https://openstax.org/details/books/college-physics-2e'},
 {shelf:'Physics',title:'The Feynman Lectures on Physics',by:'Feynman · Leighton · Sands · Caltech',level:'Legendary',learn:'The most beautiful physics course ever taught. Free to read online at Caltech — link only, we copy nothing.',license:'Free to read online only · Caltech',url:'https://www.feynmanlectures.caltech.edu/'},
 {shelf:'Physics',title:'LibreTexts Physics Library',by:'LibreTexts',level:'All levels',learn:'Hundreds of open physics books: mechanics to quantum gravity roads.',license:'CC BY-NC-SA · open library',url:'https://phys.libretexts.org/'},
 {shelf:'Chemistry',title:'Chemistry 2e',by:'OpenStax',level:'University',learn:'Atoms, bonds, reactions, energy — the full chemistry story.',license:'CC BY-NC-SA 4.0 · free open book',url:'https://openstax.org/details/books/chemistry-2e'},
 {shelf:'Chemistry',title:'Chemistry: Atoms First 2e',by:'OpenStax · UConn',level:'Beginner friendly',learn:'Chemistry starting from the atom itself, step by step.',license:'CC BY-NC-SA 4.0 · free open book',url:'https://openstax.org/details/books/chemistry-atoms-first-2e'},
 {shelf:'Chemistry',title:'LibreTexts Chemistry Library',by:'LibreTexts',level:'All levels',learn:'Organic, inorganic, physical and analytical chemistry — a giant open shelf.',license:'CC BY-NC-SA · open library',url:'https://chem.libretexts.org/'},
 {shelf:'Mathematics',title:'Calculus Volume 1',by:'OpenStax',level:'University',learn:'Limits, derivatives, integrals — the mathematics of change.',license:'CC BY-NC-SA 4.0 · free open book',url:'https://openstax.org/details/books/calculus-volume-1'},
 {shelf:'Mathematics',title:'Calculus Volume 2',by:'OpenStax',level:'University',learn:'Integration, series and differential equations — change, deeper.',license:'CC BY-NC-SA 4.0 · free open book',url:'https://openstax.org/details/books/calculus-volume-2'},
 {shelf:'Mathematics',title:'Calculus Volume 3',by:'OpenStax',level:'University · frontier',learn:'Many dimensions: vectors, surfaces, and the math of space itself.',license:'CC BY-NC-SA 4.0 · free open book',url:'https://openstax.org/details/books/calculus-volume-3'},
 {shelf:'Mathematics',title:'Algebra and Trigonometry 2e',by:'OpenStax',level:'Beginner friendly',learn:'The foundation under all physics and engineering mathematics.',license:'CC BY-NC-SA 4.0 · free open book',url:'https://openstax.org/details/books/algebra-and-trigonometry-2e'},
 {shelf:'Mathematics',title:'LibreTexts Mathematics Library',by:'LibreTexts',level:'All levels',learn:'From pre-algebra to analysis and linear algebra — every road open.',license:'CC BY-NC-SA · open library',url:'https://math.libretexts.org/'}
];
const KNOW_LECTURERS=[
 {id:'3b1b',name:'3Blue1Brown',field:'Mathematics',why:'Grant Sanderson makes equations move like living pictures. Calculus and linear algebra become beautiful.',url:'https://www.youtube.com/channel/UCYO_jab_esuFRV4b17AJtAw'},
 {id:'pbs',name:'PBS Space Time',field:'Universe · frontier physics',why:'Astrophysicist Matt O’Dowd walks to the edge: black holes, quantum gravity, the end of time.',url:'https://www.youtube.com/channel/UC7_gcs09iThXybpVgjHZ_7g'},
 {id:'veritasium',name:'Veritasium',field:'Physics',why:'Real experiments that break your intuition, then rebuild it stronger.',url:'https://www.youtube.com/channel/UCHnyfMqiRRG1u-2MsSQLbXA'},
 {id:'kurzgesagt',name:'Kurzgesagt',field:'Science · universe',why:'The universe in simple words and impossible beauty. Awe, carefully researched.',url:'https://www.youtube.com/channel/UCsXVk37bltHxD1rDPwtNM8Q'},
 {id:'numberphile',name:'Numberphile',field:'Mathematics',why:'Real mathematicians, paper and pen, numbers with souls.',url:'https://www.youtube.com/channel/UCoxcjq-8xIDTYp3uz647V5A'},
 {id:'sixty',name:'Sixty Symbols',field:'Physics',why:'Professors at Nottingham explain quantum, particles and cosmic strings, face to face.',url:'https://www.youtube.com/channel/UCvBqzzvUBLCs8Y7Axb-jZew'},
 {id:'anton',name:'Anton Petrov',field:'New research · universe',why:'Almost every day: a new astronomy paper explained warmly, the morning it appears.',url:'https://www.youtube.com/channel/UCciQ8wFcVoIIMi-lfu8-cjQ'},
 {id:'profdave',name:'Professor Dave Explains',field:'Chemistry',why:'Full chemistry courses, clear and complete, from atoms to organic reactions.',url:'https://www.youtube.com/channel/UC0cd_-e49hZpWLH3UIwoWRA'},
 {id:'oct',name:'The Organic Chemistry Tutor',field:'Chemistry · mathematics',why:'Worked examples until it clicks: chemistry, physics, calculus, algebra.',url:'https://www.youtube.com/channel/UCEWpbFLzoYGPfuWUMFPSaoA'},
 {id:'khan',name:'Khan Academy',field:'Everything · foundation',why:'The gentle road under everything: math, physics, chemistry, step by step.',url:'https://www.youtube.com/channel/UC4a-Gbdw7vOaccHmFo40b9g'},
 {id:'ri',name:'The Royal Institution',field:'Frontier lectures',why:'Two centuries of great science lectures, still alive in London.',url:'https://www.youtube.com/channel/UCYeF244yNGuFefuFKqxIAXw'},
 {id:'wsf',name:'World Science Festival',field:'Frontier talks',why:'Brian Greene and the world’s scientists on stage: strings, time, mind, cosmos.',url:'https://www.youtube.com/channel/UCShHFwKyhcDo3g7hr4f1R8A'},
 {id:'mitocw',name:'MIT OpenCourseWare',field:'University courses',why:'Whole MIT courses free: physics, calculus, chemistry — the real lectures.',url:'https://www.youtube.com/@mitocw'},
 {id:'periodic',name:'Periodic Videos',field:'Chemistry · elements',why:'Every element, real in the laboratory, with the chemists who love them.',url:'https://www.youtube.com/@periodicvideos'}
];
/*KNOW-DATA-END*/

let knowShelf='All',knowPanelData=null,knowPanelPromise=null,knowQuery='',knowPanelError='';
function aiSourcesOn(){try{return localStorage.getItem('angi-ai-sources')==='1';}catch(e){return false;}}
function refreshSourcesBtn(){const b=$('aiSourcesBtn');if(!b)return;const on=aiSourcesOn();
 b.textContent=on?'🔭 Sources ON':'🔭 Sources OFF';b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');}
function toggleAISources(){const on=!aiSourcesOn();
 try{localStorage.setItem('angi-ai-sources',on?'1':'0');}catch(e){}
 refreshSourcesBtn();
 toast(on?'🔭 Sources ON — topic words go to Wikipedia, arXiv, OpenAlex, PubChem, NASA':'🔭 Sources OFF');}
async function knowledgeFetch(payload){
 const typed=($('chatCode')&&$('chatCode').value||'').replace(/[^a-zA-Z0-9-]/g,'').toLowerCase();
 const ctl=('AbortController' in window)?new AbortController():null;
 const to=ctl?setTimeout(()=>ctl.abort(),20000):null;
 try{const r=await fetch('/api/knowledge',{method:'POST',cache:'no-store',signal:ctl?ctl.signal:undefined,
   headers:{'Content-Type':'application/json','x-angi-code':typed||savedCode()},
   body:JSON.stringify(payload)});
  let d=null;try{d=await r.json();}catch(e){}
  if(!r.ok)throw new Error(r.status===401?'Open Our chat once with your code, then latest videos and research will load.':((d&&d.message)||'Sources could not be reached.'));
  return d;
 }finally{if(to)clearTimeout(to);}}
// Called by sendAI (app.js) only for normal asks / explicit Explain —
// never for Summarize-today. Returns {pack,links} or null (fail-soft).
async function aiFetchSources(prompt){
 try{const d=await knowledgeFetch({action:'search',query:String(prompt||'').slice(0,160)});
  if(!d||!d.pack)return null;
  return {pack:d.pack,links:(d.sources||[]).map(s=>({kind:s.kind,title:s.title,url:s.url,year:s.year||''}))};
 }catch(e){return null;}}
function aiRenderSourceLinks(div,links){
 if(!div||!links||!links.length)return;
 const box=document.createElement('div');box.className='aisources';
 const head=document.createElement('div');head.className='aisourceshead';head.textContent='🔭 Real sources';box.appendChild(head);
 for(const l of links.slice(0,9)){
  const a=document.createElement('a');a.href=l.url;a.target='_blank';a.rel='noopener';
  a.textContent=l.kind+(l.year?' · '+l.year:'')+' — '+l.title;box.appendChild(a);}
 div.appendChild(box);
 const msgs=$('aiMsgs');if(msgs)msgs.scrollTop=msgs.scrollHeight;}

function openKnowledge(){const p=$('knowPage');if(!p)return;p.hidden=false;angiPanelOpen('knowPage');
 requestAnimationFrame(()=>p.classList.add('open'));
 renderKnowledge();loadKnowledgePanel();}
function closeKnowledge(){const p=$('knowPage');if(!p)return;angiPanelClose('knowPage',()=>{
 const v=$('knowVideo');if(v){v.hidden=true;v.innerHTML='';}
 p.classList.remove('open');setTimeout(()=>{p.hidden=true;angiPanelsChanged();},320);});}
function knowSetShelf(s){knowShelf=s;renderKnowledge();}
function knowSearch(v){knowQuery=String(v||'').toLowerCase();renderKnowledgeGrid();}
async function loadKnowledgePanel(){
 if(knowPanelData)return knowPanelData;
 if(knowPanelPromise)return knowPanelPromise;
 knowPanelPromise=knowledgeFetch({action:'panel'}).then(d=>{knowPanelData=d;knowPanelError='';renderKnowledge();return d;})
  .catch(e=>{knowPanelError=String(e&&e.message||e);renderKnowledge();return null;}).finally(()=>{knowPanelPromise=null;});
 return knowPanelPromise;}
function knowLatest(id){const l=knowPanelData&&knowPanelData.lecturers&&knowPanelData.lecturers.find(x=>x.id===id);
 return l?l.latest:null;}
function knowCardBook(b,i){
 return '<article class="knowcard"><div class="knowkick">'+esc(b.shelf)+' · '+esc(b.level)+'</div>'
  +'<h3>'+esc(b.title)+'</h3><p class="knowby">'+esc(b.by)+'</p><p>'+esc(b.learn)+'</p>'
  +'<p class="knowlic">'+esc(b.license)+'</p><div class="knowbtns">'
  +'<a class="knowbtn main" href="'+esc(b.url)+'" target="_blank" rel="noopener">📖 Open book</a>'
  +'<button class="knowbtn" onclick="knowExplainBook('+i+')">✨ Explain simple</button></div></article>';}
function knowCardLecturer(l){
 const latest=knowLatest(l.id);
 let latestHtml='<p class="knowlic">Latest lecture loads from YouTube…</p>';
 if(!latest&&knowPanelError)latestHtml='<p class="knowlic">'+esc(knowPanelError)+' Channel link below still works.</p>';
 else if(knowPanelData&&!latest)latestHtml='<p class="knowlic">Latest lecture could not load — open the channel.</p>';
 if(latest)latestHtml='<button class="knowlatest" onclick="knowPlayVideo(\''+esc(latest.videoId)+'\')">'
   +(latest.thumb?'<img src="'+esc(latest.thumb)+'" alt="" loading="lazy">':'')
   +'<span><b>▶ Latest · '+esc(latest.published)+'</b>'+esc(latest.title)+'</span></button>';
 return '<article class="knowcard"><div class="knowkick">🎓 '+esc(l.field)+'</div>'
  +'<h3>'+esc(l.name)+'</h3><p>'+esc(l.why)+'</p>'+latestHtml
  +'<div class="knowbtns"><a class="knowbtn main" href="'+esc(l.url)+'" target="_blank" rel="noopener">▶ Channel</a>'
  +'<button class="knowbtn" onclick="knowAskLecturer(\''+esc(l.id)+'\')">✨ Ask AI</button></div></article>';}
function knowCardResearch(r,i){
 return '<article class="knowcard"><div class="knowkick">📰 arXiv preprint · '+esc(r.year||'')+' · not yet peer reviewed</div>'
  +'<h3>'+esc(r.title)+'</h3><p>'+esc((r.snippet||'').slice(0,280))+'…</p>'
  +'<div class="knowbtns"><a class="knowbtn main" href="'+esc(r.url)+'" target="_blank" rel="noopener">📄 Open paper</a>'
  +'<button class="knowbtn" onclick="knowExplainResearch('+i+')">✨ Explain simple</button></div></article>';}
function renderKnowledge(){
 const counts=$('knowCounts');
 if(counts)counts.textContent=KNOW_BOOKS.length+' open books · '+KNOW_LECTURERS.length+' lecturers · 5 live source roads';
 document.querySelectorAll('#knowShelves button').forEach(b=>b.classList.toggle('on',b.dataset.shelf===knowShelf));
 const apod=$('knowApod');const a=knowPanelData&&knowPanelData.apod;
 if(apod){if(a&&a.title){apod.hidden=false;
   apod.innerHTML=(a.img?'<img src="'+esc(a.img)+'" alt="NASA Astronomy Picture of the Day" loading="lazy">':'')
    +'<div><div class="knowkick">🪐 NASA picture of the day · '+esc(a.year||'')+'</div><h3>'+esc(a.title)+'</h3>'
    +'<p>'+esc((a.snippet||'').slice(0,320))+'</p>'
    +(a.credit?'<p class="knowlic">Credit: '+esc(a.credit)+'</p>':'')
    +'<a class="knowbtn main" href="'+esc(a.url)+'" target="_blank" rel="noopener">Open at NASA</a></div>';
  }else apod.hidden=true;}
 renderKnowledgeGrid();}
function renderKnowledgeGrid(){
 const grid=$('knowGrid');if(!grid)return;
 const q=knowQuery.trim();
 const match=x=>!q||JSON.stringify(x).toLowerCase().includes(q);
 let html='';
 const shelves=['Physics','Universe','Chemistry','Mathematics'];
 for(const shelf of shelves){
  if(knowShelf!=='All'&&knowShelf!==shelf)continue;
  const books=KNOW_BOOKS.map((b,i)=>({b,i})).filter(x=>x.b.shelf===shelf&&match(x.b));
  if(books.length)html+='<h2 class="knowh">'+esc(shelf)+'</h2>'+books.map(x=>knowCardBook(x.b,x.i)).join('');}
 if(knowShelf==='All'||knowShelf==='Lecturers'){
  const lecs=KNOW_LECTURERS.filter(match);
  if(lecs.length)html+='<h2 class="knowh">🎓 Lecturers — learn from the best alive</h2>'+lecs.map(knowCardLecturer).join('');}
 if(knowShelf==='All'||knowShelf==='New Research'){
  const research=(knowPanelData&&knowPanelData.research)||[];
  html+='<h2 class="knowh">📰 New research — this week at the frontier</h2>';
  html+=research.length?research.map(knowCardResearch).join('')
   :'<article class="knowcard"><p>'+(knowPanelData?'New papers could not load right now. Try again soon ✿':'Loading newest arXiv papers…')+'</p></article>';}
 grid.innerHTML=html||'<article class="knowcard"><p>Nothing found for that search ✿</p></article>';}
function knowPlayVideo(videoId){
 if(!/^[A-Za-z0-9_-]{6,20}$/.test(videoId))return;
 const v=$('knowVideo');if(!v)return;
 v.hidden=false;
 v.innerHTML='<button class="knowvideoclose" onclick="knowCloseVideo()" aria-label="Close video">✕</button>'
  +'<iframe src="https://www.youtube-nocookie.com/embed/'+videoId+'?rel=0" title="Lecture video" '
  +'allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>'
  +'<a class="knowbtn" href="https://www.youtube.com/watch?v='+videoId+'" target="_blank" rel="noopener">Open in YouTube</a>';
 v.scrollIntoView({behavior:'smooth',block:'start'});}
function knowCloseVideo(){const v=$('knowVideo');if(v){v.hidden=true;v.innerHTML='';}}
function knowExplainBook(i){const b=KNOW_BOOKS[i];if(!b)return;
 closeKnowledge();
 try{localStorage.setItem('angi-ai-sources','1');}catch(e){}
 refreshSourcesBtn();openAI();
 sendAI('Explain chapter 1 of the open book "'+b.title+'" ('+b.by+') in simple words. What will I learn, why is it beautiful, and what should I read first?',
  '✨ Explain '+b.title,{sources:true});}
function knowExplainResearch(i){const r=knowPanelData&&knowPanelData.research&&knowPanelData.research[i];if(!r)return;
 closeKnowledge();
 try{localStorage.setItem('angi-ai-sources','1');}catch(e){}
 refreshSourcesBtn();openAI();
 sendAI('Explain this new research paper in simple words: "'+r.title+'" ('+r.year+', arXiv preprint). What did they find, why does it matter, and what is not proven yet?',
  '✨ Explain new research',{sources:true});}
function knowAskLecturer(id){const l=KNOW_LECTURERS.find(x=>x.id===id);if(!l)return;
 closeKnowledge();
 try{localStorage.setItem('angi-ai-sources','1');}catch(e){}
 refreshSourcesBtn();openAI();
 sendAI('Tell me about the lecturer '+l.name+' ('+l.field+'). What should I watch first, and what will I understand after?',
  '✨ About '+l.name,{sources:true});}
document.addEventListener('DOMContentLoaded',refreshSourcesBtn);
