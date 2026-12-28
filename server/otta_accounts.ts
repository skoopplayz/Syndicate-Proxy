// @bun
import _ from"fs";
var h=Math.max(10,Math.min(1200,Number(process.env.OTTA_POOL_SESSION_SECONDS||1200))),O=Math.max(0,Number(process.env.OTTA_POOL_PER_HOUR||12)),P=480000,A=null,a=null;
function c(e=16){return Array.from(crypto.getRandomValues(new Uint8Array(e)),(t)=>t.toString(16).padStart(2,"0")).join("")}
function v(e){let[t,o]=String(e||"").split("@");
return(t?t.slice(0,2)+"***":"***")+(o?"@"+o:"")}
function k(e){try{return decodeURIComponent(e)}
catch{return e}}
function y(e,t=0){if(!e||typeof e!=="object")return null;
let o=String(e.email||"").trim(),n=String(e.tokenRaw||e.cookie||"").trim(),r=n.match(/as_user_token=([^;]+)/);
if(r)n=r[1];
let i=String(e.token||"").trim();
if(!i&&n)i=k(n);
if(!n&&i)n=encodeURIComponent(i);
if(!o&&!i)return null;
return{id:String(e.id||`${o||"account"}-${t}-${c(3)}`),email:o||`account-${t+1}`,password:e.password?String(e.password):void 0,sn:String(e.sn||c(16)),token:i||void 0,tokenRaw:n||void 0,expiresAt:Number(e.expiresAt||e.expires_at||0)||void 0}}
function b(){let e=[],t=(r)=>{if(!Array.isArray(r))return;
for(let i of r){let u=y(i,e.length);
if(u&&!e.some((p)=>p.id===u.id||p.email===u.email&&u.email))e.push(u)}}
,o=process.env.OTTA_POOL_ACCOUNTS||"";
if(o.trim())try{t(JSON.parse(o))}
catch{console.error("OTTA_POOL_ACCOUNTS is not valid JSON")}
let n=process.env.OTTA_POOL_FILE||"";
if(n)try{t(JSON.parse(_.readFileSync(n,"utf8")))}
catch(r){console.error("OTTA_POOL_FILE load failed:",r?.message||r)}
return e}
var s={accounts:b(),sessions:new Map,starts:[],perHour:O,sessionSeconds:h}
;
function w(e){A=e}
function q(e){let t=0;
for(let o of Array.isArray(e)?e:[]){let n=y(o,s.accounts.length);
if(!n)continue;
if(s.accounts.some((r)=>r.id===n.id))continue;
s.accounts.push(n),t++}
return{added:t,total:s.accounts.length}}
function d(e){s.starts=s.starts.filter((t)=>t>e-3600000)}
function l(e){return d(e),s.perHour<=0?1/0:Math.max(0,s.perHour-s.starts.length)}
function S(e){return s.accounts.find((t)=>!t.invalid&&!t.reservedBy&&!(t.expiresAt&&t.expiresAt<=e))}
function N(){let e=Date.now();
d(e);
let t=s.accounts.filter((n)=>!n.invalid&&!n.reservedBy&&!(n.expiresAt&&n.expiresAt<=e)).length,o=[...s.sessions.values()].filter((n)=>n.status==="queued").length;
return{ready:t,total:s.accounts.length,reserved:s.accounts.filter((n)=>n.reservedBy).length,queued:o,per_hour:s.perHour,used_last_hour:s.starts.length,quota_left:s.perHour<=0?-1:l(e),session_seconds:s.sessionSeconds,accounts:s.accounts.map((n)=>({id:n.id,email:v(n.email),ready:!n.invalid&&!n.reservedBy,reserved:!!n.reservedBy,has_token:!!(n.token||n.tokenRaw),invalid:!!n.invalid}
))}}
function f(e){return{session_id:e.id,status:e.status==="launching"?"reserved":e.status,position:e.status==="queued"?e.queuePos:0,game:{id:e.game.id,key:e.game.key,name:e.game.name,img:e.game.img||""}
,account:e.account?v(e.account.email):null,created_at:e.createdAt,reserved_at:e.reservedAt||null,started_at:e.startedAt||null,expires_at:e.expiresAt||null,max_seconds:e.maxSeconds,reason:e.reason||null}}
function R(e){let t=s.sessions.get(e);
return t?f(t):null}
function x(e,t){let o=Date.now();
t.reservedBy=e.id,e.account=t,e.status="reserved",e.expiresAt=o+s.sessionSeconds*1000,e.startedAt=void 0,e.queuePos=0,s.starts.push(o)}
function m(){let e=Date.now(),t=[...s.sessions.values()].filter((o)=>o.status==="queued").sort((o,n)=>o.createdAt-n.createdAt);
t.forEach((o,n)=>{o.queuePos=n+1}
);
for(let o of t){if(l(e)<=0)break;
let n=S(e);
if(!n)break;
x(o,n)}}
function E(e){let t=Date.now();
if(d(t),!s.accounts.some((r)=>!r.invalid))return{ok:!1,code:503,error:"No premade Ottaplay accounts are in the backend pool. Add your own accounts to OTTA_POOL_ACCOUNTS or the pool admin endpoint."}
;
if(l(t)<=0){let r=s.starts[0]||t;
return{ok:!1,code:429,error:"Hourly launch limit reached. Try again later.",retry_after:Math.max(1,Math.ceil((r+3600000-t)/1000))}}
let o={id:c(16),game:e,status:"queued",createdAt:t,maxSeconds:s.sessionSeconds,queuePos:0}
;
s.sessions.set(o.id,o);
let n=S(t);
if(n)x(o,n);
else m();
return{ok:!0,view:f(o)}}
function g(e,t="ended"){let o=s.sessions.get(e);
if(!o||o.status==="ended")return{ok:!0}
;
let n=o.status;
if(o.status="ended",o.reason=t,o.account){try{o.account.reservedBy=void 0}
catch{}
o.account=void 0}
if(n!=="queued")try{A?.(o)}
catch{}
return m(),{ok:!0}}
function M(e,t,o){let n=s.sessions.get(e);
if(!n)return null;
if(n.runtime=t,n.status="active",n.startedAt=Date.now(),o&&Number.isFinite(o))n.maxSeconds=Math.min(s.sessionSeconds,Math.max(10,Number(o)));
return n.expiresAt=n.startedAt+n.maxSeconds*1000,n}
function I(e){let t=s.sessions.get(e);
if(!t||t.status==="ended")return{error:"Session not found or expired.",code:404}
;
t.lastSeen=Date.now();
let o=t.expiresAt?Math.max(0,Math.ceil((t.expiresAt-Date.now())/1000)):0;
return{ok:!0,view:f(t),remaining_seconds:o}}
function U(e){let t=s.sessions.get(e);
if(t?.account&&!t.account.reservedBy)t.account.invalid=!0}
function B(){if(a)return;
a=setInterval(()=>{let e=Date.now();
for(let t of s.sessions.values()){if(t.status==="ended"&&e-t.createdAt>600000){s.sessions.delete(t.id);
continue}
if(t.status==="queued"&&e-t.createdAt>P){g(t.id,"queue_timeout");
continue}
if((t.status==="reserved"||t.status==="launching"||t.status==="active")&&t.expiresAt&&e>=t.expiresAt)g(t.id,"max_session_length")}
for(let t of s.accounts)if(t.expiresAt&&t.expiresAt<=e&&!t.reservedBy)t.invalid=!0;
m()}
,5000),a.unref?.()}
export{I as touchSession,B as startPoolTimers,w as setEndHook,R as sessionView,E as reserve,g as releaseSession,N as poolStatus,s as pool,y as normalizeAccount,U as invalidateAccountFor,M as attachRuntime,q as addAccounts}
;
