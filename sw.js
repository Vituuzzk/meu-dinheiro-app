// Service worker simples do Meu Dinheiro v3.76.0 — só arquivos locais.
const CACHE = 'meu-dinheiro-v3760';
const ARQUIVOS = ['index.html', 'app.js', 'manifest.json', 'icon.svg', 'icon-maskable.svg', 'css/style.css', 'css/dark-theme.css', 'exportar.js', 'script.js', 'assets/bancos/18236120.svg', 'assets/bancos/00360305.svg', 'assets/bancos/00000000.svg', 'assets/bancos/60746948.svg', 'assets/bancos/60701190.svg', 'assets/bancos/90400888.svg', 'assets/bancos/00416968.svg', 'assets/bancos/30306294.svg', 'assets/bancos/31872495.svg', 'assets/bancos/10573521.svg', 'assets/bancos/22896431.svg', 'assets/bancos/20855875.svg', 'assets/bancos/92894922.svg', 'assets/bancos/58160789.svg', 'assets/bancos/02038232.svg', 'assets/bancos/01181521.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)).catch(() => {}); return res; }).catch(() => caches.match('index.html'))));
});
