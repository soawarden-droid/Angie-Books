// v131 Angi voice call (Zain order 2026-12-23): "most advanced complete
// voice call" — research road Telegram/WhatsApp/Messenger, honest web road:
// WebRTC audio-only (Opus + FEC + DTX), echo/noise/gain processing on,
// trickle ICE through the existing authenticated chat API, STUN + TURN
// fallback, ringing/vibration, mute/speaker/hold, quality bars from real
// getStats, adaptive bitrate, ICE-restart reconnect, missed/ended entry
// in chat. Limits said plainly in UI: ringing only while Angi is open on
// the phone (no closed-app push on the free web road), speaker routing
// depends on the phone browser. A call must NEVER break chat core v130:
// everything here is fenced, and signaling never touches the outbox.
(function(){
'use strict';
var RING_TIMEOUT_MS=35000, INCOMING_TIMEOUT_MS=40000;
var C={
 state:'idle', // idle|outgoing|incoming|connecting|connected|reconnecting
 callId:null, caller:null, callee:null, seq:1, handledSeq:0,
 pc:null, stream:null, remoteStream:null, muted:false, hold:false, remoteHold:false,
 speaker:false, startedAt:0, connectedAt:0, timerInt:null, statsInt:null,
 pollTimer:null, pollBusy:false, pollFails:0, iceAfter:0,
 localIceQueue:[], iceFlushTimer:null, remoteIceBuffer:[],
 ringCtx:null, ringInt:null, vibrateInt:null, wakeLock:null,
 restarts:0, disconnectTimer:null, entrySent:false, lastQuality:0,
 iceServers:null, turnKind:'', analyser:null, levelInt:null, seenTerminal:{}
};
function me(){try{return chatWho||localStorage.getItem('angi-chat-who')||'';}catch(e){return '';}}
function other(){return me()==='Zain'?'Angi':'Zain';}
function active(){return C.state!=='idle';}
window.__angiCallActive=active;
function el(id){return document.getElementById(id);}
function fmtDur(sec){sec=Math.max(0,Math.floor(sec));var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;
 return (h?h+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');}
function newCallId(){try{return 'call-'+crypto.randomUUID();}catch(e){
 return 'call-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);}}
// Opus tuning like the big apps: in-band FEC hides lost packets, DTX
// sends almost nothing in silence, mono voice, capped average bitrate.
function tuneOpus(sdp){
 return String(sdp||'').replace(/a=fmtp:(\d+) ([^\r\n]*opus[^\r\n]*)/gi,function(m,pt,params){
  var keep=params.split(';').map(function(x){return x.trim();}).filter(function(x){
   return x&&!/^(useinbandfec|usedtx|stereo|sprop-stereo|maxaveragebitrate|minptime|maxplaybackrate)=/.test(x);});
  keep.push('useinbandfec=1','usedtx=1','stereo=0','sprop-stereo=0',
   'maxaveragebitrate=40000','minptime=10','maxplaybackrate=48000');
  return 'a=fmtp:'+pt+' '+keep.join(';');});
}
function tuneDesc(d){return d?{type:d.type,sdp:tuneOpus(d.sdp)}:d;}
async function getMic(){
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)
  throw new Error('This browser cannot use the microphone. Open Angi in Chrome or Safari.');
 var want={audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,
  channelCount:1,sampleRate:{ideal:48000}},video:false};
 try{return await navigator.mediaDevices.getUserMedia(want);}
 catch(e){
  if(e&&(e.name==='OverconstrainedError'||e.name==='ConstraintNotSatisfiedError'))
   return navigator.mediaDevices.getUserMedia({audio:true,video:false});
  if(e&&e.name==='NotAllowedError')
   throw new Error('Microphone is blocked. Allow microphone for Angi in phone settings, then tap call again.');
  if(e&&e.name==='NotFoundError')throw new Error('No microphone found on this phone.');
  if(e&&e.name==='NotReadableError')throw new Error('Microphone is busy in another app. Close it, then try again.');
  throw e;}
}
async function fetchCallState(){
 var qs='call=1&sender='+encodeURIComponent(me())+'&iceAfter='+C.iceAfter;
 return chatFetch('GET',null,qs,12000);
}
async function ensureIceConfig(){
 if(C.iceServers)return;
 try{var d=await fetchCallState();
  if(d&&d.iceServers){C.iceServers=d.iceServers;C.turnKind=d.turn||'';return;}}catch(e){}
 C.iceServers=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}];
 C.turnKind='stun-only';
}
function makePc(){
 var pc=new RTCPeerConnection({iceServers:C.iceServers||[],
  bundlePolicy:'max-bundle',rtcpMuxPolicy:'require',iceCandidatePoolSize:4});
 C.remoteStream=new MediaStream();
 var ra=el('callRemoteAudio');if(ra){ra.srcObject=C.remoteStream;ra.autoplay=true;ra.playsInline=true;}
 pc.ontrack=function(ev){
  (ev.streams&&ev.streams[0]?ev.streams[0].getAudioTracks():[ev.track]).forEach(function(t){
   if(t&&t.kind==='audio'&&!C.remoteStream.getAudioTracks().includes(t))C.remoteStream.addTrack(t);});
  playRemote();};
 pc.onicecandidate=function(ev){
  if(ev.candidate){C.localIceQueue.push(ev.candidate.toJSON?ev.candidate.toJSON():ev.candidate);
   clearTimeout(C.iceFlushTimer);C.iceFlushTimer=setTimeout(flushIce,250);}};
 pc.oniceconnectionstatechange=function(){angiSafe(function(){onIceState(pc.iceConnectionState);});};
 pc.onconnectionstatechange=function(){angiSafe(function(){onConnState(pc.connectionState);});};
 return pc;
}
async function flushIce(){
 if(!C.callId||!C.localIceQueue.length)return;
 var batch=C.localIceQueue.splice(0,40);
 try{await chatFetch('POST',{sender:me(),action:'callIce',callId:C.callId,seq:C.seq,candidates:batch},null,10000);}
 catch(e){C.localIceQueue=batch.concat(C.localIceQueue).slice(0,80);
  clearTimeout(C.iceFlushTimer);C.iceFlushTimer=setTimeout(flushIce,1500);}
}
function playRemote(){var ra=el('callRemoteAudio');if(ra&&ra.srcObject){
 var p=ra.play();if(p&&p.catch)p.catch(function(){});}}
async function setSenderBitrate(bps){
 try{var sender=C.pc&&C.pc.getSenders().find(function(s){return s.track&&s.track.kind==='audio';});
  if(!sender)return;var params=sender.getParameters();
  if(!params.encodings||!params.encodings.length)params.encodings=[{}];
  params.encodings[0].maxBitrate=bps;params.encodings[0].priority='high';
  params.encodings[0].networkPriority='high';
  await sender.setParameters(params);}catch(e){}
}
function addLocalTracks(){
 C.stream.getAudioTracks().forEach(function(t){t.enabled=!C.muted&&!C.hold;C.pc.addTrack(t,C.stream);});
 setSenderBitrate(48000);startLevelMeter();
}
// --- ringing tone / ringback / vibration (gentle, stops on answer) ---
function tone(freq,at,dur,vol){
 try{if(!C.ringCtx)C.ringCtx=new (window.AudioContext||window.webkitAudioContext)();
  var ctx=C.ringCtx;if(ctx.state==='suspended')ctx.resume();
  var o=ctx.createOscillator(),g=ctx.createGain();
  o.type='sine';o.frequency.value=freq;
  g.gain.setValueAtTime(0,ctx.currentTime+at);
  g.gain.linearRampToValueAtTime(vol,ctx.currentTime+at+0.04);
  g.gain.linearRampToValueAtTime(0,ctx.currentTime+at+dur);
  o.connect(g);g.connect(ctx.destination);
  o.start(ctx.currentTime+at);o.stop(ctx.currentTime+at+dur+0.05);}catch(e){}
}
function startRing(incoming){
 stopRing();
 var play=function(){if(incoming){tone(880,0,0.35,0.06);tone(1174,0.4,0.35,0.06);}
  else{tone(440,0,0.9,0.035);}};
 play();C.ringInt=setInterval(play,incoming?2200:3200);
 if(incoming&&navigator.vibrate){
  var buzz=function(){try{navigator.vibrate([350,180,350]);}catch(e){}};
  buzz();C.vibrateInt=setInterval(buzz,2200);}
}
function stopRing(){clearInterval(C.ringInt);C.ringInt=null;
 clearInterval(C.vibrateInt);C.vibrateInt=null;
 try{if(navigator.vibrate)navigator.vibrate(0);}catch(e){}}
// --- call screen ---
function showCall(status){
 var scr=el('callScreen');if(!scr)return;
 scr.hidden=false;document.body.classList.add('call-open');
 var av=el('callAvatar'),head=el('chatAvatar');
 if(av&&head&&head.src)av.src=head.src;
 el('callName').textContent=other()+' ✿';
 el('callStatus').textContent=status||'';
 el('callIncomingBtns').hidden=C.state!=='incoming';
 el('callLiveBtns').hidden=C.state==='incoming';
 updateCallButtons();
}
function hideCall(){var scr=el('callScreen');if(scr)scr.hidden=true;
 document.body.classList.remove('call-open');}
function setStatus(t){var s=el('callStatus');if(s)s.textContent=t;}
function updateCallButtons(){
 var mb=el('callMuteBtn'),sb=el('callSpeakerBtn'),hb=el('callHoldBtn');
 if(mb){mb.classList.toggle('on',C.muted);mb.querySelector('span').textContent=C.muted?'Unmute':'Mute';
  mb.querySelector('b').textContent=C.muted?'🔇':'🎤';}
 if(sb){sb.classList.toggle('on',C.speaker);
  sb.querySelector('span').textContent=C.speaker?'Speaker':'Earpiece';}
 if(hb){hb.classList.toggle('on',C.hold);hb.querySelector('span').textContent=C.hold?'Resume':'Hold';}
}
function startTimer(){
 clearInterval(C.timerInt);
 C.timerInt=setInterval(function(){
  if(C.connectedAt)setStatus((C.remoteHold?'On hold · ':'')+fmtDur((Date.now()-C.connectedAt)/1000));
 },500);
}
async function grabWakeLock(){try{if(navigator.wakeLock)C.wakeLock=await navigator.wakeLock.request('screen');}catch(e){}}
function startLevelMeter(){
 try{var ctx=new (window.AudioContext||window.webkitAudioContext)();
  var src=ctx.createMediaStreamSource(C.stream),an=ctx.createAnalyser();
  an.fftSize=256;src.connect(an);C.analyser={ctx:ctx,an:an};
  var data=new Uint8Array(an.frequencyBinCount);
  clearInterval(C.levelInt);
  C.levelInt=setInterval(function(){
   if(!C.analyser)return;an.getByteTimeDomainData(data);
   var peak=0;for(var i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]-128)/128);
   var ring=el('callAvatarRing');
   if(ring)ring.style.transform='scale('+(1+Math.min(0.16,peak*0.35)).toFixed(3)+')';
  },120);}catch(e){}
}
// --- quality from real stats + adaptive bitrate ---
function startStats(){
 clearInterval(C.statsInt);var lastLost=0,lastRecv=0;
 C.statsInt=setInterval(async function(){
  if(!C.pc||C.state!=='connected'&&C.state!=='reconnecting')return;
  try{var stats=await C.pc.getStats(),inb=null,pair=null;
   stats.forEach(function(r){
    if(r.type==='inbound-rtp'&&r.kind==='audio')inb=r;
    if(r.type==='candidate-pair'&&(r.nominated||r.state==='succeeded'))pair=r;});
   if(!inb)return;
   var lost=inb.packetsLost||0,recv=inb.packetsReceived||0;
   var dLost=Math.max(0,lost-lastLost),dRecv=Math.max(0,recv-lastRecv);
   lastLost=lost;lastRecv=recv;
   var lossPct=(dLost+dRecv)>0?100*dLost/(dLost+dRecv):0;
   var rtt=pair&&pair.currentRoundTripTime?pair.currentRoundTripTime*1000:0;
   var jitter=inb.jitter?inb.jitter*1000:0;
   var q=4;
   if(lossPct>10||rtt>700||jitter>120)q=1;
   else if(lossPct>5||rtt>450||jitter>70)q=2;
   else if(lossPct>2||rtt>280||jitter>40)q=3;
   C.lastQuality=q;
   var bars=el('callQuality');
   if(bars){bars.textContent='▂▄▆█'.slice(0,q)+'▁'.repeat(4-q);
    bars.title='Call quality '+q+'/4 · delay '+Math.round(rtt)+'ms · lost '+lossPct.toFixed(1)+'%';}
   var ql=el('callQualityWord');
   if(ql)ql.textContent=['','Weak connection','Fair connection','Good connection','Excellent'][q];
   setSenderBitrate(q===1?16000:q===2?24000:48000);
  }catch(e){}
 },2000);
}
// --- state helpers ---
function resetCall(){
 stopRing();clearInterval(C.timerInt);clearInterval(C.statsInt);clearInterval(C.levelInt);
 clearTimeout(C.disconnectTimer);clearTimeout(C.iceFlushTimer);
 try{if(C.pc)C.pc.close();}catch(e){}
 try{if(C.stream)C.stream.getTracks().forEach(function(t){t.stop();});}catch(e){}
 try{if(C.analyser)C.analyser.ctx.close();}catch(e){}
 try{if(C.wakeLock)C.wakeLock.release();}catch(e){}
 var ra=el('callRemoteAudio');if(ra)ra.srcObject=null;
 C.state='idle';C.callId=null;C.caller=null;C.callee=null;C.seq=1;C.handledSeq=0;
 C.pc=null;C.stream=null;C.remoteStream=null;C.muted=false;C.hold=false;C.remoteHold=false;
 C.speaker=false;C.startedAt=0;C.connectedAt=0;C.iceAfter=0;C.localIceQueue=[];
 C.remoteIceBuffer=[];C.restarts=0;C.entrySent=false;C.analyser=null;C.wakeLock=null;
 hideCall();scheduleCallPoll(6000);
}
function historyEntry(kind,dur){
 if(C.entrySent||C.caller!==me())return;C.entrySent=true;
 if(kind==='missed'&&!C.inviteSent&&C.state!=='incoming')return;
 var label=kind==='missed'?'📞 Missed voice call':kind==='declined'?'📞 Voice call declined'
  :kind==='busy'?'📞 Voice call — busy':'📞 Voice call · '+fmtDur(dur||0);
 try{var payload={t:'call',kind:kind,dur:Math.round(dur||0),d:label,
   cid:(window.AngiCore?AngiCore.newCid():'call-'+Date.now())};
  if(typeof makeTmpBubble==='function'&&!el('chatMain').hidden)makeTmpBubble(payload);
  queueSend(payload);}catch(e){}
}
async function postEnd(reason){
 if(!C.callId)return;
 var dur=C.connectedAt?(Date.now()-C.connectedAt)/1000:0;
 try{await chatFetch('POST',{sender:me(),action:'callEnd',callId:C.callId,
  reason:reason||'ended',durationSec:Math.round(dur)},null,8000);}catch(e){}
 return dur;
}
async function finishLocal(kind,toastMsg){
 var dur=C.connectedAt?(Date.now()-C.connectedAt)/1000:0;
 if(kind)historyEntry(kind,dur);
 resetCall();
 if(toastMsg)toast(toastMsg);
}
// --- outgoing ---
window.startVoiceCall=async function(){
 if(active()){showCall(el('callStatus').textContent);return;}
 if(!me()){toast('Open Our chat first, then tap call.');return;}
 C.state='outgoing';C.caller=me();C.callee=other();C.callId=newCallId();
 C.seq=1;C.handledSeq=1;C.startedAt=Date.now();C.iceAfter=0;C.inviteSent=false;
 showCall('Calling '+other()+'…');startRing(false);
 try{
  await ensureIceConfig();
  C.stream=await getMic();
  if(C.state!=='outgoing')return; // cancelled while mic prompt was open
  C.pc=makePc();addLocalTracks();
  var offer=tuneDesc(await C.pc.createOffer({offerToReceiveAudio:true}));
  await C.pc.setLocalDescription(offer);
  var d=await chatFetch('POST',{sender:me(),action:'callInvite',callId:C.callId,
   offer:C.pc.localDescription},null,12000);
  C.inviteSent=true;
  if(d&&d.busy){
   var theirs=d.call;
   await finishLocal('busy',other()+' is busy on a call.');
   if(theirs&&theirs.state==='ringing'&&theirs.callee===me())showIncoming(theirs);
   return;}
  setStatus('Ringing '+other()+'…');
  scheduleCallPoll(700);
  setTimeout(async function(){
   if(C.state==='outgoing'&&Date.now()-C.startedAt>=RING_TIMEOUT_MS-500){
    await postEnd('timeout');
    finishLocal('missed','No answer. Missed call saved in chat.');}
  },RING_TIMEOUT_MS);
 }catch(e){
  var msg=(e&&e.message)||'Call could not start.';
  try{await postEnd('failed');}catch(_){}
  resetCall();toast(msg);
 }
};
// --- incoming ---
function showIncoming(call){
 if(active()&&C.callId!==call.id){
  // already in a call: honest busy, never steal the live call
  chatFetch('POST',{sender:me(),action:'callDecline',callId:call.id,reason:'busy'},null,8000).catch(function(){});
  return;}
 if(C.state==='incoming'&&C.callId===call.id)return;
 C.state='incoming';C.callId=call.id;C.caller=call.caller;C.callee=call.callee;
 C.seq=call.seq||1;C.handledSeq=C.seq;C.startedAt=Date.now();C.iceAfter=0;
 C.pendingOffer=call.offer;
 showCall(other()+' is calling you…');startRing(true);
 scheduleCallPoll(900);
 setTimeout(function(){
  if(C.state==='incoming'&&C.callId===call.id){
   C.seenTerminal[call.id]=1;resetCall();toast('Missed voice call from '+other()+'.');}
 },INCOMING_TIMEOUT_MS);
}
window.acceptVoiceCall=async function(){
 if(C.state!=='incoming')return;
 stopRing();C.state='connecting';showCall('Connecting…');
 try{
  await ensureIceConfig();
  C.stream=await getMic();
  if(C.state!=='connecting')return;
  C.pc=makePc();addLocalTracks();
  await C.pc.setRemoteDescription(C.pendingOffer);
  await drainRemoteIce();
  var answer=tuneDesc(await C.pc.createAnswer());
  await C.pc.setLocalDescription(answer);
  var d=await chatFetch('POST',{sender:me(),action:'callAccept',callId:C.callId,
   answer:C.pc.localDescription},null,12000);
  if(!d||!d.ok){resetCall();toast('Call already ended.');return;}
  flushIce();scheduleCallPoll(700);grabWakeLock();
 }catch(e){
  var msg=(e&&e.message)||'Could not answer.';
  try{await chatFetch('POST',{sender:me(),action:'callDecline',callId:C.callId,reason:'failed'},null,8000);}catch(_){}
  resetCall();toast(msg);
 }
};
window.declineVoiceCall=async function(){
 if(C.state!=='incoming')return;
 var id=C.callId;C.seenTerminal[id]=1;
 try{await chatFetch('POST',{sender:me(),action:'callDecline',callId:id},null,8000);}catch(e){}
 resetCall();
};
window.endVoiceCall=async function(){
 if(!active())return;
 var wasConnected=!!C.connectedAt,wasOutgoing=C.state==='outgoing';
 var dur=await postEnd(wasOutgoing?'cancelled':'ended');
 finishLocal(wasConnected?'ended':(wasOutgoing?'missed':null),
  wasConnected?'Call ended · '+fmtDur(dur):'Call cancelled.');
};
window.toggleCallMute=function(){
 C.muted=!C.muted;
 if(C.stream)C.stream.getAudioTracks().forEach(function(t){t.enabled=!C.muted&&!C.hold;});
 updateCallButtons();};
window.toggleCallHold=async function(){
 if(C.state!=='connected'&&C.state!=='reconnecting')return;
 C.hold=!C.hold;
 if(C.stream)C.stream.getAudioTracks().forEach(function(t){t.enabled=!C.muted&&!C.hold;});
 updateCallButtons();setStatus(C.hold?'On hold':fmtDur((Date.now()-C.connectedAt)/1000));
 try{await chatFetch('POST',{sender:me(),action:'callHold',callId:C.callId,hold:C.hold},null,8000);}catch(e){}
};
window.toggleCallSpeaker=async function(){
 var ra=el('callRemoteAudio');if(!ra)return;
 C.speaker=!C.speaker;updateCallButtons();
 // Web road honesty: real earpiece/speaker routing is the phone's.
 // Where the browser exposes output devices, steer to speaker/default.
 try{
  if(typeof ra.setSinkId==='function'&&navigator.mediaDevices.enumerateDevices){
   var devs=await navigator.mediaDevices.enumerateDevices();
   var outs=devs.filter(function(d){return d.kind==='audiooutput';});
   var spk=outs.find(function(d){return /speaker/i.test(d.label||'');});
   await ra.setSinkId(C.speaker?(spk?spk.deviceId:'default'):'default');
   toast(C.speaker?'Speaker on 🔊':'Earpiece / default output');
  }else{
   toast(C.speaker?'Speaker: use phone volume / output button — this browser routes sound itself.'
    :'Earpiece: this browser routes sound itself.');
  }
 }catch(e){toast('Phone keeps sound routing itself here.');}
 playRemote();
};
// --- ICE / connection state ---
async function drainRemoteIce(){
 if(!C.pc||!C.pc.remoteDescription)return;
 var buf=C.remoteIceBuffer.splice(0);
 for(var i=0;i<buf.length;i++){
  try{await C.pc.addIceCandidate(buf[i]);}catch(e){}}
}
function onConnected(){
 if(C.state==='connected')return;
 C.state='connected';stopRing();
 if(!C.connectedAt)C.connectedAt=Date.now();
 showCall(fmtDur(0));startTimer();startStats();grabWakeLock();playRemote();
 scheduleCallPoll(2500);
}
function onIceState(st){
 if(!active())return;
 if(st==='connected'||st==='completed'){clearTimeout(C.disconnectTimer);onConnected();}
 else if(st==='disconnected'){
  if(C.state==='connected'){C.state='reconnecting';setStatus('Reconnecting…');}
  clearTimeout(C.disconnectTimer);
  C.disconnectTimer=setTimeout(function(){angiSafe(restartIce);},4000);
 }else if(st==='failed'){angiSafe(restartIce);}
}
function onConnState(st){
 if(st==='connected'){clearTimeout(C.disconnectTimer);onConnected();}
 else if(st==='failed')angiSafe(restartIce);
}
async function restartIce(){
 if(!active()||!C.pc)return;
 if(C.restarts>=3){
  await postEnd('failed');
  finishLocal(C.connectedAt?'ended':null,'Call lost — connection could not return.');
  return;}
 C.restarts++;C.state='reconnecting';setStatus('Reconnecting…');
 try{
  if(C.caller===me()){
   if(C.pc.restartIce)C.pc.restartIce();
   var offer=tuneDesc(await C.pc.createOffer({iceRestart:true,offerToReceiveAudio:true}));
   await C.pc.setLocalDescription(offer);
   var d=await chatFetch('POST',{sender:me(),action:'callRestart',callId:C.callId,
    offer:C.pc.localDescription},null,12000);
   if(d&&d.call){C.seq=d.call.seq;C.handledSeq=C.seq;C.localIceQueue=[];flushIce();}
  }
  // callee waits: poll sees new seq + offer and answers (handleCallState)
  scheduleCallPoll(700);
 }catch(e){setTimeout(function(){angiSafe(restartIce);},3000);}
}
// --- signaling poll (also the app-open incoming watcher) ---
function scheduleCallPoll(ms){
 clearTimeout(C.pollTimer);
 C.pollTimer=setTimeout(function(){angiSafe(pollCall);},ms);
}
window.__angiCallWake=function(){scheduleCallPoll(60);};
async function pollCall(){
 if(!me()||!localStorage.getItem('angi-chat-code')){scheduleCallPoll(8000);return;}
 if(document.hidden&&!active()){scheduleCallPoll(8000);return;}
 if(C.pollBusy){scheduleCallPoll(500);return;}
 C.pollBusy=true;
 var next=active()?(C.state==='connected'?2500:800):6000;
 try{
  var d=await fetchCallState();
  C.pollFails=0;
  if(d&&d.iceServers&&!C.iceServers){C.iceServers=d.iceServers;C.turnKind=d.turn||'';}
  if(d)await handleCallState(d);
 }catch(e){C.pollFails++;next=Math.min(20000,2000*Math.pow(2,Math.min(3,C.pollFails)));}
 finally{C.pollBusy=false;scheduleCallPoll(next);}
}
async function handleCallState(d){
 var call=d.call;
 // remote ICE for my live call
 if(active()&&call&&call.id===C.callId&&Array.isArray(d.ice)){
  d.ice.forEach(function(row){
   C.iceAfter=Math.max(C.iceAfter,row.id||0);
   if(row.candidate)C.remoteIceBuffer.push(row.candidate);});
  await drainRemoteIce();
 }
 if(!call)return;
 if(!active()){
  if(call.state==='ringing'&&call.callee===me()&&!C.seenTerminal[call.id])showIncoming(call);
  return;
 }
 if(call.id!==C.callId){
  // glare: both called at once — my outgoing yields to their ringing
  if(C.state==='outgoing'&&call.state==='ringing'&&call.callee===me()){
   var mine=C.callId;
   chatFetch('POST',{sender:me(),action:'callEnd',callId:mine,reason:'cancelled'},null,8000).catch(function(){});
   resetCall();showIncoming(call);
  }
  return;
 }
 C.remoteHold=!!call.holdBy&&call.holdBy!==me();
 if(call.state==='accepted'){
  if(C.caller===me()&&call.answer&&C.pc&&!C.pc.remoteDescription){
   try{await C.pc.setRemoteDescription(call.answer);await drainRemoteIce();
    if(C.state==='outgoing'){C.state='connecting';stopRing();setStatus('Connecting…');}
   }catch(e){}
  }
  if(C.callee===me()&&call.seq>C.handledSeq&&call.offer&&C.pc){
   // ICE restart offer from caller
   C.seq=call.seq;C.handledSeq=call.seq;C.localIceQueue=[];
   try{await C.pc.setRemoteDescription(call.offer);await drainRemoteIce();
    var answer=tuneDesc(await C.pc.createAnswer());
    await C.pc.setLocalDescription(answer);
    await chatFetch('POST',{sender:me(),action:'callAnswer',callId:C.callId,
     seq:C.seq,answer:C.pc.localDescription},null,12000);
    flushIce();
   }catch(e){}
  }
  if(C.caller===me()&&call.seq===C.seq&&call.answer&&C.pc&&
     C.pc.signalingState==='have-local-offer'&&C.restarts>0){
   try{await C.pc.setRemoteDescription(call.answer);await drainRemoteIce();}catch(e){}
  }
  // heartbeat keeps accepted call from stale-expiry; ~every poll is fine
  chatFetch('POST',{sender:me(),action:'callHeartbeat',callId:C.callId},null,8000).catch(function(){});
 }else if(['declined','busy','missed','ended','failed'].includes(call.state)){
  if(C.seenTerminal[call.id])return;
  C.seenTerminal[call.id]=1;
  var kind=call.state==='declined'?'declined':call.state==='busy'?'busy'
   :call.state==='missed'?'missed':(C.connectedAt?'ended':null);
  var msg=call.state==='declined'?other()+' declined the call.'
   :call.state==='busy'?other()+' is busy.'
   :call.state==='missed'?'No answer.'
   :call.state==='failed'?'Call failed — connection problem.'
   :'Call ended'+(C.connectedAt?' · '+fmtDur((Date.now()-C.connectedAt)/1000):'.');
  finishLocal(kind,msg);
 }
}
// lock / identity change ends a live call first (privacy)
try{var _instantLock=instantLock;
 instantLock=function(){if(active())endVoiceCall();_instantLock();};}catch(e){}
window.addEventListener('beforeunload',function(){
 if(active()&&C.callId){try{
  var code=(localStorage.getItem('angi-chat-code')||'').toLowerCase();
  fetch('/api/chat',{method:'POST',keepalive:true,
   headers:{'Content-Type':'application/json','x-angi-code':code},
   body:JSON.stringify({sender:me(),action:'callEnd',callId:C.callId,reason:'ended',
    durationSec:C.connectedAt?Math.round((Date.now()-C.connectedAt)/1000):0})});
 }catch(e){}}
});
document.addEventListener('visibilitychange',function(){
 if(!document.hidden)scheduleCallPoll(100);});
window.addEventListener('online',function(){scheduleCallPoll(100);});
window.addEventListener('focus',function(){scheduleCallPoll(300);});
// app-open watcher: ringing reaches you anywhere in Angi while it is open.
// Closed app = no ring (honest free-web limit; missed entry waits in chat).
setTimeout(function(){angiSafe(pollCall);},2500);
})();
