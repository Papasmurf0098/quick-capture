const {test}=require("node:test"),assert=require("node:assert/strict");
const {load,row,today}=require("./harness.cjs");
const goal=row("goal",{bucket:"long"});
const first=row("first",{bucket:"short",goalId:goal.id,text:"Collect both pieces"});
const follow=row("follow",{bucket:"short",goalId:goal.id,needs:first.id,plannedFor:today,text:"Assemble both pieces"});
const plans=[goal,first,follow];

test("view changes and repeated planning display reuse the same prerequisite snapshot",()=>{
 const builds=[];
 const app=load(plans,{onGraph:(build,rows)=>{builds.push(rows);return build(rows)}});
 app.tab("Inbox · 0");app.tab("Long-term · 1");app.tab("Today");
 assert.equal(builds.length,1);
 assert.deepEqual(app.stored(),plans);
 assert.deepEqual(app.writes,[]);
});

test("a durable edit and explicit reload rebuild the prerequisite snapshot once each",()=>{
 const key="quick-capture-v1",store=new Map([[key,JSON.stringify(plans)]]);
 const builds=[];
 const app=load(plans,{sharedStore:store,onGraph:(build,rows)=>{builds.push(rows);return build(rows)}});
 app.entryNode("focus-today-follow").onclick();
 assert.ok(app.entryNode("qc-focus-prerequisites"));
 app.click("Back to Today");
 app.capture("Synthetic follow-up");
 app.tab("Long-term · 1");app.tab("Today");
 assert.equal(builds.length,2);
 assert.notEqual(builds[0],builds[1]);
 store.set(key,JSON.stringify([goal,{...first,done:true},follow]));
 app.refresh();
 assert.equal(builds.length,3);
 assert.notEqual(builds[1],builds[2]);
 assert.ok(builds[2].find(e=>e.id===first.id).done);
 app.entryNode("focus-today-follow").onclick();
 assert.equal(app.entryNode("qc-focus-prerequisites"),undefined);
 app.click("Back to Today");
 app.tab("Inbox · 0");app.tab("Today");
 assert.equal(builds.length,3);
});

test("a refused save does not replace the graph or change the visible task plan",()=>{
 let count=0;
 const app=load(plans,{failPrimary:true,onGraph:(build,rows)=>{count++;return build(rows)}});
 app.capture("Synthetic unsaved note");app.tab("Long-term · 1");app.tab("Today");
 assert.equal(count,1);
 assert.equal(app.draft(),"Synthetic unsaved note");
 assert.deepEqual(app.stored(),plans);
});
