
const scope = self.registration.scope
const prefix = 'boxing-os:' + scope + ':'
const version = prefix + '8ef7ebfb024ac868'
const paths = ["NOTICE.txt","apple.png","assets/index-B-MdnL9u.css","assets/index-Ca2eqjaA.js","assets/manrope-cyrillic-600-normal-Dd5Po4KR.woff","assets/manrope-cyrillic-600-normal-bN2wPbiF.woff2","assets/manrope-latin-600-normal-BIPwMcit.woff","assets/manrope-latin-600-normal-BjJqhYQs.woff2","assets/oswald-cyrillic-600-normal-B7zyAoGs.woff","assets/oswald-cyrillic-600-normal-OIkAk3Qq.woff2","assets/oswald-latin-600-normal-DRToI_2E.woff","assets/oswald-latin-600-normal-plFmSr5g.woff2","icon-192.png","icon.png","index.html","manifest.webmanifest"]

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(paths.map(path => new Request(new URL(path, scope), {cache: 'reload'})))
  ))
})

// Wait for active workouts to close before retiring the previous assets.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return
  const path = request.url.slice(scope.length).split('?')[0] || 'index.html'
  if (!paths.includes(path)) return
  event.respondWith(caches.match(new URL(path, scope), {cacheName: version})
    .then(hit => hit || fetch(request)))
})
