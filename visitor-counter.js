(()=>{
const url="https://qwjkwynnmsdpaqokrzal.supabase.co/functions/v1/dnx-visitor-counter",key="sb_publishable_sCcYVm-vJsZahhEcq3ufVQ_vJboDppV",storage="dnx_visitor_id_v1",cache="dnx_visitor_stats_v1",valid=id=>typeof id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const read=(s,k)=>{try{return s.getItem(k)}catch{return null}},write=(s,k,v)=>{try{s.setItem(k,v)}catch{}};
function cookie(){try{const part=document.cookie.split("; ").find(v=>v.startsWith(storage+"="));return part?decodeURIComponent(part.slice(storage.length+1)):null}catch{return null}}
function saveCookie(id){try{document.cookie=storage+"="+encodeURIComponent(id)+"; Max-Age=34560000; Path=/; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"")}catch{}}
function identity(){let id=[cookie(),read(localStorage,storage),read(sessionStorage,storage)].find(valid);if(!id){if(!globalThis.crypto?.randomUUID)return null;id=crypto.randomUUID()}saveCookie(id);write(localStorage,storage,id);write(sessionStorage,storage,id);return id}
function start(){const el=document.createElement("div");el.setAttribute("role","status");el.setAttribute("aria-label","Visitantes de Dragon Ball by DNX");el.style.cssText="position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));z-index:2147483000;display:flex;gap:10px;padding:9px 13px;border:1px solid #6ebeff55;border-radius:999px;background:#081222ee;color:#eaf5ff;font:600 12px system-ui;pointer-events:none";el.innerHTML='<span>V <strong data-total>—</strong></span><span>H <strong data-today>—</strong></span>';document.body.append(el);
const render=s=>{if(Number.isFinite(s?.total)&&Number.isFinite(s?.today)){el.querySelector("[data-total]").textContent=s.total.toLocaleString("es-GT");el.querySelector("[data-today]").textContent=s.today.toLocaleString("es-GT")}};
try{render(JSON.parse(read(localStorage,cache)||"{}"))}catch{}
const send=async()=>{const id=identity();if(!id)return;try{const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json",apikey:key},body:JSON.stringify({visitorId:id}),credentials:"omit",cache:"no-store"});if(!r.ok)return;const s=await r.json();render(s);write(localStorage,cache,JSON.stringify(s))}catch{}};
if(navigator.locks?.request){navigator.locks.request("dnx-visitor-identity",send).catch(()=>{})}else{send()}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();