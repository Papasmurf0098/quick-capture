const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"), vm=require("node:vm");
const script=fs.readFileSync(require("node:path").join(__dirname,"..","sw.js"),"utf8");
const base="https://example.test/quick-capture/";
const saved={status:200,body:"cached Quick Capture"};
function worker({fetch,cached=saved,cacheError=false}){
 const listeners={};
 const reads=[];
 vm.runInNewContext(script,{
  URL,fetch,
  self:{registration:{scope:base},addEventListener(type,handler){listeners[type]=handler}},
  caches:{async open(){if(cacheError)throw Error("Cache unavailable");return {match(url){reads.push(url);return cached}}}}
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
  assert.deepEqual(reads,[base+"index.html"]);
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
  URL,
  self:{registration:{scope:base},addEventListener(type,fn){listeners[type]=fn},async skipWaiting(){}},
  caches:{async open(key){version=key;return {async addAll(list){assets=Array.from(list)}}}}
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
  const cache={body:path,status:200};
  const offline=worker({fetch:async()=>{throw Error("network offline")},cached:cache});
  assert.equal(await offline.resolve(new URL(path,base).href,"GET","cors"),cache);
 }
});

function updatingWorker({previous=[175,174],fetch=async()=>{throw Error("Offline")},cacheError=false}={}){
 const listeners={},prefix="quick-capture:"+base+":";
 const v=Number(script.match(/const version=(\d+)|prefix\+"v(\d+)"/).slice(1).find(Boolean));
 const differentScope="quick-capture:https://example.test/other/:v175";
 const foreign=prefix+"other";
 const live=new Map([[prefix+"v"+v,new Map([[base+"index.html",{body:"current HTML"}],[base+"support.js?v="+v,{body:"current JS"}]])],
  ...previous.map(n=>[prefix+"v"+n,new Map([[base+"index.html",{body:"older HTML "+n}],[base+"support.js?v="+n,{body:"older JS "+n}]])]),
  [differentScope,new Map()],[foreign,new Map()]]);
 const deleted=[];let claimed=false;
 const match=(cache,key)=>cache?.get(typeof key==="string"?key:key.url);
 const caches={async keys(){return [...live.keys()]},async delete(k){deleted.push(k);return live.delete(k)},
  async open(k){if(cacheError)throw Error("Cache disabled");return {match:q=>match(live.get(k),q)}},
  async match(q,options){if(cacheError)throw Error("Cache disabled");return match(live.get(options.cacheName),q)}};
 vm.runInNewContext(script,{URL,fetch,caches,self:{registration:{scope:base},clients:{async claim(){claimed=true}},addEventListener(type,handler){listeners[type]=handler}}});
 return {v,deleted,differentScope,foreign,empty(n){live.get(prefix+"v"+n).clear()},claimed:()=>claimed,async activate(){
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
 await assert.rejects(w.request("planning.js?v=175"),/Offline/);
});
test("a broken cache cannot prevent healthy network delivery of current assets",async()=>{
 const online={status:200,body:"network JavaScript"};
 const w=updatingWorker({cacheError:true,fetch:async()=>online});
 assert.equal(await w.request("support.js?v="+w.v),online);
});

test("a failed installation cannot evict the most recent usable old shell, and cleanup ignores newer caches",async()=>{
 const w=updatingWorker({previous:[176,175,174,178]});
 w.empty(176);await w.activate();
 assert.deepEqual(w.deleted,["quick-capture:"+base+":v176","quick-capture:"+base+":v174"]);
 assert.equal((await w.request("support.js?v=175")).body,"older JS 175");
});
