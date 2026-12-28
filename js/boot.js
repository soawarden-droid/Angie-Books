// v73 stability: one broken feature must never crash the whole app.
window.__angiErrors=[];
addEventListener('error',e=>{try{if(window.__angiErrors.length<20)window.__angiErrors.push(String(e.message||e.error||'error'));}catch(_){}});
addEventListener('unhandledrejection',e=>{try{if(window.__angiErrors.length<20)window.__angiErrors.push('promise: '+String(e.reason&&e.reason.message||e.reason));}catch(_){}});
function angiSafe(fn){try{return fn();}catch(e){try{window.__angiErrors.push(String(e&&e.message||e));}catch(_){}}}
// v74: a tap on Our chat before the main script finishes parsing must not die
// silently (toggleChat undefined). Queue it; main script flushes on ready.
window.__angiChatQueued=false;
if(typeof window.toggleChat!=='function'){window.toggleChat=function(){window.__angiChatQueued=true;var el=document.getElementById('chatArrow');if(el)el.textContent='…';};}

 // v163: if a panel script is still loading or failed, a chip tap says so
 // honestly instead of dying silently. Real scripts overwrite these.
 ['openUniverse','openBoxing','openNoor','openTrx','openKnowledge','openPhysicsLab','openEarth','openQuadrantids','openBlackHoleDrama','openFeed','openOurWorld'].forEach(function(n){
  if(typeof window[n]!=='function')window[n]=function(){var t=document.getElementById('toast');
   if(t){t.textContent='Still loading… wait a breath, then tap again ✿';t.hidden=false;setTimeout(function(){t.hidden=true;},2600);}
   else alert('Still loading… wait a breath, then tap again.');};});
