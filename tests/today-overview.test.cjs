const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today,yesterday}=require("./harness.cjs");
const deadline=more=>row("bill",{bucket:"short",due:today,...more});
const date=more=>row("visit",{bucket:"short",kind:"date",due:today,...more});
const goal=more=>row("course",{bucket:"long",...more});
const entries=app=>app.receiptControl("entries");
const find=(root,id)=>root.id===id?root:root.childNodes.map(n=>find(n,id)).find(Boolean);
const control=(app,id)=>find(entries(app),"today-jump-"+id);
const jumpText=(app,id)=>control(app,id)?.textContent;
test("morning shortcuts show exact current counts before the full priority list",()=>{
  const rows=[row("a",{plannedFor:today}),deadline(),deadline({id:"late",due:yesterday}),
    date(),goal(),goal({id:"hidden",hideGoalPreview:true})];
  const app=load(rows),root=entries(app);
  assert.equal(root.childNodes[0].id,"today-jump");
  assert.equal(root.childNodes[1].childNodes[0].id,"today-priorities-heading");
  assert.equal(jumpText(app,"dates"),"1 due today · 1 overdue · 1 date today");
  assert.equal(jumpText(app,"goals"),"1 goal");
  assert.deepEqual(app.stored(),rows);
});
test("today's repeating important date counts once and tomorrow's does not inflate the morning count",()=>{
  const app=load([date({due:"2025-12-09",repeatYearly:true}),date({id:"later",due:"2026-12-10"}),
    deadline({id:"old",due:yesterday,done:true}),deadline({id:"laterTask",due:"2026-12-10"})]);
  assert.equal(jumpText(app,"dates"),"1 date today");
});
test("shortcuts bring focus to the original date and goal sections without navigating away",()=>{
  const rows=[date(),goal()],app=load(rows);
  control(app,"dates").onclick();
  assert.ok(find(entries(app),"today-deadlines-heading").focused);
  control(app,"goals").onclick();
  assert.ok(find(entries(app),"today-goals-heading").focused);
  assert.equal(app.heading(),"Today");
  assert.deepEqual(app.stored(),rows);
});
test("a clear morning adds no shortcut strip; hidden previews do not create a goal shortcut",()=>{
  const app=load([goal({hideGoalPreview:true}),row("idea",{bucket:"ideas"}),date({due:"2026-12-10"})]);
  assert.equal(find(entries(app),"today-jump"),undefined);
});
test("Quiet view does not add a morning count strip or remove the original sections",()=>{
  const app=load([deadline(),goal()]);
  app.receiptControl("qc-quiet").onclick();
  assert.equal(find(entries(app),"today-jump"),undefined);
  assert.ok(find(entries(app),"today-deadlines-heading"));
  assert.ok(find(entries(app),"today-goals-heading"));
});
test("a stale morning shortcut across midnight refreshes without modifying either day’s plan",()=>{
  const now=[2026,11,9,23,59],rows=[deadline({plannedFor:today}),goal()],app=load(rows,{now});
  const jump=control(app,"dates");
  now[2]=10;now[3]=0;now[4]=0;jump.onclick();
  assert.equal(jumpText(app,"dates"),"1 overdue");
  assert.deepEqual(app.stored(),rows);
  assert.ok(find(entries(app),"today-deadlines-heading").focused);
});
