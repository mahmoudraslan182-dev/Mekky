const C='masar-2.0.0',FILES=['./','index.html','style.css','logic.js','app.js','settings.json','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(async()=>{if(await caches.has('masar-1'))self.skipWaiting()})));
self.addEventListener('message',e=>{if(e.data==='update')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('masar-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.open(C).then(async c=>await c.match(e.request)||fetch(e.request).then(r=>{if(/fonts\.(googleapis|gstatic)/.test(e.request.url))c.put(e.request,r.clone());return r})))});
