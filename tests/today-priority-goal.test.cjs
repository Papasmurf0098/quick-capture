const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today}=require("./harness.cjs");
const goal=row("course",{bucket:"long",created:20,milestone:"Finish course"});
const task=row("lesson",{bucket:"short",created:10,goalId:goal.id,plannedFor:today,extraPlanFor:"2026-12-10"});
const rows=[task,goal];
const launch=app=>app.entryNode("today-priority-goal-lesson");
const back=app=>app.entryNode("back-to-today-priority-goal");
test("a priority opens its exact linked goal and returns to the priority launcher without writing",()=>{
 const app=load(rows);
 launch(app).onclick();
 assert.equal(app.heading(),"Long-term");
 assert.equal(app.entryNode("entry-course").focused,true);
 assert.equal(back(app).textContent,"Back to Today’s priority");
 back(app).onclick();
 assert.equal(app.heading(),"Today");
 assert.equal(launch(app).focused,true);
 assert.deepEqual(app.stored(),rows);
 assert.deepEqual(app.writes,[]);
});
test("a removed, replaced, or rolled-over priority returns to the current priority heading",()=>{
 for(const change of ["removed","replaced","midnight"]){
  const now=[2026,11,9,23,59],sharedStore=new Map([["quick-capture-v1",JSON.stringify(rows)]]),app=load(rows,{sharedStore,now});
  launch(app).onclick();
  if(change==="midnight")now.splice(0,5,2026,11,10,0,1);
  else{
   sharedStore.set("quick-capture-v1",JSON.stringify(change==="removed"?[goal]:[{...task,created:11},goal]));
   app.refresh();
  }
  back(app).onclick();
  assert.equal(app.heading(),"Today");
  assert.equal(app.entryNode("today-priorities-heading").focused,true,change);
  assert.deepEqual(app.writes,[]);
 }
});
test("a saved edit does not lose the return, and an unfinished milestone is not silently discarded",()=>{
 const app=load(rows);
 launch(app).onclick();
 app.setField("next-course","Synthetic next step");app.click("Save next step");
 const field=app.entryNode("milestone-course");field.value="Unfinished test outcome";
 back(app).onclick();
 assert.equal(app.heading(),"Long-term");
 assert.equal(field.focused,true);
 assert.match(app.status(),/save the milestone edit/i);
 app.click("Discard edit and go back");
 assert.equal(launch(app).focused,true);
 assert.equal(app.stored().find(e=>e.id==="lesson").extraPlanFor,"2026-12-10");
 assert.equal(app.writes.length,1);
});
test("the priority goal shortcut blocks a stale launcher rather than opening an old goal",()=>{
 const sharedStore=new Map([["quick-capture-v1",JSON.stringify(rows)]]),app=load(rows,{sharedStore});
 sharedStore.set("quick-capture-v1",JSON.stringify([task,{...goal,created:21}]));
 launch(app).onclick();
 assert.equal(app.heading(),"Today");
 assert.equal(app.refreshVisible(),true);
 assert.equal(app.writes.length,0);
});

test("when the linked goal is removed, the return focuses the same task card, not a replacement",()=>{
 const sharedStore=new Map([["quick-capture-v1",JSON.stringify(rows)]]),app=load(rows,{sharedStore});
 launch(app).onclick();
 sharedStore.set("quick-capture-v1",JSON.stringify([task]));
 app.refresh();back(app).onclick();
 assert.equal(app.heading(),"Today");
 assert.equal(launch(app),undefined);
 assert.equal(app.entryNode("priority-lesson").focused,true);
 assert.deepEqual(app.writes,[]);
});

test("after loading an update, a surviving linked-goal shortcut receives focus without opening it",()=>{
 const sharedStore=new Map([["quick-capture-v1",JSON.stringify(rows)]]),app=load(rows,{sharedStore});
 const latest=[task,{...goal,milestone:"Updated milestone"}];
 sharedStore.set("quick-capture-v1",JSON.stringify(latest));
 const old=launch(app);old.onclick();
 assert.equal(app.refreshVisible(),true);
 app.refresh();
 assert.equal(app.heading(),"Today");assert.notEqual(launch(app),old);
 assert.equal(launch(app).focused,true);
 assert.deepEqual(app.writes,[]);
 launch(app).onclick();
 assert.equal(app.entryNode("milestone-course").value,"Updated milestone");
 assert.deepEqual(app.stored(),latest);assert.deepEqual(app.writes,[]);
});

test("a replaced goal sends focus back to the surviving task, not its new shortcut",()=>{
 const sharedStore=new Map([["quick-capture-v1",JSON.stringify(rows)]]),app=load(rows,{sharedStore});
 sharedStore.set("quick-capture-v1",JSON.stringify([task,{...goal,created:21}]));
 launch(app).onclick();app.refresh();
 assert.equal(app.heading(),"Today");
 assert.equal(app.entryNode("priority-lesson").focused,true);
 assert.notEqual(launch(app).focused,true);assert.deepEqual(app.writes,[]);
});

test("a temporarily unreadable priority link offers a retry and preserves the return through repeated failure",()=>{
 let blocked=false;
 const app=load(rows,{failRead:k=>k==="quick-capture-v1"&&blocked});
 blocked=true;launch(app).onclick();
 assert.equal(app.heading(),"Today");
 assert.equal(app.refreshVisible(),true);
 assert.match(app.receiptControl("refresh-entries").textContent,/Retry loading/);
 app.refresh();assert.equal(app.refreshVisible(),true);
 blocked=false;app.refresh();
 assert.equal(launch(app).focused,true);assert.equal(app.refreshVisible(),false);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});

test("a goal retry does not focus a replacement priority or one that belonged to yesterday",()=>{
 for(const reason of ["replacement","midnight"]){
  const now=[2026,11,9,23,59],sharedStore=new Map([["quick-capture-v1",JSON.stringify(rows)]]),app=load(rows,{sharedStore,now});
  sharedStore.set("quick-capture-v1",JSON.stringify([reason==="replacement"?{...task,created:11}:task,goal,row("New note")]));
  launch(app).onclick();
  if(reason==="midnight")now.splice(2,3,10,0,1);
  app.refresh();
  assert.equal(app.entryNode("today-priorities-heading").focused,true,reason);
  assert.notEqual(launch(app)?.focused,true);assert.deepEqual(app.writes,[]);
 }
});
