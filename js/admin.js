import * as F from "./firebase.js";
const {db,auth,esc,money,opt}=F,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let P=[],S=[],WA="",editP=null;

const toast=(m,bad)=>{const t=$("#toast");t.textContent=m;t.className="on"+(bad?" bad":"");clearTimeout(toast.t);toast.t=setTimeout(()=>t.className="",3800)};
const errMsg=e=>e.code==="permission-denied"||/permission/i.test(e.message)?"Sin permiso: tu email debe coincidir con el de las reglas de Firestore.":e.message||"Ocurrió un error";
const thumb=m=>!m?"":m.type==="video"?`<video src="${opt(m)}" muted playsinline preload="metadata"></video>`:`<img src="${opt(m,320)}" alt="" loading="lazy">`;
const read=async c=>(await F.getDocs(F.query(F.collection(db,c),F.orderBy("created","desc")))).docs.map(d=>({id:d.id,...d.data()}));

/* ---------- modales ---------- */
const openM=id=>{$(id).hidden=false;document.body.style.overflow="hidden";setTimeout(()=>$(id).querySelector("input:not([type=file])")?.focus(),50)};
const closeM=()=>{$$(".mod").forEach(m=>m.hidden=true);document.body.style.overflow=""};
$$(".mod").forEach(m=>m.addEventListener("mousedown",e=>{if(e.target===m)closeM()}));
$$("[data-close]").forEach(b=>b.onclick=closeM);
addEventListener("keydown",e=>{if(e.key==="Escape")closeM()});
const ask=(t,p)=>new Promise(ok=>{$("#cmT").textContent=t;$("#cmP").textContent=p;openM("#cm");
  const end=v=>{closeM();ok(v)};$("#cmYes").onclick=()=>end(true);$("#cmNo").onclick=()=>end(false)});
async function del(col,id,t,after){
  if(!await ask(t,"Esta acción no se puede deshacer."))return;
  try{await F.deleteDoc(F.doc(db,col,id));toast("Eliminado correctamente");after()}catch(e){toast(errMsg(e),1)}}

/* ---------- carga de archivos ---------- */
function dropzone(z){
  const inp=z.querySelector("input"),pv=z.querySelector(".pv");
  const show=f=>{pv.innerHTML="";if(!f)return;const u=URL.createObjectURL(f);pv.innerHTML=f.type.startsWith("video")?`<video src="${u}" muted controls></video>`:`<img src="${u}" alt="">`};
  inp.onchange=()=>show(inp.files[0]);
  ["dragenter","dragover"].forEach(v=>z.addEventListener(v,()=>z.classList.add("over")));
  ["dragleave","drop"].forEach(v=>z.addEventListener(v,()=>z.classList.remove("over")));
  z.show=show;
}
$$(".dz").forEach(dropzone);
const progress=(form,p)=>{const b=form.querySelector(".bar-p");b.hidden=p===null;b.firstElementChild.style.width=(p||0)+"%"};

/* ---------- acceso ---------- */
F.onAuthStateChanged(auth,u=>{$("#boot").hidden=true;$("#login").hidden=!!u;$("#panel").hidden=!u;if(u){$("#who").textContent=u.email;refresh()}});
$("#eye").onclick=()=>{const p=$("#pw"),v=p.type==="password";p.type=v?"text":"password";$("#eye").textContent=v?"Ocultar":"Ver"};
$("#loginForm").onsubmit=async e=>{e.preventDefault();const b=$("#lbtn"),er=$("#lerr");er.hidden=true;b.disabled=true;b.textContent="Ingresando…";
  try{await F.signInWithEmailAndPassword(auth,$("#em").value.trim(),$("#pw").value)}
  catch(x){er.textContent=x.code==="auth/too-many-requests"?"Demasiados intentos. Esperá unos minutos e intentá de nuevo.":x.code==="auth/network-request-failed"?"Sin conexión a internet.":"Email o contraseña incorrectos.";er.hidden=false}
  b.disabled=false;b.textContent="Ingresar"};
$$("[data-out]").forEach(b=>b.onclick=()=>F.signOut(auth));

/* ---------- navegación ---------- */
const T={home:"Resumen",products:"Productos",slides:"Slides del inicio",config:"WhatsApp de pedidos"};
function go(v){$$(".nav button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));$$(".view").forEach(x=>x.classList.toggle("on",x.id==="v-"+v));$("#vt").textContent=T[v];scrollTo(0,0)}
$$(".nav button").forEach(b=>b.onclick=()=>go(b.dataset.v));

async function refresh(){
  try{[P,S]=await Promise.all([read("products"),read("slides")]);
    const c=await F.getDoc(F.doc(db,"settings","main"));WA=c.exists()?c.data().whatsapp||"":"";}
  catch(e){toast(errMsg(e),1)}
  drawP();drawS();drawHome();$("#wn").value=WA;$("#wtest").hidden=!WA;if(WA)$("#wtest").href="https://wa.me/"+WA;
}
function drawHome(){
  const vs=S.filter(s=>s.active!==false).length;
  $("#sP").textContent=P.length;$("#sS").textContent=vs;$("#sW").textContent=WA?"Configurado":"Falta";
  const it=[[WA,"Configurar el WhatsApp que recibe los pedidos","config"],[P.length,"Cargar tu primer producto","products"],[vs,"Agregar un slide para el inicio","slides"]];
  $("#todo").innerHTML=it.map(([ok,t,v])=>`<li class="${ok?"done":""}"><i class="dot">${ok?"✓":""}</i><span>${t}</span>${ok?"":`<button class="btn sm ghost" data-go="${v}">Ir</button>`}</li>`).join("");
}
$("#todo").onclick=e=>{const b=e.target.closest("[data-go]");if(b)go(b.dataset.go)};

/* ---------- productos ---------- */
function drawP(){
  const q=$("#psearch").value.trim().toLowerCase(),L=P.filter(p=>(p.name+" "+(p.brand||"")).toLowerCase().includes(q));
  $("#plist").innerHTML=L.length?L.map(p=>`<div class="row"><div class="th">${thumb(p.media)}</div><div><b>${esc(p.name)}</b><small>${esc(p.brand)||"Sin marca"}</small></div><div class="pr">${money(p.price)}</div><div class="ac"><button class="btn sm ghost" data-e="${p.id}">Editar</button><button class="btn sm danger" data-x="${p.id}">Eliminar</button></div></div>`).join(""):`<div class="empty">${P.length?"Ningún producto coincide con la búsqueda.":"Todavía no cargaste productos. Tocá «Nuevo producto» para empezar."}</div>`}
$("#psearch").oninput=drawP;
function formP(p){editP=p?.id||null;$("#pf").reset();$("#pz").show(null);progress($("#pf"),null);$("#pt").textContent=p?"Editar producto":"Nuevo producto";
  if(p){$("#pn").value=p.name;$("#pb").value=p.brand||"";$("#pp").value=p.price;$("#pd").value=p.desc||"";$("#pz .pv").innerHTML=thumb(p.media)}openM("#pm")}
$("#newP").onclick=()=>formP();
$("#plist").onclick=e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.e)formP(P.find(x=>x.id===b.dataset.e));
  if(b.dataset.x)del("products",b.dataset.x,"¿Eliminar este producto?",async()=>{await refresh()})};
$("#pf").onsubmit=async e=>{e.preventDefault();const b=e.submitter||e.target.querySelector("[type=submit]"),t=b.textContent;b.disabled=true;
  try{const f=$("#pfile").files[0],d={name:$("#pn").value.trim(),brand:$("#pb").value.trim(),price:+$("#pp").value,desc:$("#pd").value.trim()};
    if(f)d.media=await F.upload(f,p=>{progress(e.target,p);b.textContent=`Subiendo ${p}%`});else if(!editP)throw new Error("Elegí una imagen o un video para el producto.");
    editP?await F.updateDoc(F.doc(db,"products",editP),d):await F.addDoc(F.collection(db,"products"),{...d,created:Date.now()});
    closeM();toast("Producto guardado");await refresh()}catch(x){toast(errMsg(x),1)}
  b.disabled=false;b.textContent=t;progress(e.target,null)};

/* ---------- slides ---------- */
function drawS(){
  $("#slist").innerHTML=S.length?S.map(s=>`<div class="tile${s.active===false?" off":""}"><div class="im">${thumb(s.media)}</div><div class="tb"><div><b>${esc(s.title)}</b><small>${esc(s.subtitle)||"Sin subtítulo"}</small></div><div class="ft"><label class="sw"><input type="checkbox" data-t="${s.id}" ${s.active===false?"":"checked"}><i></i>Visible</label><button class="btn sm danger" data-x="${s.id}">Eliminar</button></div></div></div>`).join(""):`<div class="empty" style="grid-column:1/-1">No hay slides. En la tienda se muestra un mensaje de bienvenida.</div>`}
$("#newS").onclick=()=>{$("#sf").reset();$("#sz").show(null);progress($("#sf"),null);openM("#sm")};
$("#slist").onclick=e=>{const b=e.target.closest("button[data-x]");if(b)del("slides",b.dataset.x,"¿Eliminar este slide?",refresh)};
$("#slist").onchange=async e=>{const i=e.target.closest("input[data-t]");if(!i)return;
  try{await F.updateDoc(F.doc(db,"slides",i.dataset.t),{active:i.checked});toast(i.checked?"Slide visible":"Slide oculto");await refresh()}catch(x){toast(errMsg(x),1);refresh()}};
$("#sf").onsubmit=async e=>{e.preventDefault();const b=e.submitter||e.target.querySelector("[type=submit]"),t=b.textContent,f=$("#sfile").files[0];
  if(!f)return toast("Elegí una imagen o un video para el slide.",1);b.disabled=true;
  try{const media=await F.upload(f,p=>{progress(e.target,p);b.textContent=`Subiendo ${p}%`});
    await F.addDoc(F.collection(db,"slides"),{title:$("#st").value.trim(),subtitle:$("#ss").value.trim(),media,active:true,created:Date.now()});
    closeM();toast("Slide agregado");await refresh()}catch(x){toast(errMsg(x),1)}
  b.disabled=false;b.textContent=t;progress(e.target,null)};

/* ---------- whatsapp ---------- */
$("#cf").onsubmit=async e=>{e.preventDefault();const n=$("#wn").value.replace(/\D/g,"");
  if(n.length<10)return toast("El número es muy corto: incluí el código de país.",1);
  try{await F.setDoc(F.doc(db,"settings","main"),{whatsapp:n},{merge:true});toast("Número guardado");await refresh()}catch(x){toast(errMsg(x),1)}};
