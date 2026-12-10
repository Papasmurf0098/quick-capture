const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const script=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const today='2026-12-09', yesterday='2026-12-08';
class Node {
 constructor(tag){this.tag=tag;this.childNodes=[]}
 append(...children){this.childNodes.push(...children)}
 replaceChildren(){this.childNodes=[]}
 setAttribute(){}
 focus(){}
 click(){}
 remove(){}
}
function load(rows,{raw=JSON.stringify(rows),failRecovery=false,previousRecovery=null}={}){
 const ids=new Map();
 const get=id=>{if(!ids.has(id))ids.set(id,new Node('root'));return ids.get(id)};
 const find=(parent,fn)=>parent.childNodes.flatMap(child=>[...(fn(child)?[child]:[]),...find(child,fn)]);
 const primary="quick-capture-v1", recovery=primary+"-recovery";
 const store=new Map([[primary,raw]]), writes=[], downloads=[];if(previousRecovery!==null)store.set(recovery,previousRecovery);
 const date=class extends Date {constructor(...xs){super(...(xs.length?xs:[2026,11,9,12]))}};
 vm.runInNewContext(script,{Date:date,Blob,setTimeout(){},URL:{createObjectURL(blob){downloads.push(blob);return "blob:test"}},document:{body:new Node("body"),getElementById:get,createElement:tag=>new Node(tag),addEventListener(){}},localStorage:{getItem(k){return store.get(k)??null},setItem(k,v){if(k===recovery&&failRecovery)throw Error('Storage full');writes.push(k);store.set(k,v)}}});
 function button(id, name){const matches=find(get(id),n=>n.tag==='button'&&n.textContent===name);assert.equal(matches.length,1,name);matches[0].onclick()}
 return {undoVisible:()=>get('undo-completion').hidden===false,undo:()=>get('undo-completion').onclick(),tab:name=>button('views',name),downloads,exportRecovery:()=>get("export-recovery").onclick(),raw:()=>store.get(primary),recovery:()=>store.get(recovery),writes,warning:()=>get('storage-warning').textContent,importRows:rows=>get('file').onchange({target:{files:[{text:async()=>JSON.stringify(rows)}]}}),click:name=>button('entries',name),restore(){button('views','Done · 1');button('entries','Restore');button('views','Today')},stored:()=>JSON.parse(store.get(primary)),nodes:(tag)=>find(get('entries'),n=>n.tag===tag).map(n=>n.textContent),status:()=>get('status').textContent};
}
const row=(id,rest)=>({id,text:id,bucket:'inbox',done:false,created:0,due:'',...rest});
const active=(n)=>Array.from({length:n},(_,i)=>row('priority'+i,{plannedFor:today}));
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
 assert.ok(app.nodes('p').includes('Goal: '+goal.text));
 const reopened=load(data);
 assert.ok(reopened.nodes('p').includes('Next step is on Today.'));
 reopened.click('Remove from Today');
 reopened.click('Add next step to Today');
 assert.deepEqual(reopened.stored(),data);
 reopened.click('Mark done');
 assert.equal(reopened.stored().find(x=>x.id===goal.id).done,false);
 assert.ok(reopened.nodes('p').includes('Next step done. Choose a new one when you’re ready.'));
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
 assert.ok(app.nodes('button').includes('Edit next step'));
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
