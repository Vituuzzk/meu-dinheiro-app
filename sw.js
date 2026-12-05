// Service worker simples do Meu Dinheiro v3.74.0 — só arquivos locais.
const CACHE = 'meu-dinheiro-v3740';
const ARQUIVOS = ['index.html', 'app.js', 'manifest.json', 'icon.svg', 'icon-maskable.svg', 'css/style.css', 'css/dark-theme.css', 'exportar.js', 'script.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)).catch(() => {}); return res; }).catch(() => caches.match('index.html'))));
});
