const FILES = ["./camera-192.png", "./camera-512.png", "./game.css", "./game.js", "./index.html", "./manifest.webmanifest", "./maskable-512.png", "./setup.js"];
const VERSION = "08080727bcdaf09a";
const SCOPE = self.registration.scope;
const PREFIX = 'sign-system:' + SCOPE + ':';
const CACHE = PREFIX + VERSION;
const APP = new URL('./index.html', SCOPE).href;
const OFFLINE = new Set(FILES.map(path => new URL(path,SCOPE).href));
self.addEventListener('install', event => event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...OFFLINE].map(url => new Request(url,{cache:'reload'})));
    await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    const u = new URL(event.request.url);
    if (!u.href.startsWith(SCOPE)) return;
    if (event.request.mode === 'navigate') {
        const root = new URL(SCOPE);
        if (u.pathname === root.pathname || u.pathname === new URL(APP).pathname) event.respondWith((async () => (await (await caches.open(CACHE)).match(APP)) || fetch(event.request))());
        return;
    }
    if (!OFFLINE.has(u.href)) return;
    event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const full = await cache.match(u.href);
        if (!full) return fetch(event.request);
        const range = event.request.headers.get('range');
        if (!range) return full;
        const bytes = await full.arrayBuffer();
        const count = bytes.byteLength;
        const parts = /^bytes=(\d*)-(\d*)$/.exec(range);
        let start = NaN, end = NaN;
        if (parts && parts[1]) { start = Number(parts[1]); end = parts[2] ? Math.min(count-1,Number(parts[2])) : count-1; }
        if (parts && !parts[1] && parts[2]) { start = Math.max(0,count-Number(parts[2])); end=count-1; }
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start>end || start>=count) return new Response(null,{status:416,headers:{'Content-Range':`bytes */${count}`}});
        const headers = new Headers({'Content-Type':full.headers.get('Content-Type')||'application/octet-stream','Content-Range':`bytes ${start}-${end}/${count}`,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'});
        return new Response(bytes.slice(start,end+1),{status:206,headers});
    })());
});
