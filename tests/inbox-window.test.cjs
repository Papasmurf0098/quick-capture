const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,row}=require('./harness.cjs');
const note=(i,more={})=>row('sample-'+i,{text:'Synthetic note '+i,created:1000-i,...more});
test('large Inbox displays only the first 30, then focuses the first newly shown card',()=>{
 const app=load(Array.from({length:600},(_,i)=>note(i)));
 app.tab('Inbox · 600');
 assert.equal(app.nodes('article').length,30);
 assert.match(app.entryNode('inbox-window-count').textContent,/30 of 600/);
 app.entryNode('inbox-window-more').onclick();
 assert.equal(app.nodes('article').length,60);
 assert.equal(app.entryNode('entry-sample-30').focused,true);
 assert.deepEqual(app.writes,[]);
});
test('Search opens an older capture without expanding the whole list and returns to its match',()=>{
 const app=load(Array.from({length:75},(_,i)=>note(i)));
 app.tab('Search');app.search('Synthetic note 72');
 app.entryNode('search-result-sample-72').onclick();
 assert.equal(app.nodes('article').length,31);
 assert.equal(app.entryNode('entry-sample-72').focused,true);
 app.click('Back to results');
 assert.equal(app.entryNode('search-result-sample-72').focused,true);
 assert.deepEqual(app.writes,[]);
});
test('returned notes keep precedence and batch filing still includes older captures',()=>{
 const items=Array.from({length:64},(_,i)=>note(i,{...(i===63?{reviewOn:'2026-12-08'}:{})}));
 const app=load(items);app.tab('Inbox · 64');
 assert.equal(app.cardTitles()[0],items[63].text);assert.equal(app.nodes('article').length,30);
 app.entryNode('inbox-batch-start').onclick();
 assert.equal(app.entryNode('inbox-batch-pick-sample-60'),undefined);
 app.entryNode('inbox-batch-more').onclick();
 app.entryNode('inbox-batch-more').onclick();
 assert.ok(app.entryNode('inbox-batch-pick-sample-60'));
});
test('Review later shows its own batch and focuses a late note brought back early',()=>{
 const items=[...Array.from({length:42},(_,i)=>note(i)),...Array.from({length:65},(_,i)=>note(100+i,{reviewOn:'2026-12-20'}))];
 const app=load(items);app.tab('Inbox · 42');
 assert.match(app.entryNode('inbox-waiting-window-count').textContent,/30 of 65/);
 assert.equal(app.nodes('article').length,60);
 app.entryNode('inbox-waiting-window-more').onclick();
 assert.equal(app.entryNode('entry-sample-130').focused,true);
 app.entryNode('review-later-return-sample-145').onclick();
 assert.equal(app.entryNode('entry-sample-145').focused,true);
 assert.equal(app.stored().find(e=>e.id==='sample-145').reviewOn,undefined);
 assert.match(app.entryNode('inbox-window-count').textContent,/31 of 43/);
});

test('opening a set-aside search match expands its shelf and pins only that note',()=>{
 const app=load(Array.from({length:75},(_,i)=>note(i,{reviewOn:'2026-12-20'})));
 app.tab('Search');app.search('Synthetic note 72');
 app.entryNode('search-result-sample-72').onclick();
 assert.equal(app.entryNode('review-later-shelf').open,true);
 assert.equal(app.nodes('article').length,31);
 assert.equal(app.entryNode('entry-sample-72').focused,true);
 app.click('Back to results');assert.equal(app.entryNode('search-result-sample-72').focused,true);
});
test('batch expansion does not change what the user captured or persist across a new visit',()=>{
 const items=Array.from({length:92},(_,i)=>note(i)),app=load(items);
 app.tab('Inbox · 92');app.entryNode('inbox-window-more').onclick();
 app.tab('Today');app.tab('Inbox · 92');
 assert.equal(app.nodes('article').length,30);
 assert.deepEqual(app.stored(),items);assert.deepEqual(app.writes,[]);
});

test('Bring back now cannot clear a second set-aside record with the same saved identifier',()=>{
 const rows=[note(1,{id:'shared',reviewOn:'2026-12-20'}),note(2,{id:'shared',reviewOn:'2026-12-21'}),note(3,{reviewOn:'2026-12-22'})];
 const app=load(rows);app.tab('Inbox · 0');
 app.entryNode('review-later-return-shared').onclick();
 assert.deepEqual(app.writes,[]);assert.deepEqual(app.stored(),rows);assert.match(app.status(),/share an identifier.*nothing changed/i);
 app.entryNode('review-later-return-sample-3').onclick();
 assert.equal(app.stored()[2].reviewOn,undefined);assert.deepEqual(app.stored().slice(0,2),rows.slice(0,2));
 assert.equal(app.writes.length,1);
});
