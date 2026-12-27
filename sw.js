// يحفظ المنصة على الهاتف لتعمل دون إنترنت، ويجلب أحدث نسخة كلما توفر الاتصال
const CACHE = 'flu-app-v1';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('flu-app-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const name = url.pathname.slice(scope.pathname.length);
  const key = name === '' || name === 'index.html' ? './' : name;
  if (!FILES.includes(key)) return;
  const saved = () => caches.open(CACHE).then(c => c.match(key));
  const fresh = fetch(e.request).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  // إذا كان الاتصال بطيئًا (أكثر من 4 ثوانٍ) تُعرض النسخة المحفوظة
  const slow = new Promise(done => setTimeout(done, 4000)).then(saved).then(r => r || fresh);
  e.respondWith(Promise.race([fresh, slow]).catch(async () => (await saved()) || Response.error()));
});
