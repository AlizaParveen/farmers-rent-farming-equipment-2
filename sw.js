const CACHE_NAME = "agrirent-cache-v1"
const ASSETS = ["/", "/index.html", "/styles.css", "/app.js"]

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)))
})

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))))
})

self.addEventListener("fetch", e => {
  const req = e.request
  e.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(res => {
      const copy = res.clone()
      caches.open(CACHE_NAME).then(c => c.put(req, copy))
      return res
    }).catch(() => caches.match("/index.html")))
  )
})