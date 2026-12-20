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
if(hero){
  const S=$$("#hero .slide");let c=0,t;
  if(S.length>1){hero.insertAdjacentHTML("beforeend",`<div class="dots">${S.map((_,i)=>`<button aria-label="Slide ${i+1}"${i?"":' class="on"'}></button>`).join("")}</div>`)}
  hero.insertAdjacentHTML("beforeend",Array.from({length:16},()=>`<i class="spark" style="left:${Math.random()*100}%;animation-delay:${Math.random()*9}s;animation-duration:${8+Math.random()*8}s"></i>`).join(""));
  const D=$$("#hero .dots button");
  const go=n=>{c=(n+S.length)%S.length;S.forEach((s,i)=>{s.classList.toggle("on",i===c);const v=s.querySelector("video");if(v)i===c?v.play().catch(()=>{}):v.pause()});D.forEach((d,i)=>d.classList.toggle("on",i===c));clearTimeout(t);if(S.length>1)t=setTimeout(()=>go(c+1),6500)};
  D.forEach((d,i)=>d.onclick=()=>go(i));
  let x0=null;hero.ontouchstart=e=>x0=e.touches[0].clientX;hero.ontouchend=e=>{if(x0===null)return;const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)go(c+(d<0?1:-1));x0=null};
  go(0);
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
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
