// Renderiza en el servidor (Vercel) todas las páginas públicas leyendo Firestore por REST.
// Así Google y las IAs reciben HTML completo, sin depender de JavaScript.
const PID="armain-130f2",KEY="AIzaSyBnkKP1Phnibv4Hm1EvSz1Iza5ZZ7lReR4",NAME="Armain Perfumería";const SITE=(process.env.SITE_URL||"https://www.armainperfumeria.com").replace(/\/$/,"");let VER="0";try{VER=require("../version.json").v}catch{}
const DB=`https://firestore.googleapis.com/v1/projects/${PID}/databases/(default)/documents`;
const dec=v=>{const k=Object.keys(v)[0],x=v[k];return k==="arrayValue"?(x.values||[]).map(dec):k==="mapValue"?obj(x.fields):k==="nullValue"?null:["integerValue","doubleValue"].includes(k)?+x:x};
const obj=f=>Object.fromEntries(Object.entries(f||{}).map(([k,v])=>[k,dec(v)]));
async function list(col){const out=[];let tok="";do{const r=await fetch(`${DB}/${col}?pageSize=300&key=${KEY}${tok?"&pageToken="+tok:""}`);if(!r.ok)throw new Error(col+" "+r.status);const j=await r.json();(j.documents||[]).forEach(d=>out.push({id:d.name.split("/").pop(),...obj(d.fields)}));tok=j.nextPageToken}while(tok);return out}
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
const card=p=>`<article class="card${p.sold?" sold":""}" data-name="${h((p.name+" "+(p.brand||"")).toLowerCase())}" data-cats="${h((p.cats||[]).join(" "))}"><a class="ph" href="${url(p)}" aria-label="${h(p.name)}">${media(p.media,p.name,600)}${p.sold?'<span class="ribbon">Vendido</span>':""}</a><div class="in">${p.brand?`<small>${h(p.brand)}</small>`:""}<h3><a href="${url(p)}">${h(p.name)}</a></h3>${p.desc?`<p>${h(p.desc)}</p>`:""}<div class="pr"><b>${money(p.price)}</b>${p.sold?'<span class="btn sm off">Vendido</span>':addBtn(p,"sm","Agregar")}</div></div></article>`;
const pcard=b=>`<a class="pcard rv" href="/blog/${b.slug||b.id}">${b.cover?`<div class="pc-i">${media(b.cover,b.title,600)}</div>`:""}<div class="pc-t"><small>${long(b.created)}</small><h3>${h(b.title)}</h3><p>${h(clip(b.excerpt||b.content,140))}</p><span>Leer artículo →</span></div></a>`;
const swash='<svg class="swash" viewBox="0 0 300 40" aria-hidden="true"><path d="M4 8c60 36 232 36 292 0"/></svg>';

function shell(o,body){
  const c=o.origin+o.path,og=o.image||o.origin+"/img/icon-512.png";
  return `<!doctype html><html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="google-site-verification" content="q6SzJW_7IKOkQlrDRTAA5droj8VOcTDpRnDJ9mG3C_c" />
<title>${h(o.title)}</title><meta name="description" content="${h(o.desc)}">
<meta name="robots" content="${o.noindex?"noindex,nofollow":"index,follow,max-image-preview:large,max-snippet:-1"}">
<link rel="canonical" href="${c}"><link rel="alternate" hreflang="es-AR" href="${c}"><link rel="alternate" hreflang="x-default" href="${c}">
<meta name="app-version" content="${VER}"><meta name="geo.region" content="AR"><meta name="theme-color" content="#2b3f58">
<meta property="og:type" content="${o.type||"website"}"><meta property="og:site_name" content="${NAME}"><meta property="og:locale" content="es_AR"><meta property="og:title" content="${h(o.title)}"><meta property="og:description" content="${h(o.desc)}"><meta property="og:url" content="${c}"><meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${h(o.title)}"><meta name="twitter:description" content="${h(o.desc)}"><meta name="twitter:image" content="${og}">
<script>document.documentElement.className="js"</script><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/img/icon-192.png"><link rel="apple-touch-icon" href="/img/icon-192.png">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Jost:wght@300;400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css?v=${VER}"><link rel="stylesheet" href="/css/pages.css?v=${VER}">
${(o.ld||[]).filter(Boolean).map(ld).join("")}</head>
<body class="${o.cls||""}"><div id="splash"><img src="/img/logo.png" alt=""></div>
<header id="top"${o.home?"":' class="solid"'}><a class="brand" href="/"><img src="/img/logo.png" alt="${NAME}" width="146" height="78"></a>
<nav aria-label="Principal"><a href="/#catalogo">Perfumes</a><a href="/blog">Blog</a><a href="/#nosotros">Nosotros</a></nav>
<div class="acts"><button id="install" class="ico soft" title="Instalar app" aria-label="Instalar app"><svg viewBox="0 0 24 24"><path d="M12 4v10m0 0l-4-4m4 4l4-4M5 19h14"/></svg></button>
<button id="cartBtn" class="ico" aria-label="Abrir carrito"><svg viewBox="0 0 24 24"><path d="M6 8h12l-1 12H7L6 8zm3 0a3 3 0 016 0"/></svg><span id="count">0</span></button></div></header>
${body}
<footer><img src="/img/logo.png" alt="${NAME}" width="140" height="75"><nav aria-label="Pie">${o.cats.map(c=>`<a href="/categoria/${c.slug||c.id}">${h(c.name)}</a>`).join("")}<a href="/blog">Blog</a></nav><p>© ${new Date().getFullYear()} ${NAME} · <a href="/admin.html" class="quiet" rel="nofollow">Acceso</a></p></footer>
<div id="veil"></div><aside id="drawer" aria-label="Carrito"><div class="dh"><h3>Tu carrito</h3><button id="closeCart" class="ico" aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div id="items"></div>
<div class="df"><div class="total"><span>Total</span><b id="total">$ 0</b></div><form id="co" autocomplete="on"><input name="nombre" placeholder="Nombre y apellido" required autocomplete="name"><input name="direccion" placeholder="Dirección de entrega (calle, número, ciudad)" required autocomplete="street-address"><input name="whatsapp" type="tel" placeholder="Tu WhatsApp (con código de área)" required autocomplete="tel"><button class="btn" type="submit">Finalizar pedido por WhatsApp</button></form></div></aside>
<div id="toast" role="status"></div><script type="module" src="/js/store.js?v=${VER}"></script></body></html>`}

const crumbs=a=>`<nav class="crumbs" aria-label="Migas de pan">${a.map(([t,u],i)=>u?`<a href="${u}">${h(t)}</a>`:`<span aria-current="page">${h(t)}</span>`).join(" › ")}</nav>`;
const crumbLd=(o,a)=>({"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:a.map(([t,u],i)=>({"@type":"ListItem",position:i+1,name:t,...(u?{item:o.origin+u}:{})}))});

/* ---------- páginas ---------- */
function home(d,o){
  const sl=d.S.filter(s=>s.active!==false).sort((a,b)=>a.created-b.created);
  const S=sl.length?sl:[{title:"El arte de la perfumería",subtitle:"Fragancias que cuentan tu historia"}];
  const hero=S.map((s,i)=>`<div class="slide${i?"":" on"}"${s.media?` style="--bg:url('${h(img(s.media,600))}')"`:""}>${s.media?(s.media.type==="video"?`<video src="${vid(s.media)}" poster="${img(s.media,1600)}" muted loop playsinline ${i?"":"autoplay"}></video>`:`<img src="${img(s.media,1600)}" alt="${h(s.title)}">`):""}<div class="cap">${swash}<h2>${h(s.title)}</h2>${s.subtitle?`<p>${h(s.subtitle)}</p>`:""}<a class="btn" href="#catalogo">Ver colección</a></div></div>`).join("");
  const used=d.C.filter(c=>d.P.some(p=>(p.cats||[]).includes(c.id)));
  const body=`<h1 class="sr">${NAME}: perfumes y fragancias en Argentina</h1><section id="hero" aria-label="Destacados"${sl.length?"":" data-fallback"}>${hero}</section>
<main class="wrap"><section id="catalogo"><h2 class="title">Nuestra colección</h2>
${used.length?`<div class="chips" role="group" aria-label="Categorías"><button class="chip on" data-cat="">Todos</button>${used.map(c=>`<button class="chip" data-cat="${h(c.id)}">${h(c.name)}</button>`).join("")}</div>`:""}
<div class="search"><input id="q" type="search" placeholder="Buscar una fragancia o marca" aria-label="Buscar"></div>
<div id="grid">${d.P.length?d.P.map(card).join(""):'<p class="empty">Muy pronto vas a ver acá nuestra colección.</p>'}</div><p id="none" class="empty" hidden>No encontramos esa fragancia.</p></section>
${d.B.length?`<section class="blogsec"><h2 class="title">Del blog</h2><div class="pgrid">${d.B.slice(0,3).map(pcard).join("")}</div><p class="center"><a class="btn ghost" href="/blog">Ver todos los artículos</a></p></section>`:""}
<section id="nosotros">${swash.replace('class="swash"','class="swash on"')}<h2 class="title">Una fragancia es una firma</h2><p>En Armain seleccionamos perfumes que dejan huella. Elegís tu fragancia desde acá y coordinamos el pedido directamente por WhatsApp: simple, cercano y personalizado.</p></section></main>`;
  const org={"@context":"https://schema.org","@type":"Organization",name:NAME,url:o.origin,logo:o.origin+"/img/icon-512.png",areaServed:{"@type":"Country",name:"Argentina"}};
  const web={"@context":"https://schema.org","@type":"WebSite",name:NAME,url:o.origin,inLanguage:"es-AR"};
  const il={"@context":"https://schema.org","@type":"ItemList",itemListElement:d.P.slice(0,30).map((p,i)=>({"@type":"ListItem",position:i+1,url:o.origin+url(p),name:p.name}))};
  return shell({...o,home:1,path:"/",title:`${NAME} | Perfumes y fragancias en Argentina`,desc:"Descubrí la colección de perfumes de Armain Perfumería: fragancias seleccionadas y pedidos simples por WhatsApp, con atención personalizada en Argentina.",image:S[0].media?img(S[0].media,1200):"",ld:[org,web,il]},body)}

function category(d,o,c){
  const L=d.P.filter(p=>(p.cats||[]).includes(c.id)),bc=[["Inicio","/"],[c.name]];
  const body=`<main class="wrap page">${crumbs(bc)}<h1 class="title l">${h(c.name)}</h1>${c.desc?`<div class="prose lead">${md(c.desc)}</div>`:""}<div id="grid">${L.length?L.map(card).join(""):'<p class="empty">Pronto sumaremos fragancias a esta categoría.</p>'}</div></main>`;
  return shell({...o,path:"/categoria/"+(c.slug||c.id),title:`${c.name} | Perfumes en ${NAME}`,desc:clip(c.desc||`Explorá nuestra selección de perfumes de ${c.name}. Fragancias elegidas por Armain Perfumería, con pedido simple por WhatsApp.`,158),
    ld:[crumbLd(o,bc),{"@context":"https://schema.org","@type":"CollectionPage",name:c.name,url:o.origin+"/categoria/"+(c.slug||c.id),inLanguage:"es-AR",mainEntity:{"@type":"ItemList",itemListElement:L.map((p,i)=>({"@type":"ListItem",position:i+1,url:o.origin+url(p),name:p.name}))}}]},body)}

const prodLd=(o,p)=>({"@context":"https://schema.org","@type":"Product","@id":o.origin+url(p)+"#product",url:o.origin+url(p),name:p.name,image:[img(p.media,1200)],description:clip(p.desc||`${p.name}${p.brand?" de "+p.brand:""}, disponible en ${NAME}.`,300),sku:p.id,brand:{"@type":"Brand",name:p.brand||NAME},offers:{"@type":"Offer",url:o.origin+url(p),priceCurrency:"ARS",price:+p.price||0,priceValidUntil:day(Date.now()+365*864e5),availability:p.sold?"https://schema.org/SoldOut":"https://schema.org/InStock",itemCondition:"https://schema.org/NewCondition",seller:{"@type":"Organization",name:NAME}}});

function product(d,o,p){
  const pc=d.C.filter(c=>(p.cats||[]).includes(c.id)),rel=d.P.filter(x=>x.id!==p.id&&(x.cats||[]).some(c=>(p.cats||[]).includes(c))).slice(0,4);
  const posts=d.B.filter(b=>(b.products||[]).includes(p.id)).slice(0,3),f=faqs(p.lpFaq),bc=[["Inicio","/"],...(pc[0]?[[pc[0].name,"/categoria/"+(pc[0].slug||pc[0].id)]]:[]),[p.name]];
  const body=`<main class="wrap page">${crumbs(bc)}<article class="pdp"><div class="pdp-m">${media(p.media,p.name,1000,p.media?.type==="video"?"autoplay controls":"")}${p.sold?'<span class="ribbon big">Vendido</span>':""}</div>
<div class="pdp-i">${p.brand?`<small class="eyebrow">${h(p.brand)}</small>`:""}<h1>${h(p.name)}</h1><p class="price">${money(p.price)}</p>
${p.sold?'<p class="soldmsg">Este perfume ya fue vendido. Mirá otras fragancias de la colección.</p>':addBtn(p,"big","Agregar al carrito")}
${p.desc?`<div class="prose">${md(p.desc)}</div>`:""}
${pc.length?`<p class="tags">${pc.map(c=>`<a href="/categoria/${c.slug||c.id}">${h(c.name)}</a>`).join("")}</p>`:""}
${p.lpOn?`<a class="lp-more" href="/lp/${p.slug||p.id}">Ver presentación del perfume →</a>`:""}</div></article>
${faqHtml(f)}${posts.length?`<section><h2 class="title">Leé más sobre este perfume</h2><div class="pgrid">${posts.map(pcard).join("")}</div></section>`:""}
${rel.length?`<section><h2 class="title">También te puede gustar</h2><div id="grid">${rel.map(card).join("")}</div></section>`:""}</main>`;
  return shell({...o,type:"product",path:url(p),title:clip(`${p.name}${p.brand?" – "+p.brand:""} | ${NAME}`,66),desc:clip(`${p.name}${p.brand?" de "+p.brand:""} a ${money(p.price)}${p.sold?" (vendido)":""}. ${p.desc||"Comprá en "+NAME+" con pedido simple por WhatsApp."}`,158),image:img(p.media,1200),ld:[prodLd(o,p),crumbLd(o,bc),faqLd(f)]},body)}

function landing(d,o,p){
  const B=lines(p.lpBenefits),f=faqs(p.lpFaq),notes=[["Notas de salida",p.lpTop],["Notas de corazón",p.lpHeart],["Notas de fondo",p.lpBase]].filter(n=>n[1]);
  const buy=p.sold?'<span class="btn big off">Vendido</span>':addBtn(p,"big",h(p.lpCta||"Quiero este perfume"));
  const body=`<main class="lp"><section class="lp-hero"><div class="wrap lp-grid"><div class="lp-t">${p.brand?`<span class="eyebrow">${h(p.brand)}</span>`:""}<h1>${h(p.lpTitle||p.name)}</h1>${p.lpSub?`<p class="lead">${h(p.lpSub)}</p>`:""}<div class="lp-buy"><b class="lp-price">${money(p.price)}</b>${buy}</div><a class="lp-more" href="${url(p)}">Ver ficha completa →</a></div>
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
  const body=`<main class="wrap page">${crumbs(bc)}<h1 class="title l">Blog de perfumería</h1><p class="lead">Guías, consejos y novedades para elegir, usar y disfrutar tus fragancias.</p><div class="pgrid">${d.B.length?d.B.map(pcard).join(""):'<p class="empty">Pronto vamos a publicar nuestros primeros artículos.</p>'}</div></main>`;
  return shell({...o,path:"/blog",title:`Blog de perfumes: guías y consejos | ${NAME}`,desc:"Guías, consejos y novedades sobre perfumes y fragancias para elegir, usar y conservar tu perfume ideal. Blog de Armain Perfumería.",ld:[crumbLd(o,bc),{"@context":"https://schema.org","@type":"Blog",name:`Blog de ${NAME}`,url:o.origin+"/blog",inLanguage:"es-AR"}]},body)}

function post(d,o,b){
  const rel=(b.products||[]).map(id=>d.P.find(p=>p.id===id)).filter(Boolean),bc=[["Inicio","/"],["Blog","/blog"],[b.title]],u="/blog/"+(b.slug||b.id);
  const body=`<main class="wrap page">${crumbs(bc)}<article class="post"><header><h1>${h(b.title)}</h1><p class="meta"><time datetime="${day(b.created)}">${long(b.created)}</time> · Por ${NAME}</p></header>${b.cover?`<div class="cover">${media(b.cover,b.title,1200,'loading="eager"').replace('loading="lazy"','')}</div>`:""}<div class="prose">${md(b.content)}</div></article>
${rel.length?`<section><h2 class="title">Perfumes mencionados</h2><div id="grid">${rel.map(card).join("")}</div></section>`:""}</main>`;
  return shell({...o,type:"article",path:u,title:clip(`${b.title} | ${NAME}`,66),desc:clip(b.excerpt||b.content,158),image:b.cover?img(b.cover,1200):"",
    ld:[crumbLd(o,bc),{"@context":"https://schema.org","@type":"BlogPosting",headline:clip(b.title,110),description:clip(b.excerpt||b.content,200),image:b.cover?[img(b.cover,1200)]:undefined,datePublished:new Date(b.created||Date.now()).toISOString(),dateModified:new Date(b.updated||b.created||Date.now()).toISOString(),inLanguage:"es-AR",mainEntityOfPage:o.origin+u,author:{"@type":"Organization",name:NAME,url:o.origin},publisher:{"@type":"Organization",name:NAME,logo:{"@type":"ImageObject",url:o.origin+"/img/icon-512.png"}}}]},body)}

const notFound=(d,o)=>shell({...o,path:"/404",noindex:1,title:"Página no encontrada | "+NAME,desc:"La página que buscás no existe."},`<main class="wrap page"><h1 class="title">Página no encontrada</h1><p class="center"><a class="btn" href="/">Volver al inicio</a></p></main>`);

function sitemap(d,o){
  const im=m=>m&&m.type!=="video"?img(m,1200):"";
  const u=[["/",day(Math.max(0,...d.P.map(p=>p.updated||p.created||0))||Date.now()),"1.0"],["/blog",day(d.B[0]?.created),"0.7"],
    ...d.C.map(c=>["/categoria/"+(c.slug||c.id),day(c.updated||c.created),"0.8"]),
    ...d.P.flatMap(p=>[[url(p),day(p.updated||p.created),"0.9",im(p.media)],...(p.lpOn?[["/lp/"+(p.slug||p.id),day(p.updated||p.created),"0.8",im(p.media)]]:[])]),
    ...d.B.map(b=>["/blog/"+(b.slug||b.id),day(b.updated||b.created),"0.7",im(b.cover)])];
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${u.map(([p,m,pr,i])=>`<url><loc>${o.origin}${h(p)}</loc><lastmod>${m}</lastmod><priority>${pr}</priority>${i?`<image:image><image:loc>${h(i)}</image:loc></image:image>`:""}</url>`).join("")}</urlset>`}
const robots=o=>`User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /api/\n\n${["GPTBot","OAI-SearchBot","ChatGPT-User","ClaudeBot","Claude-SearchBot","Claude-User","PerplexityBot","Google-Extended","Applebot-Extended"].map(b=>`User-agent: ${b}\nAllow: /\n`).join("\n")}\nSitemap: ${o.origin}/sitemap.xml\n`;
const llms=(d,o)=>`# ${NAME}\n\n> Perfumería online de Argentina. Fragancias seleccionadas; los pedidos se coordinan por WhatsApp. Sitio en español (es-AR), precios en pesos argentinos (ARS).\n\n## Categorías\n${d.C.map(c=>`- [${c.name}](${o.origin}/categoria/${c.slug||c.id})${c.desc?": "+clip(c.desc,120):""}`).join("\n")}\n\n## Perfumes\n${d.P.map(p=>`- [${p.name}](${o.origin}${url(p)}): ${p.brand?p.brand+". ":""}${money(p.price)}${p.sold?" (vendido)":""}. ${clip(p.desc,140)}`).join("\n")}\n\n## Blog\n${d.B.map(b=>`- [${b.title}](${o.origin}/blog/${b.slug||b.id}): ${clip(b.excerpt||b.content,140)}`).join("\n")}\n`;

module.exports=async(req,res)=>{
  const {r="home",slug=""}=req.query,o={origin:SITE};
  try{
    const [P,C,S,B]=await Promise.all(["products","categories","slides","posts"].map(list));
    const d={P:P.sort((a,b)=>(b.created||0)-(a.created||0)),C:C.sort((a,b)=>String(a.name).localeCompare(b.name,"es")),S,B:B.filter(b=>b.published!==false).sort((a,b)=>(b.created||0)-(a.created||0))};o.cats=d.C;
    const f=(L)=>L.find(x=>x.slug===slug||x.id===slug);let t="text/html; charset=utf-8",code=200,out;
    if(r==="home")out=home(d,o);
    else if(r==="cat"){const c=f(d.C);out=c?category(d,o,c):(code=404,notFound(d,o))}
    else if(r==="product"){const p=f(d.P);out=p?product(d,o,p):(code=404,notFound(d,o))}
    else if(r==="lp"){const p=f(d.P);if(p&&p.lpOn)out=landing(d,o,p);else if(p){res.statusCode=302;res.setHeader("Location",url(p));return res.end()}else{code=404;out=notFound(d,o)}}
    else if(r==="blog")out=blog(d,o);
    else if(r==="post"){const b=f(d.B);out=b?post(d,o,b):(code=404,notFound(d,o))}
    else if(r==="debug"){t="application/json; charset=utf-8";out=JSON.stringify({productos:d.P.length,categorias:d.C.length,slides:d.S.map(x=>({titulo:x.title,activo:x.active,imagen:x.media?.url||null,tipo:x.media?.type||null})),articulos:d.B.length},null,1)}
    else if(r==="sitemap"){t="application/xml; charset=utf-8";out=sitemap(d,o)}
    else if(r==="robots"){t="text/plain; charset=utf-8";out=robots(o)}
    else if(r==="llms"){t="text/plain; charset=utf-8";out=llms(d,o)}
    else{code=404;out=notFound(d,o)}
    res.statusCode=code;res.setHeader("Content-Type",t);
    res.setHeader("Cache-Control",r==="debug"?"no-store":code===200?"public, max-age=0, s-maxage=5, must-revalidate":"public, max-age=0, s-maxage=30, must-revalidate");
    res.end(out);
  }catch(e){console.error(e);res.statusCode=503;if(req.query.r==="debug")return res.end(JSON.stringify({error:String(e.message)}));res.setHeader("Retry-After","60");res.setHeader("Content-Type","text/plain; charset=utf-8");res.end("Servicio no disponible momentáneamente. Reintentá en un minuto.")}
};
