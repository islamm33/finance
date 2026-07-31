// Offline support for My Finances.
// Bump CACHE when you change index.html, otherwise phones keep serving the old copy.
var CACHE = "finances-v2";

// Files that make up the app. Your transactions are NOT here — they live in
// localStorage and are never cached or uploaded.
var SHELL = ["./", "./index.html"];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(CACHE)
      .then(function(c){ return c.addAll(SHELL); })
      .then(function(){ return self.skipWaiting(); })
      .catch(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys()
      .then(function(keys){
        return Promise.all(keys.map(function(k){
          return k === CACHE ? null : caches.delete(k);
        }));
      })
      .then(function(){ return self.clients.claim(); })
  );
});

// Network-first, cache as backup. This way you always get the newest version
// when you have signal, and the app still opens when you don't.
self.addEventListener("fetch", function(e){
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    fetch(e.request)
      .then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); }).catch(function(){});
        return res;
      })
      .catch(function(){
        return caches.match(e.request).then(function(hit){
          if (hit) return hit;
          // A navigation with nothing cached for that exact URL still gets the app.
          if (e.request.mode === "navigate") return caches.match("./index.html");
          return new Response("Offline", { status: 503, statusText: "Offline" });
        });
      })
  );
});
