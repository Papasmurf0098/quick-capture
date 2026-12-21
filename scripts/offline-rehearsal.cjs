// Local developer utility only. The shipped app does not depend on it.
"use strict";
const {execFileSync}=require("node:child_process");
const {readFileSync}=require("node:fs");
const {createServer}=require("node:http");
const path=require("node:path");
const APP_ROOT="/quick-capture-rehearsal/";
const TYPES={
 "index.html":"text/html; charset=utf-8","sw.js":"application/javascript",
 "support.css":"text/css","planning.js":"application/javascript",
 "routine-qr.js":"application/javascript","extensions.js":"application/javascript",
 "support.js":"application/javascript","manifest.webmanifest":"application/manifest+json",
 "icon-192.png":"image/png","icon-512.png":"image/png"
};
function snapshot(revision){
 const cwd=path.join(__dirname,"..");
 const sha=execFileSync("git",["rev-parse","--verify","--end-of-options",revision+"^{commit}"],{cwd,encoding:"utf8"}).trim();
 if(!/^[a-f0-9]{40,64}$/.test(sha))throw Error("Expected a Git commit.");
 const files=new Map(Object.keys(TYPES).map(file=>[file,execFileSync("git",["show",sha+":"+file],{cwd})]));
 const release=/<meta name="quick-capture-release" content="([0-9]+)">/.exec(files.get("index.html").toString("utf8"))?.[1];
 if(!release||!files.get("sw.js").toString("utf8").includes("const version="+release+";"))throw Error("Snapshot has inconsistent release files.");
 return {files,release:Number(release)};
}
function handler([first,next],readPhase,port){
 return (request,response)=>{
  const send=(status,body="",type="text/plain; charset=utf-8")=>{
   response.writeHead(status,{"Content-Type":type,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
   response.end(body);
  };
  if(request.headers.host!=="127.0.0.1:"+port)return send(403,"Local rehearsal only.");
  if(request.method!=="GET")return send(405,"Use GET.");
  const raw=request.url.split("?")[0];
  if(!raw.startsWith(APP_ROOT))return send(404,"Fixture path only.");
  const file=raw.slice(APP_ROOT.length)||"index.html";
  if(!Object.hasOwn(TYPES,file))return send(404,"Fixture file not found.");
  const phase=readPhase();
  if(!["first","next","blank"].includes(phase))return send(503,"Synthetic outage.");
  if(phase==="blank"&&file==="index.html")return send(200,"",TYPES[file]);
  const body=(phase==="first"?first:next).get(file);
  return body?send(200,body,TYPES[file]):send(404,"Fixture file not found.");
 };
}
if(require.main===module){
 const [firstRef,nextRef,phaseFile,portArg]=process.argv.slice(2),port=Number(portArg);
 if(!firstRef||!nextRef||!phaseFile||!Number.isInteger(port)||port<1024||port>65535){
  console.error("Usage: node scripts/offline-rehearsal.cjs FIRST_COMMIT NEXT_COMMIT PHASE_FILE UNUSED_PORT");
  process.exit(1);
 }
 const first=snapshot(firstRef),next=snapshot(nextRef);
 if(first.release+1!==next.release)throw Error("Use consecutive app releases.");
 const phase=()=>{try{return readFileSync(phaseFile,"utf8").trim()}catch{return "down"}};
 const listener=handler([first.files,next.files],phase,port);
 createServer(listener).listen(port,"127.0.0.1",()=>{
  console.log("Synthetic releases "+first.release+" → "+next.release);
  console.log("Open http://127.0.0.1:"+port+APP_ROOT+" in a browser on this same computer.");
 });
}
module.exports={APP_ROOT,handler};
