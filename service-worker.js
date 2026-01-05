/**
 * Service Worker for Minesweeper PWA
 * Enables offline functionality and caching
 */

const CACHE_NAME = 'minesweeper-cache-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/styles.css',
  '/js/game.js',
  '/js/ui.js',
  '/js/main.js',
  '/manifest.json',
  '/sounds/click.mp3',
  '/sounds/flag.mp3',
  '/sounds/win.mp3',
  '/sounds/lose.mp3',
  '/sounds/reveal.mp3',
  '/images/icons/icon-192x192.png',
  '/images/icons/icon-512x512.png'
];

// Install event - cache assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(ASSETS_TO_CACHE.map(url => {
          // Try to cache, but don't fail if some assets are missing
          return fetch(url).then(response => {
            if (!response.ok) {
              return Promise.resolve();
            }
            return cache.put(url, response);
          }).catch(() => {
            // Ignore errors for individual files
            return Promise.resolve();
          });
        }));
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Fetch event - serve from cache or network
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Cache hit - return response
        if (response) {
          return response;
        }

        // Clone the request
        const fetchRequest = event.request.clone();

        return fetch(fetchRequest).then(
          (response) => {
            // Check if we received a valid response
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clone the response
            const responseToCache = response.clone();

            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });

            return response;
          }
        );
      })
  );
});
