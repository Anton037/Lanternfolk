// Lanternfolk service worker – build __LF_VERSION__ (__LF_BUILD__)
// Scope isolates separate deployments on the same GitHub Pages origin.
const SCOPE = self.registration.scope;
const HOME = new URL('index.html', SCOPE).href;
const PREFIX = `lanternfolk:${encodeURIComponent(SCOPE)}:`;
const CACHE = PREFIX + 'v__LF_VERSION_DASHED__-__LF_BUILD__-__LF_ASSETS__';
const FILES = ["index.html","__LF_GAME_FILE__","__LF_STYLE_FILE__","manifest.webmanifest","audio/foley.wav","audio/instruments.mp3","audio/room.mp3","textures/surface-atlas.webp","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","favicon-48.png","build-info.json","fonts/baskervville-latin-400-normal.woff2","fonts/im-fell-english-latin-400-normal.woff2","fonts/im-fell-english-latin-400-italic.woff2","fonts/fredoka-latin-500-normal.woff2","fonts/fredoka-latin-600-normal.woff2"];
const INFO = new URL('build-info.json', SCOPE).href;
const INSTALLED = new URL('.lanternfolk-installed', SCOPE).href;
const pageUrl = (url) => url.split(/[?#]/, 1)[0];
const isGamePage = (url) => pageUrl(url) === SCOPE || pageUrl(url) === HOME;
const unavailable = () => new Response('Lanternfolk is unavailable offline.', { status: 503 });
const asNavigationResponse = (res) => res.redirected
  ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers })
  : res;
async function precache(cache, file) {
  const req = new Request(new URL(file, SCOPE), { cache: 'reload' });
  if (file !== 'index.html') return cache.add(req);
  const res = await fetch(req);
  if (!res.ok) throw new Error(`Could not cache ${file} (HTTP ${res.status})`);
  await cache.put(req, asNavigationResponse(res));
}
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    try {
      const results = await Promise.allSettled(FILES.map(f => precache(c, f)));
      const failure = results.find((result) => result.status === 'rejected');
      if (failure) throw failure.reason;
      const info = await (await c.match(INFO)).json();
      const html = await (await c.match(HOME)).text();
      if (info.version !== '__LF_VERSION__' || info.build !== '__LF_BUILD__' || info.assets !== '__LF_ASSETS__' ||
          !html.includes('src="__LF_GAME_FILE__"') || !html.includes('href="__LF_STYLE_FILE__"')) {
        throw new Error('The deployment returned a mix of releases');
      }
      await c.put(INSTALLED, new Response('complete'));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
});
self.addEventListener('activate', (e) => {
  // Keep the previous installed snapshot for old tabs, including offline resource requests.
  // Cleanup is part of activation, not an unowned timer that can disappear with the worker.
  e.waitUntil((async () => {
    const older = [];
    for (const key of await caches.keys()) {
      if (key === CACHE) continue;
      // Riftline (this game before 7.0) kept its snapshots under 'riftline' names; nothing in them is used any more.
      if (key.startsWith('riftline')) {
        await caches.delete(key);
        continue;
      }
      // Other names cannot identify which deployment owns them.
      if (!key.startsWith(PREFIX)) continue;
      if (await (await caches.open(key)).match(INSTALLED)) older.push(key);
      else await caches.delete(key);
    }
    await Promise.all(older.slice(0, -1).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
async function previousAsset(req) {
  const keys = await caches.keys();
  for (const key of keys.reverse()) {
    // Match the complete request URL across prior release prefixes, never just a filename.
    if (key !== CACHE && key.startsWith(PREFIX)) {
      const hit = await (await caches.open(key)).match(req, { ignoreSearch: true });
      if (hit) return hit;
    }
  }
}
self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting' && e.source?.url && isGamePage(e.source.url)) e.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!url.href.startsWith(SCOPE)) return;
  if (req.mode === 'navigate') {
    if (!isGamePage(url.href)) return;
    // Only game navigation uses the installed HTML. Other URLs keep their own response.
    e.respondWith((async () => {
      const hit = await (await caches.open(CACHE)).match(HOME);
      return hit ? asNavigationResponse(hit) : fetch(req, { cache: 'no-store' });
    })().catch(unavailable));
    return;
  }
  if (pageUrl(url.href) === INFO) {
    e.respondWith((async () => {
      const res = await fetch(req, { cache: 'no-store' }).catch(() => null);
      if (res?.ok) return res;
      return await (await caches.open(CACHE)).match(INFO) || res || unavailable();
    })().catch(unavailable));
    return;
  }
  e.respondWith((async () => {
    try {
      const c = await caches.open(CACHE);
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (/\/(?:game-v[^/]+\.js|styles-v[^/]+\.css)$/.test(url.pathname)) {
        const previous = await previousAsset(req);
        if (previous) return previous;
      }
      const res = await fetch(req);
      // Only the installer writes the snapshot. Never accumulate unrelated fetches here.
      return res;
    } catch {
      return new Response('', { status: 504 });
    }
  })());
});
