"use strict";
const prefix="quick-capture:"+self.registration.scope+":";
const cacheName=prefix+"v172";
const base=self.registration.scope;
const assets=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","planning.js?v=172","routine-qr.js?v=172","extensions.js?v=172","support.js?v=172","support.css?v=172"].map(path=>new URL(path,base).href);
self.addEventListener("install",event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function cachedShell(){
 try{return await (await caches.open(cacheName)).match(new URL("index.html",base).href)}
 catch{return undefined}
}
async function navigate(request){
 let response;
 try{response=await fetch(request)}catch(error){
  const fallback=await cachedShell();
  if(fallback)return fallback;
  throw error;
 }
 const url=new URL(request.url);
 url.search="";url.hash="";
 if((url.href===base||url.href===new URL("index.html",base).href)&&response.status>=500&&response.status<600){
  return await cachedShell()||response;
 }
 return response;
}
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET")return;
 if(event.request.mode==="navigate"&&event.request.url.startsWith(base)){
  event.respondWith(navigate(event.request));
 }else if(assets.includes(event.request.url)){
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(event.request)).then(cached=>cached||fetch(event.request)));
 }
});
