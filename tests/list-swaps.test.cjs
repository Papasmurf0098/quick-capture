const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today,yesterday}=require("./harness.cjs");
const key="quick-capture-v1",tm="2026-12-10";
const a=row("a",{bucket:"short",plannedFor:today,todayRank:0});
const b=row("b",{bucket:"short",text:"Replace this",plannedFor:tm,todayRank:0,extraPlanFor:today,extraPlanRank:1,due:today});
const c=row("c",{plannedFor:today,todayRank:2});
const s=row("s",{bucket:"short",text:"Call school",plannedFor:tm,todayRank:1,due:yesterday});
const rows=[a,b,c,s];
function open(app,id="s"){
 const trig=app.entryNode("list-swap-"+id);
 assert.ok(trig);trig.onclick();
 const pick=app.entryNode("list-swap-pick-"+id),form=app.entryNode("list-swap-form-"+id),confirm=app.entryNode("list-swap-confirm-"+id);
 return {trig,pick,form,confirm,submit(id){pick.value=id;pick.onchange();form.onsubmit({preventDefault(){}})}};
}
test("A Short-term swap preserves its filter and plans, supports Undo without leaving the list",()=>{
 const app=load(rows);app.tab("Short-term · 3");app.shortFilter("deadline");
 const swap=open(app);
 assert.equal(swap.pick.value,"");assert.equal(swap.confirm.disabled,true);assert.deepEqual(app.writes,[]);
 swap.submit("b");
 assert.equal(app.heading(),"Short-term");assert.equal(app.shortFilterValue(),"deadline");
 assert.equal(app.stored().find(e=>e.id==="s").extraPlanFor,today);
 assert.equal(app.stored().find(e=>e.id==="s").extraPlanRank,1);
 assert.equal(app.stored().find(e=>e.id==="b").plannedFor,tm);
 assert.equal(app.stored().find(e=>e.id==="b").due,today);
 assert.equal(app.stored().find(e=>e.id==="s").due,yesterday);
 assert.equal(app.entryNode("today-swap-undo").focused,true);
 app.click("Undo swap");
 assert.deepEqual(app.stored(),rows);
 assert.equal(app.entryNode("list-swap-s").focused,true);
 assert.equal(app.writes.length,2);
});
test("Inbox swap stays in Inbox and picks the same slot on Today with shared Undo",()=>{
 const task=row("in",{text:"Same-day pickup"}),data=[a,b,c,task],app=load(data);
 app.tab("Inbox · 2");open(app,"in").submit("b");assert.equal(app.heading(),"Inbox");
 app.tab("Today");assert.deepEqual(app.order(),["a","Same-day pickup","c"]);
 app.click("Undo swap");assert.deepEqual(app.stored(),data);
});
test("Cancel and a missing selection leave the full plan unchanged",()=>{
 const app=load(rows);app.tab("Short-term · 3");const swap=open(app);
 swap.submit("not a priority");assert.deepEqual(app.writes,[]);
 app.entryNode("list-swap-cancel-s").onclick();assert.equal(swap.trig.focused,true);
 assert.equal(app.entryNode("list-swap-form-s"),undefined);
 assert.deepEqual(app.stored(),rows);
});
test("Storage failure cannot change a plan from Short-term",()=>{
 const app=load(rows,{failPrimary:true});app.tab("Short-term · 3");open(app).submit("b");
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
 assert.match(app.status(),/unchanged/);
 assert.equal(app.entryNode("today-swap-undo"),undefined);
});
test("A stale Short-term swap does nothing after midnight or after navigating away",()=>{
 const now=[2026,11,9,23,59],app=load(rows,{now});app.tab("Short-term · 3");
 const stale=open(app);now[2]=10;now[3]=0;now[4]=0;
 stale.submit("b");assert.deepEqual(app.stored(),rows);assert.match(app.status(),/new day/i);
 const other=load(rows);other.tab("Short-term · 3");const fresh=open(other);other.tab("Today");fresh.submit("b");assert.deepEqual(other.writes,[]);
});
test("A task changed in another tab cannot be swapped from a stale plan",()=>{
 const saved=new Map([[key,JSON.stringify(rows)]]),app=load([],{sharedStore:saved});
 app.tab("Short-term · 3");const swap=open(app);
 const latest=rows.map(e=>e.id==="s"?{...e,done:true}:e);saved.set(key,JSON.stringify(latest));
 swap.submit("b");assert.deepEqual(app.stored(),latest);assert.equal(app.refreshVisible(),true);
});

test("Undo remains reachable after changing the Short-term filter and does not hide important dates",()=>{
 const date=row("date",{bucket:"short",kind:"date",due:today,text:"Synthetic appointment"});
 const data=[...rows,date],app=load(data);
 app.tab("Short-term · 4");open(app).submit("b");app.shortFilter("event");
 assert.ok(app.entryNode("entry-date"));
 assert.equal(app.nodes("button").filter(x=>x==="Undo swap").length,1);
 app.click("Undo swap");assert.deepEqual(app.stored(),data);
 assert.equal(app.shortFilterValue(),"event");assert.equal(app.entryNode("short-filter").focused,true);
});
