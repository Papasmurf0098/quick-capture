// Synthetic desktop benchmark for initial Weekly review. No user storage.
const {performance}=require("node:perf_hooks");
const {load,row,today,yesterday}=require("../tests/harness.cjs");
const size=Number(process.argv[2]||1500);
if(!Number.isInteger(size)||size<31||size>5000)throw Error("Supply 31 to 5000 items per date group.");
const groups=[
 ["finished",{done:true,completedOn:today},size],
 ["overdue",{due:yesterday},size],
 ["soon",{due:"2026-12-10"},10]
];
const rows=groups.flatMap(([name,fields,n])=>Array.from({length:n},(_,i)=>row(name+"-"+i,{
 ...fields,bucket:"short",text:"Synthetic "+name+" "+i,created:i
})));
const times=[],counts=[];
for(let trial=0;trial<6;trial++){
 let formats=0;
 const app=load(rows,{onDateFormat:opt=>{if(opt?.weekday==="short")formats++}}),panel=app.entryNode("weekly-review");
 formats=0;
 const start=performance.now();
 panel.open=true;panel.ontoggle();
 if(trial>0){times.push(performance.now()-start);counts.push(formats)}
}
const median=rows=>rows.sort((a,b)=>a-b)[rows.length>>1];
console.log(JSON.stringify({node:process.version,rows:rows.length,samples:times.length,
 medianOpenMs:median(times),medianDateFormats:median(counts)},null,2));
