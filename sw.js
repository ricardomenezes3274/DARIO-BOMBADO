// Service worker: guarda uma cópia completa do app no celular para funcionar sem internet.
// Cada versão (número em versao.js) é baixada inteira antes de entrar no lugar da antiga,
// então nunca se misturam arquivos de versões diferentes.
// Seus treinos NÃO ficam aqui: ficam no localStorage, que este arquivo nem consegue acessar.
importScripts('versao.js');
const CACHE = 'meu-treino-v' + self.VERSAO;
const ARQUIVOS = [
  './', 'index.html', 'style.css', 'manifest.webmanifest', 'manifest-iphone.webmanifest', 'nuvem.js', 'sync.js', 'versao.js',
  'unidades.js', 'streak.js', 'graficos.js', 'corridas.js', 'recordes.js', 'medalhas.js',
  'resumo.js', 'compartilhar.js', 'alternativas.js', 'compartilhado.js', 'treino.js', 'app.js',
  'icone-192.png', 'icone-512.png', 'icone-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })));
    if (await caches.has('meu-treino-v2')) await self.skipWaiting(); // a versão 2.0 não sabia pedir a troca
  })());
});

// O app pede a troca quando você toca em "Atualizar"
self.addEventListener('message', (e) => { if (e.data === 'trocar') self.skipWaiting(); });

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
  e.respondWith(caches.match(url.origin + url.pathname, { cacheName: CACHE }).then((r) => r || fetch(e.request)));
});
