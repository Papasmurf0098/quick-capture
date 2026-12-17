"use strict";
const prefix="quick-capture:"+self.registration.scope+":";
const version=192;
const cacheName=prefix+"v"+version;
const base=self.registration.scope;
const shell=new URL("index.html",base).href;
const versionedPaths=new Set(["planning.js","routine-qr.js","extensions.js","support.js","support.css"].map(path=>new URL(path,base).href));
const assets=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png"].map(path=>new URL(path,base).href)
 .concat([...versionedPaths].map(path=>path+"?v="+version));
self.addEventListener("install",event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())));

async function olderCaches(){
 const cacheVersion=key=>key.startsWith(prefix)&&/^v[1-9]\d*$/.test(key.slice(prefix.length))?Number(key.slice(prefix.length+1)):NaN;
 return (await caches.keys()).filter(key=>cacheVersion(key)<version).sort((a,b)=>cacheVersion(b)-cacheVersion(a));
}
async function activate(){
 try{
  const older=await olderCaches();
  let keep;
  for(const key of older){
   // An interrupted install can leave an empty cache. Do not prefer it to a complete shell.
   if(!keep&&await caches.match(shell,{cacheName:key}))keep=key;
  }
  await Promise.all(older.filter(key=>key!==keep).map(key=>caches.delete(key)));
 }catch{/* Cache maintenance must not prevent the worker from claiming clients. */}
 await self.clients.claim();
}
self.addEventListener("activate",event=>event.waitUntil(activate()));

function olderAsset(request){
 const url=new URL(request.url),match=/^\?v=([1-9]\d*)$/.exec(url.search);
 if(!match||Number(match[1])>=version||!versionedPaths.has(url.origin+url.pathname)||url.hash)return null;
 return prefix+"v"+match[1];
}
async function assetResponse(request,older){
 try{
  const cached=older?await caches.match(request,{cacheName:older}):await (await caches.open(cacheName)).match(request);
  if(cached)return cached;
 }catch{/* Fall back to the network when storage cannot be read. */}
 return fetch(request);
}
async function cachedShell(){
 try{return await (await caches.open(cacheName)).match(shell)}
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
 if((url.href===base||url.href===shell)&&response.status>=500&&response.status<600){
  return await cachedShell()||response;
 }
 return response;
}
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET")return;
 if(event.request.mode==="navigate"&&event.request.url.startsWith(base)){
  event.respondWith(navigate(event.request));
 }else if(assets.includes(event.request.url)){
  event.respondWith(assetResponse(event.request,null));
 }else{
  const older=olderAsset(event.request);
  if(older)event.respondWith(assetResponse(event.request,older));
 }
});
