const {test}=require("node:test"),assert=require("node:assert/strict");
const {load,row,today}=require("./harness.cjs");
const task=row("sample",{bucket:"short",due:today});
const selected="2026-12-14",key="quick-capture-v1";
function stage(app){
 app.openDeadline(task.id);
 app.deadlineDate(task.id,selected);
 app.entryNode("deadline-day-"+task.id).oninput();
}
function reopen(rows,opt){
 const app=load(rows,opt);app.openDeadline(task.id);return app;
}
test("a chosen deadline survives same-tab reload and follows the task to Short-term without saving",()=>{
 const tabStore=new Map(),app=load([task],{tabStore});stage(app);
 const next=load([task],{tabStore});next.tab("Short-term · 1");next.openShortDeadline(task.id);
 assert.equal(next.entryNode("short-deadline-day-"+task.id).value,selected);
 assert.equal(reopen([task],{}).deadlineValue(task.id),today);
 assert.deepEqual(next.writes,[]);assert.deepEqual(app.stored(),[task]);
});
test("Cancel clears deadline recovery and Save explicitly applies the selected date",()=>{
 const tabStore=new Map(),app=load([task],{tabStore});stage(app);
 reopen([task],{tabStore}).click("Cancel");
 assert.equal(reopen([task],{tabStore}).deadlineValue(task.id),today);
 const other=load([task],{tabStore});stage(other);
 const next=reopen([task],{tabStore});next.saveDeadline(task.id);
 assert.equal(next.stored()[0].due,selected);
 assert.equal(reopen([task],{tabStore}).deadlineValue(task.id),today);
});
test("a replaced task, changed due date or changed repeat rule never inherits an older choice",()=>{
 for(const changed of [{...task,created:task.created+1},{...task,due:"2026-12-10"},{...task,monthlyRepeatDay:9}]){
  const tabStore=new Map();stage(load([task],{tabStore}));
  const next=reopen([changed],{tabStore});assert.equal(next.deadlineValue(task.id),changed.due);assert.deepEqual(next.writes,[]);
 }
});
test("a failed primary save retains the ordinary deadline draft for reload",()=>{
 const tabStore=new Map(),sharedStore=new Map([[key,JSON.stringify([task])]]);
 const app=load([],{tabStore,sharedStore,failPrimary:true});stage(app);app.saveDeadline(task.id);
 assert.equal(reopen([],{tabStore,sharedStore}).deadlineValue(task.id),selected);
 assert.deepEqual(app.stored(),[task]);
});
test("when tab storage fails the same-page draft still works and shows a warning",()=>{
 const app=load([task],{failTabDraft:true});stage(app);
 assert.match(app.entryNode("deadline-edit-"+task.id).childNodes.at(-1).textContent,/could disappear/i);
 app.tab("Search");app.tab("Today");app.openDeadline(task.id);
 assert.equal(app.deadlineValue(task.id),selected);assert.deepEqual(app.writes,[]);
});
test("Tomorrow remains the selected absolute date across midnight and never saves itself",()=>{
 const tabStore=new Map(),app=load([task],{tabStore,now:[2026,11,9,23,59]});
 app.openDeadline(task.id);
 app.entryNode("deadline-edit-"+task.id).childNodes[0].childNodes[1].onclick();
 const morning=reopen([task],{tabStore,now:[2026,11,10,8]});
 assert.equal(morning.deadlineValue(task.id),"2026-12-10");
 assert.deepEqual(morning.stored(),[task]);assert.deepEqual(morning.writes,[]);
});
