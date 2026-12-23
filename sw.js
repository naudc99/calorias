const V="diario-v90";
const ZX="https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";
const PRE=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-192.png","icon-maskable-512.png","icon.svg","favicon.ico","apple-touch-icon.png"];
const CDN=["fonts.googleapis.com","fonts.gstatic.com","cdn.jsdelivr.net"];
const FIJOS=["fonts.gstatic.com","cdn.jsdelivr.net"]; // versionados: no cambian, no hace falta revalidarlos
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(V).then(async c=>{
    await Promise.all(PRE.map(u=>c.add(u).catch(()=>{})));
    try{const r=await fetch(new Request(ZX,{mode:"cors"}));if(r.ok)await c.put(ZX,r)}catch(err){} // el escáner funcionará sin conexión
  }));
  // No se activa sola: la página muestra «Hay una versión nueva» y el usuario decide cuándo actualizar
});
self.addEventListener("message",e=>{if(e.data==="skip")self.skipWaiting()});
self.addEventListener("activate",e=>e.waitUntil(
  caches.keys().then(k=>Promise.all(k.filter(n=>n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())
));
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.hostname.includes("openfoodfacts"))return;
  // Navegación: primero red; sin conexión, la copia guardada (también con ?source=pwa)
  if(r.mode==="navigate"){
    e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(V).then(c=>c.put("index.html",y))}return x})
      .catch(()=>caches.match("index.html").then(x=>x||caches.match("./"))));
    return;
  }
  const same=u.origin===location.origin;
  if(!same&&!CDN.includes(u.hostname))return;
  e.respondWith((async()=>{
    const c=await caches.open(V),hit=await c.match(r);
    if(hit&&FIJOS.includes(u.hostname))return hit; // caché primero, sin repetir la petición
    const net=fetch(same?r:new Request(r.url,{mode:"cors"})).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    return (await net)||Response.error();
  })());
});
