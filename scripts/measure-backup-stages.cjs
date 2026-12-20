// Synthetic desktop stage timings, not browser task duration or iPhone performance.
// TZ=America/New_York node --expose-gc scripts/measure-backup-stages.cjs [checkout]
const path=require("node:path"),assert=require("node:assert/strict");
const {performance}=require("node:perf_hooks"),vm=require("node:vm");
const {load,row,today}=require(path.resolve(process.argv[2]??path.join(__dirname,".."),"tests/harness.cjs"));
const cases=[[1000,1000,150],[8000,4000,300],[4000,8000,420],[0,12000,950]];
const day=i=>new Date(Date.UTC(2026,11,9+i%480)).toISOString().slice(0,10);
const rows=(id,n,len)=>Array.from({length:n},(_,i)=>row(id+i,{
 bucket:"short",text:"Synthetic "+i+" "+".".repeat(len),created:i+1,due:day(i),
 ...(i%2?{plannedFor:day(i),todayRank:i%3}:{reviewOn:day(i)}),
 ...(i%5?{}:{extraPlanFor:day(i+1)})
}));
function openProbe(local){
 // Capture the harness's fresh VM only for the duration of initialization, so
 // the same probe can run against a checkout without modifying either app.
 const run=vm.runInContext;
 let context,app;
 vm.runInContext=(script,ctx,...args)=>{context=ctx;return run(script,ctx,...args)};
 try{app=load(local)}finally{vm.runInContext=run}
 const stages=run('({parse:t=>JSON.parse(t.replace(/^\\uFEFF/,"")),check:a=>a.findIndex(e=>!valid(e)),plan:planImport})',context);
 return {app,stages};
}
for(const [saved,incoming,len] of cases){
 const {app,stages}=openProbe(rows("local-",saved,0));
 const file=JSON.stringify(rows("incoming-",incoming,len),null,2),samples=[];
 for(let i=0;i<8;i++){
  global.gc?.();
  const t=performance.now(),data=stages.parse(file),p=performance.now();
  const firstInvalid=stages.check(data),v=performance.now(),plan=stages.plan(data,today),end=performance.now();
  assert.equal(firstInvalid,-1);assert.equal(plan.imported.length,incoming);assert.deepEqual(app.writes,[]);
  if(i)samples.push([p-t,v-p,end-v,end-t]);
 }
 const names=["parse","validate","plan","whole"];
 const medianMs=Object.fromEntries(names.map((name,c)=>[name,Math.round(samples.map(x=>x[c]).sort((a,b)=>a-b)[3]*10)/10]));
 console.log(JSON.stringify({saved,incoming,bytes:Buffer.byteLength(file),medianMs}));
}
