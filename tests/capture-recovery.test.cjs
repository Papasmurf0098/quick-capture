const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load}=require("./harness.cjs");
const key="quick-capture-v1-draft";
function sharedTabs(options={}){
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 const a=load([],{sharedStore}),b=load([],{sharedStore,tabStore,...options});
 b.jumpToCapture();a.typeDraft("Shared draft from tab A");
 b.typeDraft("Draft from tab B\nKeep both lines.");
 return {sharedStore,tabStore,a,b};
}
test("capture conflict survives reload in that tab, never overwrites the other draft and clears only after explicit save",()=>{
 const {sharedStore,tabStore}=sharedTabs();
 const reopened=load([],{sharedStore,tabStore});
 assert.equal(reopened.draft(),"Draft from tab B\nKeep both lines.");
 assert.match(reopened.draftNotice(),/restored.*this tab/i);
 reopened.jumpToCapture();reopened.typeDraft("Tab B edited\nSecond line.");
 assert.equal(sharedStore.get(key),"Shared draft from tab A");
 reopened.capture(reopened.draft());
 assert.equal(reopened.stored()[0].text,"Tab B edited\nSecond line.");
 assert.equal(sharedStore.get(key),"Shared draft from tab A");
 assert.equal(tabStore.size,0);
 assert.equal(load([],{sharedStore,tabStore}).draft(),"Shared draft from tab A");
});
test("discarding the recovered capture leaves the shared draft and saved entries untouched",()=>{
 const {sharedStore,tabStore}=sharedTabs();
 const reopened=load([],{sharedStore,tabStore});
 assert.equal(reopened.draft(),"Draft from tab B\nKeep both lines.");
 reopened.discard();
 assert.equal(reopened.draft(),"");assert.equal(tabStore.size,0);
 assert.deepEqual(reopened.stored(),[]);assert.equal(sharedStore.get(key),"Shared draft from tab A");
});
test("a draft that cannot be written to shared storage has a same-tab recovery copy, then normal retry removes it",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 let blocked=true;
 const a=load([],{sharedStore,tabStore,failDraft:()=>blocked});
 a.jumpToCapture();a.typeDraft("Keep this\nwhen the storage fills.");
 assert.equal(load([],{sharedStore,tabStore}).draft(),"Keep this\nwhen the storage fills.");
 assert.equal(sharedStore.has(key),false);
 blocked=false;a.resume("visibilitychange",true);
 assert.equal(sharedStore.get(key),"Keep this\nwhen the storage fills.");assert.equal(tabStore.has(key+"-tab-recovery"),false);
});
test("a conflict can be copied explicitly, or selected for manual copy when storage and clipboard are blocked",async()=>{
 const copies=[];
 const {b,sharedStore}=sharedTabs({clipboard:{async writeText(s){copies.push(s)}}});
 const copy=b.receiptControl("copy-recovery-draft");
 assert.equal(copy.hidden,false);assert.deepEqual(copies,[]);
 await copy.onclick();
 assert.deepEqual(copies,["Draft from tab B\nKeep both lines."]);
 assert.match(b.draftNotice(),/copied/i);
 assert.equal(sharedStore.get(key),"Shared draft from tab A");
 const other=sharedTabs({failTabDraft:true,clipboard:{async writeText(){throw new Error("Denied")}}});
 assert.match(other.b.draftNotice(),/only in this tab/i);
 await other.b.receiptControl("copy-recovery-draft").onclick();
 assert.equal(other.b.receiptControl("thought").selected,true);
 assert.match(other.b.draftNotice(),/copy.*manually/i);
 const normal=load([]);normal.typeDraft("No extra control");
 assert.equal(normal.receiptControl("copy-recovery-draft").hidden,true);
});

test("clearing the isolated text while typing does not claim the other tab’s draft",()=>{
 const {sharedStore,tabStore}=sharedTabs();
 const reopened=load([],{sharedStore,tabStore});
 reopened.jumpToCapture();reopened.typeDraft("");reopened.typeDraft("Replacement in this tab");
 assert.equal(sharedStore.get(key),"Shared draft from tab A");
 assert.equal(load([],{sharedStore,tabStore}).draft(),"Replacement in this tab");
});

test("reload restores an Ideas draft and the primary save still creates an Idea",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 const a=load([],{sharedStore,tabStore});
 a.tab("Inbox · 0");a.click("Ideas · 0");a.jumpToCapture();a.typeDraft("Synthetic idea due tomorrow");
 const b=load([],{sharedStore,tabStore});b.jumpToCapture();
 assert.equal(b.captureSubmit(),"Save to Ideas");
 assert.equal(b.deadlineCapture().hidden,true);
 assert.deepEqual(b.stored(),[]);
 b.capture(b.draft());
 assert.equal(b.stored()[0].bucket,"ideas");
 assert.equal(tabStore.size,0);
});

test("same-tab reload keeps Inbox even when reopened while browsing Ideas",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 const a=load([],{sharedStore,tabStore});
 a.jumpToCapture();a.typeDraft("Synthetic call due tomorrow");
 const b=load([],{sharedStore,tabStore});b.tab("Inbox · 0");b.click("Ideas · 0");b.jumpToCapture();
 assert.equal(b.captureSubmit(),"Save to Inbox");
 assert.equal(b.deadlineCapture().hidden,false);
 b.capture(b.draft());
 assert.equal(b.stored()[0].bucket,"inbox");
 assert.equal(tabStore.size,0);
});

test("an unrelated tab or changed shared draft does not inherit the Ideas destination",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 const a=load([],{sharedStore,tabStore});
 a.tab("Inbox · 0");a.click("Ideas · 0");a.jumpToCapture();a.typeDraft("First synthetic idea");a.jumpToCapture();
 const b=load([],{sharedStore});b.jumpToCapture();
 assert.equal(b.captureSubmit(),"Save to Inbox");
 b.typeDraft("Updated in separate tab");
 a.jumpToCapture();
 assert.equal(a.draft(),"Updated in separate tab");
 a.capture(a.draft());
 assert.equal(tabStore.size,0);
 assert.equal(a.stored()[0].text,"Updated in separate tab");
});

test("a capture whose draft could not clear reloads with a shortcut to the already saved item",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 const app=load([],{sharedStore,tabStore,failDraftClear:true});
 app.jumpToCapture();app.typeDraft("Synthetic cable pickup");app.capture(app.draft());
 assert.equal(app.stored().length,1);
 assert.match(app.status(),/item saved.*draft couldn’t be cleared/i);
 const reopened=load([],{sharedStore,tabStore});
 reopened.jumpToCapture();
 const link=reopened.receiptControl("open-draft-receipt");
 assert.equal(link.hidden,false);
 assert.match(reopened.receiptControl("draft-receipt-note").textContent,/already saved/i);
 link.onclick();
 assert.equal(reopened.draft(),"Synthetic cable pickup");
 assert.equal(reopened.stored().length,1);
 assert.deepEqual(reopened.writes,[]);
});
test("split cleanup failure identifies the saved batch but never guesses when text or saved identity differs",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 const app=load([],{sharedStore,tabStore,failDraftClear:true});
 app.jumpToCapture();app.typeDraft("First test item\nSecond test item");
 app.batchOpen();app.batchSave();
 assert.equal(app.stored().length,2);
 const reopened=load([],{sharedStore,tabStore});reopened.jumpToCapture();
 assert.equal(reopened.receiptControl("open-draft-receipt").textContent,"Open first already saved item");
 const independent=load([],{sharedStore});independent.jumpToCapture();
 assert.equal(independent.receiptControl("open-draft-receipt").hidden,true);
 const raw=sharedStore.get("quick-capture-v1");
 const changed=JSON.parse(raw);changed[0].created++;
 sharedStore.set("quick-capture-v1",JSON.stringify(changed));
 const replaced=load([],{sharedStore,tabStore});replaced.jumpToCapture();
 assert.equal(replaced.receiptControl("open-draft-receipt").hidden,true);
 sharedStore.set("quick-capture-v1",raw);
 reopened.typeDraft("New test thought");
 assert.equal(reopened.receiptControl("open-draft-receipt").hidden,true);
});

test("a failed change never claims the draft was saved, and an ordinary saved capture adds no session receipt",()=>{
 const tabStore=new Map();
 const failed=load([],{tabStore,failPrimary:true,failDraftClear:true});
 failed.jumpToCapture();failed.typeDraft("Synthetic unsaved draft");failed.capture(failed.draft());
 assert.equal(failed.stored().length,0);
 assert.equal(tabStore.has(key+"-saved-recovery"),false);
 assert.equal(failed.receiptControl("open-draft-receipt").hidden,true);
 const goodTab=new Map();
 const good=load([],{tabStore:goodTab});
 good.jumpToCapture();good.typeDraft("Synthetic regular capture");good.capture(good.draft());
 assert.equal(good.stored().length,1);
 assert.equal(goodTab.has(key+"-saved-recovery"),false);
 assert.equal(good.receiptControl("open-draft-receipt").hidden,true);
});

test("opening a recovered saved item verifies the loaded revision and clearing the draft never deletes the item",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 const first=load([],{sharedStore,tabStore,failDraftClear:true});
 first.jumpToCapture();first.typeDraft("Synthetic match");first.capture(first.draft());
 const reopened=load([],{sharedStore,tabStore});
 reopened.jumpToCapture();
 const primary="quick-capture-v1",saved=JSON.parse(sharedStore.get(primary));
 sharedStore.set(primary,JSON.stringify([{...saved[0],text:"Changed in another tab"}]));
 reopened.receiptControl("open-draft-receipt").onclick();
 assert.equal(reopened.refreshVisible(),true);
 assert.equal(reopened.captureOpen(),true);
 assert.equal(reopened.draft(),"Synthetic match");
 reopened.refresh();
 assert.equal(reopened.receiptControl("open-draft-receipt").hidden,true);
 reopened.discard();
 assert.equal(sharedStore.has(key),false);
 assert.equal(tabStore.has(key+"-saved-recovery"),false);
 assert.equal(reopened.stored()[0].text,"Changed in another tab");
});

test("an unchanged capture with a verified cleanup receipt cannot save a duplicate by keyboard or another destination",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 const first=load([],{sharedStore,tabStore,failDraftClear:true});
 first.jumpToCapture();first.typeDraft("Synthetic cable pickup due tomorrow");first.capture(first.draft());
 const app=load([],{sharedStore,tabStore});app.jumpToCapture();
 for(const id of ["capture-submit","capture-to-ideas","capture-with-deadline"])
  assert.equal(app.receiptControl(id).disabled,true,id);
 app.receiptControl("capture").onsubmit({preventDefault(){}});
 app.receiptControl("capture-to-ideas").onclick();
 app.receiptControl("capture-with-deadline").onclick();
 assert.equal(app.stored().length,1);
 assert.deepEqual(app.writes,[]);
 assert.equal(app.receiptControl("open-draft-receipt").focused,true);
 app.typeDraft("Synthetic new cable note");
 assert.equal(app.receiptControl("capture-submit").disabled,false);
 app.capture(app.draft());
 assert.equal(app.stored().length,2);
});

test("an already saved split draft offers its original batch instead of a second filing",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 const first=load([],{sharedStore,tabStore,failDraftClear:true});
 first.jumpToCapture();first.typeDraft("Synthetic line one\nSynthetic line two");first.batchOpen();first.batchSave();
 const app=load([],{sharedStore,tabStore});app.jumpToCapture();
 assert.equal(app.receiptControl("review-capture-lines").disabled,true);
 app.batchOpen();app.batchSave();
 assert.deepEqual(app.writes,[]);
 assert.equal(app.stored().length,2);
 assert.equal(app.receiptControl("open-draft-receipt").textContent,"Open first already saved item");
});
