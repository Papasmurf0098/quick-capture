const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const support=fs.readFileSync(path.join(__dirname,'..','support.css'),'utf8');
const style=html.match(/<style>([\s\S]*?)<\/style>/)[1];
function palette(block){
 return Object.fromEntries([...block.matchAll(/(--[a-z-]+):\s*(#[\da-f]{6})(?![\da-f])/gi)].map(([,key,value])=>[key,value]));
}
function ratio(a,b){
 function luminance(hex){
  assert.match(hex??'',/^#[0-9a-f]{6}$/i);
  return [1,3,5].map((i)=>parseInt(hex.slice(i,i+2),16)/255)
   .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
   .reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
 }
 const values=[luminance(a),luminance(b)].sort((x,y)=>x-y);
 return (values[1]+.05)/(values[0]+.05);
}
test('the theme follows the system preference without changing the normal light colors',()=>{
 assert.match(html,/<meta name="color-scheme" content="light dark">/);
 assert.match(html,/<meta name="theme-color" media="\(prefers-color-scheme: dark\)" content="#101923">/);
 assert.match(style,/@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{/);
 const light=palette(style.match(/:root\s*\{([^}]+)\}/)[1]);
 assert.equal(light['--paper'],'#fbfdff');
 assert.equal(light['--page'],'#eaf2f6');
 assert.equal(light['--ink'],'#172636');
});
test('representative text, active controls and focus indicators have sufficient dark contrast',()=>{
 const darkMatch=style.match(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]+)\}/);
 assert.ok(darkMatch,'dark palette exists');
 const dark=palette(darkMatch[1]);
 const pairs=[
  ['--ink','--page'],['--ink','--paper'],['--ink','--field'],['--ink','--quote'],
  ['--sub','--page'],['--sub','--paper'],['--sub','--field'],['--sub','--notice'],
  ['--blue','--paper'],['--blue','--page'],['--blue','--wash-info'],['--on-blue','--blue'],
  ['--spruce','--paper'],['--spruce','--wash'],['--on-spruce','--spruce'],
  ['--note-ink','--wash'],['--overdue','--paper'],['--overdue','--page'],
  ['--slate','--paper'],['--ink','--milestone-wash'],['--ink','--readonly']
 ];
 for(const [fg,bg] of pairs)assert.ok(ratio(dark[fg],dark[bg])>=4.5,fg+' on '+bg);
 for(const [fg,bg] of [['--focus','--paper'],['--focus','--page'],['--field-edge','--field']])
  assert.ok(ratio(dark[fg],dark[bg])>=3,fg+' on '+bg);
});
test('the main form and tool dialogs use shared colors rather than fixed white surfaces',()=>{
 assert.match(style,/textarea\{[^}]*background:var\(--field\)/);
 assert.match(style,/\.primary,button\[aria-pressed=true\]\{color:var\(--on-blue\)/);
 assert.match(support,/#qc-dialog\s*\{[^}]*background:var\(--paper\)/);
 assert.match(support,/\.qc-main, \.qc-main:enabled:active \{color:var\(--on-spruce\)/);
 assert.doesNotMatch(support,/(?:background|color):\s*white\b/);
});
