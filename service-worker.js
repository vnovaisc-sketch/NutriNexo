/* Atualize o número da versão quando alterar os recursos pré-armazenados. */
const CACHE_NAME = 'nutrinexo-static-v1.0.2';
const STATIC_FILES = [
  './',
  './index.html',
  './privacidade.html',
  './404.html',
  './manifest.webmanifest',
  './favicon.svg',
  './og-image.png',
  './robots.txt',
  './sitemap.xml',
  './css/style.css',
  './css/fonts/manrope-latin-wght-normal.woff2',
  './css/fonts/dm-sans-latin-wght-normal.woff2',
  './js/app.js',
  './js/comuns.js',
  './js/roteador.js',
   './js/cenarios.js',
'./data/cenarios.json',
   './data/evidencias.json',
  './js/busca.js',
  './js/biblioteca.js',
  './js/calculadoras.js',
  './js/exames.js',
  './js/triagens.js',
  './js/acido-base.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

const scopedUrl = relativePath => new URL(relativePath, self.registration.scope).href;
const appIndexUrl = scopedUrl('./index.html');

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const resources = STATIC_FILES.map(scopedUrl);
    await cache.addAll(resources);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith('nutrinexo-static-') && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin || !requestUrl.href.startsWith(self.registration.scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return await cache.match(request) || await cache.match(appIndexUrl) ||
          new Response('Sem conexão. Abra novamente a página principal do NutriNexo quando estiver online.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      return await fetch(request);
    } catch {
      return new Response('', { status: 503, statusText: 'Offline' });
    }
  })());
});
