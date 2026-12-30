// Renderiza en el servidor (Vercel) todas las páginas públicas leyendo Firestore por REST.
// Así Google y las IAs reciben HTML completo, sin depender de JavaScript.
const PID="armain-130f2",KEY="AIzaSyBnkKP1Phnibv4Hm1EvSz1Iza5ZZ7lReR4",NAME="Armain Perfumería";const SITE=(process.env.SITE_URL||"https://www.armainperfumeria.com").replace(/\/$/,"");let VER="0";try{VER=require("../version.json").v}catch{}
const DB=`https://firestore.googleapis.com/v1/projects/${PID}/databases/(default)/documents`;
const dec=v=>{const k=Object.keys(v)[0],x=v[k];return k==="arrayValue"?(x.values||[]).map(dec):k==="mapValue"?obj(x.fields):k==="nullValue"?null:["integerValue","doubleValue"].includes(k)?+x:x};
const obj=f=>Object.fromEntries(Object.entries(f||{}).map(([k,v])=>[k,dec(v)]));
async function setting(){try{const r=await fetch(`${DB}/settings/main?key=${KEY}`);if(!r.ok)return"";const j=await r.json();return String(obj(j.fields).whatsapp||"").replace(/\D/g,"")}catch{return""}}
async function list(col){const out=[];let tok="";do{let r;for(let a=0;;a++){r=await fetch(`${DB}/${col}?pageSize=300&key=${KEY}${tok?"&pageToken="+tok:""}`);if(r.ok||a>=3||![429,500,502,503].includes(r.status))break;await new Promise(z=>setTimeout(z,600*(a+1)))}if(!r.ok)throw new Error(col+" "+r.status);const j=await r.json();(j.documents||[]).forEach(d=>out.push({id:d.name.split("/").pop(),...obj(d.fields)}));tok=j.nextPageToken}while(tok);return out}
const h=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>"$ "+Number(n||0).toLocaleString("es-AR");
const clip=(s,n)=>{s=String(s||"").replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/^[-*#\s]+/gm,"").replace(/\*\*/g,"").replace(/\s+/g," ").trim();return s.length>n?s.slice(0,n-1).replace(/\s\S*$/,"")+"…":s};
const day=t=>new Date(t||Date.now()).toISOString().slice(0,10);
const long=t=>new Date(t||Date.now()).toLocaleDateString("es-AR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
const cl=(m,t)=>m?.url?m.url.replace("/upload/",`/upload/${t}/`):"";
const img=(m,w)=>!m?"":m.type==="video"?cl(m,`so_0,f_jpg,q_auto,w_${w}`).replace(/\.[a-z0-9]+$/i,".jpg"):cl(m,`f_auto,q_auto,w_${w}`);
const vid=m=>cl(m,"q_auto");
const fb=m=>m?.url&&m.type!=="video"?` onerror="this.onerror=null;this.src='${h(m.url)}'"`:"";
const ld=o=>`<script type="application/ld+json">${JSON.stringify(o).replace(/</g,"\\u003c")}</script>`;
function md(t){const inl=s=>h(s).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^\s)]+)\)/g,'<a href="$2">$1</a>');
  const o=[];let ul=false;for(const l of String(t||"").split(/\r?\n/)){const s=l.trim();
    if(/^[-*] /.test(s)){if(!ul){o.push("<ul>");ul=true}o.push(`<li>${inl(s.slice(2))}</li>`);continue}
    if(ul){o.push("</ul>");ul=false}if(!s)continue;const m=s.match(/^(#{2,3}) (.+)/);o.push(m?`<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`:`<p>${inl(s)}</p>`)}
  if(ul)o.push("</ul>");return o.join("")}
const lines=t=>String(t||"").split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
const faqs=t=>lines(t).map(l=>l.split("|").map(s=>s.trim())).filter(a=>a[0]&&a[1]).map(a=>({q:a[0],a:a.slice(1).join(" | ")}));
const faqLd=f=>f.length?{"@context":"https://schema.org","@type":"FAQPage",mainEntity:f.map(x=>({"@type":"Question",name:x.q,acceptedAnswer:{"@type":"Answer",text:x.a}}))}:null;
const faqHtml=f=>f.length?`<section class="faq rv"><h2>Preguntas frecuentes</h2>${f.map(x=>`<details><summary>${h(x.q)}</summary><p>${h(x.a)}</p></details>`).join("")}</section>`:"";

const media=(m,alt,w,x="")=>!m?"":m.type==="video"?`<video src="${vid(m)}" poster="${img(m,w)}" muted loop playsinline preload="none" aria-label="${h(alt)}" ${x}></video>`:`<img src="${img(m,w)}" alt="${h(alt)}" loading="lazy" decoding="async"${fb(m)} ${x}>`;
const addBtn=(p,c,t)=>`<button class="btn ${c}" data-add data-id="${h(p.id)}" data-name="${h(p.name)}" data-price="${+p.price||0}" data-img="${h(img(p.media,160))}">${t}</button>`;
const url=p=>`/perfume/${p.slug||p.id}`;

/* ---------- utilidades de presentación (solo front-end: no cambian los datos guardados) ---------- */
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const cut=(s,n)=>{s=String(s||"").trim();if(s.length<=n)return s;let t=s.slice(0,n);t=t.replace(/\s+\S*$/,"").replace(/[\s.,;:–-]+$/,"");return t+"…"};
const stripMd=t=>String(t||"").replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,"").replace(/[*_`~>]+/g,"").replace(/#+\s*/g,"").replace(/^\s*[-•]\s+/gm,"").replace(/[ \t]+/g," ");
const LABELS="Marca y línea|Marca|Familia olfativa|Notas principales|Notas de salida|Notas de corazón|Notas de fondo|Notas|Tamaño|Género|Concentración|Duración|Proyección|Ocasión|Estación|Perfil";
function summary(p){
  let L=stripMd(p.desc).split(/\r?\n+/).map(s=>s.replace(/\s+/g," ").trim()).filter(Boolean);
  L=L.map(l=>l.replace(/^todo sobre (el|la|los|las|este|esta)\s+(perfume|set|decant|fragancia|kit|combo|estuche|pack)\b\s*[:\-–]?\s*/i,"")).filter(l=>l&&!(/^todo sobre\b/i.test(l)&&l.length<70));
  const T=L.join("\n");
  const F=k=>{const m=T.match(new RegExp("(?:^|\\s)(?:"+k+")\\s*:\\s*(.+?)(?=\\s+(?:"+LABELS+")\\s*:|\\n|$)","i"));return m?m[1].trim().replace(/[.;,\s]+$/,""):""};
  const fam=F("Familia olfativa"),notes=F("Notas principales|Notas de salida|Notas");
  if(fam||notes)return cut([fam,notes&&"Notas: "+notes].filter(Boolean).join(" · "),120);
  const first=(L.find(l=>/\p{L}{3}/u.test(l))||"").replace(new RegExp("^(?:"+LABELS+")\\s*:\\s*","i"),"");
  return cut(first,120)}
const GROUPS=["Marca","Colección","Género","Familia olfativa","Tamaño"];
const groupOf=n=>{n=norm(n);
  if(/\b\d+(?:[.,]\d+)?\s?(ml|cc|gr?)\b/.test(n))return"Tamaño";
  if(/^(femenin|masculin|unisex|mujer|hombre|dama|caballero)|para (ella|el)\b/.test(n))return"Género";
  if(/(dulce|floral|fresc|amader|oriental|citric|especiad|frutal|gourmand|ambar|aromatic|almizcl|vainill|cuero|acuatic|verde|empolvad|herbal)/.test(n))return"Familia olfativa";
  if(/(arabe|arab|\bset|regalo|alternativ|original|decant|nicho|combo|oferta|promo)/.test(n))return"Colección";
  return"Marca"};
const slugOf=c=>c.slug||c.id;
function shortcuts(C){const out=[];for(const re of [/arab/,/(femenin|mujer|dama)/,/(masculin|hombre|caball)/,/dulce/,/floral/,/(\bset|regalo)/]){const c=C.find(c=>re.test(norm(c.name))&&!out.includes(c));if(c)out.push(c)}return out}
const eyebrow=(p,d)=>{if(p.brand&&p.brand.trim())return p.brand.trim();const cs=(p.cats||[]).map(id=>d.C.find(c=>c.id===id)).filter(Boolean);
  for(const g of ["Marca","Colección","Género","Familia olfativa"]){const c=cs.find(c=>groupOf(c.name)===g);if(c)return c.name}return cs[0]?.name||""};
const srcset=(m,ws)=>ws.map(w=>`${img(m,w)} ${w}w`).join(", ");
const pic=(m,alt,o={})=>{if(!m)return"";if(m.type==="video")return`<video src="${vid(m)}" poster="${img(m,o.w||640)}" muted loop playsinline preload="none" aria-label="${h(alt)}"></video>`;
  const ws=o.ws||[320,480,640];return`<img src="${img(m,ws[1]||ws[0])}" srcset="${srcset(m,ws)}" sizes="${o.sizes||"50vw"}" alt="${h(alt)}" width="${o.iw||480}" height="${o.ih||600}" ${o.eager?'fetchpriority="high"':'loading="lazy"'} decoding="async">`};
const junk=t=>{t=String(t||"").trim();return t.length<2||!/[\p{L}\d]/u.test(t)};

const card=(p,d)=>{const u=url(p),cs=(p.cats||[]).map(id=>d.C.find(c=>c.id===id)).filter(Boolean),eb=eyebrow(p,d);
  return `<article class="card${p.sold?" sold":""}" data-name="${h(norm([p.name,p.brand,eb,...cs.map(c=>c.name)].join(" ")))}" data-cats="${h(cs.map(slugOf).join(" "))}" data-price="${+p.price||0}"><a class="ph" href="${u}" aria-label="${h(p.name)}" tabindex="-1">${pic(p.media,p.name,{ws:[320,480,640],sizes:"(max-width:599px) 46vw,(max-width:1023px) 31vw,23vw"})}${p.sold?'<span class="ribbon">Vendido</span>':""}</a><div class="in"><small class="eb">${h(eb)}</small><h3><a href="${u}">${h(p.name)}</a></h3><p class="sum">${h(summary(p))}</p><div class="pr"><b>${money(p.price)}</b>${p.sold?'<span class="btn off">Vendido</span>':addBtn(p,"","Agregar")}</div></div></article>`};
const pcard=b=>`<a class="pcard rv" href="/blog/${b.slug||b.id}">${b.cover?`<div class="pc-i">${pic(b.cover,b.title,{ws:[480,640,800],sizes:"(max-width:700px) 78vw,30vw",iw:800,ih:533})}</div>`:""}<div class="pc-t"><small>${long(b.created)}</small><h3>${h(b.title)}</h3><p>${h(clip(b.excerpt||b.content,140))}</p><span>Leer artículo →</span></div></a>`;
const swash='<svg class="swash" viewBox="0 0 300 40" aria-hidden="true"><path d="M4 8c60 36 232 36 292 0"/></svg>';
const waUrl=(o,t)=>o.wa?`https://wa.me/${o.wa}?text=${encodeURIComponent(t)}`:"";
const WA_HI="Hola Armain Perfumería, quiero hacer una consulta.";
const IC={menu:'<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',bag:'<svg viewBox="0 0 24 24"><path d="M6 8h12l-1 12H7L6 8zm3 0a3 3 0 016 0"/></svg>',x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'};

function shell(o,body){
  const c=o.origin+o.path,og=o.image||o.origin+"/img/icon-512.png";
  return `<!doctype html><html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-TELMFFRH0X"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","G-TELMFFRH0X")</script>
<meta name="google-site-verification" content="q6SzJW_7IKOkQlrDRTAA5droj8VOcTDpRnDJ9mG3C_c" />
<title>${h(o.title)}</title><meta name="description" content="${h(o.desc)}">
<meta name="robots" content="${o.noindex?"noindex,nofollow":"index,follow,max-image-preview:large,max-snippet:-1"}">
<link rel="canonical" href="${c}"><link rel="alternate" hreflang="es-AR" href="${c}"><link rel="alternate" hreflang="x-default" href="${c}">
<meta name="app-version" content="${VER}"><meta name="geo.region" content="AR"><meta name="theme-color" content="#0e1728">
<meta property="og:type" content="${o.type||"website"}"><meta property="og:site_name" content="${NAME}"><meta property="og:locale" content="es_AR"><meta property="og:title" content="${h(o.title)}"><meta property="og:description" content="${h(o.desc)}"><meta property="og:url" content="${c}"><meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${h(o.title)}"><meta name="twitter:description" content="${h(o.desc)}"><meta name="twitter:image" content="${og}">
<script>document.documentElement.className="js"</script><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/img/icon-192.png"><link rel="apple-touch-icon" href="/img/icon-192.png">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Jost:wght@400;500&display=swap" rel="stylesheet">
${o.preload||""}<link rel="stylesheet" href="/css/style.css?v=${VER}"><link rel="stylesheet" href="/css/pages.css?v=${VER}">${o.home?`<link rel="stylesheet" href="/css/home.css?v=${VER}">`:""}
${(o.ld||[]).filter(Boolean).map(ld).join("")}</head>
<body class="${o.cls||""}"><a class="skip" href="#main">Saltar al contenido</a>
<div class="tbar" role="region" aria-label="Información de la tienda"><div class="tb"><span>Envíos a todo el país</span><span>Pago por transferencia o efectivo</span><span>Pedidos por WhatsApp</span></div></div>
<header id="top"><div class="hd">
<button id="menuBtn" class="ico" aria-label="Abrir menú" aria-expanded="false" aria-controls="menu">${IC.menu}</button>
<a class="brand" href="/" aria-label="${NAME}, ir al inicio"><img class="full" src="/img/logo.png" alt="${NAME}" width="146" height="78"><img class="mark" src="/img/logo-mark.png" alt="${NAME}" width="86" height="36"></a>
<nav class="dnav" aria-label="Principal"><a href="/#catalogo">Perfumes</a><a href="/blog">Blog</a><a href="/#nosotros">Nosotros</a><a href="/#como-comprar">Cómo comprar</a></nav>
<div class="acts"><button id="srchBtn" class="ico" aria-label="Buscar perfumes" aria-expanded="false" aria-controls="hsearch">${IC.search}</button>
<button id="cartBtn" class="ico" aria-label="Abrir carrito">${IC.bag}<span id="count">0</span></button></div></div>
<form id="hsearch" class="hs" action="/#catalogo" method="get" role="search" hidden><input id="hq" name="q" type="search" placeholder="Buscar perfume o marca" aria-label="Buscar perfume o marca" autocomplete="off"><button class="btn sm" type="submit">Buscar</button></form></header>
<div id="menu" class="ps ps-l" role="dialog" aria-modal="true" aria-label="Menú" aria-hidden="true"><div class="ps-h"><b>Menú</b><button class="ico" data-close aria-label="Cerrar menú">${IC.x}</button></div>
<nav class="ps-nav" aria-label="Menú"><a href="/#catalogo">Perfumes</a><a href="/historias">Historias</a><a href="/blog">Blog</a><a href="/#nosotros">Nosotros</a><a href="/#como-comprar">Cómo comprar</a><a href="/#faq">Preguntas frecuentes</a></nav>
<div class="ps-f">${o.wa?`<a class="btn" href="${h(waUrl(o,WA_HI))}" target="_blank" rel="noopener">Escribinos por WhatsApp</a>`:""}<button class="btn ghost" type="button" data-install>Instalar app</button></div></div>
<div id="scrim" class="scrim"></div>
${body}
<footer class="ft"><div class="wrap ft-g">
<div class="ft-b"><img src="/img/logo.png" alt="${NAME}" width="140" height="75" loading="lazy"><p>Perfumería online en Argentina. Elegí tu fragancia y coordinamos el pedido por WhatsApp.</p>${o.wa?`<a class="btn sm" href="${h(waUrl(o,WA_HI))}" target="_blank" rel="noopener">Escribinos por WhatsApp</a>`:""}</div>
<nav aria-label="Enlaces útiles"><p class="fh">Tienda</p><a href="/#catalogo">Perfumes</a><a href="/historias">Historias de perfumes</a><a href="/blog">Blog</a><a href="/#nosotros">Nosotros</a><a href="/#como-comprar">Cómo comprar</a><a href="/#faq">Preguntas frecuentes</a></nav>
${o.short&&o.short.length?`<nav aria-label="Categorías"><p class="fh">Categorías</p>${o.short.map(c=>`<a href="/categoria/${slugOf(c)}">${h(c.name)}</a>`).join("")}</nav>`:""}
<div class="ft-i"><p class="fh">Envíos y pagos</p><p>Envíos a todo el país.</p><p>Pago por transferencia o efectivo.</p><button class="btn ghost sm" type="button" data-install>Instalar app</button></div></div>
<p class="ft-c">© ${new Date().getFullYear()} ${NAME} · <a href="/admin.html" class="quiet" rel="nofollow">Acceso</a></p></footer>
<div id="veil"></div><aside id="drawer" aria-label="Carrito"><div class="dh"><h3>Tu carrito</h3><button id="closeCart" class="ico" aria-label="Cerrar carrito">${IC.x}</button></div><div id="items"></div>
<div class="df"><div class="total"><span>Total</span><b id="total">$ 0</b></div><form id="co" autocomplete="on"><input name="nombre" placeholder="Nombre y apellido" required autocomplete="name"><input name="direccion" placeholder="Dirección de entrega (calle, número, ciudad)" required autocomplete="street-address"><input name="whatsapp" type="tel" placeholder="Tu WhatsApp (con código de área)" required autocomplete="tel"><button class="btn" type="submit">Finalizar pedido por WhatsApp</button></form></div></aside>
<div id="toast" role="status"></div><script type="module" src="/js/store.js?v=${VER}"></script></body></html>`}

const crumbs=a=>`<nav class="crumbs" aria-label="Migas de pan">${a.map(([t,u],i)=>u?`<a href="${u}">${h(t)}</a>`:`<span aria-current="page">${h(t)}</span>`).join(" › ")}</nav>`;
const crumbLd=(o,a)=>({"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:a.map(([t,u],i)=>({"@type":"ListItem",position:i+1,name:t,...(u?{item:o.origin+u}:{})}))});

/* ---------- páginas ---------- */
const FAQ=[
 {q:"¿Hacen envíos?",a:"Sí, enviamos a todo el país. Los detalles de la entrega los coordinamos con vos por WhatsApp al confirmar el pedido."},
 {q:"¿Cómo puedo pagar?",a:"Aceptamos pago por transferencia o efectivo. Te indicamos cómo hacerlo cuando coordinamos tu pedido por WhatsApp."},
 {q:"¿Cómo hago mi pedido?",a:"Agregás los perfumes al carrito, completás tu nombre, dirección y WhatsApp, y finalizás el pedido: se abre una conversación de WhatsApp con tu pedido ya armado y desde ahí lo coordinamos."},
 {q:"¿Qué diferencia hay entre un perfume árabe, uno original y uno alternativo?",a:"Un perfume original es el que lanza la marca que creó esa fragancia. Un alternativo (o contratipo) es un perfume con nombre y marca propios, inspirado en el perfil olfativo de otro. Los perfumes árabes son los elaborados por casas de Medio Oriente, con fragancias intensas, dulces y especiadas. Ante cualquier duda sobre un perfume en particular, consultanos por WhatsApp."}];
function slideLink(s,d){const t=norm((s.title||"")+" "+(s.subtitle||""));
  const p=d.P.find(p=>norm(p.name).length>3&&t.includes(norm(p.name)));
  if(p)return{href:url(p),label:"Ver perfume",eb:(p.brand||"").trim()||"Destacado",price:p.sold?0:p.price};
  const c=d.C.find(c=>norm(c.name).length>3&&t.includes(norm(c.name)));
  if(c)return{href:"/categoria/"+slugOf(c),label:"Ver "+c.name,eb:"Colección"};
  return{href:"#catalogo",label:"Ver colección",eb:"Destacado"}}
const STEP=[['<svg viewBox="0 0 24 24"><path d="M9 3h6v3H9zM8 6h8l2 4v10a1 1 0 01-1 1H7a1 1 0 01-1-1V10z"/></svg>',"Elegís tu perfume","Mirá la colección y sumá tus favoritos al carrito."],
 ['<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2 1a11 11 0 005 5l1-2 5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>',"Coordinamos por WhatsApp","Completás tus datos y se abre WhatsApp con tu pedido armado."],
 ['<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm10 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/></svg>',"Pagás y lo recibís","Pago por transferencia o efectivo. Envíos a todo el país."]];

function home(d,o){
  const sl=d.S.filter(s=>s.active!==false).sort((a,b)=>a.created-b.created),S=sl.length?sl:[{}];
  const DEF_T="Perfumes árabes y alternativos en Argentina",DEF_S="Envíos a todo el país y pedidos simples por WhatsApp";
  const slides=S.map((s,i)=>{
    const ok=!junk(s.title),title=ok?s.title.trim():DEF_T,sub=ok?(junk(s.subtitle)?"":s.subtitle.trim()):DEF_S,lk=ok?slideLink(s,d):{href:"#catalogo",label:"Ver colección",eb:"Destacado"};
    const m=s.media,mm=!m?"":m.type==="video"?`<video src="${vid(m)}" poster="${img(m,960)}" muted loop playsinline ${i?"":"autoplay"}></video>`:pic(m,title,{ws:[640,960,1400],sizes:"(min-width:1100px) 1288px,calc(100vw - 32px)",iw:1400,ih:900,eager:i===0});
    return `<div class="slide${i?"":" on"}"${m?` style="--bg:url('${h(img(m,480))}')"`:""} aria-hidden="${i?"true":"false"}">${mm}<div class="cap"><span class="eyebrow">${h(lk.eb)}</span><h2>${h(title)}</h2>${sub?`<p class="sub">${h(sub)}</p>`:""}${lk.price?`<p class="pchip">${money(lk.price)}</p>`:""}<div class="ctas"><a class="btn" href="${lk.href}">${lk.label}</a>${o.wa?`<a class="btn ghost" href="${h(waUrl(o,WA_HI))}" target="_blank" rel="noopener">Pedir por WhatsApp</a>`:""}</div></div></div>`}).join("");
  const hero=`<div class="wrap hero-wrap"><section id="hero" aria-label="Destacados">${slides}${S.length>1?`<div class="hp" role="group" aria-label="Diapositivas">${S.map((_,i)=>`<button type="button" class="seg${i?"":" on"}" aria-label="Ir al slide ${i+1} de ${S.length}"><i></i></button>`).join("")}</div><button type="button" class="arr prev" aria-label="Slide anterior">‹</button><button type="button" class="arr next" aria-label="Slide siguiente">›</button>`:""}</section></div>`;
  const m0=S[0].media,pre=m0&&m0.type!=="video"?`<link rel="preload" as="image" href="${img(m0,960)}" imagesrcset="${srcset(m0,[640,960,1400])}" imagesizes="(min-width:1100px) 1288px,calc(100vw - 32px)" fetchpriority="high">`:"";
  const cnt=c=>d.P.filter(p=>(p.cats||[]).includes(c.id)).length,short=o.short;
  const sheet=`<div id="catSheet" class="ps ps-b" role="dialog" aria-modal="true" aria-labelledby="catT" aria-hidden="true"><div class="ps-h"><h2 id="catT">Todas las categorías</h2><button class="ico" data-close aria-label="Cerrar categorías">${IC.x}</button></div><div class="ps-body"><div class="chips wrapc"><a class="chip" href="/#catalogo" data-cat="">Todos los perfumes <em>${d.P.length}</em></a></div>${GROUPS.map(g=>{const cs=d.C.filter(c=>groupOf(c.name)===g);return cs.length?`<section><h3>${g}</h3><div class="chips wrapc">${cs.map(c=>`<a class="chip" href="/categoria/${slugOf(c)}" data-cat="${h(slugOf(c))}">${h(c.name)} <em>${cnt(c)}</em></a>`).join("")}</div></section>`:""}).join("")}</div></div>`;
  const body=`<h1 class="sr">${NAME}: perfumes y fragancias en Argentina</h1><main id="main">${hero}
<section id="catalogo" class="wrap sec"><div class="sec-h"><h2 class="title l">Nuestra colección</h2><p id="rcount" class="rc" aria-live="polite">${d.P.length} ${d.P.length===1?"perfume":"perfumes"}</p></div>
<div class="srow"><div class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="q" type="search" placeholder="Buscar perfume o marca" aria-label="Buscar perfume o marca" autocomplete="off"><button id="qclear" class="qx" type="button" aria-label="Limpiar búsqueda" hidden>${IC.x}</button></div>
<label class="sortl"><span class="sr">Ordenar por</span><select id="sort" aria-label="Ordenar por"><option value="">Novedades</option><option value="precio-asc">Precio: menor a mayor</option><option value="precio-desc">Precio: mayor a menor</option></select></label></div>
<div class="chips-row"><div class="chips" id="chips" role="group" aria-label="Atajos de categoría"><span id="extraChip"></span><a class="chip on" href="/#catalogo" data-cat="" aria-current="true">Todos</a>${short.map(c=>`<a class="chip" href="/categoria/${slugOf(c)}" data-cat="${h(slugOf(c))}">${h(c.name)}</a>`).join("")}</div><button id="allBtn" class="chip all" type="button" aria-haspopup="dialog" aria-controls="catSheet">Ver todas (${d.C.length})</button></div>
<div id="grid">${d.P.length?d.P.map(x=>card(x,d)).join(""):'<p class="empty">Muy pronto vas a ver acá nuestra colección.</p>'}</div>
<div id="none" class="empty" hidden><p>No encontramos perfumes con esos filtros.</p><button id="clear" class="btn ghost" type="button">Limpiar filtros</button></div></section>
<section id="como-comprar" class="wrap sec how"><h2 class="title">Cómo comprar</h2><ol class="steps">${STEP.map((s,i)=>`<li><span class="ic">${s[0]}</span><b>${i+1}. ${s[1]}</b><p>${s[2]}</p></li>`).join("")}</ol>
<ul class="trust"><li>Envíos a todo el país</li><li>Pago por transferencia o efectivo</li><li>Atención personalizada por WhatsApp</li></ul>${o.wa?`<p class="center"><a class="btn" href="${h(waUrl(o,WA_HI))}" target="_blank" rel="noopener">Consultar por WhatsApp</a></p>`:""}</section>
${d.B.length?`<section class="wrap sec blogsec"><div class="sec-h"><h2 class="title l">Del blog</h2><a class="more" href="/blog">Ver todos</a></div><div class="hs-row">${d.B.slice(0,3).map(b=>pcard(b).replace("pcard rv","pcard")).join("")}</div></section>`:""}
<section id="faq" class="wrap sec faq"><h2>Preguntas frecuentes</h2>${FAQ.map(f=>`<details><summary>${h(f.q)}</summary><p>${h(f.a)}</p></details>`).join("")}</section>
<section id="nosotros" class="wrap sec nos">${swash.replace('class="swash"','class="swash on"')}<h2 class="title">Una fragancia es una firma</h2><p>En Armain elegimos perfumes que dejan huella. Elegís tu fragancia y coordinamos el pedido por WhatsApp, con atención cercana de principio a fin.</p><div class="ctas c"><a class="btn" href="#catalogo">Ver colección</a>${o.wa?`<a class="btn ghost" href="${h(waUrl(o,WA_HI))}" target="_blank" rel="noopener">Hablar por WhatsApp</a>`:""}</div></section></main>${sheet}`;
  const org={"@context":"https://schema.org","@type":"Organization",name:NAME,url:o.origin,logo:o.origin+"/img/icon-512.png",areaServed:{"@type":"Country",name:"Argentina"}};
  const web={"@context":"https://schema.org","@type":"WebSite",name:NAME,url:o.origin,inLanguage:"es-AR"};
  const il={"@context":"https://schema.org","@type":"ItemList",itemListElement:d.P.slice(0,30).map((p,i)=>({"@type":"ListItem",position:i+1,url:o.origin+url(p),name:p.name}))};
  return shell({...o,home:1,preload:pre,path:"/",title:`${NAME} | Perfumes y fragancias en Argentina`,desc:"Descubrí la colección de perfumes de Armain Perfumería: fragancias seleccionadas y pedidos simples por WhatsApp, con atención personalizada en Argentina.",image:S[0].media?img(S[0].media,1200):"",ld:[org,web,il,faqLd(FAQ)]},body)}

function category(d,o,c){
  const L=d.P.filter(p=>(p.cats||[]).includes(c.id)),bc=[["Inicio","/"],[c.name]];
  const body=`<main id="main" class="wrap page">${crumbs(bc)}<h1 class="title l">${h(c.name)}</h1>${c.desc?`<div class="prose lead">${md(c.desc)}</div>`:""}<div id="grid">${L.length?L.map(x=>card(x,d)).join(""):'<p class="empty">Pronto sumaremos fragancias a esta categoría.</p>'}</div></main>`;
  return shell({...o,path:"/categoria/"+(c.slug||c.id),title:`${c.name} | Perfumes en ${NAME}`,desc:clip(c.desc||`Explorá nuestra selección de perfumes de ${c.name}. Fragancias elegidas por Armain Perfumería, con pedido simple por WhatsApp.`,158),
    ld:[crumbLd(o,bc),{"@context":"https://schema.org","@type":"CollectionPage",name:c.name,url:o.origin+"/categoria/"+(c.slug||c.id),inLanguage:"es-AR",mainEntity:{"@type":"ItemList",itemListElement:L.map((p,i)=>({"@type":"ListItem",position:i+1,url:o.origin+url(p),name:p.name}))}}]},body)}

const stars=n=>"★★★★★☆☆☆☆☆".slice(5-Math.round(n),10-Math.round(n));
const prodLd=(o,p,rv=[])=>({"@context":"https://schema.org","@type":"Product","@id":o.origin+url(p)+"#product",url:o.origin+url(p),name:p.name,image:[img(p.media,1200)],description:clip(p.desc||`${p.name}${p.brand?" de "+p.brand:""}, disponible en ${NAME}.`,300),sku:p.id,brand:{"@type":"Brand",name:p.brand||NAME},offers:{"@type":"Offer",url:o.origin+url(p),priceCurrency:"ARS",price:+p.price||0,priceValidUntil:day(Date.now()+365*864e5),availability:p.sold?"https://schema.org/SoldOut":"https://schema.org/InStock",itemCondition:"https://schema.org/NewCondition",seller:{"@type":"Organization",name:NAME}},...(rv.length?{aggregateRating:{"@type":"AggregateRating",ratingValue:(rv.reduce((a,r)=>a+(+r.rating||0),0)/rv.length).toFixed(1),reviewCount:rv.length},review:rv.slice(0,10).map(r=>({"@type":"Review",author:{"@type":"Person",name:r.name||"Cliente"},datePublished:day(r.created),reviewRating:{"@type":"Rating",ratingValue:+r.rating||5,bestRating:5},reviewBody:r.comment||""}))}:{})});

function product(d,o,p){
  const pc=d.C.filter(c=>(p.cats||[]).includes(c.id)),rel=d.P.filter(x=>x.id!==p.id&&(x.cats||[]).some(c=>(p.cats||[]).includes(c))).slice(0,4);
  const rv=(d.R||[]).filter(r=>r.productId===p.id).sort((a,b)=>(b.created||0)-(a.created||0)),avg=rv.length?rv.reduce((a,r)=>a+(+r.rating||0),0)/rv.length:0,posts=d.B.filter(b=>(b.products||[]).includes(p.id)).slice(0,3),f=faqs(p.lpFaq),bc=[["Inicio","/"],...(pc[0]?[[pc[0].name,"/categoria/"+(pc[0].slug||pc[0].id)]]:[]),[p.name]];
  const body=`<main id="main" class="wrap page">${crumbs(bc)}<article class="pdp"><div class="pdp-m">${media(p.media,p.name,1000,p.media?.type==="video"?"autoplay controls":"")}${p.sold?'<span class="ribbon big">Vendido</span>':""}</div>
<div class="pdp-i">${p.brand?`<small class="eyebrow">${h(p.brand)}</small>`:""}<h1>${h(p.name)}</h1><p class="price">${money(p.price)}</p>
${p.sold?'<p class="soldmsg">Este perfume ya fue vendido. Mirá otras fragancias de la colección.</p>':addBtn(p,"big","Agregar al carrito")}
${p.desc?`<div class="prose">${md(p.desc)}</div>`:""}
${pc.length?`<p class="tags">${pc.map(c=>`<a href="/categoria/${c.slug||c.id}">${h(c.name)}</a>`).join("")}</p>`:""}
${p.lpOn?`<a class="lp-more" href="/lp/${p.slug||p.id}">Ver presentación del perfume →</a>`:""}</div></article>
${faqHtml(f)}<section class="reviews" id="opiniones"><h2 class="title">Opiniones de clientes</h2>
${rv.length?`<p class="rev-avg"><span class="stars" aria-hidden="true">${stars(avg)}</span> <b>${avg.toFixed(1).replace(".",",")}</b> · ${rv.length} ${rv.length===1?"opinión":"opiniones"}</p><div class="rev-list" id="revList">${rv.map(r=>`<article class="rev"><p class="rev-h"><b>${h(r.name||"Cliente")}</b><span class="stars" role="img" aria-label="${+r.rating||5} de 5 estrellas">${stars(+r.rating||5)}</span><time>${long(r.created)}</time></p><p>${h(r.comment||"")}</p></article>`).join("")}</div>`:'<p class="rev-none" id="revNone">Todavía no hay opiniones de este perfume. ¡Sé la primera persona en contar qué te pareció!</p><div class="rev-list" id="revList"></div>'}
<form class="rev-form" id="revForm" data-pid="${h(p.id)}" data-pname="${h(p.name)}"><h3>Dejá tu opinión</h3>
<label>Tu nombre<input name="name" maxlength="30" autocomplete="given-name" placeholder="Solo tu primer nombre" required></label>
<fieldset class="rev-stars"><legend>Tu clasificación</legend>${[5,4,3,2,1].map(n=>`<input type="radio" id="rs${n}" name="rating" value="${n}" required><label for="rs${n}" aria-label="${n} estrellas">★</label>`).join("")}</fieldset>
<label>Tu comentario<textarea name="comment" rows="3" maxlength="500" placeholder="Contanos qué te pareció el perfume…" required></textarea></label>
<input name="web" class="rev-hp" tabindex="-1" autocomplete="off" aria-hidden="true">
<button class="btn" type="submit">Publicar opinión</button><p class="rev-msg" role="status"></p></form></section>${posts.length?`<section><h2 class="title">Leé más sobre este perfume</h2><div class="pgrid">${posts.map(pcard).join("")}</div></section>`:""}
${rel.length?`<section><h2 class="title">También te puede gustar</h2><div id="grid">${rel.map(x=>card(x,d)).join("")}</div></section>`:""}</main>`;
  return shell({...o,type:"product",path:url(p),title:clip(`${p.name}${p.brand?" – "+p.brand:""} | ${NAME}`,66),desc:clip(`${p.name}${p.brand?" de "+p.brand:""} a ${money(p.price)}${p.sold?" (vendido)":""}. ${p.desc||"Comprá en "+NAME+" con pedido simple por WhatsApp."}`,158),image:img(p.media,1200),ld:[prodLd(o,p,rv),crumbLd(o,bc),faqLd(f)]},body)}

function landing(d,o,p){
  const B=lines(p.lpBenefits),f=faqs(p.lpFaq),notes=[["Notas de salida",p.lpTop],["Notas de corazón",p.lpHeart],["Notas de fondo",p.lpBase]].filter(n=>n[1]);
  const buy=p.sold?'<span class="btn big off">Vendido</span>':addBtn(p,"big",h(p.lpCta||"Quiero este perfume"));
  const body=`<main id="main" class="lp"><section class="lp-hero"><div class="wrap lp-grid"><div class="lp-t">${p.brand?`<span class="eyebrow">${h(p.brand)}</span>`:""}<h1>${h(p.lpTitle||p.name)}</h1>${p.lpSub?`<p class="lead">${h(p.lpSub)}</p>`:""}<div class="lp-buy"><b class="lp-price">${money(p.price)}</b>${buy}</div><a class="lp-more" href="${url(p)}">Ver ficha completa →</a></div>
<div class="lp-art"><div class="arch">${media(p.media,p.name,900,p.media?.type==="video"?"autoplay":"")}</div>${p.sold?'<span class="ribbon big">Vendido</span>':""}</div></div></section>
${B.length?`<section class="lp-s wrap rv"><h2 class="title">Por qué vas a enamorarte</h2><div class="ben">${B.map(b=>`<div><i>✦</i><p>${h(b)}</p></div>`).join("")}</div></section>`:""}
${notes.length?`<section class="lp-s wrap rv"><h2 class="title">La pirámide olfativa</h2><ol class="pyr">${notes.map(n=>`<li><small>${n[0]}</small><span>${h(n[1])}</span></li>`).join("")}</ol></section>`:""}
${p.lpStory?`<section class="lp-s wrap rv narrow-t">${swash.replace('class="swash"','class="swash on"')}<div class="prose">${md(p.lpStory)}</div></section>`:""}
<div class="wrap">${faqHtml(f)}</div>
<section class="lp-end rv"><h2 class="title">${h(p.name)}</h2><p class="lp-price">${money(p.price)}</p>${buy}</section></main>
<div class="lp-bar"><div><small>${h(p.name)}</small><b>${money(p.price)}</b></div>${p.sold?'<span class="btn off">Vendido</span>':addBtn(p,"",h(p.lpCta||"Quiero este perfume"))}</div>`;
  return shell({...o,cls:"lpb",type:"product",path:"/lp/"+(p.slug||p.id),title:clip(`${p.lpTitle||p.name} | ${NAME}`,66),desc:clip(p.lpSub||p.desc||`Conocé ${p.name} en ${NAME}.`,158),image:img(p.media,1200),ld:[prodLd(o,p),faqLd(f)]},body)}

function blog(d,o){
  const bc=[["Inicio","/"],["Blog"]];
  const body=`<main id="main" class="wrap page">${crumbs(bc)}<h1 class="title l">Blog de perfumería</h1><p class="lead">Guías, consejos y novedades para elegir, usar y disfrutar tus fragancias.</p><div class="pgrid">${d.B.length?d.B.map(pcard).join(""):'<p class="empty">Pronto vamos a publicar nuestros primeros artículos.</p>'}</div></main>`;
  return shell({...o,path:"/blog",title:`Blog de perfumes: guías y consejos | ${NAME}`,desc:"Guías, consejos y novedades sobre perfumes y fragancias para elegir, usar y conservar tu perfume ideal. Blog de Armain Perfumería.",ld:[crumbLd(o,bc),{"@context":"https://schema.org","@type":"Blog",name:`Blog de ${NAME}`,url:o.origin+"/blog",inLanguage:"es-AR"}]},body)}

function post(d,o,b){
  const rel=(b.products||[]).map(id=>d.P.find(p=>p.id===id)).filter(Boolean),bc=[["Inicio","/"],["Blog","/blog"],[b.title]],u="/blog/"+(b.slug||b.id);
  const body=`<main id="main" class="wrap page">${crumbs(bc)}<article class="post"><header><h1>${h(b.title)}</h1><p class="meta"><time datetime="${day(b.created)}">${long(b.created)}</time> · Por ${NAME}</p></header>${b.cover?`<div class="cover">${media(b.cover,b.title,1200,'loading="eager"').replace('loading="lazy"','')}</div>`:""}<div class="prose">${md(b.content)}</div></article>
${rel.length?`<section><h2 class="title">Perfumes mencionados</h2><div id="grid">${rel.map(x=>card(x,d)).join("")}</div></section>`:""}</main>`;
  return shell({...o,type:"article",path:u,title:clip(`${b.title} | ${NAME}`,66),desc:clip(b.excerpt||b.content,158),image:b.cover?img(b.cover,1200):"",
    ld:[crumbLd(o,bc),{"@context":"https://schema.org","@type":"BlogPosting",headline:clip(b.title,110),description:clip(b.excerpt||b.content,200),image:b.cover?[img(b.cover,1200)]:undefined,datePublished:new Date(b.created||Date.now()).toISOString(),dateModified:new Date(b.updated||b.created||Date.now()).toISOString(),inLanguage:"es-AR",mainEntityOfPage:o.origin+u,author:{"@type":"Organization",name:NAME,url:o.origin},publisher:{"@type":"Organization",name:NAME,logo:{"@type":"ImageObject",url:o.origin+"/img/icon-512.png"}}}]},body)}


/* ---------- historias de perfumes ---------- */
const videoEmbed=u=>{u=String(u||"").trim();
  let m=u.match(/(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if(m)return{src:`https://www.youtube-nocookie.com/embed/${m[1]}`,kind:"youtube"};
  m=u.match(/instagram\.com\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
  if(m)return{src:`https://www.instagram.com/${m[1]==="p"?"p":"reel"}/${m[2]}/embed`,kind:"instagram"};
  return null};
const videoHtml=(u,title)=>{const v=videoEmbed(u);return v?`<div class="video ${v.kind}"><iframe src="${v.src}" title="${h(title||"Video")}" loading="lazy" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`:""};
const storyUrl=s=>"/historias/"+(s.slug||s.id);
const storyCard=(s,d)=>{const p=d.P.find(x=>x.id===s.productId),cov=s.cover||p?.media;
  return `<a class="pcard rv" href="${storyUrl(s)}">${cov?`<div class="pc-i">${pic(cov,s.title,{ws:[480,640,800],sizes:"(max-width:700px) 78vw,30vw",iw:800,ih:533})}</div>`:""}<div class="pc-t"><small>${h([s.house,s.year].filter(Boolean).join(" · ")||"Historia")}${s.videoUrl?" · Con video":""}</small><h3>${h(s.title)}</h3><p>${h(clip(s.inspiration||s.content,140))}</p><span>Leer la historia →</span></div></a>`};
function historias(d,o){
  const bc=[["Inicio","/"],["Historias"]];
  const body=`<main id="main" class="wrap page">${crumbs(bc)}<h1 class="title l">Historias de perfumes</h1><p class="lead">Cada fragancia tiene un origen: una casa, un creador, una inspiración. Acá contamos la historia detrás de los perfumes de Armain, con fotos y videos.</p><div class="pgrid">${d.H.length?d.H.map(s=>storyCard(s,d)).join(""):'<p class="empty">Muy pronto vamos a publicar la primera historia. Volvé a visitarnos.</p>'}</div></main>`;
  return shell({...o,path:"/historias",title:`Historias de perfumes: origen, creadores e inspiración | ${NAME}`,desc:"Descubrí la historia detrás de cada perfume: su casa, su creador, el año de lanzamiento y la inspiración de cada fragancia, con fotos y videos.",ld:[crumbLd(o,bc),{"@context":"https://schema.org","@type":"CollectionPage",name:"Historias de perfumes",url:o.origin+"/historias",inLanguage:"es-AR",mainEntity:{"@type":"ItemList",itemListElement:d.H.map((s,i)=>({"@type":"ListItem",position:i+1,url:o.origin+storyUrl(s),name:s.title}))}}]},body)}
function historia(d,o,s){
  const p=d.P.find(x=>x.id===s.productId),cov=s.cover||p?.media,bc=[["Inicio","/"],["Historias","/historias"],[s.title]],u=storyUrl(s);
  const facts=[["Casa",s.house],["Creador",s.creator],["Año de lanzamiento",s.year],["Inspiración",s.inspiration]].filter(f=>f[1]);
  const body=`<main id="main" class="wrap page">${crumbs(bc)}<article class="post"><header>${s.house?`<small class="eyebrow">${h(s.house)}</small>`:""}<h1>${h(s.title)}</h1><p class="meta"><time datetime="${day(s.created)}">${long(s.created)}</time> · Por ${NAME}</p></header>
${cov?`<div class="cover">${media(cov,s.title,1200,'loading="eager"').replace('loading="lazy"','')}</div>`:""}
${facts.length?`<dl class="facts">${facts.map(f=>`<div><dt>${f[0]}</dt><dd>${h(f[1])}</dd></div>`).join("")}</dl>`:""}
<div class="prose">${md(s.content)}</div>
${videoHtml(s.videoUrl,s.title)}</article>
${p?`<section><h2 class="title">El perfume de esta historia</h2><div id="grid">${card(p,d)}</div></section>`:""}
<p class="center"><a class="btn ghost" href="/historias">Ver todas las historias</a></p></main>`;
  return shell({...o,type:"article",path:u,title:clip(`${s.title} | Historias de perfumes | ${NAME}`,66),desc:clip(s.inspiration||s.content,158),image:cov?img(cov,1200):"",
    ld:[crumbLd(o,bc),{"@context":"https://schema.org","@type":"Article",headline:clip(s.title,110),description:clip(s.inspiration||s.content,200),image:cov?[img(cov,1200)]:undefined,datePublished:new Date(s.created||Date.now()).toISOString(),dateModified:new Date(s.updated||s.created||Date.now()).toISOString(),inLanguage:"es-AR",mainEntityOfPage:o.origin+u,author:{"@type":"Organization",name:NAME,url:o.origin},publisher:{"@type":"Organization",name:NAME,logo:{"@type":"ImageObject",url:o.origin+"/img/icon-512.png"}}}]},body)}

const notFound=(d,o)=>shell({...o,path:"/404",noindex:1,title:"Página no encontrada | "+NAME,desc:"La página que buscás no existe."},`<main id="main" class="wrap page"><h1 class="title">Página no encontrada</h1><p class="center"><a class="btn" href="/">Volver al inicio</a></p></main>`);

function sitemap(d,o){
  const im=m=>m&&m.type!=="video"?img(m,1200):"";
  const u=[["/",day(Math.max(0,...d.P.map(p=>p.updated||p.created||0))||Date.now()),"1.0"],["/blog",day(d.B[0]?.created),"0.7"],["/historias",day(d.H[0]?.created),"0.7"],
    ...d.H.map(s=>[storyUrl(s),day(s.updated||s.created),"0.7",im(s.cover)]),
    ...d.C.map(c=>["/categoria/"+(c.slug||c.id),day(c.updated||c.created),"0.8"]),
    ...d.P.flatMap(p=>[[url(p),day(p.updated||p.created),"0.9",im(p.media)],...(p.lpOn?[["/lp/"+(p.slug||p.id),day(p.updated||p.created),"0.8",im(p.media)]]:[])]),
    ...d.B.map(b=>["/blog/"+(b.slug||b.id),day(b.updated||b.created),"0.7",im(b.cover)])];
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${u.map(([p,m,pr,i])=>`<url><loc>${o.origin}${h(p)}</loc><lastmod>${m}</lastmod><priority>${pr}</priority>${i?`<image:image><image:loc>${h(i)}</image:loc></image:image>`:""}</url>`).join("")}</urlset>`}
const robots=o=>`User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /api/\n\n${["GPTBot","OAI-SearchBot","ChatGPT-User","ClaudeBot","Claude-SearchBot","Claude-User","PerplexityBot","Google-Extended","Applebot-Extended"].map(b=>`User-agent: ${b}\nAllow: /\n`).join("\n")}\nSitemap: ${o.origin}/sitemap.xml\n`;
const llms=(d,o)=>`# ${NAME}\n\n> Perfumería online de Argentina. Fragancias seleccionadas; los pedidos se coordinan por WhatsApp. Sitio en español (es-AR), precios en pesos argentinos (ARS).\n\n## Categorías\n${d.C.map(c=>`- [${c.name}](${o.origin}/categoria/${c.slug||c.id})${c.desc?": "+clip(c.desc,120):""}`).join("\n")}\n\n## Perfumes\n${d.P.map(p=>`- [${p.name}](${o.origin}${url(p)}): ${p.brand?p.brand+". ":""}${money(p.price)}${p.sold?" (vendido)":""}. ${clip(p.desc,140)}`).join("\n")}\n\n## Blog\n${d.B.map(b=>`- [${b.title}](${o.origin}/blog/${b.slug||b.id}): ${clip(b.excerpt||b.content,140)}`).join("\n")}\n\n## Historias de perfumes\n${d.H.map(s=>`- [${s.title}](${o.origin}${storyUrl(s)})${s.house?": "+s.house:""}${s.creator?", creado por "+s.creator:""}${s.year?" ("+s.year+")":""}. ${clip(s.inspiration||s.content,140)}`).join("\n")}\n`;

let CACHE=null,CACHE_T=0;let FALLBACK=null;try{FALLBACK=require("./fallback.json")}catch{}
async function loadAll(){
  if(CACHE&&Date.now()-CACHE_T<600000)return CACHE;
  const [P,C,S,B,H,R,wa]=await Promise.all([...["products","categories","slides","posts"].map(list),list("stories").catch(()=>[]),list("reviews").catch(()=>[]),setting()]);
  CACHE={P:P.sort((a,b)=>(b.created||0)-(a.created||0)),C:C.sort((a,b)=>String(a.name).localeCompare(b.name,"es")),S,B:B.filter(b=>b.published!==false).sort((a,b)=>(b.created||0)-(a.created||0)),H:H.filter(s=>s.published!==false).sort((a,b)=>(b.created||0)-(a.created||0)),R,wa};CACHE_T=Date.now();return CACHE}
module.exports=async(req,res)=>{
  const {r="home",slug=""}=req.query,o={origin:SITE};
  try{
    let d;try{d=await loadAll()}catch(e){d=CACHE||FALLBACK;if(!d)throw e}
    o.short=shortcuts(d.C);o.wa=d.wa;
    const f=(L)=>L.find(x=>x.slug===slug||x.id===slug);let t="text/html; charset=utf-8",code=200,out;
    if(r==="home")out=home(d,o);
    else if(r==="cat"){const c=f(d.C);out=c?category(d,o,c):(code=404,notFound(d,o))}
    else if(r==="product"){const p=f(d.P);out=p?product(d,o,p):(code=404,notFound(d,o))}
    else if(r==="lp"){const p=f(d.P);if(p&&p.lpOn)out=landing(d,o,p);else if(p){res.statusCode=302;res.setHeader("Location",url(p));return res.end()}else{code=404;out=notFound(d,o)}}
    else if(r==="blog")out=blog(d,o);
    else if(r==="historias")out=historias(d,o);
    else if(r==="historia"){const s=f(d.H);out=s?historia(d,o,s):(code=404,notFound(d,o))}
    else if(r==="post"){const b=f(d.B);out=b?post(d,o,b):(code=404,notFound(d,o))}
    else if(r==="debug"){t="application/json; charset=utf-8";out=JSON.stringify({productos:d.P.length,categorias:d.C.length,slides:d.S.map(x=>({titulo:x.title,activo:x.active,imagen:x.media?.url||null,tipo:x.media?.type||null})),articulos:d.B.length,historias:d.H.length,whatsapp:d.wa?"configurado":"falta",tarjetas:d.P.map(p=>({nombre:p.name,etiqueta:eyebrow(p,d),resumen:summary(p)})),grupos:d.C.map(c=>({categoria:c.name,grupo:groupOf(c.name)}))},null,1)}
    else if(r==="sitemap"){t="application/xml; charset=utf-8";out=sitemap(d,o)}
    else if(r==="robots"){t="text/plain; charset=utf-8";out=robots(o)}
    else if(r==="llms"){t="text/plain; charset=utf-8";out=llms(d,o)}
    else{code=404;out=notFound(d,o)}
    res.statusCode=code;res.setHeader("Content-Type",t);
    res.setHeader("Cache-Control",r==="debug"?"no-store":code===200?"public, max-age=0, s-maxage=120,stale-while-revalidate=600, must-revalidate":"public, max-age=0, s-maxage=30, must-revalidate");
    res.end(out);
  }catch(e){console.error(e);res.statusCode=503;if(req.query.r==="debug")return res.end(JSON.stringify({error:String(e.message)}));res.setHeader("Retry-After","60");res.setHeader("Content-Type","text/plain; charset=utf-8");res.end("Servicio no disponible momentáneamente. Reintentá en un minuto.")}
};
