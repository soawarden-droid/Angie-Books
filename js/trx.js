// 🌱 Angi TRX (v162): suspension training for Angi — gentle full-body
// plan, exercise library with animated figures, angle-physics model,
// interval timer, YouTube coaches, private local log. English Angi only.
// Her body/health are hers: no assumptions, no promises, form first.
/*TRX-PURE-START*/
// Angle physics model: body angle to the floor (deg). More upright
// (75°) = light, near horizontal (15°) = heavy. Load share estimate
// 88·cos(θ)^1.3 — a teaching model, not a lab measure; research has
// no validated % prescription for suspension load yet (labelled in UI).
function trxLoadPct(angleDeg){
 const a=Math.max(10,Math.min(85,Number(angleDeg)||45));
 const pct=88*Math.pow(Math.cos(a*Math.PI/180),1.3);
 return Math.max(2,Math.min(92,Math.round(pct)));}
function trxLoadLabel(pct){
 if(pct<25)return '🌸 Gentle — warm-up / first weeks';
 if(pct<50)return '💪 Working — most training lives here';
 if(pct<70)return '🔥 Strong — form must stay perfect';
 return '⚡ Very hard — short sets, coach-level';}
// Interval timer state machine (pure): work/rest × rounds.
function trxTimerInit(workSec,restSec,rounds){
 return{phase:'ready',round:1,rounds:rounds||8,workSec:workSec||40,
  restSec:restSec==null?20:restSec,left:workSec||40,running:false};}
function trxTimerTick(s){ // one second
 if(!s.running||s.phase==='done')return s;
 s.left--;
 if(s.left>0)return s;
 if(s.phase==='work'){
  if(s.round>=s.rounds){s.phase='done';s.left=0;s.running=false;}
  else if(s.restSec>0){s.phase='rest';s.left=s.restSec;}
  else{s.round++;s.left=s.workSec;}
 }else if(s.phase==='rest'){s.round++;s.phase='work';s.left=s.workSec;}
 return s;}
function trxFmt(sec){sec=Math.max(0,Math.round(sec));
 return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}
// Next plan day in A→B→C rotation from log history.
function trxNextDay(log){
 const dates=Object.keys((log&&log.done)||{}).filter(k=>log.done[k]).sort();
 if(!dates.length)return 'A';
 const last=log.done[dates[dates.length-1]];
 return last==='A'?'B':last==='B'?'C':'A';}
// Local log shape (per phone only, never sent anywhere).
function trxLogEmpty(){return{done:{},checks:{},feel:{},notes:''};}
function trxLogParse(raw){
 try{const d=JSON.parse(raw||'null');
  if(!d||typeof d!=='object')return trxLogEmpty();
  const done={};for(const k in (d.done||{}))
   if(['A','B','C'].includes(d.done[k]))done[k]=d.done[k];
  const checks={};for(const k in (d.checks||{}))
   if(Array.isArray(d.checks[k]))checks[k]=d.checks[k].filter(x=>typeof x==='string').slice(0,20);
  const feel={};for(const k in (d.feel||{}))
   if([1,2,3].includes(d.feel[k]))feel[k]=d.feel[k];
  return{done:done,checks:checks,feel:feel,notes:String(d.notes||'').slice(0,500)};
 }catch(e){return trxLogEmpty();}}
function trxWeekCount(log,now){ // sessions in current Sun-start week
 const d=new Date(now||Date.now());const start=new Date(d);
 start.setDate(d.getDate()-d.getDay());start.setHours(0,0,0,0);
 let n=0;for(const k in log.done){const t=new Date(k+'T12:00:00');
  if(t>=start&&t<=d)n++;}
 return n;}
function trxStreakWeeks(log,now){ // consecutive weeks (incl. current if any) with ≥1 session
 const d=new Date(now||Date.now());
 const weekStart=x=>{const s=new Date(x);s.setDate(s.getDate()-s.getDay());
  s.setHours(0,0,0,0);return s.getTime();};
 const weeks=new Set(Object.keys(log.done).map(k=>weekStart(new Date(k+'T12:00:00'))));
 let cur=weekStart(d);
 if(!weeks.has(cur))cur-=7*864e5; // this week still open — count from last week
 let n=0;while(weeks.has(cur)){n++;cur-=7*864e5;}
 return n;}
/*TRX-PURE-END*/

let trxData=null,trxTab='today',trxCoaches=null,trxQuery='';
let trxExSel='row',trxAngle=55,trxAnim=null;
let trxTimer=trxTimerInit(40,20,8),trxTimerInt=null;

function trxLog(){try{return trxLogParse(localStorage.getItem('angi-trx-log-v1'));}
 catch(e){return trxLogEmpty();}}
function trxSaveLog(l){try{localStorage.setItem('angi-trx-log-v1',JSON.stringify(l));}catch(e){}}
function trxTodayKey(){const d=new Date();
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')
  +'-'+String(d.getDate()).padStart(2,'0');}

async function openTrx(){const p=$('trxPage');if(!p)return;p.hidden=false;angiPanelOpen('trxPage');
 requestAnimationFrame(()=>p.classList.add('open'));
 if(!trxData){try{trxData=await(await fetch('/data/trx.json')).json();}catch(e){}}
 renderTrx();loadTrxCoaches();}
function closeTrx(){const p=$('trxPage');if(!p)return;angiPanelClose('trxPage',()=>{
 trxStopAnim();trxTimerPause();
 const v=$('trxVideo');if(v){v.hidden=true;v.innerHTML='';}
 p.classList.remove('open');setTimeout(()=>{p.hidden=true;angiPanelsChanged();},320);});}
async function loadTrxCoaches(){
 if(trxCoaches)return;
 try{const d=await knowledgeFetch({action:'trx'});
  trxCoaches=(d&&d.coaches)||[];if(trxTab==='coaches')renderTrx();
 }catch(e){trxCoaches=[];}}
function trxSetTab(t){trxTab=t;trxStopAnim();renderTrx();}
function trxSearch(v){trxQuery=String(v||'').toLowerCase();renderTrx();}

function renderTrx(){
 document.querySelectorAll('#trxTabs button').forEach(b=>
  b.classList.toggle('on',b.dataset.tab===trxTab));
 const el=$('trxBody');if(!el)return;
 if(!trxData){el.innerHTML='<article class="knowcard"><p>Loading Angi TRX… 🌱</p></article>';return;}
 if(trxTab==='today')el.innerHTML=trxHtmlToday();
 else if(trxTab==='exercises')el.innerHTML=trxHtmlExercises();
 else if(trxTab==='angle')el.innerHTML=trxHtmlAngle();
 else if(trxTab==='timer')el.innerHTML=trxHtmlTimer();
 else if(trxTab==='coaches')el.innerHTML=trxHtmlCoaches();
 else if(trxTab==='log')el.innerHTML=trxHtmlLog();
 if(trxTab==='timer')trxTimerPaint();
 if(trxTab==='angle')trxAnglePaint();
 if(trxTab==='exercises'||trxTab==='angle')trxStartAnim();}
function trxSafetyHtml(){
 return '<article class="knowcard trxsafety"><div class="knowkick">🛡 Safety first, always</div>'
  +trxData.safety.map(s=>'<p>• '+esc(s)+'</p>').join('')+'</article>';}
function trxEx(id){return trxData.exercises.find(e=>e.id===id);}

function trxHtmlToday(){
 const log=trxLog();const nextKey=trxNextDay(log);
 const day=trxData.days.find(d=>d.key===nextKey)||trxData.days[0];
 const doneToday=log.done[trxTodayKey()];
 const checks=log.checks[trxTodayKey()]||[];
 let h='<div class="knowhero trxhero"><h1>🌱 Angi TRX<br><em>strong, calm, beautiful</em></h1>'
  +'<p>Three gentle full-body days a week, any days you choose. '
  +'Angle is your weight — walk feet to make it easy or hard. Form over reps, always.</p></div>';
 h+='<article class="knowcard trxtoday"><div class="knowkick">'
  +(doneToday?'✅ Done today — beautiful work, Angi'
    :'🌸 Next session · '+esc(day.minutes))
  +'</div><h3>'+esc(day.title)+'</h3><p>'+esc(day.focus)+'</p>'
  +'<p><b>Warm-up.</b> '+esc(day.warmup)+'</p>'
  +day.items.map(it=>{const e=trxEx(it[0]);const on=checks.includes(it[0]);
    return '<div class="trxitem"><button class="trxcheck'+(on?' on':'')
     +'" onclick="trxToggleCheck(\''+it[0]+'\')" aria-label="Mark done">'
     +(on?'✓':'')+'</button><button class="trxitemname" onclick="trxOpenExercise(\''
     +it[0]+'\')"><b>'+esc(e?e.name:it[0])+'</b><small>'+esc(it[1])
     +' · tap to see form</small></button></div>';}).join('')
  +'<p class="knowlic">'+esc(day.rest)+'</p>'
  +'<p><b>Cool-down.</b> '+esc(day.cooldown)+'</p>'
  +'<div class="knowbtns"><button class="knowbtn main" onclick="trxMarkDone(\''+day.key+'\')">'
  +(doneToday?'✅ Session done — tap to undo':'✅ Mark session done')+'</button>'
  +'<button class="knowbtn" onclick="trxSetTab(\'timer\')">⏱ Interval timer</button></div>'
  +'<p class="knowlic">This week: '+trxWeekCount(log)+' / 3 · streak '
  +trxStreakWeeks(log)+' week(s) · log lives only on this phone.</p></article>';
 h+='<h2 class="knowh">The 3 principles</h2>'
  +trxData.principles.map(p=>'<article class="knowcard"><div class="knowkick">'
   +esc(p.name)+'</div><p>'+esc(p.text)+'</p></article>').join('');
 h+='<article class="knowcard"><div class="knowkick">🔬 What research says</div>'
  +'<p>Six weeks of suspension training improved dynamic balance and core '
  +'endurance in healthy young women (2022 study). The moving straps ask your '
  +'deep core to work on every rep — start upright, grow the angle slowly.</p></article>';
 h+=trxSafetyHtml();
 return h;}
function trxToggleCheck(id){const log=trxLog();const k=trxTodayKey();
 const arr=log.checks[k]||[];
 log.checks[k]=arr.includes(id)?arr.filter(x=>x!==id):arr.concat(id);
 trxSaveLog(log);renderTrx();}
function trxMarkDone(dayKey){const log=trxLog();const k=trxTodayKey();
 if(log.done[k])delete log.done[k];else log.done[k]=dayKey;
 trxSaveLog(log);renderTrx();
 toast(log.done[k]?'💪 Session done. Strong and beautiful, Angi.':'Session unmarked');}
function trxOpenExercise(id){trxExSel=id;trxSetTab('exercises');}

// ---- Exercise library ----
function trxHtmlExercises(){
 const q=trxQuery.trim();
 const match=x=>!q||JSON.stringify(x).toLowerCase().includes(q);
 const e=trxEx(trxExSel)||trxData.exercises[0];
 let h='<div class="knowhero trxhero"><h1>Exercises 🌸</h1>'
  +'<p>Tap a move. Watch the figure, read the cues, start at the easy angle.</p>'
  +'<input id="trxSearch" type="search" placeholder="Search exercises…" value="'
  +esc(trxQuery)+'" oninput="trxSearch(this.value)" aria-label="Search exercises"></div>';
 h+='<article class="knowcard trxdetail"><div class="knowkick">'
  +esc(e.muscles)+' · straps '+esc(e.strap)+'</div><h3>'+esc(e.name)+'</h3>'
  +'<canvas id="trxExCanvas" class="trxcanvas" aria-label="Exercise animation"></canvas>'
  +'<p>'+esc(e.cues)+'</p>'
  +'<p><b>Beginner:</b> '+esc(e.beginner)+'</p>'
  +'<p><b>Harder:</b> '+esc(e.harder)+'</p>'
  +'<p class="knowlic">⚠ Common mistake: '+esc(e.mistake)+'</p></article>';
 h+=trxData.exercises.filter(match).map(x=>
  '<article class="knowcard"><div class="knowkick">'+esc(x.muscles)+'</div><h3>'
  +esc(x.name)+'</h3><p>'+esc(x.cues)+'</p>'
  +'<div class="knowbtns"><button class="knowbtn'+(x.id===trxExSel?' main':'')
  +'" onclick="trxOpenExercise(\''+x.id+'\')">▶ Watch figure</button></div></article>').join('');
 return h;}

// ---- Angle physics ----
function trxHtmlAngle(){
 return '<div class="knowhero trxhero"><h1>Angle physics ⚛️</h1>'
  +'<p>Your body is the weight. The angle decides how much of you the straps '
  +'must hold. Torque idea: gravity pulls your centre down, straps hold the rest.</p></div>'
  +'<article class="knowcard"><canvas id="trxAngleCanvas" class="trxcanvas" '
  +'aria-label="Body angle model"></canvas>'
  +'<label class="boxslider">Body angle to floor <b id="trxAngleVal">'+trxAngle+'°</b>'
  +'<input id="trxAngleRange" type="range" min="15" max="75" step="1" value="'+trxAngle
  +'" oninput="trxAnglePaint()"></label>'
  +'<div id="trxAngleOut" class="boxout"></div>'
  +'<p class="knowlic">Model estimate for learning — research has no validated '
  +'exact % for suspension load yet. Feel + form decide, not the number. '
  +'Walk feet forward = harder, backward = easier (for rows); reverse for presses.</p></article>'
  +trxSafetyHtml();}
function trxAnglePaint(){
 const r=$('trxAngleRange');if(r)trxAngle=parseInt(r.value,10)||55;
 const v=$('trxAngleVal');if(v)v.textContent=trxAngle+'°';
 const out=$('trxAngleOut');if(!out)return;
 const pct=trxLoadPct(trxAngle);
 out.innerHTML='<b>≈ '+pct+'% of bodyweight</b> on the straps · '+trxLoadLabel(pct)
  +'<div class="trxloadbar"><div style="width:'+pct+'%"></div></div>';}

// ---- Timer ----
function trxHtmlTimer(){
 return '<div class="knowhero trxhero"><h1>Interval timer ⏱</h1>'
  +'<p>Beginner rhythm 40 sec work · 20 sec rest. Bell + vibration. '
  +'Stop a set early if form breaks — that is wisdom, not weakness.</p></div>'
  +'<article class="knowcard boxtimer"><div id="trxTimerPhase">Ready</div>'
  +'<div id="trxTimerClock">0:40</div><div id="trxTimerRound">Round 1 / 8</div>'
  +'<div class="knowbtns" style="justify-content:center">'
  +'<button class="knowbtn main" id="trxTimerBtn" onclick="trxTimerToggle()">▶ Start</button>'
  +'<button class="knowbtn" onclick="trxTimerReset()">↺ Reset</button></div>'
  +'<div class="knowbtns" style="justify-content:center">'
  +'<button class="knowbtn" onclick="trxTimerSet(40,20)">40 / 20 beginner</button>'
  +'<button class="knowbtn" onclick="trxTimerSet(30,30)">30 / 30 gentle</button>'
  +'<button class="knowbtn" onclick="trxTimerSet(45,15)">45 / 15 strong</button>'
  +'<button class="knowbtn" onclick="trxTimerRounds(6)">6 rounds</button>'
  +'<button class="knowbtn" onclick="trxTimerRounds(8)">8 rounds</button>'
  +'<button class="knowbtn" onclick="trxTimerRounds(12)">12 rounds</button></div></article>'
  +trxSafetyHtml();}
function trxTimerSet(w,r){trxTimer=trxTimerInit(w,r,trxTimer.rounds);
 trxTimerPause();trxTimerPaint();}
function trxTimerRounds(n){trxTimer=trxTimerInit(trxTimer.workSec,trxTimer.restSec,n);
 trxTimerPause();trxTimerPaint();}
function trxTimerReset(){trxTimer=trxTimerInit(trxTimer.workSec,trxTimer.restSec,trxTimer.rounds);
 trxTimerPause();trxTimerPaint();}
function trxTimerToggle(){
 if(trxTimer.phase==='done')trxTimerReset();
 trxTimer.running=!trxTimer.running;
 if(trxTimer.running&&trxTimer.phase==='ready')trxTimer.phase='work';
 if(trxTimer.running){trxBell(1);
  trxTimerInt=setInterval(()=>{const before=trxTimer.phase;
   trxTimerTick(trxTimer);
   if(trxTimer.phase!==before||trxTimer.phase==='done')
    trxBell(trxTimer.phase==='done'?3:trxTimer.phase==='rest'?2:1);
   if(!trxTimer.running)trxTimerPause();
   trxTimerPaint();},1000);}
 else trxTimerPause();
 trxTimerPaint();}
function trxTimerPause(){if(trxTimerInt){clearInterval(trxTimerInt);trxTimerInt=null;}
 if(trxTimer)trxTimer.running=false;}
function trxTimerPaint(){
 const c=$('trxTimerClock');if(!c)return;
 c.textContent=trxFmt(trxTimer.left);
 $('trxTimerPhase').textContent=trxTimer.phase==='done'?'🌸 Finished — beautiful work, Angi'
  :trxTimer.phase==='rest'?'💧 Rest — breathe, shake arms, sip water'
  :trxTimer.phase==='work'?'💪 Work — slow reps, body one line':'Ready when you are';
 $('trxTimerRound').textContent='Round '+Math.min(trxTimer.round,trxTimer.rounds)
  +' / '+trxTimer.rounds;
 const b=$('trxTimerBtn');if(b)b.textContent=trxTimer.running?'⏸ Pause':'▶ Start';}
function trxBell(n){try{
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 const ctx=trxBell.ctx||(trxBell.ctx=new AC());
 for(let i=0;i<(n||1);i++){const o=ctx.createOscillator(),g=ctx.createGain();
  o.frequency.value=880;o.type='sine';
  g.gain.setValueAtTime(0.2,ctx.currentTime+i*0.32);
  g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+i*0.32+0.28);
  o.connect(g);g.connect(ctx.destination);
  o.start(ctx.currentTime+i*0.32);o.stop(ctx.currentTime+i*0.32+0.3);}
 if(navigator.vibrate)navigator.vibrate(n>1?[180,90,180]:180);
}catch(e){}}

// ---- Coaches ----
function trxLatest(id){const c=(trxCoaches||[]).find(x=>x.id===id);
 return c?c.latest:null;}
function trxHtmlCoaches(){
 const q=trxQuery.trim();
 const match=x=>!q||JSON.stringify(x).toLowerCase().includes(q);
 let h='<div class="knowhero trxhero"><h1>Coaches 🎓</h1>'
  +'<p>Best TRX teachers on YouTube. Watch form first, then train.</p>'
  +'<input id="trxSearch" type="search" placeholder="Search coaches…" value="'
  +esc(trxQuery)+'" oninput="trxSearch(this.value)" aria-label="Search coaches"></div>';
 h+='<div id="trxVideo" hidden></div>';
 h+=trxData.coaches.filter(match).map(c=>{
  const latest=trxLatest(c.id);
  let lh='<p class="knowlic">Latest video loads from YouTube…</p>';
  if(trxCoaches&&!latest)lh='<p class="knowlic">Latest video could not load — if you have not opened Our chat on this phone yet, open it once with your code, then come back. Channel link still works.</p>';
  if(latest)lh='<button class="knowlatest" onclick="trxPlayVideo(\''+esc(latest.videoId)+'\')">'
   +(latest.thumb?'<img src="'+esc(latest.thumb)+'" alt="" loading="lazy">':'')
   +'<span><b>▶ Latest · '+esc(latest.published)+'</b>'+esc(latest.title)+'</span></button>';
  return '<article class="knowcard"><div class="knowkick">🎓 '+esc(c.field)+'</div><h3>'
   +esc(c.name)+'</h3><p>'+esc(c.why)+'</p>'+lh
   +'<div class="knowbtns"><a class="knowbtn main" href="'+esc(c.url)
   +'" target="_blank" rel="noopener">▶ Channel</a></div></article>';}).join('');
 h+='<p class="knowfoot">Sources: '+trxData.sources.map(s=>
  '<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.name)+'</a> ('
  +esc(s.note)+')').join(' · ')+'</p>';
 return h;}
function trxPlayVideo(videoId){
 if(!/^[A-Za-z0-9_-]{6,20}$/.test(videoId))return;
 const v=$('trxVideo');if(!v)return;v.hidden=false;
 v.innerHTML='<button class="knowvideoclose" onclick="trxCloseVideo()" aria-label="Close video">✕</button>'
  +'<iframe src="https://www.youtube-nocookie.com/embed/'+videoId+'?rel=0" title="Coach video" '
  +'allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>'
  +'<a class="knowbtn" href="https://www.youtube.com/watch?v='+videoId
  +'" target="_blank" rel="noopener">Open in YouTube</a>';
 v.scrollIntoView({behavior:'smooth',block:'start'});}
function trxCloseVideo(){const v=$('trxVideo');if(v){v.hidden=true;v.innerHTML='';}}

// ---- Log ----
function trxHtmlLog(){
 const log=trxLog();const k=trxTodayKey();
 const total=Object.keys(log.done).length;
 const feel=log.feel[k]||0;
 const faces=[[1,'🌸 Easy'],[2,'💪 Good'],[3,'🔥 Hard']];
 let h='<div class="knowhero trxhero"><h1>My log 📈</h1>'
  +'<p>Only on this phone. Never sent to server or AI sources.</p></div>';
 h+='<article class="knowcard"><div class="knowkick">This week</div><h3>'
  +trxWeekCount(log)+' / 3 sessions</h3>'
  +'<p>Total sessions: '+total+' · streak '+trxStreakWeeks(log)+' week(s)'
  +' · next: Day '+trxNextDay(log)+'</p>'
  +'<p><b>How did your body feel today?</b></p>'
  +'<div class="knowbtns">'+faces.map(f=>
    '<button class="knowbtn'+(feel===f[0]?' main':'')+'" onclick="trxSetFeel('
    +f[0]+')">'+f[1]+'</button>').join('')+'</div>'
  +'<label class="boxslider">Notes — one thing you learned'
  +'<textarea id="trxNotes" rows="3" maxlength="500" '
  +'placeholder="Today my row felt strong…">'+esc(log.notes)+'</textarea></label>'
  +'<div class="knowbtns"><button class="knowbtn" onclick="trxSaveNotes()">Save notes</button>'
  +'<button class="knowbtn" onclick="trxSetTab(\'today\')">🌸 Today\'s session</button></div>'
  +'</article>'+trxSafetyHtml();
 return h;}
function trxSetFeel(n){const log=trxLog();log.feel[trxTodayKey()]=n;
 trxSaveLog(log);renderTrx();toast('Saved on this phone 🌸');}
function trxSaveNotes(){const log=trxLog();
 log.notes=String(($('trxNotes')||{}).value||'').slice(0,500);
 trxSaveLog(log);toast('Notes saved ✿');}

// ---- Animated figure (elegant ribbon figure, pattern per movement) ----
function trxStopAnim(){if(trxAnim){cancelAnimationFrame(trxAnim);trxAnim=null;}}
function trxStartAnim(){
 trxStopAnim();const t0=performance.now();
 const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const frame=now=>{
  const t=reduced?0.35:((now-t0)/2400)%1;
  const ph=0.5-0.5*Math.cos(t*Math.PI*2); // smooth 0→1→0
  if(trxTab==='exercises')trxDrawExercise(ph);
  if(trxTab==='angle')trxDrawAngle();
  if((trxTab==='exercises'||trxTab==='angle')&&!$('trxPage').hidden)
   trxAnim=requestAnimationFrame(frame);};
 trxAnim=requestAnimationFrame(frame);}
function trxCanvas(id){const c=$(id);if(!c)return null;
 const r=c.getBoundingClientRect();const dpr=Math.min(2,window.devicePixelRatio||1);
 const w=Math.max(280,Math.round(r.width)),h=230;
 if(c.width!==w*dpr){c.width=w*dpr;c.height=h*dpr;c.style.height=h+'px';}
 const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 return{ctx:ctx,w:w,h:h};}
function trxFigure(ctx,pts){ // pts: head,shoulder,hip,knee,foot,hand
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle='#f9a8d4';ctx.lineWidth=6;
 ctx.beginPath();ctx.moveTo(pts.shoulder[0],pts.shoulder[1]);
 ctx.lineTo(pts.hip[0],pts.hip[1]);ctx.lineTo(pts.knee[0],pts.knee[1]);
 ctx.lineTo(pts.foot[0],pts.foot[1]);ctx.stroke();
 ctx.strokeStyle='#fde68a';ctx.lineWidth=5;
 ctx.beginPath();ctx.moveTo(pts.shoulder[0],pts.shoulder[1]);
 ctx.lineTo(pts.hand[0],pts.hand[1]);ctx.stroke();
 ctx.fillStyle='#fff1f2';ctx.beginPath();
 ctx.arc(pts.head[0],pts.head[1],12,0,7);ctx.fill();
 ctx.fillStyle='#e11d48';ctx.beginPath();
 ctx.arc(pts.hand[0],pts.hand[1],7,0,7);ctx.fill();}
function trxStraps(ctx,ax,ay,hx,hy){
 ctx.strokeStyle='rgba(253,230,138,.95)';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(hx,hy);ctx.stroke();
 ctx.fillStyle='#fde68a';ctx.beginPath();ctx.arc(ax,ay,6,0,7);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.8)';ctx.font='800 10px system-ui';
 ctx.fillText('anchor',ax+9,ay+3);}
function trxGround(ctx,w,h){
 const g=h-26;ctx.strokeStyle='rgba(255,255,255,.28)';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(14,g);ctx.lineTo(w-14,g);ctx.stroke();return g;}
function trxDrawExercise(ph){
 const s=trxCanvas('trxExCanvas');if(!s)return;const{ctx,w,h}=s;
 ctx.clearRect(0,0,w,h);
 const g=trxGround(ctx,w,h);
 const e=trxEx(trxExSel)||trxData.exercises[0];
 const ax=w*0.78,ay=26; // anchor top right
 let pts,strapTo;
 if(e.pattern==='pull'){ // lean back, pull chest to hands
  const lean=0.55-0.38*ph; // body angle from vertical shrinks as she pulls up
  const foot=[w*0.30,g],hip=[foot[0]+Math.sin(lean)*62,g-58*Math.cos(lean)+14];
  const sh=[hip[0]+Math.sin(lean)*56,hip[1]-56*Math.cos(lean)];
  const hand=[sh[0]+34+26*(1-ph),sh[1]+6];
  pts={head:[sh[0]+8,sh[1]-16],shoulder:sh,hip:hip,
   knee:[(foot[0]+hip[0])/2,(foot[1]+hip[1])/2],foot:foot,hand:hand};
  strapTo=hand;
 }else if(e.pattern==='push'){ // lean forward, press away
  const lean=0.5-0.34*ph;
  const foot=[w*0.26,g],hip=[foot[0]+Math.sin(lean)*62,g-58*Math.cos(lean)+14];
  const sh=[hip[0]+Math.sin(lean)*56,hip[1]-56*Math.cos(lean)];
  const hand=[sh[0]+26+34*ph,sh[1]+10];
  pts={head:[sh[0]+10,sh[1]-15],shoulder:sh,hip:hip,
   knee:[(foot[0]+hip[0])/2,(foot[1]+hip[1])/2],foot:foot,hand:hand};
  strapTo=hand;
 }else if(e.pattern==='squat'){
  const drop=52*ph,foot=[w*0.42,g];
  const hip=[foot[0]-6,g-72+drop],sh=[hip[0]+16,hip[1]-54+drop*0.25];
  const hand=[sh[0]+52,sh[1]+16];
  pts={head:[sh[0]+4,sh[1]-17],shoulder:sh,hip:hip,
   knee:[foot[0]+26,g-38+drop*0.55],foot:foot,hand:hand};
  strapTo=hand;
 }else if(e.pattern==='lunge'){
  const drop=44*ph,foot=[w*0.40,g];
  const hip=[foot[0]+4,g-76+drop],sh=[hip[0]+8,hip[1]-56];
  const hand=[sh[0]+48,sh[1]+18];
  pts={head:[sh[0]+3,sh[1]-17],shoulder:sh,hip:hip,
   knee:[foot[0]+24,g-40+drop*0.5],foot:foot,hand:hand};
  strapTo=hand;
  ctx.strokeStyle='rgba(249,168,212,.55)';ctx.lineWidth=5;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(hip[0],hip[1]);
  ctx.lineTo(foot[0]-52,g-26+drop*0.4);ctx.lineTo(foot[0]-78,g-6);ctx.stroke();
 }else{ // floor: plank / pike / hamstring / atomic — feet in cradles
  const lift=e.id==='pike'||e.id==='atomic'?46*ph:e.id==='hamcurl'?26:8;
  const sh=[w*0.24,g-58],hip=[w*0.48,g-52-lift];
  const knee=e.id==='hamcurl'?[w*0.62,g-64-14*ph]:[w*0.64,g-46-lift*0.55];
  const foot=[w*0.80,g-40-(e.id==='hamcurl'?10*ph:0)];
  pts={head:[sh[0]-14,sh[1]-8],shoulder:sh,hip:hip,knee:knee,foot:foot,
   hand:[sh[0]+2,g-2]};
  strapTo=foot;
 }
 trxStraps(ctx,ax,ay,strapTo[0],strapTo[1]);
 trxFigure(ctx,pts);
 ctx.fillStyle='rgba(255,241,242,.85)';ctx.font='800 11px system-ui';
 ctx.fillText(e.name+' · straps '+e.strap,16,22);}
function trxDrawAngle(){
 const s=trxCanvas('trxAngleCanvas');if(!s)return;const{ctx,w,h}=s;
 ctx.clearRect(0,0,w,h);
 const g=trxGround(ctx,w,h);
 const rad=trxAngle*Math.PI/180;
 const foot=[w*0.30,g];
 const len=150;
 const sh=[foot[0]+Math.cos(rad)*len,g-Math.sin(rad)*len];
 const hip=[foot[0]+Math.cos(rad)*len*0.52,g-Math.sin(rad)*len*0.52];
 const hand=[sh[0]+40,sh[1]+4];
 // angle arc + label
 ctx.strokeStyle='rgba(125,211,252,.8)';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(foot[0],g,52,-rad,0);ctx.stroke();
 ctx.fillStyle='#7dd3fc';ctx.font='900 13px system-ui';
 ctx.fillText(trxAngle+'°',foot[0]+56,g-12);
 trxStraps(ctx,w*0.84,24,hand[0],hand[1]);
 trxFigure(ctx,{head:[sh[0]+10,sh[1]-14],shoulder:sh,hip:hip,
  knee:[(foot[0]+hip[0])/2,(foot[1]+hip[1])/2],foot:foot,hand:hand});
 // gravity arrow from centre
 const cx=(foot[0]+sh[0])/2,cy=(g+sh[1])/2;
 ctx.strokeStyle='#f0abfc';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx,cy+42);ctx.stroke();
 ctx.beginPath();ctx.moveTo(cx-6,cy+34);ctx.lineTo(cx,cy+46);
 ctx.lineTo(cx+6,cy+34);ctx.stroke();
 ctx.fillStyle='#f0abfc';ctx.font='800 11px system-ui';
 ctx.fillText('gravity',cx+9,cy+30);
 ctx.fillStyle='rgba(255,241,242,.9)';ctx.font='900 14px system-ui';
 ctx.fillText('≈ '+trxLoadPct(trxAngle)+'% on straps',16,24);}

if(typeof module!=='undefined'&&module.exports){
 module.exports={trxLoadPct,trxLoadLabel,trxTimerInit,trxTimerTick,trxFmt,
  trxNextDay,trxLogEmpty,trxLogParse,trxWeekCount,trxStreakWeeks};}
