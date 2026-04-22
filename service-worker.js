/**
 * Production-ready Service Worker
 *
 * Goals:
 * - Navigation: Network First + offline fallback
 * - Static assets: Cache First
 * - External resources: Stale While Revalidate
 * - Keep cache small: only cache safe, valid, GET 200 responses
 */

// Keep compatibility with existing structure (do not rename these).
const CACHE_NAME = "pwa-template-v2";
const BASE_URL = self.registration.scope;
const urlsToCache = [
  BASE_URL,
  `${BASE_URL}index.html`,
  `${BASE_URL}offline.html`,
  `${BASE_URL}assets/style.css`,
  `${BASE_URL}assets/app.js`,
  `${BASE_URL}manifest.json`,
  `${BASE_URL}icons/icon-192x192.png`,
  `${BASE_URL}icons/icon-512x512.png`,
];

// Versioned runtime caches (derived from CACHE_NAME to preserve structure).
const PRECACHE = `${CACHE_NAME}-precache`;
const PAGES_CACHE = `${CACHE_NAME}-pages`;
const STATIC_CACHE = `${CACHE_NAME}-static`;
const EXTERNAL_CACHE = `${CACHE_NAME}-external`;

const OFFLINE_URL = `${BASE_URL}offline.html`;

// --- Helpers ---------------------------------------------------------------

function isHttpRequest(request) {
  try {
    const url = new URL(request.url);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isExtensionRequest(request) {
  try {
    const url = new URL(request.url);
    return (
      url.protocol === "chrome-extension:" ||
      url.protocol === "moz-extension:" ||
      url.protocol === "safari-extension:" ||
      url.protocol === "ms-browser-extension:"
    );
  } catch {
    return false;
  }
}

function isCacheableRequest(request) {
  if (request.method !== "GET") return false;
  if (!isHttpRequest(request)) return false;
  if (isExtensionRequest(request)) return false;
  // Avoid caching partial content / streaming requests.
  if (request.headers.has("range")) return false;
  return true;
}

function isNavigationRequest(request) {
  // Standard for document navigations.
  if (request.mode === "navigate") return true;
  // Some browsers / edge cases: treat HTML requests as navigations.
  const accept = request.headers.get("accept") || "";
  return accept.includes("text/html");
}

function isStaticAssetRequest(request, url) {
  // Use destination whenever available (most modern browsers).
  const dest = request.destination;
  if (dest === "style" || dest === "script" || dest === "image" || dest === "font") return true;

  // Fallback for older browsers: match by extension.
  const path = url.pathname.toLowerCase();
  return (
    path.endsWith(".css") ||
    path.endsWith(".js") ||
    path.endsWith(".mjs") ||
    path.endsWith(".png") ||
    path.endsWith(".jpg") ||
    path.endsWith(".jpeg") ||
    path.endsWith(".gif") ||
    path.endsWith(".webp") ||
    path.endsWith(".svg") ||
    path.endsWith(".ico") ||
    path.endsWith(".woff") ||
    path.endsWith(".woff2") ||
    path.endsWith(".ttf") ||
    path.endsWith(".otf")
  );
}

async function safePut(cacheName, request, response) {
  // Only cache successful (200) responses to avoid broken/offline loops and cache bloat.
  if (!response || response.status !== 200) return;

  // Avoid caching responses that explicitly disallow it.
  const cacheControl = response.headers.get("cache-control") || "";
  if (/(no-store|private)/i.test(cacheControl)) return;

  const cache = await caches.open(cacheName);
  await cache.put(request, response);
}

async function networkFirst(request, cacheName, fallbackUrl) {
  try {
    const response = await fetch(request);
    await safePut(cacheName, request, response.clone());
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await caches.match(fallbackUrl);
      if (fallback) return fallback;
    }
    return new Response("Offline", { status: 503, statusText: "Service Unavailable" });
  }
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    await safePut(cacheName, request, response.clone());
    return response;
  } catch {
    // For assets, if we can't fetch and don't have it cached, try offline page for documents.
    if (isNavigationRequest(request)) {
      const fallback = await caches.match(OFFLINE_URL);
      if (fallback) return fallback;
    }
    return new Response("Offline", { status: 503, statusText: "Service Unavailable" });
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cached = await caches.match(request);

  const fetchPromise = (async () => {
    try {
      const response = await fetch(request);
      await safePut(cacheName, request, response.clone());
      return response;
    } catch {
      return undefined;
    }
  })();

  if (cached) {
    // Update in the background.
    void fetchPromise;
    return cached;
  }

  const response = await fetchPromise;
  if (response) return response;

  return new Response("Offline", { status: 503, statusText: "Service Unavailable" });
}

// --- Lifecycle ------------------------------------------------------------

self.addEventListener("install", (event) => {
  self.skipWaiting();

  event.waitUntil(
    (async () => {
      const cache = await caches.open(PRECACHE);
      // Use cache:reload to avoid keeping older HTTP cache copies during install.
      const unique = Array.from(new Set(urlsToCache.map(String)));
      await cache.addAll(unique.map((url) => new Request(url, { cache: "reload" })));
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const allowed = new Set([PRECACHE, PAGES_CACHE, STATIC_CACHE, EXTERNAL_CACHE]);
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => (!allowed.has(key) ? caches.delete(key) : undefined)));
      await self.clients.claim();
    })()
  );
});

// --- Fetch routing --------------------------------------------------------

self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Ignore unsupported / unsafe requests early (prevents cache bloat and odd failures).
  if (!isCacheableRequest(request)) return;

  const url = new URL(request.url);

  // 1) Navigation → Network First with offline fallback (offline.html).
  if (isNavigationRequest(request)) {
    event.respondWith(networkFirst(request, PAGES_CACHE, OFFLINE_URL));
    return;
  }

  // 2) Static assets (CSS, JS, images, fonts) → Cache First.
  if (url.origin === self.location.origin && isStaticAssetRequest(request, url)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // 3) External resources (CDN, API) → Stale While Revalidate.
  if (url.origin !== self.location.origin) {
    event.respondWith(staleWhileRevalidate(request, EXTERNAL_CACHE));
    return;
  }

  // Default (same-origin non-navigation, non-static): Network First (keeps behavior predictable).
  event.respondWith(networkFirst(request, PAGES_CACHE));
});