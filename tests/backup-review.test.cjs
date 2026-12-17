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
