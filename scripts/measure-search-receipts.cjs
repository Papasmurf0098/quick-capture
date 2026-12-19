// Synthetic desktop Node DOM probe. Optional argument: checkout to measure.
const path=require('node:path'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {load,row}=require(path.resolve(process.argv[2]??path.join(__dirname,'..'),'tests/harness.cjs'));
const rows=Array.from({length:1500},(_,i)=>row("receipt-"+i,{bucket:"short",
 text:"Synthetic repeated receipt",created:+new Date(2022,0,i+1,12)}));
const samples=[];
for(let i=0;i<6;i++){
 global.gc?.();let dateFormats=0;
 const app=load(rows,{onDateFormat:o=>{if(o?.year&&!o.weekday)dateFormats++}});
 app.tab("Search");app.search("warmup no match");dateFormats=0;
 const start=performance.now();app.search("repeated receipt");
 const elapsedMs=Math.round(performance.now()-start);
 assert.equal(app.nodes("article").length,30);assert.match(app.entryNode("search-match-count").textContent,/1500 matches/);
 assert.match(app.entryNode("search-context-receipt-1499").textContent,/^Captured /);
 if(i)samples.push({elapsedMs,dateFormats});
}
console.log(JSON.stringify({samples,medianMs:samples.map(x=>x.elapsedMs).sort((a,b)=>a-b)[2]}));
