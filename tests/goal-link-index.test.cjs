const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row}=require('./harness.cjs');
const goal=(more={})=>row('goal',{bucket:'long',text:'Build the test model',nextStep:'Old step wording',...more});
const focus=app=>app.entryNode('focus-goal-step-goal');
test('an explicit link uses only its own goal’s eligible task, even on duplicate imported IDs',()=>{
 const other=row('linked',{bucket:'short',goalId:'other',text:'Wrong project'});
 const idea=row('linked',{bucket:'ideas',goalId:'goal',text:'An idea is not a task'});
 const correct=row('linked',{bucket:'inbox',goalId:'goal',text:'Measure the sample'});
 const app=load([goal({nextStepTaskId:'linked'}),other,idea,correct]);
 assert.match(focus(app).getAttribute('aria-label'),/Measure the sample/);
 app.tab('Search');app.search('Measure the sample');
 assert.deepEqual(app.cardTitles().sort(),['Build the test model','Measure the sample']);
 assert.deepEqual(app.writes,[]);
});
test('legacy wording retains the first matching linked record and skips self-links',()=>{
 const g=goal({goalId:'goal',goalStep:'Old step wording'});
 const old=row('old',{bucket:'short',done:true,goalId:'goal',goalStep:g.nextStep});
 const newer=row('newer',{bucket:'short',goalId:'goal',goalStep:g.nextStep});
 const app=load([g,old,newer]);
 assert.equal(focus(app),undefined);
 assert.ok(app.nodes('button').includes('Choose next step'));
});
test('loading a newer copy refreshes linked titles and removes stale results',()=>{
 const g=goal({nextStepTaskId:'linked'}), old=row('linked',{bucket:'short',goalId:'goal',text:'Measure the sample'});
 const key='quick-capture-v1',sharedStore=new Map([[key,JSON.stringify([g,old])]]);
 const app=load([],{sharedStore});
 assert.match(focus(app).getAttribute('aria-label'),/Measure the sample/);
 sharedStore.set(key,JSON.stringify([g,{...old,text:'Cut the sample'}]));app.refresh();
 assert.match(focus(app).getAttribute('aria-label'),/Cut the sample/);
 app.tab('Search');app.search('Measure the sample');assert.deepEqual(app.cardTitles(),[]);
 app.search('Cut the sample');assert.ok(app.cardTitles().includes(g.text));
});
