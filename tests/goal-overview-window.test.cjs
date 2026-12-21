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

test("the full Long-term list mounts only its first batch and focuses each newly revealed range",()=>{
 const app=load(goals);app.tab("Long-term · 65");
 assert.deepEqual(app.cardTitles(),goals.slice(0,20).map(g=>g.text));
 app.click("Show 20 more goal cards");assert.equal(app.cardTitles().length,40);
 assert.ok(app.entryNode("entry-g21").focused);
 assert.deepEqual(app.writes,[]);
});

test("Jump to goal pins a distant card without expanding the whole Long-term list",()=>{
 const app=load(goals);app.tab("Long-term · 65");
 app.entryNode("goal-jump-more").onclick();
 const field=app.entryNode("goal-jump-pick");assert.ok(field.childNodes.some(n=>n.value==="g65"));field.value="g65";field.onchange();
 app.entryNode("goal-jump").onsubmit({preventDefault(){}});
 assert.equal(app.cardTitles().length,21);
 assert.ok(app.entryNode("entry-g65").focused);
 app.click("Show 20 more goal cards");
 assert.equal(app.cardTitles().length,41);assert.ok(app.entryNode("entry-g21").focused);
 assert.deepEqual(app.writes,[]);
});

test("a distant full goal opened directly from Search and its linked task both return to the original context",()=>{
 const task=row("child",{bucket:"short",goalId:"g65",text:"Synthetic linked task"});
 const app=load([...goals,task]);app.tab("Search");app.search("g65");
 app.entryNode("search-result-g65").onclick();
 assert.equal(app.cardTitles().length,21);
 assert.ok(app.entryNode("entry-g65").focused);
 const linked=app.entryNode("related-tasks-summary-g65");linked.parentNode.open=true;linked.parentNode.ontoggle();
 app.click(task.text);
 app.click("Back to goal");
 assert.equal(app.cardTitles().length,21);
 assert.ok(app.entryNode("goal-open-linked-child").focused);
 app.click("Back to results");
 assert.equal(app.searchQueryValue(),"g65");
 assert.deepEqual(app.writes,[]);
});

test("Today can still focus a milestone for a goal far down the full list",()=>{
 const rows=goals.map(g=>g.id==="g65"?{...g,milestone:"Next checkpoint",showGoalFirst:true}:g);
 const app=load(rows);app.entryNode("today-open-milestone-g65").onclick();
 assert.equal(app.cardTitles().length,21);
 assert.ok(app.entryNode("milestone-summary-g65").focused);
 app.click("Back to Today");
 assert.ok(app.entryNode("today-open-milestone-g65").focused);
 assert.deepEqual(app.writes,[]);
});

test("showing more full cards does not discard a milestone being edited",()=>{
 const app=load(goals);app.tab("Long-term · 65");
 const input=app.entryNode("milestone-g2");input.value="Unsaved synthetic checkpoint";
 app.click("Show 20 more goal cards");
 assert.equal(app.cardTitles().length,20);assert.ok(input.focused);
 assert.equal(input.value,"Unsaved synthetic checkpoint");assert.deepEqual(app.writes,[]);
 const filter=app.entryNode("goal-jump-filter");filter.value="g65";filter.oninput();
 const pick=app.entryNode("goal-jump-pick");assert.ok(pick.childNodes.some(n=>n.value==="g65"));pick.value="g65";pick.onchange();
 app.entryNode("goal-jump").onsubmit({preventDefault(){}});
 assert.equal(app.entryNode("entry-g65"),undefined);assert.equal(input.value,"Unsaved synthetic checkpoint");
 input.value="";
 app.click("Show 20 more goal cards");assert.equal(app.cardTitles().length,40);
});

test("Jump to a goal filters full wording before opening exactly one deep card",()=>{
 const shared="Synthetic similar title ".repeat(7);
 const rows=goals.map(g=>g.id==="g64"?{...g,text:shared+"red map"}:g.id==="g65"?{...g,text:shared+"café map"}:g);
 const app=load(rows);app.tab("Long-term · 65");
 const pick=app.entryNode("goal-jump-pick"),filter=app.entryNode("goal-jump-filter");
 assert.ok(filter,"a long goal list offers a filter");
 assert.equal(pick.childNodes.length,61);
 assert.equal(app.cardTitles().length,20);
 filter.value="cafe map";filter.oninput();
 assert.deepEqual(pick.childNodes.map(n=>n.value),["","g65"]);
 pick.value="g65";pick.onchange();
 assert.equal(app.entryNode("entry-g65"),undefined);
 const preview=app.entryNode("goal-jump-note");assert.ok(preview);
 assert.equal(preview.childNodes[1].textContent,rows[64].text);
 filter.value="unmatched";filter.oninput();
 assert.deepEqual(pick.childNodes.map(n=>n.value),["","g65"]);
 assert.match(app.entryNode("goal-jump-filter-status").textContent,/selected goal is still shown/);
 app.entryNode("goal-jump").onsubmit({preventDefault(){}});
 assert.equal(app.cardTitles().length,21);assert.ok(app.entryNode("entry-g65").focused);
 assert.deepEqual(app.writes,[]);
});

test("Jump lists distinct options for clipped duplicate titles and previews their saved context",()=>{
 const same="Synthetic goal wording ".repeat(7);
 const rows=Array.from({length:5},(_,i)=>row("choice"+i,{bucket:"long",text:i<2?same+"separate end "+i:"Goal "+i,
  ...(i===1?{milestone:"Synthetic milestone"}:{})}));
 const app=load(rows);app.tab("Long-term · 5");
 const pick=app.entryNode("goal-jump-pick");
 assert.notEqual(pick.childNodes[1].textContent,pick.childNodes[2].textContent);
 assert.equal(app.entryNode("goal-jump-filter"),undefined);
 pick.value="choice1";pick.onchange();
 assert.equal(app.entryNode("goal-jump-note").childNodes[1].textContent,rows[1].text);
 assert.ok(app.nodes("p").includes("Milestone: Synthetic milestone"));
 assert.deepEqual(app.writes,[]);
});

test("opening more goal cards preserves a filtered pending goal and its expanded wording",()=>{
 const rows=goals.map(g=>g.id==="g65"?{...g,text:"Synthetic exact wording ".repeat(8)+"tail",milestone:"Check after the break"}:g);
 const app=load(rows);app.tab("Long-term · 65");
 const filter=app.entryNode("goal-jump-filter"),pick=app.entryNode("goal-jump-pick");
 filter.value="tail";filter.oninput();pick.value="g65";pick.onchange();
 const note=app.entryNode("goal-jump-note");note.open=true;note.ontoggle?.();
 app.click("Show 20 more goal cards");
 assert.equal(app.entryNode("goal-jump-filter").value,"tail");
 assert.equal(app.entryNode("goal-jump-pick").value,"g65");
 assert.equal(app.entryNode("goal-jump-note").open,true);
 assert.ok(app.nodes("p").includes("Milestone: Check after the break"));
 app.entryNode("goal-jump").onsubmit({preventDefault(){}});
 assert.ok(app.entryNode("entry-g65").focused);
 assert.equal(app.entryNode("goal-jump-pick").value,"");
 assert.deepEqual(app.writes,[]);
});

test("reloading saved entries retains the same pending goal but clears a changed or replaced goal",()=>{
 const store=new Map([["quick-capture-v1",JSON.stringify(goals)]]);
 const app=load(goals,{sharedStore:store});app.tab("Long-term · 65");
 const choose=()=>{const filter=app.entryNode("goal-jump-filter"),pick=app.entryNode("goal-jump-pick");
  filter.value="g65";filter.oninput();pick.value="g65";pick.onchange();};
 const replace=rows=>{store.set("quick-capture-v1",JSON.stringify(rows));app.resume("focus");app.refresh();};
 choose();
 replace(goals.map(g=>g.id==="g1"?{...g,text:"Another tab changed a different goal"}:g));
 assert.equal(app.entryNode("goal-jump-pick").value,"g65");
 replace(goals.map(g=>g.id==="g65"?{...g,created:100,milestone:"Replacement goal milestone"}:g));
 assert.equal(app.entryNode("goal-jump-pick").value,"");
 assert.equal(app.entryNode("goal-jump-go").disabled,true);
 assert.equal(app.entryNode("goal-jump-note-text"),undefined);
 assert.equal(app.entryNode("goal-jump-filter").value,"g65");
 assert.deepEqual(app.writes,[]);
});
