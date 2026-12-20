const {test}=require("node:test"),assert=require("node:assert/strict");
const {load,row}=require("./harness.cjs");
const goal=row("goal",{bucket:"long",nextStep:"Saved step"});
const open=(rows,opt={})=>{const app=load(rows,opt);app.tab("Long-term · "+rows.length);return app};
const stage=(app,value)=>{const field=app.goalStepField("goal");field.value=value;field.oninput()};
test("reload restores exact wording and a different tab sees only the saved step",()=>{
 const tabStore=new Map(), first=open([goal],{tabStore});
 stage(first,"  Find the screws  ");assert.deepEqual(first.writes,[]);
 const next=open([goal],{tabStore});assert.equal(next.goalStepField("goal").value,"  Find the screws  ");
 assert.equal(open([goal]).goalStepField("goal").value,"Saved step");
 next.click("Save next step");
 assert.equal(open(next.stored(),{tabStore}).goalStepField("goal").value,"Find the screws");
 assert.equal(open([goal],{tabStore}).entryNode("next-recovery-goal"),undefined);
});
test("an intentional blank survives reload, and discarding it does not write to saved entries",()=>{
 const tabStore=new Map();stage(open([goal],{tabStore}),"");
 const next=open([goal],{tabStore});assert.equal(next.goalStepField("goal").value,"");
 next.click("Discard next-step draft");assert.deepEqual(next.writes,[]);
 assert.equal(open([goal],{tabStore}).goalStepField("goal").value,"Saved step");
});
test("reload turns a changed saved baseline into copy-only recovery and checks goal identity",()=>{
 const tabStore=new Map();stage(open([goal],{tabStore}),"My wording");
 const next=open([{...goal,nextStep:"Newer step"}],{tabStore});
 assert.equal(next.goalStepField("goal").disabled,true);
 assert.equal(next.entryNode("next-recovery-goal").value,"My wording");
 assert.equal(next.entryNode("next-recovery-goal").readOnly,true);
 assert.equal(open([{...goal,created:goal.created+1}],{tabStore}).goalStepField("goal").value,"Saved step");
});
test("an unsuccessful primary save preserves the reload draft",()=>{
 const tabStore=new Map(), first=open([goal],{tabStore,failPrimary:true});stage(first,"Keep this");
 first.click("Save next step");
 assert.equal(open([goal],{tabStore}).goalStepField("goal").value,"Keep this");
});
test("disabled session storage warns and preserves in-page wording",()=>{
 const app=open([goal],{failTabDraft:true});stage(app,"Keep in memory");
 assert.match(app.entryNode("next-storage-goal").textContent,/could disappear/i);
 app.tab("Today");app.tab("Long-term · 1");
 assert.equal(app.goalStepField("goal").value,"Keep in memory");
});
