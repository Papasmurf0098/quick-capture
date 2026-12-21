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
  assert.match(focus(ui),/paragraph four/);
  assert.deepEqual(JSON.parse(saved.get(pref+"trail")).stack,[]);
  ui.app.click("Return from a detour");ui.press("Clear return note");
  assert.equal(saved.has(pref+"trail"),false);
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

const {safeLink,unitValue}=require("../extensions.js");
test("QC-25 rejects active content, credentials and insecure or ambiguous URLs",()=>{
  for (const url of ["javascript:alert(1)","data:text/html,hi","file:///x","http://a.test","https://x@y.test","https://u:p@x.test","https://example.test\\@other.test","https://example.test/\n","relative",{},null]) assert.equal(safeLink(url),null);
  assert.equal(safeLink("https://example.test/#part").host,"example.test");
});
test("QC-25 workspace reference and plain location are readable and copyable independently",async()=>{
  let copied;
  const ui=run([task(),row("n",{bucket:"ideas",text:"My reference"})],{clipboard:{writeText:async s=>{copied=s;}}});
  more(ui,"Open my workspace");ui.set("Working link","file:///home");ui.press("Save workspace");
  assert.match(ui.note(),/HTTPS/);
  ui.set("Working link","https://example.test/chapter");ui.set("Where to start","Page 4");ui.set("Reference","n");ui.press("Save workspace");
  ui.start();assert.match(focus(ui),/Page 4.*My reference.*Open example.test/);
  const anchor=tree(ui.app.entryNode("focus-task-panel")).find(n=>n.tag==="a");
  assert.equal(anchor.rel,"noopener noreferrer");
  ui.app.click("Copy location");assert.equal(copied,"Page 4");
  const other=run([task({workspace:{line:"Offline",link:"javascript:alert(1)"}})]);other.start();
  assert.match(focus(other),/Offline/);assert.ok(!tree(other.app.entryNode("focus-task-panel")).some(n=>n.tag==="a"));
  other.app.click("Mark done");assert.equal(other.item().done,true);
});
test("QC-26 increments and undo never complete a task, repeating work starts at zero",()=>{
  const ui=run([task({bucket:"short",due:today,weeklyRepeat:true})]);
  more(ui,"Progress by units");ui.set("Unit, such as page","clip");ui.set("Finished",11);ui.set("Total",10);
  ui.press("Save progress");assert.match(ui.note(),/whole numbers/);ui.set("Total",12);ui.press("Save progress");
  ui.start();assert.match(focus(ui),/Next · clip 12/);
  ui.app.click("+1 clip");assert.equal(ui.item().done,false);assert.match(focus(ui),/All counted/);
  ui.app.click("Undo count");assert.equal(ui.item().units.count,11);
  ui.app.click("+1 clip");ui.app.click("Mark done");assert.equal(ui.item().units.count,12);
  assert.deepEqual(ui.app.stored().find(e=>!e.done).units,{name:"clip",count:0,total:12});
  ui.app.undo();assert.equal(ui.item().units.count,12);
});
test("QC-26 invalid optional counters never suppress Focus",()=>{
  for(const count of [-1,0.5,11,"5",null]) assert.equal(unitValue({name:"p",count,total:10}),null);
  const ui=run([task({units:{name:{},total:-2}})]);ui.start();assert.match(focus(ui),/Mark done/);
});
const checkField="One check-in after this many minutes (optional)";
const nudge=ui=>tree(ui.app.entryNode("focus-task-panel")).find(n=>n.textContent==="Still on this?")?.parentNode;
test("QC-27 optional check appears only in Focus, dismisses once and stays dismissed through reload",()=>{
  const now=[2026,11,9,12,0],saved=store([task({firstStep:"Proof page two"})]);
  let ui=run([],{now,sharedStore:saved});
  ui.start();ui.app.click("Focus timer");ui.set(checkField,15);ui.press("Start timer");assert.match(ui.note(),/wrap-up/);
  ui.set(checkField,4);ui.press("Start timer");assert.equal(nudge(ui).hidden,true);
  now[4]=4;ui.app.resume("visibilitychange",true);assert.equal(nudge(ui).hidden,true);
  ui.app.resume("visibilitychange");assert.equal(nudge(ui).hidden,false);assert.match(contents(nudge(ui)),/Proof page two/);
  ui.app.click("Keep going");assert.equal(nudge(ui).hidden,true);
  ui=run([],{now,sharedStore:saved});ui.start();assert.equal(nudge(ui),undefined);
  assert.equal(JSON.parse(saved.get(pref+"timer")).checkAt,undefined);
});
test("QC-27 no default prompt, none after a long lock or when extending a finished session",()=>{
  const now=[2026,11,9,12,0],ui=run([task()],{now});
  ui.start();ui.app.click("Focus timer");ui.press("Start timer");assert.equal(nudge(ui),undefined);
  ui.app.click("End timer");ui.app.click("Focus timer");ui.set(checkField,3);ui.press("Start timer");
  now[4]=25;ui.app.resume("focus");assert.equal(nudge(ui).hidden,true);
  ui.app.click("5 more minutes");assert.equal(nudge(ui),undefined);
});

const {routineMatrix,routineSVG}=require("../routine-qr.js");
const utilities=(ui,tool)=>{ui.plan("More tools");ui.press(tool);};
test("QC-28 QR matrices match independent version 4-L byte mode fixtures, including capacity",()=>{
  // Values cross-checked with ReportLab QR8bitByte, version 4, level L, mask 0.
  for (const [url,digest] of [
    ["https://papasmurf0098.github.io/quick-capture/#routine-0123456789abcdef","a13771004dd6816c1f24a0a1fe138755f1711ceac4a1d1541c2862b924f90722"],
    ["a".repeat(78),"a905889c3609b702491e3190ef9c776adf2852cd346d0ba709bff4c31d49d71f"],
    ["x","c3322e93ee5729053d68dc0a5e6cfb17c94bfa5f439fbf862d73ff33bab196dd"]]) {
    const data=routineMatrix(url).flat().map(Number).join("");
    assert.equal(require("node:crypto").createHash("sha256").update(data).digest("hex"),digest);
  }
  assert.equal(routineSVG("a".repeat(79)),null);
});
test("QC-28 a local label contains no routine text, known and unknown scans never start steps",async()=>{
  const saved=store([]),ui=run([],{sharedStore:saved});newRoutine(ui);ui.press("Scan a place");
  const address=fields(ui.body,"Routine address")[0].value;
  assert.match(address,/^https:\/\/papasmurf0098.github.io\/quick-capture\/#routine-[a-f0-9]{16}$/);
  ui.press("Save printable QR");
  assert.doesNotMatch(await ui.app.downloads[0].text(),/Door|Keys|Wallet|script|href/);
  const original=saved.get(pref+"routines"),hash=new URL(address).hash;
  const known=run([],{sharedStore:saved,hash});
  assert.match(contents(known.body),/Keys/);assert.equal(saved.get(pref+"routines"),original);
  const unknown=run([],{hash});assert.doesNotMatch(contents(unknown.body),/Door|Keys|Wallet/);
  assert.match(unknown.note(),/recognize/);
});
test("QC-29 nicknames group only confirmed topics and discussing a promise leaves it open",()=>{
  const rows=[task(),row("b",{text:"Confirm pickup",talk:{name:"alex",role:"Ask"}}),row("c",{text:"Text Alex"})];
  const ui=run(rows);more(ui,"Next time we talk");ui.set("Name or nickname"," Alex ");ui.set("Topic","I promised");
  assert.match(contents(ui.body),/1 other topic/);ui.press("Save topic");
  assert.match(contents(ui.body),/Ask.*Confirm pickup.*I promised.*Write report/);assert.doesNotMatch(contents(ui.body),/Text Alex/);
  button(tree(ui.body).filter(n=>n.tag==="button" && n.textContent==="Mark discussed").at(-1),"Mark discussed");
  assert.equal(ui.item().talk.discussed,true);assert.equal(ui.item().done,false);
  ui.press("Discuss again");assert.equal(ui.item().talk.discussed,false);
});
test("QC-30 similarly named objects stay distinct, undo restores a location and Search recognizes aliases",async()=>{
  const ui=run([]);utilities(ui,"Where I left it");
  for (const [name,place] of [["Keys","Door"],["Spare keys","Drawer"]]) {
    ui.press("Record an object");ui.set("Object",name);ui.set("Last location",place);
    if (name==="Keys") ui.set("Other names (optional)","Keyring");
    ui.press("Save location");
  }
  ui.press("Keys");ui.set("Last location","Bag");ui.press("Save location");
  assert.match(contents(ui.body),/Bag/);assert.match(contents(ui.body),/Drawer/);
  ui.press("Keys");ui.press("Undo location");assert.match(contents(ui.body),/Door/);
  ui.click("close");ui.app.tab("Search");ui.app.search("keyring");
  assert.ok(ui.app.nodes("small").some(s=>s.includes("Door")));
  ui.app.exportEntries();assert.equal(await ui.app.downloads[0].text(),"[]");
  ui.app.tab("Today");utilities(ui,"Where I left it");ui.press("Keys");ui.press("Clear record");ui.press("Confirm removal");
  assert.doesNotMatch(contents(ui.body),/Door/);assert.match(contents(ui.body),/Drawer/);
});

test("QC-31 shortlisting, comparison and confirmation are separate from the three-slot swap",()=>{
  const rows=[...active(3),row("new"),row("other"),row("held",{needs:"gone"})],ui=run(rows);
  utilities(ui,"Choose between two");assert.match(contents(ui.body),/missing or unlinked/);
  ui.check("new");ui.check("other");ui.press("Compare choices");ui.press("new");
  ui.press("Confirm swap");assert.match(ui.note(),/Choose what/);assert.deepEqual(ui.app.stored(),rows);
  ui.set("Remove from Today","priority1");ui.press("Confirm swap");assert.equal(ui.item("new").plannedFor,today);
  assert.equal(ui.item("priority1").plannedFor,"");assert.equal(ui.app.stored().filter(x=>x.plannedFor===today).length,3);
});
test("QC-31 at most three comparisons, overdue visibility, stop and skip leave rank alone",()=>{
  const rows=["a","b","c","d"].map(id=>row(id)).concat(row("urgent",{due:yesterday})),ui=run(rows);
  utilities(ui,"Choose between two");for (const id of "abcd") ui.check(id);
  ui.press("Compare choices");ui.press("a");ui.press("c");assert.match(contents(ui.body),/Overdue · urgent.*Comparison 3/);
  ui.press("Skip both");assert.match(contents(ui.body),/No choice made/);
  ui.press("Stop comparing");assert.deepEqual(ui.app.stored(),rows);
});
test("QC-32 aliases explain matches, linking preserves separate dates and originals through Undo",()=>{
  const rows=[row("aa",{text:"Call garage",due:today}),row("bb",{text:"Call shop",due:next})];
  const saved=store(rows);let ui=run([],{sharedStore:saved});utilities(ui,"I already wrote this");
  assert.match(contents(ui.body),/No suggestions/);ui.set("Words that mean the same (optional)","garage, shop");
  ui.press("Call garage / Call shop");assert.match(contents(ui.body),/Using your aliases/);
  assert.match(contents(ui.body),/Call garage.*Due.*Call shop.*Due/);
  ui.set("Group heading","Car");ui.press("Link under heading");assert.deepEqual(ui.app.stored(),rows);
  ui=run([],{sharedStore:saved});utilities(ui,"I already wrote this");ui.press("Car");ui.press("Undo decision");
  assert.doesNotMatch(contents(ui.body),/Linked pairs/);assert.deepEqual(ui.app.stored(),rows);
  ui.press("Compare manually");ui.press("Keep both separate");assert.match(contents(ui.body),/Kept separate/);
});
function postpone(ui,date) {
  ui.app.tab("Inbox · 1");ui.app.entryNode("review-later-open-a").onclick();
  ui.app.entryNode("review-later-day-a").value=date;
  ui.app.entryNode("review-later-form-a").onsubmit({preventDefault(){}});
}
test("QC-33 only successful explicit deferrals count, once per item, across reloads and days",()=>{
  const saved=store([row("a")]);
  const on=day=>run([],{sharedStore:saved,now:[2026,11,day,12]});
  let ui=on(9);utilities(ui,"What keeps getting in the way?");ui.check("Notice repeated deferrals");
  ui.press("Save preference");ui.click("close");postpone(ui,next);
  assert.equal(JSON.parse(saved.get(pref+"deferrals")).events.length,1);
  ui=on(10);ui.app.resume("focus");ui.app.resume("focus");
  assert.equal(JSON.parse(saved.get(pref+"deferrals")).events.length,1);
  postpone(ui,"2026-12-11");ui=on(11);postpone(ui,"2026-12-12");
  assert.match(contents(ui.body),/Missing information/);ui.press("Dismiss");
  ui=on(12);postpone(ui,"2026-12-13");assert.ok(!ui.get("dialog").open);
  assert.equal(JSON.parse(saved.get(pref+"deferrals")).events.length,3);
  ui.app.tab("Today");utilities(ui,"What keeps getting in the way?");ui.press("Erase deferral history");
  assert.equal(JSON.parse(saved.get(pref+"deferrals")).events.length,0);
  assert.deepEqual(ui.app.stored(),[row("a",{reviewOn:"2026-12-13"})]);
});
test("QC-33 tracking defaults off, expired events and a failed save cannot trigger the prompt",()=>{
  const rows=[row("a")],saved=store(rows);postpone(run([],{sharedStore:saved}),next);
  assert.equal(saved.has(pref+"deferrals"),false);
  saved.set(key,JSON.stringify(rows));saved.set(pref+"deferrals",JSON.stringify({enabled:true,limit:2,events:[{id:"a",created:0,day:"2026-10-15"}]}));
  postpone(run([],{sharedStore:saved,failPrimary:true}),next);assert.equal(JSON.parse(saved.get(pref+"deferrals")).events[0].day,"2026-10-15");
  const ui=run([],{sharedStore:saved});postpone(ui,next);assert.ok(!ui.get("dialog").open);
  assert.equal(JSON.parse(saved.get(pref+"deferrals")).events[0].day,today);
});

function finish(ui) {
  ui.start();ui.app.click("Mark done");ui.app.tab("Done · 1");ui.app.click("Completion details");
}
test("QC-34 one-tap finish records the local instant, a searchable note belongs to that occurrence alone",()=>{
  const ui=run([task({bucket:"short",due:today,weeklyRepeat:true})],{now:[2026,11,9,14,14]});
  finish(ui);assert.equal(ui.item().completedAt,+new Date(2026,11,9,14,14));
  ui.set("Confirmation (optional)","Receipt 4812");ui.press("Save confirmation");
  assert.equal(ui.item().confirmation,"Receipt 4812");
  const nextTask=ui.app.stored().find(e=>!e.done);
  assert.equal(nextTask.confirmation,undefined);assert.equal(nextTask.completedAt,undefined);
  ui.app.tab("Search");ui.app.search("4812");assert.ok(ui.app.entryNode("search-result-a"));
  ui.app.tab("Done · 1");ui.app.click("Completion details");ui.press("Clear confirmation");
  assert.equal(ui.item().confirmation,undefined);ui.app.undo();
  assert.equal(ui.item().completedAt,undefined);assert.equal(ui.item().done,false);
});
test("QC-34 historical completion notes do not invent a time or change the old date",()=>{
  const ui=run([task({done:true,completedOn:yesterday})]);ui.app.tab("Done · 1");ui.app.click("Completion details");
  ui.set("Confirmation (optional)","Collected");ui.press("Save confirmation");
  assert.equal(ui.item().completedOn,yesterday);assert.equal(ui.item().completedAt,undefined);
  ui.app.click("Completion details");ui.set("Confirmation (optional)","Confirmed by phone");ui.press("Save confirmation");
  assert.equal(ui.item().confirmation,"Confirmed by phone");
});
test("QC-35 a check is unique, deferred, and kept even if completion is undone",()=>{
  const ui=run([task({due:today})]);finish(ui);
  ui.set("What needs checking?","Refund");ui.set("Review on",today);ui.press("Create check");assert.match(ui.note(),/future/);
  ui.set("Review on",next);
  const press=tree(ui.body).find(n=>n.textContent==="Create check").onclick;press();press();
  assert.equal(ui.app.stored().length,2);assert.equal(ui.item().done,true);assert.equal(ui.item().due,today);
  const child=ui.app.stored().find(x=>x.verifyOf);assert.equal(child.reviewOn,next);
  assert.equal(child.due,"");assert.equal(child.plannedFor,undefined);assert.equal(child.verifyOf.id,"a");
  ui.app.click("Completion details");assert.doesNotMatch(contents(ui.body),/Create check/);ui.click("close");
  ui.app.undo();assert.equal(ui.item().done,false);assert.deepEqual(ui.item(child.id),child);
});
test("QC-35 an existing check can be unlinked without deleting either record",()=>{
  const ui=run([task({done:true,completedOn:today}),row("b",{text:"Edited check",verifyOf:{id:"a",created:0}})]);
  ui.app.tab("Done · 1");ui.app.click("Completion details");ui.press("Unlink check from this task");
  assert.equal(ui.item("b").verifyOf,undefined);assert.equal(ui.item("b").text,"Edited check");assert.equal(ui.item().done,true);
});

const {validTransfer}=require("../extensions.js");
async function receive(ui,data,size) {
  utilities(ui,"Import one task");await file(ui,"Choose a task file",data,size);
}
const transferFile=fields=>({type:"quick-capture-task",version:1,id:"a".repeat(32),fields});
test("QC-36 a reviewed task file uses a narrow allowlist and only the selected reference",async()=>{
  const ui=run([task({firstStep:"Open chapter",workspace:{line:"Clip 8",link:"https://example.test",noteId:"ref"},
    talk:{name:"SECRET",role:"Ask"},checkpoint:{note:"SECRET",at:1},due:next,units:{name:"clip",count:7,total:12,previous:{name:"SECRET"}}}),
    row("ref",{bucket:"ideas",text:"The chosen excerpt"}),row("SECRET",{text:"Unrelated note"})]);
  more(ui,"Transfer one task");ui.check("Include where to start");ui.set("Send a copy of","0");
  ui.press("Download task file");const raw=await ui.app.downloads[0].text(),data=JSON.parse(raw);
  assert.doesNotMatch(raw,/SECRET|Unrelated|https:|2026-|plannedFor|noteId|previous/);
  assert.equal(validTransfer(data),true);
  assert.deepEqual(data.fields,{text:"Write report",firstStep:"Open chapter",line:"Clip 8",units:{name:"clip",count:7,total:12},reference:"The chosen excerpt"});
  assert.equal(ui.item().transferId,data.id);
  const target=run([]);await receive(target,data);assert.deepEqual(target.app.stored(),[]);
  target.press("Add to Inbox");assert.equal(target.app.stored().length,1);
  const received=target.app.stored()[0];assert.equal(received.handoffNote,"The chosen excerpt");
  assert.equal(received.bucket,"inbox");assert.equal(received.plannedFor,undefined);assert.equal(received.due,"");
  await receive(target,data);assert.match(contents(target.body),/Already up to date/);
  assert.equal(target.app.stored().length,1);
});
test("QC-36 edits on two devices require a field-by-field decision on the return trip",async()=>{
  const phone=store([task({firstStep:"Original",due:next})]);
  let ui=run([],{sharedStore:phone});more(ui,"Transfer one task");ui.press("Download task file");
  const first=JSON.parse(await ui.app.downloads[0].text());
  const mac=run([]);await receive(mac,first);mac.press("Add to Inbox");
  const remote=mac.app.stored()[0];
  const second=run([{...remote,plannedFor:today,text:"Mac edit",firstStep:"Clip eight, take B"}]);
  second.tools(remote.id);second.press("Work on this task");second.press("Transfer one task");second.press("Download task file");
  const returned=JSON.parse(await second.app.downloads[0].text());
  assert.equal(first.id,returned.id);
  phone.set(key,JSON.stringify([{...ui.item(),text:"Changed on phone",firstStep:"Local step"}]));
  ui=run([],{sharedStore:phone});await receive(ui,returned);
  assert.match(contents(ui.body),/Changed on phone.*Mac edit.*Local step.*Clip eight/);
  ui.press("Apply selected changes");assert.match(ui.note(),/Select at least/);
  ui.check("Use incoming first step");ui.press("Apply selected changes");
  assert.equal(ui.item().text,"Changed on phone");assert.equal(ui.item().firstStep,"Clip eight, take B");
  assert.equal(ui.item().due,next);assert.equal(ui.item().plannedFor,today);
  await receive(ui,returned);ui.press("Cancel");assert.equal(ui.app.stored().length,1);
});
test("QC-36 untrusted or oversized input is rejected before preview or storage",async()=>{
  const ui=run([]),data=transferFile({text:"Try"});
  for(const invalid of [{...data,version:2},{...data,extra:"drop"},{...data,id:"short"},
    ...[{link:"javascript:alert(123)"},{due:next},{text:" "},{pause:[]},{units:{count:-1,name:"a",total:1}},
      {units:{count:0,name:"a",total:1,previous:"hidden"}},JSON.parse('{"__proto__":{"bad":true}}')].map(x=>transferFile({text:"Try",...x}))]) {
    assert.equal(validTransfer(invalid),false);
    await receive(ui,invalid);assert.match(ui.note(),/format/);
  }
  await receive(ui,data,65537);assert.match(ui.note(),/64 KB/);
  assert.deepEqual(ui.app.stored(),[]);
});
test("QC-36 imports respect closed tasks, storage failures, stale tabs and repeated actions",async()=>{
  const data=transferFile({text:"Try",link:"https://example.test/ok",pause:"Start"}),closed=run([task({transferId:data.id,done:true})]);
  await receive(closed,data);assert.match(closed.note(),/closed/);assert.equal(closed.app.stored().length,1);
  const ui=run([],{failPrimary:true});await receive(ui,data);ui.press("Add to Inbox");assert.deepEqual(ui.app.stored(),[]);
  const shared=store([]),other=run([],{sharedStore:shared});await receive(other,data);shared.set(key,JSON.stringify([row("new")]));
  other.press("Add to Inbox");assert.deepEqual(other.app.stored(),[row("new")]);
  const target=run([]);await receive(target,data);const press=tree(target.body).find(x=>x.textContent==="Add to Inbox").onclick;
  press();press();assert.equal(target.app.stored().length,1);
  assert.equal(target.app.stored()[0].workspace.link,data.fields.link);
});
test("QC-36 a failed first export cannot strand an unmatched copy on another device",()=>{
  const ui=run([task()],{failPrimary:true});more(ui,"Transfer one task");ui.press("Download task file");
  assert.equal(ui.app.downloads.length,0);assert.equal(ui.item().transferId,undefined);
});

test("a whole goal occupying a priority slot is visible outside the combined estimate",()=>{
  const ui=run([task({estimateMinutes:10}),row("Book",{bucket:"long",plannedFor:today})]);
  ui.plan("What fits?");ui.press("Can all three fit?");
  assert.match(contents(ui.body),/Book.*Whole goal/);
});
test("an interrupted return retains the detour line through a second restart",()=>{
  const saved=store([task(),row("b"),row("c")]);
  let ui=run([],{sharedStore:saved});ui.start();switchTo(ui,"b","section two");switchTo(ui,"c","line four");
  ui.app.click("Return from a detour");ui.press("Resume previous");ui=run([],{sharedStore:saved});
  button(ui.home,"Return from a detour");ui.press("Continue detour");assert.match(focus(ui),/line four/);
  ui.app.click("Return from a detour");ui.press("Resume previous");assert.match(focus(ui),/section two/);
});
test("abandoning a run needs an explicit choice and keeps the template",()=>{
  const ui=run();newRoutine(ui);ui.press("Start routine");ui.press("Step done");ui.press("End run early");
  ui.click("back");assert.match(contents(ui.body),/Wallet/);ui.press("End run early");ui.press("Clear this run");
  ui.press("Door");ui.press("Start routine");assert.match(contents(ui.body),/Keys/);
});
test("starting a timer from an older tab cannot overwrite a newer clock",()=>{
  const saved=store([task()]),a=run([],{sharedStore:saved}),b=run([],{sharedStore:saved});
  a.start();b.start();a.app.click("Focus timer");b.app.click("Focus timer");
  b.set("Focus minutes",9);b.press("Start timer");const before=saved.get(pref+"timer");
  a.press("Start timer");assert.match(a.note(),/another window/);assert.equal(saved.get(pref+"timer"),before);
});
test("missing optional tools still leave capture and core lists available",()=>{
  const app=load([],{omitExtensions:true});app.capture("Save this");
  assert.equal(app.stored()[0].text,"Save this");app.tab("Inbox · 1");assert.deepEqual(app.cardTitles(),["Save this"]);
});

test("returning from combinations keeps the manual window, buffer, inclusion and menu focus",()=>{
  const rows=[task({estimateMinutes:8}),row("Spare",{estimateMinutes:11})],ui=run(rows);
  ui.plan("What fits?");ui.set("Free minutes",38);ui.set("Wrap-up minutes",6);
  ui.check("Include unplanned tasks");ui.press("Can all three fit?");ui.click("back");
  assert.equal(fields(ui.body,"Free minutes")[0].value,"38");
  assert.equal(fields(ui.body,"Wrap-up minutes")[0].value,"6");
  assert.equal(checks(ui.body,"Include unplanned tasks")[0].checked,true);
  assert.match(contents(ui.body),/Spare/);
  assert.ok(tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Can all three fit?").focused);
  assert.deepEqual(ui.app.stored(),rows);
});

test("returning from combinations keeps stop-at mode and its entered date and time",()=>{
  const ui=run([task({estimateMinutes:8})]);
  ui.plan("What fits?");ui.set("Time available","until");ui.set("Stop day",today);
  ui.set("Stop at","23:30");ui.set("Wrap-up minutes",0);
  ui.press("Can all three fit?");ui.click("back");
  for(const [label,value] of [["Time available","until"],["Stop day",today],["Stop at","23:30"],["Wrap-up minutes","0"]])
    assert.equal(String(fields(ui.body,label)[0].value),value,label);
  assert.match(contents(ui.body),/Choose a stop time/);
});

test("returning from deadline conflicts preserves a too-short manual window and its launcher",()=>{
  const ui=run([task({estimateMinutes:8}),row("Urgent",{due:today,estimateMinutes:20})]);
  ui.plan("What fits?");ui.set("Free minutes",10);ui.set("Wrap-up minutes",2);
  ui.press("Due or overdue outside these matches · 1");ui.click("back");
  assert.match(contents(ui.body),/10 min free − 2 min to finish = 8 usable minutes/);
  assert.ok(tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent.startsWith("Due or overdue")).focused);
});

test("a nested preview does not discard a time estimate draft",()=>{
  const ui=run([task()]);ui.plan("What fits?");ui.press("Add time estimate");
  ui.set("Estimated minutes",13);ui.press("Can all three fit?");
  assert.match(ui.note(),/Save or cancel/);
  assert.equal(fields(ui.body,"Estimated minutes")[0].value,"13");
  assert.equal(ui.item().estimateMinutes,undefined);
});

test("a fresh What fits window does not keep the previous session’s inputs",()=>{
  const ui=run([task({estimateMinutes:8})]);ui.plan("What fits?");ui.set("Free minutes",38);
  ui.press("Can all three fit?");ui.click("back");ui.click("close");ui.plan("What fits?");
  assert.equal(String(fields(ui.body,"Free minutes")[0].value),"15");
});

test("a second visit to combinations keeps the transition minutes only within this window",()=>{
  const ui=run([task({estimateMinutes:8}),row("b",{plannedFor:today,estimateMinutes:9})]);
  ui.plan("What fits?");ui.set("Free minutes",30);ui.press("Can all three fit?");
  ui.set("Minutes between tasks",6);ui.click("back");ui.press("Can all three fit?");
  assert.equal(fields(ui.body,"Minutes between tasks")[0].value,"6");
  assert.match(contents(ui.body),/23 min · 5 min left/);
  ui.click("close");ui.plan("What fits?");ui.press("Can all three fit?");
  assert.equal(String(fields(ui.body,"Minutes between tasks")[0].value),"3");
});

test("returning after the stop time recomputes rather than suggesting expired matches",()=>{
  const now=[2026,11,9,12,0],ui=run([task({estimateMinutes:8})],{now});
  ui.plan("What fits?");ui.set("Time available","until");ui.set("Stop at","12:20");
  ui.press("Can all three fit?");now[4]=25;ui.click("back");
  assert.equal(fields(ui.body,"Stop at")[0].value,"12:20");
  assert.match(contents(ui.body),/This stop time has passed/);
  assert.doesNotMatch(contents(ui.body),/Try first|Can all three fit/);
  assert.ok(fields(ui.body,"Time available")[0].focused);
});

test("returning after a departure falls off the menu does not select a different event",()=>{
  const now=[2026,11,9,12,0],event=(id,at)=>row(id,{bucket:"short",kind:"date",due:today,departure:{at,travel:5,buffer:0,prep:5}});
  const ui=run([task({estimateMinutes:8}),event("First","12:30"),event("Later","13:00")],{now});
  ui.plan("What fits?");ui.set("Time available","event-0");ui.set("Wrap-up minutes",4);
  ui.press("Can all three fit?");now[4]=31;ui.click("back");
  assert.equal(fields(ui.body,"Time available")[0].value,"until");
  assert.equal(fields(ui.body,"Wrap-up minutes")[0].value,"4");
  assert.match(ui.note(),/That departure has passed/);
  assert.doesNotMatch(contents(ui.body),/Try first/);
});

test("Deferral prompt shows saved context without changing the note or plans",()=>{
  const a=row("a",{text:"Arrange pickup",firstStep:"Find the receipt",startCue:"After lunch"});
  const saved=store([a]);
  saved.set(pref+"deferrals",JSON.stringify({enabled:true,limit:2,events:[{id:"a",created:a.created,day:yesterday}]}));
  const ui=run([],{sharedStore:saved});postpone(ui,next);
  assert.match(contents(ui.body),/2 times in the last 14 days/);
  assert.match(contents(ui.body),/Start with · Find the receipt/);
  assert.match(contents(ui.body),/When to start · After lunch/);
  assert.match(contents(ui.body),/Review again/);
  ui.press("Dismiss");
  assert.deepEqual(ui.app.stored(),[{...a,reviewOn:next}]);
});

test("Deferral history is neutral and its existing tools return to the same item",()=>{
  const a=row("a",{text:"Arrange pickup"});
  const saved=store([a]);
  saved.set(pref+"deferrals",JSON.stringify({enabled:true,limit:2,events:[{id:"a",created:a.created,day:yesterday}]}));
  const ui=run([],{sharedStore:saved});utilities(ui,"What keeps getting in the way?");ui.press(a.text);
  assert.doesNotMatch(contents(ui.body),/won’t repeat|review date is saved/i);
  for(const tool of ["Too big","Missing information","Bad timing"]){
    ui.press(tool);ui.click("back");
    assert.match(contents(ui.body),/Arrange pickup/);
    assert.match(contents(ui.body),/Too big/);
  }
  ui.click("back");assert.match(contents(ui.body),/Last 14 days/);
  assert.deepEqual(ui.app.stored(),[a]);
});

test("Deferral review does not reopen a task completed in another tab",()=>{
  const a=row("a",{text:"Arrange pickup"});
  const saved=store([a]);
  saved.set(pref+"deferrals",JSON.stringify({enabled:true,limit:2,events:[{id:"a",created:a.created,day:yesterday}]}));
  const ui=run([],{sharedStore:saved});utilities(ui,"What keeps getting in the way?");ui.press(a.text);
  saved.set(key,JSON.stringify([{...a,done:true}]));
  ui.app.resume("focus");
  ui.press("Too big");
  assert.doesNotMatch(contents(ui.body),/Save first step/);
  assert.match(ui.note(),/list changed in another window/i);
  ui.press("Dismiss");
  const reload=ui.app.receiptControl("refresh-entries");
  assert.equal(reload.hidden,false);
  reload.onclick();
  assert.equal(reload.hidden,true);
  ui.app.tab("Done · 1");
  assert.equal(ui.item().done,true);
});

test("A first step chosen in deferral review leaves its review date and other plans intact",()=>{
  const a=row("a",{text:"Arrange pickup",reviewOn:next});
  const b=row("b",{plannedFor:today});
  const saved=store([a,b]);
  saved.set(pref+"deferrals",JSON.stringify({enabled:true,limit:2,events:[{id:"a",created:a.created,day:yesterday}]}));
  const ui=run([],{sharedStore:saved});utilities(ui,"What keeps getting in the way?");ui.press(a.text);
  ui.press("Too big");ui.set("Start with","Find the receipt");ui.press("Save first step");
  assert.deepEqual(ui.app.stored(),[{...a,firstStep:"Find the receipt"},b]);
});

test("Task transfer shows the exact field list, and optional fields can all be left out",async()=>{
 const ui=run([task({firstStep:"Open sample",workspace:{link:"https://example.test",line:"Start here"},handoffNote:"Sample reference",units:{name:"pages",count:1,total:2}})]);
 more(ui,"Transfer one task");
 const summary=ui.get("transfer-fields");
 assert.equal(summary.getAttribute("role"),"status");
 assert.equal(summary.textContent,"In this file: Task text, First step, Progress, random transfer ID.");
 ui.check("Include working link");ui.set("Send a copy of","0");
 assert.equal(summary.textContent,"In this file: Task text, First step, Working link, Progress, Reference text, random transfer ID.");
 for(const label of ["Include first step","Include working link","Include progress"]){
  const box=checks(ui.body,label)[0];box.checked=false;box.onchange?.();
 }
 ui.set("Send a copy of","");
 assert.equal(summary.textContent,"In this file: Task text, random transfer ID.");
 ui.press("Download task file");
 const data=JSON.parse(await ui.app.downloads[0].text());
 assert.deepEqual(data.fields,{text:"Write report"});
});

test("A paired export refuses to download a task or reference updated elsewhere",()=>{
 const original=task({transferId:"a".repeat(32),firstStep:"Original cue",handoffNote:"Old synthetic reference"});
 const shared=store([original]),ui=run([],{sharedStore:shared});
 more(ui,"Transfer one task");ui.set("Send a copy of","0");
 shared.set(key,JSON.stringify([{...original,firstStep:"Updated cue",handoffNote:undefined}]));
 ui.press("Download task file");
 assert.equal(ui.app.downloads.length,0);
 assert.equal(ui.app.refreshVisible(),true);
 assert.match(ui.note(),/load latest entries/i);
 assert.deepEqual(ui.app.writes,[]);
});

test("A late read of the first selected task file cannot replace a newer file that is still reading",async()=>{
 const ui=run([]);utilities(ui,"Import one task");
 const input=fields(ui.body,"Choose a task file")[0];
 let slow,latest;
 input.files=[{size:100,text:()=>new Promise(r=>{slow=r})}];const first=input.onchange();
 input.files=[{size:100,text:()=>new Promise(r=>{latest=r})}];input.value="new-task.json";const second=input.onchange();
 slow(JSON.stringify(transferFile({text:"Old first choice"})));await first;
 assert.equal(input.value,"new-task.json");
 assert.doesNotMatch(contents(ui.body),/Old first choice|Add to Inbox/);
 latest(JSON.stringify(transferFile({text:"Newest choice"})));await second;
 assert.match(contents(ui.body),/Newest choice/);
 ui.press("Add to Inbox");assert.equal(ui.app.stored()[0].text,"Newest choice");
});

test("An oversized newer choice clears the file picker and invalidates an older in-flight read",async()=>{
 const ui=run([]);utilities(ui,"Import one task");
 const input=fields(ui.body,"Choose a task file")[0];
 let slow;
 input.files=[{size:100,text:()=>new Promise(r=>{slow=r})}];const first=input.onchange();
 input.files=[{size:65537,text:async()=>{throw Error("Must not read large file")}}];input.value="large.json";await input.onchange();
 assert.equal(input.value,"");
 slow(JSON.stringify(transferFile({text:"Never preview this"})));await first;
 assert.match(ui.note(),/64 KB/);
 assert.doesNotMatch(contents(ui.body),/Never preview this|Add to Inbox/);
 assert.deepEqual(ui.app.stored(),[]);
});

test("Leaving task-import review before the file finishes cannot reopen it",async()=>{
 const ui=run([]);utilities(ui,"Import one task");
 const input=fields(ui.body,"Choose a task file")[0];
 let finish;
 input.files=[{size:100,text:()=>new Promise(r=>{finish=r})}];
 const read=input.onchange();
 ui.click("back");
 finish(JSON.stringify(transferFile({text:"No longer requested"})));await read;
 assert.doesNotMatch(contents(ui.body),/No longer requested|Add to Inbox/);
 assert.deepEqual(ui.app.stored(),[]);
});

test("combination preview estimates a missing priority in place and keeps both plans and the time window",()=>{
  const rows=[task({todayRank:1,firstStep:"Open draft"}),row("Read notes",{plannedFor:today,todayRank:2,estimateMinutes:9}),row("Later",{extraPlanFor:next})];
  const ui=run(rows);ui.plan("What fits?");ui.set("Free minutes",30);ui.set("Wrap-up minutes",4);
  ui.check("Include unplanned tasks");ui.press("Can all three fit?");ui.set("Minutes between tasks",5);
  ui.press("Add time estimate");ui.set("Estimated minutes",10);ui.press("Save estimate");
  assert.match(contents(ui.body),/Write report → Read notes\s+24 min · 2 min left/);
  assert.equal(fields(ui.body,"Minutes between tasks")[0].value,"5");
  assert.deepEqual(ui.app.stored(),[{...rows[0],estimateMinutes:10},...rows.slice(1)]);
  ui.click("back");
  assert.equal(fields(ui.body,"Free minutes")[0].value,"30");
  assert.equal(fields(ui.body,"Wrap-up minutes")[0].value,"4");
  assert.ok(checks(ui.body,"Include unplanned tasks")[0].checked);
});

test("combination estimate only offers ready unestimated priorities and cancel restores the launcher",()=>{
  const rows=[task(),row("Read notes",{plannedFor:today}),row("Waiting",{plannedFor:today,waiting:{on:"Reply",day:today}}),row("Unplanned")];
  const ui=run(rows);ui.plan("What fits?");ui.check("Include unplanned tasks");ui.press("Can all three fit?");
  ui.press("Add time estimate");
  assert.deepEqual(fields(ui.body,"Task to estimate")[0].childNodes.map(n=>n.value),["a","Read notes"]);
  ui.set("Task to estimate","Read notes");ui.set("Estimated minutes",7);
  ui.click("back");assert.match(ui.note(),/Save or cancel/);
  assert.equal(fields(ui.body,"Estimated minutes")[0].value,"7");
  ui.press("Cancel estimate");
  assert.ok(tree(ui.body).find(n=>n.tag==="button"&&n.textContent==="Add time estimate").focused);
  assert.deepEqual(ui.app.stored(),rows);
});

test("combination estimate preserves the typed number on stale cross-tab save",()=>{
  const e=task(),saved=store([e]),ui=run([],{sharedStore:saved});
  ui.plan("What fits?");ui.press("Can all three fit?");ui.press("Add time estimate");
  ui.set("Estimated minutes",6);saved.set(key,JSON.stringify([{...e,estimateMinutes:13}]));
  ui.press("Save estimate");
  assert.match(ui.note(),/load latest entries/i);
  assert.equal(fields(ui.body,"Estimated minutes")[0].value,"6");
  assert.equal(ui.item().estimateMinutes,13);
});

test("combination estimate cannot save after midnight even if the draft stays visible",()=>{
  const now=[2026,11,9,23,59],ui=run([task()],{now});
  ui.plan("What fits?");ui.press("Can all three fit?");ui.press("Add time estimate");
  ui.set("Estimated minutes",7);now.splice(2,3,10,0,1);ui.press("Save estimate");
  assert.match(ui.note(),/day or list changed/);
  assert.equal(fields(ui.body,"Estimated minutes")[0].value,"7");
  assert.equal(ui.item().estimateMinutes,undefined);
});

test("a combination estimate survives a failed write and leaves saved inputs alone",()=>{
  const e=task(),ui=run([e],{failPrimary:true});
  ui.plan("What fits?");ui.set("Free minutes",25);ui.press("Can all three fit?");
  ui.set("Minutes between tasks",4);ui.press("Add time estimate");
  ui.set("Estimated minutes",0);ui.press("Save estimate");assert.match(ui.note(),/whole minutes/);
  ui.set("Estimated minutes",10);ui.press("Save estimate");
  assert.match(ui.note(),/Couldn’t save/);
  assert.equal(fields(ui.body,"Estimated minutes")[0].value,"10");
  assert.equal(fields(ui.body,"Minutes between tasks")[0].value,"4");
  assert.equal(ui.item().estimateMinutes,undefined);
});

test("saving an estimate after the stop time does not resurrect a fitting combination",()=>{
  const now=[2026,11,9,12,0],ui=run([task()],{now});
  ui.plan("What fits?");ui.set("Time available","until");ui.set("Stop at","12:20");
  ui.press("Can all three fit?");ui.press("Add time estimate");ui.set("Estimated minutes",5);
  now[4]=22;ui.press("Save estimate");
  assert.equal(ui.item().estimateMinutes,5);
  assert.match(contents(ui.body),/0 usable min/);
  assert.match(contents(ui.body),/No complete combination fits/);
});

test("unavailable routines cannot be replaced as if empty and Retry restores exact progress",()=>{
 const saved=store([]), setup=run([],{sharedStore:saved});newRoutine(setup);setup.press("Start routine");setup.press("Step done");
 const original=saved.get(pref+"routines");let blocked=true;
 const ui=run([],{sharedStore:saved,failRead:k=>blocked&&k===pref+"routines"});
 ui.plan("Routines");
 assert.match(contents(ui.body),/Couldn’t load routines/i);
 assert.doesNotMatch(contents(ui.body),/New routine|Import a routine/);
 assert.equal(saved.get(pref+"routines"),original);
 blocked=false;ui.press("Retry loading routines");ui.press("Door");
 assert.match(contents(ui.body),/1 of 2 reviewed.*Wallet/);
 assert.equal(saved.get(pref+"routines"),original);
});

test("a routine read error at Save keeps the typed edit for a retry",()=>{
 const saved=store([]);let blocked=false;
 const ui=run([],{sharedStore:saved,failRead:k=>blocked&&k===pref+"routines"});
 newRoutine(ui);const original=saved.get(pref+"routines");ui.press("Edit routine");
 ui.set("Steps","Coat\nKeyring");blocked=true;ui.press("Save routine");
 assert.match(ui.note(),/couldn’t reload.*routines/i);
 assert.equal(fields(ui.body,"Steps")[0].value,"Coat\nKeyring");
 assert.equal(saved.get(pref+"routines"),original);
 blocked=false;ui.press("Save routine");
 assert.match(saved.get(pref+"routines"),/Coat/);
});

test("malformed routine storage can be copied byte-for-byte but not silently replaced",async()=>{
 for (const raw of ['{"unfinished":  [','null','{"templates":[] }']){
  const saved=store([]);saved.set(pref+"routines",raw);
  const ui=run([],{sharedStore:saved});ui.plan("Routines");
  assert.match(contents(ui.body),/couldn’t read the saved routines/i);
  assert.doesNotMatch(contents(ui.body),/New routine|Import a routine/);
  ui.press("Download routine recovery copy");
  assert.equal(await ui.app.downloads[0].text(),raw);
  assert.equal(saved.get(pref+"routines"),raw);
  assert.deepEqual(ui.app.writes,[]);
 }
});

test("an unavailable routine list cannot silently unlink an object while its location is edited",()=>{
 const saved=store([]), setup=run([],{sharedStore:saved});newRoutine(setup);
 const [routine]=JSON.parse(saved.get(pref+"routines"));
 saved.set(pref+"objects",JSON.stringify([{name:"Sample key",place:"Desk",at:5,routine:routine.code}]));
 const ui=run([],{sharedStore:saved,failRead:k=>k===pref+"routines"});
 utilities(ui,"Where I left it");ui.press("Sample key");
 assert.equal(fields(ui.body,"Linked routine")[0].disabled,true);
 ui.set("Last location","Sample drawer");ui.press("Save location");
 const [changed]=JSON.parse(saved.get(pref+"objects"));
 assert.equal(changed.place,"Sample drawer");assert.equal(changed.routine,routine.code);
});

test("opening a routine address during a read failure does not claim the routine is unknown",()=>{
 const saved=store([]), setup=run([],{sharedStore:saved});newRoutine(setup);
 const [routine]=JSON.parse(saved.get(pref+"routines"));let blocked=true;
 const ui=run([],{sharedStore:saved,hash:"#routine-"+routine.code,failRead:k=>blocked&&k===pref+"routines"});
 assert.match(contents(ui.body),/couldn’t load routines/i);
 assert.doesNotMatch(ui.note(),/recognize/);
 blocked=false;ui.press("Retry loading routines");ui.press("Door");
 assert.match(contents(ui.body),/Keys/);
});

test("updating a valid routine preserves unrelated unrecognized rows in a readable list",()=>{
 const saved=store([]),setup=run([],{sharedStore:saved});newRoutine(setup);
 const [original]=JSON.parse(saved.get(pref+"routines"));
 const unknown={name:"From a different format",steps:null};
 saved.set(pref+"routines",JSON.stringify([null,original,unknown],null,2));
 const ui=run([],{sharedStore:saved});ui.plan("Routines");ui.press("Door");
 ui.press("Start routine");ui.press("Step done");
 const [first,edited,last]=JSON.parse(saved.get(pref+"routines"));
 assert.equal(first,null);assert.deepEqual(last,unknown);assert.deepEqual(edited.run.events,["done"]);
});

test("editing an object's location retains an unlisted routine unless the user explicitly unlinks it",()=>{
 const saved=store([]), code="0123456789abcdef";
 saved.set(pref+"routines",JSON.stringify([null,{code,name:"Damaged routine",steps:null}]));
 saved.set(pref+"objects",JSON.stringify([{name:"Spare key",place:"Desk",at:5,routine:code}]));
 const ui=run([],{sharedStore:saved});
 utilities(ui,"Where I left it");ui.press("Spare key");
 const linked=fields(ui.body,"Linked routine")[0];
 assert.equal(linked.value,code);assert.match(contents(linked),/Current routine unavailable/);
 ui.set("Last location","Sample drawer");ui.press("Save location");
 assert.equal(JSON.parse(saved.get(pref+"objects"))[0].routine,code);
 ui.press("Spare key");ui.set("Linked routine","");ui.press("Save location");
 assert.equal(JSON.parse(saved.get(pref+"objects"))[0].routine,"");
});

test("a detour requires a deliberate choice and previews the complete chosen note",()=>{
  const shared="Compare these synthetic notes "+"x".repeat(150), alternate=shared+"\nPick up the blue folder";
  const rows=[task(),row("b",{text:shared+"\nPick up the red folder"}),row("c",{text:alternate})],saved=store(rows);
  const ui=run([],{sharedStore:saved});ui.start();ui.app.click("Take a detour");
  assert.equal(fields(ui.body,"Switch to")[0].value,"");
  assert.equal(tree(ui.body).find(n=>n.textContent==="Save & switch").disabled,true);
  assert.equal(saved.has(pref+"trail"),false);
  ui.set("Switch to","b");assert.match(contents(ui.body),/Pick up the red folder/);
  ui.set("Switch to","c");assert.ok(contents(ui.body).includes(alternate));
  assert.doesNotMatch(contents(ui.body),/Pick up the red folder/);
  assert.equal(saved.has(pref+"trail"),false);
  ui.press("Save & switch");assert.equal(JSON.parse(saved.get(pref+"trail")).current.id,"c");
  assert.deepEqual(ui.app.stored(),rows);
});

test("a detour cannot switch to a task whose saved identity changed in another tab",()=>{
  const rows=[task(),row("b")],saved=store(rows);
  const ui=run([],{sharedStore:saved});ui.start();ui.app.click("Take a detour");
  ui.set("Return to this step","Synthetic return cue");ui.set("Switch to","b");
  saved.set(key,JSON.stringify([task(),row("b",{created:99,text:"Different task"})]));
  ui.press("Save & switch");
  assert.match(ui.note(),/changed in another window/);
  assert.equal(fields(ui.body,"Return to this step")[0].value,"Synthetic return cue");
  assert.equal(saved.has(pref+"trail"),false);
});

test("Fresh start resumes an active routine at its saved step without touching Today",()=>{
 const rows=[task()],saved=store(rows),ui=run(rows,{sharedStore:saved});
 newRoutine(ui);ui.press("Start routine");ui.press("Step done");ui.click("close");
 const original=saved.get(pref+"routines"),writesBefore=ui.app.writes.length;
 ui.plan("Fresh start");ui.press("Resume routine");
 assert.match(contents(ui.body),/Wallet/);assert.match(contents(ui.body),/1 of 2 reviewed/);
 assert.equal(saved.get(pref+"routines"),original);assert.equal(ui.app.writes.length,writesBefore);
 ui.click("back");assert.equal(ui.get("title").textContent,"Fresh start");
 assert.equal(ui.get("restart-routine").focused,true);
 ui.press("Resume routine");ui.press("Step done");ui.press("Finish routine");
 assert.equal(ui.get("title").textContent,"Fresh start");
 assert.doesNotMatch(contents(ui.body),/Resume routine/);
 assert.deepEqual(ui.app.stored(),rows);assert.ok(!ui.app.writes.includes(key));
});

test("Fresh start never silently substitutes a different routine after another tab edited progress",()=>{
 const saved=store([]),ui=run([],{sharedStore:saved});newRoutine(ui);ui.press("Start routine");ui.click("close");
 ui.plan("Fresh start");
 const prior=JSON.parse(saved.get(pref+"routines"));prior[0].run.events=["done"];
 saved.set(pref+"routines",JSON.stringify(prior));
 ui.press("Resume routine");
 assert.equal(ui.get("title").textContent,"Fresh start");assert.match(ui.note(),/changed/i);
 assert.match(contents(ui.body),/1 of 2 reviewed/);
 ui.press("Resume routine");assert.match(contents(ui.body),/Wallet/);
 assert.deepEqual(JSON.parse(saved.get(pref+"routines")),prior);
});

test("Fresh start offers a single chooser for multiple runs and does not start idle routines",()=>{
 const steps=[{text:"One synthetic step",id:"one"}],rows=[
  {name:"First synthetic routine",code:"1111111111111111",steps,run:{steps,events:[]}},
  {name:"Second synthetic routine",code:"2222222222222222",steps,run:{steps,events:[]}},
  {name:"Idle synthetic routine",code:"3333333333333333",steps}
 ];
 const saved=store([]);saved.set(pref+"routines",JSON.stringify(rows));
 const ui=run([],{sharedStore:saved});ui.plan("Fresh start");ui.press("Routines in progress · 2");
 assert.equal(ui.get("title").textContent,"Routines in progress");
 assert.doesNotMatch(contents(ui.body),/Idle synthetic routine/);
 ui.press("Second synthetic routine");ui.click("back");
 assert.equal(ui.get("title").textContent,"Routines in progress");
 ui.click("back");assert.equal(ui.get("title").textContent,"Fresh start");
 assert.deepEqual(JSON.parse(saved.get(pref+"routines")),rows);
});

test("Fresh start hides the routine cue when a saved run is unreadable or already cleared",()=>{
 const steps=[{text:"Example",id:"one"}],item={name:"Synthetic routine",code:"1234567890abcdef",steps};
 for(const [raw,blocked] of [[JSON.stringify([item]),false],[JSON.stringify([{...item,run:{steps,events:[]}}]),true],["malformed",false]]){
  const saved=store([]);saved.set(pref+"routines",raw);
  const ui=run([],{sharedStore:saved,failRead:name=>blocked&&name===pref+"routines"});
  ui.plan("Fresh start");
  assert.doesNotMatch(contents(ui.body),/Resume routine|Routines in progress/);
  assert.equal(saved.get(pref+"routines"),raw);
 }
});

test("object records with a failed read cannot be recorded over and can be reopened",()=>{
 const saved=store([]), key=pref+"objects";
 const raw='[{"name":"Sample keys","place":"Desk","at":5}]'; saved.set(key,raw);
 let blocked=true;
 const ui=run([],{sharedStore:saved,failRead:k=>blocked&&k===key});
 utilities(ui,"Where I left it");
 assert.match(contents(ui.body),/couldn’t load object records/i);
 assert.doesNotMatch(contents(ui.body),/Record an object|No matching records/);
 blocked=false;ui.press("Retry loading objects");
 assert.match(contents(ui.body),/Sample keys.*Desk/);
 assert.equal(saved.get(key),raw);assert.deepEqual(ui.app.writes,[]);
});

test("damaged object storage is downloadable byte-for-byte without replacing it",async()=>{
 for(const raw of ['{"name":','null','{"objects":[]}']){
  const saved=store([]),key=pref+"objects";saved.set(key,raw);
  const ui=run([],{sharedStore:saved});utilities(ui,"Where I left it");
  assert.match(contents(ui.body),/couldn’t read the saved object records/i);
  assert.doesNotMatch(contents(ui.body),/Record an object/);
  ui.press("Download object recovery copy");
  assert.equal(await ui.app.downloads[0].text(),raw);
  assert.equal(saved.get(key),raw);assert.deepEqual(ui.app.writes,[]);
 }
});

test("a failed object read at Save preserves an unsaved record for safe retry",()=>{
 const saved=store([]),key=pref+"objects";let blocked=false;
 const ui=run([],{sharedStore:saved,failRead:k=>blocked&&k===key});
 utilities(ui,"Where I left it");ui.press("Record an object");
 ui.set("Object","Sample key");ui.set("Last location","Desk");
 blocked=true;ui.press("Save location");
 assert.match(ui.note(),/couldn’t reload your object records/i);
 assert.equal(fields(ui.body,"Last location")[0].value,"Desk");
 assert.equal(saved.has(key),false);assert.deepEqual(ui.app.writes,[]);
 blocked=false;ui.press("Save location");
 assert.equal(JSON.parse(saved.get(key))[0].place,"Desk");
});

test("recording, undoing, and clearing never overwrite another window’s object changes",()=>{
 for(const action of ["Save location","Undo location","Confirm removal"]){
  const saved=store([]),key=pref+"objects";
  saved.set(key,'[{"name":"Sample key","place":"Desk","at":5,"previous":{"name":"Sample key","place":"Door","at":4}}]');
  const ui=run([],{sharedStore:saved});utilities(ui,"Where I left it");ui.press("Sample key");
  if(action==="Confirm removal")ui.press("Clear record");
  const live='[{"name":"Sample key","place":"New drawer","at":5}]';saved.set(key,live);
  ui.press(action);assert.match(ui.note(),/changed in another window/i);
  assert.equal(saved.get(key),live);assert.deepEqual(ui.app.writes,[]);
 }
});

test("Search discloses an unreadable object list without hiding saved task results",()=>{
 const saved=store([task()]);saved.set(pref+"objects",'{');
 const ui=run([],{sharedStore:saved});
 ui.app.tab("Search");ui.app.search("report");
 assert.ok(ui.app.nodes("p").includes("Object records couldn’t be checked. Open Where I left it to retry."));
 assert.ok(ui.app.nodes("p").some(n=>n==="Write report"));
 assert.deepEqual(ui.app.writes,[]);
});

test("damaged detour data offers a recovery copy instead of starting over",async()=>{
 const saved=store([task(),row("b",{text:"Check inbox"})]),key=pref+"trail";
 const raw='{"stack": [';saved.set(key,raw);
 const ui=run([],{sharedStore:saved});ui.start();ui.app.click("Take a detour");
 assert.match(contents(ui.body),/couldn’t read your saved detour/i);
 assert.doesNotMatch(contents(ui.body),/Save & switch|End detour/);
 ui.press("Download detour recovery copy");
 assert.equal(await ui.app.downloads[0].text(),raw);
 ui.press("Retry loading detour");assert.equal(saved.get(key),raw);
 assert.deepEqual(ui.app.writes,[]);
});

test("a failed detour read at Save preserves the typed return cue and chosen task",()=>{
 const saved=store([task(),row("b",{text:"Check inbox"})]),key=pref+"trail";let blocked=false;
 const ui=run([],{sharedStore:saved,failRead:k=>blocked&&k===key});
 ui.start();ui.app.click("Take a detour");ui.set("Return to this step","Resume at line five");ui.set("Switch to","b");
 blocked=true;ui.press("Save & switch");
 assert.match(ui.note(),/couldn’t reload your detour/i);
 assert.equal(fields(ui.body,"Return to this step")[0].value,"Resume at line five");
 assert.equal(fields(ui.body,"Switch to")[0].value,"b");
 assert.equal(saved.has(key),false);assert.deepEqual(ui.app.writes,[]);
 blocked=false;ui.press("Save & switch");
 assert.equal(JSON.parse(saved.get(key)).stack[0].line,"Resume at line five");
});

test("Continue detour refuses a stale saved route without focusing the obsolete task",()=>{
 const saved=store([task(),row("b",{text:"Check inbox"}),row("c",{text:"Read document"})]),key=pref+"trail";
 const ui=run([],{sharedStore:saved});ui.start();switchTo(ui,"b","Resume here");
 const again=run([],{sharedStore:saved});button(again.home,"Return from a detour");
 const live=JSON.parse(saved.get(key));live.current={...live.current,id:"c"};saved.set(key,JSON.stringify(live));
 again.press("Continue detour");
 assert.match(again.note(),/changed in another window/i);
 assert.equal(again.app.entryNode("focus-task-panel"),undefined);
 assert.equal(saved.get(key),JSON.stringify(live));assert.deepEqual(again.app.writes,[]);
});

test("Resume, Skip and End do not alter a detour that changed in another window",()=>{
 for(const action of ["Resume previous","Skip","End detour"]){
  const saved=store([task(),row("b",{text:"Check inbox"})]),key=pref+"trail";
  const ui=run([],{sharedStore:saved});ui.start();switchTo(ui,"b","Original cue");
  const again=run([],{sharedStore:saved});button(again.home,"Return from a detour");
  const live=JSON.parse(saved.get(key));live.stack[0].line="New cue";saved.set(key,JSON.stringify(live));
  again.press(action);
  assert.match(again.note(),/changed in another window/i);
  assert.equal(saved.get(key),JSON.stringify(live));assert.deepEqual(again.app.writes,[]);
 }
});

test("setting a return time after its storage becomes unreadable keeps the old value and typed form",()=>{
  const rows=[task(),row("b")], saved=store(rows); let blocked=false;
  const ui=run([],{sharedStore:saved,failRead:k=>blocked&&k===pref+"machine"});
  more(ui,"While I wait");ui.set("What should you check?","Check the sample box");
  const hidden=JSON.stringify({id:"b",created:rows[1].created,end:Date.now()+60000,reserve:2,note:"Original"});
  saved.set(pref+"machine",hidden);blocked=true;ui.press("Set return time");
  assert.match(ui.note(),/couldn’t reload/i);assert.equal(saved.get(pref+"machine"),hidden);
  assert.equal(fields(ui.body,"What should you check?")[0].value,"Check the sample box");
  blocked=false;ui.press("Set return time");assert.match(ui.note(),/changed in another window/i);
  assert.equal(saved.get(pref+"machine"),hidden);
});

test("damaged optional tool data offers recovery instead of fresh controls",async()=>{
  const rows=[task(),row("b")];
  for(const [name,open,no] of [
    ["machine",ui=>more(ui,"While I wait"),/Set return time/],
    ["pairs",ui=>utilities(ui,"I already wrote this"),/Compare manually/],
    ["deferrals",ui=>utilities(ui,"What keeps getting in the way?"),/Save preference/]
  ]){
    const raw='{"incomplete":';const saved=store(rows);saved.set(pref+name,raw);
    const ui=run([],{sharedStore:saved});open(ui);
    assert.doesNotMatch(contents(ui.body),no);assert.match(contents(ui.body),/Nothing was replaced/);
    ui.press("Download recovery copy");
    assert.equal(await ui.app.downloads[0].text(),raw);assert.equal(saved.get(pref+name),raw);
  }
});

test("a read interruption while saving deferral preferences leaves form and history untouched",()=>{
  const saved=store([task()]);let blocked=false;
  const ui=run([],{sharedStore:saved,failRead:k=>blocked&&k===pref+"deferrals"});
  utilities(ui,"What keeps getting in the way?");ui.check("Notice repeated deferrals");
  const newer=JSON.stringify({enabled:true,limit:7,events:[]});saved.set(pref+"deferrals",newer);
  blocked=true;ui.press("Save preference");assert.match(ui.note(),/couldn’t reload/i);
  assert.equal(saved.get(pref+"deferrals"),newer);assert.equal(checks(ui.body,"Notice repeated deferrals")[0].checked,true);
});

test("unavailable capture groups can be retried without replacing saved pairs",()=>{
  const saved=store([task(),row("b")]);let blocked=true;
  const ui=run([],{sharedStore:saved,failRead:k=>blocked&&k===pref+"pairs"});
  utilities(ui,"I already wrote this");assert.doesNotMatch(contents(ui.body),/Compare manually/);
  blocked=false;ui.press("Retry loading");ui.press("Compare manually");ui.press("Keep both separate");
  assert.equal(JSON.parse(saved.get(pref+"pairs"))[0].status,"apart");
});

test("a replaced return time cannot open an old reminder or clear the new record",()=>{
  const rows=[task()];const saved=store(rows);
  const ui=run([],{sharedStore:saved});more(ui,"While I wait");
  ui.press("Set return time");
  const old=JSON.parse(saved.get(pref+"machine"));
  const newer=JSON.stringify({...old,end:old.end+60000});saved.set(pref+"machine",newer);
  ui.press("Make a return reminder");assert.match(contents(ui.body),/Reopen to see the current wait/);
  assert.equal(fields(ui.body,"Time").length,0);
  ui.press("Clear return time");assert.match(ui.note(),/changed in another window/i);
  assert.equal(saved.get(pref+"machine"),newer);
});

test("completion Undo leaves an occurrence and its newly saved confirmation intact",()=>{
  const ui=run([task({bucket:"short",due:today,weeklyRepeat:true})]);
  finish(ui);ui.set("Confirmation (optional)","Synthetic pickup receipt");ui.press("Save confirmation");
  const prior=ui.app.stored(),writes=ui.app.writes.length;
  ui.app.undo();
  assert.deepEqual(ui.app.stored(),prior);assert.equal(ui.app.writes.length,writes);
  assert.match(ui.app.status(),/Clear the confirmation in Done.*before undoing/i);
});

test("Undo does not remove a completed standalone goal step with a saved confirmation",()=>{
  const ui=run([row("g",{bucket:"long",nextStep:"Collect the sample"})]);
  ui.app.tab("Long-term · 1");ui.app.click("Mark next step done");
  ui.app.tab("Done · 1");ui.app.click("Completion details");
  ui.set("Confirmation (optional)","Synthetic goal receipt");ui.press("Save confirmation");
  const prior=ui.app.stored(),writes=ui.app.writes.length;
  ui.app.undo();
  assert.deepEqual(ui.app.stored(),prior);assert.equal(ui.app.writes.length,writes);
  assert.match(ui.app.status(),/Clear the confirmation in Done.*before undoing/i);
});

test("restoring from Done protects a confirmation until it is explicitly cleared",()=>{
  const saved=task({done:true,completedOn:yesterday,confirmation:"Synthetic retained receipt"});
  const ui=run([saved]);ui.app.tab("Done · 1");ui.app.click("Restore");
  assert.deepEqual(ui.app.stored(),[saved]);assert.deepEqual(ui.app.writes,[]);
  assert.match(ui.app.status(),/Clear the confirmation in Done.*before restoring/i);
  ui.app.click("Completion details");ui.press("Clear confirmation");ui.app.click("Restore");
  assert.equal(ui.item().done,false);assert.equal(ui.item().confirmation,undefined);
});

test("unreadable routine progress can be downloaded without resetting the checklist",async()=>{
 const steps=[{id:"keys",text:"Find keys"},{id:"bag",text:"Grab bag"}];
 const broken={name:"Synthetic routine",code:"8484848484848484",steps,run:{steps,events:["done","skip","done"]}};
 const healthy={name:"Other routine",code:"7171717171717171",steps,run:{steps,events:["done"]}};
 const saved=store([]),raw=JSON.stringify([broken,healthy]);saved.set(pref+"routines",raw);
 const ui=run([],{sharedStore:saved});ui.plan("Routines");
 assert.match(contents(ui.body),/Synthetic routine.*Review saved progress/);
 ui.press("Synthetic routine");
 assert.doesNotMatch(contents(ui.body),/Start routine|Step done/);
 ui.press("Download progress recovery copy");
 assert.deepEqual(JSON.parse(await ui.app.downloads.at(-1).text()),broken);
 ui.press("Clear unreadable progress");
 assert.equal(saved.get(pref+"routines"),raw);
 ui.check("Clear only this routine’s unreadable progress");ui.press("Clear unreadable progress");
 assert.deepEqual(JSON.parse(saved.get(pref+"routines")),[{...broken,run:null},healthy]);
 ui.press("Other routine");assert.match(contents(ui.body),/1 of 2 reviewed.*Grab bag/);
});

test("an unrecognized routine action is not treated as a completed step",()=>{
 const steps=[{id:"keys",text:"Find keys"},{id:"bag",text:"Grab bag"}];
 const broken={name:"Synthetic routine",code:"8484848484848484",steps,run:{steps,events:["other action"]}};
 const saved=store([]),raw=JSON.stringify([broken]);saved.set(pref+"routines",raw);
 const ui=run([],{sharedStore:saved});ui.plan("Routines");ui.press("Synthetic routine");
 assert.match(contents(ui.body),/couldn’t read the saved progress/i);
 assert.doesNotMatch(contents(ui.body),/1 of 2 reviewed|Step done/);
 assert.equal(saved.get(pref+"routines"),raw);assert.deepEqual(ui.app.writes,[]);
});

test("clearing unreadable progress never resets a newer run from another tab",()=>{
 const steps=[{id:"keys",text:"Find keys"},{id:"bag",text:"Grab bag"}];
 const broken={name:"Synthetic routine",code:"8484848484848484",steps,run:{steps,events:["other action"]}};
 const saved=store([]);saved.set(pref+"routines",JSON.stringify([broken]));
 const ui=run([],{sharedStore:saved});ui.plan("Routines");ui.press("Synthetic routine");
 ui.check("Clear only this routine’s unreadable progress");
 const latest=JSON.stringify([{...broken,run:{steps,events:["skip"]}}]);saved.set(pref+"routines",latest);
 ui.press("Clear unreadable progress");
 assert.equal(saved.get(pref+"routines"),latest);assert.match(ui.note(),/changed in another window/i);
});

for (const name of ["Import one task","Choose between two","I already wrote this","What keeps getting in the way?","Next time we talk"]) {
  test("More tools Back returns to "+name+" without writes or new state",()=>{
    const ui=run();ui.app.setActive(ui.get("plan"));utilities(ui,name);
    ui.click("back");assert.equal(ui.get("title").textContent,"More tools");
    const launcher=tree(ui.body).find(n=>n.tag==="button" && n.childNodes[0]?.textContent===name);
    assert.equal(launcher.focused,true);
    ui.click("back");assert.equal(ui.get("title").textContent,"Plan my day");
    assert.equal(tree(ui.body).find(n=>n.tag==="button" && n.childNodes[0]?.textContent==="More tools").focused,true);
    ui.click("close");assert.equal(ui.get("plan").focused,true);
    assert.deepEqual(ui.app.writes,[]);
  });
}
test("Back from a conversation carries its More tools launcher through the group list",()=>{
  const ui=run([task({talk:{name:"Sample Person",role:"Ask"}})]);
  utilities(ui,"Next time we talk");ui.press("Sample Person");ui.click("back");ui.click("back");
  assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Next time we talk").focused,true);
  assert.deepEqual(ui.app.writes,[]);
});

test("Back and See all choices restore the comparison shortlist without planning anything",()=>{
  const rows=["a","b","c","d"].map(id=>row(id)),ui=run(rows);
  utilities(ui,"Choose between two");
  for(const id of "abc")ui.check(id);
  ui.press("Compare choices");ui.press("a");ui.click("back");
  assert.deepEqual(["a","b","c","d"].map(id=>checks(ui.body,id)[0].checked),[true,true,true,false]);
  assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.textContent==="Compare choices").focused,true);
  checks(ui.body,"b")[0].checked=false;
  ui.press("Compare choices");ui.press("See all choices");
  assert.deepEqual(["a","b","c","d"].map(id=>checks(ui.body,id)[0].checked),[true,false,true,false]);
  ui.click("back");ui.press("Choose between two");
  assert.deepEqual(["a","b","c","d"].map(id=>checks(ui.body,id)[0].checked),[false,false,false,false]);
  assert.deepEqual(ui.app.writes,[]);
});

test("Identical dictated openings are distinguishable in the shortlist and comparison",()=>{
  const prefix="Same synthetic dictated opening. ".repeat(4);
  const rows=[row("blue",{text:prefix+"\nBring blue."}),row("red",{text:prefix+"\nBring red."})],ui=run(rows);
  utilities(ui,"Choose between two");
  const toggles=tree(ui.body).filter(n=>n.tag==="summary"&&/^Read full text for option [12]$/.test(n.textContent));
  assert.equal(toggles.length,2);
  for(const [i,color] of ["blue","red"].entries()){
    const panel=toggles[i].parentNode;panel.open=true;panel.ontoggle();
    assert.equal(panel.childNodes[1].textContent,rows[i].text);
    const field=tree(ui.body).find(n=>n.className==="qc-check"&&n.childNodes[1].textContent.startsWith("Option "+(i+1)+" · "));
    assert.ok(field);field.childNodes[0].checked=true;
  }
  ui.press("Compare choices");
  assert.match(contents(ui.body),/Option 1.*Option 2/);
  const full=tree(ui.body).filter(n=>n.tag==="summary"&&/^Read full text for option [12]$/.test(n.textContent));
  assert.equal(full.length,2);
  full[1].parentNode.open=true;full[1].parentNode.ontoggle();
  assert.equal(full[1].parentNode.childNodes[1].textContent,rows[1].text);
  assert.deepEqual(ui.app.writes,[]);
});

test("A changed saved task blocks starting a stale comparison",()=>{
  const rows=["a","b","c"].map(id=>row(id)),saved=store(rows),ui=run([],{sharedStore:saved});
  utilities(ui,"Choose between two");ui.check("a");ui.check("b");
  saved.set(key,JSON.stringify([rows[0],{...rows[1],text:"New wording"},rows[2]]));
  ui.press("Compare choices");
  assert.equal(ui.get("title").textContent,"Choose between two");
  assert.match(ui.note(),/changed in another window/i);
  assert.equal(checks(ui.body,"a")[0].checked,true);
  assert.equal(checks(ui.body,"b")[0].checked,true);
  assert.deepEqual(ui.app.writes,[]);
});

test("returning from the last detour preserves the cue if Focus is interrupted again",()=>{
 const rows=[task(),row("b")],saved=store(rows);
 const cue="Page four, blue folder "+"x".repeat(250)+" exact last words";
 let ui=run([],{sharedStore:saved});ui.start();switchTo(ui,"b",cue);
 ui.app.click("Return from a detour");ui.press("Resume previous");
 ui=run([],{sharedStore:saved});
 button(ui.home,"Return from a detour");
 assert.ok(contents(ui.body).includes(cue));
 ui.press("Resume task");
 assert.ok(focus(ui).includes(cue));
 assert.deepEqual(ui.app.stored(),rows);
 ui.app.click("Return from a detour");ui.press("Clear return note");
 assert.doesNotMatch(focus(ui),/Page four, blue folder/);
 assert.equal(saved.has(pref+"trail"),false);
});

test("the final detour cue cannot attach to a replacement task or overwrite a newer cue",()=>{
 const rows=[task(),row("b")],saved=store(rows),key=pref+"trail";
 let ui=run([],{sharedStore:saved});ui.start();switchTo(ui,"b","Original cue");
 ui.app.click("Return from a detour");ui.press("Resume previous");
 ui=run([],{sharedStore:saved});button(ui.home,"Return from a detour");
 const live=JSON.parse(saved.get(key));live.current.line="Newer cue";saved.set(key,JSON.stringify(live));
 ui.press("Clear return note");
 assert.match(ui.note(),/changed in another window/i);
 assert.equal(saved.get(key),JSON.stringify(live));
 saved.set("quick-capture-v1",JSON.stringify([task({created:99}),rows[1]]));
 ui=run([],{sharedStore:saved});button(ui.home,"Return from a detour");
 assert.doesNotMatch(contents(ui.body),/Original cue|Newer cue|Resume task/);
});

test("resuming the last detour with no cue still ends the trail immediately",()=>{
 const saved=store([task(),row("b")]);
 const ui=run([],{sharedStore:saved});ui.start();switchTo(ui,"b","");
 ui.app.click("Return from a detour");ui.press("Resume previous");
 assert.equal(saved.has(pref+"trail"),false);
 assert.match(focus(ui),/Write report/);
});

test("a saved final cue prefills another detour from that task without starting a detour",()=>{
 const rows=[task(),row("b")],saved=store(rows),key=pref+"trail";
 let ui=run([],{sharedStore:saved});ui.start();switchTo(ui,"b","Keep this exact cue");
 ui.app.click("Return from a detour");ui.press("Resume previous");
 const baseline=saved.get(key);
 ui=run([],{sharedStore:saved});ui.start();ui.app.click("Take a detour");
 assert.equal(fields(ui.body,"Return to this step")[0].value,"Keep this exact cue");
 assert.equal(fields(ui.body,"Switch to")[0].value,"");
 assert.equal(saved.get(key),baseline);
 assert.deepEqual(ui.app.writes,[]);
});

test("Focus edits an existing workspace directly and returns to the same control without changing priority",()=>{
 const e=task({workspace:{line:"Old stopping point",link:"https://example.test/checklist"}}),ui=run([e]);
 ui.start();ui.app.click("Edit workspace");
 assert.equal(ui.get("title").textContent,"Open my workspace");
 assert.equal(fields(ui.body,"Where to start")[0].value,"Old stopping point");
 ui.set("Where to start","Open the finished checklist");
 ui.press("Save workspace");
 assert.match(focus(ui),/Open the finished checklist/);
 assert.equal(ui.app.entryNode("qc-edit-focus-workspace").focused,true);
 assert.equal(ui.item().plannedFor,today);
 assert.deepEqual(ui.item().workspace,{line:"Open the finished checklist",link:"https://example.test/checklist",noteId:""});
 assert.equal(ui.app.writes.length,1);
});

test("workspace preview distinguishes references with the same long opening without writing anything",()=>{
 const opening="A shared sample opening ".repeat(8);
 const a=row("same-a",{bucket:"ideas",text:opening+"BLUE binder"}),b=row("same-b",{bucket:"ideas",text:opening+"GREEN binder"});
 const ui=run([task({workspace:{line:"Keep this"}}),a,b]);
 ui.start();ui.app.click("Edit workspace");ui.set("Reference",b.id);
 const preview=tree(ui.body).find(n=>n.id==="qc-workspace-reference-preview");
 assert.match(contents(preview),/GREEN binder/);
 assert.doesNotMatch(contents(preview),/BLUE binder/);
 assert.deepEqual(ui.app.writes,[]);
 ui.click("back");
 assert.equal(ui.app.entryNode("qc-edit-focus-workspace").focused,true);
 assert.equal(ui.item().workspace.noteId,undefined);
});

test("a workspace edit preserves an unavailable idea reference unless the user explicitly removes it",()=>{
 const e=task({workspace:{noteId:"archived"}}),idea=row("archived",{bucket:"ideas",done:true,text:"Archived synthetic idea"});
 const ui=run([e,idea]);ui.start();
 assert.match(focus(ui),/Reference is archived or unavailable/);
 ui.app.click("Edit workspace");assert.equal(fields(ui.body,"Reference")[0].value,"archived");
 ui.set("Where to start","Keep the old reference");
 ui.press("Save workspace");assert.equal(ui.item().workspace.noteId,"archived");
 ui.app.click("Edit workspace");ui.set("Reference","");ui.press("Save workspace");
 assert.equal(ui.item().workspace.noteId,"");assert.doesNotMatch(focus(ui),/Reference is archived or unavailable/);
});

test("clearing a workspace from Focus returns to the Focus heading instead of a removed control",()=>{
 const ui=run([task({workspace:{line:"Draft outline"}})]);ui.start();
 ui.app.click("Edit workspace");ui.press("Clear workspace");
 assert.equal(ui.item().workspace,undefined);
 assert.equal(ui.app.entryNode("qc-edit-focus-workspace"),undefined);
 assert.equal(ui.app.entryNode("focus-task-heading").focused,true);
});
