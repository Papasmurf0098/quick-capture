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
test("backup download describes a request only after the current snapshot is confirmed",async()=>{
 const stale=row("Synthetic old snapshot"),latest=row("Synthetic newer snapshot");
 const store=new Map([["quick-capture-v1",JSON.stringify([stale])]]);
 const app=load([stale],{sharedStore:store});
 store.set("quick-capture-v1",JSON.stringify([latest]));
 app.exportEntries();
 assert.match(app.status(),/backup not downloaded.*load latest/i);
 assert.equal(app.downloads.length,0);
 assert.equal(app.focused("refresh-entries"),true);
 app.refresh();app.exportEntries();
 assert.match(app.status(),/backup download requested.*check/i);
 assert.deepEqual(JSON.parse(await app.downloads[0].text()),[latest]);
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

function overnight(app,now){
 now.splice(0,5,2026,11,10,0,1);app.resume("visibilitychange");
}
const mixed="Bring the cable due tomorrow\nAsk for the receipt due 2026-12-15";
test("overnight resume returns a changed checked date to the review heading",()=>{
 const now=[2026,11,9,23,59],app=load([],{now});
 start(app,mixed);
 const heading=app.receiptControl("capture-lines-heading");
 heading.focused=false;
 const old=app.batchDeadline(0);old.checked=true;old.onchange();app.setActive(old);
 overnight(app,now);
 assert.equal(heading.focused,true);
 assert.equal(app.batchDeadline(0).checked,false);
 assert.deepEqual(app.stored(),[]);
});
test("overnight resume restores an unchanged date's checkbox and selection",()=>{
 const now=[2026,11,9,23,59],app=load([],{now});
 start(app,mixed);
 const old=app.batchDeadline(1);old.checked=true;old.onchange();app.setActive(old);
 overnight(app,now);
 const current=app.batchDeadline(1);
 assert.notEqual(current,old);
 assert.equal(current.focused,true);
 assert.equal(current.checked,true);
});
test("overnight resume moves focused Save upstream but leaves the draft editor alone",()=>{
 for(const id of ["save-capture-lines","thought"]){
  const now=[2026,11,9,23,59],app=load([],{now});
  start(app,mixed);
  const heading=app.receiptControl("capture-lines-heading");
  heading.focused=false;app.setActive(app.receiptControl(id));
  overnight(app,now);
  assert.equal(heading.focused,id==="save-capture-lines");
  assert.equal(app.draft(),mixed);
 }
});
test("Escape leaves split review first, then closes the still-preserved draft",()=>{
 const app=load([]);
 start(app,mixed);
 app.escapeCapture();
 assert.equal(app.batchPreviewVisible(),false);
 assert.equal(app.captureOpen(),true);
 assert.equal(app.focused("review-capture-lines"),true);
 app.escapeCapture();
 assert.equal(app.captureOpen(),false);
 assert.equal(app.draft(),mixed);
});
test("same-day resume leaves date controls in place",()=>{
 const now=[2026,11,9,23,58],app=load([],{now});
 start(app,mixed);
 const initial=app.batchDeadline(0);
 app.setActive(initial);
 now[4]=59;app.resume("visibilitychange");
 assert.equal(app.batchDeadline(0),initial);
});

const resumeLabel=app=>app.receiptControl("review-capture-lines").textContent;
const selectDate=(app,i)=>{const input=app.batchDeadline(i);input.checked=true;input.onchange();};
test("reloading the same tab can resume chosen split dates without saving anything",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map(),draft=mixed;
 const first=load([],{sharedStore,tabStore});start(first,draft);selectDate(first,1);
 const reopened=load([],{sharedStore,tabStore});reopened.jumpToCapture();
 assert.equal(reopened.batchPreviewVisible(),false);
 assert.equal(resumeLabel(reopened),"Resume split review");
 assert.deepEqual(reopened.stored(),[]);
 reopened.batchOpen();
 assert.equal(reopened.batchDeadline(0).checked,false);assert.equal(reopened.batchDeadline(1).checked,true);
 assert.match(reopened.batchStatus(),/review before saving/i);assert.ok(reopened.focused("capture-lines-heading"));
 reopened.batchSave();
 assert.deepEqual(reopened.stored().map(e=>e.due),["","2026-12-15"]);
 assert.equal(tabStore.size,0);
});

test("split review reload after midnight keeps only dates that still match the draft",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map(),now=[2026,11,9,23,59];
 const first=load([],{sharedStore,tabStore,now});start(first,mixed);selectDate(first,0);selectDate(first,1);
 now.splice(0,5,2026,11,10,0,1);
 const reopened=load([],{sharedStore,tabStore,now});reopened.jumpToCapture();reopened.batchOpen();
 assert.equal(reopened.batchDeadline(0).checked,false);assert.equal(reopened.batchDeadline(1).checked,true);
 assert.match(reopened.batchStatus(),/dates changed/i);assert.deepEqual(reopened.stored(),[]);
});

test("an independently opened tab sees shared draft text but not another tab’s split choices",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map(),a=load([],{sharedStore,tabStore});
 start(a,mixed);selectDate(a,1);
 const b=load([],{sharedStore});b.jumpToCapture();
 assert.equal(b.draft(),mixed);assert.notEqual(resumeLabel(b),"Resume split review");b.batchOpen();
 assert.equal(b.batchDeadline(1).checked,false);
});

test("draft changes, canceling or discarding the split remove resumable choices",()=>{
 for(const action of ["edit","cancel","discard"]){
  const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map(),app=load([],{sharedStore,tabStore});
  start(app,mixed);selectDate(app,1);
  if(action==="edit"){app.typeDraft(mixed+" ");app.typeDraft(mixed);}
  if(action==="cancel")app.batchCancel();
  if(action==="discard")app.receiptControl("discard-draft").onclick();
  assert.equal(tabStore.has("quick-capture-v1-draft-split-review"),false,action);
  if(action==="discard")assert.equal(tabStore.size,0);
  const reopened=load([],{sharedStore,tabStore});reopened.jumpToCapture();
  assert.notEqual(resumeLabel(reopened),"Resume split review",action);
 }
});

test("session storage failure does not stop explicitly saving a split or advertise recovery",()=>{
 const app=load([],{failTabDraft:true});start(app,mixed);selectDate(app,1);
 assert.equal(app.batchDeadline(1).checked,true);app.batchSave();
 assert.deepEqual(app.stored().map(e=>e.due),["","2026-12-15"]);
});

test("closing and reopening capture offers a resume instead of silently applying the split",()=>{
 const app=load([]);start(app,mixed);selectDate(app,1);
 app.jumpToCapture();app.jumpToCapture();assert.equal(app.batchPreviewVisible(),false);
 assert.equal(resumeLabel(app),"Resume split review");app.batchOpen();assert.ok(app.batchDeadline(1).checked);
 assert.deepEqual(app.stored(),[]);
});

test("an isolated draft recovers its own review without writing over the shared draft",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),tabStore=new Map();
 const owner=load([],{sharedStore}),isolated=load([],{sharedStore,tabStore});
 isolated.jumpToCapture();owner.typeDraft("Owner synthetic draft");isolated.typeDraft(mixed);isolated.batchOpen();selectDate(isolated,1);
 const reopened=load([],{sharedStore,tabStore});reopened.jumpToCapture();
 assert.equal(reopened.draft(),mixed);assert.equal(resumeLabel(reopened),"Resume split review");
 reopened.batchOpen();assert.ok(reopened.batchDeadline(1).checked);
 assert.equal(sharedStore.get("quick-capture-v1-draft"),"Owner synthetic draft");
 assert.deepEqual(reopened.stored(),[]);
});

test("composition-confirming Enter never saves an unfinished capture, including WebKit 229",()=>{
 const app=load([]);app.jumpToCapture();app.typeDraft("試し書き");
 const field=app.receiptControl("thought"),form=app.receiptControl("capture");
 let submitted=0, prevented=0;
 form.requestSubmit=()=>{submitted++;form.onsubmit({preventDefault(){}})};
 for (const keys of [{isComposing:true},{isComposing:false,keyCode:229},{shiftKey:true}]){
  field.onkeydown({key:"Enter",...keys,preventDefault(){prevented++}});
 }
 assert.equal(submitted,0);assert.equal(prevented,0);assert.deepEqual(app.stored(),[]);
 field.onkeydown({key:"Enter",keyCode:13,isComposing:false,preventDefault(){prevented++}});
 assert.equal(submitted,1);assert.equal(prevented,1);assert.equal(app.stored()[0].text,"試し書き");
});

test("an Escape belonging to composition does not close capture or split review",()=>{
 const app=load([]);app.jumpToCapture();app.typeDraft("Line one\nLine two");app.batchOpen();
 const press=keys=>app.receiptControl("capture").onkeydown({key:"Escape",...keys,preventDefault(){}});
 press({keyCode:229,isComposing:false});
 assert.equal(app.batchPreviewVisible(),true);
 press({keyCode:27,isComposing:false});
 assert.equal(app.batchPreviewVisible(),false);
 assert.equal(app.captureOpen(),true);
 assert.equal(app.draft(),"Line one\nLine two");
});

test("a split receipt opens the first saved Inbox note without editing or planning",()=>{
 const app=load([]);
 start(app,mixed);selectDate(app,1);app.batchSave();
 const receipt=app.receiptControl("open-capture-receipt"),saved=app.stored();
 assert.equal(app.heading(),"Today");assert.ok(app.focused("jump-capture"));
 assert.equal(receipt.hidden,false);assert.equal(receipt.textContent,"Open first saved item");
 assert.equal(app.receiptControl("plan-capture-receipt").hidden,true);
 app.openCaptureReceipt();
 assert.equal(app.heading(),"Inbox");
 assert.ok(app.entryNode("entry-"+saved[0].id).focused);
 assert.ok(app.entryNode("entry-"+saved[1].id));
 assert.deepEqual(app.stored(),saved);assert.equal(app.writes.filter(k=>k==="quick-capture-v1").length,1);
});

test("a cross-tab edit requires refresh and retains the split receipt mode",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),app=load([],{sharedStore});
 start(app,mixed);app.batchSave();
 const [first,second]=app.stored(),changed=[{...first,bucket:"short"},second];
 sharedStore.set("quick-capture-v1",JSON.stringify(changed));
 app.openCaptureReceipt();assert.equal(app.heading(),"Today");assert.ok(app.refreshVisible());
 app.refresh();assert.equal(app.receiptControl("open-capture-receipt").textContent,"Open first saved item");
 assert.equal(app.receiptControl("plan-capture-receipt").hidden,true);
 app.openCaptureReceipt();assert.equal(app.heading(),"Short-term");
 assert.deepEqual(app.stored(),changed);assert.equal(app.writes.filter(k=>k==="quick-capture-v1").length,1);
});

test("a failed split shows no receipt and an ordinary capture still shows its own receipt",()=>{
 const missing=load([],{failPrimary:true});
 start(missing,mixed);missing.batchSave();
 assert.equal(missing.receiptControl("open-capture-receipt").hidden,true);
 assert.equal(missing.draft(),mixed);
 const app=load([]);
 start(app,mixed);app.batchSave();
 app.jumpToCapture();app.capture("One new synthetic note");
 assert.equal(app.receiptControl("open-capture-receipt").textContent,"Open saved item");
 assert.equal(app.receiptControl("plan-capture-receipt").hidden,false);
});

test("a deleted first split item does not redirect to a different note or re-save the batch",()=>{
 const sharedStore=new Map([["quick-capture-v1","[]"]]),app=load([],{sharedStore});
 start(app,mixed);app.batchSave();
 const [,second]=app.stored();
 sharedStore.set("quick-capture-v1",JSON.stringify([second]));
 app.openCaptureReceipt();app.refresh();
 assert.equal(app.receiptControl("open-capture-receipt").hidden,true);
 assert.match(app.status(),/saved item is no longer/i);
 assert.ok(app.focused("heading"));
 assert.deepEqual(app.stored(),[second]);assert.equal(app.writes.filter(k=>k==="quick-capture-v1").length,1);
});

const browseIdeas=app=>{app.tab("Inbox · 0");app.click("Ideas · 0")};
test("browsing Ideas leaves an open Inbox split and its checked deadline intact",()=>{
 const app=load([]);start(app,mixed);const original=app.batchDeadline(0);original.checked=true;original.onchange();
 const before=app.writes.slice();browseIdeas(app);
 assert.equal(app.captureSubmit(),"Save as one Inbox item");
 assert.equal(app.batchDeadline(0),original);assert.equal(original.checked,true);
 assert.deepEqual(app.writes,before);assert.equal(app.draft(),mixed);
 app.batchSave();
 assert.deepEqual(app.stored().map(e=>[e.bucket,e.due]),[["inbox","2026-12-10"],["inbox",""]]);
});
test("primary submit and the deadline shortcut stay tied to an open Inbox draft",()=>{
 const app=load([]);app.jumpToCapture();app.typeDraft("Collect the parcel due tomorrow");browseIdeas(app);
 assert.equal(app.captureSubmit(),"Save to Inbox");assert.equal(app.deadlineCapture().hidden,false);
 app.deadlineCapture().onclick();assert.deepEqual(app.stored().map(e=>[e.bucket,e.due]),[["inbox","2026-12-10"]]);
 const single=load([]);single.jumpToCapture();single.typeDraft("Remember the blue folder");browseIdeas(single);
 single.receiptControl("capture").onsubmit({preventDefault(){}});assert.equal(single.stored()[0].bucket,"inbox");
});
test("a new Ideas composer stays Ideas across navigation, while Inbox allows an explicit Ideas save",()=>{
 const app=load([]);browseIdeas(app);app.jumpToCapture();app.typeDraft(mixed);app.tab("Today");
 assert.equal(app.captureSubmit(),"Save to Ideas");assert.equal(app.deadlineCapture().hidden,true);
 assert.equal(app.receiptControl("review-capture-lines").hidden,true);
 app.receiptControl("capture").onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored().map(e=>[e.bucket,e.text,e.due]),[["ideas",mixed,""]]);
 const explicit=load([]);explicit.jumpToCapture();explicit.typeDraft("A separate idea");browseIdeas(explicit);
 assert.equal(explicit.receiptControl("capture-to-ideas").hidden,false);explicit.receiptControl("capture-to-ideas").onclick();assert.equal(explicit.stored()[0].bucket,"ideas");
});
test("closing a nonempty draft keeps its destination this page; discarding starts a fresh composer in the current list",()=>{
 const app=load([]);app.jumpToCapture();app.typeDraft("Synthetic thought");app.jumpToCapture();browseIdeas(app);app.jumpToCapture();
 assert.equal(app.captureSubmit(),"Save to Inbox");
 app.discard();app.jumpToCapture();app.jumpToCapture();
 assert.equal(app.captureSubmit(),"Save to Ideas");
});

test("a date that rolls over while browsing Ideas still requires reviewing the split again",()=>{
 const now=[2026,11,9,23,59],app=load([],{now});start(app,mixed);
 const relative=app.batchDeadline(0),absolute=app.batchDeadline(1);
 relative.checked=true;relative.onchange();absolute.checked=true;absolute.onchange();
 browseIdeas(app);overnight(app,now);
 assert.equal(app.batchDeadline(0).checked,false);
 assert.equal(app.batchDeadline(1).checked,true);
 assert.match(app.batchStatus(),/review.*before saving/i);assert.deepEqual(app.stored(),[]);
});

test("matching split dates have distinct item labels and refer back to the exact source lines",()=>{
 const app=load([],{now:[2026,11,9,12,0]});
 start(app,"Bring the cable due tomorrow\nAsk about the receipt due tomorrow");
 const rows=app.receiptControl("capture-lines-list").childNodes;
 for(const [i,text] of ["Bring the cable due tomorrow","Ask about the receipt due tomorrow"].entries()){
  const field=app.batchDeadline(i);
  const line=rows[i].childNodes[0], label=rows[i].childNodes.find(node=>node.tag==="label");
  assert.match(label.childNodes.find(node=>node.tag==="span")?.textContent,new RegExp("Item "+(i+1)+": set deadline","i"));
  assert.equal(line.textContent,text);
  assert.equal(field.getAttribute("aria-describedby"),line.id);
  assert.equal(field.checked,false);
 }
 assert.deepEqual(app.stored(),[]);
});
test("oversize capture identifies the invalid field and clears it after shortening",()=>{
 const app=load([]);
 app.jumpToCapture();
 app.typeDraft("x".repeat(4001));
 assert.equal(app.receiptControl("thought").getAttribute("aria-invalid"),"true");
 assert.match(app.receiptControl("capture-limit").textContent,/4,000/);
 app.typeDraft("x".repeat(4000));
 assert.equal(app.receiptControl("thought").getAttribute("aria-invalid"),"false");
 assert.equal(app.receiptControl("capture-limit").hidden,true);
});
test("typing into a healthy draft does not announce the same saved notice on every edit",()=>{
 const app=load([]);
 app.jumpToCapture();
 app.typeDraft("Test capture");
 const notice=app.receiptControl("draft-notice");
 let value=notice.textContent,updates=0;
 Object.defineProperty(notice,"textContent",{get(){return value},set(v){updates++;value=v}});
 app.typeDraft("Test capture x");
 app.typeDraft("Test capture xy");
 assert.equal(updates,0);
 assert.match(notice.textContent,/draft kept/i);
});

test("a resumed single deadline must be reviewed before a changed date is saved",()=>{
 const now=[2026,11,9,23,59],app=load([],{now});
 app.jumpToCapture();app.typeDraft("Synthetic follow-up due tomorrow");
 assert.match(app.deadlineCapture().textContent,/Save with deadline.*Dec 10/);
 now.splice(2,3,10,0,1);app.resume("focus");app.resume("visibilitychange",false);
 assert.match(app.deadlineCapture().textContent,/Review new deadline.*Dec 11/);
 app.deadlineCapture().onclick();
 assert.deepEqual(app.stored(),[]);assert.match(app.status(),/date changed/i);
 assert.match(app.deadlineCapture().textContent,/Save with deadline.*Dec 11/);
 app.deadlineCapture().onclick();
 assert.equal(app.stored()[0].due,"2026-12-11");
});

test("an expired single weekday suggestion moves focus back to the unchanged draft",()=>{
 const now=[2026,11,9,23,59],app=load([],{now});
 const note="Synthetic project due Thursday";
 app.jumpToCapture();app.typeDraft(note);
 const button=app.deadlineCapture();assert.equal(button.hidden,false);
 app.receiptControl("thought").focused=false;app.setActive(button);
 now.splice(2,3,10,0,1);app.resume("focus");
 assert.equal(button.hidden,true);assert.ok(app.captureFocused());
 assert.match(app.status(),/deadline suggestion expired/i);assert.equal(app.draft(),note);
 assert.deepEqual(app.stored(),[]);
 app.capture(note);assert.equal(app.stored()[0].due,"");
});

test("resuming with the same explicit date still takes just one tap",()=>{
 const now=[2026,11,9,23,59],app=load([],{now});
 app.jumpToCapture();app.typeDraft("Synthetic task due 2026-12-20");
 now.splice(2,3,10,0,1);app.resume("focus");
 assert.match(app.deadlineCapture().textContent,/Save with deadline.*Dec 20/);
 app.deadlineCapture().onclick();assert.equal(app.stored()[0].due,"2026-12-20");
});
