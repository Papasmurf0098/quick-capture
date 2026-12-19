const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today}=require("./harness.cjs");
const key="quick-capture-v1",tm="2026-12-10";
function setup(){
 const shared=new Map([[key,"[]"]]),app=load([],{sharedStore:shared});
 app.jumpToCapture();app.capture("Find the synthetic receipt");
 const source=app.stored()[0];
 const replace=items=>shared.set(key,JSON.stringify(items));
 return {app,source,replace};
}
const control=(app,id)=>app.receiptControl(id);

test("Open saved item waits for Load latest and opens the current destination, not the stale Inbox",()=>{
 const {app,source,replace}=setup();
 replace([{...source,bucket:"short",text:"Renamed synthetic receipt"}]);
 app.openCaptureReceipt();
 assert.equal(app.heading(),"Today");assert.equal(app.refreshVisible(),true);
 assert.equal(app.focused("refresh-entries"),true);
 app.refresh();
 assert.equal(app.focused("open-capture-receipt"),true);
 assert.equal(control(app,"plan-capture-receipt").hidden,true);
 app.openCaptureReceipt();
 assert.equal(app.heading(),"Short-term");
 assert.ok(app.cardTitles().includes("Renamed synthetic receipt"));
 assert.equal(app.writes.filter(k=>k===key).length,1);
});

test("Refresh keeps the receipt but never replays a rejected plan or changes a newer plan",()=>{
 const {app,source,replace}=setup();
 control(app,"plan-capture-receipt").onclick();
 const old=control(app,"capture-plan-today").onclick;
 const data=[source,...[0,1,2].map(i=>row("slot-"+i,{plannedFor:today,todayRank:i}))];
 replace(data);old();assert.deepEqual(app.stored(),data);app.refresh();
 old();assert.deepEqual(app.stored(),data);
 assert.equal(control(app,"capture-plan-options").hidden,true);
 control(app,"plan-capture-receipt").onclick();
 assert.equal(control(app,"capture-plan-today").disabled,true);
 control(app,"capture-plan-tomorrow").onclick();
 assert.equal(app.stored()[0].plannedFor,tm);
 assert.deepEqual(app.stored().slice(1),data.slice(1));
});

test("A receipt can open a note completed in another tab, with no stale review or planning",()=>{
 const {app,source,replace}=setup();
 replace([{...source,done:true,completedOn:today}]);
 control(app,"qc-review-saved").onclick();
 assert.equal(app.refreshVisible(),true);
 assert.notEqual(control(app,"qc-dialog").open,true);
 app.refresh();
 assert.equal(control(app,"plan-capture-receipt").hidden,true);
 assert.equal(control(app,"qc-review-saved"),null);
 app.openCaptureReceipt();assert.equal(app.heading(),"Done");
});

test("A deleted or identity-replaced capture offers no stale receipt and makes no further write",()=>{
 for(const replacement of [s=>[],s=>[{...s,created:s.created+13,text:"Replacement"}]]){
  const {app,source,replace}=setup();
  replace(replacement(source));
  app.openCaptureReceipt();app.refresh();
  assert.equal(app.captureReceiptVisible(),false);
  assert.match(app.status(),/saved item is no longer/i);
  assert.equal(app.focused("heading"),true);
  assert.equal(app.writes.filter(k=>k===key).length,1);
 }
});

test("A completed handoff is cleared when capturing the next note, even after a stale receipt prompt",()=>{
 const {app,source,replace}=setup();
 replace([{...source,text:"Edited elsewhere"}]);app.openCaptureReceipt();
 app.jumpToCapture();app.typeDraft("Second synthetic thought");
 app.refresh();
 assert.equal(app.draft(),"Second synthetic thought");
 assert.equal(app.captureFocused(),true);
 assert.equal(app.captureReceiptVisible(),false);
});

test("Review this note after the reload reads the latest text, without writing",()=>{
 const {app,source,replace}=setup();
 const text="Call the synthetic print shop. Keep the blue sample.";
 replace([{...source,text}]);
 const oldReview=control(app,"qc-review-saved").onclick;
 oldReview();app.refresh();
 oldReview();assert.notEqual(control(app,"qc-dialog").open,true);
 control(app,"qc-review-saved").onclick();
 assert.equal(control(app,"qc-dialog").open,true);
 const hasText=node=>node.textContent===text||node.childNodes.some(hasText);
 assert.ok(hasText(control(app,"qc-body")));
 assert.equal(app.writes.filter(k=>k===key).length,1);
});

const openActions=app=>control(app,"plan-capture-receipt").onclick();
const focusCapture=app=>control(app,"capture-start-focus");
test("a new Inbox capture opens directly in Focus even with three chosen Today priorities",()=>{
 const {app,source,replace}=setup();
 const rows=[source,...[0,1,2].map(i=>row("slot-"+i,{plannedFor:today,todayRank:i}))];
 replace(rows);app.refresh();openActions(app);
 assert.equal(control(app,"capture-plan-today").disabled,true);
 focusCapture(app).onclick();
 assert.ok(app.entryNode("focus-task-panel"));
 assert.equal(app.entryNode("focus-task-heading").focused,true);
 assert.deepEqual(app.stored(),rows);
 app.click("Back to saved item");
 assert.equal(app.entryNode("focus-task-panel"),undefined);
 assert.equal(app.captureReceiptVisible(),true);assert.equal(focusCapture(app).focused,true);
 assert.deepEqual(app.stored(),rows);
});
test("Focus from the Inbox capture receipt returns to Inbox with the original actions",()=>{
 const app=load([]);app.tab("Inbox · 0");app.jumpToCapture();app.capture("Synthetic next action");
 openActions(app);focusCapture(app).onclick();
 assert.ok(app.entryNode("focus-task-panel"));app.click("Back to saved item");
 assert.equal(app.heading(),"Inbox");assert.equal(control(app,"capture-plan-options").hidden,false);
 assert.equal(focusCapture(app).focused,true);
});
test("a stale capture Focus shortcut cannot reopen a task that another tab completed",()=>{
 const {app,source,replace}=setup();openActions(app);
 const stale=focusCapture(app).onclick;replace([{...source,done:true,completedOn:today}]);stale();
 assert.equal(app.entryNode("focus-task-panel"),undefined);
 assert.equal(app.refreshVisible(),true);
 app.refresh();stale();
 assert.equal(app.entryNode("focus-task-panel"),undefined);
 assert.equal(control(app,"plan-capture-receipt").hidden,true);
});
test("temporary capture Focus completes only its saved item and still offers Undo",()=>{
 const {app,source}=setup();openActions(app);focusCapture(app).onclick();app.click("Mark done");
 assert.equal(app.stored()[0].id,source.id);
 assert.equal(app.stored()[0].done,true);assert.equal(app.stored()[0].plannedFor,source.plannedFor);
 assert.equal(app.undoVisible(),true);app.undo();assert.deepEqual(app.stored(),[source]);
});
test("an old Focus shortcut cannot act after starting a different capture",()=>{
 const {app}=setup();openActions(app);const old=focusCapture(app).onclick;
 app.jumpToCapture();app.typeDraft("Keep this second thought");old();
 assert.equal(app.entryNode("focus-task-panel"),undefined);assert.equal(app.draft(),"Keep this second thought");
});

test("a capture made while another task is in Focus cannot replace that Focus session",()=>{
 const {app,source}=setup();openActions(app);focusCapture(app).onclick();
 app.jumpToCapture();app.capture("Second synthetic note from Focus");
 openActions(app);
 assert.equal(focusCapture(app).hidden,true);
 focusCapture(app).onclick();
 assert.match(app.entryNode("focus-task-panel").childNodes[2].childNodes[0].textContent,/Find the synthetic receipt/);
 assert.equal(app.stored().length,2);
 assert.equal(app.stored()[1].id,source.id);
});
