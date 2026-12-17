const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load,row,today,yesterday}=require("./harness.cjs");
const history=n=>Array.from({length:n},(_,i)=>row("Completed record "+i,{done:true,bucket:"short",completedOn:i<25?today:yesterday}));
test("large Done history mounts 30 cards and keeps full group counts",()=>{
 const rows=history(1000),app=load(rows);app.tab("Done · 1000");
 assert.equal(app.cardTitles().length,30);assert.match(app.nodes("h3")[1],/975$/);
 assert.equal(app.entryNode("done-window-count").textContent,"Showing 30 of 1000");
 assert.deepEqual(app.writes,[]);
});
test("Show more mounts the next 30 and focuses the first new card",()=>{
 const app=load(history(70));app.tab("Done · 70");
 app.entryNode("done-window-more").onclick();
 assert.equal(app.cardTitles().length,60);assert.ok(app.entryNode("entry-Completed record 30").focused);
 app.entryNode("done-window-more").onclick();
 assert.equal(app.cardTitles().length,70);assert.ok(app.entryNode("entry-Completed record 60").focused);
 assert.equal(app.entryNode("done-window-more"),undefined);assert.deepEqual(app.writes,[]);
});
test("Search can open an old result directly without mounting all intervening history",()=>{
 const app=load(history(1000));app.tab("Search");app.search("Completed record 999");
 app.entryNode("search-result-Completed record 999").onclick();assert.equal(app.heading(),"Done");
 assert.equal(app.cardTitles().length,31);assert.ok(app.entryNode("entry-Completed record 999").focused);
 app.click("Back to results");assert.equal(app.searchQueryValue(),"Completed record 999");
});
test("restoring a visible completion retains the list window and focuses its neighbor",()=>{
 const app=load(history(65));app.tab("Done · 65");app.entryNode("done-window-more").onclick();
 app.clickInPriority("Completed record 31","Restore");
 assert.equal(app.cardTitles().length,60);assert.ok(app.entryNode("entry-Completed record 32").focused);
 assert.equal(app.stored()[31].done,false);
});
test("a failed restore leaves the original in Done and puts focus back on Restore",()=>{
 const app=load(history(31),{failPrimary:true});app.tab("Done · 31");app.clickInPriority("Completed record 0","Restore");
 assert.equal(app.stored()[0].done,true);assert.equal(app.cardTitles().length,30);
 const card=app.entryNode("entry-Completed record 0");
 assert.ok(card.childNodes.flatMap(n=>n.childNodes).find(n=>n.textContent==="Restore").focused);
 assert.match(app.status(),/Couldn’t restore/);assert.deepEqual(app.writes,[]);
});

test("older archived dates and ideas are still grouped and reachable without touching records",()=>{
 const rows=[...history(29),row("archive-event",{done:true,bucket:"short",kind:"date",due:yesterday}),
   row("archive-idea",{done:true,bucket:"ideas"})],app=load(rows);
 app.tab("Done · 31");assert.equal(app.entryNode("entry-archive-idea"),undefined);
 app.entryNode("done-window-more").onclick();
 assert.ok(app.entryNode("entry-archive-idea").focused);
 assert.deepEqual(app.nodes("h3").slice(-2),["Archived dates · 1","Archived ideas · 1"]);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
