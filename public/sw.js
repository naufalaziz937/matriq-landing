const version = "matriq-shell-v1"
const shell = ["/offline.html","/icon-192.png","/icon-512.png","/icon-mask.png","/manifest.webmanifest"]
self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(
    shell.map(url => new Request(url,{ credentials:"omit", cache:"reload", redirect:"error" }))
  )))
})
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("matriq-shell-") && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener("message",event => {
  if (event.data === "activate") event.waitUntil(self.skipWaiting())
})
self.addEventListener("fetch",event => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== "GET" || url.origin !== self.location.origin ||
    req.headers.has("authorization") || /^\/(api|auth)(\/|$)/.test(url.pathname)) return
  // Only serve entries installed without credentials. Never persist a runtime response.
  if (!url.search && shell.includes(url.pathname)) {
    event.respondWith(caches.match(req,{cacheName:version}).then(hit=>hit||fetch(req)))
  } else if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(()=>caches.match("/offline.html",{cacheName:version})))
  }
})
