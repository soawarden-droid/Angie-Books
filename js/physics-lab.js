// Sirin Physics Lab (v157, Zain order 2026-12-27): real physics/math models.
// Gravity N-body leapfrog, spacetime fabric, hydrogen |psi|^2 cloud,
// PubChem 3D molecules. Simulation vs measured data labelled honestly.
/*PHYS-CORE-START*/
function physRng(seed){let a=seed>>>0||1;return function(){a|=0;a=a+0x6D2B79F5|0;
 let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;
 return((t^t>>>14)>>>0)/4294967296;};}
// --- Gravity: leapfrog (kick-drift-kick), G=1 units, softening eps ---
const PHYS_G=1,PHYS_EPS=0.02;
function physAccel(bs){const n=bs.length,ax=new Array(n).fill(0),ay=new Array(n).fill(0);
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){if(i===j)continue;
  const dx=bs[j].x-bs[i].x,dy=bs[j].y-bs[i].y;
  const r2=dx*dx+dy*dy+PHYS_EPS*PHYS_EPS,inv=PHYS_G*bs[j].m/(r2*Math.sqrt(r2));
  ax[i]+=dx*inv;ay[i]+=dy*inv;}
 return[ax,ay];}
function physStep(bs,dt){let[ax,ay]=physAccel(bs);
 for(let i=0;i<bs.length;i++){bs[i].vx+=ax[i]*dt/2;bs[i].vy+=ay[i]*dt/2;
  bs[i].x+=bs[i].vx*dt;bs[i].y+=bs[i].vy*dt;}
 [ax,ay]=physAccel(bs);
 for(let i=0;i<bs.length;i++){bs[i].vx+=ax[i]*dt/2;bs[i].vy+=ay[i]*dt/2;}
 return bs;}
function physEnergy(bs){let e=0;
 for(let i=0;i<bs.length;i++){e+=0.5*bs[i].m*(bs[i].vx*bs[i].vx+bs[i].vy*bs[i].vy);
  for(let j=i+1;j<bs.length;j++){const dx=bs[j].x-bs[i].x,dy=bs[j].y-bs[i].y;
   e-=PHYS_G*bs[i].m*bs[j].m/Math.sqrt(dx*dx+dy*dy+PHYS_EPS*PHYS_EPS);}}
 return e;}
function physPreset(name){
 if(name==='binary'){const v=Math.sqrt(PHYS_G*50/(4*5));
  return[{name:'Star A',x:-5,y:0,vx:0,vy:-v,m:50,r:14,c:'#ffd76a'},
         {name:'Star B',x:5,y:0,vx:0,vy:v,m:50,r:14,c:'#7dd3fc'}];}
 if(name==='fig8'){const vx=0.4662036850,vy=0.4323657300;
  return[{name:'Star 1',x:0.97000436,y:-0.24308753,vx:vx,vy:vy,m:1,r:11,c:'#ffd76a'},
         {name:'Star 2',x:-0.97000436,y:0.24308753,vx:vx,vy:vy,m:1,r:11,c:'#f0abfc'},
         {name:'Star 3',x:0,y:0,vx:-2*vx,vy:-2*vy,m:1,r:11,c:'#7dd3fc'}];}
 // Sun-Earth-Moon, scaled so the Moon is visible (labelled in app).
 const ve=Math.sqrt(PHYS_G*100/10),vm=Math.sqrt(PHYS_G*1/0.55);
 return[{name:'Sun',x:0,y:0,vx:0,vy:-0.0318,m:100,r:17,c:'#ffd76a'},
        {name:'Earth',x:10,y:0,vx:0,vy:ve,m:1,r:8,c:'#38bdf8'},
        {name:'Moon',x:10.55,y:0,vx:0,vy:ve+vm,m:0.004,r:4.5,c:'#e5e7eb'}];}
// --- Spacetime fabric: z = -sum A*m/sqrt(r^2+eps) (embedding picture) ---
function physFabricZ(x,y,masses){let z=0;
 for(const M of masses){const dx=x-M.x,dy=y-M.y;
  z-=1.9*M.m/Math.sqrt(dx*dx+dy*dy+1.1);}
 return z;}
// --- Hydrogen orbitals: points sampled from real |psi|^2 (a0 = 1) ---
// Radial pdf p(r) ~ r^2 |R(r)|^2; angular pdf ~ |Y(theta)|^2.
const PHYS_ORBITALS={
 '1s':{n:1,l:0,radial:r=>r*r*Math.exp(-2*r),rmax:8,meanR:1.5,
   label:'1s — the ground cloud',eq:'ψ₁₀₀ = (1/√πa₀³) e^(−r/a₀)'},
 '2s':{n:2,l:0,radial:r=>r*r*Math.pow(2-r,2)*Math.exp(-r),rmax:24,meanR:6,
   label:'2s — a shell inside a shell',eq:'ψ₂₀₀ ∝ (2 − r/a₀) e^(−r/2a₀)'},
 '2p':{n:2,l:1,radial:r=>Math.pow(r,4)*Math.exp(-r),rmax:24,meanR:5,
   label:'2p — two lobes, a node between',eq:'ψ₂₁₀ ∝ (r/a₀) e^(−r/2a₀) cos θ'},
 '3d':{n:3,l:2,radial:r=>Math.pow(r,6)*Math.exp(-2*r/3),rmax:36,meanR:10.5,
   label:'3d — clover of chances',eq:'ψ₃₂₀ ∝ (r/a₀)² e^(−r/3a₀) (3cos²θ − 1)'}};
function physSampleOrbital(key,count,rng){
 const o=PHYS_ORBITALS[key];if(!o)return[];
 let fmax=0;for(let r=0.01;r<o.rmax;r+=0.02)fmax=Math.max(fmax,o.radial(r));
 const pts=[];let guard=count*400;
 while(pts.length<count&&guard-->0){
  const r=rng()*o.rmax;
  if(rng()*fmax>o.radial(r))continue; // rejection sampling on p(r)
  let u,sign=1; // u = cos(theta)
  if(key==='2p'){u=Math.cbrt(2*rng()-1);sign=u<0?-1:1;} // pdf ~ u^2
  else if(key==='3d'){let ok=false;
   for(let k=0;k<60&&!ok;k++){u=2*rng()-1;const w=(3*u*u-1)/2;
    if(rng()<w*w)ok=true;}
   if(!ok)continue;sign=(3*u*u-1)<0?-1:1;}
  else{u=2*rng()-1;if(key==='2s')sign=r<2?1:-1;}
  const s=Math.sqrt(Math.max(0,1-u*u)),ph=rng()*Math.PI*2;
  pts.push({x:r*s*Math.cos(ph),y:r*u,z:r*s*Math.sin(ph),r:r,sign:sign});}
 return pts;}
// --- Hydrogen light: Rydberg formula, real measured lines (v162) ---
// 1/lambda = R_H (1/nf^2 - 1/ni^2), R_H for hydrogen (finite proton mass).
// Vacuum wavelengths; in air each line is ~0.03% shorter (H-alpha 656.3 nm).
const PHYS_RH=1.0967758e7,PHYS_HC_EV_NM=1239.84193;
function physLevelEv(n){return -13.598/(n*n);}
function physHydrogenLine(ni,nf){
 if(!(ni>nf&&nf>=1))return null;
 const lambdaNm=1e9/(PHYS_RH*(1/(nf*nf)-1/(ni*ni)));
 const series=nf===1?'Lyman':nf===2?'Balmer':nf===3?'Paschen':'Series nf='+nf;
 const region=lambdaNm<380?'ultraviolet — invisible':lambdaNm<=750?'visible light':'infrared — invisible';
 const names={'3-2':'Hα','4-2':'Hβ','5-2':'Hγ','6-2':'Hδ','2-1':'Lyα','4-3':'Paα'};
 return{ni:ni,nf:nf,lambdaNm:lambdaNm,energyEv:PHYS_HC_EV_NM/lambdaNm,
  series:series,region:region,name:names[ni+'-'+nf]||('n'+ni+'→'+nf)};}
function physWavelengthColor(nm){ // approximate visible colour (Bruton-style)
 if(nm<380)return'rgb(120,90,200)';if(nm>750)return'rgb(150,60,60)';
 let r=0,g=0,b=0;
 if(nm<440){r=(440-nm)/60;b=1;}else if(nm<490){g=(nm-440)/50;b=1;}
 else if(nm<510){g=1;b=(510-nm)/20;}else if(nm<580){r=(nm-510)/70;g=1;}
 else if(nm<645){r=1;g=(645-nm)/65;}else{r=1;}
 const f=nm<420?0.55+0.45*(nm-380)/40:nm>700?0.55+0.45*(750-nm)/50:1;
 const c=v=>Math.round(255*Math.pow(v*f,0.8));
 return'rgb('+c(r)+','+c(g)+','+c(b)+')';}

// --- Time dilation: orbiting clocks vs a ground clock (v186) ---
// Weak-field relativity, per day: gravity term +GM(1/R - 1/r)/c^2 (higher =
// weaker gravity = faster clock), speed term -v^2/(2c^2), v = sqrt(GM/r)
// for a circular orbit. Spherical Earth; ground rotation/geoid ignored
// (stated in app). GPS: +45.7 - 7.2 = +38.5 us/day, NIST says ~38.
const PHYS_GM_EARTH=3.986004418e14,PHYS_C=299792458,PHYS_R_EARTH=6371000;
function physClockOrbit(altKm){
 const r=PHYS_R_EARTH+altKm*1000;
 const v=Math.sqrt(PHYS_GM_EARTH/r);
 const day=86400e6; // microseconds per day factor
 const gravityUs=PHYS_GM_EARTH*(1/PHYS_R_EARTH-1/r)/(PHYS_C*PHYS_C)*day;
 const speedUs=-v*v/(2*PHYS_C*PHYS_C)*day;
 return{altKm:altKm,radiusKm:r/1000,speedKms:v/1000,
  gravityUsDay:gravityUs,speedUsDay:speedUs,netUsDay:gravityUs+speedUs};}

// --- Squeeze: Schwarzschild radius r_s = 2GM/c^2 (v202) ---
// Karl Schwarzschild, 1916. If a mass is squeezed inside r_s, not even
// light can leave: it is a black hole, and r_s is the event-horizon
// radius (non-spinning case). Double the mass, double the radius.
const PHYS_G_SI=6.674e-11;
const PHYS_SQUEEZE={
 moon:{name:'Moon',emoji:'🌙',massKg:7.35e22,realRadiusKm:1737.4,color:'#e5e7eb',
  note:'a grain of sand'},
 earth:{name:'Earth',emoji:'🌍',massKg:5.97e24,realRadiusKm:6371,color:'#38bdf8',
  note:'a marble'},
 sun:{name:'Sun',emoji:'☀️',massKg:1.99e30,realRadiusKm:695700,color:'#ffd76a',
  note:'a small city'},
 sgra:{name:'Sagittarius A*',emoji:'🕳️',massKg:4.3e6*1.99e30,realRadiusKm:null,
  color:'#f0abfc',note:'already a black hole — 4.3 million Suns'}};
function physSchwarzschildM(massKg){
 return 2*PHYS_G_SI*massKg/(PHYS_C*PHYS_C);}
function physSqueeze(key){
 const o=PHYS_SQUEEZE[key];if(!o)return null;
 const rsM=physSchwarzschildM(o.massKg);
 return{key:key,name:o.name,emoji:o.emoji,massKg:o.massKg,
  realRadiusKm:o.realRadiusKm,color:o.color,note:o.note,
  rsM:rsM,rsKm:rsM/1000,
  shrink:o.realRadiusKm?(o.realRadiusKm*1000)/rsM:null};}
function physFormatRadiusM(m){
 if(m<0.01)return (m*1000).toFixed(2)+' mm';
 if(m<1)return (m*100).toFixed(1)+' cm';
 if(m<1000)return m.toFixed(1)+' m';
 if(m<10000)return (m/1000).toFixed(2)+' km';
 if(m<1e9)return (m/1000).toLocaleString('en-US',{maximumFractionDigits:1})+' km';
 return (m/1e9).toFixed(1)+' million km';}
/*PHYS-CORE-END*/

// ---------- Lab UI ----------
const LAB_INFO={
 gravity:{title:'🪐 Gravity & Orbits — real N-body math',
  eq:'F = G·m₁·m₂ / r²  ·  leapfrog integration',
  body:'Every body pulls every other body, every step. Nothing is on rails — orbits are born from the equation alone. Drag on empty space and let go to throw a new star; its arrow is its starting velocity. Watch the energy drift: a good integrator keeps it near zero, and leapfrog does. Honest scale: masses and distances are scaled so you can see the Moon — the Sun–Earth–Moon preset keeps the true idea, not true sizes. Figure-8 is a real discovered solution (Chenciner & Montgomery, 2000): three equal stars chase each other on one figure-eight path forever.',
  src:'Simulation (Newton gravity). Figure-8 initial conditions: Chenciner–Montgomery.'},
 fabric:{title:'🌌 Spacetime Fabric — Einstein’s picture',
  eq:'Gμν = 8πTμν  ·  “matter tells space how to curve”',
  body:'Mass bends the sheet; the small ball does not get pulled — it rolls along the curve, and that rolling is what we call gravity. Drag to turn the sheet, drag a glowing mass to move it, add a second mass and watch the wells merge. This is the famous embedding picture, an approximation: real spacetime is 4-dimensional and the ball’s path is a geodesic. Mercury’s orbit and light bending near the Sun proved Einstein right; a black hole is this well, bottomless.',
  src:'Model of general relativity (embedding diagram), labelled approximation.'},
 atom:{title:'⚛️ Hydrogen Atom — a cloud of chances',
  eq:'Ĥψ = Eψ  ·  Schrödinger equation',
  body:'The electron is not a tiny planet. Each dot is one possible answer to “where is the electron?” — sampled from the real quantum probability |ψ|², solved from Schrödinger’s equation. Dense where the electron is likely, empty at the nodes where it can never be. Colour shows the wave’s sign (+ / −). 1s is a ball, 2s a shell in a shell, 2p two lobes, 3d a clover. One atom, one electron, a₀ = 0.53 Å — the size of reality’s smallest building block.',
  src:'Analytic hydrogen wavefunctions, rejection-sampled |ψ|². Simulation of measured quantum law.'},
 molecule:{title:'🧬 Molecule 3D — real coordinates',
  eq:'Ball-and-stick · CPK colours · Ångström scale',
  body:'These are not drawings. Atom positions are real computed 3D coordinates from PubChem (the world chemistry database), in Ångströms — drag to turn the molecule in your hand, pinch to zoom, tap any atom to name it. Water’s bend, caffeine’s rings, glucose the sugar fuel, aspirin the medicine: chemistry is geometry, and geometry is destiny.',
  src:'Measured/computed data: PubChem PUG REST 3D SDF, fetched 2026-12-27, CID on each card.'},
 time:{title:'🕰️ Time Itself — Einstein in your pocket',
  eq:'Δf/f ≈ GM(1/R − 1/r)/c² − v²/2c²  ·  microseconds per day',
  body:'Time is not one river for everyone. A clock high above Earth, in weaker gravity, ticks faster. A clock moving fast ticks slower. Both are real, and your phone proves it every day: GPS satellites fly about 20,200 km up at 3.9 km every second. Weaker gravity makes their clocks gain about 45 microseconds a day; their speed makes them lose about 7. Net: about 38 microseconds a day faster than clocks on Earth — NIST, the keeper of US time, says exactly this. Engineers tune the satellite clocks slow before launch, or the blue dot on your phone would drift kilometres wrong. Tap the Space Station: low and very fast, so speed wins and its clock loses about 25 microseconds a day. Higher still, gravity wins more. Honest notes: this model uses a round Earth and a circular orbit, and ignores Earth’s spin — the real GPS correction is finer, but the two fighting effects and their sizes are true.',
  src:'NIST, Putting Einstein to the Test (checked 2026-12-29): GPS clocks −7 µs/day speed, +45 µs/day gravity, net +38 µs/day. Formula: weak-field relativity, GM and c as in code.'},
 light:{title:'🌈 Hydrogen Light — one atom, exact colours',
  eq:'1/λ = R_H(1/n_f² − 1/n_i²)  ·  E_n = −13.598 eV / n²',
  body:'Hydrogen does not shine every colour. Its electron lives only on certain energy steps, and when it falls from one step to a lower one, the lost energy leaves as one photon of one exact colour. Fall 3→2: deep red H-alpha, 656 nm — the red glow of nebulae where stars are born. 4→2: blue-green. 5→2 and 6→2: violet. In 1885 a schoolteacher, Johann Balmer, found the pattern in four measured colours with no theory at all; in 1913 Bohr explained it with energy steps, and Schrödinger’s quantum mechanics kept the steps and replaced the orbits with the cloud you saw in the Hydrogen tab. Astronomers read these lines in starlight to learn what a star is made of — and when the whole pattern is shifted red, the star or galaxy is rushing away. Honest notes: wavelengths here are vacuum values from the Rydberg formula; in air H-alpha measures 656.3 nm. The level picture is true in energy, but the electron is a cloud, not a ball on a step.',
  src:'Formula + levels: OpenStax/LibreTexts Bohr theory of hydrogen, checked 2026-12-27. Measured air lines 656.3 / 486.1 / 434.0 / 410.2 nm (Balmer series).'},
 squeeze:{title:'🕳️ Squeeze — how small makes a black hole?',
  eq:'r_s = 2GM / c²  ·  Schwarzschild radius (1916)',
  body:'Every mass has a secret size. Squeeze it smaller than that size and gravity wins completely: not even light can escape, and you have made a black hole. That size is the Schwarzschild radius, found by Karl Schwarzschild in 1916, while Einstein’s gravity was still new. The rule is simple and surprising: double the mass, double the radius — no squares, no cubes. So the Moon would need to shrink to about 0.11 mm, a grain of sand. Earth to about 8.9 mm — a marble. The Sun, with 333,000 Earths of mass, to about 3 km, a small city. And Sagittarius A*, the giant already sitting in the centre of our galaxy at 4.3 million Suns, has a horizon about 12.7 million km in radius — bigger than the Sun itself, yet still tiny beside the galaxy. Nobody is squeezing anything: this is the size gravity itself sets. Honest notes: r_s is a radius, not a diameter; this is the simple non-spinning case (a spinning black hole has a slightly different horizon); and the picture is not to scale — real and squeezed sizes are so far apart that only a log scale, where each step means ten times, can show them on one screen.',
  src:'Schwarzschild radius, formula and examples (Earth ~9 mm, Sun ~3 km, Sgr A* 4.3M Suns), checked 2026-12-31: https://en.wikipedia.org/wiki/Schwarzschild_radius · G = 6.674×10⁻¹¹, c = 299,792,458 m/s, computed in code.'}};
let labMode='gravity',labOpen=false,labPlaying=true,labSpeed=1,labRaf=0,labLast=0;
let labPreset='sem',labBodies=[],labE0=0,labTrails={},labThrow=null,labScale=1;
let fabMasses=[],fabBall=null,fabYaw=0.6,fabPitch=0.95,fabZoom=1;
let atomKey='1s',atomPts=[],atomYaw=0.4,atomPitch=0.35,atomZoom=1;
let molData=null,molIdx=1,molYaw=0.5,molPitch=0.3,molZoom=1,molLoading=false;
let lightNi=3,lightNf=2,lightPhase=0;
let timeAlt=20200,timePhase=0;
let squeezeKey='earth',squeezePhase=0;
const labReduced=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
function labEl(id){return document.getElementById(id);}
function openPhysicsLab(){const p=labEl('labPage');if(!p)return;
 p.hidden=false;angiPanelOpen('labPage');labOpen=true;labPlaying=!labReduced();
 requestAnimationFrame(()=>p.classList.add('open'));
 labResize();labSetMode(labMode);labLoopStart();}
function closePhysicsLab(){const p=labEl('labPage');if(!p)return;angiPanelClose('labPage',()=>{
 labOpen=false;cancelAnimationFrame(labRaf);labRaf=0;
 p.classList.remove('open');setTimeout(()=>{p.hidden=true;angiPanelsChanged();},300);});}
function labSetMode(m){labMode=m;
 document.querySelectorAll('#labTabs button').forEach(b=>b.classList.toggle('on',b.dataset.lab===m));
 labEl('labInfo').hidden=true;
 if(m==='gravity'&&!labBodies.length)labResetGravity(labPreset);
 if(m==='fabric'&&!fabMasses.length)labResetFabric();
 if(m==='atom'&&!atomPts.length)labSetOrbital(atomKey);
 if(m==='molecule')labLoadMolecules();
 labRenderControls();labDraw(0);}
function labTogglePlay(){labPlaying=!labPlaying;labRenderControls();}
function labCycleSpeed(){labSpeed=labSpeed>=4?0.5:labSpeed*2;labRenderControls();}
function labReset(){if(labMode==='gravity')labResetGravity(labPreset);
 else if(labMode==='fabric')labResetFabric();
 else if(labMode==='atom')labSetOrbital(atomKey);
 else if(labMode==='light'){lightNi=3;lightNf=2;labRenderControls();}
 else if(labMode==='time'){timeAlt=20200;labRenderControls();}
 else if(labMode==='squeeze'){squeezeKey='earth';squeezePhase=0;labRenderControls();}
 else{molYaw=0.5;molPitch=0.3;molZoom=1;}
 labDraw(0);}
function labToggleInfo(){const i=labEl('labInfo');const inf=LAB_INFO[labMode];
 if(i.hidden){i.innerHTML='<h3>'+inf.title+'</h3><p class="labeq">'+inf.eq+'</p><p>'+inf.body+'</p><p class="labsrc">'+inf.src+'</p>';
  i.hidden=false;}else i.hidden=true;}
function labShowCard(html){const i=labEl('labInfo');i.innerHTML=html;i.hidden=false;}
function labRenderControls(){
 labEl('labPlay').textContent=labPlaying?'⏸ Pause':'▶ Play';
 labEl('labSpeed').textContent='Speed '+labSpeed+'×';
 const row=labEl('labPresets');let h='';
 if(labMode==='gravity'){
  h=[['sem','☀️ Sun·Earth·Moon'],['binary','⭐⭐ Binary stars'],['fig8','∞ Figure-8']]
   .map(p=>'<button class="'+(labPreset===p[0]?'on':'')+'" onclick="labResetGravity(\''+p[0]+'\')">'+p[1]+'</button>').join('');
  labEl('labHint').textContent='Drag empty space = throw a star · tap a body';
 }else if(labMode==='fabric'){
  h='<button onclick="fabAddMass()">➕ Add mass</button><button onclick="fabResetBall()">🔵 Roll the ball</button>';
  labEl('labHint').textContent='Drag = turn · drag a glowing mass = move it · pinch = zoom';
 }else if(labMode==='atom'){
  h=Object.keys(PHYS_ORBITALS).map(k=>'<button class="'+(atomKey===k?'on':'')+'" onclick="labSetOrbital(\''+k+'\')">'+k+'</button>').join('');
  labEl('labHint').textContent='Drag = turn the cloud · pinch = zoom · tap = story';
 }else if(labMode==='light'){
  h=[[3,2,'🔴 Hα 3→2'],[4,2,'🩵 Hβ 4→2'],[5,2,'🔵 Hγ 5→2'],[6,2,'🟣 Hδ 6→2'],[2,1,'☀️ Lyα 2→1 UV'],[4,3,'🌡️ Paα 4→3 IR']]
   .map(p=>'<button class="'+(lightNi===p[0]&&lightNf===p[1]?'on':'')+'" onclick="labSetLine('+p[0]+','+p[1]+')">'+p[2]+'</button>').join('');
  labEl('labHint').textContent='Tap a jump — the electron falls, one exact colour leaves · tap model = story';
 }else if(labMode==='time'){
  h=[[400,'🛰️ Space Station 400 km'],[20200,'📍 GPS 20,200 km'],[35786,'🌐 GEO 35,786 km']]
   .map(p=>'<button class="'+(timeAlt===p[0]?'on':'')+'" onclick="labSetTime('+p[0]+')">'+p[1]+'</button>').join('');
  labEl('labHint').textContent='Tap a height — gravity and speed fight over the clock · tap model = story';
 }else if(labMode==='squeeze'){
  h=Object.keys(PHYS_SQUEEZE).map(k=>'<button class="'+(squeezeKey===k?'on':'')+'" onclick="labSetSqueeze(\''+k+'\')">'+PHYS_SQUEEZE[k].emoji+' '+PHYS_SQUEEZE[k].name+'</button>').join('');
  labEl('labHint').textContent='Tap a world — watch it squeeze to its black-hole size · tap model = story';
 }else{
  h=molData?molData.molecules.map((m,i)=>'<button class="'+(molIdx===i?'on':'')+'" onclick="labSetMolecule('+i+')">'+m.name+'</button>').join('')
           :'<button>Loading molecules…</button>';
  labEl('labHint').textContent='Drag = turn · pinch = zoom · tap an atom';
 }
 row.innerHTML=h;}
// --- gravity state ---
function labResetGravity(p){labPreset=p;labBodies=physPreset(p);
 labScale=p==='fig8'?2.6:1;labTrails={};labThrow=null;
 labE0=physEnergy(labBodies);labRenderControls();labDraw(0);}
function labGravityStep(dt){
 const base=labPreset==='fig8'?0.004:0.006;
 const steps=Math.max(1,Math.round(6*labSpeed));
 for(let s=0;s<steps;s++)physStep(labBodies,base);
 labBodies.forEach((b,i)=>{const t=labTrails[i]||(labTrails[i]=[]);
  t.push([b.x,b.y]);if(t.length>110)t.shift();});}
// --- fabric state ---
function labResetFabric(){fabMasses=[{x:0,y:0,m:1.6}];fabResetBall();labRenderControls();labDraw(0);}
function fabResetBall(){fabBall={x:-6.5,y:0,vx:0,vy:0.62};labDraw(0);}
function fabAddMass(){if(fabMasses.length>=3){toast('Three masses is plenty 🌌');return;}
 fabMasses.push({x:4.5,y:2.5,m:1.1});labDraw(0);}
function fabStep(dt){if(!fabBall)return;const sub=4;
 for(let s=0;s<sub;s++){let ax=0,ay=0;
  for(const M of fabMasses){const dx=M.x-fabBall.x,dy=M.y-fabBall.y;
   const r2=dx*dx+dy*dy+0.6,inv=2.6*M.m/(r2*Math.sqrt(r2));
   ax+=dx*inv;ay+=dy*inv;}
  fabBall.vx+=ax*dt/sub;fabBall.vy+=ay*dt/sub;
  fabBall.x+=fabBall.vx*dt/sub;fabBall.y+=fabBall.vy*dt/sub;}
 if(Math.hypot(fabBall.x,fabBall.y)>13)fabResetBall();}
// --- atom state ---
function labSetOrbital(k){atomKey=k;
 atomPts=physSampleOrbital(k,2400,Math.random);
 labRenderControls();labDraw(0);}
// --- hydrogen light state ---
function labSetLine(ni,nf){lightNi=ni;lightNf=nf;labRenderControls();labDraw(0);}
function labSetTime(alt){timeAlt=alt;labRenderControls();labDraw(0);}
function labSetSqueeze(k){squeezeKey=k;squeezePhase=0;labRenderControls();labDraw(0);}
// --- molecule state ---
function labLoadMolecules(){if(molData||molLoading)return;molLoading=true;
 fetch('/data/molecules.json').then(r=>r.json()).then(d=>{molData=d;molLoading=false;
  labRenderControls();labDraw(0);})
 .catch(()=>{molLoading=false;labEl('labHint').textContent='Molecules need internet once 🧬';});}
function labSetMolecule(i){molIdx=i;molYaw=0.5;molPitch=0.3;molZoom=1;
 labRenderControls();labDraw(0);}
const CPK={H:['#ffffff',0.32,'Hydrogen'],C:['#909090',0.55,'Carbon'],
 N:['#3050f8',0.52,'Nitrogen'],O:['#ff0d0d',0.52,'Oxygen'],
 S:['#ffff30',0.7,'Sulfur'],P:['#ff8000',0.7,'Phosphorus']};
// --- canvas ---
function labResize(){const c=labEl('labCanvas');if(!c)return;
 const r=c.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);
 c.width=Math.max(50,Math.round(r.width*d));c.height=Math.max(50,Math.round(r.height*d));}
window.addEventListener('resize',()=>{if(labOpen){labResize();labDraw(0);}});
function labLoopStart(){if(labRaf)return;labLast=performance.now();
 const tick=t=>{if(!labOpen){labRaf=0;return;}
  const dt=Math.min(0.05,(t-labLast)/1000);labLast=t;
  if(labPlaying&&!document.hidden){
   if(labMode==='gravity')labGravityStep(dt);
   else if(labMode==='fabric')fabStep(dt*labSpeed*0.55);
   else if(labMode==='atom'&&!labReduced())atomYaw+=dt*0.25*labSpeed;
   else if(labMode==='molecule'&&!labReduced())molYaw+=dt*0.45*labSpeed;
   else if(labMode==='light')lightPhase+=dt*7*labSpeed;
   else if(labMode==='time')timePhase+=dt*0.5*labSpeed;
   else if(labMode==='squeeze')squeezePhase+=dt*0.35*labSpeed;
   labDraw(dt);}
  labRaf=requestAnimationFrame(tick);};
 labRaf=requestAnimationFrame(tick);}
function labProject(x,y,z,yaw,pitch,scale,cx,cy){
 const cy1=Math.cos(yaw),sy1=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const X=x*cy1-z*sy1,Z=x*sy1+z*cy1;
 const Y=y*cp-Z*sp,Z2=y*sp+Z*cp;
 return[cx+X*scale,cy-Y*scale,Z2];}
function labDraw(dt){const c=labEl('labCanvas');if(!c||!labOpen)return;
 const ctx=c.getContext('2d'),W=c.width,H=c.height;
 const g=ctx.createRadialGradient(W/2,H*0.42,10,W/2,H/2,Math.max(W,H)*0.75);
 g.addColorStop(0,'#141038');g.addColorStop(0.55,'#070418');g.addColorStop(1,'#02010a');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // quiet starfield
 ctx.fillStyle='rgba(255,255,255,.5)';
 const rng=physRng(42);
 for(let i=0;i<90;i++){const x=rng()*W,y=rng()*H;ctx.globalAlpha=0.12+rng()*0.4;
  ctx.fillRect(x,y,1.4,1.4);}
 ctx.globalAlpha=1;
 if(labMode==='gravity')labDrawGravity(ctx,W,H);
 else if(labMode==='fabric')labDrawFabric(ctx,W,H);
 else if(labMode==='atom')labDrawAtom(ctx,W,H);
 else if(labMode==='light')labDrawLight(ctx,W,H);
 else if(labMode==='time')labDrawTime(ctx,W,H);
 else if(labMode==='squeeze')labDrawSqueeze(ctx,W,H);
 else labDrawMolecule(ctx,W,H);}
function labReadout(t){const r=labEl('labReadout');if(r&&r.textContent!==t)r.textContent=t;}
function labDrawGravity(ctx,W,H){
 const unit=Math.min(W,H)/26*labScale,cx=W/2,cy=H/2;
 const px=b=>[cx+b.x*unit,cy+b.y*unit*0.92]; // slight tilt, labelled top-down-ish
 labBodies.forEach((b,i)=>{const t=labTrails[i];if(!t||t.length<2)return;
  ctx.beginPath();t.forEach((p,j)=>{const X=cx+p[0]*unit,Y=cy+p[1]*unit*0.92;
   j?ctx.lineTo(X,Y):ctx.moveTo(X,Y);});
  ctx.strokeStyle=b.c+'55';ctx.lineWidth=1.6;ctx.stroke();});
 labBodies.forEach(b=>{const[X,Y]=px(b);
  const gr=ctx.createRadialGradient(X-b.r*0.3,Y-b.r*0.3,1,X,Y,b.r*2.6);
  gr.addColorStop(0,'#ffffff');gr.addColorStop(0.25,b.c);gr.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(X,Y,b.r*2.6,0,7);ctx.fill();
  ctx.fillStyle=b.c;ctx.beginPath();ctx.arc(X,Y,b.r,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.92)';ctx.font='700 12px system-ui';
  ctx.textAlign='center';ctx.fillText(b.name,X,Y-b.r-7);});
 if(labThrow){ctx.strokeStyle='#f0abfc';ctx.lineWidth=2.5;ctx.setLineDash([6,5]);
  ctx.beginPath();ctx.moveTo(labThrow.x0,labThrow.y0);
  ctx.lineTo(labThrow.x1,labThrow.y1);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='#f0abfc';ctx.beginPath();
  ctx.arc(labThrow.x0,labThrow.y0,9,0,7);ctx.fill();}
 const E=physEnergy(labBodies);
 const drift=labE0?Math.abs((E-labE0)/labE0)*100:0;
 labReadout('F = G·m₁m₂/r² · bodies '+labBodies.length+
  ' · energy drift '+drift.toFixed(3)+'% (leapfrog proof)');}
function labDrawFabric(ctx,W,H){
 const scale=Math.min(W,H)/24*fabZoom,cx=W/2,cy=H*0.54,N=25,R=10;
 const pt=(x,y)=>labProject(x,physFabricZ(x,y,fabMasses),y,fabYaw,fabPitch,scale,cx,cy);
 ctx.lineWidth=1;
 for(let i=0;i<N;i++){const a=-R+2*R*i/(N-1);
  ctx.beginPath();
  for(let j=0;j<N;j++){const b=-R+2*R*j/(N-1),p=pt(a,b);
   j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}
  ctx.strokeStyle='rgba(125,211,252,.34)';ctx.stroke();
  ctx.beginPath();
  for(let j=0;j<N;j++){const b=-R+2*R*j/(N-1),p=pt(b,a);
   j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}
  ctx.strokeStyle='rgba(240,171,252,.26)';ctx.stroke();}
 fabMasses.forEach(M=>{const p=pt(M.x,M.y);
  const gr=ctx.createRadialGradient(p[0],p[1],1,p[0],p[1],44);
  gr.addColorStop(0,'#fff7d6');gr.addColorStop(0.3,'#ffb347');gr.addColorStop(1,'rgba(255,140,0,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(p[0],p[1],44,0,7);ctx.fill();
  ctx.fillStyle='#ffd76a';ctx.beginPath();ctx.arc(p[0],p[1],11,0,7);ctx.fill();
  M._sx=p[0];M._sy=p[1];});
 if(fabBall){const p=pt(fabBall.x,fabBall.y);
  ctx.fillStyle='#7dd3fc';ctx.beginPath();ctx.arc(p[0],p[1]-7,7,0,7);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1.4;ctx.stroke();}
 labReadout('Gμν = 8πTμν · masses '+fabMasses.length+
  ' · ball rolls on curved space (approximation, labelled)');}
function labDrawAtom(ctx,W,H){
 const o=PHYS_ORBITALS[atomKey];
 const scale=Math.min(W,H)/(o.meanR*4.6)*atomZoom,cx=W/2,cy=H/2;
 const pts=atomPts.map(p=>{const q=labProject(p.x,p.y,p.z,atomYaw,atomPitch,scale,cx,cy);
  return[q[0],q[1],q[2],p.sign];}).sort((a,b)=>a[2]-b[2]);
 for(const p of pts){ctx.fillStyle=p[3]>0?'rgba(45,212,191,.75)':'rgba(244,114,182,.75)';
  ctx.beginPath();ctx.arc(p[0],p[1],1.7,0,7);ctx.fill();}
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx,cy,3.4,0,7);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.85)';ctx.font='700 12px system-ui';ctx.textAlign='center';
 ctx.fillText('proton +',cx,cy-11);
 labReadout(o.label+' · '+o.eq+' · ⟨r⟩ = '+o.meanR+' a₀ · |ψ|² sampled');}
function labDrawMolecule(ctx,W,H){
 if(!molData){labReadout('Loading real PubChem coordinates…');return;}
 const mol=molData.molecules[molIdx];
 let ext=0;mol.atoms.forEach(a=>{ext=Math.max(ext,Math.hypot(a[1],a[2],a[3]));});
 const scale=Math.min(W,H)/(ext*2.7+1)*molZoom,cx=W/2,cy=H/2;
 const P=mol.atoms.map(a=>labProject(a[1],a[2],a[3],molYaw,molPitch,scale,cx,cy));
 mol.bonds.forEach(b=>{ctx.strokeStyle='rgba(230,230,245,.85)';
  ctx.lineWidth=b[2]>=2?5:3;ctx.beginPath();
  ctx.moveTo(P[b[0]][0],P[b[0]][1]);ctx.lineTo(P[b[1]][0],P[b[1]][1]);ctx.stroke();});
 const order=mol.atoms.map((a,i)=>i).sort((a,b)=>P[a][2]-P[b][2]);
 order.forEach(i=>{const a=mol.atoms[i],cpk=CPK[a[0]]||['#cccccc',0.5,a[0]];
  const r=cpk[1]*scale*0.62;
  const gr=ctx.createRadialGradient(P[i][0]-r*0.35,P[i][1]-r*0.35,1,P[i][0],P[i][1],r);
  gr.addColorStop(0,'#ffffff');gr.addColorStop(0.35,cpk[0]);gr.addColorStop(1,'rgba(0,0,0,.55)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(P[i][0],P[i][1],r,0,7);ctx.fill();
  if(a[0]!=='H'){ctx.fillStyle=a[0]==='C'?'#fff':'#fff';
   ctx.font='800 '+Math.max(10,r*0.8)+'px system-ui';ctx.textAlign='center';
   ctx.fillText(a[0],P[i][0],P[i][1]+r*0.3);}
  mol.atoms[i]._sx=P[i][0];mol.atoms[i]._sy=P[i][1];mol.atoms[i]._sr=r;});
 labReadout(mol.name+' '+mol.formula+' · '+mol.atoms.length+' atoms · PubChem CID '+
  mol.cid+' · real 3D coordinates (Å)');}
function labDrawLight(ctx,W,H){
 const line=physHydrogenLine(lightNi,lightNf);
 const col=physWavelengthColor(line.lambdaNm);
 const x0=W*0.16,x1=W*0.56,yTop=H*0.13,yBot=H*0.74;
 const yOf=n=>yBot-(physLevelEv(n)+13.598)/13.598*(yBot-yTop);
 ctx.font='700 13px system-ui';ctx.textAlign='right';
 for(let n=1;n<=6;n++){const y=yOf(n),hot=(n===lightNi||n===lightNf);
  ctx.strokeStyle=hot?col:'rgba(190,200,255,.45)';ctx.lineWidth=hot?3.4:1.6;
  ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();
  ctx.fillStyle=hot?'#ffffff':'rgba(220,228,255,.75)';
  ctx.fillText('n='+n,x0-9,y+4);
  ctx.textAlign='left';ctx.fillStyle='rgba(190,200,255,.6)';
  ctx.fillText(physLevelEv(n).toFixed(2)+' eV',x1+9,y+4);ctx.textAlign='right';}
 ctx.fillStyle='rgba(220,228,255,.75)';ctx.textAlign='left';
 ctx.fillText('free electron · 0 eV',x0,yTop-12);
 // electron falls, photon wave leaves to the right
 const ax=(x0+x1)/2,yi=yOf(lightNi),yf=yOf(lightNf);
 ctx.strokeStyle=col;ctx.lineWidth=3;ctx.setLineDash([7,6]);
 ctx.beginPath();ctx.moveTo(ax,yi);ctx.lineTo(ax,yf);ctx.stroke();ctx.setLineDash([]);
 ctx.beginPath();ctx.moveTo(ax-8,yf-13);ctx.lineTo(ax+8,yf-13);ctx.lineTo(ax,yf-1);
 ctx.closePath();ctx.fillStyle=col;ctx.fill();
 ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(ax,yi,6,0,7);ctx.fill();
 ctx.font='800 13px system-ui';ctx.fillStyle='#ffffff';
 ctx.fillText('e⁻ falls '+lightNi+'→'+lightNf,ax+14,(yi+yf)/2+4);
 const wy=(yi+yf)/2,wx0=x1+86,wx1=W*0.97;
 if(wx1>wx0+30){ctx.strokeStyle=col;ctx.lineWidth=3.2;ctx.beginPath();
  for(let x=wx0;x<=wx1;x+=3){const y=wy+Math.sin((x-wx0)/13-lightPhase)*11;
   x===wx0?ctx.moveTo(x,y):ctx.lineTo(x,y);}
  ctx.stroke();
  ctx.fillStyle=col;ctx.font='900 17px system-ui';ctx.textAlign='center';
  ctx.fillText(line.name+' · '+line.lambdaNm.toFixed(1)+' nm',(wx0+wx1)/2,wy-26);
  ctx.fillStyle='rgba(255,255,255,.88)';ctx.font='700 12px system-ui';
  ctx.fillText(line.energyEv.toFixed(2)+' eV photon',(wx0+wx1)/2,wy+34);}
 // spectrum strip, log scale 90..2200 nm: UV | visible rainbow | IR
 const sx0=W*0.07,sx1=W*0.93,sy=H*0.86,sh=Math.max(16,H*0.035);
 const xOf=nm=>sx0+(Math.log(nm/90)/Math.log(2200/90))*(sx1-sx0);
 ctx.fillStyle='rgba(120,90,200,.35)';ctx.fillRect(sx0,sy,xOf(380)-sx0,sh);
 for(let nm=380;nm<750;nm+=4){ctx.fillStyle=physWavelengthColor(nm);
  ctx.fillRect(xOf(nm),sy,xOf(nm+4)-xOf(nm)+1,sh);}
 ctx.fillStyle='rgba(150,60,60,.35)';ctx.fillRect(xOf(750),sy,sx1-xOf(750),sh);
 const mx=xOf(line.lambdaNm);
 ctx.strokeStyle='#ffffff';ctx.lineWidth=2.6;
 ctx.beginPath();ctx.moveTo(mx,sy-9);ctx.lineTo(mx,sy+sh+9);ctx.stroke();
 ctx.fillStyle='rgba(255,255,255,.9)';ctx.font='700 11px system-ui';ctx.textAlign='center';
 ctx.fillText('UV',(sx0+xOf(380))/2,sy+sh+22);
 ctx.fillText('visible',(xOf(380)+xOf(750))/2,sy+sh+22);
 ctx.fillText('infrared',(xOf(750)+sx1)/2,sy+sh+22);
 labReadout(line.name+' · '+line.series+' series · λ = '+line.lambdaNm.toFixed(1)+
  ' nm (vacuum) · E = '+line.energyEv.toFixed(2)+' eV · '+line.region+
  ' · levels true in energy');}

function labDrawTime(ctx,W,H){
 const o=physClockOrbit(timeAlt);
 const cx=W/2,cy=H*0.40,earthR=Math.min(W,H)*0.16;
 const orbitR=earthR+Math.min(W,H)*0.20;
 // orbit ring + satellite
 ctx.strokeStyle='rgba(125,211,252,.45)';ctx.lineWidth=1.6;ctx.setLineDash([5,6]);
 ctx.beginPath();ctx.arc(cx,cy,orbitR,0,7);ctx.stroke();ctx.setLineDash([]);
 const sx=cx+Math.cos(timePhase)*orbitR,sy=cy+Math.sin(timePhase)*orbitR*0.42;
 ctx.font='26px system-ui';ctx.textAlign='center';
 ctx.fillText(timeAlt===400?'🛰️':'📡',sx,sy+9);
 // Earth
 const gr=ctx.createRadialGradient(cx-earthR*0.35,cy-earthR*0.35,2,cx,cy,earthR);
 gr.addColorStop(0,'#7dd3fc');gr.addColorStop(0.6,'#2563eb');gr.addColorStop(1,'#172554');
 ctx.fillStyle=gr;ctx.beginPath();ctx.arc(cx,cy,earthR,0,7);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.95)';ctx.font='800 13px system-ui';
 ctx.fillText('🌍 Earth clock',cx,cy+4);
 ctx.fillStyle='rgba(220,228,255,.85)';ctx.font='700 12px system-ui';
 const name=timeAlt===400?'Space Station':timeAlt===20200?'GPS satellite':'GEO satellite';
 ctx.fillText(name+' · '+o.altKm.toLocaleString()+' km up · '+o.speedKms.toFixed(1)+' km/s',cx,cy-earthR-34);
 // two fighting bars + net, scale 55 us/day = half width
 const bx=W*0.10,bw=W*0.80,mid=bx+bw/2,scale=(bw/2)/55;
 const rows=[['Gravity: higher = faster',o.gravityUsDay,'#34d399'],
             ['Speed: faster = slower',o.speedUsDay,'#f472b6'],
             ['Net vs Earth clock',o.netUsDay,'#fbbf24']];
 let y=H*0.68;
 ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1;
 rows.forEach(r=>{
  ctx.fillStyle='rgba(255,255,255,.92)';ctx.font='700 12px system-ui';ctx.textAlign='left';
  ctx.fillText(r[0],bx,y-6);
  ctx.textAlign='right';ctx.fillStyle=r[2];ctx.font='900 14px system-ui';
  ctx.fillText((r[1]>=0?'+':'')+r[1].toFixed(1)+' µs/day',bx+bw,y-6);
  ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(bx,y,bw,13);
  ctx.fillStyle=r[2];
  if(r[1]>=0)ctx.fillRect(mid,y,r[1]*scale,13);
  else ctx.fillRect(mid+r[1]*scale,y,-r[1]*scale,13);
  y+=H*0.085;});
 ctx.beginPath();ctx.moveTo(mid,H*0.66);ctx.lineTo(mid,y-H*0.05);ctx.stroke();
 labReadout(name+' clock '+(o.netUsDay>=0?'gains ':'loses ')+
  Math.abs(o.netUsDay).toFixed(1)+' µs/day vs Earth · gravity +'+
  o.gravityUsDay.toFixed(1)+' · speed '+o.speedUsDay.toFixed(1)+
  ' · round-Earth model, labelled');}

function labDrawSqueeze(ctx,W,H){
 const o=physSqueeze(squeezeKey);
 const cx=W/2,cy=H*0.38,R=Math.min(W,H)*0.27;
 // shrink cycle 0..1..0 (ease), object falls to a horizon dot
 const cyc=(Math.sin(squeezePhase*Math.PI*2-Math.PI/2)+1)/2;
 const shrinkF=Math.pow(1-cyc,2.2); // 1 = real size, 0 = squeezed
 const rNow=Math.max(3,R*shrinkF);
 // dashed real-size outline, always visible
 ctx.strokeStyle='rgba(220,228,255,.55)';ctx.lineWidth=1.8;ctx.setLineDash([6,6]);
 ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle='rgba(255,255,255,.92)';ctx.font='800 14px system-ui';ctx.textAlign='center';
 ctx.fillText(o.emoji+' '+o.name,cx,cy-R-26);
 ctx.font='700 12px system-ui';ctx.fillStyle='rgba(220,228,255,.85)';
 ctx.fillText(o.realRadiusKm?('real radius '+o.realRadiusKm.toLocaleString()+' km')
   :'already a black hole — this is its horizon',cx,cy-R-8);
 // the body, shrinking
 const gr=ctx.createRadialGradient(cx-rNow*0.35,cy-rNow*0.35,1,cx,cy,Math.max(rNow,1));
 gr.addColorStop(0,'#ffffff');gr.addColorStop(0.35,o.color);gr.addColorStop(1,'rgba(0,0,0,.65)');
 ctx.fillStyle=gr;ctx.beginPath();ctx.arc(cx,cy,rNow,0,7);ctx.fill();
 // horizon ring + label when squeezed small
 if(rNow<R*0.35){
  ctx.strokeStyle='#fbbf24';ctx.lineWidth=2.6;
  ctx.beginPath();ctx.arc(cx,cy,Math.max(9,rNow+7),0,7);ctx.stroke();
  ctx.fillStyle='#fbbf24';ctx.font='900 13px system-ui';
  ctx.fillText('🕳️ horizon r_s = '+physFormatRadiusM(o.rsM),cx,cy+R+26);
 }else{
  ctx.fillStyle='rgba(255,255,255,.85)';ctx.font='700 12px system-ui';
  ctx.fillText('squeezing… gravity is winning',cx,cy+R+26);}
 // log-scale strip: squeeze radii of all four, each step = x10
 const sx0=W*0.09,sx1=W*0.91,sy=H*0.80;
 const lo=-4,hi=8; // log10 metres: 0.1mm .. 100M km
 const xOf=m=>sx0+(Math.log10(m)-lo)/(hi-lo)*(sx1-sx0);
 ctx.strokeStyle='rgba(255,255,255,.4)';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(sx0,sy);ctx.lineTo(sx1,sy);ctx.stroke();
 ctx.font='700 10px system-ui';ctx.fillStyle='rgba(220,228,255,.7)';
 for(let e=lo;e<=hi;e++){const x=xOf(Math.pow(10,e));
  ctx.beginPath();ctx.moveTo(x,sy-5);ctx.lineTo(x,sy+5);ctx.stroke();}
 ctx.fillText('0.1 mm',sx0+14,sy+22);ctx.fillText('1 m',xOf(1),sy+22);
 ctx.fillText('1 km',xOf(1000),sy+22);ctx.fillText('1M km',xOf(1e9),sy+22);
 Object.keys(PHYS_SQUEEZE).forEach(k=>{const q=physSqueeze(k),x=xOf(q.rsM);
  const on=k===squeezeKey;
  ctx.fillStyle=on?'#fbbf24':q.color;
  ctx.beginPath();ctx.arc(x,sy,on?7:5,0,7);ctx.fill();
  ctx.font=(on?'900 ':'700 ')+'11px system-ui';
  ctx.fillText(q.emoji+' '+physFormatRadiusM(q.rsM),x,sy-14);});
 ctx.fillStyle='rgba(255,255,255,.8)';ctx.font='700 11px system-ui';
 ctx.fillText('log scale — each big step is 10× · picture not to scale',cx,sy+42);
 labReadout(o.name+' squeezed to r_s = '+physFormatRadiusM(o.rsM)+
  ' ('+o.note+') · r_s = 2GM/c² · double mass = double radius'+
  (o.shrink?' · about '+Math.round(o.shrink).toLocaleString()+'× smaller than real':'')+
  ' · non-spinning, radius not diameter');}

// --- pointer: drag / pinch / tap per model ---
(function(){const c=document.getElementById('labCanvas');if(!c)return;
 const ptrs=new Map();let start=null,pinchD=0,dragMass=null;
 const pos=e=>{const r=c.getBoundingClientRect();
  return[(e.clientX-r.left)*(c.width/r.width),(e.clientY-r.top)*(c.height/r.height)];};
 c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);
  const[x,y]=pos(e);ptrs.set(e.pointerId,[x,y]);
  if(ptrs.size===1){start={x:x,y:y,t:Date.now(),moved:false};
   dragMass=null;
   if(labMode==='fabric')dragMass=fabMasses.find(M=>M._sx!==undefined&&
     Math.hypot(M._sx-x,M._sy-y)<46)||null;
   if(labMode==='gravity')labThrow={x0:x,y0:y,x1:x,y1:y};}
  else if(ptrs.size===2){const v=[...ptrs.values()];
   pinchD=Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1]);labThrow=null;}});
 c.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;
  const[x,y]=pos(e),prev=ptrs.get(e.pointerId);ptrs.set(e.pointerId,[x,y]);
  if(ptrs.size===2){const v=[...ptrs.values()];
   const d=Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1]);
   if(pinchD>0){const f=d/pinchD;
    if(labMode==='fabric')fabZoom=Math.min(2.6,Math.max(0.45,fabZoom*f));
    else if(labMode==='atom')atomZoom=Math.min(3,Math.max(0.4,atomZoom*f));
    else if(labMode==='molecule')molZoom=Math.min(3,Math.max(0.4,molZoom*f));
    else labScale=Math.min(4,Math.max(0.35,labScale*f));}
   pinchD=d;if(start)start.moved=true;labDraw(0);return;}
  if(!start)return;
  const dx=x-prev[0],dy=y-prev[1];
  if(Math.hypot(x-start.x,y-start.y)>9)start.moved=true;
  if(labMode==='gravity'&&labThrow){labThrow.x1=x;labThrow.y1=y;}
  else if(labMode==='fabric'){
   if(dragMass){const s=Math.min(c.width,c.height)/24*fabZoom;
    dragMass.x=Math.max(-9,Math.min(9,dragMass.x+dx/s));
    dragMass.y=Math.max(-9,Math.min(9,dragMass.y+dy/(s*0.6)));}
   else{fabYaw+=dx*0.008;fabPitch=Math.max(0.25,Math.min(1.35,fabPitch+dy*0.005));}}
  else if(labMode==='atom'){atomYaw+=dx*0.01;
   atomPitch=Math.max(-1.3,Math.min(1.3,atomPitch+dy*0.008));}
  else if(labMode==='molecule'){molYaw+=dx*0.012;
   molPitch=Math.max(-1.4,Math.min(1.4,molPitch+dy*0.01));}
  labDraw(0);});
 const end=e=>{const was=ptrs.get(e.pointerId);ptrs.delete(e.pointerId);
  if(!was||ptrs.size>0)return;
  const[x,y]=was,tap=start&&!start.moved&&Date.now()-start.t<350;
  if(labMode==='gravity'&&labThrow){
   const unit=Math.min(c.width,c.height)/26*labScale;
   const vx=(labThrow.x1-labThrow.x0)/unit*0.16;
   const vy=(labThrow.y1-labThrow.y0)/(unit*0.92)*0.16;
   if(!tap&&Math.hypot(vx,vy)>0.08){
    if(labBodies.length>=24){labBodies.splice(3,1);}
    labBodies.push({name:'Thrown star',
     x:(labThrow.x0-c.width/2)/unit,y:(labThrow.y0-c.height/2)/(unit*0.92),
     vx:vx,vy:vy,m:2.5,r:8,c:'#f0abfc'});
    labE0=physEnergy(labBodies);toast('⭐ Star thrown — gravity decides now');}
   labThrow=null;}
  if(tap)labTap(x,y);
  start=null;dragMass=null;labDraw(0);};
 c.addEventListener('pointerup',end);
 c.addEventListener('pointercancel',end);})();
function labTap(x,y){const c=labEl('labCanvas');
 if(labMode==='gravity'){
  const unit=Math.min(c.width,c.height)/26*labScale;
  let best=null,bd=1e9;
  labBodies.forEach(b=>{const d=Math.hypot(c.width/2+b.x*unit-x,
    c.height/2+b.y*unit*0.92-y);if(d<bd){bd=d;best=b;}});
  if(best&&bd<52){const sp=Math.hypot(best.vx,best.vy);
   labShowCard('<h3>'+best.name+'</h3><p>Mass '+best.m+' (scaled units) · speed '+
    sp.toFixed(2)+' · position ('+best.x.toFixed(1)+', '+best.y.toFixed(1)+
    ')</p><p>It is not following a track. Every step, gravity from all other bodies bends its path — that bending is the orbit.</p>');
   return;}}
 if(labMode==='molecule'&&molData){const mol=molData.molecules[molIdx];
  let best=null,bd=1e9;
  mol.atoms.forEach(a=>{if(a._sx===undefined)return;
   const d=Math.hypot(a._sx-x,a._sy-y);if(d<bd){bd=d;best=a;}});
  if(best&&bd<Math.max(34,best._sr+14)){const cpk=CPK[best[0]]||['#ccc',0.5,best[0]];
   labShowCard('<h3>'+cpk[2]+' · '+best[0]+'</h3><p>Inside '+mol.name+' '+mol.formula+
    '. '+mol.note+'</p><p class="labsrc">Real coordinates: <a href="'+mol.url+
    '" target="_blank" rel="noopener">PubChem CID '+mol.cid+'</a> · fetched 2026-12-27</p>');
   return;}}
 labToggleInfo();}
