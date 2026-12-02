/* Pulse – service worker */
const DB = 'pulse', STORE = 'inbox';
function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function save(item) {
  const d = await db();
  await new Promise(r => { const t = d.transaction(STORE, 'readwrite'); t.objectStore(STORE).add(item); t.oncomplete = r; });
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (_) { data = { title: 'Pulse', body: e.data ? e.data.text() : '' }; }
  const title = data.title || 'Pulse';
  const body = data.body || '';
  e.waitUntil(Promise.all([
    save({ title, body, ts: Date.now() }),
    self.registration.showNotification(title, {
      body, icon: 'icon-192.png', badge: 'badge.png', tag: data.tag || undefined,
      renotify: !!data.tag, requireInteraction: !!data.sticky, data: { url: './' }
    }),
    self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.postMessage('refresh')))
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
