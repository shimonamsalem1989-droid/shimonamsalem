// שומר עותק של האפליקציה כדי שתיפתח מהר וגם בלי רשת. הנתונים עצמם מגיעים מ-Firebase.
const C = 'amsalem-v29';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html', 'firebase-config.js', 'manifest.webmanifest', 'icon-192.png']).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // ספריות Firebase וגופנים: מהמטמון קודם, כדי שהאפליקציה תיפתח גם בלי קליטה
  if (/^(www\.gstatic\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname) && !u.pathname.includes('/channel')) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; })));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./'))));
});
// לחיצה על התראה פותחת את האפליקציה
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => { for (const c of cs) if ('focus' in c) return c.focus(); return self.clients.openWindow('./'); })); });
// התראה שמגיעה מהשרת גם כשהאפליקציה סגורה
self.addEventListener('push', e => { let d = {}; try { d = e.data ? e.data.json() : {}; } catch(err){ d = {body: e.data && e.data.text()}; } e.waitUntil(self.registration.showNotification(d.title || 'אמסלם משימות', {body: d.body || '', tag: d.tag || undefined, icon: 'icon-192.png', badge: 'icon-192.png', requireInteraction: true, vibrate: [300, 150, 300], lang: 'he', dir: 'rtl'})); });
