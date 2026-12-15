const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,active,today,yesterday}=require("./harness.cjs");
const key="quick-capture-v1", pref=key+"-support-";
const task=extra=>row("a",{text:"Write report",plannedFor:today,...extra});
const store=rows=>new Map([[key,JSON.stringify(rows)]]);
const tree=node=>[node,...node.childNodes.flatMap(tree)];
const contents=node=>tree(node).map(n=>n.textContent).filter(Boolean).join(" ");
const button=(root,label)=>{
  const choice=tree(root).find(n=>n.tag==="button" && (n.textContent===label || n.childNodes[0]?.textContent===label));
  assert.ok(choice,"Missing "+label+" in "+contents(root).slice(0,300));
  assert.ok(!choice.disabled,label+" is disabled");
  return choice.onclick();
};
const fields=(root,label)=>tree(root).filter(n=>n.className==="qc-field" && n.childNodes[0].textContent===label).map(n=>n.childNodes[1]);
const checks=(root,label)=>tree(root).filter(n=>n.className==="qc-check" && n.childNodes[1].textContent===label).map(n=>n.childNodes[0]);
function run(rows=[task()],opts={}) {
  const app=load(rows,opts);
  const get=name=>app.receiptControl("qc-"+name);
  const body=get("body"),home=get("home");
  function set(label,value,index=0){
    const f=fields(body,label)[index];
    assert.ok(f,"Missing field "+label);
    f.value=String(value); f.oninput?.(); f.onchange?.();
  }
  function check(label,index=0){
    const f=checks(body,label)[index];
    assert.ok(f && !f.disabled,"Unavailable checkbox "+label);
    f.checked=true;f.onchange?.();
  }
  return {app,get,body,home,set,check,
    press:label=>button(body,label),click:id=>get(id).onclick(),
    start:()=>app.entryNode("focus-today-a").onclick(),
    tools:(id="a",place="priority")=>app.entryNode("qc-tools-"+place+"-"+id).onclick(),
    plan:label=>{get("plan").onclick();return button(body,label)},
    note:()=>get("message").textContent,
    item:(id="a")=>app.stored().find(e=>e.id===id)};
}

const P=require("../planning.js");
const {priorityOptions}=require("../extensions.js");
const next="2026-12-10";
const plan=(ui,name)=>ui.plan(name);
const focus=ui=>contents(ui.app.entryNode("focus-task-panel"));
const switchTo=(ui,id,line)=>{
  ui.app.click("Take a detour");ui.set("Return to this step",line);ui.set("Switch to",id);ui.press("Save & switch");
};
async function file(ui,name,data,size=200) {
  const input=fields(ui.body,name)[0];
  input.files=[{size,text:async()=>JSON.stringify(data)}];
  return input.onchange();
}
test("QC-19 all ordered combinations include transitions only between picks",()=>{
  const rows=[10,15,20].map((n,i)=>row("abc"[i],{plannedFor:today,estimateMinutes:n}));
  const ui=run(rows);
  ui.plan("What fits?");ui.set("Free minutes",40);ui.set("Wrap-up minutes",0);ui.press("Can all three fit?");
  assert.match(contents(ui.body),/51 min · 11 min over/);
  assert.match(contents(ui.body),/b → c · 38 min · 2 min left/);
  ui.set("Minutes between tasks",1);
  assert.match(contents(ui.body),/47 min · 7 min over/);
  assert.deepEqual(ui.app.stored(),rows);
});
test("QC-19 a later step can miss closing even when each would fit alone",()=>{
  const a=task({estimateMinutes:10}),b=row("b",{estimateMinutes:10,due:today,windowEnd:{day:today,due:today,cost:10,time:"12:20"}});
  const rows=[a,b,row("c")],now=P.local(today,"12:00");
  const result=priorityOptions(P,rows,rows,45,2,now);
  assert.equal(result.full.conflict,b);
  assert.equal(result.matches.length,2);
  assert.equal(result.unusable[0].reason,"Needs an estimate");
  a.needs="gone";b.waiting={on:"shop",day:today};
  assert.equal(priorityOptions(P,rows,rows,45,0,now).unusable.length,3);
});
test("QC-20 two detours survive reload and return in reverse without taking priority slots",()=>{
  const rows=[task(),...active(2),row("b"),row("c")],saved=store(rows);
  let ui=run([],{sharedStore:saved});ui.start();
  switchTo(ui,"b","paragraph four");switchTo(ui,"c","call back");
  ui=run([],{sharedStore:saved});button(ui.home,"Return from a detour");ui.press("Resume previous");
  assert.match(focus(ui),/call back/);
  ui.app.click("Return from a detour");ui.press("Resume previous");
  assert.match(focus(ui),/paragraph four/);assert.equal(saved.has(pref+"trail"),false);
  assert.deepEqual(ui.app.stored(),rows);
});
test("QC-20 completing an interruption preserves the original timer and skips invalid tasks",()=>{
  const saved=store([task(),row("b"),row("c")]);
  const ui=run([],{sharedStore:saved});ui.start();ui.app.click("Focus timer");ui.press("Start timer");
  switchTo(ui,"b","resume");ui.app.click("Focus timer");ui.press("Start timer");
  assert.match(ui.note(),/Confirm/);ui.click("close");
  assert.equal(JSON.parse(saved.get(pref+"timer")).id,"a");
  ui.app.click("Mark done");
  assert.equal(ui.item("b").done,true);
  saved.set(key,JSON.stringify([task({created:55}),row("c")]));
  const reloaded=run([],{sharedStore:saved});button(reloaded.home,"Return from a detour");
  assert.match(contents(reloaded.body),/No earlier open tasks/);
});
function newRoutine(ui) {
  ui.plan("Routines");ui.press("New routine");ui.set("Routine name","Door");ui.set("Steps","Keys\nWallet");
  ui.press("Save routine");ui.press("Door");
}
test("QC-21 runs survive edits and reload, with skips, back and an empty fresh run",()=>{
  const saved=store([]);
  let ui=run([],{sharedStore:saved});newRoutine(ui);ui.press("Start routine");ui.press("Step done");
  ui.press("Edit routine");ui.set("Steps","Coffee\nCoat");ui.press("Save routine");
  ui=run([],{sharedStore:saved});ui.plan("Routines");ui.press("Door");
  assert.match(contents(ui.body),/Wallet/);
  ui.press("Skip step");ui.press("Back one step");ui.press("Step done");ui.press("Finish routine");
  ui.press("Door");ui.press("Start routine");
  assert.match(contents(ui.body),/Coffee/);
  assert.deepEqual(ui.app.stored(),[]);
});
test("QC-21 routine files exclude private progress and are reviewed before saving",async()=>{
  const ui=run();newRoutine(ui);ui.press("Start routine");ui.press("Step done");ui.press("Export routine");
  const data=JSON.parse(await ui.app.downloads[0].text());
  assert.deepEqual(data,{type:"quick-capture-routine",version:1,name:"Door",steps:["Keys","Wallet"]});
  const saved=store([]), target=run([],{sharedStore:saved});target.plan("Routines");
  await file(target,"Import a routine",{...data,version:5});assert.match(target.note(),/format/);
  await file(target,"Import a routine",data);assert.equal(saved.has(pref+"routines"),false);
  target.press("Save routine");assert.equal(JSON.parse(saved.get(pref+"routines")).length,1);
});
test("QC-21 another tab cannot silently overwrite a newer run",()=>{
  const s=store([]), a=run([],{sharedStore:s});newRoutine(a);const b=run([],{sharedStore:s});
  b.plan("Routines");b.press("Door");a.press("Start routine");b.press("Start routine");
  assert.match(b.note(),/another window/);
});

const {latestStarts}=require("../extensions.js");
const more=(ui,tool)=>{ui.tools();ui.press("Work on this task");ui.press(tool);};
const event=()=>row("shift",{bucket:"short",kind:"date",due:today,departure:{at:"13:00",travel:10,buffer:5,prep:5}});
test("QC-22 moving an event previews lost tasks and only changes the selected departure",()=>{
  const rows=[task({estimateMinutes:30,due:next}),event()];
  const ui=run(rows);
  ui.tools("shift","date");ui.press("What if my shift moves?");ui.set("New travel minutes",30);
  assert.match(contents(ui.body),/Loses a slot · Write report/);
  ui.press("Cancel");assert.deepEqual(ui.app.stored(),rows);
  ui.tools("shift","date");ui.press("What if my shift moves?");ui.set("New arrival","12:40");ui.press("Apply to this event");
  assert.deepEqual(ui.item(),rows[0]);assert.deepEqual(ui.item("shift").departure,{...event().departure,at:"12:40"});
});
test("QC-22 conflicting saves do not overwrite another event change",()=>{
  const saved=store([event()]),ui=run([],{sharedStore:saved});
  ui.tools("shift","date");ui.press("What if my shift moves?");ui.set("New arrival","14:00");
  saved.set(key,JSON.stringify([{...event(),text:"Changed"}]));ui.press("Apply to this event");
  assert.equal(ui.item("shift").text,"Changed");assert.match(ui.note(),/latest/);
});
const chain=()=>[task({goalId:"goal",needs:"b",estimateMinutes:45}),row("b",{goalId:"goal",estimateMinutes:60}),row("goal",{bucket:"long"})];
test("QC-23 latest starts use continuous intervals and earlier closing windows",()=>{
  const rows=chain(),t=time=>P.local(today,time);
  const times=[[t("12:00"),t("14:00")],[t("14:30"),t("16:00")]];
  rows[0].due=today;rows[0].windowEnd={day:today,due:today,time:"15:30",cost:45};
  const r=latestStarts(P,rows,rows[0],t("16:00"),times,t("12:00"));
  assert.equal(+r.rows[0].start,+t("13:00"));assert.equal(+r.rows[1].start,+t("14:45"));assert.equal(r.free,105);
  const ui=run(rows);more(ui,"Work backward");ui.press("Find latest starts");
  assert.match(contents(ui.body),/min unused/);assert.deepEqual(ui.app.stored(),rows);
});
test("QC-23 impossible, unknown and cyclic schedules have specific explanations",()=>{
  const rows=chain(),t=time=>P.local(today,time);
  const runPlan=windows=>latestStarts(P,rows,rows[0],t("16:00"),windows||[[t("13:00"),t("14:00")]],t("12:00"));
  assert.equal(runPlan().item.id,"b");
  assert.match(runPlan([[t("13:00"),t("14:00")],[t("13:15"),t("14:15")]]).error,/overlap/);
  delete rows[1].estimateMinutes;assert.match(runPlan().error,/estimate/);
  rows[1].needs="a";assert.match(runPlan().error,/circular/);
});
test("QC-24 only explicitly interruptible work fits, with a separate calendar handoff",()=>{
  const rows=[task(),row("Yes",{estimateMinutes:10,interruptible:true}),row("Nope",{estimateMinutes:5}),row("Long",{estimateMinutes:14,interruptible:true})];
  const ui=run(rows);more(ui,"While I wait");ui.set("What should you check?","Laundry");ui.press("Set return time");
  assert.match(contents(ui.body),/Yes/);assert.doesNotMatch(contents(ui.body),/Nope|Long/);
  ui.press("Make a return reminder");assert.equal(fields(ui.body,"Time")[0].value,"12:15");
  assert.deepEqual(ui.app.stored(),rows);
});
test("QC-24 returning late prioritizes the original, no implicit completion or timer change",()=>{
  const now=[2026,11,9,12],rows=[task(),row("Other",{estimateMinutes:1,interruptible:true})],saved=store(rows);
  const ui=run([],{now,sharedStore:saved});
  ui.start();ui.app.click("Focus timer");ui.press("Start timer");const timer=saved.get(pref+"timer");
  ui.app.click("Task tools");ui.press("Work on this task");ui.press("While I wait");ui.press("Set return time");
  now[4]=20;ui.app.resume("focus");
  assert.doesNotMatch(contents(ui.body),/Other/);assert.match(contents(ui.body),/Return to the original/);
  assert.equal(saved.get(pref+"timer"),timer);
  const again=run([],{now,sharedStore:saved});assert.match(contents(again.home),/Time to check/);
  assert.deepEqual(again.app.stored(),rows);
});
