const {test}=require("node:test"),assert=require("node:assert/strict");
const {load,row,today,yesterday}=require("./harness.cjs");
const key="quick-capture-v1";
const g=(id,extras={})=>row(id,{bucket:"long",...extras});
const openLog=(app,id)=>{const panel=app.entryNode("goal-log-"+id);panel.open=true;panel.ontoggle?.();};
const field=(app,id)=>app.entryNode("goal-log-note-"+id);
const enter=(app,id,text)=>{const f=field(app,id);f.value=text;f.oninput?.();};
const save=(app,id)=>app.entryNode("goal-log-form-"+id).onsubmit({preventDefault(){}});
const back=(app,n)=>{app.tab("Today");app.tab("Long-term · "+n);};
test("unsaved progress notes survive a navigation detour independently for two goals",()=>{
 const rows=[g("orchard"),g("shed")], app=load(rows);app.tab("Long-term · 2");
 enter(app,"orchard"," Measured soil depth\nTry the north side ");
 enter(app,"shed","Wait for the screws");
 back(app,2);
 assert.equal(field(app,"orchard").value," Measured soil depth\nTry the north side ");
 assert.equal(field(app,"shed").value,"Wait for the screws");
 assert.equal(app.entryNode("goal-log-orchard").open,true);
 assert.deepEqual(app.writes,[]);
 save(app,"orchard");
 assert.equal(app.stored()[0].progressNotes[0].text,"Measured soil depth\nTry the north side");
 assert.equal(field(app,"orchard").value,"");
 assert.equal(field(app,"shed").value,"Wait for the screws");
});
test("an edited progress note resumes with exact text and Cancel restores the unchanged original",()=>{
 const note={id:"prior",date:yesterday,text:"Original note"}, rows=[g("orchard",{progressNotes:[note]})], app=load(rows);
 app.tab("Long-term · 1");openLog(app,"orchard");app.click("Edit progress note");
 enter(app,"orchard","New wording\nAnd detail");back(app,1);
 assert.equal(field(app,"orchard").value,"New wording\nAnd detail");
 assert.ok(app.nodes("button").includes("Save note changes"));
 app.click("Cancel note draft");back(app,1);
 assert.equal(field(app,"orchard").value,"");assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test("a changed saved progress note cannot be overwritten by an old draft after Load latest",()=>{
 const note={id:"prior",date:yesterday,text:"Original note"}, rows=[g("orchard",{progressNotes:[note]})];
 const sharedStore=new Map([[key,JSON.stringify(rows)]]),app=load([],{sharedStore});
 app.tab("Long-term · 1");openLog(app,"orchard");app.click("Edit progress note");enter(app,"orchard","Keep my exact draft");
 const current=[g("orchard",{progressNotes:[{...note,text:"Newer saved wording"}]})];sharedStore.set(key,JSON.stringify(current));
 app.resume("focus");app.refresh();
 assert.equal(field(app,"orchard").value,"Keep my exact draft");
 assert.ok(app.nodes("button").includes("Save as new progress note"));
 assert.deepEqual(app.stored(),current);assert.deepEqual(app.writes,[]);
 save(app,"orchard");
 assert.deepEqual(app.stored()[0].progressNotes.map(n=>n.text),["Keep my exact draft","Newer saved wording"]);
 assert.equal(app.stored()[0].progressNotes[0].date,today);
});
test("a progress draft never attaches to a replacement goal with the same ID",()=>{
 const goal=g("orchard",{created:1}),sharedStore=new Map([[key,JSON.stringify([goal])]]),app=load([],{sharedStore});
 app.tab("Long-term · 1");enter(app,"orchard","Old goal draft");
 const replacement=g("orchard",{created:2});sharedStore.set(key,JSON.stringify([replacement]));
 app.resume("focus");app.refresh();
 assert.equal(field(app,"orchard").value,"");assert.deepEqual(app.stored(),[replacement]);assert.deepEqual(app.writes,[]);
});
test("a now-full progress log retains the new draft without adding or evicting notes",()=>{
 const goal=g("orchard"),sharedStore=new Map([[key,JSON.stringify([goal])]]),app=load([],{sharedStore});
 app.tab("Long-term · 1");enter(app,"orchard","Keep me even if full");
 const notes=Array.from({length:80},(_,i)=>({id:"note-"+i,date:today,text:"Saved "+i}));
 sharedStore.set(key,JSON.stringify([{...goal,progressNotes:notes}]));
 app.resume("focus");app.refresh();
 assert.equal(field(app,"orchard").value,"Keep me even if full");
 const form=app.entryNode("goal-log-form-orchard");
 assert.ok(form.childNodes.some(n=>n.textContent?.includes("log is full")));
 const actions=form.childNodes.at(-1);assert.equal(actions.childNodes[0].disabled,true);
 save(app,"orchard");
 assert.deepEqual(app.stored()[0].progressNotes,notes);assert.deepEqual(app.writes,[]);
});
test("progress drafts survive reload in the same browser session and clear after save or Cancel",()=>{
 const rows=[g("orchard"),g("shed")],tabStore=new Map(),sharedStore=new Map([[key,JSON.stringify(rows)]]);
 const open=()=>{const app=load([],{tabStore,sharedStore});app.tab("Long-term · 2");return app};
 const old=open();enter(old,"orchard"," Measured soil depth\nTry the north side ");enter(old,"shed","Wait for the screws");
 const reloaded=open();assert.equal(field(reloaded,"orchard").value," Measured soil depth\nTry the north side ");
 assert.equal(field(reloaded,"shed").value,"Wait for the screws");assert.deepEqual(reloaded.writes,[]);
 save(reloaded,"orchard");assert.equal(reloaded.stored()[0].progressNotes[0].text,"Measured soil depth\nTry the north side");
 reloaded.entryNode("goal-log-form-shed").childNodes.at(-1).childNodes[1].onclick();
 const final=open();assert.equal(field(final,"orchard").value,"");assert.equal(field(final,"shed").value,"");
});
test("reload checks the original note and goal creation before attaching a progress draft",()=>{
 const note={id:"old",date:yesterday,text:"Original"};
 const before=[g("orchard",{created:1,progressNotes:[note]}),g("shed",{created:1})];
 const tabStore=new Map(),app=load(before,{tabStore});app.tab("Long-term · 2");openLog(app,"orchard");app.click("Edit progress note");
 enter(app,"orchard","My wording");enter(app,"shed","Keep on original only");
 const current=[g("orchard",{created:1,progressNotes:[{...note,text:"Newer text"}]}),g("shed",{created:2})];
 const reloaded=load(current,{tabStore});reloaded.tab("Long-term · 2");
 assert.equal(field(reloaded,"shed").value,"");assert.equal(field(reloaded,"orchard").value,"My wording");
 assert.ok(reloaded.nodes("button").includes("Save as new progress note"));assert.deepEqual(reloaded.stored(),current);
});
test("a failed entry save retains reload recovery and disabled session storage keeps the on-page draft",()=>{
 const rows=[g("orchard")],tabStore=new Map(),app=load(rows,{tabStore,failPrimary:true});
 app.tab("Long-term · 1");enter(app,"orchard","Keep during save failure");save(app,"orchard");
 const reloaded=load(rows,{tabStore});reloaded.tab("Long-term · 1");
 assert.equal(field(reloaded,"orchard").value,"Keep during save failure");assert.deepEqual(reloaded.stored(),rows);
 const fallback=load(rows,{failTabDraft:true});fallback.tab("Long-term · 1");enter(fallback,"orchard","On-page only");
 back(fallback,1);assert.equal(field(fallback,"orchard").value,"On-page only");
 assert.equal(fallback.entryNode("goal-log-form-orchard").childNodes.at(-2).hidden,false);
});

test("collapsed goal progress logs do not build hidden rows and still open in full",()=>{
 const notes=Array.from({length:80},(_,i)=>({id:"note-"+i,date:yesterday,text:"Synthetic progress "+i}));
 const rows=[g("orchard",{progressNotes:notes}),g("shed",{progressNotes:notes})],app=load(rows);
 app.tab("Long-term · 2");
 const log=id=>app.entryNode("goal-log-"+id), list=id=>log(id).childNodes.find(n=>n.tag==="ul");
 assert.equal(log("orchard").open,false);assert.ok(!list("orchard"));assert.ok(!list("shed"));
 log("orchard").open=true;log("orchard").ontoggle();
 assert.equal(list("orchard").childNodes.length,80);assert.equal(list("shed"),undefined);
 log("orchard").open=false;log("orchard").ontoggle();
 log("orchard").open=true;log("orchard").ontoggle();
 assert.equal(list("orchard").childNodes.length,80);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
