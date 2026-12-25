// Abre sem internet: tenta a rede e, se falhar, usa a última versão guardada. Vídeos ficam de fora.
const C = 'planner-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(["./", "ano.js", "aparelho.js", "app.js", "boot.js", "data.js", "estudos.js", "fundo.js", "hello.js", "horizonte-celular.jpg", "horizonte.jpg", "icons.js", "leitura.js", "painel.js", "plano.js", "primeiro.js", "scene.js", "store.js", "style.css"]))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.pathname.endsWith('.mp4')) return;
  if (u.origin !== location.origin && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.host)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || Response.error())));
});
