const {test}=require("node:test");
const assert=require("node:assert/strict");
const P=require("../planning.js");
const task=(id,fields={})=>({id,bucket:"short",done:false,...fields});

// Reference implementation from v401 (deliberately walks each chain).
function reference(entries) {
 const index=new Map(entries.map(e=>[e.id,e]));
 const related=(a,b)=>P.task(a)&&P.task(b)&&!!a.goalId&&b.goalId===a.goalId&&
  index.get(a.goalId)?.bucket==="long"&&!index.get(a.goalId).done;
 function cycle(e,id) {
  const seen=new Set([e.id]);
  while(id) {
   if(seen.has(id))return true;
   seen.add(id);
   const step=index.get(id);
   if(!related(e,step)||step.done)break;
   id=step.needs;
  }
  return false;
 }
 function state(e) {
  if(!P.open(e)||!e.needs)return null;
  const previous=index.get(e.needs);
  if(!related(e,previous))return {warning:"Review missing or unlinked prerequisite"};
  if(previous.done)return null;
  if(cycle(e,e.needs))return {warning:"Review circular prerequisite"};
  return {previous};
 }
 const unlocks=new Map();
 for(const e of entries) {
  if(!P.open(e)||!e.needs||P.waiting(e))continue;
  const prior=index.get(e.needs);
  if(!related(e,prior)||prior.done||state(prior)||P.waiting(prior))continue;
  if(!unlocks.has(prior))unlocks.set(prior,[]);
  unlocks.get(prior).push(e);
 }
 return {state,cycle,unlocks};
}
test("a long acyclic prerequisite chain builds and classifies with linear property reads",()=>{
 let reads=0;const n=1500;
 const rows=[{id:"goal",bucket:"long"},...Array.from({length:n},(_,i)=>Object.defineProperty(task("n"+i,{goalId:"goal"}),
  "needs",{enumerable:true,get(){reads++;return i?"n"+(i-1):""}}))];
 const graph=P.graph(rows);
 assert.equal(graph.unlocks.get(rows[1])[0],rows[2]);
 for(let i=2;i<rows.length;i++)assert.equal(graph.state(rows[i]).previous,rows[i-1]);
 assert.ok(reads<20*n,`Expected fewer than ${20*n} prerequisite reads; got ${reads}`);
});

test("classification and unlocks agree with v401 for seeded mixed, malformed and duplicate records",()=>{
 let seed=83941;
 const next=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n};
 for(let fixture=0;fixture<150;fixture++){
  const records=[{id:"goal0",bucket:"long"},{id:"goal1",bucket:"long",done:fixture%5===0}];
  const ids=Array.from({length:35},(_,i)=>"n"+i);
  for(let i=0;i<ids.length;i++){
   const id=fixture%7===0&&i===4?ids[3]:ids[i];
   const choices=["","missing",...ids];
   records.push(task(id,{
    bucket:["short","inbox","ideas","long"][next(4)],goalId:["goal0","goal0","goal1","missing",""][next(5)],
    done:next(7)===0,needs:choices[next(choices.length)],
    ...(next(13)===0?{waiting:{on:"Synthetic reply",day:"2026-12-21"}}:{})
   }));
  }
  // Inject a specific tail into a circular chain and a legacy duplicate alias.
  records.push(task("cycle1",{goalId:"goal0",needs:"cycle2"}),task("cycle2",{goalId:"goal0",needs:"cycle1"}),
   task("tail",{goalId:"goal0",needs:"cycle1"}),task("duplicate",{goalId:"goal0",needs:"alias-next"}),
   task("alias-next",{goalId:"goal0",needs:"duplicate"}),task("duplicate",{goalId:"goal1",done:true}));
  const expected=reference(records),current=P.graph(records);
  assert.deepEqual([...current.unlocks],[...expected.unlocks],`unlocks fixture ${fixture}`);
  for(const e of records){
   assert.deepEqual(current.state(e),expected.state(e),`state fixture ${fixture}, ${e.id}`);
   const candidate=ids[next(ids.length)];
   assert.equal(current.cycle(e,candidate),expected.cycle(e,candidate));
  }
 }
});

test("a completed record stops circular classification and a new snapshot observes the change",()=>{
 const goal={id:"goal",bucket:"long"}, a=task("a",{goalId:"goal",needs:"b"}),b=task("b",{goalId:"goal",needs:"a"}),c=task("c",{goalId:"goal",needs:"a"});
 assert.match(P.graph([goal,a,b,c]).state(c).warning,/circular/);
 const done={...b,done:true};
 const fresh=P.graph([goal,a,done,c]);
 assert.equal(fresh.state(a),null);
 assert.equal(fresh.state(c).previous,a);
 assert.deepEqual(fresh.unlocks.get(a),[c]);
 assert.deepEqual(fresh.trace(c).steps,[a]);
});

test("long tails feeding an existing cycle use bounded reads without recursion",()=>{
 const n=1500,goal={id:"goal",bucket:"long"};let reads=0;
 const rows=[goal,...Array.from({length:n},(_,i)=>Object.defineProperty(task("n"+i,{goalId:"goal"}),
 "needs",{get(){reads++;return i?"n"+(i-1):"n1"}}))];
 const graph=P.graph(rows);
 for(const e of rows.slice(1))assert.match(graph.state(e).warning,/circular/);
 assert.equal(graph.unlocks.size,0);assert.ok(reads<20*n);
});
