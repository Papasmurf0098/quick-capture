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

test('large batch filing mounts thirty rows first and appends more without rebuilding pending choices',()=>{
 const rows=Array.from({length:1200},(_,i)=>row("bulk"+i,{text:"Synthetic batch capture "+(i+1)}));
 const app=load(rows);openMixedInbox(app,rows.length);
 assert.equal(app.nodes("select").length,30);
 const first=routeInbox(app,"bulk0","ideas");
 const more=app.entryNode("inbox-batch-more");
 assert.equal(more.textContent,"Show 30 more");
 more.onclick();
 assert.equal(app.nodes("select").length,60);assert.equal(app.entryNode("inbox-route-bulk0"),first);
 assert.equal(first.value,"ideas");
 assert.equal(app.entryNode("inbox-route-bulk30").focused,true);
 routeInbox(app,"bulk55","long");
 assert.match(app.entryNode("inbox-batch-note").textContent,/1 to Ideas.*1 to Long-term.*1198 stay in Inbox/);
 submitInbox(app);
 assert.equal(app.stored()[0].bucket,"ideas");assert.equal(app.stored()[55].bucket,"long");
 assert.equal(app.stored()[1199].bucket,"inbox");
 app.entryNode("inbox-batch-undo").onclick();assert.deepEqual(app.stored(),rows);
});

test('paging keeps exact notes, route choices and the revealed window across a mode switch',()=>{
 const rows=Array.from({length:36},(_,i)=>row("bulk"+i,{text:"Same synthetic opening ".repeat(24)+"Tail "+i}));
 const app=load(rows);openMixedInbox(app,rows.length);app.entryNode("inbox-batch-more").onclick();
 const read=app.entryNode("inbox-batch-read-bulk35");read.onclick();routeInbox(app,"bulk35","ideas");
 app.entryNode("inbox-batch-mode").onclick();
 assert.ok(app.entryNode("inbox-batch-pick-bulk35"));
 assert.equal(app.entryNode("inbox-batch-read-bulk35").getAttribute("aria-expanded"),"true");
 app.entryNode("inbox-batch-mode").onclick();
 assert.equal(app.entryNode("inbox-route-bulk35").value,"ideas");
 assert.deepEqual(app.writes,[]);
});

test('a stale load-more holds the visible filing draft and never reveals older cached wording',()=>{
 const rows=Array.from({length:34},(_,i)=>row("bulk"+i));
 const key="quick-capture-v1",sharedStore=new Map([[key,JSON.stringify(rows)]]),app=load([],{sharedStore});
 openMixedInbox(app,rows.length);routeInbox(app,"bulk0","ideas");
 sharedStore.set(key,JSON.stringify(rows.map((e,i)=>i===30?{...e,text:"Changed elsewhere"}:e)));
 app.entryNode("inbox-batch-more").onclick();
 assert.equal(app.entryNode("inbox-route-bulk30"),undefined);assert.equal(app.refreshVisible(),true);
 app.refresh();app.entryNode("inbox-batch-resume").onclick();
 assert.equal(app.entryNode("inbox-route-bulk0").value,"ideas");
 app.entryNode("inbox-batch-more").onclick();
 assert.match(app.entryNode("inbox-route-bulk30").getAttribute("aria-label"),/Changed elsewhere/);
 assert.deepEqual(app.writes,[]);
});

function searchFiling(app,query){
 const input=app.entryNode("inbox-batch-find");
 assert.ok(input);input.value=query;input.oninput();
 return app.entryNode("inbox-batch-matches");
}
test("Find a note reaches a deep capture without scrolling or hiding earlier choices",()=>{
 const rows=Array.from({length:85},(_,i)=>row("find"+i,{text:i===73?"Café sample board":"Synthetic capture "+i}));
 const app=load(rows);openMixedInbox(app,85);routeInbox(app,"find0","ideas");
 const matches=searchFiling(app,"cafe board");
 assert.equal(matches.childNodes.length,1);
 matches.childNodes[0].onclick();
 assert.equal(app.nodes("select").length,31);
 assert.equal(app.entryNode("inbox-route-find0").value,"ideas");
 assert.equal(app.entryNode("inbox-route-find73").focused,true);
 routeInbox(app,"find73","long");submitInbox(app);
 assert.equal(app.stored()[0].bucket,"ideas");assert.equal(app.stored()[73].bucket,"long");
});

test("a found card stays picked through mode changes and is deduplicated when its page appears",()=>{
 const rows=Array.from({length:42},(_,i)=>row("find"+i,{text:i===40?"Blue binder":"Other note "+i}));
 const app=load(rows);openMixedInbox(app,42);
 const matches=searchFiling(app,"blue binder");matches.childNodes[0].onclick();
 routeInbox(app,"find40","short");
 app.entryNode("inbox-batch-mode").onclick();
 assert.ok(app.entryNode("inbox-batch-pick-find40"));
 app.entryNode("inbox-batch-mode").onclick();
 const route=app.entryNode("inbox-route-find40");
 assert.equal(route.value,"short");
 app.entryNode("inbox-batch-more").onclick();
 assert.equal(app.nodes("select").length,42);
 assert.equal(app.entryNode("inbox-route-find40"),route);
 assert.equal(app.entryNode("inbox-batch-found").hidden,true);
 assert.deepEqual(app.writes,[]);
});

test("Find a note stays folded or absent by default, limits matches and never commits on Enter",()=>{
 const short=load([row("one"),row("two")]);openMixedInbox(short,2);
 assert.equal(short.entryNode("inbox-batch-find"),undefined);
 const rows=Array.from({length:40},(_,i)=>row("same"+i,{text:"Common prefix "+i})),app=load(rows);openMixedInbox(app,40);
 assert.notEqual(app.entryNode("inbox-batch-finder").open,true);
 assert.equal(searchFiling(app,"common").childNodes.length,6);
 assert.match(app.entryNode("inbox-batch-match-count").textContent,/6 of 40/);
 let stopped=false;
 app.entryNode("inbox-batch-find").onkeydown({key:"Enter",preventDefault(){stopped=true}});
 assert.equal(stopped,true);assert.deepEqual(app.writes,[]);
});

test("a stale found-note shortcut cannot reveal old wording after another tab saves",()=>{
 const rows=Array.from({length:36},(_,i)=>row("find"+i,{text:i===34?"Synthetic old note":"Other note "+i}));
 const key="quick-capture-v1",sharedStore=new Map([[key,JSON.stringify(rows)]]),app=load([],{sharedStore});openMixedInbox(app,36);
 routeInbox(app,"find0","short");const matches=searchFiling(app,"old note");
 sharedStore.set(key,JSON.stringify(rows.map((e,i)=>i===34?{...e,text:"Now updated"}:e)));
 matches.childNodes[0].onclick();
 assert.equal(app.entryNode("inbox-route-find34"),undefined);assert.equal(app.refreshVisible(),true);
 assert.match(app.status(),/load latest/i);assert.deepEqual(app.writes,[]);
});

test("an Inbox detour keeps mixed filing choices and its revealed page without saving",()=>{
 const rows=Array.from({length:35},(_,i)=>row("detour"+i)),app=load(rows);
 openMixedInbox(app,35);app.entryNode("inbox-batch-more").onclick();
 routeInbox(app,"detour0","short");routeInbox(app,"detour31","ideas");
 app.tab("Today");app.tab("Inbox · 35");
 assert.equal(app.entryNode("inbox-batch-form"),undefined);
 app.entryNode("inbox-batch-resume").onclick();
 assert.equal(app.entryNode("inbox-route-detour0").value,"short");
 assert.equal(app.entryNode("inbox-route-detour31").value,"ideas");
 assert.equal(app.entryNode("inbox-batch-heading").focused,true);
 assert.deepEqual(app.writes,[]);
 app.entryNode("inbox-batch-cancel").onclick();
 app.tab("Today");app.tab("Inbox · 35");
 assert.equal(app.entryNode("inbox-batch-resume"),undefined);
});

test("a capture saved during an Inbox detour is not silently included in filing",()=>{
 const app=load([row("a"),row("b"),row("c")]);
 openMixedInbox(app,3);routeInbox(app,"a","ideas");
 app.tab("Today");app.capture("New synthetic capture");app.tab("Inbox · 4");
 app.entryNode("inbox-batch-resume").onclick();
 assert.equal(app.entryNode("inbox-route-a").value,"ideas");
 assert.equal(app.writes.length,1);
 submitInbox(app);
 assert.equal(app.stored().find(e=>e.id==="a").bucket,"ideas");
 assert.equal(app.stored().find(e=>e.text==="New synthetic capture").bucket,"inbox");
});

test("a changed parked filing choice is removed after reloading entries, while the unchanged choice stays",()=>{
 const rows=[row("a"),row("b"),row("c")],key="quick-capture-v1",sharedStore=new Map([[key,JSON.stringify(rows)]]);
 const app=load(rows,{sharedStore});
 openMixedInbox(app,3);routeInbox(app,"a","ideas");routeInbox(app,"b","long");
 app.tab("Today");
 const newer=[{...rows[0],text:"Updated synthetic note"},...rows.slice(1)];
 sharedStore.set(key,JSON.stringify(newer));app.capture("Draft for stale check");
 assert.equal(app.refreshVisible(),true);app.refresh();app.tab("Inbox · 3");
 app.entryNode("inbox-batch-resume").onclick();
 assert.equal(app.entryNode("inbox-route-a").value,"");
 assert.equal(app.entryNode("inbox-route-b").value,"long");
 assert.equal(app.draft(),"Draft for stale check");
 assert.deepEqual(app.stored(),newer);assert.ok(!app.writes.includes(key));
});

test("Resume filing checks for fresh changes from another tab before opening the staged choices",()=>{
 const rows=[row("a"),row("b")],key="quick-capture-v1",sharedStore=new Map([[key,JSON.stringify(rows)]]),app=load(rows,{sharedStore});
 openMixedInbox(app,2);routeInbox(app,"a","ideas");routeInbox(app,"b","long");
 app.tab("Today");app.tab("Inbox · 2");
 const changed=[{...rows[0],text:"Newer synthetic text"},rows[1]];
 sharedStore.set(key,JSON.stringify(changed));
 app.entryNode("inbox-batch-resume").onclick();
 assert.equal(app.entryNode("inbox-batch-form"),undefined);
 assert.equal(app.refreshVisible(),true);app.refresh();
 app.entryNode("inbox-batch-resume").onclick();
 assert.equal(app.entryNode("inbox-route-a").value,"");
 assert.equal(app.entryNode("inbox-route-b").value,"long");
 assert.deepEqual(app.stored(),changed);assert.deepEqual(app.writes,[]);
});

test("Cancel replaces the old resume prompt with a no-move confirmation",()=>{
 const app=load([row("a"),row("b")]);
 openMixedInbox(app,2);routeInbox(app,"a","ideas");
 app.tab("Today");app.tab("Inbox · 2");
 app.entryNode("inbox-batch-resume").onclick();
 app.entryNode("inbox-batch-cancel").onclick();
 assert.match(app.status(),/no notes moved/i);
 assert.doesNotMatch(app.status(),/resume filing/i);
 assert.deepEqual(app.writes,[]);
});

test("after a clock rollback, review an unchanged route before filing and drop a note no longer in Inbox",()=>{
 const now=[2026,11,10,0,1],rows=[row("returning",{reviewOn:"2026-12-10"}),row("ordinary")];
 const app=load(rows,{now});openMixedInbox(app,2);
 routeInbox(app,"returning","ideas");routeInbox(app,"ordinary","long");
 now.splice(0,5,2026,11,9,23,59);
 submitInbox(app);
 assert.deepEqual(app.writes,[]);
 assert.equal(app.entryNode("inbox-route-returning"),undefined);
 assert.equal(app.entryNode("inbox-route-ordinary").value,"long");
 assert.match(app.status(),/1 choice.*no longer in inbox/i);
 assert.equal(app.entryNode("inbox-batch-heading").focused,true);
 submitInbox(app);
 assert.equal(app.stored().find(e=>e.id==="ordinary").bucket,"long");
 assert.equal(app.stored().find(e=>e.id==="returning").reviewOn,"2026-12-10");
});

test("a forward day change waits for review before filing even if all selections remain in Inbox",()=>{
 const now=[2026,11,10,23,59],rows=[row("a"),row("b")];
 const app=load(rows,{now});openMixedInbox(app,2);routeInbox(app,"a","ideas");
 now.splice(0,5,2026,11,11,0,1);
 submitInbox(app);
 assert.deepEqual(app.writes,[]);
 assert.equal(app.entryNode("inbox-route-a").value,"ideas");
 assert.match(app.status(),/date changed.*review/i);
 submitInbox(app);
 assert.equal(app.stored().find(e=>e.id==="a").bucket,"ideas");
});

function filingControls(app,tag){
 const walk=n=>n.childNodes.flatMap(c=>[...(c.tag===tag?[c]:[]),...walk(c)]);
 return walk(app.entryNode('inbox-batch-form'));
}
for(const mode of ['mixed','one list'])test(`batch filing in ${mode} cannot move an unselected record sharing a saved ID`,()=>{
 const rows=[row('shared',{text:'Synthetic Inbox note'}),row('ordinary'),row('shared',{created:4,bucket:'ideas',text:'Separate idea',reviewOn:yesterday})];
 const app=load(rows);openMixedInbox(app,2);
 if(mode==='one list'){
  app.entryNode('inbox-batch-mode').onclick();const dest=app.entryNode('inbox-batch-destination');dest.value='short';dest.onchange();
  const box=filingControls(app,'input').find(n=>n.getAttribute('aria-label')?.includes('Synthetic Inbox note'));box.checked=true;box.onchange();
 }else{
  const route=filingControls(app,'select').find(n=>n.getAttribute('aria-label')?.includes('Synthetic Inbox note'));route.value='short';route.onchange();
 }
 submitInbox(app);
 assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),rows);
 assert.match(app.entryNode('inbox-batch-note').textContent,/share.*identifier/i);
 assert.equal(app.entryNode('inbox-batch-submit').disabled,true);
});

test('batch filing keeps ambiguous rows visible but blocks their controls; unique note still files and undoes',()=>{
 const rows=[row('shared',{text:'Synthetic first note'}),row('shared',{created:4,text:'Synthetic second note'}),row('ordinary',{text:'Synthetic unique note'}),row('shared',{created:9,bucket:'short',done:true,text:'Separate completion'})];
 const app=load(rows);openMixedInbox(app,3);
 const ambiguous=filingControls(app,'select').filter(n=>/Synthetic (first|second) note/.test(n.getAttribute('aria-label')??''));
 assert.equal(ambiguous.length,2);assert.equal(new Set(ambiguous.map(n=>n.id)).size,2);assert.ok(ambiguous.every(n=>n.disabled));
 routeInbox(app,'ordinary','ideas');submitInbox(app);
 assert.deepEqual(app.stored(),rows.map(e=>e.id==='ordinary'?{...e,bucket:'ideas'}:e));
 app.entryNode('inbox-batch-undo').onclick();assert.deepEqual(app.stored(),rows);
});

test('reload drops a staged route if a different saved record now shares its ID',()=>{
 const rows=[row('a'),row('b')],key='quick-capture-v1',sharedStore=new Map([[key,JSON.stringify(rows)]]),app=load(rows,{sharedStore});
 openMixedInbox(app,2);routeInbox(app,'a','ideas');routeInbox(app,'b','long');
 const latest=[...rows,row('a',{created:9,bucket:'ideas',text:'Separate idea'})];
 sharedStore.set(key,JSON.stringify(latest));submitInbox(app);app.refresh();app.entryNode('inbox-batch-resume').onclick();
 const disabled=filingControls(app,'select').find(n=>n.getAttribute('aria-label')?.includes('note 1:'));
 assert.equal(disabled.disabled,true);assert.equal(disabled.value,'');assert.equal(app.entryNode('inbox-route-b').value,'long');
 assert.deepEqual(app.writes,[]);submitInbox(app);
 assert.deepEqual(app.stored(),latest.map(e=>e.id==='b'?{...e,bucket:'long'}:e));
});

test('finding an ambiguous same-ID note beyond the first page shows the exact wording and no usable route',()=>{
 const rows=Array.from({length:40},(_,i)=>row('safe'+i,{text:'Synthetic note '+i}));
 rows[0]=row('same',{text:'First synthetic copy'});rows[39]=row('same',{text:'Second synthetic copy'});
 const app=load(rows);openMixedInbox(app,40);
 const matches=searchFiling(app,'second synthetic copy');assert.equal(matches.childNodes.length,1);matches.childNodes[0].onclick();
 const field=filingControls(app,'select').find(n=>n.getAttribute('aria-label')?.includes('Second synthetic copy'));
 assert.ok(field);assert.equal(field.disabled,true);
 app.entryNode('inbox-batch-more').onclick();
 assert.equal(filingControls(app,'select').filter(n=>n.getAttribute('aria-label')?.includes('Second synthetic copy')).length,1);
 assert.deepEqual(app.writes,[]);
});
