// SERVICE WORKER: guarda la app en el celular para que ABRA SIN INTERNET.
// Al publicar cambios, suba la VERSION: el celular descarga la nueva y borra la vieja.
const VERSION = 'dmensajes-v0.8.8';   // prefijo propio: no borra la caché de la app D@NDINET
// Mapas (calles, satélite, relieve): lo ya visto se guarda en el celular para que el mapa abra
// más rápido y gaste menos datos en las zonas ya recorridas. Máximo ~MAX_MAPA cuadros.
const MAPA = 'dmensajes-mapa', MAX_MAPA = 3000;
const ES_MAPA = /^https:\/\/([abc]\.tile\.openstreetmap\.org|server\.arcgisonline\.com|[abc]\.tile\.opentopomap\.org)\//;
let _podar = 0;
function guardarCuadro(req, r) {
  caches.open(MAPA).then(async (c) => {
    await c.put(req, r);
    if (++_podar % 100 === 0) { const ks = await c.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - MAX_MAPA))) await c.delete(k); }
  }).catch(() => {});
}
const ARCHIVOS = ['./', './index.html', './manifest.webmanifest', './css/tokens.css', './css/estilos.css',
  './js/app.js', './js/iconos.js', './js/api.js', './js/auth.js', './js/config.js', './js/datos.js', './js/db.js', './js/sync.js', './js/informe.js', './js/macro.js', './js/importar.js', './js/ficha.js', './js/mapa.js', './js/avisos.js', './js/envios.js', './js/ayuda.js', './js/ordenes.js', './js/mapaclientes.js', './js/reportes.js', './js/vistareportes.js', './js/cuadre.js', './js/paralelo.js', './js/tema.js', './js/imagen.js',
  './icons/icono-192.png', './icons/icono-512.png', './icons/icono-maskable-512.png', './icons/apple-touch-icon-180.png', './icons/favicon-32.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.indexOf('dmensajes-') === 0 && k !== VERSION && k !== MAPA).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === 'GET' && ES_MAPA.test(e.request.url)) {
    e.respondWith(caches.open(MAPA).then((c) => c.match(e.request)).then((guardado) => guardado || fetch(e.request).then((r) => {
      if (r && r.ok && r.type === 'cors') guardarCuadro(e.request, r.clone());   // solo respuestas legibles (no las opacas, que pesan mucho)
      return r;
    })));
    return;
  }
  // solo archivos de la propia app; el API y Google siempre van a internet
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((enCache) => {
      const red = fetch(e.request).then((r) => {
        if (r && r.ok) caches.open(VERSION).then((c) => c.put(e.request, r.clone()));
        return r;
      }).catch(() => enCache || caches.match('./index.html'));
      return enCache || red;     // primero lo guardado (rápido y sin señal); se actualiza en segundo plano
    })
  );
});
