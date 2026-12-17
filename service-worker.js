/* ==========================================================================
   FinTrack Personal Expense Tracker — Service Worker
   Handles App Shell caching, offline access, fallback page, and versioning.
   ========================================================================== */

const CACHE_VERSION = "v1";
const CACHE_NAME = "fintrack-expense-tracker-" + CACHE_VERSION;

const APP_SHELL_ASSETS = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.json",
  "./css/style.css",
  "./js/storage.js",
  "./js/transactions.js",
  "./js/dashboard.js",
  "./js/analytics.js",
  "./js/budget.js",
  "./js/pwa.js",
  "./js/app.js",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png"
];

const CDN_ASSETS = [
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css",
  "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css",
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js",
  "https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"
];

/**
 * Install Event:
 * Pre-cache the core application shell and attempt to cache CDN assets.
 */
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async function (cache) {
      await cache.addAll(APP_SHELL_ASSETS);
      // Cache external CDN libraries without failing install if offline/blocked
      await Promise.allSettled(
        CDN_ASSETS.map(function (url) {
          return cache.add(url);
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

/**
 * Activate Event:
 * Remove outdated caches from previous versions and claim active clients.
 */
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (cacheNames) {
      return Promise.all(
        cacheNames.map(function (name) {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
          return Promise.resolve();
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

/**
 * Fetch Event:
 * - Navigation requests: Network-first, falling back to cached page or offline.html.
 * - Asset requests: Cache-first, falling back to network and updating the cache.
 */
self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") {
    return;
  }

  // Handle full page navigations
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(function (networkResponse) {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(event.request, copy);
            });
          }
          return networkResponse;
        })
        .catch(function () {
          return caches.match(event.request).then(function (cachedPage) {
            if (cachedPage) {
              return cachedPage;
            }
            return caches.match("./offline.html");
          });
        })
    );
    return;
  }

  // Cache-first strategy for styles, scripts, fonts, and images
  event.respondWith(
    caches.match(event.request).then(function (cachedResponse) {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request)
        .then(function (networkResponse) {
          if (
            networkResponse &&
            (networkResponse.status === 200 || networkResponse.type === "opaque")
          ) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(event.request, copy);
            });
          }
          return networkResponse;
        })
        .catch(function () {
          if (event.request.destination === "document") {
            return caches.match("./offline.html");
          }
          return new Response("", { status: 503, statusText: "Offline" });
        });
    })
  );
});
