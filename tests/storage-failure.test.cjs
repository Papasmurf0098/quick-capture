const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row,today}=require('./harness.cjs');

test('failed Today selection never appears in the plan',()=>{
 const item=row('sample',{text:'Buy sample folder'}),app=load([item],{failPrimary:true});
 app.tab('Inbox · 1');
 app.clickInPriority(item.text,'Add to Today');
 assert.match(app.status(),/couldn’t save/i);
 assert.deepEqual(app.stored(),[item]);
 app.tab('Today');
 assert.ok(!app.order().includes(item.text));
});

test('failed Today reorder leaves both priority cards in durable order',()=>{
 const a=row('a',{text:'First sample',plannedFor:today,todayRank:0});
 const b=row('b',{text:'Second sample',plannedFor:today,todayRank:1});
 const app=load([a,b],{failPrimary:true});
 app.clickInPriority(b.text,'Put first');
 assert.match(app.status(),/couldn’t save/i);
 assert.deepEqual(app.order(),[a.text,b.text]);
 assert.deepEqual(app.stored(),[a,b]);
});

test('failed goal-step pick leaves no phantom linked task',()=>{
 const goal=row('sample-goal',{bucket:'long',text:'Synthetic model',nextStep:'Fold the paper'});
 const app=load([goal],{failPrimary:true});
 app.clickInPriority(goal.text,'Add next step to Today');
 assert.match(app.status(),/couldn’t save/i);
 assert.deepEqual(app.stored(),[goal]);
 assert.ok(!app.order().includes(goal.nextStep));
});

test('failed removal still displays the original Today priority',()=>{
 const item=row('sample',{text:'Buy sample folder',plannedFor:today,todayRank:0});
 const app=load([item],{failPrimary:true});
 app.clickInPriority(item.text,'Remove from Today');
 assert.match(app.status(),/couldn’t save/i);
 assert.deepEqual(app.order(),[item.text]);
 assert.deepEqual(app.stored(),[item]);
});

test('failed optional deadline edit returns the date control to the saved value',()=>{
 const item=row('sample',{text:'Buy sample folder',due:'2026-12-18'});
 const app=load([item],{failPrimary:true});
 app.tab('Inbox · 1');
 const input=app.receiptControl('entry-sample').childNodes.flatMap(node=>node.childNodes)
  .find(node=>node.getAttribute('aria-label')==='Optional due date');
 assert.ok(input);
 input.value='2026-12-19';input.onchange();
 assert.equal(input.value,item.due);
 assert.match(app.status(),/couldn’t save/i);
 assert.deepEqual(app.stored(),[item]);
});

const primary='quick-capture-v1';
test('an unreadable startup cannot create a misleading empty backup',()=>{
 const item=row('sample'),app=load([item],{failRead:k=>k===primary});
 assert.equal(app.receiptControl('export').disabled,true);
 assert.equal(app.receiptControl('import').disabled,true);
 app.exportEntries();
 assert.equal(app.downloads.length,0);
 assert.deepEqual(app.stored(),[item]);
});

test('an in-app retry recovers saved priorities without losing capture text',()=>{
 let blocked=true;
 const item=row('sample',{text:'Keep this priority',plannedFor:today});
 const app=load([item],{failRead:k=>blocked&&k===primary});
 assert.equal(app.refreshVisible(),true);
 assert.match(app.receiptControl('refresh-notice').textContent,/haven’t loaded/i);
 app.jumpToCapture();app.typeDraft('Call after lunch');
 blocked=false;app.refresh();
 assert.deepEqual(app.order(),[item.text]);
 assert.equal(app.draft(),'Call after lunch');
 assert.equal(app.refreshVisible(),false);
 assert.equal(app.receiptControl('export').disabled,false);
 assert.equal(app.receiptControl('import').disabled,false);
 assert.deepEqual(app.stored(),[item]);
});

test('retry stays available after a second read failure and distinguishes storage from emptiness',()=>{
 const app=load([row('sample')],{failRead:k=>k===primary});
 assert.equal(app.refreshVisible(),true);
 app.refresh();
 assert.equal(app.refreshVisible(),true);
 assert.match(app.status(),/couldn’t load.*try again/i);
 assert.doesNotMatch(app.status(),/export/i);
});

test('a recovered device must load existing entries before accepting a capture',()=>{
 let blocked=true;
 const item=row('sample'),app=load([item],{failRead:k=>blocked&&k===primary});
 blocked=false;app.jumpToCapture();app.capture('A new synthetic note');
 assert.equal(app.draft(),'A new synthetic note');
 assert.deepEqual(app.stored(),[item]);
 app.refresh();app.capture(app.draft());
 assert.deepEqual(app.stored().map(x=>x.text),['A new synthetic note',item.text]);
});

test('inaccessible optional recovery data does not block reading intact primary entries',()=>{
 let blocked=true;
 const item=row('sample'),app=load([item],{failRead:k=>k===primary+'-recovery'||blocked&&k===primary});
 blocked=false;app.refresh();
 assert.equal(app.refreshVisible(),false);
 assert.equal(app.receiptControl('export').disabled,false);
 app.tab('Inbox · 1');assert.deepEqual(app.cardTitles(),[item.text]);
 assert.deepEqual(app.writes,[]);
});

test('a retry that reads damaged bytes does not claim everything loaded',()=>{
 let blocked=true;
 const item=row('sample'),app=load([item],{raw:JSON.stringify([item,null]),failRead:k=>blocked&&k===primary});
 blocked=false;app.refresh();
 assert.match(app.status(),/some saved data couldn’t be read/i);
 assert.equal(app.receiptControl('export-recovery').hidden,false);
 assert.deepEqual(app.stored(),[item,null]);
 assert.deepEqual(app.writes,[]);
});

test('backup cannot silently omit another tab’s newly saved entries',async()=>{
 const original=row('sample'),added=row('another',{text:'New on the other tab'});
 const sharedStore=new Map([[primary,JSON.stringify([original])]]);
 const app=load([original],{sharedStore});
 app.jumpToCapture();app.typeDraft('Unsaved thought');
 sharedStore.set(primary,JSON.stringify([added,original]));
 app.exportEntries();
 assert.equal(app.downloads.length,0);
 assert.equal(app.refreshVisible(),true);
 assert.match(app.status(),/backup not downloaded.*load latest/i);
 app.refresh();app.exportEntries();
 assert.deepEqual(JSON.parse(await app.downloads[0].text()),[added,original]);
 assert.equal(app.draft(),'Unsaved thought');
});

test('a storage read failure at export does not download an unverifiable backup',()=>{
 let blocked=false;
 const app=load([row('sample')],{failRead:k=>blocked&&k===primary});
 blocked=true;app.exportEntries();
 assert.equal(app.downloads.length,0);
 assert.match(app.status(),/backup not downloaded.*try again/i);
 blocked=false;app.exportEntries();
 assert.equal(app.downloads.length,1);
});

test('backup explicitly identifies a partial export and keeps original recovery available',async()=>{
 const item=row('sample'),raw=JSON.stringify([item,{}]);
 const app=load([],{sharedStore:new Map([[primary,raw]])});
 app.exportEntries();
 assert.deepEqual(JSON.parse(await app.downloads[0].text()),[item]);
 assert.match(app.status(),/readable entries only.*recovery/i);
 app.exportRecovery();
 assert.equal(await app.downloads[1].text(),raw);
});

const rawAgain='[{"unreadable":"second payload"}]',olderRaw='{"unreadable":"older payload"}';
const extraRecovery=primary+'-recovery-extra';
const recoveryLock={request:async(_name,_options,run)=>run({mode:"exclusive"})};
const prepareRecovery=app=>app.receiptControl("prepare-recovery-extra").onclick();
const recoveryDownloads=async app=>{
 app.exportRecovery();app.receiptControl("export-recovery-older").onclick();
 return Promise.all(app.downloads.map(blob=>blob.text()));
};

test("two distinct damaged snapshots can be downloaded without changing either original",async()=>{
 const store=new Map([[primary,rawAgain],[primary+"-recovery",olderRaw]]);
 const app=load([],{sharedStore:store,locks:recoveryLock});
 assert.equal(app.receiptControl("export-recovery-older").hidden,false);
 assert.deepEqual(await recoveryDownloads(app),[rawAgain,olderRaw]);
 assert.deepEqual(app.writes,[]);
 assert.equal(app.raw(),rawAgain);assert.equal(app.recovery(),olderRaw);
});

test("explicitly preserving both originals permits a later capture without replaying it",async()=>{
 const kept=row("kept",{plannedFor:today}),raw=JSON.stringify([kept,{broken:true}]);
 const store=new Map([[primary,raw],[primary+"-recovery",olderRaw]]);
 const app=load([],{sharedStore:store,locks:recoveryLock});
 app.capture("Synthetic recovery draft");
 assert.equal(app.raw(),raw);
 assert.equal(app.draft(),"Synthetic recovery draft");
 assert.equal(app.receiptControl("prepare-recovery-extra").hidden,false);
 await prepareRecovery(app);
 assert.equal(app.raw(),raw);
 assert.equal(app.recovery(),olderRaw);
 assert.equal(store.get(extraRecovery),raw);
 assert.equal(app.draft(),"Synthetic recovery draft");
 assert.equal(app.receiptControl("prepare-recovery-extra").hidden,true);
 // Loading a new tab must recognize the copy, even if the first tab never retried its save.
 const resumed=load([],{sharedStore:store,locks:recoveryLock});
 resumed.capture("Synthetic recovery draft");
 assert.equal(resumed.stored().filter(e=>e.text==="Synthetic recovery draft").length,1);
 assert.deepEqual(resumed.stored().find(e=>e.id==="kept"),kept);
 assert.deepEqual(await recoveryDownloads(resumed),[raw,olderRaw]);
});

test("a different current snapshot cannot replace an earlier copy or replay the old capture",async()=>{
 const store=new Map([[primary,rawAgain],[primary+"-recovery",olderRaw]]);
 const app=load([],{sharedStore:store,locks:recoveryLock});
 app.capture("Keep this draft");
 store.set(primary,'Different damage, from another tab');
 await prepareRecovery(app);
 assert.equal(store.has(extraRecovery),false);
 assert.equal(app.raw(),'Different damage, from another tab');
 assert.equal(app.recovery(),olderRaw);
 assert.equal(app.draft(),"Keep this draft");
 assert.equal(app.refreshVisible(),true);
});

test("a failed second archive keeps capture blocked and leaves both originals downloadable",async()=>{
 const store=new Map([[primary,rawAgain],[primary+"-recovery",olderRaw]]);
 const set=store.set.bind(store);
 store.set=(k,v)=>{if(k===extraRecovery)throw Error("Storage quota");return set(k,v)};
 const app=load([],{sharedStore:store,locks:recoveryLock});
 await prepareRecovery(app);app.capture("Do not lose the draft");
 assert.equal(app.raw(),rawAgain);assert.equal(app.draft(),"Do not lose the draft");
 assert.equal(store.has(extraRecovery),false);
 assert.deepEqual(await recoveryDownloads(app),[rawAgain,olderRaw]);
});

test("a third distinct damaged snapshot exposes all originals but cannot overwrite either slot",async()=>{
 const latest="Third damaged snapshot";
 const store=new Map([[primary,latest],[primary+"-recovery",olderRaw],[extraRecovery,rawAgain]]);
 const app=load([],{sharedStore:store,locks:recoveryLock});
 assert.equal(app.receiptControl("prepare-recovery-extra").hidden,true);
 assert.equal(app.receiptControl("export-recovery-earliest").hidden,false);
 app.exportRecovery();app.receiptControl("export-recovery-older").onclick();app.receiptControl("export-recovery-earliest").onclick();
 assert.deepEqual(await Promise.all(app.downloads.map(blob=>blob.text())),[latest,rawAgain,olderRaw]);
 app.capture("Confirm fail closed");
 assert.equal(app.raw(),latest);assert.equal(app.draft(),"Confirm fail closed");
 assert.equal(app.recovery(),olderRaw);assert.equal(store.get(extraRecovery),rawAgain);
});

test("if the browser cannot lock storage, it offers both downloads but no unsafe checkpoint",async()=>{
 const store=new Map([[primary,rawAgain],[primary+"-recovery",olderRaw]]);
 const app=load([],{sharedStore:store});
 assert.equal(app.receiptControl("prepare-recovery-extra").hidden,true);
 await prepareRecovery(app);
 assert.deepEqual(await recoveryDownloads(app),[rawAgain,olderRaw]);
 assert.equal(store.has(extraRecovery),false);
});

test("a concurrent archive wins without being replaced; a busy lock can be retried",async()=>{
 const store=new Map([[primary,rawAgain],[primary+"-recovery",olderRaw]]);
 let won=false;
 const locks={request:async(name,options,run)=>{
  assert.equal(name,extraRecovery);assert.equal(options.ifAvailable,true);
  if(!won){won=true;return run(null)}
  store.set(extraRecovery,"Different snapshot already archived");
  return run({mode:"exclusive"});
 }};
 const app=load([],{sharedStore:store,locks});
 await prepareRecovery(app);
 assert.match(app.status(),/another tab/i);
 assert.equal(app.receiptControl("prepare-recovery-extra").disabled,false);
 await prepareRecovery(app);
 assert.equal(store.get(extraRecovery),"Different snapshot already archived");
 assert.equal(app.raw(),rawAgain);
 assert.equal(app.recovery(),olderRaw);
 assert.equal(app.receiptControl("prepare-recovery-extra").hidden,true);
});
