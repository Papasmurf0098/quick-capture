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

test('reload in the same tab restores an ordinary edit and explicit Save clears it',()=>{
 const item=note(),tabStore=new Map(),sharedStore=new Map([['quick-capture-v1',JSON.stringify([item])]]);
 const inbox=options=>{const app=load([],{sharedStore,...options});app.tab('Inbox · 1');return app};
 const first=inbox({tabStore});first.click('Edit');
 type(first,'edit-draft','Keep this exact line\nAnd the second ');
 type(first,'first-step-draft','Find the folder');type(first,'estimate-minutes-draft','23');
 assert.deepEqual(first.writes,[]);
 const other=inbox({});assert.ok(!other.nodes('button').includes('Resume edit'));
 const resumed=inbox({tabStore});resumed.click('Resume edit');
 assert.equal(resumed.entryNode('edit-draft').value,'Keep this exact line\nAnd the second ');
 assert.equal(resumed.entryNode('first-step-draft').value,'Find the folder');
 assert.equal(resumed.entryNode('estimate-minutes-draft').value,'23');
 resumed.submitEntryEdit('draft');assert.equal(tabStore.size,0);
 assert.equal(resumed.stored()[0].text,'Keep this exact line\nAnd the second');
 assert.ok(!inbox({tabStore}).nodes('button').includes('Resume edit'));
});
test('reloaded drafts cannot overwrite changed notes or attach to a replacement item',()=>{
 const item=note(),tabStore=new Map(),app=load([item],{tabStore});app.tab('Inbox · 1');app.click('Edit');
 type(app,'edit-draft','Keep my copy');
 const newer=load([note({text:'Changed in another tab'})],{tabStore});newer.tab('Inbox · 1');newer.click('Resume edit');
 assert.equal(newer.entryNode('edit-recovery-draft').value,'Text: Keep my copy');
 assert.ok(!newer.nodes('button').includes('Save edit'));assert.deepEqual(newer.writes,[]);
 const replacement=load([note({created:22})],{tabStore});replacement.tab('Inbox · 1');
 assert.ok(!replacement.nodes('button').includes('Resume edit'));
 newer.click('Discard draft and edit saved item');assert.equal(tabStore.size,0);
});
test('failed primary save preserves reload recovery; cancel or reverting to the original clears it',()=>{
 const item=note(),tabStore=new Map(),inbox=options=>{const app=load([item],{tabStore,...options});app.tab('Inbox · 1');return app};
 const app=inbox({failPrimary:true});app.click('Edit');type(app,'edit-draft','Try after reload');app.submitEntryEdit('draft');
 const after=inbox({});after.click('Resume edit');assert.equal(after.entryNode('edit-draft').value,'Try after reload');
 after.click('Cancel');assert.equal(tabStore.size,0);
 after.click('Edit');type(after,'edit-draft','Temporary edit');type(after,'edit-draft',item.text);
 assert.equal(tabStore.size,0);assert.deepEqual(after.writes,[]);
});
test('blocked session storage warns once that the draft can survive navigation but not reload',()=>{
 const app=load([note()],{failTabDraft:true});app.tab('Inbox · 1');app.click('Edit');type(app,'edit-draft','Still here');
 const notice=app.entryNode('edit-draft-local-draft');
 assert.match(notice.textContent,/not survive a reload/i);
 app.tab('Today');app.tab('Inbox · 1');app.click('Resume edit');
 assert.equal(app.entryNode('edit-draft').value,'Still here');assert.deepEqual(app.writes,[]);
});
test('a failed draft cleanup after save cannot replay the saved edit over newer wording',()=>{
 const original=note(),key='quick-capture-v1',sharedStore=new Map([[key,JSON.stringify([original])]]);
 class TabStore extends Map {delete(id){if(id.startsWith('quick-capture-item-edit-v1:'))throw Error('Cleanup unavailable');return super.delete(id)}}
 const tabStore=new TabStore();
 const inbox=()=>{const app=load([],{sharedStore,tabStore});app.tab('Inbox · 1');return app};
 const app=inbox();app.click('Edit');type(app,'edit-draft','Saved once');app.submitEntryEdit('draft');
 assert.match(app.status(),/older draft copy may appear/);
 assert.equal(app.stored()[0].text,'Saved once');
 sharedStore.set(key,JSON.stringify([note({text:'Newer text'})]));
 const after=inbox();after.click('Resume edit');
 assert.equal(after.entryNode('edit-recovery-draft').value,'Text: Saved once');
 assert.ok(!after.nodes('button').includes('Save edit'));assert.deepEqual(after.writes,[]);
});
test('malformed draft data does not change the saved item or offer a resume action',()=>{
 const key='quick-capture-item-edit-v1:'+JSON.stringify(['draft',21]);
 for(const raw of ['{',JSON.stringify({baseline:'anything',values:{text:'Bad',arbitrary:'bad'},original:{text:'Before',arbitrary:'before'}})]){
  const tabStore=new Map([[key,raw]]),app=load([note()],{tabStore});app.tab('Inbox · 1');
  assert.ok(!app.nodes('button').includes('Resume edit'));assert.deepEqual(app.writes,[]);
  assert.equal(tabStore.get(key),raw);
 }
});
