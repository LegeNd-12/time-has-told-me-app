// Guarda só as telas do app, para abrir sem internet. Nada do GitHub passa por aqui.
const NOME = 'telas-5';
const TELAS = ['./', 'app.css', 'app.js', 'ajustes.js', 'carteira.js', 'corpo.js', 'github.js', 'hoje.js', 'ler.js', 'tela.js', 'icone.png', 'manifest.webmanifest'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(NOME).then((c) => c.addAll(TELAS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // A rede primeiro, para receber versões novas; o guardado só quando ela falta.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(NOME).then((c) => c.put(e.request, copia))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
