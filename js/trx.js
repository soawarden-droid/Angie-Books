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
// ---- Realistic skeleton engine (v164) ----
// Joints in body units, y up, floor y=0. Proportions: thigh .43,
// shin .42, torso hip->shoulder .58, neck+head .24, arm .30+.28.
// Researched form: row/press/curl/Y body = one straight plank line
// head-hips-heels, arms straight to handles at start, straps straight
// handle->anchor (TRX official exercise guide + 12-week plan, 2026-12-27).
function trxV(x,y){return[x,y];}
function trxAdd(a,b){return[a[0]+b[0],a[1]+b[1]];}
function trxSub(a,b){return[a[0]-b[0],a[1]-b[1]];}
function trxMul(a,k){return[a[0]*k,a[1]*k];}
function trxLerp(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
function trxUnit(a){const l=Math.hypot(a[0],a[1])||1;return[a[0]/l,a[1]/l];}
function trxDist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
// Two-bone IK: joint between A and B with segment lengths l1,l2.
// bend=+1 puts joint on left of A->B, -1 on right (screen y up).
function trxIK(a,b,l1,l2,bend){
 const d=Math.min(trxDist(a,b),l1+l2-0.001);
 const dir=trxUnit(trxSub(b,a));
 const x=(l1*l1-l2*l2+d*d)/(2*d);
 const h=Math.sqrt(Math.max(0,l1*l1-x*x));
 const perp=[-dir[1]*bend,dir[0]*bend];
 return trxAdd(trxAdd(a,trxMul(dir,x)),trxMul(perp,h));}
function trxLevelAngle(level){return level==='pro'?40:level==='inter'?55:70;}
function trxLevelDepth(level){return level==='pro'?1:level==='inter'?0.85:0.6;}
// Standing lean-back plank (row/curl/Y): feet near anchor, head away,
// body straight at theta to floor. Facing anchor (+x).
function trxLeanBack(thetaDeg){
 const th=thetaDeg*Math.PI/180;
 const dir=[-Math.cos(th),Math.sin(th)]; // foot -> head
 const foot=[1.55,0],anchor=[2.62,1.98];
 const hip=trxAdd(foot,trxMul(dir,0.85));
 const shoulder=trxAdd(hip,trxMul(dir,0.58));
 const head=trxAdd(shoulder,trxMul(dir,0.20));
 const knee=trxAdd(foot,trxMul(dir,0.43));
 return{foot:foot,hip:hip,shoulder:shoulder,head:head,knee:knee,
  anchor:anchor,dir:dir};}
// Standing lean-forward plank (press/triceps): anchor behind (-x),
// body straight leaning into hands (+x).
function trxLeanFwd(thetaDeg){
 const th=thetaDeg*Math.PI/180;
 const dir=[Math.cos(th),Math.sin(th)];
 const foot=[0.95,0],anchor=[0.02,2.08];
 const hip=trxAdd(foot,trxMul(dir,0.85));
 const shoulder=trxAdd(hip,trxMul(dir,0.58));
 const head=trxAdd(shoulder,trxMul(dir,0.20));
 const knee=trxAdd(foot,trxMul(dir,0.43));
 return{foot:foot,hip:hip,shoulder:shoulder,head:head,knee:knee,
  anchor:anchor,dir:dir};}
function trxSkeleton(id,ph,level){
 ph=id==='angle'?Math.max(25,Math.min(80,Number(ph)||60))
  :Math.max(0,Math.min(1,Number(ph)||0));
 const ang=trxLevelAngle(level),depth=trxLevelDepth(level);
 let s;
 if(id==='row'||id==='angle'){
  const pull=id==='angle'?0:ph; // angle tab: ph carries slider degrees
  s=trxLeanBack(id==='angle'?ph:ang+16*depth*pull);
  const handStart=trxAdd(s.shoulder,
   trxMul(trxUnit(trxSub(s.anchor,s.shoulder)),0.58));
  const handEnd=trxAdd(s.shoulder,[0.30,-0.30]); // handles to lower ribs
  s.hand=trxLerp(handStart,handEnd,pull);
  s.elbow=trxIK(s.shoulder,s.hand,0.30,0.28,-1);
  s.strapTo=s.hand;
 }else if(id==='curl'){
  s=trxLeanBack(ang);
  s.elbow=trxAdd(s.shoulder,[0.40,0.20]); // elbows high, still
  const handStart=trxAdd(s.elbow,
   trxMul(trxUnit(trxSub(s.anchor,s.elbow)),0.28));
  const handEnd=trxAdd(s.head,[0.20,0.10]); // hands to temples
  s.hand=trxLerp(handStart,handEnd,ph);
  s.strapTo=s.hand;
 }else if(id==='yfly'){
  s=trxLeanBack(ang);
  const handStart=trxAdd(s.shoulder,
   trxMul(trxUnit(trxSub(s.anchor,s.shoulder)),0.58));
  const handEnd=trxAdd(s.shoulder,[0.34,0.47]); // straight arm Y overhead
  s.hand=trxLerp(handStart,handEnd,ph);
  s.elbow=trxLerp(s.shoulder,s.hand,0.52);
  s.strapTo=s.hand;
 }else if(id==='chestpress'){
  s=trxLeanFwd(ang-4*depth*ph);
  const handStart=trxAdd(s.shoulder,[0.55,0.02]);
  const handEnd=trxAdd(s.shoulder,[0.30,-0.10]); // chest between hands
  s.hand=trxLerp(handStart,handEnd,ph);
  s.elbow=trxIK(s.shoulder,s.hand,0.30,0.28,-1); // elbows ~45° to ribs
  s.strapTo=s.hand;
 }else if(id==='triceps'){
  s=trxLeanFwd(ang);
  s.elbow=trxAdd(s.shoulder,[0.36,0.24]); // elbows point forward, still
  const handStart=trxAdd(s.head,[0.22,0.08]); // hands by forehead
  const handEnd=trxAdd(s.elbow,[0.24,0.15]); // arms straighten forward-up
  s.hand=trxLerp(handStart,handEnd,ph);
  s.strapTo=s.hand;
 }else if(id==='squat'){
  const d=depth*ph;
  s={anchor:[2.62,1.98],foot:[1.30,0],
   hip:trxLerp([1.28,0.86],[0.98,0.50],d),
   knee:trxLerp([1.32,0.44],[1.46,0.42],d), // knees track over toes
   shoulder:trxLerp([1.32,1.44],[1.20,1.04],d)};
  s.head=trxAdd(s.shoulder,
   trxMul(trxUnit(trxSub(s.shoulder,s.hip)),0.20));
  s.hand=trxAdd(s.shoulder,[0.52,0.10]); // arms straight, light balance
  s.elbow=trxLerp(s.shoulder,s.hand,0.52);
  s.strapTo=s.hand;
 }else if(id==='lunge'){
  const d=depth*ph;
  s={anchor:[0.22,1.95],foot:[1.30,0], // front foot
   hip:trxLerp([1.34,0.88],[1.28,0.58],d),
   knee:trxLerp([1.36,0.45],[1.52,0.42],d),
   shoulder:trxLerp([1.38,1.46],[1.34,1.16],d),
   knee2:trxLerp([0.92,0.46],[0.88,0.30],d), // rear knee drops down
   foot2:[0.48,0.52]}; // rear foot in cradle
  s.head=trxAdd(s.shoulder,[0.02,0.20]);
  s.hand=trxAdd(s.hip,[0.10,-0.02]); // hands on hips, straps hold rear foot
  s.elbow=trxAdd(s.shoulder,[-0.16,-0.30]);
  s.strapTo=s.foot2;
 }else if(id==='hamcurl'){
  const d=depth*ph;
  s={anchor:[2.78,1.80],head:[0.48,0.15],shoulder:[0.74,0.17],
   hip:[1.32,0.44], // bridge stays high
   knee:trxLerp([1.92,0.42],[1.74,0.68],d), // heels drag to glutes
   foot:trxLerp([2.48,0.44],[2.10,0.44],d),
   hand:[0.92,0.03],elbow:[0.80,0.05]};
  s.strapTo=s.foot;
 }else if(id==='plank'||id==='pike'||id==='atomic'){
  let dip=0,tuck=0,pike=0;
  if(id==='pike')pike=depth*ph;
  if(id==='atomic'){dip=Math.sin(Math.min(ph,0.5)/0.5*Math.PI)*0.16*depth;
   tuck=Math.max(0,ph-0.45)/0.55*depth;}
  s={anchor:[2.85,1.80],hand:[0.72,0.02],elbow:[0.74,0.30],
   shoulder:[0.78,0.62-dip],
   hip:trxLerp([1.44,0.58-dip*0.7],[1.30,1.22],pike),
   knee:trxLerp(trxLerp([1.96,0.52],[1.84,0.86],pike),[1.58,0.44],tuck),
   foot:trxLerp([2.48,0.48],[1.98,0.42],tuck)};
  s.head=trxAdd(s.shoulder,[-0.20,0.04]);
  s.strapTo=s.foot;
 }else if(id==='fallout'){
  s=trxLeanFwd(ang-6*depth*ph);
  const handStart=trxAdd(s.shoulder,[0.55,0.05]);
  const handEnd=trxAdd(s.shoulder,[0.42,0.42]); // reach overhead, one line
  s.hand=trxLerp(handStart,handEnd,ph);
  s.elbow=trxLerp(s.shoulder,s.hand,0.52);
  s.strapTo=s.hand;
 }else if(id==='bridge'){
  s={anchor:[2.78,1.80],head:[0.48,0.15],shoulder:[0.74,0.17],
   hip:trxLerp([1.32,0.22],[1.32,0.46],depth*ph),
   knee:[1.92,0.42],foot:[2.48,0.44],hand:[0.92,0.03],elbow:[0.80,0.05]};
  s.strapTo=s.foot;
 }else{ // unknown id: gentle row pose
  return trxSkeleton('row',ph,level);
 }
 s.com=trxLerp(s.hip,s.shoulder,0.45);
 return s;}

// ---- Weekly schedule: 3 training days, rest between (v164) ----
// Default Mon/Wed/Fri (JS weekday 1/3/5); she can change days in app.
function trxDefaultDays(){return[1,3,5];}
function trxCleanDays(v){
 const a=Array.isArray(v)?v.filter(x=>Number.isInteger(x)&&x>=0&&x<=6):[];
 const uniq=[...new Set(a)].sort((x,y)=>x-y);
 return uniq.length===3?uniq:trxDefaultDays();}
function trxKabulWeekday(now){
 try{const s=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kabul',
  weekday:'short'}).format(now||new Date());
  return['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(s);
 }catch(e){return (now||new Date()).getDay();}}
function trxWeekParity(now){ // alternates 0/1 each week for variation B
 const d=now||new Date();
 const days=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
 return Math.abs(Math.floor(days/7))%2;}
// weekday -> {type:'training',dayKey:'A'|'B'|'C',variation} or rest+next
function trxPlanForWeekday(chosen,weekday,variation){
 const days=trxCleanDays(chosen);
 const idx=days.indexOf(weekday);
 if(idx>=0)return{type:'training',dayKey:'ABC'[idx],variation:variation||0,
  weekday:weekday};
 let next=null;
 for(let i=1;i<=7;i++){const w=(weekday+i)%7;
  if(days.includes(w)){next={weekday:w,inDays:i,
   dayKey:'ABC'[days.indexOf(w)]};break;}}
 return{type:'rest',weekday:weekday,next:next,variation:variation||0};}
/*TRX-PURE-END*/

let trxData=null,trxTab='today',trxCoaches=null,trxQuery='';
let trxExSel='row',trxAngle=60,trxAnim=null,trxLevel='beginner';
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
 const log=trxLog();const chosen=trxChosenDays();
 const wd=trxKabulWeekday();const variation=trxWeekParity();
 const plan=trxPlanForWeekday(chosen,wd,variation);
 const dayNames=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
 const doneToday=log.done[trxTodayKey()];
 const checks=log.checks[trxTodayKey()]||[];
 let h='<div class="knowhero trxhero"><h1>🌱 Angi TRX<br><em>strong, calm, beautiful</em></h1>'
  +'<p>Three training days a week, rest between — like a real club. '
  +'Each training day has different exercises. Next week, variation B.</p></div>';
 // chosen days picker
 h+='<article class="knowcard"><div class="knowkick">📅 My 3 training days · tap to change</div>'
  +'<div class="knowbtns">'+[1,2,3,4,5,6,0].map(w=>
    '<button class="knowbtn'+(chosen.includes(w)?' main':'')
    +'" onclick="trxToggleDay('+w+')">'+dayNames[w].slice(0,3)
    +(chosen.includes(w)?' 🌱':'')+'</button>').join('')+'</div>'
  +'<p class="knowlic">Today is '+dayNames[wd]+' (Kabul). Rest days never break your streak.</p></article>';
 if(plan.type==='rest'){
  const nd=trxData.days.find(d=>d.key===plan.next.dayKey);
  h+='<article class="knowcard trxtoday"><div class="knowkick">🌙 Rest &amp; recover · '
   +dayNames[wd]+'</div><h3>No TRX today, Angi</h3>'
   +'<p>Muscles grow on rest days. Gentle walk, easy stretch, water, sleep — '
   +'that is training too.</p>'
   +'<p>Next session: <b>'+dayNames[plan.next.weekday]+'</b> (in '+plan.next.inDays
   +' day'+(plan.next.inDays>1?'s':'')+') · '+esc(nd?nd.title:plan.next.dayKey)+'</p>'
   +'<p class="knowlic">This week: '+trxWeekCount(log)+' / 3 sessions · streak '
   +trxStreakWeeks(log)+' week(s)</p></article>';
 }else{
  const day=trxData.days.find(d=>d.key===plan.dayKey)||trxData.days[0];
  const items=variation&&day.itemsAlt?day.itemsAlt:day.items;
  h+='<article class="knowcard trxtoday"><div class="knowkick">'
   +(doneToday?'✅ Done today — beautiful work, Angi'
     :'🌸 Training today · '+dayNames[wd]+' · '+esc(day.minutes)
      +(variation?' · variation B':''))
   +'</div><h3>'+esc(day.title)+'</h3><p>'+esc(day.focus)+'</p>'
   +'<p><b>Warm-up.</b> '+esc(day.warmup)+'</p>'
   +items.map(it=>{const e=trxEx(it[0]);const on=checks.includes(it[0]);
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
 }
 h+='<h2 class="knowh">The 3 principles</h2>'
  +trxData.principles.map(p=>'<article class="knowcard"><div class="knowkick">'
   +esc(p.name)+'</div><p>'+esc(p.text)+'</p></article>').join('');
 h+='<article class="knowcard"><div class="knowkick">🔬 What research says</div>'
  +'<p>Six weeks of suspension training improved dynamic balance and core '
  +'endurance in healthy young women (2022 study). Progress like TRX teaches: '
  +'clean reps first, then angle, then tempo, then harder variation.</p></article>';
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
function trxSetLevel(l){trxLevel=l;renderTrx();}
function trxChosenDays(){try{return trxCleanDays(
 JSON.parse(localStorage.getItem('angi-trx-days')||'null'));}
 catch(e){return trxDefaultDays();}}
function trxToggleDay(w){let days=trxChosenDays();
 if(days.includes(w)){if(days.length<=3){toast('Keep 3 training days 🌱 tap a new day to swap');return;}
  days=days.filter(x=>x!==w);}
 else{days=days.concat(w).sort((a,b)=>a-b);
  if(days.length>3)days=days.filter(x=>x!==days.find(x=>x!==w));}
 try{localStorage.setItem('angi-trx-days',JSON.stringify(days));}catch(e){}
 renderTrx();}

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
  +'<div class="knowbtns">'+[['beginner','🌱 Beginner'],['inter','🌿 Intermediate'],['pro','🔥 Pro']]
    .map(l=>'<button class="knowbtn'+(trxLevel===l[0]?' main':'')
     +'" onclick="trxSetLevel(\''+l[0]+'\')">'+l[1]+'</button>').join('')+'</div>'
  +(e.levels&&e.levels[trxLevel]
    ?'<p><b>'+esc(e.levels[trxLevel].setup)+'</b> · '+esc(e.levels[trxLevel].reps)
     +' · tempo '+esc(e.levels[trxLevel].tempo)+'</p><p>'+esc(e.levels[trxLevel].note)+'</p>':'')
  +'<p>'+esc(e.cues)+'</p>'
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
  +'<input id="trxAngleRange" type="range" min="30" max="75" step="1" value="'+trxAngle
  +'" oninput="trxAnglePaint()"></label>'
  +'<div class="trxzones"><span class="zpro">🔥 Pro<br>30–45°</span>'
  +'<span class="zinter">🌿 Intermediate<br>45–60°</span>'
  +'<span class="zbeg">🌱 Beginner<br>65–75°</span></div>'
  +'<p class="knowlic">Real TRX row pose: feet near anchor, body one straight '
  +'line head–hips–heels, arms straight to handles. More upright = easier.</p>'
  +'<div id="trxAngleOut" class="boxout"></div>'
  +'<p class="knowlic">Model estimate for learning — research has no validated '
  +'exact % for suspension load yet. Feel + form decide, not the number. '
  +'Walk feet forward = harder, backward = easier (for rows); reverse for presses.</p></article>'
  +trxSafetyHtml();}
function trxAnglePaint(){
 const r=$('trxAngleRange');if(r)trxAngle=parseInt(r.value,10)||60;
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

// ---- Animated realistic figure (v164 skeleton engine) ----
function trxStopAnim(){if(trxAnim){cancelAnimationFrame(trxAnim);trxAnim=null;}}
function trxStartAnim(){
 trxStopAnim();const t0=performance.now();
 const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const frame=now=>{
  const t=reduced?0.35:((now-t0)/2800)%1;
  const ph=0.5-0.5*Math.cos(t*Math.PI*2); // smooth 0→1→0
  if(trxTab==='exercises')trxDrawExercise(ph);
  if(trxTab==='angle')trxDrawAngle();
  if((trxTab==='exercises'||trxTab==='angle')&&!$('trxPage').hidden)
   trxAnim=requestAnimationFrame(frame);};
 trxAnim=requestAnimationFrame(frame);}
function trxCanvas(id){const c=$(id);if(!c)return null;
 const r=c.getBoundingClientRect();const dpr=Math.min(2,window.devicePixelRatio||1);
 const w=Math.max(280,Math.round(r.width)),h=250;
 if(c.width!==w*dpr){c.width=w*dpr;c.height=h*dpr;c.style.height=h+'px';}
 const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 return{ctx:ctx,w:w,h:h};}
// Map body units (x 0..3.1, y up, floor 0) to canvas pixels.
function trxMap(w,h){
 const unit=Math.min(w/3.25,(h-58)/2.05);
 const ox=(w-unit*3.1)/2,gy=h-30;
 return{p:function(pt){return[ox+pt[0]*unit,gy-pt[1]*unit];},
  unit:unit,gy:gy};}
function trxLimb(ctx,a,b,width,color){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}
function trxDrawSkeleton(ctx,w,h,s,label){
 const m=trxMap(w,h),P=m.p,u=m.unit;
 // floor
 ctx.strokeStyle='rgba(255,255,255,.28)';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(12,m.gy);ctx.lineTo(w-12,m.gy);ctx.stroke();
 // strap: straight handle/cradle -> anchor, anchor mount
 const anchor=P(s.anchor),strapTo=P(s.strapTo);
 ctx.strokeStyle='rgba(253,230,138,.95)';ctx.lineWidth=3;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(anchor[0],anchor[1]);
 ctx.lineTo(strapTo[0],strapTo[1]);ctx.stroke();
 ctx.fillStyle='#fde68a';ctx.beginPath();
 ctx.arc(anchor[0],anchor[1],6,0,7);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.8)';ctx.font='800 10px system-ui';
 ctx.fillText('anchor',anchor[0]+9,anchor[1]+3);
 const sh=P(s.shoulder),hip=P(s.hip),knee=P(s.knee),foot=P(s.foot);
 const elbow=P(s.elbow),hand=P(s.hand),head=P(s.head);
 // far leg (dim, slight offset) or rear leg for lunge
 if(s.foot2){trxLimb(ctx,hip,P(s.knee2),0.085*u,'rgba(249,168,212,.5)');
  trxLimb(ctx,P(s.knee2),P(s.foot2),0.07*u,'rgba(249,168,212,.5)');}
 else{const off=[-0.05*u,0];
  trxLimb(ctx,[hip[0]+off[0],hip[1]],[knee[0]+off[0],knee[1]],
   0.085*u,'rgba(249,168,212,.38)');
  trxLimb(ctx,[knee[0]+off[0],knee[1]],[foot[0]+off[0],foot[1]],
   0.07*u,'rgba(249,168,212,.38)');}
 // near leg: thigh + shin, foot flat/toe
 trxLimb(ctx,hip,knee,0.105*u,'#f9a8d4');
 trxLimb(ctx,knee,foot,0.085*u,'#f9a8d4');
 ctx.strokeStyle='#fff1f2';ctx.lineWidth=0.05*u;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(foot[0]-0.07*u,foot[1]);
 ctx.lineTo(foot[0]+0.13*u,foot[1]);ctx.stroke();
 // torso: thick, hip -> shoulder
 trxLimb(ctx,hip,sh,0.16*u,'#f472b6');
 // far arm dim
 trxLimb(ctx,[sh[0]-0.04*u,sh[1]],[elbow[0]-0.04*u,elbow[1]],
  0.07*u,'rgba(253,230,138,.4)');
 trxLimb(ctx,[elbow[0]-0.04*u,elbow[1]],[hand[0]-0.04*u,hand[1]],
  0.06*u,'rgba(253,230,138,.4)');
 // near arm: upper + forearm, handle grip
 trxLimb(ctx,sh,elbow,0.085*u,'#fde68a');
 trxLimb(ctx,elbow,hand,0.072*u,'#fde68a');
 ctx.fillStyle='#e11d48';ctx.beginPath();
 ctx.arc(hand[0],hand[1],0.055*u,0,7);ctx.fill();
 // neck + head attached, hair bun
 const neck=P(trxLerp(s.shoulder,s.head,0.45));
 trxLimb(ctx,sh,neck,0.09*u,'#fff1f2');
 ctx.fillStyle='#fff1f2';ctx.beginPath();
 ctx.arc(head[0],head[1],0.12*u,0,7);ctx.fill();
 ctx.fillStyle='#9d174d';ctx.beginPath();
 ctx.arc(head[0]-0.07*u,head[1]-0.09*u,0.055*u,0,7);ctx.fill();
 if(label){ctx.fillStyle='rgba(255,241,242,.9)';
  ctx.font='800 11px system-ui';ctx.fillText(label,14,20);}
 return m;}
function trxDrawExercise(ph){
 const s0=trxCanvas('trxExCanvas');if(!s0)return;const{ctx,w,h}=s0;
 ctx.clearRect(0,0,w,h);
 const e=trxEx(trxExSel)||trxData.exercises[0];
 const sk=trxSkeleton(e.id,ph,trxLevel);
 trxDrawSkeleton(ctx,w,h,sk,e.name+' · straps '+e.strap);}
function trxDrawAngle(){
 const s0=trxCanvas('trxAngleCanvas');if(!s0)return;const{ctx,w,h}=s0;
 ctx.clearRect(0,0,w,h);
 const sk=trxSkeleton('angle',trxAngle); // real TRX row start pose
 const m=trxDrawSkeleton(ctx,w,h,sk,'');
 const P=m.p;
 // angle arc at feet between floor (toward anchor) and body line
 const foot=P(sk.foot),rad=trxAngle*Math.PI/180;
 ctx.strokeStyle='rgba(125,211,252,.85)';ctx.lineWidth=2;
 ctx.beginPath();
 for(let a=0;a<=Math.PI-rad;a+=0.05){
  const x=foot[0]+Math.cos(a)*0.5*m.unit;
  const y=foot[1]-Math.sin(a)*0.5*m.unit;
  if(a===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
 ctx.stroke();
 ctx.fillStyle='#7dd3fc';ctx.font='900 13px system-ui';
 ctx.fillText(trxAngle+'°',foot[0]+0.18*m.unit,foot[1]-0.30*m.unit);
 // gravity arrow from centre of mass
 const com=P(sk.com);
 ctx.strokeStyle='#f0abfc';ctx.lineWidth=3;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(com[0],com[1]);
 ctx.lineTo(com[0],com[1]+0.42*m.unit);ctx.stroke();
 ctx.beginPath();ctx.moveTo(com[0]-6,com[1]+0.42*m.unit-8);
 ctx.lineTo(com[0],com[1]+0.46*m.unit);
 ctx.lineTo(com[0]+6,com[1]+0.42*m.unit-8);ctx.stroke();
 ctx.fillStyle='#f0abfc';ctx.font='800 11px system-ui';
 ctx.fillText('gravity',com[0]+9,com[1]+0.30*m.unit);
 ctx.fillStyle='rgba(255,241,242,.92)';ctx.font='900 14px system-ui';
 ctx.fillText('≈ '+trxLoadPct(trxAngle)+'% on straps · '
  +trxZoneLabel(trxAngle),14,22);}
function trxZoneLabel(deg){
 if(deg>=65)return '🌱 Beginner zone';
 if(deg>=45)return '🌿 Intermediate zone';
 return '🔥 Pro zone';}


if(typeof module!=='undefined'&&module.exports){
 module.exports={trxLoadPct,trxLoadLabel,trxTimerInit,trxTimerTick,trxFmt,
  trxNextDay,trxLogEmpty,trxLogParse,trxWeekCount,trxStreakWeeks,
  trxSkeleton,trxLevelAngle,trxDist,trxIK,trxCleanDays,trxPlanForWeekday,
  trxKabulWeekday,trxWeekParity,trxDefaultDays};}
