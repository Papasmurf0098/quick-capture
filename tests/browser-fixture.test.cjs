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
