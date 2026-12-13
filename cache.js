import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) => (entry.parentPath + '/' + entry.name).slice('dist/'.length))
  .sort()

if (!files.includes('index.html')) throw new Error('Missing dist/index.html')
const hash = createHash('sha256')
for (const path of files) hash.update(path).update(readFileSync('dist/' + path))

writeFileSync(
  'dist/sw.js',
  `
const scope = self.registration.scope
const prefix = 'boxing-os:' + scope + ':'
const version = prefix + '${hash.digest('hex').slice(0, 16)}'
const paths = ${JSON.stringify(files)}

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
`,
)
