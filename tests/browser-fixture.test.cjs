const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const fixture=fs.readFileSync(path.join(__dirname,'browser/capture-layout.html'),'utf8');
const script=fixture.match(/<script>([\s\S]*)<\/script>/)[1];
const app=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
async function render(query){
 const frame={},status={},button={};
 await vm.runInNewContext(script,{
  URL,URLSearchParams,
  location:new URL('https://fixture.example/quick-capture/tests/browser/capture-layout.html'+query),
  document:{getElementById:id=>({'capture-check':frame,'fixture-status':status,'short-viewport':button})[id]},
  async fetch(url){assert.equal(url.href,'https://fixture.example/quick-capture/index.html');return {ok:true,text:async()=>app}}
 });
 return {frame:frame.srcdoc,status:status.textContent};
}
test('the opted-in rem scale is scoped to the isolated test frame and combines with dark',async()=>{
 const baseline=await render(''),large=await render('?text=200&scheme=dark'),unknown=await render('?text=other');
 assert.doesNotMatch(baseline.frame,/qa-root-text-scale/);
 assert.doesNotMatch(unknown.frame,/qa-root-text-scale/);
 assert.match(large.frame,/<style id="qa-root-text-scale">html\{font-size:200% !important\}<\/style>/);
 assert.match(large.status,/200% root text.*forced dark|forced dark.*200% root text/);
 assert.match(large.frame,/form-action 'none'/);
 assert.match(fixture,/<iframe[^>]*sandbox="allow-scripts allow-forms"/);
});

test('the backup layout fixture seeds exactly 30 synthetic notes only when requested',async()=>{
 const baseline=await render(''), seeded=await render('?inbox=30&text=200');
 assert.doesNotMatch(baseline.frame,/qa-backup-note-/);
 assert.match(seeded.status,/30 synthetic Inbox notes.*200% root text|200% root text.*30 synthetic Inbox notes/);
 const init=seeded.frame.match(/<script>\s+for\(const key of \["localStorage","sessionStorage"\]\)\{[\s\S]*?<\/script>/)?.[0];
 assert.ok(init,'the seed must live inside the sandbox storage shim');
 const sandbox={window:{}};
 vm.runInNewContext(init.replace(/^<script>|<\/script>$/g,''),sandbox);
 const notes=JSON.parse(sandbox.window.localStorage.getItem('quick-capture-v1'));
 assert.equal(notes.length,30);
 assert.equal(new Set(notes.map(n=>n.id)).size,30);
 assert.ok(notes.every(n=>n.bucket==='inbox'&&n.text.startsWith('Synthetic backup note ')));
 assert.equal(sandbox.window.sessionStorage.getItem('quick-capture-v1'),null);
});

test('the morning fixture has both ready and not-yet-ready synthetic items',async()=>{
 const result=await render('?scenario=ready');
 assert.match(result.status,/synthetic morning review/);
 const snippet=result.frame.match(/<script>\s+for\(const key of \["localStorage","sessionStorage"\]\)\{[\s\S]*?<\/script>/)?.[0];
 const sandbox={window:{}};
 vm.runInNewContext(snippet.replace(/^<script>|<\/script>$/g,''),sandbox);
 const list=JSON.parse(sandbox.window.localStorage.getItem('quick-capture-v1'));
 assert.equal(list.length,3);
 assert.ok(list.some(e=>e.waiting?.day==="2000-01-01"));
 assert.ok(list.some(e=>e.reviewOn==="2000-01-01"));
 assert.ok(list.some(e=>e.reviewOn==="2099-01-01"&&e.waiting?.day==="2099-01-01"));
});

test('the reflow fixture seeds only synthetic rows for each inline date workflow',async()=>{
 const result=await render('?scenario=inline-dates&text=200');
 assert.match(result.status,/200% root text.*synthetic inline dates/);
 const snippet=result.frame.match(/<script>\s+for\(const key of \["localStorage","sessionStorage"\]\)\{[\s\S]*?<\/script>/)?.[0];
 const sandbox={window:{}};
 vm.runInNewContext(snippet.replace(/^<script>|<\/script>$/g,''),sandbox);
 const rows=JSON.parse(sandbox.window.localStorage.getItem('quick-capture-v1'));
 assert.deepEqual(rows.map(r=>[r.bucket,r.kind??null,r.due]),[['long',null,'2026-12-21'],['inbox',null,''],['short','date','2026-12-23']]);
 assert.ok(rows.every(r=>r.text.startsWith('Synthetic ')));
});

test("synthetic backup controls exist only on the opted-in, sandboxed test route",async()=>{
 const normal=await render(""),trial=await render("?scenario=backup-compare");
 assert.doesNotMatch(normal.frame,/Load synthetic backup/);
 assert.match(trial.status,/synthetic backup preview/);
 assert.match(trial.frame,/qaBackupButton\("Load synthetic backup","synthetic-backup.json"/);
 assert.match(trial.frame,/qaBackupButton\("Load malformed sample","synthetic-malformed.json"/);
 assert.match(trial.frame,/input.dispatchEvent\(new Event\("change"/);
 assert.match(trial.frame,/form-action 'none'/);
 assert.match(fixture,/<iframe[^>]*sandbox="allow-scripts allow-forms"/);
});

test("the synthetic cross-tab edit tool is available only in the opted-in sandbox",async()=>{
 const normal=await render(''),retry=await render('?scenario=priority-goal-retry&text=200');
 assert.doesNotMatch(normal.frame,/Simulate an edit in another tab/);
 assert.match(retry.frame,/Synthetic chosen priority/);
 assert.match(retry.frame,/Simulate an edit in another tab/);
 assert.match(retry.frame,/Updated sample milestone/);
 assert.match(fixture,/<iframe[^>]*sandbox="allow-scripts allow-forms"/);
});

test("second recovery fixture holds only isolated synthetic originals and an opt-in lock stub",async()=>{
 const normal=await render(""),seeded=await render("?scenario=second-storage-recovery");
 assert.doesNotMatch(normal.frame,/Opaque fixture only|Synthetic older damage/);
 const snippet=seeded.frame.match(/<script>\s+for\(const key of \["localStorage","sessionStorage"\]\)\{[\s\S]*?<\/script>/)?.[0];
 const sandbox={window:{},navigator:{}};
 vm.runInNewContext(snippet.replace(/^<script>|<\/script>$/g,''),sandbox);
 assert.equal(JSON.parse(sandbox.window.localStorage.getItem('quick-capture-v1'))[1].unreadable,"Synthetic current damage");
 assert.equal(JSON.parse(sandbox.window.localStorage.getItem('quick-capture-v1-recovery')).unreadable,"Synthetic older damage");
 assert.equal(sandbox.window.localStorage.getItem('quick-capture-v1-recovery-extra'),null);
 assert.equal(await sandbox.navigator.locks.request("fixture",{},lock=>lock.mode),"exclusive");
});
