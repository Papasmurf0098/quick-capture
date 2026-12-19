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

function captureSwap(app,source){
 const pick=id=>control(app,"capture-swap-"+id+source.id);
 const trigger=pick("");
 assert.equal(trigger.textContent,"Swap into Today");
 trigger.onclick();
 return {trigger,pick:pick("pick-"),form:pick("form-"),confirm:pick("confirm-"),
  submit(id){this.pick.value=id;this.pick.onchange();this.form.onsubmit({preventDefault(){}})}};
}
function fullCapture({now,secondText="Replace this"}={}){
 const slots=[row("a",{plannedFor:today,todayRank:0}),row("b",{text:secondText,plannedFor:tm,extraPlanFor:today,extraPlanRank:1,due:today}),row("c",{plannedFor:today,todayRank:2})];
 const sharedStore=new Map([[key,JSON.stringify(slots)]]),app=load([],{sharedStore,now});
 app.tab("Short-term · 0");app.jumpToCapture();app.capture("Urgent synthetic thought");
 const data=app.stored(),source=data[0];
 openActions(app);return {app,source,data,sharedStore};
}

test("a just-saved capture can replace a chosen Today slot and undo from the original screen",()=>{
 const {app,source,data}=fullCapture();
 const swap=captureSwap(app,source);
 assert.equal(swap.pick.value,"");assert.equal(swap.confirm.disabled,true);assert.deepEqual(app.stored(),data);
 swap.submit("b");
 assert.equal(app.heading(),"Short-term");assert.equal(app.stored()[0].bucket,"inbox");
 assert.equal(app.stored()[0].plannedFor,today);assert.equal(app.stored()[0].todayRank,1);
 assert.equal(app.stored().find(x=>x.id==="b").plannedFor,tm);
 assert.equal(app.stored().find(x=>x.id==="b").due,today);
 assert.equal(app.entryNode("today-swap-undo").focused,true);
 app.click("Undo swap");assert.deepEqual(app.stored(),data);
 assert.equal(app.captureReceiptVisible(),true);
 assert.equal(control(app,"capture-swap-"+source.id).focused,true);
});

test("the exact outgoing note is readable before the swap, then cancel makes no write",()=>{
 const note="Same opening words ".repeat(8)+"\nKeep the blue copy.";
 const {app,source,data}=fullCapture({secondText:note});
 const swap=captureSwap(app,source);swap.pick.value="b";swap.pick.onchange();
 const details=control(app,"capture-swap-note-"+source.id);
 assert.equal(details.tag,"details");assert.equal(details.childNodes[1].textContent,note);
 control(app,"capture-swap-cancel-"+source.id).onclick();
 assert.equal(swap.trigger.focused,true);assert.deepEqual(app.stored(),data);
 swap.submit("a");assert.deepEqual(app.stored(),data);
});

test("a capture swap cannot replay against a changed plan, day or receipt",()=>{
 for(const change of ["disk","day","capture"]){
  const now=[2026,11,9,23,59],{app,source,data,sharedStore}=fullCapture({now});
  const swap=captureSwap(app,source);
  const latest=change==="disk"?data.map(e=>e.id==="b"?{...e,text:"Changed elsewhere"}:e):data;
  if(change==="disk")sharedStore.set(key,JSON.stringify(latest));
  if(change==="capture"){app.jumpToCapture();app.typeDraft("Second synthetic thought")}
  if(change==="day"){now[2]=10;now[3]=0}
  swap.submit("b");assert.deepEqual(app.stored(),latest);
  if(change==="disk")assert.equal(app.refreshVisible(),true);
  if(change==="day")assert.match(app.status(),/new day/i);
  if(change==="capture")assert.equal(app.draft(),"Second synthetic thought");
 }
});

test("Escape inside the capture swap cancels only the swap, not its parent actions",()=>{
 const {app,source,data}=fullCapture(),swap=captureSwap(app,source);
 let stopped=false;
 swap.form.onkeydown({key:"Escape",preventDefault(){},stopPropagation(){stopped=true}});
 assert.equal(stopped,true);assert.equal(control(app,"capture-plan-options").hidden,false);
 assert.equal(swap.trigger.focused,true);assert.deepEqual(app.stored(),data);
});
