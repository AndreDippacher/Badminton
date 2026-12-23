const CACHE="badminton-v83";
const FILES=["./","index.html","zaehler.html","lib/qrcode.min.js","lib/jsQR.min.js","lib/zettel.js","lib/ziffern-modell.js","lib/spielbogen.pdf","lib/spielbogen_tt.pdf","betreuer.html","meldebogen-vorlage.html","handbuch.html","rechtliches.html","version.js","ballspiele/","ballspiele/index.html","ballspiele/feld.html","ballspiele/betreuer.html","ballspiele/handbuch.html","ballspiele/rechtliches.html"];
self.addEventListener("install",e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())); });
self.addEventListener("activate",e=>{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&!x.startsWith("ballspiele-")).map(x=>caches.delete(x)))).then(()=>self.clients.claim())); });
// Netz zuerst (immer aktuelle Version), ohne Netz aus dem Speicher
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET") return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{ const cp=r.clone(); caches.open(CACHE).then(c=>c.put(e.request,cp)); return r; })
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("index.html"))));
});
