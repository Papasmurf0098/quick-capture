const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,active,today,yesterday}=require('./harness.cjs');
test('restore when Today is full keeps existing priorities and restores the original entry unplanned',()=>{
 const restored=row('Finished',{done:true,bucket:'short',plannedFor:today,due:today});
 const app=load([...active(3),restored]);app.restore();
 assert.equal(app.nodes('h3')[0],'My priorities · 3/3');
 assert.deepEqual(app.stored(),[...active(3),{...restored,done:false,plannedFor:''}]);
 assert.match(app.status(),/Today is full/);
});
test('restore with room returns a same-day priority',()=>{
 const restored=row('Finished',{done:true,plannedFor:today});
 const app=load([...active(2),restored]);app.restore();
 assert.equal(app.nodes('h3')[0],'My priorities · 3/3');
 assert.deepEqual(app.stored().at(-1),{...restored,done:false});
});
test('restore preserves previously planned dates and older entries with no priority data',()=>{
 for(const fields of [{plannedFor:yesterday},{}]){
  const restored=row('Finished',{done:true,...fields});
  const app=load([...active(3),restored]);app.restore();
  assert.equal(app.nodes('h3')[0],'My priorities · 3/3');
  assert.deepEqual(app.stored().at(-1),{...restored,done:false});
 }
});

test('a goal stays untouched while its next step becomes a separate priority and stays linked across a reload',()=>{
 const goal=row('Start a garden',{bucket:'long',nextStep:'Measure the raised bed',due:today});
 const app=load([goal]);app.click('Add next step to Today');
 const data=app.stored();
 assert.equal(data.length,2);
 assert.deepEqual(data.find(x=>x.id===goal.id),goal);
 const action=data.find(x=>x.id!==goal.id);
 assert.equal(action.text,goal.nextStep);
 assert.equal(action.plannedFor,today);
 assert.equal(action.due,'');
 assert.equal(app.nodes('h3')[0],'My priorities · 1/3');
 assert.ok(app.nodes('button').includes('Goal: '+goal.text));
 const reopened=load(data);
 assert.ok(reopened.nodes('button').includes('Next step: Today priority 1'));
 reopened.click('Next step: Today priority 1');assert.ok(reopened.entryNode('priority-'+action.id).focused);
 reopened.click('Remove from Today');
 reopened.click('Add next step to Today');
 assert.deepEqual(reopened.stored(),data);
 reopened.click('Mark done');
 assert.equal(reopened.stored().find(x=>x.id===goal.id).done,false);
 assert.ok(reopened.nodes('div').includes('Last step done: '+goal.nextStep));
 assert.ok(!reopened.nodes('div').includes('Next: '+goal.nextStep));
 assert.ok(reopened.nodes('button').includes('Choose next step'));
 assert.ok(!reopened.nodes('button').includes('Add next step to Today'));
 reopened.undo();
 assert.ok(reopened.nodes('div').includes('Next: '+goal.nextStep));
 assert.ok(!reopened.nodes('div').includes('Last step done: '+goal.nextStep));
});
test('choosing a goal step when priorities are full adds no task and changes no priority',()=>{
 const goal=row('Goal',{bucket:'long',nextStep:'Action'});
 const data=[...active(3),goal];
 const app=load(data);app.click('Add next step to Today');
 assert.deepEqual(app.stored(),data);
 assert.match(app.status(),/three priorities/);
});
test('a goal without a next step is not promoted by the goal card',()=>{
 const app=load([row('Goal',{bucket:'long'})]);
 assert.ok(app.nodes('button').includes('Choose next step'));
 assert.ok(!app.nodes('button').includes('Add next step to Today'));
 assert.ok(!app.nodes('button').includes('Add to Today'));
});

test('changing a goal step leaves the old finished action alone and offers the new action',()=>{
 const goal=row('Goal',{bucket:'long',nextStep:'New action'});
 const previous=row('Old action',{done:true,bucket:'short',goalId:goal.id,goalStep:'Old action',plannedFor:yesterday});
 const app=load([goal,previous]);app.click('Add next step to Today');
 assert.equal(app.stored().length,3);
 assert.deepEqual(app.stored().find(x=>x.id===previous.id),previous);
 assert.equal(app.stored().find(x=>x.plannedFor===today).text,'New action');
});

test('a backup whose Today picks do not fit imports every entry without changing existing priorities or choosing between imported picks',async()=>{
 const local=active(2);
 const first=row('Backup task A',{plannedFor:today,due:today,bucket:'short'});
 const second=row('Backup task B',{plannedFor:today,bucket:'long',nextStep:'Find the form'});
 const older=row('From yesterday',{plannedFor:yesterday});
 const app=load(local);
 await app.importRows([first,second,older]);
 assert.equal(app.nodes('h3')[0],'My priorities · 2/3');
 assert.deepEqual(app.stored(),[...local,{...first,plannedFor:''},{...second,plannedFor:''},older]);
 assert.match(app.status(),/choose their priorities yourself/i);
});
test('a backup restores Today picks when they fit, ignoring duplicate IDs and completed items',async()=>{
 const local=active(1);
 const first=row('Backup task A',{plannedFor:today});
 const second=row('Backup task B',{plannedFor:today});
 const done=row('Completed backup task',{plannedFor:today,done:true});
 const legacy=row('Old-format thought',{bucket:'short'});
 const app=load(local);
 await app.importRows([first,first,second,done,legacy,{...local[0],text:'Different copy'}]);
 assert.equal(app.nodes('h3')[0],'My priorities · 3/3');
 assert.deepEqual(app.stored(),[...local,first,second,done,legacy]);
});

test('the first save copies unreadable storage before replacing it and retains readable entries',async()=>{
 const good=row('Keep me'), fresh=row('New');
 const raw=JSON.stringify([good,{id:'unknown shape',note:'Please preserve this too'}],null,2);
 const app=load([], {raw});
 assert.deepEqual(app.writes,[]);
 await app.importRows([fresh]);
 assert.deepEqual(app.writes,['quick-capture-v1-recovery','quick-capture-v1']);
 assert.equal(app.recovery(),raw);
 assert.deepEqual(app.stored(),[good,fresh]);
 assert.match(app.warning(),/recovery data/i);
 const reopened=load(app.stored(),{previousRecovery:raw});
 assert.match(reopened.warning(),/recovery data/i);
 reopened.exportRecovery();
 assert.equal(await reopened.downloads[0].text(),raw);
});
test('a failed or conflicting recovery write leaves original unreadable bytes untouched',async()=>{
 for(const settings of [{failRecovery:true},{previousRecovery:'An older copy'}]){
  const raw='Unfinished backup \n{';
  const app=load([], {raw,...settings});
  await app.importRows([row('New')]);
  assert.equal(app.raw(),raw);
  assert.deepEqual(app.writes,[]);
  assert.match(app.status(),/not saved/i);
 }
});

test('Undo restores the just-completed Today item with its date, list and chosen priority',()=>{
 const choice=row('Call the mechanic',{plannedFor:today,bucket:'short',due:today});
 const app=load([choice]);
 assert.equal(app.undoVisible(),false);
 app.click('Mark done');
 assert.equal(app.stored()[0].done,true);
 assert.equal(app.undoVisible(),true);
 assert.equal(app.nodes('h3')[0],'My priorities · 0/3');
 app.undo();
 assert.deepEqual(app.stored(),[choice]);
 assert.equal(app.nodes('h3')[0],'My priorities · 1/3');
 assert.equal(app.undoVisible(),false);
});
test('Undo targets only the most recent completion and works from the Inbox',()=>{
 const entries=[row('Second'),row('Already done',{done:true})];
 const app=load(entries);
 app.tab('Inbox · 1');
 app.click('Mark done');
 assert.equal(app.undoVisible(),true);
 app.undo();
 assert.deepEqual(app.stored(),entries);
});
test('another saved change clears undo; the item remains recoverable in Done',async()=>{
 const choice=row('Call the mechanic',{plannedFor:today});
 const app=load([choice]);
 app.click('Mark done');
 assert.equal(app.undoVisible(),true);
 await app.importRows([row('New task')]);
 assert.equal(app.undoVisible(),false);
 assert.equal(app.stored()[0].done,true);
 app.restore();
 assert.deepEqual(app.stored(),[choice,row('New task')]);
});

test('Today offers a collapsed Inbox review showing the newest unpicked tasks without automatically prioritizing them',()=>{
 const data=[
  row('Already picked',{plannedFor:today,created:50}),
  row('Finished',{done:true,created:60}),
  ...[1,4,2,3].map(n=>row('Inbox '+n,{created:n}))
 ];
 const app=load(data), review=app.review();
 assert.equal(review.childNodes[0].textContent,'Review Inbox · 4');
 assert.equal(review.open,false);
 assert.deepEqual(review.childNodes.filter(n=>n.tag==='article').map(n=>n.childNodes[0].textContent),['Inbox 4','Inbox 3','Inbox 2']);
 assert.deepEqual(app.stored(),data);
 assert.ok(app.nodes('button').includes('Open full Inbox'));
});
test('choosing an Inbox item from Today keeps the original and the review open',()=>{
 const a=row('First',{created:2});
 const b=row('Second',{created:1});
 const app=load([a,b]);
 const review=app.review();review.open=true;review.ontoggle();
 review.childNodes[1].childNodes.find(n=>n.className==='actions').childNodes[0].onclick();
 assert.equal(app.heading(),'Today');
 assert.equal(app.nodes('h3')[0],'My priorities · 1/3');
 assert.equal(app.review().open,true);
 assert.equal(app.review().childNodes[0].textContent,'Review Inbox · 1');
 assert.deepEqual(app.stored(),[{...a,plannedFor:today},b]);
});
function openReviewSwap(app,id){
 const trigger=app.entryNode('review-swap-'+id);
 assert.ok(trigger);trigger.onclick();
 const form=app.entryNode('review-swap-form-'+id),picker=app.entryNode('review-swap-pick-'+id);
 const confirm=app.entryNode('review-swap-confirm-'+id),cancel=app.entryNode('review-swap-cancel-'+id);
 return {trigger,form,picker,confirm,cancel,submit(value){picker.value=value;picker.onchange();form.onsubmit({preventDefault(){}})}};
}
test('Inbox swap has no default or write; cancel restores focus and both plans',()=>{
 const data=[...active(3),row('Candidate')],app=load(data),swap=openReviewSwap(app,'Candidate');
 assert.equal(swap.picker.focused,true);
 assert.equal(swap.picker.value,'');
 assert.equal(swap.confirm.disabled,true);
 swap.submit('');assert.deepEqual(app.writes,[]);
 swap.cancel.onclick();
 assert.equal(swap.trigger.focused,true);
 assert.equal(app.entryNode('review-swap-form-Candidate'),undefined);
 assert.deepEqual(app.stored(),data);
});
test('Inbox swap preserves the slot, original entries and deadlines, and both items’ tomorrow plans in one write',()=>{
 const tomorrow='2026-12-10';
 const chosen=row('Third picked first',{bucket:'short',plannedFor:today,todayRank:0});
 const replaced=row('Swap me',{bucket:'short',due:today,plannedFor:tomorrow,todayRank:0,extraPlanFor:today,extraPlanRank:1});
 const remaining=row('Last',{plannedFor:today,todayRank:2});
 const candidate=row('Candidate',{due:tomorrow,plannedFor:tomorrow,todayRank:1});
 const app=load([replaced,remaining,candidate,chosen]);
 openReviewSwap(app,'Candidate').submit(replaced.id);
 assert.deepEqual(app.order(),[chosen.text,candidate.text,remaining.text]);
 assert.deepEqual(app.stored(),[{...replaced,extraPlanFor:''},remaining,{...candidate,extraPlanFor:today,extraPlanRank:1},chosen].map(e=>{const copy={...e};if(e.id===replaced.id)delete copy.extraPlanRank;return copy}));
 assert.deepEqual(app.writes,['quick-capture-v1']);
 assert.equal(app.focused('priority-Candidate'),true);
 assert.match(app.status(),/Both tasks are still saved/);
});
test('failed writes and nonexistent replacement choices never replace an Inbox priority',()=>{
 const data=[...active(3),row('Candidate')],app=load(data,{failPrimary:true});
 const swap=openReviewSwap(app,'Candidate');
 swap.submit('nonexistent');assert.deepEqual(app.stored(),data);
 swap.submit('priority0');assert.deepEqual(app.stored(),data);
 assert.match(app.status(),/unchanged/);
 assert.equal(app.order().length,3);assert.deepEqual(app.writes,[]);
});
test('an Inbox swap opened before midnight never modifies the previous day or the new Today',()=>{
 const now=[2026,11,9,23,59],data=[...active(3),row('Candidate')],app=load(data,{now});
 const swap=openReviewSwap(app,'Candidate');now.splice(0,5,2026,11,10,0,1);
 swap.submit('priority1');
 assert.deepEqual(app.writes,[]);
 assert.deepEqual(app.stored(),data);
 assert.equal(app.nodes('h3')[0],'My priorities · 0/3');
});

test('deadlines separate due today, overdue, and the upcoming week without moving priorities',()=>{
 const data=[row('Later',{due:'2026-12-17'}),row('Week boundary',{due:'2026-12-16'}),row('Missing',{due:yesterday,done:true}),row('Due now',{due:today}),row('Late',{due:yesterday}),row('Tomorrow',{due:'2026-12-10'})].map(item=>({...item,bucket:"short"}));
 const app=load(data);
 assert.deepEqual(app.nodes('h4'),['Due today','Overdue','Next 7 days','December 2026','Tomorrow’s deadlines & dates']);
 assert.deepEqual(app.nodes('p').filter(x=>data.some(y=>y.text===x)),['Due now','Late','Tomorrow','Week boundary','Later']);
 assert.ok(app.nodes('summary').includes('Later dates · 1'));
 assert.equal(app.nodes('h3')[0],'My priorities · 0/3');
 assert.deepEqual(app.stored(),data);
});
test('the deadline list identifies already-picked items without adding a second action',()=>{
 const data=[row('Picked',{due:today,plannedFor:today}), row('Unpicked',{bucket:'short',due:today})];
 const app=load(data);
 assert.equal(app.nodes('span').filter(x=>x==='On Today').length,1);
 assert.equal(app.nodes('button').filter(x=>x==='Add to Today').length,1);
 assert.deepEqual(app.stored(),data);
});

test('Search finds saved thoughts across all lists, including accents and completed entries, without writes',()=>{
 const data=[row('Café idea',{bucket:'long',nextStep:'Ask the manager',created:4}),row('Cafe follow-up',{done:true,created:3}),row('Book notes',{created:1})];
 const app=load(data);app.tab('Search');
 assert.ok(app.nodes('p').includes('Type a word to find a saved item, or choose a category or saved date.'));
 app.search(' CAFE ');
 assert.deepEqual(app.nodes('p'),['2 matches','Café idea','Cafe follow-up']);
 assert.ok(app.nodes('div').includes('Long-term'));
 assert.ok(app.nodes('div').includes('Done'));
 app.search('manager');assert.deepEqual(app.nodes('p'),['1 match','Café idea']);
 app.search('missing');assert.deepEqual(app.nodes('p'),['No matching items.']);
 assert.deepEqual(app.stored(),data);
 assert.deepEqual(app.writes,[]);
});
test('Open item takes you to the original list and search keeps the query during this session only',()=>{
 const data=[row('Call landlord',{bucket:'short',due:today}),row('Legacy idea')];
 const app=load(data);app.tab('Search');app.search('LANDLORD');app.click('Open item');
 assert.ok(app.nodes('p').includes('Call landlord'));
 assert.ok(app.nodes('div').some(text=>text?.startsWith('Due · ')));
 app.tab('Search');assert.deepEqual(app.nodes('p'),['1 match','Call landlord']);
 const reopened=load(app.stored());reopened.tab('Search');
 assert.ok(reopened.nodes('p').includes('Type a word to find a saved item, or choose a category or saved date.'));
});

test('saving and reaching a milestone does not change the goal, next step, or chosen priorities',()=>{
 const goal=row('Start a garden',{bucket:'long',nextStep:'Measure the bed',due:today});
 const app=load([...active(1),goal]);app.tab('Long-term · 1');
 app.setField('milestone-'+goal.id,'  First bed planted  ');app.click('Save milestone');
 assert.deepEqual(app.stored().at(-1),{...goal,milestone:'First bed planted',milestoneReached:false});
 app.click('Mark milestone reached');
 assert.deepEqual(app.stored().at(-1),{...goal,milestone:'First bed planted',milestoneReached:true,milestoneReachedOn:today});
 const reopened=load(app.stored());
 assert.ok(reopened.nodes('div').includes('Milestone reached: First bed planted'));
 assert.equal(reopened.nodes('h3')[0],'My priorities · 1/3');
 reopened.tab('Long-term · 1');reopened.click('Reopen milestone');
 assert.equal(reopened.stored().at(-1).milestoneReached,false);
});

test('replacing a milestone starts it fresh, and clearing it hides it from Today',()=>{
 const goal=row('Start a garden',{bucket:'long',milestone:'First bed planted',milestoneReached:true});
 const app=load([goal]);app.tab('Long-term · 1');
 app.setField('milestone-'+goal.id,'First harvest');app.click('Save milestone');
 assert.equal(app.stored()[0].milestoneReached,false);
 app.setField('milestone-'+goal.id,'');app.click('Save milestone');app.tab('Today');
 assert.ok(!app.nodes('div').some(x=>x?.startsWith('Milestone')));
});
test('backup import and Search retain the milestone on its original goal',async()=>{
 const goal=row('Start a garden',{bucket:'long',milestone:'First harvest',milestoneReached:true});
 const app=load([]);await app.importRows([goal]);assert.deepEqual(app.stored(),[goal]);
 app.tab('Search');app.search('harvest');
 assert.ok(app.nodes('p').includes(goal.text));
 assert.ok(app.nodes('div').includes('Milestone reached: First harvest'));
});

test('the header offers direct capture from Search without changing the list or saved entries',()=>{
 const app=load([row('Existing thought')]);app.tab('Search');app.search('Existing');
 app.jumpToCapture();
 assert.equal(app.captureFocused(),true);
 assert.equal(app.heading(),'Search');
 assert.ok(app.nodes('p').includes('Existing thought'));
 assert.equal(app.writes.length,0);
});

test('the header date shows on Today and not on list views',()=>{
 const app=load([row('Existing thought')]);
 assert.ok(app.dateVisible());
 app.tab('Inbox · 1');assert.equal(app.dateVisible(),false);
 app.tab('Today');assert.ok(app.dateVisible());
});

test('parking a picked item as an idea preserves its text and date but removes it from Today',()=>{
 const item=row('Make a garden map',{due:today,plannedFor:today});
 const app=load([item]);app.tab('Inbox · 1');app.moveTo('ideas');
 assert.deepEqual(app.stored(),[{...item,bucket:'ideas',plannedFor:''}]);
 app.tab('Today');assert.equal(app.nodes('h3')[0],'My priorities · 0/3');
 assert.ok(!app.nodes('p').includes(item.text));
 app.tab('Inbox · 0');app.click('Ideas · 1');assert.equal(app.heading(),'Ideas');
 assert.ok(!app.nodes('button').includes('Mark done'));
 assert.ok(!app.nodes('button').includes('Add to Today'));
 app.moveTo('inbox');app.tab('Today');
 assert.ok(app.nodes('p').includes(item.text));
 assert.equal(app.nodes('h3')[0],'My priorities · 0/3');
});

test('capture on Ideas saves a thought there without making an Inbox item',()=>{
 const app=load([]);app.tab('Inbox · 0');app.click('Ideas · 0');
 app.capture('Backyard reading nook');
 assert.equal(app.heading(),'Ideas');assert.equal(app.stored()[0].bucket,'ideas');
 app.tab('Inbox · 0');assert.ok(!app.nodes('p').includes('Backyard reading nook'));
});

test('Ideas survive backup import and Search opens the original idea',async()=>{
 const idea=row('Ceramic lamp designs',{bucket:'ideas',due:today,plannedFor:today});
 const app=load([]);await app.importRows([idea]);
 assert.deepEqual(app.stored(),[idea]);
 assert.equal(app.nodes('h3')[0],'My priorities · 0/3');
 app.tab('Search');app.search('ceramic');app.click('Open item');
 assert.equal(app.heading(),'Ideas');assert.ok(app.nodes('p').includes(idea.text));
});

test('a task captured earlier can be put first without changing picks, dates or lists',()=>{
 const data=[row('Laundry',{plannedFor:today}),row('Get passport appointment',{bucket:'short',due:today,plannedFor:today}),row('Essay',{plannedFor:today}),row('Next week',{due:'2026-12-16'})];
 const app=load(data);
 assert.deepEqual(app.order(),['Laundry','Get passport appointment','Essay']);
 app.clickInPriority('Get passport appointment','Put first');
 assert.deepEqual(app.order(),['Get passport appointment','Laundry','Essay']);
 assert.deepEqual(load(app.stored()).order(),app.order());
 assert.deepEqual(app.stored().map(({todayRank,...e})=>e),data);
 app.tab('Short-term · 1');assert.ok(app.nodes('p').includes('Get passport appointment'));
});

test('picking a task again does not carry old manual rank into a new day',()=>{
 const app=load([row('Today A',{plannedFor:today,todayRank:0}),row('Yesterday first',{plannedFor:yesterday,todayRank:0})]);
 app.tab('Inbox · 2');app.clickInPriority('Yesterday first','Add to Today');app.tab('Today');
 assert.deepEqual(app.order(),['Today A','Yesterday first']);
 assert.equal(app.stored()[1].todayRank,undefined);
});

test('undoing completion puts a reordered task back in the same spot',()=>{
 const app=load(active(3));app.clickInPriority('priority2','Put first');app.clickInPriority('priority2','Mark done');app.undo();
 assert.deepEqual(app.order(),['priority2','priority0','priority1']);
});

test('imported picks cannot put themselves ahead of an existing Today plan',async()=>{
 const local=row('My first pick',{plannedFor:today});
 const incoming=row('Imported pick',{plannedFor:today,todayRank:0});
 const app=load([local]);await app.importRows([incoming]);
 assert.deepEqual(app.order(),['My first pick','Imported pick']);
 assert.deepEqual(app.stored()[0],local);
});

test('add an important date from Today without filling a priority slot',()=>{
 const app=load(active(3)); app.saveDate('Dentist appointment',today);
 assert.equal(app.stored()[0].kind,'date');
 assert.equal(app.stored()[0].due,today);
 assert.equal(app.nodes('h3')[0],'My priorities · 3/3');
 assert.ok(app.nodes('h4').includes('Happening today'));
 assert.ok(app.nodes('p').includes('Dentist appointment'));
 app.clickInPriority('Dentist appointment','Edit date');
 assert.equal(app.heading(),'Today');
 assert.ok(app.nodes('button').includes('Save date'));
});

test('past dates stay searchable without ever looking overdue',()=>{
 const app=load([row('Birthday dinner',{kind:'date',bucket:'short',due:yesterday,plannedFor:today}),row('Renew permit',{due:yesterday})]);
 assert.equal(app.nodes('h3')[0],'My priorities · 0/3');
 assert.ok(app.nodes('h4').includes('Overdue'));
 assert.ok(app.nodes('p').includes('Renew permit'));
 assert.ok(!app.nodes('p').includes('Birthday dinner'));
 app.tab('Search');app.search('birthday');app.click('Open item');
 assert.ok(app.nodes('p').includes('Birthday dinner'));
});

test('important dates need an actual calendar date and a title',()=>{
 const app=load([]);
 app.saveDate('Invalid','2026-02-30');app.saveDate(' ',today);
 assert.deepEqual(app.stored(),[]);
});

test('choosing the same task tomorrow does not remove it from Today',()=>{
 const task=row('Call the dentist',{plannedFor:today,todayRank:0});
 const app=load([task]);app.pickTomorrow(task.id);
 assert.deepEqual(app.order(),[task.text]);
 assert.equal(app.stored()[0].plannedFor,today);
 assert.equal(app.stored()[0].extraPlanFor,'2026-12-10');
 const morning=load(app.stored(),{now:[2026,11,10,8]});
 assert.deepEqual(morning.order(),[task.text]);
 morning.clickInPriority(task.text,'Remove from Today');
 assert.deepEqual(morning.order(),[]);
 assert.equal(morning.stored()[0].plannedFor,today);
});

test('a backup cannot overfill tomorrow, and keeps both local choices and imported tasks',async()=>{
 const day='2026-12-10';
 const local=[row('Local one',{extraPlanFor:day}),row('Local two',{plannedFor:day})];
 const imported=[row('Imported one',{plannedFor:day}),row('Imported two',{plannedFor:today,extraPlanFor:day})];
 const app=load(local);await app.importRows(imported);
 const data=app.stored();
 assert.equal(data.length,4);
 assert.deepEqual(data.slice(0,2),local);
 assert.equal(data[3].plannedFor,today);
 assert.deepEqual(load(data,{now:[2026,11,10,8]}).order(),['Local one','Local two']);
});

test('the tomorrow cap refuses a fourth choice; removing one never alters Today',()=>{
 const day='2026-12-10';
 const app=load([row('A',{plannedFor:today,extraPlanFor:day}),row('B',{extraPlanFor:day}),row('C',{extraPlanFor:day}),row('D')]);
 assert.equal(app.entryNode('tomorrow-pick'),undefined);
 assert.ok(app.entryNode('tomorrow-swap-start'));
 assert.equal(app.entryNode('tomorrow-swap-form'),undefined);
 assert.ok(!app.stored().at(-1).extraPlanFor);
 app.click('Remove A from tomorrow');
 assert.deepEqual(app.order(),['A']);
 app.pickTomorrow('D');
 assert.deepEqual(load(app.stored(),{now:[2026,11,10,8]}).order(),['B','C','D']);
});

test('tomorrow is the next local calendar day across the spring clock change',()=>{
 const app=load([row('Cross DST')],{now:[2026,2,7,23,30]});app.pickTomorrow('Cross DST');
 assert.equal(app.stored()[0].extraPlanFor||app.stored()[0].plannedFor,'2026-03-08');
});

test('restoring a completed task cannot take a fourth slot in tomorrow’s plan',()=>{
 const day='2026-12-10';
 const app=load([row('Finished here',{done:true,plannedFor:today,extraPlanFor:day}),...['A','B','C'].map(id=>row(id,{extraPlanFor:day}))]);
 app.restore();
 assert.deepEqual(app.order(),['Finished here']);
 assert.deepEqual(load(app.stored(),{now:[2026,11,10,8]}).order(),['A','B','C']);
});

test('filing a thought from Today keeps the review open and preserves a scheduled task',()=>{
 const task=row('Get poster printed',{due:today,extraPlanFor:'2026-12-10',created:20});
 const other=row('Old note',{created:10});
 const app=load([task,other]);app.reviewMove(task.id,'short');
 assert.equal(app.heading(),'Today');
 assert.ok(app.review().open);
 assert.equal(app.review().childNodes[0].textContent,'Review Inbox · 1');
 assert.deepEqual(app.stored(),[{...task,bucket:'short'},other]);
 assert.equal(app.nodes('h3')[0],'My priorities · 0/3');
});

test('parking an inbox thought leaves a receipt and does not delete it',()=>{
 const thought=row('Try a standing desk',{due:today,extraPlanFor:'2026-12-10'});
 const app=load([thought]);app.reviewMove(thought.id,'ideas');
 assert.equal(app.heading(),'Today');
 assert.equal(app.stored()[0].text,thought.text);
 assert.equal(app.stored()[0].due,today);
 assert.equal(app.stored()[0].bucket,'ideas');
 assert.ok(!app.stored()[0].extraPlanFor);
 assert.ok(app.nodes('p').some(line=>line?.includes('Saved in Ideas')));
 app.tab('Inbox · 0');app.click('Ideas · 1');assert.ok(app.nodes('p').includes(thought.text));
});

test('completed tasks remain visible on their day across reload without taking a priority slot',()=>{
 const app=load([row('Finish draft',{plannedFor:today})]);app.click('Mark done');
 const view=load(app.stored());
 assert.ok(view.nodes('summary').includes('Completed today · 1'));
 const completionReview=view.entryNode('completed-today');completionReview.open=true;completionReview.ontoggle();
 assert.deepEqual(view.nodes('li'),['Finish draft']);
 assert.ok(view.nodes('p').includes('No priorities left on Today.'));
 assert.equal(view.nodes('h3')[0],'My priorities · 0/3');
 const next=load(app.stored(),{now:[2026,11,10,8]});
 assert.ok(!next.nodes('summary').some(x=>x.startsWith('Completed today')));
 next.tab('Done · 1');assert.ok(next.nodes('p').includes('Finish draft'));
});

test('undo removes today’s completion and keeps the saved original item',()=>{
 const original=row('Send draft',{plannedFor:today,due:today});
 const app=load([original]);app.click('Mark done');
 assert.equal(app.stored()[0].completedOn,today);app.undo();
 assert.deepEqual(app.stored(),[original]);
 assert.ok(!app.nodes('summary').some(x=>x.startsWith('Completed today')));
});

test('existing Done items and archived dates are not reported as completed tasks today',()=>{
 const app=load([row('Old entry',{done:true,plannedFor:today}),row('Birthday',{kind:'date',bucket:'short',due:today})]);
 app.tab('Short-term · 1');app.click('Archive date');app.tab('Today');
 assert.ok(!app.nodes('summary').some(x=>x.startsWith('Completed today')));
 app.tab('Done · 2');assert.ok(app.nodes('p').includes('Old entry'));
});

test('a stale capture cannot erase a newer tab’s save and the draft survives refresh and retry',()=>{
 const base=[row('Existing')], sharedStore=new Map([['quick-capture-v1',JSON.stringify(base)]]);
 const first=load(base,{sharedStore}), second=load(base,{sharedStore});
 first.capture('From the first tab');
 second.capture('From the second tab');
 assert.deepEqual(second.stored().map(e=>e.text),['From the first tab','Existing']);
 assert.equal(second.draft(),'From the second tab');
 assert.equal(second.refreshVisible(),true);
 second.refresh();
 assert.equal(second.refreshVisible(),false);
 assert.equal(second.draft(),'From the second tab');
 second.capture(second.draft());
 assert.deepEqual(second.stored().map(e=>e.text),['From the second tab','From the first tab','Existing']);
 assert.equal(second.draft(),'');
});

test('a stale list action cannot undo recent completion data in another tab',()=>{
 const base=[row('Existing',{plannedFor:today})], sharedStore=new Map([['quick-capture-v1',JSON.stringify(base)]]);
 const first=load(base,{sharedStore}), second=load(base,{sharedStore});
 first.click('Mark done');
 second.click('Remove from Today');
 assert.equal(second.stored()[0].done,true);
 assert.equal(second.stored()[0].completedOn,today);
 assert.equal(second.refreshVisible(),true);
 second.refresh();
 assert.ok(!second.nodes('button').includes('Remove from Today'));
});

test('refresh of a corrupted update keeps the capture draft and original recovery bytes',()=>{
 const base=[row('Existing')], sharedStore=new Map([['quick-capture-v1',JSON.stringify(base)]]);
 const second=load(base,{sharedStore});
 sharedStore.set('quick-capture-v1','Unreadable data!');
 second.capture('Preserved draft');
 assert.equal(second.raw(),'Unreadable data!');
 assert.equal(second.draft(),'Preserved draft');
 second.refresh();
 second.capture(second.draft());
 assert.equal(second.recovery(),'Unreadable data!');
 assert.equal(second.stored()[0].text,'Preserved draft');
});

test('an unfinished multiline capture returns on reopen, then saves once with no draft left',()=>{
 const base=[row('Original')], sharedStore=new Map([['quick-capture-v1',JSON.stringify(base)]]);
 const text='Call the mechanic\nAsk for a quote';
 const app=load(base,{sharedStore});app.typeDraft(text);
 assert.deepEqual(app.stored(),base);
 const reopened=load(base,{sharedStore});
 assert.equal(reopened.draft(),text);
 assert.match(reopened.draftNotice(),/restored/i);
 reopened.capture(reopened.draft());
 assert.deepEqual(reopened.stored().map(e=>e.text),[text,'Original']);
 assert.ok(!load([],{sharedStore}).draft());
});

test('discarding an unfinished draft does not remove or modify existing entries',()=>{
 const base=[row('Existing')], sharedStore=new Map([['quick-capture-v1',JSON.stringify(base)]]);
 const app=load(base,{sharedStore});app.typeDraft('Discard me');app.discard();
 assert.ok(!app.draft());
 assert.ok(!load(base,{sharedStore}).draft());
 assert.deepEqual(app.stored(),base);
});

test('an older tab cannot wipe a newer draft when it saves its own text',()=>{
 const base=[row('Existing')], sharedStore=new Map([['quick-capture-v1',JSON.stringify(base)]]);
 const first=load(base,{sharedStore}), second=load(base,{sharedStore});
 first.typeDraft('Preserve my draft');
 second.typeDraft('Other capture');
 assert.match(second.draftNotice(),/another tab/i);
 second.capture(second.draft());
 assert.equal(load(base,{sharedStore}).draft(),'Preserve my draft');
 assert.equal(second.stored()[0].text,'Other capture');
});

test('a failed capture write leaves its draft recoverable and does not create duplicates on retry',()=>{
 const base=[row('Existing')], sharedStore=new Map([['quick-capture-v1',JSON.stringify(base)]]);
 const app=load(base,{sharedStore,failPrimary:true});
 app.typeDraft('Try again later');
 app.capture(app.draft());
 assert.equal(app.draft(),'Try again later');
 assert.deepEqual(app.stored(),base);
 const reopened=load(base,{sharedStore});
 reopened.capture(reopened.draft());
 assert.equal(reopened.stored().filter(e=>e.text==='Try again later').length,1);
});

test('capture opens above the current list and saving returns to it rather than switching to Inbox',()=>{
 const app=load([row('My goal',{bucket:'long'})]);
 app.tab('Long-term · 1');assert.equal(app.captureOpen(),false);
 app.jumpToCapture();assert.equal(app.captureOpen(),true);assert.equal(app.captureFocused(),true);
 app.capture('A quick new task');
 assert.equal(app.heading(),'Long-term');
 assert.equal(app.captureOpen(),false);assert.equal(app.toggleFocused(),true);
 assert.equal(app.stored()[0].bucket,'inbox');
});

test('closing capture keeps the draft and opens the same text next time',()=>{
 const app=load([]);
 app.jumpToCapture();app.typeDraft('Finish this later');app.escapeCapture();
 assert.equal(app.captureOpen(),false);assert.equal(app.captureButton(),'Resume draft');
 app.jumpToCapture();assert.equal(app.captureOpen(),true);
 assert.equal(app.draft(),'Finish this later');
});

test('reopening with a draft keeps the Today view unobstructed until Resume draft is tapped',()=>{
 const sharedStore=new Map([['quick-capture-v1','[]']]);
 const first=load([],{sharedStore});first.jumpToCapture();first.typeDraft('Still here');
 const reopened=load([],{sharedStore});
 assert.equal(reopened.heading(),'Today');assert.equal(reopened.captureOpen(),false);
 assert.equal(reopened.captureButton(),'Resume draft');
 reopened.jumpToCapture();assert.equal(reopened.draft(),'Still here');
});

test('a rejected capture leaves the box open for retry',()=>{
 const app=load([],{failPrimary:true});
 app.jumpToCapture();app.capture('Keep my text');
 assert.equal(app.captureOpen(),true);
 assert.equal(app.draft(),'Keep my text');
 assert.match(app.status(),/couldn’t save/i);
});

test('Short-term can show deadlines in date order, undated tasks, or events without changing any entries',()=>{
 const base=[row('Later',{bucket:'short',due:'2026-12-29'}),row('Appointment',{bucket:'short',kind:'date',due:today}),row('No date',{bucket:'short'}),row('Overdue',{bucket:'short',due:yesterday}),row('Inbox dated',{due:today}),row('Archived',{bucket:'short',kind:'date',due:today,done:true})];
 const app=load(base);app.tab('Short-term · 4');
 assert.deepEqual(app.cardTitles(),['Later','Appointment','No date','Overdue']);
 app.shortFilter('deadline');assert.deepEqual(app.cardTitles(),['Overdue','Later']);
 app.shortFilter('undated');assert.deepEqual(app.cardTitles(),['No date']);
 app.shortFilter('event');assert.deepEqual(app.cardTitles(),['Appointment']);
 app.shortFilter('all');assert.deepEqual(app.cardTitles(),['Later','Appointment','No date','Overdue']);
 assert.deepEqual(app.stored(),base);assert.deepEqual(app.writes,[]);
});

test('filter stays available after an empty result and Search can open an excluded item',()=>{
 const base=[row('Appointment',{bucket:'short',kind:'date',due:today})];
 const app=load(base);app.tab('Short-term · 1');app.shortFilter('deadline');
 assert.deepEqual(app.cardTitles(),[]);assert.equal(app.shortFilterValue(),'deadline');
 assert.ok(app.nodes('p').includes('No short-term tasks with a deadline.'));
 app.tab('Search');app.search('appointment');app.click('Open item');
 assert.deepEqual(app.cardTitles(),['Appointment']);
 assert.equal(app.shortFilterValue(),'all');
 assert.deepEqual(app.writes,[]);
});

function todayDateEditor(app,id){
 const button=app.entryNode('today-date-edit-'+id);assert.ok(button);button.onclick();
 const form=app.entryNode('today-date-form-'+id),input=app.entryNode('today-date-value-'+id),cancel=app.entryNode('today-date-cancel-'+id);
 return {button,input,cancel,submit(value){input.value=value;form.onsubmit({preventDefault(){}})}};
}
test('Today reschedules an event in place without changing its text, either plan or the Short-term filter',()=>{
 const appointment=row('Appointment',{bucket:'short',kind:'date',due:today});
 const task=row('Errand',{bucket:'short',plannedFor:today,extraPlanFor:'2026-12-10'});
 const app=load([appointment,task]);app.tab('Short-term · 2');app.shortFilter('undated');app.tab('Today');
 const edit=todayDateEditor(app,appointment.id);
 assert.equal(edit.input.value,today);assert.equal(edit.input.focused,true);
 edit.submit('2026-12-10');
 assert.equal(app.heading(),'Today');
 assert.ok(app.nodes('h4').includes('Next 7 days'));
 assert.deepEqual(app.stored(),[{...appointment,due:'2026-12-10'},task]);
 assert.equal(app.entryNode('today-date-edit-Appointment').focused,true);
 assert.deepEqual(app.writes,['quick-capture-v1']);
 app.tab('Short-term · 2');assert.equal(app.shortFilterValue(),'undated');
});
test('a yearly date edits the displayed occurrence and preserves the repeat flag',()=>{
 const birthday=row('Birthday',{bucket:'short',kind:'date',due:'2020-12-09',repeatYearly:true});
 const app=load([birthday]);
 const first=todayDateEditor(app,birthday.id);assert.equal(first.input.value,today);first.submit(today);
 assert.equal(first.button.focused,true);assert.deepEqual(app.writes,[]);
 const next=todayDateEditor(app,birthday.id);next.submit('2026-12-30');
 assert.deepEqual(app.stored(),[{...birthday,due:'2026-12-30'}]);
 assert.equal(app.laterDates().open,true);
 assert.ok(app.nodes('h4').includes('December 2026'));
 assert.equal(app.entryNode('today-date-edit-Birthday').focused,true);
});
test('invalid, cancelled, or unsuccessful Today date edits do not mutate the saved event',()=>{
 const item=row('Appointment',{bucket:'short',kind:'date',due:today});
 const app=load([item],{failPrimary:true});
 const edit=todayDateEditor(app,item.id);edit.submit('2026-02-30');assert.deepEqual(app.writes,[]);
 edit.submit('2026-12-10');assert.match(app.status(),/unchanged/);
 assert.deepEqual(app.stored(),[item]);
 edit.cancel.onclick();assert.equal(edit.button.focused,true);assert.equal(app.entryNode('today-date-form-Appointment'),undefined);
});
test('a one-time date moved into the past leaves Today without becoming overdue',()=>{
 const item=row('Appointment',{bucket:'short',kind:'date',due:today});
 const app=load([item]);todayDateEditor(app,item.id).submit(yesterday);
 assert.equal(app.heading(),'Today');
 assert.ok(!app.cardTitles().includes(item.text));
 assert.ok(!app.nodes('h4').includes('Overdue'));
 assert.equal(app.focused('today-deadlines-heading'),true);
 assert.deepEqual(app.stored(),[{...item,due:yesterday}]);
});

test('oldest-first review unburies captures while leaving manual priorities and entries unchanged',()=>{
 const early=row('Oldest already picked',{created:0,plannedFor:today}), done=row('Old and done',{created:0,done:true});
 const base=[early,done,...[1,5,3,4,2].map(n=>row('Capture '+n,{created:n}))];
 const app=load(base);
 assert.deepEqual(app.reviewTitles(),['Capture 5','Capture 4','Capture 3']);
 app.reviewOrder('oldest');
 assert.ok(app.review().open);
 assert.deepEqual(app.reviewTitles(),['Capture 1','Capture 2','Capture 3']);
 assert.deepEqual(app.writes,[]);
 assert.deepEqual(app.stored(),base);
 app.reviewOrder('newest');assert.deepEqual(app.reviewTitles(),['Capture 5','Capture 4','Capture 3']);
});

test('oldest-first survives filing a capture and still treats tomorrow picks separately',()=>{
 const base=[row('A',{created:1,extraPlanFor:'2026-12-10'}),...['B','C','D'].map((id,i)=>row(id,{created:i+2}))];
 const app=load(base);app.reviewOrder('oldest');
 assert.deepEqual(app.reviewTitles(),['A','B','C']);assert.ok(app.nodes('div').includes('On tomorrow'));
 app.reviewMove('A','short');
 assert.deepEqual(app.reviewTitles(),['B','C','D']);
 assert.equal(app.reviewOrderValue(),'oldest');
 assert.equal(app.stored()[0].extraPlanFor,'2026-12-10');
});

test('an active goal shows only its completed linked steps, newest completion first',()=>{
 const goal=row('Garden goal',{bucket:'long',nextStep:'Water seedlings'});
 const base=[goal,row('Take measurements',{done:true,bucket:'short',goalId:goal.id,created:5}),row('Unrelated done',{done:true}),row('Water seedlings',{bucket:'short',goalId:goal.id}),row('Get seeds',{done:true,bucket:'short',goalId:goal.id,completedOn:yesterday}),row('Make a raised bed',{done:true,bucket:'short',goalId:goal.id,completedOn:today})];
 const app=load(base);assert.ok(!app.nodes('summary').some(t=>t.startsWith('Completed steps')));
 app.tab('Long-term · 1');
 assert.ok(app.nodes('summary').includes('Completed steps · 3'));
 assert.deepEqual(app.completedGoalItems('li'),['Make a raised bed','Get seeds','Take measurements']);
 assert.equal(app.completedGoalItems('small').length,2);
 assert.deepEqual(app.stored(),base);assert.deepEqual(app.writes,[]);
});

test('undoing a completed goal step removes it from history without changing the goal',()=>{
 const goal=row('Finish a book',{bucket:'long',nextStep:'Read a chapter'});
 const app=load([goal]);app.click('Add next step to Today');app.click('Mark done');
 app.tab('Long-term · 1');
 assert.ok(app.nodes('summary').includes('Completed steps · 1'));
 assert.ok(app.nodes('li').includes('Read a chapter'));
 app.undo();
 assert.ok(!app.nodes('summary').some(t=>t.startsWith('Completed steps')));
 assert.deepEqual(app.stored().find(e=>e.id===goal.id),goal);
 assert.equal(app.stored().find(e=>e.goalId===goal.id).done,false);
});

test('linking an existing short-term task is reversible and keeps its text, date and plan',()=>{
 const goal=row('Garden',{bucket:'long',nextStep:'Measure'});
 const task=row('Buy lumber',{bucket:'short',due:today,plannedFor:today});
 const app=load([goal,task]);app.tab('Short-term · 1');
 assert.deepEqual(app.goalOptions(task.id),['',goal.id]);
 app.linkTask(task.id,goal.id);
 assert.deepEqual(app.stored(),[goal,{...task,goalId:goal.id}]);
 const reopened=load(app.stored());reopened.tab('Short-term · 1');
 assert.ok(reopened.nodes('summary').includes('Related goal: Garden'));
 reopened.linkTask(task.id,'');
 assert.deepEqual(reopened.stored(),[goal,task]);
});

test('completing an associated task counts toward its goal without replacing the goal’s next action',()=>{
 const goal=row('Garden',{bucket:'long',nextStep:'Measure'});
 const task=row('Buy lumber',{bucket:'short'});
 const app=load([goal,task]);app.tab('Short-term · 1');app.linkTask(task.id,goal.id);
 app.click('Mark done');app.tab('Long-term · 1');
 assert.ok(app.nodes('li').includes(task.text));
 assert.deepEqual(app.stored().find(e=>e.id===goal.id),goal);
 app.tab('Today');
 assert.ok(app.nodes('button').includes('Add next step to Today'));
});

test('goal picker excludes dates and generated steps, and offers only active goals for new links',()=>{
 const activeGoal=row('Active',{bucket:'long'});
 const archived=row('Archived',{bucket:'long',done:true});
 const event=row('Event',{bucket:'short',kind:'date',due:today});
 const task=row('Task',{bucket:'short'});
 const step=row('Step',{bucket:'short',goalId:activeGoal.id,goalStep:'Step'});
 const app=load([activeGoal,archived,event,task,step]);app.tab('Short-term · 3');
 assert.deepEqual(app.goalOptions(task.id),['',activeGoal.id]);
 assert.equal(app.goalOptions(step.id),undefined);
 assert.equal(app.goalOptions(event.id),undefined);
 assert.ok(app.nodes('p').includes('Goal step: Active'));
 app.linkTask(task.id,archived.id);
 assert.deepEqual(app.writes,[]);
});

test('a goal surfaces its unfinished linked tasks separately from completed steps',()=>{
 const goal=row('Garden goal',{bucket:'long',nextStep:'Sketch a plan'});
 const base=[goal,row('Undated linked task',{bucket:'short',goalId:goal.id}),row('Due linked task',{bucket:'inbox',goalId:goal.id,due:today}),row('Other task',{bucket:'short'}),row('Parked idea',{bucket:'ideas',goalId:goal.id}),row('Done linked task',{bucket:'short',done:true,goalId:goal.id})];
 const app=load(base);assert.ok(!app.nodes('summary').some(t=>t.startsWith('Open linked tasks')));
 app.tab('Long-term · 1');
 assert.ok(app.nodes('summary').includes('Open linked tasks · 2'));
 assert.ok(app.nodes('summary').includes('Completed steps · 1'));
 const linked=app.entryNode('related-tasks-summary-'+goal.id).parentNode;linked.open=true;linked.ontoggle();
 assert.deepEqual(app.nodes('button').filter(t=>t.includes('linked task')),['Due linked task','Undated linked task']);
 assert.ok(!app.nodes('button').includes('Parked idea'));
 assert.deepEqual(app.stored(),base);assert.deepEqual(app.writes,[]);
});

test('opening unfinished linked work goes to the original task even with a different Short-term filter',()=>{
 const goal=row('Garden goal',{bucket:'long'});
 const task=row('Due linked task',{bucket:'short',goalId:goal.id,due:today});
 const app=load([goal,task]);app.tab('Short-term · 1');app.shortFilter('undated');
 assert.deepEqual(app.cardTitles(),[]);
 app.tab('Long-term · 1');
 const linked=app.entryNode('related-tasks-summary-'+goal.id).parentNode;linked.open=true;linked.ontoggle();
 app.click(task.text);
 assert.equal(app.heading(),'Short-term');assert.deepEqual(app.cardTitles(),[task.text]);
 assert.equal(app.shortFilterValue(),'all');
 assert.deepEqual(app.writes,[]);
});

test('backup selection previews new and skipped items without writing; Cancel keeps entries untouched',async()=>{
 const local=row('Already here'), fresh=row('From backup');
 const app=load([local]);
 await app.previewRows([fresh,fresh,{...local,text:'Do not overwrite'}]);
 assert.deepEqual(app.writes,[]);
 assert.match(app.previewText(),/1 new item\b.*2 skipped/i);
 assert.equal(app.importLabel(),'Import 1 item');
 app.cancelImport();
 assert.equal(app.previewOpen(),false);
 assert.deepEqual(app.stored(),[local]);
 await app.previewRows([fresh]);
 app.confirmImport();
 assert.deepEqual(app.stored(),[local,fresh]);
 assert.deepEqual(app.writes,['quick-capture-v1']);
 assert.equal(app.previewOpen(),false);
});
test('a change in priority capacity requires a fresh confirmation of the new import plan',async()=>{
 const local=[...active(2),row('Pick me now')];
 const fresh=row('From backup',{plannedFor:today});
 const app=load(local);
 await app.previewRows([fresh]);
 assert.doesNotMatch(app.previewText(),/didn’t fit|won’t fit/i);
 app.tab('Inbox · 3');
 app.clickInPriority('Pick me now','Add to Today');
 assert.equal(app.writes.length,1);
 app.confirmImport();
 assert.equal(app.writes.length,1);
 assert.match(app.previewNotice(),/review/i);
 assert.match(app.previewText(),/won’t fit/i);
 app.confirmImport();
 assert.equal(app.writes.length,2);
 assert.equal(app.stored().at(-1).plannedFor,'');
});
test('empty or invalid backups cannot be confirmed and imported entries are never only in memory',async()=>{
 const existing=row('Already here');
 const app=load([existing],{failPrimary:true});
 await app.previewRows([existing]);
 assert.equal(app.previewOpen(),false);
 assert.match(app.importResult(),/no new items/i);
 await app.previewRows([{text:'Not an entry'}]);
 assert.equal(app.previewOpen(),false);
 assert.match(app.importResult(),/couldn’t read/i);
 await app.previewRows([row('Fresh')]);
 app.confirmImport();
 assert.match(app.previewNotice(),/not saved/i);
 assert.deepEqual(app.stored(),[existing]);
 assert.deepEqual(app.writes,[]);
 assert.equal(app.previewOpen(),true);
});
test('a backup preview cannot overwrite entries from another tab',async()=>{
 const local=row('Already here'), fresh=row('From backup');
 const shared=new Map([['quick-capture-v1',JSON.stringify([local])]]);
 const app=load([local],{sharedStore:shared}), other=load([local],{sharedStore:shared});
 await app.previewRows([fresh]);
 other.capture('Captured elsewhere');
 app.confirmImport();
 assert.deepEqual(app.writes,[]);
 assert.equal(app.refreshVisible(),true);
 assert.match(app.previewNotice(),/load latest entries/i);
 app.refresh();app.confirmImport();
 assert.deepEqual(app.stored().map(e=>e.text),['Captured elsewhere',local.text,fresh.text]);
});

test('Later dates stays collapsed, previews the next date, and groups only active dated entries by month and year',()=>{
 const rows=[
  row('Far out',{due:'2027-12-25',bucket:'short'}),
  row('January appointment',{due:'2027-01-04',bucket:'short',kind:'date'}),
  row('Upcoming week',{due:'2026-12-16',bucket:'short'}),
  row('First later',{due:'2026-12-17',bucket:'short'}),
  row('Another December task',{due:'2026-12-30',bucket:'long'}),
  row('Finished',{due:'2027-01-01',bucket:'short',done:true}),
  row('Idea',{due:'2027-02-01',bucket:'ideas'})
 ];
 const app=load(rows), later=app.laterDates();
 assert.equal(later.open,false);
 assert.equal(later.childNodes[0].textContent,'Later dates · 4');
 assert.match(later.childNodes[0].childNodes[0].textContent,/Next: .*Dec 17/);
 const groups=later.childNodes.filter(node=>node.className==='deadline-group');
 assert.deepEqual(groups.map(group=>group.childNodes[0].textContent),['December 2026','January 2027','December 2027']);
 assert.deepEqual(groups[0].childNodes.slice(1).map(card=>card.childNodes[0].textContent),['First later','Another December task']);
 assert.deepEqual(app.writes,[]);
 assert.equal(load([rows[2]]).laterDates(),undefined);
});

test('manually picking a task from Later leaves its date intact and doesn’t collapse the view',()=>{
 const entries=[row('A future task',{due:'2026-12-27',bucket:'short'})];
 const app=load(entries), panel=app.laterDates();
 panel.open=true;panel.ontoggle();
 app.clickInPriority('A future task','Add to Today');
 assert.equal(app.laterDates().open,true);
 assert.deepEqual(app.stored(),[{...entries[0],plannedFor:today}]);
 assert.equal(app.nodes('span').filter(x=>x==='On Today').length,1);
 assert.equal(app.writes.length,1);
});

test('Search narrows mixed matches by active entry type or completed status, without modifying anything',()=>{
 const data=[
  row('Garden task',{created:6,bucket:'short'}),
  row('Garden appointment',{created:5,bucket:'short',kind:'date',due:today}),
  row('Garden idea',{created:4,bucket:'ideas'}),
  row('Garden goal',{created:3,bucket:'long',nextStep:'Measure the fence'}),
  row('Garden task done',{created:2,done:true,bucket:'short'}),
  row('Garden archived date',{created:1,done:true,bucket:'short',kind:'date',due:today}),
  row('Unrelated',{created:7,bucket:'ideas'})
 ];
 const app=load(data);app.tab('Search');
 assert.equal(app.searchFilterValue(),'all');
 app.search('garden');
 assert.deepEqual(app.cardTitles(),data.slice(0,6).map(e=>e.text));
 for(const [filter,expected] of Object.entries({task:[0],date:[1],idea:[2],goal:[3],done:[4,5]})){
  app.filterSearch(filter);
  assert.deepEqual(app.cardTitles(),expected.map(i=>data[i].text));
 }
 app.filterSearch('goal');app.search('measure fence');
 assert.deepEqual(app.cardTitles(),[data[3].text]);
 app.filterSearch('task');
 assert.deepEqual(app.cardTitles(),[]);
 assert.ok(app.nodes('p').includes('No matches in Active tasks. Try All items.'));
 assert.deepEqual(app.stored(),data);
 assert.deepEqual(app.writes,[]);
});

test('a filter can browse without typing and Search keeps both choices while opening an original',()=>{
 const visible=row('Keep this idea',{bucket:'ideas',created:1});
 const data=[visible,row('Another idea',{bucket:'ideas',created:2}),row('Keep this task')];
 const app=load(data);app.tab('Search');app.filterSearch('idea');
 assert.deepEqual(app.cardTitles(),['Another idea','Keep this idea']);
 assert.ok(app.nodes('p').includes('2 items'));
 app.search('keep');app.click('Open item');
 assert.equal(app.heading(),'Ideas');
 app.tab('Search');
 assert.equal(app.searchFilterValue(),'idea');
 assert.equal(app.searchQueryValue(),'keep');
 assert.deepEqual(app.cardTitles(),[visible.text]);
 app.filterSearch('all');assert.deepEqual(app.cardTitles(),[visible.text,'Keep this task']);
 assert.deepEqual(app.writes,[]);
 const fresh=load(data);fresh.tab('Search');
 assert.equal(fresh.searchFilterValue(),'all');
 assert.equal(fresh.searchQueryValue(),'');
});

test('a yearly event created with a past anchor shows its next occurrence without using a priority',()=>{
 const app=load([]);
 app.saveDate('Birthday','1996-12-11',true);
 const saved=app.stored();
 assert.equal(saved[0].due,'1996-12-11');
 assert.equal(saved[0].repeatYearly,true);
 assert.ok(app.nodes('div').some(x=>x?.includes('Dec 11')&&x?.includes('Repeats yearly')));
 assert.ok(app.nodes('h4').includes('Next 7 days'));
 assert.equal(app.nodes('h3')[0],'My priorities · 0/3');
 assert.equal(app.nodes('button').filter(x=>x==='Add to Today').length,0);
 const morning=load(saved,{now:[2026,11,11,7]});
 assert.ok(morning.nodes('h4').includes('Happening today'));
 const after=load(saved,{now:[2026,11,12,7]});
 assert.match(after.laterDates().childNodes[0].childNodes[0].textContent,/Dec 11, 2027/);
 assert.deepEqual(after.writes,[]);
});

test('annual dates do not move before a future start, and February 29 is skipped in common years',()=>{
 const data=[row('Future start',{bucket:'short',kind:'date',due:'2030-12-09',repeatYearly:true}),row('Leap day',{bucket:'short',kind:'date',due:'2024-02-29',repeatYearly:true}),row('Single date',{bucket:'short',kind:'date',due:'2024-12-09'})];
 const app=load(data);
 const later=app.laterDates();
 assert.deepEqual(later.childNodes.filter(node=>node.className==='deadline-group').map(x=>x.childNodes[0].textContent),['February 2028','December 2030']);
 assert.equal(app.nodes('h4').includes('Happening today'),false);
 assert.equal(app.nodes('h4').includes('Overdue'),false);
 assert.equal(app.cardTitles().includes('Single date'),false);
 assert.deepEqual(app.stored(),data);
});

test('yearly dates sort by upcoming occurrence and switching repetition off keeps the next date',()=>{
 const recurring=row('Yearly',{bucket:'short',kind:'date',due:'2022-12-20',repeatYearly:true});
 const single=row('Earlier',{bucket:'short',kind:'date',due:today});
 const app=load([recurring,single]);app.tab('Short-term · 2');app.shortFilter('event');
 assert.deepEqual(app.cardTitles(),['Earlier','Yearly']);
 app.toggleYearly('Yearly',false);
 assert.deepEqual(app.stored(),[{...recurring,due:'2026-12-20',repeatYearly:undefined},single].map(e=>JSON.parse(JSON.stringify(e))));
 app.toggleYearly('Yearly',true);
 assert.equal(app.stored()[0].repeatYearly,true);
 app.tab('Search');app.search('yearly');
 assert.ok(app.nodes('div').some(x=>x?.includes('Dec 20')&&x?.includes('Repeats yearly')));
 app.click('Open item');app.clickInPriority('Yearly','Archive date');app.tab('Today');
 assert.equal(app.laterDates(),undefined);
 assert.equal(app.stored()[0].repeatYearly,true);
});

test('backup retains a yearly date rule, not the rendered occurrence',async()=>{
 const repeat=row('Birthday',{bucket:'short',kind:'date',due:'1999-12-20',repeatYearly:true});
 const app=load([]);
 await app.importRows([repeat]);
 assert.deepEqual(app.stored(),[repeat]);
 assert.match(app.laterDates().childNodes[0].childNodes[0].textContent,/Dec 20/);
});

test('Today offers a collapsed picker just for saved short-term tasks without dates',()=>{
 const rows=[
  row('Pack bag',{bucket:'short'}),
  row('Batteries',{bucket:'short',extraPlanFor:'2026-12-10'}),
  row('Already picked',{bucket:'short',plannedFor:today}),
  row('Inbox capture'),
  row('Dated task',{bucket:'short',due:today}),
  row('Appointment',{bucket:'short',kind:'date',due:today}),
  row('Old task',{bucket:'short',done:true}),
  row('Idea',{bucket:'ideas'}),
  row('Goal',{bucket:'long'})
 ];
 const app=load(rows);
 assert.equal(app.undatedPanel().open,false);
 assert.deepEqual(app.undatedOptions(),['','Batteries','Pack bag']);
 app.chooseUndated('Batteries');
 assert.deepEqual(app.stored(),rows);
 assert.deepEqual(app.writes,[]);
 app.submitUndated();
 assert.deepEqual(app.stored().find(e=>e.id==='Batteries'),{...rows[1],plannedFor:today});
 assert.equal(app.undatedPanel().open,true);
 assert.deepEqual(app.undatedOptions(),['','Pack bag']);
 assert.deepEqual(app.order().sort(),['Already picked','Batteries']);
});

test('the undated picker only appears if there is a candidate and a free Today slot',()=>{
 const last=row('Last pick',{bucket:'short'});
 assert.equal(load([row('Inbox capture')]).undatedPanel(),undefined);
 assert.equal(load([...active(3),last]).undatedPanel(),undefined);
 const app=load([...active(2),last]);
 app.chooseUndated('Last pick');app.submitUndated();
 assert.equal(app.undatedPanel(),undefined);
 assert.equal(app.nodes('h3')[0],'My priorities · 3/3');
});

test('Done groups actual completion dates newest first, separately from old undated entries and archived dates',()=>{
 const data=[
  row('Newest capture but finished earlier',{bucket:'short',done:true,created:200,completedOn:yesterday}),
  row('Another finished today',{bucket:'short',done:true,created:100,completedOn:today}),
  row('Old date archive',{bucket:'short',kind:'date',due:today,done:true}),
  row('No completion date',{bucket:'short',done:true,created:1000}),
  row('Finished today',{bucket:'short',done:true,created:0,completedOn:today}),
  row('Still active',{bucket:'short'})
 ];
 const app=load(data);
 app.tab('Done · 5');
 assert.deepEqual(app.nodes('h3').map(x=>x.replace(/ · \d+$/,'')),['Today · Wed, Dec 9','Tue, Dec 8','No completion date','Archived dates']);
 assert.deepEqual(app.cardTitles(),['Another finished today','Finished today','Newest capture but finished earlier','No completion date','Old date archive']);
 assert.deepEqual(app.writes,[]);
});

test('Search opens a grouped Done item and restoring it removes only its completion group',()=>{
 const task=row('Find this repair',{bucket:'short',done:true,completedOn:yesterday});
 const old=row('Old completed',{bucket:'short',done:true});
 const app=load([old,task]);
 app.tab('Search');app.search('repair');app.click('Open item');
 assert.equal(app.heading(),'Done');
 assert.ok(app.nodes('h3').some(x=>x.includes('Dec 8')));
 app.clickInPriority(task.text,'Restore');
 assert.equal(app.heading(),'Done');
 assert.deepEqual(app.cardTitles(),[old.text]);
 assert.equal(app.nodes('h3').some(x=>x.includes('Dec 8')),false);
 assert.deepEqual(app.stored(),[old,{...task,done:false}].map(e=>{if(e.id===task.id)delete e.completedOn;return e}));
});

test('a task deadline can be corrected from Today without selecting or removing a priority',()=>{
 const task=row('Renew form',{bucket:'short',due:yesterday,plannedFor:today,extraPlanFor:'2026-12-10',goalId:'goal'});
 const app=load([task]);
 app.openDeadline(task.id);
 assert.equal(app.deadlineValue(task.id),yesterday);
 app.deadlineDate(task.id,'2026-12-12');
 assert.deepEqual(app.writes,[]);
 app.saveDeadline(task.id);
 assert.deepEqual(app.stored(),[{...task,due:'2026-12-12'}]);
 assert.equal(app.heading(),'Today');
 assert.ok(app.nodes('h4').includes('Next 7 days'));
 assert.ok(!app.nodes('h4').includes('Overdue'));
 assert.equal(app.nodes('h3')[0],'My priorities · 1/3');
});

test('Cancel and invalid input keep the deadline; Clear only removes the due date',()=>{
 const task=row('Old deadline',{bucket:'short',due:yesterday});
 const app=load([task]);
 app.openDeadline(task.id);app.deadlineDate(task.id,today);app.click('Cancel');
 assert.equal(app.deadlineValue(task.id),undefined);
 app.openDeadline(task.id);app.deadlineDate(task.id,'');app.saveDeadline(task.id);
 assert.deepEqual(app.writes,[]);
 app.click('Clear deadline');
 assert.deepEqual(app.stored(),[{...task,due:''}]);
 assert.ok(!app.nodes('h4').includes('Overdue'));
 assert.equal(app.heading(),'Today');
});

test('a failed deadline change keeps the original date and the pending correction on screen',()=>{
 const task=row('Test storage',{bucket:'short',due:yesterday});
 const app=load([task],{failPrimary:true});
 app.openDeadline(task.id);app.deadlineDate(task.id,today);app.saveDeadline(task.id);
 assert.equal(app.deadlineValue(task.id),today);
 assert.match(app.status(),/deadline not saved/i);
 assert.deepEqual(app.stored(),[task]);
});

test('a chosen task can show a small first step without changing the task, dates or plans',()=>{
 const task=row('Pay the bill',{bucket:'short',plannedFor:today,extraPlanFor:'2026-12-10',due:today});
 const app=load([task]);assert.ok(!app.nodes('p').includes('Start with: Open the statement'));
 app.clickInPriority('Pay the bill','Edit');app.setField('first-step-Pay the bill','  Open the statement  ');
 app.submitEntryEdit('Pay the bill');
 assert.deepEqual(app.stored(),[{...task,firstStep:'Open the statement'}]);
 assert.ok(app.nodes('p').includes('Start with: Open the statement'));
 const tomorrow=load(app.stored(),{now:[2026,11,10,12]});
 assert.ok(tomorrow.nodes('p').includes('Start with: Open the statement'));
 tomorrow.clickInPriority('Pay the bill','Edit');
 tomorrow.setField('first-step-Pay the bill','');tomorrow.submitEntryEdit('Pay the bill');
 assert.deepEqual(tomorrow.stored(),[task]);
});

test('a failed first-step save keeps the original and the open editor',()=>{
 const task=row('Pay the bill',{plannedFor:today});
 const app=load([task],{failPrimary:true});
 app.clickInPriority('Pay the bill','Edit');app.setField('first-step-Pay the bill','Open the statement');
 app.submitEntryEdit('Pay the bill');
 assert.deepEqual(app.stored(),[task]);
 assert.ok(!app.nodes('p').includes('Start with: Open the statement'));
 assert.match(app.nodes('p').join(' '),/Your edits are still here/);
 app.setField('first-step-Pay the bill','Open the right statement');
});

test('legacy entries and goal next steps do not get empty first-step rows',()=>{
 const task=row('Legacy task',{plannedFor:today});
 const goal=row('Keep a budget',{bucket:'long',nextStep:'Find the statement',plannedFor:today});
 const app=load([task,goal]);assert.ok(!app.nodes('p').some(p=>p?.startsWith('Start with:')));
 app.clickInPriority('Keep a budget','Edit');assert.ok(!app.nodes('label').includes('Start with (optional)'));
 assert.equal(app.writes.length,0);
});

test('Inbox review can date a capture without filing it or picking it for Today',()=>{
 const task=row('permit',{extraPlanFor:'2026-12-10',created:1});
 const app=load([task]);
 app.click('Add deadline');
 app.setField('inbox-deadline-day-permit',today);
 app.saveInboxDeadline('permit');
 assert.deepEqual(app.stored(),[{...task,due:today}]);
 assert.equal(app.review().open,true);
 assert.ok(app.nodes('h4').includes('Due today'));
 assert.ok(app.nodes('h3').includes('My priorities · 0/3'));
 assert.equal(app.nodes('button').filter(t=>t==='Add deadline').length,0);
 app.openDeadline('permit');
 assert.equal(app.deadlineValue('permit'),today);
});

test('cancel or a failed Inbox deadline save keeps the capture undated',()=>{
 const task=row('permit');
 let app=load([task]);app.click('Add deadline');
 app.setField('inbox-deadline-day-permit',today);app.click('Cancel');
 assert.deepEqual(app.stored(),[task]);assert.equal(app.writes.length,0);
 app=load([task],{failPrimary:true});app.click('Add deadline');
 app.setField('inbox-deadline-day-permit',today);app.saveInboxDeadline('permit');
 assert.deepEqual(app.stored(),[task]);
 assert.ok(app.nodes('p').some(t=>t?.includes('Deadline not saved')));
 app.setField('inbox-deadline-day-permit','2026-12-10');
});

test('an already picked Inbox item appears in priorities, not Inbox review',()=>{
 const app=load([row('Chosen capture',{plannedFor:today})]);
 assert.ok(app.order().includes('Chosen capture'));
 assert.ok(!app.review());
});

test('the Short-term deadline filter separates urgency groups and keeps date order within them',()=>{
 const rows=[
  row('Last due',{bucket:'short',due:'2026-12-29',extraPlanFor:'2026-12-10'}),
  row('Due today',{bucket:'short',due:today,plannedFor:today}),
  row('Newest past due',{bucket:'short',due:'2026-12-07'}),
  row('Important event',{bucket:'short',due:today,kind:'date'}),
  row('Soonest next',{bucket:'short',due:'2026-12-10'}),
  row('Oldest past due',{bucket:'short',due:'2026-12-01'}),
  row('No deadline',{bucket:'short'})
 ];
 const app=load(rows);app.tab('Short-term · 7');app.shortFilter('deadline');
 assert.deepEqual(app.nodes('h3'),['Overdue','Due today','Upcoming']);
 assert.deepEqual(app.cardTitles(),['Oldest past due','Newest past due','Due today','Soonest next','Last due']);
 assert.equal(app.writes.length,0);
 app.shortFilter('all');
 assert.deepEqual(app.nodes('h3'),[]);
 assert.deepEqual(app.cardTitles(),rows.map(e=>e.text));
});

test('one deadline group needs no redundant header and opening a search result still works',()=>{
 const rows=[row('Needle',{bucket:'short',due:today}),row('Another late task',{bucket:'short',due:today})];
 const app=load(rows);app.tab('Short-term · 2');app.shortFilter('deadline');
 assert.deepEqual(app.nodes('h3'),[]);
 app.tab('Search');app.search('Needle');app.click('Open item');
 assert.equal(app.shortFilterValue(),'all');assert.ok(app.cardTitles().includes('Needle'));
 assert.equal(app.writes.length,0);
});

test('hiding a goal preview leaves the goal searchable and keeps its due date and chosen work',()=>{
 const goal=row('Learn guitar',{bucket:'long',nextStep:'Tune the guitar',milestone:'Play one song',due:today});
 const task=row('Tune the guitar',{bucket:'short',goalId:goal.id,plannedFor:today,extraPlanFor:'2026-12-10'});
 const app=load([goal,task]);app.tab('Long-term · 1');
 app.click('Hide goal preview');
 assert.deepEqual(app.stored(),[{...goal,hideGoalPreview:true},task]);
 const reloaded=load(app.stored());
 assert.ok(!reloaded.nodes('div').includes('Next: Tune the guitar'));
 assert.ok(reloaded.nodes('p').includes('Learn guitar')); // Its deadline is still visible.
 assert.deepEqual(reloaded.order(),['Tune the guitar']);
 assert.ok(reloaded.nodes('p').includes('All goal previews are hidden. Manage them in Long-term.'));
 reloaded.tab('Search');reloaded.search('Learn guitar');reloaded.click('Open item');
 assert.equal(reloaded.heading(),'Long-term');
 reloaded.click('Show goal preview');reloaded.tab('Today');
 assert.ok(reloaded.nodes('div').includes('Next: Tune the guitar'));
 assert.deepEqual(reloaded.stored(),[goal,task]);
});

test('hiding a goal preview never removes an explicitly picked goal from priorities',()=>{
 const goal=row('Project',{bucket:'long',plannedFor:today,extraPlanFor:'2026-12-10',nextStep:'Draft plan'});
 const app=load([goal]);app.tab('Long-term · 1');app.click('Hide goal preview');app.tab('Today');
 assert.deepEqual(app.order(),['Project']);
 assert.deepEqual(app.stored(),[{...goal,hideGoalPreview:true}]);
});

test('a hidden goal preview survives export and importing the same task data',async()=>{
 const goal=row('Project',{bucket:'long',hideGoalPreview:true,nextStep:'Draft plan'});
 const original=load([goal]);original.exportEntries();
 const app=load([]);await app.importRows(JSON.parse(await original.downloads[0].text()));
 assert.deepEqual(app.stored(),[goal]);
 assert.ok(!app.nodes('div').includes('Next: Draft plan'));
 app.tab('Long-term · 1');assert.ok(app.nodes('button').includes('Show goal preview'));
});

test('a long capture can be read and collapsed in Today Inbox review without editing it',()=>{
 const original='Get the car looked at before the trip.\n'+
  'Ask first about the noise when the car turns right. Write down the estimate before approving work. '.repeat(3)+
  'Bring the maintenance records.';
 const task=row('car',{text:original});
 const app=load([task]);
 const preview=app.reviewTitles()[0];
 assert.match(preview,/^Get the car looked at before the trip\. …$/);
 app.click('Read full note');
 assert.deepEqual(app.reviewTitles(),[original]);
 app.click('Show less');
 assert.deepEqual(app.reviewTitles(),[preview]);
 assert.equal(app.writes.length,0);
 app.tab('Inbox · 1');assert.deepEqual(app.cardTitles(),[original]);
 app.tab('Search');app.search('maintenance records');assert.match(app.cardTitles()[0],/maintenance records\.$/);
 app.click('Open item');assert.deepEqual(app.cardTitles(),[original]);
 assert.deepEqual(app.stored(),[task]);
});

test('short captures and medium-length chosen priorities stay fully visible',()=>{
 const short=row('Call the shop');
 const full='Check the paperwork and get the address before meeting. '.repeat(7).trim();
 const long=row('long',{text:full,plannedFor:today});
 const app=load([short,long]);
 assert.deepEqual(app.reviewTitles(),[short.text]);
 assert.deepEqual(app.order(),[full]);
 assert.ok(!app.nodes('button').includes('Read full note'));
});

test('editing saved task text keeps focus on the same card in a filtered list',()=>{
 const task=row('Renew permit',{bucket:'short',due:today,plannedFor:today});
 const app=load([task]);app.tab('Short-term · 1');app.shortFilter('deadline');
 app.click('Edit');app.setField('edit-Renew permit','Renew parking permit');app.submitEntryEdit('Renew permit');
 assert.deepEqual(app.stored(),[{...task,text:'Renew parking permit'}]);
 assert.equal(app.shortFilterValue(),'deadline');assert.ok(app.focused('entry-Renew permit'));
});

test('Short-term deadline changes wait for Save and keep the list filter and plan',()=>{
 const task=row('permit',{bucket:'short',due:today,plannedFor:today,extraPlanFor:'2026-12-10'});
 const app=load([task]);app.tab('Short-term · 1');app.shortFilter('deadline');
 app.openShortDeadline('permit');app.setField('short-deadline-day-permit','2026-12-11');
 assert.deepEqual(app.stored(),[task]);app.click('Cancel');assert.equal(app.writes.length,0);
 app.openShortDeadline('permit');app.setField('short-deadline-day-permit','2026-12-11');
 app.saveShortDeadline('permit');assert.deepEqual(app.stored(),[{...task,due:'2026-12-11'}]);
 assert.ok(app.focused('short-deadline-change-permit'));
 app.openShortDeadline('permit');app.click('Clear deadline');
 assert.deepEqual(app.stored(),[{...task,due:''}]);assert.equal(app.shortFilterValue(),'deadline');
 assert.deepEqual(app.cardTitles(),[]);assert.ok(app.focused('short-filter'));
});

test('a failed Short-term deadline save leaves the old date and keeps the editor open',()=>{
 const task=row('permit',{bucket:'short',due:today});
 const app=load([task],{failPrimary:true});app.tab('Short-term · 1');
 app.openShortDeadline('permit');app.setField('short-deadline-day-permit','2026-12-11');app.saveShortDeadline('permit');
 assert.deepEqual(app.stored(),[task]);assert.ok(app.nodes('p').some(t=>t?.includes('Deadline not saved')));
 app.setField('short-deadline-day-permit','2026-12-12');
});

test('several draft lines can become separate Inbox tasks only after explicit confirmation',()=>{
 const base=active(1),app=load(base);
 app.jumpToCapture();app.typeDraft('Call the shop\n\n Pick up the part \nText Mia');
 assert.ok(app.batchButtonVisible());app.batchOpen();
 assert.deepEqual(app.batchLines(),['Call the shop','Pick up the part','Text Mia']);
 assert.deepEqual(app.stored(),base);
 app.batchSave();
 const rows=app.stored();assert.deepEqual(rows.slice(0,3).map(e=>e.text),['Call the shop','Pick up the part','Text Mia']);
 assert.equal(new Set(rows.map(e=>e.id)).size,4);
 assert.ok(rows.slice(0,3).every(e=>e.bucket==='inbox'&&!e.due&&!e.plannedFor));
 assert.deepEqual(rows.slice(3),base);
 assert.equal(app.draft(),'');assert.equal(app.captureOpen(),false);
 assert.equal(app.writes.filter(k=>k==='quick-capture-v1').length,1);
});

test('cancel, changing the draft and normal Capture never split a multi-line note',()=>{
 const note='One thought with context.\nSecond paragraph.',app=load([]);
 app.jumpToCapture();app.typeDraft(note);app.batchOpen();app.batchCancel();
 assert.equal(app.draft(),note);assert.ok(!app.batchPreviewVisible());
 app.batchOpen();app.typeDraft(note+'\nClarification');assert.ok(!app.batchPreviewVisible());
 app.capture(note);
 assert.deepEqual(app.stored().map(x=>x.text),[note]);
});

test('a failed batch save leaves the original draft and all entries untouched',()=>{
 const app=load(active(1),{failPrimary:true});
 app.jumpToCapture();app.typeDraft('Task A\nTask B');app.batchOpen();app.batchSave();
 assert.deepEqual(app.stored(),active(1));assert.equal(app.draft(),'Task A\nTask B');
 assert.ok(app.batchPreviewVisible());assert.match(app.batchStatus(),/couldn’t save/i);
});

test('a one-line draft and an Ideas draft do not show a task split action',()=>{
 const app=load([]);app.jumpToCapture();app.typeDraft('A sentence. Another sentence.');
 assert.equal(app.batchButtonVisible(),false);
 app.discard();app.jumpToCapture();app.tab('Inbox · 0');app.click('Ideas · 0');app.jumpToCapture();app.typeDraft('Idea A\nIdea B');
 assert.equal(app.batchButtonVisible(),false);
});

test('Today opens the exact empty next-step editor without writing anything',()=>{
 const app=load([row('Goal A',{bucket:'long'}),row('Goal B',{bucket:'long',nextStep:'Read notes'})]);
 app.clickInPriority('Goal A','Choose next step');
 assert.equal(app.heading(),'Long-term');
 assert.ok(app.goalStepField('Goal A').focused);
 assert.equal(app.goalStepField('Goal A').value,'');
 assert.ok(!app.goalStepField('Goal B').focused);
 assert.deepEqual(app.writes,[]);
});

test('choosing the next step after completion selects the old text and preserves history and both plans',()=>{
 const goal=row('Garden',{bucket:'long',nextStep:'Measure'});
 const finished=row('Measure',{bucket:'short',goalId:'Garden',goalStep:'Measure',done:true,completedOn:today});
 const tomorrow=row('Tomorrow task',{plannedFor:'2026-12-10'});
 const data=[goal,finished,tomorrow,...active(1)];
 const app=load(data);app.click('Choose next step');
 assert.ok(app.goalStepField(goal.id).focused);
 assert.ok(app.goalStepField(goal.id).selected);
 assert.deepEqual(app.writes,[]);
 app.setField('next-'+goal.id,'  Order lumber  ');app.click('Save next step');
 assert.deepEqual(app.stored(),[{...goal,nextStep:'Order lumber'},...data.slice(1)]);
 assert.deepEqual(app.completedGoalItems('li'),['Measure']);
 app.tab('Today');
 assert.equal(app.nodes('h3')[0],'My priorities · 1/3');
 assert.ok(app.nodes('button').includes('Add next step to Today'));
 assert.ok(!app.nodes('button').includes('Choose next step'));
});

test('an unfinished next step keeps the general Edit goal action',()=>{
 const app=load([row('Garden',{bucket:'long',nextStep:'Measure'})]);
 assert.ok(app.nodes('button').includes('Edit goal'));
 assert.ok(!app.nodes('button').includes('Choose next step'));
});

test('Search finds a task by its Start with note and shows why it matched',()=>{
 const task=row('Fix the bench',{bucket:'short',firstStep:'Find the café receipt',plannedFor:today});
 const other=row('Café bookmark',{bucket:'ideas'});
 const app=load([task,other]);app.tab('Search');
 app.search('bench cafe');assert.deepEqual(app.cardTitles(),['Fix the bench']);
 assert.ok(app.nodes('div').includes('Start with: Find the café receipt'));
 app.filterSearch('idea');assert.deepEqual(app.cardTitles(),[]);
 app.filterSearch('task');app.search('bench');
 assert.deepEqual(app.cardTitles(),['Fix the bench']);
 assert.ok(!app.nodes('div').includes('Start with: Find the café receipt'));
 app.search('receipt');app.click('Open item');app.tab('Search');
 assert.equal(app.searchQueryValue(),'receipt');assert.equal(app.searchFilterValue(),'task');
 assert.deepEqual(app.stored(),[task,other]);assert.deepEqual(app.writes,[]);
});

test('Search finds saved first moves in Done while leaving milestones searchable',()=>{
 const goal=row('Plan a trip',{bucket:'long',milestone:'Train tickets booked'});
 const done=row('Call agent',{bucket:'short',done:true,firstStep:'Find the dossier'});
 const legacy=row('Legacy entry',{firstStep:9});
 const app=load([goal,done,legacy]);app.tab('Search');
 app.search('dossier');app.filterSearch('done');assert.deepEqual(app.cardTitles(),[done.text]);
 app.filterSearch('all');app.search('train booked');assert.deepEqual(app.cardTitles(),[goal.text]);
 assert.ok(app.nodes('div').includes('Milestone: Train tickets booked'));
 assert.deepEqual(app.writes,[]);
});

test('an Inbox task can save a first move before it is ever picked for Today',()=>{
 const task=row('Fix the bench',{due:today,plannedFor:'2026-12-10'});
 const app=load([task]);app.tab('Inbox · 1');app.click('Edit');
 app.setField('first-step-'+task.id,'  Locate the receipt  ');app.submitEntryEdit(task.id);
 assert.deepEqual(app.stored(),[{...task,firstStep:'Locate the receipt'}]);
 assert.ok(app.focused('entry-'+task.id));
 app.tab('Today');assert.equal(app.nodes('h3')[0],'My priorities · 0/3');
 assert.ok(app.entryNode('review-entry-'+task.id).childNodes.some(n=>n.textContent==='Start with: Locate the receipt'));
 app.tab('Inbox · 1');app.click('Add to Today');app.tab('Today');
 assert.ok(app.nodes('p').includes('Start with: Locate the receipt'));
});

test('Short-term can clear a first move without changing an existing plan or deadline filter',()=>{
 const task=row('Call the office',{bucket:'short',due:today,plannedFor:today,firstStep:'Find the number'});
 const app=load([task]);app.tab('Short-term · 1');app.shortFilter('deadline');app.click('Edit');
 app.setField('first-step-'+task.id,'');app.submitEntryEdit(task.id);
 const {firstStep,...withoutStep}=task;
 assert.deepEqual(app.stored(),[withoutStep]);assert.equal(app.shortFilterValue(),'deadline');
 assert.ok(app.focused('entry-'+task.id));
});

test('the broader task edit does not show a first move on ideas, goals, dates or Done',()=>{
 for(const [tab,fields] of [['Inbox · 0',{bucket:'ideas'}],['Long-term · 1',{bucket:'long'}],['Short-term · 1',{bucket:'short',kind:'date',due:today}],['Done · 1',{bucket:'short',done:true}]]){
  const app=load([row('Keep as is',fields)]);
  app.tab(tab);
  if(fields.bucket==='ideas')app.click('Ideas · 1');
  app.click('Edit');
  assert.ok(!app.nodes('label').includes('Start with (optional)'));
 }
});

test('an already-handled urgent task can be completed with all three priorities occupied and undone',()=>{
 const prior=active(3), task=row('Pay the invoice',{bucket:'short',due:yesterday,firstStep:'Open the bill'});
 const tomorrow=row('Tomorrow call',{bucket:'inbox',plannedFor:'2026-12-10'});
 const app=load([...prior,task,tomorrow]);
 app.clickDeadlineDone(task.text);
 assert.deepEqual(app.stored(),[...prior,{...task,done:true,completedOn:today,completedAt:+new Date(2026,11,9,12)},tomorrow]);
 assert.equal(app.nodes('h3')[0],'My priorities · 3/3');
 assert.ok(!app.cardTitles().includes(task.text));
 assert.ok(app.nodes('summary').includes('Completed today · 1'));
 assert.ok(app.undoVisible());assert.ok(app.focused('undo-completion'));
 app.undo();assert.deepEqual(app.stored(),[...prior,task,tomorrow]);assert.ok(app.cardTitles().includes(task.text));
});

test('Deadlines adds no duplicate or unnecessary completion action for picked, future or date-only entries',()=>{
 const plan=row('Priority',{bucket:'short',plannedFor:today,due:today});
 const inbox=row('Due Inbox task',{due:today});
 const future=row('Future task',{due:'2026-12-10'});
 const date=row('Appointment',{kind:'date',bucket:'short',due:today});
 const goal=row('Goal',{bucket:'long',due:yesterday});
 const app=load([plan,inbox,future,date,goal]);
 const deadlines=app.todaySections().find(s=>s.childNodes[0].textContent==='Deadlines & dates');
 const completions=deadlines.childNodes.flatMap(group=>group.childNodes).filter(n=>n.tag==='article').flatMap(card=>card.childNodes).filter(n=>n.className==='actions').flatMap(actions=>actions.childNodes).filter(n=>n.tag==='button'&&n.textContent==='Mark done');
 assert.equal(completions.length,1);
 app.clickDeadlineDone(inbox.text);
 assert.equal(app.stored().find(e=>e.id===inbox.id).done,true);
 assert.deepEqual(app.stored().filter(e=>e.id!==inbox.id),[plan,future,date,goal]);
});

test('a failed urgent completion keeps the task visible and does not offer undo',()=>{
 const task=row('Due task',{due:today});
 const app=load([task],{failPrimary:true});
 app.clickDeadlineDone(task.text);assert.deepEqual(app.stored(),[task]);
 assert.ok(app.cardTitles().includes(task.text));
 assert.ok(!app.undoVisible());assert.ok(!app.focused('undo-completion'));
});

test('after carrying forward one task the review stays open for remaining tasks and nothing rolls forward by itself',()=>{
 const first=row('Old task A',{plannedFor:yesterday,due:yesterday,bucket:'short'});
 const second=row('Old task B',{plannedFor:yesterday,bucket:'short'});
 const later=row('Tomorrow pick',{bucket:'short',plannedFor:'2026-12-10'});
 const app=load([first,second,later]);
 assert.equal(app.nodes('h3')[0],'My priorities · 0/3');
 assert.equal(app.pastPanel()?.open,false);assert.deepEqual(app.writes,[]);
 app.pastPanel().open=true;app.pastPanel().ontoggle();
 // Click the Add to Today within Previously planned, not the overdue card.
 app.pastPanel().childNodes[1].childNodes.at(-1).childNodes.find(n=>n.textContent==='Add to Today').onclick();
 assert.equal(app.pastPanel()?.open,true);assert.ok(app.focused('past-priorities-summary'));
 assert.equal(app.pastPanel().childNodes[0].textContent,'Unfinished priorities · 1');
 assert.equal(app.pastPanel().childNodes[1].childNodes[0].textContent,second.text);
 assert.deepEqual(app.stored(),[{...first,plannedFor:today},second,later]);
 app.clickInPriority(second.text,'Add to Today');
 assert.equal(app.pastPanel(),undefined);assert.ok(app.focused('priority-'+second.id));
 assert.equal(app.nodes('h3')[0],'My priorities · 2/3');
 assert.deepEqual(app.stored(),[{...first,plannedFor:today},{...second,plannedFor:today},later]);
});

test('a full plan keeps unfinished priorities expanded without changing anything',()=>{
 const task=row('One left over',{bucket:'short',plannedFor:yesterday});
 const data=[...active(3),task];const app=load(data);
 app.pastPanel().open=true;app.pastPanel().ontoggle();
 app.clickInPriority(task.text,'Add to Today');
 assert.equal(app.pastPanel().open,true);assert.deepEqual(app.stored(),data);
 assert.match(app.status(),/three priorities/);
});

test('Review Inbox reveals at most three more entries at a time without leaving Today or saving anything',()=>{
 const tasks=Array.from({length:11},(_,i)=>row('Task '+(i+1),{created:i+1}));
 const app=load(tasks);
 assert.deepEqual(app.reviewTitles(),['Task 11','Task 10','Task 9']);
 app.clickReviewButton('Show 3 more');
 assert.equal(app.heading(),'Today');assert.equal(app.reviewTitles().length,6);
 assert.ok(app.focused('review-entry-Task 8'));
 assert.ok(app.nodes('span').includes('6 of 11 shown'));
 app.clickReviewButton('Show 3 more');
 assert.equal(app.reviewTitles().length,9);
 assert.ok(!app.nodes('button').includes('Show 3 more'));assert.ok(app.nodes('button').includes('Open full Inbox'));
 assert.deepEqual(app.stored(),tasks);assert.deepEqual(app.writes,[]);
});

test('showing a small remaining batch preserves order and sorts back to a compact preview',()=>{
 const tasks=Array.from({length:4},(_,i)=>row('Note '+(i+1),{created:i+1}));
 const app=load(tasks);app.clickReviewButton('Show 1 more');
 assert.deepEqual(app.reviewTitles(),['Note 4','Note 3','Note 2','Note 1']);
 assert.ok(app.focused('review-entry-Note 1'));
 assert.ok(!app.nodes('button').includes('Show 1 more'));
 app.reviewOrder('oldest');
 assert.deepEqual(app.reviewTitles(),['Note 1','Note 2','Note 3']);
 app.clickReviewButton('Show 1 more');
 assert.deepEqual(app.reviewTitles(),['Note 1','Note 2','Note 3','Note 4']);
 assert.deepEqual(app.writes,[]);
});

test('a very long Today priority keeps its actions and first move, with all text one tap away',()=>{
 const full='Prepare the repair estimate.\n\n'+('Check the model number and bring the previous invoice. '.repeat(18)).trim()+'\nAsk about warranty.';
 const task=row('estimate',{text:full,plannedFor:today,firstStep:'Open the previous invoice'});
 const second=row('Other priority',{plannedFor:today});
 const app=load([task,second]);
 assert.match(app.order()[0],/^Prepare the repair estimate\. …$/);
 assert.equal(app.order()[1],second.text);
 assert.ok(app.nodes('p').includes('Start with: Open the previous invoice'));
 assert.equal(app.nodes('button').filter(t=>t==='Mark done').length,2);
 app.click('Read full note');assert.deepEqual(app.order(),[full,second.text]);
 app.click('Show less');assert.match(app.order()[0],/^Prepare the repair estimate\. …$/);
 assert.deepEqual(app.stored(),[task,second]);assert.deepEqual(app.writes,[]);
});

test('many short lines can make a Today priority tall while five ordinary lines stay visible',()=>{
 const five='One\nTwo\nThree\nFour\nFive';
 const six=five+'\nSix';
 const tasks=[row('five',{text:five,plannedFor:today}),row('six',{text:six,plannedFor:today})];
 const app=load(tasks);
 assert.equal(app.order()[0],five);
 assert.equal(app.order()[1],'One Two Three …');
 app.click('Read full note');assert.equal(app.order()[1],six);
 assert.deepEqual(app.writes,[]);
});

test('a goal can capture a separate Short-term task without replacing its next step or either plan',()=>{
 const goal=row('garden',{bucket:'long',nextStep:'Measure the raised bed'});
 const picked=row('permit',{bucket:'short',plannedFor:today,extraPlanFor:'2026-12-10'});
 const history=row('Find the plan',{bucket:'short',goalId:goal.id,done:true});
 const saved=[goal,picked,history];const app=load(saved);app.tab('Long-term · 1');
 const field='related-task-text-garden', form='related-task-form-garden';
 assert.equal(app.entryNode(form).hidden,true);
 app.click('Add related task');assert.equal(app.entryNode(form).hidden,false);assert.ok(app.entryNode(field).focused);
 app.setField(field,'  Price the lumber  ');
 app.entryNode(form).onsubmit({preventDefault(){}});
 const [task,...existing]=app.stored();
 assert.deepEqual(existing,saved);
 assert.equal(task.text,'Price the lumber');assert.equal(task.bucket,'short');assert.equal(task.goalId,goal.id);
 assert.equal(task.due,'');assert.equal(task.goalStep,undefined);assert.equal(task.plannedFor,undefined);
 const reopened=load(app.stored());reopened.tab('Long-term · 1');
 const linked=reopened.entryNode('related-tasks-summary-'+goal.id).parentNode;linked.open=true;linked.ontoggle();
 assert.ok(reopened.nodes('button').includes(task.text));
 assert.deepEqual(reopened.completedGoalItems('li'),[history.text]);
 reopened.click(task.text);assert.match(reopened.heading(),/Short-term/);assert.ok(reopened.cardTitles().includes(task.text));
});

test('cancel and invalid related task text do not write, and failed storage keeps the input',()=>{
 const goal=row('garden',{bucket:'long'});
 const app=load([goal],{failPrimary:true});app.tab('Long-term · 1');app.click('Add related task');
 const field='related-task-text-garden', form='related-task-form-garden';
 for(const value of ['   ','x'.repeat(4001),'Get seeds']){
  app.setField(field,value);app.entryNode(form).onsubmit({preventDefault(){}});
  assert.deepEqual(app.stored(),[goal]);assert.equal(app.entryNode(field).value,value);
  assert.equal(app.entryNode(form).hidden,false);
 }
 assert.match(app.status(),/couldn’t save/i);
 app.click('Cancel');assert.equal(app.entryNode(form).hidden,true);assert.deepEqual(app.writes,[]);
});

test('Short-term can add and remove a tomorrow priority without changing Today, the deadline, or the goal link',()=>{
 const task=row('Ring supplier',{bucket:'short',due:today,goalId:'project',plannedFor:today,todayRank:0});
 const app=load([task]);app.tab('Short-term · 1');
 app.click('Add to tomorrow');
 assert.equal(app.heading(),'Short-term');
 assert.deepEqual(app.stored(),[{...task,extraPlanFor:'2026-12-10'}]);
 assert.ok(app.entryNode('short-tomorrow-'+task.id).focused);
 app.click('Remove from tomorrow');
 assert.deepEqual(app.stored(),[{...task,extraPlanFor:''}]);
 assert.ok(app.nodes('button').includes('Remove from Today'));
});

test('the Short-term shortcut follows tomorrow’s cap, excludes important dates, and leaves unsuccessful saves unchanged',()=>{
 const task=row('Ring supplier',{bucket:'short'});
 const date=row('Birthday',{bucket:'short',kind:'date',due:today});
 const selections=['A','B','C'].map(id=>row(id,{plannedFor:'2026-12-10'}));
 const app=load([task,date,...selections]);app.tab('Short-term · 2');
 assert.equal(app.entryNode('short-tomorrow-Birthday'),undefined);
 app.click('Add to tomorrow');assert.match(app.status(),/Tomorrow already has three/);
 assert.deepEqual(app.stored(),[task,date,...selections]);assert.deepEqual(app.writes,[]);
 const failed=load([task],{failPrimary:true});failed.tab('Short-term · 1');failed.click('Add to tomorrow');
 assert.match(failed.status(),/couldn’t save tomorrow/i);
 assert.ok(failed.nodes('button').includes('Add to tomorrow'));assert.deepEqual(failed.stored(),[task]);
});

test('Short-term puts edit and move in collapsed options but keeps deadline, plan and completion controls outside',()=>{
 const task=row('Short task',{bucket:'short'}), date=row('Date entry',{bucket:'short',kind:'date',due:today});
 const app=load([task,date]);app.tab('Short-term · 2');
 const menu=app.entryNode('short-options-'+task.id), card=app.entryNode('entry-'+task.id);
 assert.equal(menu.tag,'details');assert.equal(menu.open,false);
 assert.equal(menu.childNodes[0].textContent,'Task options');
 assert.deepEqual(menu.childNodes[1].childNodes.map(n=>[n.tag,n.textContent]),[['button','Edit'],['select',undefined]]);
 const direct=card.childNodes.filter(n=>n.className==='actions').flatMap(n=>n.childNodes.map(c=>c.textContent));
 assert.deepEqual(direct,['Mark done','Add deadline','Add to Today','Add to tomorrow']);
 assert.equal(app.entryNode('short-options-'+date.id),undefined);
 menu.open=true;app.clickInPriority(task.text,'Edit');
 assert.ok(app.entryNode('edit-'+task.id).focused);
 app.setField('edit-'+task.id,'Updated short task');app.submitEntryEdit(task.id);
 assert.deepEqual(app.stored(),[{...task,text:'Updated short task'},date]);
 assert.equal(app.entryNode('short-options-'+task.id).open,false);
});

test('archiving an idea preserves its content and keeps it out of Today and goal history; Search can restore it',()=>{
 const goal=row('Goal',{bucket:'long'});
 const post=row('Weekend garden plan',{bucket:'ideas',goalId:goal.id,due:today,plannedFor:today});
 const priority=row('Keep active',{plannedFor:today,extraPlanFor:'2026-12-10'});
 const app=load([goal,post,priority]);app.tab('Inbox · 1');app.click('Ideas · 1');app.click('Archive idea');
 assert.deepEqual(app.stored(),[goal,{...post,done:true},priority]);
 assert.equal(app.undoVisible(),true);
 app.tab('Today');assert.deepEqual(app.order(),[priority.text]);
 assert.ok(!app.nodes('summary').some(t=>t.startsWith('Completed today')));
 app.tab('Long-term · 1');assert.deepEqual(app.completedGoalItems('li'),[]);
 const afterReload=load(app.stored());afterReload.tab('Search');afterReload.filterSearch('done');afterReload.search('garden plan');
 assert.deepEqual(afterReload.cardTitles(),[post.text]);assert.ok(afterReload.nodes('div').includes('Archived idea'));
 afterReload.click('Open item');assert.equal(afterReload.heading(),'Done');
 assert.ok(afterReload.nodes('h3').includes('Archived ideas · 1'));
 afterReload.click('Restore');assert.deepEqual(afterReload.stored(),[goal,post,priority]);
});

test('undo restores an archived idea and failed storage leaves it visible',()=>{
 const idea=row('Revisit the raised bed',{bucket:'ideas'});
 const open=app=>{app.tab('Inbox · 0');app.click('Ideas · 1');app.click('Archive idea')};
 const app=load([idea]);open(app);app.undo();
 assert.deepEqual(app.stored(),[idea]);assert.ok(app.cardTitles().includes(idea.text));
 const blocked=load([idea],{failPrimary:true});open(blocked);
 assert.deepEqual(blocked.stored(),[idea]);assert.ok(blocked.cardTitles().includes(idea.text));
 assert.match(blocked.status(),/couldn’t archive this idea/i);
 assert.equal(blocked.undoVisible(),false);
});

test('an unplanned Inbox capture can be filed as an important date without retyping or changing other plans',()=>{
 const capture=row('Renewal appointment',{due:today});
 const picked=row('Review invoice',{plannedFor:today,extraPlanFor:'2026-12-10'});
 const app=load([capture,picked]);app.tab('Inbox · 2');app.moveTo('date');
 const form='file-date-form-'+capture.id, field='file-date-day-'+capture.id;
 assert.equal(app.entryNode(field).value,today);assert.ok(app.entryNode(field).focused);
 assert.deepEqual(app.stored(),[capture,picked]);
 app.setField(field,'2026-02-30');app.entryNode(form).onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored(),[capture,picked]);
 app.setField(field,'2026-12-11');app.entryNode(form).onsubmit({preventDefault(){}});
 const converted={...capture,bucket:'short',kind:'date',due:'2026-12-11'};
 assert.deepEqual(app.stored(),[converted,picked]);
 app.tab('Today');assert.deepEqual(app.order(),[picked.text]);
 assert.ok(app.cardTitles().includes(capture.text));
});

test('planned and goal-linked captures cannot be converted; cancellation and storage failure preserve the original',()=>{
 const blocked=[row('Picked',{plannedFor:today}),row('Tomorrow pick',{extraPlanFor:'2026-12-10'}),row('Linked',{goalId:'project'})];
 for(const task of blocked){
  const app=load([task]);app.tab('Inbox · 1');app.moveTo('date');
  assert.equal(app.entryNode('file-date-form-'+task.id),undefined);
  assert.deepEqual(app.stored(),[task]);
 }
 const task=row('Team lunch');
 const app=load([task],{failPrimary:true});app.tab('Inbox · 1');app.moveTo('date');
 const field='file-date-day-'+task.id,form='file-date-form-'+task.id;
 app.setField(field,'2026-12-11');app.entryNode(form).onsubmit({preventDefault(){}});
 assert.match(app.status(),/couldn’t save/i);
 assert.equal(app.entryNode(field).value,'2026-12-11');assert.deepEqual(app.stored(),[task]);
 app.click('Cancel');assert.equal(app.entryNode(form),undefined);assert.deepEqual(app.writes,[]);
});

test('Important dates shows upcoming occurrences first and past dates newest first, without modifying the stored list',()=>{
 const date=(id,due,more)=>row(id,{bucket:'short',kind:'date',due,...more});
 const data=[date('Old gathering','2026-05-01'),date('Far away','2027-07-24'),date('Recent gathering','2026-12-07'),
  date('Annual dinner','2022-12-11',{repeatYearly:true}),date('Happening today',today),
  date('Anniversary passed this year','2022-11-16',{repeatYearly:true}),date('Archived event',today,{done:true}),
  row('A real deadline',{bucket:'short',due:today,plannedFor:today,extraPlanFor:'2026-12-10'})];
 const app=load(data);app.tab('Short-term · 7');app.shortFilter('event');
 assert.deepEqual(app.nodes('h3'),['Upcoming dates','Past dates']);
 assert.deepEqual(app.cardTitles(),['Happening today','Annual dinner','Far away','Anniversary passed this year','Recent gathering','Old gathering']);
 const old=app.entryNode('entry-Old gathering');
 assert.equal(old.parentNode.childNodes[0].textContent,'Past dates');
 const yearly=app.entryNode('entry-Anniversary passed this year');
 assert.equal(yearly.parentNode.childNodes[0].textContent,'Upcoming dates');
 app.tab('Today');assert.deepEqual(app.order(),['A real deadline']);
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
});

test('a past-only Important dates view labels dates as past rather than overdue',()=>{
 const item=row('Concert',{bucket:'short',kind:'date',due:yesterday});
 const app=load([item]);app.tab('Short-term · 1');app.shortFilter('event');
 assert.deepEqual(app.nodes('h3'),['Past dates']);
 assert.ok(!app.nodes('div').some(t=>t&&t.includes('Overdue')));
 assert.deepEqual(app.cardTitles(),[item.text]);assert.deepEqual(app.writes,[]);
});

test('Tomorrow is called out on Today only for the next local day, independent of tomorrow picks',()=>{
 const task=row('Send the form',{due:'2026-12-10',bucket:'short',plannedFor:today});
 const event=row('Yearly dinner',{due:'2023-12-10',bucket:'short',kind:'date',repeatYearly:true});
 const later=row('Weekend job',{due:'2026-12-12',bucket:'short',plannedFor:'2026-12-10'});
 const data=[task,event,later];const app=load(data);
 assert.equal(app.nodes('button').filter(t=>t?.startsWith('Due tomorrow · ')).length,2);
 assert.match(app.entryNode('priority-deadline-change-'+task.id).textContent,/^Due tomorrow · /);
 assert.match(app.entryNode('deadline-change-'+task.id).textContent,/^Due tomorrow · /);
 assert.equal(app.nodes('div').filter(t=>t?.startsWith('Tomorrow · ')&&t.includes('Important date')).length,1);
 assert.ok(app.nodes('summary').includes('Plan tomorrow · 1/3'));
 assert.deepEqual(app.order(),[task.text]);assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
 const next=load(data,{now:[2026,11,10,8]});
 assert.ok(next.nodes('h4').includes('Due today'));assert.ok(next.nodes('h4').includes('Happening today'));
 assert.ok(!next.nodes('button').some(t=>t?.startsWith('Due tomorrow · ')));
});

test('a busy Today shows a short copy of a long picked deadline and jumps to the unchanged priority',()=>{
 const full='First confirm the permit, then call the office. '+('Additional details for the test permit. '.repeat(15));
 const permit=row('permit',{text:full,bucket:'short',due:today,plannedFor:today,extraPlanFor:'2026-12-10'});
 const other=row('Call supplier',{plannedFor:today,due:today});
 const last=row('Read schedule',{plannedFor:today});
 const inbox=row('A waiting capture');
 const date=row('Appointment',{bucket:'short',kind:'date',due:'2026-12-10'});
 const goal=row('Longer project',{bucket:'long',nextStep:'Find plan'});
 const data=[permit,other,last,inbox,date,goal], app=load(data);
 const priority=app.entryNode('priority-'+permit.id);
 const duplicate=app.entryNode('deadline-change-'+permit.id).parentNode.parentNode;
 assert.ok(duplicate.childNodes[0].textContent.length<full.length);
 assert.match(duplicate.childNodes[0].textContent,/First confirm the permit/);
 app.click('On Today · Open');assert.ok(priority.focused);
 const toggle=priority.childNodes.find(n=>n.tag==='button'&&n.textContent==='Read full note');toggle.onclick();
 assert.equal(priority.childNodes[0].textContent,full);
 assert.ok(app.nodes('span').includes('On Today'));
 assert.ok(app.nodes('h4').includes('Due today'));assert.ok(app.cardTitles().includes(date.text));
 assert.ok(app.nodes('button').includes('Choose next step')||app.nodes('button').includes('Edit goal'));
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
});

test('Long-term can record an unplanned next step done with both plans full and undo only that record',()=>{
 const goal=row('Garden',{bucket:'long',nextStep:'Measure the raised bed'});
 const plans=[...active(3),...['A','B','C'].map(id=>row(id,{plannedFor:'2026-12-10'}))];
 const app=load([goal,...plans]);app.tab('Long-term · 1');
 app.click('Mark next step done');
 const [done,...originals]=app.stored();
 assert.deepEqual(originals,[goal,...plans]);assert.equal(done.bucket,'short');
 assert.equal(done.goalId,goal.id);assert.equal(done.goalStep,goal.nextStep);assert.equal(done.done,true);
 assert.equal(done.completedOn,today);assert.equal(done.plannedFor,undefined);
 assert.deepEqual(app.completedGoalItems('li'),[goal.nextStep]);
 assert.ok(!app.nodes('button').includes('Mark next step done'));
 const reopened=load(app.stored());reopened.tab('Long-term · 1');assert.deepEqual(reopened.completedGoalItems('li'),[goal.nextStep]);
 app.undo();assert.deepEqual(app.stored(),[goal,...plans]);assert.ok(app.nodes('button').includes('Mark next step done'));
});

test('finishing a next step uses the existing linked task and protects unsaved edits or failed writes',()=>{
 const goal=row('Garden',{bucket:'long',nextStep:'Buy seeds'});
 const task=row('Buy seeds',{bucket:'short',due:today,goalId:goal.id,goalStep:goal.nextStep,extraPlanFor:'2026-12-10'});
 const app=load([goal,task]);app.tab('Long-term · 1');
 app.setField('next-'+goal.id,'Check soil');app.click('Mark next step done');
 assert.deepEqual(app.stored(),[goal,task]);assert.match(app.status(),/Save the edited next step/i);
 app.setField('next-'+goal.id,goal.nextStep);app.click('Mark next step done');
 assert.deepEqual(app.stored(),[goal,{...task,done:true,completedOn:today,completedAt:+new Date(2026,11,9,12)}]);
 app.undo();assert.deepEqual(app.stored(),[goal,task]);
 const blocked=load([goal],{failPrimary:true});blocked.tab('Long-term · 1');blocked.click('Mark next step done');
 assert.deepEqual(blocked.stored(),[goal]);assert.equal(blocked.undoVisible(),false);
 assert.match(blocked.status(),/Couldn’t record/i);
});

test('swapping into an unranked legacy plan preserves the middle position across reload',()=>{
 const data=[...active(3),row('Candidate')],app=load(data);
 openReviewSwap(app,'Candidate').submit('priority1');
 const reopened=load(app.stored());
 assert.deepEqual(reopened.order(),['priority0','Candidate','priority2']);
 assert.equal(reopened.stored().find(e=>e.id==='priority1').plannedFor,'');
});
test('a newer save in another tab is not overwritten by a pending Inbox swap',()=>{
 const data=[...active(3),row('Candidate')],key='quick-capture-v1';
 const store=new Map([[key,JSON.stringify(data)]]);
 const app=load(data,{sharedStore:store}),swap=openReviewSwap(app,'Candidate');
 const other=[...data,row('Newer capture')];store.set(key,JSON.stringify(other));
 swap.submit('priority1');
 assert.deepEqual(app.writes,[]);
 assert.deepEqual(app.stored(),other);
 assert.equal(app.refreshVisible(),true);
 assert.match(app.status(),/Load latest entries/);
});

test('Today priority opens the linked Long-term goal, including a hidden preview, without changing plans or saved entries',()=>{
 const goal=row('Repair deck',{bucket:'long',hideGoalPreview:true,nextStep:'Measure boards'});
 const task=row('Measure boards',{bucket:'short',goalId:goal.id,plannedFor:today,extraPlanFor:'2026-12-10',due:today});
 const different=row('Unrelated goal',{bucket:'long'});
 const app=load([different,goal,task]);
 app.clickInPriority(task.text,'Goal: Repair deck');
 assert.equal(app.heading(),'Long-term');
 assert.equal(app.focused('entry-'+goal.id),true);
 assert.equal(app.focused('entry-'+different.id),false);
 assert.deepEqual(app.writes,[]);
 app.tab('Today');
 assert.equal(app.nodes('h3')[0],'My priorities · 1/3');
 assert.deepEqual(app.stored(),[different,goal,task]);
});
test('a linked archived goal is context only; a missing goal does not render a broken shortcut',()=>{
 const goal=row('Archived goal',{bucket:'long',done:true});
 const task=row('Linked task',{bucket:'short',goalId:goal.id,plannedFor:today});
 const other=row('Another task',{bucket:'short',goalId:'missing id',plannedFor:today});
 const app=load([goal,task,other]);
 assert.ok(app.nodes('p').includes('Goal: Archived goal'));
 assert.ok(!app.nodes('button').some(label=>label.startsWith('Goal: ')));
 assert.deepEqual(app.writes,[]);
});

test('editing an important date from Today keeps a newer edit made in another tab',()=>{
 const item=row('Appointment',{bucket:'short',kind:'date',due:today}),key='quick-capture-v1';
 const store=new Map([[key,JSON.stringify([item])]]);
 const app=load([item],{sharedStore:store}),editor=todayDateEditor(app,item.id);
 const newer={...item,due:'2026-12-11'};store.set(key,JSON.stringify([newer]));
 editor.submit('2026-12-10');
 assert.deepEqual(app.stored(),[newer]);assert.deepEqual(app.writes,[]);
 assert.equal(app.refreshVisible(),true);assert.match(app.status(),/Load latest entries/);
});

test('copying a completed standalone task keeps its history and creates only an undated, unplanned Inbox task with the starting cue',()=>{
 const finished=row('Clean grinder',{bucket:'short',done:true,plannedFor:today,extraPlanFor:'2026-12-10',due:yesterday,completedOn:today,firstStep:'Unplug the grinder'});
 const plans=[...active(3),row('Tomorrow task',{plannedFor:'2026-12-10'})];
 const app=load([finished,...plans]);app.tab('Done · 1');app.click('Copy to Inbox');
 const [copy,...older]=app.stored();
 assert.notEqual(copy.id,finished.id);
 assert.deepEqual(copy,{id:copy.id,text:finished.text,bucket:'inbox',done:false,created:copy.created,due:'',firstStep:finished.firstStep});
 assert.deepEqual(older,[finished,...plans]);assert.deepEqual(app.writes,['quick-capture-v1']);
 assert.equal(app.heading(),'Inbox');assert.equal(app.focused('entry-'+copy.id),true);
 assert.match(app.status(),/original stays in Done/);
 app.tab('Today');assert.equal(app.nodes('h3')[0],'My priorities · 3/3');
});
test('a matching active Inbox task is opened rather than accidentally copied again',()=>{
 const finished=row('Restock paper',{bucket:'inbox',done:true,completedOn:yesterday});
 const copy={...row('Open copy',{text:finished.text}),due:today,plannedFor:today};
 const app=load([finished,copy]);app.tab('Done · 1');app.click('Copy to Inbox');
 assert.equal(app.heading(),'Inbox');assert.equal(app.focused('entry-'+copy.id),true);
 assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),[finished,copy]);
});
test('archived entries, completed goals, and linked goal steps are not offered as standalone task copies',()=>{
 const rows=[
  row('old date',{bucket:'short',kind:'date',due:today,done:true}),
  row('old idea',{bucket:'ideas',done:true}),
  row('old goal',{bucket:'long',done:true}),
  row('old linked step',{bucket:'short',goalId:'goal',goalStep:'old linked step',done:true})
 ];
 const app=load(rows);app.tab('Done · 4');
 assert.ok(!app.nodes('button').includes('Copy to Inbox'));
 assert.deepEqual(app.writes,[]);
});
test('a failed Inbox copy leaves both the Done view and saved task intact',()=>{
 const finished=row('Restock paper',{bucket:'short',done:true});
 const app=load([finished],{failPrimary:true});app.tab('Done · 1');app.click('Copy to Inbox');
 assert.equal(app.heading(),'Done');assert.match(app.status(),/unchanged/);
 assert.deepEqual(app.stored(),[finished]);assert.deepEqual(app.writes,[]);
});

test('a busy Today keeps core priorities, deadlines and goals ahead of planning and review tools',()=>{
 const data=[
  ...active(3),
  row('Fresh note',{created:1}),
  row('Undated task',{bucket:'short'}),
  row('Renew label',{bucket:'short',due:today}),
  row('Appointment',{bucket:'short',kind:'date',due:'2026-12-10'}),
  row('Keep practicing',{bucket:'long',nextStep:'Choose a time'}),
  row('Yesterday’s unfinished priority',{bucket:'short',plannedFor:yesterday}),
  row('Tomorrow pick',{bucket:'short',plannedFor:'2026-12-10'}),
  row('Already finished',{bucket:'short',done:true,completedOn:today})
 ];
 const app=load(data), sections=app.todaySections();
 assert.deepEqual(sections.map(n=>n.childNodes[0].textContent),['My priorities · 3/3','Deadlines & dates','Long-term goals','Plan & review']);
 const summaries=section=>section.childNodes.filter(n=>n.tag==='details').map(n=>n.childNodes[0].textContent);
 assert.deepEqual(summaries(sections[0]),['Review Inbox · 1']);
 assert.deepEqual(summaries(sections[3]),['Plan tomorrow · 1/3','Unfinished priorities · 1','Completed today · 1','Weekly review','Copy today’s plan']);
 assert.ok(app.nodes('h4').includes('Due today'));
 assert.ok(app.nodes('div').includes('Next: Choose a time'));
 assert.deepEqual(app.writes,[]);
});
test('even an empty Today keeps tomorrow planning in the same place without empty review disclosures',()=>{
 const app=load([]),sections=app.todaySections();
 assert.deepEqual(sections.map(n=>n.childNodes[0].textContent),['My priorities · 0/3','Deadlines & dates','Long-term goals','Plan & review']);
 const panels=sections[3].childNodes.filter(n=>n.tag==='details');
 assert.deepEqual(panels.map(n=>n.childNodes[0].textContent),['Plan tomorrow · 0/3']);
 assert.deepEqual(app.writes,[]);
});

test('Today applies a wrapping style to the full next-step reference without editing it',()=>{
 const reference='QA55REF'.repeat(27);
 const goal=row('Goal',{bucket:'long',nextStep:reference});
 const app=load([goal]);
 const goalSection=app.todaySections().find(part=>part.childNodes[0].textContent==='Long-term goals');
 const next=goalSection.childNodes.find(n=>n.tag==='article').childNodes.find(n=>n.textContent==='Next: '+reference);
 assert.ok(next);
 assert.match(next.className,/\bgoal-next-preview\b/);
 assert.deepEqual(app.stored(),[goal]);
 assert.deepEqual(app.writes,[]);
});

test('a crowded week tucks away only extra task deadlines, not urgent work or important dates',()=>{
 const future=[11,12,13,14,15,16].map(n=>row('Task '+n,{bucket:'short',due:'2026-12-'+n}));
 const data=[...future,row('Tomorrow',{bucket:'short',due:'2026-12-10'}),row('Overdue task',{due:yesterday}),row('Due now',{due:today}),row('Important event',{bucket:'short',kind:'date',due:'2026-12-16'})];
 const app=load(data),deadline=app.todaySections().find(n=>n.childNodes[0].textContent==='Deadlines & dates');
 const group=deadline.childNodes.find(n=>n.childNodes[0]?.textContent==='Next 7 days');
 const panel=app.entryNode('extra-week-deadlines');
 assert.ok(group&&panel);
 assert.equal(panel.open,false);
 assert.equal(panel.childNodes[0].textContent,'Show 3 more deadlines this week');
 assert.deepEqual(group.childNodes.filter(n=>n.tag==='article').map(n=>n.childNodes[0].textContent),['Tomorrow','Task 11','Task 12','Task 13','Important event']);
 assert.equal(panel.childNodes.filter(n=>n.tag==='article').length,0);
 assert.ok(app.nodes('h4').includes('Due today'));assert.ok(app.nodes('h4').includes('Overdue'));
 panel.open=true;panel.ontoggle();
 assert.deepEqual(group.childNodes.filter(n=>n.tag==='article').map(n=>n.childNodes[0].textContent),['Tomorrow','Task 11','Task 12','Task 13','Task 14','Task 15','Task 16','Important event']);
 app.tab('Today');assert.equal(app.entryNode('extra-week-deadlines').open,true);
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
});
test('a light week does not add a disclosure to reach its deadlines',()=>{
 const data=[11,12,13,14,15].map(n=>row('Task '+n,{bucket:'short',due:'2026-12-'+n}));
 const app=load(data);
 assert.equal(app.entryNode('extra-week-deadlines'),undefined);
 assert.deepEqual(app.cardTitles(),data.map(e=>e.text));
 assert.deepEqual(app.writes,[]);
});

test('Today Inbox review files an appointment in place only on explicit save, preserving plans and the next review item',()=>{
 const capture=row('Car inspection appointment',{created:2});
 const next=row('Other capture',{created:1});
 const tomorrow=row('Planned for tomorrow',{plannedFor:'2026-12-10',created:0});
 const picks=active(2);
 const data=[capture,next,tomorrow,...picks];
 const app=load(data);
 const picker=app.entryNode('review-move-'+capture.id);
 assert.ok(picker.childNodes.some(opt=>opt.value==='date'));
 assert.ok(!app.entryNode('review-move-'+tomorrow.id).childNodes.some(opt=>opt.value==='date'));
 app.reviewMove(capture.id,'date');
 const fieldId='file-date-day-'+capture.id,formId='file-date-form-'+capture.id;
 assert.equal(app.entryNode(fieldId).focused,true);
 app.setField(fieldId,'2026-12-10');
 app.entryNode(formId).childNodes.find(n=>n.className==='actions').childNodes.find(n=>n.textContent==='Cancel').onclick();
 assert.equal(picker.focused,true);assert.deepEqual(app.writes,[]);
 app.reviewMove(capture.id,'date');
 app.setField(fieldId,'2026-12-10');
 app.entryNode(formId).onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored(),[{...capture,bucket:'short',kind:'date',due:'2026-12-10'},next,tomorrow,...picks]);
 assert.deepEqual(app.writes,['quick-capture-v1']);
 assert.equal(app.heading(),'Today');
 assert.equal(app.review().open,true);
 assert.ok(app.reviewTitles().includes(next.text));
 assert.ok(!app.reviewTitles().includes(capture.text));
 assert.ok(app.nodes('h4').includes('Next 7 days'));
 assert.equal(app.entryNode('review-receipt').textContent,'Saved as an important date.');
});
test('filing the last note from Today focuses the receipt, while save failure keeps the original',()=>{
 const task=row('Call for appointment');
 const open=(app)=>{app.reviewMove(task.id,'date');app.setField('file-date-day-'+task.id,today);return app.entryNode('file-date-form-'+task.id)};
 const done=load([task]);open(done).onsubmit({preventDefault(){}});
 assert.equal(done.review(),undefined);
 const receipt=done.entryNode('review-receipt');
 assert.ok(receipt.focused);assert.match(receipt.textContent,/Saved as an important date/);
 const failed=load([task],{failPrimary:true});const form=open(failed);form.onsubmit({preventDefault(){}});
 assert.equal(failed.entryNode(form.id),form);
 assert.match(failed.status(),/unchanged/);
 assert.deepEqual(failed.stored(),[task]);assert.deepEqual(failed.writes,[]);
});

test('Search ranks exact titles and phrases before scattered words or supporting fields',()=>{
 const data=[
  row('new scattered',{text:'Paper notes about a model',created:60}),
  row('new cue',{text:'Gather supplies',bucket:'short',firstStep:'Open the paper model instructions',created:50}),
  row('new goal',{text:'Weekend project',bucket:'long',nextStep:'Check the paper model instructions',created:40}),
  row('older phrase',{text:'Print the paper model instructions',created:20}),
  row('old exact',{text:'Páper model',created:10}),
  row('unrelated',{text:'Order paper supplies',created:80})
 ];
 const app=load(data);app.tab('Search');app.search('  PAPER   model ');
 assert.deepEqual(app.cardTitles(),['Páper model','Print the paper model instructions','Paper notes about a model','Gather supplies','Weekend project']);
 app.filterSearch('goal');assert.deepEqual(app.cardTitles(),['Weekend project']);
 app.filterSearch('all');app.search('model paper');
 assert.deepEqual(app.cardTitles(),['Paper notes about a model','Print the paper model instructions','Páper model','Gather supplies','Weekend project']);
 assert.deepEqual(app.writes,[]);
});

test('long goal lists offer an explicit jump to a chosen card without changing orders, previews or plans',()=>{
 const goals=Array.from({length:6},(_,i)=>row('Goal '+i,{bucket:'long',nextStep:'Step '+i,...(i===4?{hideGoalPreview:true}:{})}));
 const data=[...goals,row('Task',{bucket:'short',plannedFor:today,goalId:'Goal 4'})];
 const app=load(data);app.tab('Long-term · 6');
 const form=app.entryNode('goal-jump'),field=app.entryNode('goal-jump-pick'),button=app.entryNode('goal-jump-go');
 assert.ok(form&&field&&button);
 assert.equal(button.disabled,true);
 assert.deepEqual(field.childNodes.map(n=>n.value),['',...goals.map(e=>e.id)]);
 field.value='Goal 4';field.onchange();
 assert.equal(button.disabled,false);assert.equal(app.focused('entry-Goal 4'),false);
 form.onsubmit({preventDefault(){}});
 assert.equal(app.focused('entry-Goal 4'),true);assert.equal(field.value,'');assert.equal(button.disabled,true);
 assert.deepEqual(app.cardTitles(),goals.map(e=>e.text));
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
 app.tab('Today');assert.ok(!app.cardTitles().includes('Goal 4'));
 assert.equal(app.nodes('h3')[0],'My priorities · 1/3');
});
test('a small Long-term list has no jump control and completed goals are not listed',()=>{
 const data=Array.from({length:4},(_,i)=>row('Goal '+i,{bucket:'long'}));
 const app=load([...data,row('Finished goal',{bucket:'long',done:true})]);app.tab('Long-term · 4');
 assert.equal(app.entryNode('goal-jump'),undefined);assert.deepEqual(app.cardTitles(),data.map(e=>e.text));
});

test('stale Remove from Today cannot add a priority to the new day or erase a capture draft',()=>{
 const now=[2026,11,9,23,59], task=row('Call the shop',{plannedFor:today}), next=row('Submit paperwork',{plannedFor:'2026-12-10',due:'2026-12-10'});
 const data=[task,next],app=load(data,{now});
 app.typeDraft('Unfinished thought');const before=app.writes.length;
 now.splice(0,5,2026,11,10,0,1);
 app.clickInPriority(task.text,'Remove from Today');
 assert.deepEqual(app.stored(),data);
 assert.equal(app.writes.length,before);
 assert.deepEqual(app.order(),[next.text]);
 assert.match(app.status(),/new day/i);
 assert.equal(app.draft(),'Unfinished thought');
});
test('stale add controls on Today and Inbox must be selected again after midnight',()=>{
 for(const inbox of [false,true]){
  const now=[2026,11,9,23,59],task=row('File form',inbox?{}:{bucket:'short',due:today}),app=load([task],{now});
  if(inbox)app.tab('Inbox · 1');
  now.splice(0,5,2026,11,10,0,1);
  app.click('Add to Today');
  assert.deepEqual(app.writes,[]);
  assert.match(app.status(),/new day/i);
  app.click('Add to Today');
  assert.equal(app.stored()[0].plannedFor,'2026-12-10');
 }
});
test('stale priority order and goal action controls never write the new plan',()=>{
 const now=[2026,11,9,23,59],older=row('Old first',{plannedFor:today}),
 both=row('On both days',{plannedFor:today,extraPlanFor:'2026-12-10'}),
 newer=row('New first',{plannedFor:'2026-12-10',todayRank:0}),goal=row('Garden',{bucket:'long',nextStep:'Test soil'});
 const data=[older,both,newer,goal],app=load(data,{now});
 now.splice(0,5,2026,11,10,0,1);
 app.clickInPriority(both.text,'Put first');
 assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),data);
 now.splice(0,5,2026,11,9,23,59);
 const second=load(data,{now});now.splice(0,5,2026,11,10,0,1);
 second.click('Add next step to Today');
 assert.deepEqual(second.writes,[]);assert.deepEqual(second.stored(),data);
});

test('quick capture through evening planning: only a confirmed choice becomes tomorrow’s priority',()=>{
 const app=load([row('Legacy thought')]);
 app.capture('Book an oil change');
 const task=app.stored().find(e=>e.text==='Book an oil change');
 assert.ok(task);
 app.tab('Inbox · 2');
 const card=app.entryNode('entry-'+task.id);
 const pick=card.childNodes.flatMap(n=>n.childNodes).find(n=>n.textContent==='Add to Today');
 pick.onclick();
 app.tab('Today');
 assert.deepEqual(app.order(),[task.text]);
 const before=app.stored(),writes=app.writes.length;
 app.chooseTomorrow(task.id);
 assert.deepEqual(app.stored(),before);
 assert.equal(app.writes.length,writes);
 app.chooseTomorrow('Legacy thought');
 app.submitTomorrow();
 assert.deepEqual(app.order(),[task.text]);
 assert.deepEqual(load(app.stored(),{now:[2026,11,10,8]}).order(),['Legacy thought']);
});

test('an unconfirmed tomorrow choice cannot enter Today after midnight',()=>{
 const now=[2026,11,9,23,59],data=[row('Pick later')],app=load(data,{now});
 app.chooseTomorrow('Pick later');
 now.splice(0,5,2026,11,10,0,5);
 app.submitTomorrow();
 assert.deepEqual(app.stored(),data);
 assert.deepEqual(app.writes,[]);
 assert.match(app.status(),/date changed/i);
});

test('tomorrow labels distinguish repeated task titles without changing unique names or either plan',()=>{
 const day='2026-12-10', goal=row('Car care',{bucket:'long'});
 const dated=row('dated',{text:'Call shop',bucket:'short',due:day,created:3,plannedFor:today});
 const linked=row('linked',{text:'Call shop',bucket:'short',goalId:goal.id,created:2});
 const inbox=row('inbox',{text:'Call shop',created:1}), other=row('Read manual');
 const rows=[goal,dated,linked,inbox,other],app=load(rows);
 const options=app.entryNode('tomorrow-pick').childNodes.map(n=>n.textContent);
 assert.ok(options.some(label=>label.includes('Due')&&label.endsWith('Call shop')));
 assert.ok(options.some(label=>label.includes('Car care')&&label.endsWith('Call shop')));
 assert.ok(options.some(label=>label.includes('Inbox')&&label.endsWith('Call shop')));
 assert.ok(options.includes(other.text));
 assert.deepEqual(app.stored(),rows);
 app.chooseTomorrow(linked.id);assert.deepEqual(app.writes,[]);
 app.submitTomorrow();
 assert.deepEqual(app.order(),[dated.text]);
 assert.equal(app.stored().find(e=>e.id===linked.id).plannedFor,day);
 assert.ok(app.nodes('button').some(label=>label.startsWith('Remove ')&&label.includes('Car care')));
});

test('tomorrow labels for otherwise identical visible choices are unique',()=>{
 const prefix='Very long shared task '.repeat(6);
 const data=[row('one',{text:prefix+' first'}),row('two',{text:prefix+' second'}),row('three',{text:prefix.toUpperCase()+' third',created:1})];
 const app=load(data);
 const options=app.entryNode('tomorrow-pick').childNodes.slice(1).map(n=>n.textContent.toLowerCase());
 assert.equal(new Set(options).size,3);
 assert.ok(options.every(label=>label.includes('inbox')));
 assert.deepEqual(app.writes,[]);
});

test('Short-term edits the upcoming yearly date, not its historical starting year',()=>{
 const event=row('Annual visit',{bucket:'short',kind:'date',due:'2018-12-14',repeatYearly:true});
 const original=[event,...active(1)];
 const app=load(original);
 app.tab('Short-term · 1');app.shortFilter('event');
 const input=app.entryNode('entry-Annual visit').childNodes.flatMap(n=>n.childNodes).find(n=>n.tag==='input'&&n.type==='date');
 assert.equal(input.value,'2026-12-14');
 input.onchange();assert.deepEqual(app.writes,[]);
 input.value='2026-12-17';input.onchange();
 assert.deepEqual(app.stored(),[{...event,due:'2026-12-17'},original[1]]);
 assert.ok(app.nodes('div').some(text=>text?.includes('Dec 17')&&text?.includes('Repeats yearly')));
});

test('Short-term restores the visible date when an invalid edit or failed write occurs',()=>{
 const event=row('Anniversary',{bucket:'short',kind:'date',due:'2018-12-14',repeatYearly:true});
 const app=load([event],{failPrimary:true});app.tab('Short-term · 1');app.shortFilter('event');
 const card=app.entryNode('entry-Anniversary');
 const input=card.childNodes.flatMap(n=>n.childNodes).find(n=>n.tag==='input'&&n.type==='date');
 for(const date of ['', '2026-12-18']){
  input.value=date;input.onchange();
  assert.equal(input.value,'2026-12-14');
  assert.deepEqual(app.stored(),[event]);
  assert.deepEqual(app.writes,[]);
 }
 assert.match(app.status(),/original date is unchanged/);
});

test('Done and Search preview the next date of an archived yearly item before restoring it',()=>{
 const recurring=row('Garden anniversary',{bucket:'short',kind:'date',due:'2018-12-08',repeatYearly:true,done:true});
 const oneOff=row('Old reception',{bucket:'short',kind:'date',due:'2019-12-09',done:true});
 const rows=[recurring,oneOff,...active(2)],app=load(rows);
 app.tab('Search');app.search('Garden anniversary');
 assert.ok(app.nodes('div').includes('Archived yearly date · Next if restored: Wed, Dec 8, 2027'));
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
 app.click('Open item');
 const card=app.entryNode('entry-Garden anniversary');
 assert.ok(card.childNodes.some(n=>n.textContent==='Archived yearly date · Next if restored: Wed, Dec 8, 2027'));
 const other=app.entryNode('entry-Old reception');
 assert.ok(other.childNodes.some(n=>n.textContent?.startsWith('Archived date · ')&&n.textContent?.includes('2019')));
 app.clickInPriority('Garden anniversary','Restore');
 assert.match(app.status(),/Restored yearly date for Wed, Dec 8, 2027/);
 assert.deepEqual(app.stored(),[{...recurring,done:false},...rows.slice(1)]);
 app.tab('Today');assert.deepEqual(app.order(),['priority0','priority1']);
});

test('an archived leap-day preview skips common years and does not rewrite the original rule',()=>{
 const leap=row('Leap day',{bucket:'short',kind:'date',due:'2024-02-29',repeatYearly:true,done:true});
 const app=load([leap]);app.tab('Done · 1');
 assert.ok(app.nodes('div').includes('Archived yearly date · Next if restored: Tue, Feb 29, 2028'));
 assert.deepEqual(app.stored(),[leap]);assert.deepEqual(app.writes,[]);
});

test('an oversized single capture stays intact and recoverable until shortened',()=>{
 const existing=[row('Existing')],sharedStore=new Map([['quick-capture-v1',JSON.stringify(existing)]]);
 const long='x'.repeat(4001),app=load(existing,{sharedStore});
 app.typeDraft(long);app.capture(long);
 assert.deepEqual(app.stored(),existing);
 assert.equal(app.draft(),long);
 assert.equal(app.captureOpen(),true);
 assert.match(app.status(),/4,000 characters/);
 const reopened=load(existing,{sharedStore});
 assert.equal(reopened.draft(),long);
 const shortened=long.slice(0,-1);
 reopened.typeDraft(shortened);reopened.capture(shortened);
 assert.equal(reopened.stored()[0].text,shortened);
 assert.equal(load(existing,{sharedStore}).draft(),'');
});

test('a long multiline capture can be saved as separate entries if each fits',()=>{
 const lines=['A'.repeat(2500),'B'.repeat(2500)];
 const app=load([]);app.jumpToCapture();app.typeDraft(lines.join('\n'));
 assert.equal(app.batchButtonVisible(),true);
 app.batchOpen();assert.deepEqual(app.batchLines(),lines);
 app.batchSave();assert.deepEqual(app.stored().map(e=>e.text),lines);
 assert.equal(app.draft(),'');
});

test('a thought can be saved directly to Ideas from Short-term without moving lists or plans',()=>{
 const initial=[row('Current task',{bucket:'short',plannedFor:today})],app=load(initial);
 app.tab('Short-term · 1');app.jumpToCapture();
 assert.equal(app.captureSubmit(),'Save to Inbox');
 assert.equal(app.ideaCaptureVisible(),false);
 app.typeDraft('A thought worth keeping');
 assert.equal(app.ideaCaptureVisible(),true);
 app.captureIdea();
 assert.equal(app.heading(),'Short-term');
 assert.equal(app.draft(),'');assert.equal(app.captureOpen(),false);
 assert.equal(app.stored()[0].text,'A thought worth keeping');
 assert.equal(app.stored()[0].bucket,'ideas');
 assert.deepEqual(app.stored()[1],initial[0]);
});

test('a recovered Idea draft can still go to Ideas without navigating from Today',()=>{
 const sharedStore=new Map([['quick-capture-v1','[]']]);
 const initial=load([],{sharedStore});initial.tab('Inbox · 0');initial.click('Ideas · 0');initial.jumpToCapture();
 initial.typeDraft('Save as a thought tomorrow');
 assert.equal(initial.captureSubmit(),'Save to Ideas');
 assert.equal(initial.ideaCaptureVisible(),false);
 const reopened=load([],{sharedStore});reopened.jumpToCapture();
 assert.equal(reopened.captureSubmit(),'Save to Inbox');assert.equal(reopened.ideaCaptureVisible(),true);
 reopened.captureIdea();assert.equal(reopened.stored()[0].bucket,'ideas');assert.equal(reopened.heading(),'Today');
});

test('the direct Ideas action keeps the draft if storage is unavailable',()=>{
 const task=row('Existing');
 const app=load([task],{failPrimary:true});
 app.jumpToCapture();app.typeDraft('Keep this draft');app.captureIdea();
 assert.deepEqual(app.stored(),[task]);
 assert.equal(app.draft(),'Keep this draft');assert.equal(app.captureOpen(),true);
 assert.match(app.status(),/couldn.t save/i);
});

test('Ideas shows a compact preview for a long note while short thoughts remain one glance',()=>{
 const title='Plans for a folding paper skyline';
 const long=row('long-note',{text:title+'\n'+('to test several cardboard materials. '.repeat(18))+'END',bucket:'ideas'});
 const short=row('short-note',{text:'Try blue paper',bucket:'ideas'});
 const app=load([long,short]);app.tab('Inbox · 0');app.click('Ideas · 2');
 assert.deepEqual(app.cardTitles(),[title+' …',short.text]);
 assert.equal(app.nodes('button').filter(x=>x==='Read full note').length,1);
 app.click('Read full note');assert.deepEqual(app.cardTitles(),[long.text,short.text]);
 app.click('Show less');assert.deepEqual(app.cardTitles(),[title+' …',short.text]);
 assert.deepEqual(app.stored(),[long,short]);assert.deepEqual(app.writes,[]);
});

test('opening a long searched idea expands just that original note, including a matching detail near the end',()=>{
 const long=row('long-note',{text:'Workshop plan for winter weekends\n'+('some context '.repeat(35))+'rare cardboard',bucket:'ideas'});
 const other=row('other-note',{text:'Another idea for a different project\n'+('keep this compact '.repeat(28)),bucket:'ideas'});
 const app=load([long,other]);app.tab('Search');app.filterSearch('idea');app.search('rare cardboard');
 assert.match(app.cardTitles()[0],/^… .*rare cardboard$/);
 assert.ok(app.cardTitles()[0].length<=184);
 app.click('Open item');
 assert.equal(app.heading(),'Ideas');assert.equal(app.focused('entry-long-note'),true);
 assert.deepEqual(app.cardTitles(),[long.text,'Another idea for a different project …']);
 assert.ok(app.nodes('button').includes('Show less'));
 app.tab('Search');assert.equal(app.searchQueryValue(),'rare cardboard');
 assert.deepEqual(app.stored(),[long,other]);assert.deepEqual(app.writes,[]);
});

test('search browse keeps long results compact and the next legacy item visible',()=>{
 const long=row('long',{text:'Sketch a modular folding desk\n'+'one longer thought '.repeat(110),bucket:'ideas',created:2});
 const short=row('short',{text:'A smaller thought',bucket:'ideas',created:1});
 const app=load([long,short]);app.tab('Search');app.filterSearch('idea');
 assert.deepEqual(app.cardTitles(),['Sketch a modular folding desk …',short.text]);
 assert.deepEqual(app.stored(),[long,short]);assert.deepEqual(app.writes,[]);
});

test('search shows original accent spelling around a match inside a long task',()=>{
 const long=row('long',{text:'Long maintenance task\n'+('🧰 Gather the materials first. '.repeat(20))+'Check the cafe\u0301 receipt here. '+('Later notes. '.repeat(22)),bucket:'short'});
 const app=load([long]);app.tab('Search');app.search('cafe receipt');
 const [snippet]=app.cardTitles();
 assert.match(snippet,/^… .*cafe\u0301 receipt.* …$/u);
 assert.ok(snippet.match(/\P{M}\p{M}*|\p{M}+/gu).length<=184);
 app.click('Open item');assert.deepEqual(app.cardTitles(),[long.text]);assert.deepEqual(app.writes,[]);
});

test('a match only in a goal next step keeps the goal opening in view',()=>{
 const long=row('long',{text:'Make a seasonal planting plan\n'+'Think about the layout. '.repeat(16),bucket:'long',nextStep:'Photograph the trellis'});
 const app=load([long]);app.tab('Search');app.search('trellis');
 assert.deepEqual(app.cardTitles(),['Make a seasonal planting plan …']);
 assert.ok(app.nodes('div').includes('Next: Photograph the trellis'));
 assert.deepEqual(app.writes,[]);
});

test('back to results restores the same result even when another has the same text',()=>{
 const rows=[row('a',{text:'Plan shelving',created:6,bucket:'ideas'}),row('b',{text:'Plan shelving',created:5,bucket:'ideas'})];
 const app=load(rows);app.tab('Search');app.filterSearch('idea');app.search('shelving');
 const button=app.entryNode('search-result-b');
 assert.ok(button);button.onclick();
 assert.equal(app.heading(),'Ideas');
 assert.equal(app.entryNode('entry-b').childNodes[0].textContent,'Back to results');
 assert.equal(app.entryNode('entry-a').childNodes[0].textContent,'Plan shelving');
 app.click('Back to results');
 assert.equal(app.heading(),'Search');assert.equal(app.searchQueryValue(),'shelving');assert.equal(app.searchFilterValue(),'idea');
 assert.equal(app.focused('search-result-b'),true);assert.equal(app.focused('search-result-a'),false);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});

test('an archived result that leaves the active filter can still return to Search',()=>{
 const idea=row('paper',{text:'Paper glider',bucket:'ideas'});
 const app=load([idea]);app.tab('Search');app.filterSearch('idea');app.search('glider');
 app.click('Open item');app.click('Archive idea');app.click('Back to results');
 assert.equal(app.heading(),'Search');assert.equal(app.searchFilterValue(),'idea');
 assert.equal(app.searchQueryValue(),'glider');assert.equal(app.focused('search-query'),true);
 assert.deepEqual(app.cardTitles(),[]);assert.deepEqual(app.stored(),[{...idea,done:true}]);
});

test('choosing an unrelated tab drops the return shortcut',()=>{
 const task=row('pick',{text:'Pick a sample',bucket:'short'});
 const app=load([task]);app.tab('Search');app.search('sample');app.click('Open item');
 assert.ok(app.nodes('button').includes('Back to results'));
 app.tab('Today');app.tab('Short-term · 1');
 assert.ok(!app.nodes('button').includes('Back to results'));
 app.tab('Search');
 assert.equal(app.focused('search-query'),true);assert.equal(app.searchQueryValue(),'sample');
 assert.deepEqual(app.writes,[]);
});

test('Today Inbox review can preview a tomorrow deadline but only save changes after confirmation',()=>{
 const item=row('paper',{text:'Test the folding display'}),app=load([item]);
 const review=app.review();review.open=true;review.ontoggle();
 app.openInboxDeadline(item.id);
 app.click('Tomorrow');
 assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),[item]);
 app.saveInboxDeadline(item.id);
 assert.deepEqual(app.stored(),[{...item,due:'2026-12-10'}]);
 assert.ok(app.nodes('h4').includes('Next 7 days'));
 assert.ok(app.nodes('button').some(x=>x.startsWith('Due tomorrow')));
 assert.ok(app.nodes('h3').includes('My priorities · 0/3'));
});

test('deadline shortcuts use the current local day when selected after midnight and can be canceled',()=>{
 const item=row('paper',{bucket:'short',due:'2026-12-12'}),now=[2026,11,9,23,59],app=load([item],{now});
 app.tab('Short-term · 1');app.openShortDeadline(item.id);
 now[2]=10;now[3]=0;
 app.click('Today');assert.equal(app.entryNode('short-deadline-day-paper').value,'2026-12-10');
 app.click('Cancel');assert.deepEqual(app.stored(),[item]);assert.deepEqual(app.writes,[]);
 app.openShortDeadline(item.id);app.click('Today');app.saveShortDeadline(item.id);
 assert.deepEqual(app.stored(),[{...item,due:'2026-12-10'}]);
});

test('using a deadline shortcut preserves the existing date if storage cannot save',()=>{
 const item=row('paper',{bucket:'short',due:'2026-12-12'}),app=load([item],{failPrimary:true});
 app.tab('Short-term · 1');app.openShortDeadline(item.id);app.click('Today');app.saveShortDeadline(item.id);
 assert.deepEqual(app.stored(),[item]);assert.deepEqual(app.writes,[]);
 assert.equal(app.entryNode('short-deadline-day-paper').value,today);
 assert.match(app.status(),/original date is unchanged/);
});

test('a busy Today folds only extra goal previews, leaving deadlines, priorities and planning in place',()=>{
 const goals=Array.from({length:6},(_,i)=>row('Goal '+i,{bucket:'long',nextStep:'Action '+i,...(i===1?{hideGoalPreview:true}:{})}));
 const data=[row('Call the shop',{plannedFor:today}),row('Return the filter',{due:today}),...goals];
 const app=load(data),sections=app.todaySections(),goalsSection=sections.find(s=>s.childNodes[0].textContent==='Long-term goals');
 assert.deepEqual(sections.map(s=>s.childNodes[0].textContent),['My priorities · 1/3','Deadlines & dates','Long-term goals','Plan & review']);
 assert.ok(app.nodes('h4').includes('Due today'));
 assert.deepEqual(goalsSection.childNodes.filter(n=>n.tag==='article').map(n=>n.childNodes[0].textContent),['Goal 0','Goal 2','Goal 3']);
 const panel=app.entryNode('extra-goals-today');
 assert.equal(panel.open,false);assert.equal(panel.childNodes[0].textContent,'Show 2 more goals');
 assert.equal(panel.childNodes.filter(n=>n.tag==='article').length,0);
 panel.open=true;panel.ontoggle();
 assert.deepEqual(panel.childNodes.filter(n=>n.tag==='article').map(n=>n.childNodes[0].textContent),['Goal 4','Goal 5']);
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
});

test('extra goal previews stay open across same-day actions and reset the next day',()=>{
 const now=[2026,11,9,12],data=Array.from({length:5},(_,i)=>row('Goal '+i,{bucket:'long',nextStep:'Do action '+i}));
 const app=load(data,{now}),panel=app.entryNode('extra-goals-today');
 panel.open=true;panel.ontoggle();
 app.clickInPriority('Goal 4','Add next step to Today');
 assert.equal(app.entryNode('extra-goals-today').open,true);
 assert.ok(app.nodes('h3').includes('My priorities · 1/3'));
 now[2]=10;app.tab('Today');
 assert.equal(app.entryNode('extra-goals-today').open,false);
 assert.ok(app.nodes('h3').includes('My priorities · 0/3'));
 assert.equal(app.stored().filter(e=>e.bucket==='long').length,5);
});

test('four or fewer visible goals do not add a More goals control',()=>{
 const initial=Array.from({length:6},(_,i)=>row('Goal '+i,{bucket:'long',hideGoalPreview:i>=4}));
 const app=load(initial);
 assert.equal(app.entryNode('extra-goals-today'),undefined);
 assert.deepEqual(app.cardTitles(),['Goal 0','Goal 1','Goal 2','Goal 3']);
 assert.deepEqual(app.writes,[]);
});

test('a picked goal preview can come first without moving goals, plans, or deadlines',()=>{
 const plans=[row('Today task',{plannedFor:today,due:today}),row('Tomorrow task',{plannedFor:'2026-12-10'})];
 const goals=Array.from({length:5},(_,i)=>row('Goal '+i,{bucket:'long',nextStep:'Action '+i}));
 const app=load([...plans,...goals]);app.tab('Long-term · 5');
 app.clickInPriority('Goal 4','Show first on Today');
 assert.deepEqual(app.cardTitles(),goals.map(g=>g.text));
 const stored=app.stored();
 assert.deepEqual(stored.slice(0,2),plans);assert.deepEqual(stored.slice(2),[...goals.slice(0,4),{...goals[4],showGoalFirst:true}]);
 const fresh=load(stored),section=fresh.todaySections().find(x=>x.childNodes[0].textContent==='Long-term goals');
 assert.equal(section.childNodes[1].childNodes[0].textContent,'Goal 4');
 assert.ok(fresh.nodes('h3').includes('My priorities · 1/3'));assert.ok(fresh.nodes('h4').includes('Due today'));
 assert.deepEqual(fresh.writes,[]);
});

test('choosing a different first goal replaces the preference and normal order can be restored',()=>{
 const a=row('Old favorite',{bucket:'long',showGoalFirst:true}),b=row('New favorite',{bucket:'long'}),hidden=row('Hidden',{bucket:'long',hideGoalPreview:true});
 const app=load([a,b,hidden]);app.tab('Long-term · 3');
 assert.equal(app.entryNode('goal-first-Hidden'),undefined);
 app.clickInPriority(b.text,'Show first on Today');
 assert.deepEqual(app.stored(),[{...a,showGoalFirst:undefined},{...b,showGoalFirst:true},hidden].map(x=>JSON.parse(JSON.stringify(x))));
 app.clickInPriority(b.text,'Use normal order');
 assert.deepEqual(app.stored(),[row('Old favorite',{bucket:'long'}),b,hidden]);
});

test('a failed preview preference save keeps the prior first goal',()=>{
 const a=row('First',{bucket:'long',showGoalFirst:true}),b=row('Keep second',{bucket:'long'});
 const app=load([a,b],{failPrimary:true});app.tab('Long-term · 2');app.clickInPriority(b.text,'Show first on Today');
 assert.match(app.status(),/couldn.t save/i);assert.deepEqual(app.stored(),[a,b]);assert.deepEqual(app.writes,[]);
});

test('correcting a capture from Review Inbox stays on Today and keeps both plans and its deadline',()=>{
 const picked=row('Today choice',{plannedFor:today}),tomorrow='2026-12-10';
 const task=row('phone',{text:'Call the sale shop',plannedFor:tomorrow,due:tomorrow,firstStep:'Find their number'});
 const app=load([picked,task]),review=app.review();
 review.open=true;review.ontoggle();
 app.clickReviewButton('Edit');
 assert.equal(app.entryNode('edit-phone').value,task.text);
 app.setField('edit-phone','Call the sail shop');app.submitEntryEdit(task.id);
 assert.deepEqual(app.stored(),[picked,{...task,text:'Call the sail shop'}]);
 assert.equal(app.heading(),'Today');assert.equal(app.review().open,true);
 assert.equal(app.focused('review-entry-phone'),true);
 assert.deepEqual(app.order(),['Today choice']);assert.ok(app.nodes('button').some(s=>s.startsWith('Due tomorrow')));
});

test('canceling the Inbox review editor leaves the saved capture untouched',()=>{
 const task=row('keep',{text:'Keep this wording'}),app=load([task]);
 const review=app.review();review.open=true;review.ontoggle();
 app.clickReviewButton('Edit');app.setField('edit-keep','Not committed');app.clickReviewButton('Cancel');
 assert.deepEqual(app.reviewTitles(),[task.text]);assert.deepEqual(app.stored(),[task]);assert.deepEqual(app.writes,[]);
});

test('a failed edit in Inbox review leaves both the saved note and the unsaved correction',()=>{
 const task=row('keep',{text:'Keep this wording'}),app=load([task],{failPrimary:true});
 const review=app.review();review.open=true;review.ontoggle();
 app.clickReviewButton('Edit');app.setField('edit-keep','Not yet committed');app.submitEntryEdit(task.id);
 assert.deepEqual(app.stored(),[task]);assert.equal(app.entryNode('edit-keep').value,'Not yet committed');
 assert.match(app.status(),/couldn.t save this edit/i);
});

test('an already finished capture can be checked off in morning review without using a Today slot',()=>{
 const chosen=row('Today choice',{plannedFor:today});
 const item=row('finished-call',{text:'Call the print shop',plannedFor:'2026-12-10',due:'2026-12-10',firstStep:'Find their number'});
 const app=load([chosen,item]);const review=app.review();review.open=true;review.ontoggle();
 app.clickReviewButton('Mark done');
 assert.equal(app.heading(),'Today');assert.deepEqual(app.order(),[chosen.text]);
 assert.deepEqual(app.stored(),[chosen,{...item,done:true,completedOn:today,completedAt:+new Date(2026,11,9,12)}]);
 assert.ok(app.nodes('summary').includes('Completed today · 1'));assert.equal(app.undoVisible(),true);
 app.undo();
 assert.deepEqual(app.stored(),[chosen,item]);assert.equal(app.review().open,true);assert.deepEqual(app.reviewTitles(),[item.text]);
});

test('finishing a capture from a full review does not displace any of the chosen three',()=>{
 const planned=active(3),task=row('Unpicked but finished'),remaining=row('Still waiting');
 const app=load([...planned,task,remaining]),review=app.review();review.open=true;review.ontoggle();
 app.clickInPriority(task.text,'Mark done');
 assert.deepEqual(app.order(),planned.map(x=>x.text));assert.equal(app.review().open,true);
 assert.deepEqual(app.reviewTitles(),[remaining.text]);
 assert.equal(app.stored().find(e=>e.id===task.id).done,true);
});

test('a failed Inbox review completion does not remove the task or offer undo',()=>{
 const task=row('Still waiting'),app=load([task],{failPrimary:true});
 const review=app.review();review.open=true;review.ontoggle();app.clickReviewButton('Mark done');
 assert.deepEqual(app.stored(),[task]);assert.deepEqual(app.reviewTitles(),[task.text]);assert.equal(app.undoVisible(),false);
 assert.match(app.status(),/couldn.t mark this task done/i);
});

test('evening review separates the priorities I picked from other work completed today',()=>{
 const task=(id,extra={})=>row(id,{done:true,completedOn:today,...extra});
 const input=[task('Unexpected errand'),task('Priority using second plan',{plannedFor:yesterday,extraPlanFor:today}),task('Due today only',{due:today}),task('Priority using first plan',{plannedFor:today}),task('Done yesterday',{completedOn:yesterday}),task('Archived idea',{bucket:'ideas'})];
 const app=load(input),panel=app.entryNode('completed-today');
 assert.ok(panel);assert.equal(panel.childNodes[0].textContent,'Completed today · 4');
 panel.open=true;panel.ontoggle();
 const groups=panel.childNodes.filter(n=>n.tag==='h4'||n.tag==='ul').map(n=>n.tag==='h4'?n.textContent:n.childNodes.map(li=>li.textContent));
 assert.deepEqual(groups,['Today’s priorities',['Priority using second plan','Priority using first plan'],'Other completed tasks',['Unexpected errand','Due today only']]);
 assert.deepEqual(app.stored(),input);assert.deepEqual(app.writes,[]);
});

test('completing and undoing a priority updates the evening review without moving other work',()=>{
 const other=row('Unexpected errand',{done:true,completedOn:today}),planned=row('Picked task',{plannedFor:today});
 const app=load([other,planned]);
 const openReview=()=>{const panel=app.entryNode('completed-today');panel.open=true;panel.ontoggle();return panel};
 assert.equal(openReview().childNodes.filter(n=>n.tag==='h4').length,0);
 app.clickInPriority(planned.text,'Mark done');
 assert.deepEqual(openReview().childNodes.filter(n=>n.tag==='h4').map(n=>n.textContent),['Today’s priorities','Other completed tasks']);
 app.undo();
 const panel=openReview();
 assert.equal(panel.childNodes.filter(n=>n.tag==='h4').length,0);
 assert.deepEqual(panel.childNodes.find(n=>n.tag==='ul').childNodes.map(n=>n.textContent),[other.text]);
 assert.deepEqual(app.order(),[planned.text]);
});

test('an Inbox birthday can become a yearly date in one save without moving priorities',()=>{
 const capture=row('Birthday',{due:'2022-12-11'}),pick=row('Priority',{plannedFor:today}),app=load([capture,pick]);
 app.reviewMove(capture.id,'date');
 const form=app.entryNode('file-date-form-'+capture.id),repeat=app.entryNode('file-date-repeat-'+capture.id);
 assert.equal(repeat.checked,false);repeat.checked=true;repeat.onchange();
 assert.deepEqual(app.writes,[]);
 form.onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored(),[{...capture,bucket:'short',kind:'date',repeatYearly:true},pick]);
 assert.deepEqual(app.order(),[pick.text]);
 assert.ok(app.cardTitles().includes(capture.text));
 assert.ok(app.nodes('div').some(x=>x?.includes('Dec 11')&&x?.includes('Repeats yearly')));
});

test('the yearly date filing form warns only for leap day and preserves the draft if saving fails',()=>{
 const capture=row('Leap-day birthday'),app=load([capture],{failPrimary:true});
 app.reviewMove(capture.id,'date');
 const form=app.entryNode('file-date-form-'+capture.id),repeat=app.entryNode('file-date-repeat-'+capture.id),day=app.entryNode('file-date-day-'+capture.id);
 const hint=app.entryNode('file-date-leap-'+capture.id);
 day.value='2024-02-29';day.onchange();assert.equal(hint.hidden,true);
 repeat.checked=true;repeat.onchange();assert.equal(hint.hidden,false);
 form.onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored(),[capture]);assert.equal(repeat.checked,true);
 assert.equal(day.value,'2024-02-29');assert.equal(hint.hidden,false);
 day.value='2024-03-01';day.onchange();assert.equal(hint.hidden,true);
});

test('a canceled appointment can be archived from Today and restored without changing priorities',()=>{
 const appointment=row('Canceled appointment',{bucket:'short',kind:'date',due:today});
 const task=row('My task',{plannedFor:today,extraPlanFor:'2026-12-10'});
 const app=load([appointment,task]);const editor='today-date-edit-'+appointment.id;
 assert.ok(!app.entryNode('today-date-archive-'+appointment.id));
 app.entryNode(editor).onclick();
 app.setField('today-date-value-'+appointment.id,'2026-12-10');
 app.entryNode('today-date-archive-'+appointment.id).onclick();
 assert.deepEqual(app.stored(),[{...appointment,done:true},task]);
 assert.equal(app.heading(),'Today');assert.deepEqual(app.order(),[task.text]);
 assert.equal(app.undoVisible(),true);
 assert.ok(!app.nodes('summary').some(x=>x.startsWith('Completed today')));
 app.undo();assert.deepEqual(app.stored(),[appointment,task]);
 assert.ok(app.entryNode(editor));
});

test('the Today editor makes yearly archive scope explicit and preserves the date when storage fails',()=>{
 const birthday=row('Birthday',{bucket:'short',kind:'date',due:'2024-12-09',repeatYearly:true});
 const app=load([birthday],{failPrimary:true});app.entryNode('today-date-edit-Birthday').onclick();
 const archive=app.entryNode('today-date-archive-Birthday');
 assert.equal(archive.textContent,'Archive yearly date');
 archive.onclick();assert.deepEqual(app.stored(),[birthday]);assert.equal(app.undoVisible(),false);
 assert.match(app.status(),/couldn’t archive this date/i);
 assert.ok(app.entryNode('today-date-form-Birthday'));
});

test('moving an idea to Short-term opens precisely that saved task and keeps Search return',()=>{
 const match=row('saved',{text:'Shelf brackets',bucket:'ideas',firstStep:'Measure the wall'}),other=row('other',{text:'Shelf brackets',bucket:'ideas'}),picked=row('Pick',{plannedFor:today});
 const app=load([match,other,picked]);app.tab('Search');app.filterSearch('idea');app.search('brackets');
 app.entryNode('search-result-saved').onclick();
 const picker=app.entryNode('entry-saved').childNodes.find(n=>n.className==='actions').childNodes.find(n=>n.tag==='select');
 assert.equal(picker.childNodes.find(n=>n.value==='short').textContent,'Short-term (open task)');
 picker.value='short';picker.onchange();
 assert.equal(app.heading(),'Short-term');assert.equal(app.focused('entry-saved'),true);
 assert.deepEqual(app.cardTitles(),[match.text]);
 assert.deepEqual(app.stored(),[{...match,bucket:'short',plannedFor:''},other,picked]);
 app.click('Back to results');assert.equal(app.searchFilterValue(),'idea');assert.equal(app.searchQueryValue(),'brackets');assert.deepEqual(app.cardTitles(),[other.text]);
});

test('a failed move to Short-term keeps the idea and leaves the picker in Ideas',()=>{
 const idea=row('Keep me',{bucket:'ideas'}),app=load([idea],{failPrimary:true});app.tab('Inbox · 0');app.click('Ideas · 1');app.moveTo('short');
 assert.equal(app.heading(),'Ideas');assert.deepEqual(app.stored(),[idea]);assert.equal(app.writes.length,0);
 assert.match(app.status(),/idea is unchanged/);
});

test('long Short-term notes start compact without changing saved text, dates, or priority choices',()=>{
 const long=row('large',{bucket:'short',text:'Buy shelf brackets for the storage room\n'+'Measurements from the back wall. '.repeat(35),due:today,plannedFor:today});
 const small=row('Tidy shelf',{bucket:'short'});
 const app=load([long,small]);app.tab('Short-term · 2');
 assert.deepEqual(app.cardTitles(),['Buy shelf brackets for the storage room …',small.text]);
 app.click('Read full note');assert.deepEqual(app.cardTitles(),[long.text,small.text]);
 app.click('Show less');assert.deepEqual(app.cardTitles(),['Buy shelf brackets for the storage room …',small.text]);
 assert.deepEqual(app.stored(),[long,small]);assert.deepEqual(app.writes,[]);
});

test('opening a long task from Search opens the full note without expanding other tasks',()=>{
 const task=(id,opening)=>row(id,{bucket:'short',text:opening+'\n'+'Notes about the size. '.repeat(22)+id});
 const a=task('maple','Buy timber'),b=task('pine','Buy wood stain for the hallway shelves'),app=load([a,b]);
 app.tab('Search');app.search('maple');app.entryNode('search-result-maple').onclick();
 assert.deepEqual(app.cardTitles(),[a.text,'Buy wood stain for the hallway shelves …']);
 assert.equal(app.focused('entry-maple'),true);
 app.click('Back to results');assert.equal(app.searchQueryValue(),'maple');
 assert.deepEqual(app.writes,[]);
});

test('Short-term completion focuses nearby Undo without scrolling and Undo returns to the task',()=>{
 const task=row('Shelf brackets',{bucket:'short',plannedFor:today}),other=row('Another job',{bucket:'short'});
 const app=load([task,other]);app.tab('Short-term · 2');app.clickInPriority(task.text,'Mark done');
 assert.equal(app.undoControl().className,'short-undo-sticky');
 assert.equal(app.undoControl().focusOptions?.preventScroll,true);
 assert.ok(app.undoVisible());assert.deepEqual(app.cardTitles(),[other.text]);
 app.undo();assert.equal(app.focused('entry-Shelf brackets'),true);assert.deepEqual(app.stored(),[task,other]);
 assert.equal(app.undoVisible(),false);
});

test('the Short-term Undo layout does not change Today or change the active Short-term filter',()=>{
 const due=row('Dated task',{bucket:'short',due:today}),other=row('No date',{bucket:'short'});
 const app=load([due,other]);app.tab('Short-term · 2');app.shortFilter('deadline');app.click('Mark done');
 assert.equal(app.shortFilterValue(),'deadline');
 app.tab('Today');assert.notEqual(app.undoControl().className,'short-undo-sticky');
 app.tab('Short-term · 1');app.undo();assert.equal(app.shortFilterValue(),'deadline');
 assert.deepEqual(app.cardTitles(),[due.text]);assert.equal(app.focused('entry-Dated task'),true);
});

test('a staged deadline survives a trip to Search and does not save until confirmed',()=>{
 const task=row('Compare paint',{bucket:'short',due:today}),app=load([task]);
 app.openDeadline(task.id);const form=app.entryNode('deadline-edit-'+task.id);
 form.childNodes[0].childNodes.find(n=>n.textContent==='Tomorrow').onclick();
 assert.equal(app.deadlineValue(task.id),'2026-12-10');
 app.tab('Search');app.tab('Today');
 assert.deepEqual(app.stored(),[task]);assert.deepEqual(app.writes,[]);
 app.openDeadline(task.id);assert.equal(app.deadlineValue(task.id),'2026-12-10');
 app.saveDeadline(task.id);assert.equal(app.stored()[0].due,'2026-12-10');
});

test('cancelling a restored manual deadline draft discards it without changing the deadline',()=>{
 const task=row('Call the shop',{bucket:'short',due:today}),app=load([task]);
 const field='deadline-day-'+task.id;
 app.openDeadline(task.id);app.deadlineDate(task.id,'2026-12-18');app.entryNode(field).oninput();
 app.tab('Search');app.tab('Today');app.openDeadline(task.id);
 assert.equal(app.deadlineValue(task.id),'2026-12-18');
 app.click('Cancel');app.openDeadline(task.id);assert.equal(app.deadlineValue(task.id),today);
 assert.deepEqual(app.stored(),[task]);assert.deepEqual(app.writes,[]);
});

test('a goal next step can be picked directly from Long-term without planning the goal',()=>{
 const goal=row('Build a model',{bucket:'long',nextStep:'Cut the cardboard'});
 const tomorrow=row('Tomorrow task',{plannedFor:'2026-12-10'});
 const app=load([goal,tomorrow]);app.tab('Long-term · 1');
 app.setField('next-'+goal.id,'Cut the blue cardboard');
 app.click('Add next step to Today');
 assert.deepEqual(app.stored(),[goal,tomorrow]);
 assert.match(app.status(),/Save the edited next step/);
 app.setField('next-'+goal.id,goal.nextStep);
 app.click('Add next step to Today');
 const [action,...unchanged]=app.stored();
 assert.equal(action.goalId,goal.id);
 assert.equal(action.plannedFor,today);
 assert.deepEqual(unchanged,[goal,tomorrow]);
 assert.ok(app.nodes('p').includes('Next step is on Today.'));
 assert.ok(!app.nodes('button').includes('Add next step to Today'));
});

test('Long-term next-step planning keeps the cap and reuses the existing linked task',()=>{
 const goal=row('Build a model',{bucket:'long',nextStep:'Cut the cardboard'});
 const task=row(goal.nextStep,{bucket:'short',goalId:goal.id,goalStep:goal.nextStep,plannedFor:'2026-12-10',due:'2026-12-10'});
 const full=[goal,task,...active(3)];
 const blocked=load(full);blocked.tab('Long-term · 1');blocked.click('Add next step to Today');
 assert.deepEqual(blocked.stored(),full);
 assert.match(blocked.status(),/three priorities/);
 const app=load([goal,task]);app.tab('Long-term · 1');app.click('Add next step to Today');
 assert.equal(app.stored().length,2);
 assert.deepEqual(app.stored()[1],{...task,extraPlanFor:today});
});

test('search can browse only unfiled Inbox captures without narrowing Active tasks',()=>{
 const oldest=row('Shelf measurement',{created:1});
 const newer=row('Shelf photo',{created:2,plannedFor:today});
 const filed=row('Shelf brackets',{bucket:'short',created:3});
 const data=[oldest,newer,filed,row('Shelf idea',{bucket:'ideas',created:4}),row('Shelf note done',{done:true,created:5})];
 const app=load(data);app.tab('Search');
 assert.ok(app.nodes('option').includes('Inbox'));
 app.filterSearch('inbox');assert.deepEqual(app.cardTitles(),[newer.text,oldest.text]);
 app.search('measurement');assert.deepEqual(app.cardTitles(),[oldest.text]);
 app.click('Open item');assert.equal(app.heading(),'Inbox');
 app.click('Back to results');
 assert.equal(app.searchFilterValue(),'inbox');assert.equal(app.searchQueryValue(),'measurement');
 app.search('shelf');app.filterSearch('task');
 assert.deepEqual(app.cardTitles(),[filed.text,newer.text,oldest.text]);
 assert.deepEqual(app.writes,[]);
});

test('long overdue lists fold without hiding today or upcoming important dates',()=>{
 const overdue=Array.from({length:6},(_,i)=>row('Overdue task '+i,{bucket:'short',due:'2026-12-0'+(i+1)}));
 const due=row('Due now',{bucket:'short',due:today});
 const event=row('Important tomorrow',{bucket:'short',kind:'date',due:'2026-12-10'});
 const app=load([...overdue,due,event]);
 const panel=app.entryNode('extra-overdue-deadlines');
 assert.ok(panel);
 assert.equal(panel.open,false);
 assert.equal(panel.childNodes[0].textContent,'Show 3 more overdue tasks');
 assert.deepEqual(panel.childNodes.slice(1).map(card=>card.childNodes[0].textContent),overdue.slice(3).map(e=>e.text));
 assert.ok(app.nodes('h4').includes('Due today'));
 assert.ok(app.nodes('h4').includes('Next 7 days'));
 const parent=app.todaySections().find(n=>n.childNodes[0].textContent==='Deadlines & dates');
 assert.ok(parent.childNodes.some(n=>n.childNodes[0]?.textContent==='Next 7 days'&&n.childNodes[1]?.childNodes[0]?.textContent===event.text));
 panel.open=true;panel.ontoggle();app.tab('Search');app.tab('Today');
 assert.equal(app.entryNode('extra-overdue-deadlines').open,true);
 assert.deepEqual(app.writes,[]);
 const few=load(overdue.slice(0,5));
 assert.equal(few.entryNode('extra-overdue-deadlines'),undefined);
});

test('a goal step draft survives an in-app detour without changing Today until saved',()=>{
 const goal=row('Read the book',{bucket:'long',nextStep:'Find chapter one'});
 const tomorrow=row('Write a note',{plannedFor:'2026-12-10'});
 const app=load([goal,tomorrow]);app.tab('Long-term · 1');
 const field=app.goalStepField(goal.id);
 field.value='Read five pages';field.oninput?.();
 app.tab('Today');
 assert.ok(app.nodes('div').includes('Next: Find chapter one'));
 app.tab('Long-term · 1');assert.equal(app.goalStepField(goal.id).value,'Read five pages');
 assert.deepEqual(app.writes,[]);
 assert.equal(load(app.stored()).stored()[0].nextStep,goal.nextStep);
 app.click('Save next step');
 assert.deepEqual(app.stored(),[{...goal,nextStep:'Read five pages'},tomorrow]);
 app.tab('Today');assert.ok(app.nodes('div').includes('Next: Read five pages'));
});

test('discarding an unfinished goal step and a failed save leave the saved action alone',()=>{
 const goal=row('Read the book',{bucket:'long',nextStep:'Find chapter one'});
 const app=load([goal],{failPrimary:true});app.tab('Long-term · 1');
 let field=app.goalStepField(goal.id);
 field.value='';field.oninput?.();
 app.tab('Search');app.tab('Long-term · 1');
 assert.equal(app.goalStepField(goal.id).value,'');
 app.click('Save next step');
 assert.match(app.status(),/Couldn’t save/i);assert.deepEqual(app.stored(),[goal]);
 app.click('Discard next-step draft');
 assert.equal(app.goalStepField(goal.id).value,goal.nextStep);
 app.tab('Today');app.tab('Long-term · 1');
 assert.equal(app.goalStepField(goal.id).value,goal.nextStep);
});

test('whole-goal controls say what they affect and do not complete a linked step',()=>{
 const goal=row('Build a ramp',{bucket:'long',nextStep:'Measure the doorway'});
 const task=row(goal.nextStep,{bucket:'short',goalId:goal.id,goalStep:goal.nextStep});
 const app=load([goal,task]);app.tab('Long-term · 1');
 assert.ok(app.nodes('button').includes('Complete goal'));
 assert.ok(app.nodes('button').includes('Add next step to Today'));
 app.click('Add goal to Today');
 assert.ok(app.nodes('button').includes('Remove goal from Today'));
 assert.deepEqual(app.stored()[1],task);
 app.tab('Today');app.clickInPriority(goal.text,'Complete goal');
 assert.match(app.status(),/Goal completed/);
 assert.equal(app.stored()[0].done,true);
 assert.deepEqual(app.stored()[1],task);
 app.undo();
 assert.equal(app.stored()[0].done,false);assert.deepEqual(app.stored()[1],task);
});

test('Plan tomorrow offers an atomic move only for a selected Today priority',()=>{
 const tomorrow='2026-12-10';
 const due=row('Call the shop',{bucket:'short',due:today,plannedFor:today,todayRank:0});
 const keep=row('Read the receipt',{plannedFor:today,todayRank:1});
 const later=row('Buy tape',{plannedFor:tomorrow});
 const app=load([due,keep,later]);
 const mover=()=>app.entryNode('tomorrow-move');
 assert.ok(mover().hidden);
 app.chooseTomorrow(due.id);assert.equal(mover().hidden,false);
 assert.deepEqual(app.writes,[]);
 app.click('Move from Today to tomorrow');
 assert.equal(app.writes.length,1);
 assert.deepEqual(app.stored(),[{...due,plannedFor:tomorrow,todayRank:undefined},keep,later].map(x=>JSON.parse(JSON.stringify(x))));
 assert.ok(app.nodes('h3').includes('My priorities · 1/3'));
 assert.ok(app.nodes('h4').includes('Due today'));
 assert.ok(app.focused('tomorrow-summary'));
 const ordinary=load([row('Not picked')]);ordinary.chooseTomorrow('Not picked');assert.ok(ordinary.entryNode('tomorrow-move').hidden);
});

test('an atomic move keeps both plans on failed storage and does not offer overbooking',()=>{
 const task=row('Call the shop',{plannedFor:today}),next=row('Buy tape',{plannedFor:'2026-12-10'});
 const denied=load([task,next],{failPrimary:true});
 denied.chooseTomorrow(task.id);denied.click('Move from Today to tomorrow');
 assert.deepEqual(denied.stored(),[task,next]);
 assert.match(denied.status(),/Both plans are unchanged/);
 const full=load([task,next,row('Pick two',{plannedFor:'2026-12-10'}),row('Pick three',{plannedFor:'2026-12-10'})]);
 assert.equal(full.entryNode('tomorrow-move'),undefined);
 assert.deepEqual(full.writes,[]);
});

test('the tomorrow picker puts current Today priorities first without changing either plan',()=>{
 const day='2026-12-10';
 const nowFirst=row('Call the shop',{bucket:'short',due:today,plannedFor:today,todayRank:0,created:1});
 const nowSecond=row('Find the receipt',{plannedFor:today,todayRank:1,created:2});
 const both=row('Keep both',{plannedFor:today,extraPlanFor:day,todayRank:2,created:3});
 const rest=Array.from({length:20},(_,i)=>row('Saved task '+i,{created:4+i}));
 const data=[...rest,nowSecond,nowFirst,both],app=load(data);
 const options=app.entryNode('tomorrow-pick').childNodes.slice(1);
 assert.deepEqual(options.slice(0,3).map(o=>[o.value,o.textContent]),[
  [nowFirst.id,'On Today · Due Wed, Dec 9 · '+nowFirst.text],
  [nowSecond.id,'On Today · '+nowSecond.text],
  [rest[19].id,rest[19].text],
 ]);
 assert.ok(!options.some(o=>o.value===both.id));
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
});

test('opening a just-saved Inbox capture is optional and does not write or change priorities',()=>{
 const app=load([]);
 assert.equal(app.captureReceiptVisible(),false);
 app.capture('Call mechanic');
 assert.equal(app.heading(),'Today');
 assert.equal(app.captureReceiptVisible(),true);
 const saved=app.raw(),record=app.stored()[0];
 app.openCaptureReceipt();
 assert.match(app.heading(),/^Inbox/);
 assert.equal(app.focused('entry-'+record.id),true);
 assert.equal(app.captureReceiptVisible(),false);
 assert.equal(app.raw(),saved);
});
test('capture shortcut opens Ideas correctly and clears when starting another capture',()=>{
 const app=load([]);
 app.tab('Inbox · 0');app.click('Ideas · 0');
 app.capture('Look into balcony herbs');
 assert.equal(app.captureReceiptVisible(),true);
 app.openCaptureReceipt();
 assert.match(app.heading(),/^Ideas/);
 assert.deepEqual(app.cardTitles(),['Look into balcony herbs']);
 app.capture('Reading list');
 assert.equal(app.captureReceiptVisible(),true);
 app.jumpToCapture();
 assert.equal(app.captureReceiptVisible(),false);
});
test('failed captures have no receipt; split captures never offer ordinary single-item actions',()=>{
 const blocked=load([],{failPrimary:true});
 blocked.capture('Call the mechanic');
 assert.equal(blocked.captureReceiptVisible(),false);
 assert.equal(blocked.draft(),'Call the mechanic');
 const app=load([]);
 app.jumpToCapture();
 app.typeDraft('Get brackets\nMeasure shelf');
 app.batchOpen(); app.batchSave();
 assert.equal(app.stored().length,2);
 assert.equal(app.captureReceiptVisible(),true);
 assert.equal(app.receiptControl("open-capture-receipt").textContent,"Open first saved item");
 assert.equal(app.receiptControl("plan-capture-receipt").hidden,true);
 assert.equal(app.receiptControl("qc-review-saved"),null);
});

test('an unpicked deadline previews long notes without changing the date or plan',()=>{
 const first='Gather measurements before ordering shelf brackets.';
 const tail='VERY LAST DETAIL remains on the saved task.';
 const text=first+'\n'+('Extra background about materials and measurements. '.repeat(12))+tail;
 const entry=row(text,{bucket:'inbox',due:today});
 const app=load([entry]);
 const part=app.todaySections().find(section=>section.childNodes[0].id==='today-deadlines-heading');
 const find=(node,match)=>node.childNodes.flatMap(child=>[...(match(child)?[child]:[]),...find(child,match)]);
 const [note]=find(part,node=>node.id==='deadline-note-'+entry.id);
 assert.ok(note);
 assert.equal(note.textContent,first+' …');
 const [expand]=find(part,node=>node.textContent==='Read full note');
 assert.ok(expand);
 assert.equal(find(part,node=>node.id==='deadline-change-'+entry.id).length,1);
 expand.onclick();
 assert.equal(note.textContent,text);
 assert.equal(expand.textContent,'Show less');
 expand.onclick();
 assert.equal(note.textContent,first+' …');
 assert.deepEqual(app.stored(),[entry]);assert.deepEqual(app.writes,[]);
});

test('Search distinguishes linked and standalone copies of the same task title',()=>{
 const title='Compare prices';
 const goal=row('Replace the patio furniture',{bucket:'long'});
 const linked=row(title,{id:'search-linked',bucket:'short',goalId:goal.id});
 const alone=row(title,{id:'search-alone',bucket:'short'});
 const missing=row(title,{id:'search-missing',bucket:'short',goalId:'missing'});
 const app=load([goal,alone,linked,missing]);app.tab('Search');app.search(title);
 assert.deepEqual(app.cardTitles(),[title,title,title]);
 assert.equal(app.nodes('p').filter(x=>x==='Goal: '+goal.text).length,1);
 const open=app.entryNode('search-result-'+linked.id);
 assert.ok(open);open.onclick();
 assert.equal(app.heading(),'Short-term');
 assert.equal(app.focused('entry-'+linked.id),true);
 app.click('Back to results');
 assert.equal(app.searchQueryValue(),title);
 assert.ok(app.focused('search-result-'+linked.id));
 assert.deepEqual(app.writes,[]);
});

test('Search identifies the saved next step as finished, and reflects a restored step',()=>{
 const stepText='Draft the materials list';
 const goal=row('Repair the garden gate',{id:'garden-gate',bucket:'long',nextStep:stepText});
 const step=row(stepText,{id:'materials-list',bucket:'short',goalId:goal.id,goalStep:stepText,done:true,completedOn:today});
 const older=row('Decide which screws',{id:'older-gate-step',bucket:'short',goalId:goal.id,goalStep:'Decide which screws',done:true,completedOn:today});
 const app=load([goal,step,older]);app.tab('Search');app.search('garden gate');
 assert.ok(app.nodes('div').includes('Last step done: '+stepText));
 assert.ok(!app.nodes('div').includes('Next: '+stepText));
 assert.deepEqual(app.writes,[]);
 app.tab('Done · 2');app.clickInPriority(stepText,'Restore');app.tab('Search');
 assert.ok(app.nodes('div').includes('Next: '+stepText));
 assert.ok(!app.nodes('div').includes('Last step done: '+stepText));
 assert.equal(app.stored().find(item=>item.id===goal.id).nextStep,stepText);
 assert.equal(app.stored().find(item=>item.id===older.id).done,true);
});

test('a linked task can become the next step by identity without changing its date or plan',()=>{
 const goal=row('Replace the garden gate',{id:'gate',bucket:'long',nextStep:'Ask about slab'});
 const plain=row('Take a measurement',{id:'wanted',bucket:'short',goalId:goal.id,due:'2026-12-15',plannedFor:'2026-12-10'});
 const duplicate=row(plain.text,{id:'other',bucket:'short',goalId:goal.id,goalStep:plain.text,done:true,completedOn:today});
 const app=load([goal,duplicate,plain]);
 app.tab('Long-term · 1');
 const linked=app.entryNode("related-tasks-summary-"+goal.id).parentNode;linked.open=true;linked.ontoggle();
 const choose=app.entryNode('use-linked-step-'+plain.id);
 assert.ok(choose);
 choose.onclick();
 assert.equal(app.stored().find(x=>x.id===goal.id).nextStepTaskId,plain.id);
 assert.deepEqual(app.stored().find(x=>x.id===plain.id),plain);
 assert.deepEqual(app.stored().find(x=>x.id===duplicate.id),duplicate);
 app.tab('Today');
 assert.ok(app.nodes('div').includes('Next: '+plain.text));
 app.click('Add next step to Today');
 assert.equal(app.stored().length,3);
 assert.equal(app.stored().find(x=>x.id===plain.id).extraPlanFor,today);
 assert.equal(app.stored().find(x=>x.id===plain.id).due,plain.due);
});

test('a failed next-step selection does not overwrite the goal or linked task',()=>{
 const goal=row('Build a shelf',{id:'shelf',bucket:'long',nextStep:'Find a pencil'});
 const task=row('Buy four brackets',{id:'brackets',bucket:'short',goalId:goal.id});
 const app=load([goal,task],{failPrimary:true});app.tab('Long-term · 1');
 const linked=app.entryNode("related-tasks-summary-"+goal.id).parentNode;linked.open=true;linked.ontoggle();
 const choose=app.entryNode('use-linked-step-'+task.id);
 assert.ok(choose);choose.onclick();
 assert.match(app.status(),/Couldn’t set the next step/);
 assert.deepEqual(app.stored(),[goal,task]);
});

test('linked next-step captions follow the current task title, and undo restores its open state',()=>{
 const goal=row('Build a shelf',{id:'shelf',bucket:'long',nextStep:'Old wording',nextStepTaskId:'brackets'});
 const task=row('Buy four brackets',{id:'brackets',bucket:'short',goalId:goal.id});
 const app=load([goal,task]);app.tab('Long-term · 1');
 app.click('Mark next step done');
 assert.equal(app.stored().find(x=>x.id===task.id).done,true);
 assert.equal(app.stored().length,2);
 app.tab('Today');
 assert.ok(app.nodes('div').includes('Last step done: '+task.text));
 app.undo();
 assert.ok(app.nodes('div').includes('Next: '+task.text));
 app.tab('Search');app.search('four brackets');app.filterSearch('goal');
 assert.ok(app.cardTitles().includes(goal.text));
});

test('an imported goal with a missing linked task does not pick or complete a same-name task',async()=>{
 const goal=row('Fix a fence',{id:'fence',bucket:'long',nextStep:'Buy screws',nextStepTaskId:'absent'});
 const same=row('Buy screws',{id:'same',bucket:'short',goalId:goal.id,goalStep:goal.nextStep});
 const app=load([]);await app.importRows([goal,same]);
 assert.ok(app.nodes('div').includes('Linked task unavailable: Buy screws'));
 assert.ok(!app.nodes('button').includes('Add next step to Today'));
 app.tab('Long-term · 1');
 assert.ok(!app.nodes('button').includes('Mark next step done'));
 app.click('Save next step');
 assert.equal(app.stored().find(x=>x.id===goal.id).nextStepTaskId,undefined);
 assert.deepEqual(app.stored().find(x=>x.id===same.id),same);
});

test('using a linked task does not discard an open next-step draft',()=>{
 const goal=row('Fix a fence',{id:'fence',bucket:'long',nextStep:'Buy screws'});
 const task=row('Find a driver',{id:'driver',bucket:'short',goalId:goal.id});
 const app=load([goal,task]);app.tab('Long-term · 1');
 const input=app.goalStepField(goal.id);
 input.value='Measure panel';input.oninput();
 const linked=app.entryNode("related-tasks-summary-"+goal.id).parentNode;linked.open=true;linked.ontoggle();
 app.entryNode('use-linked-step-'+task.id).onclick();
 assert.match(app.status(),/Save or discard/);
 assert.equal(input.value,'Measure panel');
 assert.deepEqual(app.writes,[]);
});

test('filing a note during a longer Inbox review keeps focus on the next visible note',()=>{
 const data=Array.from({length:8},(_,n)=>row('Inbox note '+n,{id:'review-focus-'+n,bucket:'inbox',created:100+n}));
 const app=load(data);
 app.clickReviewButton('Show 3 more');
 assert.ok(app.focused('review-entry-review-focus-4'));
 app.reviewMove('review-focus-2','ideas');
 assert.ok(app.focused('review-entry-review-focus-1'));
 assert.equal(app.stored().find(x=>x.id==='review-focus-2').bucket,'ideas');
 assert.deepEqual(app.stored().filter(x=>x.id!=='review-focus-2'),data.filter(x=>x.id!=='review-focus-2'));
});

test('picking an Inbox note moves focus to the next note without changing any other plan',()=>{
 const data=Array.from({length:5},(_,n)=>row('Inbox choice '+n,{id:'pick-focus-'+n,bucket:'inbox',created:100+n}));
 const app=load(data);
 app.clickInPriority('Inbox choice 3','Add to Today');
 assert.ok(app.focused('review-entry-pick-focus-2'));
 assert.ok(app.order().includes('Inbox choice 3'));
 assert.deepEqual(app.stored().filter(x=>x.id!=='pick-focus-3'),data.filter(x=>x.id!=='pick-focus-3'));
});

test('an Inbox priority can gain and clear its deadline from Today without disturbing either plan',()=>{
 const task=row('Call about the permit',{id:'permit-priority',bucket:'inbox',plannedFor:today,extraPlanFor:'2026-12-10',extraPlanRank:0});
 const goal=row('A picked goal',{id:'picked-goal',bucket:'long',plannedFor:today,todayRank:1});
 const app=load([task,goal]);
 const id='priority-deadline-change-'+task.id;
 assert.ok(!app.entryNode('priority-deadline-change-'+goal.id));
 assert.ok(!app.entryNode('inbox-deadline-change-'+task.id));
 const trigger=app.entryNode(id);assert.ok(trigger,'the picked task has its own deadline control');
 assert.equal(trigger.textContent,'Add deadline');trigger.onclick();
 const field=app.entryNode('priority-deadline-day-'+task.id);
 field.value=today;field.oninput();
 assert.deepEqual(app.writes,[]);
 const form=app.entryNode('priority-deadline-edit-'+task.id);
 form.onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored(),[{...task,due:today},goal]);
 assert.ok(app.focused(id));
 assert.match(app.entryNode(id).textContent,/Due today/);
 assert.ok(app.entryNode('deadline-change-'+task.id));
 app.entryNode(id).onclick();
 app.click('Clear deadline');
 assert.deepEqual(app.stored(),[task,goal]);
 assert.ok(app.focused(id));
 assert.ok(!app.entryNode('deadline-change-'+task.id));
});

test('removing a Today priority focuses the next card or the previous card when last',()=>{
 const tasks=['First','Second','Third'].map((text,i)=>row(text,{id:'remove-'+i,plannedFor:today,todayRank:i,due:today,bucket:'short',...(i===1?{extraPlanFor:'2026-12-10',extraPlanRank:0}:{})}));
 const app=load(tasks);
 app.clickInPriority('Second','Remove from Today');
 assert.ok(app.focused('priority-remove-2'));
 assert.deepEqual(app.order(),['First','Third']);
 const removed=app.stored().find(e=>e.id==='remove-1');
 assert.equal(removed.due,today);
 assert.ok([removed.plannedFor,removed.extraPlanFor].includes('2026-12-10'));
 assert.equal(removed.done,false);
 assert.deepEqual(app.stored().filter(e=>e.id!=='remove-1'),[tasks[0],tasks[2]]);
 app.clickInPriority('Third','Remove from Today');
 assert.ok(app.focused('priority-remove-0'));
});

test('removing the sole priority keeps focus within My priorities',()=>{
 const note=row('Inbox task',{id:'sole-inbox',bucket:'inbox',plannedFor:today});
 const due=row('Dated task',{id:'sole-short',bucket:'short',due:today,plannedFor:today});
 const inbox=load([note]);inbox.clickInPriority(note.text,'Remove from Today');
 assert.ok(inbox.focused('review-inbox-summary'));
 const dated=load([due]);dated.clickInPriority(due.text,'Remove from Today');
 assert.ok(dated.focused('today-priorities-heading'));
});

test('undoing a completed priority returns focus to its restored card and keeps its plans',()=>{
 const task=row('Mail the forms',{id:'restored-pick',bucket:'short',due:'2026-12-08',plannedFor:today,todayRank:0,extraPlanFor:'2026-12-10',extraPlanRank:0});
 const other=row('Check the receipts',{id:'other-pick',bucket:'short',plannedFor:today,todayRank:1});
 const app=load([task,other]);
 app.clickInPriority(task.text,'Mark done');
 assert.ok(app.focused('undo-completion'));
 assert.deepEqual(app.order(),[other.text]);
 app.undo();
 assert.ok(app.focused('priority-'+task.id));
 assert.deepEqual(app.order(),[task.text,other.text]);
 assert.deepEqual(app.stored(),[task,other]);
 assert.equal(app.undoVisible(),false);
});

test('browsing important dates puts upcoming occurrences first without changing text search',()=>{
 const event=(text,due,created,opts={})=>row(text,{bucket:'short',kind:'date',due,created,...opts});
 const future=event('Appointment next week','2026-12-15',30);
 const nearest=event('Yearly anniversary','2020-12-10',5,{repeatYearly:true});
 const leap=event('Leap birthday','2024-02-29',60,{repeatYearly:true});
 const past=event('Appointment','2026-12-07',90);
 const older=event('Older past event','2026-09-01',100);
 const archived=event('Archived event','2026-12-09',200,{done:true});
 const data=[future,nearest,leap,past,older,archived];
 const app=load(data);app.tab('Search');app.filterSearch('date');
 assert.deepEqual(app.cardTitles(),[nearest.text,future.text,leap.text,past.text,older.text]);
 assert.deepEqual(app.nodes('h3'),['Today & upcoming','Past dates']);
 app.search('Appointment');
 assert.deepEqual(app.cardTitles(),[past.text,future.text]);
 assert.deepEqual(app.nodes('h3'),[]);
 app.search('');
 assert.deepEqual(app.cardTitles(),[nearest.text,future.text,leap.text,past.text,older.text]);
 assert.deepEqual(app.stored(),data);
 assert.deepEqual(app.writes,[]);
});

test('moving a searched idea to Long-term opens that saved goal without picking it',()=>{
 const idea=row('design',{text:'Design a bookshelf',bucket:'ideas',nextStep:'Sketch the height'});
 const other=row('another-design',{text:idea.text,bucket:'ideas'});
 const picked=row('current priority',{plannedFor:today,extraPlanFor:'2026-12-10'});
 const app=load([idea,other,picked]);app.tab('Search');app.filterSearch('idea');app.search('bookshelf');
 app.entryNode('search-result-'+idea.id).onclick();
 const picker=app.entryNode('entry-'+idea.id).childNodes.find(n=>n.className==='actions').childNodes.find(n=>n.tag==='select');
 picker.value='long';picker.onchange();
 assert.equal(app.heading(),'Long-term');
 assert.ok(app.focused('entry-'+idea.id));
 assert.equal(app.goalStepField(idea.id).value,idea.nextStep);
 assert.deepEqual(app.stored(),[{...idea,bucket:'long',plannedFor:''},other,picked]);
 app.click('Back to results');
 assert.equal(app.searchFilterValue(),'idea');
 assert.equal(app.searchQueryValue(),'bookshelf');
 assert.ok(app.entryNode('search-result-'+other.id));
 assert.ok(!app.entryNode('search-result-'+idea.id));
});

test('a failed move to Long-term keeps the original idea in view',()=>{
 const idea=row('Keep me',{bucket:'ideas'}),app=load([idea],{failPrimary:true});
 app.tab('Inbox · 0');app.click('Ideas · 1');app.moveTo('long');
 assert.equal(app.heading(),'Ideas');
 assert.deepEqual(app.stored(),[idea]);
 assert.equal(app.writes.length,0);
 assert.match(app.status(),/idea is unchanged/);
});

test('a promoted idea can reuse Start with as a draft and save it explicitly as a goal next step',()=>{
 const idea=row('Tidy the shed',{id:'shed',bucket:'ideas',firstStep:'Measure the back wall'});
 const app=load([idea]);app.tab('Inbox · 0');app.click('Ideas · 1');app.moveTo('long');
 const goal={...idea,bucket:'long',plannedFor:''};
 assert.deepEqual(app.stored(),[goal]);
 assert.equal(app.goalStepField(idea.id).value,'');
 assert.ok(app.nodes('p').includes('Saved first step: '+idea.firstStep));
 app.click('Use saved first step');
 assert.equal(app.goalStepField(idea.id).value,idea.firstStep);
 assert.deepEqual(app.stored(),[goal]);
 app.tab('Today');assert.ok(!app.nodes('div').includes('Next: '+idea.firstStep));assert.deepEqual(app.order(),[]);
 app.tab('Long-term · 1');assert.equal(app.goalStepField(idea.id).value,idea.firstStep);
 app.click('Save next step');
 assert.deepEqual(app.stored(),[{...goal,nextStep:idea.firstStep}]);
 assert.ok(!app.nodes('button').includes('Use saved first step'));
 app.tab('Today');assert.ok(app.nodes('div').includes('Next: '+idea.firstStep));assert.deepEqual(app.order(),[]);
});

test('the first-step shortcut does not overwrite a custom unsaved draft',()=>{
 const goal=row('Tidy the shed',{id:'shed',bucket:'long',firstStep:'Measure the wall'});
 const app=load([goal]);app.tab('Long-term · 1');
 const field=app.goalStepField(goal.id);
 field.value='Set aside paint';field.oninput();
 const shortcut=app.entryNode('use-first-step-'+goal.id);
 assert.ok(shortcut);assert.equal(shortcut.disabled,true);
 shortcut.onclick();
 assert.equal(field.value,'Set aside paint');
 assert.deepEqual(app.writes,[]);
 app.click('Discard next-step draft');
 assert.equal(shortcut.disabled,false);
});

test('a saved start cue is visible on Inbox and Review Inbox cards without taking a priority slot',()=>{
 const task=row('Get household supplies',{id:'supply-cue',bucket:'inbox',firstStep:'Check the cabinet'});
 const plain=row('Another capture',{id:'plain-cue',bucket:'inbox'});
 const app=load([task,plain]);const cue='Start with: '+task.firstStep;
 assert.ok(app.entryNode('review-entry-'+task.id).childNodes.some(n=>n.textContent===cue));
 assert.ok(!app.entryNode('review-entry-'+plain.id).childNodes.some(n=>n.className?.includes('first-step-line')));
 app.tab('Inbox · 2');
 const item=()=>app.entryNode('entry-'+task.id);
 assert.ok(item().childNodes.some(n=>n.textContent===cue));
 app.clickInPriority(task.text,'Edit');
 app.setField('first-step-'+task.id,'');
 app.submitEntryEdit(task.id);
 assert.ok(!item().childNodes.some(n=>n.className?.includes('first-step-line')));
 assert.deepEqual(app.stored(),[{...task,firstStep:undefined},plain].map(e=>JSON.parse(JSON.stringify(e))));
 app.tab('Today');
 assert.deepEqual(app.order(),[]);
 assert.ok(!app.nodes('p').includes(cue));
});

test('Search important dates regroup on visible resume without rebuilding controls or writing entries',()=>{
 const once=row('One-off',{bucket:'short',kind:'date',due:today});
 const recurring=row('Yearly',{bucket:'short',kind:'date',due:'2020-12-09',repeatYearly:true});
 const later=row('Later',{bucket:'short',kind:'date',due:'2026-12-12'});
 const task=row('Older task',{plannedFor:today});
 const now=[2026,11,9,23,58],data=[once,recurring,later,task];
 const app=load(data,{now});app.tab('Search');app.filterSearch('date');
 app.jumpToCapture();app.typeDraft('Unfinished note');
 const input=app.entryNode('search-query'),filter=app.entryNode('search-filter');
 const target=app.entryNode('search-result-'+once.id);app.setActive(target);
 const writes=app.writes.length;
 assert.deepEqual(app.nodes('h3'),['Today & upcoming']);
 now[2]=10;now[3]=0;
 app.resume('visibilitychange',true);
 assert.equal(app.entryNode(target.id),target);
 app.resume('visibilitychange');
 assert.deepEqual(app.cardTitles(),[later.text,recurring.text,once.text]);
 assert.deepEqual(app.nodes('h3'),['Today & upcoming','Past dates']);
 assert.ok(app.nodes('div').some(s=>s?.includes('2027')));
 assert.equal(app.entryNode('search-query'),input);
 assert.equal(app.entryNode('search-filter'),filter);
 assert.equal(app.searchFilterValue(),'date');
 assert.equal(app.draft(),'Unfinished note');
 assert.equal(app.captureOpen(),true);
 const focused=app.entryNode(target.id);
 assert.notEqual(focused,target);
 assert.equal(focused.focused,true);
 app.resume('focus');
 assert.equal(app.entryNode(target.id),focused);
 assert.deepEqual(app.stored(),data);
 assert.equal(app.writes.length,writes);
});

test('typed date search updates yearly labels on focus while the input keeps its identity and query',()=>{
 const now=[2026,11,9,23,58];
 const app=load([row('Birthday',{bucket:'short',kind:'date',due:'2020-12-09',repeatYearly:true})],{now});
 app.tab('Search');app.search('birth');
 const field=app.entryNode('search-query');app.setActive(field);
 now[2]=10;now[3]=0;
 app.resume('focus');
 assert.ok(app.nodes('div').some(s=>s?.includes('2027')));
 assert.equal(app.entryNode('search-query'),field);
 assert.equal(app.searchQueryValue(),'birth');
 assert.deepEqual(app.cardTitles(),['Birthday']);
 assert.deepEqual(app.writes,[]);
});

test('Short-term important dates can add a date without leaving the agenda or taking a priority slot',()=>{
 const next='2026-12-10';
 const existing=row('Tomorrow call',{bucket:'short',kind:'date',due:next});
 const task=row('Priority',{bucket:'short',plannedFor:today,extraPlanFor:next});
 const app=load([existing,task]);
 app.tab('Short-term · 2');
 assert.ok(!app.entryNode('important-date-form'));
 app.shortFilter('event');
 assert.deepEqual(app.cardTitles(),[existing.text]);
 app.saveDate('Annual dinner',today,true);
 const added=app.stored()[0];
 assert.equal(added.text,'Annual dinner');
 assert.equal(added.kind,'date');
 assert.equal(added.bucket,'short');
 assert.equal(added.due,today);
 assert.equal(added.repeatYearly,true);
 assert.equal(added.plannedFor,undefined);
 assert.deepEqual(app.stored().slice(1),[existing,task]);
 assert.equal(app.shortFilterValue(),'event');
 assert.deepEqual(app.cardTitles(),[added.text,existing.text]);
 assert.equal(app.focused('entry-'+added.id),true);
 app.tab('Today');
 assert.deepEqual(app.order(),[task.text]);
});

test('an empty Short-term important dates agenda can start a date and a failed save preserves inputs',()=>{
 const app=load([],{failPrimary:true});
 app.tab('Short-term · 0');
 app.shortFilter('event');
 assert.ok(app.nodes('p').includes('No important dates in this list.'));
 const form=app.entryNode('important-date-form');
 assert.ok(form);
 app.saveDate('Keep this draft',today);
 assert.equal(app.entryNode('important-date-form'),form);
 assert.equal(app.entryNode('important-date-title').value,'Keep this draft');
 assert.equal(app.entryNode('important-date-day').value,today);
 assert.ok(app.nodes('p').some(text=>text?.includes('wasn’t saved')));
 assert.equal(app.shortFilterValue(),'event');
 assert.deepEqual(app.stored(),[]);
});

test('putting a task first tomorrow leaves Today alone and sets the order for the next morning',()=>{
 const next='2026-12-10';
 const a=row('a',{text:'Today first',plannedFor:today,todayRank:0,extraPlanFor:next,extraPlanRank:0});
 const b=row('b',{text:'Tomorrow second',plannedFor:next,todayRank:1});
 const c=row('c',{text:'Make first tomorrow',plannedFor:today,todayRank:1,extraPlanFor:next,extraPlanRank:2,due:next});
 const app=load([a,b,c]);const button=app.entryNode('tomorrow-first-'+c.id);
 assert.ok(button);
 button.onclick();
 assert.deepEqual(app.order(),[a.text,c.text]);
 assert.equal(app.entryNode('tomorrow-order-'+c.id).focused,true);
 assert.deepEqual(app.stored(),[{...a,extraPlanRank:1},{...b,todayRank:2},{...c,extraPlanRank:0}]);
 const nextMorning=load(app.stored(),{now:[2026,11,10,7]});
 assert.deepEqual(nextMorning.order(),[c.text,a.text,b.text]);
 assert.equal(nextMorning.entryNode('tomorrow-first-'+a.id),undefined);
});

test('an old tomorrow reorder button cannot change the morning plan after midnight',()=>{
 const next='2026-12-10';
 const a=row('a',{plannedFor:next}),b=row('b',{plannedFor:next});
 const now=[2026,11,9,23,59], app=load([a,b],{now});
 const button=app.entryNode('tomorrow-first-b');assert.ok(button);
 now[2]=10;now[3]=0;button.onclick();
 assert.deepEqual(app.stored(),[a,b]);
 assert.deepEqual(app.order(),['a','b']);
 assert.deepEqual(app.writes,[]);
 assert.match(app.status(),/date changed/i);
});

test('a failed tomorrow reorder keeps the previous order',()=>{
 const next='2026-12-10';
 const a=row('a',{plannedFor:next}),b=row('b',{plannedFor:next});
 const app=load([a,b],{failPrimary:true});
 const button=app.entryNode('tomorrow-first-b');assert.ok(button);button.onclick();
 assert.deepEqual(app.stored(),[a,b]);
 assert.ok(app.entryNode('tomorrow-first-b'));
 assert.match(app.status(),/couldn’t reorder/i);
});

test('search shows the full phrase across line breaks instead of an earlier single-word match',()=>{
 const header='Café expenses for next month';
 const note=row('dictated',{text:header+'\n'+('🧾  Details about the workshop.\n'.repeat(18))+'Save the cafe\u0301\n\t receipt before filing. '+('Later notes. '.repeat(24)),bucket:'ideas'});
 const other=row('similar',{text:header+'\n'+('General background. '.repeat(20))+'Ask for a duplicate receipt.',bucket:'ideas'});
 const app=load([note,other]);app.tab('Search');app.filterSearch('idea');app.search('cafe receipt');
 const [snippet,otherSnippet]=app.cardTitles();
 assert.match(snippet,/^… .*cafe\u0301 receipt before filing/u);
 assert.equal(otherSnippet,header+' …');
 app.entryNode('search-result-'+note.id).onclick();
 assert.deepEqual(app.cardTitles(),[note.text,header+' …']);
 assert.deepEqual(app.stored(),[note,other]);
 assert.deepEqual(app.writes,[]);
});

test('matching search excerpts show different openings only when result cards would look the same',()=>{
 const common='\n'+('Same background details for the permit. '.repeat(16))+'Remember the zebra receipt after the appointment. '+('Keep this on file. '.repeat(20));
 const a=row('a',{bucket:'ideas',text:'Kitchen cabinet idea'+common});
 const b=row('b',{bucket:'ideas',text:'Garden shed design'+common});
 const c=row('c',{bucket:'short',text:'Office storage ideas'+common});
 const app=load([a,b,c]);app.tab('Search');app.search('zebra receipt');
 assert.equal(new Set(app.cardTitles()).size,1);
 assert.equal(app.entryNode('search-context-a').textContent,'Starts with: Kitchen cabinet idea');
 assert.equal(app.entryNode('search-context-b').textContent,'Starts with: Garden shed design');
 assert.equal(app.entryNode('search-context-c'),undefined);
 app.entryNode('search-result-b').onclick();
 assert.equal(app.focused('entry-b'),true);
 assert.deepEqual(app.stored(),[a,b,c]);assert.deepEqual(app.writes,[]);
});

test('identically titled Search results distinguish capture dates without changing a unique result',()=>{
 const a=row('a',{text:'Take a picture',created:new Date(2025,9,1,9).getTime()});
 const b=row('b',{text:'Take a picture',created:new Date(2026,9,1,9).getTime()});
 const c=row('c',{text:'Take a picture of the shelf',created:new Date(2026,9,1,9).getTime()});
 const app=load([a,b,c]);app.tab('Search');app.search('take a picture');
 assert.match(app.entryNode('search-context-a').textContent,/Captured .*2025/);
 assert.match(app.entryNode('search-context-b').textContent,/Captured .*2026/);
 assert.equal(app.entryNode('search-context-c'),undefined);
 app.entryNode('search-result-a').onclick();
 assert.equal(app.focused('entry-a'),true);
 assert.deepEqual(app.writes,[]);
});

test('a closed capture reads the current saved draft on resume instead of staying blank or stale',()=>{
 const base=[row('Existing')],sharedStore=new Map([['quick-capture-v1',JSON.stringify(base)]]);
 const first=load(base,{sharedStore}),second=load(base,{sharedStore});
 first.typeDraft('Saved in the other tab');
 assert.equal(second.captureButton(),'New capture');
 second.resume('visibilitychange',true);
 assert.equal(second.captureButton(),'New capture');
 second.resume('visibilitychange');
 assert.equal(second.captureButton(),'Resume draft');
 second.jumpToCapture();
 assert.equal(second.draft(),'Saved in the other tab');
 assert.equal(second.captureFocused(),true);
 second.jumpToCapture();
 first.discard();
 second.resume('focus');
 assert.equal(second.captureButton(),'New capture');
 assert.equal(second.draft(),'');
 assert.deepEqual(second.stored(),base);
});

test('reopening a closed capture loads a newer shared draft but not over text from this tab',()=>{
 const base=[row('Existing')],sharedStore=new Map([['quick-capture-v1',JSON.stringify(base)]]);
 const a=load(base,{sharedStore}),b=load(base,{sharedStore});
 a.typeDraft('Active draft in tab A');
 b.jumpToCapture();
 assert.equal(b.draft(),'Active draft in tab A');
 a.typeDraft('Updated in tab A');
 b.typeDraft('Different text in tab B');
 assert.match(b.draftNotice(),/another tab/i);
 b.jumpToCapture();
 b.resume('focus');
 b.jumpToCapture();
 assert.equal(b.draft(),'Different text in tab B');
 assert.equal(load(base,{sharedStore}).draft(),'Updated in tab A');
 assert.deepEqual(b.stored(),base);
});

test('Review Inbox keeps its place and offers to open the exact note just moved',()=>{
 const next='2026-12-10';
 const item=row('file-me',{text:'Call supplier',due:next,plannedFor:next,created:2});
 const same=row('other',{text:item.text,created:1});
 const app=load([item,same]);app.reviewMove(item.id,'short');
 assert.equal(app.heading(),'Today');
 assert.equal(app.focused('review-entry-'+same.id),true);
 const open=app.entryNode('review-open-filed');assert.equal(open.hidden,false);
 assert.deepEqual(app.stored(),[{...item,bucket:'short'},same]);
 open.onclick();
 assert.equal(app.heading(),'Short-term');
 assert.equal(app.focused('entry-'+item.id),true);
 assert.deepEqual(app.stored(),[{...item,bucket:'short'},same]);
});

test('Review Inbox does not show a filed-item shortcut for a failed move or a new priority',()=>{
 const a=row('a',{created:2}),b=row('b',{created:1});
 const failed=load([a,b],{failPrimary:true});
 failed.reviewMove('a','short');
 assert.deepEqual(failed.stored(),[a,b]);
 assert.deepEqual(failed.reviewTitles(),['a','b']);
 assert.equal(failed.entryNode('review-open-filed').hidden,true);
 assert.match(failed.status(),/unchanged/i);
 const app=load([a,b]);app.reviewMove('a','ideas');
 assert.equal(app.entryNode('review-open-filed').hidden,false);
 app.clickReviewButton('Add to Today');
 assert.equal(app.entryNode('review-open-filed').hidden,true);
 assert.equal(app.stored()[0].bucket,'ideas');
 assert.equal(app.stored()[1].plannedFor,today);
});

test('writing a new goal step selects the completed text and leaves the prior action saved',()=>{
 const goal=row('goal',{bucket:'long',nextStep:'Cut the template',nextStepTaskId:'finished'});
 const finished=row('finished',{bucket:'short',text:goal.nextStep,goalId:goal.id,done:true,completedOn:today});
 const app=load([goal,finished]);app.tab('Long-term · 1');
 app.click('Write next step');
 const input=app.goalStepField('goal');
 assert.equal(input.focused,true);
 assert.equal(input.selected,true);
 assert.deepEqual(app.stored(),[goal,finished]);
 input.value='Test the fit';input.oninput();
 input.selected=false;app.click('Write next step');
 assert.equal(input.value,'Test the fit');
 assert.equal(input.selected,false);
 assert.deepEqual(app.writes,[]);
 app.click('Save next step');
 assert.deepEqual(app.stored(),[{...goal,nextStep:'Test the fit',nextStepTaskId:undefined},finished].map(e=>JSON.parse(JSON.stringify(e))));
});

test('Today’s Choose next step opens an existing replacement draft without selecting over it',()=>{
 const goal=row('goal',{bucket:'long',nextStep:'Measure the corner',nextStepTaskId:'finished'});
 const done=row('finished',{bucket:'short',text:goal.nextStep,goalId:goal.id,done:true});
 const app=load([goal,done]);app.tab('Long-term · 1');
 const input=app.goalStepField('goal');input.value='Buy the hinge';input.oninput();
 app.tab('Today');app.click('Choose next step');
 const reopened=app.goalStepField('goal');
 assert.equal(reopened.value,'Buy the hinge');
 assert.equal(reopened.focused,true);
 assert.notEqual(reopened.selected,true);
 assert.deepEqual(app.stored(),[goal,done]);assert.deepEqual(app.writes,[]);
});

test('adding a deadline from a folded week keeps focus on that deadline and keeps the group open',()=>{
 const tasks=Array.from({length:6},(_,i)=>row('week-'+i,{bucket:'short',due:'2026-12-'+(11+i)}));
 const app=load(tasks);
 const panel=app.entryNode('extra-week-deadlines');
 assert.ok(panel);panel.open=true;panel.ontoggle();
 const before=app.entryNode('today-deadline-card-week-5');assert.ok(before);
 before.childNodes.find(n=>n.className==='actions').childNodes.find(n=>n.textContent==='Add to Today').onclick();
 assert.equal(app.entryNode('extra-week-deadlines').open,true);
 const card=app.entryNode('today-deadline-card-week-5');
 assert.equal(card.focused,true);
 assert.equal(card.focusOptions.preventScroll,true);
 assert.deepEqual(app.order(),['week-5']);
 assert.equal(app.stored()[5].due,tasks[5].due);
});

test('adding a later deadline preserves the original card focus instead of jumping to the disclosure',()=>{
 const task=row('later',{bucket:'short',due:'2027-01-12',plannedFor:'2026-12-10'});
 const app=load([task]);app.laterDates().open=true;
 app.click('Add to Today');
 assert.equal(app.laterDates().open,true);
 assert.equal(app.focused('today-deadline-card-later'),true);
 assert.deepEqual(app.order(),['later']);
 assert.equal(app.stored()[0].plannedFor,'2026-12-10');
 assert.equal(app.stored()[0].extraPlanFor,today);
});

test('Today shows completed goal progress alongside the current action without counting open tasks or archived entries',()=>{
 const goal=row('goal',{bucket:'long',nextStep:'Test the current fit'});
 const other=row('no-progress',{bucket:'long',nextStep:'Pick a color'});
 const first=row('first',{bucket:'short',goalId:goal.id,done:true,completedOn:yesterday});
 const second=row('second',{bucket:'inbox',goalId:goal.id,done:true});
 const open=row('open',{bucket:'short',goalId:goal.id,plannedFor:'2026-12-10'});
 const archived=row('idea',{bucket:'ideas',done:true,goalId:goal.id});
 const legacyDate=row('date',{bucket:'short',kind:'date',done:true,goalId:goal.id,due:today});
 const data=[goal,other,first,second,open,archived,legacyDate];
 const app=load(data);
 const count=app.entryNode('goal-done-count-goal');
 assert.equal(count?.textContent,' · 2 steps done');
 assert.equal(count?.parentNode.textContent,'Next: Test the current fit');
 assert.equal(app.entryNode('goal-done-count-no-progress'),undefined);
 assert.deepEqual(app.stored(),data);
 assert.deepEqual(app.writes,[]);
});

test('undo updates the goal progress cue without showing a redundant one-step count',()=>{
 const goal=row('g',{bucket:'long',nextStep:'Make a template'});
 const previous=row('prev',{bucket:'short',goalId:goal.id,done:true});
 const app=load([goal,previous]);
 assert.equal(app.entryNode('goal-done-count-g')?.textContent,' · 1 step done');
 app.tab('Long-term · 1');app.click('Mark next step done');
 app.tab('Today');
 assert.equal(app.entryNode('goal-done-count-g')?.textContent,' · 2 steps done');
 app.undo();
 assert.equal(app.entryNode('goal-done-count-g')?.textContent,' · 1 step done');
 const justOne=load([goal]);justOne.tab('Long-term · 1');justOne.click('Mark next step done');justOne.tab('Today');
 assert.equal(justOne.entryNode('goal-done-count-g'),undefined);
 assert.ok(justOne.nodes('div').includes('Last step done: Make a template'));
});

test('backup preview names each crowded plan without affecting plans that fit',async()=>{
 const tomorrow='2026-12-10',later='2026-12-12';
 const local=[...active(3),...Array.from({length:3},(_,i)=>row('Tomorrow '+i,{plannedFor:tomorrow}))];
 const fresh=[row('Both plans',{plannedFor:today,extraPlanFor:tomorrow}),row('Later',{plannedFor:later})];
 const app=load(local);
 await app.previewRows(fresh);
 assert.match(app.previewText(),/won’t fit: Today, Tomorrow\./);
 assert.doesNotMatch(app.previewText(),/Dec 12/);
 assert.match(app.previewText(),/original lists/);
 assert.deepEqual(app.stored(),local);
 app.confirmImport();
 assert.match(app.importResult(),/didn’t fit: Today, Tomorrow\./);
 assert.deepEqual(app.stored().slice(0,6),local);
 assert.equal(app.stored()[6].plannedFor,'');
 assert.equal(app.stored()[6].extraPlanFor,'');
 assert.equal(app.stored()[7].plannedFor,later);
});

test('backup preview names a crowded plan beyond tomorrow',async()=>{
 const later='2026-12-12';
 const app=load(Array.from({length:3},(_,i)=>row('Later '+i,{plannedFor:later})));
 await app.previewRows([row('From backup',{plannedFor:later})]);
 assert.match(app.previewText(),/won’t fit: Sat, Dec 12\./);
 assert.doesNotMatch(app.previewText(),/Tomorrow/);
});

test('closing capture retries a draft that hit a temporary storage error',()=>{
 const sharedStore=new Map([['quick-capture-v1','[]']]);
 let blocked=false;
 const app=load([],{sharedStore,failDraft:()=>blocked});
 app.jumpToCapture();
 app.typeDraft('Earlier draft');
 blocked=true;
 app.typeDraft('Latest interrupted draft');
 assert.match(app.draftNotice(),/couldn’t/i);
 assert.equal(load([],{sharedStore}).draft(),'Earlier draft');
 blocked=false;
 app.jumpToCapture();
 assert.equal(app.captureButton(),'Resume draft');
 assert.equal(load([],{sharedStore}).draft(),'Latest interrupted draft');
 assert.deepEqual(app.stored(),[]);
});

test('backgrounding retries temporary draft failures but never overwrites a newer shared draft',()=>{
 const sharedStore=new Map([['quick-capture-v1','[]']]);
 let blocked=true;
 const app=load([],{sharedStore,failDraft:()=>blocked});
 app.jumpToCapture();app.typeDraft('Keep this when backgrounded');
 blocked=false;
 app.resume('visibilitychange',true);
 assert.equal(load([],{sharedStore}).draft(),'Keep this when backgrounded');
 blocked=true;app.typeDraft('Unsaved text in first tab');
 const second=load([],{sharedStore});second.jumpToCapture();second.typeDraft('Newer text from second tab');
 blocked=false;
 app.resume('focus');
 assert.match(app.draftNotice(),/another tab/i);
 assert.equal(app.draft(),'Unsaved text in first tab');
 assert.equal(load([],{sharedStore}).draft(),'Newer text from second tab');
 assert.deepEqual(app.stored(),[]);
});

test('goal next steps show chosen days and due dates in Today and Long-term',()=>{
 const next='2026-12-10';
 const task=row('step',{text:'Make a prototype',bucket:'short',goalId:'g',due:next,plannedFor:next});
 const goal=row('g',{bucket:'long',nextStep:'Make a prototype',nextStepTaskId:task.id});
 const app=load([goal,task]);
 assert.ok(app.nodes('p').includes('Next step is in tomorrow’s plan. Due tomorrow.'));
 app.tab('Long-term · 1');
 assert.ok(app.nodes('p').includes('Next step is in tomorrow’s plan. Due tomorrow.'));
 assert.deepEqual(app.writes,[]);
 app.click('Add next step to Today');
 assert.ok(app.nodes('p').includes('Next step is on Today and in tomorrow’s plan. Due tomorrow.'));
 assert.equal(app.stored().find(e=>e.id===task.id).due,next);
});

test('goal next step deadlines do not suggest a pick, and disappear for completed steps',()=>{
 const task=row('step',{text:'Call supplier',bucket:'short',goalId:'g',due:yesterday});
 const goal=row('g',{bucket:'long',nextStep:task.text,nextStepTaskId:task.id});
 const data=[goal,task];
 const app=load(data);
 assert.ok(app.nodes('p').includes('Next step overdue: Tue, Dec 8.'));
 assert.deepEqual(app.order(),[]);
 assert.deepEqual(app.writes,[]);
 const done=load([goal,{...task,done:true,plannedFor:today}]);
 assert.ok(done.nodes('div').includes('Last step done: Call supplier'));
 assert.ok(!done.nodes('p').some(line=>line?.startsWith('Next step overdue')));
});

test('a first step stays visible when an Inbox capture is filed as Short-term',()=>{
 const next='2026-12-10';
 const task=row('Fix the garden gate',{id:'filing-step',firstStep:'Measure the hinge',due:next,plannedFor:next});
 const plain=row('Plain short task',{id:'plain-step',bucket:'short'});
 const app=load([task,plain]);app.reviewMove(task.id,'short');
 app.click('Open moved item');
 assert.equal(app.heading(),'Short-term');
 const cue=()=>app.entryNode('entry-'+task.id).childNodes.filter(n=>n.className?.includes('first-step-line')).map(n=>n.textContent);
 assert.deepEqual(cue(),['Start with: Measure the hinge']);
 assert.ok(!app.entryNode('entry-'+plain.id).childNodes.some(n=>n.className?.includes('first-step-line')));
 app.shortFilter('deadline');
 assert.deepEqual(cue(),['Start with: Measure the hinge']);
 assert.deepEqual(app.stored(),[{...task,bucket:'short'},plain]);
 assert.equal(app.writes.length,1);
});

test('Long-term refreshes goal plan cues overnight without rebuilding the next-step editor',()=>{
 const next='2026-12-10',now=[2026,11,9,23,58];
 const task=row('step',{text:'Call the supplier',bucket:'short',goalId:'g',due:next,plannedFor:next});
 const goal=row('g',{bucket:'long',nextStep:task.text,nextStepTaskId:task.id});
 const data=[goal,task];const app=load(data,{now});
 app.tab('Long-term · 1'); const editor=app.goalStepField(goal.id),card=app.entryNode('entry-g');
 editor.value='Draft a new opening';editor.oninput();app.setActive(editor);
 assert.ok(app.nodes('p').includes('Next step is in tomorrow’s plan. Due tomorrow.'));
 now[2]=10;now[3]=0;
 app.resume('visibilitychange',true);
 assert.ok(app.nodes('p').includes('Next step is in tomorrow’s plan. Due tomorrow.'));
 app.resume('focus');
 assert.ok(app.nodes('p').includes('Next step is on Today. Due today.'));
 assert.ok(!app.nodes('button').includes('Add next step to Today'));
 assert.equal(app.goalStepField(goal.id),editor);
 assert.equal(app.entryNode('entry-g'),card);
 assert.equal(editor.value,'Draft a new opening');
 assert.equal(editor.focused,undefined);
 assert.deepEqual(app.stored(),data);
 assert.deepEqual(app.writes,[]);
 now[2]=11;app.resume('visibilitychange');
 assert.ok(app.nodes('p').includes('Next step overdue: Thu, Dec 10.'));
 assert.ok(app.nodes('button').includes('Add next step to Today'));
 assert.equal(app.goalStepField(goal.id),editor);
 app.click('Add next step to Today');
 assert.match(app.status(),/Save the edited next step/);
 assert.deepEqual(app.writes,[]);
 app.click('Discard next-step draft');
 app.click('Add next step to Today');
 assert.equal(app.stored().find(e=>e.id===task.id).plannedFor,'2026-12-11');
});

test('Review Inbox opens a filed important date in its agenda without changing any picks',()=>{
 const captured=row('Renew the permit',{id:'permit-date',created:2});
 const ordinary=row(captured.text,{id:'permit-task',bucket:'short',plannedFor:today});
 const later=row('Renew the card',{id:'later-date',bucket:'short',kind:'date',due:'2026-12-15'});
 const app=load([captured,ordinary,later]);
 app.reviewMove(captured.id,'date');
 const date='2026-12-11';
 app.setField('file-date-day-'+captured.id,date);
 app.entryNode('file-date-form-'+captured.id).onsubmit({preventDefault(){}});
 assert.equal(app.heading(),'Today');
 assert.equal(app.entryNode('review-open-filed').hidden,false);
 app.click('Open moved item');
 assert.equal(app.heading(),'Short-term');
 assert.equal(app.shortFilterValue(),'event');
 assert.ok(app.focused('entry-'+captured.id));
 assert.deepEqual(app.cardTitles(),[captured.text,later.text]);
 assert.deepEqual(app.stored(),[{...captured,bucket:'short',kind:'date',due:date},ordinary,later]);
 assert.equal(app.writes.length,1);
 app.tab('Today');assert.deepEqual(app.order(),[ordinary.text]);
});

test('Today opens the important dates agenda without changing picks or an unsaved capture',()=>{
 const old=row('Older meeting',{bucket:'short',kind:'date',due:yesterday});
 const soon=row('Upcoming appointment',{bucket:'short',kind:'date',due:'2026-12-15'});
 const task=row('Call the office',{bucket:'short',plannedFor:today,extraPlanFor:'2026-12-10'});
 const data=[old,soon,task],app=load(data);
 app.jumpToCapture();app.typeDraft('A separate unfinished thought');
 assert.ok(app.nodes('button').includes('All important dates'));
 const writes=app.writes.length;
 app.click('All important dates');
 assert.equal(app.heading(),'Short-term');
 assert.equal(app.shortFilterValue(),'event');
 assert.ok(app.entryNode('short-filter').focused);
 assert.deepEqual(app.cardTitles(),[soon.text,old.text]);
 assert.equal(app.draft(),'A separate unfinished thought');
 assert.equal(app.captureOpen(),true);
 assert.deepEqual(app.stored(),data);
 assert.equal(app.writes.length,writes);
 app.tab('Today');assert.deepEqual(app.order(),[task.text]);
});

test('Today leaves the agenda shortcut out if only tasks and archived dates exist',()=>{
 const app=load([row('A deadline',{bucket:'short',due:today}),row('Old date',{bucket:'short',kind:'date',due:yesterday,done:true})]);
 assert.ok(!app.nodes('button').includes('All important dates'));
 assert.ok(app.nodes('summary').includes('Add important date'));
});

test('a date draft follows you to the agenda and is cleared only after a successful save',()=>{
 const existing=row('Saved date',{bucket:'short',kind:'date',due:today});
 const app=load([existing]);
 const form=id=>app.entryNode('important-date-'+id);
 form('title').value='Call the optometrist';form('title').oninput?.();
 form('day').value='2028-02-29';form('day').onchange();
 form('repeat').checked=true;form('repeat').onchange();
 app.click('All important dates');
 assert.ok(app.nodes('summary').includes('Resume important date'));
 assert.equal(form('title').value,'Call the optometrist');
 assert.equal(form('day').value,'2028-02-29');
 assert.equal(form('repeat').checked,true);
 assert.ok(app.nodes('p').includes('February 29 repeats only in leap years.'));
 assert.deepEqual(app.stored(),[existing]);
 assert.deepEqual(app.writes,[]);
 form('form').onsubmit({preventDefault(){}});
 assert.equal(app.stored()[0].text,'Call the optometrist');
 assert.equal(app.stored()[0].repeatYearly,true);
 assert.equal(form('title').value,'');
 assert.ok(!app.nodes('summary').includes('Resume important date'));
 assert.equal(app.writes.length,1);
});

test('discarding a resumed date draft leaves saved dates unchanged',()=>{
 const existing=row('Saved date',{bucket:'short',kind:'date',due:today});
 const app=load([existing]);
 const title=app.entryNode('important-date-title');
 title.value='Throwaway draft';title.oninput?.();
 app.click('All important dates');
 assert.equal(app.entryNode('important-date-title').value,'Throwaway draft');
 app.click('Discard date draft');
 assert.equal(app.entryNode('important-date-title').value,'');
 assert.ok(app.nodes('summary').includes('Add important date'));
 assert.deepEqual(app.stored(),[existing]);
 assert.deepEqual(app.writes,[]);
});

test('date drafts survive a failed write and Today’s overnight refresh',()=>{
 const now=[2026,11,9,23,58];const existing=row('Saved date',{bucket:'short',kind:'date',due:today});
 const app=load([existing],{now,failPrimary:true});
 const f=id=>app.entryNode('important-date-'+id);
 f('title').value='A date to save later';f('title').oninput();
 f('day').value='2026-12-12';f('day').onchange();
 f('form').onsubmit({preventDefault(){}});
 assert.match(app.status(),/couldn’t save this date/i);
 now[2]=10;now[3]=0;app.resume('focus');
 assert.equal(f('title').value,'A date to save later');
 assert.equal(f('day').value,'2026-12-12');
 assert.deepEqual(app.stored(),[existing]);
 assert.deepEqual(app.writes,[]);
});

test('the weekly deadline list distinguishes a due date from a tomorrow priority',()=>{
 const next='2026-12-10';
 const picked=row('Read contract',{id:'pick-week',bucket:'short',due:'2026-12-13',plannedFor:next});
 const notPicked=row('Call insurer',{id:'due-tomorrow',bucket:'short',due:next});
 const event=row('Visit dentist',{id:'appt-tomorrow',bucket:'short',kind:'date',due:next});
 const app=load([picked,notPicked,event]);
 const cue='In tomorrow’s plan';
 const hasCue=(item)=>app.entryNode('today-deadline-card-'+item.id).childNodes.some(n=>n.childNodes.some(c=>c.textContent===cue));
 assert.ok(hasCue(picked));
 assert.ok(!hasCue(notPicked));
 assert.equal(app.nodes('span').filter(t=>t===cue).length,1);
 assert.deepEqual(app.order(),[]);
 assert.deepEqual(app.stored(),[picked,notPicked,event]);
 assert.deepEqual(app.writes,[]);
});

test('expanding the weekly deadlines restores date order without replacing visible cards',()=>{
 const tasks=[11,12,13,14,15,16].map(n=>row('Task '+n,{bucket:'short',due:'2026-12-'+n}));
 const appointment=row('Appointment',{bucket:'short',kind:'date',due:'2026-12-15'});
 const data=[appointment,...tasks],app=load(data);
 const section=app.todaySections().find(n=>n.childNodes[0].textContent==='Deadlines & dates');
 const group=section.childNodes.find(n=>n.childNodes[0]?.textContent==='Next 7 days');
 const panel=app.entryNode('extra-week-deadlines');
 const cards=()=>group.childNodes.filter(n=>n.tag==='article');
 const titles=()=>cards().map(n=>n.childNodes[0].textContent);
 const dateCard=cards().at(-1);
 assert.deepEqual(titles(),['Task 11','Task 12','Task 13','Appointment']);
 panel.open=true;panel.ontoggle();
 assert.deepEqual(titles(),['Task 11','Task 12','Task 13','Task 14','Appointment','Task 15','Task 16']);
 assert.equal(cards().at(-3),dateCard);
 const taskCard=app.entryNode('today-deadline-card-Task 14');
 panel.open=false;panel.ontoggle();
 assert.deepEqual(titles(),['Task 11','Task 12','Task 13','Appointment']);
 panel.open=true;panel.ontoggle();
 assert.equal(app.entryNode('today-deadline-card-Task 14'),taskCard);
 assert.equal(cards().length,7);
 assert.deepEqual(app.stored(),data);
 assert.deepEqual(app.writes,[]);
});

test('Plan tomorrow shows dates for uniquely named tasks before and after picking',()=>{
 const task=row('Send the quote',{bucket:'short',due:today,plannedFor:today});
 const future=row('Confirm reservation',{bucket:'short',due:'2026-12-12'});
 const plain=row('Practice guitar',{bucket:'short'});
 const app=load([task,future,plain]);
 const options=app.entryNode('tomorrow-pick').childNodes.map(n=>n.textContent);
 assert.ok(options.includes('On Today · Due Wed, Dec 9 · Send the quote'));
 assert.ok(options.includes('Due Sat, Dec 12 · Confirm reservation'));
 assert.ok(options.includes('Practice guitar'));
 assert.deepEqual(app.writes,[]);
 app.pickTomorrow(task.id);
 assert.ok(app.nodes('li').includes('Due Wed, Dec 9 · Send the quote'));
 assert.deepEqual(app.order(),[task.text]);
 assert.deepEqual(app.stored(),[{...task,extraPlanFor:'2026-12-10'},future,plain]);
 assert.equal(app.writes.length,1);
});

test('tomorrow’s picked tasks can reveal the original long or multiline note without changing the plan',()=>{
 const next='2026-12-10';
 const long=row('long-note',{text:'Measure the cabinet opening carefully. '.repeat(5)+'Keep the hinge clearance.',bucket:'short',plannedFor:next,due:next});
 const multiline=row('lines',{text:'Before leaving\nTake the envelope',plannedFor:next});
 const plain=row('plain',{text:'Bring keys',plannedFor:next});
 const data=[long,multiline,plain],app=load(data);
 for(const task of [long,multiline]){
  const pick=app.entryNode('tomorrow-order-'+task.id);
  const section=pick.childNodes.find(n=>n.tag==='details');
  assert.ok(section);
  assert.equal(section.open,false);
  assert.equal(section.childNodes[0].textContent,'Read full note');
  assert.equal(section.childNodes[1].textContent,task.text);
 }
 assert.ok(app.nodes('li').some(t=>t.startsWith('Due Thu, Dec 10')));
 assert.ok(!app.entryNode('tomorrow-order-plain').childNodes.some(n=>n.tag==='details'));
 assert.deepEqual(app.stored(),data);
 assert.deepEqual(app.writes,[]);
});

test('finishing a goal’s active next step from Today confirms the goal stays open',()=>{
 const goal=row('goal',{bucket:'long',nextStep:'Measure the hinge',nextStepTaskId:'step'});
 const task=row('step',{text:goal.nextStep,bucket:'short',goalId:goal.id,plannedFor:today});
 const app=load([goal,task]);
 app.clickInPriority(task.text,'Mark done');
 assert.match(app.status(),/Next step completed\. The goal is still active/);
 assert.equal(app.stored()[0].done,false);
 assert.equal(app.stored()[1].done,true);
 assert.equal(app.undoVisible(),true);
 app.tab('Long-term · 1');assert.ok(app.completedGoalItems('li').includes(task.text));
 app.undo();assert.deepEqual(app.stored(),[goal,task].map(e=>JSON.parse(JSON.stringify(e))));
});

test('finishing a different linked task does not say the goal’s next step is completed',()=>{
 const goal=row('goal',{bucket:'long',nextStep:'Measure the hinge',nextStepTaskId:'next'});
 const next=row('next',{text:goal.nextStep,bucket:'short',goalId:goal.id});
 const other=row('other',{text:'Find screws',bucket:'short',goalId:goal.id,plannedFor:today});
 const app=load([goal,next,other]);app.clickInPriority(other.text,'Mark done');
 assert.match(app.status(),/goal’s completed steps/);
 assert.doesNotMatch(app.status(),/Next step completed/);
 assert.equal(app.stored()[1].done,false);
 assert.equal(app.stored()[2].done,true);
});

test('saved-date Search browses recent captures without keywords using local inclusive dates',()=>{
 const now=[2026,11,9,12];
 const latest=row('Tomorrow deadline',{created:+new Date(2026,11,9,0,1),due:'2026-12-10'});
 const boundary=row('Saved at the boundary',{created:+new Date(2026,11,3,0,0)});
 const tooOld=row('Due today but saved earlier',{created:+new Date(2026,11,2,23,59),due:'2026-12-09'});
 const legacy=row('Legacy without time');
 const app=load([latest,boundary,tooOld,legacy],{now});app.tab('Search');
 const savedWhen=app.entryNode('search-saved-when');assert.ok(savedWhen);
 savedWhen.value='week';savedWhen.onchange();
 assert.deepEqual(app.cardTitles(),[latest.text,boundary.text]);
 assert.ok(app.nodes('div').some(line=>/Saved .*Dec 9/.test(line)));
 assert.ok(app.nodes('div').some(line=>/Due .*Dec 10/.test(line)));
 savedWhen.value='month';savedWhen.onchange();
 assert.deepEqual(app.cardTitles(),[latest.text,boundary.text,tooOld.text]);
 savedWhen.value='all';savedWhen.onchange();app.search('legacy');
 assert.deepEqual(app.cardTitles(),[legacy.text]);assert.deepEqual(app.writes,[]);
});

test('custom saved dates intersect category and keywords and survive opening a result',()=>{
 const time=+new Date(2026,10,5,23,59);
 const idea=row('a',{bucket:'ideas',text:'Café garden idea',created:time});
 const task=row('b',{text:'Café garden task',created:time});
 const next=row('c',{bucket:'ideas',text:'Café garden later',created:+new Date(2026,10,6,0,0)});
 const app=load([idea,task,next]);app.tab('Search');app.filterSearch('idea');app.search('garden cafe');
 const pick=app.entryNode('search-saved-when');assert.ok(pick);pick.value='custom';pick.onchange();
 const start=app.entryNode('search-saved-from'),end=app.entryNode('search-saved-to');
 assert.ok(start&&end);start.value='2026-11-05';start.onchange();
 end.value='2026-11-04';end.onchange();
 assert.deepEqual(app.cardTitles(),[]);assert.ok(app.nodes('p').includes('The end date must be on or after the start date.'));
 end.value='2026-11-05';end.onchange();
 assert.deepEqual(app.cardTitles(),[idea.text]);app.entryNode('search-result-a').onclick();app.click('Back to results');
 assert.deepEqual(app.cardTitles(),[idea.text]);assert.equal(app.focused('search-result-a'),true);
 assert.equal(app.entryNode('search-saved-from').value,'2026-11-05');
 assert.equal(app.entryNode('search-saved-to').value,'2026-11-05');
 assert.deepEqual(app.stored(),[idea,task,next]);assert.deepEqual(app.writes,[]);
});

test('saved-today Search refreshes at local midnight without erasing the filter',()=>{
 const now=[2026,11,9,23,59];
 const app=load([row('Late thought',{created:+new Date(2026,11,9,23,30)})],{now});app.tab('Search');
 const pick=app.entryNode('search-saved-when');assert.ok(pick);pick.value='today';pick.onchange();
 assert.deepEqual(app.cardTitles(),['Late thought']);
 app.setActive(app.entryNode('search-result-Late thought'));now[2]=10;now[3]=0;app.resume('focus');
 assert.deepEqual(app.cardTitles(),[]);assert.equal(pick.value,'today');
 assert.equal(pick.focused,true);
});

test('Weekly review summarizes real completions, upcoming dates and goals without a step',()=>{
 const rows=[
  row('finished',{done:true,completedOn:'2026-12-03'}),
  row('old-finished',{done:true,completedOn:'2026-12-02'}),
  row('unknown-finished',{done:true}),
  row('future-finished',{done:true,completedOn:'2026-12-10'}),
  row('overdue',{due:'2026-11-09'}),
  row('last-day',{bucket:'short',due:'2026-12-15',plannedFor:'2026-12-09'}),
  row('beyond',{due:'2026-12-16',plannedFor:'2026-12-10'}),
  row('birthday',{bucket:'short',kind:'date',due:'2025-12-12',repeatYearly:true}),
  row('archive-date',{bucket:'short',kind:'date',due:'2026-12-12',done:true}),
  row('goal-no-step',{bucket:'long'}),
  row('goal-with-step',{bucket:'long',nextStep:'Call the office'})
 ];
 const app=load(rows),panel=app.entryNode('weekly-review');
 assert.ok(panel);assert.equal(panel.open,false);
 assert.equal(app.entryNode('weekly-review-progress'),undefined);
 panel.open=true;panel.ontoggle();
 assert.equal(app.entryNode('weekly-review-progress').textContent,'Finished in the past 7 days · 1');
 assert.equal(app.entryNode('weekly-review-dates').textContent,'Deadlines & important dates · 3');
 assert.equal(app.entryNode('weekly-review-goals').textContent,'Goals missing a next step · 1');
 for(const id of ['progress-finished','dates-overdue','dates-last-day','dates-birthday','goals-goal-no-step']) assert.ok(app.entryNode('weekly-open-'+id),id);
 for(const id of ['progress-old-finished','progress-unknown-finished','progress-future-finished','dates-beyond','dates-archive-date','goals-goal-with-step']) assert.equal(app.entryNode('weekly-open-'+id),undefined,id);
 app.entryNode('weekly-open-goals-goal-no-step').onclick();
 assert.equal(app.heading(),'Long-term');
 assert.equal(app.focused('entry-goal-no-step'),true);
 app.tab('Today');
 assert.equal(app.entryNode('weekly-review').open,true);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});

test('Weekly review shows a small preview and expands to all recent completions on request',()=>{
 const rows=Array.from({length:5},(_,i)=>row('done-'+i,{done:true,completedOn:'2026-12-0'+(i+3)}));
 const app=load(rows),panel=app.entryNode('weekly-review');assert.ok(panel);panel.open=true;panel.ontoggle();
 assert.ok(app.entryNode('weekly-open-progress-done-4'));
 assert.equal(app.entryNode('weekly-open-progress-done-0'),undefined);
 const more=app.entryNode('weekly-more-progress');
 assert.equal(more.childNodes[0].textContent,'Show 2 more');
 more.open=true;more.ontoggle();
 assert.ok(app.entryNode('weekly-open-progress-done-0'));
 assert.deepEqual(app.writes,[]);
});

test('an open Weekly review moves its local seven-day windows at midnight',()=>{
 const now=[2026,11,9,23,59];
 const app=load([row('boundary',{done:true,completedOn:'2026-12-03'}),row('Tomorrow in a week',{due:'2026-12-16'})],{now});
 const panel=app.entryNode('weekly-review');assert.ok(panel);panel.open=true;panel.ontoggle();
 assert.ok(app.entryNode('weekly-open-progress-boundary'));
 assert.equal(app.entryNode('weekly-open-dates-Tomorrow in a week'),undefined);
 now[2]=10;now[3]=0;app.resume('focus');
 assert.equal(app.entryNode('weekly-review').open,true);
 assert.equal(app.entryNode('weekly-open-progress-boundary'),undefined);
 assert.ok(app.entryNode('weekly-open-dates-Tomorrow in a week'));
 assert.deepEqual(app.writes,[]);
});

test('Inbox batch filing moves selected captures to Short-term in one write with their dates and plans intact',()=>{
 const goal=row('goal',{bucket:'long',nextStep:'Open draft',nextStepTaskId:'a'});
 const a=row('a',{text:'Open draft',due:'2026-12-09',plannedFor:'2026-12-09',todayRank:0,extraPlanFor:'2026-12-10',extraPlanRank:0,goalId:'goal'});
 const b=row('b',{text:'Another thought'}), c=row('c',{text:'Keep me here'});
 const app=load([a,b,c,goal]);app.tab('Inbox · 3');
 const start=app.entryNode('inbox-batch-start');assert.ok(start);start.onclick();
 for(const id of ['a','b']){const x=app.entryNode('inbox-batch-pick-'+id);x.checked=true;x.onchange()}
 const dest=app.entryNode('inbox-batch-destination');dest.value='short';dest.onchange();
 assert.equal(app.entryNode('inbox-batch-submit').textContent,'Move 2 to Short-term');assert.deepEqual(app.writes,[]);
 app.entryNode('inbox-batch-form').onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored(),[{...a,bucket:'short'},{...b,bucket:'short'},c,goal]);
 assert.equal(app.writes.length,1);assert.equal(app.heading(),'Inbox');
});

test('Inbox batch filing blocks Ideas when a selected capture has a deadline, plan, or goal link',()=>{
 const rows=[row('dated',{due:'2026-12-09'}),row('planned',{extraPlanFor:'2026-12-10'}),row('linked',{goalId:'g'}),row('plain')];
 const app=load(rows);app.tab('Inbox · 4');
 const start=app.entryNode('inbox-batch-start');assert.ok(start);start.onclick();
 const dest=app.entryNode('inbox-batch-destination');dest.value='ideas';dest.onchange();
 for(const id of ['dated','planned','linked','plain']){const x=app.entryNode('inbox-batch-pick-'+id);x.checked=true;x.onchange()}
 const submit=app.entryNode('inbox-batch-submit');assert.equal(submit.disabled,true);
 assert.match(app.entryNode('inbox-batch-note').textContent,/3 selected items/);
 app.entryNode('inbox-batch-form').onsubmit({preventDefault(){}});assert.deepEqual(app.writes,[]);
 for(const id of ['dated','planned','linked']){const x=app.entryNode('inbox-batch-pick-'+id);x.checked=false;x.onchange()}
 assert.equal(submit.disabled,false);
 app.entryNode('inbox-batch-form').onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored(),[...rows.slice(0,3),{...rows[3],bucket:'ideas'}]);
});

test('Inbox batch cancellation and failed storage leave every item unchanged',()=>{
 const rows=[row('a'),row('b')],app=load(rows,{failPrimary:true});app.tab('Inbox · 2');
 const start=app.entryNode('inbox-batch-start');assert.ok(start);start.onclick();
 const dest=app.entryNode('inbox-batch-destination');dest.value='short';dest.onchange();
 const pick=app.entryNode('inbox-batch-pick-a');pick.checked=true;pick.onchange();
 app.entryNode('inbox-batch-form').onsubmit({preventDefault(){}});
 assert.equal(app.entryNode('inbox-batch-pick-a').checked,true);
 assert.match(app.status(),/Nothing was moved/);assert.deepEqual(app.stored(),rows);
 app.entryNode('inbox-batch-cancel').onclick();
 assert.equal(app.entryNode('inbox-batch-form'),undefined);assert.deepEqual(app.writes,[]);
});

test('Inbox batch filing cannot overwrite another tab and closes the stale selection after loading latest',()=>{
 const rows=[row('a'),row('b')],store=new Map([['quick-capture-v1',JSON.stringify(rows)]]);
 const app=load(rows,{sharedStore:store});app.tab('Inbox · 2');app.entryNode('inbox-batch-start').onclick();
 const dest=app.entryNode('inbox-batch-destination');dest.value='short';dest.onchange();
 const pick=app.entryNode('inbox-batch-pick-a');pick.checked=true;pick.onchange();
 const latest=[{...rows[0],due:'2026-12-11'},rows[1]];store.set('quick-capture-v1',JSON.stringify(latest));
 app.entryNode('inbox-batch-form').onsubmit({preventDefault(){}});
 assert.equal(app.refreshVisible(),true);assert.deepEqual(app.stored(),latest);assert.deepEqual(app.writes,[]);
 app.refresh();assert.equal(app.entryNode('inbox-batch-form'),undefined);
 assert.deepEqual(app.stored(),latest);assert.deepEqual(app.writes,[]);
});

test('a weekly task schedules one future weekday without copying plans and Undo restores the original',()=>{
 const a=row('weekly',{text:'Water the plants',bucket:'short',due:'2026-11-25',plannedFor:'2026-12-09',todayRank:0,extraPlanFor:'2026-12-10',extraPlanRank:0,weeklyRepeat:true,firstStep:'Fill the can'});
 const app=load([a]);app.clickInPriority(a.text,'Mark done');
 const records=app.stored(), finished=records.find(e=>e.id===a.id), next=records.find(e=>e.id!==a.id);
 assert.equal(records.length,2);assert.equal(finished.done,true);assert.equal(finished.completedOn,today);
 assert.equal(finished.weeklyRepeat,undefined);
 assert.equal(next.text,a.text);assert.equal(next.firstStep,a.firstStep);
 assert.equal(next.due,'2026-12-16');assert.equal(next.weeklyRepeat,true);
 assert.equal(next.plannedFor,undefined);assert.equal(next.extraPlanFor,undefined);
 assert.deepEqual(app.order(),[]);assert.equal(app.writes.length,1);
 assert.match(app.status(),/Next due .*Dec 16/);
 app.undo();assert.deepEqual(app.stored(),[a]);assert.equal(app.writes.length,2);
});

test('completing a weekly task before its deadline schedules a week after the due date, not after today',()=>{
 const a=row('weekly',{text:'Run report',bucket:'short',due:'2026-12-11',plannedFor:today,weeklyRepeat:true});
 const app=load([a]);app.clickInPriority(a.text,'Mark done');
 assert.equal(app.stored().find(e=>!e.done)?.due,'2026-12-18');
 const reopened=load(app.stored());reopened.tab('Done · 1');reopened.click('Restore');
 assert.equal(reopened.stored().filter(e=>e.weeklyRepeat).length,1);
 assert.equal(reopened.stored().find(e=>e.id===a.id)?.done,false);
});

test('a failed weekly completion writes neither the completion nor a future occurrence',()=>{
 const a=row('weekly',{text:'Run report',bucket:'short',due:'2026-12-09',plannedFor:today,weeklyRepeat:true});
 const app=load([a],{failPrimary:true});app.clickInPriority(a.text,'Mark done');
 assert.deepEqual(app.stored(),[a]);assert.deepEqual(app.order(),[a.text]);assert.equal(app.undoVisible(),false);
 assert.match(app.status(),/nothing changed/i);
});

test('Short-term Task options can start and stop weekly repeat without changing a due date or plans',()=>{
 const a=row('a',{text:'Wash apron',bucket:'short',due:'2026-12-10',plannedFor:today});
 const undated=row('undated',{bucket:'short'}),app=load([a,undated]);app.tab('Short-term · 2');
 const repeat=app.entryNode('weekly-toggle-a');assert.ok(repeat);assert.equal(repeat.textContent,'Repeat weekly');
 assert.equal(app.entryNode('weekly-toggle-undated'),undefined);
 repeat.onclick();
 assert.deepEqual(app.stored(),[{...a,weeklyRepeat:true},undated]);
 assert.equal(app.entryNode('weekly-toggle-a').textContent,'Stop weekly repeat');
 assert.ok(app.nodes('span').includes('Repeats weekly'));
 app.tab('Today');assert.ok(app.nodes('span').includes('Repeats weekly'));
 app.tab('Short-term · 2');app.entryNode('weekly-toggle-a').onclick();
 assert.deepEqual(app.stored(),[a,undated]);
});

test('clearing a weekly Short-term deadline stops recurrence in the same saved change',()=>{
 const a=row('a',{bucket:'short',due:today,weeklyRepeat:true}),app=load([a]);app.tab('Short-term · 1');
 app.openShortDeadline('a');
 app.click('Clear deadline');
 assert.deepEqual(app.stored(),[{...a,due:'',weeklyRepeat:undefined}].map(e=>JSON.parse(JSON.stringify(e))));
 assert.match(app.status(),/weekly repeat stopped/i);
});

test('linking a weekly task to a goal explicitly stops repeat and preserves the task',()=>{
 const a=row('a',{bucket:'short',due:today,weeklyRepeat:true}), g=row('g',{bucket:'long'});
 const app=load([a,g]);app.tab('Short-term · 1');app.linkTask('a','g');
 const {weeklyRepeat,...oneOff}=a;
 assert.deepEqual(app.stored(),[{...oneOff,goalId:'g'},g]);assert.match(app.status(),/weekly repeat stopped/i);
});

test('weekly repeat survives backup import and skips missed dates across daylight-saving time',async()=>{
 const a=row('weekly-dst',{text:'Sunday task',bucket:'short',due:'2026-03-01',weeklyRepeat:true});
 const app=load([],{now:[2026,2,8,12]});
 await app.importRows([a]);assert.deepEqual(app.stored(),[a]);
 app.tab('Short-term · 1');app.click('Mark done');
 assert.equal(app.stored().find(e=>!e.done)?.due,'2026-03-15');
 assert.equal(app.stored().find(e=>e.done)?.completedOn,'2026-03-08');
});

test('Focus on Today opens only the chosen task with the full note, first step, deadline and goal',()=>{
 const a=row('a',{text:'Start report\nAdd the final figures.',bucket:'short',due:today,plannedFor:today,firstStep:'Open the spreadsheet',goalId:'g'});
 const b=row('b',{text:'Other task',plannedFor:today}), g=row('g',{text:'Finish December reporting',bucket:'long'});
 const app=load([a,b,g]);
 assert.equal(app.entryNode('focus-task-panel'),undefined);
 const focus=app.entryNode('focus-today-a');assert.ok(focus);focus.onclick();
 assert.ok(app.entryNode('focus-task-panel'));
 assert.deepEqual(app.cardTitles(),[a.text]);
 assert.ok(app.nodes('p').includes('Start with: Open the spreadsheet'));
 assert.ok(app.nodes('p').includes('Goal: Finish December reporting'));
 assert.ok(app.nodes('p').some(line=>/Due today.*Dec 9/.test(line)));
 app.click('Back to Today');
 assert.equal(app.entryNode('focus-task-panel'),undefined);
 assert.equal(app.entryNode('focus-today-a').focused,true);
 assert.deepEqual(app.order(),[a.text,b.text]);assert.deepEqual(app.writes,[]);
});

test('marking a focused task done returns to Today and uses normal Undo',()=>{
 const a=row('a',{bucket:'short',plannedFor:today}),b=row('b',{plannedFor:today});
 const app=load([a,b]);const focus=app.entryNode('focus-today-a');assert.ok(focus);focus.onclick();
 app.click('Mark done');
 assert.equal(app.entryNode('focus-task-panel'),undefined);
 assert.equal(app.stored()[0].done,true);assert.equal(app.undoVisible(),true);
 app.undo();
 assert.deepEqual(app.stored(),[a,b]);assert.deepEqual(app.order(),['a','b']);
});

test('the one-task view stays open after a failed save and clears at midnight',()=>{
 const now=[2026,11,9,23,59],a=row('a',{plannedFor:today});
 const app=load([a],{now,failPrimary:true});const focus=app.entryNode('focus-today-a');assert.ok(focus);focus.onclick();
 app.click('Mark done');
 assert.ok(app.entryNode('focus-task-panel'));assert.match(app.status(),/couldn’t mark/i);assert.deepEqual(app.stored(),[a]);
 now[2]=10;now[3]=0;app.resume('focus');
 assert.equal(app.entryNode('focus-task-panel'),undefined);assert.equal(app.entryNode('focus-today-a'),undefined);
 assert.deepEqual(app.writes,[]);
});

test('Focus Escape and list navigation exit without changing the selected priority',()=>{
 const a=row('a',{plannedFor:today}),app=load([a]);
 app.entryNode('focus-today-a').onclick();
 const focused=app.entryNode('focus-task-panel');let handled=false;
 focused.onkeydown({key:'Escape',preventDefault(){handled=true}});
 assert.equal(handled,true);assert.equal(app.entryNode('focus-today-a').focused,true);
 app.entryNode('focus-today-a').onclick();app.tab('Search');app.tab('Today');
 assert.equal(app.entryNode('focus-task-panel'),undefined);assert.deepEqual(app.order(),['a']);assert.deepEqual(app.writes,[]);
});

test('capture can save an explicit dictated deadline, but ordinary Save leaves the note undated',()=>{
 const text='Call the plumber, due tomorrow.';
 const app=load([]);app.jumpToCapture();app.typeDraft(text);
 const pick=app.deadlineCapture();assert.equal(pick.hidden,false);assert.match(pick.textContent,/Save with deadline.*Dec 10/);
 app.capture(text);assert.equal(app.stored()[0].due,'');assert.equal(app.stored()[0].text,text);
 app.jumpToCapture();app.typeDraft(text);app.deadlineCapture().onclick();
 assert.equal(app.stored()[0].due,'2026-12-10');assert.equal(app.stored()[0].text,text);
 assert.equal(app.stored()[0].bucket,'inbox');assert.equal(app.stored()[0].plannedFor,undefined);
 assert.equal(app.draft(),'');
});

test('capture deadline suggestions accept clear weekdays and ISO dates, not ambiguous phrases or batch notes',()=>{
 const app=load([]);app.jumpToCapture();
 for(const [note,label] of [['Call the shop due Friday','Dec 11'],['Send the estimate, due on 2027-01-04','Jan 4']]){
  app.typeDraft(note);assert.equal(app.deadlineCapture().hidden,false);assert.ok(app.deadlineCapture().textContent.includes(label));
 }
 for(const note of ['Check tomorrow','Receipt not due tomorrow','First due today, other due tomorrow','Submit due Wednesday','Due tomorrow','Call the shop\nSend the estimate due Friday','Due on 2026-02-30','Check amount due tomorrow or Friday','Jot the words “due tomorrow”']){
  app.typeDraft(note);assert.equal(app.deadlineCapture().hidden,true,note);
 }
 app.discard();app.jumpToCapture();app.tab('Inbox · 0');app.click('Ideas · 0');app.jumpToCapture();app.typeDraft('Make a note due tomorrow');
 assert.equal(app.deadlineCapture().hidden,true);
});

test('a stale relative capture deadline asks for a second tap after midnight without dropping the draft',()=>{
 const now=[2026,11,9,23,59],app=load([],{now});app.jumpToCapture();app.typeDraft('Send catalog due tomorrow');
 const old=app.deadlineCapture().textContent;assert.match(old,/Dec 10/);
 now[2]=10;now[3]=0;app.deadlineCapture().onclick();
 assert.deepEqual(app.stored(),[]);assert.equal(app.draft(),'Send catalog due tomorrow');
 assert.match(app.deadlineCapture().textContent,/Dec 11/);assert.match(app.status(),/date changed/i);
 app.deadlineCapture().onclick();assert.equal(app.stored()[0].due,'2026-12-11');
});

test('failed deadline capture keeps the full local draft and its visible date choice',()=>{
 const app=load([],{failPrimary:true});app.jumpToCapture();app.typeDraft('Call the shop due Friday');const pick=app.deadlineCapture();
 assert.equal(pick.hidden,false);pick.onclick();
 assert.deepEqual(app.stored(),[]);assert.equal(app.draft(),'Call the shop due Friday');
 assert.match(pick.textContent,/Dec 11/);assert.match(app.status(),/couldn’t save/i);
});

function openPortableToday(app){
 const panel=app.entryNode('today-plan-copy');
 assert.ok(panel,'Today has a collapsed portable plan panel');
 assert.notEqual(panel.open,true);
 panel.open=true;panel.ontoggle();
 const field=app.entryNode('today-plan-text');
 assert.equal(field.readOnly,true);
 return field;
}
test('portable Today preview follows manual rank and includes only relevant dates, tasks, and visible goals',()=>{
 const data=[
  row('Second choice',{plannedFor:today,todayRank:2}),
  row('First choice',{plannedFor:today,todayRank:1,firstStep:'Open the document'}),
  row('Late task',{due:yesterday}),
  row('Today appointment',{bucket:'short',kind:'date',due:today}),
  row('Next week due',{due:'2026-12-16'}),
  row('Beyond this week',{due:'2026-12-17'}),
  row('Old date',{bucket:'short',kind:'date',due:yesterday}),
  row('Yearly date',{bucket:'short',kind:'date',repeatYearly:true,due:'2022-12-10'}),
  row('Yesterday only',{plannedFor:yesterday}),
  row('Tomorrow only',{plannedFor:'2026-12-10'}),
  row('Private parked idea',{bucket:'ideas'}),
  row('Inbox without a plan'),
  row('Already done',{plannedFor:today,done:true}),
  row('Visible goal',{bucket:'long',nextStep:'Measure the bed'}),
  row('Hidden goal',{bucket:'long',hideGoalPreview:true,nextStep:'A private step'})
 ];
 const app=load(data);
 const {value}=openPortableToday(app);
 assert.match(value,/Plan for Wed, Dec 9, 2026/);
 assert.match(value,/My priorities\n1\. First choice\n   First step: Open the document\n2\. Second choice/);
 assert.match(value,/Overdue · Tue, Dec 8: Late task/);
 assert.match(value,/Important date · Wed, Dec 9: Today appointment/);
 assert.match(value,/Important date · Thu, Dec 10: Yearly date/);
 assert.match(value,/Due · Wed, Dec 16: Next week due/);
 assert.match(value,/Visible goal\n   Next: Measure the bed/);
 assert.doesNotMatch(value,/Beyond this week|Old date|Yesterday only|Tomorrow only|Private parked|Inbox without|Already done|Hidden goal/);
 assert.deepEqual(app.writes,[]);
 assert.deepEqual(app.stored(),data);
});
test('portable Today copies only after an explicit action and copies exactly the preview',async()=>{
 const copied=[];
 const app=load([row('Ready',{plannedFor:today})],{clipboard:{async writeText(value){copied.push(value)}}});
 const field=openPortableToday(app);
 assert.deepEqual(copied,[]);
 await app.entryNode('today-plan-copy-button').onclick();
 assert.deepEqual(copied,[field.value]);
 assert.match(app.entryNode('today-plan-copy-status').textContent,/Plan copied/);
 assert.deepEqual(app.writes,[]);
});
test('portable Today leaves a selected preview if clipboard access fails',async()=>{
 for(const clipboard of [null,{async writeText(){throw Error('no clipboard access')}}]){
  const app=load([row('Ready',{plannedFor:today})],{clipboard});
  const field=openPortableToday(app);
  await app.entryNode('today-plan-copy-button').onclick();
  assert.ok(field.focused&&field.selected);
  assert.match(app.entryNode('today-plan-copy-status').textContent,/use Copy/);
 }
});
test('portable Today refuses to copy yesterday’s open preview after midnight',async()=>{
 const now=[2026,11,9,23,59],copied=[];
 const app=load([row('Old choice',{plannedFor:today}),row('New choice',{plannedFor:'2026-12-10'})],{now,clipboard:{async writeText(value){copied.push(value)}}});
 assert.match(openPortableToday(app).value,/Old choice/);
 now.splice(0,5,2026,11,10,0,1);
 await app.entryNode('today-plan-copy-button').onclick();
 assert.deepEqual(copied,[]);
 assert.match(openPortableToday(app).value,/New choice/);
 assert.doesNotMatch(app.entryNode('today-plan-text').value,/Old choice/);
});

function openProgressLog(app){
 const panel=app.entryNode("goal-log-Garden");panel.open=true;panel.ontoggle?.();
}
function goalLogApp(rows,settings){
 const app=load(rows,settings);
 app.tab('Long-term · 1');
 return app;
}
function submitProgress(app,goal,value){
 const field=app.entryNode('goal-log-note-'+goal),form=app.entryNode('goal-log-form-'+goal);
 assert.ok(field&&form,'progress note form');
 field.value=value;
 form.onsubmit({preventDefault(){}});
}
test('goal progress records a dated local note without changing the goal or adding tasks or Today rows',()=>{
 const goal=row('Garden',{bucket:'long',nextStep:'Measure bed',milestone:'First planting',due:'2026-12-14'});
 const task=row('Buy seeds',{bucket:'short',goalId:goal.id,plannedFor:today});
 const app=goalLogApp([goal,task]);
 const log=app.entryNode('goal-log-Garden');
 assert.ok(log,'progress log');
 assert.equal(log.open,false);
 submitProgress(app,goal.id,' Measured the yard.\nOne side is shady. ');
 const [saved,unchanged]=app.stored(),[note]=saved.progressNotes;
 assert.equal(note.date,today);
 assert.equal(note.text,'Measured the yard.\nOne side is shady.');
 assert.deepEqual({...saved,progressNotes:undefined},{...goal,progressNotes:undefined});
 assert.deepEqual(unchanged,task);
 assert.equal(app.entryNode('goal-log-Garden').open,true);
 app.tab('Today');
 assert.doesNotMatch(app.nodes('p').join('\n'),/Measured the yard/);
 assert.equal(app.stored().length,2);
});
test('progress log reloads and leaves completion and restore separate from notes',()=>{
 const goal=row('Garden',{bucket:'long',progressNotes:[{id:'n1',date:yesterday,text:'Old sample'},{id:'n2',date:today,text:'New sample'}]});
 const app=goalLogApp([goal]);openProgressLog(app);
 assert.deepEqual(app.nodes('li').filter(n=>/sample/.test(n)),['New sample','Old sample']);
 app.click('Complete goal');
 app.tab('Done · 1');openProgressLog(app);
 assert.deepEqual(app.nodes('li').filter(n=>/sample/.test(n)),['New sample','Old sample']);
 assert.equal(app.entryNode('goal-log-form-Garden'),undefined);
 app.click('Restore');
 assert.deepEqual(app.stored()[0].progressNotes,goal.progressNotes);
});
test('progress log edits preserve the recorded day and removal requires a second click',()=>{
 const note={id:'n1',date:yesterday,text:'Original note'};
 const app=goalLogApp([row('Garden',{bucket:'long',progressNotes:[note]})]);openProgressLog(app);
 app.click('Edit progress note');
 submitProgress(app,'Garden','Revised note');
 assert.deepEqual(app.stored()[0].progressNotes,[{...note,text:'Revised note'}]);
 app.click('Remove progress note');
 assert.equal(app.stored()[0].progressNotes.length,1);
 app.click('Keep note');
 assert.equal(app.stored()[0].progressNotes.length,1);
 app.click('Remove progress note');
 app.click('Remove this note');
 assert.equal(app.stored()[0].progressNotes,undefined);
 assert.ok(app.entryNode('goal-log-form-Garden'));
});
test('progress log retains the draft on a device storage failure',()=>{
 const goal=row('Garden',{bucket:'long'});
 const app=goalLogApp([goal],{failPrimary:true});
 submitProgress(app,'Garden','Keep this draft');
 assert.equal(app.entryNode('goal-log-note-Garden').value,'Keep this draft');
 assert.deepEqual(app.stored(),[goal]);
 assert.match(app.status(),/draft is still here/);
});
test('goal progress survives an export and import and invalid note data does not hide the goal',async()=>{
 const goal=row('Garden',{bucket:'long',progressNotes:[{id:'n1',date:yesterday,text:'Restore this note'}]});
 const source=goalLogApp([goal]);
 source.exportEntries();
 const target=load([]);
 await target.importRows(JSON.parse(await source.downloads[0].text()));
 assert.deepEqual(target.stored(),[goal]);
 target.tab('Long-term · 1');openProgressLog(target);
 assert.equal(target.nodes('li').includes('Restore this note'),true);
 const broken={...goal,progressNotes:[{id:'n1',date:'bad',text:'Keep this original'}]};
 const safe=goalLogApp([broken]);
 assert.equal(safe.entryNode('goal-log-form-Garden'),undefined);
 assert.equal(safe.nodes('p').includes('The saved progress log couldn’t be read. Its original data is still in your backup.'),true);
 assert.deepEqual(safe.stored(),[broken]);
});

function previewDatedBatch(app,draft){
 app.jumpToCapture();app.typeDraft(draft);app.batchOpen();
 assert.equal(app.batchPreviewVisible(),true);
}
function chooseBatchDue(app,index){
 const box=app.batchDeadline(index);
 assert.ok(box,'per-line date offer');
 box.checked=true;box.onchange();
}
test('split capture can keep some recognized lines undated and attaches only the deadlines explicitly chosen',()=>{
 const draft='Call the office, due tomorrow\nBring the forms due Friday\nA separate idea\nNot due tomorrow';
 const app=load([]);
 previewDatedBatch(app,draft);
 assert.equal(app.batchDeadline(0)?.value,'2026-12-10');
 assert.equal(app.batchDeadline(1)?.value,'2026-12-11');
 assert.equal(app.batchDeadline(0)?.checked,false);
 assert.equal(app.batchDeadline(1)?.checked,false);
 assert.equal(app.batchDeadline(2),undefined);
 assert.equal(app.batchDeadline(3),undefined);
 chooseBatchDue(app,0);
 app.batchSave();
 assert.deepEqual(app.stored().map(e=>[e.text,e.due,e.bucket,e.plannedFor]),draft.split('\n').map((line,index)=>[line,index===0?'2026-12-10':'','inbox',undefined]));
 assert.equal(app.draft(),'');
 assert.match(app.status(),/1 deadline/);
});
test('split capture does not save outdated relative choices after midnight and keeps unchanged exact choices',()=>{
 const now=[2026,11,9,23,59];
 const app=load([],{now});
 const draft='Renew pass due tomorrow\nConfirm figures due 2026-12-15';
 previewDatedBatch(app,draft);
 chooseBatchDue(app,0);chooseBatchDue(app,1);
 now.splice(0,5,2026,11,10,0,1);
 app.batchSave();
 assert.deepEqual(app.stored(),[]);
 assert.equal(app.draft(),draft);
 assert.equal(app.batchDeadline(0).checked,false);
 assert.equal(app.batchDeadline(0).value,'2026-12-11');
 assert.equal(app.batchDeadline(1).checked,true);
 assert.match(app.batchStatus(),/review/i);
 chooseBatchDue(app,0);app.batchSave();
 assert.deepEqual(app.stored().map(e=>e.due),['2026-12-11','2026-12-15']);
});
test('split capture on resume updates stale deadline choices without saving anything',()=>{
 const now=[2026,11,9,23,59],app=load([],{now});
 previewDatedBatch(app,'Send results due today\nBring paper');
 chooseBatchDue(app,0);
 now.splice(0,5,2026,11,10,0,1);app.resume('visibilitychange');
 assert.equal(app.batchDeadline(0).value,'2026-12-10');
 assert.equal(app.batchDeadline(0).checked,false);
 assert.deepEqual(app.stored(),[]);
 assert.match(app.batchStatus(),/review/i);
});
test('split capture preserves deadline choices and the raw draft if the whole batch cannot be saved',()=>{
 const app=load([],{failPrimary:true}),draft='Send results due today\nBring paper';
 previewDatedBatch(app,draft);chooseBatchDue(app,0);app.batchSave();
 assert.equal(app.batchDeadline(0).checked,true);
 assert.equal(app.draft(),draft);
 assert.deepEqual(app.stored(),[]);
 assert.match(app.batchStatus(),/draft is still here/);
});
test('split capture clears application choices when the draft is changed or the split is canceled',()=>{
 const app=load([]),draft='Send results due today\nBring paper';
 previewDatedBatch(app,draft);chooseBatchDue(app,0);
 app.typeDraft('Send results due tomorrow\nBring paper');
 assert.equal(app.batchPreviewVisible(),false);
 app.batchOpen();assert.equal(app.batchDeadline(0).checked,false);
 chooseBatchDue(app,0);app.batchCancel();app.batchOpen();
 assert.equal(app.batchDeadline(0).checked,false);
});

test('a start cue can be edited independently of a task due date, first step, and manually picked plans',()=>{
 const task=row('Pay the bill',{bucket:'short',due:'2026-12-12',firstStep:'Open statement',plannedFor:today,todayRank:0,extraPlanFor:'2026-12-10',extraPlanRank:1});
 const app=load([task]);
 app.clickInPriority(task.text,'Edit');
 app.setField('start-cue-'+task.id,'  After lunch  ');app.submitEntryEdit(task.id);
 assert.deepEqual(app.stored(),[{...task,startCue:'After lunch'}]);
 assert.ok(app.nodes('p').includes('When to start: After lunch'));
 assert.ok(app.nodes('p').includes('Start with: Open statement'));
 app.clickInPriority(task.text,'Edit');
 app.setField('start-cue-'+task.id,'');app.submitEntryEdit(task.id);
 assert.deepEqual(app.stored(),[task]);
 assert.ok(!app.nodes('p').includes('When to start: After lunch'));
});
test('a start cue is visible in the manually picked Today and Tomorrow plans and the Focus view',()=>{
 const task=row('Pay the bill',{plannedFor:today,extraPlanFor:'2026-12-10',startCue:'After lunch',firstStep:'Open statement'});
 const app=load([task,row('Unplanned idea',{bucket:'ideas',startCue:'Private idea cue'})]);
 assert.equal(app.nodes('p').filter(text=>text==='When to start: After lunch').length,2);
 app.clickInPriority(task.text,'Focus');
 assert.ok(app.nodes('p').includes('When to start: After lunch'));
 assert.ok(app.nodes('p').includes('Start with: Open statement'));
 assert.doesNotMatch(app.nodes('p').join('\n'),/Private idea cue/);
 app.click('Back to Today');
 assert.match(openPortableToday(app).value,/When to start: After lunch\n   First step: Open statement/);
 assert.deepEqual(app.writes,[]);
});
test('a start cue survives backups and malformed optional cue data does not hide a task',async()=>{
 const task=row('Pay the bill',{bucket:'short',startCue:'After lunch'});
 const legacy=row('Old item',{bucket:'short',startCue:{unknown:true}});
 const app=load([task,legacy]);app.exportEntries();
 const restored=load([]);
 await restored.importRows(JSON.parse(await app.downloads[0].text()));
 restored.tab('Short-term · 2');
 assert.ok(restored.cardTitles().includes('Old item'));
 assert.ok(restored.nodes('p').includes('When to start: After lunch'));
 assert.deepEqual(restored.stored(),[task,legacy]);
});
test('a start cue remains on the next weekly task and an explicit copy of a finished task',()=>{
 const weekly=row('Weekly checklist',{bucket:'short',weeklyRepeat:true,due:today,startCue:'After sweeping',plannedFor:today});
 const done=row('Send package',{bucket:'short',done:true,startCue:'After printing the label'});
 const app=load([weekly,done]);
 app.clickInPriority(weekly.text,'Mark done');
 const occurrence=app.stored().find(e=>e.text===weekly.text&&!e.done);
 assert.equal(occurrence.startCue,'After sweeping');
 assert.equal(occurrence.plannedFor,undefined);
 app.tab('Done · 2');
 const card=app.entryNode('entry-'+done.id);
 card.childNodes.flatMap(n=>n.childNodes).find(n=>n.textContent==='Copy to Inbox').onclick();
 const copy=app.stored().find(e=>e.text===done.text&&!e.done);
 assert.equal(copy.startCue,'After printing the label');
 assert.equal(copy.due,'');
});
test('a failed start cue edit keeps the new text unsaved and preserves the task and plan',()=>{
 const task=row('Pay the bill',{plannedFor:today,startCue:'After lunch'});
 const app=load([task],{failPrimary:true});
 app.clickInPriority(task.text,'Edit');
 app.setField('start-cue-'+task.id,'After breakfast');app.submitEntryEdit(task.id);
 assert.deepEqual(app.stored(),[task]);
 assert.ok(app.nodes('p').includes('Your edits are still here. Try again or copy them before leaving.'));
 assert.ok(app.nodes('p').includes('When to start: After lunch'));
});

function showIdeas(app,quantity){
 app.tab('Inbox · 0');app.click('Ideas · '+quantity);
}
function filterIdeasTopic(app,value){
 const picker=app.entryNode('ideas-topic-filter');
 assert.ok(picker,'Ideas topic filter');
 picker.value=value;picker.onchange();
}
test('idea topics are optional and editable without inventing a date or priority',()=>{
 const idea=row('Make a sketch',{bucket:'ideas'});
 const app=load([idea]);showIdeas(app,1);
 app.click('Edit');app.setField('idea-topic-Make a sketch','  Side   Projects  ');app.submitEntryEdit(idea.id);
 assert.deepEqual(app.stored(),[{...idea,ideaTopic:'Side Projects'}]);
 assert.ok(app.nodes('p').includes('Topic: Side Projects'));
 app.click('Edit');app.setField('idea-topic-Make a sketch','');app.submitEntryEdit(idea.id);
 assert.deepEqual(app.stored(),[idea]);
 assert.ok(!app.nodes('p').includes('Topic: Side Projects'));
});
test('idea topic filter groups case variants and can show uncategorized ideas without writing to disk',()=>{
 const app=load([
  row('Plant a tree',{bucket:'ideas',ideaTopic:'Garden'}),
  row('Add seating',{bucket:'ideas',ideaTopic:'garden'}),
  row('Plan a trip',{bucket:'ideas',ideaTopic:'Travel'}),
  row('Undecided',{bucket:'ideas'})
 ]);
 showIdeas(app,4);
 const values=app.entryNode('ideas-topic-filter')?.childNodes.map(e=>e.value);
 assert.deepEqual(values,['','t:garden','t:travel','none']);
 filterIdeasTopic(app,'t:garden');
 assert.deepEqual(app.cardTitles(),['Plant a tree','Add seating']);
 filterIdeasTopic(app,'none');
 assert.deepEqual(app.cardTitles(),['Undecided']);
 filterIdeasTopic(app,'');
 assert.equal(app.cardTitles().length,4);
 assert.deepEqual(app.writes,[]);
});
test('a new idea saved while filtered stays untagged and appears immediately',()=>{
 const app=load([row('Plant a tree',{bucket:'ideas',ideaTopic:'Garden'})]);showIdeas(app,1);
 filterIdeasTopic(app,'t:garden');app.jumpToCapture();app.capture('A new thought');
 assert.equal(app.stored().find(e=>e.text==='A new thought').ideaTopic,undefined);
 assert.ok(app.cardTitles().includes('A new thought'));
 assert.equal(app.entryNode('ideas-topic-filter').value,'');
});
test('search finds topic words and opens the original idea outside the previous topic filter',()=>{
 const app=load([
  row('Plant a tree',{bucket:'ideas',ideaTopic:'Garden'}),
  row('Show an exhibit',{bucket:'ideas',ideaTopic:'Art projects'}),
  row('Sample archived',{bucket:'ideas',done:true,ideaTopic:'Art projects'})
 ]);showIdeas(app,2);filterIdeasTopic(app,'t:garden');
 app.tab('Search');app.search('art projects');
 assert.ok(app.entryNode('search-result-Show an exhibit'));
 assert.ok(app.entryNode('search-result-Sample archived'));
 assert.ok(app.nodes('div').some(n=>n?.includes('Topic: Art projects')));
 app.entryNode('search-result-Show an exhibit').onclick();
 assert.ok(app.cardTitles().includes('Show an exhibit'));
 app.click('Back to results');
 assert.equal(app.searchQueryValue(),'art projects');
});
test('idea topics survive archiving and backup import without appearing in Today',async()=>{
 const idea=row('Build a sample',{bucket:'ideas',ideaTopic:'Workshop'});
 const app=load([idea]);showIdeas(app,1);app.click('Archive idea');app.exportEntries();
 const restore=load([]);await restore.importRows(JSON.parse(await app.downloads[0].text()));restore.tab('Done · 1');
 assert.ok(restore.nodes('p').includes('Topic: Workshop'));
 restore.click('Restore');assert.equal(restore.stored()[0].ideaTopic,'Workshop');
 restore.tab('Today');assert.doesNotMatch(restore.nodes('p').join('\n'),/Workshop/);
});

function addIdeaReference(app,goalId,ideaId){
 const panel=app.entryNode("goal-ideas-"+goalId);panel.open=true;panel.ontoggle?.();
 const input=app.entryNode('goal-ideas-choice-'+goalId),form=app.entryNode('goal-ideas-form-'+goalId);
 assert.ok(input&&form,'goal has link-to-idea controls');
 input.value=ideaId;input.onchange();
 form.onsubmit({preventDefault(){}});
}
test('an idea reference links an existing idea without changing any task, next step, deadline, or priority',()=>{
 const goal=row('Workshop',{bucket:'long',nextStep:'Measure the shelves',due:'2026-12-12'});
 const idea=row('Drawer sketches',{bucket:'ideas',ideaTopic:'Furniture'});
 const task=row('Buy screws',{bucket:'short',goalId:goal.id,plannedFor:today});
 const app=goalLogApp([goal,idea,task]);
 assert.equal(app.entryNode('goal-ideas-Workshop')?.open,false);
 addIdeaReference(app,goal.id,idea.id);
 assert.deepEqual(app.stored(),[{...goal,referenceIdeaIds:[idea.id]},idea,task]);
 assert.ok(app.entryNode('goal-ideas-Workshop').open);
 assert.ok(app.nodes('button').includes('Drawer sketches'));
 app.tab('Today');
 assert.doesNotMatch(app.nodes('p').join('\n'),/Drawer sketches/);
});
test('opening a linked idea and returning to its goal brings back the same expanded references',()=>{
 const goal=row('Workshop',{bucket:'long',referenceIdeaIds:['Drawer sketches']});
 const idea=row('Drawer sketches',{bucket:'ideas'});
 const app=goalLogApp([goal,idea]);app.click('Drawer sketches');
 assert.equal(app.heading(),'Ideas');
 app.click('Back to goal');
 assert.equal(app.heading(),'Long-term');
 assert.ok(app.entryNode('goal-ideas-Workshop').open);
 assert.equal(app.entryNode('goal-open-reference-Workshop-0').focused,true);
 assert.deepEqual(app.writes,[]);
});
test('unlinking an idea leaves the original and other links unchanged',()=>{
 const goal=row('Workshop',{bucket:'long',referenceIdeaIds:['Drawer sketches','Missing']});
 const idea=row('Drawer sketches',{bucket:'ideas'});
 const app=goalLogApp([goal,idea]);
 assert.ok(app.nodes('small').includes('Idea not available on this device'));
 app.entryNode('unlink-idea-Workshop-0').onclick();
 assert.deepEqual(app.stored(),[{...goal,referenceIdeaIds:['Missing']},idea]);
});
test('idea references survive local backups and find archived ideas without changing them',async()=>{
 const goal=row('Workshop',{bucket:'long',referenceIdeaIds:['Drawer sketches']});
 const idea=row('Drawer sketches',{bucket:'ideas',done:true});
 const source=goalLogApp([goal,idea]);source.exportEntries();
 const app=load([]);await app.importRows(JSON.parse(await source.downloads[0].text()));app.tab('Long-term · 1');
 assert.ok(app.nodes('small').includes('Archived idea'));
 app.click('Drawer sketches');
 assert.equal(app.heading(),'Done');
 app.click('Back to goal');
 assert.deepEqual(app.stored(),[goal,idea]);
});
test('a failed idea reference update keeps the selected idea and the original entries',()=>{
 const goal=row('Workshop',{bucket:'long'});
 const idea=row('Drawer sketches',{bucket:'ideas'});
 const app=goalLogApp([goal,idea],{failPrimary:true});
 addIdeaReference(app,goal.id,idea.id);
 assert.equal(app.entryNode('goal-ideas-choice-Workshop').value,idea.id);
 assert.deepEqual(app.stored(),[goal,idea]);
 assert.match(app.status(),/Couldn’t save/);
});

test('a reached milestone is dated and moves to history only when replaced',()=>{
 const goal=row('Build a workshop',{bucket:'long',milestone:'Frame built',nextStep:'Cut shelf',due:'2026-12-12'});
 const app=goalLogApp([goal]);app.click('Mark milestone reached');
 assert.deepEqual(app.stored(),[{...goal,milestoneReached:true,milestoneReachedOn:today}]);
 app.setField('milestone-'+goal.id,'Install a shelf');
 app.click('Save milestone');
 assert.deepEqual(app.stored(),[{...goal,milestone:'Install a shelf',milestoneReached:false,milestoneHistory:[{title:'Frame built',date:today}]}]);
 assert.ok(app.nodes('summary').includes('Milestone history · 1'));
 assert.ok(app.nodes('li').includes('Frame built'));
 app.tab('Today');
 assert.doesNotMatch(app.nodes('div').join('\n'),/Frame built/);
 assert.match(app.nodes('div').join('\n'),/Install a shelf/);
 assert.ok(app.nodes('h3').includes('My priorities · 0/3'));
});
test('reopening or clearing a reached milestone does not invent a historical completion',()=>{
 const goal=row('Build a workshop',{bucket:'long',milestone:'Frame built',milestoneReached:true,milestoneReachedOn:today});
 const app=goalLogApp([goal]);app.click('Reopen milestone');
 assert.equal(app.stored()[0].milestoneReachedOn,undefined);
 assert.equal(app.stored()[0].milestoneHistory,undefined);
 app.click('Mark milestone reached');
 app.setField('milestone-'+goal.id,'');app.click('Save milestone');
 assert.equal(app.stored()[0].milestoneHistory,undefined);
 assert.equal(app.stored()[0].milestone,'');
});
test('legacy reached milestones are retained with no fictional date, and past milestone words are searchable',()=>{
 const goal=row('Build a workshop',{bucket:'long',milestone:'Old frame',milestoneReached:true});
 const app=goalLogApp([goal]);app.setField('milestone-'+goal.id,'Install a shelf');app.click('Save milestone');
 assert.deepEqual(app.stored()[0].milestoneHistory,[{title:'Old frame'}]);
 assert.ok(app.nodes('small').includes('Reached · date not recorded'));
 app.tab('Search');app.search('old frame');
 assert.ok(app.entryNode('search-result-'+goal.id));
 assert.ok(app.nodes('div').includes('Past milestone: Old frame'));
});
test('past milestones remain readable on completed goals after a backup restore',async()=>{
 const goal=row('Build a workshop',{bucket:'long',done:true,milestoneHistory:[{title:'Frame built',date:yesterday}]});
 const src=load([goal]);src.exportEntries();
 const app=load([]);await app.importRows(JSON.parse(await src.downloads[0].text()));
 app.tab('Done · 1');
 assert.ok(app.nodes('li').includes('Frame built'));
 assert.ok(!app.nodes('button').includes('Remove past milestone'));
 assert.deepEqual(app.stored(),[goal]);
});
test('removing a past milestone requires a separate confirmation and leaves the current goal intact',()=>{
 const goal=row('Build a workshop',{bucket:'long',milestone:'Install a shelf',milestoneHistory:[{title:'Frame built',date:yesterday},{title:'Foundation'}]});
 const app=goalLogApp([goal]);
 app.entryNode('remove-milestone-Build a workshop-0').onclick();
 assert.deepEqual(app.stored(),[goal]);
 app.click('Keep milestone');assert.deepEqual(app.stored(),[goal]);
 app.entryNode('remove-milestone-Build a workshop-0').onclick();
 app.click('Remove this milestone');
 assert.deepEqual(app.stored(),[{...goal,milestoneHistory:[{title:'Foundation'}]}]);
});

const overviewGoals=()=>[
 row('Garden',{bucket:'long',nextStep:'Measure the bed',milestone:'First planting',due:'2026-12-15'}),
 row('Workshop',{bucket:'long',hideGoalPreview:true})
];
function showGoalOverview(app){
 app.tab('Long-term · 2');app.click('Goal overview');
}
function filterGoalOverview(app,value){
 const field=app.entryNode('goal-overview-filter');
 assert.ok(field,'overview filter');
 field.value=value;field.onchange();
}
test('compact goal overview shows only a read-only summary per goal and retains the full list as the default',()=>{
 const app=load(overviewGoals());
 app.tab('Long-term · 2');assert.ok(app.goalStepField('Garden'));
 app.click('Goal overview');
 assert.ok(app.entryNode('goal-overview-open-Garden'));
 assert.ok(app.entryNode('goal-overview-open-Workshop'));
 assert.equal(app.goalStepField('Garden'),undefined);
 assert.ok(app.nodes('p').includes('Next: Measure the bed'));
 assert.ok(app.nodes('p').includes('Milestone: First planting'));
 assert.ok(app.nodes('p').includes('Due Tue, Dec 15'));
 assert.ok(app.nodes('p').includes('Hidden from Today'));
 app.click('Show full cards');
 assert.ok(app.goalStepField('Garden'));
 assert.deepEqual(app.writes,[]);
});
test('needs-next-step overview filter checks missing and finished actions, and keeps the filter on return',()=>{
 const garden=row('Garden',{bucket:'long',nextStep:'Measure bed',nextStepTaskId:'measure'});
 const done=row('measure',{bucket:'short',done:true,goalId:'Garden'});
 const shop=row('Workshop',{bucket:'long',nextStep:'Get tools'});
 const app=load([garden,shop,done]);
 showGoalOverview(app);
 filterGoalOverview(app,'needs');
 assert.ok(app.entryNode('goal-overview-open-Garden'));
 assert.equal(app.entryNode('goal-overview-open-Workshop'),undefined);
 app.entryNode('goal-overview-open-Garden').onclick();
 assert.ok(app.goalStepField('Garden'));
 assert.equal(app.goalStepField('Workshop'),undefined);
 app.click('Back to goal overview');
 assert.equal(app.entryNode('goal-overview-filter').value,'needs');
 assert.ok(app.focused('goal-overview-open-Garden'));
 assert.deepEqual(app.writes,[]);
});
test('completing a goal opened from the overview returns to the list instead of a blank detail',()=>{
 const app=load(overviewGoals());showGoalOverview(app);
 app.entryNode('goal-overview-open-Garden').onclick();app.click('Complete goal');
 assert.equal(app.entryNode('entry-Garden'),undefined);
 assert.ok(app.entryNode('goal-overview-open-Workshop'));
 assert.equal(app.stored().find(e=>e.id==='Garden').done,true);
});
test('a search deep link opens the full goal and Back to results still works after using the overview',()=>{
 const app=load(overviewGoals());showGoalOverview(app);
 app.tab('Search');app.search('Workshop');
 app.entryNode('search-result-Workshop').onclick();
 assert.ok(app.goalStepField('Workshop'));
 app.click('Back to results');assert.equal(app.searchQueryValue(),'Workshop');
 assert.deepEqual(app.writes,[]);
});
test('overview is optional and stays hidden where there is only one goal to scan',()=>{
 const app=load([overviewGoals()[0]]);app.tab('Long-term · 1');
 assert.ok(app.goalStepField('Garden'));
 assert.ok(!app.nodes('button').includes('Goal overview'));
});

test('planning a saved capture takes an explicit choice and keeps the originating view and original entry',()=>{
 const app=load([]);app.tab('Short-term · 0');app.jumpToCapture();app.capture('Check the mail');
 const button=app.receiptControl('plan-capture-receipt'), panel=app.receiptControl('capture-plan-options');
 assert.equal(button.hidden,false);assert.equal(panel.hidden,true);
 assert.equal(app.stored()[0].plannedFor,undefined);
 button.onclick();
 assert.equal(panel.hidden,false);
 assert.equal(app.stored()[0].plannedFor,undefined);
 app.receiptControl('capture-plan-tomorrow').onclick();
 assert.equal(app.heading(),'Short-term');
 assert.equal(app.stored()[0].bucket,'inbox');
 assert.equal(app.stored()[0].due,'');
 assert.equal(app.stored()[0].plannedFor,'2026-12-10');
 assert.equal(app.receiptControl('capture-plan-tomorrow').disabled,true);
 assert.equal(app.receiptControl('capture-plan-today').disabled,false);
 app.openCaptureReceipt();
 assert.equal(app.heading(),'Inbox');
});
test('planning a saved dated capture uses each independent cap without changing its deadline',()=>{
 const app=load(active(3));
 app.jumpToCapture();app.typeDraft('Renew pass, due tomorrow');app.deadlineCapture().onclick();
 app.receiptControl('plan-capture-receipt').onclick();
 assert.equal(app.receiptControl('capture-plan-today').disabled,true);
 assert.match(app.receiptControl('capture-plan-today').textContent,/full/i);
 assert.equal(app.receiptControl('capture-plan-tomorrow').disabled,false);
 app.receiptControl('capture-plan-tomorrow').onclick();
 assert.equal(app.stored()[0].plannedFor,'2026-12-10');
 assert.equal(app.stored()[0].due,'2026-12-10');
 assert.deepEqual(app.stored().slice(1),active(3));
});
test('the saved capture plan is not offered for Ideas or several captures',()=>{
 const app=load([]);
 app.jumpToCapture();app.typeDraft('A sketch');app.captureIdea();
 assert.equal(app.receiptControl('plan-capture-receipt').hidden,true);
 assert.ok(app.captureReceiptVisible());
 app.jumpToCapture();app.typeDraft('A task\nAnother task');app.batchOpen();app.batchSave();
 assert.equal(app.receiptControl('plan-capture-receipt').hidden,true);
 assert.equal(app.stored().filter(e=>e.plannedFor).length,0);
});
test('a saved capture plan with stale dates refreshes without selecting the wrong day',()=>{
 const now=[2026,11,9,23,59],app=load([],{now});
 app.tab('Short-term · 0');app.jumpToCapture();app.capture('Check lights');
 app.receiptControl('plan-capture-receipt').onclick();
 const choose=app.receiptControl('capture-plan-tomorrow');
 assert.match(choose.textContent,/Dec 10/);
 now.splice(0,5,2026,11,10,0,1);choose.onclick();
 assert.equal(app.stored()[0].plannedFor,undefined);
 assert.match(app.status(),/dates changed/i);
 assert.match(app.receiptControl('capture-plan-tomorrow').textContent,/Dec 11/);
 app.receiptControl('capture-plan-tomorrow').onclick();
 assert.equal(app.stored()[0].plannedFor,'2026-12-11');
});
test('a conflicting saved capture plan does not undo the saved task or overwrite the other tab',()=>{
 const sharedStore=new Map([['quick-capture-v1','[]']]),app=load([],{sharedStore});
 app.jumpToCapture();app.capture('Original task');app.receiptControl('plan-capture-receipt').onclick();
 const state=[...app.stored(),row('Other tab')];sharedStore.set('quick-capture-v1',JSON.stringify(state));
 app.receiptControl('capture-plan-today').onclick();
 assert.deepEqual(app.stored(),state);
 assert.equal(app.refreshVisible(),true);
 assert.match(app.status(),/Change not saved/);
 assert.equal(app.captureReceiptVisible(),true);
});

function weekFixtures(){
 return [
  row('today-task',{bucket:'short',due:today,plannedFor:today}),
  row('tomorrow-task',{due:'2026-12-10'}),
  row('annual',{bucket:'short',kind:'date',repeatYearly:true,due:'2021-12-10'}),
  row('edge',{bucket:'long',due:'2026-12-16'}),
  row('past',{due:yesterday}),row('later',{due:'2026-12-17'}),
  row('parked',{bucket:'ideas',due:'2026-12-10'}),row('finished',{done:true,due:'2026-12-10'})
 ];
}
function openWeek(app){
 const panel=app.entryNode('date-week');
 assert.ok(panel,'optional week overview is available');
 assert.equal(panel.open,false);
 panel.open=true;panel.ontoggle();
 return panel;
}
test('date week overview is folded and does not take space in an empty date horizon',()=>{
 assert.equal(load([row('old',{due:yesterday})]).entryNode('date-week'),undefined);
 const app=load(weekFixtures());
 const panel=app.entryNode('date-week');
 assert.ok(panel,'date week folded summary');
 assert.equal(panel.open,false);
 assert.equal(app.entryNode('date-week-day-'+today),undefined);
 openWeek(app);
 assert.ok(app.entryNode('date-week-day-'+today));
 assert.deepEqual(app.writes,[]);
});
test('date week enumerates today and the next seven days with separate counts and clear days',()=>{
 const app=load(weekFixtures());openWeek(app);
 assert.match(app.entryNode('date-week-count-'+today).textContent,/1 deadline/);
 assert.match(app.entryNode('date-week-count-2026-12-10').textContent,/1 deadline · 1 important date/);
 assert.equal(app.entryNode('date-week-count-2026-12-11').textContent,'No dates');
 assert.match(app.entryNode('date-week-count-2026-12-16').textContent,/1 deadline/);
 assert.equal(app.entryNode('date-week-day-2026-12-17'),undefined);
 assert.equal(app.entryNode('date-week-day-'+yesterday),undefined);
});
test('date week opens only one selected day and tapping it again collapses the items',()=>{
 const app=load(weekFixtures());openWeek(app);
 const first=app.entryNode('date-week-day-'+today), second=app.entryNode('date-week-day-2026-12-10');
 assert.equal(app.entryNode('date-week-open-today-task'),undefined);
 first.onclick();assert.ok(app.entryNode('date-week-open-today-task'));
 second.onclick();assert.equal(app.entryNode('date-week-open-today-task'),undefined);
 assert.ok(app.entryNode('date-week-open-annual'));
 assert.equal(app.entryNode('date-week-open-parked'),undefined);
 assert.equal(app.entryNode('date-week-open-finished'),undefined);
 second.onclick();assert.equal(app.entryNode('date-week-open-annual'),undefined);
 assert.deepEqual(app.writes,[]);
});
test('date week links to the original yearly date and returns to the expanded selected day via Today',()=>{
 const data=weekFixtures(),app=load(data);openWeek(app);
 app.entryNode('date-week-day-2026-12-10').onclick();
 app.entryNode('date-week-open-annual').onclick();
 assert.equal(app.heading(),'Short-term');assert.equal(app.shortFilterValue(),'event');
 assert.ok(app.entryNode('entry-annual'));
 app.tab('Today');assert.equal(app.entryNode('date-week').open,true);
 assert.ok(app.entryNode('date-week-open-annual'));
 assert.deepEqual(app.stored(),data);
 assert.deepEqual(app.writes,[]);
});
test('date week refreshes the local horizon instead of opening a stale day after midnight',()=>{
 const now=[2026,11,9,23,59],app=load(weekFixtures(),{now});openWeek(app);
 const first=app.entryNode('date-week-day-'+today);
 now.splice(0,5,2026,11,10,0,1);first.onclick();
 assert.equal(app.entryNode('date-week').open,false);
 assert.equal(app.entryNode('date-week-day-'+today),undefined);
 openWeek(app);
 assert.ok(app.entryNode('date-week-day-2026-12-17'));
 assert.equal(app.entryNode('date-week-day-'+today),undefined);
 assert.deepEqual(app.writes,[]);
});

function pastDueReviewRows(){
 return [
  row('oldest-task',{due:'2026-12-05',plannedFor:today}),
  row('second-task',{bucket:'short',due:'2026-12-06',plannedFor:'2026-12-10'}),
  row('long-goal',{bucket:'long',due:'2026-12-04'}),
  row('past-event',{bucket:'short',kind:'date',due:'2026-12-05'}),
  row('today-task',{due:today}),
  row('complete-task',{due:'2026-12-05',done:true})
 ];
}
function startOverdueReview(app){
 const toggle=app.entryNode('overdue-review-toggle');
 assert.ok(toggle,'review overdue tasks button');toggle.onclick();
 assert.ok(app.entryNode('overdue-review'));
}
test('overdue review is optional, oldest first, and excludes goals, important dates, and finished tasks',()=>{
 assert.equal(load([pastDueReviewRows()[0]]).entryNode('overdue-review-toggle'),undefined);
 const app=load(pastDueReviewRows());
 assert.equal(app.entryNode('overdue-review'),undefined);
 startOverdueReview(app);
 assert.equal(app.entryNode('overdue-review-note').textContent,'oldest-task');
 assert.equal(app.entryNode('overdue-review-count').textContent,'2 left to review');
 assert.deepEqual(app.writes,[]);
});
test('overdue review skips without changing the date and can revisit unchanged tasks',()=>{
 const rows=pastDueReviewRows(),app=load(rows);startOverdueReview(app);
 app.entryNode('overdue-review-skip').onclick();
 assert.equal(app.entryNode('overdue-review-note').textContent,'second-task');
 assert.match(app.entryNode('overdue-review-count').textContent,/1 left to review.*1 skipped/);
 app.entryNode('overdue-review-skip').onclick();
 assert.match(app.entryNode('overdue-review-count').textContent,/2 skipped/);
 assert.equal(app.entryNode('overdue-review-note'),undefined);
 app.entryNode('overdue-review-revisit').onclick();
 assert.equal(app.entryNode('overdue-review-note').textContent,'oldest-task');
 assert.deepEqual(app.stored(),rows);
 assert.deepEqual(app.writes,[]);
});
test('overdue review changes a deadline only on Save and does not change existing priorities',()=>{
 const rows=pastDueReviewRows(),app=load(rows);startOverdueReview(app);
 app.entryNode('overdue-review-deadline-change-oldest-task').onclick();
 const editor=app.entryNode('overdue-review-deadline-edit-oldest-task');
 const date=app.entryNode('overdue-review-deadline-day-oldest-task');
 date.value='2026-12-10';date.onchange();
 assert.deepEqual(app.stored(),rows);
 editor.onsubmit({preventDefault(){}});
 assert.equal(app.entryNode('overdue-review-note').textContent,'second-task');
 assert.deepEqual(app.stored(),[{...rows[0],due:'2026-12-10'},...rows.slice(1)]);
});
test('overdue review can finish a task and undo returns that original task to the review',()=>{
 const rows=pastDueReviewRows(),app=load(rows);startOverdueReview(app);
 app.entryNode('overdue-review-done').onclick();
 assert.equal(app.stored()[0].done,true);
 assert.equal(app.entryNode('overdue-review-note').textContent,'second-task');
 assert.equal(app.undoVisible(),true);
 app.undo();
 assert.equal(app.entryNode('overdue-review-note').textContent,'oldest-task');
 assert.equal(app.stored()[0].done,false);
 assert.equal(app.stored()[1].plannedFor,'2026-12-10');
});
test('overdue review stays on the same task if confirmation cannot be saved',()=>{
 const rows=pastDueReviewRows(),app=load(rows,{failPrimary:true});startOverdueReview(app);
 app.entryNode('overdue-review-done').onclick();
 assert.match(app.status(),/couldn.t mark/i);
 assert.equal(app.entryNode('overdue-review-note').textContent,'oldest-task');
 app.entryNode('overdue-review-deadline-change-oldest-task').onclick();
 const date=app.entryNode('overdue-review-deadline-day-oldest-task');
 date.value='2026-12-10';date.onchange();
 app.entryNode('overdue-review-deadline-edit-oldest-task').onsubmit({preventDefault(){}});
 assert.match(app.status(),/original date is unchanged/i);
 assert.equal(app.entryNode('overdue-review-note').textContent,'oldest-task');
 assert.deepEqual(app.stored(),rows);
});
test('overdue review discards a stale date choice at midnight with no storage mutation',()=>{
 const now=[2026,11,9,23,59],rows=pastDueReviewRows(),app=load(rows,{now});startOverdueReview(app);
 app.entryNode('overdue-review-deadline-change-oldest-task').onclick();
 const date=app.entryNode('overdue-review-deadline-day-oldest-task');
 date.value='2026-12-09';date.onchange();
 const editor=app.entryNode('overdue-review-deadline-edit-oldest-task');
 now.splice(0,5,2026,11,10,0,1);
 editor.onsubmit({preventDefault(){}});
 assert.match(app.status(),/it.s a new day/i);
 assert.equal(app.entryNode('overdue-review'),undefined);
 startOverdueReview(app);
 app.entryNode('overdue-review-deadline-change-oldest-task').onclick();
 assert.equal(app.entryNode('overdue-review-deadline-day-oldest-task').value,'2026-12-05');
 assert.deepEqual(app.stored(),rows);
 assert.deepEqual(app.writes,[]);
});

function finishFocusGoalRows(){
 return [row('model',{bucket:'long',nextStep:'Cut cardboard',nextStepTaskId:'cut',milestone:'Assemble model',hideGoalPreview:true}),row('cut',{bucket:'short',text:'Cut cardboard',goalId:'model',plannedFor:today}),...active(1)];
}
function finishFocusedGoalStep(app){
 app.entryNode('focus-today-cut').onclick();app.click('Mark done');
}
function openFocusHandoff(app){
 const button=app.entryNode('focus-goal-next-toggle');assert.ok(button,'next-step handoff');
 button.onclick();
 return app.entryNode('focus-goal-next-value');
}
test('finishing the current goal step in Focus offers an optional next action even for a hidden goal',()=>{
 const data=finishFocusGoalRows(),app=load(data);finishFocusedGoalStep(app);
 assert.equal(app.heading(),'Today');
 assert.ok(app.entryNode('focus-goal-next-toggle'));
 assert.equal(app.entryNode('focus-goal-next-form'),undefined);
 assert.deepEqual(app.stored()[0],data[0]);
 assert.equal(app.stored()[1].done,true);
 assert.equal(app.undoVisible(),true);
});
test('saving the handoff records one new next step, preserves completed history, and makes no task or priority',()=>{
 const data=finishFocusGoalRows(),app=load(data);finishFocusedGoalStep(app);
 openFocusHandoff(app).value='  Tape the folds  ';
 app.entryNode('focus-goal-next-form').onsubmit({preventDefault(){}});
 const saved=app.stored();
 assert.deepEqual(saved,[{...data[0],nextStep:'Tape the folds',nextStepTaskId:undefined},{...data[1],done:true,completedOn:today,completedAt:+new Date(2026,11,9,12)},data[2]].map(e=>JSON.parse(JSON.stringify(e))));
 assert.equal(app.heading(),'Today');
 assert.equal(app.entryNode('focus-goal-next-toggle'),undefined);
 assert.equal(app.undoVisible(),true);
 app.undo();assert.equal(app.stored()[1].done,false);
 assert.equal(app.stored()[0].nextStep,'Tape the folds');
});
test('undoing completion before saving removes the handoff and keeps the linked step',()=>{
 const rows=finishFocusGoalRows(),app=load(rows);finishFocusedGoalStep(app);
 openFocusHandoff(app).value='Tape the folds';
 app.undo();
 assert.equal(app.entryNode('focus-goal-next-toggle'),undefined);
 assert.deepEqual(app.stored()[0],rows[0]);
 assert.equal(app.stored()[1].done,false);
});
test('a completed related task that was not the current goal step does not produce a handoff',()=>{
 const rows=finishFocusGoalRows();rows[0].nextStep='Different step';delete rows[0].nextStepTaskId;
 const app=load(rows);finishFocusedGoalStep(app);
 assert.equal(app.entryNode('focus-goal-next-toggle'),undefined);
 assert.equal(app.stored()[0].nextStep,'Different step');
});
test('the handoff cancels cleanly, rejects blanks, and does not overwrite a cross-tab update',()=>{
 const rows=finishFocusGoalRows(),sharedStore=new Map([['quick-capture-v1',JSON.stringify(rows)]]),app=load(rows,{sharedStore});
 finishFocusedGoalStep(app);let draft=openFocusHandoff(app);draft.value='  ';
 app.entryNode('focus-goal-next-form').onsubmit({preventDefault(){}});
 assert.match(app.entryNode('focus-goal-next-notice').textContent,/write/i);
 app.entryNode('focus-goal-next-cancel').onclick();assert.equal(app.entryNode('focus-goal-next-form'),undefined);
 draft=openFocusHandoff(app);draft.value='Tape the folds';
 const newer=app.stored();newer[0].nextStep='Glue the folds';sharedStore.set('quick-capture-v1',JSON.stringify(newer));
 app.entryNode('focus-goal-next-form').onsubmit({preventDefault(){}});
 assert.equal(app.stored()[0].nextStep,'Glue the folds');
 assert.equal(app.entryNode('focus-goal-next-value').value,'Tape the folds');
 assert.match(app.status(),/load latest/i);
});
test('a saved handoff expires at midnight rather than overwriting the current goal',()=>{
 const now=[2026,11,9,23,59],rows=finishFocusGoalRows(),app=load(rows,{now});finishFocusedGoalStep(app);
 openFocusHandoff(app).value='Tape the folds';
 const submit=app.entryNode('focus-goal-next-form').onsubmit;
 now.splice(0,5,2026,11,10,0,1);submit({preventDefault(){}});
 assert.equal(app.entryNode('focus-goal-next-toggle'),undefined);
 assert.equal(app.stored()[0].nextStep,'Cut cardboard');
});
test('the handoff does not propose the same completed goal action as a fresh next step',()=>{
 const rows=finishFocusGoalRows(),app=load(rows);finishFocusedGoalStep(app);
 openFocusHandoff(app).value='Cut cardboard';
 app.entryNode('focus-goal-next-form').onsubmit({preventDefault(){}});
 assert.match(app.entryNode('focus-goal-next-notice').textContent,/different/i);
 assert.deepEqual(app.stored()[0],rows[0]);
});

function goalSearchItems(){
 const t=(d)=>new Date(2026,11,d,12).getTime();
 return [
  row('garden',{text:'Garden project',bucket:'long',referenceIdeaIds:['rain-idea','moved-ref'],created:t(7)}),
  row('workshop',{text:'Workshop project',bucket:'long',done:true,created:t(7)}),
  row('garden-active',{text:'Compare options',bucket:'short',goalId:'garden',created:t(9)}),
  row('garden-old',{text:'Compare options',bucket:'short',goalId:'garden',done:true,created:t(3)}),
  row('workshop-task',{text:'Compare options',bucket:'short',goalId:'workshop',created:t(7)}),
  row('other',{text:'Compare options',bucket:'inbox',created:t(10)}),
  row('rain-idea',{text:'Compare options from the rain note',bucket:'ideas',created:t(7)}),
  row('moved-ref',{text:'Compare options since moved',bucket:'inbox',created:t(7)})
 ];
}
function setGoalSearch(app,id){
 const input=app.entryNode('search-goal');assert.ok(input,'Within goal search filter');
 input.value=id;input.onchange();
}
test('search within a goal can browse that project’s goal, active tasks, done tasks and idea references',()=>{
 const app=load(goalSearchItems());app.tab('Search');setGoalSearch(app,'garden');
 for(const id of ['garden','garden-active','garden-old','rain-idea'])assert.ok(app.entryNode('search-result-'+id),id);
 for(const id of ['workshop','workshop-task','other','moved-ref'])assert.equal(app.entryNode('search-result-'+id),undefined,id);
 assert.deepEqual(app.writes,[]);
});
test('a goal search narrows matching words and combines with category and saved dates',()=>{
 const app=load(goalSearchItems());app.tab('Search');app.search('compare options');setGoalSearch(app,'garden');
 app.filterSearch('task');
 assert.ok(app.entryNode('search-result-garden-active'));
 assert.equal(app.entryNode('search-result-garden-old'),undefined);
 assert.equal(app.entryNode('search-result-workshop-task'),undefined);
 let saved=app.entryNode('search-saved-when');saved.value='today';saved.onchange();
 assert.ok(app.entryNode('search-result-garden-active'));
 saved.value='custom';saved.onchange();const through=app.entryNode('search-saved-to');through.value='2026-12-08';through.onchange();
 assert.equal(app.entryNode('search-result-garden-active'),undefined);
 assert.ok(app.nodes('p').some(s=>s?.includes('No items match')));
});
test('search scope supports completed goals and can be cleared without clearing the query',()=>{
 const app=load(goalSearchItems());app.tab('Search');app.search('compare options');setGoalSearch(app,'workshop');
 assert.ok(app.entryNode('search-result-workshop-task'));
 assert.equal(app.entryNode('search-result-garden-active'),undefined);
 setGoalSearch(app,'');assert.equal(app.searchQueryValue(),'compare options');
 assert.ok(app.entryNode('search-result-other'));
 assert.ok(app.entryNode('search-result-garden-active'));
});
test('opening scoped search results and going back keeps scope and text without mutating records',()=>{
 const data=goalSearchItems(),app=load(data);app.tab('Search');app.search('compare');setGoalSearch(app,'garden');
 app.entryNode('search-result-garden-active').onclick();assert.equal(app.heading(),'Short-term');
 app.click('Back to results');assert.equal(app.entryNode('search-goal').value,'garden');
 assert.equal(app.searchQueryValue(),'compare');assert.ok(app.focused('search-result-garden-active'));
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
});
test('a goal can start a fresh scoped search without carrying unrelated filters',()=>{
 const app=load(goalSearchItems());app.tab('Search');app.search('not a project word');app.filterSearch('date');
 app.tab('Long-term · 1');const launch=app.entryNode('search-this-goal-garden');assert.ok(launch,'Search this goal');
 launch.onclick();assert.equal(app.heading(),'Search');assert.equal(app.searchQueryValue(),'');
 assert.equal(app.entryNode('search-goal').value,'garden');assert.equal(app.searchFilterValue(),'all');
 assert.ok(app.entryNode('search-result-garden'));assert.ok(app.focused('search-query'));assert.deepEqual(app.writes,[]);
});

function compactTodayRows(){
 return [row('Picked',{bucket:'short',plannedFor:today,firstStep:'Read notes'}),
  row('Meeting',{bucket:'short',kind:'date',due:today}),
  row('Overdue task',{bucket:'short',due:yesterday}),
  row('Goal',{bucket:'long',nextStep:'Choose a sketch'})];
}
function compactToday(app){
 const toggle=app.entryNode('today-density-toggle');assert.ok(toggle,'Compact Today toggle');toggle.onclick();
}
test('Compact Today is opt-in and keeps priorities, deadlines, dates and goals visible',()=>{
 const rows=compactTodayRows(),app=load(rows);
 assert.equal(app.entryNode('today-compact-actions-goal-Goal'),undefined);
 compactToday(app);
 assert.ok(app.nodes('h3').includes('My priorities · 1/3'));
 assert.ok(app.nodes('p').includes('Picked'));
 assert.ok(app.nodes('p').includes('Meeting'));
 assert.ok(app.nodes('p').includes('Overdue task'));
 assert.ok(app.nodes('div').includes('Next: Choose a sketch'));
 assert.ok(app.nodes('h4').includes('Overdue'));
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,Array(1).fill('quick-capture-v1-support-compact'));
});
test('Compact Today leaves Focus and completion outside the priority disclosure',()=>{
 const app=load(compactTodayRows());compactToday(app);
 const card=app.entryNode('priority-Picked'),options=app.entryNode('today-compact-actions-priority-Picked'),focus=app.entryNode('focus-today-Picked');
 assert.ok(card.contains(focus));assert.equal(options.contains(focus),false);
 assert.ok(card.childNodes.some(n=>n.className==='actions today-essential-actions'&&n.childNodes.some(x=>x.textContent==='Mark done')));
 assert.ok(options.childNodes[1].childNodes.some(x=>x.textContent==='Edit'));
 assert.equal(options.open,false);
 focus.onclick();app.click('Back to Today');
 assert.ok(app.focused('focus-today-Picked'));assert.deepEqual(app.writes,Array(1).fill('quick-capture-v1-support-compact'));
});
test('Compact Today retains explicit deadline and goal actions in independently expandable cards',()=>{
 const app=load(compactTodayRows());compactToday(app);
 const deadline=app.entryNode('today-compact-actions-deadline-Overdue task'),goal=app.entryNode('today-compact-actions-goal-Goal'),event=app.entryNode('today-compact-actions-date-Meeting');
 assert.ok(deadline.childNodes[1].childNodes.some(n=>n.textContent==='Add to Today'));
 assert.ok(goal.childNodes[1].childNodes.some(n=>n.textContent==='Add next step to Today'));
 assert.ok(event.childNodes[1].childNodes.some(n=>n.textContent==='Edit date'));
 goal.open=true;goal.ontoggle();
 assert.equal(deadline.open,false);
 goal.childNodes[1].childNodes.find(n=>n.textContent==='Add next step to Today').onclick();
 assert.ok(app.nodes('h3').includes('My priorities · 2/3'));
 assert.equal(app.entryNode('today-compact-actions-goal-Goal').open,true);
 assert.equal(app.entryNode('today-compact-actions-deadline-Overdue task').open,false);
});
test('Compact Today can be left and revisited without changing any saved entries',()=>{
 const data=compactTodayRows(),app=load(data);compactToday(app);
 app.tab('Short-term · 3');assert.equal(app.entryNode('today-density-toggle'),undefined);
 app.tab('Today');assert.equal(app.entryNode('today-density-toggle').textContent,'Show all actions');
 compactToday(app);assert.equal(app.entryNode('today-density-toggle').textContent,'Compact Today');
 assert.equal(app.entryNode('today-compact-actions-goal-Goal'),undefined);assert.deepEqual(app.writes,Array(2).fill('quick-capture-v1-support-compact'));
});
test('Compact Today remembers the layout across midnight but closes yesterday’s item controls',()=>{
 const now=[2026,11,9,23,59],app=load(compactTodayRows(),{now});compactToday(app);
 const actions=app.entryNode('today-compact-actions-goal-Goal');actions.open=true;actions.ontoggle();
 now.splice(0,5,2026,11,10,0,1);app.resume('focus');
 assert.equal(app.entryNode('today-density-toggle').textContent,'Show all actions');
 assert.equal(app.entryNode('today-compact-actions-goal-Goal').open,false);
 assert.deepEqual(app.writes,Array(1).fill('quick-capture-v1-support-compact'));
});
test('changing Today density does not discard an already open edit draft',()=>{
 const app=load(compactTodayRows());app.clickInPriority('Picked','Edit');
 const draft=app.entryNode('edit-Picked');draft.value='Still typing';
 compactToday(app);assert.equal(app.entryNode('edit-Picked'),draft);assert.equal(draft.value,'Still typing');
 compactToday(app);assert.equal(app.entryNode('edit-Picked'),draft);assert.deepEqual(app.writes,Array(2).fill('quick-capture-v1-support-compact'));
});

const seedIdea148=()=>row('seed-idea',{text:'A balcony herb wall',bucket:'ideas',ideaTopic:'Garden'});
function showIdeaAction148(app){
 app.tab('Inbox · 0');app.click('Ideas · 1');
 const button=app.entryNode('idea-action-start-seed-idea');assert.ok(button,'Make a task from this idea action');
 button.onclick();return app.entryNode('idea-action-form-seed-idea');
}
function makeIdeaAction148(app,text,due=''){
 const form=showIdeaAction148(app);
 app.entryNode('idea-action-text-seed-idea').value=text;
 app.entryNode('idea-action-date-seed-idea').value=due;
 form.onsubmit({preventDefault(){}});
 return app.stored().find(e=>e.sourceIdeaId==='seed-idea');
}
test('making a task from an idea preserves the original with its topic and does not plan the task',()=>{
 const seed=seedIdea148(),app=load([seed]);
 const task=makeIdeaAction148(app,'  Measure the balcony rail  ','2026-12-11');
 assert.ok(task);assert.equal(task.text,'Measure the balcony rail');assert.equal(task.due,'2026-12-11');
 assert.equal(task.bucket,'short');assert.equal(task.plannedFor,undefined);assert.equal(task.done,false);
 assert.deepEqual(app.stored().find(e=>e.id===seed.id),seed);
 assert.equal(app.heading(),'Short-term');assert.ok(app.focused('entry-'+task.id));
});
test('the idea and derived task link back to each other after reload',()=>{
 const app=load([seedIdea148()]),task=makeIdeaAction148(app,'Measure the balcony rail');
 const restored=load(app.stored());restored.tab('Short-term · 1');
 const origin=restored.entryNode('idea-action-source-'+task.id);assert.ok(origin);origin.onclick();
 assert.equal(restored.heading(),'Ideas');const links=restored.entryNode('idea-action-links-seed-idea');assert.ok(links);
 links.open=true;links.ontoggle?.();
 const target=restored.entryNode('idea-action-open-'+task.id);assert.ok(target);target.onclick();
 assert.equal(restored.heading(),'Short-term');assert.deepEqual(restored.writes,[]);
});
test('an archived source idea stays linked and its finished work can still be opened',()=>{
 const original=seedIdea148(),app=load([original]);const task=makeIdeaAction148(app,'Measure the balcony rail');
 const archived=load([{...original,done:true},{...task,done:true,completedOn:today}]);
 archived.tab('Done · 2');archived.entryNode('idea-action-source-'+task.id).onclick();
 assert.equal(archived.heading(),'Done');assert.ok(archived.focused('entry-'+original.id));
 const links=archived.entryNode('idea-action-links-'+original.id);assert.ok(links);
 links.open=true;links.ontoggle?.();
 archived.entryNode('idea-action-open-'+task.id).onclick();
 assert.ok(archived.focused('entry-'+task.id));assert.deepEqual(archived.writes,[]);
});
test('the idea action form rejects invalid dates and avoids duplicate active actions without losing text',()=>{
 const seed=seedIdea148(),task=row('old',{text:'Measure the balcony rail',bucket:'short',sourceIdeaId:seed.id});
 const app=load([seed,task]);const form=showIdeaAction148(app);
 const field=app.entryNode('idea-action-text-seed-idea'),date=app.entryNode('idea-action-date-seed-idea');
 field.value='measure the balcony  rail';date.value='2026-02-31';form.onsubmit({preventDefault(){}});
 assert.match(app.entryNode('idea-action-status-seed-idea').textContent,/valid deadline/);
 date.value='';form.onsubmit({preventDefault(){}});
 assert.match(app.entryNode('idea-action-status-seed-idea').textContent,/already open/);
 assert.equal(field.value,'measure the balcony  rail');
 assert.deepEqual(app.stored(),[seed,task]);assert.deepEqual(app.writes,[]);
});
test('local backup round-trip keeps idea provenance and tolerates an absent source',async()=>{
 const app=load([seedIdea148()]);const task=makeIdeaAction148(app,'Measure the balcony rail');
 app.exportEntries();const data=JSON.parse(await app.downloads.at(-1).text());
 const imported=load([]);await imported.importRows(data);imported.tab('Short-term · 1');
 assert.ok(imported.entryNode('idea-action-source-'+task.id));
 const partial=load([]);await partial.importRows([task]);partial.tab('Short-term · 1');
 assert.equal(partial.entryNode('idea-action-source-'+task.id),undefined);
 assert.equal(partial.stored()[0].sourceIdeaId,'seed-idea');
 assert.ok(partial.nodes('p').includes('Source idea isn’t in this copy.'));
});
test('making a task does not lose the source or draft when a newer tab changed storage',()=>{
 const seed=seedIdea148(),sharedStore=new Map([['quick-capture-v1',JSON.stringify([seed])]]),app=load([seed],{sharedStore});
 const f=showIdeaAction148(app),field=app.entryNode('idea-action-text-seed-idea');field.value='Measure from the sill';
 const newer=[{...seed,text:'Updated idea in another tab'}];sharedStore.set('quick-capture-v1',JSON.stringify(newer));
 f.onsubmit({preventDefault(){}});
 assert.deepEqual(app.stored(),newer);
 assert.equal(app.heading(),'Ideas');assert.equal(field.value,'Measure from the sill');
 assert.match(app.entryNode('idea-action-status-seed-idea').textContent,/load latest/i);
});

test('monthly repeat has a next-date preview and must be chosen explicitly on a dated task',()=>{
 const a=row('rent',{bucket:'short',due:'2027-01-31',plannedFor:today});
 const weekly=row('weekly',{bucket:'short',due:today,weeklyRepeat:true}),undated=row('undated',{bucket:'short'});
 const app=load([a,weekly,undated]);app.tab('Short-term · 3');
 const repeat=app.entryNode('monthly-toggle-rent');assert.ok(repeat);
 assert.match(app.entryNode('monthly-help-rent').textContent,/Feb 28/);
 assert.equal(app.entryNode('monthly-toggle-undated'),undefined);
 assert.equal(app.entryNode('monthly-toggle-weekly'),undefined);
 assert.deepEqual(app.writes,[]);
 repeat.onclick();
 assert.deepEqual(app.stored(),[{...a,monthlyRepeatDay:31},weekly,undated]);
 assert.equal(app.entryNode('weekly-toggle-rent'),undefined);
 assert.ok(app.nodes('span').includes('Repeats monthly'));
 app.entryNode('monthly-toggle-rent').onclick();
 assert.deepEqual(app.stored(),[a,weekly,undated]);
});

test('monthly completion clamps January 31 to February, then returns to the 31st',()=>{
 const a=row('rent',{text:'Pay rent',bucket:'short',due:'2027-01-31',plannedFor:'2027-01-31',extraPlanFor:'2027-02-01',monthlyRepeatDay:31,firstStep:'Open bank',startCue:'After breakfast',sourceIdeaId:'original'});
 const app=load([a],{now:[2027,0,31,12]});
 app.clickInPriority(a.text,'Mark done');
 const records=app.stored(),next=records.find(e=>!e.done);
 assert.equal(records.length,2);
 assert.equal(next.due,'2027-02-28');
 assert.equal(next.monthlyRepeatDay,31);
 assert.equal(next.plannedFor,undefined);
 assert.equal(next.extraPlanFor,undefined);
 assert.equal(next.firstStep,'Open bank');
 assert.equal(next.startCue,'After breakfast');
 assert.equal(next.sourceIdeaId,'original');
 assert.equal(records.find(e=>e.done).monthlyRepeatDay,undefined);
 app.undo();assert.deepEqual(app.stored(),[a]);
 const later=load(records,{now:[2027,1,28,12]});later.tab('Short-term · 1');later.click('Mark done');
 assert.equal(later.stored().find(e=>!e.done)?.due,'2027-03-31');
});

test('monthly repeats survive normal backup import and skip elapsed months on a leap year',async()=>{
 const a=row('monthly',{bucket:'short',due:'2027-10-31',monthlyRepeatDay:31});
 const app=load([],{now:[2028,1,28,12]});
 await app.importRows([a]);assert.deepEqual(app.stored(),[a]);
 app.tab('Short-term · 1');app.click('Mark done');
 const next=app.stored().filter(e=>!e.done);
 assert.equal(next.length,1);assert.equal(next[0].due,'2028-02-29');
});

test('changing a monthly deadline resets its anchor and clearing it stops repeat',()=>{
 const a=row('rent',{bucket:'short',due:'2027-02-28',monthlyRepeatDay:31});
 const app=load([a]);app.tab('Short-term · 1');app.openShortDeadline(a.id);
 app.setField('short-deadline-day-rent','2027-02-25');app.saveShortDeadline(a.id);
 assert.deepEqual(app.stored(),[{...a,due:'2027-02-25',monthlyRepeatDay:25}]);
 app.openShortDeadline(a.id);app.click('Clear deadline');
 const {monthlyRepeatDay,...oneOff}=a;
 assert.deepEqual(app.stored(),[{...oneOff,due:''}]);
});

test('moving or linking a monthly task stops repeat rather than leaving hidden recurrence',()=>{
 const a=row('rent',{bucket:'short',due:today,monthlyRepeatDay:9}),g=row('g',{bucket:'long'});
 const app=load([a,g]);app.tab('Short-term · 1');app.linkTask(a.id,g.id);
 assert.equal(app.stored().find(e=>e.id===a.id).monthlyRepeatDay,undefined);
 const other=load([a]);other.tab('Short-term · 1');
 const move=other.entryNode('short-options-rent').childNodes[1].childNodes.find(n=>n.tag==='select');
 assert.ok(move);move.value='inbox';move.onchange();
 assert.equal(other.stored()[0].bucket,'inbox');
 assert.equal(other.stored()[0].monthlyRepeatDay,undefined);
});

test('a failed monthly completion does not write a future task or expose Undo',()=>{
 const a=row('rent',{bucket:'short',due:today,monthlyRepeatDay:9,plannedFor:today});
 const app=load([a],{failPrimary:true});app.clickInPriority(a.text,'Mark done');
 assert.deepEqual(app.stored(),[a]);assert.deepEqual(app.writes,[]);
 assert.equal(app.undoVisible(),false);assert.match(app.status(),/monthly task/i);
});

function monthFixtures(){
 return [row('early',{due:'2026-12-04'}),row('report',{bucket:'short',due:'2026-12-22'}),
  row('yearly',{bucket:'short',kind:'date',repeatYearly:true,due:'2020-12-22'}),
  row('project',{bucket:'long',due:'2027-02-28'}),row('later',{due:'2028-02-29'}),
  row('parked-date',{bucket:'ideas',due:'2026-12-22'}),row('done-date',{done:true,due:'2026-12-22'})];
}
function openMonth(app){
 const panel=app.entryNode('date-month');
 assert.ok(panel,'Browse by month under Later dates');
 assert.equal(panel.open,false);
 panel.open=true;panel.ontoggle();return panel;
}
test('month browser stays folded within Later dates and is absent when only near dates exist',()=>{
 assert.equal(load([row('Soon',{due:today})]).entryNode('date-month'),undefined);
 const app=load(monthFixtures()),panel=app.entryNode('date-month');
 assert.ok(app.laterDates().contains(panel));
 assert.equal(app.laterDates().open,false);assert.equal(panel.open,false);
 assert.equal(app.entryNode('date-month-day-2026-12-22'),undefined);
 openMonth(app);
 assert.equal(app.entryNode('date-month-title').textContent,'December 2026');
 assert.deepEqual(app.writes,[]);
});
test('month browser distinguishes deadlines, important dates, blank days and past dates',()=>{
 const app=load(monthFixtures());openMonth(app);
 assert.equal(app.entryNode('date-month-day-2026-12-22').tag,'button');
 assert.equal(app.entryNode('date-month-day-2026-12-23').tag,'span');
 assert.equal(app.entryNode('date-month-day-2026-12-04').tag,'span');
 assert.equal(app.entryNode('date-month-day-2026-12-22').childNodes[1].textContent,'1D 1I');
 app.entryNode('date-month-day-2026-12-22').onclick();
 assert.equal(app.entryNode('date-month-open-report').childNodes[0].textContent,'Task deadline');
 assert.equal(app.entryNode('date-month-open-yearly').childNodes[0].textContent,'Important date');
 assert.equal(app.entryNode('date-month-open-parked-date'),undefined);
 assert.equal(app.entryNode('date-month-open-done-date'),undefined);
});
test('month browser can scan an empty month and jump to a distant leap day',()=>{
 const app=load(monthFixtures());openMonth(app);
 app.entryNode('date-month-next').onclick();
 assert.equal(app.entryNode('date-month-title').textContent,'January 2027');
 assert.ok(app.entryNode('date-month-day-2027-01-31'));
 assert.match(app.entryNode('date-month-status').textContent,/No upcoming dates/);
 assert.equal(app.entryNode('date-month-day-2026-12-22'),undefined);
 const jump=app.entryNode('date-month-jump');jump.value='2028-02';jump.onchange();
 assert.equal(app.entryNode('date-month-title').textContent,'February 2028');
 assert.equal(app.entryNode('date-month-day-2028-02-29').tag,'button');
 assert.equal(app.entryNode('date-month-day-2028-02-30'),undefined);
 assert.deepEqual(app.writes,[]);
});
test('month browser opens the original yearly date and retains the picked day on return',()=>{
 const app=load(monthFixtures());const later=app.laterDates();later.open=true;later.ontoggle();openMonth(app);
 app.entryNode('date-month-day-2026-12-22').onclick();
 app.entryNode('date-month-open-yearly').onclick();
 assert.equal(app.shortFilterValue(),'event');assert.ok(app.entryNode('entry-yearly'));
 app.tab('Today');assert.equal(app.laterDates().open,true);
 assert.equal(app.entryNode('date-month').open,true);
 assert.ok(app.entryNode('date-month-open-yearly'));
 assert.deepEqual(app.writes,[]);
});
test('month browser stops opening a stale calendar day after local midnight',()=>{
 const now=[2026,11,9,23,59],app=load(monthFixtures(),{now});openMonth(app);
 const day=app.entryNode('date-month-day-2026-12-22');
 now.splice(0,5,2026,11,10,0,1);day.onclick();
 assert.equal(app.entryNode('date-month').open,false);
 assert.equal(app.entryNode('date-month-open-yearly'),undefined);
 assert.deepEqual(app.writes,[]);
});

test('a full month surfaces focused results with a direct return to the selected day',()=>{
 const app=load(monthFixtures());openMonth(app);
 const day=app.entryNode('date-month-day-2026-12-22');
 day.onclick();assert.equal(app.entryNode('date-month-results-title').focused,true);
 app.entryNode('date-month-back').onclick();assert.equal(day.focused,true);
 assert.ok(app.entryNode('date-month-open-report'));
});

function reviewLaterRows(){
 return [row('delay',{text:'Compare options after the weekend',created:1}),
  row('deadline',{due:'2026-12-11'}),row('planned',{plannedFor:'2026-12-10'}),
  row('linked',{goalId:'g'}),row('g',{bucket:'long'})];
}
function enterReviewDate(app,id,day){
 const button=app.entryNode('review-later-open-'+id);assert.ok(button,'Review later available');
 button.onclick();
 const date=app.entryNode('review-later-day-'+id);assert.ok(date);date.value=day;
 const form=app.entryNode('review-later-form-'+id);
 return {form,submit:()=>form.onsubmit({preventDefault(){}})};
}
test('Review later requires explicit confirmation and excludes dated, planned and goal-linked Inbox notes',()=>{
 const rows=reviewLaterRows(),app=load(rows);app.tab('Inbox · 4');
 for(const id of ['deadline','planned','linked'])assert.equal(app.entryNode('review-later-open-'+id),undefined);
 const form=enterReviewDate(app,'delay',today);
 form.submit();assert.deepEqual(app.writes,[]);
 app.click('Cancel');
 assert.deepEqual(app.stored(),rows);assert.equal(app.entryNode('review-later-form-delay'),undefined);
 enterReviewDate(app,'delay','2026-12-14').submit();
 assert.deepEqual(app.stored(),[{...rows[0],reviewOn:'2026-12-14'},...rows.slice(1)]);
 assert.equal(app.entryNode('entry-delay').parentNode.parentNode.id,'review-later-shelf');
 assert.equal(app.entryNode('review-later-shelf').open,false);
 assert.ok(app.nodes('button').includes('Ideas · 0'));
 app.tab('Today');assert.ok(app.nodes('h3').includes('My priorities · 0/3'));
 assert.equal(app.entryNode('review-entry-delay'),undefined);
});

test('future review notes remain searchable and can be brought back early without changing words or plans',()=>{
 const a=row('note',{text:'Find old software notes',reviewOn:'2026-12-15'});
 const app=load([a]);app.tab('Search');app.search('software');
 assert.match(app.nodes('div').join(' '),/Review later/);
 app.entryNode('search-result-note').onclick();
 assert.equal(app.heading(),'Inbox');assert.equal(app.entryNode('review-later-shelf').open,true);
 assert.equal(app.entryNode('entry-note').childNodes.some(n=>n.textContent===a.text),true);
 app.entryNode('review-later-return-note').onclick();
 const {reviewOn,...original}=a;
 assert.deepEqual(app.stored(),[original]);
 assert.equal(app.entryNode('review-later-shelf'),undefined);
 assert.ok(app.nodes('button').includes('Mark done'));
 assert.ok(app.nodes('button').includes('Back to results'));
});

test('a note returns after a skipped review date and stays ahead of fresh captures under either order',()=>{
 const a=row('note',{text:'Review returning note',created:25,reviewOn:'2026-12-10'}),
  other=[1,2,3,4,50,60,70,80].map(x=>row('other-'+x,{created:x}));
 const now=[2026,11,9,23,59],app=load([a,...other],{now});
 assert.equal(app.entryNode('review-entry-note'),undefined);
 now.splice(0,5,2026,11,11,7,0);app.resume('focus');
 assert.equal(app.reviewTitles()[0],a.text);
 app.reviewOrder('oldest');assert.equal(app.reviewTitles()[0],a.text);
 assert.deepEqual(app.writes,[]);
});

test('Inbox and its count refresh on resume after local midnight without writing entries',()=>{
 const a=row('note',{reviewOn:'2026-12-10'}),now=[2026,11,9,23,59],app=load([a],{now});
 app.tab('Inbox · 0');assert.ok(app.entryNode('review-later-shelf'));
 now.splice(0,5,2026,11,10,0,1);app.resume('focus');
 assert.equal(app.entryNode('review-later-shelf'),undefined);assert.ok(app.entryNode('entry-note'));
 app.tab('Today');app.tab('Inbox · 1');assert.deepEqual(app.writes,[]);
});

test('future review items survive backup import but are absent from batch filing and tomorrow’s picker',async()=>{
 const a=row('note',{reviewOn:'2026-12-15'}),b=row('b'),c=row('c'),app=load([b,c]);
 await app.importRows([a]);assert.deepEqual(app.stored(),[b,c,a]);
 assert.equal(app.entryNode('tomorrow-pick')?.childNodes.some(o=>o.value===a.id),false);
 app.tab('Inbox · 2');app.entryNode('inbox-batch-start').onclick();
 assert.equal(app.entryNode('inbox-batch-pick-note'),undefined);
 assert.ok(app.entryNode('inbox-batch-pick-b'));
});

test('Review later rejects stale-tab saves and leaves an unsaved date available to retry',()=>{
 const a=row('note'),raw=JSON.stringify([a]),store=new Map([['quick-capture-v1',raw]]);
 const app=load([a],{sharedStore:store});app.tab('Inbox · 1');
 const form=enterReviewDate(app,a.id,'2026-12-14');
 const latest=[{...a,due:'2026-12-11'}];store.set('quick-capture-v1',JSON.stringify(latest));
 form.submit();
 assert.equal(app.refreshVisible(),true);assert.deepEqual(app.stored(),latest);assert.deepEqual(app.writes,[]);
 assert.equal(app.entryNode('review-later-day-note').value,'2026-12-14');
 app.refresh();assert.equal(app.entryNode('review-later-open-note'),undefined);
});

test('after a returned item receives a deadline, its review setting no longer changes review order',()=>{
 const a=row('note',{reviewOn:yesterday}),app=load([a]);app.tab('Inbox · 1');
 const actions=app.entryNode('entry-note').childNodes.find(n=>n.className==='actions');
 const date=actions.childNodes.find(n=>n.type==='date');assert.ok(date);
 date.value='2026-12-20';date.onchange();
 assert.equal(app.stored()[0].reviewOn,undefined);
 assert.equal(app.stored()[0].due,'2026-12-20');
});

test('a device storage failure leaves the note in Inbox with the chosen review date available to retry',()=>{
 const a=row('note'),app=load([a],{failPrimary:true});app.tab('Inbox · 1');
 enterReviewDate(app,a.id,'2026-12-15').submit();
 assert.deepEqual(app.stored(),[a]);assert.deepEqual(app.writes,[]);
 assert.equal(app.entryNode('review-later-day-note').value,'2026-12-15');
 assert.equal(app.entryNode('review-later-shelf'),undefined);
 assert.match(app.status(),/still in the Inbox/);
});

function goalTaskListDraft(app,id,text){
 const toggle=app.entryNode('related-task-add-'+id);
 assert.ok(toggle);toggle.onclick();
 const field=app.entryNode('related-task-text-'+id);
 field.value=text;field.oninput?.();
 return {field,form:app.entryNode('related-task-form-'+id),review:app.entryNode('related-task-review-'+id)};
}
function reviewGoalTaskList(app,id,text){
 const draft=goalTaskListDraft(app,id,text);
 assert.ok(draft.review,'separate task-list preview');
 assert.equal(draft.review.hidden,false);draft.review.onclick();
 return {...draft,pick:app.entryNode('related-task-batch-next-'+id),
  save:app.entryNode('related-task-batch-save-'+id),panel:app.entryNode('related-task-batch-'+id)};
}

test('goal task list previews new and duplicate lines without writing or automatically picking a next step',()=>{
 const goal=row('g',{bucket:'long',nextStep:'Existing next step'});
 const saved=row('saved',{text:'Measure opening',bucket:'short',goalId:'g',due:today,plannedFor:today});
 const app=load([goal,saved]);app.tab('Long-term · 1');
 const {pick,save,panel}=reviewGoalTaskList(app,'g',' measure opening \nBuy brackets\n\n buy  brackets \nInstall shelf');
 assert.equal(panel.hidden,false);assert.equal(pick.value,'');
 assert.equal(pick.childNodes.length,3);
 assert.match(app.entryNode('related-task-batch-summary-g').textContent,/2 new.*2 duplicate/);
 assert.deepEqual(app.writes,[]);
 save.onclick();
 const rows=app.stored(),added=rows.slice(0,2);
 assert.deepEqual(rows.slice(2),[goal,saved]);
 assert.deepEqual(added.map(e=>e.text),['Buy brackets','Install shelf']);
 assert.ok(added.every(e=>e.bucket==='short'&&e.goalId==='g'&&!e.due&&!e.plannedFor));
 assert.equal(app.writes.length,1);
 assert.ok(app.nodes('summary').includes('Open linked tasks · 3'));
});

test('a goal task batch can atomically use one new linked task as the next step without planning it',()=>{
 const goal=row('g',{bucket:'long',nextStep:'Existing next step',due:'2026-12-15'});
 const app=load([goal]);app.tab('Long-term · 1');
 const {pick,save}=reviewGoalTaskList(app,'g','Measure opening\nBuy brackets');
 pick.value=pick.childNodes.find(n=>n.textContent==='Buy brackets').value;
 save.onclick();
 const data=app.stored(),task=data.find(e=>e.text==='Buy brackets');
 assert.equal(data.length,3);
 assert.deepEqual(data.find(e=>e.id==='g'),{...goal,nextStep:'Buy brackets',nextStepTaskId:task.id});
 assert.equal(task.plannedFor,undefined);assert.equal(app.writes.length,1);
 app.tab('Today');assert.ok(app.nodes('h3').includes('My priorities · 0/3'));
 assert.ok(app.nodes('div').includes('Next: Buy brackets'));
});

test('the single-task form still preserves several lines when the list preview is not chosen',()=>{
 const goal=row('g',{bucket:'long'}),app=load([goal]);app.tab('Long-term · 1');
 const note='Gather paint chips\nChoose low-gloss or matte';
 const {form}=goalTaskListDraft(app,'g',note);form.onsubmit({preventDefault(){}});
 assert.equal(app.stored().length,2);assert.equal(app.stored()[0].text,note);
});

test('editing a goal task list after preview invalidates the old batch confirmation',()=>{
 const goal=row('g',{bucket:'long'}),app=load([goal]);app.tab('Long-term · 1');
 const draft=reviewGoalTaskList(app,'g','Measure opening\nBuy brackets');
 draft.field.value='Measure opening\nOrder a sample';
 draft.field.oninput();
 draft.save.onclick();
 assert.deepEqual(app.stored(),[goal]);
 draft.review.onclick();
 app.entryNode('related-task-batch-save-g').onclick();
 assert.deepEqual(app.stored().slice(0,2).map(e=>e.text),['Measure opening','Order a sample']);
});

test('a next-step draft is not replaced by a selected batch action without clearing the draft',()=>{
 const goal=row('g',{bucket:'long',nextStep:'Original'}),app=load([goal]);app.tab('Long-term · 1');
 const step=app.entryNode('next-g');step.value='Unfinished change';step.oninput();
 const {pick,save}=reviewGoalTaskList(app,'g','Measure opening\nBuy brackets');
 pick.value=pick.childNodes[1].value;save.onclick();
 assert.deepEqual(app.stored(),[goal]);assert.deepEqual(app.writes,[]);
 assert.equal(app.entryNode('next-g').value,'Unfinished change');
 assert.match(app.status(),/next-step draft/);
 pick.value='';save.onclick();
 assert.equal(app.stored().length,3);assert.equal(app.entryNode('next-g').value,'Unfinished change');
});

test('a stale goal list save preserves the pasted actions and never overwrites newer changes',()=>{
 const goal=row('g',{bucket:'long'}),store=new Map([['quick-capture-v1',JSON.stringify([goal])]]);
 const app=load([goal],{sharedStore:store});app.tab('Long-term · 1');
 const draft=reviewGoalTaskList(app,'g','Measure opening\nBuy brackets');
 const latest=[{...goal,nextStep:'Changed elsewhere'}];store.set('quick-capture-v1',JSON.stringify(latest));
 draft.save.onclick();
 assert.deepEqual(app.stored(),latest);assert.deepEqual(app.writes,[]);
 assert.equal(app.refreshVisible(),true);assert.equal(draft.field.value,'Measure opening\nBuy brackets');
 assert.equal(draft.panel.hidden,false);
});

test('oversized or all-duplicate goal lists never add a partial batch',()=>{
 const g=row('g',{bucket:'long'}),saved=row('saved',{text:'Buy brackets',bucket:'short',goalId:'g'});
 const app=load([g,saved]);app.tab('Long-term · 1');
 const draft=goalTaskListDraft(app,'g',Array.from({length:11},(_,n)=>'task '+n).join('\n'));
 assert.ok(draft.review);draft.review.onclick();
 assert.match(app.status(),/10/);assert.deepEqual(app.writes,[]);
 draft.field.value='Buy brackets\nbuy brackets';draft.field.oninput();draft.review.onclick();
 assert.equal(app.entryNode('related-task-batch-save-g').disabled,true);
 app.entryNode('related-task-batch-save-g').onclick();
 assert.deepEqual(app.stored(),[g,saved]);assert.deepEqual(app.writes,[]);
});

function editEstimate(app,item,value){
 app.clickInPriority(item.text,'Edit');
 const field=app.entryNode('estimate-minutes-'+item.id);
 assert.ok(field,'existing edit flow offers optional estimate');
 field.value=value;
 app.submitEntryEdit(item.id);
 return field;
}
test('saving an optional task estimate does not alter dates, first steps, or picked priorities',()=>{
 const a=row('estimate',{text:'Sort kit',bucket:'short',due:today,plannedFor:today,extraPlanFor:'2026-12-10',firstStep:'Open the box'});
 const app=load([a]);editEstimate(app,a,'35');
 assert.deepEqual(app.stored(),[{...a,estimateMinutes:35}]);
 assert.equal(app.entryNode('today-time-estimate').textContent,'Estimated for remaining tasks: 35 min');
 assert.ok(app.nodes('p').includes('About 35 min'));
 editEstimate(app,a,'');
 assert.deepEqual(app.stored(),[a]);assert.equal(app.entryNode('today-time-estimate'),undefined);
});
test('Today adds only estimates from open picked tasks and counts any unestimated picks',()=>{
 const a=row('a',{text:'First',bucket:'short',estimateMinutes:45,plannedFor:today}),b=row('b',{text:'Second',estimateMinutes:30,plannedFor:today});
 const c=row('c',{text:'Third',plannedFor:today}),finished=row('finished',{done:true,completedOn:today,estimateMinutes:60,plannedFor:today});
 const notPicked=row('later',{bucket:'short',due:today,estimateMinutes:120});
 const app=load([a,b,c,finished,notPicked]);
 assert.equal(app.entryNode('today-time-estimate').textContent,'Estimated for remaining tasks: 1 hr 15 min · 1 task without an estimate');
 app.clickInPriority(a.text,'Mark done');
 assert.equal(app.entryNode('today-time-estimate').textContent,'Estimated for remaining tasks: 30 min · 1 task without an estimate');
 app.undo();
 assert.equal(app.entryNode('today-time-estimate').textContent,'Estimated for remaining tasks: 1 hr 15 min · 1 task without an estimate');
 assert.deepEqual(app.stored(),[a,b,c,finished,notPicked]);
});
test('Focus and explicit plan preview use the same estimate, with no estimate required for another task',()=>{
 const a=row('a',{text:'One task',estimateMinutes:25,plannedFor:today}), b=row('b',{text:'Another',plannedFor:today});
 const app=load([a,b]);app.entryNode('focus-today-a').onclick();
 assert.ok(app.nodes('p').includes('About 25 min'));
 app.click('Back to Today');
 const panel=app.entryNode('today-plan-copy');panel.open=true;panel.ontoggle();
 const text=app.entryNode('today-plan-text').value;
 assert.match(text,/Estimated for remaining tasks: 25 min · 1 task without an estimate/);
 assert.match(text,/Estimate: 25 min/);
 assert.deepEqual(app.writes,[]);
});
test('invalid estimates neither change a deadline nor write storage',()=>{
 const a=row('a',{text:'Task A',bucket:'short',due:today,plannedFor:today});
 for(const input of ['0','-4','4.5','1e2','1441','tomorrow']){
  const app=load([a]);editEstimate(app,a,input);
  assert.deepEqual(app.stored(),[a]);assert.deepEqual(app.writes,[]);
  assert.ok(app.nodes('p').some(s=>/whole number of minutes/.test(s)));
 }
});
test('estimate survives backup import, monthly continuation, and Undo without creating a priority',async()=>{
 const a=row('rent',{text:'Review bills',bucket:'short',due:today,monthlyRepeatDay:9,estimateMinutes:30,plannedFor:today});
 const app=load([]);await app.importRows([a]);assert.deepEqual(app.stored(),[a]);
 assert.match(app.entryNode('today-time-estimate').textContent,/30 min/);
 app.clickInPriority(a.text,'Mark done');
 const next=app.stored().find(e=>!e.done);
 assert.equal(next.estimateMinutes,30);assert.equal(next.plannedFor,undefined);
 assert.equal(app.entryNode('today-time-estimate'),undefined);
 app.undo();assert.deepEqual(app.stored(),[a]);
});
test('whole goals are not included in estimated task time and do not expose a task estimate field',()=>{
 const goal=row('g',{text:'Learn carpentry',bucket:'long',plannedFor:today});
 const a=row('a',{text:'Measure room',bucket:'short',plannedFor:today,estimateMinutes:40});
 const app=load([goal,a]);
 assert.equal(app.entryNode('today-time-estimate').textContent,'Estimated for remaining tasks: 40 min');
 app.clickInPriority(goal.text,'Edit');assert.equal(app.entryNode('estimate-minutes-g'),undefined);
});

function pendingDeadlineSwap(app,id){
 const trigger=app.entryNode('deadline-swap-'+id);
 assert.ok(trigger,'deadline card offers Swap into Today when full');
 trigger.onclick();
 const form=app.entryNode('deadline-swap-form-'+id),pick=app.entryNode('deadline-swap-pick-'+id),confirm=app.entryNode('deadline-swap-confirm-'+id);
 return {trigger,form,pick,confirm,submit(id){pick.value=id;pick.onchange();form.onsubmit({preventDefault(){}})}};
}
test('a deadline swaps into the chosen Today slot and Undo restores both plans byte for byte',()=>{
 const tm='2026-12-10';
 const a=row('a',{bucket:'short',plannedFor:today,todayRank:0});
 const b=row('b',{bucket:'short',due:today,plannedFor:tm,todayRank:0,extraPlanFor:today,extraPlanRank:1});
 const c=row('c',{plannedFor:today,todayRank:2});
 const incoming=row('deadline',{bucket:'short',due:yesterday,plannedFor:tm,todayRank:1,estimateMinutes:20});
 const data=[b,incoming,c,a],app=load(data);
 const swap=pendingDeadlineSwap(app,incoming.id);
 assert.equal(swap.pick.value,'');assert.equal(swap.confirm.disabled,true);assert.deepEqual(app.writes,[]);
 swap.submit(b.id);
 assert.deepEqual(app.order(),['a','deadline','c']);
 assert.equal(app.stored().find(e=>e.id===incoming.id).due,yesterday);
 assert.equal(app.stored().find(e=>e.id===incoming.id).plannedFor,tm);
 assert.equal(app.stored().find(e=>e.id===b.id).plannedFor,tm);
 assert.equal(app.stored().find(e=>e.id===b.id).due,today);
 assert.equal(app.writes.length,1);
 assert.match(app.entryNode('today-time-estimate').textContent,/20 min/);
 app.entryNode('today-swap-undo').onclick();
 assert.deepEqual(app.stored(),data);assert.equal(app.writes.length,2);
 assert.deepEqual(app.order(),['a','b','c']);assert.equal(app.entryNode('today-swap-undo'),undefined);
});

test('deadline swaps are offered only for unpicked deadlines when all three slots are filled',()=>{
 const data=[...active(3),row('task',{bucket:'short',due:today}),row('goal',{bucket:'long',due:'2026-12-18'}),
  row('event',{bucket:'short',kind:'date',due:today}),row('done',{bucket:'short',done:true,due:today})];
 const app=load(data);
 for(const id of ['task','goal'])assert.ok(app.entryNode('deadline-swap-'+id));
 for(const id of ['event','done'])assert.equal(app.entryNode('deadline-swap-'+id),undefined);
 const notFull=load(data.slice(1));assert.equal(notFull.entryNode('deadline-swap-task'),undefined);
 assert.ok(notFull.nodes('button').includes('Add to Today'));
 const swap=pendingDeadlineSwap(app,'goal');swap.submit('nonexistent');
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
 app.entryNode('deadline-swap-cancel-goal').onclick();
 assert.equal(swap.trigger.focused,true);
});

test('a deadline swap and its Undo cannot overwrite newer edits from another tab',()=>{
 const data=[...active(3),row('candidate',{bucket:'short',due:yesterday})],key='quick-capture-v1';
 const store=new Map([[key,JSON.stringify(data)]]);
 const app=load(data,{sharedStore:store});pendingDeadlineSwap(app,'candidate').submit('priority1');
 const withNewerNote=[...app.stored(),row('newer')];
 store.set(key,JSON.stringify(withNewerNote));
 app.entryNode('today-swap-undo').onclick();
 assert.deepEqual(app.stored(),withNewerNote);assert.equal(app.writes.length,1);
 assert.equal(app.refreshVisible(),true);
 assert.match(app.status(),/Load latest entries/);
});

test('a pending deadline swap after midnight changes neither day',()=>{
 const now=[2026,11,9,23,59],data=[...active(3),row('candidate',{bucket:'short',due:yesterday})];
 const app=load(data,{now}),swap=pendingDeadlineSwap(app,'candidate');
 now.splice(0,5,2026,11,10,0,1);swap.submit('priority0');
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
 assert.deepEqual(app.order(),[]);assert.equal(app.entryNode('today-swap-undo'),undefined);
});

test('the Inbox swap also offers Undo, but a newer successful edit ends the Undo window',()=>{
 const data=[...active(3),row('candidate')],app=load(data);
 openReviewSwap(app,'candidate').submit('priority1');
 const undo=app.entryNode('today-swap-undo');assert.ok(undo);
 app.capture('Another capture');
 assert.equal(app.entryNode('today-swap-undo'),undefined);
 undo.onclick();
 assert.deepEqual(app.order(),['priority0','candidate','priority2']);
 assert.equal(app.writes.length,2);assert.ok(app.stored().some(e=>e.text==='Another capture'));
});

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
test('mixed Inbox filing previews three destinations, leaves undecided notes, and saves once',()=>{
 const rows=[row('task',{due:'2026-12-10',extraPlanFor:'2026-12-10',extraPlanRank:0,goalId:'existing'}),row('idea'),row('goal'),row('keep'),row('waiting',{reviewOn:'2026-12-11'}),row('existing',{bucket:'long'})];
 const app=load(rows);openMixedInbox(app,4);
 assert.equal(app.entryNode('inbox-route-keep').value,'');
 assert.equal(app.entryNode('inbox-route-waiting'),undefined);
 assert.equal(app.entryNode('inbox-batch-submit').disabled,true);
 routeInbox(app,'task','short');routeInbox(app,'idea','ideas');routeInbox(app,'goal','long');routeInbox(app,'keep','short');routeInbox(app,'keep','');
 assert.match(app.entryNode('inbox-batch-note').textContent,/1 to Short-term.*1 to Ideas.*1 to Long-term.*1 stays in Inbox/);
 assert.deepEqual(app.writes,[]);
 submitInbox(app);
 assert.deepEqual(app.stored(),[{...rows[0],bucket:'short'},{...rows[1],bucket:'ideas'},{...rows[2],bucket:'long'},...rows.slice(3)]);
 assert.equal(app.writes.length,1);assert.equal(app.heading(),'Inbox');
});
test('mixed Inbox offers only safe destinations for dated, planned, goal-linked or time-estimated tasks',()=>{
 const rows=[row('dated',{due:'2026-12-09'}),row('planned',{plannedFor:'2026-12-09',todayRank:0}),row('linked',{goalId:'g'}),row('timed',{estimateMinutes:20}),row('cue',{startCue:'After breakfast'})];
 const app=load(rows);openMixedInbox(app,rows.length);
 for(const e of rows){
  const field=routeInbox(app,e.id,'ideas');
  assert.equal(field.value,'');
  assert.deepEqual(field.childNodes.map(o=>o.value),['','short']);
  routeInbox(app,e.id,'long');assert.equal(field.value,'');
 }
 submitInbox(app);assert.deepEqual(app.writes,[]);
});
test('both Inbox filing modes keep their separate drafts without saving and Cancel resets them',()=>{
 const app=load([row('a'),row('b')]);app.tab('Inbox · 2');app.entryNode('inbox-batch-start').onclick();
 const pick=app.entryNode('inbox-batch-pick-a');pick.checked=true;pick.onchange();
 app.entryNode('inbox-batch-mode').onclick();routeInbox(app,'b','ideas');
 app.entryNode('inbox-batch-mode').onclick();assert.equal(app.entryNode('inbox-batch-pick-a').checked,true);
 app.entryNode('inbox-batch-mode').onclick();assert.equal(app.entryNode('inbox-route-b').value,'ideas');
 app.entryNode('inbox-batch-cancel').onclick();
 app.entryNode('inbox-batch-start').onclick();app.entryNode('inbox-batch-mode').onclick();
 assert.equal(app.entryNode('inbox-route-b').value,'');assert.deepEqual(app.writes,[]);
});
test('mixed Inbox filing cannot partially save and preserves choices for retry after a storage failure',()=>{
 const rows=[row('a'),row('b')],app=load(rows,{failPrimary:true});openMixedInbox(app,2);
 routeInbox(app,'a','ideas');routeInbox(app,'b','long');submitInbox(app);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
 assert.match(app.status(),/Nothing was moved/);assert.equal(app.entryNode('inbox-route-b').value,'long');
});
test('mixed Inbox filing cannot overwrite concurrent changes',()=>{
 const rows=[row('a'),row('b')],store=new Map([['quick-capture-v1',JSON.stringify(rows)]]);
 const app=load(rows,{sharedStore:store});openMixedInbox(app,2);routeInbox(app,'a','ideas');routeInbox(app,'b','short');
 const latest=[{...rows[0],due:'2026-12-11'},rows[1]];store.set('quick-capture-v1',JSON.stringify(latest));
 submitInbox(app);assert.equal(app.refreshVisible(),true);
 assert.deepEqual(app.stored(),latest);assert.deepEqual(app.writes,[]);
 app.refresh();assert.equal(app.entryNode('inbox-batch-form'),undefined);
});

function openWeeklyRow(app,section,id,more=false){
 const panel=app.entryNode('weekly-review');panel.open=true;panel.ontoggle();
 if(more){const extra=app.entryNode('weekly-more-'+section);extra.open=true;extra.ontoggle()}
 app.entryNode('weekly-open-'+section+'-'+id).onclick();
}
test('returning from a completion reopens the exact expanded review row without writing',()=>{
 const rows=Array.from({length:5},(_,i)=>row('done-'+i,{done:true,completedOn:'2026-12-0'+(i+3)}));
 const app=load(rows);openWeeklyRow(app,'progress','done-0',true);
 assert.equal(app.heading(),'Done');
 app.clickInPriority('done-0','Back to weekly review');
 assert.equal(app.heading(),'Today');
 assert.equal(app.entryNode('weekly-more-progress').open,true);
 assert.equal(app.entryNode('weekly-open-progress-done-0').focused,true);
 assert.deepEqual(app.writes,[]);
});
test('saving a goal next step returns to the next unresolved goal in Weekly review',()=>{
 const goal=row('goal',{bucket:'long',created:2}),other=row('other',{bucket:'long',created:1});
 const app=load([goal,other]);openWeeklyRow(app,'goals','goal');
 app.setField('next-goal','Ask for a quote');app.clickInPriority('goal','Save next step');
 app.clickInPriority('goal','Back to weekly review');
 assert.equal(app.entryNode('weekly-open-goals-goal'),undefined);
 assert.equal(app.entryNode('weekly-open-goals-other').focused,true);
 assert.deepEqual(app.stored(),[{...goal,nextStep:'Ask for a quote'},other]);
 assert.equal(app.writes.length,1);
});
test('a deadline reassigned outside the review window returns to the appropriate empty heading',()=>{
 const task=row('dated',{bucket:'short',due:'2026-12-10',extraPlanFor:'2026-12-10',extraPlanRank:0});
 const app=load([task]);openWeeklyRow(app,'dates','dated');
 app.openShortDeadline('dated');app.setField('short-deadline-day-dated','2026-12-20');app.saveShortDeadline('dated');
 app.clickInPriority('dated','Back to weekly review');
 assert.equal(app.entryNode('weekly-open-dates-dated'),undefined);
 assert.equal(app.entryNode('weekly-review-dates').focused,true);
 assert.deepEqual(app.stored(),[{...task,due:'2026-12-20'}]);
});
test('weekly return remains available if archiving removes the current card',()=>{
 const task=row('dated',{bucket:'short',due:'2026-12-10'});
 const app=load([task]);openWeeklyRow(app,'dates','dated');
 app.clickInPriority('dated','Mark done');app.click('Back to weekly review');
 assert.equal(app.heading(),'Today');assert.equal(app.entryNode('weekly-review-dates').focused,true);
 assert.equal(app.undoVisible(),true);
});
test('choosing a different tab intentionally clears the weekly return link',()=>{
 const app=load([row('goal',{bucket:'long'}),row('later')]);
 openWeeklyRow(app,'goals','goal');assert.equal(app.nodes('button').includes('Back to weekly review'),true);
 app.tab('Inbox · 1');app.tab('Long-term · 1');
 assert.equal(app.nodes('button').includes('Back to weekly review'),false);
 assert.deepEqual(app.writes,[]);
});

test('Back to week returns to the exact date without unselecting its day',()=>{
 const data=weekFixtures(),app=load(data);openWeek(app);
 app.entryNode('date-week-day-2026-12-10').onclick();app.entryNode('date-week-open-annual').onclick();
 app.click('Back to week');assert.equal(app.heading(),'Today');
 assert.ok(app.entryNode('date-week-open-annual').focused);
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
});
test('calendar return after archiving focuses a remaining day, not the removed item',()=>{
 const app=load(weekFixtures());openWeek(app);
 app.entryNode('date-week-day-2026-12-10').onclick();app.entryNode('date-week-open-annual').onclick();
 app.click('Archive date');app.click('Back to week');
 assert.equal(app.entryNode('date-week-open-annual'),undefined);
 assert.ok(app.entryNode('date-week-day-2026-12-10').focused);
 assert.ok(app.entryNode('date-week-open-tomorrow-task'));
});
test('Back to week after midnight focuses the current date section, not a stale day',()=>{
 const now=[2026,11,9,23,59],app=load(weekFixtures(),{now});openWeek(app);
 app.entryNode('date-week-day-'+today).onclick();app.entryNode('date-week-open-today-task').onclick();
 now.splice(0,5,2026,11,10,0,1);app.click('Back to week');
 assert.ok(app.entryNode('today-deadlines-heading').focused);
 assert.equal(app.entryNode('date-week-day-'+today),undefined);
 assert.deepEqual(app.writes,[]);
});
test('a different tab intentionally clears calendar return',()=>{
 const app=load(weekFixtures());openWeek(app);
 app.entryNode('date-week-day-2026-12-10').onclick();app.entryNode('date-week-open-annual').onclick();
 app.tab('Today');assert.equal(app.entryNode('date-navigation-back'),undefined);
});
test('Back to month preserves the original month, day and item focus',()=>{
 const rows=[row('later',{bucket:'short',due:'2027-01-21'})],app=load(rows);
 const dates=app.entryNode('later-dates'),month=app.entryNode('date-month');dates.open=true;dates.ontoggle();
 month.open=true;month.ontoggle();app.entryNode('date-month-day-2027-01-21').onclick();
 app.entryNode('date-month-open-later').onclick();app.click('Back to month');
 assert.equal(app.entryNode('date-month-title').textContent,'January 2027');
 assert.equal(app.entryNode('later-dates').open,true);
 assert.ok(app.entryNode('date-month-open-later').focused);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test('the date section distinguishes a clear today from a clear horizon when a future event exists',()=>{
 const data=[row('next event',{bucket:'short',kind:'date',due:'2026-12-10'})],app=load(data);
 assert.equal(app.entryNode('today-date-horizon').textContent,'No deadlines or important dates today.');
 assert.ok(app.nodes('h4').includes('Next 7 days'));
 assert.equal(app.entryNode('today-jump-dates'),undefined);
});

test('Back to month falls back to Deadlines & dates when the last later event was archived',()=>{
 const app=load([row('single',{bucket:'short',kind:'date',due:'2027-01-21'})]);
 const dates=app.entryNode('later-dates'),month=app.entryNode('date-month');dates.open=true;dates.ontoggle();
 month.open=true;month.ontoggle();app.entryNode('date-month-day-2027-01-21').onclick();
 app.entryNode('date-month-open-single').onclick();app.click('Archive date');app.click('Back to month');
 assert.equal(app.entryNode('date-month'),undefined);
 assert.ok(app.entryNode('today-deadlines-heading').focused);
 assert.ok(app.undoVisible());app.undo();assert.equal(app.stored()[0].done,false);
});

test('month dates-only view shows just upcoming marked days with exact counts and item previews',()=>{
 const rows=[...monthFixtures(),row('another',{due:'2026-12-22'})],app=load(rows);openMonth(app);
 const choose=app.entryNode('date-month-list-mode');
 assert.equal(choose.checked,false);choose.checked=true;choose.onchange();
 assert.equal(app.entryNode('date-month-day-2026-12-04'),undefined);
 assert.equal(app.entryNode('date-month-day-2026-12-23'),undefined);
 const day=app.entryNode('date-month-day-2026-12-22');
 assert.equal(day.childNodes[1].textContent,'2 deadlines, 1 important date');
 assert.match(day.childNodes[2].textContent,/report.*yearly.*1 more/);
 assert.equal(day.getAttribute('aria-expanded'),'false');
 assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),rows);
});

test('month dates-only toggle keeps the open day and restores the grid on request',()=>{
 const app=load(monthFixtures());openMonth(app);
 app.entryNode('date-month-day-2026-12-22').onclick();
 const choose=app.entryNode('date-month-list-mode');
 choose.checked=true;choose.onchange();
 assert.equal(app.entryNode('date-month-day-2026-12-22').getAttribute('aria-expanded'),'true');
 assert.ok(app.entryNode('date-month-open-report'));
 choose.checked=false;choose.onchange();
 assert.ok(app.entryNode('date-month-day-2026-12-23'));
 assert.equal(app.entryNode('date-month-day-2026-12-22').childNodes[1].textContent,'1D 1I');
 assert.ok(app.entryNode('date-month-open-report'));
});

test('month dates-only keeps its mode when jumping through an empty month and to a leap day',()=>{
 const app=load(monthFixtures());openMonth(app);
 const choose=app.entryNode('date-month-list-mode');
 choose.checked=true;choose.onchange();app.entryNode('date-month-next').onclick();
 assert.match(app.entryNode('date-month-status').textContent,/No upcoming dates in January 2027/);
 assert.equal(app.entryNode('date-month-day-2027-01-31'),undefined);
 const jump=app.entryNode('date-month-jump');jump.value='2028-02';jump.onchange();
 assert.equal(choose.checked,true);
 assert.equal(app.entryNode('date-month-day-2028-02-29').childNodes[1].textContent,'1 deadline');
 assert.deepEqual(app.writes,[]);
});

test('month dates-only returns to the original item with its day and mode still open',()=>{
 const app=load(monthFixtures()),later=app.laterDates();later.open=true;later.ontoggle();openMonth(app);
 const choose=app.entryNode('date-month-list-mode');choose.checked=true;choose.onchange();
 app.entryNode('date-month-day-2026-12-22').onclick();
 app.entryNode('date-month-open-yearly').onclick();
 app.click('Back to month');
 assert.equal(app.entryNode('date-month-list-mode').checked,true);
 assert.equal(app.entryNode('date-month-open-yearly').focused,true);
 assert.deepEqual(app.writes,[]);
});

test('a stale detached dates-only checkbox cannot change the current month view',()=>{
 const now=[2026,11,9,23,59],app=load(monthFixtures(),{now});openMonth(app);
 const choose=app.entryNode('date-month-list-mode');choose.checked=true;
 now.splice(0,5,2026,11,10,0,1);choose.onchange();
 openMonth(app);assert.equal(app.entryNode('date-month-list-mode').checked,false);
 assert.deepEqual(app.writes,[]);
});

test('Search typing reuses text without carrying linked or completion matches across a reload',()=>{
 const goal=row('g',{bucket:'long',text:'Sample project',nextStep:'Legacy fallback',nextStepTaskId:'t',created:1});
 const old=row('t',{bucket:'short',text:'Label the café box',firstStep:'Fold a paper tray',goalId:'g',done:true,confirmation:'Receipt signed',created:2});
 const sharedStore=new Map([['quick-capture-v1',JSON.stringify([goal,old])]]);
 const app=load([],{sharedStore});app.tab('Search');
 app.search('cafe');assert.ok(app.entryNode('search-result-g'));assert.ok(app.entryNode('search-result-t'));
 app.search('receipt signed');assert.ok(app.entryNode('search-result-t'));assert.equal(app.entryNode('search-result-g'),undefined);
 app.search('paper tray');assert.ok(app.entryNode('search-result-t'));
 sharedStore.set('quick-capture-v1',JSON.stringify([goal,{...old,text:'Label the pantry jar',firstStep:'Cut a card',confirmation:'Photo verified'}]));
 app.resume('focus');app.refresh();
 for(const phrase of ['cafe','receipt signed','paper tray']){app.search(phrase);assert.equal(app.entryNode('search-result-t'),undefined);assert.equal(app.entryNode('search-result-g'),undefined);}
 app.search('pantry jar');assert.ok(app.entryNode('search-result-t'));assert.ok(app.entryNode('search-result-g'));
 app.search('photo verified');assert.ok(app.entryNode('search-result-t'));assert.deepEqual(app.writes,[]);
});

test("goal linking previews exact wording and the effect on a weekly repeat before saving",()=>{
 const lead="Prepare the next delivery and gather the synthetic items listed for this bundle. ".repeat(3);
 const g1=row("a-goal",{bucket:"long",text:lead+"\nBlue folder"}),g2=row("b-goal",{bucket:"long",text:lead+"\nRed folder"});
 const task=row("shipment",{bucket:"short",due:today,plannedFor:today,weeklyRepeat:true});
 const app=load([g1,g2,task]);app.tab("Short-term · 1");
 const picker=app.openRelatedGoal("shipment");picker.value=g2.id;picker.onchange();
 assert.deepEqual(app.stored(),[g1,g2,task]);
 assert.equal(app.writes.length,0);
 const preview=app.entryNode("related-goal-preview-shipment").childNodes[0];
 assert.equal(preview.open,false);
 assert.equal(preview.childNodes[1].textContent,g2.text);
 assert.doesNotMatch(preview.childNodes[1].textContent,/Blue folder/);
 assert.match(app.entryNode("related-goal-warning-shipment").textContent,/stop.*weekly repeat/i);
 const commit=app.entryNode("related-goal-save-shipment");assert.equal(commit.disabled,false);commit.onclick();
 const saved=app.stored().find(e=>e.id===task.id);
 assert.equal(saved.goalId,g2.id);
 assert.equal(saved.weeklyRepeat,undefined);
 assert.equal(saved.due,today);
 assert.equal(saved.plannedFor,today);
});

test("a pending goal selection cannot overwrite a newer task or goal",()=>{
 const task=row("sample",{bucket:"short",due:today,weeklyRepeat:true}),goal=row("destination",{bucket:"long"});
 const key="quick-capture-v1", sharedStore=new Map([[key,JSON.stringify([task,goal])]]);
 const app=load([],{sharedStore});app.tab("Short-term · 1");
 const picker=app.openRelatedGoal("sample");picker.value=goal.id;picker.onchange();
 const newer=[task,{...goal,done:true}];sharedStore.set(key,JSON.stringify(newer));
 app.entryNode("related-goal-save-sample").onclick();
 assert.deepEqual(app.stored(),newer);
 assert.equal(app.writes.length,0);
 assert.match(app.status(),/load latest/i);
});

test("undo completion returns to the restored Inbox note",()=>{
 const task=row("Synthetic original note",{id:"undo-inbox",bucket:"inbox"});
 const app=load([task,row("Other note",{created:9})]);app.tab("Inbox · 2");
 app.clickInPriority(task.text,"Mark done");app.undo();
 assert.equal(app.entryNode("entry-"+task.id).focused,true);
 assert.deepEqual(app.stored()[0],task);
});

test("undoing an unpicked deadline returns to its Today deadline card",()=>{
 const task=row("Synthetic due item",{id:"undo-deadline",bucket:"short",due:today});
 const app=load([task]);app.clickDeadlineDone(task.text);app.undo();
 assert.equal(app.entryNode("today-deadline-card-"+task.id).focused,true);
 assert.deepEqual(app.stored(),[task]);
});

test("failed Undo keeps focus at Undo so a retry doesn't require navigation",()=>{
 const key="quick-capture-v1",task=row("Synthetic note",{id:"undo-retry"}),store=new Map([[key,JSON.stringify([task])]]);
 const app=load([],{sharedStore:store});app.tab("Inbox · 1");app.clickInPriority(task.text,"Mark done");
 store.set(key,JSON.stringify([...app.stored(),row("From another tab")]));
 const undo=app.undoControl();undo.focused=false;app.undo();
 assert.equal(undo.focused,true);assert.equal(app.undoVisible(),true);
 assert.equal(app.stored()[0].done,true);
 assert.match(app.status(),/load latest/i);
});

test("Undo restores focus to an older Inbox item without mounting intervening cards",()=>{
 const old=row("Old synthetic checkout",{id:"undo-old-inbox",created:0});
 const rows=[...Array.from({length:60},(_,i)=>row("Recent note "+i,{created:i+1})),old];
 const app=load(rows);app.tab("Search");app.search(old.text);
 app.entryNode("search-result-"+old.id).onclick();
 app.clickInPriority(old.text,"Mark done");app.undo();
 assert.equal(app.entryNode("entry-"+old.id).focused,true);
 assert.equal(app.cardTitles().length,31);
 assert.deepEqual(app.stored(),rows);
});

test('a weekly successor still links back to its idea and prevents creating a duplicate action',()=>{
 const seed=seedIdea148(),app=load([seed]),text='Measure the balcony rail';
 const task=makeIdeaAction148(app,text,'2026-12-10');
 app.entryNode('weekly-toggle-'+task.id).onclick();
 app.click('Mark done');
 const saved=app.stored(),next=saved.find(e=>!e.done&&e.bucket==='short');
 assert.equal(next.due,'2026-12-17');
 assert.equal(next.seriesId,task.id);
 assert.equal(next.sourceIdeaId,seed.id);
 assert.equal(next.plannedFor,undefined);
 assert.deepEqual(saved.find(e=>e.id===seed.id),seed);
 const restored=load(saved);restored.tab('Short-term · 1');
 restored.entryNode('idea-action-source-'+next.id).onclick();
 assert.equal(restored.heading(),'Ideas');
 const links=restored.entryNode('idea-action-links-'+seed.id);
 assert.match(links.childNodes[0].textContent,/· 2/);
 assert.match(restored.entryNode('idea-action-open-'+next.id).textContent,/^Open/);
 const form=showIdeaAction148(restored);
 restored.entryNode('idea-action-text-'+seed.id).value=text.toUpperCase();
 form.onsubmit({preventDefault(){}});
 assert.match(restored.entryNode('idea-action-status-'+seed.id).textContent,/already open/);
 assert.deepEqual(restored.writes,[]);
});

test('weekly completion, backup and Undo preserve an idea reference even when the idea is not on this device',async()=>{
 const task=row('weekly-source',{text:'Review the supply shelf',bucket:'short',due:today,weeklyRepeat:true,sourceIdeaId:'missing-idea'});
 const app=load([task]);app.tab('Short-term · 1');app.click('Mark done');
 const next=app.stored().find(e=>!e.done);
 assert.equal(next.sourceIdeaId,task.sourceIdeaId);
 app.exportEntries();
 const imported=load([]);await imported.importRows(JSON.parse(await app.downloads.at(-1).text()));
 assert.equal(imported.stored().find(e=>!e.done).sourceIdeaId,task.sourceIdeaId);
 imported.tab('Short-term · 1');
 assert.ok(imported.nodes('p').includes('Source idea isn’t in this copy.'));
 app.undo();assert.deepEqual(app.stored(),[task]);
});

test('Inbox card and its review keep their native move picker with the shared sizing class',()=>{
 const a=row('reflow-move',{text:'Synthetic review note',bucket:'inbox'});
 const app=load([a]);
 app.tab('Inbox · 1');
 const card=app.entryNode('entry-'+a.id);
 const picker=card.childNodes.flatMap(n=>n.childNodes).find(n=>n.tag==='select');
 assert.ok(picker);assert.match(picker.className,/\bmove-picker\b/);
 app.tab('Today');
 const review=app.entryNode('review-move-'+a.id);
 assert.ok(review);assert.equal(review.tag,'select');assert.match(review.className,/\bmove-picker\b/);
 app.reviewMove(a.id,'long');
 assert.equal(app.stored()[0].bucket,'long');
});

test('drafts for two goals survive the same detour and saving one does not discard the other',()=>{
 const a=row('goal-a',{bucket:'long',nextStep:'A saved'}),b=row('goal-b',{bucket:'long',nextStep:'B saved'});
 const app=load([a,b]);app.tab('Long-term · 2');
 for(const [goal,text] of [[a,'A draft'],[b,'B draft']]){
  const field=app.goalStepField(goal.id);field.value=text;field.oninput();
 }
 app.tab('Today');app.tab('Long-term · 2');
 assert.equal(app.goalStepField(a.id).value,'A draft');
 assert.equal(app.goalStepField(b.id).value,'B draft');
 assert.deepEqual(app.writes,[]);
 const buttons=app.entryNode('entry-'+a.id).childNodes.flatMap(n=>n.childNodes).filter(n=>n.textContent==='Save next step');
 assert.equal(buttons.length,1);buttons[0].onclick();
 assert.equal(app.goalStepField(b.id).value,'B draft');
 assert.deepEqual(app.stored(),[{...a,nextStep:'A draft'},b]);
});

test('a cross-tab goal edit keeps the old draft as a copy instead of overwriting the new next step',()=>{
 const a=row('goal-conflict',{bucket:'long',nextStep:'Original action'});
 const storage=new Map([['quick-capture-v1',JSON.stringify([a])]]);
 const app=load([a],{sharedStore:storage});app.tab('Long-term · 1');
 const draft=app.goalStepField(a.id);draft.value='Unfinished wording';draft.oninput();
 const newer={...a,nextStep:'A newer saved action'};
 storage.set('quick-capture-v1',JSON.stringify([newer]));
 app.click('Save next step');assert.ok(app.refreshVisible());
 app.refresh();
 assert.equal(app.goalStepField(a.id).value,newer.nextStep);
 const copy=app.entryNode('next-recovery-'+a.id);
 assert.ok(copy);assert.equal(copy.value,'Unfinished wording');assert.equal(copy.readOnly,true);
 assert.deepEqual(app.stored(),[newer]);assert.deepEqual(app.writes,[]);
 app.click('Discard next-step draft');
 assert.equal(app.entryNode('next-recovery-'+a.id),undefined);
 assert.equal(app.goalStepField(a.id).value,newer.nextStep);
 assert.deepEqual(app.writes,[]);
});

test('reusing a goal ID never attaches an older next-step draft to the replacement',()=>{
 const a=row('goal-replaced',{bucket:'long',nextStep:'Original action',created:111});
 const storage=new Map([['quick-capture-v1',JSON.stringify([a])]]);
 const app=load([a],{sharedStore:storage});app.tab('Long-term · 1');
 const draft=app.goalStepField(a.id);draft.value='Old draft';draft.oninput();
 const newer={...a,created:222,text:'A replacement goal'};
 storage.set('quick-capture-v1',JSON.stringify([newer]));
 app.refresh();
 assert.equal(app.goalStepField(a.id).value,newer.nextStep);
 assert.equal(app.entryNode('next-recovery-'+a.id),undefined);
 assert.deepEqual(app.writes,[]);
});

test('unfinished goal task lists survive switching views without replaying a next-step choice',()=>{
 const goal=row('g',{bucket:'long',nextStep:'Original'}),other=row('other',{bucket:'long'});
 const app=load([goal,other]);app.tab('Long-term · 2');
 const wording='  Measure opening\n\nBuy brackets ';
 const {pick}=reviewGoalTaskList(app,'g',wording);pick.value='2';
 goalTaskListDraft(app,'other','A separate goal task');
 app.tab('Today');app.tab('Long-term · 2');
 assert.equal(app.entryNode('related-task-add-g').textContent,'Resume related task draft');
 app.entryNode('related-task-add-g').onclick();
 assert.equal(app.entryNode('related-task-text-g').value,wording);
 assert.equal(app.entryNode('related-task-batch-g').hidden,true);
 app.entryNode('related-task-review-g').onclick();
 assert.equal(app.entryNode('related-task-batch-next-g').value,'');
 assert.deepEqual(app.writes,[]);
 app.entryNode('related-task-batch-save-g').onclick();
 assert.equal(app.entryNode('related-task-add-g').textContent,'Add related task');
 assert.equal(app.entryNode('related-task-add-other').textContent,'Resume related task draft');
 assert.deepEqual(app.stored().find(e=>e.id==='g'),goal);
 app.tab('Today');assert.ok(app.nodes('h3').includes('My priorities · 0/3'));
});

test('reopening a goal task draft after loading latest reviews new duplicates',()=>{
 const goal=row('g',{bucket:'long'}),store=new Map([['quick-capture-v1',JSON.stringify([goal])]]);
 const app=load([goal],{sharedStore:store});app.tab('Long-term · 1');
 const draft=reviewGoalTaskList(app,'g','Measure opening\nBuy brackets');
 const latest=[goal,row('new',{bucket:'short',goalId:'g',text:'Buy brackets'})];
 store.set('quick-capture-v1',JSON.stringify(latest));draft.save.onclick();app.refresh();
 const toggle=app.entryNode('related-task-add-g');toggle.onclick();
 assert.equal(app.entryNode('related-task-text-g').value,'Measure opening\nBuy brackets');
 app.entryNode('related-task-review-g').onclick();
 assert.match(app.entryNode('related-task-batch-summary-g').textContent,/1 new task.*1 duplicate/);
 assert.deepEqual(app.stored(),latest);assert.deepEqual(app.writes,[]);
});

test('cancel discards the task draft without affecting another goal or saving anything',()=>{
 const g=row('g',{bucket:'long'}),other=row('other',{bucket:'long'});
 const app=load([g,other]);app.tab('Long-term · 2');
 goalTaskListDraft(app,'other','Keep me');
 const draft=goalTaskListDraft(app,'g','Discard me');
 draft.form.onkeydown({key:'Escape',isComposing:true,preventDefault(){assert.fail('IME should be preserved')}});
 assert.equal(draft.field.value,'Discard me');
 draft.form.onkeydown({key:'Escape',preventDefault(){}});
 app.tab('Today');app.tab('Long-term · 2');
 assert.equal(app.entryNode('related-task-add-g').textContent,'Add related task');
 assert.equal(app.entryNode('related-task-add-other').textContent,'Resume related task draft');
 assert.deepEqual(app.writes,[]);
});

test('a replacement goal with a reused ID does not inherit the prior task draft',()=>{
 const goal=row('g',{bucket:'long',created:12}),store=new Map([['quick-capture-v1',JSON.stringify([goal])]]);
 const app=load([goal],{sharedStore:store});app.tab('Long-term · 1');
 const draft=goalTaskListDraft(app,'g','Only for the first goal');
 const replacement={...goal,created:42,text:'Replacement goal'};
 store.set('quick-capture-v1',JSON.stringify([replacement]));
 draft.form.onsubmit({preventDefault(){}});app.refresh();
 const toggle=app.entryNode('related-task-add-g');
 assert.equal(toggle.textContent,'Add related task');toggle.onclick();
 assert.equal(app.entryNode('related-task-text-g').value,'');
 assert.deepEqual(app.writes,[]);
});

test('failed single-task save retains the exact draft on returning to the goal',()=>{
 const goal=row('g',{bucket:'long'}),app=load([goal],{failPrimary:true});app.tab('Long-term · 1');
 const wording='  An interrupted task  ';
 const {form}=goalTaskListDraft(app,'g',wording);
 form.onsubmit({preventDefault(){}});
 app.tab('Today');app.tab('Long-term · 1');
 const toggle=app.entryNode('related-task-add-g');assert.equal(toggle.textContent,'Resume related task draft');
 toggle.onclick();assert.equal(app.entryNode('related-task-text-g').value,wording);
 assert.deepEqual(app.stored(),[goal]);assert.deepEqual(app.writes,[]);
});

function stageTodayDeadline(app,id,date){
 app.openDeadline(id);app.deadlineDate(id,date);
 app.entryNode('deadline-day-'+id).oninput();
}

test('two staged deadlines survive a detour and saving one preserves the other and both plans',()=>{
 const a=row('a',{due:today,bucket:'short',plannedFor:today}),b=row('b',{due:today,bucket:'short',plannedFor:'2026-12-10'});
 const app=load([a,b]);stageTodayDeadline(app,'a','2026-12-11');stageTodayDeadline(app,'b','2026-12-12');
 app.tab('Search');app.tab('Today');assert.deepEqual(app.writes,[]);
 app.openDeadline('a');assert.equal(app.deadlineValue('a'),'2026-12-11');
 app.saveDeadline('a');assert.deepEqual(app.stored(),[{...a,due:'2026-12-11'},b]);
 app.openDeadline('b');assert.equal(app.deadlineValue('b'),'2026-12-12');
 app.saveDeadline('b');assert.deepEqual(app.stored(),[{...a,due:'2026-12-11'},{...b,due:'2026-12-12'}]);
});

test('a staged deadline is not carried to a replacement entry with the same id and date',()=>{
 const original=row('a',{bucket:'short',created:12,due:today});
 const store=new Map([['quick-capture-v1',JSON.stringify([original])]]),app=load([original],{sharedStore:store});
 stageTodayDeadline(app,'a','2026-12-11');
 const replacement={...original,created:42,text:'Replacement'};
 store.set('quick-capture-v1',JSON.stringify([replacement]));app.refresh();
 app.openDeadline('a');assert.equal(app.deadlineValue('a'),today);
 assert.deepEqual(app.stored(),[replacement]);assert.deepEqual(app.writes,[]);
});

test('closing one temporary deadline editor cannot erase another task’s staged date',()=>{
 const a=row('a',{due:today,bucket:'short'}),b=row('b',{due:today,bucket:'short'}),app=load([a,b]);
 stageTodayDeadline(app,'a','2026-12-11');stageTodayDeadline(app,'b','2026-12-12');
 app.entryNode('deadline-change-b').onclick();
 app.tab('Search');app.tab('Today');
 app.openDeadline('a');assert.equal(app.deadlineValue('a'),'2026-12-11');
 app.openDeadline('b');assert.equal(app.deadlineValue('b'),today);
 assert.deepEqual(app.writes,[]);
});

test('skipping overdue review drops its private date choice but leaves the ordinary editor draft',()=>{
 const rows=pastDueReviewRows(),app=load(rows);
 stageTodayDeadline(app,'oldest-task','2026-12-10');startOverdueReview(app);
 app.entryNode('overdue-review-deadline-change-oldest-task').onclick();
 const field=app.entryNode('overdue-review-deadline-day-oldest-task');
 assert.equal(field.value,'2026-12-05');
 field.value='2026-12-11';field.oninput();
 app.entryNode('overdue-review-skip').onclick();
 app.entryNode('overdue-review-toggle').onclick();
 app.openDeadline('oldest-task');assert.equal(app.deadlineValue('oldest-task'),'2026-12-10');
 assert.deepEqual(app.writes,[]);
});

test('a staged date follows the same task to Short-term but not over a newer saved deadline',()=>{
 const a=row('a',{due:today,bucket:'short'}),store=new Map([['quick-capture-v1',JSON.stringify([a])]]);
 const app=load([a],{sharedStore:store});stageTodayDeadline(app,'a','2026-12-11');
 app.tab('Short-term · 1');app.openShortDeadline('a');
 assert.equal(app.entryNode('short-deadline-day-a').value,'2026-12-11');
 const latest={...a,due:'2026-12-13'};
 store.set('quick-capture-v1',JSON.stringify([latest]));app.refresh();
 app.openShortDeadline('a');assert.equal(app.entryNode('short-deadline-day-a').value,latest.due);
 assert.deepEqual(app.stored(),[latest]);assert.deepEqual(app.writes,[]);
});

test("portable Today keeps appointments and goal objectives above the overdue backlog",()=>{
 const data=[
  row("Do overdue priority",{plannedFor:today,due:yesterday}),
  row("Today appointment",{bucket:"short",kind:"date",due:today}),
  row("Tomorrow due",{due:"2026-12-10"}),
  row("Visible goal",{bucket:"long",nextStep:"Take dimensions",milestone:"Order material"}),
  row("Reached milestone goal",{bucket:"long",milestone:"Already installed",milestoneReached:true}),
  row("Undated capture")
 ];
 const app=load(data),{value}=openPortableToday(app);
 const order=["My priorities","Today appointment","Tomorrow due","Long-term goals","Current milestone: Order material","Overdue tasks"];
 assert.deepEqual(order.map(s=>value.indexOf(s)).filter(n=>n>=0).sort((a,b)=>a-b),order.map(s=>value.indexOf(s)));
 assert.doesNotMatch(value,/Already installed|Undated capture/);
 assert.deepEqual(app.writes,[]);
});
test("portable Today can omit the backlog without removing a manually picked overdue priority",async()=>{
 const copied=[];
 const app=load([row("Do overdue priority",{plannedFor:today,due:yesterday}),row("Older optional task",{due:"2026-11-01"}),row("Due tomorrow",{due:"2026-12-10"})],
  {clipboard:{async writeText(s){copied.push(s)}}});
 const field=openPortableToday(app), include=app.entryNode("today-plan-include-overdue");
 assert.ok(include);assert.equal(include.checked,true);
 assert.match(field.value,/Older optional task/);
 include.checked=false;include.onchange();
 assert.match(field.value,/1\. Do overdue priority/);
 assert.match(field.value,/Due tomorrow/);
 assert.doesNotMatch(field.value,/Older optional task|Overdue tasks\n/);
 await app.entryNode("today-plan-copy-button").onclick();
 assert.deepEqual(copied,[field.value]);assert.deepEqual(app.writes,[]);
});
test("portable Today does not copy an outdated plan when saved entries changed elsewhere",async()=>{
 const copied=[], old=row("Previous priority",{plannedFor:today});
 const sharedStore=new Map([["quick-capture-v1",JSON.stringify([old])]]);
 const app=load([],{sharedStore,clipboard:{async writeText(s){copied.push(s)}}});
 openPortableToday(app);
 sharedStore.set("quick-capture-v1",JSON.stringify([{...old,text:"New priority wording"}]));
 await app.entryNode("today-plan-copy-button").onclick();
 assert.deepEqual(copied,[]);
 assert.match(app.entryNode("today-plan-copy-status").textContent,/load latest/i);
 assert.equal(app.refreshVisible(),true);assert.deepEqual(app.writes,[]);
});
test("portable Today offers no backlog switch on a clear day and refuses an unreadable saved plan",async()=>{
 const copied=[];let blocked=false;
 const app=load([row("Read the plan",{plannedFor:today})],{failRead:k=>blocked&&k==="quick-capture-v1",
  clipboard:{async writeText(s){copied.push(s)}}});
 const field=openPortableToday(app);
 assert.equal(app.entryNode("today-plan-include-overdue"),undefined);
 blocked=true;await app.entryNode("today-plan-copy-button").onclick();
 assert.match(app.entryNode("today-plan-copy-status").textContent,/couldn’t check your saved plan/i);
 assert.deepEqual(copied,[]);
 blocked=false;await app.entryNode("today-plan-copy-button").onclick();
 assert.deepEqual(copied,[field.value]);assert.deepEqual(app.writes,[]);
});

test("Plan tomorrow shows appointments and unpicked deadlines before the choices without using priority slots",()=>{
 const next="2026-12-10";
 const picked=row("Picked",{plannedFor:next,due:next}),due=row("Unpicked deadline",{bucket:"short",due:next});
 const annual=row("Yearly appointment",{bucket:"short",kind:"date",due:"2022-12-10",repeatYearly:true});
 const data=[picked,due,annual,row("Done deadline",{due:next,done:true}),
  row("Private idea",{bucket:"ideas",due:next}),row("Other day",{bucket:"short",due:today})];
 const app=load(data), section=app.entryNode("tomorrow-obligations");
 assert.ok(section);
 assert.deepEqual(section.childNodes.filter(n=>n.tag==="h5").map(n=>n.textContent),["Important dates · 1","Deadlines · 2"]);
 const rows=section.childNodes.filter(n=>n.tag==="ul").flatMap(n=>n.childNodes);
 assert.deepEqual(rows.map(n=>n.textContent),["Yearly appointment","Picked","Unpicked deadline"]);
 assert.ok(rows[1].childNodes.some(n=>n.textContent==="In tomorrow’s plan"));
 assert.ok(section.parentNode.childNodes.indexOf(section)<section.parentNode.childNodes.indexOf(app.entryNode("tomorrow-pick-form")));
 assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
});
test("A full tomorrow plan still shows obligations, while a clear day adds no section",()=>{
 const next="2026-12-10", data=[1,2,3].map(n=>row("Planned "+n,{plannedFor:next,todayRank:n}));
 const clear=load(data);assert.equal(clear.entryNode("tomorrow-obligations"),undefined);
 const full=load([...data,row("Pay bill",{due:next})]);
 assert.ok(full.entryNode("tomorrow-obligations"));
 assert.equal(full.entryNode("tomorrow-pick-form"),undefined);
 assert.deepEqual(full.writes,[]);
});
test("Tomorrow's obligation previews keep the first two in each group and roll forward at midnight",()=>{
 const next="2026-12-10",now=[2026,11,9,23,59];
 const data=[1,2,3,4].map(n=>row("Date "+n,{bucket:"short",kind:"date",due:next,created:n}));
 data.push(row("New tomorrow date",{bucket:"short",kind:"date",due:"2026-12-11"}));
 const app=load(data,{now});
 const overflow=app.entryNode("tomorrow-more-dates");
 assert.equal(overflow.childNodes.length,1);
 overflow.open=true;overflow.ontoggle();
 assert.equal(overflow.childNodes[1].childNodes.length,2);
 now[2]=10;now[3]=0;app.resume("focus");
 assert.equal(app.entryNode("tomorrow-more-dates"),undefined);
 assert.match(app.entryNode("tomorrow-obligations").childNodes.find(n=>n.tag==="ul").childNodes[0].textContent,/New tomorrow date/);
 assert.deepEqual(app.writes,[]);
});

test("portable Today remembers an excluded backlog when returning from Inbox the same day",async()=>{
 const copied=[],rows=[row("Picked overdue priority",{plannedFor:today,due:yesterday}),row("Optional old task",{due:"2026-11-01"})];
 const app=load(rows,{clipboard:{async writeText(s){copied.push(s)}}});
 openPortableToday(app);
 const pick=app.entryNode("today-plan-include-overdue");pick.checked=false;pick.onchange();
 app.tab("Inbox · 2");app.tab("Today");
 const restored=openPortableToday(app);
 assert.equal(app.entryNode("today-plan-include-overdue").checked,false);
 assert.match(restored.value,/Picked overdue priority/);
 assert.doesNotMatch(restored.value,/Optional old task/);
 await app.entryNode("today-plan-copy-button").onclick();
 assert.deepEqual(copied,[restored.value]);assert.deepEqual(app.writes,[]);
});

test("a rejected clipboard request does not select a different preview after the backlog choice changes",async()=>{
 let reject;const copied=[];
 const app=load([row("Ready",{plannedFor:today}),row("Optional backlog",{due:yesterday})],{
  clipboard:{writeText(s){copied.push(s);return new Promise((_,no)=>{reject=no})}}
 });
 const field=openPortableToday(app),button=app.entryNode("today-plan-copy-button");
 const pending=button.onclick();void button.onclick();assert.equal(copied.length,1);
 const option=app.entryNode("today-plan-include-overdue");option.checked=false;option.onchange();
 reject(Error("Denied"));await pending;
 assert.notEqual(field.selected,true);
 assert.match(app.entryNode("today-plan-copy-status").textContent,/preview changed/i);
 assert.equal(button.disabled,false);assert.deepEqual(app.writes,[]);
});

test("a rejected clipboard request does not select text after saved entries changed in another tab",async()=>{
 const entry=row("Previous priority",{plannedFor:today}),sharedStore=new Map([["quick-capture-v1",JSON.stringify([entry])]]);
 let reject;const app=load([],{sharedStore,clipboard:{writeText(){return new Promise((_,no)=>{reject=no})}}});
 const field=openPortableToday(app),pending=app.entryNode("today-plan-copy-button").onclick();
 sharedStore.set("quick-capture-v1",JSON.stringify([{...entry,text:"Later edit"}]));
 reject(Error("Denied"));await pending;
 assert.notEqual(field.selected,true);assert.equal(app.refreshVisible(),true);
 assert.match(app.entryNode("today-plan-copy-status").textContent,/load latest/i);
});

test('closed goal reference pickers do not build candidate options until their own panel opens',()=>{
 const ideas=Array.from({length:101},(_,i)=>row('Idea '+i,{bucket:'ideas',created:i,ideaTopic:'Samples'}));
 const goal=row('Workshop',{bucket:'long',referenceIdeaIds:[ideas[100].id]});
 const other=row('Garden',{bucket:'long'});
 const app=load([goal,other,...ideas]);app.tab("Long-term · 2");
 const field=id=>app.entryNode('goal-ideas-choice-'+id);
 const panel=app.entryNode('goal-ideas-Workshop');
 assert.equal(field(goal.id).childNodes.length,1);
 assert.equal(field(other.id).childNodes.length,1);
 panel.open=true;panel.ontoggle?.();
 assert.equal(field(goal.id).childNodes.length,101);
 assert.equal(field(other.id).childNodes.length,1);
 assert.equal(field(goal.id).childNodes[1].textContent,'Idea 99 · Samples');
 assert.equal(field(goal.id).childNodes.at(-1).value,ideas[0].id);
 field(goal.id).value=ideas[2].id;field(goal.id).onchange();
 panel.open=false;panel.ontoggle?.();
 app.entryNode('goal-ideas-form-'+goal.id).onsubmit({preventDefault(){}});
 assert.deepEqual(app.writes,[]);
 panel.open=true;panel.ontoggle?.();
 assert.equal(field(goal.id).value,ideas[2].id);
 assert.equal(field(goal.id).childNodes.length,101);
});

test('linking keeps the reference picker open and omits just the linked candidate on the new card',()=>{
 const goal=row('Workshop',{bucket:'long'}),first=row('Sketch',{bucket:'ideas'}),second=row('Plan',{bucket:'ideas'});
 const app=goalLogApp([goal,first,second]);
 addIdeaReference(app,goal.id,first.id);
 assert.ok(app.entryNode('goal-ideas-Workshop').open);
 assert.deepEqual(app.entryNode('goal-ideas-choice-Workshop').childNodes.map(option=>option.value),['',second.id]);
 addIdeaReference(app,goal.id,second.id);
 assert.deepEqual(app.stored()[0].referenceIdeaIds,[first.id,second.id]);
 assert.equal(app.entryNode('goal-ideas-choice-Workshop'),undefined);
});

test("Today shows the next arrivals before untimed and elapsed dates without changing priorities",()=>{
 const date=(id,at,created)=>row(id,{bucket:"short",kind:"date",due:today,created,...at&&{departure:{at,prep:0,travel:0,buffer:0}}});
 const rows=[date("Morning visit","08:00",1),date("Late visit","17:00",2),
  date("Untimed date",null,3),date("Next visit","12:00",4),row("Manual priority",{plannedFor:today})];
 const app=load(rows,{now:[2026,11,9,10,0]});
 const dateSection=app.todaySections().find(x=>x.childNodes[0]?.textContent==="Deadlines & dates");
 const group=dateSection.childNodes.find(x=>x.className==="deadline-group"&&x.childNodes[0]?.textContent==="Happening today");
 assert.deepEqual(group.childNodes.slice(1).map(card=>card.childNodes[0].textContent),
  ["Next visit","Late visit","Untimed date","Morning visit"]);
 assert.ok(app.nodes("h3").includes("My priorities · 1/3"));
 assert.match(openPortableToday(app).value,/Next visit[\s\S]*Late visit[\s\S]*Untimed date[\s\S]*Morning visit/);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});

test("copied Today plan preserves arrival and overnight local leave times for timed dates",async()=>{
 const rows=[row("Timed delivery",{bucket:"short",kind:"date",due:"2026-12-10",departure:{at:"00:20",prep:10,travel:45,buffer:0}}),
  row("Plain commitment",{bucket:"short",kind:"date",due:"2026-12-11"}),
  row("Broken time",{bucket:"short",kind:"date",due:"2026-12-12",departure:{at:"24:40",prep:0,travel:0,buffer:0}})];
 let copied;const app=load(rows,{now:[2026,11,9,10,0],clipboard:{async writeText(t){copied=t}}});
 const field=openPortableToday(app);
 assert.match(field.value,/Timed delivery\n   Arrive by: .*12:20.*\n   Leave by: .*Dec 9.*11:35/);
 assert.doesNotMatch(field.value,/Plain commitment\n +Arrive by|Broken time\n +Arrive by/);
 await app.entryNode("today-plan-copy-button").onclick();
 assert.equal(copied,field.value);assert.deepEqual(app.writes,[]);
});

test("a timed date with no travel prints only its arrival in the Today plan",()=>{
 const app=load([row("Open at noon",{bucket:"short",kind:"date",due:today,departure:{at:"12:00",prep:0,travel:0,buffer:0}})]);
 const field=openPortableToday(app);
 assert.match(field.value,/Open at noon\n   Arrive by: .*12:00/);
 assert.doesNotMatch(field.value,/Leave by:/);
 assert.deepEqual(app.writes,[]);
});

test("Search jumps into long mixed notes without re-normalizing each ASCII character",()=>{
 let asciiSingles=0;
 const first="AN ASCII LINE ABOUT PAPERWORK. ".repeat(23)+"🧾  Cafe\u0301\n\t ledger sample. ";
 const note=row("ledger",{bucket:"ideas",text:first+"More notes. ".repeat(25)});
 const app=load([note],{onNormalize:text=>{if(text.length===1&&text.charCodeAt(0)<128)asciiSingles++}});
 app.tab("Search");app.filterSearch("idea");asciiSingles=0;
 app.search("cafe ledger");
 assert.match(app.cardTitles()[0],/🧾 Cafe\u0301 ledger sample/u);
 assert.equal(asciiSingles,0);
 app.search("ledger sample");assert.match(app.cardTitles()[0],/Cafe\u0301 ledger sample/u);
 assert.equal(asciiSingles,0);assert.deepEqual(app.writes,[]);
});

test("Today reorders elapsed appointments on same-day resume without rebuilding the focused card or changing plans",()=>{
 const date=(name,at,created)=>row(name,{bucket:"short",kind:"date",due:today,created,...at&&{departure:{at,prep:0,travel:0,buffer:0}}});
 const rows=[date("Noon appointment","12:00",1),date("Later appointment","14:00",2),date("Untimed appointment",null,3),row("Manual priority",{plannedFor:today})];
 const now=[2026,11,9,11,50],app=load(rows,{now});
 const section=app.todaySections().find(x=>x.childNodes[0]?.textContent==="Deadlines & dates");
 const group=section.childNodes.find(x=>x.childNodes[0]?.textContent==="Happening today");
 const [noon,later,untimed]=group.childNodes.slice(1);
 const focusedPart=noon.childNodes[0];app.setActive(focusedPart);
 let disconnects=0;const remove=noon.remove.bind(noon);noon.remove=()=>{disconnects++;remove()};
 now.splice(3,2,12,5);app.resume("visibilitychange");
 assert.equal(group.childNodes[1],later);
 assert.equal(group.childNodes[2],untimed);
 assert.equal(group.childNodes[3],noon);
 assert.equal(noon.childNodes[0],focusedPart);
 assert.equal(disconnects,0);
 assert.match(openPortableToday(app).value,/Later appointment[\s\S]*Untimed appointment[\s\S]*Noon appointment/);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});
test("a copy preview opened after an arrival passes uses the current order even without a visibility event",()=>{
 const trip=at=>({at,prep:0,travel:0,buffer:0});
 const rows=[row("Noon sample",{bucket:"short",kind:"date",due:today,departure:trip("12:00")}),
  row("Afternoon sample",{bucket:"short",kind:"date",due:today,departure:trip("14:00")})];
 const now=[2026,11,9,11,50],app=load(rows,{now});
 now.splice(3,2,12,5);
 assert.match(openPortableToday(app).value,/Afternoon sample[\s\S]*Noon sample/);
 assert.deepEqual(app.writes,[]);
});

test("an open plan preview stays as shown until review or reopening refreshes the appointment order",async()=>{
 const trip=at=>({at,prep:0,travel:0,buffer:0});
 const rows=[row("Early fixture",{bucket:"short",kind:"date",due:today,departure:trip("12:00")}),
  row("Late fixture",{bucket:"short",kind:"date",due:today,departure:trip("14:00")})];
 const now=[2026,11,9,11,50];let copied;
 const app=load(rows,{now,clipboard:{async writeText(text){copied=text}}});
 const field=openPortableToday(app),original=field.value,panel=app.entryNode("today-plan-copy");
 now.splice(3,2,12,5);app.resume("focus");
 assert.equal(field.value,original);
 await app.entryNode("today-plan-copy-button").onclick();
 assert.equal(copied,undefined);
 assert.match(field.value,/Late fixture[\s\S]*Early fixture/);
 await app.entryNode("today-plan-copy-button").onclick();
 assert.equal(copied,field.value);
 panel.open=false;panel.ontoggle();panel.open=true;panel.ontoggle();
 assert.equal(app.entryNode("today-plan-text"),field);
 assert.match(field.value,/Late fixture[\s\S]*Early fixture/);
 assert.deepEqual(app.writes,[]);
});

test("Today keeps appointment order and cues in sync while it stays open without moving the focused control",()=>{
 const date=(name,at,created)=>row(name,{bucket:"short",kind:"date",due:today,created,...at&&{departure:{at,prep:15,travel:10,buffer:0}}});
 const rows=[date("Noon appointment","12:00",1),date("Later appointment","14:00",2),date("Untimed appointment",null,3),row("Manual priority",{plannedFor:today})];
 const now=[2026,11,9,11,50], app=load(rows,{now});
 const section=app.todaySections().find(x=>x.childNodes[0]?.textContent==="Deadlines & dates");
 const group=section.childNodes.find(x=>x.childNodes[0]?.textContent==="Happening today");
 const [noon,later,untimed]=group.childNodes.slice(1);
 const actions=noon.childNodes.at(-1), focused=actions.childNodes[0];
 assert.ok(focused);app.setActive(focused);
 let disconnects=0;
 const remove=noon.remove.bind(noon);noon.remove=()=>{disconnects++;remove()};
 assert.ok(noon.childNodes.some(x=>x.textContent?.startsWith("Arrive by")));
 now.splice(3,2,12,5);app.tick();
 assert.ok(noon.childNodes.some(x=>x.textContent?.startsWith("Scheduled arrival")));
 assert.equal(group.childNodes[1],later);assert.equal(group.childNodes[2],untimed);assert.equal(group.childNodes[3],noon);
 assert.equal(disconnects,0);
 assert.equal(actions.childNodes[0],focused);
 assert.ok(app.nodes("h3").includes("My priorities · 1/3"));
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});

test("visible clock updates do not reorder a previous day's Today section before resume",()=>{
 const rows=["12:00","14:00"].map((at,i)=>row("Visit "+i,{bucket:"short",kind:"date",due:today,departure:{at,prep:0,travel:0,buffer:0}}));
 const now=[2026,11,9,11,55],app=load(rows,{now});
 const section=app.todaySections().find(x=>x.childNodes[0]?.textContent==="Deadlines & dates");
 const group=section.childNodes.find(x=>x.childNodes[0]?.textContent==="Happening today"),original=group.childNodes.slice();
 now.splice(2,3,10,0,1);app.tick();
 assert.deepEqual(group.childNodes,original);assert.deepEqual(app.writes,[]);
});

test("Plan tomorrow orders appointments by arrival and shows when preparation starts tonight",()=>{
 const next="2026-12-10",date=(id,at,values={})=>row(id,{bucket:"short",kind:"date",due:next,...at&&{departure:{at,prep:0,travel:0,buffer:0,...values}}});
 const rows=[date("Untimed reservation"),date("Evening appointment","18:30"),date("Midnight appointment","00:20",{prep:10,travel:45}),
   date("Broken time","25:20"),row("Independent task",{plannedFor:next})];
 const app=load(rows,{now:[2026,11,9,18,0]});
 const section=app.entryNode("tomorrow-obligations");
 const first=section.childNodes.find(n=>n.tag==="ul").childNodes;
 assert.deepEqual(first.map(n=>n.textContent),["Midnight appointment","Evening appointment"]);
 const detail=first[0].childNodes.map(n=>n.textContent).join(" ");
 assert.match(detail,/Get ready: Today.*11:25.*Leave by: Today.*11:35.*Arrive by:.*12:20/);
 assert.doesNotMatch(first[1].childNodes.map(n=>n.textContent).join(" "),/Get ready:|Leave by:/);
 const more=app.entryNode("tomorrow-more-dates");more.open=true;more.ontoggle();
 assert.deepEqual(more.childNodes[1].childNodes.map(n=>n.textContent),["Untimed reservation","Broken time"]);
 assert.ok(more.childNodes[1].childNodes.every(n=>!n.childNodes.some(c=>/Arrive by/.test(c.textContent))));
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});

test("a yearly date shows the upcoming occurrence’s saved arrival without migrating the date",()=>{
 const rows=[row("Yearly arrival",{bucket:"short",kind:"date",due:"2020-12-10",repeatYearly:true,departure:{at:"08:00",prep:20,travel:15,buffer:0}})];
 const app=load(rows,{now:[2026,11,9,18,0]});
 const section=app.entryNode("tomorrow-obligations"),item=section.childNodes.find(n=>n.tag==="ul").childNodes[0];
 assert.match(item.childNodes.map(n=>n.textContent).join(" "),/Get ready:.*7:25.*Leave by:.*7:45.*Arrive by:.*8:00/);
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});

test('Due today initially mounts a bounded group and reveals later cards in place',()=>{
 const rows=Array.from({length:41},(_,i)=>row('Task '+String(i).padStart(2,'0'),{id:'due-'+i,bucket:'short',due:today,created:i+1}));
 const app=load(rows);
 const get=i=>app.entryNode('today-deadline-card-due-'+i);
 const count=()=>rows.filter((_,i)=>get(i)).length;
 assert.equal(count(),15);
 assert.equal(app.entryNode('today-due-count').textContent,'15 of 41 due today');
 const first=get(0);
 app.entryNode('today-due-more').onclick();
 assert.equal(count(),30);assert.equal(get(0),first);
 assert.equal(get(15).focused,true);
 app.entryNode('today-due-more').onclick();
 assert.equal(count(),41);assert.equal(get(30).focused,true);
 assert.deepEqual(app.writes,[]);
});

test('moving a deadline to Today reveals its exact row without rendering the intervening backlog',()=>{
 const rows=Array.from({length:31},(_,i)=>row('Task '+String(i).padStart(2,'0'),{id:'due-'+i,bucket:'short',due:today,created:i+1}));
 const moved=row('Z moved',{id:'move-last',bucket:'short',due:'2026-12-10',created:100});
 const app=load([...rows,moved]);
 app.openDeadline(moved.id);app.deadlineDate(moved.id,today);app.saveDeadline(moved.id);
 assert.equal(app.stored().find(e=>e.id===moved.id).due,today);
 assert.equal(app.focused('deadline-change-move-last'),true);
 assert.equal(app.entryNode('today-due-count').textContent,'16 of 32 due today');
 assert.equal(app.entryNode('today-deadline-card-due-19'),undefined);
 app.clickDeadlineDone('Z moved');app.undo();
 assert.equal(app.entryNode('today-deadline-card-move-last').focused,true);
 app.entryNode('today-due-more').onclick();app.entryNode('today-due-more').onclick();
 assert.equal(app.entryNode('today-due-count').textContent,'32 of 32 due today');
});

test('same-session reload restores exact related-task wording but not the preview or selected next step',()=>{
 const goal=row('g',{bucket:'long',nextStep:'Keep original'}),tabStore=new Map();
 const first=load([goal],{tabStore});first.tab('Long-term · 1');
 const wording='  Measure opening\n\nBuy brackets ';
 reviewGoalTaskList(first,'g',wording).pick.value='2';
 const reopened=load([goal],{tabStore});reopened.tab('Long-term · 1');
 assert.equal(reopened.entryNode('related-task-add-g').textContent,'Resume related task draft');
 reopened.entryNode('related-task-add-g').onclick();
 assert.equal(reopened.entryNode('related-task-text-g').value,wording);
 assert.equal(reopened.entryNode('related-task-batch-g').hidden,true);
 reopened.entryNode('related-task-review-g').onclick();
 assert.equal(reopened.entryNode('related-task-batch-next-g').value,'');
 assert.deepEqual(reopened.writes,[]);
 reopened.entryNode('related-task-batch-save-g').onclick();
 const saved=load(reopened.stored(),{tabStore});saved.tab('Long-term · 1');
 assert.equal(saved.entryNode('related-task-add-g').textContent,'Add related task');
 assert.deepEqual(saved.stored().find(e=>e.id==='g'),goal);
});

test('related task drafts stay with their original goal and browser session; Cancel clears only that draft',()=>{
 const goal=row('g',{bucket:'long',created:1}),other=row('other',{bucket:'long'}),tabStore=new Map();
 const first=load([goal,other],{tabStore});first.tab('Long-term · 2');
 goalTaskListDraft(first,'g','Original goal only');goalTaskListDraft(first,'other','Keep this draft');
 for(const app of [load([{...goal,created:2},other],{tabStore}),load([goal,other])]){
  app.tab('Long-term · 2');
  assert.equal(app.entryNode('related-task-add-g').textContent,'Add related task');
 }
 const resumed=load([goal,other],{tabStore});resumed.tab('Long-term · 2');
 resumed.entryNode('related-task-add-g').onclick();
 resumed.entryNode('related-task-form-g').onkeydown({key:'Escape',preventDefault(){}});
 const final=load([goal,other],{tabStore});final.tab('Long-term · 2');
 assert.equal(final.entryNode('related-task-add-g').textContent,'Add related task');
 assert.equal(final.entryNode('related-task-add-other').textContent,'Resume related task draft');
 assert.deepEqual(resumed.writes,[]);
});

test('failed save keeps related task wording recoverable; blocked session storage warns and keeps it in memory',()=>{
 const goal=row('g',{bucket:'long'}),tabStore=new Map();
 const failed=load([goal],{tabStore,failPrimary:true});failed.tab('Long-term · 1');
 goalTaskListDraft(failed,'g','Preserve on save failure').form.onsubmit({preventDefault(){}});
 const reopened=load([goal],{tabStore});reopened.tab('Long-term · 1');
 assert.equal(reopened.entryNode('related-task-text-g').value,'Preserve on save failure');
 const blocked=load([goal],{failTabDraft:true});blocked.tab('Long-term · 1');
 goalTaskListDraft(blocked,'g','Keep in memory');
 assert.match(blocked.entryNode('related-task-recovery-g').textContent,/could disappear if you reload/);
 blocked.tab('Today');blocked.tab('Long-term · 1');
 assert.equal(blocked.entryNode('related-task-text-g').value,'Keep in memory');
 assert.deepEqual(blocked.writes,[]);
});

test("a weekly or monthly completion opens the exact new occurrence without adding it to either plan",()=>{
 for(const recurrence of [{weeklyRepeat:true},{monthlyRepeatDay:9}]){
  const done=row("original",{bucket:"short",text:"Synthetic repeating checklist",due:today,plannedFor:today,...recurrence});
  const unrelated=row("same-words",{bucket:"short",text:done.text,due:today});
  const app=load([done,unrelated]);app.clickInPriority(done.text,"Mark done");
  const next=app.stored().find(e=>e.seriesId===done.id);
  const launcher=app.receiptControl("open-next-repeat");
  assert.equal(launcher.hidden,false);
  launcher.onclick();
  assert.equal(app.heading(),"Short-term");
  assert.equal(app.entryNode("entry-"+next.id).focused,true);
  assert.equal(app.stored().find(e=>e.id===next.id).plannedFor,undefined);
  assert.equal(app.stored().find(e=>e.id===next.id).extraPlanFor,undefined);
  assert.equal(app.writes.length,1);
  app.undo();
  assert.deepEqual(app.stored(),[done,unrelated]);
  assert.equal(launcher.hidden,true);
 }
});

test("a stale repeat receipt will not open an occurrence removed in another tab",()=>{
 const key="quick-capture-v1",done=row("original",{bucket:"short",due:today,plannedFor:today,weeklyRepeat:true});
 const store=new Map([[key,JSON.stringify([done])]]),app=load([],{sharedStore:store});
 app.clickInPriority(done.text,"Mark done");
 const launcher=app.receiptControl("open-next-repeat");
 const newer=app.stored().filter(e=>e.done);
 store.set(key,JSON.stringify(newer));
 launcher.onclick();
 assert.equal(app.heading(),"Today");
 assert.equal(app.refreshVisible(),true);
 assert.match(app.status(),/load latest/i);
 assert.deepEqual(app.stored(),newer);
 assert.equal(app.writes.length,1);
 app.refresh();assert.equal(launcher.hidden,true);
});

test('an important date draft survives reload with every field but never saves itself',()=>{
 const tabStore=new Map(), existing=row('Existing date',{bucket:'short',kind:'date',due:today});
 const app=load([existing],{tabStore});
 const a=id=>app.entryNode('important-date-'+id);
 a('title').value='  Synthetic changed appointment ';a('title').oninput();
 a('day').value='2028-02-29';a('day').onchange();
 a('repeat').checked=true;a('repeat').onchange();
 const reopened=load([existing],{tabStore}), b=id=>reopened.entryNode('important-date-'+id);
 assert.ok(reopened.nodes('summary').includes('Resume important date'));
 assert.equal(b('title').value,'  Synthetic changed appointment ');
 assert.equal(b('day').value,'2028-02-29');assert.equal(b('repeat').checked,true);
 assert.deepEqual(reopened.writes,[]);
 assert.deepEqual(reopened.stored(),[existing]);
 reopened.click('Discard date draft');
 assert.equal(load([existing],{tabStore}).entryNode('important-date-title').value,'');
 assert.deepEqual(reopened.writes,[]);
});

test('a saved important date does not reappear as a draft after interrupted cleanup',()=>{
 const key='quick-capture-v1-important-date-draft', tabStore=new Map(),sharedStore=new Map([['quick-capture-v1','[]']]);
 const app=load([],{tabStore,sharedStore});
 const a=id=>app.entryNode('important-date-'+id);
 a('title').value='Synthetic saved appointment';a('title').oninput();
 a('day').value='2027-01-13';a('day').onchange();
 const pending=tabStore.get(key);assert.ok(pending);
 a('form').onsubmit({preventDefault(){}});
 assert.equal(app.stored().length,1);assert.equal(tabStore.has(key),false);
 tabStore.set(key,pending);
 const reopened=load([],{tabStore,sharedStore});
 assert.equal(reopened.entryNode('important-date-title').value,'');
 assert.equal(reopened.stored()[0].text,'Synthetic saved appointment');
 assert.deepEqual(reopened.writes,[]);
});

test('an important date remains editable if the browser refuses session-draft storage',()=>{
 const app=load([],{failTabDraft:true});
 const f=id=>app.entryNode('important-date-'+id);
 f('title').value='Synthetic date with unavailable draft storage';f('title').oninput();
 f('day').value='2028-02-29';f('day').onchange();
 assert.ok(app.nodes('p').includes('This draft could disappear if you reload.'));
 assert.deepEqual(app.writes,[]);
 f('form').onsubmit({preventDefault(){}});
 assert.equal(app.stored()[0].text,'Synthetic date with unavailable draft storage');
 assert.equal(app.writes.length,1);
 assert.equal(f('title').value,'');
});

test('Today can verify the exact newly saved future date without losing the selected priorities',()=>{
 const task=row('priority',{plannedFor:today});
 const existing=row('same',{bucket:'short',kind:'date',due:'2028-02-29',text:'Synthetic appointment'});
 const app=load([task,existing]);
 app.saveDate(existing.text,existing.due,true);
 const item=app.stored().find(e=>e.id!==task.id&&e.id!==existing.id);
 assert.equal(app.heading(),'Today');
 const saved=app.entryNode('open-saved-important-date');
 assert.match(saved.textContent,/^Open saved date/);
 assert.match(saved.textContent,/Feb.*29/);
 assert.equal(saved.focused,true);
 saved.onclick();
 assert.equal(app.shortFilterValue(),'event');
 assert.equal(app.entryNode('entry-'+item.id).focused,true);
 app.click('Back to Today');
 assert.equal(app.entryNode(saved.id).focused,true);
 assert.equal(app.writes.length,1);
 assert.deepEqual(app.stored().find(e=>e.id===task.id),task);
});

test('the saved important date shortcut will not open a stale entry after another tab changes it',()=>{
 const key='quick-capture-v1',sharedStore=new Map([[key,'[]']]);
 const app=load([],{sharedStore});
 app.saveDate('Synthetic date','2028-02-29');
 const saved=app.entryNode('open-saved-important-date');
 sharedStore.set(key,'[]');
 saved.onclick();
 assert.equal(app.heading(),'Today');
 assert.equal(app.refreshVisible(),true);
 app.refresh();
 assert.equal(app.entryNode('open-saved-important-date'),undefined);
 assert.equal(app.writes.length,1);
});

test("portable Today opens when a task closing today is the only reason to plan",()=>{
 const due='2026-12-20';
 const task=row('Submit the synthetic form',{bucket:'short',due,windowEnd:{day:today,time:'15:00',cost:45,due}});
 const app=load([task]);const {value}=openPortableToday(app);
 assert.match(value,/Closing windows to act on today\n- Submit the synthetic form · due Sun, Dec 20\n   Start by: .*2:15.*\n   Closes: .*3:00/);
 assert.match(value,/No priorities picked yet/);
 assert.deepEqual(app.stored(),[task]);assert.deepEqual(app.writes,[]);
});

test("portable Today orders active cutoffs and separates passed start times from future starts",()=>{
 const task=(id,day,time,cost=20,extra={})=>row(id,{bucket:'short',due:'2026-12-16',windowEnd:{day,time,cost,due:'2026-12-16'},...extra});
 const rows=[task('Later slot',today,'16:00'),task('Start time passed',today,'12:10'),task('Already closed',today,'11:59'),
  task('Not yet near', '2026-12-10','15:00'),task('Changed deadline',today,'14:00',20,{due:'2026-12-17'}),task('Done already',today,'13:00',20,{done:true})];
 const app=load(rows);const {value}=openPortableToday(app);
 const block=value.split('Closing windows to act on today\n')[1]?.split('\n\n')[0]??'';
 assert.match(block,/Start time passed.*\n   Planned start time passed: .*11:50.*\n   Closes: .*12:10/);
 assert.match(block,/Later slot.*\n   Start by: .*3:40.*\n   Closes: .*4:00/);
 assert.ok(block.indexOf('Start time passed')<block.indexOf('Later slot'));
 assert.doesNotMatch(block,/Already closed|Not yet near|Changed deadline|Done already/);
});

test("portable Today includes an overnight start only when its cutoff has not passed",async()=>{
 const due='2026-12-20',now=[2026,11,9,22,30],copied=[];
 const rowA=row('Synthetic overnight closing',{bucket:'short',due,windowEnd:{day:'2026-12-10',time:'00:15',cost:90,due}});
 const app=load([rowA],{now,clipboard:{writeText:async value=>copied.push(value)}});
 const field=openPortableToday(app);
 assert.match(field.value,/Start by: .*10:45.*\n   Closes: Thu, Dec 10 · .*12:15/);
 await app.entryNode('today-plan-copy-button').onclick();
 assert.deepEqual(copied,[field.value]);assert.deepEqual(app.writes,[]);
});

test("portable Today asks for review before copying a preview with a newly closed window",async()=>{
 const due='2026-12-16',now=[2026,11,9,12,0],copied=[];
 const task=row('Review copy boundary',{bucket:'short',due,windowEnd:{day:today,time:'12:10',cost:20,due}});
 const app=load([task],{now,clipboard:{writeText:async value=>copied.push(value)}});
 const field=openPortableToday(app);assert.match(field.value,/Closing windows to act on today/);
 now[4]=11;await app.entryNode('today-plan-copy-button').onclick();
 assert.deepEqual(copied,[]);assert.doesNotMatch(field.value,/Closing windows to act on today/);
 assert.match(app.entryNode('today-plan-copy-status').textContent,/closing times changed.*review/i);
 await app.entryNode('today-plan-copy-button').onclick();assert.deepEqual(copied,[field.value]);assert.deepEqual(app.writes,[]);
});

test("portable Today refreshes the elapsed pickup before copying the rearranged plan",async()=>{
 const now=[2026,11,9,9,50],copied=[];
 const data=[row("Pickup",{bucket:"short",kind:"date",due:today,departure:{at:"10:00",travel:5,prep:0,buffer:0}}),
  row("Noon appointment",{bucket:"short",kind:"date",due:today,departure:{at:"12:00",travel:0,prep:0,buffer:0}}),
  row("Manual pick",{bucket:"short",plannedFor:today,extraPlanFor:"2026-12-10"})];
 const app=load(data,{now,clipboard:{async writeText(value){copied.push(value)}}});
 const field=openPortableToday(app),copy=app.entryNode("today-plan-copy-button");
 assert.match(field.value,/Pickup[\s\S]*Leave by: 9:55[\s\S]*Noon appointment/);
 now.splice(0,5,2026,11,9,10,5);
 await copy.onclick();
 assert.deepEqual(copied,[]);
 assert.match(field.value,/Noon appointment[\s\S]*Pickup\n   Scheduled arrival:/);
 assert.doesNotMatch(field.value,/Leave by: 9:55/);
 assert.match(app.entryNode("today-plan-copy-status").textContent,/Appointment times changed/i);
 await copy.onclick();
 assert.deepEqual(copied,[field.value]);assert.deepEqual(app.stored(),data);assert.deepEqual(app.writes,[]);
});

test("portable Today requires review when tomorrow’s overnight preparation and departure pass",async()=>{
 const now=[2026,11,9,22,50],copied=[];
 const visit=row("Overnight sample",{bucket:"short",kind:"date",due:"2026-12-10",departure:{at:"00:30",travel:45,prep:30,buffer:15}});
 const app=load([visit],{now,clipboard:{async writeText(value){copied.push(value)}}});
 const field=openPortableToday(app),copy=app.entryNode("today-plan-copy-button");
 assert.match(field.value,/Get ready:/);assert.match(field.value,/Leave by:/);
 now[4]=55;await copy.onclick();assert.equal(copied.length,1);
 now[3]=23;now[4]=5;await copy.onclick();assert.equal(copied.length,1);assert.match(field.value,/Planned preparation time passed/);
 now[4]=35;await copy.onclick();assert.equal(copied.length,1);assert.match(field.value,/Planned leave time passed/);assert.doesNotMatch(field.value,/Planned preparation/);
 await copy.onclick();assert.deepEqual(copied,[copied[0],field.value]);assert.deepEqual(app.stored(),[visit]);assert.deepEqual(app.writes,[]);
});

test("portable Today never selects a stale fallback if the clipboard fails after an appointment transition",async()=>{
 const now=[2026,11,9,9,50];
 const app=load([row("Pickup",{bucket:"short",kind:"date",due:today,departure:{at:"10:00",travel:5,prep:0,buffer:0}})],
  {now,clipboard:{async writeText(){now.splice(0,5,2026,11,9,10,5);throw Error("No clipboard");}}});
 const field=openPortableToday(app);await app.entryNode("today-plan-copy-button").onclick();
 assert.match(field.value,/Scheduled arrival/);assert.notEqual(field.selected,true);
 await app.entryNode("today-plan-copy-button").onclick();assert.equal(field.selected,true);
 assert.deepEqual(app.writes,[]);
});

test("Completed today builds no rows while folded and reveals a bounded next batch with exact focus",()=>{
 const rows=Array.from({length:75},(_,i)=>row("Synthetic completed "+i,{bucket:"short",done:true,completedOn:today}));
 const app=load(rows),panel=app.entryNode("completed-today");
 const shown=()=>panel.childNodes.filter(n=>n.tag==="ul").flatMap(n=>n.childNodes);
 assert.equal(panel.childNodes[0].textContent,"Completed today · 75");
 assert.equal(shown().length,0);
 panel.open=true;panel.ontoggle();
 assert.equal(shown().length,20);assert.equal(shown()[19].textContent,"Synthetic completed 19");
 const more=app.entryNode("today-completed-more-other");
 assert.match(more.textContent,/Show 20 more/);
 more.onclick();
 assert.equal(shown().length,40);assert.equal(shown()[20].focused,true);
 panel.open=false;panel.ontoggle();panel.open=true;panel.ontoggle();
 assert.equal(shown().length,40);
 more.onclick();more.onclick();
 assert.equal(shown().length,75);assert.equal(shown().at(-1).textContent,"Synthetic completed 74");
 assert.equal(app.entryNode("today-completed-more-other"),undefined);
 assert.deepEqual(app.writes,[]);
});

test("Completed today keeps finished priorities separate and the Done shortcut available",()=>{
 const picked=row("Synthetic priority",{bucket:"short",done:true,completedOn:today,extraPlanFor:today});
 const rows=[...Array.from({length:30},(_,i)=>row("Synthetic errand "+i,{bucket:"short",done:true,completedOn:today})),picked];
 const app=load(rows),panel=app.entryNode("completed-today");panel.open=true;panel.ontoggle?.();
 const [first,second]=panel.childNodes.filter(n=>n.tag==="ul");
 assert.equal(first.childNodes[0].textContent,picked.text);assert.equal(second.childNodes.length,20);
 app.click("Open Done");assert.equal(app.heading(),"Done");
 assert.deepEqual(app.stored(),rows);assert.deepEqual(app.writes,[]);
});

test("overdue review completion and local Undo keep focus and the original priority choices",()=>{
 const rows=pastDueReviewRows(),app=load(rows);startOverdueReview(app);
 app.entryNode("overdue-review-done").onclick();
 assert.equal(app.entryNode("overdue-review-title").focused,true);
 assert.equal(app.undoControl().focused,undefined);
 const undo=app.entryNode("overdue-review-undo");assert.ok(undo);
 assert.match(undo.textContent,/Undo.*oldest-task/);
 undo.onclick();
 assert.equal(app.entryNode("overdue-review-title").focused,true);
 assert.equal(app.entryNode("overdue-review-note").textContent,"oldest-task");
 assert.equal(app.entryNode("overdue-review-undo"),undefined);
 assert.deepEqual(app.stored(),rows);
});

test("overdue review cannot replay a detached completion or Undo after the review closes",()=>{
 const rows=pastDueReviewRows(),app=load(rows);startOverdueReview(app);
 const first=app.entryNode("overdue-review-done");
 first.onclick();const localUndo=app.entryNode("overdue-review-undo");assert.ok(localUndo);
 first.onclick();assert.equal(app.writes.length,1);
 app.entryNode("overdue-review-toggle").onclick();localUndo.onclick();
 assert.equal(app.writes.length,1);assert.equal(app.stored()[0].done,true);
 assert.equal(app.undoVisible(),true);
});

test("failed overdue completion keeps its focused review control and offers no local Undo",()=>{
 const app=load(pastDueReviewRows(),{failPrimary:true});startOverdueReview(app);
 const done=app.entryNode("overdue-review-done");done.onclick();
 assert.equal(done.focused,true);assert.equal(app.entryNode("overdue-review-undo"),undefined);
 assert.equal(app.writes.length,0);
});

test("local overdue Undo uses the same repeating-task rollback",()=>{
 const repeated=row("Synthetic repeating review",{bucket:"short",due:"2026-12-01",weeklyRepeat:true});
 const other=row("Other overdue",{bucket:"short",due:"2026-12-05"});
 const app=load([repeated,other]);startOverdueReview(app);
 app.entryNode("overdue-review-done").onclick();
 assert.equal(app.stored().length,3);
 app.entryNode("overdue-review-undo").onclick();
 assert.deepEqual(app.stored(),[repeated,other]);
 assert.equal(app.entryNode("overdue-review-title").focused,true);
});

test("overdue review retains exact Undo after rescheduling a different task",()=>{
 const rows=pastDueReviewRows(),app=load(rows);startOverdueReview(app);
 app.entryNode("overdue-review-done").onclick();
 const second=app.stored().find(e=>!e.done);
 app.entryNode("overdue-review-deadline-change-"+second.id).onclick();
 const date=app.entryNode("overdue-review-deadline-day-"+second.id);
 date.value=today;
 app.entryNode("overdue-review-deadline-edit-"+second.id).onsubmit({preventDefault(){}});
 assert.equal(app.stored().find(e=>e.id===second.id).due,today);
 const undo=app.entryNode("overdue-review-undo");assert.ok(undo,"Undo must remain in the review");
 undo.onclick();
 assert.equal(app.entryNode("overdue-review-title").focused,true);
 assert.deepEqual(app.stored(),rows.map(e=>e.id===second.id?{...e,due:today}:e));
});

test("clearing a different overdue task's date preserves exact repeating completion Undo",()=>{
 const repeated=row("Synthetic repeating review",{bucket:"short",due:"2026-12-01",weeklyRepeat:true});
 const other=row("Other overdue",{bucket:"short",due:"2026-12-05",monthlyRepeatDay:5});
 const app=load([repeated,other]);startOverdueReview(app);
 app.entryNode("overdue-review-done").onclick();
 app.entryNode("overdue-review-deadline-change-"+other.id).onclick();
 const editor=app.entryNode("overdue-review-deadline-edit-"+other.id);
 const clear=editor.childNodes.flatMap(node=>node.childNodes).find(node=>node.textContent==="Clear deadline");
 assert.ok(clear);clear.onclick();
 assert.equal(app.stored().length,3);
 const undo=app.entryNode("overdue-review-undo");assert.ok(undo,"Undo must retain the recurring snapshot");
 undo.onclick();
 const {monthlyRepeatDay,...remaining}=other;
 assert.deepEqual(app.stored(),[repeated,{...remaining,due:""}]);
});
