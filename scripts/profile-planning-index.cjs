// Synthetic desktop profile. Never load browser storage or real task data.
const {performance}=require("node:perf_hooks");
const {load,row}=require("../tests/harness.cjs");
const tasks=Number(process.argv[2]||10000);
if(!Number.isInteger(tasks)||tasks<3||tasks>50000)throw Error("Supply a task count from 3 to 50000.");
const goal=row("synthetic-goal",{bucket:"long"});
const rows=[goal,...Array.from({length:tasks},(_,i)=>row("sample-"+i,{
 bucket:"short",created:i+1,goalId:"synthetic-goal",text:"Synthetic task "+i,
 ...(i%3!==0?{needs:"sample-"+(i-1)}:{}),
 ...(i%20===0?{seriesId:"sample-"+Math.max(0,i-1)}:{}),
 ...(i%30===4?{waiting:{on:"Synthetic reply",day:"2027-01-20",next:"Check notes"}}:{})
}))];
const median=x=>x.sort((a,b)=>a-b)[x.length>>1];
let graphMs=0, builds=0;
const app=load(rows,{onGraph:(build,entries)=>{
 builds++;const start=performance.now();const result=build(entries);graphMs+=performance.now()-start;return result;
}});
const tour=()=>{app.tab("Inbox · 0");app.tab("Long-term · 1");app.tab("Today");};
for(let i=0;i<3;i++)tour();
const nav=[], graph=[], counts=[];
for(let i=0;i<9;i++){
 graphMs=builds=0;
 const start=performance.now();tour();nav.push(performance.now()-start);graph.push(graphMs);counts.push(builds);
}
console.log(JSON.stringify({node:process.version,tasks,samples:nav.length,viewSwitchesPerSample:3,medianTourMs:median(nav),medianGraphMs:median(graph),medianGraphBuilds:median(counts)},null,2));
