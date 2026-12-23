const C='parseh-v11';
const FILES=['./','index.html','config.js','data-source.js','content-source.js','manifest.webmanifest','data/places.json','data/events.json','data/sirs.json','icons/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='parseh-content').map(x=>caches.delete(x))))));
// داده‌ها اول از شبکه، اگر نبود از حافظه
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 // شیت هرگز از حافظهٔ سرویس‌ورکر داده نمی‌شود؛ وگرنه دادهٔ کهنه به‌جای دادهٔ تازه دیده می‌شود
 if(/(^|\.)(google|googleusercontent)\.com$/.test(new URL(e.request.url).hostname))return;
 e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{});return r}).catch(()=>caches.match(e.request)))});
