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
