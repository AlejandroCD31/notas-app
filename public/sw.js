// Service worker de Notas App (etapa 6b).
// Estrategia: red primero. Si no hay conexión, se muestra lo último guardado
// en caché o una página sin conexión. Las notas siempre vienen de PostgreSQL,
// así que no se guardan peticiones POST (Server Actions) en caché.
const CACHE = "notas-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll([OFFLINE_URL])),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((claves) =>
        Promise.all(claves.filter((c) => c !== CACHE).map((c) => caches.delete(c))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((respuesta) => {
          const copia = respuesta.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copia));
          return respuesta;
        })
        .catch(async () => {
          const guardada = await caches.match(request);
          return guardada || caches.match(OFFLINE_URL);
        }),
    );
  }
});
