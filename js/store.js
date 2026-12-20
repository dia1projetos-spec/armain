import {db,collection,doc,getDocs,getDoc,query,orderBy,opt,esc,money} from "./firebase.js";
const $=s=>document.querySelector(s);
let products=[],wa="",cart=[];
try{cart=JSON.parse(localStorage.getItem("armain_cart")||"[]")}catch{}

const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("on"),3200)};
const tag=(m,w,x="")=>!m?"":m.type==="video"?`<video src="${opt(m)}" muted loop playsinline preload="metadata" ${x}></video>`:`<img src="${opt(m,w)}" alt="" loading="lazy">`;

/* ---------- Slider ---------- */
function slides(list){
  const h=$("#hero");
  if(!list.length)list=[{title:"El arte de la perfumería",subtitle:"Fragancias que cuentan tu historia"}];
  h.innerHTML=list.map((s,i)=>`<div class="slide${i?"":" on"}">${tag(s.media,1600,"autoplay")}<div class="cap"><svg class="swash" viewBox="0 0 300 40"><path d="M4 8c60 36 232 36 292 0"/></svg><h1>${esc(s.title)}</h1>${s.subtitle?`<p>${esc(s.subtitle)}</p>`:""}<a class="btn" href="#catalogo">Ver colección</a></div></div>`).join("")+
   (list.length>1?`<div class="dots">${list.map((_,i)=>`<button aria-label="Slide ${i+1}"${i?"":' class="on"'}></button>`).join("")}</div>`:"")+
   Array.from({length:16},()=>`<i class="spark" style="left:${Math.random()*100}%;animation-delay:${Math.random()*9}s;animation-duration:${8+Math.random()*8}s"></i>`).join("");
  const S=[...h.querySelectorAll(".slide")],D=[...h.querySelectorAll(".dots button")];let c=0,t;
  const go=n=>{c=(n+S.length)%S.length;S.forEach((s,i)=>{s.classList.toggle("on",i===c);const v=s.querySelector("video");if(v)i===c?v.play().catch(()=>{}):v.pause()});D.forEach((d,i)=>d.classList.toggle("on",i===c));clearTimeout(t);if(S.length>1)t=setTimeout(()=>go(c+1),6500)};
  D.forEach((d,i)=>d.onclick=()=>go(i));
  let x0=null;h.ontouchstart=e=>x0=e.touches[0].clientX;h.ontouchend=e=>{if(x0===null)return;const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)go(c+(d<0?1:-1));x0=null};
  go(0);
}

/* ---------- Productos ---------- */
function grid(){
  const q=$("#q").value.trim().toLowerCase(),L=products.filter(p=>(p.name+" "+(p.brand||"")).toLowerCase().includes(q));
  $("#grid").innerHTML=L.length?L.map(p=>`<article class="card"><div class="ph">${tag(p.media,600)}</div><div class="in"><small>${esc(p.brand)}</small><h3>${esc(p.name)}</h3>${p.desc?`<p>${esc(p.desc)}</p>`:""}<div class="pr"><b>${money(p.price)}</b><button class="btn sm" data-add="${p.id}">Agregar</button></div></div></article>`).join(""):`<p class="empty">${products.length?"No encontramos esa fragancia.":"Muy pronto vas a ver acá nuestra colección."}</p>`;
  document.querySelectorAll(".card").forEach(c=>{const v=c.querySelector("video");if(v){c.onmouseenter=()=>v.play().catch(()=>{});c.onmouseleave=()=>v.pause();c.ontouchstart=()=>v.play().catch(()=>{})}
    c.onpointermove=e=>{if(e.pointerType!=="mouse")return;const r=c.getBoundingClientRect();c.style.setProperty("--mx",(e.clientX-r.left)/r.width*100+"%");c.style.setProperty("--my",(e.clientY-r.top)/r.height*100+"%")}});
  reveal();
}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in-view");io.unobserve(e.target)}}),{threshold:.12});
const reveal=()=>document.querySelectorAll(".card:not(.in-view)").forEach(c=>io.observe(c));

/* ---------- Carrito ---------- */
const save=()=>localStorage.setItem("armain_cart",JSON.stringify(cart));
function drawCart(){
  const n=cart.reduce((a,i)=>a+i.qty,0),tot=cart.reduce((a,i)=>a+i.qty*i.price,0);
  $("#count").textContent=n;$("#count").classList.toggle("show",n>0);$("#total").textContent=money(tot);
  $("#items").innerHTML=cart.length?cart.map(i=>`<div class="it"><div class="th">${tag(i.media,160)}</div><div class="nf"><b>${esc(i.name)}</b><span>${money(i.price)}</span>
   <div class="qty"><button data-m="${i.id}" aria-label="Menos">−</button><em>${i.qty}</em><button data-p="${i.id}" aria-label="Más">+</button></div></div><button class="rm" data-d="${i.id}" aria-label="Eliminar">Eliminar</button></div>`).join(""):`<p class="empty">Tu carrito está vacío.</p>`;
  $("#co").style.display=cart.length?"":"none";save();
}
const open=v=>{$("#drawer").classList.toggle("open",v);$("#veil").classList.toggle("on",v);document.body.style.overflow=v?"hidden":""};
$("#cartBtn").onclick=()=>open(true);$("#closeCart").onclick=$("#veil").onclick=()=>open(false);
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-add],[data-p],[data-m],[data-d]");if(!b)return;
  const id=b.dataset.add||b.dataset.p||b.dataset.m||b.dataset.d,it=cart.find(i=>i.id===id);
  if(b.dataset.add){const p=products.find(x=>x.id===id);if(!p)return;it?it.qty++:cart.push({id,name:p.name,price:+p.price,media:p.media,qty:1});
    const c=$("#cartBtn");c.classList.remove("bump");void c.offsetWidth;c.classList.add("bump");toast(`${p.name} se agregó al carrito`)}
  else if(b.dataset.p)it.qty++;
  else if(b.dataset.m){it.qty--;if(it.qty<1)cart=cart.filter(i=>i.id!==id)}
  else cart=cart.filter(i=>i.id!==id);
  drawCart();
});
$("#co").onsubmit=e=>{
  e.preventDefault();if(!cart.length)return;
  if(!wa)return toast("La tienda aún no tiene un WhatsApp configurado.");
  const f=new FormData(e.target),tot=cart.reduce((a,i)=>a+i.qty*i.price,0);
  const msg=`Hola Armain Perfumería, quiero hacer este pedido:\n\n${cart.map(i=>`• ${i.qty} x ${i.name} — ${money(i.qty*i.price)}`).join("\n")}\n\n*Total: ${money(tot)}*\n\n*Nombre:* ${f.get("nombre")}\n*Dirección:* ${f.get("direccion")}\n*WhatsApp:* ${f.get("whatsapp")}`;
  window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`,"_blank");
  cart=[];drawCart();e.target.reset();open(false);toast("¡Gracias! Te esperamos en WhatsApp.");
};

/* ---------- PWA ---------- */
let dp;addEventListener("beforeinstallprompt",e=>{e.preventDefault();dp=e});
$("#install").onclick=async()=>{if(dp){dp.prompt();dp=null}else toast("En iPhone: tocá Compartir y luego «Agregar a inicio». En Android o PC: menú del navegador → «Instalar app».")};
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));

/* ---------- Inicio ---------- */
addEventListener("scroll",()=>$("#top").classList.toggle("solid",scrollY>40),{passive:true});
$("#q").oninput=grid;$("#yr").textContent=new Date().getFullYear();drawCart();
(async()=>{
  try{
    const [s,p,c]=await Promise.all([getDocs(query(collection(db,"slides"),orderBy("created","asc"))),getDocs(query(collection(db,"products"),orderBy("created","desc"))),getDoc(doc(db,"settings","main"))]);
    products=p.docs.map(d=>({id:d.id,...d.data()}));wa=(c.exists()&&c.data().whatsapp)||"";
    slides(s.docs.map(d=>d.data()).filter(x=>x.active!==false));
  }catch(e){console.error(e);slides([]);toast("No pudimos cargar el catálogo. Reintentá en unos minutos.")}
  grid();
  setTimeout(()=>$("#splash").classList.add("off"),400);
})();
