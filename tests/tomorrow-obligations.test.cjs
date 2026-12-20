const {test}=require("node:test"),assert=require("node:assert/strict");
const {load,row}=require("./harness.cjs");
const next="2026-12-10";
const sample=()=>Array.from({length:37},(_,i)=>row("task-"+i,{bucket:"short",due:next,created:i}));
const id=i=>"tomorrow-open-task-"+i;
const reveal=app=>{const p=app.entryNode("tomorrow-more-deadlines");p.open=true;p.ontoggle();return p};
const count=p=>p.childNodes.find(n=>n.tag==="ul")?.childNodes.length??0;
test("crowded tomorrow obligations mount 15 extra rows on opening and the next batch on request",()=>{
 const rows=sample(),app=load(rows),p=app.entryNode("tomorrow-more-deadlines");
 assert.equal(count(p),0);reveal(app);assert.equal(count(p),15);
 const more=app.entryNode("tomorrow-next-deadlines");more.onclick();assert.equal(count(p),30);
 assert.ok(app.entryNode(id(17)).focused);more.onclick();assert.equal(count(p),35);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test("open a late obligation and return to its exact launcher and expanded batch",()=>{
 const rows=[...sample(),row("appointment",{bucket:"short",kind:"date",due:next})],app=load(rows);
 reveal(app);app.entryNode("tomorrow-next-deadlines").onclick();app.entryNode(id(26)).onclick();
 assert.ok(app.focused("entry-task-26"));app.click("Back to Plan tomorrow");
 const p=app.entryNode("tomorrow-more-deadlines");assert.equal(p.open,true);assert.equal(count(p),30);
 assert.ok(app.entryNode(id(26)).focused);
 assert.equal(app.entryNode("tomorrow-summary").parentNode.open,true);
 app.entryNode("tomorrow-open-appointment").onclick();assert.ok(app.focused("entry-appointment"));
 app.click("Back to Plan tomorrow");assert.ok(app.entryNode("tomorrow-open-appointment").focused);
 assert.deepEqual(app.writes,[]);
});
test("editing an obligation out of tomorrow returns to the plan summary instead of a wrong task",()=>{
 const rows=sample(),app=load(rows);app.entryNode(id(0)).onclick();
 app.openShortDeadline("task-0");app.setField("short-deadline-day-task-0","2026-12-11");app.saveShortDeadline("task-0");
 app.click("Back to Plan tomorrow");assert.equal(app.entryNode(id(0)),undefined);
 assert.ok(app.entryNode("tomorrow-summary").focused);
 assert.equal(app.stored()[0].due,"2026-12-11");
 assert.ok(app.stored().every(e=>!e.plannedFor));
});
test("a return after midnight opens the new plan without focusing the previous obligation",()=>{
 const now=[2026,11,9,23,59],app=load(sample(),{now});
 app.entryNode(id(0)).onclick();now[2]=10;now[3]=0;
 app.click("Back to Plan tomorrow");assert.ok(app.entryNode("tomorrow-summary").focused);
 assert.equal(app.entryNode(id(0)),undefined);assert.deepEqual(app.writes,[]);
});

test("overflow uses a DOM-compatible last-child lookup, not Array.at on a NodeList",()=>{
 const markup=require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8");
 const fill=markup.slice(markup.indexOf("function tomorrowObligations"),markup.indexOf("const stagedPlanChoices"));
 assert.doesNotMatch(fill,/\.childNodes\.at\(/);
});
