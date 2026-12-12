const $ = (s) => document.querySelector(s);
const results = $("#results");
const savedList = $("#savedList");
const STORAGE_KEY = "yingjie-saved-v1";
let activeQuery = "mediatype:movies";
let deferredInstall = null;
let objectUrls = [];

function readSaved(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]")}catch{return []}}
function writeSaved(items){localStorage.setItem(STORAGE_KEY,JSON.stringify(items));renderSaved()}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderSaved(){
 const items=readSaved();
 if(!items.length){savedList.className="empty";savedList.textContent="收藏的内容会显示在这里。";return}
 savedList.className="catalog";
 savedList.innerHTML=items.map(item=>cardHtml(item,true)).join("");
}
function cardHtml(item,isSaved=false){
 const title=escapeHtml(item.title||item.identifier);
 const id=encodeURIComponent(item.identifier||"");
 return `<article class="movie-card"><div class="poster">▶</div><div class="movie-info"><h3>${title}</h3><p>${escapeHtml(item.year||"年份未注明")} · Internet Archive</p><div class="card-actions"><a href="https://archive.org/details/${id}" target="_blank" rel="noopener noreferrer">查看来源</a><button data-save="${escapeHtml(item.identifier)}">${isSaved?"取消收藏":"收藏"}</button></div></div></article>`;
}
async function searchArchive(query){
 results.innerHTML='<div class="loading">正在搜索开放档案…</div>';
 const url=new URL("https://archive.org/advancedsearch.php");
 url.searchParams.set("q",query);
 url.searchParams.set("fl[]","identifier,title,year,licenseurl");
 url.searchParams.set("rows","16");
 url.searchParams.set("page","1");
 url.searchParams.set("output","json");
 try{
  const response=await fetch(url);
  if(!response.ok)throw new Error("搜索服务暂不可用");
  const data=await response.json();
  const docs=(data.response?.docs||[]).filter(x=>x.identifier&&x.title);
  if(!docs.length){results.innerHTML='<div class="empty">没有找到结果，试试其他关键词。</div>';return}
  results.innerHTML=docs.map(item=>cardHtml(item)).join("");
 }catch(error){results.innerHTML='<div class="empty">暂时无法连接开放档案。请检查网络后重试。</div>'}
}
$("#searchForm").addEventListener("submit",event=>{
 event.preventDefault();
 const term=$("#searchInput").value.trim();
 const query=term?(`(${activeQuery}) AND (title:"${term}" OR description:"${term}")`):activeQuery;
 searchArchive(query);
});
$("#chips").addEventListener("click",event=>{
 const button=event.target.closest("button[data-query]");
 if(!button)return;
 document.querySelectorAll(".chip").forEach(x=>x.classList.toggle("active",x===button));
 activeQuery=button.dataset.query;
 searchArchive(activeQuery);
});
document.addEventListener("click",event=>{
 const button=event.target.closest("button[data-save]");
 if(!button)return;
 const id=button.dataset.save;
 const items=readSaved();
 const exists=items.some(x=>x.identifier===id);
 const next=exists?items.filter(x=>x.identifier!==id):items.concat([{identifier:id,title:button.closest(".movie-info").querySelector("h3").textContent}]);
 writeSaved(next);
 button.textContent=exists?"收藏":"取消收藏";
});
$("#fileInput").addEventListener("change",event=>{
 const files=[...event.target.files];
 const list=$("#localList");
 files.forEach(file=>{
  const url=URL.createObjectURL(file);objectUrls.push(url);
  const row=document.createElement("div");row.className="local-row";
  const name=document.createElement("span");name.textContent=file.name;
  const play=document.createElement("button");play.textContent="播放";
  play.addEventListener("click",()=>openPlayer(url,file.name));
  row.append(name,play);list.append(row);
 });
 event.target.value="";
});
function openPlayer(url,title){
 $("#video").src=url;$("#playerTitle").textContent=title;$("#player").hidden=false;
 $("#video").play().catch(()=>{});
}
function closePlayer(){$("#video").pause();$("#video").removeAttribute("src");$("#player").hidden=true}
$("#closePlayer").addEventListener("click",closePlayer);
$("#player").addEventListener("click",event=>{if(event.target.id==="player")closePlayer()});
window.addEventListener("beforeunload",()=>objectUrls.forEach(URL.revokeObjectURL));
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();deferredInstall=event;$("#installBtn").hidden=false});
$("#installBtn").addEventListener("click",async()=>{
 if(!deferredInstall)return;
 deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("#installBtn").hidden=true;
});
if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}
renderSaved();
searchArchive(activeQuery);
