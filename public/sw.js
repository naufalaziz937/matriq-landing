const version = 'matriq-shell-__BUILD_ID__'
const shell = ['/offline.html','/icon-192.png','/icon-512.png','/icon-mask.png','/manifest.webmanifest']
const types = {
  html: /^text\/html/, webmanifest: /^(application\/(manifest\+)?json|application\/manifest)/,
  png: /^image\/png/, svg: /^image\/svg\+xml/, webp: /^image\/webp/,
  js: /^(application|text)\/javascript/, css: /^text\/css/, woff2: /^font\/woff2/
}
async function refresh(cache, url) {
  const response = await fetch(url, { credentials:'omit', cache:'no-store', redirect:'error', mode:'cors' })
  const mime = types[new URL(url, self.location.origin).pathname.split('.').pop()]
  if (response.status === 200 && mime?.test(response.headers.get('content-type')) &&
      !/private|no-store/i.test(response.headers.get('cache-control') || '') &&
      !/authorization|cookie|\*/i.test(response.headers.get('vary') || '')) {
    try { await cache.put(url, response.clone()) } catch { /* quota must not block app startup */ }
  }
  return response
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version)
    await Promise.all(shell.map(url => refresh(cache, url)))
    for (const path of shell) if (!await cache.match(path)) throw Error('Missing public shell asset')
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('matriq-shell-') && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('message',event => {
  if (event.data === 'activate') event.waitUntil(self.skipWaiting())
})
self.addEventListener('fetch', event => {
  const req = event.request
  const url = new URL(req.url)
  const path = url.pathname
  const local = url.origin === self.location.origin
  if (req.method !== 'GET' || req.headers.has('authorization') || req.headers.has('range') ||
      req.cache === 'no-store' || /^\/(api|auth)(\/|$)/.test(path)) return
  if (local && req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('/offline.html', { cacheName:version })))
    return
  }
  if (url.search || url.hash) return
  const font = url.origin === 'https://fonts.gstatic.com' && req.destination === 'font' &&
    /^\/s\/(plusjakartasans|caveat)\/[\w./-]+\.woff2$/.test(path)
  const immutable = local && /^\/_nuxt\/[\w.-]{8,}\.(js|css|woff2)$/.test(path)
  const illustration = local && /^\/mascot\/[\w-]+\.(svg|png|webp)$/.test(path)
  if (!font && !immutable && !illustration && !(local && shell.includes(path))) return
  const cache = caches.open(version)
  const cached = cache.then(c => c.match(req.url))
  const network = () => cache.then(c => refresh(c, req.url))
  if (immutable || font) {
    event.respondWith(cached.then(hit => hit || network()))
  } else if (path === '/manifest.webmanifest') {
    event.respondWith(network().then(async res => res.ok ? res : (await cached || res)).catch(() => cached))
  } else {
    const update = network()
    event.waitUntil(update.then(()=>{},()=>{}))
    event.respondWith(cached.then(hit => hit || update))
  }
})
