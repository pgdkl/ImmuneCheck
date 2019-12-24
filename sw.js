/*
 * ImmuneCheck service worker: caches the app shell so the prototype can be
 * opened offline after the first visit. Data lives in localStorage and is not
 * cached here.
 */
const CACHE_NAME = 'immunecheck-shell-v1';
const APP_SHELL = [
    './',
    'index.html',
    'manifest.webmanifest',
    'css/base.css',
    'css/components.css',
    'css/shell.css',
    'css/views.css',
    'css/travel.css',
    'css/map.css',
    'css/profile.css',
    'js/app.js',
    'js/ui/dom.js',
    'js/ui/icons.js',
    'js/ui/components.js',
    'js/views/login.js',
    'js/views/signup.js',
    'js/views/family.js',
    'js/views/records.js',
    'js/views/addVaccination.js',
    'js/views/addMember.js',
    'js/views/travel.js',
    'js/views/destination.js',
    'js/views/map.js',
    'js/views/alerts.js',
    'js/views/profile.js',
    'js/views/schedule.js',
    'js/data/vaccines.js',
    'js/data/destinations.js',
    'js/data/outbreaks.js',
    'js/data/schedules.js',
    'js/core/dates.js',
    'js/core/status.js',
    'js/core/records.js',
    'js/core/travel.js',
    'js/core/outbreaks.js',
    'js/core/validation.js',
    'js/core/auth.js',
    'js/core/store.js',
    'Logos/IC.svg',
    'assets/icons/icon-192.png',
    'assets/icons/icon-512.png',
    'assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys
                .filter((key) => key !== CACHE_NAME)
                .map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') {
        return;
    }
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) {
        return;
    }
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
                    return response;
                })
                .catch(() => caches.match('index.html'))
        );
        return;
    }
    event.respondWith(
        caches.match(request).then((cached) => {
            if (cached) {
                return cached;
            }
            return fetch(request).then((response) => {
                if (response && response.ok) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
                }
                return response;
            });
        })
    );
});
