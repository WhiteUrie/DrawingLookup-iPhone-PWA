const CACHE_NAME = `drawing-lookup-v1-${new URL(self.registration.scope).pathname}`
const PRECACHE_URLS = [
  '',
  'index.html',
  'manifest.webmanifest',
  'document-index.json',
  'apple-touch-icon.png',
  'documents/GEWAA4186_aiep_English.pdf',
  'documents/SRWAA4186_aiep_English.pdf',
].map((path) => new URL(path, self.registration.scope).href)

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('drawing-lookup-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  event.respondWith((async () => {
    try {
      const response = await fetch(request)
      if (response.ok && response.status !== 206) {
        const cache = await caches.open(CACHE_NAME)
        const cacheKey = new Request(request.url, { method: 'GET' })
        await cache.put(cacheKey, response.clone()).catch((error) => {
          console.error('Unable to cache offline app resource:', error)
        })
      }
      return response
    } catch (error) {
      const cachedResponse = await caches.match(request)
        ?? await caches.match(new Request(request.url, { method: 'GET' }))
      if (cachedResponse) return cachedResponse
      if (request.mode === 'navigate') {
        const offlinePage = await caches.match(new URL('index.html', self.registration.scope).href)
        if (offlinePage) return offlinePage
      }
      throw error
    }
  })())
})
