const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today}=require("./harness.cjs");
const get=(app,id)=>app.receiptControl("import-"+id);
const open=app=>{const panel=get(app,"examples");panel.open=true;panel.ontoggle();return get(app,"example-list");};
test("backup review separates new destinations, existing IDs, and repeats within the file",async()=>{
 const local=row("local"),inbox=row("in"),app=load([local]);
 await app.previewRows([inbox,inbox,{...local,text:"Different copy"},row("goal",{bucket:"long"}),
   row("idea",{bucket:"ideas"}),row("finished",{done:true}),row("date",{bucket:"short",kind:"date",due:today})]);
 assert.match(get(app,"routes").textContent,/1 Inbox · 1 Long-term · 1 Ideas · 1 Important date · 1 Done/);
 assert.match(get(app,"skipped").textContent,/1 already on this device · 1 repeated in this file/);
 assert.match(get(app,"skipped").textContent,/first copy/);
 assert.deepEqual(app.stored(),[local]);assert.deepEqual(app.writes,[]);
 app.confirmImport();assert.equal(app.stored().length,6);assert.deepEqual(app.stored()[0],local);
});
test("the optional preview mounts no item rows until opened and at most eight for a large backup",async()=>{
 const app=load([]),rows=Array.from({length:2500},(_,i)=>row("synthetic-"+i));
 await app.previewRows(rows);assert.equal(get(app,"examples").open,false);
 assert.equal(get(app,"example-list").childNodes.length,0);
 const list=open(app);assert.equal(list.childNodes.length,8);
 assert.equal(get(app,"examples-count").textContent,"First 8 of 2500 new items, in file order. Import includes all 2500, not just these examples.");
 assert.equal(list.childNodes[0].childNodes[0].textContent,"synthetic-0");
 assert.match(list.childNodes[7].childNodes[1].textContent,/Inbox/);
 assert.deepEqual(app.writes,[]);
});
test("a newer file or Cancel clears the previous preview’s item text and open state",async()=>{
 const app=load([]); await app.previewRows([row("File one")]);open(app);
 await app.previewRows([row("File two")]);
 assert.equal(get(app,"examples").open,false);assert.equal(get(app,"example-list").childNodes.length,0);
 assert.equal(open(app).childNodes[0].childNodes[0].textContent,"File two");
 app.cancelImport();assert.equal(get(app,"example-list").childNodes.length,0);assert.deepEqual(app.writes,[]);
});
test("a malformed row is pinpointed but never partially imported",async()=>{
 const app=load([]);await app.previewRows([row("Good"),null,row("Also good")]);
 assert.match(app.importResult(),/Couldn’t read.*Item 2.*Nothing imported/i);
 assert.equal(app.previewOpen(),false);app.confirmImport();assert.deepEqual(app.writes,[]);
});
test("a plan changed after review resets the examples and keeps the final confirmation explicit",async()=>{
 const now=[2026,11,9,23,59],local=["x","y","z"].map(id=>row(id,{plannedFor:today})),app=load(local,{now});
 const proposed=row("future copy",{plannedFor:today});await app.previewRows([proposed]);open(app);
 now.splice(0,5,2026,11,10,0,0);app.confirmImport();
 assert.match(app.previewNotice(),/Review this preview/);
 assert.equal(get(app,"examples").open,false);assert.equal(get(app,"example-list").childNodes.length,0);
 assert.deepEqual(app.writes,[]);app.confirmImport();assert.equal(app.stored().length,4);
});

test("an already-restored backup explains the skip without requiring confirmation",async()=>{
 const local=row("local",{bucket:"short",due:today}),app=load([local]);
 await app.previewRows([{...local,text:"Older title"}]);
 assert.match(app.importResult(),/No new items.*1 already on this device/);
 assert.equal(app.previewOpen(),false);app.confirmImport();assert.deepEqual(app.stored(),[local]);assert.deepEqual(app.writes,[]);
});

const compareHost=(app,onlySkipped=false)=>get(app,onlySkipped?"result-differences":"differences");
const compare=(app,onlySkipped=false)=>{
 const details=compareHost(app,onlySkipped).childNodes[0];assert.ok(details,"difference disclosure");
 details.open=true;details.ontoggle();return details;
};
const deepText=node=>[node.textContent,...node.childNodes.map(deepText)].filter(Boolean).join(" ");
test("backup comparison shows changed saved fields and still imports only new IDs",async()=>{
 const original=row("same",{text:"On this phone",bucket:"short",due:today,firstStep:"Open folder"});
 const old={...original,text:"Old wording",bucket:"inbox",due:"",firstStep:"Call the office"};
 const fresh=row("fresh"),app=load([original]);
 await app.previewRows([old,fresh]);
 let details=compare(app);assert.match(deepText(details),/1 backup row differs/i);
 assert.match(deepText(details),/On this device.*On this phone.*In this backup.*Old wording/s);
 assert.match(deepText(details),/Open folder.*Call the office/s);
 assert.deepEqual(app.writes,[]);
 app.confirmImport();
 assert.deepEqual(app.stored(),[original,fresh]);assert.equal(compareHost(app).childNodes.length,0);
});
test("a backup with no new entries can still be compared without an import button",async()=>{
 const local=row("same",{due:today}),app=load([local]);
 await app.previewRows([{...local,due:"2026-12-28"}]);
 assert.equal(app.previewOpen(),false);
 assert.match(deepText(compare(app,true)),/deadline/i);
 app.confirmImport();assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),[local]);
});
test("identical backup rows do not produce a difference disclosure",async()=>{
 const local=row("same"),app=load([local]);
 await app.previewRows([local]);
 assert.equal(compareHost(app,true).childNodes.length,0);
 assert.match(app.importResult(),/No new items/);
});
test("differences past identical long prefixes are visible in the comparison",async()=>{
 const prefix="A".repeat(2500),local=row("same",{text:prefix+"Check the red folder"}),app=load([local]);
 await app.previewRows([{...local,text:prefix+"Look in the blue folder"}]);
 assert.match(deepText(compare(app,true)),/Check the red folder.*Look in the blue folder/s);
});
test("large difference sets show eight comparisons on demand and clear on file change",async()=>{
 const local=Array.from({length:70},(_,i)=>row("same-"+i)),app=load(local);
 await app.previewRows(local.map(e=>({...e,text:e.text+" old"})));
 const details=compareHost(app,true).childNodes[0];
 assert.equal(details.open,false);assert.equal(details.childNodes.length,1);
 const shown=compare(app,true);assert.match(deepText(shown),/First 8 of 70/i);
 assert.equal(shown.childNodes.at(-1).childNodes.length,8);
 await app.previewRows([row("new one")]);
 assert.equal(compareHost(app,true).childNodes.length,0);
 app.cancelImport();assert.equal(compareHost(app).childNodes.length,0);
 assert.deepEqual(app.writes,[]);
});

test("a no-new comparison can be dismissed without leaving private text in the footer",async()=>{
 const local=row("same",{text:"On-device synthetic"}),app=load([local]);
 await app.previewRows([{...local,text:"Old synthetic version"}]);
 const panel=compare(app,true),button=panel.childNodes.find(n=>n.textContent==="Dismiss comparison");
 assert.ok(button);button.onclick();
 assert.equal(compareHost(app,true).childNodes.length,0);
 assert.ok(app.receiptControl("import").focused);
 assert.deepEqual(app.writes,[]);
});

test("backup plan counts match a per-day reference for mixed plans and duplicate days",async()=>{
 const datePool=['','2026-12-08','2026-12-09','2026-12-10','2027-01-01','2028-02-29'];
 const days=e=>[...new Set([e.plannedFor,e.extraPlanFor].filter(Boolean))];
 const planned=(e,d)=>!e.done&&e.bucket!=='ideas'&&e.kind!=='date'&&days(e).includes(d);
 function expected(local,file){
  const used=new Set(local.map(e=>e.id)),fresh=file.filter(e=>{if(used.has(e.id))return false;used.add(e.id);return true});
  const total=(rows,day)=>rows.filter(e=>planned(e,day)).length;
  return local.concat(fresh.map(item=>{
   const e={...item};
   for(const day of days(item)){
    if(day<today||!planned(item,day))continue;
    const count=total(local,day);
    const primary=item.plannedFor===day;
    if(count+total(fresh,day)>3){
     if(item.plannedFor===day){e.plannedFor='';delete e.todayRank}
     if(item.extraPlanFor===day){e.extraPlanFor='';delete e.extraPlanRank}
    }else if(count){delete e[primary?'todayRank':'extraPlanRank']}
   }
   return e;
  }));
 }
 let state=10273;
 const pick=n=>((state=(Math.imul(state,1664525)+1013904223)>>>0)>>>8)%n;
 const make=(id,i)=>{
  const main=datePool[pick(datePool.length)], extra=datePool[pick(datePool.length-1)];
  if(i%11===0)return row(id,{kind:'date',bucket:'short',due:today,plannedFor:main,extraPlanFor:extra});
  return row(id,{
   bucket:['inbox','short','long','ideas'][pick(4)],done:pick(5)===0,
   plannedFor:main,extraPlanFor:extra,todayRank:pick(5),extraPlanRank:pick(5),reviewOn:'2026-12-22'
  });
 };
 for(let round=0;round<18;round++){
  const local=Array.from({length:round%8},(_,i)=>make('local-'+i,i+1));
  const file=Array.from({length:5+round%11},(_,i)=>make(i===0&&local.length?'local-0':'file-'+i,i+1));
  file.splice(2,0,{...file[1],text:'Mid-file duplicate of '+file[1].id});
  const app=load(local);await app.previewRows(file);
  assert.deepEqual(app.writes,[], 'preview is read-only');
  app.confirmImport();
  assert.deepEqual(app.stored(),expected(local,file),'fixture '+round);
 }
});

test("backup preview keeps readable notes and asks before leaving impossible calendar dates unset",async()=>{
 const note=row("bad-calendar",{text:"Preserve this exact note\nincluding its second line",bucket:"short",
  due:"2027-02-31",plannedFor:"2027-13-02",todayRank:2,extraPlanFor:"2028-02-29",extraPlanRank:1,firstStep:"Read the next line"});
 const valid=row("leap-day",{due:"2028-02-29",plannedFor:"2028-02-29"});
 const input=[note,valid],before=JSON.stringify(input);
 const app=load([]);await app.previewRows(input);
 assert.equal(app.previewOpen(),true);
 assert.match(app.previewText(),/1 invalid deadline.*1 invalid planned day.*left unset.*original backup file/i);
 assert.equal(app.importLabel(),"Import 2 items without invalid dates");
 assert.deepEqual(app.writes,[]);
 app.cancelImport();app.confirmImport();assert.deepEqual(app.writes,[]);
 await app.previewRows(input);app.confirmImport();
 const [fixed,leap]=app.stored();
 const {todayRank,...withoutRank}=note;
 assert.deepEqual(fixed,{...withoutRank,due:"",plannedFor:""});
 assert.deepEqual(leap,valid);
 assert.equal(JSON.stringify(input),before);
 assert.match(app.importResult(),/Imported 2 items.*invalid deadline.*invalid planned day/i);
});

test("only new first copies count toward the invalid-date notice",async()=>{
 const saved=row("existing",{due:"2027-02-31"}),winner=row("new",{text:"First copy",due:"2028-02-29"});
 const app=load([saved]);await app.previewRows([{...saved,text:"Skip this old copy"},winner,
  {...winner,text:"Ignore later duplicate",due:"2027-02-31",plannedFor:"2027-13-01"}]);
 assert.doesNotMatch(app.previewText(),/invalid date|invalid deadline|invalid planned day/);
 assert.equal(app.importLabel(),"Import 1 item");
 app.confirmImport();assert.deepEqual(app.stored(),[saved,winner]);
});

test("a structurally malformed backup still imports nothing even beside a recoverable date",async()=>{
 const app=load([]);await app.previewRows([row("valid-text",{due:"2027-02-29"}),row("invalid-event",{kind:"date",bucket:"short",due:"2027-02-29"})]);
 assert.equal(app.previewOpen(),false);assert.match(app.importResult(),/Item 2.*Nothing imported/);
 app.confirmImport();assert.deepEqual(app.writes,[]);
});

test("recovering dates does not roll a bad planned day forward or fabricate review and completion dates",async()=>{
 const finished=row("old",{done:true,text:"Already completed",plannedFor:"0000-12-19",todayRank:0,completedOn:"2026-12-10"});
 const inbox=row("waiting",{reviewOn:"2026-12-12",plannedFor:"2027-02-30"});
 const app=load([]);await app.importRows([finished,inbox]);
 const [old,waiting]=app.stored();
 assert.equal(old.plannedFor,"");assert.equal(old.todayRank,undefined);
 assert.equal(old.completedOn,"2026-12-10");assert.equal(old.done,true);
 assert.equal(waiting.plannedFor,"");assert.equal(waiting.reviewOn,"2026-12-12");
 assert.match(app.importResult(),/2 invalid planned days/i);
});

test("a pending backup read can be canceled without parsing or changing entries",async()=>{
 const app=load([row("existing")]);
 const input=app.receiptControl("file");
 let finish, parsed=0;
 const read=input.onchange({target:{files:[{text:()=>new Promise(r=>{finish=r})}]}});
 const cancel=app.receiptControl("cancel-backup-read");
 assert.match(app.importResult(),/reading backup/i);
 assert.equal(cancel.hidden,false);
 assert.equal(cancel.focused,true);
 cancel.onclick();
 finish({toString(){parsed++;return '[{"id":"late","text":"Late"}]'}});
 await read;
 assert.equal(parsed,0);
 assert.equal(app.previewOpen(),false);
 assert.equal(cancel.hidden,true);
 assert.match(app.importResult(),/canceled.*no entries changed/i);
 assert.equal(app.receiptControl("import").focused,true);
 assert.deepEqual(app.stored(),[row("existing")]);
});

test("only the latest file is parsed after a slow backup read is replaced",async()=>{
 const app=load([]);
 const input=app.receiptControl("file");
 let finish,parsed=0;
 const earlier=input.onchange({target:{files:[{text:()=>new Promise(r=>{finish=r})}]}});
 await app.previewRows([row("latest")]);
 finish({toString(){parsed++;return "not JSON"}});
 await earlier;
 assert.equal(parsed,0);
 assert.equal(app.previewOpen(),true);
 assert.equal(app.receiptControl("cancel-backup-read").hidden,true);
 assert.equal(app.writes.length,0);
 app.confirmImport();
 assert.equal(app.stored()[0].id,"latest");
});

test("backup read failure leaves Import ready to retry",async()=>{
 const app=load([]);
 await app.receiptControl("file").onchange({target:{files:[{text:async()=>{throw Error("I/O")}}]}});
 assert.equal(app.receiptControl("cancel-backup-read").hidden,true);
 assert.equal(app.receiptControl("import").focused,true);
 assert.match(app.importResult(),/couldn’t read/i);
 await app.previewRows([row("retry")]);
 assert.equal(app.previewOpen(),true);
 assert.equal(app.writes.length,0);
});

test("backup confirmation asks for another review when loaded changes alter the plan",async()=>{
 const sharedStore=new Map([["quick-capture-v1",JSON.stringify([row("local")])]]);
 const app=load([],{sharedStore});
 await app.previewRows([row("incoming"),row("other")]);
 sharedStore.set("quick-capture-v1",JSON.stringify([row("local"),row("incoming")]));
 app.refresh();
 app.confirmImport();
 assert.equal(app.previewOpen(),true);
 assert.match(app.previewNotice(),/entries changed.*review/i);
 assert.equal(app.stored().some(e=>e.id==="other"),false);
 app.confirmImport();
 assert.equal(app.stored().some(e=>e.id==="other"),true);
});

test("backup confirmation refreshes after midnight without writing before review",async()=>{
 const now=[2026,11,9,23,59];
 const app=load([], {now});
 const rows=Array.from({length:4},(_,i)=>row("p"+i,{plannedFor:today}));
 await app.previewRows(rows);
 assert.match(app.previewText(),/won’t fit/);
 now[2]=10; now[3]=0;
 app.confirmImport();
 assert.equal(app.previewOpen(),true);
 assert.match(app.previewNotice(),/day changed.*review/i);
 assert.doesNotMatch(app.previewText(),/won’t fit/);
 assert.equal(app.writes.length,0);
 app.confirmImport();
 assert.deepEqual(app.stored().map(e=>e.plannedFor),rows.map(e=>e.plannedFor));
});

test("a reused backup preview still cannot overwrite changes saved by another tab",async()=>{
 const sharedStore=new Map([["quick-capture-v1",JSON.stringify([row("local")])]]);
 const app=load([],{sharedStore});
 await app.previewRows([row("incoming")]);
 sharedStore.set("quick-capture-v1",JSON.stringify([row("local"),row("other-tab")]));
 app.confirmImport();
 assert.deepEqual(app.stored().map(e=>e.id),["local","other-tab"]);
 assert.match(app.previewNotice(),/load latest/i);
 assert.equal(app.writes.length,0);
});

test("conflicting copies inside a backup show the exact kept and skipped rows before confirmation",async()=>{
 const first=row("twice",{text:"Kept synthetic wording",bucket:"short",due:today});
 const duplicate={...first,text:"Different synthetic wording",due:"2026-12-28"};
 const app=load([]);
 await app.previewRows([first,row("another"),duplicate]);
 assert.match(get(app,"skipped").textContent,/1 repeated in this file/);
 const disclosure=compare(app);
 assert.match(deepText(disclosure),/Backup row 3/);
 assert.match(deepText(disclosure),/First copy in this backup \(row 1\).*Kept synthetic wording.*Skipped copy.*Different synthetic wording/s);
 assert.deepEqual(app.writes,[]);
 app.confirmImport();assert.deepEqual(app.stored(),[first,row("another")]);
});

test("identical in-file duplicates stay quiet and a device copy takes precedence in comparisons",async()=>{
 const x=row("same-in-file");
 const fresh=load([]);await fresh.previewRows([x,x]);
 assert.equal(compareHost(fresh).childNodes.length,0);
 const local={...x,text:"Local synthetic copy"},app=load([local]);
 await app.previewRows([x,{...x,text:"Second synthetic copy"},row("different-id")]);
 const detail=deepText(compare(app));
 assert.match(detail,/2 backup rows differ/);
 assert.match(detail,/On this device.*Local synthetic copy.*Second synthetic copy/s);
 assert.doesNotMatch(detail,/First copy in this backup/);
});

test("many conflicting copies in one file keep the comparison bounded and cancellation writes nothing",async()=>{
 const a=row("repeat"), copies=Array.from({length:23},(_,i)=>({...a,text:"Copy variant "+i}));
 const app=load([]);await app.previewRows([a,...copies]);
 const summary=compareHost(app).childNodes[0];
 assert.ok(summary);assert.equal(summary.childNodes.length,1);
 const open=compare(app);
 assert.match(deepText(open),/First 8 of 23/);
 assert.equal(open.childNodes.at(-1).childNodes.length,8);
 app.cancelImport();assert.deepEqual(app.writes,[]);
});

test("a backup-only priority date and order change is visible without changing the device plan",async()=>{
 const local=row("task",{bucket:"short",plannedFor:today,todayRank:0,extraPlanFor:"2026-12-10",extraPlanRank:1}),app=load([local]);
 await app.previewRows([{...local,todayRank:2,extraPlanFor:"2026-12-11",extraPlanRank:undefined}]);
 const text=deepText(compare(app,true));
 assert.match(text,/Priority plan.*On this device: 2026-12-09 \(order 1\).*2026-12-10 \(order 2\).*In this backup: 2026-12-09 \(order 3\).*2026-12-11/s);
 assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),[local]);
});
test("equivalent priority days stored in reverse field order do not count as different",async()=>{
 const local=row("task",{plannedFor:today,todayRank:0,extraPlanFor:"2026-12-10",extraPlanRank:1});
 const app=load([local]);
 await app.previewRows([{...local,plannedFor:local.extraPlanFor,todayRank:1,extraPlanFor:today,extraPlanRank:0}]);
 assert.equal(compareHost(app,true).childNodes.length,0);
});
test("goal wording changes in repeated backup rows are shown without changing the first copy",async()=>{
 const first=row("goal",{bucket:"long",nextStep:"Measure the frame"}),app=load([]);
 await app.previewRows([first,{...first,nextStep:"Check the hinge"}]);
 assert.match(deepText(compare(app)),/Goal next step.*row 1.*Measure the frame.*Skipped copy: Check the hinge/s);
 assert.deepEqual(app.writes,[]);app.confirmImport();assert.deepEqual(app.stored(),[first]);
});
test("backup comparison distinguishes weekly task repeats from no repeat",async()=>{
 const local=row("task",{bucket:"short",due:today,weeklyRepeat:true}),app=load([local]);
 await app.previewRows([{...local,weeklyRepeat:undefined}]);
 assert.match(deepText(compare(app,true)),/Repeats.*On this device: Weekly.*In this backup: Not set/s);
 assert.deepEqual(app.writes,[]);
});
test("backup comparison reports a changed monthly anchor without changing its deadline",async()=>{
 const local=row("task",{bucket:"short",due:"2027-02-28",monthlyRepeatDay:29}),app=load([local]);
 await app.previewRows([{...local,monthlyRepeatDay:31}]);
 const text=deepText(compare(app,true));assert.match(text,/Monthly on day 29.*Monthly on day 31/s);
 assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),[local]);
});

const chooseFile=(app,name,contents)=>app.receiptControl("file").onchange({target:{files:[{name,text:async()=>contents}]}});
const pickedFile=app=>get(app,"file-name");
test("backup preview shows the exact selected filename as text and clears it on cancel",async()=>{
 const app=load([]),name="Dec18 <backup> copy.json";
 await chooseFile(app,name,JSON.stringify([row("synthetic")]));
 assert.equal(pickedFile(app).textContent,name);
 assert.equal(pickedFile(app).hidden,false);
 assert.deepEqual(app.writes,[]);
 app.cancelImport();assert.equal(pickedFile(app).textContent,"");assert.equal(pickedFile(app).hidden,true);
});
test("a changed preview retains its source filename",async()=>{
 const now=[2026,11,9,23,58],app=load([row("one",{plannedFor:today}),row("two",{plannedFor:today}),row("three",{plannedFor:today})],{now});
 await chooseFile(app,"last-night.json",JSON.stringify([row("incoming",{plannedFor:today})]));
 now.splice(0,5,2026,11,10,0,3);app.confirmImport();
 assert.match(app.previewNotice(),/review this preview/i);
 assert.equal(pickedFile(app).textContent,"last-night.json");assert.deepEqual(app.writes,[]);
});
test("only the current asynchronous file can identify the visible preview",async()=>{
 const app=load([]),input=app.receiptControl("file");let finish;
 const earlier=input.onchange({target:{files:[{name:"older.json",text:()=>new Promise(r=>{finish=r})}]}});
 await chooseFile(app,"newer.json",JSON.stringify([row("newer")]));
 finish(JSON.stringify([row("older")]));await earlier;
 assert.equal(pickedFile(app).textContent,"newer.json");assert.deepEqual(app.writes,[]);
});
test("invalid JSON and non-backup JSON point to the next step and never write",async()=>{
 const app=load([row("kept")]);
 await chooseFile(app,"damaged.json","[{");
 assert.match(app.importResult(),/not valid JSON.*original backup/i);
 await chooseFile(app,"not-a-backup.json",'{"name":"example"}');
 assert.match(app.importResult(),/doesn’t contain a Quick Capture entry list.*Export backup/i);
 assert.equal(app.previewOpen(),false);assert.equal(pickedFile(app).hidden,true);assert.deepEqual(app.writes,[]);
});
test("an older backup with a UTF-8 byte-order mark still opens for explicit review",async()=>{
 const app=load([]);
 await chooseFile(app,"older.json","\uFEFF"+JSON.stringify([row("older")]));
 assert.equal(app.previewOpen(),true);assert.deepEqual(app.writes,[]);
 app.confirmImport();assert.equal(app.stored().length,1);
});

test("backup comparison explains progress-only differences without overwriting either copy",async()=>{
 const prior={id:"p1",date:today,text:"Measured the frame"};
 const original=row("repair",{bucket:"long",progressNotes:[prior]});
 const file={...original,progressNotes:[{...prior,text:"Recorded the hinge size"}]};
 const app=load([original]);await app.previewRows([file]);
 const detail=deepText(compare(app,true));
 assert.match(detail,/Goal progress log.*On this device.*1 note.*Measured the frame.*In this backup.*1 note.*Recorded the hinge size/s);
 app.confirmImport();assert.deepEqual(app.stored(),[original]);assert.deepEqual(app.writes,[]);
});
test("progress notes missing from one copy show the count and a bounded changed excerpt",async()=>{
 const prefix="Synthetic matching opening ".repeat(13);
 const note={id:"p1",date:today,text:prefix+"Use the blue hinge"};
 const original=row("repair",{bucket:"long",progressNotes:[note]});
 const app=load([original]);await app.previewRows([{...original,progressNotes:[{...note,text:prefix+"Use the red hinge"}]}]);
 let detail=deepText(compare(app,true));
 assert.match(detail,/blue hinge.*red hinge/s);assert.ok(!detail.includes(prefix));
 await app.previewRows([{...original,progressNotes:undefined}]);
 detail=deepText(compare(app,true));assert.match(detail,/Goal progress log.*1 note.*In this backup.*No progress notes/s);
 assert.deepEqual(app.writes,[]);
});
test("backup comparison also reports the current milestone and reached state",async()=>{
 const original=row("repair",{bucket:"long",milestone:"Order materials"});
 const app=load([original]);await app.previewRows([{...original,milestoneReached:true,milestoneReachedOn:today}]);
 assert.match(deepText(compare(app,true)),/Current milestone.*Order materials.*Reached: Order materials/s);
 assert.deepEqual(app.writes,[]);
});
test("unchanged exact goal logs do not trigger backup differences; malformed text is not quoted",async()=>{
 const log=[{id:"p1",date:today,text:"A visible note"}], original=row("repair",{bucket:"long",progressNotes:log});
 const app=load([original]);await app.previewRows([{...original,progressNotes:[{...log[0]}]}]);
 assert.equal(compareHost(app,true).childNodes.length,0);
 await app.previewRows([{...original,progressNotes:[{...log[0],date:"invalid",text:"Do not print this damaged row"}]}]);
 const detail=deepText(compare(app,true));assert.match(detail,/Couldn’t read the progress log/);
 assert.doesNotMatch(detail,/Do not print/);assert.deepEqual(app.writes,[]);
});

function nativeReads(){
 const reads=[];
 const FileReader=class {
  constructor(){this.readyState=0;reads.push(this)}
  readAsText(file,encoding){this.file=file;this.encoding=encoding;this.readyState=1}
  abort(){this.aborted=true;this.readyState=2;this.onabort?.()}
  finish(contents){this.result=contents;this.readyState=2;this.onload?.()}
  fail(){this.readyState=2;this.onerror?.()}
 };
 const app=load([row("saved")],{fileReader:FileReader});
 const control=id=>app.receiptControl(id);
 const read=name=>control("file").onchange({target:{files:[{name,text:async()=>{throw Error("Native reader should be used")}}]}});
 return {app,reads,read,control};
}

test("Cancel stops the native backup read, clears progress and ignores late completion",async()=>{
 const {app,read,reads,control}=nativeReads();
 const pending=read("large.json");
 assert.equal(reads[0]?.encoding,"UTF-8");
 assert.equal(control("cancel-backup-read").focused,true);
 reads[0].onprogress?.({lengthComputable:true,loaded:6,total:10});
 const progress=control("backup-read-progress");
 assert.equal(progress.hidden,false);assert.equal(progress.value,60);
 control("cancel-backup-read").onclick();
 await pending;
 assert.equal(reads[0].aborted,true);assert.equal(progress.hidden,true);
 reads[0].finish(JSON.stringify([row("late")]));
 assert.match(app.importResult(),/canceled/i);assert.deepEqual(app.stored(),[row("saved")]);
 assert.equal(app.previewOpen(),false);assert.deepEqual(app.writes,[]);
});

test("choosing a new backup aborts the older native read and resets its progress",async()=>{
 const {app,read,reads,control}=nativeReads();
 const prior=read("old.json");
 reads[0]?.onprogress?.({lengthComputable:true,loaded:80,total:100});
 const next=read("new.json");
 assert.equal(reads[0]?.aborted,true);assert.equal(control("backup-read-progress").hidden,true);
 const newRow=row("new",{text:"Café — next step 🛠"});
 reads[1].finish("\uFEFF"+JSON.stringify([newRow]));
 await Promise.all([prior,next]);
 assert.equal(pickedFile(app).textContent,"new.json");assert.deepEqual(app.writes,[]);
 app.confirmImport();assert.deepEqual(app.stored(),[row("saved"),newRow]);
});

test("a read error hides progress, returns focus and leaves the existing list untouched",async()=>{
 const {app,read,reads,control}=nativeReads();
 const pending=read("unavailable.json");
 assert.equal(reads.length,1);
 reads[0].onprogress?.({lengthComputable:false,loaded:4,total:0});
 assert.equal(control("backup-read-progress").hidden,true);
 reads[0].fail();await pending;
 assert.match(app.importResult(),/file is available.*Nothing imported/i);
 assert.equal(control("cancel-backup-read").hidden,true);
 assert.equal(control("import").focused,true);assert.deepEqual(app.writes,[]);
});

test("backup comparison shows changed resume cues, follow-ups, and actual time without replacing the saved task",async()=>{
 const prefix="x".repeat(175), local=row("same",{bucket:"short",checkpoint:{note:prefix+" Blue folder",at:1},
  waiting:{on:"Office reply",day:"2026-12-22",next:"Call the office"},actualMinutes:64,estimateMinutes:80});
 const old={...local,checkpoint:{note:prefix+" Red folder",at:2},waiting:{on:"Parts delivery",day:"2026-12-23",next:"Check tracking"},actualMinutes:20};
 const fresh=row("another"),app=load([local]);
 await app.previewRows([old,fresh]);
 const shown=deepText(compare(app));
 assert.match(shown,/Pause note.*Blue folder.*Red folder/s);
 assert.match(shown,/Waiting on.*Office reply.*Parts delivery/s);
 assert.match(shown,/Follow-up date.*Dec 22.*Dec 23/s);
 assert.match(shown,/Follow-up action.*Call the office.*Check tracking/s);
 assert.match(shown,/Time worked.*1 hr 4 min.*20 min/s);
 assert.doesNotMatch(shown,/Estimate\n/);assert.deepEqual(app.writes,[]);
 app.confirmImport();assert.deepEqual(app.stored(),[local,fresh]);
});
test("invalid return metadata is not echoed; removing a valid follow-up or pause shows it missing",async()=>{
 const local=row("same",{bucket:"short",checkpoint:{note:"Open the envelope",at:1},
  waiting:{on:"Envelope",day:"2026-12-22",next:"Read it"},actualMinutes:12});
 const old={...local,checkpoint:{note:"Never echo invalid checkpoint",at:null},
  waiting:{on:"Never echo invalid follow-up",day:"2026-02-31"},actualMinutes:0};
 const app=load([local]);await app.previewRows([old]);
 const shown=deepText(compare(app,true));assert.match(shown,/Open the envelope.*Not set/s);
 assert.match(shown,/Envelope.*Not set/s);assert.doesNotMatch(shown,/Never echo invalid/);
 assert.deepEqual(app.stored(),[local]);assert.deepEqual(app.writes,[]);
});
test("an unchanged pause note with a different timestamp or equivalent whitespace is not a wording difference",async()=>{
 const same=row("same",{bucket:"short",checkpoint:{note:"Same cue",at:1}});
 const app=load([same]);await app.previewRows([{...same,checkpoint:{note:" Same cue ",at:2}}]);
 assert.equal(compareHost(app,true).childNodes.length,0);assert.deepEqual(app.writes,[]);
});

test("mixed repeat imports keep exact rows quiet and retain the first eight real differences in file order",async()=>{
 const rows=Array.from({length:45},(_,i)=>row("dup"+i,{text:"Synthetic note "+i}));
 const changed=new Set([1,3,7,9,12,14,23,33,42]);
 const incoming=rows.map((e,i)=>changed.has(i)?{...e,text:e.text+" changed"}:
  Object.fromEntries(Object.entries(e).reverse()));
 const app=load(rows);await app.previewRows(incoming);
 assert.equal(app.previewOpen(),false);
 const details=deepText(compare(app,true));
 assert.match(details,/9 backup rows differ.*First 8 of 9 differences/);
 assert.match(details,/Backup row 2.*Backup row 4.*Backup row 34/s);
 assert.doesNotMatch(details,/Backup row 1 ·|Backup row 43 ·/);
 assert.match(details,/Synthetic note 33 changed/);
 app.confirmImport();assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),rows);
});

test("a restored blank-ID task can be chosen for Tomorrow without changing other entries",async()=>{
 const blank=row("",{text:"Synthetic recoverable task",bucket:"short",created:12345});
 const local=row("local",{text:"Untouched local entry"}),app=load([local]);
 const file=[blank,{...blank,text:"Later duplicate",created:12346}];
 await app.previewRows(file);
 assert.match(app.previewText(),/1 missing entry ID will be restored/i);
 assert.deepEqual(app.writes,[]);
 app.confirmImport();
 const fixed=app.stored()[1];
 assert.notEqual(fixed.id,"");
 assert.deepEqual({...fixed,id:"",restoredBlankId:undefined},{...blank,restoredBlankId:undefined});
 app.pickTomorrow(fixed.id);
 assert.ok(app.stored()[1].plannedFor);
 assert.deepEqual(app.stored()[0],local);
 const reload=load(app.stored());await reload.previewRows(file);
 assert.equal(reload.previewOpen(),false);
 assert.match(reload.importResult(),/already on this device/);
 assert.deepEqual(reload.writes,[]);
});

test("blank-ID restoration neither captures an existing reference nor aliases an ordinary ID",async()=>{
 const blank=row("",{created:31415,bucket:"short",text:"Missing ID"});
 const reserved="recovered-blank-31415-1";
 const ref=row("dependent",{needs:reserved}),occupied=row("recovered-blank-31415-2");
 const app=load([ref]);await app.importRows([blank,occupied]);
 assert.deepEqual(app.stored(),[ref,{...blank,id:"recovered-blank-31415-3",restoredBlankId:true},occupied]);
 const again=load([occupied]);await again.previewRows([blank]);
 assert.equal(again.previewOpen(),true);
});

test("an already stored legacy blank ID is not rewritten and canceling a repair writes nothing",async()=>{
 const blank=row("",{bucket:"short",text:"Legacy saved row"});
 const current=load([blank]);await current.previewRows([blank]);
 assert.equal(current.previewOpen(),false);assert.deepEqual(current.writes,[]);
 assert.deepEqual(current.stored(),[blank]);
 const fresh=load([]);await fresh.previewRows([blank]);fresh.cancelImport();
 assert.deepEqual(fresh.writes,[]);
});

test("if a newer tab takes the proposed recovery ID, import asks for review again",async()=>{
 const blank=row("",{created:9,text:"Missing ID"}),other=row("recovered-blank-9-1");
 const sharedStore=new Map([["quick-capture-v1","[]"]]);
 const app=load([],{sharedStore});await app.previewRows([blank]);
 sharedStore.set("quick-capture-v1",JSON.stringify([other]));app.refresh();app.confirmImport();
 assert.match(app.previewNotice(),/Entries changed.*Review/);
 assert.deepEqual(app.stored(),[other]);assert.deepEqual(app.writes,[]);
 app.confirmImport();
 const recovered=app.stored()[1];assert.equal(recovered.id,"recovered-blank-9-2");
 const rebuilt=load([]);await rebuilt.importRows([recovered]);
 assert.deepEqual(rebuilt.stored(),[recovered]);
 await rebuilt.previewRows([blank]);assert.equal(rebuilt.previewOpen(),false);
});

test("a nonempty legacy ID, including whitespace, and valid link remain untouched",async()=>{
 const goal=row(" ",{bucket:"long",text:"Whitespace-ID goal",nextStep:"Open notebook"});
 const next=row("child",{bucket:"short",goalId:" "});
 const app=load([]);await app.importRows([goal,next]);
 assert.deepEqual(app.stored(),[goal,next]);
 assert.doesNotMatch(app.importResult(),/missing entry ID/);
});

test("large backup repair checks each repeated calendar day once per preview without writing",async()=>{
 let calls=0;
 const file=Array.from({length:64},(_,i)=>row("repeated-day-"+i,{
  bucket:"short",due:i%2?"2028-02-29":"2027-02-29"
 }));
 const app=load([],{onIsoDate:()=>calls++});calls=0;
 await app.previewRows(file);
 assert.match(app.previewText(),/32 invalid deadlines/);
 assert.equal(calls,2);
 assert.deepEqual(app.writes,[]);
 app.confirmImport();
 assert.equal(app.stored().filter(e=>e.due==="2028-02-29").length,32);
});

test("a duplicated primary and extra day consumes one slot and clears both only on overflow",async()=>{
 const day="2026-12-19";
 const incoming=row("two-slots",{bucket:"short",plannedFor:day,extraPlanFor:day,todayRank:2,extraPlanRank:2});
 const loc=[row("local-1",{plannedFor:day}),row("local-2",{plannedFor:day})];
 const fit=load(loc);await fit.previewRows([incoming]);
 assert.doesNotMatch(fit.previewText(),/won’t fit/);fit.confirmImport();
 const {todayRank,...withRoom}=incoming;assert.deepEqual(fit.stored(),[...loc,withRoom]);
 const full=load([...loc,row("local-3",{plannedFor:day})]);await full.previewRows([incoming]);
 assert.match(full.previewText(),/won’t fit/);assert.deepEqual(full.writes,[]);full.confirmImport();
 const {extraPlanRank,...withoutRanks}=withRoom;
 assert.deepEqual(full.stored().at(-1),{...withoutRanks,plannedFor:"",extraPlanFor:""});
});

test("a stale backup can reload from its preview and immediately show which rows are still new",async()=>{
 const local=row("local"), a=row("backupA"), b=row("backupB"),shared=storeRows([local]),app=load([local],{sharedStore:shared});
 await app.previewRows([a,b]);
 shared.set("quick-capture-v1",JSON.stringify([local,a]));
 app.confirmImport();
 assert.equal(app.receiptControl("import-reload").hidden,false);
 assert.equal(app.receiptControl("confirm-import").disabled,true);
 assert.equal(app.receiptControl("import-reload").focused,true);
 app.confirmImport();assert.deepEqual(app.writes,[]);
 app.receiptControl("import-reload").onclick();
 assert.equal(app.receiptControl("import-heading").focused,true);
 assert.match(app.previewText(),/1 new item · 1 skipped/);
 assert.match(app.previewNotice(),/Entries changed.*Review/);
 assert.deepEqual(app.stored(),[local,a]);assert.deepEqual(app.writes,[]);
 assert.equal(app.receiptControl("confirm-import").disabled,false);
 app.confirmImport();assert.deepEqual(app.stored(),[local,a,b]);
 assert.deepEqual(app.writes,["quick-capture-v1"]);
});

test("backup reload keeps file context through a repeated entry read failure, then restores confirmation",async()=>{
 let blocked=false;
 const local=row("local"), incoming=row("incoming"),app=load([local],{failRead:k=>k==="quick-capture-v1"&&blocked});
 await app.previewRows([incoming]);
 blocked=true;app.confirmImport();
 const retry=app.receiptControl("import-reload");
 assert.equal(retry.textContent,"Retry loading entries");
 retry.onclick();
 assert.match(app.previewNotice(),/Couldn’t load.*still selected/);
 assert.equal(app.previewOpen(),true);assert.deepEqual(app.writes,[]);
 blocked=false;retry.onclick();
 assert.match(app.previewNotice(),/Review this preview/);
 assert.deepEqual(app.writes,[]);
 app.confirmImport();assert.deepEqual(app.stored(),[local,incoming]);
});

test("if a newer tab already restored the whole backup, refreshing shows no new items without writing",async()=>{
 const rowA=row("backupA"),shared=storeRows([]),app=load([],{sharedStore:shared});
 await app.previewRows([rowA]);shared.set("quick-capture-v1",JSON.stringify([rowA]));
 app.confirmImport();app.receiptControl("import-reload").onclick();
 assert.equal(app.previewOpen(),false);
 assert.match(app.importResult(),/No new items/);
 app.confirmImport();assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),[rowA]);
});
function storeRows(rows){return new Map([["quick-capture-v1",JSON.stringify(rows)]]);}

const startCheckedBackup=(app,rows,name="synthetic-large.json")=>app.receiptControl("file").onchange({
 target:{value:name,files:[{name,text:async()=>JSON.stringify(rows)}]}
});
const nextBackupTurn=()=>new Promise(resolve=>setImmediate(resolve));
async function advanceBackup(app,until,max=30){
 for(let i=0;i<max&&!until();i++){
  app.tick();
  await nextBackupTurn();
 }
 assert.ok(until(),"expected backup stage was not reached");
}

test("large backup validation can be canceled between row batches without writing",async()=>{
 const app=load([row("keep")]),rows=Array.from({length:1501},(_,i)=>row("incoming-"+i));
 const task=startCheckedBackup(app,rows);await nextBackupTurn();
 const cancel=app.receiptControl("cancel-backup-read"),progress=app.receiptControl("backup-read-progress");
 assert.match(app.importResult(),/checking backup/i);assert.equal(cancel.hidden,false);
 assert.equal(progress.value,0);
 await advanceBackup(app,()=>progress.value>0);
 assert.ok(progress.value<100);assert.deepEqual(app.writes,[]);
 cancel.onkeydown({key:"Escape",preventDefault(){}});
 app.tick();await task;
 assert.match(app.importResult(),/canceled.*no entries changed/i);
 assert.equal(app.previewOpen(),false);assert.equal(progress.hidden,true);
 assert.deepEqual(app.stored(),[row("keep")]);assert.deepEqual(app.writes,[]);
});

test("a new file replaces an older large backup during validation",async()=>{
 const app=load([]),older=startCheckedBackup(app,Array.from({length:1201},(_,i)=>row("older-"+i)));
 await nextBackupTurn();
 assert.match(app.importResult(),/checking backup/i);
 await startCheckedBackup(app,[row("newer")],"newer.json");
 app.tick();await older;
 assert.match(app.previewText(),/1 new item/);
 assert.equal(app.previewOpen(),true);assert.deepEqual(app.writes,[]);
 app.confirmImport();assert.deepEqual(app.stored(),[row("newer")]);
});

test("a bad row across the batch boundary keeps its exact row number and blocks all writes",async()=>{
 const app=load([]),rows=Array.from({length:1501},(_,i)=>i===1049?null:row("entry-"+i));
 const task=startCheckedBackup(app,rows);await nextBackupTurn();
 assert.equal(app.previewOpen(),false);
 await advanceBackup(app,()=>/Item 1050/.test(app.importResult()));
 await task;assert.match(app.importResult(),/Item 1050.*Nothing imported/);
 assert.equal(app.previewOpen(),false);assert.deepEqual(app.writes,[]);
});

test("a large intact backup finishes a read-only preview after validation and requires confirmation",async()=>{
 const app=load([]),rows=Array.from({length:1050},(_,i)=>row("entry-"+i));
 const task=startCheckedBackup(app,rows);await nextBackupTurn();
 assert.equal(app.previewOpen(),false);
 await advanceBackup(app,()=>/preparing backup preview/i.test(app.importResult()));
 assert.equal(app.receiptControl("cancel-backup-read").hidden,false);
 assert.deepEqual(app.writes,[]);
 app.tick();await task;
 assert.match(app.previewText(),/1050 new items/);assert.deepEqual(app.writes,[]);
 assert.equal(app.receiptControl("cancel-backup-read").hidden,true);
 app.confirmImport();assert.equal(app.stored().length,1050);
});

test("cancel remains usable when a validated large backup is preparing a preview",async()=>{
 const app=load([]),rows=Array.from({length:1000},(_,i)=>row("entry-"+i));
 const task=startCheckedBackup(app,rows);await nextBackupTurn();
 await advanceBackup(app,()=>/preparing backup preview/i.test(app.importResult()));
 app.receiptControl("cancel-backup-read").onclick();app.tick();await task;
 assert.equal(app.previewOpen(),false);assert.match(app.importResult(),/canceled/i);
 assert.deepEqual(app.writes,[]);
});

test("a large text file can be canceled before synchronous JSON parsing",async()=>{
 const app=load([]),input=app.receiptControl("file");
 const task=input.onchange({target:{files:[{size:1200000,text:async()=>"not JSON".repeat(100000)}]}});
 await nextBackupTurn();
 assert.match(app.importResult(),/checking backup/i);
 app.receiptControl("cancel-backup-read").onclick();app.tick();await task;
 assert.match(app.importResult(),/canceled/i);assert.equal(app.previewOpen(),false);
 assert.deepEqual(app.writes,[]);
});

test("a damaged second plan date does not block an otherwise readable backup",async()=>{
 const note=row("bad-second",{text:"Keep both lines\nAnd my first plan",plannedFor:today,todayRank:1,extraPlanFor:"2027-02-29",extraPlanRank:2});
 const other=row("valid-second",{plannedFor:today,extraPlanFor:"2028-02-29",extraPlanRank:1});
 const input=[note,other],original=JSON.stringify(input);
 const app=load([]);await app.previewRows(input);
 assert.equal(app.previewOpen(),true);
 assert.match(app.previewText(),/1 invalid planned day/i);
 assert.equal(app.importLabel(),"Import 2 items without invalid dates");
 assert.deepEqual(app.writes,[]);
 app.cancelImport();app.confirmImport();assert.deepEqual(app.writes,[]);
 await app.previewRows(input);app.confirmImport();
 const {extraPlanRank,...wanted}=note;
 assert.deepEqual(app.stored(),[{...wanted,extraPlanFor:""},other]);
 assert.equal(JSON.stringify(input),original);
 assert.match(app.importResult(),/1 invalid planned day/i);
});

test("recovery counts both impossible planned days but skips a damaged copy of a local task",async()=>{
 const local=row("local",{plannedFor:today});
 const both=row("new-both",{plannedFor:"2027-11-31",todayRank:1,extraPlanFor:"2027-02-31",extraPlanRank:1});
 const app=load([local]);await app.previewRows([{...local,extraPlanFor:"2027-13-01"},both]);
 assert.match(app.previewText(),/2 invalid planned days/i);
 app.confirmImport();
 assert.deepEqual(app.stored(),[local,{...row("new-both"),plannedFor:"",extraPlanFor:""}]);
});

test("a non-calendar second plan field does not make structurally invalid backup rows recoverable",async()=>{
 for(const change of [{extraPlanFor:20},{extraPlanFor:"some day"},{extraPlanFor:"2027-02-31",extraPlanRank:-1}]){
  const app=load([]);await app.previewRows([row("good"),row("bad",change)]);
  assert.equal(app.previewOpen(),false);assert.match(app.importResult(),/Item 2.*Nothing imported/);
  assert.deepEqual(app.writes,[]);
 }
});

test("backup comparison shows retained and skipped appointment timing and task closing windows",async()=>{
 const visit=row("clinic",{bucket:"short",kind:"date",due:today,departure:{at:"10:30",prep:10,travel:20,buffer:5}});
 const task=row("renewal",{bucket:"short",due:today,windowEnd:{day:today,time:"16:30",cost:45,due:today}});
 const app=load([visit,task]);
 await app.previewRows([{...visit,departure:{...visit.departure,travel:35}},{...task,windowEnd:{...task.windowEnd,time:"15:00"}}]);
 const detail=deepText(compare(app,true));
 assert.match(detail,/Appointment timing.*On this device.*10:30.*Travel 20 min.*In this backup.*10:30.*Travel 35 min/s);
 assert.match(detail,/Closing window.*On this device.*16:30.*45 min.*In this backup.*15:00/s);
 app.confirmImport();assert.deepEqual(app.stored(),[visit,task]);assert.deepEqual(app.writes,[]);
});

test("backup comparison reports milestone history, review date, and completion note without merging",async()=>{
 const e=row("repair",{bucket:"long",milestoneHistory:[{title:"Older completion"},{title:"Blue painting",date:today}]});
 const inbox=row("parked",{reviewOn:today});
 const done=row("finished",{bucket:"short",done:true,confirmation:"Blue receipt"});
 const app=load([e,inbox,done]);
 await app.previewRows([{...e,milestoneHistory:[e.milestoneHistory[0],{title:"Red painting",date:today}]},
  {...inbox,reviewOn:"2026-12-10"},{...done,confirmation:"Red receipt"}]);
 const detail=deepText(compare(app,true));
 assert.match(detail,/Milestone history.*2 milestones.*Blue painting.*Red painting/s);
 assert.match(detail,/Inbox review date.*Dec 9.*Dec 10/s);
 assert.match(detail,/Completion note.*Blue receipt.*Red receipt/s);
 app.confirmImport();assert.deepEqual(app.stored(),[e,inbox,done]);assert.deepEqual(app.writes,[]);
});

test("equal nested timings and history are not differences, and damaged metadata is not quoted",async()=>{
 const visit=row("clinic",{bucket:"short",kind:"date",due:today,departure:{at:"09:00",prep:0,travel:0,buffer:0}});
 const goal=row("repair",{bucket:"long",milestoneHistory:[{title:"Frame ready"}]});
 const app=load([visit,goal]);
 await app.previewRows([{...visit,departure:{...visit.departure}},{...goal,milestoneHistory:[{...goal.milestoneHistory[0]}]}]);
 assert.equal(compareHost(app,true).childNodes.length,0);
 await app.previewRows([{...visit,departure:{...visit.departure,at:"never render this"}},{...goal,milestoneHistory:[{title:"never render this",date:"bad"}]}]);
 const detail=deepText(compare(app,true));
 assert.match(detail,/Couldn’t read appointment timing/);
 assert.match(detail,/Couldn’t read milestone history/);
 assert.doesNotMatch(detail,/never render this/);assert.deepEqual(app.writes,[]);
});

test("backup comparison explains five saved resume fields without merging them",async()=>{
 const task=row("resume",{bucket:"short",outcome:"Receipt filed",fallback:"After lunch",
  workspace:{link:"https://example.com/?hidden=local",line:"Open the blue binder"},
  units:{name:"page",count:4,total:12},handoffNote:"Synthetic bank of original notes ".repeat(9)+"\nBlue folder"});
 const older={...task,outcome:"Receipt printed",fallback:"After dinner",
  workspace:{link:"https://example.com/?hidden=backup",line:"Open the red binder"},
  units:{name:"page",count:2,total:12},handoffNote:"Synthetic bank of original notes ".repeat(9)+"\nRed folder"};
 const app=load([task]);await app.previewRows([older]);
 const detail=deepText(compare(app,true));
 assert.match(detail,/Finish cue.*Receipt filed.*Receipt printed/s);
 assert.match(detail,/Backup opportunity.*After lunch.*After dinner/s);
 assert.match(detail,/Workspace starting point.*Open the blue binder.*Open the red binder/s);
 assert.match(detail,/Progress by units.*4 of 12.*2 of 12/s);
 assert.match(detail,/Transferred reference.*Blue folder.*Red folder/s);
 assert.doesNotMatch(detail,/hidden=|https:\/\//);assert.deepEqual(app.stored(),[task]);assert.deepEqual(app.writes,[]);
});

test("equivalent resume field values and irrelevant workspace metadata do not add differences",async()=>{
 const task=row("same-resume",{bucket:"short",outcome:"Receipt filed",fallback:"After lunch",
  workspace:{line:"Open binder"},units:{name:"page",count:4,total:12},handoffNote:"Synthetic reference"});
 const app=load([task]);await app.previewRows([{...task,outcome:" Receipt filed ",fallback:"After lunch ",
  workspace:{line:"Open binder ",link:"https://example.com/"},units:{...task.units,previous:{name:"page",count:3,total:12}},
  handoffNote:"Synthetic reference "}]);
 assert.equal(compareHost(app,true).childNodes.length,0);assert.deepEqual(app.writes,[]);
});

test("malformed backup resume fields are not echoed in a comparison",async()=>{
 const task=row("resume",{bucket:"short",outcome:"Receipt filed",fallback:"After lunch",
  workspace:{line:"Open binder"},units:{name:"page",count:4,total:12},handoffNote:"Synthetic reference"});
 const app=load([task]);await app.previewRows([{...task,outcome:{text:"never quote this"},fallback:"never quote this".repeat(20),
  workspace:{line:"never quote this".repeat(30)},units:{name:"never quote this",count:7,total:2},handoffNote:{text:"never quote this"}}]);
 const detail=deepText(compare(app,true));
 for(const marker of ["finish cue","backup opportunity","workspace starting point","unit progress","transferred reference"])
  assert.match(detail,new RegExp("Couldn’t read "+marker));
 assert.doesNotMatch(detail,/never quote this/);assert.deepEqual(app.stored(),[task]);assert.deepEqual(app.writes,[]);
});
