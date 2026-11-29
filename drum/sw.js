// コードナビ ドラム service worker（drum/ の中だけを管理する。ギター版の sw.js とは別）
const V = 'drumnavi-ed4e2159b1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'sounds/drums.json'];
const BASE = new URL('./', self.registration.scope).pathname;
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
// 自分（drumnavi-）の古いキャッシュだけ消す。chordnavi- には触らない
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('drumnavi-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (r.mode === 'navigate') {
    if (!u.pathname.startsWith(BASE)) return;
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(ca => ca.put('./', c)); } return res; }).catch(() => caches.match('./', {ignoreSearch:true})));
    return;
  }
  if ((u.origin === location.origin && u.pathname.startsWith(BASE)) || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V).then(ca => ca.put(r, c)); } return res; })));
  }
});
