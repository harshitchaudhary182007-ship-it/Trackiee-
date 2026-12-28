
const version='trackiee-1798390749861'
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(["./","index.html","lake.png","climb.png","alpine.png","friends.png","192.png","512.png","app.webmanifest","assets/index-B408-aow.js","assets/index-dbpwPvjD.css"])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('trackiee-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>e.respondWith(caches.open(version).then(c=>c.match(e.request,{ignoreVary:true})).then(r=>r||fetch(e.request)))
