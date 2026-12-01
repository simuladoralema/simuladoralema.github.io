// Service worker: faz o app abrir mesmo sem internet.
// Estratégia: tenta a rede primeiro (você sempre vê a versão nova) e usa o
// cache só quando estiver offline. Se mudar a estrutura de arquivos, aumente VERSAO.
const VERSAO = 'alema-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (ev) => {
  if (ev.request.method !== 'GET' || new URL(ev.request.url).origin !== location.origin) return;
  ev.respondWith(
    fetch(ev.request).then((res) => {
      const copia = res.clone();
      caches.open(VERSAO).then((c) => c.put(ev.request, copia));
      return res;
    }).catch(() => caches.match(ev.request).then((r) => r || caches.match('index.html'))),
  );
});
