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

const overdueRows=()=>Array.from({length:74},(_,i)=>row("overdue-batch-"+i,{
 bucket:"short",created:i+1,due:"2026-10-01"
}));
const overduePanel=app=>app.entryNode("extra-overdue-deadlines");
const overdueCount=app=>findCards(overduePanel(app)).length;
const showOverdue=app=>app.entryNode("extra-overdue-more");
const openOverdue=app=>{const p=overduePanel(app);p.open=true;p.ontoggle();};
test("Today creates no hidden cards for a large overdue backlog until explicitly revealed",()=>{
 const items=overdueRows(),app=load([...items,row("urgent",{bucket:"short",due:today})]);
 assert.equal(overdueCount(app),0);
 assert.ok(app.entryNode("today-deadline-card-urgent"));
 openOverdue(app);assert.equal(overdueCount(app),30);
 showOverdue(app).onclick();assert.equal(overdueCount(app),60);
 assert.equal(findCards(overduePanel(app))[30].focused,true);
 showOverdue(app).onclick();assert.equal(overdueCount(app),71);
 assert.equal(showOverdue(app),undefined);
 assert.deepEqual(app.writes,[]);
});
test("Today keeps a moved deep overdue task in view without rendering the entire backlog",()=>{
 const items=overdueRows(),app=load(items);
 openOverdue(app);
 const id="overdue-batch-3";
 app.openDeadline(id);app.deadlineDate(id,"2026-10-30");app.saveDeadline(id);
 assert.equal(overdueCount(app),31);
 assert.equal(app.entryNode("deadline-change-"+id).focused,true);
 assert.match(app.entryNode("deadline-change-"+id).textContent,/Oct 30/);
 showOverdue(app).onclick();assert.equal(overdueCount(app),61);
 assert.equal(findCards(overduePanel(app)).filter(n=>n.id==="today-deadline-card-"+id).length,1);
});
test("Paging Today’s overdue backlog does not replace an open editor or change plans",()=>{
 const items=overdueRows(),app=load(items);openOverdue(app);
 const id="overdue-batch-4";
 app.openDeadline(id);app.deadlineDate(id,"2026-10-30");
 const editor=app.entryNode("deadline-edit-"+id);
 showOverdue(app).onclick();
 assert.equal(app.entryNode("deadline-edit-"+id),editor);
 assert.equal(app.deadlineValue(id),"2026-10-30");
 app.tab("Search");app.tab("Today");
 assert.equal(overdueCount(app),60);assert.equal(overduePanel(app).open,true);
 assert.deepEqual(app.stored(),items);assert.deepEqual(app.writes,[]);
});
test("Today’s stale overdue paging after local midnight cannot reopen yesterday’s batch",()=>{
 const now=[2026,11,9,23,59],app=load(overdueRows(),{now});
 openOverdue(app);const stale=showOverdue(app).onclick;
 now[2]=10;now[3]=0;stale();
 assert.equal(overdueCount(app),0);
 assert.equal(overduePanel(app).open,false);
 assert.equal(app.entryNode("extra-overdue-summary").focused,true);
 assert.deepEqual(app.writes,[]);
});
