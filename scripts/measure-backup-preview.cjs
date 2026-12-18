// Synthetic desktop Node DOM probe, not device or file-picker performance.
// Run: TZ=America/New_York node --expose-gc scripts/measure-backup-preview.cjs [checkout]
const path=require('node:path');
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {load,row}=require(path.resolve(process.argv[2]??path.join(__dirname,'..'),'tests/harness.cjs'));
const windows=480;
const days=Array.from({length:windows},(_,i)=>new Date(Date.UTC(2026,11,9+i)).toISOString().slice(0,10));
const local=[...days.flatMap((day,i)=>Array.from({length:i%3},(_,j)=>row('local-'+i+'-'+j,{plannedFor:day,todayRank:j}))),
 ...Array.from({length:7520},(_,i)=>row('local-note-'+i))];
const incoming=[...days.flatMap((day,i)=>Array.from({length:1+i%4},(_,j)=>row('incoming-'+i+'-'+j,{plannedFor:day,todayRank:j}))),
 ...Array.from({length:2800},(_,i)=>row('incoming-note-'+i))];
async function probe(){
 const app=load(local);
 const start=performance.now();await app.previewRows(incoming);const elapsed=performance.now()-start;
 assert.equal(app.previewOpen(),true);
 assert.match(app.previewText(),/^4000 new items · 0 skipped[\s\S]*priorities won’t fit/);
 assert.equal(app.writes.length,0);
 return Math.round(elapsed);
}
(async()=>{
 await probe();
 const samples=[];
 for(let i=0;i<5;i++){global.gc?.();samples.push(await probe())}
 samples.sort((a,b)=>a-b);
 console.log(JSON.stringify({local:local.length,incoming:incoming.length,windows,samplesMs:samples,medianMs:samples[2]}));
})().catch(error=>{console.error(error);process.exitCode=1});
