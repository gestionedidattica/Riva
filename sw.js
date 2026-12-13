// Service Worker - RivApp (ITIS G. Riva)
// Solo cache/offline dei file dell'app. Nessuna notifica push.
// Sicurezza: non memorizza mai le chiamate all'API (dati personali) e salva
// in cache solo risposte riuscite dello stesso sito.

const CACHE_NAME = 'cdc-riva-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// Installazione: pre-cache dei file base dell'app
self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(ASSETS);
    }).then(function() { return self.skipWaiting(); })
  );
});

// Attivazione: elimina le cache vecchie (compresa la v1 con il codice delle notifiche)
self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; })
            .map(function(k) { return caches.delete(k); })
      );
    }).then(function() { return self.clients.claim(); })
  );
});

// Fetch:
// - l'API (script.google.com) non passa mai dal service worker né dalla cache
// - i file dell'app (stesso sito, richieste GET): prima la rete, se offline la cache
self.addEventListener('fetch', function(event) {
  const url = event.request.url;

  if (url.indexOf('script.google.com') !== -1 || url.indexOf('script.googleusercontent.com') !== -1) {
    return;
  }

  const isGet = event.request.method === 'GET';
  const isSameOrigin = url.indexOf(self.location.origin) === 0;
  if (!isGet || !isSameOrigin) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(function(res) {
        if (res && res.ok) {
          const copia = res.clone();
          caches.open(CACHE_NAME).then(function(cache) { cache.put(event.request, copia); });
        }
        return res;
      })
      .catch(function() {
        return caches.match(event.request).then(function(cached) {
          return cached || caches.match('./index.html');
        });
      })
  );
});
