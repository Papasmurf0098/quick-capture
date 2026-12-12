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
