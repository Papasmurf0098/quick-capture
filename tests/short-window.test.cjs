const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today,yesterday}=require("./harness.cjs");
const tasks=(n,more={})=>Array.from({length:n},(_,i)=>row("Open task "+i,{bucket:"short",...more}));
test("a large Short-term list opens with 30 cards and Show more preserves order and focus",()=>{
 const app=load(tasks(1000));app.tab("Short-term · 1000");
 assert.equal(app.cardTitles().length,30);
 app.entryNode("short-window-more").onclick();
 assert.equal(app.cardTitles().length,60);
 assert.ok(app.entryNode("entry-Open task 30").focused);
 assert.deepEqual(app.writes,[]);
});
test("With a deadline keeps all date groups within the first window even after many overdue tasks",()=>{
 const rows=[...tasks(100,{due:yesterday}),row("Due today",{bucket:"short",due:today}),row("Next",{bucket:"short",due:"2026-12-11"})],app=load(rows);
 app.tab("Short-term · 102");app.shortFilter("deadline");
 assert.equal(app.cardTitles().length,30);assert.ok(app.entryNode("entry-Due today"));assert.ok(app.entryNode("entry-Next"));
 assert.deepEqual(app.nodes("h3"),["Overdue","Due today","Upcoming"]);
 app.entryNode("short-window-more").onclick();assert.equal(app.cardTitles().length,60);
});
test("Search opens an item beyond the window and Back keeps the query",()=>{
 const app=load(tasks(80));app.tab("Search");app.search("Open task 79");
 app.entryNode("search-result-Open task 79").onclick();
 assert.equal(app.cardTitles().length,31);assert.ok(app.entryNode("entry-Open task 79").focused);
 app.click("Back to results");assert.equal(app.searchQueryValue(),"Open task 79");
});
test("Week opens a short-term task outside the window and Back refocuses the calendar item",()=>{
 const app=load([...tasks(35),row("Later task",{bucket:"short",due:"2026-12-10"})]);
 const week=app.entryNode("date-week");week.open=true;week.ontoggle();
 app.entryNode("date-week-day-2026-12-10").onclick();app.entryNode("date-week-open-Later task").onclick();
 assert.equal(app.cardTitles().length,31);app.click("Back to week");
 assert.ok(app.entryNode("date-week-open-Later task").focused);assert.deepEqual(app.writes,[]);
});
test("Undo restores and focuses an outside-window task without losing Back to results",()=>{
 const app=load(tasks(80));app.tab("Search");app.search("Open task 79");
 app.entryNode("search-result-Open task 79").onclick();app.clickInPriority("Open task 79","Mark done");app.undo();
 assert.ok(app.entryNode("entry-Open task 79").focused);assert.equal(app.cardTitles().length,31);
 app.click("Back to results");assert.equal(app.searchQueryValue(),"Open task 79");
});
test("Important dates keeps its separate agenda and filtering resets the task window",()=>{
 const rows=[...tasks(50),...Array.from({length:32},(_,i)=>row("Date "+i,{bucket:"short",kind:"date",due:today}))],app=load(rows);
 app.tab("Short-term · 82");app.entryNode("short-window-more").onclick();assert.equal(app.cardTitles().length,60);
 app.shortFilter("event");assert.equal(app.cardTitles().length,30);
 app.entryNode("short-window-more").onclick();assert.equal(app.cardTitles().length,32);
 assert.ok(app.entryNode("entry-Date 30").focused);
 app.shortFilter("undated");assert.equal(app.cardTitles().length,30);
});

test("clearing a deadline outside the first window leaves focus on the filter and keeps the task",()=>{
 const app=load(tasks(45,{due:today}));
 app.tab("Short-term · 45");app.shortFilter("deadline");app.entryNode("short-window-more").onclick();
 app.openShortDeadline("Open task 42");
 const form=app.entryNode("short-deadline-edit-Open task 42");
 const find=(n,label)=>n.textContent===label?n:n.childNodes.map(c=>find(c,label)).find(Boolean);
 find(form,"Clear deadline").onclick();
 assert.equal(app.entryNode("entry-Open task 42"),undefined);assert.equal(app.shortFilterValue(),"deadline");
 assert.ok(app.focused("short-filter"));
 assert.equal(app.stored()[42].due,"");
 app.shortFilter("undated");assert.deepEqual(app.cardTitles(),["Open task 42"]);
});

test("Back from a temporary first move preserves the expanded Short-term window and focus",()=>{
 const rows=tasks(61,{due:today}),app=load(rows);
 app.tab("Short-term · 61");app.shortFilter("deadline");app.entryNode("short-window-more").onclick();
 const id="qc-tools-list-Open task 42",source=app.entryNode(id);
 app.entryNode("short-options-Open task 42").open=true;app.setActive(source);source.onclick();
 const body=app.receiptControl("qc-body"),walk=n=>[n,...n.childNodes.flatMap(walk)];
 for(const label of ["I’m stuck","It feels too big","Try this","Try without saving"]){
  const button=walk(body).find(n=>n.tag==="button"&&(n.textContent===label||n.childNodes[0]?.textContent===label));
  assert.ok(button,label);button.onclick();
 }
 assert.ok(app.entryNode("focus-trial-step"));
 app.click("Back to Short-term");
 assert.equal(app.cardTitles().length,60);
 assert.equal(app.shortFilterValue(),"deadline");
 assert.ok(app.entryNode(id).focused);
 assert.deepEqual(app.writes,[]);
});

test("returning after midnight refreshes grouped Short-term deadlines and keeps the same focused task",()=>{
 const now=[2026,11,9,23,59],rows=[row("Before",{bucket:"short",due:yesterday}),row("Boundary",{bucket:"short",due:today}),row("Next",{bucket:"short",due:"2026-12-10"})];
 const app=load(rows,{now});app.tab("Short-term · 3");app.shortFilter("deadline");
 assert.deepEqual(app.nodes("h3"),["Overdue","Due today","Upcoming"]);
 app.setActive(app.entryNode("entry-Boundary"));
 now[2]=10;now[3]=0;now[4]=4;app.resume("visibilitychange");
 assert.deepEqual(app.nodes("h3"),["Overdue","Due today"]);
 assert.ok(app.entryNode("entry-Boundary").focused);
 assert.equal(app.entryNode("short-tomorrow-Boundary").textContent,"Add to tomorrow");
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});

test("a new local day does not close an unfinished deadline editor when returning to Short-term",()=>{
 const now=[2026,11,9,23,59],rows=[row("Boundary",{bucket:"short",due:today}),row("Next",{bucket:"short",due:"2026-12-10"})];
 const app=load(rows,{now});app.tab("Short-term · 2");app.shortFilter("deadline");
 const toggle=app.entryNode("short-deadline-change-Boundary");toggle.onclick();
 const draft=app.entryNode("short-deadline-day-Boundary");
 draft.value="2026-12-12";draft.oninput();
 now[2]=10;now[3]=0;now[4]=4;
 app.setActive(null);app.resume("focus");
 assert.equal(app.entryNode("short-deadline-day-Boundary"),draft);
 assert.equal(draft.value,"2026-12-12");assert.deepEqual(app.writes,[]);
 toggle.onclick();app.resume("focus");
 assert.deepEqual(app.nodes("h3"),["Overdue","Due today"]);
 assert.deepEqual(app.stored(),rows);
});

test("returning to Short-term Important dates preserves an open appointment draft",()=>{
 const now=[2026,11,9,23,59],rows=[row("Appointment",{bucket:"short",kind:"date",due:today})];
 const app=load(rows,{now});app.tab("Short-term · 1");app.shortFilter("event");
 const summary=app.entryNode("add-date-summary");
 summary.parentNode.open=true;
 const note=app.entryNode("important-date-title");note.value="Synthetic appointment draft";note.oninput();
 now[2]=10;now[3]=0;now[4]=4;app.resume("focus");
 assert.equal(app.entryNode("important-date-title"),note);
 assert.equal(note.value,"Synthetic appointment draft");
 summary.parentNode.open=false;app.resume("focus");
 assert.deepEqual(app.nodes("h3"),["Past dates"]);
 assert.equal(app.entryNode("important-date-title").value,"Synthetic appointment draft");assert.deepEqual(app.writes,[]);
});

test("busy Important dates shows upcoming and recent past dates without mounting every card",()=>{
 const make=(n,prefix,day)=>Array.from({length:n},(_,i)=>row(prefix+i,{bucket:"short",kind:"date",due:day}));
 const rows=[...make(80,"Upcoming ", "2026-12-11"),...make(25,"Past ",yesterday),row("Nearest",{bucket:"short",kind:"date",due:today})];
 const app=load(rows);app.tab("Short-term · 106");app.shortFilter("event");
 assert.equal(app.cardTitles().length,30);
 assert.equal(app.cardTitles()[0],"Nearest");
 assert.ok(app.cardTitles().includes("Past 0"));
 assert.deepEqual(app.nodes("h3"),["Upcoming dates","Past dates"]);
 app.entryNode("short-window-more").onclick();
 assert.equal(app.cardTitles().length,60);
 assert.ok(app.entryNode("entry-Upcoming 24").focused);
 assert.deepEqual(app.writes,[]);
});

test("new distant dates and an archived date restored with Undo stay focused beyond the initial agenda window",()=>{
 const rows=Array.from({length:40},(_,i)=>row("Dated "+i,{bucket:"short",kind:"date",due:today}));
 const app=load(rows);app.tab("Short-term · 40");app.shortFilter("event");
 app.saveDate("Distant appointment","2028-04-11");
 const distant=app.stored().find(e=>e.text==="Distant appointment");
 assert.equal(app.cardTitles().length,31);
 assert.ok(app.entryNode("entry-"+distant.id).focused);
 app.clickInPriority(distant.text,"Archive date");
 assert.equal(app.entryNode("entry-"+distant.id),undefined);
 app.undo();
 assert.ok(app.entryNode("entry-"+distant.id).focused);
 assert.equal(app.cardTitles().length,31);
});

test("moving a visible date far beyond the first batch keeps that exact row visible and focused",()=>{
 const rows=Array.from({length:45},(_,i)=>row("Dated "+i,{bucket:"short",kind:"date",due:today}));
 const app=load(rows);app.tab("Short-term · 45");app.shortFilter("event");
 const find=(n)=>n.getAttribute("aria-label")==="Change important date"?n:n.childNodes.map(find).find(Boolean);
 const input=find(app.entryNode("entry-Dated 0"));input.value="2028-10-12";input.onchange();
 assert.equal(app.stored()[0].due,"2028-10-12");
 assert.equal(app.cardTitles().length,31);
 assert.ok(app.entryNode("entry-Dated 0").focused);
});

test("the week calendar opens an off-window important date and returns to its exact calendar row",()=>{
 const rows=Array.from({length:40},(_,i)=>row("Old "+i,{bucket:"short",kind:"date",due:today}));
 rows.push(row("Tomorrow appointment",{bucket:"short",kind:"date",due:"2026-12-10"}));
 const app=load(rows),week=app.entryNode("date-week");week.open=true;week.ontoggle();
 app.entryNode("date-week-day-2026-12-10").onclick();
 const id="date-week-open-Tomorrow appointment";
 app.entryNode(id).onclick();
 assert.equal(app.shortFilterValue(),"event");
 assert.equal(app.cardTitles().length,31);
 assert.ok(app.entryNode("entry-Tomorrow appointment").focused);
 app.click("Back to week");
 assert.ok(app.entryNode(id).focused);
 assert.deepEqual(app.writes,[]);
});
