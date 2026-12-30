// Carrito compartido por todas las páginas (inicio, producto, landing, blog)
import {db,doc,getDoc,money,esc} from "./firebase.js";
const $=s=>document.querySelector(s);
const ga=(e,d)=>{try{window.gtag&&gtag("event",e,d)}catch{}};
const gaItems=()=>cart.map(i=>({item_id:i.id,item_name:i.name,price:i.price,quantity:i.qty}));
let cart=[];try{cart=JSON.parse(localStorage.getItem("armain_cart")||"[]")}catch{}
export const toast=m=>{const t=$("#toast");if(!t)return;t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("on"),3200)};
const thumb=s=>s?`<img src="${esc(s)}" alt="">`:"";
function draw(){
  const n=cart.reduce((a,i)=>a+i.qty,0),tot=cart.reduce((a,i)=>a+i.qty*i.price,0);
  $("#count").textContent=n;$("#count").classList.toggle("show",n>0);$("#total").textContent=money(tot);
  $("#items").innerHTML=cart.length?cart.map(i=>`<div class="it"><div class="th">${thumb(i.img)}</div><div class="nf"><b>${esc(i.name)}</b><span>${money(i.price)}</span><div class="qty"><button data-m="${esc(i.id)}" aria-label="Menos">−</button><em>${i.qty}</em><button data-p="${esc(i.id)}" aria-label="Más">+</button></div></div><button class="rm" data-d="${esc(i.id)}" aria-label="Eliminar">Eliminar</button></div>`).join(""):`<p class="empty">Tu carrito está vacío.</p>`;
  $("#co").style.display=cart.length?"":"none";localStorage.setItem("armain_cart",JSON.stringify(cart));
}
const open=v=>{$("#drawer").classList.toggle("open",v);$("#veil").classList.toggle("on",v);document.body.style.overflow=v?"hidden":""};
$("#cartBtn").onclick=()=>{open(true);if(cart.length)ga("view_cart",{currency:"ARS",value:cart.reduce((a,i)=>a+i.qty*i.price,0),items:gaItems()})};$("#closeCart").onclick=$("#veil").onclick=()=>open(false);
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-add],[data-p],[data-m],[data-d]");if(!b)return;
  const id=b.dataset.add!==undefined?b.dataset.id:b.dataset.p||b.dataset.m||b.dataset.d,it=cart.find(i=>i.id===id);
  if(b.dataset.add!==undefined){it?it.qty++:cart.push({id,name:b.dataset.name,price:+b.dataset.price,img:b.dataset.img,qty:1});
    const c=$("#cartBtn");c.classList.remove("bump");void c.offsetWidth;c.classList.add("bump");toast(`${b.dataset.name} se agregó al carrito`);ga("add_to_cart",{currency:"ARS",value:+b.dataset.price,items:[{item_id:id,item_name:b.dataset.name,price:+b.dataset.price,quantity:1}]})}
  else if(b.dataset.p)it.qty++;
  else if(b.dataset.m){it.qty--;if(it.qty<1)cart=cart.filter(i=>i.id!==id)}
  else cart=cart.filter(i=>i.id!==id);
  draw();
});
$("#co").onsubmit=async e=>{
  e.preventDefault();if(!cart.length)return;const form=e.target,btn=form.querySelector("button");btn.disabled=true;
  let wa="";try{const c=await getDoc(doc(db,"settings","main"));wa=c.exists()?c.data().whatsapp||"":""}catch{}
  btn.disabled=false;if(!wa)return toast("La tienda aún no tiene un WhatsApp configurado.");
  const f=new FormData(form),tot=cart.reduce((a,i)=>a+i.qty*i.price,0);
  const msg=`Hola Armain Perfumería, quiero hacer este pedido:\n\n${cart.map(i=>`• ${i.qty} x ${i.name} — ${money(i.qty*i.price)}`).join("\n")}\n\n*Total: ${money(tot)}*\n\n*Nombre:* ${f.get("nombre")}\n*Dirección:* ${f.get("direccion")}\n*WhatsApp:* ${f.get("whatsapp")}`;
  ga("begin_checkout",{currency:"ARS",value:tot,items:gaItems()});window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`,"_blank");
  cart=[];draw();form.reset();open(false);toast("¡Gracias! Te esperamos en WhatsApp.");
};
document.addEventListener("click",e=>{const a=e.target.closest('a[href*="wa.me"]');if(a)ga("whatsapp_click",{link_url:a.href.split("?")[0]})});
draw();
