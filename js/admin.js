import * as F from "./firebase.js";
const {db,auth,esc,money,opt}=F,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let P=[],C=[],S=[],B=[],I=[],H=[],RV=[],WA="",editP=null,editC=null,editB=null,editI=null,editH=null;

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
    let rid=id;
    if(id)await F.updateDoc(F.doc(db,col,id),data);
    else rid=(await F.addDoc(F.collection(db,col),{...data,created:Date.now()})).id;
    closeM();toast(okMsg);await refresh();return rid}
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
const T={home:"Resumen",products:"Productos",cats:"Categorías",slides:"Slides del inicio",blog:"Blog",historias:"Historias de perfumes",reviews:"Comentarios de clientes",socias:"Socias · compras y ganancia",config:"WhatsApp de pedidos"};
function go(v){$$(".nav button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));$$(".view").forEach(x=>x.classList.toggle("on",x.id==="v-"+v));$("#vt").textContent=T[v];scrollTo(0,0)}
$$(".nav button").forEach(b=>b.onclick=()=>go(b.dataset.v));

async function refresh(){
  try{[P,C,S,B,I]=await Promise.all(["products","categories","slides","posts","inventory"].map(read));
    const c=await F.getDoc(F.doc(db,"settings","main"));WA=c.exists()?c.data().whatsapp||"":"";}
  catch(e){toast(errMsg(e),1)}
  try{H=await read("stories")}catch{H=[]} try{RV=await read("reviews")}catch{RV=[]}
  drawP();drawC();drawS();drawB();drawH();drawRV();drawI();drawHome();$("#wn").value=WA;$("#wtest").hidden=!WA;if(WA)$("#wtest").href="https://wa.me/"+WA;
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
  $("#plist").innerHTML=L.length?L.map(p=>`<div class="row"><div class="th">${thumb(p.media)}</div><div><b>${esc(p.name)}${p.sold?'<span class="badge sold">Vendido</span>':""}${p.lpOn?'<span class="badge lp">Landing</span>':""}</b><small>${esc(p.brand)||"Sin marca"}${p.sold&&p.soldOwner?" · venta de "+esc(OWN[p.soldOwner]||p.soldOwner):""} · ${(p.cats||[]).map(id=>C.find(c=>c.id===id)?.name).filter(Boolean).map(esc).join(", ")||"Sin categoría"}</small></div><div class="pr">${money(p.price)}</div>
   <div class="ac"><a class="btn sm ghost" href="/${p.lpOn?"lp":"perfume"}/${p.slug||p.id}" target="_blank">Ver</a><button class="btn sm ghost" data-s="${p.id}">${p.sold?"Disponible":"Vendido"}</button><button class="btn sm ghost" data-e="${p.id}">Editar</button><button class="btn sm danger" data-x="${p.id}">Eliminar</button></div></div>`).join(""):`<div class="empty">${P.length?"Ningún producto coincide con la búsqueda.":"Todavía no cargaste productos. Tocá «Nuevo producto» para empezar."}</div>`}
$("#psearch").oninput=drawP;
function formP(p){editP=p?.id||null;$("#pf").reset();$("#pz").show(null);progress($("#pf"),null);$("#pt").textContent=p?"Editar producto":"Nuevo producto";$(".lpbox").open=false;
  checks($("#pcats"),C,p?.cats||[],"Primero creá categorías en la pestaña «Categorías».");
  $("#psoldOwner").value=p?.soldOwner||"";$("#psoldBuy").value=p?.soldBuyPrice??"";$("#psoldBox").hidden=!p?.sold;
  if(p){$("#pn").value=p.name;$("#pb").value=p.brand||"";$("#pp").value=p.price;$("#pd").value=p.desc||"";$("#psold").checked=!!p.sold;$("#pz .pv").innerHTML=thumb(p.media);$("#l_on").checked=!!p.lpOn;LP.forEach(([k,i])=>$("#"+i).value=p[k]||"")}openM("#pm")}
$("#newP").onclick=()=>formP();
$("#psold").onchange=e=>{$("#psoldBox").hidden=!e.target.checked};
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
  if(b.dataset.s){const p=P.find(x=>x.id===b.dataset.s);
    if(!p.sold)return openSold(p);
    try{await unregisterSale(p);
      await F.updateDoc(F.doc(db,"products",p.id),{sold:false,soldOwner:"",soldInventoryId:"",soldCounted:false,soldAt:"",updated:Date.now()});
      toast("Marcado como disponible");refresh()}catch(x){toast(errMsg(x),1)}}};
$("#pf").onsubmit=async e=>{e.preventDefault();const p=P.find(x=>x.id===editP),n=$("#pn").value.trim();
  const sold=$("#psold").checked,owner=$("#psoldOwner").value,buy=$("#psoldBuy").value;
  const wasSold=!!p?.sold;
  if(sold&&!owner)return toast("Elegí de quién es la venta: Sofia Macarena, Xime o conjunta.",1);
  if(sold&&!wasSold&&!(p&&stockRecs(p.id).length)&&buy==="")return toast("Completá el precio de compra para calcular la ganancia en Socias.",1);
  const d={name:n,brand:$("#pb").value.trim(),price:+$("#pp").value,desc:$("#pd").value.trim(),cats:picked($("#pcats")),sold,lpOn:$("#l_on").checked,slug:p?.slug||uniq(slug(n),P,editP),
    soldOwner:sold?owner:"",soldBuyPrice:sold&&buy!==""?+buy:(p?.soldBuyPrice??""),
    soldInventoryId:sold?(p?.soldInventoryId||""):"",soldCounted:sold?!!p?.soldCounted:false,soldAt:sold?(p?.soldAt||today()):""};
  LP.forEach(([k,i])=>d[k]=$("#"+i).value.trim());
  const rid=await save(e,"products",editP,d,$("#pfile"),true,"Producto guardado");
  if(!rid)return;
  try{
    if(sold&&!wasSold){
      const r=await registerSale({id:rid,name:n,price:d.price},owner,buy);
      await F.updateDoc(F.doc(db,"products",rid),{soldOwner:r.owner,soldInventoryId:r.id,soldCounted:true,soldAt:today(),updated:Date.now()});
      toast("Venta registrada en Socias: "+(OWN[r.owner]||r.owner));
    }else if(!sold&&wasSold){
      await unregisterSale(p);toast("Venta retirada de Socias");
    }else if(sold&&wasSold&&p.soldInventoryId&&owner!==p.soldOwner){
      const rec=I.find(i=>i.id===p.soldInventoryId);
      if(rec&&calc(rec).q===1)await F.updateDoc(F.doc(db,"inventory",rec.id),{owner,updated:Date.now()});
    }
    refresh();
  }catch(x){toast(errMsg(x),1);refresh()}};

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


/* ---------- socias: compras, facturación y ganancia ---------- */
const OWN={sofia:"Sofia Macarena",xime:"Xime",ambas:"Las dos (50/50)"};
const share=(o,w)=>o==="ambas"?.5:o===w?1:0;
const calc=i=>{const q=+i.qty||0,sold=Math.min(+i.soldQty||0,q),buy=+i.buyPrice||0,sell=+i.sellPrice||0,extra=+i.extraCost||0;
  const extraSold=q?extra*sold/q:0;
  return{q,sold,stock:q-sold,revenue:sold*sell,profit:sold*(sell-buy)-extraSold,
    potential:(q-sold)*(sell-buy)-(extra-extraSold),invested:(q-sold)*buy+(extra-extraSold)}};
function totals(list,w){const t={revenue:0,profit:0,potential:0,invested:0,stock:0,sold:0};
  list.forEach(i=>{const c=calc(i),f=w?share(i.owner,w):1;if(!f)return;
    t.revenue+=c.revenue*f;t.profit+=c.profit*f;t.potential+=c.potential*f;t.invested+=c.invested*f;t.stock+=c.stock*f;t.sold+=c.sold*f});return t}
const today=()=>new Date().toISOString().slice(0,10);
const invOf=pid=>I.filter(i=>i.productId===pid);
const stockRecs=pid=>invOf(pid).filter(i=>calc(i).stock>0);
const soldQtyOf=pid=>invOf(pid).reduce((a,i)=>a+calc(i).sold,0);
/* Registra 1 venta en Socias: descuenta del registro con stock de esa socia
   (o crea el registro si el perfume no estaba cargado en Socias). */
async function registerSale(p,owner,buyPrice){
  const recs=stockRecs(p.id);
  const rec=recs.find(i=>i.owner===owner)||(recs.length===1?recs[0]:null);
  if(rec){
    const c=calc(rec),upd={soldQty:c.sold+1,sellDate:today(),updated:Date.now()};
    if(rec.owner!==owner&&c.q===1)upd.owner=owner;
    await F.updateDoc(F.doc(db,"inventory",rec.id),upd);
    return{id:rec.id,owner:upd.owner||rec.owner};
  }
  if(recs.length>1)throw new Error("Este perfume tiene varios registros con stock en Socias: registrá la venta con «Vender 1» en el registro correcto.");
  const ref=await F.addDoc(F.collection(db,"inventory"),{productId:p.id,productName:p.name,owner,qty:1,soldQty:1,
    buyPrice:+buyPrice||0,sellPrice:+p.price||0,extraCost:0,buyDate:"",sellDate:today(),
    note:"Venta registrada al marcar el perfume como vendido",created:Date.now(),updated:Date.now()});
  return{id:ref.id,owner};
}
/* Revierte la venta que se había registrado al marcar el perfume como vendido. */
async function unregisterSale(p){
  if(!p?.soldInventoryId||!p?.soldCounted)return;
  const rec=I.find(i=>i.id===p.soldInventoryId);if(!rec)return;
  const c=calc(rec);
  if(c.sold>0)await F.updateDoc(F.doc(db,"inventory",rec.id),{soldQty:c.sold-1,updated:Date.now()});
}
/* Si en Socias se vendió todo el stock de un perfume, queda marcado vendido
   en el catálogo (y sigue en la lista de Productos). Si vuelve a haber stock
   y la venta estaba registrada desde Socias, vuelve a disponible. */
async function syncProductSold(pid){
  const p=P.find(x=>x.id===pid);if(!p)return;
  const recs=invOf(pid);if(!recs.length)return;
  const stock=recs.reduce((a,i)=>a+calc(i).stock,0);
  if(stock===0&&soldQtyOf(pid)>0&&!p.sold){
    const rec=recs.find(i=>calc(i).sold>0);
    await F.updateDoc(F.doc(db,"products",pid),{sold:true,soldOwner:rec?.owner||"",soldInventoryId:rec?.id||"",soldCounted:true,soldAt:rec?.sellDate||today(),updated:Date.now()});
  }else if(stock>0&&p.sold&&p.soldCounted){
    await F.updateDoc(F.doc(db,"products",pid),{sold:false,soldOwner:"",soldInventoryId:"",soldCounted:false,soldAt:"",updated:Date.now()});
  }
}
const ownerOpts=sel=>`<option value="">Elegí…</option>`+["sofia","xime","ambas"].map(o=>`<option value="${o}" ${o===sel?"selected":""}>${o==="ambas"?"Conjunta (las dos)":OWN[o]}</option>`).join("");
const fmtDate=d=>d?String(d).split("-").reverse().join("/"):"—";
function drawSold(){
  const rows=I.filter(i=>calc(i).sold>0).map(i=>({i,c:calc(i)}));
  const unreg=P.filter(p=>p.sold&&soldQtyOf(p.id)===0);
  $("#soldEmpty").hidden=!!(rows.length||unreg.length);
  $("#soldWrap").hidden=!(rows.length||unreg.length);
  $("#soldBody").innerHTML=
    rows.map(({i,c})=>`<tr><td data-l="Perfume"><div class="sold-prod"><div class="th sm">${thumb(P.find(p=>p.id===i.productId)?.media)}</div><b>${esc(i.productName)}</b></div></td><td data-l="Vendidos">${c.sold}</td>
      <td data-l="Venta de"><select data-sold-owner="${i.id}" aria-label="Venta de ${esc(i.productName)}">${ownerOpts(i.owner)}</select></td>
      <td data-l="Facturación">${money(c.revenue)}</td><td data-l="Ganancia">${money(Math.round(c.profit))}</td><td data-l="Fecha">${fmtDate(i.sellDate)}</td></tr>`).join("")
    +unreg.map(p=>`<tr><td data-l="Perfume"><div class="sold-prod"><div class="th sm">${thumb(p.media)}</div><div><b>${esc(p.name)}</b><span class="warn">Marcado vendido, todavía sin registrar en Socias</span></div></div></td><td data-l="Vendidos">1</td>
      <td data-l="Venta de"><select data-unreg-owner="${p.id}" aria-label="Venta de ${esc(p.name)}">${ownerOpts(p.soldOwner||"")}</select></td>
      <td data-l="Facturación">${money(p.price)}</td>
      <td data-l="Precio de compra"><input data-unreg-buy="${p.id}" type="number" min="0" step="any" placeholder="Precio de compra" value="${p.soldBuyPrice??""}" aria-label="Precio de compra de ${esc(p.name)}"></td>
      <td data-l="Acción"><button class="btn sm" data-unreg="${p.id}">Registrar venta</button></td></tr>`).join("");
  const units=rows.reduce((a,r)=>a+r.c.sold,0),rev=rows.reduce((a,r)=>a+r.c.revenue,0),prof=rows.reduce((a,r)=>a+r.c.profit,0);
  $("#soldFoot").innerHTML=rows.length?`<tr><td data-l="Total">Total vendido</td><td data-l="Vendidos">${units}</td><td data-l="Venta de"></td><td data-l="Facturación">${money(rev)}</td><td data-l="Ganancia">${money(Math.round(prof))}</td><td data-l="Fecha"></td></tr>`:"";
}
$("#soldBody").onchange=async e=>{
  const sel=e.target.closest("select[data-sold-owner]");if(!sel||!sel.value)return;
  const rec=I.find(i=>i.id===sel.dataset.soldOwner);if(!rec)return;
  try{await F.updateDoc(F.doc(db,"inventory",rec.id),{owner:sel.value,updated:Date.now()});
    const p=P.find(x=>x.id===rec.productId);
    if(p&&p.soldInventoryId===rec.id)await F.updateDoc(F.doc(db,"products",p.id),{soldOwner:sel.value,updated:Date.now()});
    toast("Venta atribuida a "+(sel.value==="ambas"?"las dos (conjunta)":OWN[sel.value]));refresh()}
  catch(x){toast(errMsg(x),1);refresh()}};
$("#soldBody").onclick=async e=>{
  const b=e.target.closest("button[data-unreg]");if(!b)return;
  const p=P.find(x=>x.id===b.dataset.unreg);if(!p)return;
  const owner=$(`select[data-unreg-owner="${p.id}"]`).value;
  const buy=$(`input[data-unreg-buy="${p.id}"]`).value;
  if(!owner)return toast("Elegí de quién es la venta: Sofia Macarena, Xime o conjunta.",1);
  if(buy==="")return toast("Completá el precio de compra para calcular la ganancia.",1);
  b.disabled=true;
  try{const r=await registerSale(p,owner,buy);
    await F.updateDoc(F.doc(db,"products",p.id),{soldOwner:r.owner,soldInventoryId:r.id,soldCounted:true,soldAt:p.soldAt||today(),updated:Date.now()});
    toast("Venta registrada en Socias");refresh()}
  catch(x){toast(errMsg(x),1);b.disabled=false}};
/* Modal al marcar vendido desde la lista de Productos */
let soldP=null;
function openSold(p){
  soldP=p;$("#soldName").innerHTML=`<span class="sold-prod"><span class="th sm">${thumb(p.media)}</span><b>${esc(p.name)} — ${money(p.price)}</b></span>`;
  const recs=stockRecs(p.id);
  $("#soldOwner").value=recs.length===1?recs[0].owner:(p.soldOwner||"");
  $("#soldBuy").value=p.soldBuyPrice??"";
  $("#soldBuyWrap").hidden=!!recs.length;
  $("#soldHint").textContent=recs.length
    ?"Ya tiene registro en Socias: se descuenta 1 unidad de ese stock. El perfume sigue en la lista de Productos y la venta suma a la facturación y a la ganancia."
    :"El perfume sigue en la lista de Productos y pasa a la tabla de perfumes vendidos de Socias, sumando a la facturación y a la ganancia.";
  openM("#soldm");
}
$("#soldNo").onclick=closeM;
$("#soldYes").onclick=async()=>{
  const p=soldP,owner=$("#soldOwner").value,buy=$("#soldBuy").value;
  if(!p)return;
  if(!owner)return toast("Elegí de quién es la venta: Sofia Macarena, Xime o conjunta.",1);
  if(!stockRecs(p.id).length&&buy==="")return toast("Completá el precio de compra para calcular la ganancia en Socias.",1);
  const b=$("#soldYes");b.disabled=true;
  try{const r=await registerSale(p,owner,buy);
    await F.updateDoc(F.doc(db,"products",p.id),{sold:true,soldOwner:r.owner,soldInventoryId:r.id,soldCounted:true,soldBuyPrice:buy===""?(p.soldBuyPrice??""):+buy,soldAt:today(),updated:Date.now()});
    closeM();toast("Marcado como vendido · venta de "+(r.owner==="ambas"?"las dos (conjunta)":OWN[r.owner]));refresh()}
  catch(x){toast(errMsg(x),1)}
  b.disabled=false};

function drawI(){
  const T=totals(I),SF=totals(I,"sofia"),XI=totals(I,"xime"),JT=totals(I.filter(i=>i.owner==="ambas"));
  const card=(v,l)=>`<div class="stat"><b>${money(Math.round(v))}</b><span>${l}</span></div>`;
  $("#socStats").innerHTML=card(T.revenue,"Facturación total (vendido)")+card(T.profit,"Ganancia realizada total")
    +card(T.potential,"Ganancia potencial en stock")+card(T.invested,"Invertido en stock sin vender");
  const line=(n,t)=>`<div class="soc-line"><b>${n}</b><span>Facturación <strong>${money(Math.round(t.revenue))}</strong></span><span>Ganancia realizada <strong>${money(Math.round(t.profit))}</strong></span><span>Ganancia potencial <strong>${money(Math.round(t.potential))}</strong></span><span>En stock <strong>${money(Math.round(t.invested))}</strong></span></div>`;
  $("#socSummary").innerHTML=line("Sofia Macarena",SF)+line("Xime",XI)+line("Compras conjuntas (total, antes de dividir)",JT)+line("Total general",T);
  drawSold();
  const q=$("#isearch").value.trim().toLowerCase(),f=$("#ifilter").value;
  const L=I.filter(i=>(!f||i.owner===f)&&(i.productName||"").toLowerCase().includes(q));
  $("#ilist").innerHTML=L.length?L.map(i=>{const c=calc(i),done=c.stock===0;
    return `<div class="row"><div class="th">${thumb(P.find(p=>p.id===i.productId)?.media)}</div>
    <div><b>${esc(i.productName)}<span class="badge ${done?"sold":"ok"}">${done?"Todo vendido":c.stock+" en stock"}</span></b>
    <small>${OWN[i.owner]||i.owner} · compró ${c.q} a ${money(i.buyPrice)} · revende a ${money(i.sellPrice)}${+i.extraCost?` · costo extra ${money(i.extraCost)}`:""}${i.buyDate?` · compra ${esc(i.buyDate)}`:""}${i.note?` · ${esc(i.note)}`:""}</small>
    <small>Vendidos ${c.sold}/${c.q} · facturación ${money(c.revenue)} · ganancia ${money(Math.round(c.profit))}${c.stock?` · potencial ${money(Math.round(c.potential))}`:""}</small></div>
    <div class="pr">${money(Math.round(c.profit))}</div>
    <div class="ac">${c.stock?`<button class="btn sm ghost" data-sell="${i.id}">Vender 1</button>`:""}<button class="btn sm ghost" data-e="${i.id}">Editar</button><button class="btn sm danger" data-x="${i.id}">Eliminar</button></div></div>`}).join("")
    :`<div class="empty">${I.length?"Ningún registro coincide con el filtro.":"Todavía no hay registros. Tocá «Nuevo registro» y elegí un perfume del catálogo."}</div>`;
}
$("#isearch").oninput=drawI;$("#ifilter").onchange=drawI;
const iprev=()=>{const i={qty:+$("#iqty").value,soldQty:+$("#isold").value,buyPrice:+$("#ibuy").value,sellPrice:+$("#isell").value,extraCost:+$("#iextra").value};
  const c=calc(i);$("#iprev").textContent=`Ganancia por unidad: ${money(i.sellPrice-i.buyPrice)} · ganancia realizada: ${money(Math.round(c.profit))} · ganancia potencial en stock: ${money(Math.round(c.potential))}`};
["iqty","isold","ibuy","isell","iextra"].forEach(id=>$("#"+id).oninput=iprev);
function formI(i){editI=i?.id||null;$("#if").reset();$("#it").textContent=i?"Editar registro":"Nuevo registro";
  $("#iprod").innerHTML=P.map(p=>`<option value="${esc(p.id)}">${esc(p.name)} — ${money(p.price)}</option>`).join("")||`<option value="">Primero cargá productos</option>`;
  if(i){$("#iprod").value=i.productId;$("#iowner").value=i.owner;$("#iqty").value=i.qty;$("#isold").value=i.soldQty||0;
    $("#ibuy").value=i.buyPrice;$("#isell").value=i.sellPrice;$("#iextra").value=i.extraCost||0;
    $("#ibuyd").value=i.buyDate||"";$("#iselld").value=i.sellDate||"";$("#inote").value=i.note||""}
  else{const p=P[0];if(p)$("#isell").value=p.price;$("#ibuyd").value=new Date().toISOString().slice(0,10)}
  iprev();openM("#im")}
$("#newI").onclick=()=>formI();
$("#iprod").onchange=()=>{const p=P.find(x=>x.id===$("#iprod").value);if(p&&!editI)$("#isell").value=p.price;iprev()};
$("#ilist").onclick=async e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.e)formI(I.find(x=>x.id===b.dataset.e));
  if(b.dataset.x){const i=I.find(x=>x.id===b.dataset.x);
    del("inventory",b.dataset.x,"¿Eliminar este registro?",async()=>{await refresh();if(i){await syncProductSold(i.productId);refresh()}})}
  if(b.dataset.sell){const i=I.find(x=>x.id===b.dataset.sell),c=calc(i);if(!c.stock)return;
    try{await F.updateDoc(F.doc(db,"inventory",i.id),{soldQty:c.sold+1,sellDate:today(),updated:Date.now()});
      await refresh();await syncProductSold(i.productId);
      toast("Venta registrada");refresh()}catch(x){toast(errMsg(x),1)}}};
$("#if").onsubmit=async e=>{e.preventDefault();const p=P.find(x=>x.id===$("#iprod").value);
  if(!p)return toast("Elegí un perfume del catálogo.",1);
  const qty=Math.max(1,+$("#iqty").value||1),sold=Math.min(qty,Math.max(0,+$("#isold").value||0));
  const rid=await save(e,"inventory",editI,{productId:p.id,productName:p.name,owner:$("#iowner").value,qty,soldQty:sold,
    buyPrice:+$("#ibuy").value,sellPrice:+$("#isell").value,extraCost:+$("#iextra").value||0,
    buyDate:$("#ibuyd").value,sellDate:$("#iselld").value,note:$("#inote").value.trim()},null,false,"Registro guardado");
  if(rid){try{await syncProductSold(p.id);refresh()}catch(x){toast(errMsg(x),1)}}};


/* ---------- historias de perfumes ---------- */
const videoOk=u=>!u||/(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/|live\/)|youtu\.be\/)[A-Za-z0-9_-]{11}/.test(u)||/instagram\.com\/(?:p|reel|reels|tv)\/[A-Za-z0-9_-]+/.test(u);
function drawH(){
  $("#hlist").innerHTML=H.length?H.map(x=>{const p=P.find(q=>q.id===x.productId);
    return `<div class="row"><div class="th">${thumb(x.cover||p?.media)}</div><div><b>${esc(x.title)}<span class="badge ${x.published===false?"dr":"ok"}">${x.published===false?"Borrador":"Publicada"}</span>${x.videoUrl?'<span class="badge lp">Video</span>':""}</b><small>${esc([x.house,x.creator,x.year].filter(Boolean).join(" · "))||"Sin datos de casa/creador"} · /historias/${esc(x.slug||x.id)}</small></div><span></span><div class="ac"><a class="btn sm ghost" href="/historias/${x.slug||x.id}" target="_blank">Ver</a><button class="btn sm ghost" data-e="${x.id}">Editar</button><button class="btn sm danger" data-x="${x.id}">Eliminar</button></div></div>`}).join("")
    :`<div class="empty">Todavía no hay historias. Tocá «Nueva historia», elegí un perfume y contá su origen, su creador y su inspiración. Podés sumar un video de YouTube o Instagram.</div>`}
function formH(x){editH=x?.id||null;$("#hf").reset();$("#hz").show(null);progress($("#hf"),null);$("#ht").textContent=x?"Editar historia":"Nueva historia";
  $("#hprod").innerHTML=`<option value="">Sin perfume vinculado</option>`+P.map(p=>`<option value="${esc(p.id)}">${esc(p.name)} — ${money(p.price)}</option>`).join("");
  $("#hpub").checked=x?x.published!==false:true;
  if(x){$("#hprod").value=x.productId||"";$("#hti").value=x.title;$("#hhouse").value=x.house||"";$("#hcreator").value=x.creator||"";
    $("#hyear").value=x.year||"";$("#hinsp").value=x.inspiration||"";$("#hcontent").value=x.content||"";$("#hvideo").value=x.videoUrl||"";
    $("#hz .pv").innerHTML=thumb(x.cover)}
  openM("#hm")}
$("#newH").onclick=()=>formH();
$("#hprod").onchange=()=>{const p=P.find(x=>x.id===$("#hprod").value);
  if(p&&!$("#hti").value.trim())$("#hti").value="La historia detrás de "+p.name.split(" — ")[0]};
$("#hlist").onclick=e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.e)formH(H.find(x=>x.id===b.dataset.e));
  if(b.dataset.x)del("stories",b.dataset.x,"¿Eliminar esta historia?",refresh)};
$("#hf").onsubmit=async e=>{e.preventDefault();const t=$("#hti").value.trim(),x=H.find(q=>q.id===editH),v=$("#hvideo").value.trim();
  if(!videoOk(v))return toast("Ese enlace no parece de YouTube ni de Instagram. Pegá el enlace completo del video o dejalo vacío.",1);
  const p=P.find(q=>q.id===$("#hprod").value);
  const d={productId:p?.id||"",productName:p?.name||"",title:t,house:$("#hhouse").value.trim(),creator:$("#hcreator").value.trim(),
    year:$("#hyear").value.trim(),inspiration:$("#hinsp").value.trim(),content:$("#hcontent").value.trim(),videoUrl:v,
    published:$("#hpub").checked,slug:x?.slug||uniq(slug(t),H,editH),cover:x?.cover||null};
  const f=$("#hfile").files[0],btn=e.submitter,old=btn.textContent;
  if(f){btn.disabled=true;try{d.cover=await F.upload(f,pc=>{progress(e.target,pc);btn.textContent=`Subiendo ${pc}%`})}catch(err){btn.disabled=false;btn.textContent=old;progress(e.target,null);return toast(errMsg(err),1)}btn.disabled=false;btn.textContent=old}
  save(e,"stories",editH,d,null,false,"Historia guardada")};

/* ---------- whatsapp ---------- */
$("#cf").onsubmit=async e=>{e.preventDefault();const n=$("#wn").value.replace(/\D/g,"");
  if(n.length<10)return toast("El número es muy corto: incluí el código de país.",1);
  try{await F.setDoc(F.doc(db,"settings","main"),{whatsapp:n},{merge:true});toast("Número guardado");await refresh()}catch(x){toast(errMsg(x),1)}};

/* si hay una versión nueva del sitio, el panel se recarga solo (si no hay un formulario abierto) */
const ver=async()=>{try{return (await (await fetch("/version.json",{cache:"no-store"})).json()).v}catch{}};
let V0=null;ver().then(v=>V0=v);
document.addEventListener("visibilitychange",async()=>{if(document.hidden)return;const v=await ver();if(V0&&v&&v!==V0&&$$(".mod").every(m=>m.hidden))location.reload()});

/* ---------- comentarios de clientes ---------- */
function drawRV(){
  const st=n=>"★★★★★☆☆☆☆☆".slice(5-Math.round(n||5),10-Math.round(n||5));
  $("#rvlist").innerHTML=RV.length?RV.map(r=>`<div class="row"><div><b>${esc(r.name||"Cliente")} <span style="color:var(--gold,#c4a46b)">${st(r.rating)}</span></b><small>${esc(r.productName||P.find(p=>p.id===r.productId)?.name||"Perfume")} · ${new Date(r.created||0).toLocaleDateString("es-AR")}</small><p style="margin:6px 0 0">${esc(r.comment||"")}</p></div><div class="ac"><button class="btn sm danger" data-rvx="${r.id}">Eliminar</button></div></div>`).join(""):'<div class="empty">Todavía no hay comentarios. Cuando un cliente deje su opinión en un perfume, va a aparecer acá.</div>';
}
$("#rvlist").onclick=e=>{const b=e.target.closest("button[data-rvx]");if(b)del("reviews",b.dataset.rvx,"¿Eliminar este comentario?",refresh)};
