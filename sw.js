"use strict";
const prefix="quick-capture:"+self.registration.scope+":";
const version=331;
const cacheName=prefix+"v"+version;
const base=self.registration.scope;
const shell=new URL("index.html",base).href;
const files=["planning.js","routine-qr.js","extensions.js","support.js","support.css"];
const assetDigests={"planning.js":"b65312547bffa51565cc5ff87d9f9e73db70b8e9d2386bc263303cb81ed59e90","routine-qr.js":"f1b76a4e261a2884c3f387fb24b9b23f15c676ea32aba5ca905f857a9463a6b0","extensions.js":"47497cf77397e0dd461b075fbfdaa58f48e6587b835d1a4c8cd794085b2daebe","support.js":"29d5ba861bf70c11f5d7bf13fd940bc1f02898d7a11b501264b709ef4bc96877","support.css":"0b950f20c69acb7d005de482283e37331e0b11458f88eb84e6d1e96ce8a7961f"};
const versionedPaths=new Set(files.map(path=>new URL(path,base).href));
const releaseMarker=n=>'<meta name="quick-capture-release" content="'+n+'">';
const marker=releaseMarker(version);
const assetUrl=(path,n)=>new URL(path,base).href+"?v="+n;
const headLimit=4096;
const assets=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png"].map(path=>new URL(path,base).href)
 .concat([...versionedPaths].map(path=>path+"?v="+version));
function mediaType(response){
 return response?.headers?.get("content-type")?.split(";")[0].trim().toLowerCase();
}
function hasReleaseShell(text,n){
 return text.slice(0,headLimit).includes(releaseMarker(n))&&files.every(path=>{
  const attribute=path.endsWith(".css")?"href":"src";
  return text.includes(attribute+'="./'+path+'?v='+n+'"');
 });
}
function usableAsset(path,response){
 const type=mediaType(response);
 return response?.ok&&(path.endsWith(".css")?type==="text/css":
  ["application/javascript","text/javascript","application/x-javascript"].includes(type));
}
async function install(){
 const cache=await caches.open(cacheName);
 try{
  // Pages may publish the worker before the matching HTML or serve an old HTTP cache entry.
  await cache.addAll(assets.map(url=>new Request(url,{cache:"reload"})));
  const html=await cache.match(shell);
  const text=html?.ok&&mediaType(html)==="text/html"?await html.text():"";
  if(!hasReleaseShell(text,version))throw Error("Quick Capture shell does not match this release.");
  await Promise.all(files.map(async path=>{
   const result=await cache.match(assetUrl(path,version));
   if(!usableAsset(path,result))throw Error("Quick Capture asset is unavailable or has the wrong type.");
   const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",await result.arrayBuffer()));
   const hex=Array.from(digest,b=>b.toString(16).padStart(2,"0")).join("");
   if(hex!==assetDigests[path])throw Error("Quick Capture asset does not match this release.");
  }));
 }catch(error){
  // This release was not verified. Older caches are still owned by the active worker.
  try{await caches.delete(cacheName)}catch{}
  throw error;
 }
 await self.skipWaiting();
}
self.addEventListener("install",event=>event.waitUntil(install()));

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
// v331 adds an optional creation ID to local timer records; v330 reads
// the existing clock fields but does not enforce the new check. Do not
// automatically open old code against newer local data, or carry approval
// into the next release without a new compatibility review.
const compatibleRollback=330;
async function rollbackShell(){
 if(compatibleRollback!==version-1)return;
 const n=compatibleRollback,cacheName=prefix+"v"+n;
 try{
  const page=await caches.match(shell,{cacheName});
  if(!page?.ok||mediaType(page)!=="text/html"||!hasReleaseShell(await page.clone().text(),n))return;
  const complete=await Promise.all(files.map(async path=>usableAsset(path,
   await caches.match(assetUrl(path,n),{cacheName}))));
  if(complete.every(Boolean))return page;
 }catch{/* No usable, storage-compatible rollback. */}
}
async function matchesActiveRelease(response){
 let reader;
 try{
  reader=response.clone().body?.getReader();
  if(!reader)return false;
  const decoder=new TextDecoder();
  let head="",bytes=0;
  while(bytes<headLimit){
   const {value,done}=await reader.read();
   if(done)break;
   const chunk=value.subarray(0,headLimit-bytes);bytes+=chunk.byteLength;
   head+=decoder.decode(chunk,{stream:true});
   if(head.includes(marker))return true;
  }
 }catch{/* A malformed HTML response must not prevent the cached app from opening. */}
 finally{
  // The clone shares a stream with the response. Do not wait for the original to drain.
  reader?.cancel().catch(()=>{});
 }
 return false;
}
const homeNetworkGraceMs=2000;
async function navigate(request){
 const url=new URL(request.url);url.search="";url.hash="";
 if(url.href!==base&&url.href!==shell)return fetch(request);
 const controller=new AbortController();
 const abort=()=>controller.abort();
 if(request.signal?.aborted)abort();
 else request.signal?.addEventListener("abort",abort,{once:true});
 let timer,activeLookup,cacheLookup;
 const active=()=>activeLookup??=cachedShell();
 const fallback=()=>cacheLookup??=active().then(cached=>cached??rollbackShell());
 const online=(async()=>{
  let response;
  try{response=await fetch(request,{signal:controller.signal})}catch(error){
   const cached=await fallback();
   if(cached)return cached;
   throw error;
  }
  const type=mediaType(response);
  // A successful status can still be a hosting placeholder instead of an app.
  // Fall back only for the exact home and only when a saved release exists.
  const unavailable=response.status>=500&&response.status<600||response.status===204||response.status===205;
  if(unavailable||response.status===200&&type!==undefined&&(type!=="text/html"||!await matchesActiveRelease(response))){
   // Without the active copy, a live HTML release may be newer. Let it load
   // normally rather than preferring a rollback just because its marker differs.
   const cached=await (unavailable?fallback():active());
   if(cached){abort();return cached}
  }
  return response;
 })();
 const network=online.then(response=>({response}));
 const delayed=new Promise(resolve=>{
  timer=setTimeout(()=>{
   // No saved release: keep waiting for the actual page, not a blank offline substitute.
   resolve(fallback().then(cached=>cached?{cached}:network));
  },homeNetworkGraceMs);
 });
 try{
  const winner=await Promise.race([network,delayed]);
  // Cancel only if the cache won; a slow cache lookup can finish after the
  // real response was already returned and must not interrupt its body.
  if(winner.cached){abort();return winner.cached}
  return winner.response;
 }
 finally{
  clearTimeout(timer);
  request.signal?.removeEventListener("abort",abort);
 }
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
