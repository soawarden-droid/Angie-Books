/* Milestones: Brain + Universe journeys, kid-from-zero, one day deeper. */
(function(){
let MS=null,cur=null,lesson=null;
const $=id=>document.getElementById(id);
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function done(id){try{return JSON.parse(localStorage.getItem('angi-ms-'+id)||'[]')}catch(e){return[]}}
function mark(id,day){const d=done(id);if(!d.includes(day)){d.push(day);localStorage.setItem('angi-ms-'+id,JSON.stringify(d))}}
async function load(){if(MS)return MS;const r=await fetch('/data/milestones.json?v=201',{cache:'no-store'});MS=await r.json();return MS}
window.openMilestones=async function(){const p=$('msPanel');p.hidden=false;document.body.style.overflow='hidden';history.pushState({ms:1},'');renderHome(await load())};
window.closeMilestones=function(){ $('msPanel').hidden=true;document.body.style.overflow='';cur=null;lesson=null};
window.addEventListener('popstate',()=>{if(!$('msPanel').hidden)closeMilestones()});
function renderHome(d){cur=null;lesson=null;$('msBody').innerHTML=`<div class="ms-hero"><div class="ms-kick">Milestones ✿</div><h2>Start like a kid.<br>Grow deep, day by day.</h2><p>Not random news. One road, from zero, deeper every day — for months.</p></div>`+d.journeys.map(j=>{const dn=done(j.id).length,total=j.roadmap.length,pct=Math.round(dn/total*100);return `<button class="ms-card" onclick="msJourney('${j.id}')"><span class="ms-ico">${j.icon}</span><span class="ms-cardtx"><b>${esc(j.title)}</b><small>${esc(j.sub)}</small><span class="ms-bar"><i style="width:${pct}%;background:${j.color}"></i></span><small>Day ${j.lessons.length} ready · ${dn} finished · ${total} steps on the road</small></span><span class="ms-go">›</span></button>`}).join('')+`<p class="ms-foot">Voice, debate and visual join each lesson in the daily chain. Progress is saved on this phone.</p>`;$('msBody').scrollTop=0}
window.msJourney=function(id){const j=MS.journeys.find(x=>x.id===id);cur=j;const dn=done(id);
$('msBody').innerHTML=`<button class="ms-back" onclick="msHome()">← Milestones</button><div class="ms-hero sm"><div class="ms-big">${j.icon}</div><h2>${esc(j.title)}</h2><p>${esc(j.sub)}</p></div>
<h3 class="ms-h">Ready lessons</h3>`+j.lessons.map(l=>`<button class="ms-lesson" onclick="msLesson(${l.day})"><b>Day ${l.day}</b><span>${esc(l.title)}<small>${l.minutes} min · ${dn.includes(l.day)?'✓ finished':'tap to read'}</small></span><span>›</span></button>`).join('')+
`<h3 class="ms-h">The whole road · ${j.roadmap.length} steps</h3><ol class="ms-road">`+j.roadmap.map((t,i)=>{const ready=j.lessons.some(l=>l.day===i+1);return `<li class="${dn.includes(i+1)?'done':ready?'ready':''}"><span>${i+1}</span>${esc(t)}${ready?' <em>ready</em>':''}</li>`}).join('')+`</ol>`;$('msBody').scrollTop=0};
window.msHome=function(){renderHome(MS)};
window.msLesson=function(day){const l=cur.lessons.find(x=>x.day===day);lesson=l;
$('msBody').innerHTML=`<button class="ms-back" onclick="msJourney('${cur.id}')">← ${esc(cur.title)}</button>
<article class="ms-read"><div class="ms-kick">Day ${l.day} · ${l.minutes} min</div><h2>${esc(l.title)}</h2>
<div class="ms-visual">${cur.icon}<b>${esc(l.visual)}</b><span class="ms-pulse"></span></div>
${l.body.map(p=>`<p>${esc(p)}</p>`).join('')}
<div class="ms-note">✿ ${esc(l.note)}</div>
<h3>Words in simple meaning</h3><dl class="ms-terms">${l.terms.map(t=>`<div><dt>${esc(t[0])}</dt><dd>${esc(t[1])}</dd></div>`).join('')}</dl>
<h3>Sources</h3><ul class="ms-src">${l.sources.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>
<button class="ms-done" onclick="msDone(${l.day})">✓ I finished Day ${l.day}</button>
<p class="ms-foot">Tomorrow: Day ${l.day+1} — ${esc(cur.roadmap[l.day]||'')}</p></article>`;$('msBody').scrollTop=0};
window.msDone=function(day){mark(cur.id,day);msJourney(cur.id)};
})();
