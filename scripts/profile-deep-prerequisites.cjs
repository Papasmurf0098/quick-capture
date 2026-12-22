// Synthetic desktop profile only; optional second argument is an earlier planning.js.
const {performance}=require("node:perf_hooks");
const path=require("node:path");
const P=require(path.resolve(process.argv[3]||path.join(__dirname,"../planning.js")));
const n=Number(process.argv[2]||2000);
if(!Number.isInteger(n)||n<2||n>20000)throw Error("Supply 2–20000 synthetic tasks.");
const goal={id:"goal",bucket:"long",done:false};
const fixtures=(read=null)=>[goal,...Array.from({length:n},(_,i)=>{
 const row={id:"n"+i,bucket:"short",done:false,goalId:"goal"};
 const needs=i?"n"+(i-1):"";
 return read?Object.defineProperty(row,"needs",{get(){read();return needs}}):{...row,needs};
})];
function run(rows){
 const graph=P.graph(rows);
 let blocked=0;for(const e of rows)if(graph.state(e)?.previous)blocked++;
 if(blocked!==n-1||graph.unlocks.get(rows[1])?.[0]!==rows[2])throw Error("Unexpected state");
}
const rows=fixtures();run(rows);
const times=[];for(let i=0;i<5;i++){const start=performance.now();run(rows);times.push(performance.now()-start)}
let reads=0;run(fixtures(()=>reads++));
console.log(JSON.stringify({node:process.version,tasks:n,samples:5,medianMs:Math.round(times.sort((a,b)=>a-b)[2]*100)/100,needsReads:reads},null,2));
