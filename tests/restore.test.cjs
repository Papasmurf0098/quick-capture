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
}
function load(rows){
 const ids=new Map();
 const get=id=>{if(!ids.has(id))ids.set(id,new Node('root'));return ids.get(id)};
 const find=(parent,fn)=>parent.childNodes.flatMap(child=>[...(fn(child)?[child]:[]),...find(child,fn)]);
 let stored=JSON.stringify(rows);
 const date=class extends Date {constructor(...xs){super(...(xs.length?xs:[2026,11,9,12]))}};
 vm.runInNewContext(script,{Date:date,document:{getElementById:get,createElement:tag=>new Node(tag),addEventListener(){}},localStorage:{getItem(k){assert.equal(k,'quick-capture-v1');return stored},setItem(k,v){assert.equal(k,'quick-capture-v1');stored=v}}});
 function button(id, name){const matches=find(get(id),n=>n.tag==='button'&&n.textContent===name);assert.equal(matches.length,1,name);matches[0].onclick()}
 return {restore(){button('views','Done · 1');button('entries','Restore');button('views','Today')},stored:()=>JSON.parse(stored),nodes:(tag)=>find(get('entries'),n=>n.tag===tag).map(n=>n.textContent),status:()=>get('status').textContent};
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
