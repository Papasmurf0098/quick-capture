const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,active,today}=require('./harness.cjs');
const prefix='Synthetic capture with a shared opening that would fit into a task picker without enough space for the distinguishing last line.';
const a=row('example-a',{text:prefix+'\nBring blue folders',bucket:'short',plannedFor:today});
const b=row('example-b',{text:prefix+'\nBring yellow folders',bucket:'short'});
const brief=row('brief',{text:'Get pencil',bucket:'short'});
const following='2026-12-10';
const getPreview=(app,name)=>app.entryNode(name+'-candidate-note');
const noteText=panel=>panel.childNodes[1].textContent;

test('Tomorrow can distinguish near-identical choices before saving a priority',()=>{
 const app=load([a,b,brief]);
 assert.equal(getPreview(app,'tomorrow'),undefined);
 app.chooseTomorrow(a.id);
 const first=getPreview(app,'tomorrow');assert.ok(first);
 assert.equal(first.open,false);
 assert.equal(first.childNodes[0].textContent,'Read full note');
 assert.equal(noteText(first),a.text);
 first.open=true;
 app.chooseTomorrow(b.id);
 const second=getPreview(app,'tomorrow');
 assert.notEqual(first,second);
 assert.equal(second.open,false);
 assert.equal(noteText(second),b.text);
 assert.deepEqual(app.writes,[]);
 app.submitTomorrow();
 assert.equal(app.stored().find(e=>e.id===a.id).plannedFor,today);
 assert.equal(app.stored().find(e=>e.id===b.id).plannedFor,following);
 assert.equal(getPreview(app,'tomorrow'),undefined);
});

test('short selections wrap in plain text, while only long notes need a disclosure',()=>{
 const app=load([b,brief]);
 app.chooseTomorrow(b.id);
 assert.ok(getPreview(app,'tomorrow'));
 app.chooseTomorrow(brief.id);
 assert.equal(getPreview(app,'tomorrow'),undefined);
 const text=app.entryNode('tomorrow-candidate-note-text');
 assert.equal(text.textContent,brief.text);
 assert.equal(text.className,'inbox-note-text');
 app.chooseTomorrow('');
 assert.equal(getPreview(app,'tomorrow'),undefined);
 assert.equal(app.entryNode('tomorrow-candidate-note-text'),undefined);
 assert.deepEqual(app.writes,[]);
});

test('Today’s undated picker shares the same read-only preview',()=>{
 const app=load([b,brief]);
 app.chooseUndated(b.id);
 assert.equal(noteText(getPreview(app,'today-undated')),b.text);
 assert.deepEqual(app.writes,[]);
 app.submitUndated();
 assert.equal(app.stored().find(e=>e.id===b.id).plannedFor,today);
 assert.equal(getPreview(app,'today-undated'),undefined);
});

test('no candidates are exposed for a full plan and stale midnight choices do not save',()=>{
 const full=load([...active(3),b,...Array.from({length:3},(_,i)=>row('tomorrow'+i,{plannedFor:following}))]);
 assert.equal(full.entryNode('tomorrow-pick-form'),undefined);
 assert.equal(full.entryNode('today-undated-form'),undefined);
 const now=[2026,11,9,23,59],app=load([b],{now});
 app.chooseTomorrow(b.id);
 assert.ok(getPreview(app,'tomorrow'));
 now.splice(0,5,2026,11,10,0,1);
 app.submitTomorrow();
 assert.match(app.status(),/date changed/i);
 assert.equal(getPreview(app,'tomorrow'),undefined);
 assert.deepEqual(app.writes,[]);
});

test('an open preview does not bypass the stale tab save guard',()=>{
 const key='quick-capture-v1',store=new Map([[key,JSON.stringify([b])]]);
 const app=load([b],{sharedStore:store});
 app.chooseTomorrow(b.id);
 getPreview(app,'tomorrow').open=true;
 const changed={...b,text:'Changed in the other tab'};
 store.set(key,JSON.stringify([changed]));
 app.submitTomorrow();
 assert.equal(app.refreshVisible(),true);
 assert.deepEqual(app.stored(),[changed]);
 assert.deepEqual(app.writes,[]);
 app.refresh();
 assert.equal(getPreview(app,'tomorrow'),undefined);
});

test('a Tomorrow choice and its open full note survive a trip to Short-term without saving',()=>{
 const app=load([a,b]);
 app.chooseTomorrow(b.id);
 const note=getPreview(app,'tomorrow');note.open=true;note.ontoggle?.();
 app.tab('Short-term · 2');app.tab('Today');
 assert.equal(app.entryNode('tomorrow-pick').value,b.id);
 assert.equal(noteText(getPreview(app,'tomorrow')),b.text);
 assert.equal(getPreview(app,'tomorrow').open,true);
 assert.deepEqual(app.writes,[]);
 app.submitTomorrow();
 assert.equal(app.stored().find(e=>e.id===b.id).plannedFor,following);
 assert.equal(app.entryNode('tomorrow-pick').value,'');
});

test('an unchanged Today choice stays selected when unrelated saves rebuild Today',()=>{
 const app=load([b,brief]);
 app.chooseUndated(brief.id);
 app.chooseTomorrow(b.id);app.submitTomorrow();
 assert.equal(app.entryNode('today-undated-pick').value,brief.id);
 assert.equal(app.entryNode('today-undated-candidate-note-text').textContent,brief.text);
 assert.equal(app.stored().find(e=>e.id===brief.id).plannedFor,undefined);
});

test('a new date or newly changed deadline clears the staged plan choice',()=>{
 const key='quick-capture-v1',store=new Map([[key,JSON.stringify([b])]]);
 const now=[2026,11,9,23,59],app=load([b],{sharedStore:store,now});
 app.chooseTomorrow(b.id);
 store.set(key,JSON.stringify([{...b,due:following}]));
 app.refresh();
 assert.equal(app.entryNode('tomorrow-pick').value,'');
 app.chooseTomorrow(b.id);
 now.splice(0,5,2026,11,10,0,1);
 app.tab('Short-term · 1');app.tab('Today');
 assert.equal(app.entryNode('tomorrow-pick').value,'');
 assert.deepEqual(app.writes,[]);
});

const big=Array.from({length:32},(_,i)=>row('ordinary-'+i,{bucket:'short',text:'Synthetic ordinary task '+i}));
const deep=row('deep-task',{bucket:'short',text:'A deliberately long and repeated opening '.repeat(5)+'\nPick up the café receipt'});
function filterPlan(app,picker,value){
 const input=app.entryNode(picker+'-filter');
 assert.ok(input,'Filter is available for a long list');
 input.value=value;input.oninput();
}
test('the large Tomorrow list filters full text, including accents and words beyond picker labels',()=>{
 const app=load([...big,deep]);
 filterPlan(app,'tomorrow','receipt cafe');
 assert.deepEqual(app.entryNode('tomorrow-pick').childNodes.map(x=>x.value),['',deep.id]);
 assert.match(app.entryNode('tomorrow-filter-status').textContent,/1 matching task/);
 assert.deepEqual(app.writes,[]);
 app.chooseTomorrow(deep.id);
 assert.equal(noteText(getPreview(app,'tomorrow')),deep.text);
 app.tab('Short-term · 33');app.tab('Today');
 assert.equal(app.entryNode('tomorrow-filter').value,'receipt cafe');
 assert.equal(app.entryNode('tomorrow-pick').value,deep.id);
 assert.deepEqual(app.writes,[]);
});

test('the undated filter preserves an explicit selection without replacing it with a search match',()=>{
 const app=load([...big,deep]);
 app.chooseUndated(deep.id);
 filterPlan(app,'today-undated','no such task');
 assert.deepEqual(app.entryNode('today-undated-pick').childNodes.map(x=>x.value),['',deep.id]);
 assert.match(app.entryNode('today-undated-filter-status').textContent,/No matching tasks.*selected task/i);
 assert.equal(app.entryNode('today-undated-pick').value,deep.id);
 assert.deepEqual(app.writes,[]);
 app.chooseUndated('');
 filterPlan(app,'today-undated','no such task');
 assert.deepEqual(app.entryNode('today-undated-pick').childNodes.map(x=>x.value),['']);
 assert.equal(app.entryNode('today-undated-form').childNodes.at(-1).disabled,true);
});

test('planning filters stay out of small lists and reset for a different date',()=>{
 const briefApp=load([a,b,brief]);
 assert.equal(briefApp.entryNode('tomorrow-filter'),undefined);
 assert.equal(briefApp.entryNode('today-undated-filter'),undefined);
 const now=[2026,11,9,23,59],app=load([...big,deep],{now});
 filterPlan(app,'tomorrow','receipt');
 now.splice(0,5,2026,11,10,0,1);
 app.tab('Short-term · 33');app.tab('Today');
 assert.equal(app.entryNode('tomorrow-filter').value,'');
 assert.equal(app.entryNode('tomorrow-pick').childNodes.length,34);
});

test('search-field Enter is not a priority confirmation',()=>{
 const app=load([...big,deep]);
 app.chooseTomorrow(deep.id);
 const input=app.entryNode('tomorrow-filter');
 let canceled=false;
 input.onkeydown({key:'Enter',preventDefault(){canceled=true}});
 assert.equal(canceled,true);assert.deepEqual(app.writes,[]);
 canceled=false;
 input.onkeydown({key:'Enter',isComposing:true,preventDefault(){canceled=true}});
 assert.equal(canceled,false);
});

const wide=Array.from({length:151},(_,i)=>row('wide-'+i,{bucket:'short',created:i+5,text:'Sample inventory '+String(i).padStart(3,'0')}));
test('both large priority pickers mount one batch and keep every saved task reachable',()=>{
 const app=load(wide);
 for(const key of ['tomorrow','today-undated']){
  const menu=app.entryNode(key+'-pick');
  assert.equal(menu.childNodes.length,61);
  const more=app.entryNode(key+'-more');
  assert.equal(more.textContent,'Show 60 more');more.onclick();
  assert.equal(menu.childNodes.length,121);
  more.onclick();assert.equal(menu.childNodes.length,152);
  assert.equal(more.hidden,true);assert.ok(menu.focused);
  assert.match(app.entryNode(key+'-filter-status').textContent,/151 tasks/);
 }
 assert.deepEqual(app.writes,[]);
});

test('priority picker filtering scans the entire collection and retains an explicitly staged task',()=>{
 const app=load([...wide,deep]);
 filterPlan(app,'tomorrow','cafe receipt');
 assert.deepEqual(app.entryNode('tomorrow-pick').childNodes.map(e=>e.value),['',deep.id]);
 app.chooseTomorrow(deep.id);
 filterPlan(app,'tomorrow','inventory');
 const menu=app.entryNode('tomorrow-pick');
 assert.equal(menu.value,deep.id);assert.equal(menu.childNodes.length,62);
 assert.equal(menu.childNodes.at(-1).value,deep.id);
 assert.match(app.entryNode('tomorrow-filter-status').textContent,/60 of 151.*selected task/i);
 app.chooseTomorrow('wide-150');
 assert.equal(menu.childNodes.some(e=>e.value===deep.id),false);
 assert.equal(menu.value,'wide-150');
 assert.deepEqual(app.writes,[]);
});

test('unique distant deadlines are formatted only for mounted Tomorrow choices',()=>{
 const distant=Array.from({length:151},(_,i)=>row('distant-'+i,{bucket:'short',created:i+5,text:i?'Distant item '+i:'Unique parcel',due:i?'2027-02-10':'2027-02-11'}));
 let formatted=0;
 const app=load(distant,{onDateFormat:options=>{if(options?.year)formatted++}});
 assert.equal(app.entryNode('tomorrow-pick').childNodes.length,61);
 assert.ok(formatted<=3,formatted);
 const initial=formatted;
 assert.match(app.entryNode('tomorrow-pick').childNodes[1].textContent,/Due .*2027.*Distant item 150/);
 const filter=app.entryNode('tomorrow-filter');filter.value='unique parcel';filter.oninput();
 assert.equal(formatted,initial+1);
 assert.match(app.entryNode('tomorrow-pick').childNodes[1].textContent,/Due .*2027.*Unique parcel/);
 assert.deepEqual(app.writes,[]);
});
