const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,today}=require('./harness.cjs');
const day='2026-12-10', laterDay='2026-12-11';
const returning=row('tomorrow-note',{reviewOn:day,text:'Synthetic note returning tomorrow',created:2});
const later=row('later-note',{reviewOn:laterDay,text:'Synthetic note returning later',created:3});
const options=(app,id='tomorrow-pick')=>app.entryNode(id).childNodes;
const planned=(app,id)=>app.stored().find(e=>e.id===id);

test('Plan tomorrow lets you pick a note scheduled to return that day without bringing it back today',()=>{
 const app=load([returning,later,row('today',{plannedFor:today})]);
 assert.match(options(app).find(o=>o.value===returning.id)?.textContent||'',/Returns tomorrow/);
 assert.ok(!options(app).some(o=>o.value===later.id));
 assert.deepEqual(app.writes,[]);
 app.pickTomorrow(returning.id);
 assert.equal(planned(app,returning.id).reviewOn,day);
 assert.equal(planned(app,returning.id).plannedFor,day);
 assert.deepEqual(app.order(),['today']);
 assert.equal(app.entryNode('review-entry-'+returning.id),undefined);
 assert.match(app.entryNode('tomorrow-order-'+returning.id).textContent,/Returns tomorrow/);
 app.tab('Inbox · 1');
 assert.match(app.entryNode('review-later-summary').textContent,/Review later · 2/);
 const morning=load(app.stored(),{now:[2026,11,10,8]});
 assert.deepEqual(morning.order(),[returning.text]);
 morning.tab('Inbox · 2');
 assert.match(morning.entryNode('review-later-summary').textContent,/Review later · 1/);
 assert.deepEqual(morning.writes,[]);
});

test('a full Tomorrow can swap in a returning note without canceling its Review later date',()=>{
 const rows=[returning,later,...['one','two','three'].map((id,i)=>row(id,{plannedFor:day,todayRank:i}))];
 const app=load(rows);
 const node=id=>app.entryNode('tomorrow-swap-'+id);
 node('start').onclick();
 assert.match(options(app,'tomorrow-swap-incoming').find(o=>o.value===returning.id)?.textContent||'',/Returns tomorrow/);
 assert.ok(!options(app,'tomorrow-swap-incoming').some(o=>o.value===later.id));
 for(const [id,value] of [['incoming',returning.id],['outgoing','two']]){
  node(id).value=value;node(id).onchange();
 }
 node('form').onsubmit({preventDefault(){}});
 assert.equal(planned(app,returning.id).reviewOn,day);
 assert.deepEqual(load(app.stored(),{now:[2026,11,10,8]}).order(),['one',returning.text,'three']);
 node('undo').onclick();assert.deepEqual(app.stored(),rows);
});

test('a future plan for a returning note uses real capacity when importing and when reloading a backup',async()=>{
 const old={...returning,plannedFor:day,todayRank:0};
 const app=load([old,row('two',{plannedFor:day,todayRank:1}),row('three',{plannedFor:day,todayRank:2})]);
 await app.importRows([row('incoming',{plannedFor:day}),later]);
 assert.equal(planned(app,'incoming').plannedFor,'');
 assert.equal(planned(app,returning.id).reviewOn,day);
 const restored=load([]);await restored.importRows([old]);
 restored.tab('Inbox · 0');assert.ok(restored.entryNode('review-later-shelf'));
 assert.deepEqual(load(restored.stored(),{now:[2026,11,10,8]}).order(),[returning.text]);
});

test('a legacy item actively planned before its review day remains visible in Today and Inbox',()=>{
 const old={...later,plannedFor:today};
 const app=load([old]);assert.deepEqual(app.order(),[old.text]);
 app.tab('Inbox · 1');assert.equal(app.entryNode('review-later-shelf'),undefined);
 assert.ok(app.entryNode('entry-'+old.id));assert.deepEqual(app.writes,[]);
});

test('the Review later card shows a planned return and Bring back now does not remove that plan',()=>{
 const old={...returning,plannedFor:day,todayRank:1};
 const app=load([old]);app.tab('Inbox · 0');
 const card=app.entryNode('entry-'+old.id);
 assert.ok(card.childNodes.some(n=>/In tomorrow’s plan/.test(n.textContent)));
 app.entryNode('review-later-return-'+old.id).onclick();
 assert.equal(planned(app,old.id).reviewOn,undefined);
 assert.equal(planned(app,old.id).plannedFor,day);
 assert.equal(planned(app,old.id).todayRank,1);assert.equal(app.entryNode('review-later-shelf'),undefined);
});
