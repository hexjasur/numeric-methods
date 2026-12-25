/* global VERSION, FILES */
// Opens the site without a connection. scripts/service-worker-plugin.ts writes VERSION
// and FILES (every page and file of this build) above this code into public/sw.js.

const CACHE = `sonli-${VERSION}`;
/** A connection that answers slower than this is treated as missing. */
const PATIENCE_MS = 5000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        FILES.map(async (file) => {
          // Names of built files hold their hash: the copy of the last version is the same file
          const known = file.startsWith('/_next/static/') && (await caches.match(file));
          if (known) return cache.put(file, known);
          return cache.add(new Request(file, { cache: 'no-cache' }));
        }),
      );
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

/** The stored copy. An address such as /methods/newton?expression=… is the page /methods/newton. */
async function stored(url) {
  const cache = await caches.open(CACHE);
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/$/, '') : '/';
  return cache.match(path, { ignoreVary: true });
}

async function answer(request, url) {
  const copy = await stored(url);
  if (copy && url.pathname.startsWith('/_next/static/')) return copy;

  // Everything else comes from the network, so a new version of the site is seen at once
  const network = fetch(request);
  if (!copy) return network;
  const late = new Promise((resolve) => setTimeout(resolve, PATIENCE_MS, copy));
  return Promise.race([network, late]).catch(() => copy);
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Other sites, GitHub releases among them, are never touched
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(answer(event.request, url));
});
