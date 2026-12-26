const C="vfr-cards-v25";
const FILES=["./","index.html","manifest.webmanifest","icon-180.png","icon-512.png",
 "img/chevrons.jpg","img/demarcation.jpg","img/displaced.jpg","img/emas.jpg","img/airspace.png","img/tbl-vfrmin.png","img/tbl-cruise.png","img/flyway.jpg","img/corridor.png","img/transition.jpg","img/heliroute.jpg","img/sfra.jpg","img/enhanced-cl.jpg","img/hold-ils.png","img/hold-rwy.png","img/hold-twy.png","img/nonmovement.png","img/papi.png","img/pvasi.png","img/relocated.jpg","img/rwy-npi-visual.png","img/rwy-precision.png","img/sign-15-33.jpg","img/sign-33.jpg","img/sign-dir.jpg","img/sign-dirarray.png","img/sign-drs.png","img/sign-ils.jpg","img/sign-ilsbdy.jpg","img/sign-noentry.jpg","img/sign-rwybdy.jpg","img/sign-rwyloc.jpg","img/sign-twyloc.jpg","img/tricolor.png","img/twy-edge.png","img/vasi2.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;
 const u=new URL(e.request.url),same=u.origin===location.origin;
 // The page itself: network first, so updates show up right away; cached copy when offline.
 if(e.request.mode==="navigate"||(same&&/\/(index\.html)?$/.test(u.pathname))){
  e.respondWith(fetch(e.request).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put("index.html",cp))}return res})
   .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("index.html"))));return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok&&same){const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp))}return res}).catch(()=>caches.match("index.html"))))});
