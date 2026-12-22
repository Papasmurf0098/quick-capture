const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,today}=require('./harness.cjs');
const key='quick-capture-v1', day='2026-12-10';
function fixture(options={}){
 const rows=[row('one',{bucket:'short',plannedFor:today,todayRank:0,extraPlanFor:day,extraPlanRank:0,due:'2026-12-13'}),
  row('two',{bucket:'short',plannedFor:day,todayRank:1,due:'2026-12-14'}),
  row('three',{extraPlanFor:day,extraPlanRank:2}),
  row('incoming',{text:'Check the sample blue folder',plannedFor:today,todayRank:1,due:'2026-12-15'})];
 const store=new Map([[key,JSON.stringify(rows)]]);
 const app=load(rows,{sharedStore:store,...options});
 const tomorrow=app.entryNode('tomorrow-summary').parentNode;tomorrow.open=true;tomorrow.ontoggle();
 const node=id=>app.entryNode('tomorrow-swap-'+id);
 const choose=(id,value)=>{node(id).value=value;node(id).onchange()};
 const start=()=>node('start').onclick();
 const chooseBoth=(out='one')=>{start();choose('incoming','incoming');choose('outgoing',out)};
 const submit=()=>node('form').onsubmit({preventDefault(){}});
 return {rows,store,app,node,start,choose,chooseBoth,submit};
}
test('Tomorrow swaps the exact chosen slot in one write and Undo restores both plans',()=>{
 const {rows,app,node,chooseBoth,submit}=fixture();
 chooseBoth();assert.deepEqual(app.writes,[]);
 submit();
 assert.equal(app.writes.length,1);
 assert.deepEqual(app.order(),['one',rows[3].text]);
 assert.deepEqual(app.stored().map(r=>[r.id,r.plannedFor,r.extraPlanFor,r.due]),[
  ['one',today,'',rows[0].due],['two',day,undefined,rows[1].due],['three',undefined,day,''],['incoming',today,day,rows[3].due]]);
 assert.deepEqual(load(app.stored(),{now:[2026,11,10,8]}).order(),[rows[3].text,'two','three']);
 assert.ok(node('undo').focused);node('undo').onclick();
 assert.deepEqual(app.stored(),rows);assert.equal(app.writes.length,2);
 assert.ok(app.focused('tomorrow-order-one'));
});
test('Tomorrow requires two explicit choices; cancel leaves both plans untouched',()=>{
 const {rows,app,node,start,choose,submit}=fixture();
 start();assert.ok(node('confirm').disabled);
 choose('incoming','incoming');assert.ok(node('confirm').disabled);submit();
 choose('outgoing','two');assert.equal(node('confirm').disabled,false);
 assert.match(node('outgoing-preview').childNodes[0].textContent,/two/i);
 node('cancel').onclick();assert.equal(node('form'),undefined);
 assert.ok(node('start').focused);assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test('Tomorrow swap does not overwrite a changed second-tab plan',()=>{
 const {rows,store,app,chooseBoth,submit}=fixture();chooseBoth();
 const changed=rows.map(r=>r.id==='one'?{...r,text:'Second tab changed the task'}:r);
 store.set(key,JSON.stringify(changed));submit();
 assert.deepEqual(app.stored(),changed);assert.deepEqual(app.writes,[]);
 assert.ok(app.refreshVisible());assert.ok(app.focused('refresh-entries'));
});
test('Tomorrow swap cannot submit after local midnight',()=>{
 const now=[2026,11,9,23,50],{rows,app,chooseBoth,submit}=fixture({now});
 chooseBoth();now[2]=10;now[3]=0;submit();
 assert.match(app.status(),/date changed/i);assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test('Undo cannot overwrite a later edit written by a second tab',()=>{
 const {store,app,node,chooseBoth,submit}=fixture();
 chooseBoth();submit();const changed=app.stored().map(r=>r.id==='one'?{...r,text:'Latest tab revision'}:r);
 store.set(key,JSON.stringify(changed));node('undo').onclick();
 assert.deepEqual(app.stored(),changed);assert.equal(app.writes.length,1);assert.ok(app.refreshVisible());
});

test('a full Tomorrow refuses a swap from an item with two other future plan dates',()=>{
 const {rows,app,store}=fixture();
 const busy=rows.map(r=>r.id==='incoming'?{...r,plannedFor:'2026-12-11',extraPlanFor:'2026-12-12'}:r);
 store.set(key,JSON.stringify(busy));app.refresh();
 const node=id=>app.entryNode('tomorrow-swap-'+id);
 node('start').onclick();
 node('incoming').value='incoming';node('incoming').onchange();
 node('outgoing').value='one';node('outgoing').onchange();
 assert.ok(node('confirm').disabled);
 assert.match(node('form').lastChild.textContent,/two planned dates/i);
 node('form').onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored(),busy);assert.deepEqual(app.writes,[]);
});

test('an old canceled editor cannot close a newly opened swap form',()=>{
 const {app,node,start}=fixture();start();
 const oldCancel=node('cancel');oldCancel.onclick();start();
 const current=node('form');oldCancel.onclick();
 assert.equal(node('form'),current);assert.deepEqual(app.writes,[]);
});
