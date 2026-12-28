(function(){var o=function(e){return document.getElementById(e)}
,a=o("grid"),f=o("q"),_=[],r={}
,n=null,u=null,c=null,b=null,p=null,m=0,N=!1;
function v(e){return String(e==null?"":e).replace(/[&<>"']/g,function(t){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}
[t]}
)}
function O(e){return e=Math.max(0,Math.ceil(e)),String(Math.floor(e/60)).padStart(2,"0")+":"+String(e%60).padStart(2,"0")}
function h(e,t){return t=t||{}
,t.cache="no-store",fetch(e,t).then(function(i){return i.json().catch(function(){return{}}
).then(function(s){if(!i.ok)throw Error(s.error||"HTTP "+i.status);
return s}
)}
)}
function x(e,t){return h(e,{method:"POST",headers:{"content-type":"application/json"}
,body:JSON.stringify(t||{}
)}
)}
function L(){var e=o("pool"),t=e.querySelector(".dot"),i=o("poolT"),s=Number(r.ready||0),D=Number(r.queued||0),E=Number(r.total||0);
i.textContent=E?s+" ready · "+D+" queued · "+(r.quota_left<0?"∞":r.quota_left)+" left this hour":"Pool empty — add accounts",t.className="dot"+(E?s?"":" warn":" bad")}
function g(){return h("/api/otta/pool").then(function(e){r=e,L()}
).catch(function(){r={total:0}
,L()}
)}
function T(){var e=f.value.trim().toLowerCase(),t=_.filter(function(i){return!e||i.name.toLowerCase().includes(e)||(i.key||"").toLowerCase().includes(e)||(i.labels||[]).join(" ").toLowerCase().includes(e)}
);
o("empty").hidden=!!t.length,o("empty").textContent="No games match your search.",a._list=t,a.innerHTML=t.map(function(i,s){return'<button class="card" type="button" data-i="'+s+'"><img loading="lazy" src="'+v(i.img)+`" alt="" onerror="this.style.visibility='hidden'"><div class="n">`+v(i.name)+'</div><div class="k">'+v(i.key?"ID "+i.id+" · "+i.key:"ID "+i.id)+"</div></button>"}
).join("")}
function M(){a.innerHTML='<div class="empty">Loading Ottaplay games…</div>',h("/api/otta/games").then(function(e){_=e.games||[],T()}
).catch(function(e){a.innerHTML='<div class="empty">'+v(e.message)+"</div>"}
)}
function l(e,t,i,s){o("panel").hidden=!1,o("wrap").classList.remove("on"),o("pTitle").textContent=e,o("pText").textContent=t||"",o("spin").hidden=!i,o("pActs").hidden=!s}
function j(e){N=!1,o("ov").classList.add("on"),o("sTitle").textContent=e.name,o("sPill").textContent="Ottaplay",o("timer").textContent="20:00",o("timer").classList.remove("warn"),o("exit").disabled=!1,l("Reserving an account…","Checking the premade account pool.",!0,!1)}
function y(e){if(!e)return;
fetch("/api/otta/sessions/"+encodeURIComponent(e)+"/quit",{method:"POST",headers:{"content-type":"application/json"}
,body:"{}",keepalive:!0}
).catch(function(){}
)}
function P(){if(u)clearInterval(u),u=null;
if(c)clearInterval(c),c=null;
if(p)clearTimeout(p),p=null}
function S(){P();
try{if(window.CPStream)CPStream.stop()}
catch(e){}}
function w(){o("ov").classList.remove("on");
var e=n&&n.session_id;
S(),n=null,y(e),g()}
function d(e,t){var i=n&&n.session_id;
S(),n=null,y(i),o("exit").disabled=!1,o("sPill").textContent="Ended",l(e,t,!1,!0)}
function C(e){if(u)clearInterval(u),u=null;
m=Number(e)||Date.now()+1200000;
function t(){if(!n)return;
var i=(m-Date.now())/1000;
if(o("timer").textContent=O(i),o("timer").classList.toggle("warn",i<=60),i<=0)d("Session expired","The 20 minute limit was reached. The account was released.")}
if(t(),u=setInterval(t,500),c)clearInterval(c);
c=setInterval(function(){if(!n)return;
var i=n.session_id;
x("/api/otta/sessions/"+i+"/ping").then(function(s){if(n&&n.session_id===i&&s.view&&s.view.expires_at)m=Number(s.view.expires_at)||m}
).catch(function(s){if(n&&n.session_id===i&&/not found|expired/i.test(s.message))d("Session ended",s.message)}
)}
,1e4),o("timer").classList.remove("warn")}
function k(e){b=e,j(e),x("/api/otta/sessions",{game_id:e.id,game_key:e.key,title:e.name}
).then(function(t){if(n=t,C(t.expires_at),g(),t.status==="reserved")I();
else q()}
).catch(function(t){l(/No premade/i.test(t.message)?"No accounts ready":"Could not reserve an account",t.message,!1,!0)}
)}
function q(){if(!n)return;
o("sPill").textContent="Queued",l("Waiting for a free account","Position "+(n.position||1)+" in the account queue.",!0,!1),p=setTimeout(function(){if(!n)return;
var e=n.session_id;
h("/api/otta/sessions/"+e).then(function(t){if(!n||n.session_id!==e)return;
if(t.status==="queued")n.position=t.position,o("pText").textContent="Position "+(t.position||1)+" in the account queue.",q();
else if(t.status==="reserved")n=t,C(t.expires_at),I();
else d("Session ended",t.reason||"The session ended.")}
).catch(function(t){if(n&&n.session_id===e)d("Session ended",t.message)}
)}
,2500)}
function I(){if(!n)return;
var e=n.session_id;
o("sPill").textContent="Launching",l("Starting "+n.game.name,"Account reserved: "+(n.account||"pool account")+". Opening the Ottaplay session…",!0,!1),x("/api/otta/sessions/"+e+"/launch").then(function(t){if(!n||n.session_id!==e)return;
o("panel").hidden=!0,o("sPill").textContent="Connecting",C(n.expires_at||Date.now()+(Number(t.max_seconds)||1200)*1000),CPStream.start({id:e,launch:t,onStatus:function(i){o("sPill").textContent=i}
,onEnd:function(i,s){if(n&&n.session_id===e)d(i,s)}}
)}
).catch(function(t){if(!n||n.session_id!==e)return;
var i=Object.assign({}
,n);
P(),n=null,y(e),o("exit").disabled=!1,o("sPill").textContent="Ended",l("Could not start the game",t.message,!1,!0)}
)}
o("exit").addEventListener("click",w),o("pBack").addEventListener("click",w),o("pRetry").addEventListener("click",function(){var e=b;
if(w(),e)k(e)}
),a.addEventListener("click",function(e){var t=e.target.closest?e.target.closest(".card"):null;
if(!t||!a._list)return;
var i=a._list[Number(t.getAttribute("data-i"))];
if(i)k(i)}
),f.addEventListener("input",T),document.addEventListener("keydown",function(e){if(e.key==="/"&&document.activeElement!==f)e.preventDefault(),f.focus()}
),window.addEventListener("pagehide",function(){if(!n||!n.session_id)return;
var e=n.session_id;
try{navigator.sendBeacon("/api/otta/sessions/"+encodeURIComponent(e)+"/quit",new Blob(["{}"],{type:"application/json"}
))}
catch(t){y(e)}}
),M(),g(),setInterval(g,30000)}
)();
