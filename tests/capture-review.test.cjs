const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row}=require("./harness.cjs");

const start=(app,draft)=>{
 app.jumpToCapture();
 app.typeDraft(draft);
 app.batchOpen();
};
test("a dated split starts before the optional date controls; an undated split stays fast",()=>{
 const dated=load([]);
 start(dated,"Bring the cable due tomorrow\nAsk about the receipt");
 assert.equal(dated.focused("capture-lines-heading"),true);
 assert.equal(dated.focused("save-capture-lines"),false);
 assert.equal(dated.batchDeadline(0).checked,false);
 assert.deepEqual(dated.writes,["quick-capture-v1-draft"]);
 const undated=load([]);
 start(undated,"Bring the cable\nAsk about the receipt");
 assert.equal(undated.focused("save-capture-lines"),true);
 undated.batchCancel();
 assert.equal(undated.focused("review-capture-lines"),true);
});
test("a changed midnight suggestion returns to the beginning before allowing any write",()=>{
 const now=[2026,11,9,23,59];
 const app=load([],{now});
 start(app,"Bring the cable due tomorrow\nAsk about the receipt");
 app.receiptControl("capture-lines-heading").focused=false;
 now.splice(0,5,2026,11,10,0,1);
 app.batchSave();
 assert.equal(app.focused("capture-lines-heading"),true);
 assert.deepEqual(app.stored(),[]);
 assert.equal(app.batchDeadline(0).checked,false);
 assert.match(app.batchStatus(),/review.*before saving/i);
});
test("same-tab draft notices distinguish reloading from closing",()=>{
 const local=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 const a=load([],{sharedStore:local}),b=load([],{sharedStore:local,tabStore});
 a.typeDraft("Synthetic shared thought");
 b.typeDraft("Separate synthetic thought");
 assert.match(b.draftNotice(),/reload.*save or copy.*before closing/i);
 const reopened=load([],{sharedStore:local,tabStore});
 assert.match(reopened.draftNotice(),/restored.*save or copy.*before closing/i);
 assert.equal(reopened.draft(),"Separate synthetic thought");
});
test("backup download describes a request while preserving the current tab snapshot",async()=>{
 const stale=row("Synthetic old snapshot");
 const raw=JSON.stringify([stale]);
 const store=new Map([["quick-capture-v1",raw]]);
 const app=load([stale],{sharedStore:store});
 store.set("quick-capture-v1",JSON.stringify([row("Synthetic newer snapshot")]));
 app.exportEntries();
 assert.match(app.status(),/backup download requested.*check/i);
 assert.deepEqual(JSON.parse(await app.downloads[0].text()),[stale]);
 assert.equal(app.writes.includes("quick-capture-v1"),false);
});
test("recovery download does not imply receipt and preserves unreadable bytes",async()=>{
 const raw="{ truncated synthetic data";
 const app=load([],{raw});
 app.exportRecovery();
 assert.match(app.status(),/recovery download requested.*check/i);
 assert.equal(await app.downloads[0].text(),raw);
 assert.deepEqual(app.writes,[]);
});
