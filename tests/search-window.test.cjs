const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row}=require('./harness.cjs');
const task=(i,more={})=>row('note-'+i,{text:'Synthetic shared capture '+i,bucket:'short',created:i+1,...more});
test('a 2,000-item Search lists the total but mounts only the best 30 results initially',()=>{
 const items=Array.from({length:2000},(_,i)=>task(i));
 const app=load(items);app.tab('Search');app.search('synthetic shared capture');
 assert.equal(app.nodes('article').length,30);
 assert.equal(app.cardTitles()[0],items[1999].text);
 assert.match(app.entryNode('search-match-count').textContent,/2,000|2000/);
 assert.match(app.entryNode('search-match-count').textContent,/showing (the first )?30/i);
 assert.deepEqual(app.writes,[]);
});
test('Show more focuses the first additional result and Back to results recovers the expanded window',()=>{
 const items=Array.from({length:81},(_,i)=>task(i));
 const app=load(items);app.tab('Search');app.search('synthetic');
 app.entryNode('search-more').onclick();
 assert.equal(app.nodes('article').length,60);
 assert.equal(app.focused('search-result-note-50'),true);
 app.entryNode('search-result-note-50').onclick();app.click('Back to results');
 assert.equal(app.nodes('article').length,60);
 assert.equal(app.focused('search-result-note-50'),true);
 const all=app.entryNode('search-all');assert.ok(all);all.onclick();
 assert.equal(app.nodes('article').length,81);
 assert.equal(app.focused('search-result-note-20'),true);
 assert.equal(app.entryNode('search-more'),undefined);
 app.search('CAPTURE 39');assert.equal(app.nodes('article').length,1);
 app.search('synthetic');assert.equal(app.nodes('article').length,30);
 assert.deepEqual(app.writes,[]);
});
test('a category change starts a fresh result window; exact matches and date ordering stay intact',()=>{
 const events=Array.from({length:45},(_,i)=>task(i,{kind:'date',due:`2026-12-${String(i%28+1).padStart(2,'0')}`}));
 const tasks=Array.from({length:55},(_,i)=>({...task(i+100),text:i===0?'synthetic':task(i+100).text}));
 const app=load([...events,...tasks]);app.tab('Search');app.search('synthetic');
 assert.equal(app.cardTitles()[0],'synthetic');
 app.entryNode('search-more').onclick();assert.equal(app.nodes('article').length,60);
 app.filterSearch('task');assert.equal(app.nodes('article').length,30);
 assert.equal(app.cardTitles()[0],'synthetic');
 app.search('');app.filterSearch('date');
 assert.equal(app.nodes('article').length,30);
 assert.ok(app.nodes('h3').includes('Today & upcoming'));
 assert.match(app.entryNode('search-match-count').textContent,/45/);
});

function editMatchedTask(app,id,before,after){
 app.entryNode('search-result-'+id).onclick();
 app.clickInPriority(before,'Edit');app.setField('edit-'+id,after);app.submitEntryEdit(id);
 app.click('Back to results');
}
test('an edited match that drops below the visible window stays reachable without bulk expansion',()=>{
 const target=task(0,{text:'synthetic shared capture'}),items=[target,...Array.from({length:85},(_,i)=>task(i+1))];
 const app=load(items);app.tab('Search');app.search('synthetic shared capture');
 editMatchedTask(app,target.id,target.text,'Synthetic, later capture is shared');
 assert.equal(app.nodes('article').length,31);
 assert.equal(app.focused('search-result-note-0'),true);
 assert.equal(app.entryNode('search-returned-match').childNodes[0].textContent,'Previously opened match');
 assert.match(app.entryNode('search-match-count').textContent,/86 matches/);
 assert.match(app.entryNode('search-match-count').textContent,/first 30/);
 assert.ok(app.cardTitles()[1].endsWith('85'));
 app.entryNode('search-all').onclick();
 assert.equal(app.nodes('article').length,86);
 assert.equal(app.entryNode('search-returned-match'),undefined);
 assert.equal(app.cardTitles().at(-1),'Synthetic, later capture is shared');
 assert.ok(app.focused('search-result-note-55'));
});

test('Back focuses a nearby match when an edit makes the original stop matching',()=>{
 const items=Array.from({length:73},(_,i)=>task(i)),app=load(items);
 app.tab('Search');app.filterSearch('task');app.search('synthetic');
 app.entryNode('search-more').onclick();
 editMatchedTask(app,'note-30',items[30].text,'File the unrelated form');
 assert.equal(app.nodes('article').length,60);
 assert.equal(app.searchFilterValue(),'task');assert.equal(app.searchQueryValue(),'synthetic');
 assert.equal(app.entryNode('search-result-note-30'),undefined);
 assert.equal(app.focused('search-result-note-29'),true);
 assert.match(app.entryNode('search-return-notice').textContent,/no longer matches/i);
 assert.equal(app.writes.length,1);
});

test('changing a search clears its temporary returned match and starts a fresh page',()=>{
 const target=task(0,{text:'synthetic shared capture'}),items=[target,...Array.from({length:43},(_,i)=>task(i+1))];
 const app=load(items);app.tab('Search');app.search('synthetic shared capture');
 editMatchedTask(app,target.id,target.text,'Synthetic, later capture is shared');
 assert.ok(app.entryNode('search-returned-match'));
 app.filterSearch('task');
 assert.equal(app.nodes('article').length,30);assert.equal(app.entryNode('search-returned-match'),undefined);
 assert.equal(app.entryNode('search-result-note-0'),undefined);
});

test('an archived match with no remaining results returns to the search box',()=>{
 const item=task(0,{bucket:'ideas'});
 const app=load([item]);app.tab('Search');app.filterSearch('idea');app.search('synthetic');
 app.entryNode('search-result-note-0').onclick();app.click('Archive idea');app.click('Back to results');
 assert.equal(app.nodes('article').length,0);assert.equal(app.focused('search-query'),true);
});

test('successive reveals keep the returned match only until its ranked row becomes visible',()=>{
 const target=task(0,{text:'synthetic shared capture'}),items=[target,...Array.from({length:67},(_,i)=>task(i+1))];
 const app=load(items);app.tab('Search');app.search('synthetic shared capture');
 editMatchedTask(app,target.id,target.text,'Synthetic, later capture is shared');
 app.entryNode('search-more').onclick();
 assert.equal(app.nodes('article').length,61);assert.ok(app.entryNode('search-returned-match'));
 app.entryNode('search-more').onclick();
 assert.equal(app.nodes('article').length,68);assert.equal(app.entryNode('search-returned-match'),undefined);
 assert.equal(app.cardTitles().filter(x=>x==='Synthetic, later capture is shared').length,1);
 assert.equal(app.cardTitles().at(-1),'Synthetic, later capture is shared');
 assert.equal(app.writes.length,1);
});
