// Service worker: guarda uma cópia do app no celular para funcionar sem internet.
// Com internet ele busca a versão mais nova; sem internet (ou sinal ruim) usa a cópia.
const CACHE = 'meu-treino-v2';
const ARQUIVOS = [
  './', 'index.html', 'style.css', 'streak.js', 'graficos.js', 'app.js', 'manifest.webmanifest',
  'icone-192.png', 'icone-512.png', 'icone-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('meu-treino-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  const daRede = fetch(url.href, { cache: 'no-cache' }).then(async (r) => {
    if (r.ok) {
      const copia = r.clone();
      const c = await caches.open(CACHE);
      await c.put(url.origin + url.pathname, copia);
    }
    return r;
  });
  e.waitUntil(daRede.catch(() => {}));

  e.respondWith((async () => {
    const guardado = await caches.match(url.origin + url.pathname, { cacheName: CACHE });
    if (!guardado) return daRede;
    const espera = new Promise((ok) => setTimeout(() => ok(guardado), 2500));
    return Promise.race([daRede.then((r) => (r.ok ? r : guardado)).catch(() => guardado), espera]);
  })());
});
