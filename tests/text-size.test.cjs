const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const style=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').match(/<style>([\s\S]*?)<\/style>/)[1];
test('the app base text follows the browser default size',()=>{
 const root=style.match(/:root\s*\{([^}]+)\}/)[1];
 assert.match(root,/\bfont:\s*100%\/1\.55/);
});
test('fields with an input-size floor still increase with root text',()=>{
 for(const selector of ['.date-form input','.search-query','.goal-log textarea','#today-plan-text','.deadline-editor input','.task-estimate-input']){
  const start=style.indexOf(selector+'{');assert.ok(start>=0,selector);
  const rule=style.slice(start,style.indexOf('}',start)+1);
  assert.match(rule,/font-size:max\(1rem,16px\)/,selector);
 }
 assert.doesNotMatch(style,/font-size:\s*16px\b/);
});
