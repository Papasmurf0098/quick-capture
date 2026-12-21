const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today,yesterday}=require("./harness.cjs");
const next="2026-12-10";
const goal=row("g",{bucket:"long",nextStep:"Measure frame",nextStepTaskId:"s"});
const step=row("s",{bucket:"short",text:"Measure frame",firstStep:"Find the tape",startCue:"After lunch",estimateMinutes:10,plannedFor:next,goalId:"g",due:next});
const id="focus-goal-step-g";
const body=app=>app.entryNode("focus-task-panel");
const strings=node=>[node.textContent,...node.childNodes.flatMap(strings)].filter(Boolean).join(" ");
test("Today opens an actual goal step directly without using a priority slot",()=>{
 const rows=[goal,step,...["a","b","c"].map(id=>row(id,{plannedFor:today}))],app=load(rows);
 app.entryNode(id).onclick();
 assert.match(strings(body(app)),/Measure frame.*After lunch.*Find the tape.*10 min.*not a Today priority.*Goal: g/i);
 assert.equal(app.entryNode("focus-task-heading").focused,true);
 assert.deepEqual(app.stored(),rows);
 app.click("Back to Today");
 assert.equal(app.entryNode(id).focused,true);
 assert.deepEqual(app.stored(),rows);
});
test("Explicit completion closes a goal step, not the goal, and Undo restores both days' plans",()=>{
 const app=load([goal,step]);
 app.entryNode(id).onclick();app.click("Mark done");
 assert.equal(app.stored().find(e=>e.id==="s").done,true);
 assert.equal(app.stored().find(e=>e.id==="g").done,false);
 assert.equal(app.entryNode(id),undefined);
 app.undo();assert.deepEqual(app.stored(),[goal,step]);
 assert.ok(app.entryNode(id));
});
test("Goal focus is absent for standalone text, completed or missing tasks and hidden goals",()=>{
 for(const rows of [[{...goal,nextStepTaskId:undefined}],[goal],[goal,{...step,done:true}],[{...goal,hideGoalPreview:true},step]]){
  const app=load(rows);assert.equal(app.entryNode(id),undefined);
 }
});
test("Goal step Focus remains visible in Compact Today and opens the already picked step without duplicating it",()=>{
 const rows=[goal,{...step,plannedFor:today,plannedAlsoFor:next}],app=load(rows);
 app.click("Compact Today");
 const selected=app.entryNode(id);
 assert.equal(selected.parentNode.className,"actions today-essential-actions");
 selected.onclick();assert.ok(body(app));
 body(app).onkeydown({key:"Escape",preventDefault(){}});
 assert.equal(app.entryNode(id).focused,true);
 assert.deepEqual(app.stored(),rows);
});
test("Stale controls cannot start work after leaving Today",()=>{
 const app=load([goal,step]);
 const launch=app.entryNode(id);
 app.tab("Long-term · 1");
 launch.onclick();
 assert.equal(app.heading(),"Long-term");
 assert.equal(body(app),undefined);
 assert.deepEqual(app.stored(),[goal,step]);
});

test("Reload closes goal Focus when another tab chooses a different next step",()=>{
 const key="quick-capture-v1",picked={...step,plannedFor:today},other=row("other",{bucket:"short",goalId:"g",text:"Check hinge"});
 const saved=new Map([[key,JSON.stringify([goal,picked,other])]]);
 const app=load([],{sharedStore:saved});
 app.entryNode(id).onclick();
 const latest=[{...goal,nextStepTaskId:"other",nextStep:"Check hinge"},picked,other];
 saved.set(key,JSON.stringify(latest));
 app.refresh();
 assert.equal(body(app),undefined);
 assert.match(app.entryNode(id).getAttribute("aria-label"),/Check hinge/);
 assert.deepEqual(app.stored(),latest);
});

test("Goal Focus remembers the task only when the existing privacy preference is enabled",()=>{
 const key="quick-capture-v1";
 for(const remember of [true,false]){
  const saved=new Map([[key,JSON.stringify([goal,step])],[key+"-support-remember",JSON.stringify(remember)]]);
  const app=load([],{sharedStore:saved});
  app.entryNode(id).onclick();
  assert.equal(saved.get(key+"-support-last"),remember?JSON.stringify({id:step.id,created:step.created}):undefined);
 }
});

function finishAndOpen(app){
 app.entryNode(id).onclick();app.click("Mark done");app.entryNode("focus-goal-next-toggle").onclick();
}
const reuse=app=>app.entryNode("focus-goal-next-existing");
const submit=app=>app.entryNode("focus-goal-next-form").onsubmit({preventDefault(){}});
const nextTask=row("other",{bucket:"short",goalId:"g",text:"Check hinge",due:next,extraPlanFor:next,extraPlanRank:0,estimateMinutes:8});
test("after finishing a goal step, reuse an open linked task without making a duplicate or changing plans",()=>{
 const rows=[goal,step,nextTask,...["a","b","c"].map(id=>row(id,{plannedFor:today}))];
 const app=load(rows);finishAndOpen(app);
 assert.equal(reuse(app).value,"");assert.deepEqual(app.stored()[0],goal);
 reuse(app).value=nextTask.id;reuse(app).onchange();assert.equal(app.entryNode("focus-goal-next-value").disabled,true);
 submit(app);
 assert.equal(app.stored().length,rows.length);
 assert.deepEqual(app.stored()[0],{...goal,nextStep:"Check hinge",nextStepTaskId:"other"});
 assert.deepEqual(app.stored().slice(2),rows.slice(2));
 assert.equal(app.entryNode(id)?.getAttribute("aria-label"),"Focus on next step for g: Check hinge");
 assert.equal(app.undoVisible(),true);
 app.undo();assert.deepEqual(app.stored()[1],step);assert.equal(app.stored()[0].nextStepTaskId,"other");
});

test("existing next-step choices are limited to open linked tasks and show date context",()=>{
 const waiting=row("wait",{bucket:"inbox",goalId:"g",waiting:{on:"Delivery",day:next}});
 const rows=[goal,step,nextTask,waiting,row("off",{bucket:"short"}),row("done",{done:true,bucket:"short",goalId:"g"}),
   row("idea",{bucket:"ideas",goalId:"g"}),row("date",{bucket:"short",kind:"date",goalId:"g",due:next})];
 const app=load(rows);finishAndOpen(app);
 assert.deepEqual(reuse(app).childNodes.map(o=>o.value),["","other","wait"]);
 assert.match(reuse(app).childNodes[1].textContent,/Check hinge.*Due.*Dec 10/i);
 assert.match(reuse(app).childNodes[2].textContent,/waiting/i);
 assert.deepEqual(app.stored()[0],goal);
});

test("switching back from an existing task preserves the unsaved custom text",()=>{
 const app=load([goal,step,nextTask]);finishAndOpen(app);
 const input=app.entryNode("focus-goal-next-value");input.value="Write a new test action";
 reuse(app).value=nextTask.id;reuse(app).onchange();
 reuse(app).value="";reuse(app).onchange();
 assert.equal(input.disabled,false);assert.equal(input.value,"Write a new test action");
 submit(app);assert.equal(app.stored()[0].nextStep,"Write a new test action");
 assert.equal(app.stored()[0].nextStepTaskId,undefined);
});

test("the handoff rejects unavailable or fabricated task IDs, rather than saving typed text instead",()=>{
 const app=load([goal,step,nextTask]);finishAndOpen(app);
 app.entryNode("focus-goal-next-value").value="This should not save either";
 reuse(app).value="nonexistent";
 submit(app);
 assert.match(app.entryNode("focus-goal-next-notice").textContent,/no longer available/i);
 assert.deepEqual(app.stored()[0],goal);
});

test("a stale linked choice cannot overwrite another tab's changes or schedule anything",()=>{
 const key="quick-capture-v1",store=new Map([[key,JSON.stringify([goal,step,nextTask])]]);
 const app=load([],{sharedStore:store});finishAndOpen(app);
 reuse(app).value=nextTask.id;reuse(app).onchange();
 const latest=app.stored().map(e=>e.id===nextTask.id?{...e,done:true}:e);
 store.set(key,JSON.stringify(latest));submit(app);
 assert.deepEqual(app.stored(),latest);
 assert.equal(reuse(app).value,nextTask.id);
 assert.match(app.entryNode("focus-goal-next-notice").textContent,/load latest/i);
});

test("submitting a detached goal handoff does not commit a next-step change",()=>{
 const app=load([goal,step,nextTask]);finishAndOpen(app);
 reuse(app).value=nextTask.id;reuse(app).onchange();
 const form=app.entryNode("focus-goal-next-form");
 app.tab("Short-term · 1");
 form.onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored()[0],goal);
});

test("an existing next-step selection cannot be saved after midnight",()=>{
 const now=[2026,11,9,23,59],app=load([goal,step,nextTask],{now});
 finishAndOpen(app);reuse(app).value=nextTask.id;reuse(app).onchange();
 const form=app.entryNode("focus-goal-next-form");
 now.splice(0,5,2026,11,10,0,1);form.onsubmit({preventDefault(){}});
 assert.equal(app.entryNode("focus-goal-next-toggle"),undefined);
 assert.deepEqual(app.stored()[0],goal);
});

test("a canceled handoff cannot submit an old choice after opening a fresh form",()=>{
 const app=load([goal,step,nextTask]);finishAndOpen(app);
 reuse(app).value=nextTask.id;reuse(app).onchange();
 const old=app.entryNode("focus-goal-next-form");
 app.entryNode("focus-goal-next-cancel").onclick();
 app.entryNode("focus-goal-next-toggle").onclick();
 old.onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored()[0],goal);
 assert.equal(reuse(app).value,"");
});

const handoffDraft=(app,value)=>{
 const field=app.entryNode("focus-goal-next-value");field.value=value;field.oninput?.();return field;
};
test("Today next-step wording survives a detour and can be opened in Long-term without a write",()=>{
 const app=load([goal,step,nextTask]);finishAndOpen(app);
 const afterCompletion=app.stored(),draft="Check the ledger";
 handoffDraft(app,draft);
 app.tab("Short-term · 1");app.tab("Today");
 app.entryNode("focus-goal-next-toggle").onclick();
 assert.equal(app.entryNode("focus-goal-next-value").value,draft);
 app.tab("Long-term · 1");
 assert.equal(app.goalStepField("g").value,draft);
 assert.deepEqual(app.stored(),afterCompletion);
});
test("Cancel restores the draft present when the Today form opened",()=>{
 const app=load([goal,step,nextTask]);finishAndOpen(app);
 handoffDraft(app,"Bring the ruler");app.tab("Long-term · 1");app.tab("Today");
 app.entryNode("focus-goal-next-toggle").onclick();
 handoffDraft(app,"Discard this edit");
 app.entryNode("focus-goal-next-cancel").onclick();
 app.tab("Long-term · 1");assert.equal(app.goalStepField("g").value,"Bring the ruler");
});
test("Refreshing changed goal wording preserves the Today draft as a read-only copy",()=>{
 const key="quick-capture-v1",store=new Map([[key,JSON.stringify([goal,step,nextTask])]]);
 const app=load([],{sharedStore:store});finishAndOpen(app);
 const draft="Unfinished wording";handoffDraft(app,draft);
 const latest=app.stored().map(e=>e.id==="g"?{...e,nextStep:"Check hinge",nextStepTaskId:"other"}:e);
 store.set(key,JSON.stringify(latest));app.refresh();app.tab("Long-term · 1");
 assert.equal(app.goalStepField("g").value,"Check hinge");
 assert.equal(app.goalStepField("g").disabled,true);
 const copy=app.entryNode("next-recovery-g");assert.equal(copy.readOnly,true);assert.equal(copy.value,draft);
 assert.deepEqual(app.stored(),latest);
});
test("Saving Today next-step wording does not leave a stale draft",()=>{
 const app=load([goal,step]);finishAndOpen(app);
 handoffDraft(app,"Ask for a second measurement");submit(app);app.tab("Long-term · 1");
 assert.equal(app.goalStepField("g").value,"Ask for a second measurement");
 assert.equal(app.goalStepField("g").disabled,false);
 assert.equal(app.entryNode("next-recovery-g"),undefined);
});

test("Collapsing the Today form retains text but never stages an unconfirmed linked-task choice",()=>{
 const app=load([goal,step,nextTask]);finishAndOpen(app);
 const before=app.stored();handoffDraft(app,"Check both sides");
 reuse(app).value=nextTask.id;reuse(app).onchange();
 app.entryNode("focus-goal-next-toggle").onclick();
 app.entryNode("focus-goal-next-toggle").onclick();
 assert.equal(reuse(app).value,"");
 assert.equal(app.entryNode("focus-goal-next-value").value,"Check both sides");
 assert.deepEqual(app.stored(),before);
});

const {nextStepTaskId: originalLink,...textGoal}=goal;
const saveFocus="save-focus-goal-step-g";
test("Save step and focus starts a text-only goal step without consuming a priority",()=>{
 const picks=["a","b","c"].map(id=>row(id,{plannedFor:today,extraPlanFor:next}));
 const app=load([textGoal,...picks]);const action=app.entryNode(saveFocus);
 assert.ok(action);action.onclick();
 assert.match(strings(body(app)),/Measure frame.*not a Today priority.*Goal: g/i);
 const saved=app.stored(),created=saved.find(e=>e.goalId==="g");
 assert.equal(saved.length,5);assert.equal(created.text,"Measure frame");
 assert.equal(created.plannedFor,undefined);assert.equal(created.due,"");
 assert.equal(saved.find(e=>e.id==="g").nextStepTaskId,created.id);
 assert.deepEqual(saved.filter(e=>e.plannedFor===today),picks);
 assert.deepEqual(app.writes,["quick-capture-v1"]);
 app.click("Back to Today");assert.equal(app.entryNode(id).focused,true);
 action.onclick();assert.deepEqual(app.stored(),saved);
 app.entryNode(id).onclick();app.click("Mark done");
 assert.equal(app.stored().find(e=>e.id===created.id).done,true);
 assert.equal(app.stored().find(e=>e.id==="g").done,false);
 app.undo();assert.deepEqual(app.stored(),saved);
});

test("A failed goal-step save never opens Focus or changes the plan",()=>{
 const app=load([textGoal],{failPrimary:true});
 app.entryNode(saveFocus).onclick();
 assert.equal(body(app),undefined);
 assert.deepEqual(app.stored(),[textGoal]);
 assert.match(app.status(),/couldn’t save.*next step/i);
 assert.ok(app.entryNode(saveFocus));
});

test("A text-only step cannot shadow a newer link or be started from another day",()=>{
 const key="quick-capture-v1",now=[2026,11,9,23,59],saved=new Map([[key,JSON.stringify([textGoal])]]);
 const app=load([],{sharedStore:saved,now});
 const newer=[goal,step];saved.set(key,JSON.stringify(newer));
 app.entryNode(saveFocus).onclick();assert.deepEqual(app.stored(),newer);
 assert.equal(body(app),undefined);assert.deepEqual(app.writes,[]);
 app.refresh();assert.equal(app.entryNode(saveFocus),undefined);
 const old=load([textGoal],{now}),launcher=old.entryNode(saveFocus);
 now.splice(0,5,2026,11,10,0,0);launcher.onclick();
 assert.deepEqual(old.stored(),[textGoal]);assert.equal(body(old),undefined);
});

test("Save step and focus is not offered for existing, hidden or unreadable steps",()=>{
 for(const rows of [[goal,step],[goal],[{...textGoal,hideGoalPreview:true}],[{...textGoal,nextStep:"  "}],[{...textGoal,done:true}]]) {
  const app=load(rows);assert.equal(app.entryNode(saveFocus),undefined);
 }
});

test("Today goal handoff restores typed wording after reload and Cancel restores the earlier draft",()=>{
 const tabStore=new Map(),app=load([goal,step,nextTask],{tabStore});
 finishAndOpen(app);handoffDraft(app,"Measure from the window");
 const sameTab=load(app.stored(),{tabStore});sameTab.tab("Long-term · 1");
 assert.equal(sameTab.goalStepField("g").value,"Measure from the window");
 assert.deepEqual(sameTab.writes,[]);
 app.tab("Long-term · 1");app.tab("Today");app.entryNode("focus-goal-next-toggle").onclick();
 handoffDraft(app,"Replace temporarily");app.entryNode("focus-goal-next-cancel").onclick();
 const again=load(app.stored(),{tabStore});again.tab("Long-term · 1");
 assert.equal(again.goalStepField("g").value,"Measure from the window");
 assert.deepEqual(again.writes,[]);
});

test("a stale Today goal launcher cannot open or remember the replaced next step",()=>{
 const key="quick-capture-v1",other=row("new",{bucket:"short",text:"Check hinge",goalId:"g"});
 const rows=[goal,step,other],latest=[{...goal,nextStep:"Check hinge",nextStepTaskId:"new"},step,other];
 const store=new Map([[key,JSON.stringify(rows)],[key+"-support-remember","true"]]);
 const app=load(rows,{sharedStore:store});
 store.set(key,JSON.stringify(latest));
 app.entryNode(id).onclick();
 assert.equal(body(app),undefined);
 assert.equal(store.has(key+"-support-last"),false);
 assert.equal(app.refreshVisible(),true);
 assert.equal(app.receiptControl("refresh-entries").focused,true);
 app.refresh();
 assert.equal(body(app),undefined);
 assert.match(app.entryNode(id).getAttribute("aria-label"),/Check hinge/);
 assert.ok(app.entryNode(id).focused);
 assert.deepEqual(app.stored(),latest);
 assert.deepEqual(app.writes,[]);
});

test("a goal with no current linked step after reload focuses that goal, not a different task",()=>{
 const key="quick-capture-v1",rows=[goal,step],store=new Map([[key,JSON.stringify(rows)]]);
 const app=load(rows,{sharedStore:store});
 store.set(key,JSON.stringify([goal,{...step,done:true}]));
 app.entryNode(id).onclick();app.refresh();
 assert.equal(body(app),undefined);
 assert.equal(app.entryNode(id),undefined);
 assert.ok(app.entryNode("today-goal-g").focused);
 assert.deepEqual(app.writes,[]);
});

test("an unreadable storage snapshot refuses goal Focus and leaves recovery available",()=>{
 const key="quick-capture-v1";let block=false;
 const app=load([goal,step],{failRead:k=>block&&k===key});
 block=true;app.entryNode(id).onclick();
 assert.equal(body(app),undefined);
 assert.equal(app.refreshVisible(),true);
 assert.match(app.status(),/couldn’t check the latest entries/i);
 block=false;app.refresh();
 assert.ok(app.entryNode(id).focused);
 assert.deepEqual(app.writes,[]);
});

test("loading a goal that moved below the first three focuses the folded goal list",()=>{
 const key="quick-capture-v1",rows=[goal,step],store=new Map([[key,JSON.stringify(rows)]]);
 const app=load(rows,{sharedStore:store});
 const fillers=["one","two","three","four"].map(id=>row(id,{bucket:"long"}));
 store.set(key,JSON.stringify([...fillers,goal,step]));
 app.entryNode(id).onclick();app.refresh();
 assert.equal(body(app),undefined);
 assert.equal(app.entryNode(id),undefined);
 assert.ok(app.focused("extra-goals-summary"));
 assert.deepEqual(app.writes,[]);
});

test("reload does not focus an ambiguous goal card when an older saved row shares its ID",()=>{
 const key="quick-capture-v1",rows=[goal,step],store=new Map([[key,JSON.stringify(rows)]]);
 const app=load(rows,{sharedStore:store});
 store.set(key,JSON.stringify([{...goal,created:1,text:"Other goal"},goal,step]));
 app.entryNode(id).onclick();app.refresh();
 assert.equal(body(app),undefined);
 assert.ok(app.focused("today-goals-heading"));
 assert.equal(app.entryNode(id).focused,undefined);
 assert.deepEqual(app.writes,[]);
});

const goalPriorityJump="today-goal-priority-g";
test("today’s goal links to the precise chosen priority, including compact mode and same-text tasks",()=>{
 const twin=row("twin",{bucket:"short",text:step.text,plannedFor:today,todayRank:0});
 const picked={...step,plannedFor:today,extraPlanFor:next,todayRank:1};
 const rows=[goal,picked,twin],app=load(rows);
 assert.equal(app.entryNode(goalPriorityJump)?.textContent,"Next step: Today priority 2");
 assert.ok(app.nodes("p").includes("Next step is in tomorrow’s plan. Due tomorrow."));
 assert.ok(app.entryNode(id),"direct Focus remains available");
 app.click("Compact Today");
 app.entryNode(goalPriorityJump).onclick();
 assert.ok(app.entryNode("priority-s").focused);
 assert.equal(app.entryNode("priority-twin").focused,undefined);
 assert.equal(body(app),undefined);
 assert.deepEqual(app.stored(),rows);
 assert.ok(!app.writes.includes("quick-capture-v1"));
});

test("morning goal jump follows the current manual order but does not offer an unchosen step",()=>{
 const twin=row("twin",{bucket:"short",text:step.text,plannedFor:today,todayRank:0});
 const app=load([goal,{...step,plannedFor:today,todayRank:1},twin]);
 assert.equal(app.entryNode(goalPriorityJump)?.textContent,"Next step: Today priority 2");
 app.click("Put first");
 assert.equal(app.entryNode(goalPriorityJump)?.textContent,"Next step: Today priority 1");
 for(const altered of [step,{...step,plannedFor:today,done:true}]){
  const other=load([goal,altered,twin]);
  assert.equal(other.entryNode(goalPriorityJump),undefined);
 }
});

test("a stale goal-priority jump reloads instead of focusing a different priority",()=>{
 const key="quick-capture-v1",linked={...step,plannedFor:today,todayRank:0};
 const twin=row("twin",{bucket:"short",plannedFor:today,text:step.text,todayRank:1});
 const rows=[goal,linked,twin],store=new Map([[key,JSON.stringify(rows)]]);
 const app=load(rows,{sharedStore:store}),jump=app.entryNode(goalPriorityJump);
 assert.ok(jump);
 store.set(key,JSON.stringify([goal,{...linked,todayRank:1},{...twin,todayRank:0}]));
 jump.onclick();
 assert.equal(app.entryNode("priority-s").focused,undefined);
 assert.equal(app.refreshVisible(),true);
 app.refresh();
 assert.ok(app.entryNode(goalPriorityJump).focused);
 assert.equal(app.entryNode(goalPriorityJump).textContent,"Next step: Today priority 2");
 assert.equal(body(app),undefined);
 assert.deepEqual(app.writes,[]);
});

test("a previous date’s goal shortcut never opens a priority from yesterday",()=>{
 const now=[2026,11,9,23,59],app=load([goal,{...step,plannedFor:today}],{now});
 const jump=app.entryNode(goalPriorityJump);assert.ok(jump);
 now[2]=10;now[3]=0;
 jump.onclick();
 assert.equal(body(app),undefined);
 assert.equal(app.entryNode(goalPriorityJump),undefined);
 assert.deepEqual(app.writes,[]);
});
