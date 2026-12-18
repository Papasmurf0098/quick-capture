// Synthetic desktop Node DOM probe; not an iPhone benchmark.
// Run: node --expose-gc scripts/measure-goal-search.cjs [checkout]
const path=require('node:path');
const {performance}=require('node:perf_hooks');
const {load,row}=require(path.resolve(process.argv[2]??path.join(__dirname,'..'),'tests/harness.cjs'));
const count=1200,noise=16000;
const goals=Array.from({length:count},(_,i)=>row('goal-'+i,{bucket:'long',text:'Synthetic goal '+i,created:i+1,nextStep:'Old cue',nextStepTaskId:'linked-'+i}));
const unrelated=Array.from({length:noise},(_,i)=>row('note-'+i,{bucket:'short',text:'Unrelated synthetic item '+i,created:noise+i+1}));
const linked=goals.map((goal,i)=>row('linked-'+i,{bucket:'short',goalId:goal.id,text:'Cut the sample '+i,created:i+1}));
function probe(){
 const app=load([...goals,...unrelated,...linked]);app.tab('Search');
 const start=performance.now();app.search('cut the sample');const elapsed=performance.now()-start;
 if(!app.entryNode('search-match-count').textContent.startsWith(String(count*2)))throw Error('Incorrect match count');
 if(app.nodes('article').length!==30)throw Error('Incorrect initial card count');
 return Math.round(elapsed);
}
probe();const samples=[];
for(let i=0;i<5;i++){global.gc?.();samples.push(probe())}
samples.sort((a,b)=>a-b);
console.log(JSON.stringify({entries:count*2+noise,matches:count*2,initialCards:30,samplesMs:samples,medianMs:samples[2]}));
