(function(){function bind(el){var R=window.__R8AI;
if(!R)return;
el.setAttribute("data-r8bound","1");
function q(s){return el.querySelector(s)}
var stored="";
try{stored=localStorage.getItem("syndicate.ai.model")||""}
catch(e){}
var S={chatId:null,history:[],busy:false,model:R.M.some(function(m){return m[0]===stored})
?stored:R.M[0][0]}
;
el.__r8s=S;
var list=q("#r8-ai-list"),title=q("#r8-ai-title"),scroll=q("#r8-ai-scroll"),home=q("#r8-ai-home"),msgs=q("#r8-ai-msgs");
var form=q("#r8-ai-form"),input=q("#r8-ai-input"),send=q(".r8-ai-send");
var mBtn=q(".r8-ai-model"),mM=q(".r8-ai-mm"),mName=q("#r8-ai-mname"),count=q("#r8-ai-count");
function chats(){return R.load()}
function scrollBottom(force){if(force||scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<140)scroll.scrollTop=scroll.scrollHeight}
function grow(){input.style.height="auto";
input.style.height=Math.min(190,Math.max(28,input.scrollHeight))+"px"}
function setTitle(t){title.textContent=t||"New chat"}
function renderList(){var all=chats();
if(count)count.textContent=all.length+(all.length===1?" chat":" chats");
list.innerHTML=all.length?all.map(function(c){var prev="";
for(var i=0;
i<(c.messages||[]).length;
i++)if(c.messages[i].role==="user"){prev=c.messages[i].content||"";
break}
return'<div class="r8-ai-chat'+(c.id===S.chatId?" on":"")+'" data-chat="'+R.esc(c.id)+'">'+'<button type="button" class="r8-ai-open" title="'+R.esc(c.title||"Chat")+'"><span class="r8-ai-ct">'+R.esc(c.title||"New chat")+'</span><span class="r8-ai-cs">'+R.esc(prev.slice(0,60)||R.when(c.when))+"</span></button>"+'<button type="button" class="r8-ai-del" title="Delete chat" aria-label="Delete chat">'+R.TRASH+"</button></div>"}
).join(""):'<div class="r8-ai-empty">No chats yet. Start a conversation and it will show up here.</div>'}
function closeSide(){el.classList.remove("side-open")}
function addUser(text){home.classList.add("r8-hide");
var r=document.createElement("div");
r.className="r8-ai-row r8-u";
var b=document.createElement("div");
b.className="r8-ai-bu";
b.textContent=text;
r.appendChild(b);
msgs.appendChild(r);
scrollBottom(true)}
function addBot(loading){var r=document.createElement("div");
r.className="r8-ai-row";
r.innerHTML='<div class="r8-ai-av">'+R.LOGO+'</div><div class="r8-ai-bot">'+(loading?'<div class="r8-ai-type"><i></i><i></i><i></i></div>':"")+"</div>";
msgs.appendChild(r);
scrollBottom(true);
return r.querySelector(".r8-ai-bot")}
function finishBot(bot,reply,isErr){if(isErr){bot.innerHTML='<div class="r8-ai-err">'+R.esc(reply)+"</div>";
return}
bot.innerHTML=R.md(reply);
var act=document.createElement("div");
act.className="r8-ai-actions";
var cp=document.createElement("button");
cp.type="button";
cp.className="r8-ai-copy";
cp.innerHTML=R.COPY+"<span>Copy</span>";
cp.addEventListener("click",function(){try{navigator.clipboard.writeText(reply);
cp.classList.add("done");
cp.innerHTML=R.CHECK+"<span>Copied</span>";
setTimeout(function(){cp.classList.remove("done");
cp.innerHTML=R.COPY+"<span>Copy</span>"}
,1500)}
catch(e){}
}
);
act.appendChild(cp);
bot.appendChild(act)}
function newChat(){if(S.busy){try{if(window.__r8abort)window.__r8abort.abort()}
catch(e){}
S.busy=false;
send.disabled=false}
S.chatId=null;
S.history=[];
msgs.innerHTML="";
home.classList.remove("r8-hide");
setTitle("New chat");
input.value="";
grow();
closeSide();
renderList();
input.focus()}
function pushMsg(m){if(!S.chatId)return;
var all=chats();
for(var i=0;
i<all.length;
i++)if(all[i].id===S.chatId){all[i].messages=all[i].messages||[];
all[i].messages.push(m);
all[i].when=Date.now();
R.save(all);
break}
renderList()}
function openChat(id){if(S.busy)return;
var all=chats(),c=null;
for(var i=0;
i<all.length;
i++)if(all[i].id===id)c=all[i];
if(!c)return;
S.chatId=c.id;
S.history=[];
msgs.innerHTML="";
home.classList.add("r8-hide");
setTitle(c.title||"Chat");
(c.messages||[]).forEach(function(m){if(m.role==="user"){addUser(m.content);
S.history.push({role:"user",content:m.content})
}
else{finishBot(addBot(false),m.content,false);
S.history.push({role:"assistant",content:m.content})
}
}
);
closeSide();
renderList();
scrollBottom(true);
input.focus()}
input.addEventListener("input",grow);
q(".r8-ai-new").addEventListener("click",newChat);
q(".r8-ai-menu").addEventListener("click",function(ev){ev.stopPropagation();
el.classList.toggle("side-open")}
);
scroll.addEventListener("click",function(ev){if(el.classList.contains("side-open")&&ev.target===scroll)closeSide()}
);
var ideas=q(".r8-ai-ideas");
if(ideas)ideas.addEventListener("click",function(ev){var b=ev.target.closest?ev.target.closest("[data-idea]"):null;
if(!b)return;
input.value=b.getAttribute("data-idea")||"";
grow();
input.focus();
try{input.setSelectionRange(input.value.length,input.value.length)}
catch(e){}
}
);
q(".r8-ai-plus").addEventListener("click",function(){input.focus()}
);
list.addEventListener("click",function(ev){var row=ev.target.closest?ev.target.closest("[data-chat]"):null;
if(!row)return;
var id=row.getAttribute("data-chat");
if(ev.target.closest(".r8-ai-del")){ev.stopPropagation();
R.save(chats().filter(function(c){return c.id!==id}
));
if(S.chatId===id)newChat();
else{renderList()}
return}
openChat(id)}
);
mBtn.addEventListener("click",function(ev){ev.stopPropagation();
mM.hidden=!mM.hidden;
mBtn.setAttribute("aria-expanded",String(!mM.hidden))}
);
mM.addEventListener("click",function(ev){var b=ev.target.closest?ev.target.closest("[data-m]"):null;
if(!b)return;
ev.stopPropagation();
S.model=b.getAttribute("data-m");
try{localStorage.setItem("syndicate.ai.model",S.model)}
catch(e){}
mName.textContent=R.mInfo(S.model)[1];
mM.querySelectorAll(".r8-ai-mi").forEach(function(x){x.classList.toggle("on",x===b)}
);
mM.hidden=true;
mBtn.setAttribute("aria-expanded","false");
input.focus()}
);
document.addEventListener("click",function(ev){if(!mM.hidden&&!ev.target.closest(".r8-ai-model-wrap")){mM.hidden=true;
mBtn.setAttribute("aria-expanded","false")}
if(el.classList.contains("side-open")&&!ev.target.closest(".r8-ai-side")&&!ev.target.closest(".r8-ai-menu"))closeSide()}
);
renderList();
grow();
el.__r8api={S,q,renderList,addUser,addBot,finishBot,pushMsg,scrollBottom,grow,setTitle,form,input,send}
}
function tick(){try{if(!window.__R8AI)return;
var bar=document.getElementById("urlbar");
var u=bar?(bar.value||"").trim():"";
if(u!=="syndicate://ai"&&u!=="syndicate://ai/")return;
var pages=document.querySelectorAll("#viewport .pane.active .page.r8-ai:not([data-r8bound])");
for(var i=0;
i<pages.length;
i++)bind(pages[i])}
catch(e){}
}
setInterval(tick,110);
setTimeout(tick,90)}
)();
