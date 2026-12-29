const CACHE_NAME = 'santavape-live-v10';
// Con señal muy floja no se espera para siempre: pasado este tiempo se usa la copia guardada (si hay)
const ESPERA_MS = 4000;

self.addEventListener('install', () => self.skipWaiting());

// Borra cachés viejas
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then(names => Promise.all(names.filter(n => n !== CACHE_NAME).map(n => caches.delete(n))))
            .then(() => self.clients.claim())
    );
});

// Network First: siempre busca la versión nueva.
// Solo guarda en caché pedidos GET del propio sitio que salieron bien.
// (El stock no pasa por acá: se le pide directo al panel y nunca se guarda en esta caché.)
self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

    // Páginas, script y estilos: siempre se pregunta al servidor si hay versión nueva
    // (nunca se usa una copia vieja del navegador si hay señal).
    const esPagina = req.mode === 'navigate' || /\.(html|js|css|json|xml)$/.test(new URL(req.url).pathname);
    const deRed = (esPagina ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req))
        .then(res => {
            if (res.ok) {
                const copia = res.clone();
                event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(req, copia)).catch(() => {}));
            }
            // Una página que llegó por redirección no se puede devolver tal cual a una navegación
            if (req.mode === 'navigate' && res.redirected) {
                return res.blob().then(cuerpo => new Response(cuerpo, { status: res.status, statusText: res.statusText, headers: res.headers }));
            }
            return res;
        });
    const sinConexion = () => new Response('Sin conexión. Revisá tu internet y volvé a intentar.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });

    event.respondWith(
        caches.match(req).then(guardada => {
            // Sin copia guardada: no queda otra que esperar a la red
            if (!guardada) return deRed.catch(sinConexion);
            // Con copia: gana la red si responde a tiempo; si tarda o falla, la copia
            return new Promise(resolve => {
                const reloj = setTimeout(() => resolve(guardada), ESPERA_MS);
                deRed.then(res => { clearTimeout(reloj); resolve(res); }, () => { clearTimeout(reloj); resolve(guardada); });
            });
        })
    );
});
