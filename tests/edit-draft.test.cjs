const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,today}=require('./harness.cjs');
const note=(more={})=>row('draft',{text:'Synthetic capture',created:21,...more});
function type(app,id,value){
 const field=app.entryNode(id);assert.ok(field,id);field.value=value;field.oninput?.();
}
test('returning to a note preserves unsaved text and optional task fields without storage writes',()=>{
 const app=load([note()]);
 app.tab('Inbox · 1');app.click('Edit');
 type(app,'edit-draft','Keep this interrupted edit');
 type(app,'first-step-draft','Find the folder');
 type(app,'start-cue-draft','After lunch');
 type(app,'estimate-minutes-draft','23');
 app.tab('Today');app.tab('Inbox · 1');app.click('Resume edit');
 assert.equal(app.entryNode('edit-draft').value,'Keep this interrupted edit');
 assert.equal(app.entryNode('first-step-draft').value,'Find the folder');
 assert.equal(app.entryNode('start-cue-draft').value,'After lunch');
 assert.equal(app.entryNode('estimate-minutes-draft').value,'23');
 assert.deepEqual(app.writes,[]);
 app.submitEntryEdit('draft');
 assert.deepEqual(app.stored(),[note({text:'Keep this interrupted edit',firstStep:'Find the folder',startCue:'After lunch',estimateMinutes:23})]);
 assert.ok(app.nodes('button').includes('Edit'));
 assert.ok(!app.nodes('button').includes('Resume edit'));
});
test('midnight rerender leaves an explicit route back to an interrupted priority edit',()=>{
 const now=[2026,11,9,23,55],app=load([note({plannedFor:today})],{now});
 app.clickInPriority('Synthetic capture','Edit');type(app,'edit-draft','Text typed before midnight');
 now[2]=10;now[3]=0;app.resume('focus');
 app.tab('Inbox · 1');app.click('Resume edit');
 assert.equal(app.entryNode('edit-draft').value,'Text typed before midnight');
 assert.deepEqual(app.writes,[]);
});
test('storage refresh safely resumes the draft after another tab changes only the deadline',()=>{
 const item=note(),store=new Map([['quick-capture-v1',JSON.stringify([item])]]);
 const app=load([item],{sharedStore:store});
 app.tab('Inbox · 1');app.click('Edit');type(app,'edit-draft','Edited here');
 store.set('quick-capture-v1',JSON.stringify([{...item,due:'2026-12-13'}]));
 app.submitEntryEdit('draft');assert.equal(app.refreshVisible(),true);
 app.refresh();app.click('Resume edit');app.submitEntryEdit('draft');
 assert.deepEqual(app.stored(),[note({text:'Edited here',due:'2026-12-13'})]);
});
test('changed saved text stays intact and the draft can be copied before explicit discard',()=>{
 const item=note(),store=new Map([['quick-capture-v1',JSON.stringify([item])]]);
 const app=load([item],{sharedStore:store});
 app.tab('Inbox · 1');app.click('Edit');type(app,'edit-draft','My unsaved wording');
 type(app,'first-step-draft','My unsaved first step');
 store.set('quick-capture-v1',JSON.stringify([note({text:'Newer wording'})]));
 app.submitEntryEdit('draft');app.refresh();app.click('Resume edit');
 const draft=app.entryNode('edit-recovery-draft');
 assert.ok(draft?.readOnly);assert.match(draft.value,/My unsaved wording/);assert.match(draft.value,/My unsaved first step/);
 assert.ok(!app.nodes('button').includes('Save edit'));assert.deepEqual(app.writes,[]);
 app.click('Discard draft and edit saved item');
 assert.equal(app.entryNode('edit-draft').value,'Newer wording');
 assert.deepEqual(app.stored(),[note({text:'Newer wording'})]);
});
test('cancel discards the draft; a new item reusing an ID cannot inherit an old draft',()=>{
 const item=note(),store=new Map([['quick-capture-v1',JSON.stringify([item])]]);
 const app=load([item],{sharedStore:store});
 app.tab('Inbox · 1');app.click('Edit');type(app,'edit-draft','Temporary text');app.click('Cancel');
 app.click('Edit');assert.equal(app.entryNode('edit-draft').value,item.text);
 type(app,'edit-draft','Old item only');
 store.set('quick-capture-v1',JSON.stringify([note({created:22,text:'Different identity'})]));
 app.submitEntryEdit('draft');app.refresh();app.click('Edit');
 assert.equal(app.entryNode('edit-draft').value,'Different identity');
 assert.deepEqual(app.writes,[]);
});

test('failed local storage keeps an ordinary edit available after switching views',()=>{
 const item=note({bucket:'ideas'}),app=load([item],{failPrimary:true});
 app.tab('Inbox · 0');app.click('Ideas · 1');app.click('Edit');
 type(app,'edit-draft','Unsaved idea');type(app,'idea-topic-draft','Workshop');
 app.submitEntryEdit('draft');assert.deepEqual(app.stored(),[item]);
 app.tab('Today');app.tab('Inbox · 0');app.click('Ideas · 1');app.click('Resume edit');
 assert.equal(app.entryNode('edit-draft').value,'Unsaved idea');
 assert.equal(app.entryNode('idea-topic-draft').value,'Workshop');
 assert.deepEqual(app.writes,[]);
});
