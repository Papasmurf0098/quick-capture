const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,today}=require('./harness.cjs');

function unchanged(app,rows){
 assert.equal(app.raw(),JSON.stringify(rows));
 assert.deepEqual(app.writes,[]);
 assert.match(app.status(),/share an identifier.*nothing changed/i);
 assert.equal(app.undoVisible(),false);
}
test('marking one of two same-ID deadline notes done does not complete the pair',()=>{
 const rows=[row('shared',{text:'First synthetic task',due:today}),row('shared',{text:'Second synthetic task',created:4,due:today})];
 const app=load(rows);app.clickDeadlineDone('First synthetic task');unchanged(app,rows);
});
test('restoring one same-ID record leaves both original completions intact',()=>{
 const rows=[row('shared',{text:'First done',done:true,completedOn:today}),row('shared',{text:'Other done',created:4,done:true,completedOn:today})];
 const app=load(rows);app.tab('Done · 2');const card=app.entryNode('entry-shared');card.childNodes.flatMap(n=>n.childNodes).find(n=>n.tag==='button'&&n.textContent==='Restore').onclick();unchanged(app,rows);
});
test('a same-ID repeating task cannot create a replacement occurrence',()=>{
 const rows=[row('shared',{bucket:'short',text:'Repeating synthetic task',due:today,weeklyRepeat:true}),row('shared',{text:'Other task',created:4})];
 const app=load(rows);app.clickDeadlineDone(rows[0].text);unchanged(app,rows);
});
test('a yearly date cannot be archived when another entry shares its identifier',()=>{
 const rows=[row('shared',{bucket:'short',kind:'date',text:'Annual synthetic date',due:today,repeatYearly:true}),row('shared',{text:'Other task',created:4})];
 const app=load(rows);app.tab('Short-term · 1');app.click('Archive date');unchanged(app,rows);
});
test('a linked goal step with a shared task ID cannot create an ambiguous Undo receipt',()=>{
 const goal=row('goal',{bucket:'long',nextStep:'Synthetic step',nextStepTaskId:'shared'});
 const rows=[goal,row('shared',{bucket:'short',text:'Synthetic step',goalId:'goal'}),row('shared',{text:'Other task',created:4})];
 const app=load(rows);app.tab('Long-term · 1');app.click('Mark next step done');unchanged(app,rows);
});
test('an unrelated unique note can still be completed and undone',()=>{
 const rows=[row('shared'),row('shared',{created:4}),row('unique',{text:'Unique synthetic task',due:today})];
 const app=load(rows);app.clickDeadlineDone(rows[2].text);
 assert.equal(app.stored().find(e=>e.id==='unique').done,true);
 app.undo();assert.deepEqual(app.stored(),rows);
});

test('a legacy text link to another long-term goal cannot complete that goal as though it were a task',()=>{
 const parent=row('parent',{bucket:'long',nextStep:'Synthetic step'});
 const nested=row('nested',{bucket:'long',goalId:'parent',goalStep:'Synthetic step'});
 const rows=[parent,nested];const app=load(rows);app.tab('Long-term · 2');app.click('Mark next step done');
 assert.equal(app.raw(),JSON.stringify(rows));assert.deepEqual(app.writes,[]);
 assert.match(app.status(),/isn’t a saved task/i);
});
