const {test}=require("node:test"),assert=require("node:assert/strict");
const {load,row}=require("./harness.cjs");
const goal=row("g",{bucket:"long"}), linked=i=>row("step-"+i,{bucket:"short",goalId:"g",created:100-i});
function open(app,id){
 const panel=app.entryNode(id).parentNode;
 panel.open=true;panel.ontoggle?.();
}
function count(app,n){
 return Array.from({length:n},(_,i)=>app.entryNode("goal-open-linked-step-"+i)).filter(Boolean).length;
}
test("closed goal task lists mount no rows and browsing a crowded goal returns to the exact revealed task",()=>{
 const rows=[goal,...Array.from({length:65},(_,i)=>linked(i))],app=load(rows);app.tab("Long-term · 1");
 assert.equal(count(app,65),0);
 open(app,"related-tasks-summary-g");assert.equal(count(app,65),20);
 app.entryNode("goal-linked-more-g").onclick();assert.equal(count(app,65),40);
 assert.equal(app.entryNode("goal-open-linked-step-20").focused,true);
 app.entryNode("goal-open-linked-step-32").onclick();assert.equal(app.heading(),"Short-term");
 app.click("Back to goal");assert.equal(count(app,65),40);
 assert.equal(app.entryNode("goal-open-linked-step-32").focused,true);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test("a linked task moved later by an external edit remains findable on return without revealing intermediate rows",()=>{
 const rows=[goal,...Array.from({length:65},(_,i)=>linked(i))];
 const sharedStore=new Map([["quick-capture-v1",JSON.stringify(rows)]]);
 const app=load(rows,{sharedStore});app.tab("Long-term · 1");open(app,"related-tasks-summary-g");
 app.entryNode("goal-open-linked-step-12").onclick();
 const edited=rows.map(e=>e.id!=="step-12"?{...e,due:e.id!=="g"?"2026-12-12":""}:e);
 sharedStore.set("quick-capture-v1",JSON.stringify(edited));app.refresh();app.click("Back to goal");
 assert.equal(count(app,65),21);
 assert.ok(app.entryNode("goal-open-linked-step-12").focused);
 app.entryNode("goal-linked-more-g").onclick();assert.equal(count(app,65),41);
 assert.equal(app.entryNode("goal-open-linked-step-21").focused,true);assert.deepEqual(app.writes,[]);
});
test("Short-term only builds goal options for the card whose picker was opened",()=>{
 const goals=Array.from({length:90},(_,i)=>row("g"+i,{bucket:"long"}));
 const tasks=Array.from({length:40},(_,i)=>row("t"+i,{bucket:"short"}));
 const app=load([...goals,...tasks]);app.tab("Short-term · 40");
 assert.equal(app.entryNode("related-goal-t0").childNodes.length,0);
 open(app,"related-summary-t0");
 const picker=app.entryNode("related-goal-t0");
 assert.equal(picker.childNodes.length,91);assert.equal(app.entryNode("related-goal-t1").childNodes.length,0);
 picker.value="g89";picker.onchange();assert.deepEqual(app.writes,[]);
 app.entryNode("related-goal-save-t0").onclick();assert.equal(app.stored().find(x=>x.id==="t0").goalId,"g89");
});
