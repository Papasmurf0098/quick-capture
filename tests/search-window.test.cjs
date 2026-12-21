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

test('large dated searches format each deadline once per refresh, including rows revealed later',()=>{
 const due='2026-12-25',items=Array.from({length:1200},(_,i)=>task(i,{due}));
 let formats=0;
 const app=load(items,{onDateFormat:options=>{if(options?.weekday)formats++}});
 app.tab('Search');formats=0;app.search('synthetic shared capture');
 assert.equal(formats,1);
 assert.equal(app.nodes('article').length,30);
 app.entryNode('search-more').onclick();
 assert.equal(app.nodes('article').length,60);
 assert.equal(formats,1);
 app.search('capture 45');
 assert.equal(formats,2);
 assert.equal(app.writes.length,0);
});

test('hidden matches still distinguish identical previews with local capture dates',()=>{
 const due='2026-12-24';
 const first=task(0,{text:'Synthetic identical receipt',due,created:+new Date(2025,1,3,23)});
 const second=task(1,{text:first.text,due,created:+new Date(2026,1,3,1)});
 const items=[first,second,...Array.from({length:40},(_,i)=>task(i+2,{text:'Synthetic new receipt '+i,due,created:second.created+i+1}))];
 const app=load(items);app.tab('Search');app.search('synthetic receipt');
 assert.equal(app.entryNode('search-context-note-1'),undefined);
 app.entryNode('search-more').onclick();
 assert.match(app.entryNode('search-context-note-1').textContent,/Feb 3, 2026/);
 assert.match(app.entryNode('search-context-note-0').textContent,/Feb 3, 2025/);
 assert.equal(app.writes.length,0);
});

test('an archived yearly search result advances at local midnight without losing the query',()=>{
 const now=[2026,11,9,23],item=task(0,{text:'Synthetic anniversary',kind:'date',done:true,due:'2025-12-09',repeatYearly:true});
 const app=load([item],{now});app.tab('Search');app.search('anniversary');
 assert.match(app.nodes('div').find(x=>x?.includes('Archived yearly date')),/Wed, Dec 9$/);
 now[2]=10;now[3]=0;app.resume('focus');
 assert.match(app.nodes('div').find(x=>x?.includes('Archived yearly date')),/Thu, Dec 9, 2027$/);
 assert.equal(app.searchQueryValue(),'anniversary');assert.deepEqual(app.writes,[]);
});

test('shared labels stay distinct across different dates and role prefixes',()=>{
 const items=[task(0,{due:'2026-12-22'}),task(1,{due:'2026-12-23'}),task(2,{kind:'date',due:'2026-12-22'})];
 let formats=0;
 const app=load(items,{onDateFormat:options=>{if(options?.weekday)formats++}});
 app.tab('Search');formats=0;app.search('synthetic');
 const labels=app.nodes('div').filter(x=>x?.includes('Dec 2'));
 assert.ok(labels.some(x=>x.includes('Due Tue, Dec 22')));
 assert.ok(labels.some(x=>x.includes('Important date: Tue, Dec 22')));
 assert.ok(labels.some(x=>x.includes('Due Wed, Dec 23')));
 assert.equal(formats,2);assert.deepEqual(app.writes,[]);
});

test('duplicate capture dates are formatted once per local date even when times differ',()=>{
 let formats=0;
 const dates=[new Date(2026,8,20,0,10),new Date(2026,8,20,23,55),new Date(2026,8,21,0,1)];
 const items=dates.map((date,i)=>task(i,{text:'Synthetic same receipt',created:+date}));
 const app=load(items,{onDateFormat:options=>{if(options?.year&&!options.weekday)formats++}});
 app.tab('Search');formats=0;app.search('same receipt');
 assert.equal(formats,2);
 assert.equal(app.entryNode('search-context-note-0').textContent,app.entryNode('search-context-note-1').textContent);
 assert.notEqual(app.entryNode('search-context-note-1').textContent,app.entryNode('search-context-note-2').textContent);
});

test('repeated captures keep date clues but format only the dates on displayed cards',()=>{
 const items=Array.from({length:70},(_,i)=>task(i,{text:'Synthetic repeated receipt',created:+new Date(2026,2,i+1,12)}));
 let formats=0;
 const app=load(items,{onDateFormat:options=>{if(options?.year&&!options.weekday)formats++}});
 app.tab('Search');app.search('repeated receipt');
 assert.match(app.entryNode('search-match-count').textContent,/70 matches/);
 assert.equal(formats,30);
 assert.match(app.entryNode('search-context-note-69').textContent,/May 9, 2026/);
 app.entryNode('search-more').onclick();
 assert.equal(formats,60);
 assert.match(app.entryNode('search-context-note-39').textContent,/Apr 9, 2026/);
 app.entryNode('search-more').onclick();assert.equal(formats,70);
 assert.match(app.entryNode('search-context-note-0').textContent,/Mar 1, 2026/);
 assert.deepEqual(app.writes,[]);
});

test('an ordinary result changed in another tab reloads in place without opening stale wording',()=>{
 const items=Array.from({length:72},(_,i)=>task(i));
 const key='quick-capture-v1',store=new Map([[key,JSON.stringify(items)]]);
 const app=load(items,{sharedStore:store});app.tab('Search');app.filterSearch('task');app.search('synthetic');
 app.entryNode('search-more').onclick();
 store.set(key,JSON.stringify(items.map(e=>e.id==='note-40'?{...e,text:'Synthetic updated wording'}:e)));
 app.entryNode('search-result-note-40').onclick();
 assert.equal(app.heading(),'Search');assert.ok(app.refreshVisible());assert.ok(app.focused('refresh-entries'));
 app.refresh();
 assert.equal(app.heading(),'Search');assert.equal(app.searchQueryValue(),'synthetic');assert.equal(app.searchFilterValue(),'task');
 assert.equal(app.nodes('article').length,60);assert.ok(app.focused('search-result-note-40'));
 assert.ok(app.cardTitles().includes('Synthetic updated wording'));assert.equal(app.entryNode('entry-note-40'),undefined);
 app.entryNode('search-result-note-40').onclick();
 assert.ok(app.entryNode('entry-note-40'));assert.deepEqual(app.writes,[]);
});

test('reloading a result that disappeared keeps the search and focuses the nearest remaining match',()=>{
 const items=[task(0),task(1)],key='quick-capture-v1',store=new Map([[key,JSON.stringify(items)]]);
 const app=load(items,{sharedStore:store});app.tab('Search');app.search('synthetic');
 store.set(key,JSON.stringify([{...items[1],created:300,text:'Unrelated new note'},items[0]]));
 app.entryNode('search-result-note-1').onclick();app.refresh();
 assert.equal(app.heading(),'Search');assert.ok(app.focused('search-result-note-0'));
 assert.match(app.entryNode('search-return-notice').textContent,/no longer matches/);
 assert.equal(app.entryNode('entry-note-1'),undefined);assert.deepEqual(app.writes,[]);
});

test('an unreadable result keeps its reload path through a failed retry and does not reopen by itself',()=>{
 const item=task(0),key='quick-capture-v1';let denied=false;
 const app=load([item],{failRead:k=>denied&&k===key});app.tab('Search');app.search('synthetic');
 denied=true;app.entryNode('search-result-note-0').onclick();
 assert.equal(app.heading(),'Search');assert.ok(app.refreshVisible());assert.ok(app.focused('refresh-entries'));
 app.refresh();assert.match(app.status(),/couldn’t load/i);assert.ok(app.refreshVisible());
 denied=false;app.refresh();assert.ok(app.focused('search-result-note-0'));
 assert.equal(app.entryNode('entry-note-0'),undefined);assert.deepEqual(app.writes,[]);
});

test('a new search does not inherit the reload focus of the earlier query',()=>{
 const items=[task(0),task(1)],key='quick-capture-v1',store=new Map([[key,JSON.stringify(items)]]);
 const app=load(items,{sharedStore:store});app.tab('Search');app.search('capture 0');
 store.set(key,JSON.stringify(items.map(e=>({...e,firstStep:'Check label'}))));
 app.entryNode('search-result-note-0').onclick();assert.ok(app.refreshVisible());
 app.search('capture 1');app.refresh();
 assert.equal(app.searchQueryValue(),'capture 1');assert.equal(app.entryNode('search-return-notice')?.hidden,true);
 assert.ok(app.entryNode('search-result-note-1'));assert.deepEqual(app.writes,[]);
});

test('reload focuses the selected record when another record shares its legacy ID',()=>{
 const item=task(0),key='quick-capture-v1',store=new Map([[key,JSON.stringify([item])]]);
 const app=load([item],{sharedStore:store});app.tab('Search');app.search('synthetic');
 store.set(key,JSON.stringify([item,{...item,created:1000,text:'Synthetic different record'}]));
 app.entryNode('search-result-note-0').onclick();app.refresh();
 const choices=app.entryNode('search-saved-results').childNodes.map(card=>card.lastChild.lastChild);
 assert.equal(choices.length,2);
 assert.notEqual(choices[0].focused,true);
 assert.ok(choices[1].focused);assert.deepEqual(app.writes,[]);
});
