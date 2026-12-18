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
