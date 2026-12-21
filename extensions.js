"use strict";
// Ordered subsets of Today, always bounded to three. A missing estimate never costs zero.
function priorityOptions(P,list,all,room,gap,now) {
  const graph=P.graph(all), unusable=[], ready=[];
  for (const item of list.slice(0,3)) {
    const block=graph.state(item), due=P.opportunity(item);
    const reason=!P.open(item)?"Whole goal · choose a timed next step":P.waiting(item)?"Waiting":block?block.warning||"Blocked":
      item.windowEnd && !due?"Check closing time":!P.allowance(item)?"Needs an estimate":
      due && +now+P.allowance(item)*60000>+due.end?"Closes too soon":"";
    if (reason) unusable.push({item,reason});
    else ready.push(item);
  }
  const options=[];
  for (let mask=1;mask<1<<ready.length;mask++) {
    let minutes=0,conflict=null;
    const items=ready.filter((_,i)=>mask & (1<<i));
    for (const [i,item] of items.entries()) {
      minutes+=P.allowance(item)+(i?gap:0);
      const window=P.opportunity(item);
      if (window && +now+minutes*60000>+window.end) conflict ||= item;
    }
    options.push({items,minutes,conflict,fits:!conflict && minutes<=room});
  }
  const full=options.at(-1);
  // Prefer more tasks, breaking ties by the user's order.
  const matches=options.filter(o=>o.fits).sort((a,b)=>b.items.length-a.items.length);
  return {full,matches,unusable,ready};
}

// Schedule one prerequisite chain as late as possible. Each step must fit a single free interval.
function latestStarts(P,all,goal,deadline,intervals,now) {
  if (!deadline || !(deadline>now)) return {error:"Choose a future finish time."};
  const graph=P.graph(all), rows=[], windows=[], seen=new Set();
  if (!intervals.length || intervals.length>32) return {error:"Use 1 to 32 work periods."};
  for (const [start,end] of intervals) {
    if (!start || !end || !(end>start)) return {error:"Check each day and start and end time."};
    const a=Math.max(+start,Math.ceil(+now/60000)*60000), b=Math.min(+end,+deadline);
    if (b>a) windows.push([a,b]);
  }
  windows.sort((a,b)=>b[0]-a[0]);
  if (windows.some((w,i)=>i && w[1]>windows[i-1][0])) return {error:"Work periods overlap. Combine or separate them."};
  let free=windows.reduce((n,[a,b])=>n+(b-a)/60000,0), before=+deadline;
  for (let e=goal;e;) {
    const fail=error=>({item:e,error});
    if (!P.open(e) || seen.has(e.id)) return fail("Review the prerequisite chain.");
    seen.add(e.id);
    const state=graph.state(e), window=P.opportunity(e);
    if (state?.warning) return fail(state.warning);
    if (P.waiting(e)) return fail("Waiting for a reply.");
    const minutes=P.allowance(e);
    if (!minutes) return fail("Add a time estimate.");
    if (e.windowEnd && !window) return fail("Check the closing time.");
    if (window) before=Math.min(before,+window.end);
    if (e.due) {
      const last=P.local(e.due,"23:59");
      if (!last) return fail("Check the deadline.");
      before=Math.min(before,+last+60000);
    }
    const block=windows.find(([start,end])=>Math.min(before,end)-start>=minutes*60000);
    if (!block) return fail("No remaining period fits "+minutes+" uninterrupted minutes.");
    const end=Math.min(before,block[1]);
    before=end-minutes*60000;free-=minutes;
    rows.unshift({item:e,start:new Date(before),end:new Date(end)});
    e=state?.previous;
  }
  return {rows,free};
}

function safeLink(raw) {
  if (typeof raw!=="string" || !/^https:\/\//i.test(raw) || /[\s\\\x00-\x1f\x7f]/.test(raw) || raw.length>2048) return null;
  try {
    const url=new URL(raw);
    return url.protocol==="https:" && !url.username && !url.password && url.href.length<=2048 ? url:null;
  } catch {return null;}
}
function unitValue(p) {
  return typeof p?.name==="string" && p.name.trim() && p.name.length<=32 &&
    Number.isInteger(p.count) && Number.isInteger(p.total) && p.total>=1 && p.total<=1000000 &&
    p.count>=0 && p.count<=p.total ? {name:p.name.trim(),count:p.count,total:p.total}:null;
}

// One-task transfer has its own narrow schema, independent of full backups.
const taskFields={text:"Task",firstStep:"First step",pause:"Saved pause",line:"Where to start",
  link:"Working link",units:"Progress",reference:"Reference text"};
function validTransfer(file) {
  const object=x=>x!==null && typeof x==="object" && !Array.isArray(x);
  const only=(obj,keys)=>object(obj) && Object.keys(obj).every(k=>Object.hasOwn(keys,k));
  const string=(x,n)=>typeof x==="string" && x.length<=n && !!x.trim();
  if (!only(file,{type:1,version:1,id:1,fields:1}) || file.type!=="quick-capture-task" || file.version!==1 ||
      typeof file.id!=="string" || !/^[0-9a-f]{32}$/.test(file.id) || !only(file.fields,taskFields)) return false;
  const f=file.fields;
  if (!string(f.text,4000)) return false;
  for (const [name,n] of [["firstStep",120],["pause",240],["reference",4000],["line",240]]) {
    if (Object.hasOwn(f,name) && !string(f[name],n)) return false;
  }
  if (Object.hasOwn(f,"units") && (!only(f.units,{name:1,count:1,total:1}) || !unitValue(f.units))) return false;
  if (Object.hasOwn(f,"link") && !safeLink(f.link)) return false;
  return true;
}

function createExtensions(P,ui) {
  const {body,sheet,add,button,main,menu,field,select,check,hint,callout,section,actions,
    message,close,fresh,commit,patch,openItem,itemButton,write,readAuxBytes,find,label,fmt,clockOf,numeric,hub,tools,restoreMenuRow,
    fit,estimateEditor,reminder,copy,stuck,tiny,waitEditor,opportunity,departure,taskMenu,refresh,timer,page}=ui;
  const list=value=>Array.isArray(value)?value:[];
  const ref=e=>({id:e.id,created:e.created});
  const resolve=r=>{const e=find(r?.id);return P.open(e) && e.created===r?.created?e:null;};
  const fingerprint=o=>JSON.stringify(o);
  function importFile(name,preview) {
    const input=field(body,name,"file");
    input.accept=".json,application/json";
    const here=page();
    let selection=0;
    input.onchange=async()=>{
      if (page()!==here) return;
      const chosen=++selection, current=()=>page()===here && selection===chosen;
      const f=input.files?.[0];
      if (!f) return;
      message("");
      try {
        if (f.size>65536) return message("Choose a JSON file up to 64 KB.");
        const raw=await f.text();
        if (!current() || !fresh()) return;
        if (raw.length>65536) throw Error();
        preview(JSON.parse(raw));
      } catch {if (current()) message("Couldn’t read that file. Check the format and version.");}
      finally {if (selection===chosen) input.value="";}
    };
  }
  const priorities=()=>prioritiesOn(dayKey());
  const join=items=>items.map(label).join(" → ");
  function together(minutes,reserve,until,back,transition) {
    sheet("Can all three fit?","Preview only. Today’s order and picks stay as they are.",()=>{if(editor.guard())back(gap.value);});
    const gap=field(body,"Minutes between tasks","number",transition,1440);
    let estimateButton;
    const editor=estimateEditor(body,()=>target,()=>draw(),()=>estimateButton);
    const target=add(body,"div","qc-results");
    target.tabIndex=-1;
    target.setAttribute("aria-live","polite");
    let last;
    const draw=()=>{
      target.replaceChildren();
      estimateButton=null;
      const now=new Date(), free=until?P.freeMinutes(until,now):minutes;
      last=free;
      if (!fresh() || !P.minutes(numeric(gap)) || free===null) return hint(target,"Check the time and whole minutes.");
      const room=Math.max(0,free-reserve), items=priorities();
      hint(target,room+" usable min · "+reserve+" min reserved"+(until?" · Stop "+fmt(until):""));
      const {full,matches,unusable}=priorityOptions(P,items,entries,room,numeric(gap),now);
      if (items.length>3) hint(target,"Only the first three priorities are included.");
      if (full) {
        section(target,unusable.length?"Ready tasks":"Together");
        callout(target,join(full.items)+"\n"+full.minutes+" min · "+
          (full.conflict?label(full.conflict)+" closes before you finish":full.minutes>room?
            (full.minutes-room)+" min over":(room-full.minutes)+" min left"));
      }
      if (unusable.length) section(target,"Outside this estimate");
      for (const {item,reason} of unusable)
        menu(target,label(item),reason,()=>{if(editor.guard() && fresh(true))openItem(item);});
      const missing=unusable.filter(({reason})=>reason==="Needs an estimate").map(({item})=>item);
      if (missing.length&&!editor.active())
        estimateButton=button(target,"Add time estimate",()=>editor.open(missing),"qc-link");
      const other=matches.filter(o=>o!==full);
      if (other.length) section(target,"Other combinations that fit");
      for (const o of other) hint(target,join(o.items)+" · "+o.minutes+" min · "+(room-o.minutes)+" min left");
      if (!matches.length) hint(target,"No complete combination fits. Keep this time free or try a smaller step.");
    };
    gap.oninput=draw;draw();
    let minute=Math.floor(Date.now()/60000);
    refresh(()=>{
      const m=Math.floor(Date.now()/60000);
      if (m!==minute || until && P.freeMinutes(until,new Date())!==last) {minute=m;draw();}
    });
  }

  // A trail references original tasks. Finishing, deleting or replacing a task invalidates its link.
  const trail=raw=>list(raw?.stack).filter(r=>resolve(r));
  const trailLine=value=>P.text(value,4000);
  function focusTask(e,note) {
    if (!P.open(e) || !entries.includes(e)) return;
    close(false);view="today";focusedTask={id:e.id,day:dayKey(),detour:e.created,line:trailLine(note)};
    render();get("focus-task-heading")?.focus();
  }
  const trailSnapshot=()=>savedSnapshot("trail",v=>Array.isArray(v?.stack),null);
  function trailProblem(snapshot,retry){
    hint(body,snapshot.error==="damaged"?"Couldn’t read your saved detour. Nothing was replaced.":
      "Couldn’t load your saved detour. Try again before switching tasks.");
    const row=actions(body);
    main(row,"Retry loading detour",retry);
    if(snapshot.error==="damaged")button(row,"Download detour recovery copy",()=>{
      download(snapshot.raw,"text/plain","quick-capture-detour-recovery.txt");
      message("Recovery download requested. Check your downloads for the file.");
    });
  }
  function trailFresh(snapshot){
    if(!fresh(true))return false;
    const live=trailSnapshot();
    if(live.error)return message("Couldn’t reload your detour. Your edits are still here. Try again before closing.");
    if(live.raw!==snapshot.raw)return message("Changed in another window. Reopen before continuing.");
    return true;
  }
  function storeTrail(snapshot,next){
    return trailFresh(snapshot)&&(write("trail",next)||message("Couldn’t save your detour. Check available storage."));
  }
  function detour(e) {
    const snapshot=trailSnapshot(), raw=snapshot.items, stack=trail(raw), current=resolve(raw?.current);
    sheet("Take a detour","Your priorities stay in place. Return notes stay on this device.");
    if(snapshot.error)return trailProblem(snapshot,()=>detour(e));
    if (current && current!==e && (stack.length || trailLine(raw.current.line)))
      return menu(body,"Review saved detour",label(current),returnPath);
    const next=entries.filter(x=>P.open(x) && x!==e && !stack.some(r=>r.id===x.id));
    if (!next.length) {hint(body,"Save another task in Inbox first.");return;}
    if (timer()) hint(body,"The running timer will keep going. End it or explicitly replace it in Focus.");
    const line=field(body,"Return to this step","text",focusedTask?.line || (current===e&&trailLine(raw.current.line)) || P.checkpoint(e)?.note || firstStepText(e));
    line.maxLength=4000;
    const target=select(body,"Switch to",[["","Choose a task"],...next.map(x=>[x.id,label(x)])]);
    const preview=add(body,"div","qc-results");
    const picked=()=>next.find(x=>x.id===target.value);
    const confirm=main(actions(body),"Save & switch",()=>{
      const chosen=picked();
      if (!chosen || !entries.includes(e)) return message("Choose an open task.",target);
      if (line.value.length>4000) return message("Keep your return note to 4,000 characters or fewer.",line);
      if (storeTrail(snapshot,{stack:[...stack,{...ref(e),line:trailLine(line.value)}],current:ref(chosen)})) focusTask(chosen);
    });
    function showChoice() {
      const chosen=picked();
      confirm.disabled=!chosen;
      preview.replaceChildren();
      if (!chosen) return;
      const note=chosen.text;
      if (note===label(chosen)) callout(preview,note);
      else {
        const full=add(preview,"details","");
        add(full,"summary","","Read full task before switching");
        callout(full,note);
      }
    }
    target.onchange=showChoice;
    showChoice();
  }
  function returnPath() {
    const snapshot=trailSnapshot(), raw=snapshot.items, stack=trail(raw), current=resolve(raw?.current);
    sheet("Return from a detour","Finished or missing tasks are skipped. No priorities will move.");
    if(snapshot.error)return trailProblem(snapshot,returnPath);
    const cue=!stack.length&&current?trailLine(raw.current.line):"";
    if(cue){
      section(body,"Back to "+label(current));
      callout(body,cue);
      const row=actions(body);
      main(row,"Resume task",()=>{if(trailFresh(snapshot))focusTask(current,cue);});
      button(row,"Clear return note",()=>{
        if(!storeTrail(snapshot,null))return;
        const inFocus=focusedTask?.id===current.id&&focusedTask?.detour===current.created;
        if(inFocus&&focusedTask.line===cue)delete focusedTask.line;
        close(false);render();(get("focus-task-heading")??get("heading"))?.focus();
      });
      return;
    }
    if (current && focusedTask?.id!==current.id) menu(body,"Continue detour",label(current),()=>{
      if(trailFresh(snapshot)) focusTask(current,raw.current.line);
    });
    const top=stack.at(-1), target=resolve(top);
    if (target) {
      section(body,"Back to "+label(target));
      if (trailLine(top.line)) callout(body,trailLine(top.line));
      if (stack.length>1) hint(body,"Then "+join(stack.slice(0,-1).reverse().map(resolve)));
      const left=stack.slice(0,-1), row=actions(body);
      main(row,"Resume previous",()=>{
        if (storeTrail(snapshot,left.length||trailLine(top.line)?{stack:left,current:top}:null)) focusTask(target,top.line);
      });
      button(row,"Skip",()=>{
        if (storeTrail(snapshot,{stack:left,current:raw.current})) {render();returnPath();}
      });
    } else hint(body,"No earlier open tasks remain.");
    button(actions(body),"End detour",()=>{if (storeTrail(snapshot,null)) {close();render();}});
  }

  const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,"0")).join("");
  const validSteps=steps=>Array.isArray(steps) && steps.length>0 && steps.length<=40 &&
    steps.every(s=>P.text(s?.text,140) && P.text(s.id,100));
  const templates=raw=>list(raw).filter(t=>P.text(t?.name,80) && validSteps(t.steps) && /^[a-f0-9]{16}$/.test(t.code));
  const runOf=t=>t.run && validSteps(t.run.steps) && Array.isArray(t.run.events) &&
    t.run.events.length<=t.run.steps.length && t.run.events.every(e=>e==="done"||e==="skip") ? t.run : null;
  const unreadableRun=(t,run=runOf(t))=>t.run!=null&&!run;
  function savedSnapshot(key,valid,empty) {
    let raw;
    try {raw=readAuxBytes(key)} catch {return {error:"unavailable"}}
    if(raw===null)return {raw,items:empty};
    try {
      const items=JSON.parse(raw);
      if(valid(items))return {raw,items};
    } catch {}
    return {raw,error:"damaged"};
  }
  const collectionSnapshot=key=>savedSnapshot(key,Array.isArray,[]);
  const returnSnapshot=()=>savedSnapshot("machine",x=>x && !Array.isArray(x) && typeof x.id==="string" &&
    Number.isSafeInteger(x.end) && Math.abs(x.end)<=8640000000000000 && P.minutes(x.reserve),null);
  const pairSnapshot=()=>collectionSnapshot("pairs");
  const deferralSnapshot=()=>savedSnapshot("deferrals",x=>x && typeof x==="object" && !Array.isArray(x) &&
    (x.events===undefined || Array.isArray(x.events)) && (x.quiet===undefined || Array.isArray(x.quiet)),null);
  function storeOptional(key,old,next,snapshot) {
    if (!fresh()) return false;
    const live=snapshot();
    if (live.error) return message("Couldn’t reload saved data. Your edits are still here. Try again before closing.");
    if (live.raw!==old.raw) return message("Changed in another window. Reopen before saving.");
    return write(key,next)||message("Couldn’t save on this device. Check available storage.");
  }
  function optionalProblem(snapshot,name,key,retry) {
    hint(body,snapshot.error==="damaged"?"Couldn’t read "+name+". Nothing was replaced.":
      "Couldn’t load "+name+". Try again before editing.");
    const row=actions(body);
    main(row,"Retry loading",retry);
    if(snapshot.error==="damaged")button(row,"Download recovery copy",()=>{
      download(snapshot.raw,"text/plain","quick-capture-"+key+"-recovery.txt");
      message("Recovery download requested. Check your downloads for the file.");
    });
  }
  const routineSnapshot=()=>collectionSnapshot("routines");
  function storeRoutine(snapshot,next) {
    if(!fresh())return false;
    const live=routineSnapshot();
    if(live.error)return message("Couldn’t reload your routines. Your edits are still here. Try again before closing.");
    if(live.raw!==snapshot.raw)return message("Changed in another window. Reopen before saving.");
    return write("routines",next)||message("Couldn’t save on this device. Check available storage.");
  }
  const activeRoutines=snapshot=>templates(snapshot.items).filter(runOf);
  const runSummary=t=>{const run=runOf(t);return run.events.length+" of "+run.steps.length+" reviewed";};
  function openActiveRoutine(snapshot,back,open){
    if(!fresh(true))return;
    const current=routineSnapshot();
    if(current.error||current.raw!==snapshot.raw){
      back();
      return message("Routine progress changed or is unavailable. Check the updated choices.");
    }
    open();
  }
  function activeRoutineList(back){
    const snapshot=routineSnapshot(),active=activeRoutines(snapshot);
    sheet("Routines in progress","Resume where you left off. No new run starts here.",back);
    if(!active.length)return hint(body,snapshot.error?"Couldn’t load routine progress.":"No routines are in progress.");
    const pageNumber=page();
    for(const t of active){
      menu(body,t.name,runSummary(t),()=>{
        if(pageNumber!==page())return;
        openActiveRoutine(snapshot,back,()=>{
          const list=()=>activeRoutineList(back);
          routine(snapshot,t,list,list);
        });
      });
    }
  }
  function routineCue(host,back){
    const snapshot=routineSnapshot(),active=activeRoutines(snapshot);
    if(!active.length)return null;
    const t=active[0],single=active.length===1,pageNumber=page();
    const cue=menu(host,single?"Resume routine":"Routines in progress · "+active.length,
      single?t.name+" · "+runSummary(t):"Choose a routine to resume",()=>{
       if(pageNumber!==page())return;
       openActiveRoutine(snapshot,back,()=>single?routine(snapshot,t,back,back):activeRoutineList(back));
      });
    cue.id="qc-restart-routine";return cue;
  }
  function routines() {
    const snapshot=routineSnapshot();
    sheet("Routines","One step at a time. Progress stays here. Templates have their own export.",hub);
    if(snapshot.error){
      hint(body,snapshot.error==="damaged"?"Couldn’t read the saved routines. Nothing was replaced.":
        "Couldn’t load routines. Try again before editing.");
      const row=actions(body);
      main(row,"Retry loading routines",routines);
      if(snapshot.error==="damaged")button(row,"Download routine recovery copy",()=>{
        download(snapshot.raw,"text/plain","quick-capture-routines-recovery.txt");
        message("Recovery download requested. Check your downloads for the file.");
      });
      return;
    }
    main(actions(body),"New routine",()=>editRoutine(snapshot));
    for (const t of templates(snapshot.items)) {
      const run=runOf(t);
      menu(body,t.name,run?run.events.length+" of "+run.steps.length+" reviewed · Resume":unreadableRun(t,run)?"Review saved progress":"Start a fresh run",()=>routine(snapshot,t));
    }
    importFile("Import a routine",data=>{
      if (data?.type!=="quick-capture-routine" || data.version!==1 || !P.text(data.name,80) ||
          !Array.isArray(data.steps) || !data.steps.length || data.steps.length>40 ||
          !data.steps.every(s=>P.text(s,140) && !/[\r\n]/.test(s))) throw Error();
      editRoutine(snapshot,null,data);
    });
  }
  function editRoutine(snapshot,t,data) {
    sheet(t?"Edit routine":data?"Review routine":"New routine","One step per line, up to 40 steps of 140 characters. Edits apply to the next run.",routines);
    const name=field(body,"Routine name","text",t?.name||data?.name||"",80);
    const lines=field(body,"Steps","textarea",t?.steps.map(s=>s.text).join("\n")||data?.steps.join("\n")||"",5640);
    lines.rows=6;
    main(actions(body),"Save routine",()=>{
      const parts=lines.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      const steps=parts.map((text,i)=>({text,id:t?.steps[i]?.text===text?t.steps[i].id:newId()}));
      if (!P.text(name.value,80)||!validSteps(steps)) return message("Name the routine and check each step.");
      const value={...t,name:name.value.trim(),code:t?.code||token(),steps};
      if (storeRoutine(snapshot,t?snapshot.items.map(x=>x===t?value:x):[value,...snapshot.items])) routines();
    });
    if (t) {
      const remove=check(body,"Also erase any current run",false);
      button(body,"Delete routine",()=>{
        if (!remove.checked) return message("Confirm removal of this routine and its progress.",remove);
        if (storeRoutine(snapshot,snapshot.items.filter(x=>x!==t))) routines();
      },"qc-link");
    }
  }
  function routine(snapshot,t,back=routines,afterRun=routines) {
    const run=runOf(t);
    sheet(t.name,run?"A running checklist uses the steps it started with.":"Ready when you are.",back);
    const change=next=>{
      const update={...t,run:next};
      const updated=snapshot.items.map(x=>x===t?update:x);
      if (storeRoutine(snapshot,updated)) next?routine({raw:JSON.stringify(updated),items:updated},update,back,afterRun):afterRun();
    };
    if (unreadableRun(t,run)) {
      const recoveryPage=page();
      hint(body,"Couldn’t read the saved progress. The routine and its saved steps haven’t changed.");
      const recover=actions(body);
      button(recover,"Download progress recovery copy",()=>{
        if(page()!==recoveryPage)return;
        download(JSON.stringify(t,null,2),"application/json","quick-capture-routine-progress-recovery.json");
        message("Recovery download requested. Check your downloads before clearing.");
      });
      const clear=check(body,"Clear only this routine’s unreadable progress",false);
      button(actions(body),"Clear unreadable progress",()=>{
        if(page()!==recoveryPage)return;
        if(!clear.checked)return message("Confirm you want to clear only this routine’s unreadable progress.",clear);
        change(null);
      });
      return;
    }
    if (!run) {
      for (const [i,s] of t.steps.entries()) hint(body,(i+1)+". "+s.text);
      main(actions(body),"Start routine",()=>change({steps:t.steps,events:[]}));
    } else {
      const i=run.events.length, step=run.steps[i], row=add(body,"div","qc-resume");
      add(row,"div","qc-label",i+" of "+run.steps.length+" reviewed · "+run.events.filter(e=>e==="skip").length+" skipped");
      callout(row,step?.text||"You’ve reached the end.");
      const controls=actions(row);
      if (step) {
        main(controls,"Step done",()=>change({...run,events:[...run.events,"done"]}));
        button(controls,"Skip step",()=>change({...run,events:[...run.events,"skip"]}));
      } else main(controls,"Finish routine",()=>change(null));
      if (i) button(controls,"Back one step",()=>change({...run,events:run.events.slice(0,-1)}));
      if (step) button(body,"End run early",()=>{
        sheet("End this run?","This clears progress and keeps the template.",()=>routine(snapshot,t,back,afterRun));
        main(actions(body),"Clear this run",()=>change(null));
      },"qc-link");
    }
    const row=actions(body);
    button(row,"Scan a place",()=>placeCode(snapshot,t));
    button(row,"Edit routine",()=>editRoutine(snapshot,t));
    button(row,"Export routine",()=>download(JSON.stringify({type:"quick-capture-routine",version:1,name:t.name,steps:t.steps.map(s=>s.text)},null,2),"application/json","quick-capture-routine.json"));
  }

  function more(e,returnToWorkspace=false) {
    sheet("Work on this task",label(e),taskMenu(e));
    const workspaceRow=menu(body,"Open my workspace","Link, starting point and a reference",()=>workspace(e));
    menu(body,"Progress by units","Count pages, sections or other units",()=>units(e));
    menu(body,"Next time we talk","Link this task to a conversation",()=>person(e));
    menu(body,"Transfer one task","Review a file to continue on another device",()=>transfer(e));
    menu(body,"Work backward","Find the latest start for each linked step",()=>backward(e));
    menu(body,"While I wait","Set a return time or allow interruptions",()=>waiting(e));
    if (returnToWorkspace) restoreMenuRow(workspaceRow);
  }
  function shift(e) {
    const day=shownDate(e), d=e.departure, prior=P.trip(day,d);
    if (!prior) return departure(e);
    sheet("What if my shift moves?",label(e)+" · "+humanDate(day)+". Preview changes before applying them.",taskMenu(e));
    const a=add(body,"div","qc-pair"), b=add(body,"div","qc-pair");
    const at=field(a,"New arrival","time",d.at);
    const travel=field(a,"New travel minutes","number",d.travel,1440);
    const prep=field(b,"Getting ready","number",d.prep,1440);
    const buffer=field(b,"Spare minutes","number",d.buffer,1440);
    const gap=field(body,"Minutes between tasks","number",3,1440);
    const preview=add(body,"div","qc-results");preview.setAttribute("aria-live","polite");
    const readPlan=()=>({at:at.value,travel:numeric(travel),prep:numeric(prep),buffer:numeric(buffer)});
    let reviewed="";
    function draw() {
      preview.replaceChildren();
      const candidate=P.trip(day,readPlan()), now=new Date();
      if (!candidate || !P.minutes(numeric(gap))) return hint(preview,"Check your time and minutes.");
      const sets=[];
      for (const [name,trip] of [["Saved",prior],["Proposed",candidate]]) {
        section(preview,name);
        hint(preview,"Get ready "+fmt(trip.prepare)+"\nLeave "+fmt(trip.leave)+"\nArrive "+fmt(trip.arrive));
        const room=P.freeMinutes(trip.prepare,now);
        if (room===null) {hint(preview,"Check Today’s tasks within 24 hours of preparation.");sets.push(null);continue;}
        const result=priorityOptions(P,priorities(),entries,room,numeric(gap),now);
        const chosen=result.matches[0]?.items||[];
        sets.push(chosen);
        callout(preview,room+" min before prep · "+(chosen.length?join(chosen):"No complete priority fits"));
        for (const {item,reason} of result.unusable) hint(preview,label(item)+" · "+reason);
      }
      if (sets.every(Boolean)) {
        const lost=sets[0].filter(x=>!sets[1].includes(x)), gained=sets[1].filter(x=>!sets[0].includes(x));
        if (lost.length) callout(preview,"Loses a slot · "+join(lost));
        if (gained.length) hint(preview,"Gains a slot · "+join(gained));
        if (!lost.length && !gained.length) hint(preview,"Same tasks in both previews.");
      }
      reviewed=fingerprint([readPlan(),gap.value,Math.floor((+now-1)/60000)]);
      return true;
    }
    for (const f of [at,travel,prep,buffer,gap]) f.oninput=draw;
    draw();
    hint(body,"Uses Today’s order with the most tasks that fit before this event. Check other commitments yourself. Calendar copies and deadlines stay unchanged."+(e.repeatYearly?" Applies to future years too.":""));
    const row=actions(body);
    main(row,"Apply to this event",()=>{
      const previous=reviewed;
      if (!draw() || previous!==reviewed) return message("Check the refreshed comparison before applying.");
      patch(e,{departure:readPlan()},"Departure changed. Update any calendar copies separately.");
    });
    button(row,"Cancel",()=>close());
  }
  function backward(e) {
    sheet("Work backward",label(e)+" · Follow one prerequisite chain. Estimates include any larger closing allowance.",()=>more(e));
    const due=add(body,"div","qc-pair");
    const day=field(due,"Finish by","date",e.due||tomorrowKey());
    const at=field(due,"Finish time","time","17:00");
    const periods=add(body,"div",""), windows=[];
    const out=add(body,"div","qc-results");out.setAttribute("aria-live","polite");
    const clear=()=>out.replaceChildren();
    day.oninput=at.oninput=clear;
    function period(value) {
      if (windows.length>=32) return message("Use up to 32 periods.");
      const wrap=add(periods,"div","qc-part");
      const date=field(wrap,"Work day","date",value);
      const pair=add(wrap,"div","qc-pair");
      const start=field(pair,"Available from","time","09:00"), end=field(pair,"Until","time","17:00");
      start.oninput=end.oninput=date.oninput=clear;
      const item={date,start,end};windows.push(item);
      button(wrap,"Remove period",()=>{windows.splice(windows.indexOf(item),1);wrap.remove();clear();},"qc-link");
      clear();
    }
    period(day.value);
    const row=actions(body);
    button(row,"Add a period",()=>period(windows.at(-1)?.date.value||day.value));
    main(row,"Find latest starts",()=>{
      clear();if (!fresh()) return;
      const result=latestStarts(P,entries,e,P.local(day.value,at.value),
        windows.map(w=>[P.local(w.date.value,w.start.value),P.local(w.date.value,w.end.value)]),new Date());
      if (result.error) return callout(out,(result.item?label(result.item)+" · ":"")+result.error);
      for (const r of result.rows) callout(out,label(r.item)+"\n"+fmt(r.start)+" → "+fmt(r.end));
      hint(out,result.free+" min unused within these periods. No breaks added. Deadlines and priorities unchanged.");
    });
    body.append(out);
    hint(body,"Each step needs a continuous block. Enter separate local periods for different days. Past time is excluded.");
  }
  function returnJob(raw) {
    return raw && Number.isSafeInteger(raw.end) && Math.abs(raw.end)<=8640000000000000 && P.minutes(raw.reserve)
      ?resolve(raw):null;
  }
  let waitBanner;
  function banner(root) {
    waitBanner=null;
    const snapshot=returnSnapshot(), raw=snapshot.items, e=returnJob(raw);
    if (!e) return;
    const panel=add(root,"div","qc-resume"), title=add(panel,"div","qc-label");
    title.setAttribute("role","status");
    menu(panel,label(e),P.text(raw.note)||"Check the result yourself",()=>checkWait(snapshot,e));
    waitBanner={title,end:raw.end};updateWait();
  }
  function updateWait() {
    if (!waitBanner) return false;
    const {title,end}=waitBanner, now=Date.now();
    const s=(now>=end?"Time to check · ":"Return by ")+fmt(new Date(end));
    if (s!==title.textContent) title.textContent=s;
    return end>now;
  }
  function waiting(e) {
    const snapshot=returnSnapshot(), raw=snapshot.items, prior=returnJob(raw);
    sheet("While I wait",label(e)+" · A return time is independent of the Focus timer. No background alarm.",()=>more(e));
    if (snapshot.error) optionalProblem(snapshot,"the saved return time","return-time",()=>waiting(e));
    else {
      if (prior) menu(body,"Current return",label(prior)+" · "+fmt(new Date(raw.end)),()=>checkWait(snapshot,prior));
      const row=add(body,"div","qc-pair"), later=new Date(Date.now()+15*60000);
      const date=field(row,"Return day","date",dayKey(later)), time=field(row,"Return time","time",clockOf(later));
      const reserve=field(body,"Reserve minutes to return","number",2,1440);
      const note=field(body,"What should you check?");
      const replace=prior && check(body,"Replace the current return time",false);
      main(actions(body),"Set return time",()=>{
        const when=P.local(date.value,time.value), count=P.freeMinutes(when,new Date());
        if (!when || !count || !P.minutes(numeric(reserve)) || numeric(reserve)>count)
          return message("Choose a time in the next 24 hours and a reserve that fits.");
        if (replace && !replace.checked) return message("Confirm replacement first.",replace);
        const value={...ref(e),end:+when,reserve:numeric(reserve),note:note.value.trim()};
        if (storeOptional("machine",snapshot,value,returnSnapshot)) {render();checkWait({raw:fingerprint(value),items:value},e);}
      });
    }
    section(body,"Suggest this task during other waits?");
    hint(body,"Only allow work you can safely stop at any moment.");
    button(body,e.interruptible===true?"Stop suggesting this task":"Allow interruptions",()=>
      patch(e,{interruptible:e.interruptible===true?undefined:true},"Wait suggestions updated."));
  }
  function checkWait(snapshot,e) {
    const raw=snapshot.items;
    sheet("Check back",fmt(new Date(raw.end))+" · "+(P.text(raw.note)||"Check the result yourself."),()=>waiting(e));
    menu(body,"Open original",label(e),()=>openItem(e));
    const result=add(body,"div","qc-results");
    let last;
    const current=()=>{const live=returnSnapshot();return !live.error && live.raw===snapshot.raw && fresh();};
    function draw() {
      result.replaceChildren();last=P.freeMinutes(new Date(raw.end),new Date());
      if (!current()) return hint(result,"Reopen to see the current wait.");
      if (!last || last<=raw.reserve) return callout(result,"Return to the original job. Nothing has been marked done.");
      const graph=P.graph(entries), gap=P.gap(entries.filter(x=>x!==e && x.interruptible===true && !reviewWaiting(x)),
        last,raw.reserve,x=>graph.state(x));
      hint(result,gap.room+" min free · Leave the break free or choose work you can interrupt.");
      for (const x of gap.fits) menu(result,label(x),P.allowance(x)+" min",()=>{
        if (P.freeMinutes(new Date(raw.end),new Date())!==last || !current()) return draw();
        focusTask(x);
      });
      button(result,"Make a return reminder",()=>current()?reminder(e,new Date(raw.end)):draw());
    }
    draw();refresh(()=>{if (last!==P.freeMinutes(new Date(raw.end),new Date())) draw();});
    button(actions(body),"Clear return time",()=>{if (storeOptional("machine",snapshot,null,returnSnapshot)) {close();render();}});
  }

  function workspace(e,{back=()=>more(e,true),after}={}) {
    const link=safeLink(e.workspace?.link), line=P.text(e.workspace?.line);
    const notes=entries.filter(x=>x.bucket==="ideas" && !x.done);
    sheet("Open my workspace","Use a public or private HTTPS address you trust. Avoid sign-in links and secrets. Links and instructions are included in backups."+(e.weeklyRepeat||e.monthlyRepeatDay!==undefined?" The next repeat keeps this workspace.":""),back);
    const url=field(body,"Working link","url",link?.href||"");url.maxLength=2048;
    const place=field(body,"Where to start","textarea",line);
    const prior=typeof e.workspace?.noteId==="string"?e.workspace.noteId:"";
    const unavailable=prior&&!notes.some(x=>x.id===prior);
    const note=select(body,"Reference", [["","None"],...(unavailable?[[prior,"Keep unavailable reference"]]:[]),...notes.map(x=>[x.id,label(x)])],prior);
    const preview=add(body,"details","qc-remember");preview.id="qc-workspace-reference-preview";
    add(preview,"summary","","Read selected reference");
    const quote=add(preview,"p","qc-quote");
    const missing=hint(body,"The saved reference is archived or unavailable. Choose None to remove it.");
    const showReference=()=>{
      const selected=notes.find(x=>x.id===note.value);
      preview.hidden=!selected;quote.textContent=selected?.text??"";
      missing.hidden=!(unavailable&&note.value===prior);
    };
    note.onchange=showReference;showReference();
    const host=hint(body,"");
    url.oninput=()=>{host.textContent=url.value?(safeLink(url.value)?.host||"Use an HTTPS address without credentials."):"";};
    url.oninput();
    main(actions(body),"Save workspace",()=>{
      const value=safeLink(url.value);
      if (url.value.trim() && !value) return message("Check the HTTPS link.",url);
      const fields={line:place.value.trim(),link:value?.href||"",noteId:note.value};
      patch(e,{workspace:Object.values(fields).some(Boolean)?fields:undefined},"Workspace saved.",after);
    });
    if (e.workspace) button(body,"Clear workspace",()=>patch(e,{workspace:undefined},"Workspace cleared.",after),"qc-link");
  }
  function showWorkspace(card,e) {
    const w=e.workspace, url=safeLink(w?.link), line=P.text(w?.line), note=w?.noteId && find(w.noteId);
    const hasReference=typeof w?.noteId==="string"&&Boolean(w.noteId);
    if (!line && !url && !hasReference) return;
    const box=add(card,"div","qc-resume");
    add(box,"div","qc-label","Workspace");
    if (line) callout(box,line);
    if (note?.bucket==="ideas" && !note.done) {
      const panel=add(box,"details","qc-remember");
      add(panel,"summary","","Reference · "+label(note));
      add(panel,"p","qc-quote",note.text);
    } else if (hasReference) hint(box,"Reference is archived or unavailable.");
    const row=actions(box);
    const returnToFocus=()=> (get("qc-edit-focus-workspace")??get("focus-task-heading"))?.focus({preventScroll:true});
    if (url) {
      const a=add(row,"a","qc-button","Open "+url.host);
      a.href=url.href;a.target="_blank";a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";
    }
    if (line) button(row,"Copy location",async()=>{
      try {await navigator.clipboard.writeText(line);announce("Location copied.");}
      catch {
        if (focusedTask?.id!==e.id) return;
        sheet("Copy location","Select the text and use Copy.");
        const f=field(body,"Location","textarea",line);f.readOnly=true;f.focus();f.select();
      }
    });
    button(row,"Edit workspace",()=>{
      if (!entries.includes(e)||focusedTask?.id!==e.id) return;
      workspace(e,{back:()=>{close(false);returnToFocus();},after:returnToFocus});
    },"qc-link","edit-focus-workspace");
  }
  function units(e) {
    const p=unitValue(e.units);
    sheet("Progress by units",label(e)+" · Keep one task. Finish it separately when ready.",()=>more(e));
    const name=field(body,"Unit, such as page","text",p?.name||"",32);
    const pair=add(body,"div","qc-pair");
    const count=field(pair,"Finished","number",p?.count||0,1000000);
    const total=field(pair,"Total","number",p?.total??"",1000000);
    main(actions(body),"Save progress",()=>{
      const value=unitValue({name:name.value,total:numeric(total),count:numeric(count)});
      if (!value) return message("Name the unit and use whole numbers. Finished cannot exceed the total.");
      patch(e,{units:{...value,previous:p||undefined}},"Progress saved.");
    });
    if (p) button(body,"Clear progress",()=>patch(e,{units:undefined},"Progress cleared."),"qc-link");
  }
  function progress(card,e) {
    const p=unitValue(e.units);if (!p) return;
    const box=add(card,"div","qc-resume"), done=p.count===p.total;
    add(box,"div","qc-label",p.count+" of "+p.total+" complete");
    const meter=add(box,"progress","qc-meter");meter.max=p.total;meter.value=p.count;
    meter.setAttribute("aria-label",p.name+" completed");
    hint(box,done?"All counted. Choose Mark done when ready.":"Next · "+p.name+" "+(p.count+1));
    const row=actions(box);
    const saveCount=value=>{
      if (!entries.includes(e) || focusedTask?.id!==e.id) return;
      if (update(e.id,{units:value},"Progress saved.",null,"Couldn’t update progress.")) (get("qc-increment")||get("focus-task-heading"))?.focus();
    };
    if (!done) button(row,"+1 "+p.name,()=>saveCount({...p,count:p.count+1,previous:p}),"","increment");
    const old=unitValue(e.units.previous);
    if (old) button(row,"Undo count",()=>saveCount(old));
    button(row,"Edit total",()=>units(e),"qc-link");
  }

  function utilities(returnTo=null) {
    sheet("More tools","Use one tool at a time. Everything here works locally.",()=>hub("more"));
    const options=[
      ["import","Import one task","Review a file from another device",receive],
      ["choose","Choose between two","Narrow up to four next actions",choose],
      ["duplicates","I already wrote this","Compare captures before linking",duplicates],
      ["setbacks","What keeps getting in the way?","Optional deferral review",()=>setbacks(()=>utilities("setbacks"))],
      ["people","Next time we talk","Group topics by the name you choose",people],
      ["where","Where I left it","Record or find an object",locations]
    ];
    let target;
    for(const [id,title,description,open] of options) {
      const row=menu(body,title,description,open);
      if(returnTo===id)target=row;
    }
    restoreMenuRow(target);
  }
  function placeCode(snapshot,t) {
    sheet("Scan a place",t.name+" · Save the image to print a label. Scanning opens this routine only when this browser knows it.",()=>routine(snapshot,t));
    const base=new URL("./",window.location.href);
    base.hash="routine-"+t.code;
    const svg=typeof routineSVG==="function" && routineSVG(base.href);
    if (svg && base.protocol==="https:") {
      const image=add(body,"img","qc-code");
      image.alt="Routine QR code for "+t.name;
      image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
      main(actions(body),"Save printable QR",()=>download(svg,"image/svg+xml","quick-capture-routine.svg"));
    } else hint(body,"Use the named routine in the app. This address cannot be printed as a short secure code.");
    const address=field(body,"Routine address","text",base.href,2048);address.readOnly=true;
    hint(body,"The address contains a random code. If Safari and your Home Screen app use different storage, choose Routines in the app that has your list. A new import has its own code.");
  }
  function scan() {
    const hash=window.location?.hash||"";
    if (!hash.startsWith("#routine-") || get("qc-dialog").open) return;
    const snapshot=routineSnapshot();
    if(snapshot.error){routines();return;}
    const t=templates(snapshot.items).find(x=>hash==="#routine-"+x.code);
    if (t) routine(snapshot,t);
    else {routines();message("This browser doesn’t recognize that code. Choose a local routine.");}
  }
  function setup() {
    window.addEventListener("hashchange",scan);
    scan();
  }

  const normalize=s=>s.trim().replace(/\s+/g," ").normalize("NFC").toLocaleLowerCase();
  const roles=["Ask","I promised","Waiting"];
  const topic=e=>P.open(e) && P.text(e.talk?.name,60) && roles.includes(e.talk.role)?e.talk:null;
  function person(e) {
    const t=topic(e);
    sheet("Next time we talk",label(e)+" · Choose a name or nickname. This label will be included in task backups. No contacts are accessed.",()=>more(e));
    const name=field(body,"Name or nickname","text",t?.name||"",60);
    const role=select(body,"Topic",roles.map(r=>[r,r]),t?.role);
    const matches=hint(body,"");
    name.oninput=()=>{
      const count=entries.filter(x=>x!==e && topic(x) && normalize(topic(x).name)===normalize(name.value)).length;
      matches.textContent=count?"Saving will group this with "+count+" other topic"+(count===1?".":"s."):"";
    };
    name.oninput();
    main(actions(body),"Save topic",()=>{
      const alias=P.text(name.value,60);
      if (!alias) return message("Enter a name you will recognize.",name);
      const discussed=!!t && normalize(t.name)===normalize(alias) && t.role===role.value && t.discussed===true;
      patch(e,{talk:{name:alias,role:role.value,discussed}},"Topic saved.",()=>conversation(alias));
    });
    if (t) button(body,"Remove topic",()=>patch(e,{talk:undefined},"Topic removed. Task kept."),"qc-link");
  }
  function people() {
    sheet("Next time we talk","Use Task tools → Work on this task to add a topic. Discussing a topic leaves the task open.",()=>utilities("people"));
    const groups=new Map();
    for (const e of entries.filter(topic)) {
      const key=normalize(e.talk.name);
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(e);
    }
    if (!groups.size) hint(body,"No conversations yet.");
    for (const items of groups.values()) {
      const name=items[0].talk.name;
      menu(body,name,items.filter(e=>e.talk.discussed!==true).length+" to discuss",()=>conversation(name));
    }
  }
  function conversation(name) {
    sheet(name,"These topics stay on this device unless exported. Open a task to finish it.",people);
    for (const role of roles) {
      const items=entries.filter(e=>topic(e)?.role===role && normalize(e.talk.name)===normalize(name));
      if (!items.length) continue;
      section(body,role);
      for (const e of items) {
        const done=e.talk.discussed===true;
        itemButton(body,e,[done?"Discussed":"To discuss",e.due?"Due "+humanDate(e.due):""].filter(Boolean).join(" · "));
        button(body,done?"Discuss again":"Mark discussed",()=>patch(e,{talk:{...e.talk,discussed:!done}},
          "Conversation updated. Task kept open.",()=>conversation(name)),"qc-link");
      }
    }
  }

  const knownObjects=raw=>list(raw).filter(o=>P.text(o?.name,80) && P.text(o.place) &&
    Number.isSafeInteger(o.at) && Math.abs(o.at)<=8640000000000000);
  const matchesObject=(o,words)=>{
    const s=searchKey([o.name,P.text(o.alias,120),o.place].join(" "));
    return words.every(w=>s.includes(w));
  };
  function objectList(host,snapshot,words) {
    const items=knownObjects(snapshot.items).filter(x=>matchesObject(x,words)).sort((a,b)=>b.at-a.at);
    if (items.length) section(host,"Last recorded");
    for (const o of items) menu(host,o.name,o.place+" · "+fmt(new Date(o.at)),()=>editObject(snapshot,o));
    return items.length;
  }
  function searchLocations(host,words) {
    const snapshot=collectionSnapshot("objects");
    if(snapshot.error){hint(host,"Object records couldn’t be checked. Open Where I left it to retry.");return 0;}
    return objectList(host,snapshot,words);
  }
  function locations() {
    const snapshot=collectionSnapshot("objects");
    sheet("Where I left it","Save the last place you remember. These entries stay on this device, outside task backups.",()=>utilities("where"));
    if(snapshot.error){
      hint(body,snapshot.error==="damaged"?"Couldn’t read the saved object records. Nothing was replaced.":
        "Couldn’t load object records. Try again before editing.");
      const row=actions(body);
      main(row,"Retry loading objects",locations);
      if(snapshot.error==="damaged")button(row,"Download object recovery copy",()=>{
        download(snapshot.raw,"text/plain","quick-capture-objects-recovery.txt");
        message("Recovery download requested. Check your downloads for the file.");
      });
      return;
    }
    main(actions(body),"Record an object",()=>editObject(snapshot));
    const query=field(body,"Find an object","search");
    const results=add(body,"div","qc-results");
    query.oninput=()=>{
      results.replaceChildren();
      if (!objectList(results,snapshot,searchKey(query.value).trim().split(/\s+/))) hint(results,"No matching records.");
    };
    query.oninput();
  }
  function editObject(snapshot,o) {
    const records=snapshot.items;
    sheet(o?.name||"Record an object","Similar names stay separate. To update an object, open its existing record.",locations);
    if (o) callout(body,"Last recorded · "+fmt(new Date(o.at))+"\n"+o.place);
    const name=field(body,"Object","text",o?.name||"",80), place=field(body,"Last location","text",o?.place||"");
    const alias=field(body,"Other names (optional)","text",P.text(o?.alias,120),120);
    const source=routineSnapshot(), options=templates(source.items), selected=options.find(t=>t.code===o?.routine);
    const unresolved=!selected&&typeof o?.routine==="string"?o.routine:"";
    const choices=[["",source.error?"Routines unavailable":"None"],...options.map(t=>[t.code,t.name])];
    if(unresolved)choices.push([unresolved,"Current routine unavailable"]);
    const related=select(body,"Linked routine",choices,selected?.code||unresolved);
    if(source.error){related.disabled=true;hint(body,"Your current routine link will stay unchanged.");}
    else if(unresolved)hint(body,"The current routine isn’t listed. Keep the link or choose a different option.");
    if (selected) button(body,"Open "+selected.name,()=>routine(source,selected),"qc-link");
    function saveObjects(next) {
      if(!fresh())return;
      const live=collectionSnapshot("objects");
      if(live.error)return message("Couldn’t reload your object records. Your edits are still here. Try again before closing.");
      if(live.raw!==snapshot.raw)return message("Changed in another window. Reopen before saving.");
      if(!write("objects",next))return message("Couldn’t save on this device. Check available storage. Your edits are still here.");
      render();locations();
    }
    const row=actions(body);
    main(row,"Save location",()=>{
      if (!name.value.trim() || !place.value.trim()) return message("Enter both object and location.");
      const value={name:name.value.trim(),place:place.value.trim(),alias:alias.value.trim(),at:Date.now(),routine:source.error?o?.routine||"":related.value};
      if (o) value.previous={...o,previous:undefined};
      saveObjects(o?records.map(x=>x===o?value:x):[value,...records]);
    });
    if (o && knownObjects([o.previous]).length) button(row,"Undo location",()=>saveObjects(records.map(x=>x===o?o.previous:x)));
    if (o) button(body,"Clear record",()=>{
      const confirm=actions(body);
      main(confirm,"Confirm removal",()=>saveObjects(records.filter(x=>x!==o)));
    },"qc-link");
  }

  function choose(selectedBefore=null) {
    sheet("Choose between two","Select two to four options. Up to three comparisons. Plans change only when you confirm.",()=>utilities("choose"));
    const graph=P.graph(entries), held=[], choices=[];
    const candidates=entries.filter(P.open).sort((a,b)=>(a.due||"z").localeCompare(b.due||"z"));
    const titleCounts=new Map(), optionNumber=new Map();
    const sameTitle=e=>label(e).toLocaleLowerCase();
    for(const e of candidates)titleCounts.set(sameTitle(e),(titleCounts.get(sameTitle(e))||0)+1);
    let ordinal=0;
    for(const e of candidates)if(titleCounts.get(sameTitle(e))>1)optionNumber.set(e,++ordinal);
    const named=e=>optionNumber.has(e)?"Option "+optionNumber.get(e)+" · "+label(e):label(e);
    function note(e,shortlist=false) {
      const n=optionNumber.get(e);
      if(shortlist&&!n || !n&&e.text.trim()===label(e))return;
      const panel=add(body,"details","qc-remember");
      add(panel,"summary","",n?"Read full text for option "+n:"Read full text · "+label(e));
      panel.ontoggle=()=>{
        if(!panel.open)return;
        panel.ontoggle=null;
        add(panel,"p","qc-quote",e.text);
      };
    }
    const overdue=candidates.filter(e=>e.due && e.due<dayKey());
    const details=e=>[e.due?(e.due<dayKey()?"Overdue ":"Due ")+humanDate(e.due):"",
      P.allowance(e)?P.allowance(e)+" min":"",P.opportunity(e)?"Closes "+fmt(P.opportunity(e).end):"",
      isPriorityOn(e,dayKey())?"On Today":""].filter(Boolean).join(" · ");
    for (const e of candidates) {
      const block=graph.state(e);
      const reason=reviewWaiting(e)?"Set aside":P.waiting(e)?"Waiting":block?block.warning||"Needs "+label(block.previous):
        e.windowEnd && (!P.opportunity(e) || +P.opportunity(e).end<Date.now()+(P.allowance(e)||e.windowEnd.cost)*60000)?"Review closing time":"";
      if (reason) held.push([e,reason]);
      else {
        choices.push([e,check(body,[named(e),details(e)].filter(Boolean).join(" · "),selectedBefore?.has(e))]);
        note(e,true);
      }
    }
    const launch=main(actions(body),"Compare choices",()=>{
      const selected=choices.filter(([,f])=>f.checked).map(([e])=>e);
      if (selected.length<2 || selected.length>4) return message("Choose two, three or four tasks.");
      if (fresh(true)) compare(selected,1,()=>choose(new Set(selected)));
    });
    if (held.length) section(body,"Waiting or blocked");
    for (const [e,reason] of held) itemButton(body,e,reason+" · "+details(e));
    if(selectedBefore)restoreMenuRow(launch);
    function compare(pool,round,returnShortlist) {
      if (!fresh()) return;
      sheet(pool.length>=2?"Which comes first?":"Your choice","You can stop here and keep your plan.",returnShortlist);
      if (overdue.length) hint(body,"Overdue · "+overdue.map(label).join(" · "));
      if (pool.length>=2) {
        section(body,"Comparison "+round+" of up to 3");
        for (const e of pool.slice(0,2)) {
          menu(body,named(e),[firstStepText(e),details(e)].filter(Boolean).join(" · "),()=>compare([e,...pool.slice(2)],round+1,returnShortlist));
          note(e);
        }
        button(actions(body),"Skip both",()=>compare(pool.slice(2),round+1,returnShortlist));
      } else if (pool.length) {
        const e=pool[0], today=dayKey(), active=prioritiesOn(today), full=todayIsFull(today);
        itemButton(body,e,details(e));
        note(e);
        if (!isPriorityOn(e,today)) {
          const replacement=full && select(body,"Remove from Today",[["","Choose a priority"],...active.map(x=>[x.id,label(x)])],"");
          main(actions(body),full?"Confirm swap":"Add to Today",()=>{
            if (!fresh()) return;
            const remove=full && active.find(x=>x.id===replacement.value);
            if (full && !remove) return message("Choose what to remove first.",replacement);
            const changes=addPlan(e,today,today);
            if (!changes) return message("Two dates are already planned. Review the original task.");
            if (remove) Object.assign(changes,rankPatch({...e,...changes},today,rankOn(remove,today)));
            const next=entries.map(x=>x===e?{...x,...changes}:x===remove?{...x,...removePlan(x,today)}:x);
            if (priorityCount(today,next)>MAX_PRIORITIES) return message("Review the full Today list first.");
            commit(next,full?"Swapped priorities. Both tasks are saved.":"Added to Today.");
          });
        }
      } else hint(body,"No choice made.");
      button(actions(body),"See all choices",returnShortlist);
      button(actions(body),"Stop comparing",()=>close(),"qc-link");
    }
  }

  const keyFor=(a,b)=>fingerprint([fingerprint(ref(a)),fingerprint(ref(b))].sort());
  function duplicates() {
    const snapshot=pairSnapshot(), raw=snapshot.items, items=entries.filter(P.open).sort((a,b)=>b.created-a.created);
    const pairs=list(raw).filter(r=>resolve(r?.a) && resolve(r?.b));
    const decided=new Set(pairs.map(p=>keyFor(resolve(p.a),resolve(p.b))));
    sheet("I already wrote this","Compare open captures. Grouping keeps both originals, deadlines and goals. These links stay on this device.",()=>utilities("duplicates"));
    if (snapshot.error) return optionalProblem(snapshot,"saved capture groups","capture-groups",duplicates);
    if (items.length<2) return hint(body,"Save at least two open tasks to compare.");
    const pick=items.map(e=>[e.id,label(e)+(e.due?" · "+humanDate(e.due):"")]);
    const left=select(body,"First capture",pick), right=select(body,"Other capture",pick,items[1].id);
    button(actions(body),"Compare manually",()=>{
      const a=find(left.value), b=find(right.value);
      if (!a || !b || a===b) return message("Choose two different entries.");
      const pair=pairs.find(p=>keyFor(resolve(p.a),resolve(p.b))===keyFor(a,b));
      inspect(a,b,"Selected by you",pair);
    });
    for (const [status,title] of [["linked","Linked pairs"],["apart","Kept separate"]]) {
      const matches=pairs.filter(p=>p.status===status);
      if (matches.length) section(body,title);
      for (const p of matches) {
        const a=resolve(p.a), b=resolve(p.b);
        menu(body,P.text(p.heading,120)||label(a),label(a)+" · "+label(b),()=>inspect(a,b,"Reviewed by you",p));
      }
    }
    section(body,"Possible repeats");
    const alias=field(body,"Words that mean the same (optional)","text","",120);
    alias.placeholder="garage, shop";
    const results=add(body,"div","qc-results");
    const recent=items.slice(0,80);
    function draw() {
      results.replaceChildren();
      const aliases=alias.value.split(",").map(s=>searchKey(s.trim())).filter(Boolean);
      const words=recent.map(e=>{
        let text=searchKey(e.text);
        if (aliases.length>1) for (const a of aliases) text=text.split(a).join(aliases[0]);
        return new Set(text.match(/[\p{L}\p{N}]+/gu)||[]);
      });
      let count=0;
      for (let i=0;i<recent.length && count<12;i++) for (let j=i+1;j<recent.length && count<12;j++) {
        const a=recent[i],b=recent[j];
        if (decided.has(keyFor(a,b))) continue;
        const shared=[...words[i]].filter(w=>words[j].has(w));
        if (!shared.length || shared.length/Math.max(words[i].size,words[j].size)<0.6) continue;
        const why="Shared words · "+shared.slice(0,4).join(", ")+(aliases.length>1?" · Using your aliases":"");
        menu(results,label(a)+" / "+label(b),why,()=>inspect(a,b,why));
        count++;
      }
      hint(results,count?"Up to 12 suggestions from the 80 most recent tasks.":"No suggestions from the last 80 tasks. Try comparing manually.");
    }
    alias.oninput=draw;draw();
    function inspect(a,b,reason,pair) {
      sheet("Compare captures",reason,duplicates);
      const grid=add(body,"div","qc-pair qc-compare");
      for (const e of [a,b]) {
        const card=add(grid,"div","qc-resume");
        add(card,"p","qc-quote",e.text);
        hint(card,"Saved "+fmt(new Date(e.created)));
        hint(card,e.due?"Due "+humanDate(e.due):"No deadline");
        if (e.goalId) hint(card,"Goal · "+(find(e.goalId)?label(find(e.goalId)):"Missing goal"));
        if (repeatName(e)||e.seriesId) hint(card,"Separate occurrence · "+(repeatName(e)||"Series"));
        button(card,"Open original",()=>openItem(e),"qc-link");
      }
      const heading=field(body,"Group heading","text",P.text(pair?.heading,120)||label(a),120);
      const row=actions(body);
      function apply(status) {
        const rest=list(raw).filter(p=>p!==pair);
        if (status==="linked" && !P.text(heading.value,120)) return message("Enter a heading.",heading);
        if (status) rest.unshift({a:ref(a),b:ref(b),status,heading:status==="linked"?heading.value.trim():""});
        if (storeOptional("pairs",snapshot,rest,pairSnapshot)) duplicates();
      }
      main(row,"Link under heading",()=>apply("linked"));
      button(row,"Keep both separate",()=>apply("apart"));
      if (pair) button(row,"Undo decision",()=>apply(null));
    }
  }

  const validLimit=n=>Number.isInteger(n) && n>=2 && n<=10;
  function deferrals(raw) {
    const since=shiftLocalDay(dayKey(),-13);
    return list(raw?.events).filter(x=>resolve(x) && P.local(x.day) && x.day>=since && x.day<=dayKey());
  }
  function setbacks(returnTo=utilities) {
    const snapshot=deferralSnapshot(), raw=snapshot.items, events=deferrals(raw), enabled=raw?.enabled===true;
    sheet("What keeps getting in the way?","Optional. Only saved Review later choices count. History stays on this device and outside backups.",returnTo);
    if (snapshot.error) return optionalProblem(snapshot,"saved deferral preferences","deferrals",()=>setbacks(returnTo));
    const opt=check(body,"Notice repeated deferrals",enabled);
    const limit=field(body,"Deferrals in 14 days before asking","number",validLimit(raw?.limit)?raw.limit:3,10);limit.min=2;
    main(actions(body),"Save preference",()=>{
      if (!validLimit(numeric(limit))) return message("Choose a number from 2 to 10.",limit);
      if (storeOptional("deferrals",snapshot,{...raw,enabled:opt.checked,limit:numeric(limit),events,quiet:list(raw?.quiet)},deferralSnapshot)) setbacks(returnTo);
    });
    if (raw) button(body,"Erase deferral history",()=>{
      if (storeOptional("deferrals",snapshot,{...raw,enabled,limit:raw.limit,events:[],quiet:[]},deferralSnapshot)) setbacks(returnTo);
    },"qc-link");
    if (events.length) section(body,"Last 14 days");
    for (const e of new Set(events.map(resolve))) {
      const days=events.filter(x=>resolve(x)===e).map(x=>humanDate(x.day));
      menu(body,label(e),days.length+" · "+days.join(", "),()=>obstacle(e,false,returnTo));
    }
  }
  function deferred(e) {
    const snapshot=deferralSnapshot(), raw=snapshot.items;
    if (!raw?.enabled || !P.open(e) || list(raw.quiet).some(x=>resolve(x)===e)) return;
    const events=[...deferrals(raw),{...ref(e),day:dayKey()}];
    const show=events.filter(x=>resolve(x)===e).length>=(validLimit(raw.limit)?raw.limit:3);
    const quiet=list(raw.quiet).filter(resolve);
    if (show) quiet.push(ref(e));
    const live=deferralSnapshot();
    if (live.error || live.raw!==snapshot.raw || !write("deferrals",{...raw,events,quiet})) return announce("Review date saved. Couldn’t record this deferral.");
    if (show) obstacle(e,true);
  }
  function obstacle(e,justDeferred=false,returnTo=utilities) {
    const identity=ref(e), current=resolve(identity);
    if (!current) return setbacks(returnTo);
    const count=deferrals(deferralSnapshot().items).filter(x=>resolve(x)===current).length;
    const reopen=()=>obstacle(current,justDeferred,returnTo);
    const use=action=>()=>{
      const latest=resolve(identity);
      if (!latest) return setbacks(returnTo);
      if (fresh(true)) action(latest);
    };
    sheet("What’s getting in the way?",label(current),justDeferred?null:()=>setbacks(returnTo));
    if (P.local(current.reviewOn) && current.reviewOn>=dayKey())
      hint(body,"Review again · "+humanDate(current.reviewOn));
    if (count) hint(body,"Set aside "+count+(count===1?" time":" times")+" in the last 14 days.");
    if (justDeferred) hint(body,"This prompt won’t repeat for this item.");
    if (P.text(current.firstStep,120)) callout(body,"Start with · "+P.text(current.firstStep,120));
    if (P.text(current.startCue,100)) hint(body,"When to start · "+P.text(current.startCue,100));
    menu(body,"Too big","Write one smaller step",use(latest=>tiny(latest,reopen)));
    menu(body,"Missing information","Name what you need",use(latest=>waitEditor(latest,reopen)));
    menu(body,"Bad timing","Find a smaller window",use(latest=>fit(latest,undefined,reopen)));
    menu(body,"No longer relevant","Review the original before deciding",use(openItem));
    button(actions(body),"Dismiss",()=>close());
  }

  // A completion note describes a single occurrence. Verification is a separate Inbox task.
  const completionNote=e=>P.task(e) && e.done?P.text(e.confirmation):"";
  function completed(e) {
    if (Number.isSafeInteger(e.completedAt) && Math.abs(e.completedAt)<=8640000000000000)
      return "Marked done · "+fmt(new Date(e.completedAt));
    return e.completedOn?"Marked done · "+humanDate(e.completedOn):"No recorded completion time";
  }
  const belongs=(x,e)=>x?.verifyOf?.id===e.id && x.verifyOf.created===e.created;
  function verificationLink(host,child) {
    const source=find(child.verifyOf?.id);
    if (source && belongs(child,source)) {
      menu(host,"Original task",label(source)+(source.done?" · "+completed(source):" · Reopened"),()=>openItem(source));
      if (completionNote(source)) callout(host,"Your note · "+completionNote(source));
    } else hint(host,"The original task is no longer available.");
    button(host,"Unlink check",()=>patch(child,{verifyOf:undefined},"Link removed. Both entries kept.",null,true),"qc-link");
  }
  function completion(e) {
    sheet("Completion details",label(e)+" · "+completed(e));
    hint(body,"This is your own record. A checkmark cannot verify the outcome. Task backups include this note. Avoid private identifiers.");
    const note=field(body,"Confirmation (optional)","textarea",completionNote(e));
    const row=actions(body);
    main(row,"Save confirmation",()=>patch(e,{confirmation:note.value.trim()||undefined},"Confirmation saved.",null,true));
    if (completionNote(e)) button(row,"Clear confirmation",()=>patch(e,{confirmation:undefined},"Confirmation removed.",null,true));
    if (e.verifyOf) verificationLink(body,e);
    const child=entries.find(x=>belongs(x,e));
    section(body,"Check the result later");
    if (child) {
      itemButton(body,child,child.done?"Finished":child.reviewOn?"Review "+humanDate(child.reviewOn):"Open check");
      button(body,"Unlink check from this task",()=>patch(child,{verifyOf:undefined},"Check kept separately.",null,true),"qc-link");
      return;
    }
    hint(body,"Create one Inbox review. The original stays done. There’s no alarm or change to Today.");
    const text=field(body,"What needs checking?","text","Check result · "+label(e));
    const date=field(body,"Review on","date",shiftLocalDay(dayKey(),7));date.min=tomorrowKey();
    const preview=hint(body,"");
    date.oninput=()=>{preview.textContent=realDate(date.value) && date.value>dayKey()?
      "Back in Inbox · "+humanDate(date.value):"Choose a future day.";};date.oninput();
    let saved=false;
    main(actions(body),"Create check",()=>{
      if (saved || !fresh() || entries.some(x=>belongs(x,e))) return;
      if (!text.value.trim() || !realDate(date.value) || date.value<=dayKey()) return message("Enter a check and a future review day.");
      const item={id:newId(),text:text.value.trim(),bucket:"inbox",done:false,due:"",created:Date.now(),reviewOn:date.value,verifyOf:ref(e)};
      saved=commit([item,...entries],"Check saved for "+humanDate(item.reviewOn)+". Undoing completion keeps this check.",null,true);
    });
  }
  function doneCard(card,row,e) {
    if (completionNote(e)) hint(card,"Your note · "+completionNote(e));
    button(row,"Completion details",()=>completion(e),"qc-link");
  }
  function source(e) {
    sheet("Linked check",label(e),taskMenu(e));
    verificationLink(body,e);
  }

  function portable(e) {
    const w=e.workspace;
    return {text:e.text,firstStep:firstStepText(e),pause:P.checkpoint(e)?.note,line:P.text(w?.line),
      link:safeLink(w?.link)?.href,units:unitValue(e.units),reference:P.text(e.handoffNote,4000)};
  }
  const formatted=(k,v)=>!v?"Empty":k==="units"?v.count+" of "+v.total+" · "+v.name:v;
  function transfer(e) {
    sheet("Transfer one task","Send this task manually as a plain JSON file. Review each part before saving. Only the task text and a random transfer ID are required.",()=>more(e));
    const values=portable(e), w=e.workspace;
    const source=[w?.noteId,e.noteId,e.sourceIdeaId].filter(Boolean);
    const notes=entries.filter(x=>!x.done && x.bucket==="ideas" && source.includes(x.id));
    section(body,"Task");add(body,"p","qc-quote",e.text);
    const picks=[];
    for (const [k,v] of Object.entries(values)) {
      if (!v || k==="text" || k==="reference") continue;
      const include=check(body,"Include "+taskFields[k].toLowerCase(),k==="firstStep"||k==="units");
      picks.push({include,k,v});hint(body,formatted(k,v));
    }
    const refs=[...new Set([values.reference,...notes.map(x=>x.text)].filter(Boolean))];
    if (refs.length) section(body,"Optional reference");
    const selected=refs.length && select(body,"Send a copy of",[["","None"],...refs.map((s,i)=>[String(i),s.slice(0,64)])],"");
    if (selected) {
      const preview=add(body,"p","qc-quote","");
      selected.onchange=()=>{preview.textContent=refs[selected.value]||"";summarize();};
    }
    hint(body,"No schedule, drafts, timer, confirmation, contact or other records. File copies are readable by anyone with the file. Import from Plan my day → More tools on your other device.");
    const summary=add(body,"p","qc-hint");
    summary.id="qc-transfer-fields";summary.setAttribute("role","status");
    const snapshot=()=>{
      const parts={text:e.text};
      for (const {include,k,v} of picks) if (include.checked) parts[k]=v;
      if (selected && /^\d+$/.test(selected.value) && refs[selected.value]) parts.reference=refs[selected.value];
      return parts;
    };
    function summarize(){
      const labels=Object.keys(snapshot()).map(k=>k==="text"?"Task text":taskFields[k]);
      summary.textContent="In this file: "+[...labels,"random transfer ID"].join(", ")+".";
    }
    for (const {include} of picks) include.onchange=summarize;
    summarize();
    const here=page();
    main(actions(body),"Download task file",()=>{
      if (page()!==here || !fresh(true) || !entries.includes(e)) return;
      const id=typeof e.transferId==="string" && /^[0-9a-f]{32}$/.test(e.transferId)?e.transferId:token()+token();
      if (entries.some(x=>x!==e && x.transferId===id)) return message("This transfer ID already belongs to another entry.");
      const data={type:"quick-capture-task",version:1,id,fields:snapshot()};
      const content=JSON.stringify(data,null,2);
      if (!validTransfer(data)||new TextEncoder().encode(content).length>65536) return message("Shorten this file or check the selected fields.");
      // Persist the pairing before sending the file so it can be reconciled on return.
      if (e.transferId!==id && !patch(e,{transferId:id},"Transfer ID saved.",null,true)) return;
      download(content,"application/json","quick-capture-task.json");
      if (e.transferId===id) close();
      announce("Task file prepared. Transfer and import it manually.");
    });
  }
  function receive() {
    sheet("Import one task","Choose a Quick Capture task file you trust. Review the differences before saving. No automatic sync.",()=>utilities("import"));
    importFile("Choose a task file",data=>{
      if (!validTransfer(data)) throw Error();
      const matches=entries.filter(e=>e.transferId===data.id);
      if (matches.length>1 || matches.length && !P.open(matches[0]))
        return message("A closed or ambiguous entry already has this ID. Resolve it first.");
      const e=matches[0], before=e?portable(e):{}, fields=data.fields;
      sheet(e?"Compare changes":"Review new task",e?
        "A task here has the same transfer ID. Changes can exist on both devices. Check each incoming value you want to use. Everything else stays as it is.":
        "This adds one task to Inbox. All dates, goals and priorities stay unchanged.",receive);
      const options=[];
      for (const k of Object.keys(taskFields)) {
        if (!Object.hasOwn(fields,k)) continue;
        const v=fields[k], same=fingerprint(before[k])===fingerprint(v);
        section(body,taskFields[k]);
        if (same) {hint(body,"Unchanged · "+formatted(k,v));continue;}
        if (e) {hint(body,"On this device");add(body,"p","qc-quote",formatted(k,before[k]));}
        hint(body,"From file");add(body,"p","qc-quote",formatted(k,v));
        const use=e?check(body,"Use incoming "+taskFields[k].toLowerCase(),false):null;
        options.push({k,v,use});
      }
      if (!options.length) return callout(body,"Already up to date. No duplicate created.");
      hint(body,"Links only open on tap. Check the destination before using them. A transferred reference is a separate copy.");
      main(actions(body),e?"Apply selected changes":"Add to Inbox",()=>{
        if (!fresh()) return;
        const chosen=options.filter(x=>!x.use || x.use.checked);
        if (!chosen.length) return message("Select at least one incoming change or cancel.");
        const changes={};
        for (const {k,v} of chosen) {
          if (k==="line" || k==="link") {
            changes.workspace ||= {...e?.workspace};
            changes.workspace[k]=k==="link"?safeLink(v).href:v;
          } else if (k==="pause") changes.checkpoint={note:v,at:Date.now()};
          else if (k==="reference") changes.handoffNote=v;
          else if (k==="units") changes.units=unitValue(v);
          else if (k==="text" || k==="firstStep") changes[k]=v;
        }
        if (e) return patch(e,changes,"Selected changes saved. Other fields kept.");
        const task={...changes,id:newId(),transferId:data.id,bucket:"inbox",created:Date.now(),done:false,due:""};
        if (!valid(task) || entries.some(x=>x.transferId===data.id)) return message("Check the file and reopen the import.");
        commit([task,...entries],"One task added to Inbox.");
      });
      button(body,"Cancel",()=>close(),"qc-link");
    });
  }

  function home(root) {
    banner(root);
    const snapshot=trailSnapshot(), current=resolve(snapshot.items?.current);
    if(snapshot.items||snapshot.error)menu(root,"Return from a detour",snapshot.error?"Check saved detour":current?label(current):"Check your return path",returnPath);
  }
  function focus(card,e) {
    banner(card);
    showWorkspace(card,e);progress(card,e);
    if (P.text(e.handoffNote,4000)) {
      const note=add(card,"details","qc-remember");
      add(note,"summary","","Transferred reference");
      add(note,"p","qc-quote",e.handoffNote);
      button(note,"Remove reference copy",()=>{
        if (entries.includes(e)) update(e.id,{handoffNote:undefined},"Reference copy removed.",null,"Couldn’t remove the reference.");
      },"qc-link");
    }
    if (focusedTask?.line) callout(card,"Return here · "+focusedTask.line);
    const snapshot=trailSnapshot();
    if(snapshot.items||snapshot.error)button(actions(card),"Return from a detour",returnPath,"qc-link");
  }
  return {routines,routineCue,detour,home,focus,together,more,shift,updateWait,utilities,setup,searchLocations,deferred,setbacks,doneCard,source,completionNote};
}
if (typeof module!=="undefined") module.exports={priorityOptions,latestStarts,unitValue,safeLink,validTransfer};
