// v99 Yalda for Angi (English only): Dec 20-22 local, first open each day + pill to reopen. ?yalda=1 previews.
(function(){
 var now=new Date(), inWindow=(now.getMonth()===11&&now.getDate()>=20&&now.getDate()<=22)||location.search.includes('yalda');
 if(!inWindow)return;
 var raf=null,parts=[];
 function stars(){
  var c=document.getElementById('yaldaStars');if(!c)return;
  var dpr=Math.min(2,window.devicePixelRatio||1);
  c.width=innerWidth*dpr;c.height=innerHeight*dpr;
  var x=c.getContext('2d');x.scale(dpr,dpr);
  var pts=[];for(var i=0;i<150;i++)pts.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight*.72,r:Math.random()*1.5+.4,p:Math.random()*6.28,s:.6+Math.random()*1.4});
  var snow=[];for(var k=0;k<85;k++)snow.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:.8+Math.random()*2.4,v:.25+Math.random()*.65,sw:Math.random()*6.28});
  var embers=[];for(var j=0;j<26;j++)embers.push({x:Math.random()*innerWidth,y:innerHeight*(.45+Math.random()*.55),r:Math.random()*2.2+.8,v:.18+Math.random()*.4,sw:Math.random()*6.28});
  var t0=performance.now();
  (function frame(t){
   if(!document.getElementById('yalda').classList.contains('on'))return;
   var tt=(t-t0)/1000;x.clearRect(0,0,innerWidth,innerHeight);
   pts.forEach(function(p){var a=.35+.65*Math.abs(Math.sin(tt*p.s+p.p));x.globalAlpha=a;x.fillStyle='#fff3d6';x.beginPath();x.arc(p.x,p.y,p.r,0,6.29);x.fill();});
   embers.forEach(function(e){e.y-=e.v;e.x+=Math.sin(tt+e.sw)*.25;if(e.y<innerHeight*.3){e.y=innerHeight*.98;e.x=Math.random()*innerWidth;}
    x.globalAlpha=.5+.4*Math.sin(tt*2+e.sw);x.fillStyle='#ffb35c';x.shadowColor='#ff8c3a';x.shadowBlur=12;
    x.beginPath();x.arc(e.x,e.y,e.r,0,6.29);x.fill();x.shadowBlur=0;});
   snow.forEach(function(f){f.y+=f.v;f.x+=Math.sin(tt*.9+f.sw)*.35;if(f.y>innerHeight+4){f.y=-4;f.x=Math.random()*innerWidth;}
    x.globalAlpha=.35+.45*Math.abs(Math.sin(tt+f.sw));x.fillStyle='#ffffff';x.beginPath();x.arc(f.x,f.y,f.r,0,6.29);x.fill();});
   x.globalAlpha=1;raf=requestAnimationFrame(frame);
  })(t0);
 }
 window.openYalda=function(){
  document.getElementById('yalda').classList.add('on');
  document.getElementById('yaldaPill').classList.remove('on');
  document.body.style.overflow='hidden';stars();
 };
 window.closeYalda=function(ev){
  if(ev)ev.stopPropagation();
  try{localStorage.setItem('angi-yalda-2026-v99',String(now.getDate()));}catch(e){}
  document.getElementById('yalda').classList.remove('on');
  document.getElementById('yaldaPill').classList.add('on');
  document.body.style.overflow='';if(raf)cancelAnimationFrame(raf);
 };
 document.getElementById('yalda').addEventListener('click',function(ev){
  var box=this;
  for(var i=0;i<20;i++){
   var sd=document.createElement('div');sd.className=i%3?'yseed':'yspark';
   sd.style.left=ev.clientX+'px';sd.style.top=ev.clientY+'px';
   var ang=Math.random()*6.28,dist=60+Math.random()*150;
   sd.style.setProperty('--dx',(Math.cos(ang)*dist)+'px');
   sd.style.setProperty('--dy',(Math.sin(ang)*dist-70)+'px');
   sd.style.setProperty('--rr',(Math.random()*360-180)+'deg');
   box.appendChild(sd);setTimeout(function(el){return function(){el.remove();};}(sd),1600);
  }
 });
 var seen=null;try{seen=localStorage.getItem('angi-yalda-2026-v99');}catch(e){}
 if(location.search.includes('yalda')||seen!==String(now.getDate())){
  setTimeout(window.openYalda,650);
 }else{
  document.getElementById('yaldaPill').classList.add('on');
 }
})();
