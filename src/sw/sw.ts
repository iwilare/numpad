/** Answers from the cache at once and refreshes it for the next visit. */

declare const self: ServiceWorkerGlobalScope

const CACHE = 'numpad'
const FILES = ['./', 'manifest.webmanifest', 'icon.svg', 'icon.png']

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)))
})

self.addEventListener('fetch', event => {
    const { request } = event
    if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return

    const cache = caches.open(CACHE)
    const fresh = fetch(request).then(async response => {
        if (response.ok) await (await cache).put(request, response.clone())
        return response
    })
    const cached = cache.then(open => open.match(request, { ignoreSearch: true }))

    event.respondWith(cached.then(response => response ?? fresh))
    event.waitUntil(fresh.catch(() => undefined))
})

export {}
