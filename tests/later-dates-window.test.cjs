const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today}=require("./harness.cjs");
const many=(n=65)=>Array.from({length:n},(_,i)=>row("synthetic-"+(i+1),{
 bucket:"short",created:i+1,due:i<35?"2027-01-12":"2027-02-16"
}));
const findCards=node=>!node?[]:node.tag==="article"?[node]:node.childNodes.flatMap(findCards);
const count=app=>findCards(app.laterDates()).length;
const open=app=>{const panel=app.laterDates();panel.open=true;panel.ontoggle()};
const show=app=>app.entryNode("later-dates-more");
test("large Later dates keeps the full count without building hidden cards",()=>{
 const rows=many(),app=load(rows);
 assert.equal(app.laterDates().childNodes[0].textContent,"Later dates · 65");
 assert.equal(count(app),0);
 open(app);assert.equal(count(app),30);
 assert.match(show(app).textContent,/Show 30 more/);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test("Show more reveals the next cards, focuses the first new one and keeps month order",()=>{
 const app=load(many());open(app);show(app).onclick();
 assert.equal(count(app),60);
 assert.equal(findCards(app.laterDates())[30].focused,true);
 assert.match(show(app).textContent,/Show 5 more/);
 show(app).onclick();assert.equal(count(app),65);assert.equal(show(app),undefined);
 assert.deepEqual(app.writes,[]);
});
test("a deadline edited past the shown window returns to the same card without opening preceding rows",()=>{
 const app=load(many());open(app);
 const task=findCards(app.laterDates())[0],id=task.id.replace("today-deadline-card-","");
 app.openDeadline(id);app.deadlineDate(id,"2028-01-01");app.saveDeadline(id);
 assert.equal(count(app),31);
 const control=app.entryNode("deadline-change-"+id);
 assert.equal(control.focused,true);assert.match(control.textContent,/Jan 1/);
 show(app).onclick();assert.equal(count(app),61);
});
test("closing and reopening retains the current window without duplicating any cards",()=>{
 const rows=many(),app=load(rows);open(app);show(app).onclick();
 const panel=app.laterDates();panel.open=false;panel.ontoggle();assert.equal(count(app),60);
 open(app);assert.equal(count(app),60);assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test("a stale Show more cannot expand the old day after midnight",()=>{
 const now=[2026,11,9,23,59],app=load(many(),{now});open(app);
 const click=show(app).onclick;now.splice(0,5,2026,11,10,0,1);click();
 assert.equal(count(app),30);assert.equal(app.entryNode("later-dates-summary").focused,true);
 assert.deepEqual(app.writes,[]);
});
test("Show more appends without replacing an open deadline draft",()=>{
 const app=load(many());open(app);
 app.openDeadline("synthetic-1");const editor=app.entryNode("deadline-edit-synthetic-1");
 app.deadlineDate("synthetic-1","2029-03-14");show(app).onclick();
 assert.equal(app.entryNode("deadline-edit-synthetic-1"),editor);
 assert.equal(app.deadlineValue("synthetic-1"),"2029-03-14");assert.deepEqual(app.writes,[]);
});
test("undoing an archived date focuses the Later dates summary if that panel is closed",()=>{
 const events=[...many(64),row("far-event",{bucket:"short",kind:"date",due:"2029-03-19",created:66})];
 const app=load(events);open(app);show(app).onclick();show(app).onclick();
 app.entryNode("today-date-edit-far-event").onclick();
 app.entryNode("today-date-archive-far-event").onclick();
 const panel=app.laterDates();panel.open=false;panel.ontoggle();
 // A refreshed closed panel does not build its hidden cards.
 app.tab("Today");app.undo();
 assert.equal(app.stored().find(e=>e.id==="far-event").done,false);
 assert.equal(app.entryNode("later-dates-summary").focused,true);
});
test("Later dates uses DOM-compatible child handling, not Array.find on a NodeList",()=>{
 const html=require("node:fs").readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
 const append=html.split("function appendLater(e,at){")[1].split("function updateMore(){")[0];
 assert.doesNotMatch(append,/\.childNodes\.(find|filter|map|some)\(/);
 assert.match(append,/pinCard\?\.parentNode===group/);
});
