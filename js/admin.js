import * as F from "./firebase.js";
const {db,auth,esc,money,opt}=F,$=s=>document.querySelector(s);
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("on"),3500)};
const thumb=m=>!m?"":m.type==="video"?`<video src="${opt(m)}" muted playsinline preload="metadata"></video>`:`<img src="${opt(m,160)}" alt="">`;
const read=async c=>(await F.getDocs(F.query(F.collection(db,c),F.orderBy("created","desc")))).docs.map(d=>({id:d.id,...d.data()}));
const askDel=async(col,id,after)=>{if(!confirm("¿Eliminar definitivamente? Esta acción no se puede deshacer."))return;try{await F.deleteDoc(F.doc(db,col,id));toast("Eliminado");after()}catch(e){toast("No se pudo eliminar: "+e.message)}};

/* acceso */
F.onAuthStateChanged(auth,u=>{$("#login").hidden=!!u;$("#panel").hidden=!u;if(u){loadP();loadS();loadC()}});
$("#loginForm").onsubmit=async e=>{e.preventDefault();try{await F.signInWithEmailAndPassword(auth,$("#em").value,$("#pw").value)}catch{toast("Email o contraseña incorrectos")}};
$("#out").onclick=()=>F.signOut(auth);
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{document.querySelectorAll(".tabs button,.tab").forEach(x=>x.classList.remove("on"));b.classList.add("on");$("#t-"+b.dataset.t).classList.add("on")});
const preview=(inp,box)=>inp.onchange=()=>{const f=inp.files[0];box.innerHTML="";if(!f)return;const u=URL.createObjectURL(f);box.innerHTML=f.type.startsWith("video")?`<video src="${u}" muted controls></video>`:`<img src="${u}" alt="">`};
preview($("#pfile"),$("#ppv"));

/* productos */
let P=[],editP=null;
const resetP=()=>{editP=null;$("#pf").reset();$("#ppv").innerHTML="";$("#pt").textContent="Nuevo producto";$("#pcancel").hidden=true};
$("#pcancel").onclick=resetP;
async function loadP(){P=await read("products");$("#plist").innerHTML=P.length?P.map(p=>`<div class="li"><div class="th">${thumb(p.media)}</div><div class="nf"><b>${esc(p.name)}</b><span>${esc(p.brand)} · ${money(p.price)}</span></div><div class="ac"><button class="btn sm ghost-b" data-e="${p.id}">Editar</button><button class="btn sm danger" data-x="${p.id}">Eliminar</button></div></div>`).join(""):`<p class="empty">Todavía no cargaste productos.</p>`}
$("#plist").onclick=e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.x)askDel("products",b.dataset.x,loadP);
  if(b.dataset.e){const p=P.find(x=>x.id===b.dataset.e);editP=p.id;$("#pn").value=p.name;$("#pb").value=p.brand||"";$("#pp").value=p.price;$("#pd").value=p.desc||"";$("#ppv").innerHTML=thumb(p.media);$("#pt").textContent="Editando: "+p.name;$("#pcancel").hidden=false;scrollTo({top:0,behavior:"smooth"})}};
$("#pf").onsubmit=async e=>{e.preventDefault();const b=e.submitter||$("#pf button[type=submit]"),t=b.textContent;b.disabled=true;
  try{const f=$("#pfile").files[0],d={name:$("#pn").value.trim(),brand:$("#pb").value.trim(),price:+$("#pp").value,desc:$("#pd").value.trim()};
    if(f)d.media=await F.upload(f,p=>b.textContent=`Subiendo ${p}%…`);else if(!editP)throw new Error("Elegí una imagen o un video");
    editP?await F.updateDoc(F.doc(db,"products",editP),d):await F.addDoc(F.collection(db,"products"),{...d,created:Date.now()});
    resetP();toast("Producto guardado");loadP()}catch(err){toast(err.message)}
  b.disabled=false;b.textContent=t};

/* slides */
let S=[];
async function loadS(){S=await read("slides");$("#slist").innerHTML=S.length?S.map(s=>`<div class="li"><div class="th">${thumb(s.media)}</div><div class="nf"><b>${esc(s.title)}</b><span>${s.active===false?"Oculto":"Visible en el inicio"}</span></div><div class="ac"><button class="btn sm ghost-b" data-t="${s.id}">${s.active===false?"Mostrar":"Ocultar"}</button><button class="btn sm danger" data-x="${s.id}">Eliminar</button></div></div>`).join(""):`<p class="empty">Sin slides: se muestra el mensaje de bienvenida.</p>`}
$("#slist").onclick=async e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.x)askDel("slides",b.dataset.x,loadS);
  if(b.dataset.t){const s=S.find(x=>x.id===b.dataset.t);await F.updateDoc(F.doc(db,"slides",s.id),{active:s.active===false});loadS()}};
$("#sf").onsubmit=async e=>{e.preventDefault();const b=e.submitter||$("#sf button[type=submit]"),t=b.textContent;b.disabled=true;
  try{const media=await F.upload($("#sfile").files[0],p=>b.textContent=`Subiendo ${p}%…`);
    await F.addDoc(F.collection(db,"slides"),{title:$("#st").value.trim(),subtitle:$("#ss").value.trim(),media,active:true,created:Date.now()});
    e.target.reset();toast("Slide agregado");loadS()}catch(err){toast(err.message)}
  b.disabled=false;b.textContent=t};

/* whatsapp */
async function loadC(){const c=await F.getDoc(F.doc(db,"settings","main"));if(c.exists())$("#wn").value=c.data().whatsapp||""}
$("#cf").onsubmit=async e=>{e.preventDefault();const n=$("#wn").value.replace(/\D/g,"");if(n.length<10)return toast("Número demasiado corto: incluí el código de país");
  try{await F.setDoc(F.doc(db,"settings","main"),{whatsapp:n},{merge:true});$("#wn").value=n;toast("Número guardado")}catch(err){toast(err.message)}};
