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
