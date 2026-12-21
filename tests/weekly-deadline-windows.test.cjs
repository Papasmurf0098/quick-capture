const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today,yesterday}=require("./harness.cjs");
const setup=(items,options)=>{const app=load(items,options),p=app.entryNode("weekly-review");p.open=true;p.ontoggle();return app;};
const older=Array.from({length:9},(_,i)=>row("old-"+i,{bucket:"short",due:"2026-11-"+(10+i)}));
const soon=Array.from({length:6},(_,i)=>row("near-"+i,{bucket:"short",due:"2026-12-"+String(9+i).padStart(2,"0")}));
const windowNode=(app,group)=>app.entryNode("weekly-window-"+group);
const listIDs=node=>node.childNodes.find(n=>n.tag==="ul").childNodes.map(li=>li.childNodes[0].id);
const openMore=(app,group)=>{const more=app.entryNode("weekly-more-dates-"+group);assert.ok(more);more.open=true;more.ontoggle();return more;};

test("Weekly review shows due today and two upcoming dates before a large overdue backlog",()=>{
 const fixtures=[...older,...soon,row("later",{due:"2026-12-16"})],app=setup(fixtures);
 const near=windowNode(app,"soon"),old=windowNode(app,"overdue"),parent=app.entryNode("weekly-review-dates").parentNode;
 assert.ok(parent.childNodes.indexOf(near)<parent.childNodes.indexOf(old));
 assert.equal(near.childNodes[0].textContent,"Today & next 6 days · 6");
 assert.equal(old.childNodes[0].textContent,"Overdue · 9");
 assert.deepEqual(listIDs(near),["weekly-open-dates-near-0","weekly-open-dates-near-1","weekly-open-dates-near-2"]);
 assert.match(app.entryNode("weekly-open-dates-near-0").childNodes[0].textContent,/^Due today/);
 assert.equal(app.entryNode("weekly-open-dates-later"),undefined);
 assert.deepEqual(app.stored(),fixtures);assert.deepEqual(app.writes,[]);
});

test("Each Weekly dates disclosure expands independently and returns to the same overdue item",()=>{
 const app=setup([...older,...soon]);
 openMore(app,"overdue");
 assert.equal(app.entryNode("weekly-more-dates-soon").open,false);
 assert.ok(app.entryNode("weekly-open-dates-old-8"));
 app.entryNode("weekly-open-dates-old-8").onclick();
 app.clickInPriority("old-8","Back to weekly review");
 assert.equal(app.entryNode("weekly-more-dates-overdue").open,true);
 assert.equal(app.entryNode("weekly-more-dates-soon").open,false);
 assert.equal(app.entryNode("weekly-open-dates-old-8").focused,true);
 assert.deepEqual(app.writes,[]);
});

test("Editing into the other date group returns focus to the moved task",()=>{
 const target=row("moving",{bucket:"short",due:today}),app=setup([target,...older,...soon.slice(1)]);
 app.entryNode("weekly-open-dates-moving").onclick();
 app.openShortDeadline("moving");app.setField("short-deadline-day-moving",yesterday);app.saveShortDeadline("moving");
 app.clickInPriority("moving","Back to weekly review");
 assert.equal(app.entryNode("weekly-more-dates-overdue").open,true);
 assert.equal(app.entryNode("weekly-more-dates-soon").open,false);
 assert.equal(app.entryNode("weekly-open-dates-moving").focused,true);
 assert.equal(app.stored()[0].due,yesterday);
});

test("Removing an upcoming row returns to its nearby date, not an overdue item",()=>{
 const app=setup([...older,...soon]);
 app.entryNode("weekly-open-dates-near-1").onclick();
 app.openShortDeadline("near-1");app.setField("short-deadline-day-near-1","2026-12-20");app.saveShortDeadline("near-1");
 app.clickInPriority("near-1","Back to weekly review");
 assert.equal(app.entryNode("weekly-open-dates-near-2").focused,true);
 assert.equal(app.entryNode("weekly-open-dates-old-1").focused,undefined);
});

test("Midnight moves yesterday's deadline to overdue without placing old past events there",()=>{
 const now=[2026,11,9,23,59],app=setup([...older.slice(0,1),soon[0],row("meeting",{bucket:"short",kind:"date",due:today}),row("birthday",{bucket:"short",kind:"date",due:"2024-12-10",repeatYearly:true})],{now});
 assert.deepEqual(listIDs(windowNode(app,"overdue")),["weekly-open-dates-old-0"]);
 now[2]=10;now[3]=0;app.resume("focus");
 assert.deepEqual(listIDs(windowNode(app,"overdue")),["weekly-open-dates-old-0","weekly-open-dates-near-0"]);
 assert.deepEqual(listIDs(windowNode(app,"soon")),["weekly-open-dates-birthday"]);
 assert.match(app.entryNode("weekly-open-dates-birthday").childNodes[0].textContent,/^Important date/);
 assert.deepEqual(app.writes,[]);
});

test("An overdue-only review explicitly says the upcoming window is clear",()=>{
 const app=setup(older);
 const group=windowNode(app,"soon");
 assert.match(group.childNodes[1].textContent,/No deadlines or important dates/);
 assert.ok(windowNode(app,"overdue"));
});

const crowded=Array.from({length:74},(_,i)=>row("crowded-"+i,{bucket:"short",due:yesterday,created:i+1}));
const overflowRows=more=>more.childNodes.find(n=>n.tag==="ul")?.childNodes??[];

test("Weekly review mounts overdue overflow in batches and focuses the first new row",()=>{
 const app=setup([...crowded,...soon]);
 const more=app.entryNode("weekly-more-dates-overdue");
 assert.equal(overflowRows(more).length,0);
 openMore(app,"overdue");assert.equal(overflowRows(more).length,30);
 const next=app.entryNode("weekly-next-dates-overdue");assert.ok(next);
 next.onclick();assert.equal(overflowRows(more).length,60);
 const newRow=overflowRows(more)[30].childNodes[0];assert.equal(newRow.focused,true);
 next.onclick();assert.equal(overflowRows(more).length,71);
 assert.equal(overflowRows(more)[60].childNodes[0].focused,true);
 assert.equal(app.entryNode("weekly-next-dates-overdue"),undefined);
 assert.equal(app.entryNode("weekly-more-dates-soon").open,false);
 assert.deepEqual(app.writes,[]);
});

test("Weekly review restores a later batch and exact row after opening a task",()=>{
 const app=setup([...crowded,...soon]);
 const more=openMore(app,"overdue");app.entryNode("weekly-next-dates-overdue").onclick();
 const late=overflowRows(more)[45].childNodes[0], id=late.id.replace("weekly-open-dates-","");
 late.onclick();app.clickInPriority(id,"Back to weekly review");
 assert.equal(overflowRows(app.entryNode("weekly-more-dates-overdue")).length,60);
 assert.equal(app.entryNode(late.id).focused,true);
 assert.equal(app.entryNode("weekly-more-dates-soon").open,false);
 assert.deepEqual(app.writes,[]);
});

test("Moving an upcoming deadline deep into overdue reveals and focuses the moved task",()=>{
 const task=row("deep-move",{bucket:"short",due:today,created:0});
 const app=setup([...crowded,task]);
 app.entryNode("weekly-open-dates-deep-move").onclick();
 app.openShortDeadline(task.id);app.setField("short-deadline-day-"+task.id,yesterday);app.saveShortDeadline(task.id);
 app.clickInPriority(task.id,"Back to weekly review");
 assert.equal(app.entryNode("weekly-open-dates-deep-move").focused,true);
 assert.equal(overflowRows(app.entryNode("weekly-more-dates-overdue")).length,72);
});

test("opening Weekly review formats only mounted captions, even for large folded groups",()=>{
 const finished=Array.from({length:100},(_,i)=>row("finished-"+i,{bucket:"short",done:true,completedOn:today,created:i+1}));
 let formatted=0;
 const app=load([...crowded,...soon,...finished],{onDateFormat:opt=>{if(opt?.weekday==="short")formatted++}});
 const review=app.entryNode("weekly-review");
 formatted=0;review.open=true;review.ontoggle();
 assert.equal(formatted,9,"only the first three progress, upcoming and overdue captions");
 assert.match(app.entryNode("weekly-open-progress-finished-99").childNodes[0].textContent,/^Finished /);
 assert.match(app.entryNode("weekly-open-dates-crowded-73").childNodes[0].textContent,/^Overdue /);
 assert.equal(app.entryNode("weekly-open-progress-finished-0"),undefined);
 assert.deepEqual(app.writes,[]);
});

test("revealing another batch formats just its captions and retains exact focus",()=>{
 let formatted=0;
 const app=setup([...crowded,...soon],{onDateFormat:opt=>{if(opt?.weekday==="short")formatted++}});
 formatted=0;
 const more=openMore(app,"overdue");
 assert.equal(formatted,30);
 assert.equal(overflowRows(more).length,30);
 formatted=0;
 app.entryNode("weekly-next-dates-overdue").onclick();
 assert.equal(formatted,30);
 let first=overflowRows(more)[30].childNodes[0];
 assert.match(first.childNodes[0].textContent,/^Overdue /);
 assert.ok(first.focused);
 formatted=0;
 app.entryNode("weekly-next-dates-overdue").onclick();
 assert.equal(formatted,11);
 assert.deepEqual(app.writes,[]);
});
