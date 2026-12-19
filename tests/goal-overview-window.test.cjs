const {test}=require("node:test"),assert=require("node:assert/strict");
const {load,row}=require("./harness.cjs");
const goals=Array.from({length:65},(_,i)=>row("g"+(i+1),{bucket:"long",created:65-i,...(i<25?{nextStep:"Ready to start"}:{})}));
const show=()=>{const app=load(goals);app.tab("Long-term · 65");app.click("Goal overview");return app};
const cards=app=>app.nodes("button").filter(x=>/^g\d+$/.test(x));
test("goal overview initially shows 30 and reveals at most 30 more with immediate row focus",()=>{
 const app=show();assert.equal(cards(app).length,30);assert.ok(app.nodes("p").includes("Showing 30 of 65 goals"));
 app.click("Show 30 more goals");assert.equal(cards(app).length,60);
 assert.ok(app.focused("goal-overview-open-g31"));
 app.click("Show 5 more goals");assert.equal(cards(app).length,65);
 assert.ok(app.focused("goal-overview-open-g61"));assert.ok(app.nodes("p").includes("65 of 65 goals"));
 assert.deepEqual(app.writes,[]);
});
test("returning from a deep goal restores the open batch and exact focus",()=>{
 const app=show();app.click("Show 30 more goals");app.entryNode("goal-overview-open-g58").onclick();
 assert.ok(app.goalStepField("g58"));assert.equal(app.goalStepField("g57"),undefined);
 app.click("Back to goal overview");assert.equal(cards(app).length,60);
 assert.ok(app.focused("goal-overview-open-g58"));assert.deepEqual(app.writes,[]);
});
test("changing the overview filter starts a fresh batch without losing access to any matching goal",()=>{
 const app=show();app.click("Show 30 more goals");
 const filter=app.entryNode("goal-overview-filter");filter.value="needs";filter.onchange();
 assert.equal(cards(app).length,30);assert.equal(app.entryNode("goal-overview-open-g1"),undefined);
 assert.ok(app.nodes("p").includes("Showing 30 of 40 matching goals"));
 app.click("Show 10 more goals");assert.equal(cards(app).length,40);
 assert.ok(app.entryNode("goal-overview-open-g65"));assert.deepEqual(app.writes,[]);
});
