"use strict";
const prefix="quick-capture:"+self.registration.scope+":";
const version=381;
const cacheName=prefix+"v"+version;
const base=self.registration.scope;
const shell=new URL("index.html",base).href;
const files=["planning.js","routine-qr.js","extensions.js","support.js","support.css"];
const assetDigests={"planning.js":"b65312547bffa51565cc5ff87d9f9e73db70b8e9d2386bc263303cb81ed59e90","routine-qr.js":"f1b76a4e261a2884c3f387fb24b9b23f15c676ea32aba5ca905f857a9463a6b0","extensions.js":"4f30a7d4ad6171d0803956a539a1d71a9a2aec70232dcaf91cc44e29d7a94686","support.js":"f8a172147f195c12565fc1908bdfad4ca9d3ba45114a9032c299c3acd88b16de","support.css":"0b950f20c69acb7d005de482283e37331e0b11458f88eb84e6d1e96ce8a7961f"};
const versionedPaths=new Set(files.map(path=>new URL(path,base).href));
const releaseMarker=n=>'<meta name="quick-capture-release" content="'+n+'">';
const releaseHead=/<meta name="quick-capture-release" content="([1-9][0-9]{0,8})">/;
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
  let keep,partial;
  for(const key of older){
   const lookup=url=>caches.match(url,{cacheName:key});
   const page=await lookup(shell);
   if(!page)continue;
   partial??=key; // Keep assets for old open clients if no complete snapshot survives.
   if(await completeSavedShell(page,Number(key.slice(prefix.length+1)),lookup)){keep=key;break}
  }
  keep??=partial;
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
 let rejected=false;
 try{
  const cached=older?await caches.match(request,{cacheName:older}):await (await caches.open(cacheName)).match(request);
  if(cached){
   const url=new URL(request.url);
   if(!versionedPaths.has(url.origin+url.pathname)||usableAsset(url.pathname,cached))return cached;
   rejected=true;
  }
 }catch{/* Fall back to the network when storage cannot be read. */}
 // A cached error or HTML host page must not shadow a reachable script/style.
 // Keep the exact request URL; don't borrow another release or rewrite caches.
 return rejected?fetch(request,{cache:"reload"}):fetch(request);
}
async function completeSavedShell(page,n,lookup){
 try{
  if(!page?.ok||mediaType(page)!=="text/html"||!hasReleaseShell(await page.clone().text(),n))return;
  const complete=await Promise.all(files.map(async path=>usableAsset(path,await lookup(assetUrl(path,n)))));
  if(complete.every(Boolean))return page;
 }catch{/* A partial cache should not mask the network or the compatible saved copy. */}
}
async function cachedShell(){
 try{
  const cache=await caches.open(cacheName);
  return await completeSavedShell(await cache.match(shell),version,url=>cache.match(url));
 }catch{return undefined}
}
// v381 checks appointment timing before copying a plan without changing entry or backup formats.
// Review compatibility anew before changing this rollback release.
const compatibleRollback=380;
async function rollbackShell(){
 if(compatibleRollback!==version-1)return;
 const n=compatibleRollback,cacheName=prefix+"v"+n;
 try{
  const lookup=url=>caches.match(url,{cacheName});
  return await completeSavedShell(await lookup(shell),n,lookup);
 }catch{/* No usable, storage-compatible rollback. */}
}
async function readHomeRelease(response){
 let reader;
 try{
  reader=response.clone().body?.getReader();
  if(!reader)return null;
  const decoder=new TextDecoder();
  let head="",bytes=0;
  while(bytes<headLimit){
   const {value,done}=await reader.read();
   if(done)break;
   const chunk=value.subarray(0,headLimit-bytes);bytes+=chunk.byteLength;
   head+=decoder.decode(chunk,{stream:true});
   const match=releaseHead.exec(head);
   if(match)return Number(match[1]);
  }
 }catch{/* A malformed HTML response must not prevent the cached app from opening. */}
 finally{
  // The clone shares a stream with the response. Do not wait for the original to drain.
  reader?.cancel().catch(()=>{});
 }
 return null;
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
  const unavailable=response.status>=500&&response.status<600||response.status===204||response.status===205;
  let cached;
  if(unavailable)cached=await fallback();
  else if(response.status===200&&response.headers){
   const liveRelease=mediaType(response)==="text/html"?await readHomeRelease(response):null;
   if(liveRelease===null)cached=await fallback();
   // If missing the active copy, let a recognizable live release load.
   else if(liveRelease!==version)cached=await active();
  }
  if(cached){abort();return cached}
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
