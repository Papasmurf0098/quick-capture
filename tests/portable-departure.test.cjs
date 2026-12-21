const assert=require("node:assert/strict");
const {test}=require("node:test");
const {load,row,today}=require("./harness.cjs");
const next="2026-12-10";
const event=(name,due,at,options={})=>row(name,{bucket:"short",kind:"date",due,...(at?{departure:{at,prep:0,travel:0,buffer:0,...options}}:{})});
function open(app){const panel=app.entryNode("today-plan-copy");panel.open=true;panel.ontoggle();return app.entryNode("today-plan-text")}
const once=(s,t)=>s.split(t).length===2;
test("a departure for a future date that starts today is visible separately, not duplicated below",()=>{
 const rows=[event("Early train",next,"00:15",{prep:15,travel:45}),event("Later call",next,"09:00"),row("Finish tonight",{due:today}),row("Picked task",{plannedFor:today})];
 const app=load(rows,{now:[2026,11,9,12]}),{value}=open(app);
 assert.match(value,/My priorities\n1\. Picked task[\s\S]*Deadlines & dates[\s\S]*Finish tonight[\s\S]*Departures to plan for today[\s\S]*Early train[\s\S]*Later in the next 7 days[\s\S]*Later call/);
 assert.ok(once(value,"Early train"));assert.match(value,/Get ready: Wed, Dec 9 · .*11:15/);
 assert.match(value,/Leave by: Wed, Dec 9 · .*11:30/);
 assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),rows);
});
test("earliest preparation comes first and a past leave time is clearly distinguished",()=>{
 const rows=[event("Past cutoff",next,"00:15",{travel:120}),event("Later preparation",next,"00:45",{prep:10,travel:50}),event("Earlier preparation",next,"00:30",{prep:25,travel:40})];
 const app=load(rows,{now:[2026,11,9,23,0]}),{value}=open(app);
 assert.match(value,/Earlier preparation[\s\S]*Later preparation[\s\S]*Past cutoff/);
 assert.match(value,/Past cutoff\n   Arrive by: .*12:15.*\n   Planned leave time passed: .*Dec 9.*10:15/);
 assert.deepEqual(app.writes,[]);
});
test("a future departure with preparation today and no travel has no redundant leave line",()=>{
 const app=load([event("Midnight call",next,"00:10",{prep:45}),event("Untimed visit",next,null),event("Invalid visit",next,"24:10")],{now:[2026,11,9,12]});
 const {value}=open(app);
 assert.match(value,/Departures to plan for today[\s\S]*Midnight call\n   Arrive by: .*12:10.*\n   Get ready: .*11:25/);
 assert.doesNotMatch(value,/Leave by:|Untimed visit\n +Arrive by|Invalid visit\n +Arrive by/);
 assert.ok(once(value,"Midnight call"));
});
test("today's own appointments include nonzero preparation and expired arrivals are not a current instruction",()=>{
 const rows=[event("Visit finished",today,"08:00",{prep:20,travel:30}),event("Visit next",today,"14:00",{prep:20,travel:30})];
 const app=load(rows,{now:[2026,11,9,12]}),{value}=open(app);
 assert.match(value,/Visit next\n   Arrive by: .*2:00.*\n   Leave by: .*1:30.*\n   Get ready: .*1:10/);
 assert.match(value,/Visit finished\n   Scheduled arrival: .*8:00/);
 assert.doesNotMatch(value,/Visit finished[\s\S]*(Leave by:|Get ready:)/);
});
test("an open preview stays stable until Copy asks for review of a crossed departure cutoff",async()=>{
 const now=[2026,11,9,23,0],copies=[],rows=[event("Overnight pickup",next,"00:10",{travel:40,prep:10})];
 const app=load(rows,{now,clipboard:{async writeText(v){copies.push(v)}}});
 const field=open(app),initial=field.value;
 assert.match(initial,/Leave by:/);
 now[4]=40;app.resume("focus");
 assert.equal(field.value,initial);
 await app.entryNode("today-plan-copy-button").onclick();
 assert.deepEqual(copies,[]);assert.match(field.value,/Planned leave time passed/);
 await app.entryNode("today-plan-copy-button").onclick();
 assert.deepEqual(copies,[field.value]);
 const panel=app.entryNode("today-plan-copy");panel.open=false;panel.ontoggle();
 assert.match(open(app).value,/Planned leave time passed/);assert.deepEqual(app.writes,[]);
});
