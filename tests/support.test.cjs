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

test("a paused task reopens at the exact line after a reload, completion and undo",()=>{
  const saved=store([task({startCue:"After work",firstStep:"Open recording"})]);
  let ui=run([],{sharedStore:saved});
  ui.start();
  assert.equal(ui.get("controls").hidden,true);
  ui.app.click("Pause");
  ui.set("Where should you pick this up?","Take B at 02:14");
  ui.press("Save & pause");
  assert.equal(ui.get("dialog").open,false);
  ui=run([],{sharedStore:saved});
  assert.match(contents(ui.home),/Take B at 02:14/);
  button(ui.home,"Resume");
  assert.equal(ui.app.entryNode("focus-task-panel")!==undefined,true);
  assert.equal(ui.item().startCue,"After work");
  assert.equal(ui.item().firstStep,"Open recording");
  ui.app.click("Mark done");
  assert.equal(ui.home.hidden,true);
  ui.app.undo();
  assert.equal(ui.item().checkpoint.note,"Take B at 02:14");
  button(ui.home,"Edit pause");ui.press("Clear note");ui.press("Clear note");
  assert.equal(ui.item().checkpoint,undefined);
});

test("remembering an unexpected close is opt-in, local and forgettable",()=>{
  const saved=store([task()]);
  let ui=run([],{sharedStore:saved});
  ui.start();assert.ok(!saved.has(pref+"last"));
  ui.app.click("Back to Today");
  ui.plan("Display & privacy");
  ui.check("Remember the last task I opened in Focus");
  ui.press("Save preferences");
  ui.start();
  ui=run([],{sharedStore:saved});
  assert.match(contents(ui.home),/Last opened/);
  button(ui.home,"Forget");
  assert.equal(saved.has(pref+"last"),false);
  assert.equal(ui.item().checkpoint,undefined);
});

test("yesterday's task opens outside three full slots and can be finished today",()=>{
  const old=task({plannedFor:yesterday,checkpoint:{note:"Check table",at:+new Date(2026,11,8,23,57)}});
  const rows=[old,...active(3)];
  const ui=run(rows);
  button(ui.home,"Open task");
  assert.equal(ui.app.heading(),"Inbox");
  assert.deepEqual(ui.app.stored(),rows);
  ui.app.tab("Today");
  button(ui.home,"Finish late shift");ui.press("Mark done today");
  assert.equal(ui.item().completedOn,today);
  assert.deepEqual(ui.app.stored().slice(1),rows.slice(1));
});

test("a sheet opened yesterday cannot complete a stale task at midnight",()=>{
  const now=[2026,11,9,23,59];
  const ui=run([task({checkpoint:{note:"later",at:0}})],{now});
  button(ui.home,"Finish late shift");
  now.splice(2,3,10,0,1);
  ui.press("Mark done today");
  assert.match(ui.note(),/day or list changed/);
  assert.equal(ui.item().done,false);
});

test("weekly and monthly repeats keep the series and clear occurrence-specific state",()=>{
  for(const kind of [{weeklyRepeat:true},{monthlyRepeatDay:9}]) {
    const original=task({bucket:"short",due:today,checkpoint:{note:"resume",at:0},...kind});
    const ui=run([original]);
    ui.start();ui.app.click("Mark done");
    const next=ui.app.stored().find(e=>!e.done);
    assert.equal(next.seriesId,"a");
    assert.equal(next.checkpoint,undefined);
    assert.equal(next.plannedFor,undefined);
    ui.app.undo();
    assert.equal(ui.app.stored().length,1);
    assert.deepEqual(ui.item().checkpoint,original.checkpoint);
  }
});

test("parked thoughts support a separate recoverable draft, review and no duplicate entries",()=>{
  const saved=store([task()]);
  let ui=run([],{sharedStore:saved});
  ui.app.jumpToCapture();ui.app.typeDraft("Main draft");
  ui.start();ui.app.click("Park a thought");ui.set("What came to mind?","Buy batteries");
  ui=run([],{sharedStore:saved});
  assert.equal(ui.app.draft(),"Main draft");
  button(ui.home,"Paused & parked");ui.press("Resume parked draft");
  assert.equal(fields(ui.body,"What came to mind?")[0].value,"Buy batteries");
  ui.press("Park in Ideas");
  assert.equal(ui.app.draft(),"Main draft");
  assert.equal(saved.has(pref+"park"),false);
  assert.equal(ui.app.stored()[0].bucket,"ideas");
  ui.start();ui.app.click("Park a thought");ui.set("What came to mind?","Return parcel");ui.press("Park in Inbox");
  assert.ok(ui.app.entryNode("focus-task-panel"));
  ui.app.click("Review parked");ui.press("Mark all reviewed");
  assert.equal(ui.app.stored().filter(e=>e.parkReviewed).length,2);
  assert.equal(ui.app.stored().length,3);
  assert.equal(ui.item().done,false);
});

test("failed saves keep the interruption visible without overwriting a task",()=>{
  const saved=store([task()]);
  const ui=run([],{sharedStore:saved,failPrimary:true});
  ui.start();ui.app.click("Park a thought");ui.set("What came to mind?","unsaved");
  ui.press("Park in Inbox");
  assert.match(ui.note(),/edits are still here/);
  assert.equal(ui.get("dialog").open,true);
  assert.equal(JSON.parse(saved.get(pref+"park")).text,"unsaved");
  assert.deepEqual(ui.app.stored(),[task()]);
});

test("an older tab cannot overwrite a newer entry with a pause note",()=>{
  const saved=store([task()]);
  const ui=run([],{sharedStore:saved});
  ui.start();ui.app.click("Pause");ui.set("Where should you pick this up?","Keep me");
  saved.set(key,JSON.stringify([task({text:"Revised"})]));
  ui.press("Save & pause");
  assert.match(ui.note(),/latest entries/);
  assert.equal(fields(ui.body,"Where should you pick this up?")[0].value,"Keep me");
  assert.equal(ui.item().text,"Revised");
});

test("I'm stuck previews a small move before replacing the first step",()=>{
  const ui=run();
  ui.start();ui.app.click("I’m stuck");ui.press("It feels too big");ui.press("Try this");
  assert.equal(ui.item().firstStep,undefined);
  ui.press("Save first step");
  assert.match(ui.item().firstStep,/draft/);
  assert.equal(ui.item().done,false);
  assert.equal(ui.item().text,"Write report");
  ui.app.click("Task tools");ui.press("Picture it finished");
  ui.set("What will you see when this is done?","Email confirmation");ui.press("Save outcome");
  assert.match(contents(ui.app.entryNode("focus-task-panel")),/Email confirmation/);
  assert.equal(ui.item().done,false);
});

test("What fits via Plan my day preserves rank, shows urgent conflicts and leaves plans unchanged",()=>{
  const rows=[task({estimateMinutes:10,todayRank:1}),row("urgent",{plannedFor:today,due:today,estimateMinutes:18}),
    row("small",{estimateMinutes:5}),row("unknown",{plannedFor:today})];
  const ui=run(rows);
  ui.plan("What fits?");ui.set("Free minutes",18);ui.set("Wrap-up minutes",5);
  assert.match(contents(ui.body),/13 usable minutes/);
  assert.match(contents(ui.body),/Try first Write report/);
  assert.match(contents(ui.body),/Due or overdue outside these matches · 1/);
  assert.match(contents(ui.body),/1 unestimated/);
  assert.doesNotMatch(contents(ui.body),/small/);
  ui.check("Include unplanned tasks");
  assert.match(contents(ui.body),/Other options small/);
  ui.press("Write report");
  assert.ok(ui.app.entryNode("focus-task-panel"));
  assert.deepEqual(ui.app.stored(),rows);
});

test("a last opportunity appears on Today while keeping the future deadline",()=>{
  const ui=run([task({due:"2026-12-13",plannedFor:""})]);
  ui.app.tab("Inbox · 1");ui.tools("a","list");ui.press("Last chance to act");
  ui.set("Last available day",today);ui.set("Closes at","17:00");ui.set("Minutes needed",40);
  ui.press("Save window");ui.app.tab("Today");
  assert.equal(ui.item().due,"2026-12-13");
  assert.match(contents(ui.home),/Start by/);
  button(ui.home,"Write report");ui.press("Clear");assert.equal(ui.item().windowEnd,undefined);
});

test("important dates offer a departure plan even when preparation crosses midnight",()=>{
  const date=row("visit",{bucket:"short",kind:"date",due:"2026-12-10"});
  const ui=run([date]);
  ui.tools("visit","date");ui.press("Plan my departure");
  ui.set("Arrive at","00:15");ui.set("Travel minutes",30);ui.set("Getting ready (minutes)",20);
  ui.press("Save departure");
  assert.equal(ui.item("visit").departure.travel,30);
  assert.equal(ui.item("visit").due,date.due);
  assert.match(contents(ui.home),/Get ready: .*11:25 PM.*Leave by: .*11:45 PM.*Arrive by: .*12:15 AM/);
});

test("Today orders overnight preparation by next live leave time and separates missed departure",()=>{
  const event=(id,at,travel,prep)=>row(id,{bucket:"short",kind:"date",due:"2026-12-10",departure:{at,travel,prep,buffer:0}});
  const rows=[event("Later ferry","00:30",40,30),event("First train","00:10",60,20),event("No evening preparation","09:00",10,5),event("Already missed","00:15",90,0),task()];
  const now=[2026,11,9,22,55],ui=run(rows,{now});
  const lookup=label=>tree(ui.home).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent===label);
  const first=lookup("First train"),before=contents(ui.home);
  assert.match(before,/First train.*Later ferry.*Already missed/);
  assert.doesNotMatch(before,/No evening preparation/);
  assert.match(contents(first),/Get ready: .*10:50 PM.*Leave by: .*11:10 PM.*Arrive by: .*12:10 AM/);
  assert.match(contents(lookup("Already missed")),/Planned leave time passed.*Arrive by: .*12:15 AM/);
  ui.app.setActive(first);
  now[3]=23;now[4]=11;ui.app.tick();
  assert.equal(lookup("First train"),first);
  assert.match(contents(first),/Planned leave time passed.*Arrive by: .*12:10 AM/);
  assert.doesNotMatch(contents(first),/Get ready:/);
  button(ui.home,"First train");
  assert.equal(fields(ui.body,"Arrive at")[0].value,"00:10");
  assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,[]);
});

test("cue and fallback offer the same manual action and preserve dates",()=>{
  const ui=run([task({due:today})]);
  ui.tools();ui.press("When this happens");
  ui.set("Event or routine","I clock out");ui.set("Start with","Open file");
  ui.set("Backup opportunity (optional)","After breakfast");ui.press("Save cue");
  ui.plan("When this happens");ui.press("After breakfast");ui.press("Write report");
  assert.equal(ui.item().due,today);
  assert.match(contents(ui.app.entryNode("focus-task-panel")),/Open file/);
});

test("follow-ups leave the deadline and priority intact and resolve only on request",()=>{
  const ui=run([task({due:yesterday,estimateMinutes:5})]);
  ui.tools();ui.press("Waiting on a reply");
  ui.set("Waiting for","Feedback");ui.set("Check back on",today);
  ui.set("When it arrives, start with (optional)","Read comments");
  assert.match(contents(ui.body),/after the/);
  ui.press("Save follow-up");
  ui.click("fit");assert.match(contents(ui.body),/1 waiting or blocked/);ui.click("close");
  button(ui.home,"Follow up · 1");ui.press("Write report");ui.press("It arrived");
  assert.equal(ui.item().waiting,undefined);
  assert.equal(ui.item().firstStep,"Read comments");
  assert.equal(ui.item().due,yesterday);
  assert.equal(ui.item().plannedFor,today);
});

test("the reminder preview stays private on request and never copies automatically",async()=>{
  const copied=[];
  const ui=run([task()],{clipboard:{writeText:async text=>copied.push(text)}});
  ui.tools();ui.press("Make a reminder");
  ui.set("Day",today);ui.set("Time","11:00");
  assert.equal(ui.get("copy-reminder").disabled,true);
  ui.set("Time","19:00");ui.check("Use a private label instead");
  assert.deepEqual(copied,[]);
  await ui.press("Copy reminder");
  assert.deepEqual(copied,["Check Quick Capture\n2026-12-09 19:00 (local)"]);
  const link=tree(ui.body).find(n=>n.tag==="a");
  assert.ok(link.href.startsWith("shortcuts://"));
  assert.equal(link.hidden,false);
  ui.set("Time","20:00");
  assert.equal(link.hidden,true);
  assert.match(ui.note(),/^$/);
  assert.deepEqual(ui.app.writes,[]);
});

test("manual reminder fallback keeps text selectable if the clipboard is denied",async()=>{
  const ui=run([task()],{clipboard:{writeText:async()=>{throw Error("denied")}}});
  ui.tools();ui.press("Make a reminder");
  ui.set("Day",today);ui.set("Time","15:00");
  await ui.press("Copy reminder");
  assert.match(ui.note(),/manually/);
  assert.ok(fields(ui.body,"Text to copy")[0].selected);
  assert.ok(tree(ui.body).find(n=>n.tag==="a").hidden);
});

test("Fresh start opens a real overdue entry without reorganizing the backlog",()=>{
  const rows=[task(),row("Older",{due:"2026-12-07"}),row("Yesterday",{due:yesterday}),row("Idea",{bucket:"ideas"})];
  const ui=run(rows);
  ui.plan("Fresh start");
  assert.match(contents(ui.body),/Due or overdue · 2/);
  ui.press("Older");
  assert.equal(ui.app.heading(),"Inbox");
  assert.deepEqual(ui.app.stored(),rows);
});

test("the clock survives a reload and time away without completing the task",()=>{
  const saved=store([task()]);
  const now=[2026,11,9,12,0];
  let ui=run([],{sharedStore:saved,now});
  ui.start();ui.app.click("Focus timer");ui.set("Focus minutes",10);ui.press("Start timer");
  assert.match(contents(ui.app.entryNode("qc-clock")),/Focusing/);
  now[4]=8;
  ui=run([],{sharedStore:saved,now});
  assert.match(contents(ui.home),/Wrap up/);
  now[4]=20;ui.app.resume("focus");
  assert.match(contents(ui.home),/Time to stop/);
  assert.equal(ui.item().done,false);
  button(ui.home,"5 min break");
  assert.match(contents(ui.home),/Break/);
  button(ui.home,"End timer");
  assert.equal(saved.has(pref+"timer"),false);
});

test("confirmed durations on Done can suggest a new estimate without applying it silently",()=>{
  const rows=[task({bucket:"short",seriesId:"first",weeklyRepeat:true,due:today}),
    ...["first","second","third"].map((id,i)=>row(id,{done:true,bucket:"short",seriesId:"first",actualMinutes:[10,15,undefined][i]}))];
  const ui=run(rows);
  ui.app.tab("Done · 3");
  ui.app.entryNode("qc-duration-third").onclick();ui.set("Actual minutes worked",80);ui.press("Save time");
  ui.app.tab("Today");
  ui.tools();ui.press("My usual time");
  assert.match(contents(ui.body),/Usually 15 min/);
  assert.equal(ui.item().estimateMinutes,undefined);
  ui.press("Use 15 minutes");
  assert.equal(ui.item().estimateMinutes,15);
});

test("blocked goal steps stay available manually and circular links cannot be saved",()=>{
  const rows=[task({goalId:"g",bucket:"short"}),row("b",{goalId:"g",bucket:"short",plannedFor:today}),row("g",{bucket:"long"})];
  const ui=run(rows);
  ui.tools("b");ui.press("Prerequisite");ui.set("Which step must happen first?","a");ui.press("Save prerequisite");
  ui.tools();ui.press("Prerequisite");ui.set("Which step must happen first?","b");ui.press("Save prerequisite");
  assert.match(ui.note(),/circular/);
  ui.click("close");
  ui.plan("What unlocks the most?");
  assert.match(contents(ui.body),/Write report Unlocks 1/);
  ui.click("close");ui.start();ui.app.click("Mark done");
  ui.plan("What unlocks the most?");
  assert.doesNotMatch(contents(ui.body),/Unlocks 1/);
  assert.equal(ui.item("b").done,false);
});

test("an optional weekly experiment counts skips separately and can be erased",()=>{
  const saved=store([]);
  const ui=run([],{sharedStore:saved});
  ui.plan("Weekly experiment");ui.press("Start experiment");ui.press("Yes");ui.press("Skipped");
  assert.match(contents(ui.body),/After breakfast · 1 yes out of 1 tries · 0 skipped/);
  assert.match(contents(ui.body),/After work · 0 yes out of 0 tries · 1 skipped/);
  ui.press("Undo last entry");ui.press("Delete this experiment");
  assert.equal(saved.has(pref+"trial"),false);
  assert.deepEqual(ui.app.stored(),[]);
});

test("saved voice notes stay intact, suggestions start unchecked, duplicates are recognized",()=>{
  const ui=run([]);
  const raw="Maybe try another voice. Call Sam Friday. Don’t order a mic. Pay bill due tomorrow.";
  ui.app.capture(raw);
  ui.click("review-saved");
  const boxes=checks(ui.body,"Save this part");
  assert.equal(boxes.length,4);
  assert.ok(boxes.every(box=>!box.checked));
  assert.equal(boxes[2].disabled,true);
  assert.deepEqual(fields(ui.body,"Date (optional deadline for Inbox)").map(f=>f.value),["","","","2026-12-10"]);
  ui.press("Save checked parts");
  assert.equal(ui.app.stored().length,1);
  ui.check("Save this part",0);ui.check("Save this part",1);
  ui.set("Wording","Call Sam",1);ui.press("Save checked parts");
  const [idea,action,source]=ui.app.stored();
  assert.equal(idea.bucket,"ideas");
  assert.equal(action.sourceCapture,source.id);
  assert.equal(action.sourceQuote,"Call Sam Friday");
  assert.equal(action.text,"Call Sam");
  assert.equal(action.due,"");
  assert.equal(source.text,raw);
  ui.app.tab("Inbox · 2");ui.tools(source.id,"list");ui.press("Review this note");
  assert.match(contents(ui.body),/Already saved from this note/);
  assert.equal(checks(ui.body,"Save this part").length,2);
});

test("model paste must match the selected text and the original before explicit confirmation",()=>{
  const ui=run([task({text:"Call Sam. Meeting Friday."})]);
  ui.tools();ui.press("Review this note");
  ui.set("Source to copy or shorten","Meeting Friday.");
  ui.set("Paste JSON suggestions",'[{"quote":"Call Sam","kind":"inbox"}]');
  ui.press("Review suggestions");assert.match(ui.note(),/exact quotes/);
  ui.set("Paste JSON suggestions",'[{"quote":"Meeting Friday","kind":"date","due":"2026-01-01"}]');
  ui.press("Review suggestions");
  assert.equal(ui.app.stored().length,1);
  ui.check("Save this part");ui.press("Save checked parts");
  assert.match(ui.note(),/valid date/);
  ui.set("Date (optional deadline for Inbox)","2026-12-11");ui.press("Save checked parts");
  assert.equal(ui.app.stored()[0].kind,"date");
  assert.equal(ui.app.stored()[0].due,"2026-12-11");
});

test("a related idea can be explicitly linked and dismissed inside Focus",()=>{
  const idea=row("idea",{text:"Reference number 2026",bucket:"ideas"});
  const ui=run([task(),idea]);
  ui.tools();ui.press("Related note");ui.set("Always show a specific idea","idea");ui.press("Save link");
  ui.start();assert.match(contents(ui.app.entryNode("focus-task-panel")),/Reference number 2026/);
  ui.app.click("Dismiss");
  assert.doesNotMatch(contents(ui.app.entryNode("focus-task-panel")),/Reference number 2026/);
  assert.deepEqual(ui.item("idea"),idea);
});

test("backup preview identifies pause notes and export excludes device-only data",async()=>{
  const saved=store([row("legacy")]);
  const ui=run([],{sharedStore:saved});
  const paused=task({checkpoint:{note:"Read from page 7",at:0}});
  await ui.app.previewRows([paused,row("legacy",{text:"changed"})]);
  assert.match(ui.get("restore").textContent,/1 open pause note · Write report/);
  ui.app.confirmImport();
  assert.match(contents(ui.home),/Read from page 7/);
  ui.click("quiet");ui.app.exportEntries();
  const exported=JSON.parse(await ui.app.downloads[0].text());
  assert.deepEqual(exported,[row("legacy"),paused]);
  assert.match(ui.get("backup").textContent,/Last export requested/);
  assert.equal(saved.get(pref+"quiet"),"true");
});

test("a malformed optional value cannot hide an otherwise valid entry",()=>{
  const ui=run([task({checkpoint:{at:"yesterday",note:true},waiting:{on:{},day:{}},
    due:today,windowEnd:{day:{toString:false},time:"15:00",cost:35,due:today},needs:"missing"})]);
  ui.start();
  assert.match(contents(ui.app.entryNode("focus-task-panel")),/Write report/);
  ui.app.click("Mark done");
  assert.ok(ui.item().done);
});

test("Compact Today and Quiet view survive reload without reopening old options",()=>{
  const saved=store([task()]);
  let ui=run([],{sharedStore:saved});
  ui.app.entryNode("today-density-toggle").onclick();
  ui=run([],{sharedStore:saved});
  assert.ok(ui.app.entryNode("today-compact-actions-priority-a"));
  assert.ok(!ui.app.entryNode("today-compact-actions-priority-a").open);
  ui.click("quiet");
  ui=run([],{sharedStore:saved});
  assert.equal(ui.get("quiet").textContent,"Quiet view");
  assert.equal(ui.get("quiet").getAttribute("aria-pressed"),"true");
  ui.app.tab("Inbox");
  assert.equal(ui.app.heading(),"Inbox");
  assert.deepEqual(ui.app.stored(),[task()]);
});

test("extending adds time to an active clock and a late shift can end without an earlier pause",()=>{
  const saved=store([task()]);
  const now=[2026,11,9,23,55];
  const ui=run([],{sharedStore:saved,now});
  ui.start();ui.app.click("Focus timer");ui.set("Focus minutes",15);ui.press("Start timer");
  const end=JSON.parse(saved.get(pref+"timer")).end;
  ui.app.click("5 more minutes");
  assert.equal(JSON.parse(saved.get(pref+"timer")).end,end+300000);
  now.splice(2,3,10,0,1);
  ui.app.resume("focus");
  button(ui.home,"Finish late shift");
  ui.press("Mark done today");
  assert.equal(ui.item().completedOn,"2026-12-10");
  assert.equal(saved.has(pref+"timer"),false);
});

test("a reminder during a break leaves an open task, and saving a place ends the clock",()=>{
  const saved=store([task()]);
  const ui=run([],{sharedStore:saved});
  ui.start();ui.app.click("Focus timer");ui.press("Start timer");
  ui.app.click("5 min break");ui.app.click("Back to Today");
  button(ui.home,"Save my place");ui.set("Where should you pick this up?","Check comments");ui.press("Save & pause");
  assert.equal(ui.item().checkpoint.note,"Check comments");
  assert.equal(ui.item().done,false);
  assert.equal(saved.has(pref+"timer"),false);
});

test("repeated phrases within a single review are offered once",()=>{
  const ui=run([task({text:"Call Sam. Call Sam."})]);
  ui.tools();ui.press("Review this note");
  assert.equal(checks(ui.body,"Save this part").length,1);
});

test("an interrupted pause recovers on Today without changing the confirmed note or Inbox draft",async()=>{
  const original=task({checkpoint:{note:"Original line",at:15}});
  const saved=store([original]);
  let ui=run([],{sharedStore:saved});
  ui.app.jumpToCapture();ui.app.typeDraft("Remember the groceries");
  ui.start();ui.app.click("Pause");ui.set("Where should you pick this up?","Look at line 23");
  assert.deepEqual(ui.item(),original);
  ui=run([],{sharedStore:saved});
  assert.match(contents(ui.home),/Original line/);
  button(ui.home,"Resume pause draft");
  assert.equal(fields(ui.body,"Where should you pick this up?")[0].value,"Look at line 23");
  ui.click("close");ui.app.exportEntries();
  assert.deepEqual(JSON.parse(await ui.app.downloads[0].text()),[original]);
  ui.plan("Paused & parked");ui.press("Write report · Draft");
  ui.press("Save pause note");
  assert.equal(ui.item().checkpoint.note,"Look at line 23");
  assert.equal(ui.app.draft(),"Remember the groceries");
  assert.doesNotMatch(contents(ui.home),/Resume pause draft/);
});

test("discarding one pause draft does not clear another or change either task",()=>{
  const rows=[task(),row("b",{text:"Make lunch",plannedFor:today})];
  const saved=store(rows);
  let ui=run([],{sharedStore:saved});
  for(const e of rows){
    ui.app.entryNode("focus-today-"+e.id).onclick();
    ui.app.click("Pause");ui.set("Where should you pick this up?",e.id+" note");
    ui.click("close");ui.app.click("Back to Today");
  }
  ui=run([],{sharedStore:saved});
  button(ui.home,"Pause drafts · 2");ui.press("Make lunch · Draft");ui.press("Discard draft");
  button(ui.home,"Resume pause draft");
  assert.equal(fields(ui.body,"Where should you pick this up?")[0].value,"a note");
  assert.deepEqual(ui.app.stored(),rows);
});

test("a second pause editor cannot silently replace the newer draft",()=>{
  const saved=store([task()]);
  const one=run([],{sharedStore:saved}),two=run([],{sharedStore:saved});
  for(const ui of [one,two]) {ui.start();ui.app.click("Pause");}
  one.set("Where should you pick this up?","Newer draft");
  two.set("Where should you pick this up?","Other tab");two.press("Save & pause");
  assert.match(two.note(),/another tab/i);
  assert.equal(fields(two.body,"Where should you pick this up?")[0].value,"Other tab");
  const reopened=run([],{sharedStore:saved});
  button(reopened.home,"Resume pause draft");
  assert.equal(fields(reopened.body,"Where should you pick this up?")[0].value,"Newer draft");
  assert.equal(reopened.item().checkpoint,undefined);
});

test("an interrupted note on a completed task stays available for copying without reopening it",()=>{
  const saved=store([task()]);
  let ui=run([],{sharedStore:saved});
  ui.start();ui.app.click("Pause");ui.set("Where should you pick this up?","Almost there");
  ui.click("close");ui.app.click("Mark done");
  ui=run([],{sharedStore:saved});
  ui.plan("Paused & parked");ui.press("Write report · Draft");
  assert.equal(fields(ui.body,"Unfinished pause note")[0].value,"Almost there");
  assert.equal(fields(ui.body,"Unfinished pause note")[0].readOnly,true);
  ui.press("Discard draft");
  assert.equal(ui.item().done,true);
  assert.equal(ui.item().checkpoint,undefined);
});

test("a failed pause save preserves the draft through a reload",()=>{
  const saved=store([task()]);
  let ui=run([],{sharedStore:saved,failPrimary:true});
  ui.start();ui.app.click("Pause");ui.set("Where should you pick this up?","Read the last paragraph");ui.press("Save & pause");
  assert.match(ui.note(),/edits are still here/);
  ui=run([],{sharedStore:saved});
  button(ui.home,"Resume pause draft");ui.press("Save pause note");
  assert.equal(ui.item().checkpoint.note,"Read the last paragraph");
});

test("the next saved appointment uses prep time, updates on return and cannot force a priority",()=>{
  const now=[2026,11,9,14,47];
  const date=row("shift",{bucket:"short",kind:"date",due:today,departure:{at:"16:00",travel:25,buffer:10,prep:20}});
  const rows=[task({estimateMinutes:10}),date];
  const ui=run(rows,{now});
  ui.click("fit");
  assert.match(contents(ui.body),/Before shift/);
  ui.set("Time available","event-0");ui.set("Wrap-up minutes",5);
  assert.match(contents(ui.body),/18 min free − 5 min to finish = 13 usable minutes/);
  assert.match(contents(ui.body),/Try first Write report/);
  now[4]=55;ui.app.resume("focus");
  assert.match(contents(ui.body),/5 usable minutes/);
  assert.doesNotMatch(contents(ui.body),/Try first/);
  now[3]=15;now[4]=6;ui.app.resume("focus");
  assert.match(contents(ui.body),/time to get ready/i);
  assert.doesNotMatch(contents(ui.body),/Try first/);
  assert.deepEqual(ui.app.stored(),rows);
});

test("a manual stop time permits tomorrow and offers a minutes override",()=>{
  const ui=run([task({estimateMinutes:5})],{now:[2026,11,9,23,55]});
  ui.plan("What fits?");ui.set("Time available","until");
  ui.set("Stop at","00:08");
  assert.match(contents(ui.body),/stop time has passed/i);
  ui.set("Stop day","2026-12-10");
  assert.match(contents(ui.body),/13 min free/);
  ui.press("20 min");
  assert.equal(fields(ui.body,"Time available")[0].value,"minutes");
  assert.match(contents(ui.body),/20 min free/);
});

test("a closed office is a review link, never a recommendation even with a later deadline",()=>{
  const e=task({estimateMinutes:5,due:"2026-12-13",windowEnd:{day:today,time:"11:00",cost:15,due:"2026-12-13"}});
  const ui=run([e]);
  ui.click("fit");
  assert.match(contents(ui.body),/Window closed/);
  assert.doesNotMatch(contents(ui.body),/Try first/);
  ui.press("Review window · Write report");
  assert.equal(ui.get("title").textContent,"Last chance to act");
  assert.deepEqual(ui.item(),e);
});

test("a closing window with a longer cost explains the actual allowance in matches",()=>{
  const e=task({estimateMinutes:5,due:today,windowEnd:{day:today,time:"18:00",cost:15,due:today}});
  const ui=run([e]);
  ui.click("fit");
  assert.match(contents(ui.body),/1 too long/);
  ui.press("20 min");
  assert.match(contents(ui.body),/15 min including the closing window allowance/);
});

test("a private calendar reminder only exports the chosen time and a generic label",async()=>{
  const rows=[task({text:"Private task title",firstStep:"Private first step",checkpoint:{note:"Private checkpoint",at:0}})];
  const ui=run(rows);
  ui.tools();ui.press("Make a reminder");
  assert.ok(ui.get("calendar").disabled);
  ui.set("Day",today);ui.set("Time","15:05");ui.check("Use a private label instead");
  assert.equal(ui.app.downloads.length,0);
  ui.press("Download calendar file");
  assert.equal(ui.app.downloads.length,1);
  assert.match(ui.app.downloads[0].type,/^text\/calendar/);
  const data=await ui.app.downloads[0].text();
  assert.match(data,/SUMMARY:Check Quick Capture\r\n/);
  assert.doesNotMatch(data,/Private (task|first|checkpoint)/);
  const expected=new Date(2026,11,9,15,5).toISOString().replace(/[-:]/g,"").replace(".000","");
  assert.ok(data.includes("DTSTART:"+expected));
  assert.match(ui.note(),/verify the alert/);
  assert.equal(ui.app.writes.length,0);
  assert.deepEqual(ui.app.stored(),rows);
});

test("a calendar export rechecks the clock before creating a file",()=>{
  const now=[2026,11,9,12,0],ui=run([task()],{now});
  ui.tools();ui.press("Make a reminder");
  ui.set("Day",today);ui.set("Time","12:05");
  now[4]=10;ui.press("Download calendar file");
  assert.equal(ui.app.downloads.length,0);
  assert.match(ui.note(),/future/);
});

test("a departure reminder can use a later milestone without changing the appointment",async()=>{
  const date=row("shift",{bucket:"short",kind:"date",due:today,departure:{at:"16:00",prep:20,travel:25,buffer:10}});
  const ui=run([date]);
  ui.tools("shift","date");ui.press("Make a reminder");
  assert.equal(fields(ui.body,"Time")[0].value,"15:05");
  ui.press("Leave by · 15:25");
  assert.equal(fields(ui.body,"Time")[0].value,"15:25");
  ui.set("Reminder label","Leave for work");
  ui.press("Download calendar file");
  const event=await ui.app.downloads[0].text();
  assert.match(event,/SUMMARY:Leave for work/);
  assert.deepEqual(ui.item("shift"),date);
});

test("a follow-up day can be selected without inventing an alert time or moving the deadline",()=>{
  const e=task({due:"2026-12-15",waiting:{on:"Approval",day:"2026-12-11"}});
  const ui=run([e]);ui.tools();ui.press("Make a reminder");ui.press("Use check-in day");
  assert.equal(fields(ui.body,"Day")[0].value,"2026-12-11");
  assert.equal(fields(ui.body,"Time")[0].value,"");
  assert.ok(ui.get("calendar").disabled);
  assert.deepEqual(ui.item(),e);
});

test("unplanned paused work can resume directly in Focus without replacing Today or Tomorrow",()=>{
 const paused=task({plannedFor:yesterday,due:today,checkpoint:{note:"Read the last two lines",at:0}});
 const rows=[paused,...active(3),row("tomorrow-only",{plannedFor:"2026-12-10"})];
 const ui=run(rows);
 button(ui.home,"Resume in Focus");
 const panel=ui.app.entryNode("focus-task-panel");
 assert.ok(panel);
 assert.match(contents(panel),/Read the last two lines/);
 assert.match(contents(panel),/not a Today priority/i);
 assert.deepEqual(ui.app.stored(),rows);
 assert.deepEqual(ui.app.writes,[]);
 ui.app.click("Back to Today");
 assert.ok(ui.get("resume").focused);
 assert.deepEqual(ui.app.stored(),rows);
});
test("a temporary Focus session can finish and undo the original paused task",()=>{
 const paused=task({plannedFor:yesterday,checkpoint:{note:"Return here",at:0}});
 const ui=run([paused,...active(3)]);
 button(ui.home,"Resume in Focus");
 ui.app.click("Mark done");
 assert.equal(ui.item().done,true);
 assert.equal(ui.item().plannedFor,yesterday);
 assert.equal(ui.app.undoVisible(),true);
 ui.app.undo();
 assert.deepEqual(ui.item(),paused);
 assert.ok(ui.get("resume"));
});
test("compact priority replaces Focus with Resume only when a valid pause note exists",()=>{
 const ui=run([task({checkpoint:{note:"Check line four",at:0}}),row("other",{plannedFor:today})]);
 ui.app.entryNode("today-density-toggle").onclick();
 assert.equal(ui.app.entryNode("focus-today-a").textContent,"Resume");
 assert.equal(ui.app.entryNode("focus-today-other").textContent,"Focus");
 assert.equal(ui.app.entryNode("today-compact-actions-priority-a").open,false);
 ui.start();
 assert.match(contents(ui.app.entryNode("focus-task-panel")),/Check line four/);
 assert.deepEqual(ui.app.writes.filter(k=>k===key),[]);
});
test("Paused & parked can open a second unplanned pause directly without assigning it a priority",()=>{
 const a=task({plannedFor:"",checkpoint:{note:"First note",at:5}});
 const b=row("older",{text:"Other paused task",bucket:"short",checkpoint:{note:"Second note",at:2}});
 const ui=run([a,b,...active(3)]);
 ui.plan("Paused & parked");
 button(ui.body,"Other paused task");
 assert.match(contents(ui.app.entryNode("focus-task-panel")),/Second note/);
 assert.deepEqual(ui.app.stored(),[a,b,...active(3)]);
});
test("an unplanned Focus session expires at midnight without completing or scheduling the task",()=>{
 const now=[2026,11,9,23,59];
 const old=task({plannedFor:yesterday,checkpoint:{note:"Try again",at:0}});
 const ui=run([old],{now});
 button(ui.home,"Resume in Focus");
 now.splice(2,3,10,0,1);
 ui.app.click("Mark done");
 assert.deepEqual(ui.app.stored(),[old]);
 assert.match(ui.app.status(),/new day/);
 assert.equal(ui.app.entryNode("focus-task-panel"),undefined);
});

const listPause=(id,n)=>row(id,{text:"Synthetic pause "+id,checkpoint:{note:"Return to line "+n,at:n}});
test("Focus opened from Paused & parked returns to the exact item in a long list",()=>{
 const list=Array.from({length:15},(_,i)=>listPause("item"+i,i));
 const ui=run(list);
 ui.app.setActive(ui.get("plan"));
 ui.plan("Paused & parked");
 button(ui.body,"Synthetic pause item2");
 ui.app.click("Back to Paused & parked");
 assert.equal(ui.get("dialog").open,true);
 const choice=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Synthetic pause item2");
 assert.ok(choice.focused);
 assert.deepEqual(ui.app.stored(),list);
 ui.click("close");
 assert.equal(ui.get("dialog").open,false);
 assert.ok(ui.get("plan").focused);
});
test("a pause cleared in Focus returns to the paused-work heading, not a different task",()=>{
 const list=[listPause("a",2),listPause("b",1)],ui=run(list);
 ui.plan("Paused & parked");button(ui.body,"Synthetic pause a");
 ui.click("clear-pause");ui.press("Clear note");
 ui.app.click("Back to Paused & parked");
 assert.ok(tree(ui.body).find(n=>n.textContent==="Paused work")?.focused);
 assert.doesNotMatch(contents(ui.body),/Synthetic pause a/);
 assert.match(contents(ui.body),/Synthetic pause b/);
});
test("opening a pause from home keeps Back to Today, without opening the list",()=>{
 const ui=run([listPause("home",5)]);
 button(ui.home,"Resume in Focus");ui.app.click("Back to Today");
 assert.notEqual(ui.get("dialog").open,true);
 assert.ok(ui.get("resume").focused);
});
test("midnight exits an old Focus return to Today rather than reopening its old picker",()=>{
 const now=[2026,11,9,23,59],ui=run([listPause("late",5)],{now});
 ui.plan("Paused & parked");button(ui.body,"Synthetic pause late");
 now.splice(2,3,10,0,1);
 ui.app.click("Back to Paused & parked");
 assert.notEqual(ui.get("dialog").open,true);
 assert.match(ui.app.status(),/new day/);
});
test("completion from paused review keeps Undo on Today and does not reopen the modal",()=>{
 const original=listPause("test",5),ui=run([original]);
 ui.plan("Paused & parked");button(ui.body,"Synthetic pause test");
 ui.app.click("Mark done");
 assert.notEqual(ui.get("dialog").open,true);
 assert.equal(ui.app.undoVisible(),true);
 ui.app.undo();
 assert.deepEqual(ui.item("test"),original);
});

test("What fits can add a missing estimate and recompute without resetting the chosen window",()=>{
 const e=task({due:today,todayRank:2,firstStep:"Open the notes"});
 const ui=run([e]);ui.click("fit");ui.set("Free minutes",20);ui.set("Wrap-up minutes",5);
 const initial=ui.app.writes.length;
 ui.press("Add time estimate");
 assert.equal(ui.app.writes.length,initial);
 ui.set("Estimated minutes",12);ui.press("Save estimate");
 assert.match(contents(ui.body),/15 usable minutes/);
 assert.match(contents(ui.body),/Try first Write report/);
 assert.equal(fields(ui.body,"Free minutes")[0].value,"20");
 assert.deepEqual(ui.item(),{...e,estimateMinutes:12});
});
test("the estimate editor offers only unestimated ready tasks in the chosen scope",()=>{
 const pending=row("pending",{plannedFor:today,waiting:{on:"Report",day:today}});
 const unpicked=row("unpicked",{text:"Sort the receipt"});
 const ui=run([task(),pending,unpicked]);ui.click("fit");ui.press("Add time estimate");
 let options=fields(ui.body,"Task to estimate")[0].childNodes.map(x=>x.value);
 assert.deepEqual(options,["a"]);
 ui.press("Cancel estimate");
 assert.equal(ui.app.writes.length,0);
 ui.check("Include unplanned tasks");ui.press("Add time estimate");
 options=fields(ui.body,"Task to estimate")[0].childNodes.map(x=>x.value);
 assert.deepEqual(options,["a","unpicked"]);
 ui.set("Task to estimate","unpicked");ui.set("Estimated minutes",6);ui.press("Save estimate");
 assert.equal(ui.item("unpicked").estimateMinutes,6);
 assert.equal(ui.item("unpicked").plannedFor,undefined);
});
test("estimate entry rejects invalid minutes and does not change the task",()=>{
 const e=task(),ui=run([e]);ui.click("fit");ui.press("Add time estimate");
 for(const bad of [0,1441,0.5,""]){
  ui.set("Estimated minutes",bad);ui.press("Save estimate");
  assert.match(ui.note(),/whole minutes/i);
  assert.deepEqual(ui.item(),e);
 }
});
test("estimate entry avoids overwriting another tab and retains the typed number",()=>{
 const e=task(),saved=store([e]),ui=run([],{sharedStore:saved});ui.click("fit");ui.press("Add time estimate");
 ui.set("Estimated minutes",8);
 saved.set(key,JSON.stringify([{...e,text:"Newer wording"}]));
 ui.press("Save estimate");
 assert.match(ui.note(),/load latest entries/i);
 assert.equal(fields(ui.body,"Estimated minutes")[0].value,"8");
 assert.deepEqual(ui.item(),{...e,text:"Newer wording"});
});
test("estimate entry preserves typed minutes after a failed write and after midnight",()=>{
 for(const failPrimary of [true,false]){
  const e=task(),now=[2026,11,9,23,59],ui=run([e],{failPrimary,now});ui.click("fit");ui.press("Add time estimate");
  ui.set("Estimated minutes",8);
  if(!failPrimary)now.splice(2,3,10,0,1);
  ui.press("Save estimate");assert.match(ui.note(),/couldn’t save|day or list changed/i);
  assert.equal(fields(ui.body,"Estimated minutes")[0].value,"8");
  assert.deepEqual(ui.item(),e);
 }
});

test("Fresh start puts a due-today obligation ahead of old overdue items, without hiding the count",()=>{
 const rows=[row("Old bill",{due:"2026-11-01"}),row("Today appointment",{kind:"date",bucket:"short",due:today}),row("Yesterday",{due:yesterday}),row("Past event",{kind:"date",bucket:"short",due:yesterday})];
 const ui=run(rows);ui.plan("Fresh start");
 assert.match(contents(ui.body),/Due or overdue · 3.*Today appointment.*Today · Important date/);
 assert.doesNotMatch(contents(ui.body),/Old bill|Past event/);
 ui.press("Today appointment");assert.equal(ui.app.entryNode("entry-Today appointment").focused,true);
 assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start resumes an unplanned paused task in Focus and Back reopens the same review",()=>{
 const rows=[row("a",{text:"Paused work sample",checkpoint:{note:"Resume at the blue mark",at:7}})];
 const ui=run(rows);ui.plan("Fresh start");ui.press("Paused work sample");
 const panel=ui.app.entryNode("focus-task-panel");
 assert.match(contents(panel),/Resume at the blue mark/);
 assert.match(contents(panel),/not a Today priority/);
 ui.app.click("Back to Fresh start");
 assert.match(contents(ui.body),/Paused work sample/);
 assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Paused work sample").focused,true);
 ui.click("close");assert.equal(ui.get("plan").focused,true);
 assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start respects the opt-in fallback for the last task opened",()=>{
 const last=row("last",{text:"Remembered task",firstStep:"Turn to page four"});
 const chosen=row("first",{text:"My manual pick",firstStep:"Set out paper",plannedFor:today});
 for(const [opt,rows,expected] of [[true,[last],/Remembered task.*Turn to page four/],[false,[last],/No deadlines or events due right now/],[true,[last,chosen],/My manual pick.*Set out paper/]]){
  const saved=store(rows);saved.set(pref+"last",JSON.stringify(last.id));saved.set(pref+"remember",JSON.stringify(opt));
  const ui=run([],{sharedStore:saved});ui.plan("Fresh start");assert.match(contents(ui.body),expected);
  if(!opt||rows.length>1)assert.doesNotMatch(contents(ui.body),/Remembered task/);
  assert.deepEqual(ui.app.stored(),rows);
 }
});

test("What fits Back returns directly to Fresh start",()=>{
 const ui=run([task()]);ui.plan("Fresh start");ui.press("Find something short");ui.click("back");
 assert.match(contents(ui.body),/Pick one thing/);
 assert.match(contents(ui.body),/Write report/);
});

test("Fresh start refreshes a stale date choice at midnight instead of opening yesterday’s event",()=>{
 const now=[2026,11,9,23,59],next="2026-12-10";
 const rows=[row("Evening event",{bucket:"short",kind:"date",due:today}),row("Morning event",{bucket:"short",kind:"date",due:next})];
 const ui=run(rows,{now});ui.plan("Fresh start");
 now[2]=10;now[3]=0;now[4]=0;
 ui.press("Evening event");
 assert.match(contents(ui.body),/Morning event.*Important date/);
 assert.doesNotMatch(contents(ui.body),/Evening event/);
 assert.equal(ui.app.heading(),"Today");assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start exposes Load latest entries instead of opening a suggestion changed in another tab",()=>{
 const due=row("overdue",{text:"Original bill",due:yesterday});
 const saved=store([due]);
 const ui=run([],{sharedStore:saved});ui.plan("Fresh start");
 saved.set(key,JSON.stringify([{...due,done:true}]));
 ui.press("Original bill");
 assert.equal(ui.app.heading(),"Today");
 assert.match(ui.note(),/list changed in another window/i);
 ui.click("close");assert.ok(ui.app.refreshVisible());ui.app.refresh();
 ui.plan("Fresh start");assert.doesNotMatch(contents(ui.body),/Original bill/);
 assert.equal(ui.item("overdue").done,true);
});

const following=(id,day,more={})=>row(id,{text:"Reply for "+id,bucket:"short",waiting:{on:"Test reply",day,next:"Open sample"},...more});
const waitingList=ui=>ui.plan("Waiting & follow-ups");
test("follow-up review separates actionable check-ins from future replies",()=>{
 const rows=[following("later","2026-12-12"),following("today",today),following("earlier",yesterday,{due:today}),following("closed",today,{done:true})];
 const ui=run(rows);waitingList(ui);
 const text=contents(ui.body);
 assert.match(text,/Check now · 2.*Reply for earlier.*Due.*Reply for today.*Later · 1.*Reply for later/);
 assert.doesNotMatch(text,/Reply for closed/);
 assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,[]);
});
test("follow-up editor Back restores the exact row without saving unsaved changes",()=>{
 const rows=[following("one",today),following("two",today)];
 const ui=run(rows);waitingList(ui);ui.press("Reply for two");ui.set("Waiting for","Test draft only");
 ui.click("back");
 assert.equal(ui.get("title").textContent,"Waiting & follow-ups");
 assert.equal(ui.get("wait-row-two").focused,true);
 assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,[]);
});
test("marking a reply arrived stays in review and focuses the next check-in",()=>{
 const a=following("one",today,{due:yesterday,plannedFor:today,firstStep:"Previous first step"}),b=following("two",today);
 const ui=run([a,b]);waitingList(ui);ui.press("Reply for one");ui.press("It arrived");
 assert.equal(ui.get("dialog").open,true);assert.equal(ui.get("title").textContent,"Waiting & follow-ups");
 assert.equal(ui.get("wait-row-two").focused,true);
 assert.match(ui.note(),/Ready to start/);
 const {waiting,...old}=a;
 assert.deepEqual(ui.app.stored(),[{...old,firstStep:"Open sample"},b]);
 assert.equal(ui.app.writes.length,1);
});
test("rescheduling a check-in moves the row to Later without shifting its task deadline",()=>{
 const a=following("one",today,{due:today,plannedFor:today}),b=following("two",today);
 const ui=run([a,b]);waitingList(ui);ui.press("Reply for one");
 ui.set("Check back on","2026-12-14");ui.press("Save follow-up");
 assert.match(contents(ui.body),/Check now · 1.*Reply for two.*Later · 1.*Reply for one/);
 assert.equal(ui.get("wait-row-one").focused,true);
 assert.deepEqual(ui.app.stored(),[{...a,waiting:{...a.waiting,day:"2026-12-14"}},b]);
});
test("stopping the last check-in preserves its first step and focuses the empty-list heading",()=>{
 const a=following("only",today,{firstStep:"Keep original"});
 const ui=run([a]);waitingList(ui);ui.press("Reply for only");ui.press("Stop waiting without changing step");
 assert.equal(ui.get("title").textContent,"Waiting & follow-ups");
 assert.equal(ui.get("wait-now-heading").focused,true);
 assert.match(contents(ui.body),/No open follow-ups to check/);
 const {waiting,...old}=a;
 assert.deepEqual(ui.app.stored(),[old]);
});
test("a follow-up changed in another tab isn’t resolved from an old editor",()=>{
 const a=following("one",today),shared=store([a]),ui=run([],{sharedStore:shared});
 waitingList(ui);ui.press("Reply for one");
 const current=[{...a,waiting:{...a.waiting,next:"New cue"}}];shared.set(key,JSON.stringify(current));
 ui.press("It arrived");
 assert.equal(ui.get("title").textContent,"Waiting on a reply");
 assert.equal(ui.app.refreshVisible(),true);
 assert.deepEqual(ui.app.stored(),current);assert.deepEqual(ui.app.writes,[]);
});
test("reopening a follow-up after midnight refreshes Check now before any edit",()=>{
 const now=[2026,11,9,23,59],a=following("overnight","2026-12-10");
 const ui=run([a],{now});waitingList(ui);assert.match(contents(ui.body),/Later · 1/);
 now[2]=10;now[3]=0;now[4]=5;
 ui.press("Reply for overnight");
 assert.equal(ui.get("title").textContent,"Waiting & follow-ups");
 assert.match(contents(ui.body),/Check now · 1.*Reply for overnight/);
 assert.equal(ui.get("wait-row-overnight").focused,true);
 ui.press("Reply for overnight");assert.equal(ui.get("title").textContent,"Waiting on a reply");
 assert.deepEqual(ui.app.writes,[]);
});

test("failed storage keeps the follow-up editor open with the typed check-in date",()=>{
 const a=following("one",today),ui=run([a],{failPrimary:true});
 waitingList(ui);ui.press("Reply for one");ui.set("Check back on","2026-12-14");
 ui.press("Save follow-up");
 assert.equal(ui.get("title").textContent,"Waiting on a reply");
 assert.equal(fields(ui.body,"Check back on")[0].value,"2026-12-14");
 assert.match(ui.note(),/couldn’t save/i);assert.deepEqual(ui.app.stored(),[a]);
});

function focusChain(opts={},rows={}){
 const g=row("g",{bucket:"long",text:"Synthetic goal"});
 const first=row("a",{bucket:"short",goalId:"g",text:"Check the supply list",firstStep:"Open the shelf note",...rows.first});
 const next=row("b",{bucket:"short",goalId:"g",needs:"a",text:"Pick materials",...rows.next});
 const final=row("c",{bucket:"short",goalId:"g",needs:"b",plannedFor:today,todayRank:0,text:"Assemble the model",...rows.final});
 const data=[first,next,final,g],ui=run(opts.sharedStore?[]:data,opts);
 ui.app.entryNode("focus-today-c").onclick();
 return {ui,data,first,next,final};
}
test("Focus can review the earliest available prerequisite and open it without assigning a priority",()=>{
 const {ui,data}=focusChain();
 const panel=ui.app.entryNode("focus-task-panel");
 button(panel,"Review prerequisites");
 assert.equal(ui.get("title").textContent,"Prerequisites");
 assert.match(contents(ui.body),/First available step.*Check the supply list.*Open the shelf note.*Still needed/);
 const rest=tree(ui.body).find(n=>n.tag==="details");assert.ok(rest);rest.open=true;rest.ontoggle();
 assert.match(contents(ui.body),/Still needed.*Pick materials/);
 ui.press("Open first step");
 assert.equal(ui.app.heading(),"Short-term");assert.equal(ui.app.focused("entry-a"),true);
 assert.deepEqual(ui.app.stored(),data);assert.deepEqual(ui.app.writes,[]);
});
test("closing the prerequisite review returns to the selected Focus without a write",()=>{
 const {ui,data}=focusChain();const panel=ui.app.entryNode("focus-task-panel");
 const trigger=tree(panel).find(n=>n.textContent==="Review prerequisites");
 ui.app.setActive(trigger);trigger.onclick();
 ui.click("close");
 assert.equal(trigger.focused,true);
 assert.ok(ui.app.entryNode("focus-task-panel"));
 assert.deepEqual(ui.app.stored(),data);assert.deepEqual(ui.app.writes,[]);
});
test("a prerequisite awaiting a reply is shown as waiting, not ready",()=>{
 const {ui}=focusChain({}, {first:{waiting:{on:"Sample reply",day:today,next:"Review it"}}});
 button(ui.app.entryNode("focus-task-panel"),"Review prerequisites");
 assert.match(contents(ui.body),/Waiting for Sample reply/);
 assert.doesNotMatch(contents(ui.body),/First available step|Open first step/);
 ui.press("Open waiting task");assert.equal(ui.app.focused("entry-a"),true);
});
test("a missing upstream link offers repair on its actual owner without suggesting a ready step",()=>{
 const {ui,data}=focusChain({}, {next:{needs:"missing"}});
 button(ui.app.entryNode("focus-task-panel"),"Review prerequisites");
 assert.match(contents(ui.body),/Review missing or unlinked prerequisite/);
 assert.doesNotMatch(contents(ui.body),/First available step/);
 ui.press("Review link");
 assert.equal(ui.get("title").textContent,"Prerequisite");assert.match(contents(ui.body),/previous link is missing/);
 ui.click("back");assert.equal(ui.get("title").textContent,"Prerequisites");
 assert.deepEqual(ui.app.stored(),data);assert.deepEqual(ui.app.writes,[]);
});
test("an upstream step changed in another tab is not opened from an old prerequisite review",()=>{
 const fixture=focusChain().data,shared=store(fixture),{ui}=focusChain({sharedStore:shared});
 button(ui.app.entryNode("focus-task-panel"),"Review prerequisites");
 const newData=fixture.map(e=>e.id==="a"?{...e,done:true}:e);shared.set(key,JSON.stringify(newData));
 ui.press("Open first step");
 assert.equal(ui.get("title").textContent,"Prerequisites");assert.equal(ui.app.refreshVisible(),true);
 assert.deepEqual(ui.app.stored(),newData);assert.deepEqual(ui.app.writes,[]);
});

test("Focus leaves completed prerequisite links out of the way and previews saved pause cues for an open chain",()=>{
 const cleared=focusChain({}, {next:{done:true}}).ui;
 assert.ok(!cleared.app.entryNode("qc-focus-prerequisites"));
 const {ui}=focusChain({}, {first:{checkpoint:{note:"Review line six",at:123}}});
 button(ui.app.entryNode("focus-task-panel"),"Review prerequisites");
 assert.match(contents(ui.body),/Continue here · Review line six/);
 assert.doesNotMatch(contents(ui.body),/Start with · Open the shelf note/);
 assert.deepEqual(ui.app.writes,[]);
});

test("a pending What fits estimate survives Back and other matching task actions",()=>{
  const e=task(), ui=run([e,row("other",{text:"Read notes",plannedFor:today,estimateMinutes:5})]);
  ui.plan("What fits?");ui.press("Add time estimate");ui.set("Estimated minutes",9);
  ui.click("back");assert.match(ui.note(),/Save or cancel/);
  ui.press("Read notes");assert.match(ui.note(),/Save or cancel/);
  assert.equal(fields(ui.body,"Estimated minutes")[0].value,"9");
  assert.equal(ui.item().estimateMinutes,undefined);
});

test("try without saving shows a temporary first move in Focus without replacing a saved one",()=>{
  const e=task({firstStep:"Open the report",due:today}),ui=run([e]);ui.start();ui.app.click("I’m stuck");ui.press("It feels too big");
  ui.set("Start with","Find the file");ui.press("Try without saving");
  const panel=ui.app.entryNode("focus-task-panel");
  assert.match(contents(panel),/Try for now.*Find the file/);
  assert.match(contents(panel),/Open the report/);
  assert.deepEqual(ui.item(),e);assert.deepEqual(ui.app.writes,[]);
  assert.ok(ui.app.entryNode("focus-task-heading").focused);
  ui.app.click("Stop trying this step");
  assert.doesNotMatch(contents(ui.app.entryNode("focus-task-panel")),/Find the file/);
  assert.match(contents(ui.app.entryNode("focus-task-panel")),/Open the report/);
});

test("an unplanned Inbox trial opens Focus and Back returns to its original control",()=>{
  const e=row("a",{text:"Call garage"}),ui=run([e]);ui.app.tab("Inbox · 1");
  ui.app.click("Clarify");ui.set("Start with","Find the number");ui.press("Try without saving");
  assert.match(contents(ui.app.entryNode("focus-task-panel")),/Find the number.*not a Today priority/i);
  ui.app.click("Back to Inbox");
  assert.equal(ui.app.heading(),"Inbox");
  assert.ok(ui.app.entryNode("qc-clarify-list-a").focused);
  assert.deepEqual(ui.item(),e);assert.deepEqual(ui.app.writes,[]);
});

test("a trial step is not carried into another Focus session or a reloaded app",()=>{
  const e=task(),shared=store([e]),ui=run([],{sharedStore:shared});ui.start();
  ui.app.click("I’m stuck");ui.press("It feels too big");ui.set("Start with","Collect two papers");ui.press("Try without saving");
  ui.app.click("Back to Today");ui.start();
  assert.doesNotMatch(contents(ui.app.entryNode("focus-task-panel")),/Collect two papers/);
  const reload=run([],{sharedStore:shared});reload.start();
  assert.doesNotMatch(contents(reload.app.entryNode("focus-task-panel")),/Collect two papers/);
  assert.deepEqual(reload.item(),e);
});

test("a trial guards the draft against blank input and a stale saved task",()=>{
  const e=task(),shared=store([e]),ui=run([],{sharedStore:shared});ui.start();
  ui.app.click("I’m stuck");ui.press("It feels too big");ui.press("Try without saving");
  assert.match(ui.note(),/Add one concrete move/);
  ui.set("Start with","Collect two papers");
  shared.set(key,JSON.stringify([{...e,done:true}]));
  ui.press("Try without saving");
  assert.match(ui.note(),/load latest entries/i);
  assert.equal(fields(ui.body,"Start with")[0].value,"Collect two papers");
  assert.doesNotMatch(contents(ui.app.entryNode("focus-task-panel")),/Collect two papers/);
});

test("a trial closes at midnight without creating a Today priority or a saved first step",()=>{
  const now=[2026,11,9,23,59],e=task(),ui=run([e],{now});ui.start();
  ui.app.click("I’m stuck");ui.press("It feels too big");ui.set("Start with","Collect two papers");ui.press("Try without saving");
  now.splice(0,5,2026,11,10,0,1);ui.app.resume("visibilitychange");
  assert.equal(ui.app.entryNode("focus-task-panel"),undefined);
  assert.deepEqual(ui.item(),e);
});

test("an unplanned trial uses no priority slot and still allows explicit completion and Undo",()=>{
  const e=row("a",{text:"Call garage"}),rows=[e,...active(3)],ui=run(rows);
  ui.app.tab("Inbox · 4");ui.app.entryNode("qc-clarify-list-a").onclick();ui.set("Start with","Find the number");ui.press("Try without saving");
  assert.deepEqual(ui.app.stored(),rows);
  ui.app.click("Mark done");assert.equal(ui.item().done,true);
  assert.equal(ui.item().firstStep,undefined);
  ui.app.undo();
  assert.deepEqual(ui.app.stored(),rows);assert.equal(ui.app.entryNode("focus-trial-step"),undefined);
});

test("explicitly saving a trial as the first step removes the temporary duplicate",()=>{
  const e=task({firstStep:"Open the report"}),ui=run([e]);ui.start();
  ui.app.click("I’m stuck");ui.press("It feels too big");ui.set("Start with","Find the file");ui.press("Try without saving");
  ui.app.click("I’m stuck");ui.press("It feels too big");assert.equal(fields(ui.body,"Start with")[0].value,"Find the file");
  ui.press("Save first step");
  assert.equal(ui.item().firstStep,"Find the file");
  assert.equal(ui.app.entryNode("focus-trial-step"),undefined);
  assert.match(contents(ui.app.entryNode("focus-task-panel")),/Start with: Find the file/);
});

test("a temporary Focus trial returns to the expanded Inbox and the same older launch control",()=>{
 const rows=Array.from({length:70},(_,i)=>row("older-"+i,{text:"Capture "+i,created:1000-i}));
 const ui=run(rows);ui.app.tab("Inbox · 70");
 ui.app.entryNode("inbox-window-more").onclick();
 ui.app.entryNode("qc-clarify-list-older-51").onclick();
 ui.set("Start with","Collect two papers");ui.press("Try without saving");
 ui.app.click("Back to Inbox");
 assert.equal(ui.app.nodes("article").length,60);
 assert.equal(ui.app.entryNode("qc-clarify-list-older-51").focused,true);
 assert.deepEqual(ui.app.stored(),rows);
 assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start keeps a same-day appointment and a task deadline visible together",()=>{
 const rows=[
  row("appointment",{bucket:"short",kind:"date",text:"Library visit",due:today}),
  row("deadline",{bucket:"short",text:"Send the sample form",due:today,firstStep:"Attach the sample"}),
  row("overdue",{bucket:"short",text:"Old sample task",due:yesterday}),
  row("later",{bucket:"short",kind:"date",text:"Visit tomorrow",due:"2026-12-10"})
 ];
 const ui=run(rows);ui.plan("Fresh start");
 const text=contents(ui.body);
 assert.match(text,/Library visit.*Today · Important date.*Send the sample form.*Due today.*Attach the sample/);
 assert.doesNotMatch(text,/Old sample task|Visit tomorrow/);
 ui.press("Send the sample form");
 assert.equal(ui.app.heading(),"Short-term");
 assert.equal(ui.app.entryNode("entry-deadline").focused,true);
 assert.deepEqual(ui.app.stored(),rows);
});
test("Fresh start shows at most one appointment and one current deadline when several compete",()=>{
 const rows=[
  row("event",{bucket:"short",kind:"date",text:"Lab visit",due:today}),
  row("oldest",{bucket:"short",text:"Oldest deadline",due:"2026-12-06"}),
  row("newer",{bucket:"short",text:"Current deadline",due:today}),
  row("second-event",{bucket:"short",kind:"date",text:"Second appointment",due:today})
 ];
 const ui=run(rows);ui.plan("Fresh start");
 const text=contents(ui.body);
 assert.match(text,/Due or overdue · 4.*Lab visit.*Today · Important date.*Current deadline.*Due today/);
 assert.doesNotMatch(text,/Second appointment|Oldest deadline/);
 assert.deepEqual(ui.app.writes,[]);
});
test("Fresh start does not repeat a selected deadline as a resume suggestion without a pause note",()=>{
 const rows=[row("event",{bucket:"short",kind:"date",text:"Local appointment",due:today}),
  task({text:"File the model plan",due:today})];
 const ui=run(rows);ui.plan("Fresh start");
 const text=contents(ui.body);
 assert.doesNotMatch(text,/Pick up here/);
 assert.equal(text.match(/File the model plan/g)?.length,1);
 assert.deepEqual(ui.app.stored(),rows);
});

test("conflicting pause wording can be recovered after a reload of only that tab",()=>{
  const saved=store([task({checkpoint:{note:"Saved checkpoint",at:15}})]), tabStore=new Map();
  const one=run([],{sharedStore:saved}), two=run([],{sharedStore:saved,tabStore});
  for(const ui of [one,two]){ui.start();ui.app.click("Pause");}
  one.set("Where should you pick this up?","Newest shared draft");
  two.set("Where should you pick this up?","Other tab wording\nLast line");
  assert.match(two.note(),/another tab.*recover/i);
  two.press("Select text to copy");
  assert.equal(fields(two.body,"Where should you pick this up?")[0].focused,true);
  const reopened=run([],{sharedStore:saved,tabStore});
  button(reopened.home,"Recover pause text");
  assert.equal(fields(reopened.body,"Recovered text")[0].value,"Other tab wording\nLast line");
  assert.equal(fields(reopened.body,"Recovered text")[0].readOnly,true);
  assert.equal(reopened.item().checkpoint.note,"Saved checkpoint");
  assert.equal(JSON.parse(saved.get(pref+"pauses"))[0].note,"Newest shared draft");
  const otherTab=run([],{sharedStore:saved});assert.doesNotMatch(contents(otherTab.home),/Recover pause text/);
  reopened.press("Discard recovery copy");
  const again=run([],{sharedStore:saved,tabStore});assert.doesNotMatch(contents(again.home),/Recover pause text/);
  button(again.home,"Resume pause draft");
  assert.equal(fields(again.body,"Where should you pick this up?")[0].value,"Newest shared draft");
});

test("an unreadable pause draft list is never treated as empty for saving",()=>{
  const rows=[task()],saved=store(rows),tabStore=new Map();
  saved.set(pref+"pauses",JSON.stringify([{id:"a",created:0,note:"Existing draft",at:1}]));
  let blocked=true;
  const ui=run([],{sharedStore:saved,tabStore,failRead:k=>blocked&&k===pref+"pauses"});
  ui.start();ui.app.click("Pause");ui.set("Where should you pick this up?","Separate recovery text");ui.press("Save & pause");
  assert.match(ui.note(),/couldn’t read.*drafts/i);
  assert.equal(JSON.parse(saved.get(pref+"pauses"))[0].note,"Existing draft");
  assert.deepEqual(ui.app.stored(),rows);
  blocked=false;
  const reopened=run([],{sharedStore:saved,tabStore});button(reopened.home,"Recover pause text");
  assert.equal(fields(reopened.body,"Recovered text")[0].value,"Separate recovery text");
});

test("a failed pause draft write offers manual copy if same-tab storage also fails",()=>{
  const saved=store([task()]);
  const set=saved.set.bind(saved);saved.set=(k,v)=>{if(k===pref+"pauses")throw Error("quota");return set(k,v)};
  const ui=run([],{sharedStore:saved,failTabDraft:true});
  ui.start();ui.app.click("Pause");ui.set("Where should you pick this up?","Copy before reload");
  assert.match(ui.note(),/copy.*reload/i);
  ui.press("Select text to copy");
  ui.click("close");ui.app.click("Back to Today");button(ui.home,"Recover pause text");
  assert.equal(fields(ui.body,"Recovered text")[0].value,"Copy before reload");
  assert.equal(ui.item().checkpoint,undefined);
});

test("unrelated damaged pause records are retained when editing a valid draft",()=>{
  const saved=store([task()]),invalid=[null,{id:"b",created:0,note:"Unrecognized format",at:"legacy"}];
  saved.set(pref+"pauses",JSON.stringify([...invalid,{id:"a",created:0,note:"Valid draft",at:1}]));
  const ui=run([],{sharedStore:saved});
  button(ui.home,"Resume pause draft");
  assert.equal(fields(ui.body,"Where should you pick this up?")[0].value,"Valid draft");
  ui.set("Where should you pick this up?","Updated draft");
  assert.deepEqual(JSON.parse(saved.get(pref+"pauses")).slice(0,2),invalid);
  ui.press("Save pause note");
  assert.equal(ui.item().checkpoint.note,"Updated draft");
  assert.deepEqual(JSON.parse(saved.get(pref+"pauses")),invalid);
});

test("an ambiguous matching pause record is not overwritten",()=>{
  const saved=store([task()]),rows=[
    {id:"a",created:0,note:"Recovery-worthy original",at:"unknown time"},
    {id:"a",created:0,note:"Another original",at:10}
  ];
  const raw=JSON.stringify(rows);
  saved.set(pref+"pauses",raw);
  const ui=run([],{sharedStore:saved});
  ui.start();ui.app.click("Pause");ui.set("Where should you pick this up?","Separate note");ui.press("Save & pause");
  assert.equal(saved.get(pref+"pauses"),raw);
  assert.equal(ui.item().checkpoint,undefined);
  assert.match(ui.note(),/couldn’t read.*drafts/i);
});

test("Back from a direct Focus I’m stuck menu returns to its opener",()=>{
 const ui=run([task()]);ui.start();
 const opener=ui.get("stuck");ui.app.setActive(opener);
 ui.app.click("I’m stuck");ui.press("It feels too big");
 ui.click("back");assert.equal(ui.get("title").textContent,"I’m stuck");
 ui.click("back");assert.equal(ui.get("dialog").open,false);
 assert.equal(opener.focused,true);
 assert.ok(ui.app.entryNode("focus-task-panel"));
 assert.deepEqual(ui.app.writes,[]);
});

test("a subtool backs up one level to I’m stuck without losing its Task tools origin",()=>{
 const ui=run([task()]);ui.tools();ui.press("I’m stuck");ui.press("I’m unsure what done means");
 ui.click("back");assert.equal(ui.get("title").textContent,"I’m stuck");
 ui.click("back");assert.equal(ui.get("title").textContent,"Task tools");
 assert.deepEqual(ui.app.writes,[]);
});

test("Quiet view keeps its name, pressed state and keyboard focus across both toggles",()=>{
 const ui=run([task()]);
 for(const state of [true,false]){
  assert.equal(ui.get("quiet").textContent,"Quiet view");
  ui.click("quiet");
  assert.equal(ui.get("quiet").textContent,"Quiet view");
  assert.equal(ui.get("quiet").getAttribute("aria-pressed"),String(state));
  assert.equal(ui.get("quiet").focused,true);
 }
});

test("a conflicting parked thought stays separate through a reload and can be parked without deleting the shared draft",()=>{
 const saved=store([task()]),tabStore=new Map();
 const first=run([],{sharedStore:saved}), second=run([],{sharedStore:saved,tabStore});
 for(const ui of [first,second]){ui.start();ui.app.click("Park a thought");}
 first.set("What came to mind?","Thought saved in the other tab");
 second.set("What came to mind?","Keep this separate\nExact second line");
 assert.match(second.note(),/Recover parked thought/i);
 const reloaded=run([],{sharedStore:saved,tabStore});
 button(reloaded.home,"Paused & parked");reloaded.press("Recover parked thought");
 assert.equal(fields(reloaded.body,"What came to mind?")[0].value,"Keep this separate\nExact second line");
 reloaded.press("Park in Ideas");
 assert.equal(reloaded.app.stored()[0].text,"Keep this separate\nExact second line");
 assert.equal(JSON.parse(saved.get(pref+"park")).text,"Thought saved in the other tab");
 const reopened=run([],{sharedStore:saved,tabStore});button(reopened.home,"Paused & parked");
 reopened.press("Resume parked draft");
 assert.equal(fields(reopened.body,"What came to mind?")[0].value,"Thought saved in the other tab");
});

test("a failed parked-draft read is not mistaken for empty storage",()=>{
 const saved=store([task()]),tabStore=new Map(),original=JSON.stringify({id:"a",text:"Original saved draft"});
 saved.set(pref+"park",original);
 const ui=run([],{sharedStore:saved,tabStore,failRead:k=>k===pref+"park"});
 ui.start();ui.app.click("Park a thought");ui.set("What came to mind?","Recoverable new thought");
 assert.equal(saved.get(pref+"park"),original);
 const other=run([],{sharedStore:saved,tabStore});
 button(other.home,"Paused & parked");other.press("Recover parked thought");
 assert.equal(fields(other.body,"What came to mind?")[0].value,"Recoverable new thought");
 other.press("Discard draft");
 assert.equal(saved.get(pref+"park"),original);
 assert.deepEqual(other.app.stored(),[task()]);
});

test("when both storage paths fail the parked editor offers selectable text and retains it until reload",()=>{
 const saved=store([task()]),set=saved.set.bind(saved);saved.set=(k,v)=>{if(k===pref+"park")throw Error("quota");return set(k,v)};
 const ui=run([],{sharedStore:saved,failTabDraft:true});ui.app.jumpToCapture();ui.app.typeDraft("Original Inbox draft");
 ui.start();ui.app.click("Park a thought");ui.set("What came to mind?","Copy before reloading");
 assert.match(ui.note(),/copy.*reload/i);ui.press("Select text to copy");
 assert.equal(fields(ui.body,"What came to mind?")[0].focused,true);
 ui.click("close");ui.app.click("Park a thought");
 assert.equal(fields(ui.body,"What came to mind?")[0].value,"Copy before reloading");
 assert.equal(ui.app.draft(),"Original Inbox draft");
});

test("discarding an older parked editor cannot clear a change saved by another tab",()=>{
 const saved=store([task()]);
 saved.set(pref+"park",JSON.stringify({id:"a",text:"Earlier draft"}));
 const ui=run([],{sharedStore:saved});ui.start();ui.app.click("Park a thought");
 const current=JSON.stringify({id:"a",text:"New shared draft"});saved.set(pref+"park",current);
 ui.press("Discard draft");
 assert.equal(saved.get(pref+"park"),current);
 assert.equal(ui.get("dialog").open,false);
 assert.deepEqual(ui.app.stored(),[task()]);
});

test("a parked recovery does not attach to a replacement that reused the source ID",()=>{
 const original=task({created:11}), saved=store([original]), tabStore=new Map();
 const a=run([],{sharedStore:saved}), b=run([],{sharedStore:saved,tabStore});
 for (const ui of [a,b]){ui.start();ui.app.click("Park a thought");}
 a.set("What came to mind?","Shared");
 b.set("What came to mind?","Recovered elsewhere");
 saved.set(key,JSON.stringify([task({created:12,text:"Replacement task"})]));
 const reopened=run([],{sharedStore:saved,tabStore});
 button(reopened.home,"Paused & parked");reopened.press("Recover parked thought");
 assert.doesNotMatch(contents(reopened.body),/While working on.*Replacement task/);
 reopened.press("Park in Ideas");
 assert.equal(reopened.app.stored()[0].text,"Recovered elsewhere");
 assert.equal(reopened.app.stored()[0].parkedFrom,"focus");
 assert.equal(JSON.parse(saved.get(pref+"park")).text,"Shared");
});

test("Fresh start pairs today's appointment with one overdue task if no task is due today",()=>{
 const rows=[
  row("appointment",{bucket:"short",kind:"date",text:"Sample appointment",due:today}),
  row("overdue",{bucket:"short",text:"Return the sample kit",due:"2026-12-04",firstStep:"Find its case"}),
  row("second",{bucket:"short",text:"Review last week's notes",due:yesterday}),
  row("future",{bucket:"short",text:"Pack the next kit",due:"2026-12-10"})
 ];
 const ui=run(rows); ui.plan("Fresh start");
 const text=contents(ui.body);
 assert.match(text,/Due or overdue · 3.*Sample appointment.*Today · Important date.*Show one overdue task/);
 assert.doesNotMatch(text,/Return the sample kit|Review last week's notes|Pack the next kit/);
 const preview=tree(ui.body).find(n=>n.tag==="details"&&n.childNodes[0].textContent==="Show one overdue task");
 assert.ok(preview);
 preview.open=true;preview.ontoggle();
 assert.match(contents(preview),/Return the sample kit.*Overdue ·.*Find its case/);
 assert.doesNotMatch(contents(preview),/Review last week's notes|Pack the next kit/);
 ui.press("Return the sample kit");
 assert.equal(ui.app.heading(),"Short-term");
 assert.ok(ui.app.entryNode("entry-overdue").focused);
 assert.deepEqual(ui.app.stored(),rows);
 assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start links to the existing visible Today goals without choosing any task",()=>{
 const rows=[row("goal",{bucket:"long",text:"Learn a song",nextStep:"Choose a song"}),
   row("hidden",{bucket:"long",text:"Hidden example",hideGoalPreview:true}),
   row("finished",{bucket:"long",done:true,text:"Completed example"})];
 const ui=run(rows);
 ui.plan("Fresh start");
 assert.doesNotMatch(contents(ui.body),/Hidden example|Completed example|Learn a song/);
 ui.press("See long-term goals");
 assert.equal(ui.get("dialog").open,false);
 assert.equal(ui.app.heading(),"Today");
 assert.equal(ui.app.entryNode("today-goals-heading").focused,true);
 assert.match(contents(ui.app.todaySections()[2]),/Learn a song.*Choose a song/);
 assert.doesNotMatch(contents(ui.app.todaySections()[2]),/Hidden example|Completed example/);
 assert.deepEqual(ui.app.writes,[]);
 const hidden=run(rows.slice(1));hidden.plan("Fresh start");
 assert.doesNotMatch(contents(hidden.body),/See long-term goals/);
});

test("a stale Fresh start goal link asks for the latest entries rather than disclosing a now-hidden preview",()=>{
 const goal=row("goal",{bucket:"long",text:"Sample visible goal",nextStep:"Set aside paper"});
 const saved=store([goal]), ui=run([],{sharedStore:saved});
 ui.plan("Fresh start");
 saved.set(key,JSON.stringify([{...goal,hideGoalPreview:true}]));
 ui.press("See long-term goals");
 assert.match(ui.note(),/Load latest entries/i);
 assert.equal(ui.get("dialog").open,true);
 assert.deepEqual(ui.app.writes,[]);
 ui.click("close");ui.app.refresh();ui.plan("Fresh start");
 assert.doesNotMatch(contents(ui.body),/See long-term goals/);
});

test("opening the optional overdue preview in a stale tab never shows the old task wording",()=>{
 const due=row("dated",{bucket:"short",text:"Old obligation label",due:yesterday});
 const saved=store([due,row("event",{bucket:"short",kind:"date",due:today})]);
 const ui=run([],{sharedStore:saved});
 ui.plan("Fresh start");
 const preview=tree(ui.body).find(n=>n.tag==="details"&&n.childNodes[0].textContent==="Show one overdue task");
 saved.set(key,JSON.stringify([{...due,text:"Changed elsewhere"},row("event",{bucket:"short",kind:"date",due:today})]));
 preview.open=true;preview.ontoggle();
 assert.match(ui.note(),/Load latest entries/i);
 assert.doesNotMatch(contents(preview),/Old obligation label/);
 assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start keeps an overdue Today pick directly available without repeating it in the new disclosure",()=>{
 const ui=run([task({text:"Picked overdue task",due:yesterday,firstStep:"Open the folder"}),
  row("event",{bucket:"short",kind:"date",due:today})]);
 ui.plan("Fresh start");
 const text=contents(ui.body);
 assert.match(text,/Pick up here.*Picked overdue task.*Overdue ·.*Open the folder/);
 assert.equal(text.match(/Picked overdue task/g)?.length,1);
 assert.doesNotMatch(text,/Show one overdue task/);
 assert.deepEqual(ui.app.writes,[]);
});

test("leaving from Pause needs no note and does not write or end the current timer",()=>{
 const rows=[task()],saved=store(rows),ui=run([],{sharedStore:saved});
 ui.start();ui.app.click("Focus timer");ui.press("Start timer");
 const timer=saved.get(pref+"timer");assert.ok(timer);
 ui.app.click("Pause");const before=ui.app.writes.slice();ui.press("Leave Focus without a new note");
 assert.equal(ui.get("dialog").open,false);
 assert.equal(ui.app.entryNode("focus-task-panel"),undefined);
 assert.ok(ui.app.focused("focus-today-a"));
 assert.equal(saved.get(pref+"timer"),timer);
 assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,before);
});

test("leaving from Pause keeps the saved pause, unfinished draft and plans separate",()=>{
 const rows=[task({checkpoint:{note:"Saved place",at:15}}),...active(2)],saved=store(rows),ui=run([],{sharedStore:saved});
 ui.start();ui.app.click("Pause");ui.set("Where should you pick this up?","Separate unfinished thought");
 const before=ui.app.writes.slice();ui.press("Leave Focus without a new note");
 assert.deepEqual(ui.app.stored(),rows);
 assert.equal(JSON.parse(saved.get(pref+"pauses"))[0].note,"Separate unfinished thought");
 assert.deepEqual(ui.app.writes,before);
});

test("optional Pause exit will not dismiss an unsaved draft while its storage is unavailable",()=>{
 const saved=store([task()]),set=saved.set.bind(saved);
 saved.set=(k,v)=>{if(k===pref+"pauses")throw Error("quota");return set(k,v)};
 const ui=run([],{sharedStore:saved,failTabDraft:true});
 ui.start();ui.app.click("Pause");ui.set("Where should you pick this up?","Do not hide this text");
 const before=ui.app.writes.slice();ui.press("Leave Focus without a new note");
 assert.equal(ui.get("dialog").open,true);assert.match(ui.note(),/copy/i);
 assert.equal(fields(ui.body,"Where should you pick this up?")[0].value,"Do not hide this text");
 assert.ok(ui.app.entryNode("focus-task-panel"));assert.deepEqual(ui.app.writes,before);
});

test("optional Pause exit from an Inbox trial restores the original list and focus",()=>{
 const e=row("a",{text:"Call garage"}),ui=run([e]);ui.app.tab("Inbox · 1");
 ui.app.click("Clarify");ui.set("Start with","Try a sample step");ui.press("Try without saving");
 ui.app.click("Pause");ui.press("Leave Focus without a new note");
 assert.equal(ui.app.heading(),"Inbox");
 assert.ok(ui.app.entryNode("qc-clarify-list-a").focused);
 assert.deepEqual(ui.item(),e);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start surfaces tonight's preparation before a tomorrow appointment and returns to the same item",()=>{
 const e=row("trip",{text:"Sample appointment",bucket:"short",kind:"date",due:"2026-12-10",
  departure:{at:"00:30",prep:30,travel:60,buffer:30}});
 const ui=run([e],{now:[2026,11,9,22,15]});ui.plan("Fresh start");
 assert.match(contents(ui.body),/Due or overdue · 0/);
 assert.match(contents(ui.body),/Time window.*Sample appointment.*Get ready.*Leave by/);
 ui.press("Sample appointment");assert.equal(ui.get("title").textContent,"Plan my departure");
 ui.click("back");assert.equal(ui.get("title").textContent,"Fresh start");
 assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Sample appointment").focused,true);
 assert.deepEqual(ui.app.stored(),[e]);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start shows the soonest open time window without turning it into a deadline",()=>{
 const e=row("office",{text:"Sample errand",bucket:"short",due:"2026-12-13",windowEnd:{day:today,time:"18:00",cost:15,due:"2026-12-13"}});
 const later=row("trip",{text:"Later appointment",bucket:"short",kind:"date",due:"2026-12-10",departure:{at:"00:30",prep:30,travel:60,buffer:30}});
 const ui=run([later,e]);ui.plan("Fresh start");
 assert.match(contents(ui.body),/Due or overdue · 0.*Time window.*Sample errand.*Closes/);
 assert.doesNotMatch(contents(ui.body),/Later appointment/);
 ui.press("Sample errand");assert.equal(ui.get("title").textContent,"Last chance to act");
 ui.click("back");assert.match(contents(ui.body),/Sample errand/);
 assert.deepEqual(ui.app.stored(),[later,e]);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start adds timing to visible obligations without repeating the task",()=>{
 const e=task({due:today,windowEnd:{day:today,time:"18:00",cost:15,due:today}});
 const a=row("appt",{text:"Sample event",bucket:"short",kind:"date",due:today,departure:{at:"18:00",prep:30,travel:30,buffer:0}});
 const ui=run([e,a]);ui.plan("Fresh start");const out=contents(ui.body);
 assert.equal(out.match(/Write report/g)?.length,1);assert.match(out,/Write report.*Closes/);
 assert.equal(out.match(/Sample event/g)?.length,1);assert.match(out,/Sample event.*Get ready.*Leave by/);
 assert.doesNotMatch(out,/Time window/);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start checks a time window again before opening it after closing time",()=>{
 const now=[2026,11,9,16,10],e=row("office",{text:"Sample errand",bucket:"short",due:"2026-12-13",
  windowEnd:{day:today,time:"18:00",cost:15,due:"2026-12-13"}});
 const ui=run([e],{now});ui.plan("Fresh start");assert.match(contents(ui.body),/Sample errand/);
 now[3]=18;ui.press("Sample errand");assert.equal(ui.get("title").textContent,"Fresh start");
 assert.doesNotMatch(contents(ui.body),/Sample errand/);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start does not open a time window edited in another tab",()=>{
 const e=row("office",{text:"Sample errand",bucket:"short",due:"2026-12-13",windowEnd:{day:today,time:"18:00",cost:15,due:"2026-12-13"}});
 const sharedStore=store([e]),ui=run([],{sharedStore});ui.plan("Fresh start");
 sharedStore.set(key,JSON.stringify([{...e,windowEnd:undefined}]));
 ui.press("Sample errand");
 assert.equal(ui.get("title").textContent,"Fresh start");
 assert.match(ui.note(),/changed in another window/);assert.deepEqual(ui.app.writes,[]);
});

test("a passed departure cannot hide another actionable Fresh start window",()=>{
 const trip=row("trip",{text:"Past departure",bucket:"short",kind:"date",due:"2026-12-10",departure:{at:"00:30",prep:30,travel:60,buffer:0}});
 const work=row("work",{text:"Open window",bucket:"short",due:"2026-12-13",windowEnd:{day:today,time:"23:55",cost:10,due:"2026-12-13"}});
 const shown=row("appt",{text:"Still on today's calendar",bucket:"short",kind:"date",due:today,departure:{at:"23:55",prep:0,travel:20,buffer:0}});
 const ui=run([trip,work,shown],{now:[2026,11,9,23,40]});ui.plan("Fresh start");
 assert.doesNotMatch(contents(ui.body),/Past departure/);
 assert.match(contents(ui.body),/Still on today's calendar.*Planned leave time passed.*Open window.*Closes/);
 assert.deepEqual(ui.app.writes,[]);
});

test("departure presets export the exact later occurrence when the local hour repeats",async()=>{
 const e=row("night",{text:"Synthetic appointment",bucket:"short",kind:"date",due:"2027-11-07",
  departure:{at:"02:30",prep:0,travel:60,buffer:0}});
 const ui=run([e],{now:[2027,10,7,0,30]});ui.tools("night","date");ui.press("Make a reminder");
 const expected=new Date(2027,10,7,2,30).getTime()-3600000;
 const later=new Date(expected), earlier=new Date(2027,10,7,1,30),repeats=+later!==+earlier;
 if(repeats)assert.match(fields(ui.body,"Text to copy")[0].value,/UTC-05:00/);
 const suffix=repeats?" (UTC-05:00)":"";
 ui.press("Leave by · 01:30"+suffix);
 ui.set("Reminder label","Synthetic departure reminder");
 ui.press("Download calendar file");
 const data=await ui.app.downloads[0].text();
 const iso=d=>d.toISOString().replace(/[-:]/g,"").replace(".000","");
 assert.match(data,new RegExp("DTSTART:"+iso(later)));
 if(repeats){
  ui.set("Time","01:30");assert.match(fields(ui.body,"Text to copy")[0].value,/UTC-04:00/);
  ui.press("Download calendar file");
  assert.match(await ui.app.downloads[1].text(),new RegExp("DTSTART:"+iso(earlier)));
  ui.press("Use second 01:30");
  ui.press("Download calendar file");
  assert.match(await ui.app.downloads[2].text(),new RegExp("DTSTART:"+iso(later)));
 }
 assert.deepEqual(ui.app.stored(),[e]);assert.deepEqual(ui.app.writes,[]);
});

test("a later repeated-hour departure remains selectable after the first occurrence",async()=>{
 const ambiguous=+new Date(2027,10,7,2,30)-3600000!==+new Date(2027,10,7,1,30);
 const e=row("night",{text:"Test late trip",kind:"date",bucket:"short",due:"2027-11-07",departure:{at:"02:30",prep:0,travel:60,buffer:0}});
 const ui=run([e],{now:ambiguous?["2027-11-07T05:45:00Z"]:[2027,10,7,1,0]});
 ui.tools("night","date");ui.press("Make a reminder");
 assert.equal(ui.get("calendar").disabled,false);
 ui.press("Download calendar file");
 const cal=await ui.app.downloads[0].text();
 if(ambiguous)assert.ok(cal.includes("DTSTART:20271107T063000Z"));
 else assert.ok(cal.includes("DTSTART:20271107T013000Z"));
});

test("a departure reminder cannot copy or export a preset after its source changes in another tab",async()=>{
 const e=row("shift",{bucket:"short",kind:"date",due:today,departure:{at:"16:00",prep:20,travel:25,buffer:10}});
 const sharedStore=store([e]),clipboard={calls:0,writeText(){this.calls++;return Promise.resolve();}};
 const ui=run([],{sharedStore,clipboard});ui.tools("shift","date");ui.press("Make a reminder");
 sharedStore.set(key,JSON.stringify([{...e,departure:{...e.departure,at:"17:00"}}]));
 await ui.press("Copy reminder");ui.press("Download calendar file");
 assert.equal(clipboard.calls,0);assert.equal(ui.app.downloads.length,0);
 assert.match(ui.note(),/changed in another window/);assert.deepEqual(ui.app.writes,[]);
});

test("Device data jumps to a backup heading without reading or changing saved data",()=>{
  const rows=[task(),...Array.from({length:30},(_,i)=>row("n-"+i,{text:"Sample note "+i}))];
  const saved=store(rows), tabStore=new Map();
  const ui=run(rows,{sharedStore:saved,tabStore});
  const destination=ui.app.receiptControl("backup-tools-heading");
  const chooser=ui.app.receiptControl("file");
  let opened=0, scrolled=0;
  chooser.click=()=>{opened++};
  destination.scrollIntoView=()=>{scrolled++};
  ui.plan("Display & privacy");
  ui.check("Keep Today compact");
  const before=[...saved], tabBefore=[...tabStore];
  ui.press("Go to backup tools");
  assert.equal(ui.get("dialog").open,false);
  assert.equal(destination.focused,true);
  assert.equal(scrolled,1);
  assert.equal(opened,0);
  assert.equal(ui.app.downloads.length,0);
  assert.deepEqual([...saved],before);
  assert.deepEqual([...tabStore],tabBefore);
  assert.equal(ui.app.heading(),"Today");
  assert.equal(ui.item().plannedFor,today);
});

test("backup navigation preserves the unreadable-storage guard",()=>{
  const ui=run([],{failRead:k=>k===key});
  ui.plan("Display & privacy");
  ui.press("Go to backup tools");
  assert.equal(ui.app.receiptControl("backup-tools-heading").focused,true);
  assert.equal(ui.app.receiptControl("export").disabled,true);
  assert.equal(ui.app.receiptControl("import").disabled,true);
  assert.equal(ui.app.downloads.length,0);
});

test("backup navigation leaves the normal preview and Cancel return intact",async()=>{
  const rows=[task()];
  const ui=run(rows);
  ui.plan("Display & privacy");
  ui.press("Go to backup tools");
  await ui.app.previewRows([row("new-sample")]);
  assert.equal(ui.app.previewOpen(),true);
  ui.app.receiptControl("cancel-import").onclick();
  assert.equal(ui.app.previewOpen(),false);
  assert.equal(ui.app.receiptControl("import").focused,true);
  assert.deepEqual(ui.app.stored(),rows);
});

test("Fresh start offers separate ready queues without repeating a task name or selecting priorities",()=>{
 const rows=[
  row("both",{text:"A synthetic reply and returned note",reviewOn:today,waiting:{on:"Sample response",day:yesterday}}),
  row("returned",{text:"A returned note",reviewOn:yesterday}),
  row("future",{text:"Future note and reply",reviewOn:"2026-12-10",waiting:{on:"Later response",day:"2026-12-10"}}),
  row("finished",{done:true,reviewOn:today,waiting:{on:"Old response",day:today}}),
  row("dated",{bucket:"short",text:"Sample date task",due:today})
 ];
 const ui=run(rows);ui.plan("Fresh start");
 const panel=ui.get("restart-ready");
 assert.equal(Boolean(panel.open),false);
 assert.equal(ui.get("restart-ready-summary").textContent,"Ready to check");
 assert.match(contents(panel),/Follow-ups to check · 1/);
 assert.match(contents(panel),/Review Inbox · 2 · 2 back for review/);
 assert.doesNotMatch(contents(panel),/synthetic reply|Future note/);
 assert.match(contents(ui.body),/Due or overdue · 1/);
 assert.deepEqual(ui.app.stored(),rows);
 assert.equal(ui.app.writes.length,0);
});

test("Fresh start follow-ups reuse Check now, restore Back focus and keep explicit edits in context",()=>{
 const latest=row("ready",{bucket:"short",text:"Check on sample delivery",plannedFor:today,waiting:{on:"Sample reply",day:today}});
 const future=row("future",{bucket:"short",waiting:{on:"Not yet",day:"2026-12-10"}});
 const ui=run([latest,future]);ui.app.setActive(ui.get("plan"));ui.plan("Fresh start");
 ui.press("Follow-ups to check · 1");
 assert.equal(ui.get("title").textContent,"Waiting & follow-ups");
 assert.equal(ui.get("wait-now-heading").focused,true);
 ui.press("Check on sample delivery");
 ui.click("back");
 assert.equal(ui.get("wait-row-ready").focused,true);
 ui.click("back");
 assert.equal(ui.get("title").textContent,"Fresh start");
 assert.equal(ui.get("restart-ready").open,true);
 assert.equal(ui.get("restart-ready-followups").focused,true);
 ui.press("Follow-ups to check · 1");
 ui.press("Check on sample delivery");ui.press("It arrived");
 assert.equal(ui.get("wait-now-heading").textContent,"Check now · 0");
 ui.click("back");
 assert.equal(ui.get("title").textContent,"Fresh start");
 assert.equal(ui.get("restart-ready-summary").textContent,undefined);
 assert.equal(ui.item("ready").plannedFor,today);
 assert.equal(ui.item("ready").waiting,undefined);
});

test("Fresh start opens existing Today Inbox review at the first returned note without writing",()=>{
 const rows=[row("ordinary",{created:30}),row("today",{reviewOn:today,created:20}),row("earlier",{reviewOn:yesterday,created:10})];
 const ui=run(rows);ui.plan("Fresh start");ui.press("Review Inbox · 3 · 2 back for review");
 assert.equal(ui.get("dialog").open,false);
 assert.equal(ui.app.review().open,true);
 assert.equal(ui.app.entryNode("review-entry-earlier").focused,true);
 assert.equal(ui.app.writes.length,0);
 assert.deepEqual(ui.app.stored(),rows);
});

test("Fresh start does not present an empty Ready to check disclosure",()=>{
 const ui=run([row("later",{reviewOn:"2026-12-10",waiting:{on:"Future reply",day:"2026-12-10"}})]);
 ui.plan("Fresh start");assert.doesNotMatch(contents(ui.body),/Ready to check/);
});

test("Fresh start guards stale ready links and refreshes them after midnight",()=>{
 const saved=store([row("current",{reviewOn:today}),row("next",{reviewOn:"2026-12-10"})]);
 const now=[2026,11,9,23,59];const ui=run([],{sharedStore:saved,now});
 ui.plan("Fresh start");now[2]=10;now[3]=0;
 ui.press("Review Inbox · 1 · 1 back for review");
 assert.equal(ui.get("title").textContent,"Fresh start");
 assert.equal(ui.get("restart-ready-summary").focused,true);
 assert.equal(ui.get("restart-ready").open,true);
 assert.match(contents(ui.body),/Review Inbox · 2 · 2 back for review/);
 saved.set(key,JSON.stringify([]));
 ui.press("Review Inbox · 2 · 2 back for review");
 assert.equal(ui.get("dialog").open,true);
 assert.match(ui.note(),/list changed in another window/);
 assert.equal(ui.app.writes.length,0);
});

test("Plan my day puts Fresh start first, without hiding other planning tools",()=>{
 const ui=run([task()]);ui.click("plan");
 const labels=ui.body.childNodes.filter(n=>n.tag==="button").map(n=>n.childNodes[0].textContent);
 assert.deepEqual(labels,["Fresh start","What fits?","Routines","More tools","When this happens",
  "Waiting & follow-ups","What unlocks the most?","Paused & parked","Weekly experiment","Display & privacy"]);
 assert.equal(ui.get("start-menu").childNodes[0].childNodes[0].textContent,"Dates, goals and follow-ups");
 assert.equal(ui.app.writes.length,0);
});

test("Back restores the Fresh start launcher before Close returns to Today",()=>{
 const ui=run([task()]);ui.app.setActive(ui.get("plan"));
 ui.plan("Fresh start");ui.click("back");
 assert.equal(ui.get("title").textContent,"Plan my day");
 assert.equal(ui.get("start-menu").focused,true);
 ui.click("close");
 assert.equal(ui.get("plan").focused,true);
 assert.equal(ui.item().plannedFor,today);
 assert.equal(ui.app.writes.length,0);
});

test("Back from a closing-window preview restores the exact What fits controls and row",()=>{
 const e=task({estimateMinutes:5,due:"2026-12-13",windowEnd:{day:today,time:"11:00",cost:15,due:"2026-12-13"}});
 const ui=run([e]);ui.click("fit");ui.set("Free minutes","21");ui.set("Wrap-up minutes","4");ui.check("Include unplanned tasks");
 ui.press("Review window · Write report");ui.click("back");
 assert.equal(ui.get("title").textContent,"What fits?");
 assert.equal(String(fields(ui.body,"Free minutes")[0].value),"21");
 assert.equal(String(fields(ui.body,"Wrap-up minutes")[0].value),"4");
 assert.equal(checks(ui.body,"Include unplanned tasks")[0].checked,true);
 const launcher=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Review window · Write report");
 assert.equal(launcher.focused,true);
 assert.deepEqual(ui.item(),e);
 assert.equal(ui.app.writes.length,0);
});

test("Back from Start smaller returns to What fits before the original parent",()=>{
 const e=task({estimateMinutes:40});
 const ui=run([e]);ui.plan("What fits?");ui.set("Free minutes","8");
 ui.press("Start smaller");assert.equal(ui.get("title").textContent,"One small move");
 ui.click("back");
 assert.equal(ui.get("title").textContent,"What fits?");
 assert.equal(String(fields(ui.body,"Free minutes")[0].value),"8");
 assert.ok(tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Start smaller").focused);
 ui.click("back");assert.equal(ui.get("title").textContent,"Plan my day");
 assert.deepEqual(ui.item(),e);
});

test("What fits returns focus to Time available when the reviewed option disappears",()=>{
 const now=[2026,11,9,12,0];
 const e=task({estimateMinutes:5,due:today,windowEnd:{day:today,time:"11:00",cost:15,due:today}});
 const ui=run([e],{now});ui.click("fit");ui.press("Review window · Write report");
 now[2]=10;ui.click("back");
 assert.equal(ui.get("title").textContent,"What fits?");
 assert.equal(fields(ui.body,"Time available")[0].focused,true);
 assert.equal(ui.app.writes.length,0);
});

const visibleWaitRow=(ui,id)=>ui.body.childNodes.find(n=>n.id==="qc-wait-row-"+id);
test("a large follow-up list opens bounded and expands each group independently",()=>{
 const rows=[...Array.from({length:250},(_,i)=>following("now-"+i,today)),
  ...Array.from({length:250},(_,i)=>following("later-"+i,"2026-12-22"))];
 const ui=run(rows);waitingList(ui);
 const visible=()=>[0,19,20,39,40,249].map(i=>Boolean(visibleWaitRow(ui,"now-"+i)));
 assert.deepEqual(visible(),[true,true,false,false,false,false]);
 assert.equal(ui.get("wait-now-heading").textContent,"Check now · 250");
 assert.equal(ui.get("wait-later-heading").textContent,"Later · 250");
 assert.equal(visibleWaitRow(ui,"later-20"),undefined);
 ui.click("wait-more-now");
 assert.deepEqual(visible(),[true,true,true,true,false,false]);
 assert.equal(ui.get("wait-row-now-20").focused,true);
 assert.equal(visibleWaitRow(ui,"later-20"),undefined);
 ui.press("Reply for now-21");ui.click("back");
 assert.equal(ui.get("wait-row-now-21").focused,true);
 assert.equal(Boolean(visibleWaitRow(ui,"now-39")),true);
 ui.click("wait-more-later");
 assert.equal(ui.get("wait-row-later-20").focused,true);
 assert.equal(visibleWaitRow(ui,"now-40"),undefined);assert.deepEqual(ui.app.writes,[]);
});

test("a rescheduled follow-up far down Later opens in place without loading that whole group",()=>{
 const a=following("reschedule",today,{due:today,plannedFor:today});
 const future=Array.from({length:58},(_,i)=>following("future-"+i,"2026-12-15"));
 const ui=run([a,...future]);waitingList(ui);ui.press("Reply for reschedule");
 ui.set("Check back on","2026-12-30");ui.press("Save follow-up");
 assert.equal(ui.get("wait-row-reschedule").focused,true);
 assert.equal(visibleWaitRow(ui,"future-20"),undefined);
 assert.equal(ui.item(a.id).due,today);assert.equal(ui.item(a.id).plannedFor,today);
 assert.equal(ui.item(a.id).waiting.day,"2026-12-30");
 assert.equal(ui.app.writes.length,1);
 ui.click("wait-more-later");assert.equal(ui.get("wait-row-future-20").focused,true);
});

test("expanding an old follow-up group refreshes the day before revealing more rows",()=>{
 const now=[2026,11,9,23,59];
 const rows=Array.from({length:22},(_,i)=>following("tomorrow-"+i,"2026-12-10"));
 const ui=run(rows,{now});waitingList(ui);
 assert.equal(ui.get("wait-later-heading").textContent,"Later · 22");
 now.splice(0,5,2026,11,10,0,1);
 ui.click("wait-more-later");
 assert.equal(ui.get("wait-now-heading").textContent,"Check now · 22");
 assert.match(ui.note(),/day changed/i);
 assert.equal(visibleWaitRow(ui,"tomorrow-20"),undefined);
 assert.deepEqual(ui.app.writes,[]);
});

const parked=(id,more={})=>row(id,{text:"Synthetic parked "+id,parkedFrom:"a",...more});
const parkedChoice=(ui,text)=>tree(ui.body).find(e=>e.tag==="button"&&e.childNodes[0]?.textContent===text);
test("opening one parked thought previews the complete wording, then Back returns to that exact row",()=>{
 const a=parked("one",{text:"Synthetic first line\n"+ "More wording ".repeat(25)+"Final line"});
 const ui=run([task(),a,parked("two")]);ui.plan("Paused & parked");
 const choice=tree(ui.body).find(e=>e.tag==="button"&&e.childNodes[0]?.textContent?.startsWith("Synthetic first line"));choice.onclick();
 assert.equal(ui.get("title").textContent,"Parked thought");
 assert.ok(tree(ui.body).some(n=>n.textContent===a.text));
 ui.click("back");assert.equal(ui.get("title").textContent,"Paused & parked");
 assert.equal(tree(ui.body).find(e=>e.tag==="button"&&e.childNodes[0]?.textContent?.startsWith("Synthetic first line")).focused,true);
 assert.deepEqual(ui.app.writes,[]);
});
test("reviewing one parked idea keeps the others and the original Focus task",()=>{
 const one=parked("one",{bucket:"ideas",due:"2026-12-12"}),two=parked("two",{plannedFor:"2026-12-10"});
 const ui=run([task(),one,two]);ui.start();ui.app.click("Review parked");ui.press(one.text);ui.press("Mark this reviewed");
 assert.deepEqual(ui.item("one"),{...one,parkReviewed:true});
 assert.deepEqual(ui.item("two"),two);assert.equal(ui.get("title").textContent,"Paused & parked");
 assert.equal(parkedChoice(ui,two.text).focused,true);
 assert.equal(ui.app.entryNode("focus-task-panel")!==undefined,true);
 assert.ok(tree(ui.body).some(n=>n.textContent==="Mark all reviewed"));
});
test("reviewing the last parked thought focuses its section instead of an unrelated task",()=>{
 const one=parked("one"),ui=run([task(),one]);ui.plan("Paused & parked");
 ui.press(one.text);ui.press("Mark this reviewed");
 assert.equal(tree(ui.body).find(n=>n.textContent==="Parked thoughts · 0").focused,true);
 assert.equal(ui.app.stored().length,2);
});
test("a parked thought can be opened in its regular list without marking it reviewed",()=>{
 const note=parked("one",{bucket:"ideas"}),ui=run([task(),note]);ui.plan("Paused & parked");
 ui.press(note.text);ui.press("Open saved note");
 assert.equal(ui.app.heading(),"Ideas");assert.equal(ui.get("dialog").open,false);
 assert.deepEqual(ui.item("one"),note);assert.deepEqual(ui.app.writes,[]);
});
test("a stale single-review action cannot stamp another tab’s changed data",()=>{
 const original=parked("one"),data=[task(),original],saved=store(data),ui=run([],{sharedStore:saved});
 ui.plan("Paused & parked");ui.press(original.text);
 const latest=[data[0],{...original,text:"Updated elsewhere"}];saved.set(key,JSON.stringify(latest));
 ui.press("Mark this reviewed");
 assert.deepEqual(ui.app.stored(),latest);assert.equal(ui.app.refreshVisible(),true);
 assert.match(ui.note(),/another window/i);assert.equal(ui.get("title").textContent,"Parked thought");
});
test("a failed review save retains the parked thought and its full wording",()=>{
 const note=parked("one"),ui=run([task(),note],{failPrimary:true});ui.plan("Paused & parked");ui.press(note.text);
 ui.press("Mark this reviewed");assert.deepEqual(ui.item("one"),note);
 assert.equal(ui.get("title").textContent,"Parked thought");assert.match(ui.note(),/couldn’t save/i);
 assert.ok(tree(ui.body).some(n=>n.textContent===note.text));
});
test("reviewing a parked thought keeps the earlier task completion Undo available",()=>{
 const note=parked("one"),ui=run([task(),note]);ui.start();ui.app.click("Mark done");
 assert.equal(ui.app.undoVisible(),true);
 ui.plan("Paused & parked");ui.press(note.text);ui.press("Mark this reviewed");
 assert.equal(ui.app.undoVisible(),true);ui.app.undo();
 assert.equal(ui.item().done,false);assert.equal(ui.item("one").parkReviewed,true);
});

test("What fits starts an unplanned match in Focus despite a full Today plan and returns to the exact match",()=>{
 const small=row("small",{bucket:"short",text:"Put sample away",estimateMinutes:5,plannedFor:"2026-12-10"});
 const rows=[...active(3),small],ui=run(rows);
 ui.get("fit").onclick();ui.set("Free minutes",9);ui.set("Wrap-up minutes",3);
 ui.check("Include unplanned tasks");
 ui.press(small.text);
 assert.match(contents(ui.app.entryNode("focus-task-panel")),/Put sample away/);
 assert.match(contents(ui.app.entryNode("focus-task-panel")),/not a Today priority/);
 assert.deepEqual(ui.app.stored(),rows);
 ui.app.click("Back to What fits?");
 assert.equal(ui.get("title").textContent,"What fits?");
 assert.equal(fields(ui.body,"Free minutes")[0].value,"9");
 assert.equal(fields(ui.body,"Wrap-up minutes")[0].value,"3");
 assert.equal(checks(ui.body,"Include unplanned tasks")[0].checked,true);
 const match=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent===small.text);
 assert.ok(match.focused);
 assert.deepEqual(ui.app.writes,[]);
});

test("What fits Focus still refuses a stale match and never starts a replaced entry",()=>{
 const small=row("small",{bucket:"short",text:"Put sample away",estimateMinutes:5}),sharedStore=store([small]);
 const ui=run([small],{sharedStore});
 ui.get("fit").onclick();ui.check("Include unplanned tasks");
 sharedStore.set(key,JSON.stringify([{...small,created:small.created+1,text:"New task"}]));
 ui.press(small.text);
 assert.match(ui.note(),/changed in another window/);
 assert.equal(ui.app.entryNode("focus-task-panel"),undefined);
 assert.deepEqual(ui.app.writes,[]);
});

test("What fits preserves the Plan my day Back route after a Focus round trip",()=>{
 const picked=task({estimateMinutes:4}),ui=run([picked]);
 ui.plan("What fits?");ui.press(picked.text);
 ui.app.click("Back to What fits?");
 ui.click("back");
 assert.equal(ui.get("title").textContent,"Plan my day");
 assert.deepEqual(ui.app.stored(),[picked]);assert.deepEqual(ui.app.writes,[]);
});

test("finishing a What fits task can be undone without adding it to either plan",()=>{
 const small=row("small",{bucket:"short",text:"Put sample away",estimateMinutes:5}),ui=run([small]);
 ui.get("fit").onclick();ui.check("Include unplanned tasks");ui.press(small.text);
 ui.app.click("Mark done");assert.equal(ui.item("small").done,true);
 assert.ok(ui.app.undoVisible());ui.app.undo();
 assert.deepEqual(ui.app.stored(),[small]);
 assert.ok(ui.app.nodes("h3").includes("My priorities · 0/3"));
});

test("Fresh start brings an ordinary capture to the existing Review Inbox without changing any plan",()=>{
 const note=row("ordinary",{text:"Synthetic everyday capture"});
 const rows=[note,row("later",{reviewOn:"2026-12-10"}),row("picked",{plannedFor:today}),row("done",{done:true})];
 const ui=run(rows);ui.plan("Fresh start");
 assert.equal(ui.get("restart-ready-summary").textContent,"Ready to check");
 ui.press("Review Inbox · 1");
 assert.equal(ui.get("dialog").open,false);
 assert.equal(ui.app.review().open,true);
 assert.equal(ui.app.entryNode("review-entry-ordinary").focused,true);
 assert.deepEqual(ui.app.reviewTitles(),[note.text]);
 assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start and Today share one count with returned notes as a subset",()=>{
 const rows=[row("old",{reviewOn:yesterday}),row("new"),row("snoozed",{reviewOn:"2026-12-11"}),row("picked",{reviewOn:today,plannedFor:today})];
 const ui=run(rows),label="Review Inbox · 2 · 1 back for review";
 ui.plan("Fresh start");
 assert.equal(ui.get("restart-ready-inbox").textContent,label);
 ui.press(label);
 assert.equal(ui.app.entryNode("review-inbox-summary").textContent,label);
 assert.deepEqual(ui.app.reviewTitles(),["old","new"]);
 assert.deepEqual(ui.app.writes,[]);
});

test("What fits reveals exact wording before starting either of two clipped matches",()=>{
 const head="Synthetic shared dictated wording ".repeat(4);
 const a=row("clip-a",{bucket:"short",text:head+"\nUse the blue folder",estimateMinutes:5});
 const b=row("clip-b",{bucket:"short",text:head+"\nUse the red folder",estimateMinutes:5});
 const other=row("distinct",{bucket:"short",text:"Unique task",estimateMinutes:5});
 const ui=run([a,b,other]);ui.get("fit").onclick();ui.check("Include unplanned tasks");
 const previews=tree(ui.body).filter(n=>n.tag==="details"&&n.className==="qc-fit-note");
 assert.equal(previews.length,2);
 assert.deepEqual(previews.map(n=>n.childNodes[0].textContent),["Read full note · Match 1","Read full note · Match 2"]);
 assert.deepEqual(previews.map(n=>n.childNodes[1].textContent).sort(),[a.text,b.text].sort());
 assert.ok(previews.every(n=>!n.open));
 assert.deepEqual(ui.app.writes,[]);
 const red=previews.find(n=>n.childNodes[1].textContent===b.text);
 red.open=true;
 const start=red.parentNode.childNodes.find(n=>n.tag==="button");
 start.onclick();
 assert.match(contents(ui.app.entryNode("focus-task-panel")),/Use the red folder/);
 ui.app.click("Back to What fits?");
 const restored=tree(ui.body).find(n=>n.className==="qc-fit-note"&&n.childNodes[1].textContent===b.text);
 assert.equal(restored.open,true);
 assert.deepEqual(ui.app.writes,[]);
});

test("What fits leaves exact duplicate text and distinct titles as direct actions",()=>{
 const a=row("same1",{bucket:"short",text:"Repeated text",estimateMinutes:5});
 const b=row("same2",{bucket:"short",text:a.text,estimateMinutes:5});
 const ui=run([a,b]);ui.get("fit").onclick();ui.check("Include unplanned tasks");
 assert.equal(tree(ui.body).filter(n=>n.className==="qc-fit-note").length,0);
 assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start discloses the rest of today's dates and deadlines without overdue or future items",()=>{
 const rows=[
  row("first-date",{bucket:"short",kind:"date",due:today,text:"First commitment"}),
  row("second-date",{bucket:"short",kind:"date",due:today,text:"Second commitment"}),
  row("first-task",{due:today,text:"First deadline"}),
  row("second-task",{due:today,text:"Second deadline",firstStep:"Open the synthetic checklist"}),
  row("late",{due:yesterday,text:"Old obligation"}),
  row("later",{due:"2026-12-10",text:"Future obligation"})
 ];
 const ui=run(rows);ui.plan("Fresh start");
 const disclosure=ui.get("restart-due-more");
 assert.equal(disclosure.childNodes[0].textContent,"More due today · 2");
 assert.doesNotMatch(contents(disclosure),/Second commitment|Second deadline/);
 disclosure.open=true;disclosure.ontoggle();
 assert.match(contents(disclosure),/Second commitment.*Important date.*Second deadline.*Open the synthetic checklist/s);
 assert.doesNotMatch(contents(disclosure),/First commitment|First deadline|Old obligation|Future obligation/);
 ui.press("Second deadline");assert.equal(ui.app.heading(),"Inbox");
 assert.equal(ui.app.entryNode("entry-second-task").focused,true);
 assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start's extra same-day list is bounded and links to the original dates list",()=>{
 const ui=run(Array.from({length:12},(_,i)=>row("due"+i,{due:today,text:"Deadline sample "+(i+1)})));
 ui.plan("Fresh start");const disclosure=ui.get("restart-due-more");
 assert.equal(disclosure.childNodes[0].textContent,"More due today · 11");
 disclosure.open=true;disclosure.ontoggle();
 assert.equal(tree(disclosure).filter(n=>n.tag==="button").length,7);
 disclosure.open=false;disclosure.ontoggle();assert.equal(disclosure.childNodes[1].childNodes.length,0);
 disclosure.open=true;disclosure.ontoggle();
 ui.press("See all in Deadlines & dates");
 assert.equal(ui.app.entryNode("today-deadlines-heading").focused,true);
 assert.deepEqual(ui.app.writes,[]);
});

test("more due today never duplicates Pick up here and refuses stale wording",()=>{
 const e=row("second",{due:today,text:"Second deadline"}),a=row("first",{due:today,text:"First deadline"});
 const rows=[a,e,task({text:"Today pick",due:today})],sharedStore=store(rows),ui=run([],{sharedStore});
 ui.plan("Fresh start");const disclosure=ui.get("restart-due-more");
 assert.equal(disclosure.childNodes[0].textContent,"More due today · 1");
 sharedStore.set(key,JSON.stringify([a,{...e,text:"Changed elsewhere"},rows[2]]));
 disclosure.open=true;disclosure.ontoggle();
 assert.match(ui.note(),/Load latest entries/i);
 assert.doesNotMatch(contents(disclosure),/Second deadline|Today pick/);
 assert.deepEqual(ui.app.writes,[]);
});

test("after midnight a more-due toggle refreshes instead of showing yesterday's wording",()=>{
 const now=[2026,11,9,23,59],ui=run([row("a",{due:today}),row("b",{due:today,text:"Earlier synthetic deadline"})],{now});
 ui.plan("Fresh start");const disclosure=ui.get("restart-due-more");now[2]=10;now[3]=0;
 disclosure.open=true;disclosure.ontoggle();
 assert.doesNotMatch(contents(ui.body),/More due today|Earlier synthetic deadline/);
 assert.deepEqual(ui.app.writes,[]);
});

test("Back to Fresh start returns to the exact extra obligation and reopens the disclosure",()=>{
 const rows=[row("day1",{bucket:"short",kind:"date",due:today,text:"Earlier appointment"}),
  row("day2",{bucket:"short",kind:"date",due:today,text:"Second appointment"}),
  row("due1",{due:today,text:"First deadline"}),row("due2",{due:today,text:"Second deadline"})];
 const ui=run(rows);ui.plan("Fresh start");
 let more=ui.get("restart-due-more");more.open=true;more.ontoggle();
 ui.press("Second appointment");assert.equal(ui.app.heading(),"Short-term");
 ui.app.click("Back to Fresh start");
 more=ui.get("restart-due-more");
 assert.equal(ui.get("title").textContent,"Fresh start");assert.equal(more.open,true);
 assert.equal(tree(more).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Second appointment").focused,true);
 ui.click("close");assert.equal(ui.get("plan").focused,true);
 assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,[]);
});

test("a displayed Today priority still opens Focus and can return to its deadline row",()=>{
 const rows=[task({due:today,text:"Picked deadline"})],ui=run(rows);ui.plan("Fresh start");
 ui.press("Picked deadline");assert.ok(ui.app.entryNode("focus-task-panel"));
 ui.app.click("Back to Fresh start");assert.equal(ui.get("title").textContent,"Fresh start");
 assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Picked deadline").focused,true);
 assert.deepEqual(ui.app.stored(),rows);
});

test("Back to Fresh start after midnight refreshes obligations instead of reopening yesterday's disclosure",()=>{
 const now=[2026,11,9,23,59],rows=[row("one",{due:today,text:"First due"}),row("two",{due:today,text:"Second due"})];
 const ui=run(rows,{now});ui.plan("Fresh start");
 const more=ui.get("restart-due-more");more.open=true;more.ontoggle();ui.press("Second due");
 now[2]=10;now[3]=0;
 ui.app.click("Back to Fresh start");
 assert.equal(ui.get("title").textContent,"Fresh start");
 assert.doesNotMatch(contents(ui.body),/More due today|Second due/);
 assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,[]);
});

test("the optional overdue row is also reopened and focused after returning",()=>{
 const rows=[row("day",{bucket:"short",kind:"date",due:today}),row("late",{due:yesterday,text:"Overdue synthetic task"})];
 const ui=run(rows);ui.plan("Fresh start");
 const panel=tree(ui.body).find(n=>n.tag==="details"&&n.childNodes[0].textContent==="Show one overdue task");
 panel.open=true;panel.ontoggle();ui.press("Overdue synthetic task");ui.app.click("Back to Fresh start");
 const restored=tree(ui.body).find(n=>n.tag==="details"&&n.childNodes[0].textContent==="Show one overdue task");
 assert.equal(restored.open,true);assert.equal(tree(restored).find(n=>n.tag==="button").focused,true);
 assert.deepEqual(ui.app.writes,[]);
});

test("Back to Fresh start after another tab changes an obligation never reopens old wording",()=>{
 const rows=[row("lead",{due:today,text:"First deadline"}),row("second",{due:today,text:"Older test wording"})],sharedStore=store(rows),ui=run([],{sharedStore});
 ui.plan("Fresh start");const more=ui.get("restart-due-more");more.open=true;more.ontoggle();ui.press("Older test wording");
 sharedStore.set(key,JSON.stringify([rows[0],{...rows[1],text:"Replacement wording"}]));
 ui.app.click("Back to Fresh start");
 assert.match(ui.note(),/load latest/i);assert.doesNotMatch(contents(ui.body),/Older test wording/);
 assert.deepEqual(ui.app.writes,[]);
});

test("unreadable timer storage does not let an apparently empty timer overwrite saved bytes",()=>{
 const saved=store([task()]),bytes=JSON.stringify({id:"a",mode:"work",wrap:1,end:Date.now()+600000});
 saved.set(pref+"timer",bytes);
 let blocked=true;
 const ui=run([],{sharedStore:saved,failRead:key=>blocked&&key===pref+"timer"});
 ui.start();ui.app.click("Focus timer");
 assert.match(contents(ui.body),/couldn’t read.*timer/i);
 assert.doesNotMatch(contents(ui.body),/Start timer/);
 assert.equal(saved.get(pref+"timer"),bytes);assert.deepEqual(ui.app.writes,[]);
 blocked=false;ui.press("Retry loading timer");
 assert.ok(ui.app.entryNode("qc-clock"));
 assert.equal(saved.get(pref+"timer"),bytes);assert.deepEqual(ui.app.writes,[]);
});

test("a damaged timer is downloadable and cannot be cleared by a stale recovery dialog",async()=>{
 const saved=store([task()]),broken='{"id":';
 saved.set(pref+"timer",broken);
 const ui=run([],{sharedStore:saved});ui.start();ui.app.click("Focus timer");
 assert.match(contents(ui.body),/damaged/i);assert.doesNotMatch(contents(ui.body),/Start timer/);
 ui.press("Download timer recovery copy");assert.equal(await ui.app.downloads.at(-1).text(),broken);
 ui.check("Clear only the damaged timer");
 const latest=JSON.stringify({id:"a",mode:"work",wrap:1,end:Date.now()+600000});
 saved.set(pref+"timer",latest);ui.press("Clear damaged timer");
 assert.equal(saved.get(pref+"timer"),latest);assert.match(ui.note(),/another window/i);
 assert.deepEqual(ui.app.writes,[]);
});

test("ending a timer when deletion fails keeps the current clock visible and announces the failure",()=>{
 const saved=store([task()]),ui=run([],{sharedStore:saved});
 ui.start();ui.app.click("Focus timer");ui.press("Start timer");
 const before=saved.get(pref+"timer");const remove=saved.delete.bind(saved);
 saved.delete=k=>{if(k===pref+"timer")throw Error("write blocked");return remove(k)};
 ui.app.click("End timer");
 assert.ok(ui.app.entryNode("qc-clock"));assert.equal(saved.get(pref+"timer"),before);
 assert.match(ui.app.status(),/couldn’t end.*timer/i);
});

test("explicitly clearing the same damaged timer restores Start without touching the plan",()=>{
 const rows=[task()],saved=store(rows);saved.set(pref+"timer",'{"mode":"not a timer"}');
 const ui=run([],{sharedStore:saved});ui.start();ui.app.click("Focus timer");
 ui.press("Clear damaged timer");assert.equal(saved.has(pref+"timer"),true);
 ui.check("Clear only the damaged timer");ui.press("Clear damaged timer");
 assert.equal(saved.has(pref+"timer"),false);assert.match(ui.note(),/damaged timer cleared/i);
 ui.press("Start timer");assert.equal(JSON.parse(saved.get(pref+"timer")).id,"a");assert.deepEqual(ui.app.stored(),rows);
});

test("saving a pause never ends a timer that began in another tab after opening Pause",()=>{
 const rows=[task()],saved=store(rows),ui=run([],{sharedStore:saved});
 ui.start();ui.app.click("Pause");
 const bytes=JSON.stringify({id:"a",mode:"work",wrap:1,end:Date.now()+600000});
 saved.set(pref+"timer",bytes);
 ui.set("Where should you pick this up?","Open the blue binder");ui.press("Save & pause");
 assert.equal(saved.get(pref+"timer"),bytes);assert.equal(ui.item().checkpoint.note,"Open the blue binder");
 assert.match(ui.app.status(),/Place saved.*newer timer was left unchanged/i);
 assert.equal(ui.item().plannedFor,rows[0].plannedFor);
});
test("a pause message distinguishes saved wording from a clock that could not be stopped",()=>{
 const saved=store([task()]),ui=run([],{sharedStore:saved});
 ui.start();ui.app.click("Focus timer");ui.press("Start timer");
 const bytes=saved.get(pref+"timer"),remove=saved.delete.bind(saved);
 saved.delete=k=>{if(k===pref+"timer")throw Error("write blocked");return remove(k)};
 ui.app.click("Pause");ui.set("Where should you pick this up?","Open the red binder");ui.press("Save & pause");
 assert.equal(saved.get(pref+"timer"),bytes);assert.equal(ui.item().checkpoint.note,"Open the red binder");
 assert.match(ui.app.status(),/Place saved.*couldn’t end the timer/i);
 assert.ok(ui.app.entryNode("focus-task-panel")===undefined);
});
test("a damaged timer is not silently treated as stopped when a pause is saved",()=>{
 const saved=store([task()]),bytes='{"id":';saved.set(pref+"timer",bytes);
 const ui=run([],{sharedStore:saved});ui.start();ui.app.click("Pause");
 ui.set("Where should you pick this up?","Follow the pencil mark");ui.press("Save & pause");
 assert.equal(saved.get(pref+"timer"),bytes);assert.equal(ui.item().checkpoint.note,"Follow the pencil mark");
 assert.match(ui.app.status(),/Place saved.*couldn’t check the timer.*Focus timer/i);
 ui.start();ui.app.click("Focus timer");assert.match(contents(ui.body),/damaged/i);
});

test("a rejected reminder copy does not select a different private-label preview",async()=>{
 const copies=[];let reject;
 const ui=run([task()],{clipboard:{writeText(text){copies.push(text);return new Promise((_,no)=>{reject=no})}}});
 ui.tools();ui.press("Make a reminder");ui.set("Time","19:00");
 const preview=fields(ui.body,"Text to copy")[0],button=ui.get("copy-reminder");
 const pending=button.onclick();
 ui.check("Use a private label instead");void button.onclick();
 assert.equal(copies.length,1);
 reject(Error("Denied"));await pending;
 assert.notEqual(preview.selected,true);assert.match(ui.note(),/preview changed.*copy again/i);
 assert.equal(button.disabled,false);
 assert.equal(tree(ui.body).find(n=>n.tag==="a").hidden,true);
});

test("Shortcuts cannot launch an already copied reminder once its time has passed",async()=>{
 const now=[2026,11,9,12,0],ui=run([task()],{now,clipboard:{async writeText(){}}});
 ui.tools();ui.press("Make a reminder");ui.set("Time","12:01");
 await ui.press("Copy reminder");
 const shortcut=tree(ui.body).find(n=>n.tag==="a");assert.equal(shortcut.hidden,false);
 now[4]=2;
 let blocked=false;shortcut.onclick?.({preventDefault(){blocked=true}});
 assert.equal(blocked,true);assert.equal(shortcut.hidden,true);
 assert.match(ui.note(),/future time/i);assert.deepEqual(ui.app.writes,[]);
});

test("Shortcuts opens a freshly copied reminder but blocks the link when the saved task changes",async()=>{
 const sharedStore=store([task()]),ui=run([],{sharedStore,clipboard:{async writeText(){}}});
 ui.tools();ui.press("Make a reminder");ui.set("Time","18:00");await ui.press("Copy reminder");
 const shortcut=tree(ui.body).find(n=>n.tag==="a");
 let blocked=false;const event={preventDefault(){blocked=true}};
 shortcut.onclick?.(event);
 assert.equal(blocked,false);assert.equal(shortcut.hidden,false);
 sharedStore.set(key,JSON.stringify([task({text:"Changed elsewhere"})]));
 shortcut.onclick?.(event);
 assert.equal(blocked,true);assert.equal(shortcut.hidden,true);
 assert.match(ui.note(),/load latest/i);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start resumes an active clock before an earlier pause or a different manual priority",()=>{
 const rows=[task({text:"My manual priority"}),row("clock",{text:"Current timed task",bucket:"short"}),
   row("paused",{text:"Earlier paused task",bucket:"short",checkpoint:{note:"Open the archive",at:10}})];
 const saved=store(rows),now=[2026,11,9,12,0];
 const clock=JSON.stringify({id:"clock",mode:"work",wrap:2,started:+new Date(2026,11,9,11,55),end:+new Date(2026,11,9,12,12)});
 saved.set(pref+"timer",clock);
 const ui=run([],{sharedStore:saved,now});ui.plan("Fresh start");
 assert.match(contents(ui.body),/Pick up here.*Current timed task.*Resume timer/);
 assert.doesNotMatch(contents(ui.body),/Earlier paused task/);
 ui.press("Current timed task");
 const focus=ui.app.entryNode("focus-task-panel");
 assert.match(contents(focus),/Current timed task.*Focusing/);
 ui.app.click("Back to Fresh start");
 assert.ok(tree(ui.body).some(n=>n.tag==="button"&&n.focused&&n.childNodes[0]?.textContent==="Current timed task"));
 assert.deepEqual(ui.app.writes,[]);assert.equal(saved.get(pref+"timer"),clock);assert.deepEqual(ui.app.stored(),rows);
});

test("Fresh start keeps an active timed deadline in its original section without duplication",()=>{
 const now=[2026,11,9,12,0],rows=[task({text:"Timed form",due:today})],saved=store(rows);
 saved.set(pref+"timer",JSON.stringify({id:"a",mode:"break",wrap:0,started:+new Date(2026,11,9,11,55),end:+new Date(2026,11,9,12,12)}));
 const ui=run([],{sharedStore:saved,now});ui.plan("Fresh start");
 assert.match(contents(ui.body),/Timed form.*Due today.*Resume timer/);
 assert.equal(contents(ui.body).match(/Timed form/g)?.length,1);
 ui.press("Timed form");assert.match(contents(ui.app.entryNode("focus-task-panel")),/Break/);
 assert.deepEqual(ui.app.writes,[]);
});

test("changing or expiring an open Fresh start clock redraws it instead of opening stale Focus",()=>{
 const now=[2026,11,9,12,0],rows=[task(),row("clock",{text:"Old timer task",bucket:"short"})],saved=store(rows);
 const old={id:"clock",mode:"work",wrap:2,started:+new Date(2026,11,9,11,55),end:+new Date(2026,11,9,12,12)};
 saved.set(pref+"timer",JSON.stringify(old));
 const ui=run([],{sharedStore:saved,now});ui.plan("Fresh start");
 saved.set(pref+"timer",JSON.stringify({...old,id:"a"}));
 ui.press("Old timer task");
 assert.equal(ui.app.entryNode("focus-task-panel"),undefined);
 assert.match(contents(ui.body),/Write report.*Resume timer/);
 now[4]=13;ui.press("Write report");
 assert.equal(ui.app.entryNode("focus-task-panel"),undefined);
 assert.doesNotMatch(contents(ui.body),/Resume timer/);
 assert.deepEqual(ui.app.writes,[]);
});

test("undoing repeat completion cannot delete an estimate saved on the next occurrence",()=>{
 const ui=run([task({bucket:"short",due:today,weeklyRepeat:true})]);
 ui.app.clickInPriority("Write report","Mark done");
 const future=ui.app.stored().find(e=>!e.done);
 ui.click("fit");ui.check("Include unplanned tasks");ui.press("Add time estimate");
 ui.set("Estimated minutes",12);ui.press("Save estimate");
 ui.click("close");
 const changed=ui.app.stored();assert.equal(changed.find(e=>e.id===future.id).estimateMinutes,12);
 ui.app.undo();
 assert.deepEqual(ui.app.stored(),changed);assert.equal(ui.app.writes.length,2);
 assert.match(ui.app.status(),/next occurrence was edited.*both occurrences/i);
});

test("undoing repeat completion still preserves an estimate saved on an unrelated task",()=>{
 const repeat=task({bucket:"short",due:today,monthlyRepeatDay:9});
 const ui=run([repeat,row("other",{bucket:"short",text:"Other task"})]);
 ui.app.clickInPriority("Write report","Mark done");
 ui.click("fit");ui.check("Include unplanned tasks");ui.press("Add time estimate");
 ui.set("Task to estimate","other");ui.set("Estimated minutes",9);ui.press("Save estimate");
 ui.click("close");ui.app.undo();
 assert.deepEqual(ui.item(),repeat);assert.equal(ui.item("other").estimateMinutes,9);
 assert.equal(ui.app.stored().length,2);
});

test("a remembered task cannot silently reopen a replacement with the same ID",()=>{
 const original=task({created:1}),replacement={...original,text:"Replacement test task",created:2,plannedFor:""};
 const saved=store([original]);saved.set(pref+"remember","true");
 let ui=run([],{sharedStore:saved});ui.start();
 saved.set(key,JSON.stringify([replacement]));
 ui=run([],{sharedStore:saved});
 assert.doesNotMatch(contents(ui.home),/Last opened|Replacement test task/);
 ui.plan("Fresh start");assert.doesNotMatch(contents(ui.body),/Replacement test task/);
 assert.deepEqual(ui.app.stored(),[replacement]);assert.deepEqual(ui.app.writes,[]);
});

test("Forget from an older tab does not clear a more recently opened task",()=>{
 const a=task({created:1}),b=row("b",{text:"Newer test task",created:2,plannedFor:today});
 const saved=store([a,b]);saved.set(pref+"remember","true");
 let old=run([],{sharedStore:saved});old.start();
 old=run([],{sharedStore:saved});
 const current=run([],{sharedStore:saved});current.app.entryNode("focus-today-b").onclick();
 const recorded=saved.get(pref+"last");
 button(old.home,"Forget");
 assert.equal(saved.get(pref+"last"),recorded);
 assert.match(contents(old.home),/Newer test task/);
 assert.deepEqual(old.app.writes,[]);
});

test("Fresh start next time window shows what closes first, not what opened first",()=>{
 const late=row("late",{text:"Longer open window",bucket:"short",due:"2026-12-13",windowEnd:{day:today,time:"18:30",cost:360,due:"2026-12-13"}});
 const soon=row("soon",{text:"Closing soon",bucket:"short",due:"2026-12-13",windowEnd:{day:today,time:"17:00",cost:30,due:"2026-12-13"}});
 const ui=run([late,soon],{now:[2026,11,9,16,45]});ui.plan("Fresh start");
 assert.match(contents(ui.body),/Time window.*Closing soon.*Closes/);
 assert.doesNotMatch(contents(ui.body),/Longer open window/);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start can reveal an overnight missed departure without displacing the live window",()=>{
 const trip=row("trip",{text:"Overnight arrival",bucket:"short",kind:"date",due:"2026-12-10",departure:{at:"00:30",prep:10,travel:60,buffer:0}});
 const work=row("work",{text:"Closing window",bucket:"short",due:"2026-12-13",windowEnd:{day:today,time:"23:55",cost:10,due:"2026-12-13"}});
 const ui=run([trip,work],{now:[2026,11,9,23,40]});ui.plan("Fresh start");
 assert.match(contents(ui.body),/Time window.*Closing window/);
 const details=tree(ui.body).find(n=>n.id==="qc-restart-passed-departure");
 assert.ok(details);assert.ok(!details.open);
 details.open=true;details.ontoggle();
 assert.match(contents(details),/Overnight arrival.*Planned leave time passed.*Arrive by/);
 ui.press("Overnight arrival");assert.equal(ui.get("title").textContent,"Plan my departure");
 ui.click("back");const shown=tree(ui.body).find(n=>n.id==="qc-restart-passed-row");
 assert.ok(shown?.focused);assert.match(contents(ui.body),/Closing window/);assert.deepEqual(ui.app.writes,[]);
});

function tryFocusStep(ui,wording){
 ui.start();ui.app.click("I’m stuck");ui.press("It feels too big");
 ui.set("Start with",wording);ui.press("Try without saving");
}
test("Pause carries the exact temporary move into a reviewable cue without changing the normal first step",()=>{
 const e=task({firstStep:"Open the original folder"}),ui=run([e]);
 tryFocusStep(ui,"Find page nine");ui.app.click("Pause");
 assert.equal(fields(ui.body,"Where should you pick this up?")[0].value,"Find page nine");
 assert.deepEqual(ui.app.writes,[]);
 ui.press("Save & pause");assert.equal(ui.item().checkpoint.note,"Find page nine");
 assert.equal(ui.item().firstStep,e.firstStep);assert.equal(ui.item().plannedFor,today);
 button(ui.home,"Resume");assert.match(contents(ui.app.entryNode("focus-task-panel")),/Continue here.*Find page nine/);
});
test("a saved pause note stays put unless the current move is explicitly chosen",()=>{
 const e=task({checkpoint:{note:"Saved restart",at:15}}),ui=run([e]);
 tryFocusStep(ui,"Find page nine");ui.app.click("Pause");
 assert.equal(fields(ui.body,"Where should you pick this up?")[0].value,"Saved restart");
 ui.press("Use current first move");
 assert.equal(fields(ui.body,"Where should you pick this up?")[0].value,"Find page nine");
 assert.deepEqual(ui.item(),e);
 ui.press("Save & pause");assert.equal(ui.item().checkpoint.note,"Find page nine");
});
test("a temporary step never supplants an unfinished pause draft",()=>{
 const e=task({checkpoint:{note:"Saved restart",at:15}}),saved=store([e]);
 saved.set(pref+"pauses",JSON.stringify([{id:e.id,created:e.created,note:"Unfinished restart",at:16}]));
 const ui=run([],{sharedStore:saved});tryFocusStep(ui,"Find page nine");ui.app.click("Pause");
 assert.equal(fields(ui.body,"Where should you pick this up?")[0].value,"Unfinished restart");
 assert.ok(!tree(ui.body).some(n=>n.tag==="button"&&n.textContent==="Use current first move"&&!n.hidden));
 assert.deepEqual(ui.app.writes,[]);assert.deepEqual(ui.item(),e);
});
test("when saving a prefilled temporary step fails, a conflicting newer task is left untouched",()=>{
 const e=task(),shared=store([e]),tabStore=new Map(),ui=run([],{sharedStore:shared,tabStore});
 tryFocusStep(ui,"Find page nine");ui.app.click("Pause");
 const newer={...e,text:"Newer work"};shared.set(key,JSON.stringify([newer]));
 ui.press("Save & pause");assert.match(ui.note(),/recover your text/i);
 assert.equal(ui.get("dialog").open,true);assert.deepEqual(ui.item(),newer);
 const reload=run([],{sharedStore:shared,tabStore});
 button(reload.home,"Recover pause text");
 assert.equal(fields(reload.body,"Recovered text")[0].value,"Find page nine");
});

test("Back from a parked note's regular list restores the exact review row without writes",()=>{
 const note=parked("one",{bucket:"ideas"}),ui=run([task(),note,parked("two")]);
 ui.plan("Paused & parked");ui.press(note.text);ui.press("Open saved note");
 ui.app.click("Back to Paused & parked");
 assert.equal(ui.get("title").textContent,"Paused & parked");
 assert.equal(parkedChoice(ui,note.text).focused,true);
 assert.deepEqual(ui.app.writes,[]);
});
test("Back from a parked priority resumes the original Focus session behind the review",()=>{
 const source=task(),note=parked("one",{bucket:"short",plannedFor:today});
 const ui=run([source,note]);ui.start();ui.app.click("Review parked");ui.press(note.text);ui.press("Open saved note");
 assert.match(contents(ui.app.entryNode("focus-task-panel")),/Synthetic parked one/);
 ui.app.click("Back to Paused & parked");
 assert.equal(parkedChoice(ui,note.text).focused,true);
 assert.match(contents(ui.app.entryNode("focus-task-panel")),/Write report/);
 ui.click("close");assert.ok(tree(ui.app.entryNode("focus-task-panel")).find(n=>n.textContent==="Review parked").focused);
 assert.deepEqual(ui.app.writes,[]);
});
test("Back after a parked note changes identity focuses the section, not its replacement row",()=>{
 const note=parked("one",{bucket:"ideas",created:10}),e=task(),shared=store([e,note]);
 const ui=run([],{sharedStore:shared});
 ui.plan("Paused & parked");ui.press(note.text);ui.press("Open saved note");
 shared.set(key,JSON.stringify([e,{...note,created:99,text:"Replacement parked wording"}]));ui.app.refresh();
 ui.app.click("Back to Paused & parked");
 assert.equal(tree(ui.body).find(n=>n.textContent==="Parked thoughts · 1").focused,true);
 assert.equal(Boolean(parkedChoice(ui,"Replacement parked wording").focused),false);
 assert.deepEqual(ui.app.writes,[]);
});
test("Back to parked review after midnight does not reopen yesterday’s original Focus",()=>{
 const note=parked("one",{bucket:"ideas"}),now=[2026,11,9,23,59],ui=run([task(),note],{now});
 ui.start();ui.app.click("Review parked");ui.press(note.text);ui.press("Open saved note");
 now.splice(0,5,2026,11,10,0,1);
 ui.app.click("Back to Paused & parked");
 assert.equal(ui.app.entryNode("focus-task-panel"),undefined);
 assert.equal(ui.get("title").textContent,"Paused & parked");
 assert.equal(parkedChoice(ui,note.text).focused,true);
 assert.deepEqual(ui.app.writes,[]);
});
test("moving an opened parked idea to Short-term keeps the route back to its review row",()=>{
 const note=parked("one",{bucket:"ideas"}),ui=run([task(),note]);
 ui.plan("Paused & parked");ui.press(note.text);ui.press("Open saved note");
 ui.app.moveTo("short");
 assert.equal(ui.app.heading(),"Short-term");
 ui.app.click("Back to Paused & parked");
 assert.equal(parkedChoice(ui,note.text).focused,true);
 assert.deepEqual(ui.item("one"),{...note,bucket:"short",plannedFor:""});
 assert.equal(ui.app.writes.length,1);
});

const returnSamples=(count=45)=>[
 ...Array.from({length:count},(_,i)=>row("pause-"+i,{bucket:"short",text:"Synthetic paused "+i,created:i+1,checkpoint:{note:"Return step "+i,at:i+1}})),
 ...Array.from({length:count},(_,i)=>parked("sample-"+i,{created:101+i}))
];
const returnRows=(ui,prefix)=>tree(ui.body).filter(n=>n.tag==="button"&&n.childNodes[0]?.textContent?.startsWith(prefix));
test("long paused and parked lists mount separate batches and focus the first newly shown row",()=>{
 const ui=run(returnSamples());ui.plan("Paused & parked");
 const paused=()=>returnRows(ui,"Synthetic paused "),parkedRows=()=>returnRows(ui,"Synthetic parked sample-");
 assert.equal(paused().length,20);assert.equal(parkedRows().length,20);
 ui.click("returns-more-parked");
 assert.equal(paused().length,20);assert.equal(parkedRows().length,40);assert.equal(parkedRows()[20].focused,true);
 ui.click("returns-more-paused");
 assert.equal(paused().length,40);assert.equal(paused()[20].focused,true);assert.equal(parkedRows().length,40);
 assert.match(tree(ui.body).find(n=>n.getAttribute("aria-label")?.startsWith("Finish late shift for ")).getAttribute("aria-label"),/Synthetic paused /);
 assert.deepEqual(ui.app.writes,[]);
});
test("returning from a later parked or paused note keeps both expanded batches",()=>{
 const ui=run(returnSamples());ui.plan("Paused & parked");ui.click("returns-more-parked");ui.click("returns-more-paused");
 const pick=(prefix)=>returnRows(ui,prefix)[24],prefix="Synthetic parked sample-";
 const name=pick(prefix).childNodes[0].textContent;ui.press(name);ui.press("Open saved note");ui.app.click("Back to Paused & parked");
 assert.equal(parkedChoice(ui,name).focused,true);assert.equal(returnRows(ui,prefix).length,40);
 const pause=pick("Synthetic paused ").childNodes[0].textContent;ui.press(pause);ui.app.click("Back to Paused & parked");
 assert.equal(parkedChoice(ui,pause).focused,true);assert.equal(returnRows(ui,"Synthetic paused ").length,40);
 assert.equal(returnRows(ui,prefix).length,40);assert.deepEqual(ui.app.writes,[]);
});
test("Mark all reviewed still includes parked thoughts outside the visible batch",()=>{
 const rows=returnSamples(),ui=run(rows);ui.plan("Paused & parked");
 assert.equal(returnRows(ui,"Synthetic parked sample-").length,20);
 ui.press("Mark all reviewed");
 assert.equal(ui.app.stored().filter(e=>e.parkReviewed).length,45);
 assert.deepEqual(ui.app.stored().filter(e=>!e.parkReviewed),rows.filter(e=>!e.parkedFrom));
 assert.deepEqual(ui.app.writes,[key]);
});
test("show more parked thoughts does not reveal stale hidden rows after a different tab edits",()=>{
 const rows=returnSamples(),shared=store(rows),ui=run([],{sharedStore:shared});ui.plan("Paused & parked");
 shared.set(key,JSON.stringify(rows.slice(0,-1)));ui.click("returns-more-parked");
 assert.equal(returnRows(ui,"Synthetic parked sample-").length,20);
 assert.match(ui.note(),/Load latest entries/i);assert.deepEqual(ui.app.writes,[]);
});
test("an exact parked return shifted by new notes pins one row instead of mounting every intervening row",()=>{
 const prior=returnSamples(),shared=store(prior),ui=run([],{sharedStore:shared});ui.plan("Paused & parked");
 const note=prior.find(e=>e.id==="sample-3");
 ui.press(note.text);ui.press("Open saved note");
 const added=Array.from({length:50},(_,i)=>parked("extra-"+i,{created:1000+i}));
 shared.set(key,JSON.stringify([...added,...prior]));ui.app.refresh();ui.app.click("Back to Paused & parked");
 assert.equal(parkedChoice(ui,note.text).focused,true);
 const all=()=>returnRows(ui,"Synthetic parked ");
 assert.equal(all().length,21);
 ui.click("returns-more-parked");assert.equal(all().length,41);
 ui.click("returns-more-parked");assert.equal(all().length,60);
 assert.equal(all().filter(e=>e.childNodes[0].textContent===note.text).length,1);
 assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start leads with the nearest upcoming timed appointment, not the newest saved date",()=>{
 const ap=(id,text,at)=>row(id,{text,bucket:"short",kind:"date",due:today,...(at?{departure:{at,prep:10,travel:15,buffer:0}}:{})});
 const rows=[ap("past","Earlier visit","09:00"),ap("late","Evening check","18:00"),ap("any","Untimed errand"),ap("next","Next appointment","12:30"),row("file",{text:"File sample form",due:today})];
 const ui=run(rows,{now:[2026,11,9,11,0]});ui.plan("Fresh start");
 const more=ui.get("restart-due-more");
 assert.match(contents(ui.body),/Next appointment.*Arrive by.*File sample form.*Due today/);
 assert.doesNotMatch(contents(ui.body),/Earlier visit|Evening check|Untimed errand/);
 more.open=true;more.ontoggle();
 assert.match(contents(more),/Evening check.*Untimed errand.*Earlier visit.*Arrival time passed/);
 assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start keeps untimed obligations visible after all timed arrivals have passed",()=>{
 const rows=[row("past",{text:"Earlier scheduled visit",bucket:"short",kind:"date",due:today,departure:{at:"09:00",prep:0,travel:10,buffer:0}}),
  row("untimed",{text:"Untimed commitment",bucket:"short",kind:"date",due:today})];
 const ui=run(rows,{now:[2026,11,9,12,0]});ui.plan("Fresh start");
 assert.match(contents(ui.body),/Untimed commitment/);
 assert.doesNotMatch(contents(ui.body),/Earlier scheduled visit/);
 assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start returns to the same appointment when its arrival passes while away",()=>{
 const now=[2026,11,9,10,55],appt=(id,text,at)=>row(id,{text,bucket:"short",kind:"date",due:today,departure:{at,prep:0,travel:10,buffer:0}});
 const rows=[appt("first","First timed visit","11:00"),appt("next","Next timed visit","14:00")],ui=run(rows,{now});
 ui.plan("Fresh start");ui.press("First timed visit");
 now[3]=11;now[4]=5;
 ui.app.click("Back to Fresh start");
 const more=ui.get("restart-due-more");
 assert.equal(more.open,true);
 assert.equal(tree(more).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="First timed visit").focused,true);
 assert.deepEqual(ui.app.writes,[]);
});

test("an appointment with a later arrival can still have the earlier actionable leave time",()=>{
 const first=row("first",{text:"First arrival",bucket:"short",kind:"date",due:today,departure:{at:"13:00",prep:5,travel:10,buffer:0}});
 const second=row("second",{text:"Earlier leave",bucket:"short",kind:"date",due:today,departure:{at:"14:00",prep:10,travel:120,buffer:0}});
 const ui=run([second,first],{now:[2026,11,9,11,45]});ui.plan("Fresh start");
 assert.match(contents(ui.body),/First arrival.*Arrive by.*Time window.*Earlier leave.*Leave by/);
 assert.doesNotMatch(contents(ui.body),/More due today/);
 assert.deepEqual(ui.app.writes,[]);
});

test("a returned appointment that drops past the six-row limit gets focused without growing the batch",()=>{
 const now=[2026,11,9,9,55];
 const apt=(id,text,at)=>row(id,{text,bucket:"short",kind:"date",due:today,departure:{at,prep:0,travel:0,buffer:0}});
 const rows=[apt("first","Previously first appointment","10:00"),...Array.from({length:10},(_,i)=>apt("visit"+i,"Appointment "+i,(11+i)+":00"))];
 const ui=run(rows,{now});ui.plan("Fresh start");ui.press("Previously first appointment");
 now[3]=10;now[4]=5;ui.app.click("Back to Fresh start");
 const more=ui.get("restart-due-more");
 assert.equal(tree(more).filter(n=>n.tag==="button").length,7);
 assert.equal(tree(more).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Previously first appointment").focused,true);
 assert.deepEqual(ui.app.writes,[]);
});

const sampleExperiment={question:"Which cue helps?",a:"After tea",b:"After a walk",log:[{side:"a",day:today,result:"yes"}]};
test("a damaged experiment offers a local recovery copy instead of a new log",async()=>{
 const raw='{"question":"Unfinished sample"',saved=store([]);saved.set(pref+"trial",raw);
 const ui=run([],{sharedStore:saved});ui.plan("Weekly experiment");
 assert.doesNotMatch(contents(ui.body),/Start experiment/);
 assert.match(contents(ui.body),/Nothing was replaced/);
 ui.press("Download recovery copy");
 assert.equal(await ui.app.downloads[0].text(),raw);
 assert.equal(saved.get(pref+"trial"),raw);assert.deepEqual(ui.app.writes,[]);
});
test("unreadable experiments can retry without being mistaken for empty data",()=>{
 const raw=JSON.stringify(sampleExperiment),saved=store([]);saved.set(pref+"trial",raw);let blocked=true;
 const ui=run([],{sharedStore:saved,failRead:k=>blocked&&k===pref+"trial"});
 ui.plan("Weekly experiment");
 assert.doesNotMatch(contents(ui.body),/Start experiment|Download recovery copy/);
 blocked=false;ui.press("Retry loading");
 assert.match(contents(ui.body),/After tea · 1 yes/);
 assert.equal(saved.get(pref+"trial"),raw);assert.deepEqual(ui.app.writes,[]);
});
test("a valid experiment with an unrecognized log row preserves the original bytes",()=>{
 const trial={...sampleExperiment,log:[...sampleExperiment.log,{side:"b",day:today,result:"future-result"}]};
 const raw=JSON.stringify(trial),saved=store([]);saved.set(pref+"trial",raw);
 const ui=run([],{sharedStore:saved});ui.plan("Weekly experiment");
 assert.match(contents(ui.body),/Download recovery copy/);
 assert.doesNotMatch(contents(ui.body),/Undo last entry|Delete this experiment|Start experiment/);
 assert.equal(saved.get(pref+"trial"),raw);
});
test("an experiment save refuses a new read failure without losing the attempt history",()=>{
 const raw=JSON.stringify(sampleExperiment),saved=store([]);saved.set(pref+"trial",raw);let blocked=false;
 const ui=run([],{sharedStore:saved,failRead:k=>blocked&&k===pref+"trial"});
 ui.plan("Weekly experiment");blocked=true;ui.press("No");
 assert.match(ui.note(),/Couldn’t reload/);assert.equal(saved.get(pref+"trial"),raw);
 blocked=false;ui.press("No");assert.equal(JSON.parse(saved.get(pref+"trial")).log.at(-1).result,"no");
});
test("a stale empty experiment form never replaces a newer log",()=>{
 const raw=JSON.stringify(sampleExperiment),saved=store([]),ui=run([],{sharedStore:saved});
 ui.plan("Weekly experiment");saved.set(pref+"trial",raw);ui.press("Start experiment");
 assert.match(ui.note(),/changed.*another window/i);assert.equal(saved.get(pref+"trial"),raw);
});

test("What fits mounts the first twenty matches and appends more without replacing earlier choices",()=>{
 const rows=Array.from({length:65},(_,i)=>row("quick-"+i,{bucket:"short",text:"Synthetic quick task "+i,estimateMinutes:3}));
 const ui=run(rows);ui.get("fit").onclick();ui.check("Include unplanned tasks");
 const matches=()=>tree(ui.body).filter(n=>n.tag==="button"&&n.childNodes[0]?.textContent?.startsWith("Synthetic quick task "));
 assert.equal(matches().length,20);
 assert.match(contents(ui.body),/20 of 65 matches/);
 const first=matches()[0];ui.press("Show 20 more matches");
 assert.equal(matches()[0],first);assert.equal(matches().length,40);
 assert.equal(matches()[20].focused,true);
 ui.press("Synthetic quick task 33");ui.app.click("Back to What fits?");
 assert.equal(matches().length,40);assert.equal(matches()[33].focused,true);
 ui.press("Show 20 more matches");ui.press("Show 5 more matches");
 assert.equal(matches().length,65);assert.match(contents(ui.body),/65 of 65 matches/);
 assert.deepEqual(ui.app.stored(),rows);assert.deepEqual(ui.app.writes,[]);
});

test("a clipped match is distinguishable even if its similar sibling is not mounted yet",()=>{
 const head="Synthetic duplicate prefix ".repeat(6);
 const a=row("clip-first",{bucket:"short",text:head+"\nBring first folder",estimateMinutes:4});
 const b=row("clip-last",{bucket:"short",text:head+"\nBring second folder",estimateMinutes:4});
 const fillers=Array.from({length:22},(_,i)=>row("spare"+i,{bucket:"short",estimateMinutes:4}));
 const ui=run([a,...fillers,b]);ui.get("fit").onclick();ui.check("Include unplanned tasks");
 const previews=()=>tree(ui.body).filter(n=>n.className==="qc-fit-note");
 assert.deepEqual(previews().map(n=>n.childNodes[1].textContent),[a.text]);
 ui.press("Show 4 more matches");
 assert.deepEqual(previews().map(n=>n.childNodes[1].textContent),[a.text,b.text]);
 assert.deepEqual(ui.app.writes,[]);
});

test("a clock refresh restores a focused visible match within the expanded choices",()=>{
 const now=[2026,11,9,12,0], rows=Array.from({length:25},(_,i)=>row("quick-"+i,{bucket:"short",text:"Synthetic quick task "+i,estimateMinutes:3}));
 const ui=run(rows,{now});ui.get("fit").onclick();ui.set("Time available","until");ui.set("Stop at","12:20");ui.check("Include unplanned tasks");
 ui.press("Show 5 more matches");
 const match=()=>tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Synthetic quick task 23");
 const old=match();ui.app.setActive(old);
 now[4]=1;now[5]=2;ui.app.tick();
 assert.notEqual(match(),old);assert.equal(match().focused,true);
 assert.deepEqual(ui.app.writes,[]);
});

test("a startup task read failure never removes the saved Focus timer, and retry restores it",()=>{
 const rows=[task()],sharedStore=store(rows),now=[2026,11,9,12,0];
 const raw=JSON.stringify({id:"a",mode:"work",wrap:1,end:+new Date(2026,11,9,12,10)});
 sharedStore.set(pref+"timer",raw);
 let blocked=true;
 const ui=run([],{sharedStore,now,failRead:k=>k===key&&blocked});
 assert.equal(sharedStore.get(pref+"timer"),raw);
 assert.doesNotMatch(contents(ui.home),/Session in progress/);
 blocked=false;ui.app.refresh();
 assert.match(contents(ui.home),/Session in progress.*Write report/);
 assert.equal(sharedStore.get(pref+"timer"),raw);assert.deepEqual(ui.app.writes,[]);
});

test("an incomplete entry file does not erase a timer whose task is absent from the readable rows",()=>{
 const bytes=JSON.stringify([null,task({id:"different"})]),sharedStore=new Map([[key,bytes]]);
 const now=[2026,11,9,12,0],raw=JSON.stringify({id:"a",mode:"work",wrap:1,end:+new Date(2026,11,9,12,10)});
 sharedStore.set(pref+"timer",raw);
 const ui=run([],{sharedStore,now});
 assert.equal(sharedStore.get(pref+"timer"),raw);
 assert.equal(sharedStore.get(key),bytes);assert.deepEqual(ui.app.writes,[]);
 assert.doesNotMatch(contents(ui.home),/Session in progress/);
});

test("a task list that does not contain the timer's task shows no phantom clock and preserves bytes",()=>{
 const sharedStore=store([task({id:"other"})]),now=[2026,11,9,12,0];
 const raw=JSON.stringify({id:"a",mode:"work",wrap:1,end:+new Date(2026,11,9,12,10)});
 sharedStore.set(pref+"timer",raw);
 const ui=run([],{sharedStore,now});
 assert.equal(sharedStore.get(pref+"timer"),raw);
 assert.doesNotMatch(contents(ui.home),/Session in progress/);
 sharedStore.set(key,JSON.stringify([task()]));ui.app.refresh();
 assert.match(contents(ui.home),/Session in progress.*Write report/);
 assert.deepEqual(ui.app.writes,[]);
});

test("a successful completion ends only the timer already associated with that open task",()=>{
 const now=[2026,11,9,12,0],sharedStore=store([task()]);
 const raw=JSON.stringify({id:"a",mode:"work",wrap:1,end:+new Date(2026,11,9,12,10)});
 sharedStore.set(pref+"timer",raw);
 const ui=run([],{sharedStore,now});ui.start();ui.app.click("Mark done");
 assert.equal(sharedStore.has(pref+"timer"),false);
 assert.equal(ui.item().done,true);
 ui.app.undo();
 assert.equal(ui.item().done,false);assert.equal(sharedStore.has(pref+"timer"),false);
});

test("completion never clears a timer updated by another tab after the task opened",()=>{
 const sharedStore=store([task()]),now=[2026,11,9,12,0];
 const clock={id:"a",mode:"work",wrap:1,end:+new Date(2026,11,9,12,10)};
 sharedStore.set(pref+"timer",JSON.stringify(clock));
 const ui=run([],{sharedStore,now});ui.start();
 const latest=JSON.stringify({...clock,end:clock.end+600000});
 sharedStore.set(pref+"timer",latest);ui.app.click("Mark done");
 assert.equal(sharedStore.get(pref+"timer"),latest);
 assert.equal(ui.item().done,true);
 assert.doesNotMatch(contents(ui.home),/Session in progress/);
});

test("What fits keeps a usable task visible with many closing conflicts and restores the expanded window choice",()=>{
 const now=[2026,11,9,12,0], rows=[
  ...Array.from({length:18},(_,i)=>row("Window "+i,{bucket:"short",due:today,estimateMinutes:15,windowEnd:{day:today,time:"11:00",cost:15,due:today}})),
  task({estimateMinutes:5})
 ];
 const ui=run(rows,{now});ui.click("fit");ui.check("Include unplanned tasks");
 const choices=()=>tree(ui.body).filter(n=>n.tag==="button"&&n.childNodes[0]?.textContent?.startsWith("Review window · "));
 assert.equal(choices().length,5);
 assert.match(contents(ui.body),/5 of 18 closing windows.*Try first Write report/);
 const first=choices()[0];ui.press("Show 5 more windows");assert.equal(choices()[0],first);
 assert.equal(choices()[5].focused,true);
 ui.press("Review window · Window 7");ui.click("back");
 assert.equal(choices().length,10);assert.equal(choices()[7].focused,true);
 ui.app.setActive(choices()[7]);now[4]=1;now[5]=2;ui.app.tick();
 assert.equal(choices().length,10);assert.equal(choices()[7].focused,true);
 assert.deepEqual(ui.app.writes,[]);
});

test("Deadline conflicts opens in bounded groups and returns to the unchanged fit budget",()=>{
 const rows=[task({estimateMinutes:5}),...Array.from({length:45},(_,i)=>row("Overdue "+i,{bucket:"short",due:yesterday,estimateMinutes:30}))];
 const ui=run(rows);ui.click("fit");ui.set("Free minutes",8);
 ui.press("Due or overdue outside these matches · 45");
 const choices=()=>tree(ui.body).filter(n=>n.tag==="button"&&n.childNodes[0]?.textContent?.startsWith("Overdue "));
 assert.equal(choices().length,20);assert.match(contents(ui.body),/20 of 45 tasks/);
 const first=choices()[0];ui.press("Show 20 more tasks");
 assert.equal(choices()[0],first);assert.equal(choices()[20].focused,true);
 ui.press("Show 5 more tasks");assert.equal(choices().length,45);
 ui.click("back");assert.equal(fields(ui.body,"Free minutes")[0].value,"8");
 assert.equal(tree(ui.body).find(n=>n.childNodes[0]?.textContent==="Due or overdue outside these matches · 45"&&n.tag==="button").focused,true);
 assert.deepEqual(ui.app.writes,[]);
});

test("Today keeps actionable closing windows above expired ones without burying the plan",()=>{
 const window=(id,time)=>row(id,{text:id,bucket:"short",due:today,windowEnd:{day:today,time,cost:15,due:today}});
 const rows=[...Array.from({length:24},(_,i)=>window("Expired "+i,"11:00")),window("Third open","16:00"),window("First open","14:00"),window("Second open","15:00"),task()];
 const ui=run(rows,{now:[2026,11,9,12,0]});
 const home=contents(ui.home);
 assert.match(home,/First open.*Second open.*More closing windows · 25/);
 assert.doesNotMatch(home,/Third open|Expired 0/);
 const opener=tree(ui.home).find(n=>n.tag==="button"&&n.id==="qc-home-windows");
 ui.app.setActive(opener);
 button(ui.home,"More closing windows · 25");
 assert.match(contents(ui.body),/Third open.*Expired 0.*15 of 25 windows/);
 assert.doesNotMatch(contents(ui.body),/Expired 23/);
 ui.press("Show 10 more windows");ui.press("Expired 20");ui.click("back");
 assert.match(contents(ui.body),/25 of 25 windows/);
 assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Expired 20").focused,true);
 ui.click("close");assert.equal(opener.focused,true);
 assert.deepEqual(ui.app.writes,[]);
});

test("Today folds all expired closing windows while keeping their deadlines and individual tools",()=>{
 const e=task({due:today,windowEnd:{day:today,time:"08:00",cost:15,due:today}});
 const ui=run([e],{now:[2026,11,9,12,0]});
 assert.doesNotMatch(contents(ui.home),/Write report/);
 button(ui.home,"Closed windows · 1");
 assert.match(contents(ui.body),/Write report.*Window closed/);
 ui.press("Write report");assert.equal(fields(ui.body,"Closes at")[0].value,"08:00");
 assert.deepEqual(ui.app.stored(),[e]);assert.deepEqual(ui.app.writes,[]);
});

test("a Focus clock stays attached to its original task across edits, not a replacement with the same ID",()=>{
 const original=task({created:100}),replacement=task({text:"Replacement task",created:200});
 const saved=store([original]),now=[2026,11,9,12,0];
 let ui=run([],{sharedStore:saved,now});ui.start();ui.app.click("Focus timer");ui.press("Start timer");
 const bytes=saved.get(pref+"timer");assert.equal(JSON.parse(bytes).taskCreated,100);
 saved.set(key,JSON.stringify([{...original,text:"Edited original"}]));
 ui=run([],{sharedStore:saved,now});assert.match(contents(ui.home),/Session in progress.*Edited original/);
 saved.set(key,JSON.stringify([replacement]));
 ui=run([],{sharedStore:saved,now});assert.doesNotMatch(contents(ui.home),/Session in progress/);
 ui.plan("Fresh start");assert.doesNotMatch(contents(ui.body),/Resume timer|Session in progress/);ui.click("close");
 ui.start();ui.app.click("Pause");ui.set("Where should you pick this up?","Replacement pause note");ui.press("Save & pause");
 assert.equal(saved.get(pref+"timer"),bytes);
 ui.start();ui.app.click("Focus timer");assert.match(contents(ui.body),/cannot be matched to its saved task/i);
 ui.press("Start timer");assert.equal(saved.get(pref+"timer"),bytes);
 ui.check("Replace the saved timer");ui.press("Start timer");
 assert.equal(JSON.parse(saved.get(pref+"timer")).taskCreated,200);
});

test("a task completed under a reused ID does not delete the original saved timer",()=>{
 const replacement=task({created:200}),saved=store([replacement]),now=[2026,11,9,12,0];
 const bytes=JSON.stringify({id:"a",taskCreated:100,mode:"work",wrap:1,end:+new Date(2026,11,9,12,10)});
 saved.set(pref+"timer",bytes);
 const ui=run([],{sharedStore:saved,now});ui.start();ui.app.click("Mark done");
 assert.equal(ui.item().done,true);assert.equal(saved.get(pref+"timer"),bytes);
});

test("What fits estimates distinguish matching dictated titles and keep minutes with the selected task",()=>{
 const prefix="Same dictated opening for this estimate. ".repeat(4);
 const rows=[task({text:prefix+"\nBring the BLUE folder"}),row("other",{text:prefix+"\nBring the RED folder",bucket:"short"})];
 const ui=run(rows);ui.click("fit");ui.set("Free minutes",20);ui.set("Wrap-up minutes",5);
 ui.check("Include unplanned tasks");ui.press("Add time estimate");
 const options=fields(ui.body,"Task to estimate")[0].childNodes;
 assert.notEqual(options[0].textContent,options[1].textContent);
 const preview=()=>tree(ui.body).find(n=>n.id==="qc-estimate-full-note");
 assert.equal(preview().open,false);assert.match(preview().childNodes[1].textContent,/\nBring the BLUE/);
 ui.set("Estimated minutes",9);
 ui.set("Task to estimate","other");
 assert.match(preview().childNodes[1].textContent,/\nBring the RED/);
 assert.equal(fields(ui.body,"Estimated minutes")[0].value,"");
 ui.set("Estimated minutes",6);
 ui.set("Task to estimate","a");
 assert.equal(fields(ui.body,"Estimated minutes")[0].value,"9");
 ui.set("Task to estimate","other");
 assert.equal(fields(ui.body,"Estimated minutes")[0].value,"6");
 assert.deepEqual(ui.app.writes,[]);
 ui.press("Save estimate");
 assert.equal(ui.item().estimateMinutes,undefined);assert.equal(ui.item("other").estimateMinutes,6);
 assert.match(contents(ui.body),/15 usable minutes/);
 assert.equal(ui.item().plannedFor,today);assert.equal(ui.item("other").plannedFor,undefined);
 ui.press("Add time estimate");assert.equal(fields(ui.body,"Estimated minutes")[0].value,"9");
});

test("Back from Display & privacy restores its launcher while Close still returns to Today",()=>{
 const ui=run();ui.app.setActive(ui.get("plan"));ui.plan("Display & privacy");ui.click("back");
 assert.equal(ui.get("title").textContent,"Plan my day");
 const row=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Display & privacy");
 assert.equal(row.focused,true);
 ui.click("close");assert.equal(ui.get("plan").focused,true);
 ui.click("plan");assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Display & privacy").focused,undefined);
 assert.deepEqual(ui.app.writes,[]);
});

test("Back through Where I left it and More tools restores each originating row",()=>{
 const ui=run();ui.app.setActive(ui.get("plan"));ui.plan("More tools");ui.press("Where I left it");
 ui.click("back");assert.equal(ui.get("title").textContent,"More tools");
 assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Where I left it").focused,true);
 ui.click("back");assert.equal(ui.get("title").textContent,"Plan my day");
 assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="More tools").focused,true);
 let prevented=false;ui.get("dialog").oncancel({preventDefault(){prevented=true}});
 assert.equal(prevented,true);assert.equal(ui.get("plan").focused,true);
 assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start keeps a chosen task's due-today label when another deadline leads",()=>{
 const rows=[row("lead",{due:today,text:"Lead deadline"}),task({due:today,text:"Chosen synthetic task"})];
 const ui=run(rows);ui.plan("Fresh start");
 const pick=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Chosen synthetic task");
 assert.match(contents(pick),/Due today/);
 assert.doesNotMatch(contents(ui.body),/More due today/);
 assert.equal(tree(ui.body).filter(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Chosen synthetic task").length,1);
 assert.deepEqual(ui.app.stored(),rows);
});

test("Fresh start shows an overdue Pick up here task beyond the visible overdue preview",()=>{
 const rows=[row("lead",{due:"2026-12-07",text:"Earlier deadline"}),task({due:yesterday,text:"Chosen overdue task"})];
 const ui=run(rows);ui.plan("Fresh start");
 const pick=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Chosen overdue task");
 assert.match(contents(pick),/Overdue/);
 assert.deepEqual(ui.app.writes,[]);
});

test("a priority opened from Pick up here returns to its exact row in Fresh start",()=>{
 const rows=[row("lead",{due:today,text:"Lead deadline"}),task({due:"2026-12-14",text:"Chosen future task"})];
 const ui=run(rows);ui.plan("Fresh start");ui.press("Chosen future task");
 assert.ok(ui.app.entryNode("focus-task-panel"));
 ui.app.click("Back to Fresh start");
 const pick=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent==="Chosen future task");
 assert.match(contents(pick),/Due · /);
 assert.equal(pick.focused,true);
 assert.deepEqual(ui.app.stored(),rows);
});

test("weekly and monthly repeats keep a usable workspace without replaying the old session",()=>{
 const idea=row("workspace-idea",{bucket:"ideas",text:"Synthetic reusable checklist"});
 const workspace={link:"https://example.com/checklist",line:"Open the blue binder\nStart on page two",noteId:idea.id};
 for(const kind of [{weeklyRepeat:true},{monthlyRepeatDay:9}]){
  const original=task({bucket:"short",due:today,...kind,workspace,
    waiting:{on:"Today’s reply",day:today},checkpoint:{note:"Old return cue",at:2},
    actualMinutes:23,extraPlanFor:"2026-12-10",extraPlanRank:0,windowEnd:{day:today,due:today,cost:10,time:"14:00"}});
  const ui=run([original,idea]);ui.start();ui.app.click("Mark done");
  const next=ui.app.stored().find(e=>e.bucket==="short"&&!e.done);
  assert.deepEqual(next.workspace,workspace);
  for(const field of ["waiting","checkpoint","actualMinutes","plannedFor","extraPlanFor","windowEnd"])assert.equal(next[field],undefined,field);
  assert.deepEqual(ui.app.stored().find(e=>e.id===idea.id),idea);
  ui.app.undo();assert.deepEqual(ui.app.stored(),[original,idea]);
 }
});

test("a fresh repeat does not copy a blocked workspace link or unavailable idea",()=>{
 const reference=row("archive",{bucket:"ideas",done:true});
 const original=task({bucket:"short",due:today,weeklyRepeat:true,workspace:{
  link:"https://name:secret@example.com/",line:"Keep the synthetic location",noteId:reference.id,nonsense:true}});
 const ui=run([original,reference]);ui.start();ui.app.click("Mark done");
 assert.deepEqual(ui.app.stored().find(e=>e.bucket==="short"&&!e.done).workspace,
  {link:"",line:"Keep the synthetic location",noteId:""});
 assert.deepEqual(ui.item().workspace,original.workspace);
});

test("an interrupted departure plan resumes all four fields in the same session without saving",()=>{
 const e=row("visit",{bucket:"short",kind:"date",due:"2026-12-10"}),tabStore=new Map(),sharedStore=store([e,task()]);
 let ui=run([],{tabStore,sharedStore});
 ui.tools("visit","date");ui.press("Plan my departure");
 ui.set("Arrive at","00:15");ui.set("Travel minutes",30);
 ui.set("Getting ready (minutes)",20);ui.set("Spare minutes",7);
 assert.deepEqual(ui.app.stored(),[e,task()]);assert.deepEqual(ui.app.writes,[]);
 ui=run([],{tabStore,sharedStore});ui.tools("visit","date");ui.press("Resume departure draft");
 for(const [label,expected] of [["Arrive at","00:15"],["Travel minutes","30"],["Getting ready (minutes)","20"],["Spare minutes","7"]])
  assert.equal(fields(ui.body,label)[0].value,expected);
 assert.match(contents(ui.body),/Get ready.*11:18 PM/);
 assert.deepEqual(ui.app.writes,[]);
 ui.press("Save departure");
 assert.deepEqual(ui.item("visit").departure,{at:"00:15",travel:30,prep:20,buffer:7});
 assert.deepEqual(ui.item(),task());assert.equal(tabStore.size,0);
});

test("a changed appointment shows the saved values until the user explicitly reviews the old draft",()=>{
 const e=row("visit",{bucket:"short",kind:"date",due:"2026-12-10",departure:{at:"12:00",prep:10,travel:25,buffer:0}}),tabStore=new Map();
 let ui=run([e],{tabStore});ui.tools("visit","date");ui.press("Plan my departure");ui.set("Arrive at","14:00");
 const moved={...e,due:"2026-12-11",departure:{...e.departure,at:"13:30"}};
 ui=run([moved],{tabStore});ui.tools("visit","date");ui.press("Resume departure draft");
 assert.equal(fields(ui.body,"Arrive at")[0].value,"13:30");
 assert.match(contents(ui.body),/changed since this draft/);
 assert.equal(tree(ui.body).some(n=>n.textContent==="Save departure"),false);
 ui.press("Review draft values");
 assert.equal(fields(ui.body,"Arrive at")[0].value,"14:00");
 assert.deepEqual(ui.app.writes,[]);
 ui.press("Discard departure draft");
 assert.equal(fields(ui.body,"Arrive at")[0].value,"13:30");
 assert.deepEqual(ui.app.stored(),[moved]);assert.equal(tabStore.size,0);
});

test("a failed departure save retains its draft without attaching it to a replacement date",()=>{
 const e=row("visit",{bucket:"short",kind:"date",due:"2026-12-10"}),tabStore=new Map();
 let ui=run([e],{tabStore,failPrimary:true});ui.tools("visit","date");ui.press("Plan my departure");
 ui.set("Arrive at","14:00");ui.press("Save departure");
 assert.equal(ui.item("visit").departure,undefined);assert.match(ui.note(),/edits are still here/);
 ui=run([{...e,created:e.created+1}],{tabStore});ui.tools("visit","date");ui.press("Plan my departure");
 assert.equal(fields(ui.body,"Arrive at")[0].value,"");
 ui=run([e],{tabStore});ui.tools("visit","date");ui.press("Resume departure draft");
 assert.equal(fields(ui.body,"Arrive at")[0].value,"14:00");
});

test("blocked departure draft storage warns without blocking an explicit Save",()=>{
 const e=row("visit",{bucket:"short",kind:"date",due:"2026-12-10"}),ui=run([e],{failTabDraft:true});
 ui.tools("visit","date");ui.press("Plan my departure");ui.set("Arrive at","14:00");
 assert.match(contents(ui.body),/draft could disappear if you reload/);
 ui.press("Save departure");
 assert.equal(ui.item("visit").departure.at,"14:00");
});

test("follow-up draft restores all exact input after a same-tab reload without changing the task",()=>{
 const a=following("one",today,{due:today,plannedFor:today,firstStep:"Keep first step"});
 const tabStore=new Map();let ui=run([a],{tabStore});waitingList(ui);ui.press("Reply for one");
 ui.set("Waiting for","  Synthetic office reply ");
 ui.set("Check back on","2026-12-12");
 ui.set("When it arrives, start with (optional)","  Read the reply ");
 ui.click("back");assert.equal(ui.get("wait-row-one").focused,true);assert.deepEqual(ui.app.writes,[]);
 ui=run([a],{tabStore});waitingList(ui);ui.press("Reply for one");
 for(const [label,value] of [["Waiting for","  Synthetic office reply "],["Check back on","2026-12-12"],["When it arrives, start with (optional)","  Read the reply "]])
  assert.equal(fields(ui.body,label)[0].value,value);
 assert.deepEqual(ui.app.stored(),[a]);ui.press("Save follow-up");
 assert.deepEqual(ui.app.stored(),[{...a,waiting:{on:"Synthetic office reply",day:"2026-12-12",next:"Read the reply"}}]);
 assert.equal(ui.get("wait-row-one").focused,true);
 assert.equal(tabStore.size,0);
});

test("a conflicting follow-up draft never hides newer saved values or resolves the task",()=>{
 const a=following("one",today,{firstStep:"Original start"}),tabStore=new Map();
 let ui=run([a],{tabStore});waitingList(ui);ui.press("Reply for one");ui.set("Waiting for","Old unfinished draft");
 const newer={...a,waiting:{...a.waiting,on:"New saved reply"}};
 ui=run([newer],{tabStore});waitingList(ui);ui.press("Reply for one");
 const current=fields(ui.body,"Waiting for")[0];
 assert.equal(current.value,"New saved reply");assert.equal(current.disabled,true);
 assert.equal(tree(ui.body).some(n=>n.tag==="button"&&n.textContent==="It arrived"),false);
 ui.press("Review draft values");assert.equal(fields(ui.body,"Waiting for")[0].value,"Old unfinished draft");
 ui.press("Discard follow-up draft");assert.equal(fields(ui.body,"Waiting for")[0].value,"New saved reply");
 assert.deepEqual(ui.app.stored(),[newer]);assert.deepEqual(ui.app.writes,[]);
});

test("a follow-up draft with unavailable tab storage stays in memory with a visible warning",()=>{
 const a=following("one",today);const ui=run([a],{failTabDraft:true});waitingList(ui);ui.press("Reply for one");
 ui.set("Waiting for","Memory-only wording");assert.match(contents(ui.body),/may disappear after reload/i);
 ui.click("back");ui.press("Reply for one");assert.equal(fields(ui.body,"Waiting for")[0].value,"Memory-only wording");
 assert.match(contents(ui.body),/may disappear after reload/i);assert.deepEqual(ui.app.writes,[]);
});

test("follow-up draft recovery is tied to the original creation identity",()=>{
 const a=following("one",today),tabStore=new Map();
 let ui=run([a],{tabStore});waitingList(ui);ui.press("Reply for one");ui.set("Waiting for","Draft for older task");
 const replacement={...a,created:a.created+1};
 ui=run([replacement],{tabStore});waitingList(ui);ui.press("Reply for one");
 assert.equal(fields(ui.body,"Waiting for")[0].value,a.waiting.on);
 assert.deepEqual(ui.app.writes,[]);
});

test("arrived does not silently use or discard an unfinished follow-up draft",()=>{
 const a=following("one",today),ui=run([a]);
 waitingList(ui);ui.press("Reply for one");ui.set("When it arrives, start with (optional)","Unfinished cue");
 ui.press("It arrived");assert.match(ui.note(),/save or discard/i);
 assert.deepEqual(ui.app.stored(),[a]);assert.deepEqual(ui.app.writes,[]);
 ui.press("Discard follow-up draft");ui.press("It arrived");
 assert.equal(ui.item("one").firstStep,"Open sample");assert.equal(ui.item("one").waiting,undefined);
});

const openWindow=ui=>{ui.tools();ui.press("Last chance to act")};
test("closing-window inputs survive Back and same-tab reload without moving deadline or priority",()=>{
 const a=task({due:"2026-12-13",extraPlanFor:"2026-12-10"}),tabStore=new Map();
 let ui=run([a],{tabStore});openWindow(ui);
 ui.set("Last available day",today);ui.set("Closes at","18:45");ui.set("Minutes needed","25");
 ui.click("back");ui.press("Last chance to act");
 assert.equal(fields(ui.body,"Closes at")[0].value,"18:45");assert.deepEqual(ui.app.writes,[]);
 ui=run([a],{tabStore});openWindow(ui);
 for(const [name,value] of [["Last available day",today],["Closes at","18:45"],["Minutes needed","25"]])
  assert.equal(fields(ui.body,name)[0].value,value);
 assert.deepEqual(ui.app.stored(),[a]);ui.press("Save window");
 assert.deepEqual(ui.item(),{...a,windowEnd:{day:today,time:"18:45",cost:25,due:a.due}});
 assert.equal(tabStore.size,0);
});

test("a drafted closing day after a newer deadline cannot be saved without correction",()=>{
 const a=task({due:"2026-12-13"}),tabStore=new Map();let ui=run([a],{tabStore});openWindow(ui);
 ui.set("Last available day","2026-12-12");ui.set("Closes at","13:00");ui.set("Minutes needed","30");
 const newer={...a,due:today};ui=run([newer],{tabStore});openWindow(ui);
 const day=fields(ui.body,"Last available day")[0];assert.equal(day.value,today);assert.equal(day.disabled,true);
 ui.press("Review draft values");assert.equal(fields(ui.body,"Last available day")[0].value,"2026-12-12");
 ui.press("Save window");assert.deepEqual(ui.app.writes,[]);assert.deepEqual(ui.app.stored(),[newer]);
 ui.set("Last available day",today);ui.press("Save window");
 assert.deepEqual(ui.item(),{...newer,windowEnd:{day:today,time:"13:00",cost:30,due:today}});
});

test("a memory-only closing-window draft is still recoverable and can be explicitly discarded",()=>{
 const a=task({due:"2026-12-13"}),ui=run([a],{failTabDraft:true});openWindow(ui);
 ui.set("Closes at","18:45");assert.match(contents(ui.body),/may disappear after reload/i);
 ui.click("back");ui.press("Last chance to act");assert.equal(fields(ui.body,"Closes at")[0].value,"18:45");
 ui.press("Discard closing-time draft");assert.equal(fields(ui.body,"Closes at")[0].value,"");
 assert.deepEqual(ui.app.writes,[]);
});

test("clearing a saved closing window requires keeping or discarding its unfinished edit first",()=>{
 const a=task({due:today,windowEnd:{day:today,time:"17:00",cost:25,due:today}}),ui=run([a]);openWindow(ui);
 ui.set("Minutes needed","30");ui.press("Clear");
 assert.match(ui.note(),/save or discard/i);assert.deepEqual(ui.app.stored(),[a]);assert.deepEqual(ui.app.writes,[]);
 ui.press("Discard closing-time draft");ui.press("Clear");
 assert.equal(ui.item().windowEnd,undefined);assert.equal(ui.item().due,today);assert.equal(ui.item().plannedFor,today);
});

test("an open follow-up review moves newly due replies on resume and keeps exact focus",()=>{
 const now=[2026,11,9,23,59],rows=Array.from({length:44},(_,i)=>following("resume-"+i,"2026-12-10"));
 const ui=run(rows,{now});waitingList(ui);ui.click("wait-more-later");
 ui.app.setActive(visibleWaitRow(ui,"resume-29"));
 now.splice(0,5,2026,11,10,0,1);
 ui.app.resume("visibilitychange",true);
 assert.equal(ui.get("wait-later-heading").textContent,"Later · 44");
 ui.app.resume("visibilitychange");
 assert.equal(ui.get("wait-now-heading").textContent,"Check now · 44");
 assert.equal(ui.get("wait-row-resume-29").focused,true);
 assert.equal(visibleWaitRow(ui,"resume-39"),undefined);
 assert.match(ui.note(),/day changed/i);
 assert.deepEqual(ui.app.writes,[]);
});

test("a foreground follow-up review updates at midnight without needing a click",()=>{
 const now=[2026,11,9,23,59],ui=run([following("foreground","2026-12-10")],{now});
 waitingList(ui);now.splice(0,5,2026,11,10,0,1);ui.app.tick();
 assert.equal(ui.get("wait-now-heading").textContent,"Check now · 1");
 assert.deepEqual(ui.app.writes,[]);
});

test("midnight never replaces the open follow-up editor or its unfinished wording",()=>{
 const now=[2026,11,9,23,59],ui=run([following("draft",today)],{now});
 waitingList(ui);ui.press("Reply for draft");ui.set("Waiting for","Synthetic unsaved wording");
 now.splice(0,5,2026,11,10,0,1);
 ui.app.resume("visibilitychange");ui.app.tick();
 assert.equal(ui.get("title").textContent,"Waiting on a reply");
 assert.equal(fields(ui.body,"Waiting for")[0].value,"Synthetic unsaved wording");
 ui.click("back");ui.press("Reply for draft");
 assert.equal(fields(ui.body,"Waiting for")[0].value,"Synthetic unsaved wording");
 assert.deepEqual(ui.app.writes,[]);
});

test("midnight refresh never opens a follow-up changed in another tab",()=>{
 const now=[2026,11,9,23,59],a=following("changed","2026-12-10"),shared=store([a]);
 const ui=run([],{now,sharedStore:shared});waitingList(ui);
 shared.set(key,JSON.stringify([{...a,done:true}]));
 now.splice(0,5,2026,11,10,0,1);ui.app.resume("focus");
 assert.match(ui.note(),/load latest entries/i);
 assert.equal(ui.app.refreshVisible(),true);
 assert.equal(ui.get("title").textContent,"Waiting & follow-ups");
 assert.deepEqual(ui.app.writes,[]);
});

test("a related-note choice previews the selected full wording before a write",()=>{
 const text="Synthetic matching opening ".repeat(9), tail="Second note\nBring the blue folder";
 const first=row("ref-one",{bucket:"ideas",text:text+"First note\nBring the red folder"});
 const second=row("ref-two",{bucket:"ideas",text:text+tail});
 const ui=run([task(),first,second]);ui.tools();ui.press("Related note");
 const picker=fields(ui.body,"Always show a specific idea")[0];
 assert.notEqual(picker.childNodes[1].textContent,picker.childNodes[2].textContent);
 ui.set("Always show a specific idea",second.id);
 const preview=ui.get("related-choice-preview");
 assert.equal(preview.hidden,false);
 assert.ok(preview.childNodes.some(n=>n.textContent===second.text));
 assert.deepEqual(ui.app.writes,[]);
 ui.press("Save link");
 assert.equal(ui.item().noteId,second.id);
 assert.equal(ui.app.writes.length,1);
});

test("an archived related note stays linked until automatic suggestions are chosen explicitly",()=>{
 const old=row("old",{bucket:"ideas",done:true,text:"Synthetic archived idea"}),e=task({noteId:old.id});
 const ui=run([e,old]);ui.tools();ui.press("Related note");
 assert.equal(fields(ui.body,"Always show a specific idea")[0].value,old.id);
 assert.match(contents(ui.body),/archived or unavailable/);
 assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.textContent==="Save link").disabled,true);
 ui.click("back");assert.deepEqual(ui.app.stored(),[e,old]);assert.deepEqual(ui.app.writes,[]);
 ui.press("Related note");ui.set("Always show a specific idea","");ui.press("Save link");
 assert.equal(ui.item().noteId,undefined);assert.deepEqual(ui.item(old.id),old);
});

test("a stale related-note selection cannot save after the idea changes in another tab",()=>{
 const idea=row("ref",{bucket:"ideas"}),e=task(),shared=store([e,idea]);
 const ui=run([],{sharedStore:shared});ui.tools();ui.press("Related note");ui.set("Always show a specific idea",idea.id);
 shared.set(key,JSON.stringify([e,{...idea,done:true}]));
 ui.press("Save link");assert.match(ui.note(),/load latest entries/i);
 assert.deepEqual(ui.app.writes,[]);
});

test("changing the related-note choice back to the saved one does not rewrite the task",()=>{
 const idea=row("ref",{bucket:"ideas"}),e=task({noteId:idea.id,skipNote:idea.id});
 const ui=run([e,idea]);ui.tools();ui.press("Related note");
 ui.set("Always show a specific idea","");ui.set("Always show a specific idea",idea.id);
 assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.textContent==="Save link").disabled,true);
 assert.deepEqual(ui.item(),e);assert.deepEqual(ui.app.writes,[]);
});

test("completed prerequisite stays linked until No prerequisite is explicitly saved",()=>{
 const before=row("step",{text:"Synthetic completed step",bucket:"short",goalId:"g",done:true});
 const current=task({bucket:"short",goalId:"g",needs:before.id}),g=row("g",{bucket:"long"});
 const ui=run([current,before,g]);ui.tools();ui.press("Prerequisite");
 assert.equal(fields(ui.body,"Which step must happen first?")[0].value,before.id);
 assert.match(contents(ui.body),/Synthetic completed step \(done\)/);
 assert.equal(tree(ui.body).find(n=>n.tag==="button"&&n.textContent==="Save prerequisite").disabled,true);
 ui.click("back");assert.deepEqual(ui.app.stored(),[current,before,g]);assert.deepEqual(ui.app.writes,[]);
 ui.press("Prerequisite");ui.set("Which step must happen first?","");ui.press("Save prerequisite");
 assert.equal(ui.item().needs,undefined);assert.equal(ui.item().plannedFor,today);assert.deepEqual(ui.item(before.id),before);
});

test("an unavailable prerequisite is not silently presented as No prerequisite",()=>{
 const e=task({bucket:"short",goalId:"g",needs:"missing"}),g=row("g",{bucket:"long"});
 const ui=run([e,g]);ui.tools();ui.press("Prerequisite");
 assert.equal(fields(ui.body,"Which step must happen first?")[0].value,"missing");
 assert.match(contents(ui.body),/previous link is missing/);
 assert.deepEqual(ui.app.writes,[]);
});

test("similar prerequisite choices show distinct labels and full wording before saving",()=>{
 const same="Synthetic identical beginning ".repeat(8),g=row("g",{bucket:"long"});
 const a=row("step-one",{bucket:"short",goalId:"g",text:same+"\nRed document"});
 const b=row("step-two",{bucket:"short",goalId:"g",text:same+"\nBlue document"});
 const current=task({bucket:"short",goalId:"g"});
 const ui=run([current,a,b,g]);ui.tools();ui.press("Prerequisite");
 const picker=fields(ui.body,"Which step must happen first?")[0];
 assert.notEqual(picker.childNodes[1].textContent,picker.childNodes[2].textContent);
 ui.set("Which step must happen first?",b.id);
 assert.equal(ui.get("prerequisite-choice-preview").hidden,false);
 assert.ok(ui.get("prerequisite-choice-preview").childNodes.some(n=>n.textContent===b.text));
 assert.deepEqual(ui.app.writes,[]);
 ui.press("Save prerequisite");assert.equal(ui.item().needs,b.id);assert.equal(ui.item().plannedFor,today);
});

test("a circular prerequisite is explained at selection, before any save",()=>{
 const target=row("other",{bucket:"short",goalId:"g",needs:"a"});
 const ui=run([task({bucket:"short",goalId:"g"}),target,row("g",{bucket:"long"})]);
 ui.tools();ui.press("Prerequisite");ui.set("Which step must happen first?",target.id);
 assert.match(contents(ui.body),/circular link/);assert.deepEqual(ui.app.writes,[]);
 ui.press("Save prerequisite");assert.equal(ui.item().needs,undefined);
});

test("a prerequisite picker cannot save a step whose goal changed in another tab",()=>{
 const item=task({bucket:"short",goalId:"g"}),other=row("step",{bucket:"short",goalId:"g"}),g=row("g",{bucket:"long"});
 const shared=store([item,other,g]),ui=run([],{sharedStore:shared});
 ui.tools();ui.press("Prerequisite");ui.set("Which step must happen first?",other.id);
 shared.set(key,JSON.stringify([item,{...other,goalId:""},g]));
 ui.press("Save prerequisite");
 assert.match(ui.note(),/load latest entries/i);assert.deepEqual(ui.app.writes,[]);assert.equal(ui.item().needs,undefined);
});

test("Fresh start updates the same visible appointment through prep, leave and arrival",()=>{
 const now=[2026,11,9,8,45];
 const trip=row("trip",{text:"Synthetic morning appointment",bucket:"short",kind:"date",due:today,
   departure:{at:"10:00",prep:30,travel:30,buffer:0}});
 const ui=run([trip],{now});ui.plan("Fresh start");
 const control=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent===trip.text);
 assert.match(contents(control),/Get ready.*Leave by/);
 ui.app.setActive(control);
 now[3]=9;now[4]=15;ui.app.resume("focus");
 assert.match(contents(control),/Prep start passed.*Leave by/);
 now[4]=35;ui.app.tick();
 assert.match(contents(control),/Planned leave time passed.*Arrive by/);
 now[3]=10;ui.app.resume("focus");
 assert.match(contents(control),/Arrival time passed/);
 assert.doesNotMatch(contents(control),/Get ready|Leave by/);
 assert.ok(tree(ui.body).includes(control));assert.deepEqual(ui.app.writes,[]);
});

test("a Fresh start appointment without travel or prep shows only the arrival",()=>{
 const trip=row("trip",{text:"Synthetic on-site appointment",bucket:"short",kind:"date",due:today,
   departure:{at:"10:00",prep:0,travel:0,buffer:0}});
 const ui=run([trip],{now:[2026,11,9,8]});ui.plan("Fresh start");
 assert.match(contents(ui.body),/Synthetic on-site appointment.*Arrive by/);
 assert.doesNotMatch(contents(ui.body),/Get ready|Leave by/);
});

test("Fresh start updates the open closing-window caption without changing any entries",()=>{
 const now=[2026,11,9,16,10], task=row("office",{text:"Synthetic closing window",bucket:"short",due:"2026-12-13",
   windowEnd:{day:today,time:"18:00",cost:15,due:"2026-12-13"}});
 const ui=run([task],{now});ui.plan("Fresh start");
 assert.match(contents(ui.body),/Synthetic closing window.*Start by/);
 now[3]=18;ui.app.tick();
 assert.match(contents(ui.body),/Synthetic closing window.*Window closed/);
 assert.deepEqual(ui.app.stored(),[task]);assert.deepEqual(ui.app.writes,[]);
});

test("open Fresh start rolls over on resume without opening yesterday's appointment",()=>{
 const now=[2026,11,9,23,58],old=row("old",{text:"Synthetic yesterday event",bucket:"short",kind:"date",due:today});
 const next=row("next",{text:"Synthetic new morning event",bucket:"short",kind:"date",due:"2026-12-10"});
 const task=row("next-task",{bucket:"short",due:"2026-12-10",plannedFor:"2026-12-10"});
 const ui=run([old,next,task],{now});ui.plan("Fresh start");
 const yesterdayButton=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent===old.text);
 assert.ok(yesterdayButton);ui.app.setActive(yesterdayButton);
 now.splice(2,3,10,0,2);ui.app.resume("focus");
 assert.equal(ui.get("title").textContent,"Fresh start");
 assert.doesNotMatch(contents(ui.body),/Synthetic yesterday event/);
 assert.match(contents(ui.body),/Synthetic new morning event.*Due today/);
 assert.match(ui.note(),/The day changed/);
 assert.equal(tree(ui.body).find(n=>n.textContent==="Due or overdue · 2").focused,true);
 yesterdayButton.onclick();assert.equal(ui.get("title").textContent,"Fresh start");
 assert.deepEqual(ui.app.stored(),[old,next,task]);assert.deepEqual(ui.app.writes,[]);
});

test("open Fresh start restores the same row when a now-overdue task still appears",()=>{
 const now=[2026,11,9,23,57],task=row("follow",{text:"Synthetic review task",bucket:"short",due:today});
 const next=row("next",{text:"Synthetic morning event",bucket:"short",kind:"date",due:"2026-12-10"});
 const ui=run([task,next],{now});ui.plan("Fresh start");
 const control=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent===task.text);
 assert.ok(control);ui.app.setActive(control);
 now.splice(2,3,10,0,1);ui.app.tick();
 const current=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent===task.text);
 assert.ok(current?.focused);assert.notEqual(current,control);
 assert.match(contents(current),/Overdue/);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start does not reuse an outdated list after the day and another tab change",()=>{
 const now=[2026,11,9,23,57],old=row("old",{text:"Synthetic old event",bucket:"short",kind:"date",due:today});
 const saved=store([old]),ui=run([],{now,sharedStore:saved});ui.plan("Fresh start");
 saved.set(key,JSON.stringify([row("latest",{due:"2026-12-10"})]));
 now.splice(2,3,10,0,1);ui.app.resume("focus");
 assert.match(ui.note(),/changed in another window/);assert.equal(ui.app.refreshVisible(),true);
 assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start shows the next useful window after the first closes without refreshing the whole sheet",()=>{
 const now=[2026,11,9,16,45],early=row("early",{text:"Sample first office",bucket:"short",due:"2026-12-13",windowEnd:{day:today,time:"17:00",cost:10,due:"2026-12-13"}}),
 later=row("later",{text:"Sample second office",bucket:"short",due:"2026-12-13",windowEnd:{day:today,time:"18:00",cost:10,due:"2026-12-13"}});
 const ui=run([early,later],{now});ui.plan("Fresh start");
 const control=name=>tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent===name);
 const first=control(early.text),allDates=tree(ui.body).find(n=>n.textContent==="All dates");assert.ok(first);
 ui.app.setActive(first);now[3]=17;now[4]=0;ui.app.resume("focus");
 const second=control(later.text);assert.ok(second?.focused);assert.equal(control(early.text),undefined);
 assert.ok(tree(ui.body).includes(allDates));
 first.onclick();assert.equal(ui.get("title").textContent,"Fresh start");
 now[3]=18;ui.app.tick();assert.match(contents(second),/Window closed/);
 assert.deepEqual(ui.app.writes,[]);
});

test("a closing window does not promote an outdated candidate from storage or steal unrelated focus",()=>{
 const now=[2026,11,9,16,45],early=row("early",{text:"Sample close",bucket:"short",due:"2026-12-13",windowEnd:{day:today,time:"17:00",cost:10,due:"2026-12-13"}}),
 later=row("later",{text:"Sample next",bucket:"short",due:"2026-12-13",windowEnd:{day:today,time:"18:00",cost:10,due:"2026-12-13"}});
 const shared=store([early,later]),ui=run([],{now,sharedStore:shared});ui.plan("Fresh start");
 ui.app.setActive(ui.get("close"));
 shared.set(key,JSON.stringify([early,{...later,text:"Different text saved elsewhere"}]));
 now[3]=17;now[4]=0;ui.app.resume("focus");
 assert.doesNotMatch(contents(ui.body),/Sample next|Different text saved elsewhere/);
 assert.match(ui.note(),/load latest entries/i);assert.deepEqual(ui.app.writes,[]);
});

test("foreground return skips already elapsed windows and keeps a different active control in place",()=>{
 const now=[2026,11,9,15,0],windows=["16:00","17:00","18:00"].map((time,i)=>row("w"+i,{text:"Synthetic office "+(i+1),bucket:"short",due:"2026-12-13",windowEnd:{day:today,time,cost:10,due:"2026-12-13"}}));
 const ui=run(windows,{now});ui.plan("Fresh start");
 const date=tree(ui.body).find(n=>n.tag==="button"&&n.textContent==="All dates");ui.app.setActive(date);
 now[3]=17;now[4]=30;ui.app.resume("focus");
 const next=tree(ui.body).find(n=>n.tag==="button"&&n.childNodes[0]?.textContent===windows[2].text);
 assert.ok(next);assert.notEqual(next.focused,true);assert.ok(tree(ui.body).includes(date));
 assert.doesNotMatch(contents(ui.body),/Synthetic office [12]/);assert.deepEqual(ui.app.writes,[]);
});

test("Fresh start keeps a due-today closing task visible when its window ends",()=>{
 const now=[2026,11,9,16,45],lead=row("lead",{text:"Synthetic due lead",bucket:"short",due:today}),
 due=row("due",{text:"Synthetic due window",bucket:"short",due:today,windowEnd:{day:today,time:"17:00",cost:10,due:today}}),
 next=row("next",{text:"Synthetic future window",bucket:"short",due:"2026-12-13",windowEnd:{day:today,time:"18:00",cost:10,due:"2026-12-13"}});
 const ui=run([lead,due,next],{now});ui.plan("Fresh start");
 now[3]=17;now[4]=0;ui.app.resume("focus");
 assert.match(contents(ui.body),/Synthetic due window.*Window closed/);
 assert.doesNotMatch(contents(ui.body),/Synthetic future window/);
 assert.deepEqual(ui.app.writes,[]);
});
