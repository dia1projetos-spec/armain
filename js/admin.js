import * as F from "./firebase.js";
const {db,auth,esc,money,opt}=F,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let P=[],C=[],S=[],B=[],WA="",editP=null,editC=null,editB=null;

const toast=(m,bad)=>{const t=$("#toast");t.textContent=m;t.className="on"+(bad?" bad":"");clearTimeout(toast.t);toast.t=setTimeout(()=>t.className="",3800)};
const errMsg=e=>e.code==="permission-denied"||/permission/i.test(e.message)?"Sin permiso: tu email debe coincidir con el de las reglas de Firestore.":e.message||"Ocurrió un error";
const thumb=m=>!m?"":m.type==="video"?`<video src="${opt(m)}" muted playsinline preload="metadata"></video>`:`<img src="${opt(m,320)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${m.url}'">`;
const read=async c=>(await F.getDocs(F.query(F.collection(db,c),F.orderBy("created","desc")))).docs.map(d=>({id:d.id,...d.data()}));
const slug=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)||"item";
const uniq=(s,list,id)=>{let x=s,i=2;while(list.some(o=>o.slug===x&&o.id!==id))x=s+"-"+i++;return x};
const checks=(box,items,sel=[],empty="Todavía no hay opciones.")=>{box.innerHTML=items.length?items.map(i=>`<label class="ck"><input type="checkbox" value="${esc(i.id)}" ${sel.includes(i.id)?"checked":""}>${esc(i.name||i.title)}</label>`).join(""):`<span class="ck none">${empty}</span>`};
const picked=box=>$$(`#${box.id} input:checked`).map(i=>i.value);

/* ---------- modales ---------- */
const openM=id=>{$(id).hidden=false;document.body.style.overflow="hidden";setTimeout(()=>$(id).querySelector("input:not([type=file]):not([type=checkbox])")?.focus(),50)};
const closeM=()=>{$$(".mod").forEach(m=>m.hidden=true);document.body.style.overflow=""};
$$(".mod").forEach(m=>m.addEventListener("mousedown",e=>{if(e.target===m)closeM()}));
$$("[data-close]").forEach(b=>b.onclick=closeM);
addEventListener("keydown",e=>{if(e.key==="Escape")closeM()});
const ask=(t,p)=>new Promise(ok=>{$("#cmT").textContent=t;$("#cmP").textContent=p;openM("#cm");
  const end=v=>{closeM();ok(v)};$("#cmYes").onclick=()=>end(true);$("#cmNo").onclick=()=>end(false)});
async function del(col,id,t,after,extra){
  if(!await ask(t,"Esta acción no se puede deshacer."))return;
  try{if(extra)await extra();await F.deleteDoc(F.doc(db,col,id));toast("Eliminado correctamente");after()}catch(e){toast(errMsg(e),1)}}

/* ---------- carga de archivos ---------- */
function dropzone(z){
  const inp=z.querySelector("input"),pv=z.querySelector(".pv");
  z.show=f=>{pv.innerHTML="";if(!f)return;const u=URL.createObjectURL(f);pv.innerHTML=f.type.startsWith("video")?`<video src="${u}" muted controls></video>`:`<img src="${u}" alt="">`};
  inp.onchange=()=>z.show(inp.files[0]);
  ["dragenter","dragover"].forEach(v=>z.addEventListener(v,()=>z.classList.add("over")));
  ["dragleave","drop"].forEach(v=>z.addEventListener(v,()=>z.classList.remove("over")));
}
$$(".dz").forEach(dropzone);
const progress=(form,p)=>{const b=form.querySelector(".bar-p");if(!b)return;b.hidden=p===null;b.firstElementChild.style.width=(p||0)+"%"};
async function save(e,col,id,data,fileInput,required,okMsg,extraBtn){
  const b=e.submitter||e.target.querySelector("[type=submit]"),t=b.textContent;b.disabled=true;
  try{const f=fileInput?.files[0];
    if(f)data.media=await F.upload(f,p=>{progress(e.target,p);b.textContent=`Subiendo ${p}%`});else if(required&&!id)throw new Error("Elegí una imagen o un video.");
    data.updated=Date.now();
    id?await F.updateDoc(F.doc(db,col,id),data):await F.addDoc(F.collection(db,col),{...data,created:Date.now()});
    closeM();toast(okMsg);await refresh();return true}
  catch(x){toast(errMsg(x),1)}finally{b.disabled=false;b.textContent=t;progress(e.target,null)}}

/* ---------- acceso ---------- */
F.onAuthStateChanged(auth,u=>{$("#boot").hidden=true;$("#login").hidden=!!u;$("#panel").hidden=!u;if(u){$("#who").textContent=u.email;refresh()}});
$("#eye").onclick=()=>{const p=$("#pw"),v=p.type==="password";p.type=v?"text":"password";$("#eye").textContent=v?"Ocultar":"Ver"};
$("#loginForm").onsubmit=async e=>{e.preventDefault();const b=$("#lbtn"),er=$("#lerr");er.hidden=true;b.disabled=true;b.textContent="Ingresando…";
  try{await F.signInWithEmailAndPassword(auth,$("#em").value.trim(),$("#pw").value)}
  catch(x){er.textContent=x.code==="auth/too-many-requests"?"Demasiados intentos. Esperá unos minutos e intentá de nuevo.":x.code==="auth/network-request-failed"?"Sin conexión a internet.":"Email o contraseña incorrectos.";er.hidden=false}
  b.disabled=false;b.textContent="Ingresar"};
$$("[data-out]").forEach(b=>b.onclick=()=>F.signOut(auth));

/* ---------- navegación ---------- */
const T={home:"Resumen",products:"Productos",cats:"Categorías",slides:"Slides del inicio",blog:"Blog",config:"WhatsApp de pedidos"};
function go(v){$$(".nav button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));$$(".view").forEach(x=>x.classList.toggle("on",x.id==="v-"+v));$("#vt").textContent=T[v];scrollTo(0,0)}
$$(".nav button").forEach(b=>b.onclick=()=>go(b.dataset.v));

async function refresh(){
  try{[P,C,S,B]=await Promise.all(["products","categories","slides","posts"].map(read));
    const c=await F.getDoc(F.doc(db,"settings","main"));WA=c.exists()?c.data().whatsapp||"":"";}
  catch(e){toast(errMsg(e),1)}
  drawP();drawC();drawS();drawB();drawHome();$("#wn").value=WA;$("#wtest").hidden=!WA;if(WA)$("#wtest").href="https://wa.me/"+WA;
}
function drawHome(){
  const vs=S.filter(s=>s.active!==false).length;
  $("#sP").textContent=P.length;$("#sC").textContent=C.length;$("#sB").textContent=B.length;$("#sW").textContent=WA?"Configurado":"Falta";
  const it=[[WA,"Configurar el WhatsApp que recibe los pedidos","config"],[C.length,"Crear tus categorías","cats"],[P.length,"Cargar tu primer producto","products"],[vs,"Agregar un slide para el inicio","slides"],[B.length,"Escribir tu primer artículo del blog","blog"]];
  $("#todo").innerHTML=it.map(([ok,t,v])=>`<li class="${ok?"done":""}"><i class="dot">${ok?"✓":""}</i><span>${t}</span>${ok?"":`<button class="btn sm ghost" data-go="${v}">Ir</button>`}</li>`).join("");
}
$("#todo").onclick=e=>{const b=e.target.closest("[data-go]");if(b)go(b.dataset.go)};

/* ---------- productos ---------- */
const LP=[["lpTitle","l_title"],["lpSub","l_sub"],["lpBenefits","l_ben"],["lpTop","l_top"],["lpHeart","l_heart"],["lpBase","l_base"],["lpStory","l_story"],["lpCta","l_cta"],["lpFaq","l_faq"]];
function drawP(){
  const q=$("#psearch").value.trim().toLowerCase(),L=P.filter(p=>(p.name+" "+(p.brand||"")).toLowerCase().includes(q));
  $("#plist").innerHTML=L.length?L.map(p=>`<div class="row"><div class="th">${thumb(p.media)}</div><div><b>${esc(p.name)}${p.sold?'<span class="badge sold">Vendido</span>':""}${p.lpOn?'<span class="badge lp">Landing</span>':""}</b><small>${esc(p.brand)||"Sin marca"} · ${(p.cats||[]).map(id=>C.find(c=>c.id===id)?.name).filter(Boolean).map(esc).join(", ")||"Sin categoría"}</small></div><div class="pr">${money(p.price)}</div>
   <div class="ac"><a class="btn sm ghost" href="/${p.lpOn?"lp":"perfume"}/${p.slug||p.id}" target="_blank">Ver</a><button class="btn sm ghost" data-s="${p.id}">${p.sold?"Disponible":"Vendido"}</button><button class="btn sm ghost" data-e="${p.id}">Editar</button><button class="btn sm danger" data-x="${p.id}">Eliminar</button></div></div>`).join(""):`<div class="empty">${P.length?"Ningún producto coincide con la búsqueda.":"Todavía no cargaste productos. Tocá «Nuevo producto» para empezar."}</div>`}
$("#psearch").oninput=drawP;
function formP(p){editP=p?.id||null;$("#pf").reset();$("#pz").show(null);progress($("#pf"),null);$("#pt").textContent=p?"Editar producto":"Nuevo producto";$(".lpbox").open=false;
  checks($("#pcats"),C,p?.cats||[],"Primero creá categorías en la pestaña «Categorías».");
  if(p){$("#pn").value=p.name;$("#pb").value=p.brand||"";$("#pp").value=p.price;$("#pd").value=p.desc||"";$("#psold").checked=!!p.sold;$("#pz .pv").innerHTML=thumb(p.media);$("#l_on").checked=!!p.lpOn;LP.forEach(([k,i])=>$("#"+i).value=p[k]||"")}openM("#pm")}
$("#newP").onclick=()=>formP();
$("#l_gen").onclick=()=>{const n=$("#pn").value.trim(),b=$("#pb").value.trim(),d=$("#pd").value.trim();if(!n)return toast("Primero escribí el nombre del perfume.",1);
  $("#l_title").value=`${n}: la fragancia que habla por vos`;$("#l_sub").value=`${b?b+" · ":""}Un perfume pensado para dejar huella desde el primer instante.`;
  $("#l_ben").value="Aroma sofisticado y memorable\nIdeal para regalar o para darte un gusto\nPresentación elegante\nAtención personalizada por WhatsApp";
  $("#l_story").value=d||`${n} es una fragancia para quienes buscan destacar con elegancia, con una personalidad que se nota desde el primer instante.`;
  $("#l_cta").value="Quiero mi perfume";
  $("#l_faq").value="¿Cómo hago mi pedido? | Agregás el perfume al carrito, completás tus datos y finalizás por WhatsApp. Te respondemos para coordinar el pago y la entrega.\n¿Puedo consultar antes de comprar? | Sí, escribinos por WhatsApp y te ayudamos a elegir la fragancia ideal.";
  $("#l_on").checked=true;toast("Texto generado. Revisalo y completá las notas olfativas.")};
$("#plist").onclick=async e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.e)formP(P.find(x=>x.id===b.dataset.e));
  if(b.dataset.x)del("products",b.dataset.x,"¿Eliminar este producto?",refresh);
  if(b.dataset.s){const p=P.find(x=>x.id===b.dataset.s);try{await F.updateDoc(F.doc(db,"products",p.id),{sold:!p.sold,updated:Date.now()});toast(p.sold?"Marcado como disponible":"Marcado como vendido");refresh()}catch(x){toast(errMsg(x),1)}}};
$("#pf").onsubmit=e=>{e.preventDefault();const p=P.find(x=>x.id===editP),n=$("#pn").value.trim();
  const d={name:n,brand:$("#pb").value.trim(),price:+$("#pp").value,desc:$("#pd").value.trim(),cats:picked($("#pcats")),sold:$("#psold").checked,lpOn:$("#l_on").checked,slug:p?.slug||uniq(slug(n),P,editP)};
  LP.forEach(([k,i])=>d[k]=$("#"+i).value.trim());
  save(e,"products",editP,d,$("#pfile"),true,"Producto guardado")};

/* ---------- categorías ---------- */
function drawC(){
  $("#clist").innerHTML=C.length?C.map(c=>{const n=P.filter(p=>(p.cats||[]).includes(c.id)).length;return `<div class="row cat"><div><b>${esc(c.name)}</b><small>${n} ${n===1?"producto":"productos"} · /categoria/${esc(c.slug)}</small></div><div class="ac"><a class="btn sm ghost" href="/categoria/${c.slug}" target="_blank">Ver</a><button class="btn sm ghost" data-e="${c.id}">Editar</button><button class="btn sm danger" data-x="${c.id}">Eliminar</button></div></div>`}).join(""):`<div class="empty">Todavía no hay categorías. Creá la primera, por ejemplo «Mujer», «Hombre» o «Árabes».</div>`}
function formC(c){editC=c?.id||null;$("#caf").reset();$("#cat").textContent=c?"Editar categoría":"Nueva categoría";if(c){$("#cn").value=c.name;$("#cd").value=c.desc||""}openM("#cam")}
$("#newC").onclick=()=>formC();
$("#clist").onclick=e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.e)formC(C.find(x=>x.id===b.dataset.e));
  if(b.dataset.x){const id=b.dataset.x;del("categories",id,"¿Eliminar esta categoría?",refresh,()=>Promise.all(P.filter(p=>(p.cats||[]).includes(id)).map(p=>F.updateDoc(F.doc(db,"products",p.id),{cats:F.arrayRemove(id)}))))}};
$("#caf").onsubmit=e=>{e.preventDefault();const n=$("#cn").value.trim(),c=C.find(x=>x.id===editC);
  save(e,"categories",editC,{name:n,desc:$("#cd").value.trim(),slug:c?.slug||uniq(slug(n),C,editC)},null,false,"Categoría guardada")};

/* ---------- slides ---------- */
function drawS(){
  $("#slist").innerHTML=S.length?S.map(s=>`<div class="tile${s.active===false?" off":""}"><div class="im">${thumb(s.media)}</div><div class="tb"><div><b>${esc(s.title)}</b><small>${esc(s.subtitle)||"Sin subtítulo"}</small></div><div class="ft"><label class="sw"><input type="checkbox" data-t="${s.id}" ${s.active===false?"":"checked"}><i></i>Visible</label><button class="btn sm danger" data-x="${s.id}">Eliminar</button></div></div></div>`).join(""):`<div class="empty" style="grid-column:1/-1">No hay slides. En la tienda se muestra un mensaje de bienvenida.</div>`}
$("#newS").onclick=()=>{$("#sf").reset();$("#sz").show(null);progress($("#sf"),null);openM("#sm")};
$("#slist").onclick=e=>{const b=e.target.closest("button[data-x]");if(b)del("slides",b.dataset.x,"¿Eliminar este slide?",refresh)};
$("#slist").onchange=async e=>{const i=e.target.closest("input[data-t]");if(!i)return;
  try{await F.updateDoc(F.doc(db,"slides",i.dataset.t),{active:i.checked});toast(i.checked?"Slide visible":"Slide oculto");await refresh()}catch(x){toast(errMsg(x),1);refresh()}};
$("#sf").onsubmit=e=>{e.preventDefault();if(!$("#sfile").files[0])return toast("Elegí una imagen o un video para el slide.",1);
  save(e,"slides",null,{title:$("#st").value.trim(),subtitle:$("#ss").value.trim(),active:true},$("#sfile"),true,"Slide agregado")};

/* ---------- blog ---------- */
function drawB(){
  $("#blist").innerHTML=B.length?B.map(b=>`<div class="row"><div class="th">${thumb(b.cover)}</div><div><b>${esc(b.title)}<span class="badge ${b.published===false?"dr":"ok"}">${b.published===false?"Borrador":"Publicado"}</span></b><small>${new Date(b.created).toLocaleDateString("es-AR")} · /blog/${esc(b.slug)}</small></div><span></span><div class="ac"><a class="btn sm ghost" href="/blog/${b.slug||b.id}" target="_blank">Ver</a><button class="btn sm ghost" data-e="${b.id}">Editar</button><button class="btn sm danger" data-x="${b.id}">Eliminar</button></div></div>`).join(""):`<div class="empty">Todavía no escribiste artículos. Los artículos ayudan a que Google encuentre tus perfumes.</div>`}
const cnt=()=>$("#bcount").textContent=`${$("#bex").value.length}/155`;$("#bex").oninput=cnt;
function formB(b){editB=b?.id||null;$("#bf").reset();$("#bz").show(null);progress($("#bf"),null);$("#bt").textContent=b?"Editar artículo":"Nuevo artículo";
  checks($("#bprods"),P,b?.products||[],"Primero cargá productos.");$("#bpub").checked=b?b.published!==false:true;
  if(b){$("#bti").value=b.title;$("#bex").value=b.excerpt||"";$("#bco").value=b.content||"";$("#bz .pv").innerHTML=thumb(b.cover)}cnt();openM("#bm")}
$("#newB").onclick=()=>formB();
$("#blist").onclick=e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.e)formB(B.find(x=>x.id===b.dataset.e));
  if(b.dataset.x)del("posts",b.dataset.x,"¿Eliminar este artículo?",refresh)};
$("#bf").onsubmit=async e=>{e.preventDefault();const t=$("#bti").value.trim(),b=B.find(x=>x.id===editB);
  const d={title:t,excerpt:$("#bex").value.trim(),content:$("#bco").value.trim(),products:picked($("#bprods")),published:$("#bpub").checked,slug:b?.slug||uniq(slug(t),B,editB)};
  const f=$("#bfile").files[0],btn=e.submitter,old=btn.textContent;
  if(f){btn.disabled=true;try{d.cover=await F.upload(f,p=>{progress(e.target,p);btn.textContent=`Subiendo ${p}%`})}catch(x){btn.disabled=false;btn.textContent=old;progress(e.target,null);return toast(errMsg(x),1)}btn.disabled=false;btn.textContent=old}
  save(e,"posts",editB,d,null,false,"Artículo guardado")};

/* ---------- whatsapp ---------- */
$("#cf").onsubmit=async e=>{e.preventDefault();const n=$("#wn").value.replace(/\D/g,"");
  if(n.length<10)return toast("El número es muy corto: incluí el código de país.",1);
  try{await F.setDoc(F.doc(db,"settings","main"),{whatsapp:n},{merge:true});toast("Número guardado");await refresh()}catch(x){toast(errMsg(x),1)}};

/* si hay una versión nueva del sitio, el panel se recarga solo (si no hay un formulario abierto) */
const ver=async()=>{try{return (await (await fetch("/version.json",{cache:"no-store"})).json()).v}catch{}};
let V0=null;ver().then(v=>V0=v);
document.addEventListener("visibilitychange",async()=>{if(document.hidden)return;const v=await ver();if(V0&&v&&v!==V0&&$$(".mod").every(m=>m.hidden))location.reload()});
