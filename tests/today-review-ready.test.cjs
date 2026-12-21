const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,today}=require('./harness.cjs');
const ready=(id,more={})=>row(id,{reviewOn:today,...more});
const summary=app=>app.entryNode('review-inbox-summary')?.textContent;
const open=(app,id,day='2026-12-12')=>{
 const button=app.entryNode('review-later-open-'+id);assert.ok(button);
 button.onclick();
 const field=app.entryNode('review-later-day-'+id);assert.ok(field);field.value=day;
 const form=app.entryNode('review-later-form-'+id);assert.ok(form);
 return {button,field,form,submit:()=>form.onsubmit({preventDefault(){}})};
};
test('Today distinguishes returned notes from fresh and future captures on the collapsed Inbox summary',()=>{
 const items=[ready('second',{created:12,reviewOn:'2026-12-08'}),ready('first'),row('new',{created:90}),ready('future',{reviewOn:'2026-12-10'}),ready('planned',{plannedFor:today})];
 const app=load(items);
 assert.equal(summary(app),'Review Inbox · 3 · 2 back for review');
 assert.equal(app.review().open,false);
 assert.deepEqual(app.reviewTitles(),['second','first','new']);
 assert.equal(app.entryNode('review-later-open-new'),undefined);
 assert.equal(app.entryNode('review-later-open-planned'),undefined);
 assert.deepEqual(app.writes,[]);
});
test('set aside a returned note without leaving Today or changing either plan',()=>{
 const items=[ready('back',{created:3}),ready('other',{created:2}),row('today',{bucket:'short',plannedFor:today}),row('tomorrow',{bucket:'short',plannedFor:'2026-12-10'})];
 const app=load(items);
 open(app,'back').submit();
 assert.deepEqual(app.stored(),[{...items[0],reviewOn:'2026-12-12'},...items.slice(1)]);
 assert.equal(app.heading(),'Today');assert.equal(app.review().open,true);
 assert.equal(app.entryNode('review-entry-other').focused,true);
 assert.equal(summary(app),'Review Inbox · 1 · 1 back for review');
 assert.ok(app.nodes('h3').includes('My priorities · 1/3'));
});
test('setting aside the last returned note focuses a success receipt',()=>{
 const app=load([ready('only')]);open(app,'only').submit();
 assert.equal(summary(app),undefined);
 assert.match(app.entryNode('review-receipt').textContent,/Set aside until/);
 assert.equal(app.entryNode('review-receipt').focused,true);
});
test('Escape restores launcher focus; invalid and stale saves retain input without writing',()=>{
 const item=ready('back'),store=new Map([['quick-capture-v1',JSON.stringify([item])]]);
 const app=load([item],{sharedStore:store});
 const edit=open(app,'back');
 edit.form.onkeydown({key:'Escape',preventDefault(){}});
 assert.equal(app.entryNode('review-later-form-back'),undefined);
 assert.equal(edit.button.focused,true);
 const retry=open(app,'back',today);retry.submit();assert.deepEqual(app.writes,[]);
 store.set('quick-capture-v1',JSON.stringify([{...item,due:'2026-12-13'}]));
 retry.field.value='2026-12-15';retry.submit();
 assert.deepEqual(app.writes,[]);assert.equal(retry.field.value,'2026-12-15');assert.equal(app.refreshVisible(),true);
});
test('a sleeping Today view updates the count at local midnight; an old editor cannot submit',()=>{
 const now=[2026,11,9,23,59],items=[ready('first'),ready('next',{reviewOn:'2026-12-10'})];
 const app=load(items,{now}),editor=open(app,'first');
 now[2]=10;now[3]=0;editor.submit();
 assert.equal(summary(app),'Review Inbox · 2 · 2 back for review');
 assert.equal(app.focused('review-inbox-summary'),true);
 assert.equal(app.entryNode('review-later-form-first'),undefined);
 assert.deepEqual(app.writes,[]);
});

test('an unsaved review date follows the same note from Today to Inbox and survives reload without filing',()=>{
 const items=[ready('back'),row('other')],tabStore=new Map(),first=load(items,{tabStore});
 const draft=open(first,'back','2026-12-15');draft.field.oninput();
 first.tab('Inbox · 2');
 const launcher=first.entryNode('review-later-open-back');
 assert.equal(launcher.textContent,'Resume review date');
 launcher.onclick();assert.equal(first.entryNode('review-later-day-back').value,'2026-12-15');
 const resumed=load(items,{tabStore});
 resumed.entryNode('review-later-open-back').onclick();
 assert.equal(resumed.entryNode('review-later-day-back').value,'2026-12-15');
 assert.deepEqual(first.writes,[]);assert.deepEqual(resumed.writes,[]);
 resumed.entryNode('review-later-form-back').onkeydown({key:'Escape',preventDefault(){}});
 const cleared=load(items,{tabStore});
 assert.equal(cleared.entryNode('review-later-open-back').textContent,'Review later');
});

test('same-session review date drafts do not follow replacement or changed notes',()=>{
 const original=ready('back',{created:1,text:'Original'}),tabStore=new Map();
 const first=load([original],{tabStore}),draft=open(first,'back','2026-12-15');draft.field.oninput();
 for(const changed of [{...original,created:2},{...original,text:'Updated wording'},{...original,reviewOn:'2026-12-08'}]){
  const app=load([changed],{tabStore:new Map(tabStore)});
  assert.equal(app.entryNode('review-later-open-back').textContent,'Review later');
  app.entryNode('review-later-open-back').onclick();
  assert.equal(app.entryNode('review-later-day-back').value,'2026-12-10');
  assert.deepEqual(app.writes,[]);
 }
});

test('a review date that reaches today stays visible as expired and cannot be applied automatically',()=>{
 const now=[2026,11,9,23,59],items=[ready('back')],tabStore=new Map(),first=load(items,{tabStore,now});
 const draft=open(first,'back','2026-12-10');draft.field.oninput();
 now[2]=10;now[3]=0;now[4]=2;first.resume('focus');
 first.entryNode('review-later-open-back').onclick();
 const field=first.entryNode('review-later-day-back');
 assert.equal(field.value,'2026-12-10');
 assert.equal(field.min,'2026-12-11');
 assert.match(first.entryNode('review-later-status-back').textContent,/has passed/);
 first.entryNode('review-later-form-back').onsubmit({preventDefault(){}});
 assert.deepEqual(first.writes,[]);
});

test('a failed review save retains the date, and a successful save clears the separate draft',()=>{
 const items=[ready('back')],tabStore=new Map(),failed=load(items,{tabStore,failPrimary:true});
 const draft=open(failed,'back','2026-12-14');draft.field.oninput();draft.submit();
 const retry=load(items,{tabStore});
 retry.entryNode('review-later-open-back').onclick();
 assert.equal(retry.entryNode('review-later-day-back').value,'2026-12-14');
 retry.entryNode('review-later-form-back').onsubmit({preventDefault(){}});
 assert.deepEqual(retry.stored(),[{...items[0],reviewOn:'2026-12-14'}]);
 assert.equal(tabStore.size,0);
});
