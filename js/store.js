// Mejoras de interfaz sobre el HTML que ya llega renderizado desde el servidor
import {toast} from "./cart.js";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

/* encabezado */
const top=$("#top"),hero=$("#hero");
if(hero)addEventListener("scroll",()=>top.classList.toggle("solid",scrollY>40),{passive:true});
setTimeout(()=>$("#splash")?.classList.add("off"),350);

/* aparición al hacer scroll */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in-view");io.unobserve(e.target)}}),{threshold:.12});
$$(".card,.rv").forEach(x=>io.observe(x));
$$(".card").forEach(c=>{const v=c.querySelector("video");if(v){c.onmouseenter=()=>v.play().catch(()=>{});c.onmouseleave=()=>v.pause();c.ontouchstart=()=>v.play().catch(()=>{})}
  c.onpointermove=e=>{if(e.pointerType!=="mouse")return;const r=c.getBoundingClientRect();c.style.setProperty("--mx",(e.clientX-r.left)/r.width*100+"%");c.style.setProperty("--my",(e.clientY-r.top)/r.height*100+"%")}});

/* slider */
let sliderT;
function initSlider(){
  $$("#hero .dots,#hero .spark").forEach(x=>x.remove());clearTimeout(sliderT);
  const S=$$("#hero .slide");let c=0;
  if(S.length>1){hero.insertAdjacentHTML("beforeend",`<div class="dots">${S.map((_,i)=>`<button aria-label="Slide ${i+1}"${i?"":' class="on"'}></button>`).join("")}</div>`)}
  hero.insertAdjacentHTML("beforeend",Array.from({length:16},()=>`<i class="spark" style="left:${Math.random()*100}%;animation-delay:${Math.random()*9}s;animation-duration:${8+Math.random()*8}s"></i>`).join(""));
  const D=$$("#hero .dots button");
  const go=n=>{c=(n+S.length)%S.length;S.forEach((s,i)=>{s.classList.toggle("on",i===c);const v=s.querySelector("video");if(v)i===c?v.play().catch(()=>{}):v.pause()});D.forEach((d,i)=>d.classList.toggle("on",i===c));clearTimeout(sliderT);if(S.length>1)sliderT=setTimeout(()=>go(c+1),6500)};
  D.forEach((d,i)=>d.onclick=()=>go(i));
  let x0=null;hero.ontouchstart=e=>x0=e.touches[0].clientX;hero.ontouchend=e=>{if(x0===null)return;const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)go(c+(d<0?1:-1));x0=null};
  go(0);
}
// Reconstruye los slides desde el navegador (igual que la primera versión)
async function rebuild(){
  try{const F=await import("./firebase.js");
    const L=(await F.getDocs(F.query(F.collection(F.db,"slides"),F.orderBy("created","asc")))).docs.map(d=>d.data()).filter(s=>s.active!==false);
    if(L.length){$$("#hero .slide").forEach(s=>s.remove());
      hero.insertAdjacentHTML("afterbegin",L.map((s,i)=>`<div class="slide${i?"":" on"}"${s.media?` style="--bg:url('${F.opt(s.media,600)}')"`:""}>${s.media?(s.media.type==="video"?`<video src="${F.opt(s.media)}" muted loop playsinline ${i?"":"autoplay"}></video>`:`<img src="${F.opt(s.media,1600)}" alt="" loading="lazy">`):""}<div class="cap"><svg class="swash" viewBox="0 0 300 40" aria-hidden="true"><path d="M4 8c60 36 232 36 292 0"/></svg><h2>${F.esc(s.title)}</h2>${s.subtitle?`<p>${F.esc(s.subtitle)}</p>`:""}<a class="btn" href="#catalogo">Ver colección</a></div></div>`).join(""))}
  }catch(e){console.warn(e)}
  initSlider();
}
if(hero){
  if(hero.hasAttribute("data-fallback")||!hero.querySelector(".slide"))rebuild();
  else{initSlider();
    // red de seguridad: si la imagen del primer slide no cargó, se reconstruye
    addEventListener("load",()=>setTimeout(()=>{const im=$("#hero .slide img");if(im&&!(im.complete&&im.naturalWidth>0))rebuild()},2500));}
}

/* filtro por categoría y búsqueda (inicio) */
const q=$("#q");
if(q){
  let cat="";const apply=()=>{const s=q.value.trim().toLowerCase();let n=0;
    $$("#grid .card").forEach(c=>{const ok=(!cat||c.dataset.cats.split(" ").includes(cat))&&(!s||c.dataset.name.includes(s));c.hidden=!ok;if(ok)n++});
    const none=$("#none");if(none)none.hidden=n>0};
  q.oninput=apply;
  $$(".chip").forEach(b=>b.onclick=()=>{$$(".chip").forEach(x=>x.classList.toggle("on",x===b));cat=b.dataset.cat;apply()});
}

/* PWA */
let dp;addEventListener("beforeinstallprompt",e=>{e.preventDefault();dp=e});
$("#install").onclick=async()=>{if(dp){dp.prompt();dp=null}else toast("En iPhone: tocá Compartir y luego «Agregar a inicio». En Android o PC: menú del navegador → «Instalar app».")};
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).catch(()=>{}));

/* Versión nueva del sitio: si hay una entrega nueva, la página se recarga sola (una sola vez).
   Solo compara versiones; si no hay cambios, no recarga nada. */
const CUR=document.querySelector('meta[name="app-version"]')?.content;
async function checkVersion(){
  if(!CUR||$("#drawer.open"))return;
  try{const v=(await (await fetch("/version.json",{cache:"no-store"})).json()).v;
    if(v&&v!==CUR&&sessionStorage.getItem("armain_v")!==v){sessionStorage.setItem("armain_v",v);location.reload()}}catch{}
}
checkVersion();
document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkVersion()});
addEventListener("pageshow",e=>{if(e.persisted)checkVersion()});
