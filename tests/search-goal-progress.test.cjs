const {test}=require("node:test"),assert=require("node:assert/strict");
const {load,row,today,yesterday}=require("./harness.cjs");
const progress=(id,text,date=today)=>({id,text,date});
const goal=(id,notes,extra={})=>row(id,{bucket:"long",progressNotes:notes,...extra});
const key="quick-capture-v1";
function find(app,query){app.tab("Search");app.search(query);}
function noteIn(app,id,text){
 return app.entryNode("goal-log-"+id).childNodes.find(n=>n.tag==="ul").childNodes.find(n=>n.textContent===text);
}
test("Search finds words in a goal progress note and opens that exact note",()=>{
 const match="Sample café paperwork is in the blue folder";
 const rows=[goal("Kitchen repair",[progress("one","Older unrelated progress",yesterday),progress("two",match)])],app=load(rows);
 find(app,"cafe paperwork");assert.deepEqual(app.cardTitles(),["Kitchen repair"]);
 assert.match(app.entryNode("search-progress-context-Kitchen repair").textContent,/Progress note.*Sample café paperwork/);
 app.entryNode("search-result-Kitchen repair").onclick();
 assert.equal(app.entryNode("goal-log-Kitchen repair").open,true);
 assert.equal(noteIn(app,"Kitchen repair",match).focused,true);
 app.click("Back to results");assert.equal(app.searchQueryValue(),"cafe paperwork");
 assert.equal(app.focused("search-result-Kitchen repair"),true);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test("Search keeps exact titles ahead of progress-only matches and never joins separate progress notes",()=>{
 const goalRow=goal("Project A",[progress("one","Cedar"),progress("two","Brass")],{created:8});
 const named=row("Cedar",{created:1}),app=load([goalRow,named]);find(app,"cedar");
 assert.deepEqual(app.cardTitles(),["Cedar","Project A"]);
 app.search("project brass");assert.deepEqual(app.cardTitles(),["Project A"]);
 app.search("cedar brass");assert.deepEqual(app.cardTitles(),[]);
 assert.deepEqual(app.writes,[]);
});
test("Done search opens the matching completed goal’s read-only progress note",()=>{
 const match="Sample archived invoice code",closed=goal("Closed project",[progress("one",match)],{done:true});
 const app=load([closed]);find(app,"archived invoice");
 app.filterSearch("goal");assert.deepEqual(app.cardTitles(),[]);
 app.filterSearch("done");assert.deepEqual(app.cardTitles(),["Closed project"]);
 app.entryNode("search-result-Closed project").onclick();
 assert.equal(app.heading(),"Done");assert.equal(noteIn(app,"Closed project",match).focused,true);
 assert.equal(app.entryNode("goal-log-form-Closed project"),undefined);
});
test("Opening a progress result refuses a changed saved note until loading latest",()=>{
 const goalRow=goal("Renovation",[progress("one","Sample first result")]);
 const sharedStore=new Map([[key,JSON.stringify([goalRow])]]),app=load([],{sharedStore});
 find(app,"first result");
 sharedStore.set(key,JSON.stringify([{...goalRow,progressNotes:[progress("one","Changed elsewhere")]}]));
 app.entryNode("search-result-Renovation").onclick();
 assert.equal(app.heading(),"Search");assert.equal(app.refreshVisible(),true);
 assert.match(app.status(),/load the latest/i);assert.deepEqual(app.writes,[]);
});
test("Search shows the matching phrase from the end of a long note and skips damaged logs",()=>{
 const text="Synthetic unrelated introduction ".repeat(11)+"\nBilingual résumé detail";
 const rows=[goal("Readable goal",[progress("early","Details on bilingual paperwork and résumé checks"),progress("later",text)]),
  goal("Damaged goal",[progress("broken","Bilingual résumé detail","bad-date")])];
 const app=load(rows);find(app,"bilingual resume detail");
 assert.deepEqual(app.cardTitles(),["Readable goal"]);
 const info=app.entryNode("search-progress-context-Readable goal").textContent;
 assert.match(info,/Bilingual résumé detail/);assert.ok(info.length<260);
 app.entryNode("search-result-Readable goal").onclick();
 assert.equal(noteIn(app,"Readable goal",text).focused,true);
 assert.deepEqual(app.writes,[]);
});

function milestonePanel(app,id){return app.entryNode("milestone-history-summary-"+id).parentNode}
function milestoneRows(app,id){return milestonePanel(app,id).childNodes.find(n=>n.tag==="ul").childNodes}
test("Search opens the exact historical milestone and returns to the same result without writes",()=>{
 const history=[{title:"Café shelving measured",date:yesterday},{title:"Café shelving installed",date:today}];
 const e=goal("Kitchen",[],{milestoneHistory:history});
 const app=load([e]);find(app,"cafe shelving installed");
 assert.match(app.entryNode("search-milestone-context-Kitchen")?.textContent??"",/Café shelving installed/);
 app.entryNode("search-result-Kitchen").onclick();
 assert.equal(milestonePanel(app,"Kitchen").open,true);
 assert.deepEqual(milestoneRows(app,"Kitchen").map(n=>Boolean(n.focused)),[false,true]);
 app.click("Back to results");assert.equal(app.focused("search-result-Kitchen"),true);
 assert.equal(app.searchQueryValue(),"cafe shelving installed");assert.deepEqual(app.writes,[]);
});

test("Done Search opens a read-only completion with the matched history row focused",()=>{
 const e=goal("Closed kitchen",[],{done:true,milestoneHistory:[{title:"Cabinet arrived",date:yesterday}]});
 const app=load([e]);find(app,"cabinet arrived");app.filterSearch("done");
 app.entryNode("search-result-Closed kitchen").onclick();
 assert.equal(app.heading(),"Done");assert.equal(milestonePanel(app,"Closed kitchen").open,true);
 assert.equal(milestoneRows(app,"Closed kitchen")[0].focused,true);
 assert.equal(app.entryNode("remove-milestone-Closed kitchen-0"),undefined);
});

test("a changed history snapshot does not open a stale result",()=>{
 const e=goal("Kitchen",[],{milestoneHistory:[{title:"Counter measured",date:today}]});
 const sharedStore=new Map([[key,JSON.stringify([e])]]),app=load([],{sharedStore});
 find(app,"counter measured");
 sharedStore.set(key,JSON.stringify([{...e,milestoneHistory:[]}]));
 app.entryNode("search-result-Kitchen").onclick();
 assert.equal(app.heading(),"Search");assert.equal(app.refreshVisible(),true);assert.deepEqual(app.writes,[]);
});

test("history words scattered across rows do not pretend to identify one exact milestone",()=>{
 const e=goal("Kitchen",[],{milestoneHistory:[{title:"Cabinet arrived"},{title:"Shelves set"}]});
 const app=load([e]);find(app,"cabinet shelves");app.entryNode("search-result-Kitchen").onclick();
 assert.equal(Boolean(milestonePanel(app,"Kitchen").open),false);
 assert.equal(app.focused("entry-Kitchen"),true);
});

test("Search finds the current follow-up by person or arrival cue without changing the task",()=>{
 const e=row("Invoice",{bucket:"short",due:yesterday,plannedFor:today,waiting:{on:"Café office reply",day:today,next:"Open blue binder"}});
 const app=load([e]);find(app,"cafe binder");
 assert.deepEqual(app.cardTitles(),["Invoice"]);
 const caption=app.entryNode("search-followup-context-Invoice");
 assert.match(caption?.textContent??"",/Waiting for: Café office reply.*Check Wed, Dec 9.*Open blue binder/);
 assert.match(app.entryNode("search-result-Invoice").getAttribute("aria-describedby"),/search-followup-context-Invoice/);
 app.entryNode("search-result-Invoice").onclick();assert.equal(app.heading(),"Short-term");
 app.click("Back to results");assert.equal(app.searchQueryValue(),"cafe binder");assert.ok(app.focused("search-result-Invoice"));
 assert.deepEqual(app.stored(),[e]);assert.deepEqual(app.writes,[]);
});

test("title matches outrank waiting-only matches and invalid or completed follow-ups are not searched",()=>{
 const waiting={on:"Green office",day:today,next:"Retrieve the sample"};
 const exact=row("Green office"),active=row("Quoted repair",{bucket:"short",created:22,waiting}),
  done=row("Prior repair",{bucket:"short",done:true,waiting}),broken=row("Damaged repair",{bucket:"short",waiting:{...waiting,day:"invalid"}});
 const app=load([active,exact,done,broken]);find(app,"green office");
 assert.deepEqual(app.cardTitles(),["Green office","Quoted repair"]);
 app.search("quoted sample");assert.deepEqual(app.cardTitles(),["Quoted repair"]);
 app.search("quoted sample nonexistent");assert.deepEqual(app.cardTitles(),[]);
 assert.deepEqual(app.writes,[]);
});

test("a result found by a follow-up asks to reload if another tab removed that follow-up",()=>{
 const e=row("Invoice",{bucket:"short",waiting:{on:"Café office reply",day:today,next:"Open blue binder"}});
 const sharedStore=new Map([[key,JSON.stringify([e])]]),app=load([e],{sharedStore});
 find(app,"cafe binder");assert.deepEqual(app.cardTitles(),["Invoice"]);
 sharedStore.set(key,JSON.stringify([{...e,waiting:undefined}]));
 app.entryNode("search-result-Invoice").onclick();assert.equal(app.heading(),"Search");
 assert.equal(app.refreshVisible(),true);assert.deepEqual(app.writes,[]);
});
