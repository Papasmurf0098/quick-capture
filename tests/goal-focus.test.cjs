const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today,yesterday}=require("./harness.cjs");
const next="2026-12-10";
const goal=row("g",{bucket:"long",nextStep:"Measure frame",nextStepTaskId:"s"});
const step=row("s",{bucket:"short",text:"Measure frame",firstStep:"Find the tape",startCue:"After lunch",estimateMinutes:10,plannedFor:next,goalId:"g",due:next});
const id="focus-goal-step-g";
const body=app=>app.entryNode("focus-task-panel");
const strings=node=>[node.textContent,...node.childNodes.flatMap(strings)].filter(Boolean).join(" ");
test("Today opens an actual goal step directly without using a priority slot",()=>{
 const rows=[goal,step,...["a","b","c"].map(id=>row(id,{plannedFor:today}))],app=load(rows);
 app.entryNode(id).onclick();
 assert.match(strings(body(app)),/Measure frame.*After lunch.*Find the tape.*10 min.*not a Today priority.*Goal: g/i);
 assert.equal(app.entryNode("focus-task-heading").focused,true);
 assert.deepEqual(app.stored(),rows);
 app.click("Back to Today");
 assert.equal(app.entryNode(id).focused,true);
 assert.deepEqual(app.stored(),rows);
});
test("Explicit completion closes a goal step, not the goal, and Undo restores both days' plans",()=>{
 const app=load([goal,step]);
 app.entryNode(id).onclick();app.click("Mark done");
 assert.equal(app.stored().find(e=>e.id==="s").done,true);
 assert.equal(app.stored().find(e=>e.id==="g").done,false);
 assert.equal(app.entryNode(id),undefined);
 app.undo();assert.deepEqual(app.stored(),[goal,step]);
 assert.ok(app.entryNode(id));
});
test("Goal focus is absent for standalone text, completed or missing tasks and hidden goals",()=>{
 for(const rows of [[{...goal,nextStepTaskId:undefined}],[goal],[goal,{...step,done:true}],[{...goal,hideGoalPreview:true},step]]){
  const app=load(rows);assert.equal(app.entryNode(id),undefined);
 }
});
test("Goal step Focus remains visible in Compact Today and opens the already picked step without duplicating it",()=>{
 const rows=[goal,{...step,plannedFor:today,plannedAlsoFor:next}],app=load(rows);
 app.click("Compact Today");
 const selected=app.entryNode(id);
 assert.equal(selected.parentNode.className,"actions today-essential-actions");
 selected.onclick();assert.ok(body(app));
 body(app).onkeydown({key:"Escape",preventDefault(){}});
 assert.equal(app.entryNode(id).focused,true);
 assert.deepEqual(app.stored(),rows);
});
test("Stale controls cannot start work after leaving Today",()=>{
 const app=load([goal,step]);
 const launch=app.entryNode(id);
 app.tab("Long-term · 1");
 launch.onclick();
 assert.equal(app.heading(),"Long-term");
 assert.equal(body(app),undefined);
 assert.deepEqual(app.stored(),[goal,step]);
});

test("Reload closes goal Focus when another tab chooses a different next step",()=>{
 const key="quick-capture-v1",picked={...step,plannedFor:today},other=row("other",{bucket:"short",goalId:"g",text:"Check hinge"});
 const saved=new Map([[key,JSON.stringify([goal,picked,other])]]);
 const app=load([],{sharedStore:saved});
 app.entryNode(id).onclick();
 const latest=[{...goal,nextStepTaskId:"other",nextStep:"Check hinge"},picked,other];
 saved.set(key,JSON.stringify(latest));
 app.refresh();
 assert.equal(body(app),undefined);
 assert.match(app.entryNode(id).getAttribute("aria-label"),/Check hinge/);
 assert.deepEqual(app.stored(),latest);
});

test("Goal Focus remembers the task only when the existing privacy preference is enabled",()=>{
 const key="quick-capture-v1";
 for(const remember of [true,false]){
  const saved=new Map([[key,JSON.stringify([goal,step])],[key+"-support-remember",JSON.stringify(remember)]]);
  const app=load([],{sharedStore:saved});
  app.entryNode(id).onclick();
  assert.equal(saved.get(key+"-support-last"),remember?JSON.stringify(step.id):undefined);
 }
});
