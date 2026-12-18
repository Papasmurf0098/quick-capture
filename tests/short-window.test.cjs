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
 app.shortFilter("event");assert.equal(app.cardTitles().length,32);assert.equal(app.entryNode("short-window-more"),undefined);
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
