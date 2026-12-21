const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today}=require("./harness.cjs");
const g=row("g",{bucket:"long",text:"Plant the garden"});
const s=row("s",{bucket:"short",goalId:"g",text:"Find seed trays",due:today});
const i=row("i",{bucket:"inbox",goalId:"g",text:"Ask about compost"});
const id="goal-open-linked-s", back="Back to goal";
const showLinked=app=>{const panel=app.entryNode("related-tasks-summary-g")?.parentNode;if(panel){panel.open=true;panel.ontoggle?.()}};
const fromGoal=app=>{app.tab("Long-term · 1");showLinked(app)};
test("Opening and returning to a linked Short-term task restores its exact launcher",()=>{
 const rows=[g,s,i],app=load(rows);fromGoal(app);
 app.click(s.text);
 assert.equal(app.heading(),"Short-term");
 assert.equal(app.entryNode("entry-s").focused,true);
 app.click(back);
 assert.equal(app.heading(),"Long-term");
 assert.equal(app.entryNode("related-tasks-summary-g").parentNode.open,true);
 assert.equal(app.entryNode(id).focused,true);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test("A linked Inbox task can return through the goal overview with its filter intact",()=>{
 const rows=[g,s,i,row("h",{bucket:"long",nextStep:"Make sketch"})],app=load(rows);
 app.tab("Long-term · 2");app.click("Goal overview");
 const select=app.entryNode("goal-overview-filter");select.value="needs";select.onchange();
 app.entryNode("goal-overview-open-g").onclick();showLinked(app);app.click(i.text);
 assert.equal(app.heading(),"Inbox");app.click(back);
 assert.ok(app.entryNode("goal-open-linked-i").focused);
 app.click("Back to goal overview");
 assert.equal(app.entryNode("goal-overview-filter").value,"needs");
 assert.ok(app.entryNode("goal-overview-open-g").focused);
 assert.deepEqual(app.stored(),rows);
});
test("Completing the last open linked task still returns to its goal and the completed step",()=>{
 const app=load([g,s]);fromGoal(app);app.click(s.text);
 app.click("Mark done");assert.equal(app.stored().find(e=>e.id==="s").done,true);
 app.click(back);
 assert.equal(app.heading(),"Long-term");
 const history=app.entryNode("completed-goal-summary-g");
 assert.equal(history.parentNode.open,true);assert.equal(history.focused,true);
 app.undo();assert.deepEqual(app.stored(),[g,s]);
});
test("Unlinking the task while viewing it restores the goal list, not an unrelated row",()=>{
 const app=load([g,s,i]);fromGoal(app);app.click(s.text);app.linkTask("s","");
 app.click(back);
 const panel=app.entryNode("related-tasks-summary-g");
 assert.equal(panel.parentNode.open,true);assert.equal(panel.focused,true);
 assert.equal(app.entryNode(id),undefined);
});
test("Changing tabs abandons the temporary return link",()=>{
 const app=load([g,s]);fromGoal(app);app.click(s.text);
 assert.ok(app.nodes("button").includes(back));
 app.tab("Today"); app.tab("Short-term · 1");
 assert.ok(!app.nodes("button").includes(back));
});
test("A replaced parent with the same ID is not mistaken for the original goal",()=>{
 const key="quick-capture-v1",saved=new Map([[key,JSON.stringify([g,s])]]);
 const app=load([],{sharedStore:saved});fromGoal(app);app.click(s.text);
 saved.set(key,JSON.stringify([{...g,created:42},s]));app.refresh();
 app.click("Back to Long-term");
 assert.equal(app.heading(),"Long-term");
 assert.equal(app.entryNode("related-tasks-summary-g").parentNode.open!==true,true);
});

test("Opening an older linked task through a large Short-term list keeps unrelated cards bounded",()=>{
 const old={...s,created:1,due:""};
 const rows=[g,...Array.from({length:100},(_,n)=>row("unrelated-"+n,{bucket:"short",created:200-n})),old];
 const app=load(rows);fromGoal(app);app.click(old.text);
 assert.equal(app.cardTitles().length,31);
 assert.equal(app.entryNode("entry-s").focused,true);
 app.click(back);assert.equal(app.entryNode(id).focused,true);
 assert.deepEqual(app.writes,[]);
});

test("Important dates remain visible if the linked task is filtered out",()=>{
 const d=row("date",{bucket:"short",kind:"date",text:"Synthetic appointment",due:today});
 const app=load([g,s,d]);fromGoal(app);app.click(s.text);
 app.shortFilter("event");
 assert.ok(app.entryNode("entry-date"));
 app.click(back);
 assert.equal(app.entryNode(id).focused,true);
});

const archived=row("idea",{bucket:"ideas",done:true,text:"Seed catalogue"});
const refGoal={...g,referenceIdeaIds:[archived.id]};
test("Restoring an archived reference preserves the goal overview and returns focus to the exact link",()=>{
 const other=row("h",{bucket:"long",nextStep:"Make sketch"}),app=load([refGoal,archived,other]);
 app.tab("Long-term · 2");app.click("Goal overview");
 const filter=app.entryNode("goal-overview-filter");filter.value="needs";filter.onchange();
 app.entryNode("goal-overview-open-g").onclick();app.click(archived.text);
 assert.equal(app.heading(),"Done");
 app.click("Restore");
 app.click(back);
 assert.equal(app.heading(),"Long-term");
 assert.ok(app.entryNode("goal-open-reference-g-0").focused);
 app.click("Back to goal overview");
 assert.equal(app.entryNode("goal-overview-filter").value,"needs");
 assert.equal(app.stored().find(e=>e.id===archived.id).done,false);
 assert.deepEqual(app.stored().find(e=>e.id===refGoal.id),refGoal);
});
test("Back skips a replacement goal with the same ID",()=>{
 const key="quick-capture-v1",store=new Map([[key,JSON.stringify([refGoal,archived])]]);
 const app=load([],{sharedStore:store});fromGoal(app);app.click(archived.text);
 store.set(key,JSON.stringify([{...refGoal,created:42},archived]));app.refresh();
 app.click("Back to Long-term");
 assert.equal(app.heading(),"Long-term");
 assert.notEqual(app.entryNode("goal-ideas-g").open,true);
});
test("Back still returns to its goal when someone unlinks the idea in another tab",()=>{
 const key="quick-capture-v1",store=new Map([[key,JSON.stringify([refGoal,archived])]]);
 const app=load([],{sharedStore:store});fromGoal(app);app.click(archived.text);
 store.set(key,JSON.stringify([g,archived]));app.refresh();
 app.click(back);
 assert.equal(app.heading(),"Long-term");assert.ok(app.entryNode("entry-g").focused);
 assert.deepEqual(app.writes,[]);
});
test("Back reopens a completed goal's references in Done without restoring it",()=>{
 const app=load([{...refGoal,done:true},archived]);app.tab("Done · 2");app.click(archived.text);
 app.click(back);
 assert.equal(app.heading(),"Done");
 assert.ok(app.entryNode("goal-ideas-g").open);
 assert.ok(app.entryNode("goal-open-reference-g-0").focused);
 assert.deepEqual(app.writes,[]);
});
