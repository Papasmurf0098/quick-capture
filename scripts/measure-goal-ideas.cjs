// Synthetic desktop Node DOM timing, not native iPhone performance.
const {load,row}=require("../tests/harness.cjs");
const {performance}=require("node:perf_hooks");
const count=40, ideas=600;
const rows=[...Array.from({length:count},(_,i)=>row("g"+i,{bucket:"long",created:i})),
 ...Array.from({length:ideas},(_,i)=>row("i"+i,{bucket:"ideas",created:i,text:"Sample idea "+i,ideaTopic:"Workshop"}))];
const samples=[];
let initial,expanded;
for(let i=0;i<6;i++){
 const app=load(rows),start=performance.now();
 app.tab("Long-term · "+count);
 if(i)samples.push(Math.round(performance.now()-start));
 const field=i=>app.entryNode("goal-ideas-choice-g"+i);
 initial=Array.from({length:count},(_,i)=>field(i).childNodes.length-1).reduce((a,b)=>a+b,0);
 const panel=app.entryNode("goal-ideas-g0");panel.open=true;panel.ontoggle?.();
 expanded=field(0).childNodes.length-1;
 if(expanded!==ideas)throw Error("Opened picker lost candidate ideas");
}
console.log({samplesMs:samples,medianMs:[...samples].sort((a,b)=>a-b)[2],initialCandidateOptions:initial,openedPickerOptions:expanded});
