// 🥊 Zain Boxing (v158, Zain order 2026-12-27): Sun/Tue/Thu boxing,
// history, champions, books, YouTube coaches, physics/footwork/defense
// models, round timer, private local log. Safety first, coach decides.
// Zain's name here is his explicit order for this section only.
/*BOX-PURE-START*/
const BOX_DAYS={0:'Sunday',2:'Tuesday',4:'Thursday'};
function boxPlanForDay(day){ // JS day: Sun=0 .. Sat=6
 if(day===0||day===2||day===4)return{train:true,day:BOX_DAYS[day],key:String(day)};
 const order=[0,2,4];
 for(let add=1;add<=7;add++){const d=(day+add)%7;
  if(order.includes(d))return{train:false,nextDay:BOX_DAYS[d],inDays:add,key:'rest'};}
 return{train:false,nextDay:'Sunday',inDays:1,key:'rest'};}
function boxKabulDay(date){
 try{const s=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kabul',weekday:'short'}).format(date||new Date());
  return['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(s);}catch(e){return (date||new Date()).getDay();}}
function boxBMI(kg,m){return Math.round((kg/(m*m))*10)/10;}
// Punch physics model: effective mass = fraction of body mass that the
// kinetic chain delivers into the fist. Model assumptions, labelled.
const BOX_PUNCHES={
 jab:{name:'Jab',frac:0.035,speed:7,note:'Fast, light, the ruler that measures distance.'},
 cross:{name:'Cross',frac:0.07,speed:9,note:'Hip turn doubles the delivered mass. The power straight.'},
 hook:{name:'Hook',frac:0.06,speed:8,note:'Rotation around the spine — Inoue\u2019s body hook lives here.'}};
function boxPunch(bodyKg,type,speed){
 const p=BOX_PUNCHES[type]||BOX_PUNCHES.cross;
 const v=(speed==null?p.speed:speed);
 const mEff=bodyKg*p.frac;
 return{type:type,mEff:Math.round(mEff*100)/100,speed:v,
  momentum:Math.round(mEff*v*10)/10,          // p = m·v  (kg·m/s)
  energy:Math.round(0.5*mEff*v*v)};}          // E = ½·m·v² (joules)
// Round timer state machine (pure).
function boxTimerInit(roundSec,restSec,rounds){
 return{phase:'ready',round:1,rounds:rounds||3,roundSec:roundSec||180,
  restSec:restSec||60,left:roundSec||180,running:false};}
function boxTimerTick(s){ // one second
 if(!s.running||s.phase==='done')return s;
 s.left--;
 if(s.left>0)return s;
 if(s.phase==='round'){
  if(s.round>=s.rounds){s.phase='done';s.left=0;s.running=false;}
  else{s.phase='rest';s.left=s.restSec;}
 }else if(s.phase==='rest'){s.round++;s.phase='round';s.left=s.roundSec;}
 return s;}
function boxFmt(sec){sec=Math.max(0,Math.round(sec));
 return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}
// Defense game: incoming punch -> correct defense.
const BOX_DEFENSE={
 jab:{cue:'🥊 Jab coming!',answer:'parry',why:'Parry the jab down, counter cross.'},
 cross:{cue:'🥊 Cross coming!',answer:'slip',why:'Slip outside, hook to the body.'},
 hook:{cue:'🥊 Hook coming!',answer:'roll',why:'Roll under the hook, come up with yours.'},
 body:{cue:'🥊 Body shot!',answer:'block',why:'Elbows home, block, step out.'}};
function boxDefenseScore(state,pick,ms){
 const ok=pick===BOX_DEFENSE[state.cue].answer;
 return{ok:ok,score:state.score+(ok?10:0),
  streak:ok?state.streak+1:0,best:Math.max(state.best,ok?state.streak+1:0),
  lastMs:ok?ms:state.lastMs};}
// Footwork patterns: positions on a ring (x,y in -1..1) at time t (0..1 loop).
function boxFootwork(pattern,t){
 t=((t%1)+1)%1;const s=Math.sin(t*Math.PI*2),c=Math.cos(t*Math.PI*2);
 if(pattern==='pendulum')return{x:0.45*s,y:0.12*Math.abs(Math.sin(t*Math.PI*4))};
 if(pattern==='pivot'){const a=t*Math.PI*2;return{x:0.42*Math.sin(a),y:0.42*(1-Math.cos(a))-0.42};}
 if(pattern==='lstep'){const ph=t<0.5?t*2:(t-0.5)*2;
  return t<0.5?{x:-0.5+ph*0.5,y:0.35-ph*0.35}:{x:ph*0.55,y:-ph*0.3};}
 // step-drag: in, out
 return{x:0,y:t<0.5?-0.55+t*1.4:0.15-(t-0.5)*1.4};}
// Local log shape (per phone only, never sent anywhere).
function boxLogEmpty(){return{done:{},weights:[],rounds:{},notes:''};}
function boxLogParse(raw){
 try{const d=JSON.parse(raw||'null');
  if(!d||typeof d!=='object')return boxLogEmpty();
  return{done:(d.done&&typeof d.done==='object')?d.done:{},
   weights:Array.isArray(d.weights)?d.weights.filter(w=>w&&w.date&&isFinite(w.kg)).slice(-60):[],
   rounds:(d.rounds&&typeof d.rounds==='object')?d.rounds:{},
   notes:String(d.notes||'').slice(0,500)};}catch(e){return boxLogEmpty();}}
function boxLessonsSorted(lessons){ // newest first, never repeat a lesson
 if(!Array.isArray(lessons))return[];
 const seen={},out=[];
 lessons.filter(l=>l&&l.date&&l.title).slice()
  .sort((a,b)=>String(b.date).localeCompare(String(a.date))
   ||((b.n||0)-(a.n||0)))
  .forEach(l=>{const k=l.n?('n'+l.n):(l.date+'|'+l.title);
   if(!seen[k]){seen[k]=1;out.push(l);}});
 return out;}
function boxLatestLesson(lessons){const s=boxLessonsSorted(lessons);
 return s.length?s[0]:null;}
function boxLessonForDate(l){const m=String((l&&l.forDay)||'')
 .match(/\d{4}-\d{2}-\d{2}/);return m?m[0]:'';}
// Tonight = the lesson for the next training day still ahead (so a future
// lesson never buries the one for tomorrow); else the newest lesson.
function boxTonightLesson(lessons,todayKey){
 const s=boxLessonsSorted(lessons);if(!s.length)return null;
 const ahead=s.filter(l=>boxLessonForDate(l)>=(todayKey||''))
  .sort((a,b)=>boxLessonForDate(a).localeCompare(boxLessonForDate(b)));
 return ahead.length?ahead[0]:s[0];}
// Step-drag: the foot closest to the direction moves first (v183).
const BOX_STEPDRAG={
 forward:{label:'⬆ Forward',first:'Lead foot steps first',follow:'Rear foot follows the same small distance',why:'Push off the rear foot. Do not lean in — step in balance.'},
 back:{label:'⬇ Back',first:'Rear foot steps first',follow:'Lead foot follows the same small distance',why:'This is defense: leave the punch’s home, guard still up.'},
 lead:{label:'⬅ Lead side',first:'Lead foot steps first',follow:'Rear foot follows — feet never come together',why:'Circle away from the power hand, stay at an angle.'},
 rear:{label:'➡ Rear side',first:'Rear foot steps first',follow:'Lead foot follows — feet never cross',why:'Small step, same stance width when you land.'}};
function boxStepDrag(dir){return BOX_STEPDRAG[dir]||BOX_STEPDRAG.forward;}
// Cross chain: power travels floor -> foot -> hip -> shoulder -> fist,
// then home to chin (v195, Lesson 4).
const BOX_CROSS=[
 {id:'foot',label:'🦶 Rear foot',cue:'Push from the ball, heel turns outward — like squashing a bug. Foot turns, never jumps.'},
 {id:'hip',label:'🌀 Hip',cue:'Rear knee and hip turn with the foot toward the target. Power is born here.'},
 {id:'shoulder',label:'💪 Shoulder',cue:'Shoulders follow the hip; rear shoulder rises to cover your chin.'},
 {id:'fist',label:'🥊 Fist',cue:'Straight from the cheek, fist turns palm-down, first two knuckles, elbow not locked.'},
 {id:'home',label:'🏠 Home',cue:'Snap back on the same line, hip and heel return, guard restored. Half the punch.'}];
function boxCrossStep(i){const n=BOX_CROSS.length;
 return BOX_CROSS[((i%n)+n)%n];}
// Lead hook turn: foot pivot -> hip -> shoulder -> bent arm -> home
// (v213, Lesson 6). The body turns; the arm never swings alone.
const BOX_HOOK=[
 {id:'pivot',label:'🦶 Lead foot',cue:'Heel lifts a little, turn on the ball — heel out, knee in, like squashing a bug. Power is born here.'},
 {id:'hip',label:'🌀 Hip',cue:'Lead hip turns toward the target with the foot. Head stays between your feet — turn, never lean.'},
 {id:'shoulder',label:'💪 Shoulder',cue:'Shoulders follow the hip; lead shoulder rises and covers your chin as you turn.'},
 {id:'arm',label:'🪝 Bent arm',cue:'Arm frozen bent at 90 degrees, elbow level with fist. The turning body carries it — first two knuckles, stop at the centre.'},
 {id:'home',label:'🏠 Home',cue:'Turn back the way you came, hand straight to chin, stance restored. Rear hand was glued the whole time.'}];
function boxHookStep(i){const n=BOX_HOOK.length;
 return BOX_HOOK[((i%n)+n)%n];}
function boxWeekCount(log,now){ // sessions done in current Sun-start week
 const d=new Date(now||Date.now());const start=new Date(d);
 start.setDate(d.getDate()-d.getDay());start.setHours(0,0,0,0);
 let n=0;for(const k in log.done){if(!log.done[k])continue;
  const t=new Date(k+'T12:00:00');if(t>=start&&t<=d)n++;}
 return n;}
/*BOX-PURE-END*/

let boxData=null,boxTab='today',boxCoaches=null,boxQuery='';
let boxTimer=boxTimerInit(180,60,3),boxTimerInt=null;
let boxPunchType='cross',boxAnim=null,boxFoot='stepdrag',boxFootSpeed=1;
let boxStepDir='forward';let boxCrossI=0;let boxHookI=0;
let boxGame={cue:'jab',score:0,streak:0,best:0,lastMs:null,shownAt:0,playing:false};

function boxLog(){try{return boxLogParse(localStorage.getItem('zain-boxing-log-v1'));}
 catch(e){return boxLogEmpty();}}
function boxSaveLog(l){try{localStorage.setItem('zain-boxing-log-v1',JSON.stringify(l));}catch(e){}}
function boxTodayKey(){try{return new Intl.DateTimeFormat('en-CA',
 {timeZone:'Asia/Kabul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
 catch(e){return new Date().toISOString().slice(0,10);}}

async function openBoxing(){const p=$('boxPage');if(!p)return;p.hidden=false;angiPanelOpen('boxPage');
 requestAnimationFrame(()=>p.classList.add('open'));
 if(!boxData){try{boxData=await(await fetch('/data/boxing.json')).json();}catch(e){}}
 renderBoxing();loadBoxCoaches();}
function closeBoxing(){const p=$('boxPage');if(!p)return;angiPanelClose('boxPage',()=>{
 boxStopAnim();boxTimerPause();
 const v=$('boxVideo');if(v){v.hidden=true;v.innerHTML='';}
 p.classList.remove('open');setTimeout(()=>{p.hidden=true;angiPanelsChanged();},320);});}
async function loadBoxCoaches(){
 if(boxCoaches)return;
 try{const d=await knowledgeFetch({action:'boxing'});
  boxCoaches=(d&&d.coaches)||[];if(boxTab==='shelf')renderBoxing();
 }catch(e){boxCoaches=[];}}
function boxSetTab(t){boxTab=t;boxStopAnim();renderBoxing();
 if(t==='models')boxStartAnim();}
function boxSearch(v){boxQuery=String(v||'').toLowerCase();renderBoxing();}

function renderBoxing(){
 document.querySelectorAll('#boxTabs button').forEach(b=>
  b.classList.toggle('on',b.dataset.tab===boxTab));
 const el=$('boxBody');if(!el)return;
 if(!boxData){el.innerHTML='<article class="knowcard"><p>Loading Zain Boxing… 🥊</p></article>';return;}
 if(boxTab==='today')el.innerHTML=boxHtmlToday();
 else if(boxTab==='timer')el.innerHTML=boxHtmlTimer();
 else if(boxTab==='models')el.innerHTML=boxHtmlModels();
 else if(boxTab==='champions')el.innerHTML=boxHtmlChampions();
 else if(boxTab==='shelf')el.innerHTML=boxHtmlShelf();
 else if(boxTab==='log')el.innerHTML=boxHtmlLog();
 if(boxTab==='timer')boxTimerPaint();
 if(boxTab==='models'){boxPunchPaint();boxStartAnim();}}
function boxSafetyHtml(){
 return '<article class="knowcard boxsafety"><div class="knowkick">🛡 Safety first, always</div>'
  +boxData.safety.map(s=>'<p>• '+esc(s)+'</p>').join('')+'</article>';}
function boxLessonHtml(){
 const lessons=boxLessonsSorted(boxData.lessons);
 if(!lessons.length)return '';
 const l=boxTonightLesson(boxData.lessons,boxTodayKey()),r=l.rotate||{};
 let h='<article class="knowcard boxlesson"><div class="knowkick">📖 Tonight\'s Lesson · '
  +esc(l.date)+' · for '+esc(l.forDay)+'</div><h3>'+esc(l.title)+'</h3>'
  +'<p><b>'+esc(l.focus)+'</b></p><p>'+esc(l.simple)+'</p>'
  +(l.steps||[]).map((s,i)=>'<p><b>'+(i+1)+'.</b> '+esc(s)+'</p>').join('')
  +'<p><b>Drill:</b> '+esc(l.drill)+'</p>'
  +(l.check?'<p class="knowlic">'+esc(l.check)+'</p>':'');
 if(r.title)h+='<p><b>'+esc(r.kind||'Tonight')+':</b> '+esc(r.title)+'</p>'
  +(r.why?'<p>'+esc(r.why)+'</p>':'')
  +'<div class="knowbtns">'
  +(r.videoId?'<button class="knowbtn main" onclick="boxPlayVideo(\''+esc(r.videoId)+'\')">▶ Watch coach</button>':'')
  +(r.url?'<a class="knowbtn" href="'+esc(r.url)+'" target="_blank" rel="noopener">Open</a>':'')
  +'</div><div id="boxVideo" hidden></div>';
 h+='<p class="knowlic">🛡 '+esc(l.safety)+'</p>'
  +(l.next?'<p class="knowlic">'+esc(l.next)+'</p>':'')+'</article>';
 const others=lessons.filter(x=>x!==l);
 if(others.length)h+='<article class="knowcard"><div class="knowkick">📚 More lessons</div>'
  +others.map(x=>'<p><b>'+esc(x.date)+'</b> · '+esc(x.title)
   +' <span class="knowlic">for '+esc(x.forDay)+'</span></p>').join('')+'</article>';
 return h;}
function boxHtmlToday(){
 const day=boxKabulDay(new Date());const plan=boxPlanForDay(day);
 const s=boxData.sessions[plan.key]||boxData.sessions.rest;
 const log=boxLog();const doneToday=!!log.done[boxTodayKey()];
 const week=boxWeekCount(log);
 let h='<div class="knowhero"><h1>Zain Boxing 🥊<br><em>Sun · Tue · Thu</em></h1>'
  +'<p>54 kg · 1.68 m · BMI '+boxBMI(54,1.68)+' · '+esc(boxData.profile.classNote)+'</p></div>';
 h+=boxLessonHtml();
 h+='<article class="knowcard boxtoday"><div class="knowkick">'
  +(plan.train?'🥊 Today is '+esc(plan.day)+' — training day'
    :'🌙 Recovery day — next session '+esc(plan.nextDay)
     +(plan.inDays===1?' (tomorrow)':' (in '+plan.inDays+' days)'))
  +'</div><h3>'+esc(s.title)+'</h3><p>'+esc(s.focus)+'</p>'
  +s.plan.map(x=>'<p><b>'+esc(x[0])+'.</b> '+esc(x[1])+'</p>').join('')
  +'<p class="knowlic">Coach note: '+esc(s.coach)+'</p>'
  +(plan.train?'<div class="knowbtns"><button class="knowbtn main" onclick="boxMarkDone()">'
    +(doneToday?'✅ Done today — tap to undo':'✅ Mark session done')+'</button>'
    +'<button class="knowbtn" onclick="boxSetTab(\'timer\')">⏱ Round timer</button></div>':'')
  +'<p class="knowlic">This week: '+week+' / 3 sessions · log lives only on this phone.</p></article>';
 h+=boxSafetyHtml();
 h+='<article class="knowcard"><div class="knowkick">🔭 Continual research</div>'
  +'<p>Like Sirin Universe: history, books, coaches and new research keep growing here — daily and nightly research adds models and knowledge. Ask Angi AI with 🔭 Sources ON about any champion or technique.</p></article>';
 return h;}
function boxMarkDone(){const log=boxLog();const k=boxTodayKey();
 if(log.done[k])delete log.done[k];else log.done[k]=true;
 boxSaveLog(log);renderBoxing();
 toast(log.done[k]?'🥊 Session done. Proud of you, Zain.':'Session unmarked');}

// ---- Timer ----
function boxHtmlTimer(){
 return '<div class="knowhero"><h1>Round timer ⏱</h1>'
  +'<p>Pro rounds 3:00 · amateur 2:00 · rest 1:00. Bell + vibration.</p></div>'
  +'<article class="knowcard boxtimer"><div id="boxTimerPhase">Ready</div>'
  +'<div id="boxTimerClock">3:00</div><div id="boxTimerRound">Round 1 / 3</div>'
  +'<div class="knowbtns" style="justify-content:center">'
  +'<button class="knowbtn main" id="boxTimerBtn" onclick="boxTimerToggle()">▶ Start</button>'
  +'<button class="knowbtn" onclick="boxTimerReset()">↺ Reset</button></div>'
  +'<div class="knowbtns" style="justify-content:center">'
  +'<button class="knowbtn" onclick="boxTimerSet(180)">3:00 pro</button>'
  +'<button class="knowbtn" onclick="boxTimerSet(120)">2:00 amateur</button>'
  +'<button class="knowbtn" onclick="boxTimerRounds(3)">3 rounds</button>'
  +'<button class="knowbtn" onclick="boxTimerRounds(6)">6 rounds</button>'
  +'<button class="knowbtn" onclick="boxTimerRounds(12)">12 rounds</button></div></article>'
  +boxSafetyHtml();}
function boxTimerSet(sec){boxTimer=boxTimerInit(sec,60,boxTimer.rounds);
 boxTimerPause();boxTimerPaint();}
function boxTimerRounds(n){boxTimer=boxTimerInit(boxTimer.roundSec,60,n);
 boxTimerPause();boxTimerPaint();}
function boxTimerReset(){boxTimer=boxTimerInit(boxTimer.roundSec,60,boxTimer.rounds);
 boxTimerPause();boxTimerPaint();}
function boxTimerToggle(){
 if(boxTimer.phase==='done')boxTimerReset();
 boxTimer.running=!boxTimer.running;
 if(boxTimer.running&&boxTimer.phase==='ready')boxTimer.phase='round';
 if(boxTimer.running){boxBell(1);
  boxTimerInt=setInterval(()=>{const before=boxTimer.phase;
   boxTimerTick(boxTimer);
   if(boxTimer.phase!==before||boxTimer.phase==='done')boxBell(boxTimer.phase==='done'?3:2);
   if(!boxTimer.running)boxTimerPause();
   boxTimerPaint();},1000);}
 else boxTimerPause();
 boxTimerPaint();}
function boxTimerPause(){if(boxTimerInt){clearInterval(boxTimerInt);boxTimerInt=null;}
 if(boxTimer)boxTimer.running=false;}
function boxTimerPaint(){
 const c=$('boxTimerClock');if(!c)return;
 c.textContent=boxFmt(boxTimer.left);
 $('boxTimerPhase').textContent=boxTimer.phase==='done'?'🏆 Finished — well done, Zain'
  :boxTimer.phase==='rest'?'💧 Rest — breathe, water, listen to coach'
  :boxTimer.phase==='round'?'🥊 Round — hands up, chin down':'Ready when you are';
 $('boxTimerRound').textContent='Round '+Math.min(boxTimer.round,boxTimer.rounds)+' / '+boxTimer.rounds;
 const b=$('boxTimerBtn');if(b)b.textContent=boxTimer.running?'⏸ Pause':'▶ Start';}
function boxBell(n){try{
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 const ctx=boxBell.ctx||(boxBell.ctx=new AC());
 for(let i=0;i<(n||1);i++){const o=ctx.createOscillator(),g=ctx.createGain();
  o.frequency.value=1180;o.type='sine';g.gain.setValueAtTime(0.22,ctx.currentTime+i*0.35);
  g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+i*0.35+0.3);
  o.connect(g);g.connect(ctx.destination);
  o.start(ctx.currentTime+i*0.35);o.stop(ctx.currentTime+i*0.35+0.32);}
 if(navigator.vibrate)navigator.vibrate(n>1?[200,100,200]:200);
}catch(e){}}

// ---- Models ----
function boxHtmlModels(){
 const p=boxPunch(54,boxPunchType);
 return '<div class="knowhero"><h1>Punch physics ⚛️</h1>'
  +'<p>Power is a chain: floor → feet → hips → shoulder → fist. p = m·v · E = ½·m·v². '
  +'Model, not a lab measure — real punch force in studies varies with technique and target.</p></div>'
  +'<article class="knowcard"><canvas id="boxPunchCanvas" class="boxcanvas" aria-label="Kinetic chain animation"></canvas>'
  +'<div class="knowbtns">'+Object.keys(BOX_PUNCHES).map(k=>
    '<button class="knowbtn'+(k===boxPunchType?' main':'')+'" onclick="boxSetPunch(\''+k+'\')">'
    +BOX_PUNCHES[k].name+'</button>').join('')+'</div>'
  +'<label class="boxslider">Fist speed <b id="boxSpeedVal">'+p.speed+' m/s</b>'
  +'<input id="boxSpeed" type="range" min="3" max="14" step="0.5" value="'+p.speed
  +'" oninput="boxPunchPaint()"></label>'
  +'<div id="boxPunchOut" class="boxout"></div>'
  +'<p class="knowlic">'+esc(BOX_PUNCHES[boxPunchType].note)
  +' Effective mass = share of your 54 kg the chain delivers (model assumption).</p></article>'
  +'<h2 class="knowh">👣 Footwork model</h2>'
  +'<article class="knowcard"><canvas id="boxFootCanvas" class="boxcanvas" aria-label="Footwork ring model"></canvas>'
  +'<div class="knowbtns">'
  +[['stepdrag','Step-drag'],['pivot','Pivot'],['lstep','L-step'],['pendulum','Pendulum']]
    .map(x=>'<button class="knowbtn'+(x[0]===boxFoot?' main':'')
      +'" onclick="boxSetFoot(\''+x[0]+'\')">'+x[1]+'</button>').join('')
  +'<button class="knowbtn" onclick="boxFootSpeed=boxFootSpeed===1?0.4:1;renderBoxing()">'
  +(boxFootSpeed===1?'🐢 Slow':'⚡ Fast')+'</button></div>'
  +'<p class="knowlic">Top-down ring. Gold dot = Zain. Move first, punch second, leave at an angle.</p></article>'
  +'<h2 class="knowh">👣 Step-drag trainer — Lesson 2</h2>'
  +'<article class="knowcard"><p><b>Golden rule:</b> the foot closest to where you go moves first. The other foot follows the same small distance. Never cross, never together.</p>'
  +'<div class="knowbtns">'+Object.keys(BOX_STEPDRAG).map(k=>
    '<button class="knowbtn'+(k===boxStepDir?' main':'')+'" onclick="boxSetStep(\''+k+'\')">'
    +BOX_STEPDRAG[k].label+'</button>').join('')+'</div>'
  +'<div class="boxout"><b>1.</b> '+esc(boxStepDrag(boxStepDir).first)
  +'<br><b>2.</b> '+esc(boxStepDrag(boxStepDir).follow)
  +'<br><span class="knowlic">'+esc(boxStepDrag(boxStepDir).why)+'</span></div>'
  +'<p class="knowlic">Tap a direction, say it out loud, then do it slow on a floor line. Hands home, chin down.</p></article>'
  +'<h2 class="knowh">⛓️ Cross chain trainer — Lesson 4</h2>'
  +'<article class="knowcard"><p><b>Power is a chain:</b> foot → hip → shoulder → fist → home. The fist arrives last. Tap each link in order and say it out loud.</p>'
  +'<div class="knowbtns">'+BOX_CROSS.map((s,i)=>
    '<button class="knowbtn'+(i===boxCrossI?' main':'')+'" onclick="boxSetCross('+i+')">'
    +s.label+'</button>').join('')+'</div>'
  +'<div class="boxout"><b>'+(boxCrossI+1)+' / '+BOX_CROSS.length+' · '
  +esc(boxCrossStep(boxCrossI).label)+'</b><br>'+esc(boxCrossStep(boxCrossI).cue)+'</div>'
  +'<p class="knowlic">Then do it slow in the mirror: heel out, hip turns, hand straight, home to chin. Lead hand glued the whole time.</p></article>'
  +'<h2 class="knowh">🪝 Hook turn trainer — Lesson 6</h2>'
  +'<article class="knowcard"><p><b>Turn, do not swing:</b> lead foot pivots → hip → shoulder → bent arm → home. The arm is a hook on a turning door. Tap each link in order and say it out loud.</p>'
  +'<div class="knowbtns">'+BOX_HOOK.map((s,i)=>
    '<button class="knowbtn'+(i===boxHookI?' main':'')+'" onclick="boxSetHook('+i+')">'
    +s.label+'</button>').join('')+'</div>'
  +'<div class="boxout"><b>'+(boxHookI+1)+' / '+BOX_HOOK.length+' · '
  +esc(boxHookStep(boxHookI).label)+'</b><br>'+esc(boxHookStep(boxHookI).cue)+'</div>'
  +'<p class="knowlic">Then do it slow in the mirror: pivot only first, then freeze the bent arm and let the body carry it. Rear hand glued, fist stops at the centre, home to chin.</p></article>'
  +'<h2 class="knowh">🛡 Defense game</h2>'
  +'<article class="knowcard"><div id="boxGameCue" class="boxcue">'
  +(boxGame.playing?esc(BOX_DEFENSE[boxGame.cue].cue):'Tap Start — defend the punch!')+'</div>'
  +'<div class="knowbtns" style="justify-content:center">'
  +['parry','slip','roll','block'].map(d=>
    '<button class="knowbtn" onclick="boxGamePick(\''+d+'\')">'
    +({parry:'✋ Parry',slip:'↩ Slip',roll:'🌀 Roll',block:'🧱 Block'})[d]+'</button>').join('')
  +'</div><div class="knowbtns" style="justify-content:center">'
  +'<button class="knowbtn main" onclick="boxGameStart()">▶ Start</button></div>'
  +'<div id="boxGameOut" class="boxout">Score '+boxGame.score+' · streak '+boxGame.streak
  +' · best '+boxGame.best+(boxGame.lastMs?' · last '+boxGame.lastMs+' ms':'')+'</div>'
  +'<p class="knowlic">Jab→parry · Cross→slip · Hook→roll · Body→block. Reaction first, ego never.</p></article>';}
function boxSetPunch(k){boxPunchType=k;renderBoxing();}
function boxSetFoot(k){boxFoot=k;renderBoxing();}
function boxSetStep(k){boxStepDir=k;renderBoxing();}
function boxSetCross(i){boxCrossI=i;renderBoxing();}
function boxSetHook(i){boxHookI=i;renderBoxing();}
function boxPunchPaint(){
 const out=$('boxPunchOut');if(!out)return;
 const speed=parseFloat(($('boxSpeed')||{}).value||BOX_PUNCHES[boxPunchType].speed);
 const sv=$('boxSpeedVal');if(sv)sv.textContent=speed+' m/s';
 const rows=Object.keys(BOX_PUNCHES).map(k=>{
  const r=boxPunch(54,k,k===boxPunchType?speed:null);
  return '<div'+(k===boxPunchType?' class="boxrowon"':'')+'><b>'+BOX_PUNCHES[k].name
   +'</b> · delivered mass '+r.mEff+' kg · momentum <b>'+r.momentum
   +' kg·m/s</b> · energy <b>'+r.energy+' J</b></div>';}).join('');
 out.innerHTML=rows;}
function boxGameStart(){boxGame.playing=true;boxGameNext();}
function boxGameNext(){
 const keys=Object.keys(BOX_DEFENSE);
 boxGame.cue=keys[Math.floor(Math.random()*keys.length)];
 boxGame.shownAt=performance.now();renderBoxing();}
function boxGamePick(pick){
 if(!boxGame.playing){toast('Tap ▶ Start first 🥊');return;}
 const ms=Math.round(performance.now()-boxGame.shownAt);
 const why=BOX_DEFENSE[boxGame.cue].why;
 const r=boxDefenseScore(boxGame,pick,ms);
 boxGame.score=r.score;boxGame.streak=r.streak;boxGame.best=r.best;boxGame.lastMs=r.lastMs;
 toast((r.ok?'✅ ':'❌ ')+why+(r.ok?' ('+ms+' ms)':''));
 setTimeout(()=>{if(boxTab==='models'&&boxGame.playing)boxGameNext();},650);
 renderBoxing();}
function boxStopAnim(){if(boxAnim){cancelAnimationFrame(boxAnim);boxAnim=null;}}
function boxStartAnim(){
 boxStopAnim();const t0=performance.now();
 const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const frame=now=>{
  const t=(now-t0)/1000;
  boxDrawPunch(reduced?0.6:(t%1.6)/1.6);
  boxDrawFoot(reduced?0.25:(t*0.22*boxFootSpeed)%1);
  if(boxTab==='models'&&!$('boxPage').hidden)boxAnim=requestAnimationFrame(frame);};
 boxAnim=requestAnimationFrame(frame);}
function boxCanvas(id){const c=$(id);if(!c)return null;
 const r=c.getBoundingClientRect();const dpr=Math.min(2,window.devicePixelRatio||1);
 const w=Math.max(280,Math.round(r.width)),h=220;
 if(c.width!==w*dpr){c.width=w*dpr;c.height=h*dpr;c.style.height=h+'px';}
 const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 return{ctx:ctx,w:w,h:h};}
function boxDrawPunch(t){
 const s=boxCanvas('boxPunchCanvas');if(!s)return;const{ctx,w,h}=s;
 ctx.clearRect(0,0,w,h);
 const ground=h-34,hipX=w*0.34,hipY=ground-74;
 const turn=Math.sin(Math.min(1,t*1.15)*Math.PI/2); // hip rotation 0->1
 const shX=hipX+16*turn,shY=hipY-52;
 const reach=boxPunchType==='jab'?58:boxPunchType==='hook'?46:72;
 const fistX=shX+18+reach*Math.sin(Math.min(1,t*1.3)*Math.PI/2);
 const fistY=shY+8-(boxPunchType==='hook'?16*Math.sin(t*Math.PI):0);
 ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(16,ground);ctx.lineTo(w-16,ground);ctx.stroke();
 // legs, torso, guard arm, punching arm
 ctx.strokeStyle='#f0abfc';ctx.lineWidth=5;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(hipX-24,ground);ctx.lineTo(hipX,hipY);
 ctx.lineTo(hipX+30,ground);ctx.stroke();
 ctx.strokeStyle='#7dd3fc';
 ctx.beginPath();ctx.moveTo(hipX,hipY);ctx.lineTo(shX,shY);ctx.stroke();
 ctx.beginPath();ctx.moveTo(shX,shY);ctx.lineTo(shX+22,shY+24);ctx.stroke(); // guard
 ctx.strokeStyle='#fde68a';
 ctx.beginPath();ctx.moveTo(shX,shY);ctx.lineTo(fistX,fistY);ctx.stroke();
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(shX+4,shY-18,13,0,7);ctx.fill(); // head
 ctx.fillStyle='#ef4444';ctx.beginPath();ctx.arc(fistX,fistY,11,0,7);ctx.fill(); // glove
 ctx.fillStyle='rgba(253,230,138,.9)';ctx.font='800 11px system-ui';
 const labels=[['feet',hipX-24,ground+16],['hips',hipX-34,hipY],
  ['shoulder',shX-58,shY-4],['fist',fistX-8,fistY-18]];
 const stage=Math.min(3,Math.floor(t*4));
 labels.forEach((L,i)=>{ctx.globalAlpha=i<=stage?1:0.3;ctx.fillText(L[0],L[1],L[2]);});
 ctx.globalAlpha=1;
 // energy wave along chain
 ctx.fillStyle='#fde68a';
 const pts=[[hipX-24,ground],[hipX,hipY],[shX,shY],[fistX,fistY]];
 const seg=Math.min(2.99,t*3),si=Math.floor(seg),sf=seg-si;
 const ex=pts[si][0]+(pts[si+1][0]-pts[si][0])*sf;
 const ey=pts[si][1]+(pts[si+1][1]-pts[si][1])*sf;
 ctx.beginPath();ctx.arc(ex,ey,6,0,7);ctx.fill();}
function boxDrawFoot(t){
 const s=boxCanvas('boxFootCanvas');if(!s)return;const{ctx,w,h}=s;
 ctx.clearRect(0,0,w,h);
 const cx=w/2,cy=h/2,R=Math.min(w,h)*0.42;
 ctx.strokeStyle='rgba(125,211,252,.55)';ctx.lineWidth=2;
 ctx.strokeRect(cx-R,cy-R,R*2,R*2);
 ctx.strokeStyle='rgba(255,255,255,.14)';
 ctx.beginPath();ctx.moveTo(cx-R,cy);ctx.lineTo(cx+R,cy);
 ctx.moveTo(cx,cy-R);ctx.lineTo(cx,cy+R);ctx.stroke();
 // trail
 ctx.strokeStyle='rgba(240,171,252,.5)';ctx.beginPath();
 for(let i=0;i<=40;i++){const p=boxFootwork(boxFoot,i/40);
  const x=cx+p.x*R,y=cy+p.y*R;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
 ctx.stroke();
 const p=boxFootwork(boxFoot,t);
 ctx.fillStyle='#fde68a';ctx.beginPath();
 ctx.arc(cx+p.x*R,cy+p.y*R,10,0,7);ctx.fill();
 ctx.fillStyle='#0b0620';ctx.font='900 10px system-ui';ctx.textAlign='center';
 ctx.fillText('Z',cx+p.x*R,cy+p.y*R+3.5);ctx.textAlign='left';
 ctx.fillStyle='rgba(255,255,255,.75)';ctx.font='700 11px system-ui';
 ctx.fillText('opponent ↑',cx-34,cy-R+16);}

// ---- Champions / history ----
function boxHtmlChampions(){
 const q=boxQuery.trim();
 const match=x=>!q||JSON.stringify(x).toLowerCase().includes(q);
 let h='<div class="knowhero"><h1>Champions 🏆</h1>'
  +'<p>Study the masters. Inoue first — your weight, your road.</p>'
  +'<input id="knowSearch" type="search" placeholder="Search champions, history…" '
  +'value="'+esc(boxQuery)+'" oninput="boxSearch(this.value)" aria-label="Search boxing"></div>';
 h+=boxData.champions.filter(match).map(c=>
  '<article class="knowcard"><div class="knowkick">'+esc(c.tag)+'</div><h3>'+esc(c.name)
  +'</h3><p>'+esc(c.secret)+'</p><p><b>Copy this:</b> '+esc(c.copy)+'</p></article>').join('');
 h+='<h2 class="knowh">📜 History — 2,700 years</h2>';
 h+=boxData.history.filter(match).map(x=>
  '<article class="knowcard"><div class="knowkick">'+esc(x.year)+'</div><h3>'+esc(x.title)
  +'</h3><p>'+esc(x.text)+'</p></article>').join('');
 return h;}

// ---- Books + coaches shelf ----
function boxLatest(id){const c=(boxCoaches||[]).find(x=>x.id===id);
 return c?c.latest:null;}
function boxHtmlShelf(){
 const q=boxQuery.trim();
 const match=x=>!q||JSON.stringify(x).toLowerCase().includes(q);
 let h='<div class="knowhero"><h1>Books & coaches 📚</h1>'
  +'<p>Whole books to read, best coaches to watch. Copyrighted books: title and road only, nothing copied.</p>'
  +'<input id="knowSearch" type="search" placeholder="Search books, coaches…" '
  +'value="'+esc(boxQuery)+'" oninput="boxSearch(this.value)" aria-label="Search shelf"></div>';
 h+='<div id="boxVideo" hidden></div>';
 h+='<h2 class="knowh">🎓 YouTube coaches</h2>';
 h+=boxData.coaches.filter(match).map(c=>{
  const latest=boxLatest(c.id);
  let lh='<p class="knowlic">Latest video loads from YouTube…</p>';
  if(boxCoaches&&!latest)lh='<p class="knowlic">Latest video could not load — if you have not opened Our chat on this phone yet, open it once with your code, then come back. Channel link still works.</p>';
  if(latest)lh='<button class="knowlatest" onclick="boxPlayVideo(\''+esc(latest.videoId)+'\')">'
   +(latest.thumb?'<img src="'+esc(latest.thumb)+'" alt="" loading="lazy">':'')
   +'<span><b>▶ Latest · '+esc(latest.published)+'</b>'+esc(latest.title)+'</span></button>';
  return '<article class="knowcard"><div class="knowkick">🎓 '+esc(c.field)+'</div><h3>'
   +esc(c.name)+'</h3><p>'+esc(c.why)+'</p>'+lh
   +'<div class="knowbtns"><a class="knowbtn main" href="'+esc(c.url)
   +'" target="_blank" rel="noopener">▶ Channel</a></div></article>';}).join('');
 h+='<h2 class="knowh">📚 Books — read whole</h2>';
 h+=boxData.books.filter(match).map(b=>
  '<article class="knowcard"><div class="knowkick">📖 '+esc(b.by)+'</div><h3>'+esc(b.title)
  +'</h3><p>'+esc(b.why)+'</p><div class="knowbtns"><a class="knowbtn main" href="'
  +esc(b.url)+'" target="_blank" rel="noopener">Find the book</a></div></article>').join('');
 h+='<p class="knowfoot">Sources: '+boxData.sources.map(s=>
  '<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.name)+'</a> ('+esc(s.note)+')'
  ).join(' · ')+'</p>';
 return h;}
function boxPlayVideo(videoId){
 if(!/^[A-Za-z0-9_-]{6,20}$/.test(videoId))return;
 const v=$('boxVideo');if(!v)return;v.hidden=false;
 v.innerHTML='<button class="knowvideoclose" onclick="boxCloseVideo()" aria-label="Close video">✕</button>'
  +'<iframe src="https://www.youtube-nocookie.com/embed/'+videoId+'?rel=0" title="Coach video" '
  +'allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>'
  +'<a class="knowbtn" href="https://www.youtube.com/watch?v='+videoId
  +'" target="_blank" rel="noopener">Open in YouTube</a>';
 v.scrollIntoView({behavior:'smooth',block:'start'});}
function boxCloseVideo(){const v=$('boxVideo');if(v){v.hidden=true;v.innerHTML='';}}

// ---- Log ----
function boxHtmlLog(){
 const log=boxLog();const week=boxWeekCount(log);
 const total=Object.values(log.done).filter(Boolean).length;
 const lastW=log.weights.length?log.weights[log.weights.length-1]:null;
 let h='<div class="knowhero"><h1>My log 📈</h1>'
  +'<p>Only on this phone. Never sent to server or AI sources.</p></div>';
 h+='<article class="knowcard"><div class="knowkick">This week</div><h3>'+week+' / 3 sessions</h3>'
  +'<p>Total sessions logged: '+total+(lastW?' · last weight '+lastW.kg+' kg ('+esc(lastW.date)+')':'')
  +'</p><div class="knowbtns"><button class="knowbtn main" onclick="boxMarkDone();boxSetTab(\'log\')">'
  +(log.done[boxTodayKey()]?'✅ Today done':'Mark today done')+'</button></div>'
  +'<label class="boxslider">Weight today (kg) — observe, never cut'
  +'<input id="boxWeight" type="number" step="0.1" min="30" max="150" placeholder="54.0"></label>'
  +'<div class="knowbtns"><button class="knowbtn" onclick="boxSaveWeight()">Save weight</button></div>'
  +(log.weights.length?'<p class="knowlic">'+log.weights.slice(-8).map(w=>
    esc(w.date.slice(5))+': '+w.kg+'kg').join(' · ')+'</p>':'')
  +'<label class="boxslider">Notes — one thing learned'
  +'<textarea id="boxNotes" rows="3" maxlength="500" placeholder="Today my jab returned home…">'
  +esc(log.notes)+'</textarea></label>'
  +'<div class="knowbtns"><button class="knowbtn" onclick="boxSaveNotes()">Save notes</button></div>'
  +'</article>'+boxSafetyHtml();
 return h;}
function boxSaveWeight(){const v=parseFloat(($('boxWeight')||{}).value);
 if(!isFinite(v)||v<30||v>150){toast('Write a real weight in kg 🥊');return;}
 const log=boxLog();const k=boxTodayKey();
 log.weights=log.weights.filter(w=>w.date!==k);
 log.weights.push({date:k,kg:Math.round(v*10)/10});
 boxSaveLog(log);renderBoxing();toast('Weight saved on this phone 📈');}
function boxSaveNotes(){const log=boxLog();
 log.notes=String(($('boxNotes')||{}).value||'').slice(0,500);
 boxSaveLog(log);toast('Notes saved ✿');}

if(typeof module!=='undefined'&&module.exports){
 module.exports={boxPlanForDay,boxKabulDay,boxBMI,BOX_PUNCHES,boxPunch,
  boxTimerInit,boxTimerTick,boxFmt,BOX_DEFENSE,boxDefenseScore,
  boxFootwork,boxLogEmpty,boxLogParse,boxWeekCount,
  boxLessonsSorted,boxLatestLesson,boxTonightLesson,boxLessonForDate,
  BOX_STEPDRAG,boxStepDrag,BOX_CROSS,boxCrossStep,BOX_HOOK,boxHookStep};}
