// Angi Movie World (v136): one best movie a day beside the books.
// Genre label, whole story behind it + full plot, cast, budget, box
// office, ranking, moral/pain — simple words, no shortcut.
// Watched marks counted on this phone only (angi-movie-watched).
let movies=[],movieLoaded=false,currentMovie=null;
const watchedSet=()=>safeParse('angi-movie-watched',[]);
function movieStats(){const seen=new Set(),w=new Set(watchedSet());let total=0,done=0;const genres={};
 for(const m of movies){if(seen.has(m.id))continue;seen.add(m.id);total++;
  const g=(m.genre||'Movie').split('·')[0].trim();if(!genres[g])genres[g]={total:0,done:0};genres[g].total++;
  if(w.has(m.id)){done++;genres[g].done++;}}
 return{total,done,left:total-done,pct:total?Math.round(done/total*100):0,genres};}
async function loadMovies(force){
 if(movieLoaded&&!force)return;
 try{const d=await(await fetch('/data/movies.json'+(force?'?t='+Date.now():''))).json();
  movies=(d.items||[]).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));movieLoaded=true;}catch(e){}
 angiSafe(renderMovies);}
function movieCard(m,i){const done=watchedSet().includes(m.id);
 return `<div class="moviecard" onclick="openMovie(${i})">
  <div class="moviegenre">${esc(m.genreEmoji||'🎬')} ${esc(m.genre||'Movie')}</div>
  <h3>${esc(m.title)} <span class="movieyear">(${esc(String(m.year||''))})</span></h3>
  <p>${esc(m.summary||'')}</p>
  ${m.point?`<div class="moviepoint"><b>🎯 The point</b><span>${esc(m.point)}</span></div>`:''}
  ${m.moral?`<div class="moviemoral"><b>🌱 Moral</b><span>${esc(m.moral)}</span></div>`:''}
  <div class="moviefacts"><span>🎥 ${esc(m.director||'')}</span><span>💰 Budget ${esc(m.budget||'')}</span><span>🎟️ Box office ${esc(m.boxOffice||'')}</span></div>
  <div class="read">${done?'✓ Watched':'Read the whole story →'}</div></div>`;}
function renderMovies(){const box=$('movieRows');if(!box)return;
 const s=movieStats();
 const sub=$('movieSub');if(sub)sub.textContent=movies.length?
  ('One best movie every day · '+s.done+' of '+s.total+' watched · '+s.left+' left. Tap to open.'):
  'One best movie every day. Tap to open.';
 const head=$('movieCount');if(head)head.innerHTML=movies.length?
  `<div class="readtop"><span>🎬 Your movies</span><b>${s.pct}%</b></div>
   <div class="readbig">${s.done} of ${s.total} watched</div>
   <div class="readleft">${s.left===0?'All watched ✿ Beautiful.':s.left+' left to watch'}</div>
   <div class="readbar"><i style="width:${s.pct}%"></i></div>
   <div class="readcats">${Object.keys(s.genres).map(g=>'<span>'+esc(g)+' <b>'+s.genres[g].done+'/'+s.genres[g].total+'</b></span>').join('')}</div>
   <small>Counted on this phone, from your ✓ Watched marks.</small>`:'';
 const todayBox=$('movieToday');
 if(todayBox&&movies.length){const m=movies[0];
  todayBox.innerHTML=`<div class="sechead"><div><h2>🎬 Angi Movie World</h2><p>Today's movie · ${esc(m.date||'')}</p></div></div>`+movieCard(m,0);}
 if(box.hidden)return;
 box.innerHTML=movies.length?movies.map((m,i)=>movieCard(m,i)).join(''):
  '<div class="empty">No movie yet. The first one is coming ✿</div>';}
function toggleMovies(){const box=$('movieRows'),arrow=$('movieArrow');const open=box.hidden;
 box.hidden=!open;$('movieCount').hidden=!open;arrow.textContent=open?'‹':'›';
 if(open){loadMovies(false).then(()=>renderMovies());history.pushState({door:'movie'},'','#movies');
  $('movieSec').scrollIntoView({behavior:'smooth',block:'start'});}}
function openMovie(i){const m=movies[i];if(!m)return;currentMovie=m;
 history.pushState({movie:m.id},'','#movie');
 $('home').style.display='none';$('moviePage').hidden=false;
 $('bottomNav').style.visibility='hidden';$('installBar').style.visibility='hidden';window.scrollTo(0,0);
 $('mGenre').textContent=(m.genreEmoji||'🎬')+' '+(m.genre||'Movie');
 $('mTitle').textContent=m.title;$('mSub').textContent=[m.year,m.country,m.language,m.runtime].filter(Boolean).join(' · ');
 $('mPoint').innerHTML=m.point?('<b>🎯 The point — what this movie is all about</b><span>'+esc(m.point)+'</span>'):'';
 $('mPoint').hidden=!m.point;
 $('mMoral').innerHTML=m.moral?('<b>🌱 Moral — the lesson of this movie</b><span>'+esc(m.moral)+'</span>'):'';
 $('mMoral').hidden=!m.moral;
 const facts=[['Director',m.director],['Budget',m.budget],['Box office',m.boxOffice],['Ranking',m.ranking]];
 $('mFacts').innerHTML=facts.filter(f=>f[1]).map(f=>`<div class="mfact"><span>${esc(f[0])}</span><b>${esc(f[1])}</b></div>`).join('')
  +((m.cast&&m.cast.length)?`<div class="mfact wide"><span>The few cast</span><b>${m.cast.map(c=>esc(c[0])+' — '+esc(c[1])).join('<br>')}</b></div>`:'');
 $('mBody').innerHTML=(m.sections||[]).map(sec=>
  `<h2>${esc(sec.h)}</h2>`+(sec.paras||[]).map(p=>p.startsWith('— ')?
   `<h3>${esc(p.slice(2))}</h3>`:`<p>${esc(p)}</p>`).join('')).join('');
 if(m.note){$('mNote').hidden=false;$('mNote').textContent=m.note;}else $('mNote').hidden=true;
 syncWatched();}
function syncWatched(){if(!currentMovie)return;const done=watchedSet().includes(currentMovie.id);
 const s=movieStats();
 $('mWatched').textContent=done?('✓ Watched — done ✿ · '+s.done+' of '+s.total+' watched, '+s.left+' left'):'✓ I watched this — done';
 $('mWatched').classList.toggle('done',done);}
function toggleWatched(){if(!currentMovie)return;let w=watchedSet();
 w=w.includes(currentMovie.id)?w.filter(x=>x!==currentMovie.id):[...w,currentMovie.id];
 localStorage.setItem('angi-movie-watched',JSON.stringify(w));syncWatched();renderMovies();}
function closeMovie(){if(history.state&&history.state.movie){history.back();return;}hideMovie();}
function hideMovie(){$('moviePage').hidden=true;$('home').style.display='';
 $('bottomNav').style.visibility='';$('installBar').style.visibility='';$('progress').style.width='0';}
window.addEventListener('scroll',()=>{if(!$('moviePage').hidden){const h=document.documentElement;
 $('progress').style.width=(h.scrollTop/Math.max(1,h.scrollHeight-h.clientHeight)*100)+'%';}},{passive:true});
angiSafe(()=>loadMovies(false));
