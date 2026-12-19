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
