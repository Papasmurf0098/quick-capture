// Synthetic desktop Node DOM probe, not device or native file-picker timing.
// TZ=America/New_York node --expose-gc scripts/measure-backup-duplicates.cjs [checkout]
const path=require("node:path"),assert=require("node:assert/strict");
const {performance}=require("node:perf_hooks");
const {load,row}=require(path.resolve(process.argv[2]??path.join(__dirname,".."),"tests/harness.cjs"));
const rows=Array.from({length:6000},(_,i)=>row("synthetic-"+i,{
 bucket:i%8===0?"long":"inbox",text:"Synthetic record "+i+"\n"+"x".repeat(550)
}));
const imported=rows.map((e,i)=>i%667===0?{...e,text:e.text+" changed"}:e);
const file=JSON.stringify(imported,null,2);
async function probe(){
 global.gc?.();
 const app=load(rows),t=performance.now();
 await app.receiptControl("file").onchange({target:{files:[{size:Buffer.byteLength(file),text:async()=>file}]}});
 const elapsed=performance.now()-t;
 assert.match(app.importResult(),/No new items.*6000 already on this device/);
 assert.match(app.receiptControl("import-result-differences").childNodes[0].childNodes[0].textContent,/9 backup rows differ/);
 assert.deepEqual(app.writes,[]);
 return Math.round(elapsed);
}
(async()=>{
 await probe();
 const samples=[];
 for(let i=0;i<7;i++)samples.push(await probe());
 samples.sort((a,b)=>a-b);
 console.log(JSON.stringify({bytes:Buffer.byteLength(file),rows:rows.length,changes:9,samplesMs:samples,medianMs:samples[3]}));
})().catch(error=>{console.error(error);process.exitCode=1});
