const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,today}=require('./harness.cjs');

test('failed Today selection never appears in the plan',()=>{
 const item=row('sample',{text:'Buy sample folder'}),app=load([item],{failPrimary:true});
 app.tab('Inbox · 1');
 app.clickInPriority(item.text,'Add to Today');
 assert.match(app.status(),/couldn’t save/i);
 assert.deepEqual(app.stored(),[item]);
 app.tab('Today');
 assert.ok(!app.order().includes(item.text));
});

test('failed Today reorder leaves both priority cards in durable order',()=>{
 const a=row('a',{text:'First sample',plannedFor:today,todayRank:0});
 const b=row('b',{text:'Second sample',plannedFor:today,todayRank:1});
 const app=load([a,b],{failPrimary:true});
 app.clickInPriority(b.text,'Put first');
 assert.match(app.status(),/couldn’t save/i);
 assert.deepEqual(app.order(),[a.text,b.text]);
 assert.deepEqual(app.stored(),[a,b]);
});

test('failed goal-step pick leaves no phantom linked task',()=>{
 const goal=row('sample-goal',{bucket:'long',text:'Synthetic model',nextStep:'Fold the paper'});
 const app=load([goal],{failPrimary:true});
 app.clickInPriority(goal.text,'Add next step to Today');
 assert.match(app.status(),/couldn’t save/i);
 assert.deepEqual(app.stored(),[goal]);
 assert.ok(!app.order().includes(goal.nextStep));
});

test('failed removal still displays the original Today priority',()=>{
 const item=row('sample',{text:'Buy sample folder',plannedFor:today,todayRank:0});
 const app=load([item],{failPrimary:true});
 app.clickInPriority(item.text,'Remove from Today');
 assert.match(app.status(),/couldn’t save/i);
 assert.deepEqual(app.order(),[item.text]);
 assert.deepEqual(app.stored(),[item]);
});

test('failed optional deadline edit returns the date control to the saved value',()=>{
 const item=row('sample',{text:'Buy sample folder',due:'2026-12-18'});
 const app=load([item],{failPrimary:true});
 app.tab('Inbox · 1');
 const input=app.receiptControl('entry-sample').childNodes.flatMap(node=>node.childNodes)
  .find(node=>node.getAttribute('aria-label')==='Optional due date');
 assert.ok(input);
 input.value='2026-12-19';input.onchange();
 assert.equal(input.value,item.due);
 assert.match(app.status(),/couldn’t save/i);
 assert.deepEqual(app.stored(),[item]);
});
