"use strict";
// Calculations have no UI, storage or network dependencies. All calendar strings are local.
const Planning = (() => {
  const text = (value, max = 240) =>
    typeof value === "string" && value.length <= max ? value.trim() : "";
  const task = item => !!item && !item.kind && ["inbox", "short"].includes(item.bucket);
  const open = item => task(item) && !item.done;
  const minutes = (n, min = 0) => Number.isInteger(n) && n >= min && n <= 1440;
  const clock = value => typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  function local(day, time = "12:00") {
    if (typeof day!=="string" || day.startsWith("0000") || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !clock(time)) return null;
    const d = new Date(day + "T" + time + ":00");
    // Reject invalid dates and nonexistent wall times during a daylight-saving jump.
    const parts = [+day.slice(0,4), +day.slice(5,7), +day.slice(8), +time.slice(0,2), +time.slice(3)];
    return [d.getFullYear(), d.getMonth()+1, d.getDate(), d.getHours(), d.getMinutes()]
      .every((n,i) => n === parts[i]) ? d : null;
  }
  function checkpoint(e) {
    const c = e?.checkpoint;
    return text(c?.note) && Number.isSafeInteger(c.at) && Math.abs(c.at) <= 8640000000000000
      ? {note: c.note.trim(), at: c.at} : null;
  }
  function paused(list) {
    return list.filter(e => open(e) && checkpoint(e)).sort((a,b) => b.checkpoint.at - a.checkpoint.at);
  }
  function waiting(e) {
    const w = e?.waiting;
    return open(e) && text(w?.on,100) && typeof w.day === "string" && local(w.day)
      ? {on: w.on.trim(), day: w.day, next: text(w.next,120)} : null;
  }
  function opportunity(e) {
    const w = e.windowEnd;
    if (!open(e) || !w || !e.due || !local(e.due) || !minutes(w.cost,1) || !clock(w.time)) return null;
    const end = local(w.day,w.time);
    if (!end || w.day > e.due || w.due !== e.due) return null;
    return {end, start:new Date(end.getTime() - w.cost*60000)};
  }
  function trip(day, plan) {
    if (!plan || !clock(plan.at) || ![plan.travel, plan.prep, plan.buffer].every(n=>minutes(n))) return null;
    const arrive = local(day,plan.at);
    if (!arrive) return null;
    const leave = new Date(arrive.getTime() - (plan.travel+plan.buffer)*60000);
    return {arrive, leave, prepare:new Date(leave.getTime() - plan.prep*60000)};
  }
  function arrivalOrder(dates,now) {
    // The input is one local day. Unknown times keep their original order.
    const group=({trip})=>trip?(trip.arrive>=now?0:2):1;
    return dates.map(due=>({...due,trip:trip(due.day,due.e.departure)}))
      .sort((a,b)=>group(a)-group(b)||(a.trip&&b.trip?
        (group(a)===2?b.trip.arrive-a.trip.arrive:a.trip.arrive-b.trip.arrive):0));
  }
  function nextTransition(times, now) {
    if (now < times.prepare) return ["Start getting ready",times.prepare];
    if (now < times.leave) return ["Leave by",times.leave];
    if (now < times.arrive) return ["Arrive by",times.arrive];
    return ["Scheduled arrival",times.arrive];
  }
  function freeMinutes(stop,now) {
    if (!(stop instanceof Date) || !(now instanceof Date)) return null;
    const delta=stop-now;
    return Number.isFinite(delta) && delta<=86400000 ? Math.max(0,Math.floor(delta/60000)) : null;
  }
  function departures(entries,now,dayFor) {
    const plans=[];
    for (const event of entries) {
      if (event.kind!=="date" || event.done || !event.departure) continue;
      const times=trip(dayFor(event),event.departure);
      if (times && times.arrive>now && freeMinutes(times.prepare,now)!==null) plans.push({event,times});
    }
    return plans.sort((a,b)=>a.times.prepare-b.times.prepare);
  }
  function allowance(e) {
    if (!minutes(e.estimateMinutes,1)) return null;
    return opportunity(e) ? Math.max(e.estimateMinutes,e.windowEnd.cost) : e.estimateMinutes;
  }
  function gap(items, available, buffer, blocked, now=new Date()) {
    if (!minutes(available,1) || !minutes(buffer) || buffer > available) return null;
    const room = available-buffer, fits=[], unknown=[], tooLong=[], held=[], conflicts=[];
    for (const e of items.filter(open)) {
      const window=opportunity(e), cost=allowance(e);
      if (e.due && e.windowEnd && (!window || now>window.start || window.end-now<cost*60000)) conflicts.push(e);
      else if (waiting(e) || blocked(e)) held.push(e);
      else if (!cost) unknown.push(e);
      else if (cost>room) tooLong.push(e);
      else fits.push(e);
    }
    return {room,fits,unknown,tooLong,held,conflicts};
  }
  function graph(entries) {
    const index = new Map(entries.map(e=>[e.id,e]));
    const related = (a,b) => task(a) && task(b) && !!a.goalId && b.goalId===a.goalId &&
      index.get(a.goalId)?.bucket==="long" && !index.get(a.goalId).done;
    function cycle(task,id) {
      const seen=new Set([task.id]);
      while (id) {
        if (seen.has(id)) return true;
        seen.add(id);
        const step=index.get(id);
        if (!related(task,step) || step.done) break;
        id=step.needs;
      }
      return false;
    }
    // A graph belongs to one immutable saved-entry snapshot. For its actual
    // indexed records, a walk reaching a repeated ID makes every preceding
    // record circular too. Remember that result for each visited record.
    // Keep the original walk for proposed links and noncanonical legacy rows:
    // their starting ID can differ from the object in the index.
    const circular=new Map();
    function savedCycle(e) {
      if(index.get(e.id)!==e)return cycle(e,e.needs);
      const path=[],seen=new Set();
      let current=e,result=false;
      while(current) {
        if(circular.has(current)){result=circular.get(current);break}
        if(seen.has(current)){result=true;break}
        seen.add(current);path.push(current);
        const id=current.needs,prior=id?index.get(id):null;
        current=related(e,prior)&&!prior.done?prior:null;
      }
      for(const step of path)circular.set(step,result);
      return result;
    }
    function state(e) {
      if (!open(e) || !e.needs) return null;
      const previous=index.get(e.needs);
      if (!related(e,previous)) return {warning:"Review missing or unlinked prerequisite"};
      if (previous.done) return null;
      if (savedCycle(e)) return {warning:"Review circular prerequisite"};
      return {previous};
    }
    function trace(e) {
      const steps=[],seen=new Set([e.id]);
      let step=e;
      while (open(step)&&step.needs) {
        const prior=index.get(step.needs);
        if (!related(step,prior)) return {steps:steps.reverse(),repair:step,warning:"Review missing or unlinked prerequisite"};
        if (prior.done) break;
        if (seen.has(prior.id)) return {steps:[],repair:e,warning:"Review circular prerequisite"};
        steps.push(prior);seen.add(prior.id);step=prior;
      }
      return {steps:steps.reverse()};
    }
    const unlocks = new Map();
    for (const e of entries) {
      if (!open(e) || !e.needs || waiting(e)) continue;
      const prior=index.get(e.needs);
      if (!related(e,prior) || prior.done || state(prior) || waiting(prior)) continue;
      if (!unlocks.has(prior)) unlocks.set(prior,[]);
      unlocks.get(prior).push(e);
    }
    return {cycle,state,trace,unlocks,related};
  }
  const series = e => text(e.seriesId,160) || e.id;
  function history(entries,id) {
    const samples=entries.filter(e=>e.done && task(e) && series(e)===id && minutes(e.actualMinutes,1))
      .sort((a,b)=>(b.completedOn||"").localeCompare(a.completedOn||"") || b.created-a.created);
    if (!samples.length) return null;
    const sorted=samples.map(e=>e.actualMinutes).sort((a,b)=>a-b), n=sorted.length;
    return {n, low:sorted[0], high:sorted[n-1], median: Math.round((sorted[(n-1)>>1]+sorted[n>>1])/2)};
  }
  function interval(timer, now) {
    if (!timer || typeof timer.id!=="string" || !Number.isSafeInteger(timer.end) ||
        !minutes(timer.wrap) || !["work","break"].includes(timer.mode)) return null;
    const left=Math.max(0,Math.ceil((timer.end-now)/1000));
    const phase=timer.mode==="break" ? left ? "Break" : "Ready to return" :
      !left ? "Time to stop" : left<=timer.wrap*60 ? "Wrap up" : "Focusing";
    return {left,phase};
  }
  // A single RFC 5545 event. The only user text is the approved reminder label.
  // Use the chosen instant in UTC so an importing calendar can display it locally.
  function calendarEvent(label,when,created,uid) {
    const title=text(label,120);
    const validTime=d=>d instanceof Date && d.getUTCFullYear()>=1 && d.getUTCFullYear()<=9999;
    if (!title || !validTime(when) || !validTime(created) || when<=created ||
      typeof uid!=="string" || !/^[a-z0-9.-]{1,100}$/i.test(uid)) return null;
    const utc=d=>d.toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
    const safe=title.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g," ")
      .replace(/([\\;,])/g,"\\$1").replace(/\r\n?|\n/g,"\\n");
    const encoder=new TextEncoder();
    function fold(line) {
      let result="",bytes=0;
      for (const char of line) {
        const length=encoder.encode(char).length;
        if (bytes+length>75) {result+="\r\n ";bytes=1;}
        result+=char;
        bytes+=length;
      }
      return result;
    }
    return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Quick Capture//Reminder//EN","CALSCALE:GREGORIAN",
      "BEGIN:VEVENT","UID:"+uid+"@quick-capture.local","DTSTAMP:"+utc(created),"DTSTART:"+utc(when),
      "DURATION:PT5M","TRANSP:TRANSPARENT","CLASS:PRIVATE","SUMMARY:"+safe,
      "BEGIN:VALARM","ACTION:DISPLAY","TRIGGER:PT0S","DESCRIPTION:"+safe,"END:VALARM",
      "END:VEVENT","END:VCALENDAR",""].map(fold).join("\r\n");
  }
  function trialLog(trial) {
    if (!text(trial?.question,120) || !text(trial.a,80) || !text(trial.b,80) || !Array.isArray(trial.log)) return null;
    const log=trial.log.filter(x=>x && (x.side==="a" || x.side==="b") &&
      ["yes","no","skip"].includes(x.result) && local(x.day));
    const totals = {a:{yes:0,no:0,skip:0},b:{yes:0,no:0,skip:0}};
    for (const x of log) totals[x.side][x.result]++;
    return {log,totals,next:log.length%2===0?"a":"b"};
  }
  const negative = /\b(?:avoid|never|no|not|do not|don['’]?t|didn['’]?t|won['’]?t|wouldn['’]?t|cannot|can['’]?t|isn['’]?t|cancel(?:led)?|ignore|skip|shouldn['’]?t|forget it)\b/i;
  const tentative = /\b(?:maybe|perhaps|could|might|someday|possibly|consider|idea|wonder|what if)\b/i;
  function propose(quote, explicitDate) {
    const kind = negative.test(quote) ? "skip" : tentative.test(quote) ? "ideas" :
      /\b(?:appointment|birthday|anniversary|meeting|interview|concert)\b/i.test(quote) ? "date" : "inbox";
    return {quote,kind,day:kind==="inbox" ? explicitDate(quote) : ""};
  }
  function sentences(raw) {
    // Keep decimals, times, domains and shopping lists intact.
    return raw.split(/(?:[\r\n;]+|[.!?](?=\s|$))/).map(s=>s.trim()).filter(Boolean);
  }
  function segments(raw, explicitDate) {
    // Never split a negative clause into a new instruction. All results require review.
    const join = /(?:,\s+(?:(?:and|then)\s+)?|\s+(?:and then|and|also|plus|then)\s+)(?=(?:I|we|maybe|perhaps|call|buy|pick|ask|check|return|send|pay|book|email|text|order|meet|schedule|write|wash|clean|finish|renew|remind|take|submit|cancel|don't|don’t)\b)/i;
    return sentences(raw).flatMap(s=>negative.test(s)?[s]:s.split(join))
      .map(s=>s.trim()).filter(Boolean).map(s=>propose(s,explicitDate));
  }
  function fromModel(raw, data, explicitDate) {
    const list=JSON.parse(data);
    if (!Array.isArray(list) || !list.length || list.length>40) throw Error("Expected 1 to 40 suggestions.");
    const seen = new Set();
    const source=sentences(raw);
    return list.map(item=>{
      const quote=text(item?.quote,4000);
      if (!quote || !raw.includes(quote) || seen.has(quote) ||
          !["inbox","ideas","date","skip"].includes(item.kind)) throw Error("Each suggestion needs a unique exact quote and a supported list.");
      seen.add(quote);
      const proposed=propose(quote,explicitDate);
      // A model may omit “do not” from the beginning of an otherwise exact quote.
      const first=sentences(quote)[0];
      const negated=!first || source.some(sentence=>negative.test(sentence) && sentence.includes(first));
      const kind=negated || proposed.kind==="skip" ? "skip" : item.kind;
      return {quote,kind,day:kind==="inbox" ? proposed.day : ""};
    });
  }
  function memory(e, entries, refs) {
    const ideas=entries.filter(i=>!i.done && i.bucket==="ideas" && i.id!==e.skipNote);
    for (const id of [e.noteId,e.sourceIdeaId,...refs]) {
      const idea=ideas.find(i=>i.id===id);
      if (idea) return {idea,why:id===e.noteId?"Linked by you":id===e.sourceIdeaId?"Original idea":"Linked to this goal"};
    }
    const words = str => new Set(str.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu)?.filter(w=>
      !/^(?:this|that|from|with|what|when|about|have|need|your|will|just|after|before|tomorrow|today|then|could|want|some|into|should|would|there|their|them|make|take)$/.test(w)));
    const query=words(e.text+" "+text(e.firstStep));
    let best=null, score=1;
    for (const idea of ideas) {
      const both=[...words(idea.text)].filter(w=>query.has(w));
      if (both.length>score) {
        best={idea,why:"Matches “"+both.slice(0,2).join("” and “")+"”"};
        score=both.length;
      }
    }
    return best;
  }
  return {text,task,open,minutes,local,checkpoint,paused,waiting,opportunity,trip,arrivalOrder,nextTransition,
    freeMinutes,departures,allowance,gap,graph,series,history,interval,calendarEvent,trialLog,segments,fromModel,memory};
})();
if (typeof module!=="undefined") module.exports=Planning;
