const {test}=require("node:test"),assert=require("node:assert/strict");
const {load,row}=require("./harness.cjs");
const fixture=due=>Array.from({length:43},(_,i)=>row("sample-"+i,{bucket:"short",due,created:i+1}));
const show=(app,id)=>{const node=app.entryNode(id);node.open=true;node.ontoggle()};
const link=(app,view,i)=>app.entryNode("date-"+view+"-open-sample-"+i);
const count=(app,view)=>Array.from({length:43},(_,i)=>link(app,view,i)).filter(Boolean).length;
const day=(app,view,date)=>app.entryNode("date-"+view+"-day-"+date).onclick();
const more=(app,view)=>app.entryNode("date-"+view+"-more");
test("Week at a glance keeps a busy day at 15 entries until the user reveals another batch",()=>{
 const rows=fixture("2026-12-11"),app=load(rows);show(app,"date-week");day(app,"week","2026-12-11");
 assert.equal(count(app,"week"),15);assert.ok(link(app,"week",0));assert.equal(link(app,"week",16),undefined);
 more(app,"week").onclick();assert.equal(count(app,"week"),30);assert.ok(link(app,"week",15).focused);
 more(app,"week").onclick();assert.equal(count(app,"week"),43);assert.ok(link(app,"week",30).focused);
 assert.equal(more(app,"week"),undefined);assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test("Month preserves its revealed range through Dates only and returns focus to the exact task",()=>{
 const date="2027-01-21",rows=[...fixture(date),row("appointment",{bucket:"short",kind:"date",due:date})];
 const app=load(rows);show(app,"later-dates");show(app,"date-month");day(app,"month",date);
 assert.equal(count(app,"month"),14);assert.ok(app.entryNode("date-month-open-appointment"));more(app,"month").onclick();
 const mode=app.entryNode("date-month-list-mode");mode.checked=true;mode.onchange();
 assert.equal(count(app,"month"),29);more(app,"month").onclick();
 link(app,"month",39).onclick();app.click("Back to month");
 assert.equal(count(app,"month"),43);assert.ok(link(app,"month",39).focused);
 assert.equal(app.entryNode("date-month-list-mode").checked,true);assert.deepEqual(app.writes,[]);
});
test("switching the selected week date does not open the crowded list for another date",()=>{
 const other="2026-12-12",rows=[...fixture("2026-12-11"),row("other",{due:other})],app=load(rows);
 show(app,"date-week");day(app,"week","2026-12-11");const old=more(app,"week");old.onclick();
 day(app,"week",other);assert.equal(count(app,"week"),0);assert.ok(app.entryNode("date-week-open-other"));old.onclick();
 day(app,"week","2026-12-11");assert.equal(count(app,"week"),15);assert.deepEqual(app.writes,[]);
});
