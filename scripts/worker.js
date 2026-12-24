const prefix = 'kilala-shell-'
const cacheName = prefix + version

async function install() {
  const cache = await caches.open(cacheName)
  const requests = shell.map(({ url, integrity }) =>
    new Request(url, { integrity, cache: 'reload', redirect: 'error', credentials: 'omit', mode: 'same-origin' }))
  try {
    await cache.addAll(requests)
  } catch (error) {
    await caches.delete(cacheName)
    throw error
  }
}

self.addEventListener('install', event => event.waitUntil(install()))

async function restore() {
  if (!await caches.match('/index.html', { cacheName })) await install()
}

// A page asks on load, and waits for the reply so an erase cannot race the refill.
self.addEventListener('message', event => {
  if (event.data !== 'restore') return
  event.waitUntil(restore().catch(() => {}).finally(() => event.ports[0].postMessage('settled')))
})

// Default waiting keeps the old worker and its assets alive until its tabs close.
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(
    names.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name)),
  )).then(() => self.clients.claim()))
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.search) return
  const asset = url.pathname === '/' ? '/index.html' : url.pathname
  if (!shell.some(item => item.url === asset)) return
  event.respondWith(caches.match(asset, { cacheName }).then(response => response ?? fetch(request)))
})
