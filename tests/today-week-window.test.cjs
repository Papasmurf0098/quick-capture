const {test}=require("node:test"),assert=require("node:assert/strict");
const {load,row,today}=require("./harness.cjs");
const sample=()=>[
 row("tomorrow",{bucket:"short",due:"2026-12-10"}),
 ...Array.from({length:43},(_,i)=>row("w"+i,{bucket:"short",due:"2026-12-"+(11+Math.floor(i/8)),created:i+1})),
 row("visit",{bucket:"short",kind:"date",due:"2026-12-13",created:100}),
 row("trip",{bucket:"short",kind:"date",due:"2026-12-16",created:100}),
];
const group=app=>app.entryNode("extra-week-deadlines").parentNode;
const panel=app=>app.entryNode("extra-week-deadlines");
const titles=app=>group(app).childNodes.filter(n=>n.tag==="article").map(n=>n.childNodes[0].textContent);
const toggle=(app,value)=>{const p=panel(app);p.open=value;p.ontoggle()};
const more=app=>app.entryNode("extra-week-more");
test("Today lazy-builds 15 extra weekly deadlines at a time and keeps every appointment in date order",()=>{
 const data=sample(),app=load(data),visit=app.entryNode("today-date-edit-visit");
 assert.deepEqual(titles(app),["tomorrow","w0","w1","w2","visit","trip"]);
 assert.equal(panel(app).childNodes.filter(n=>n.tag==="article").length,0);
 assert.equal(app.entryNode("today-deadline-card-w3"),undefined);
 toggle(app,true);
 assert.deepEqual(titles(app),["tomorrow",...data.slice(1,19).map(e=>e.id),"visit","trip"]);
 more(app).onclick();assert.equal(titles(app).length,36);assert.ok(app.focused("today-deadline-card-w18"));
 assert.ok(titles(app).indexOf("visit")>titles(app).indexOf("w23"));
 assert.ok(titles(app).indexOf("visit")<titles(app).indexOf("w24"));
 more(app).onclick();assert.equal(more(app),undefined);
 assert.deepEqual(titles(app),["tomorrow",...data.slice(1,25).map(e=>e.id),"visit",...data.slice(25,44).map(e=>e.id),"trip"]);
 assert.equal(app.entryNode("today-date-edit-visit"),visit);assert.deepEqual(app.writes,[]);
});
test("closing a loaded batch moves focus to its disclosure and reopening reuses the same cards",()=>{
 const app=load(sample());toggle(app,true);more(app).onclick();
 const focused=app.entryNode("today-deadline-card-w22");app.setActive(focused);
 toggle(app,false);assert.ok(app.entryNode("extra-week-summary").focused);
 toggle(app,true);assert.equal(app.entryNode("today-deadline-card-w22"),focused);
 assert.equal(titles(app).length,36);assert.deepEqual(app.writes,[]);
});
test("choosing a deadline from the second batch preserves that batch and exact card focus",()=>{
 const data=sample(),app=load(data);toggle(app,true);more(app).onclick();
 app.clickInPriority("w25","Add to Today");
 assert.equal(panel(app).open,true);assert.equal(titles(app).length,36);
 assert.ok(app.focused("today-deadline-card-w25"));
 assert.equal(app.stored().find(e=>e.id==="w25").plannedFor,today);
 assert.equal(app.stored().find(e=>e.id==="w25").due,data.find(e=>e.id==="w25").due);
});
test("an old weekly page control after midnight cannot open the old dates or change plans",()=>{
 const now=[2026,11,9,23,59],data=sample(),app=load(data,{now});
 toggle(app,true);const control=more(app);
 now[2]=10;now[3]=0;control.onclick();
 assert.equal(panel(app).open,false);assert.equal(panel(app).childNodes.length,1);assert.deepEqual(app.writes,[]);
});
test("swap and Undo from a second-weekly-batch deadline retain the window and other dates",()=>{
 const picks=["a","b","c"].map((id,i)=>row(id,{plannedFor:today,todayRank:i+1}));
 const data=[...picks,...sample()],app=load(data);toggle(app,true);more(app).onclick();
 app.entryNode("deadline-swap-w25").onclick();
 const select=app.entryNode("deadline-swap-pick-w25");select.value="b";select.onchange();
 app.entryNode("deadline-swap-form-w25").onsubmit({preventDefault(){}});
 assert.equal(titles(app).length,36);assert.ok(app.focused("priority-w25"));
 assert.equal(app.stored().find(e=>e.id==="w25").plannedFor,today);
 assert.equal(app.stored().find(e=>e.id==="w25").due,data.find(e=>e.id==="w25").due);
 app.click("Undo swap");assert.deepEqual(app.stored(),data);
 assert.equal(panel(app).open,true);assert.equal(titles(app).length,36);
});

const moveDeadline=(app,id,date)=>{
 app.entryNode("deadline-change-"+id).onclick();
 app.setField("deadline-day-"+id,date);app.saveDeadline(id);
};
test("a task moved from Due today into a folded week is revealed exactly without opening the intervening backlog",()=>{
 const original=row("moved",{bucket:"short",due:today,created:200,plannedFor:"2026-12-10"});
 const data=[...sample(),original],app=load(data);
 moveDeadline(app,"moved","2026-12-16");
 assert.equal(panel(app).open,true);assert.equal(titles(app).length,22);
 assert.ok(app.entryNode("deadline-change-moved").focused);
 assert.equal(app.entryNode("today-deadline-card-w25"),undefined);
 assert.ok(titles(app).indexOf("moved")>titles(app).indexOf("trip"));
 assert.equal(app.stored().find(e=>e.id==="moved").plannedFor,"2026-12-10");
 assert.deepEqual(app.stored().filter(e=>e.id!=="moved"),sample());
});
test("moving a deadline from a visible week row preserves date order including an exact late return",()=>{
 const original=row("moved",{bucket:"short",due:"2026-12-10",created:0}),app=load([...sample(),original]);
 moveDeadline(app,"moved","2026-12-15");
 assert.equal(panel(app).open,true);assert.ok(app.entryNode("deadline-change-moved").focused);
 assert.ok(titles(app).includes("moved"));
 app.tab("Today");
 assert.ok(titles(app).includes("moved"));
 more(app).onclick();
 assert.ok(app.focused("today-deadline-card-w18"));
 assert.equal(titles(app).filter(n=>n==="moved").length,1);
 assert.equal(titles(app)[titles(app).indexOf("moved")+1],"w32");
 more(app).onclick();
 assert.equal(titles(app).filter(n=>n==="moved").length,1);
 assert.equal(titles(app).length,47);
});
test("failed deadline save does not open the folded week or discard the original date",()=>{
 const original=row("moved",{bucket:"short",due:today}),data=[...sample(),original],app=load(data,{failPrimary:true});
 moveDeadline(app,"moved","2026-12-16");
 assert.equal(panel(app).open,false);assert.equal(titles(app).includes("moved"),false);
 assert.equal(app.deadlineValue("moved"),"2026-12-16");
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
});
test("moving into an already-visible slot does not expand the weekly deadline backlog",()=>{
 const original=row("moved",{bucket:"short",due:today,created:0}),app=load([...sample(),original]);
 moveDeadline(app,"moved","2026-12-11");
 assert.equal(panel(app).open,false);assert.equal(titles(app).length,6);
 assert.ok(app.entryNode("deadline-change-moved").focused);
});
