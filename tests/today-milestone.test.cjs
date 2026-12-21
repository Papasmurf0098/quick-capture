const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,today}=require('./harness.cjs');
const goal=(id,more={})=>row(id,{bucket:'long',text:'Synthetic goal '+id,milestone:'Synthetic outcome '+id,created:20,...more});
const start=(app,id)=>{const button=app.entryNode('today-open-milestone-'+id);assert.ok(button);button.onclick()};
const back=(app)=>{const button=app.entryNode('back-to-today-milestone');assert.ok(button);button.onclick()};
test('Today opens the displayed milestone directly and returns to the launcher without writing',()=>{
 const app=load([goal('a'),goal('b',{milestone:''}),goal('hidden',{hideGoalPreview:true})]);
 assert.equal(app.entryNode('today-open-milestone-b'),undefined);
 assert.equal(app.entryNode('today-open-milestone-hidden'),undefined);
 start(app,'a');
 assert.equal(app.heading(),'Long-term');
 assert.equal(app.entryNode('milestone-summary-a').parentNode.open,true);
 assert.ok(app.focused('milestone-summary-a'));
 assert.equal(app.entryNode('milestone-summary-b').parentNode.open,undefined);
 back(app);assert.equal(app.heading(),'Today');assert.ok(app.focused('today-open-milestone-a'));
 assert.deepEqual(app.writes,[]);
});
test('reaching a milestone in the existing editor preserves both plans and returns to the updated card',()=>{
 const a=goal('a',{plannedFor:today,extraPlanFor:'2026-12-10'}),app=load([a]);
 start(app,'a');app.click('Mark milestone reached');
 assert.equal(app.entryNode('milestone-summary-a').parentNode.open,true);
 assert.ok(app.focused('milestone-summary-a'));
 assert.deepEqual(app.stored(),[{...a,milestoneReached:true,milestoneReachedOn:today}]);
 back(app);assert.ok(app.focused('today-open-milestone-a'));
 assert.ok(app.nodes('div').some(x=>x==='Milestone reached: '+a.milestone));
 assert.ok(app.nodes('h3').includes('My priorities · 1/3'));
});
test('midnight return opens the overflow group and focuses the same goal',()=>{
 const now=[2026,11,9,23,59],app=load(['a','b','c','d','e'].map(id=>goal(id)),{now});
 const overflow=app.entryNode('extra-goals-today');overflow.open=true;overflow.ontoggle();
 start(app,'e'); now[2]=10;now[3]=0;app.resume('focus');
 back(app);
 assert.equal(app.entryNode('extra-goals-today').open,true);assert.ok(app.focused('today-open-milestone-e'));
 assert.deepEqual(app.writes,[]);
});
test('removing a milestone returns to its goal card rather than a missing button',()=>{
 const a=goal('a'),app=load([a]);start(app,'a');
 app.setField('milestone-a','');app.click('Save milestone');back(app);
 assert.ok(app.focused('today-goal-a'));assert.equal(app.entryNode('today-open-milestone-a'),undefined);
 assert.equal(app.stored()[0].milestone,'');
});
test('hidden or deleted source falls back to Today’s goal heading after loading latest',()=>{
 const a=goal('a'),store=new Map([['quick-capture-v1',JSON.stringify([a])]]),app=load([a],{sharedStore:store});
 start(app,'a');store.set('quick-capture-v1',JSON.stringify([]));app.refresh();back(app);
 assert.ok(app.focused('today-goals-heading'));assert.deepEqual(app.writes,[]);
});

test('Back does not discard an unfinished milestone edit without an explicit choice',()=>{
 const a=goal('a'),app=load([a]);start(app,'a');
 const field=app.entryNode('milestone-a');field.value='Unfinished outcome';
 app.entryNode('milestone-summary-a').parentNode.open=false;
 back(app);
 assert.equal(app.heading(),'Long-term');assert.equal(field.focused,true);
 assert.equal(app.entryNode('milestone-summary-a').parentNode.open,true);
 assert.match(app.status(),/save the milestone edit/i);assert.deepEqual(app.writes,[]);
 app.click('Discard edit and go back');
 assert.equal(app.heading(),'Today');assert.deepEqual(app.stored(),[a]);
});

test('a stale tab does not open a milestone that was changed in newer storage',()=>{
 const a=goal('a'),store=new Map([['quick-capture-v1',JSON.stringify([a])]]),app=load([a],{sharedStore:store});
 store.set('quick-capture-v1',JSON.stringify([{...a,milestone:'Newer milestone'}]));start(app,'a');
 assert.equal(app.heading(),'Today');assert.equal(app.refreshVisible(),true);assert.deepEqual(app.writes,[]);
 app.refresh();start(app,'a');assert.equal(app.entryNode('milestone-a').value,'Newer milestone');
});

test('a milestone draft resumes after reload and does not change the saved goal until Save',()=>{
 const e=goal('a',{milestoneReached:true,milestoneReachedOn:today}),tabStore=new Map();
 const first=load([e],{tabStore});start(first,'a');
 const draft=first.entryNode('milestone-a');draft.value='  Synthetic next checkpoint ';draft.oninput?.();
 assert.deepEqual(first.writes,[]);
 const app=load([e],{tabStore});start(app,'a');
 assert.equal(app.entryNode('milestone-a').value,'  Synthetic next checkpoint ');
 assert.deepEqual(app.stored(),[e]);assert.deepEqual(app.writes,[]);
 app.click('Save milestone');
 assert.equal(app.stored()[0].milestone,'Synthetic next checkpoint');
 assert.equal(app.stored()[0].milestoneHistory[0].title,e.milestone);
 assert.equal(tabStore.size,0);
});

test('a milestone changed in another tab is not silently replaced by a recovered draft',()=>{
 const e=goal('a'),tabStore=new Map();
 let app=load([e],{tabStore});start(app,'a');
 let field=app.entryNode('milestone-a');field.value='Synthetic old draft';field.oninput?.();
 const newer={...e,milestone:'Synthetic newer saved milestone'};
 app=load([newer],{tabStore});start(app,'a');
 field=app.entryNode('milestone-a');assert.equal(field.value,newer.milestone);assert.equal(field.disabled,true);
 app.click('Review draft wording');assert.equal(field.value,'Synthetic old draft');
 assert.deepEqual(app.writes,[]);
 app.click('Discard milestone draft');assert.equal(field.value,newer.milestone);
 assert.deepEqual(app.stored(),[newer]);assert.equal(tabStore.size,0);
});

test('the Today return can keep a typed milestone draft without saving it',()=>{
 const e=goal('a'),tabStore=new Map(),app=load([e],{tabStore});
 start(app,'a');const input=app.entryNode('milestone-a');input.value='Synthetic staged milestone';input.oninput?.();
 back(app);app.click('Keep draft and go back');assert.equal(app.heading(),'Today');
 start(app,'a');assert.equal(app.entryNode('milestone-a').value,'Synthetic staged milestone');assert.deepEqual(app.writes,[]);
});

test('the full goal list can expand after real input without discarding the staged milestone',()=>{
 const rows=Array.from({length:30},(_,i)=>goal(String(i))),app=load(rows);
 app.tab('Long-term · 30');const field=app.entryNode('milestone-0');field.value='Synthetic unfinished milestone';field.oninput?.();
 app.click('Show 10 more goal cards');
 assert.equal(app.cardTitles().length,30);
 assert.equal(app.entryNode('milestone-0').value,field.value);assert.deepEqual(app.writes,[]);
});

test('a milestone draft with blocked session storage remains editable and can still save',()=>{
 const e=goal('a'),app=load([e],{failTabDraft:true});start(app,'a');
 const field=app.entryNode('milestone-a');field.value='Synthetic memory-only draft';field.oninput();
 assert.ok(app.nodes('p').some(text=>text.includes('could disappear if you reload')));
 assert.deepEqual(app.writes,[]);
 app.click('Save milestone');
 assert.equal(app.stored()[0].milestone,'Synthetic memory-only draft');
});

test('clearing a reached milestone keeps its completion in history and leaves both plans unchanged',()=>{
 const previous={title:'Earlier checkpoint',date:'2026-12-01'};
 const a=goal('a',{milestoneReached:true,milestoneReachedOn:today,milestoneHistory:[previous],plannedFor:today,extraPlanFor:'2026-12-10'});
 const app=load([a]);start(app,'a');app.setField('milestone-a','');app.entryNode('milestone-a').oninput();app.click('Clear and keep in history');
 const saved=app.stored()[0];
 assert.equal(saved.milestone,'');
 assert.deepEqual(saved.milestoneHistory,[{title:a.milestone,date:today},previous]);
 assert.equal(saved.plannedFor,a.plannedFor);assert.equal(saved.extraPlanFor,a.extraPlanFor);
 assert.equal(app.entryNode('milestone-history-summary-a').textContent,'Milestone history · 2');
 back(app);assert.ok(app.focused('today-goal-a'));
});

test('clearing a reached milestone fails safely if its history cannot be read',()=>{
 const a=goal('a',{milestoneReached:true,milestoneHistory:{unreadable:true}});
 const app=load([a]);start(app,'a');app.setField('milestone-a','');app.entryNode('milestone-a').oninput();app.click('Clear and keep in history');
 assert.deepEqual(app.stored(),[a]);assert.deepEqual(app.writes,[]);
 assert.match(app.status(),/unreadable history/);
 assert.equal(app.entryNode('milestone-a').value,'');
});

test('clearing an unreached milestone does not add a completion',()=>{
 const a=goal('a',{milestoneHistory:[{title:'Earlier checkpoint'}]});
 const app=load([a]);start(app,'a');app.setField('milestone-a','');app.click('Save milestone');
 assert.equal(app.stored()[0].milestone,'');
 assert.deepEqual(app.stored()[0].milestoneHistory,a.milestoneHistory);
});

test("Today goal editor returns to the same launcher after saving a next step",()=>{
 const a=goal("a",{milestone:""}),app=load([a]);
 const launch=app.entryNode("today-edit-goal-a");assert.ok(launch);launch.onclick();
 assert.equal(app.heading(),"Long-term");assert.equal(app.focused("next-a"),true);
 app.setField("next-a","Synthetic next action");app.click("Save next step");
 app.entryNode("back-to-today-goal").onclick();
 assert.equal(app.heading(),"Today");assert.ok(app.focused("today-edit-goal-a"));
 assert.equal(app.entryNode("today-edit-goal-a").textContent,"Edit goal");
 assert.deepEqual(app.stored(),[{...a,nextStep:"Synthetic next action"}]);assert.equal(app.writes.length,1);
});

test("Today goal editor restores the exact goal after a draft and a day change",()=>{
 const rows=['a','b','c','d','e'].map(id=>goal(id,{milestone:""}));
 const now=[2026,11,9,23,59],app=load(rows,{now});
 const overflow=app.entryNode("extra-goals-today");overflow.open=true;overflow.ontoggle();
 app.entryNode("today-edit-goal-e").onclick();
 const input=app.entryNode("next-e");input.value="Synthetic staged action";input.oninput();
 now[2]=10;now[3]=0;now[4]=1;app.resume("focus");
 app.entryNode("back-to-today-goal").onclick();
 assert.equal(app.entryNode("extra-goals-today").open,true);assert.ok(app.focused("today-edit-goal-e"));
 app.entryNode("today-edit-goal-e").onclick();
 assert.equal(app.entryNode("next-e").value,"Synthetic staged action");assert.deepEqual(app.writes,[]);
});

test("a replaced Today goal uses the goals heading instead of the replacement launcher",()=>{
 const a=goal("a",{milestone:""}),sharedStore=new Map([["quick-capture-v1",JSON.stringify([a])]]),app=load([a],{sharedStore});
 app.entryNode("today-edit-goal-a").onclick();
 sharedStore.set("quick-capture-v1",JSON.stringify([{...a,created:a.created+1}]));
 app.refresh();app.entryNode("back-to-today-goal").onclick();
 assert.equal(app.heading(),"Today");assert.ok(app.focused("today-goals-heading"));assert.deepEqual(app.writes,[]);
});

test("Today refuses to open a stale goal editor before loading latest",()=>{
 const a=goal("a",{milestone:""}),sharedStore=new Map([["quick-capture-v1",JSON.stringify([a])]]),app=load([a],{sharedStore});
 sharedStore.set("quick-capture-v1",JSON.stringify([{...a,nextStep:"External saved step"}]));
 app.entryNode("today-edit-goal-a").onclick();
 assert.equal(app.heading(),"Today");assert.equal(app.refreshVisible(),true);assert.deepEqual(app.writes,[]);
 app.refresh();app.entryNode("today-edit-goal-a").onclick();
 assert.equal(app.entryNode("next-a").value,"External saved step");
});
