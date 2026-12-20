const V="armain-v3";
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(["/","/css/style.css","/css/pages.css","/js/store.js","/js/cart.js","/js/firebase.js","/img/logo.png"]).catch(()=>{})));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))));self.clients.claim()});
// red primero (siempre ves lo último); sin conexión usa la copia guardada
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==location.origin||u.pathname.startsWith("/admin")||u.pathname.startsWith("/api"))return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r)))});
