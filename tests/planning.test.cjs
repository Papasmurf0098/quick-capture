const {test}=require("node:test");
const assert=require("node:assert/strict");
const P=require("../planning.js");

const task=(id,extra={})=>({id,bucket:"inbox",done:false,text:id,...extra});
const day="2026-12-09";
const nextDay="2026-12-10";
const noDate=()=>"";

test("local dates reject overflow and malformed optional fields",()=>{
  for(const invalid of ["2026-02-29","0000-03-05","",null,1,{toString:2},[day]]) {
    assert.equal(P.local(invalid),null);
  }
  assert.equal(P.local(day,"24:00"),null);
  assert.equal(P.local("2024-02-29","00:15").getMinutes(),15);
  assert.equal(P.checkpoint({checkpoint:{note:"a",at:1e20}}),null);
  assert.equal(P.waiting(task("a",{waiting:{on:"b",day:"2026-02-30"}})),null);
});

test("local wall times respect the spring clock jump and elapsed travel time",()=>{
  const tz=process.env.TZ;
  try {
    process.env.TZ="America/New_York";
    assert.equal(P.local("2026-03-08","02:30"),null);
    const t=P.trip("2026-03-08",{at:"03:30",prep:10,travel:60,buffer:0});
    assert.equal(t.leave.getHours(),1);
    assert.equal(t.prepare.getMinutes(),20);
    assert.equal(t.arrive-t.prepare,70*60000);
  } finally {
    if(tz===undefined) delete process.env.TZ;
    else process.env.TZ=tz;
  }
});

test("departure prep can start yesterday and advances only on elapsed boundaries",()=>{
  const t=P.trip(nextDay,{at:"00:20",prep:20,travel:30,buffer:10});
  assert.deepEqual(t.prepare,P.local(day,"23:20"));
  assert.deepEqual(t.leave,P.local(day,"23:40"));
  assert.deepEqual(P.nextTransition(t,P.local(day,"23:19")),["Start getting ready",t.prepare]);
  assert.deepEqual(P.nextTransition(t,t.prepare),["Leave by",t.leave]);
  assert.deepEqual(P.nextTransition(t,t.leave),["Arrive by",t.arrive]);
  assert.deepEqual(P.nextTransition(t,t.arrive),["Scheduled arrival",t.arrive]);
  assert.equal(P.trip(day,{at:"12:00",travel:-1,prep:3,buffer:4}),null);
  assert.equal(P.trip(day,null),null);
});

test("a closing window belongs to one deadline, and can precede it",()=>{
  const w={day,time:"17:00",cost:45,due:"2026-12-13"};
  const e=task("return",{due:w.due,windowEnd:w});
  assert.deepEqual(P.opportunity(e).start,P.local(day,"16:15"));
  assert.equal(P.opportunity({...e,due:nextDay}),null);
  for(const patch of [{day:"2026-12-16"},{time:"17:62"},{cost:0},{cost:1.5},{day:{toString:false}}]) {
    assert.equal(P.opportunity({...e,windowEnd:{...w,...patch}}),null);
  }
});

test("What fits preserves order, accounts for wrap-up, unknowns, waiting and dependencies",()=>{
  const a=task("A",{estimateMinutes:10}),b=task("B",{estimateMinutes:13});
  const list=[a,task("No estimate"),task("Waiting",{waiting:{on:"Reply",day}}),
    task("Too long",{estimateMinutes:14}),b,task("Blocked",{estimateMinutes:1}),task("Done",{done:true})];
  const r=P.gap(list,18,5,e=>e.id==="Blocked");
  assert.equal(r.room,13);
  assert.deepEqual(r.fits,[a,b]);
  assert.deepEqual(r.held.map(e=>e.id),["Waiting","Blocked"]);
  assert.equal(r.unknown[0].id,"No estimate");
  assert.equal(r.tooLong[0].id,"Too long");
  assert.equal(P.gap(list,5,6,()=>false),null);
});

test("prerequisites reject loops, missing tasks and links across goals",()=>{
  const goal={id:"g",bucket:"long"};
  const a=task("a",{goalId:"g"}),b=task("b",{goalId:"g",needs:"a"}),c=task("c",{goalId:"g",needs:"b"});
  const other=task("d",{goalId:"other",needs:"a"});
  let g=P.graph([a,b,c,other,goal]);
  assert.equal(g.cycle(a,"c"),true);
  assert.deepEqual(g.unlocks.get(a),[b]);
  assert.equal(g.unlocks.has(b),false);
  assert.match(g.state(other).warning,/unlinked/);
  a.needs="c";
  g=P.graph([a,b,c,goal]);
  assert.match(g.state(c).warning,/circular/);
  assert.equal(g.unlocks.size,0);
  a.done=true;
  g=P.graph([a,b,c,goal]);
  assert.equal(g.state(b),null);
  assert.deepEqual(g.unlocks.get(b),[c]);
  assert.match(P.graph([c,goal]).state(c).warning,/missing/);
});

test("only confirmed work in a recurring series affects the median",()=>{
  const sample=(id,n,seriesId="first")=>task(id,{done:true,text:"Call",seriesId,actualMinutes:n});
  const runs=[task("first",{done:true,actualMinutes:10}),sample("a",19),sample("b",130),sample("c",0),
    sample("d",600,"other"),sample("x",undefined),task("live",{seriesId:"first",actualMinutes:300})];
  assert.deepEqual(P.history(runs,"first"),{n:3,low:10,high:130,median:19});
  assert.equal(P.history([...runs,sample("even",20)],"first").median,20);
  assert.equal(P.history(runs,"missing"),null);
});

test("timer recovers from absolute end time without a background tick",()=>{
  const clock={mode:"work",id:"a",end:600000,wrap:2};
  assert.equal(P.interval(clock,0).phase,"Focusing");
  assert.equal(P.interval(clock,480000).phase,"Wrap up");
  assert.deepEqual(P.interval(clock,900000),{phase:"Time to stop",left:0});
  assert.equal(P.interval({...clock,mode:"break"},900000).phase,"Ready to return");
  assert.equal(P.interval({...clock,end:"bad"},0),null);
});

test("trial separates skipped observations and filters bad dates and responses",()=>{
  const out=P.trialLog({question:"Started?",a:"Early",b:"Late",log:[
    {day,side:"a",result:"yes"},{day,side:"b",result:"skip"},{day,side:"a",result:"no"},
    {day,side:"x",result:"yes"},{day:"?",side:"b",result:"yes"},null]});
  assert.deepEqual(out.totals,{a:{yes:1,no:1,skip:0},b:{yes:0,no:0,skip:1}});
  assert.equal(out.next,"b");
});

test("a spoken note keeps exact quotes, tentative ideas and negation separate",()=>{
  const raw="Maybe try another voice. Call Sam Friday. Don’t order a mic. Buy apples, bananas and pears. Pay $2.50 and send receipt.";
  const parts=P.segments(raw,noDate);
  assert.deepEqual(parts.map(p=>p.kind),["ideas","inbox","skip","inbox","inbox","inbox"]);
  assert.ok(parts.every(p=>raw.includes(p.quote) && p.day===""));
  assert.equal(parts[3].quote,"Buy apples, bananas and pears");
  assert.equal(parts[4].quote,"Pay $2.50");
  assert.deepEqual(P.segments("Do not buy coffee and order milk.",noDate).map(p=>p.kind),["skip"]);
});

test("model suggestions need a supported type and unique verbatim text, never a supplied deadline",()=>{
  const raw="Don't order a mic. Call Sam Friday.";
  const accept=items=>P.fromModel(raw,JSON.stringify(items),noDate);
  const good={quote:"Call Sam Friday",kind:"inbox",day:"2099-01-01"};
  assert.equal(accept([good])[0].day,"");
  assert.equal(accept([{quote:"order a mic",kind:"inbox"}])[0].kind,"skip");
  for(const data of [[good,good],[{...good,quote:"Buy speaker"}],[{...good,kind:"other"}],[],{},[null]]) assert.throws(()=>accept(data));
});

test("Focus shows one linked or strong idea without changing the source",()=>{
  const query=task("Record chapter audio");
  const linked=task("Reference",{bucket:"ideas"}), chance=task("Audio chapter settings",{bucket:"ideas"});
  assert.equal(P.memory(query,[linked,chance],[linked.id]).idea,linked);
  assert.equal(P.memory(query,[linked,chance],[]).idea,chance);
  assert.equal(P.memory({...query,skipNote:chance.id},[linked,chance],[]),null);
  assert.equal(P.memory(task("Audio"),[chance],[]),null);
  assert.equal(P.memory(query,[{...chance,done:true}],[]),null);
  assert.equal(chance.bucket,"ideas");
});

test("a stop time counts complete minutes only, across midnight, with a 24-hour cap",()=>{
  const now=P.local(day,"23:50");
  assert.equal(P.freeMinutes(P.local(nextDay,"00:05"),now),15);
  assert.equal(P.freeMinutes(P.local(nextDay,"00:05"),new Date(+now+1000)),14);
  assert.equal(P.freeMinutes(P.local(day,"23:40"),now),0);
  assert.equal(P.freeMinutes(P.local("2026-12-11","10:00"),now),null);
  assert.equal(P.freeMinutes(null,now),null);
});

test("the next departure deducts preparation, travel and spare time in order",()=>{
  const event=(id,at,patch={})=>({id,kind:"date",due:day,departure:{at,prep:20,travel:25,buffer:10},...patch});
  const list=[event("B","18:00"),event("A","16:00"),event("old","10:00"),event("done","13:00",{done:true}),
    event("later","18:00",{due:nextDay}),event("bad","29:00"),task("other")];
  const plans=P.departures(list,P.local(day,"12:00"),e=>e.due);
  assert.deepEqual(plans.map(x=>x.event.id),["A","B"]);
  assert.deepEqual(plans[0].times.prepare,P.local(day,"15:05"));
  assert.deepEqual(plans[0].times.leave,P.local(day,"15:25"));
  assert.equal(P.departures(list,P.local(day,"15:10"),e=>e.due)[0].event.id,"A");
});

test("What fits excludes a missed window and allows the full confirmed cost before closing",()=>{
  const e=task("Desk",{due:nextDay,estimateMinutes:5,windowEnd:{day,time:"16:00",cost:30,due:nextDay}});
  const long=task("Long",{...e,id:"Long",estimateMinutes:45});
  const at=(time,free)=>P.gap([e,long],free,0,()=>false,P.local(day,time));
  assert.deepEqual(at("15:00",25).tooLong,[e,long]);
  assert.deepEqual(at("15:30",30).fits,[e]);
  assert.deepEqual(at("15:30",60).conflicts,[long]);
  assert.deepEqual(at("15:31",60).conflicts,[e,long]);
  assert.deepEqual(at("16:00",60).fits,[]);
  assert.equal(e.due,nextDay);
});

test("calendar export creates a single free event and one display alert at the chosen instant",()=>{
  const start=new Date("2026-12-10T04:15:00Z"),created=new Date("2026-12-09T15:10:12Z");
  const data=P.calendarEvent("Call back",start,created,"123-TEST");
  assert.ok(data.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.ok(data.endsWith("END:VCALENDAR\r\n"));
  assert.equal(data.match(/BEGIN:VEVENT/g).length,1);
  assert.equal(data.match(/BEGIN:VALARM/g).length,1);
  for(const line of ["UID:123-TEST@quick-capture.local","DTSTAMP:20261209T151012Z","DTSTART:20261210T041500Z",
    "DURATION:PT5M","SUMMARY:Call back","CLASS:PRIVATE","TRANSP:TRANSPARENT","TRIGGER:PT0S","ACTION:DISPLAY","DESCRIPTION:Call back"]) {
    assert.ok(data.split("\r\n").includes(line),line);
  }
  assert.doesNotMatch(data,/ATTENDEE|ORGANIZER|URL:|METHOD:|RRULE/);
});

test("calendar fields are escaped and folded by UTF-8 length without breaking characters",()=>{
  const title="Été; 🎧, check \\ mix\r\nATTENDEE:fake\rEND:VEVENT\n"+"🎧".repeat(30);
  const data=P.calendarEvent(title,P.local(nextDay),P.local(day),"test");
  const lines=data.split("\r\n");
  assert.ok(lines.some(s=>s.startsWith(" ")));
  assert.ok(lines.every(s=>Buffer.byteLength(s,"utf8")<=75 && !/[\n\r]/.test(s)));
  const unfolded=data.replace(/\r\n /g,"");
  assert.ok(unfolded.includes("SUMMARY:Été\\; 🎧\\, check \\\\ mix\\nATTENDEE:fake\\nEND:VEVENT\\n"+"🎧".repeat(30)));
  assert.equal(lines.filter(s=>s==="END:VEVENT").length,1);
  assert.doesNotMatch(data,/\r\nATTENDEE:|\uFFFD/);
});

test("calendar export rejects invalid times, empty text and unsafe identifiers",()=>{
  const when=P.local(nextDay),now=P.local(day);
  for(const a of [["",when,now,"id"],["x",now,now,"id"],["x",new Date(NaN),now,"id"],
    ["x",when,now,"bad\nPROP:1"],["x",when,now,""],["x".repeat(121),when,now,"id"]]) {
    assert.equal(P.calendarEvent(...a),null);
  }
});

test("trace orders open prerequisites and stops at completed, invalid, or circular links",()=>{
 const goal={id:"g",bucket:"long"};
 const a=task("a",{goalId:"g"}),b=task("b",{goalId:"g",needs:"a"}),c=task("c",{goalId:"g",needs:"b"});
 let trace=P.graph([a,b,c,goal]).trace(c);
 assert.deepEqual(trace.steps,[a,b]);assert.equal(trace.warning,undefined);
 trace=P.graph([{...a,done:true},b,c,goal]).trace(c);
 assert.deepEqual(trace.steps,[b]);assert.equal(trace.warning,undefined);
 trace=P.graph([b,c,goal]).trace(c);
 assert.deepEqual(trace.steps,[b]);assert.equal(trace.repair,b);assert.match(trace.warning,/missing or unlinked/);
 trace=P.graph([{...a,needs:"c"},b,c,goal]).trace(c);
 assert.deepEqual(trace.steps,[]);assert.equal(trace.repair,c);assert.match(trace.warning,/circular/);
});
