const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,today}=require('./harness.cjs');
const tomorrow='2026-12-10';
const task=row('task',{bucket:'short',plannedFor:tomorrow,due:tomorrow,text:'Inspect the exact repair note'});
const deferred=row('later',{plannedFor:tomorrow,reviewOn:tomorrow,text:'Synthetic note returning tomorrow'});
const open=(app,id)=>app.entryNode('tomorrow-priority-open-'+id);

test('a pick with a deadline opens the exact note and returns to the priority rather than its deadline row',()=>{
 const app=load([task,row('today',{plannedFor:today})]);
 assert.ok(app.entryNode('tomorrow-open-task'));
 open(app,'task').onclick();
 assert.ok(app.entryNode('entry-task').focused);
 app.click('Back to Plan tomorrow');
 assert.ok(open(app,'task').focused);
 assert.equal(app.entryNode('tomorrow-open-task').focused,undefined);
 assert.deepEqual(app.order(),['today']);
 assert.deepEqual(app.writes,[]);
});

test('opening a deferred priority locates the original shelf card without bringing it back',()=>{
 const app=load([deferred]);
 open(app,'later').onclick();
 const card=app.entryNode('entry-later');
 assert.ok(card.focused);
 assert.ok(card.childNodes.some(n=>n.textContent==='Back to Plan tomorrow'));
 assert.match(app.entryNode('review-later-summary').textContent,/Review later · 1/);
 app.click('Back to Plan tomorrow');
 assert.ok(open(app,'later').focused);
 assert.deepEqual(app.stored(),[deferred]);
 assert.deepEqual(app.writes,[]);
});

test('a date rollover returns to the new plan heading without choosing the old priority',()=>{
 const now=[2026,11,9,23,59],app=load([deferred],{now});open(app,'later').onclick();
 now[2]=10;now[3]=0;now[4]=1;
 app.click('Back to Plan tomorrow');
 assert.ok(app.entryNode('tomorrow-summary').focused);
 assert.deepEqual(app.order(),[deferred.text]);
 assert.deepEqual(app.writes,[]);
});

test('a cross-tab change does not open a stale Tomorrow priority and reload does not replay it',()=>{
 const shared=new Map([['quick-capture-v1',JSON.stringify([task])]]);
 const app=load([task],{sharedStore:shared});
 shared.set('quick-capture-v1',JSON.stringify([{...task,text:'Revised in another tab'}]));
 open(app,'task').onclick();
 assert.ok(app.refreshVisible());
 assert.equal(app.heading(),'Today');
 app.refresh();
 assert.equal(app.heading(),'Today');
 assert.match(app.entryNode('tomorrow-order-task').textContent,/Revised in another tab/);
 assert.deepEqual(app.writes,[]);
});
