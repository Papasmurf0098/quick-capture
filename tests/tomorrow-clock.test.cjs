const {test}=require("node:test"),assert=require("node:assert/strict");
const {load,row}=require("./harness.cjs");
const next="2026-12-10";
const trip=row("overnight",{bucket:"short",kind:"date",due:next,departure:{at:"00:20",travel:45,prep:10,buffer:0}});
const label=(app,id="overnight")=>app.entryNode("tomorrow-open-"+id).parentNode.childNodes.find(n=>n.className?.includes("tomorrow-date-times"));
const toggle=app=>{const panel=app.entryNode("tomorrow-summary").parentNode;panel.open=true;panel.ontoggle()};
test("Tomorrow distinguishes already passed preparation and leave times from actionable cues",()=>{
 const before=load([trip],{now:[2026,11,9,23,30]});
 assert.match(label(before).textContent,/Planned preparation time passed: Today.*11:25.*Leave by: Today.*11:35.*Arrive by:.*12:20/);
 const after=load([trip],{now:[2026,11,9,23,40]});
 assert.match(label(after).textContent,/Planned preparation time passed: Today.*Planned leave time passed: Today.*Arrive by:.*12:20/);
 assert.deepEqual(after.writes,[]);
});
test("clock updates preserve the live control and manual priorities while Tomorrow stays open",()=>{
 const now=[2026,11,9,23,24],app=load([trip,row("picked",{plannedFor:next})],{now});toggle(app);
 const open=app.entryNode("tomorrow-open-overnight"),info=label(app);app.setActive(open);
 assert.match(info.textContent,/Get ready:/);now[4]=30;app.tick();
 assert.match(info.textContent,/Planned preparation time passed:/);
 assert.match(info.textContent,/Leave by:/);now[4]=36;app.resume("focus");
 assert.match(info.textContent,/Planned leave time passed:/);
 assert.equal(app.entryNode("tomorrow-open-overnight"),open);
 assert.equal(label(app),info);assert.match(app.entryNode("tomorrow-summary").textContent,/1\/3/);
 assert.deepEqual(app.writes,[]);
});
test("opening the existing plan after time passes refreshes both cues immediately",()=>{
 const now=[2026,11,9,23,24],app=load([trip],{now});now[4]=40;toggle(app);
 assert.match(label(app).textContent,/Planned leave time passed:/);assert.deepEqual(app.writes,[]);
});
