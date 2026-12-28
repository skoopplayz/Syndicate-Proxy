(function(){var LOGO='<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#EA4335"/><circle cx="24" cy="24" r="11" fill="#fff"/><circle cx="24" cy="24" r="8.6" fill="#EA4335"/><path d="M24 3a21 21 0 0121 21h-9a12 12 0 00-12-12z" fill="#B3261E"/></svg>';
var ICON=LOGO.replace("<svg ",'<svg class="ic" width="16" height="16" ');
var MARK='<svg viewBox="0 0 24 24"><path d="M19.35 10.04A7.49 7.49 0 0012 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 000 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" fill="currentColor"/></svg>';
var PAGE='<div class="cloud-wrap">'+'<iframe class="cloud-frame" src="/assets/cloud.html" title="Cloud" allow="autoplay; fullscreen; gamepad; microphone; camera" allowfullscreen></iframe>'+'<div class="cloud-load" ><div class="cloud-load-in">'+'<div class="cloud-load-mark">'+MARK+"</div>"+'<div class="cloud-load-spin" aria-hidden="true"><span class="cloud-spin"></span></div>'+'<div class="cloud-load-t">Loading Syndicate Cloud</div>'+'<div class="cloud-load-s">Loading games…</div>'+"</div></div></div>";
try{if(!document.getElementById("synd-cloud-style")){var st=document.createElement("style");
st.id="synd-cloud-style";
st.textContent=".cloud-wrap{position:relative;flex:1 1 auto;height:100%;min-height:0;display:flex;flex-direction:column;width:100%;max-width:none;margin:0;padding:0;background:var(--cr-bg,#fff);overflow:hidden}"+".cloud-frame{flex:1 1 auto;width:100%;min-height:0;border:0;background:var(--cr-bg,#fff);opacity:0;transition:opacity .3s cubic-bezier(.2,0,0,1)}"+".cloud-wrap.ready .cloud-frame{opacity:1}"+".cloud-load{position:absolute;inset:0;z-index:2;display:grid;place-items:center;background:var(--cr-bg,#fff);color:var(--cr-text,#202124);transition:opacity .26s ease,visibility .26s}"+".cloud-wrap.ready .cloud-load{opacity:0;visibility:hidden;pointer-events:none}"+".cloud-load-in{display:flex;flex-direction:column;align-items:center;gap:10px;padding:24px;animation:cloudRise .28s cubic-bezier(.2,0,0,1)}"+".cloud-load-mark{width:56px;height:56px;border-radius:18px;display:grid;place-items:center;background:color-mix(in srgb,var(--cr-primary,#0b57d0) 14%,var(--cr-card,#fff));color:var(--cr-primary,#0b57d0);margin-bottom:4px}"+".cloud-load-mark svg{width:30px;height:30px}"+".cloud-load-spin{position:relative;width:34px;height:34px;display:grid;place-items:center}"+".cloud-spin{width:26px;height:26px;border-radius:50%;border:3px solid color-mix(in srgb,var(--cr-primary,#0b57d0) 20%,transparent);border-top-color:var(--cr-primary,#0b57d0);animation:syndCloudSpin .8s linear infinite;display:block;box-sizing:border-box}"+
".cloud-load-ring{position:absolute;inset:0;border-radius:50%;background:color-mix(in srgb,var(--cr-primary,#0b57d0) 9%,transparent)}"+'.cloud-load-t{font:500 15px/1.3 Roboto,"Segoe UI",system-ui,sans-serif;color:var(--cr-text,#202124)}'+'.cloud-load-s{font:400 12.5px/1.4 Roboto,system-ui,sans-serif;color:var(--cr-text-2,#5f6368)}'+"@keyframes syndCloudSpin{to{transform:rotate(360deg)}}"+"@keyframes cloudRise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}"+"@media (prefers-reduced-motion:reduce){.cloud-spin{animation-duration:2s}.cloud-load-in{animation:none}}";
(document.head||document.documentElement).appendChild(st)}
}
catch(e){}
function isCloud(){var bar=document.getElementById("urlbar");
var u=bar?(bar.value||"").trim():"";
return u==="syndicate://cloud"||u==="syndicate://cloud/"}
var VARS=["--cr-bg","--cr-toolbar","--cr-card","--cr-text","--cr-text-2","--cr-primary","--cr-on-primary","--cr-sep","--cr-hover","--cr-chip","--z-field"];
function paintFrame(fr){try{var{contentDocument:d,contentWindow:w}
=fr;
if(!d||!d.documentElement||!w)return false;
var root=getComputedStyle(document.documentElement),cs=getComputedStyle(d.documentElement);
var v={}
;
VARS.forEach(function(k){v[k]=root.getPropertyValue(k).trim()}
);
var isDark=document.documentElement.getAttribute("data-theme")==="dark"||document.documentElement.getAttribute("data-syn-mode")==="dark";
var bg=v["--cr-bg"]||(isDark?"#1b1b1d":"#ffffff");
var card=v["--cr-card"]||(isDark?"#292a2d":"#ffffff");
var surfLow=v["--cr-toolbar"]||card;
var surfHigh=v["--cr-chip"]||v["--z-field"]||surfLow;
var text=v["--cr-text"]||(isDark?"#e3e3e3":"#202124");
var text2=v["--cr-text-2"]||(isDark?"#9aa0a6":"#5f6368");
var pri=v["--cr-primary"]||(isDark?"#a8c7fa":"#0b57d0");
var onp=v["--cr-on-primary"]||(isDark?"#062e6f":"#ffffff");
var sep=v["--cr-sep"]||(isDark?"#444746":"#dadce0");
var map={"--m-bg":bg,"--m-surface":card,"--m-surface-low":surfLow,"--m-surface-high":surfHigh,"--m-text":text,"--m-text-2":text2,"--m-primary":pri,"--m-on-primary":onp,"--m-primary-container":"color-mix(in srgb, "+pri+" 18%, "+card+")","--m-on-primary-container":pri,"--m-outline":text2,"--m-outline-var":sep,"--m-elev-1":"0 1px 2px rgba(0,0,0,.16), 0 1px 3px rgba(0,0,0,.08)"}
;
Object.keys(map).forEach(function(k){if(cs.getPropertyValue(k).trim()!==map[k])d.documentElement.style.setProperty(k,map[k],"important")}
);
d.documentElement.style.colorScheme=isDark?"dark":"light";
var mark=d.querySelector(".brand-ic svg, .lb-mark svg");
if(mark&&!mark.getAttribute("data-synd-logo")){mark.outerHTML=LOGO.replace("<svg ",'<svg data-synd-logo="1" ')}
return d.querySelectorAll("#grid > *").length>0}
catch(e){return false}
}
function cloudPage(){if(!isCloud())return;
var panes=document.querySelectorAll("#viewport .pane.active .page");
if(!panes.length)return;
var page=panes[panes.length-1];
if(page.querySelector(".cloud-wrap")){var old=page.querySelector(".cloud-frame");
if(old)paintFrame(old);
return}
page.className="page cloud-page";
page.style.padding="0";
page.innerHTML=PAGE;
var wrap=page.querySelector(".cloud-wrap");
var fr=page.querySelector(".cloud-frame");
var readyDone=false;
function done(force){if(!fr||readyDone)return;
var painted=paintFrame(fr);
if(!force&&!painted&&fr.contentDocument&&fr.contentDocument.readyState!=="complete")return;
readyDone=true;
wrap.classList.add("ready");
paintFrame(fr)}
fr.addEventListener("load",function(){paintFrame(fr);
setTimeout(function(){done(true)}
,140)}
);
var tries=0,iv=setInterval(function(){tries++;
var has=paintFrame(fr);
if(has&&tries>1){clearInterval(iv);
setTimeout(function(){done(true)}
,180)}
if(tries>50){clearInterval(iv);
done(true)}
}
,200);
setTimeout(function(){done(true)}
,7000)}
function labelTab(){if(!isCloud())return;
var tab=document.querySelector("#tabs .tab.active");
if(!tab)return;
var t=tab.querySelector(".title");
if(t&&t.textContent!=="Syndicate Cloud")t.textContent="Syndicate Cloud";
var f=tab.querySelector(".favicon");
if(f&&!f.querySelector("[data-cloud-ic]"))f.innerHTML=ICON.replace("<svg ",'<svg data-cloud-ic="1" ');
if(tab.getAttribute("title")!=="Syndicate Cloud")tab.setAttribute("title","Syndicate Cloud");
if(document.title!=="Syndicate Cloud - Syndicate")document.title="Syndicate Cloud - Syndicate"}
function tick(){cloudPage();
labelTab()}
var timer=0;
function schedule(){clearTimeout(timer);
timer=setTimeout(tick,40)}
var tabsEl=document.getElementById("tabs");
if(tabsEl)new MutationObserver(schedule).observe(tabsEl,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]}
);
document.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key==="Escape")schedule()}
,true);
setInterval(tick,320);
setTimeout(tick,60)}
)();
