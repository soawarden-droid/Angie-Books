// v73 stability: one broken feature must never crash the whole app.
window.__angiErrors=[];
addEventListener('error',e=>{try{if(window.__angiErrors.length<20)window.__angiErrors.push(String(e.message||e.error||'error'));}catch(_){}});
addEventListener('unhandledrejection',e=>{try{if(window.__angiErrors.length<20)window.__angiErrors.push('promise: '+String(e.reason&&e.reason.message||e.reason));}catch(_){}});
function angiSafe(fn){try{return fn();}catch(e){try{window.__angiErrors.push(String(e&&e.message||e));}catch(_){}}}
// v74: a tap on Our chat before the main script finishes parsing must not die
// silently (toggleChat undefined). Queue it; main script flushes on ready.
window.__angiChatQueued=false;
if(typeof window.toggleChat!=='function'){window.toggleChat=function(){window.__angiChatQueued=true;var el=document.getElementById('chatArrow');if(el)el.textContent='…';};}
