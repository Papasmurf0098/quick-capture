// Synthetic desktop Node DOM probe, not iPhone timing.
const {load,row}=require("../tests/harness.cjs");
const {performance}=require("node:perf_hooks");
const rows=Array.from({length:5000},(_,i)=>row("s-"+i,{created:i+1,bucket:i%2?"short":"inbox",
 text:(i%4===0?"Café delivery "+i+" ":"Sample inventory "+i+" ")+("synthetic résumé planning detail ".repeat((i%21)+1)),
 firstStep:i%7===0?"Sort the sample packet":undefined}));
const cases=[["zzzz-no-match",0],["cafe delivery",1250],["synthetic",5000],["sort the sample packet",715]];
const samples=new Map(cases.map(([query])=>[query,[]]));
for(let round=0;round<6;round++){
 global.gc?.();
 const app=load(rows);app.tab("Search");app.search("warmup-only-no-match");
 for(const [query,count] of cases){
  const start=performance.now();app.search(query);const ms=Math.round(performance.now()-start);
  const result=app.entryNode("search-match-count").textContent;
  if(count?!result.startsWith(count+" matches")||app.nodes("article").length!==30:result!=="No matching items.")throw Error(query+": "+result);
  if(round) samples.get(query).push(ms);
 }
}
console.log(JSON.stringify(Object.fromEntries([...samples].map(([query,values])=>[query,{samplesMs:values,medianMs:[...values].sort((a,b)=>a-b)[2]}])),null,2));
