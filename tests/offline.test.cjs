const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"), vm=require("node:vm");
const script=fs.readFileSync(require("node:path").join(__dirname,"..","sw.js"),"utf8");
const base="https://example.test/quick-capture/";
const release=Number(script.match(/const version=(\d+)/)[1]);
const localHTML=fs.readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8");
const mimeHtml={"Content-Type":"text/html; charset=utf-8"};
const responseHTML=body=>new Response(body,{headers:mimeHtml});
const marker=n=>'<meta name="quick-capture-release" content="'+n+'">';
const crypto=require("node:crypto").webcrypto;
const core=["planning.js","routine-qr.js","extensions.js","support.js","support.css"];
const savedURL=base+"index.html";
const assetURLs=n=>core.map(path=>base+path+"?v="+n);
const savedLookups=[savedURL,...assetURLs(release)];
const cachedHTML=(n,body)=>Object.assign(
 {ok:true,status:200,headers:new Headers(mimeHtml),body},
 {clone:()=>responseHTML(marker(n)+core.map(path=>path.endsWith(".css")?
  '<link href="./'+path+'?v='+n+'">':'<script src="./'+path+'?v='+n+'"></script>').join("")+body)}
);
const cachedAsset=(url,body)=>({ok:true,headers:new Headers({"Content-Type":url.includes(".css?")?"text/css":"application/javascript"}),body});
const saved=cachedHTML(release,"cached Quick Capture");
const assetFile=url=>new Response(fs.readFileSync(require("node:path").join(__dirname,"..",new URL(url).pathname.split("/").at(-1))),{headers:{"Content-Type":url.includes(".css?")?"text/css":"application/javascript"}});

function worker({fetch,cached=saved,cacheError=false,timers={setTimeout,clearTimeout}}){
 const listeners={};
 const reads=[];
 vm.runInNewContext(script,{
  URL,fetch,TextDecoder,AbortController,...timers,
  self:{registration:{scope:base},addEventListener(type,handler){listeners[type]=handler}},
  caches:{async open(){if(cacheError)throw Error("Cache unavailable");return {match(url){reads.push(url);return url===savedURL||cached!==saved?cached:cachedAsset(url)}}}}
 });
 return {reads,resolve(url=base,method="GET",mode="navigate"){
  let response;
  listeners.fetch({request:{url,method,mode},respondWith(value){response=value}});
  return response;
 }};
}
test("the saved app opens when the home-page fetch returns a temporary server error",async()=>{
 for(const status of [500,502,503,504]){
  const {reads,resolve}=worker({fetch:async()=>({status})});
  assert.equal(await resolve(base+"?view=home"),saved);
  assert.deepEqual(reads,savedLookups);
 }
});
test("the saved app still opens on a network rejection",async()=>{
 const {resolve}=worker({fetch:async()=>{throw Error("Offline")}});
 assert.equal(await resolve(),saved);
});
test("healthy responses and ordinary 404s are not masked by the saved app",async()=>{
 for(const status of [200,404]){
  const response={status};
  const {reads,resolve}=worker({fetch:async()=>response});
  assert.equal(await resolve(),response);
  assert.deepEqual(reads,[]);
 }
});
test("a first-time outage or cache error shows the original server response",async()=>{
 const response={status:503};
 for(const setup of [{cached:null},{cacheError:true}]){
  const {resolve}=worker({fetch:async()=>response,...setup});
  assert.equal(await resolve(base+"index.html"),response);
 }
});
test("a server error on another path, or a non-GET, does not get a cached shell",async()=>{
 const response={status:502}, {reads,resolve}=worker({fetch:async()=>response});
 assert.equal(await resolve(base+"other.html"),response);
 assert.equal(resolve(base,"POST"),undefined);
 assert.deepEqual(reads,[]);
});

test("the Pages subdirectory installs all local scripts and styles with the current cache version",async()=>{
 const listeners={};
 let version,assets,installed;
 vm.runInNewContext(script,{
  URL,Request,crypto,
  self:{registration:{scope:base},addEventListener(type,fn){listeners[type]=fn},async skipWaiting(){}},
  caches:{async open(key){version=key;return {async addAll(list){assets=Array.from(list,x=>typeof x==="string"?x:x.url)},async match(url){
   return url.endsWith("index.html")?new Response(localHTML,{headers:{"Content-Type":"text/html"}}):assetFile(url);
  }}}}
 });
 listeners.install({waitUntil(promise){installed=promise}});
 await installed;
 const html=fs.readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8");
 const dependencies=[...html.matchAll(/(?:src|href)="\.\/([^"]+\.(?:js|css)\?v=(\d+))"/g)];
 assert.deepEqual(dependencies.map(m=>m[1].split("?")[0]).sort(),["extensions.js","planning.js","routine-qr.js","support.css","support.js"]);
 for(const [,path,v] of dependencies){
  assert.equal(version,"quick-capture:"+base+":v"+v);
  assert.ok(assets.includes(new URL(path,base).href));
  assert.ok(fs.existsSync(require("node:path").join(__dirname,"..",path.split("?")[0])));
  const cache=cachedAsset(new URL(path,base).href,path);
  const offline=worker({fetch:async()=>{throw Error("network offline")},cached:cache});
  assert.equal(await offline.resolve(new URL(path,base).href,"GET","cors"),cache);
 }
});

function updatingWorker({previous=[175,174],fetch=async()=>{throw Error("Offline")},cacheError=false}={}){
 const listeners={},prefix="quick-capture:"+base+":";
 const v=Number(script.match(/const version=(\d+)|prefix\+"v(\d+)"/).slice(1).find(Boolean));
 const differentScope="quick-capture:https://example.test/other/:v175";
 const foreign=prefix+"other";
 const snapshot=(n,html,js)=>new Map([[savedURL,cachedHTML(n,html)],...assetURLs(n).map(url=>[url,cachedAsset(url,js)])]);
 const live=new Map([[prefix+"v"+v,snapshot(v,"current HTML","current JS")],
  ...previous.map(n=>[prefix+"v"+n,snapshot(n,"older HTML "+n,"older JS "+n)]),
  [differentScope,new Map()],[foreign,new Map()]]);
 const deleted=[];let claimed=false;
 const match=(cache,key)=>cache?.get(typeof key==="string"?key:key.url);
 const caches={async keys(){return [...live.keys()]},async delete(k){deleted.push(k);return live.delete(k)},
  async open(k){if(cacheError)throw Error("Cache disabled");return {match:q=>match(live.get(k),q)}},
  async match(q,options){if(cacheError)throw Error("Cache disabled");return match(live.get(options.cacheName),q)}};
 vm.runInNewContext(script,{URL,fetch,caches,AbortController,setTimeout,clearTimeout,self:{registration:{scope:base},clients:{async claim(){claimed=true}},addEventListener(type,handler){listeners[type]=handler}}});
 return {v,deleted,differentScope,foreign,replace(n,file,value){live.get(prefix+"v"+n).set(base+file+"?v="+n,value)},remove(n,file){live.get(prefix+"v"+n).delete(base+file+"?v="+n)},empty(n){live.get(prefix+"v"+n).clear()},claimed:()=>claimed,async activate(){
  let job;listeners.activate({waitUntil(p){job=p}});await job;
 },request(path,method="GET",mode="cors"){
  let result;listeners.fetch({request:{url:new URL(path,base).href,method,mode},respondWith(p){result=p}});return result;
 }};
}
test("activation keeps one older exact-version asset set for already open clients, scoped to this app",async()=>{
 const w=updatingWorker();await w.activate();
 assert.equal(w.claimed(),true);
 assert.deepEqual(w.deleted,["quick-capture:"+base+":v174"]);
 assert.equal((await w.request("support.js?v=175"))?.body,"older JS 175");
 assert.equal((await w.request("support.js?v="+w.v)).body,"current JS");
 assert.equal((await w.request("./","GET","navigate")).body,"current HTML");
});
test("only exact older app-asset URLs can get rollback caching, never unrelated paths or future versions",async()=>{
 const w=updatingWorker();await w.activate();
 for(const path of ["other.js?v=175","x/support.js?v=175","support.js?v=175&x=1","support.js?v=0175","https://example.test/other/support.js?v=175","support.js?v=999999"]){
  assert.equal(w.request(path),undefined,path);
 }
 for(const method of ["POST","HEAD"])assert.equal(w.request("support.js?v=175",method),undefined);
 await assert.rejects(w.request("planning.js?v=174"),/Offline/);
});
test("a broken cache cannot prevent healthy network delivery of current assets",async()=>{
 const online={status:200,body:"network JavaScript"};
 const w=updatingWorker({cacheError:true,fetch:async()=>online});
 assert.equal(await w.request("support.js?v="+w.v),online);
});

test("a failed installation cannot evict the most recent usable old shell, and cleanup ignores newer caches",async()=>{
 const w=updatingWorker({previous:[176,175,174,999]});
 w.empty(176);await w.activate();
 assert.deepEqual(w.deleted,["quick-capture:"+base+":v176","quick-capture:"+base+":v174"]);
 assert.equal((await w.request("support.js?v=175")).body,"older JS 175");
});

test("a newer HTML shell waits for the matching worker while the current offline shell is usable",async()=>{
 const online=responseHTML(marker(release+1)+"new shell");
 const {reads,resolve}=worker({fetch:async()=>online});
 assert.equal(await resolve(base+"?view=home"),saved);
 assert.deepEqual(reads,savedLookups);
});

test("a healthy matching HTML stream remains readable, while missing cache never strands the online page",async()=>{
 const matching=responseHTML(marker(release)+"matching shell");
 const same=worker({fetch:async()=>matching});
 assert.equal(await same.resolve(),matching);
 assert.equal(await matching.text(),marker(release)+"matching shell");
 assert.deepEqual(same.reads,[]);
 const early=responseHTML(marker(release+1)+"first online load");
 const uncached=worker({fetch:async()=>early,cached:null});
 assert.equal(await uncached.resolve(),early);
 assert.equal(await early.text(),marker(release+1)+"first online load");
});

test("the offline shell is not substituted for another path on a rejected network request",async()=>{
 const {reads,resolve}=worker({fetch:async()=>{throw Error("Offline")}});
 await assert.rejects(resolve(base+"other.html"),/Offline/);
 assert.deepEqual(reads,[]);
});

function installWorker({html=localHTML,asset=assetFile}={}){
 const listeners={},stats={requests:[],deleted:[],skipped:false};
 vm.runInNewContext(script,{
  URL,Request,crypto,
  self:{registration:{scope:base},addEventListener(type,handler){listeners[type]=handler},async skipWaiting(){stats.skipped=true}},
  caches:{async open(){return {async addAll(requests){stats.requests=Array.from(requests)},async match(url){return url.endsWith("index.html")?responseHTML(html):asset(url)}}},
   async delete(key){stats.deleted.push(key)}}
 });
 return {stats,install(){let job;listeners.install({waitUntil(p){job=p}});return job}};
}
test("install requires the release marker, exact shell asset versions and fresh requests",async()=>{
 const complete=installWorker();await complete.install();
 assert.ok(complete.stats.requests.every(r=>r.cache==="reload"));
 assert.equal(complete.stats.skipped,true);
 assert.deepEqual(complete.stats.deleted,[]);
 for(const html of [
  localHTML.replace(marker(release),marker(release-1)),
  localHTML.replace("support.js?v="+release,"support.js?v="+(release-1))
 ]){
  const bad=installWorker({html});await assert.rejects(bad.install(),/shell|release/i);
  assert.equal(bad.stats.skipped,false);
  assert.deepEqual(bad.stats.deleted,["quick-capture:"+base+":v"+release]);
 }
});
test("an HTML error delivered as a successful CSS or JS asset cannot activate an incomplete install",async()=>{
 const bad=installWorker({asset:url=>url.includes("support.js")?responseHTML("HTML error instead of script"):assetFile(url)});
 await assert.rejects(bad.install(),/asset/i);
 assert.equal(bad.stats.skipped,false);
 assert.deepEqual(bad.stats.deleted,["quick-capture:"+base+":v"+release]);
});

test("the release marker can span stream chunks without consuming the returned matching page",async()=>{
 const text=marker(release)+" and visible text",encoder=new TextEncoder();
 const stream=new ReadableStream({start(controller){
  for(const part of [text.slice(0,18),text.slice(18,36),text.slice(36)])controller.enqueue(encoder.encode(part));
  controller.close();
 }});
 const online=new Response(stream,{headers:mimeHtml});
 const {reads,resolve}=worker({fetch:async()=>online});
 assert.equal(await resolve(),online);
 assert.equal(await online.text(),text);
 assert.deepEqual(reads,[]);
});

test("correctly typed but older script bytes cannot be committed into the current offline cache",async()=>{
 const mixed=installWorker({asset:url=>url.includes("support.js")?
  new Response("old release script",{headers:{"Content-Type":"application/javascript"}}):assetFile(url)});
 await assert.rejects(mixed.install(),/asset does not match this release/);
 assert.equal(mixed.stats.skipped,false);
 assert.deepEqual(mixed.stats.deleted,["quick-capture:"+base+":v"+release]);
});

function homeClock(){
 let pending=null,delay=null;
 return {timers:{setTimeout(fn,ms){pending=fn;delay=ms;return 1},clearTimeout(){pending=null}},
  fire(){assert.ok(pending,"home fallback timer");const fn=pending;pending=null;fn()},
  pending:()=>Boolean(pending),delay:()=>delay};
}
function pendingNetwork(){
 let resolve,reject,signal;
 const promise=new Promise((yes,no)=>{resolve=yes;reject=no});
 return {fetch(_request,options){signal=options?.signal;signal?.addEventListener("abort",()=>reject(Error("Aborted")),{once:true});return promise},resolve,reject,signal:()=>signal};
}
test("an indefinitely pending home fetch falls back to the saved app and cancels network work",async()=>{
 const net=pendingNetwork(),clock=homeClock();
 const w=worker({fetch:net.fetch,timers:clock.timers});
 const result=w.resolve(base+"?view=home");
 assert.equal(clock.delay(),2000);
 clock.fire();
 assert.equal(await result,saved);
 assert.equal(net.signal().aborted,true);
 assert.deepEqual(w.reads,savedLookups);
});
test("the timeout includes reading a stalled HTML head",async()=>{
 const clock=homeClock();
 let readHead;
 const reading=new Promise(resolve=>{readHead=resolve});
 const online={status:200,headers:new Headers(mimeHtml),clone(){
  return {body:{getReader(){return {read(){readHead();return new Promise(()=>{})},async cancel(){}}}}};
 }};
 const w=worker({timers:clock.timers,fetch:async()=>online});
 const result=w.resolve();
 await reading;clock.fire();
 assert.equal(await result,saved);
});
test("a healthy home response clears its timer without consulting the cache",async()=>{
 const clock=homeClock(),online=responseHTML(marker(release)+"matching shell");
 const w=worker({timers:clock.timers,fetch:async()=>online});
 assert.equal(await w.resolve(),online);
 assert.equal(clock.pending(),false);assert.deepEqual(w.reads,[]);
});
test("without a saved copy, slow first connections keep waiting for the real page",async()=>{
 const clock=homeClock(),net=pendingNetwork(),online=responseHTML(marker(release));
 const w=worker({timers:clock.timers,fetch:net.fetch,cached:null});
 const result=w.resolve();clock.fire();await Promise.resolve();
 assert.equal(net.signal().aborted,false);
 net.resolve(online);assert.equal(await result,online);
 assert.deepEqual(w.reads,[base+"index.html"]);
});
test("other navigation stays network-only without creating a home timer",async()=>{
 const clock=homeClock(),net=pendingNetwork(),w=worker({timers:clock.timers,fetch:net.fetch});
 const result=w.resolve(base+"other.html");
 assert.equal(clock.pending(),false);
 net.resolve({status:404});
 assert.equal((await result).status,404);assert.deepEqual(w.reads,[]);
});

test("a slow cache lookup cannot abort the online page once that page has won the race",async()=>{
 const clock=homeClock(),net=pendingNetwork(),cache=pendingNetwork();
 const w=worker({timers:clock.timers,fetch:net.fetch,cached:cache.fetch()});
 const result=w.resolve();clock.fire();
 const online=responseHTML(marker(release)+"healthy body");net.resolve(online);
 assert.equal(await result,online);
 cache.resolve(saved);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(net.signal().aborted,false);
 assert.equal(await online.text(),marker(release)+"healthy body");
});

test("an installed app uses its verified copy if the exact home returns non-HTML content",async()=>{
 for(const type of ["text/plain; charset=utf-8","application/json","application/octet-stream"]){
  for(const url of [base,base+"index.html?from=shortcut"]){
   const response=new Response("Not the Quick Capture app",{headers:{"Content-Type":type}});
   const {reads,resolve}=worker({fetch:async()=>response});
   assert.equal(await resolve(url),saved);
   assert.deepEqual(reads,savedLookups);
  }
 }
});
test("successful no-content and reset-content responses cannot substitute for the saved home",async()=>{
 for(const status of [204,205]){
  const response=new Response(null,{status});
  const {resolve}=worker({fetch:async()=>response});
  assert.equal(await resolve(),saved);
 }
});
test("a first visit keeps an unexpected home response when a saved app is unavailable",async()=>{
 const response=new Response("Hosting fallback",{headers:{"Content-Type":"text/plain"}});
 for(const state of [{cached:null},{cacheError:true}]){
  const {resolve}=worker({...state,fetch:async()=>response});
  assert.equal(await resolve(),response);
 }
});
test("new fallback does not replace denied, missing, or retired homes, or any unrelated page",async()=>{
 for(const status of [401,403,404,410]){
  const response=new Response("Not available",{status,headers:{"Content-Type":"text/plain"}});
  const {reads,resolve}=worker({fetch:async()=>response});
  assert.equal(await resolve(),response);
  assert.deepEqual(reads,[]);
 }
 const response=new Response("Fixture",{headers:{"Content-Type":"text/plain"}});
 const {reads,resolve}=worker({fetch:async()=>response});
 assert.equal(await resolve(base+"tests/fixture.txt"),response);
 assert.deepEqual(reads,[]);
});
test("a replaced home response cancels the unused network body, but a first visit does not",async()=>{
 for(const cached of [saved,null]){
  let signal;
  const response=new Response("Wrong content",{headers:{"Content-Type":"text/plain"}});
  const {resolve}=worker({cached,fetch:async(_request,options)=>{signal=options.signal;return response}});
  assert.equal(await resolve(),cached??response);
  assert.equal(signal.aborted,Boolean(cached));
 }
});

const rollbackTestRelease=389;
function rollbackFixture({current=false,incomplete=[],mismatched=[],fetch=async()=>{throw Error("Offline")}}={}){
 const release=rollbackTestRelease,here=release-1,prior=release-2,prefix="quick-capture:"+base+":";
 const listeners={},paths=["planning.js","routine-qr.js","extensions.js","support.js","support.css"];
 const cache=n=>new Map([[base+"index.html",responseHTML(marker(mismatched.includes(n)?n-1:n)+
  paths.map(path=>path.endsWith(".css")?'<link href="./'+path+'?v='+n+'">':'<script src="./'+path+'?v='+n+'"></script>').join("")+" saved app "+n)],
  ...paths.filter(path=>!incomplete.includes(n)||path!=="support.js").map(path=>[base+path+"?v="+n,assetFile(base+path+"?v="+n)])]);
 const live=new Map([...(current?[[prefix+"v"+release,cache(release)]]:[]),[prefix+"v"+here,cache(here)],[prefix+"v"+prior,cache(prior)],
  [prefix+"v"+(release+1),cache(release+1)],["quick-capture:https://example.test/other/:v"+here,cache(here)]]);
 const lookup=(key,request)=>live.get(key)?.get(typeof request==="string"?request:request.url)?.clone();
 vm.runInNewContext(script.replace(/const version=\d+;/,"const version="+release+";"),{URL,fetch,TextDecoder,AbortController,setTimeout,clearTimeout,
  self:{registration:{scope:base},addEventListener(type,handler){listeners[type]=handler}},
  caches:{async keys(){return [...live.keys()]},async open(k){return {match:q=>lookup(k,q)}},async match(q,{cacheName}){return lookup(cacheName,q)}}});
 return {here,prior,request(path,mode="navigate"){
  let job;listeners.fetch({request:{url:new URL(path,base).href,mode,method:"GET"},respondWith(p){job=p}});return job;
 }};
}
test("offline home recovers with the exact prior saved app if the active shell is missing",async()=>{
 const w=rollbackFixture();
 assert.match(await (await w.request("./?from=home-screen")).text(),new RegExp("saved app "+w.here));
 assert.equal(await (await w.request("support.js?v="+w.here,"cors")).text(),await assetFile(base+"support.js?v="+w.here).text());
});
test("offline home rejects partial or mixed copies and ignores other caches",async()=>{
 for(const options of [{incomplete:[rollbackTestRelease-1]},{mismatched:[rollbackTestRelease-1]}]){
  const w=rollbackFixture(options);
  await assert.rejects(w.request("index.html"),/Offline/);
 }
 const w=rollbackFixture({incomplete:[rollbackTestRelease-1],mismatched:[rollbackTestRelease-2]});
 await assert.rejects(w.request("./"),/Offline/);
});
test("a healthy live shell or missing route is not masked by the older offline shell",async()=>{
 const matching=rollbackFixture({fetch:async()=>responseHTML(marker(rollbackTestRelease)+" matching live")});
 assert.match(await (await matching.request("./")).text(),/matching live/);
 const denied=rollbackFixture({fetch:async()=>new Response("Not available",{status:404})});
 assert.equal((await denied.request("./")).status,404);
 await assert.rejects(rollbackFixture().request("other.html"),/Offline/);
});

test("a temporary server failure can use a complete prior copy, but a live newer home still loads",async()=>{
 const down=rollbackFixture({fetch:async()=>new Response("Try later",{status:503})});
 assert.match(await (await down.request("./")).text(),new RegExp("saved app "+down.here));
 const newer=rollbackFixture({fetch:async()=>responseHTML(marker(rollbackTestRelease+1)+" live newer")});
 assert.match(await (await newer.request("./")).text(),/live newer/);
});

test("unusable successful home replies fall back to the compatible saved release when current shell is missing",async()=>{
 for(const [body,headers] of [
  ["<html><title>Host preview</title></html>",mimeHtml],
  ["",mimeHtml],
  ["Maintenance",{"Content-Type":"text/plain"}],
  [new Uint8Array([0,1]),{}]
 ]){
  let networkSignal;
  const response=new Response(body,{headers});
  const w=rollbackFixture({fetch:async(_request,options)=>{networkSignal=options.signal;return response}});
  assert.match(await (await w.request("index.html?from=shortcut")).text(),new RegExp("saved app "+w.here));
  assert.equal(networkSignal.aborted,true);
 }
});

test("an unusable online home remains visible if the fallback release is incomplete",async()=>{
 let signal;
 const response=responseHTML("<p>Host maintenance</p>");
 const w=rollbackFixture({incomplete:[rollbackTestRelease-1],fetch:async(_request,options)=>{signal=options.signal;return response}});
 assert.equal(await w.request("./"),response);
 assert.equal(signal.aborted,false);
 assert.match(await response.text(),/Host maintenance/);
});

test("a saved home missing a script uses the complete compatible predecessor, not a blank app",async()=>{
 const w=rollbackFixture({current:true,incomplete:[rollbackTestRelease]});
 assert.match(await (await w.request("./")).text(),new RegExp("saved app "+w.here+"$"));
});

test("an invalid active snapshot cannot mask healthy newer HTML or a hosting failure",async()=>{
 const newer=responseHTML(marker(rollbackTestRelease+1)+" newer healthy page");
 const partial=rollbackFixture({current:true,mismatched:[rollbackTestRelease],fetch:async()=>newer});
 assert.equal(await partial.request("./"),newer);
 const unavailable=new Response("Temporary outage",{status:503});
 const both=rollbackFixture({current:true,incomplete:[rollbackTestRelease,rollbackTestRelease-1],fetch:async()=>unavailable});
 assert.equal(await both.request("./"),unavailable);
});

test("activation keeps the most recent complete older copy even if a newer partial copy still has HTML",async()=>{
 const w=updatingWorker({previous:[176,175,174]});
 w.remove(176,"support.css");await w.activate();
 assert.equal(w.claimed(),true);
 assert.deepEqual(w.deleted,["quick-capture:"+base+":v176","quick-capture:"+base+":v174"]);
 assert.equal((await w.request("support.js?v=175")).body,"older JS 175");
});

test("a versioned script served with an unusable cached response loads from the network instead",async()=>{
 const online=new Response("/* javascript recovery */",{headers:{"Content-Type":"application/javascript"}});
 const requested=savedURL.replace("index.html","support.js")+"?v="+release;
 for(const broken of [
  responseHTML("<html>host error</html>"),
  new Response("missing",{status:404,headers:{"Content-Type":"application/javascript"}})
 ]){
  let calls=0;
  const w=worker({cached:broken,fetch:async(request,options)=>{
   calls++;assert.equal(request.url,requested);assert.equal(options?.cache,"reload");return online;
  }});
  assert.equal(await w.resolve(requested,"GET","cors"),online);
  assert.equal(calls,1);
 }
});

test("an unusable prior stylesheet never substitutes another cached release",async()=>{
 const online=new Response("/* older stylesheet from network */",{headers:{"Content-Type":"text/css"}});
 let calls=0;const w=updatingWorker({fetch:async(request,options)=>{
  calls++;assert.equal(request.url,base+"support.css?v=175");assert.equal(options?.cache,"reload");return online;
 }});
 w.replace(175,"support.css",responseHTML("not a stylesheet"));
 assert.equal(await w.request("support.css?v=175"),online);
 assert.equal((await w.request("support.css?v="+w.v)).body,"current JS");
 assert.equal(calls,1);
});

test("the ordinary non-code offline assets still use their own saved copy",async()=>{
 const icon=new Response(new Uint8Array([1,2,3]),{headers:{"Content-Type":"image/png"}});
 const w=worker({cached:icon,fetch:async()=>{throw Error("Offline")}});
 assert.equal(await w.resolve(base+"icon-192.png","GET","no-cors"),icon);
});
