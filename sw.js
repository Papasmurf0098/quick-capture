"use strict";
const prefix="quick-capture:"+self.registration.scope+":";
const cacheName=prefix+"v100";
const base=self.registration.scope;
const assets=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png"].map(path=>new URL(path,base).href);
self.addEventListener("install",event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET")return;
 if(event.request.mode==="navigate"&&event.request.url.startsWith(base)){
  event.respondWith(fetch(event.request).catch(()=>caches.open(cacheName).then(cache=>cache.match(new URL("index.html",base).href))));
 }else if(assets.includes(event.request.url)){
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(event.request)).then(cached=>cached||fetch(event.request)));
 }
});
