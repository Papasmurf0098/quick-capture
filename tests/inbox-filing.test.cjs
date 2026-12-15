const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,active,yesterday}=require('./harness.cjs');
function openMixedInbox(app,count){
 app.tab('Inbox · '+count);app.entryNode('inbox-batch-start').onclick();
 app.entryNode('inbox-batch-mode').onclick();
}
function routeInbox(app,id,value){
 const field=app.entryNode('inbox-route-'+id);assert.ok(field);
 field.value=value;field.onchange();return field;
}
function submitInbox(app){
 app.entryNode('inbox-batch-form').onsubmit({preventDefault(){}});
}

test('bulk Inbox review reveals the entire dictated note in place and preserves routes in both modes',()=>{
 const prefix="Synthetic shift observation. ".repeat(22);
 const first=row('long-a',{text:prefix+"\n\nAsk about the early shift."}),second=row('long-b',{text:prefix+"\n\nSave as a possible idea."});
 const app=load([first,second]);openMixedInbox(app,2);
 const read=app.entryNode('inbox-batch-read-long-b');assert.ok(read,'long note has an inline disclosure');
 assert.equal(read.getAttribute('aria-expanded'),'false');
 routeInbox(app,'long-a','short');routeInbox(app,'long-b','ideas');read.onclick();
 assert.equal(read.getAttribute('aria-expanded'),'true');
 assert.equal(app.entryNode(read.getAttribute('aria-controls')).textContent,second.text);
 app.entryNode('inbox-batch-mode').onclick();const box=app.entryNode('inbox-batch-pick-long-a');box.checked=true;box.onchange();
 assert.equal(app.entryNode('inbox-batch-read-long-b').getAttribute('aria-expanded'),'true');
 app.entryNode('inbox-batch-mode').onclick();
 assert.equal(app.entryNode('inbox-route-long-b').value,'ideas');
 assert.deepEqual(app.writes,[]);
 app.entryNode('inbox-batch-read-long-b').onclick();
 assert.doesNotMatch(app.entryNode(read.getAttribute('aria-controls')).textContent,/possible idea/);
});

test('one-destination Inbox filing cannot hide an estimate or start instruction in Ideas',()=>{
 const data=[row('estimated',{estimateMinutes:10}),row('cue',{startCue:'After lunch'}),row('plain')];
 const app=load(data);app.tab('Inbox · 3');app.entryNode('inbox-batch-start').onclick();
 const dest=app.entryNode('inbox-batch-destination');dest.value='ideas';dest.onchange();
 for(const id of ['estimated','cue','plain']){const box=app.entryNode('inbox-batch-pick-'+id);box.checked=true;box.onchange()}
 assert.equal(app.entryNode('inbox-batch-submit').disabled,true);
 assert.match(app.entryNode('inbox-batch-note').textContent,/2 selected items.*task details/);
 submitInbox(app);assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),data);
 dest.value='short';dest.onchange();submitInbox(app);
 assert.deepEqual(app.stored(),data.map(x=>({...x,bucket:'short'})));
});

test('Undo filing restores all Inbox entries and their review dates with a single atomic save',()=>{
 const data=[row('a',{reviewOn:yesterday}),row('b'),...active(2).map(e=>({...e,bucket:'short'}))];
 const app=load(data);openMixedInbox(app,2);
 routeInbox(app,'a','ideas');routeInbox(app,'b','long');submitInbox(app);
 assert.equal(app.writes.length,1);
 const undo=app.entryNode('inbox-batch-undo');assert.ok(undo,'Undo is near the filing controls');undo.onclick();
 assert.equal(app.writes.length,2);assert.deepEqual(app.stored(),data);
 assert.equal(app.entryNode('inbox-batch-start').focused,true);
 assert.equal(app.entryNode('inbox-batch-undo'),undefined);
});

test('Undo filing cannot overwrite another tab and is invalidated by the next local save',()=>{
 const data=[row('a'),row('b')],key='quick-capture-v1',sharedStore=new Map([[key,JSON.stringify(data)]]);
 const app=load(data,{sharedStore});openMixedInbox(app,2);
 routeInbox(app,'a','ideas');submitInbox(app);
 const undo=app.entryNode('inbox-batch-undo');assert.ok(undo);
 const changes=[...app.stored(),row('newer')];sharedStore.set(key,JSON.stringify(changes));
 undo.onclick();assert.deepEqual(app.stored(),changes);assert.equal(app.writes.length,1);
 assert.equal(app.refreshVisible(),true);app.refresh();assert.equal(app.entryNode('inbox-batch-undo'),undefined);
 const local=load(data);openMixedInbox(local,2);routeInbox(local,'a','ideas');submitInbox(local);
 const stale=local.entryNode('inbox-batch-undo');local.capture('New capture');
 assert.equal(local.entryNode('inbox-batch-undo'),undefined);
 stale.onclick();assert.equal(local.writes.length,2);assert.equal(local.stored().find(x=>x.id==='a').bucket,'ideas');
});

test('after loading another tab’s change, resume keeps only unchanged batch choices',()=>{
 const rows=[row('a'),row('b'),row('c')],key='quick-capture-v1';
 const sharedStore=new Map([[key,JSON.stringify(rows)]]),app=load(rows,{sharedStore});openMixedInbox(app,3);
 routeInbox(app,'a','ideas');routeInbox(app,'b','long');routeInbox(app,'c','short');
 const latest=[{...rows[0],due:'2026-12-15'},rows[1],row('newer')];
 sharedStore.set(key,JSON.stringify(latest));
 submitInbox(app);app.refresh();
 assert.equal(app.entryNode('inbox-batch-form'),undefined);
 assert.match(app.status(),/2.*choices.*review/i);
 const resume=app.entryNode('inbox-batch-resume');assert.ok(resume);resume.onclick();
 assert.equal(app.entryNode('inbox-route-a').value,'');
 assert.equal(app.entryNode('inbox-route-b').value,'long');
 assert.equal(app.entryNode('inbox-route-newer').value,'');
 assert.equal(app.entryNode('inbox-route-c'),undefined);
 assert.equal(app.writes.length,0);
 submitInbox(app);
 assert.deepEqual(app.stored(),[latest[0],{...latest[1],bucket:'long'},latest[2]]);
});
test('resuming one-list filing retains unchanged checkboxes and the destination, unless a later save supersedes it',()=>{
 const rows=[row('a'),row('b'),row('c')],key='quick-capture-v1';
 function setup(){
  const sharedStore=new Map([[key,JSON.stringify(rows)]]),app=load(rows,{sharedStore});
  app.tab('Inbox · 3');app.entryNode('inbox-batch-start').onclick();
  const dest=app.entryNode('inbox-batch-destination');dest.value='short';dest.onchange();
  for(const id of ['a','b']){const box=app.entryNode('inbox-batch-pick-'+id);box.checked=true;box.onchange()}
  sharedStore.set(key,JSON.stringify([rows[0],{...rows[1],text:'Changed'},rows[2]]));
  submitInbox(app);app.refresh();return app;
 }
 const app=setup();app.entryNode('inbox-batch-resume').onclick();
 assert.equal(app.entryNode('inbox-batch-destination').value,'short');
 assert.equal(app.entryNode('inbox-batch-pick-a').checked,true);
 assert.equal(app.entryNode('inbox-batch-pick-b').checked,false);
 assert.equal(app.writes.length,0);
 const newer=setup(),stale=newer.entryNode('inbox-batch-resume');
 newer.capture('Another capture');assert.equal(newer.entryNode('inbox-batch-resume'),undefined);
 stale.onclick();assert.equal(newer.entryNode('inbox-batch-form'),undefined);
});
test('batch filing does not hide paused work, replies, progress or a transferred workspace',()=>{
 const rows=[
  row('pause',{checkpoint:{note:'Check the marked line',at:Date.UTC(2026,11,8)}}),
  row('reply',{waiting:{on:'Supplier',day:'2026-12-10',next:'Confirm the date'}}),
  row('progress',{units:{name:'pages',total:12,done:3}}),
  row('work',{workspace:{line:'Markup notes'},transferId:'1234567890abcdef1234567890abcdef'}),
  row('interruptible',{interruptible:true}),row('fallback',{fallback:"Next free break"}),row('plain')];
 const app=load(rows);openMixedInbox(app,rows.length);
 for(const {id} of rows.slice(0,-1)){
  const dest=app.entryNode('inbox-route-'+id);
  assert.deepEqual(dest.childNodes.map(o=>o.value),['','short']);
 }
 assert.deepEqual(app.entryNode('inbox-route-plain').childNodes.map(o=>o.value),['','short','ideas','long']);
 app.entryNode('inbox-batch-mode').onclick();
 const dest=app.entryNode('inbox-batch-destination');dest.value='ideas';dest.onchange();
 const box=app.entryNode('inbox-batch-pick-pause');box.checked=true;box.onchange();
 assert.equal(app.entryNode('inbox-batch-submit').disabled,true);submitInbox(app);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
