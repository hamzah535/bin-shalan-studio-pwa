const CACHE_NAME = 'bin-shalan-studio-pwa-v11';
const CACHE_PREFIX = 'bin-shalan-studio-pwa-';
const SHELL_ROOT = './';
const SHELL_DOC = './index.html';
const STATIC_ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const NET_TIMEOUT_MS = 5000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache each shell file independently so one failure does not drop the whole shell.
    await Promise.all(STATIC_ASSETS.map(async (asset) => {
      try {
        const resp = await fetchWithTimeout(new Request(asset, { cache: 'reload' }), 15000);
        if (resp && resp.ok) await cache.put(asset, resp);
      } catch (e) { /* keep going; activation still happens and runtime caching fills gaps */ }
    }));
    // Make sure both './' and './index.html' exist if either one was stored.
    const root = await cache.match(SHELL_ROOT, { ignoreSearch: true });
    const doc = await cache.match(SHELL_DOC, { ignoreSearch: true });
    if (root && !doc) await cache.put(SHELL_DOC, root.clone());
    if (doc && !root) await cache.put(SHELL_ROOT, doc.clone());
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME && k.indexOf(CACHE_PREFIX) === 0).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function fetchWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => { if (!done) { done = true; reject(new Error('network timeout')); } }, ms);
    fetch(request).then(
      (resp) => { if (!done) { done = true; clearTimeout(timer); resolve(resp); } },
      (err) => { if (!done) { done = true; clearTimeout(timer); reject(err); } }
    );
  });
}

function isNavigation(request, url) {
  return request.mode === 'navigate' ||
    (request.destination === 'document') ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html') ||
    url.pathname === new URL(self.registration.scope).pathname.replace(/\/$/, '');
}

async function matchShell(request) {
  const cache = await caches.open(CACHE_NAME);
  // start_url is './' which resolves to the scope root; ignore query strings such as ?updated=...
  let hit = await cache.match(SHELL_ROOT, { ignoreSearch: true });
  if (!hit) hit = await cache.match(SHELL_DOC, { ignoreSearch: true });
  if (!hit) hit = await cache.match(request, { ignoreSearch: true });
  if (!hit) {
    // Fall back to an older studio cache if the new one is somehow empty.
    const keys = await caches.keys();
    for (const k of keys) {
      if (k === CACHE_NAME || k.indexOf(CACHE_PREFIX) !== 0) continue;
      const old = await caches.open(k);
      hit = (await old.match(SHELL_ROOT, { ignoreSearch: true })) || (await old.match(SHELL_DOC, { ignoreSearch: true }));
      if (hit) break;
    }
  }
  return hit || null;
}

async function storeShell(resp) {
  if (!resp || resp.status !== 200) return;
  const type = resp.headers.get('content-type') || '';
  if (type && type.indexOf('text/html') === -1) return;
  const cache = await caches.open(CACHE_NAME);
  await cache.put(SHELL_ROOT, resp.clone());
  await cache.put(SHELL_DOC, resp.clone());
}

async function revalidateShell() {
  try {
    const resp = await fetchWithTimeout(new Request(SHELL_DOC, { cache: 'no-store' }), NET_TIMEOUT_MS);
    if (resp && resp.status === 200) await storeShell(resp);
  } catch (e) { /* offline, blocked or hanging network: keep serving the cached shell */ }
}

async function revalidateAsset(request) {
  try {
    const resp = await fetchWithTimeout(new Request(request.url, { cache: 'no-store' }), NET_TIMEOUT_MS);
    if (resp && resp.status === 200) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, resp);
    }
  } catch (e) { /* ignore */ }
}

function offlinePage() {
  return new Response(
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>استوديو تطوير تطبيق بن شعلان</title></head>' +
    '<body style="font-family:Tahoma,Arial,sans-serif;background:#F7F8FA;color:#16213a;padding:28px;text-align:center">' +
    '<h2>استوديو تطوير تطبيق بن شعلان</h2><p>لا توجد نسخة محفوظة من التطبيق على هذا الجهاز بعد، والشبكة لا تستجيب حالياً.</p>' +
    '<p>افتح الاستوديو مرة واحدة مع اتصال يعمل (أو مع VPN) لمدة ثوانٍ حتى تُحفظ النسخة، ثم يمكنك فتحه لاحقاً بدون VPN.</p>' +
    '<p><button onclick="location.reload()" style="background:#F26D21;color:#fff;border:0;border-radius:12px;padding:10px 18px;font-size:15px">إعادة المحاولة</button></p></body></html>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  );
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // GitHub API / AI providers go straight to the network

  if (isNavigation(request, url)) {
    // Cache-first: the installed app paints instantly even if github.io hangs or is blocked.
    event.respondWith((async () => {
      const cached = await matchShell(request);
      if (cached) {
        event.waitUntil(revalidateShell()); // stale-while-revalidate in the background
        return cached;
      }
      try {
        const resp = await fetchWithTimeout(request, 8000);
        if (resp && resp.status === 200) event.waitUntil(storeShell(resp.clone()));
        return resp;
      } catch (e) {
        return offlinePage();
      }
    })());
    return;
  }

  // Same-origin app-shell assets (manifest, icons, sw updates are not intercepted here): cache-first + background refresh.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) {
      event.waitUntil(revalidateAsset(request));
      return cached;
    }
    try {
      const resp = await fetchWithTimeout(request, 8000);
      if (resp && resp.status === 200) {
        const copy = resp.clone();
        event.waitUntil(cache.put(request, copy));
      }
      return resp;
    } catch (e) {
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
