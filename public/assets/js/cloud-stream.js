(function(){var e=document.getElementById("video"),p=document.getElementById("wrap"),X=document.getElementById("hint"),n=null,u=null,a=!1,y=0,E="",S="",U=[],h=null,v=[],g=new Set,r={x:0,y:0,buttons:0}
,f={}
,O=0;
function _(t,c){return c=c||{}
,c.cache="no-store",fetch(t,c).then(function(d){return d.json().catch(function(){return{}}
).then(function(i){if(!d.ok)throw Error(i.error||"HTTP "+d.status);
return i}
)}
)}
function T(t){if(!E)return;
fetch("/api/otta/sessions/"+encodeURIComponent(E)+"/signal",{method:"POST",headers:{"content-type":"application/json"}
,body:JSON.stringify(t),keepalive:!0}
).catch(function(){}
)}
function b(){if(a=!1,h)clearTimeout(h),h=null;
try{if(u)u.close()}
catch(t){}
try{if(n)n.close()}
catch(t){}
n=null,u=null,v=[],g.clear(),r.buttons=0;
try{e.srcObject=null}
catch(t){}
if(p.classList.remove("on","focused"),document.activeElement===e)e.blur()}
function m(t,c){if(!a)return;
if(b(),f.onEnd)f.onEnd(t,c)}
function P(){v.splice(0).forEach(function(t){if(n)n.addIceCandidate(t).catch(function(){}
)}
)}
function B(t){if(!a)return;
if(t.type==="queue"){if(f.onStatus)f.onStatus("Ottaplay queue · "+t.position);
return}
if(t.type==="session_error"){m("Could not connect",t.message||"The game server refused the session.");
return}
if(t.type==="session_end"){m("Session ended",t.message||"The game session ended.");
return}
if(t.type==="game_ready"){if(!n)R();
return}
if(t.type==="rtc_answer"&&n){n.setRemoteDescription({type:"answer",sdp:t.sdp}
).then(P).catch(function(){}
);
return}
if(t.type==="rtc_candidate"&&t.candidate&&n){var c=typeof t.candidate==="string"?{candidate:t.candidate}
:t.candidate;
if(n.remoteDescription)n.addIceCandidate(c).catch(function(){}
);
else v.push(c)}}
function C(){if(!a)return;
_(S+"?since="+y).then(function(t){if(y=t.cursor||y,(t.events||[]).forEach(B),a)h=setTimeout(C,220)}
).catch(function(){if(a)h=setTimeout(C,800)}
)}
function R(){v=[],n=new RTCPeerConnection({iceServers:U}
),n.addTransceiver("audio",{direction:"recvonly"}
),n.addTransceiver("video",{direction:"recvonly"}
);
try{u=n.createDataChannel("JYSDK",{id:1,ordered:!1,maxRetransmits:0}
)}
catch(t){}
n.ondatachannel=function(t){if(t.channel&&t.channel.label==="JYSDK")u=t.channel}
,n.ontrack=function(t){try{if(!e.srcObject)e.srcObject=new MediaStream;
e.srcObject.addTrack(t.track),e.play().catch(function(){}
)}
catch(c){}}
,n.onicecandidate=function(t){if(t.candidate)T({type:"rtc_candidate",candidate:t.candidate.toJSON()}
)}
,n.oniceconnectionstatechange=function(){if(!n)return;
var t=n.iceConnectionState;
if(t==="failed")m("Connection failed","The game stream could not connect.");
else if(t==="disconnected")setTimeout(function(){if(n&&n.iceConnectionState==="disconnected"&&a)m("Connection lost","The game stream disconnected.")}
,5000)}
,n.createOffer().then(function(t){return n.setLocalDescription(t).then(function(){T({type:"rtc_offer",sdp:t.sdp}
)}
)}
).catch(function(){m("Connection failed","Could not create the stream connection.")}
)}
function L(t){if(u&&u.readyState==="open")try{u.send(t)}
catch(c){}}
function D(t,c){if(c)g.add(t);
else g.delete(t);
var d=new ArrayBuffer(24),i=new DataView(d);
i.setUint8(0,1),i.setUint8(2,1),i.setUint8(3,1),i.setUint16(4,t),i.setUint8(6,c?1:0);
var o=7;
g.forEach(function(l){if(l!==t&&l>0&&l<255&&o<21)i.setUint16(o,l),o+=2,i.setUint8(o,1),o+=1}
),i.setUint8(o,255),o+=1,i.setUint8(1,o-1),L(d.slice(0,o))}
function w(t,c,d){var i=e.getBoundingClientRect(),o=e.videoWidth||i.width,l=e.videoHeight||i.height,M=Math.min(i.width/o,i.height/l),x=o*M,k=l*M,Y=i.left+(i.width-x)/2,j=i.top+(i.height-k)/2,J=Math.max(0,Math.min(1e4,Math.floor((r.x-Y)/x*1e4))),K=Math.max(0,Math.min(1e4,Math.floor((r.y-j)/k*1e4))),I=new ArrayBuffer(12),s=new DataView(I);
s.setUint8(0,1),s.setUint8(1,11),s.setUint8(2,2),s.setUint8(3,8),s.setUint16(4,J),s.setUint16(6,K),s.setInt8(8,Math.max(-127,Math.min(127,t||0))),s.setInt8(9,Math.max(-127,Math.min(127,c||0))),s.setUint8(10,r.buttons),s.setInt8(11,d||0),L(I)}
e.addEventListener("click",function(){e.muted=!1,e.play().catch(function(){}
),p.classList.add("focused"),e.focus()}
),e.addEventListener("playing",function(){if(f.onStatus)f.onStatus("Live")}
),e.addEventListener("mousemove",function(t){if(!a)return;
w(t.movementX||0,t.movementY||0,0),r.x=t.clientX,r.y=t.clientY}
),e.addEventListener("mousedown",function(t){if(!a)return;
r.x=t.clientX,r.y=t.clientY,r.buttons=t.buttons,w(0,0,0)}
),e.addEventListener("mouseup",function(t){if(!a)return;
r.buttons=t.buttons,w(0,0,0)}
),e.addEventListener("contextmenu",function(t){if(a)t.preventDefault()}
),e.addEventListener("wheel",function(t){if(!a)return;
t.preventDefault(),w(0,0,t.deltaY>0?-1:1)}
,{passive:!1}
),document.addEventListener("keydown",function(t){if(!a||document.activeElement!==e)return;
if(t.preventDefault(),t.stopPropagation(),t.key==="Escape"){p.classList.remove("focused"),e.blur();
return}
if(!t.repeat)D(t.keyCode,!0)}
,!0),document.addEventListener("keyup",function(t){if(!a||document.activeElement!==e)return;
t.preventDefault(),t.stopPropagation(),D(t.keyCode,!1)}
,!0),window.CPStream={start:function(t){b(),f=t||{}
,E=t.id,S=t.launch.signal_url,U=t.launch.ice_servers||[],y=0,a=!0,O=0,p.classList.add("on"),e.muted=!0,e.play().catch(function(){}
),C()}
,stop:b}}
)();
