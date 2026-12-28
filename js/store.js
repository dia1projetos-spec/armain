// Interfaz de la tienda sobre el HTML que llega renderizado desde el servidor
import {toast} from "./cart.js";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- paneles: menú y categorías ---------- */
const scrim=$("#scrim");let openEl=null,lastBtn=null;
function openSheet(el,btn){if(!el)return;closeSheet(true);el.classList.add("open");el.setAttribute("aria-hidden","false");scrim.classList.add("on");document.body.style.overflow="hidden";openEl=el;lastBtn=btn||null;btn?.setAttribute("aria-expanded","true");(el.querySelector("a,button,input")||el).focus()}
function closeSheet(silent){if(!openEl)return;openEl.classList.remove("open");openEl.setAttribute("aria-hidden","true");scrim.classList.remove("on");document.body.style.overflow="";lastBtn?.setAttribute("aria-expanded","false");if(!silent)lastBtn?.focus();openEl=null}
$("#menuBtn")?.addEventListener("click",e=>openSheet($("#menu"),e.currentTarget));
$("#allBtn")?.addEventListener("click",e=>openSheet($("#catSheet"),e.currentTarget));
scrim.onclick=()=>closeSheet();
$$(".ps [data-close]").forEach(b=>b.onclick=()=>closeSheet());
$$("#menu a").forEach(a=>a.addEventListener("click",()=>closeSheet(true)));
addEventListener("keydown",e=>{
  if(e.key==="Escape"){closeSheet();if(!$("#hsearch").hidden)toggleSearch(false)}
  if(e.key==="Tab"&&openEl){const f=$$(".ps.open a[href],.ps.open button,.ps.open input").filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;const a=f[0],z=f[f.length-1];
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
});

/* ---------- búsqueda del encabezado ---------- */
const hs=$("#hsearch"),hq=$("#hq"),sb=$("#srchBtn"),q=$("#q"),grid=$("#grid");
function toggleSearch(v){hs.hidden=!v;sb.setAttribute("aria-expanded",String(v));if(v)hq.focus()}
sb.onclick=()=>toggleSearch(hs.hidden);

/* ---------- colección: filtros, búsqueda, orden, contador ---------- */
let applyFilters=null;
if(q&&grid&&$("#catalogo")){
  const cards=$$("#grid .card");cards.forEach((c,i)=>c._i=i);
  const P=new URLSearchParams(location.search);
  const st={cat:P.get("cat")||"",q:P.get("q")||"",sort:P.get("orden")||""};
  const sortEl=$("#sort"),none=$("#none"),rc=$("#rcount"),qx=$("#qclear"),extra=$("#extraChip");
  const catName=s=>{const a=$(`#catSheet [data-cat="${CSS.escape(s)}"]`);return a?a.childNodes[0].textContent.trim():s};
  const sorters={"precio-asc":(a,b)=>a.dataset.price-b.dataset.price,"precio-desc":(a,b)=>b.dataset.price-a.dataset.price};
  function apply(){
    const s=norm(st.q.trim());let n=0;
    cards.forEach(c=>{const ok=(!st.cat||c.dataset.cats.split(" ").includes(st.cat))&&(!s||c.dataset.name.includes(s));c.hidden=!ok;if(ok)n++});
    [...cards].sort(sorters[st.sort]||((a,b)=>a._i-b._i)).forEach(c=>grid.appendChild(c));
    rc.textContent=`${n} ${n===1?"perfume":"perfumes"}`;none.hidden=n>0;
    $$("[data-cat]").forEach(a=>{const on=a.dataset.cat===st.cat;a.classList.toggle("on",on);if(a.closest("#chips"))on?a.setAttribute("aria-current","true"):a.removeAttribute("aria-current")});
    const inRow=!st.cat||$(`#chips a[data-cat="${CSS.escape(st.cat)}"]`);
    extra.innerHTML=inRow?"":`<button type="button" class="chip on" data-clearcat aria-label="Quitar filtro ${catName(st.cat)}">${catName(st.cat)} ×</button>`;
    qx.hidden=!st.q;q.value=st.q;hq.value=st.q;sortEl.value=st.sort;
    const p=new URLSearchParams();if(st.cat)p.set("cat",st.cat);if(st.q)p.set("q",st.q);if(st.sort)p.set("orden",st.sort);
    history.replaceState(null,"",location.pathname+(p.toString()?"?"+p:"")+location.hash);
  }
  applyFilters=apply;
  q.addEventListener("input",()=>{st.q=q.value;apply()});
  qx.onclick=()=>{st.q="";apply();q.focus()};
  sortEl.onchange=()=>{st.sort=sortEl.value;apply()};
  $("#clear").onclick=()=>{st.cat="";st.q="";st.sort="";apply()};
  document.addEventListener("click",e=>{
    if(e.target.closest("[data-clearcat]")){st.cat="";apply();return}
    const a=e.target.closest("a[data-cat]");if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();st.cat=a.dataset.cat;apply();closeSheet(true);
    $("#catalogo").scrollIntoView({behavior:reduce?"auto":"smooth"});
  });
  // búsqueda del encabezado ↔ colección
  hq.addEventListener("input",()=>{st.q=hq.value;apply()});
  hs.addEventListener("submit",e=>{e.preventDefault();toggleSearch(false);apply();$("#catalogo").scrollIntoView({behavior:reduce?"auto":"smooth"})});
  apply();
  const nav=performance.getEntriesByType("navigation")[0];
  if((st.q||st.cat)&&!location.hash&&nav&&nav.type!=="back_forward")$("#catalogo").scrollIntoView();
}else{
  hs.addEventListener("submit",()=>{}); // en otras páginas envía /?q=... a la colección
}

/* ---------- slider del inicio ---------- */
const hero=$("#hero");
if(hero){
  const S=$$("#hero .slide"),segs=$$("#hero .seg"),D=6000;let c=0,timer,x0=null;
  hero.style.setProperty("--d",D+"ms");
  const play=()=>{clearTimeout(timer);if(S.length>1&&!reduce&&!hero.classList.contains("paused"))timer=setTimeout(()=>go(c+1),D)};
  function go(n){
    c=(n+S.length)%S.length;
    S.forEach((s,i)=>{s.classList.toggle("on",i===c);s.setAttribute("aria-hidden",String(i!==c));const v=s.querySelector("video");if(v)i===c?v.play().catch(()=>{}):v.pause()});
    segs.forEach((g,i)=>{g.classList.remove("on");g.classList.toggle("done",i<c||reduce&&i===c)});
    void hero.offsetWidth;if(!reduce)segs[c]?.classList.add("on");else segs[c]?.classList.add("done");
    play();
  }
  const pause=()=>{hero.classList.add("paused");clearTimeout(timer)};
  const resume=()=>{hero.classList.remove("paused");go(c)};
  segs.forEach((g,i)=>g.onclick=()=>go(i));
  $(".arr.prev")?.addEventListener("click",()=>go(c-1));$(".arr.next")?.addEventListener("click",()=>go(c+1));
  hero.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")pause()});hero.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse")resume()});
  hero.addEventListener("touchstart",e=>{x0=e.touches[0].clientX;pause()},{passive:true});
  hero.addEventListener("touchend",e=>{if(x0!==null){const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>45)go(c+(d<0?1:-1));x0=null}setTimeout(()=>{if(hero.classList.contains("paused"))resume()},2500)});
  go(0);
}

/* ---------- aparición suave (páginas de producto, blog y landing) ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in-view");io.unobserve(e.target)}}),{threshold:.12});
$$(".rv").forEach(x=>io.observe(x));

/* ---------- opiniones de clientes ---------- */
const revForm=$("#revForm");
if(revForm){
  revForm.addEventListener("submit",async e=>{
    e.preventDefault();
    const fd=new FormData(revForm),msg=revForm.querySelector(".rev-msg"),btn=revForm.querySelector("[type=submit]");
    if(fd.get("web"))return;
    const name=String(fd.get("name")||"").trim().split(/\s+/)[0].slice(0,30);
    const rating=+fd.get("rating"),comment=String(fd.get("comment")||"").trim().slice(0,500);
    if(!name||!(rating>=1&&rating<=5)||comment.length<3){msg.textContent="Completá tu nombre, las estrellas y un comentario.";return}
    const key="armain_rev_"+revForm.dataset.pid;
    if(Date.now()-(+localStorage.getItem(key)||0)<864e5){msg.textContent="Ya dejaste tu opinión de este perfume hoy. ¡Gracias!";return}
    btn.disabled=true;msg.textContent="Publicando…";
    try{
      const F=await import("./firebase.js");
      await F.addDoc(F.collection(F.db,"reviews"),{productId:revForm.dataset.pid,productName:revForm.dataset.pname,name,rating,comment,created:Date.now()});
      localStorage.setItem(key,String(Date.now()));
      const esc=s=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
      const st="★★★★★☆☆☆☆☆".slice(5-rating,10-rating);
      $("#revNone")?.remove();
      $("#revList").insertAdjacentHTML("afterbegin",`<article class="rev"><p class="rev-h"><b>${esc(name)}</b><span class="stars">${st}</span><time>recién</time></p><p>${esc(comment)}</p></article>`);
      revForm.reset();msg.textContent="¡Gracias! Tu opinión ya está publicada.";
      toast("Opinión publicada. ¡Gracias!");
    }catch(x){msg.textContent="No se pudo publicar. Reintentá en un momento."}
    btn.disabled=false;
  });
}

/* ---------- PWA ---------- */
let dp;addEventListener("beforeinstallprompt",e=>{e.preventDefault();dp=e});
$$("[data-install]").forEach(b=>b.onclick=async()=>{closeSheet(true);if(dp){dp.prompt();dp=null}else toast("En iPhone: tocá Compartir y luego «Agregar a inicio». En Android o PC: menú del navegador → «Instalar app».")});
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).catch(()=>{}));

/* Versión nueva del sitio: si hay una entrega nueva, la página se recarga sola (una sola vez). */
const CUR=document.querySelector('meta[name="app-version"]')?.content;
async function checkVersion(){
  if(!CUR||$("#drawer.open"))return;
  try{const v=(await (await fetch("/version.json",{cache:"no-store"})).json()).v;
    if(v&&v!==CUR&&sessionStorage.getItem("armain_v")!==v){sessionStorage.setItem("armain_v",v);location.reload()}}catch{}
}
checkVersion();
document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkVersion()});
addEventListener("pageshow",e=>{if(e.persisted)checkVersion()});
