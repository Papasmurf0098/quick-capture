const {test}=require("node:test");
const assert=require("node:assert/strict");
const {APP_ROOT,handler}=require("../scripts/offline-rehearsal.cjs");
function call(serve,url,method="GET",host="127.0.0.1:41783"){
 let status,headers,body;
 serve({url,method,headers:{host}},{writeHead(s,h){status=s;headers=h},end(b){body=b}});
 return {status,headers,body};
}
test("offline rehearsal serves exact snapshot bytes and local fixture-only routes",()=>{
 const first=Buffer.from("snapshot one"),second=Buffer.from("snapshot two"),snapshots=[new Map([["index.html",first]]),new Map([["index.html",second]])];
 let phase="first";
 const serve=handler(snapshots,()=>phase,41783);
 assert.equal(call(serve,APP_ROOT).body,first);
 phase="next";
 assert.equal(call(serve,APP_ROOT+"index.html?from=shortcut").body,second);
 assert.equal(call(serve,APP_ROOT+"index.html").headers["Cache-Control"],"no-store");
 assert.equal(call(serve,APP_ROOT+"../NEXT_SESSION.md").status,404);
 assert.equal(call(serve,APP_ROOT+"index.html","POST").status,405);
 assert.equal(call(serve,APP_ROOT,"GET","example.org:41783").status,403);
});
test("offline rehearsal can serve blank home without affecting worker assets or mutate nothing in down mode",()=>{
 const script=Buffer.from("synthetic-worker");
 const snapshot=new Map([["index.html",Buffer.from("live")],["sw.js",script]]);
 let phase="blank";
 const serve=handler([snapshot,snapshot],()=>phase,41783);
 assert.equal(call(serve,APP_ROOT).body,"");
 assert.equal(call(serve,APP_ROOT+"sw.js").body,script);
 phase="down";
 assert.equal(call(serve,APP_ROOT).status,503);
 assert.equal(call(serve,APP_ROOT+"sw.js").status,503);
 phase="incorrect";
 assert.equal(call(serve,APP_ROOT).status,503);
});
