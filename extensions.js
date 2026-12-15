"use strict";
// Ordered subsets of Today, always bounded to three. A missing estimate never costs zero.
function priorityOptions(P,list,all,room,gap,now) {
  const graph=P.graph(all), unusable=[], ready=[];
  for (const item of list.slice(0,3)) {
    const block=graph.state(item), due=P.opportunity(item);
    const reason=P.waiting(item)?"Waiting":block?block.warning||"Blocked":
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

function createExtensions(P,ui) {
  const {body,sheet,add,button,main,menu,field,select,check,hint,callout,section,actions,
    message,close,fresh,commit,patch,openItem,itemButton,read,write,find,label,fmt,clockOf,numeric,hub,tools,
    fit,reminder,copy,stuck,tiny,waitEditor,opportunity,departure,taskMenu,refresh,timer,page}=ui;
  const list=value=>Array.isArray(value)?value:[];
  const ref=e=>({id:e.id,created:e.created});
  const resolve=r=>{const e=find(r?.id);return P.open(e) && e.created===r?.created?e:null;};
  const fingerprint=o=>JSON.stringify(o);
  function store(key,old,next) {
    if (!fresh()) return false;
    if (fingerprint(read(key))!==fingerprint(old)) return message("Changed in another window. Reopen before saving.");
    return write(key,next)||message("Couldn’t save on this device. Check available storage.");
  }
  function importFile(name,preview) {
    const input=field(body,name,"file");
    input.accept=".json,application/json";
    const here=page();
    input.onchange=async()=>{
      const f=input.files?.[0];
      if (!f) return;
      if (f.size>65536) return message("Choose a JSON file up to 64 KB.");
      try {
        const raw=await f.text();
        if (page()!==here || !fresh()) return;
        if (raw.length>65536) throw Error();
        preview(JSON.parse(raw));
      } catch {if (page()===here) message("Couldn’t read that file. Check the format and version.");}
      finally {input.value="";}
    };
  }
  const priorities=()=>prioritiesOn(dayKey()).filter(P.open);
  const join=items=>items.map(label).join(" → ");
  function together(minutes,reserve,until) {
    sheet("Can all three fit?","Preview only. Today’s order and picks stay as they are.",fit);
    const gap=field(body,"Minutes between tasks","number",3,1440);
    const target=add(body,"div","qc-results");
    target.setAttribute("aria-live","polite");
    let last;
    const draw=()=>{
      target.replaceChildren();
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
      for (const {item,reason} of unusable) itemButton(target,item,reason);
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
  function focusTask(e,note) {
    if (!P.open(e) || !entries.includes(e)) return;
    close(false);view="today";focusedTask={id:e.id,day:dayKey(),detour:e.created,line:P.text(note)};
    render();get("focus-task-heading")?.focus();
  }
  function detour(e) {
    const raw=read("trail"), stack=trail(raw), current=resolve(raw?.current);
    sheet("Take a detour","Your priorities stay in place. Return notes stay on this device.");
    if (stack.length && current && current!==e) return menu(body,"Review active detour",label(current),returnPath);
    const next=entries.filter(x=>P.open(x) && x!==e && !stack.some(r=>r.id===x.id));
    if (!next.length) {hint(body,"Save another task in Inbox first.");return;}
    if (timer()) hint(body,"The running timer will keep going. End it or explicitly replace it in Focus.");
    const line=field(body,"Return to this step","text",focusedTask?.line || P.checkpoint(e)?.note || firstStepText(e));
    const target=select(body,"Switch to",next.map(x=>[x.id,label(x)]));
    main(actions(body),"Save & switch",()=>{
      const chosen=next.find(x=>x.id===target.value);
      if (!chosen || !entries.includes(e)) return message("Reopen this task.");
      if (store("trail",raw,{stack:[...stack,{...ref(e),line:line.value.trim()}],current:ref(chosen)})) focusTask(chosen);
    });
  }
  function returnPath() {
    const raw=read("trail"), stack=trail(raw), current=resolve(raw?.current);
    sheet("Return from a detour","Finished or missing tasks are skipped. No priorities will move.");
    if (current && focusedTask?.id!==current.id) menu(body,"Continue detour",label(current),()=>focusTask(current));
    const top=stack.at(-1), target=resolve(top);
    if (target) {
      section(body,"Back to "+label(target));
      if (P.text(top.line)) callout(body,top.line);
      if (stack.length>1) hint(body,"Then "+join(stack.slice(0,-1).reverse().map(resolve)));
      const left=stack.slice(0,-1), row=actions(body);
      main(row,"Resume previous",()=>{
        if (store("trail",raw,left.length?{stack:left,current:ref(target)}:null)) focusTask(target,top.line);
      });
      button(row,"Skip",()=>{
        if (store("trail",raw,{stack:left,current:raw.current})) {render();returnPath();}
      });
    } else hint(body,"No earlier open tasks remain.");
    button(actions(body),"End detour",()=>{if (store("trail",raw,null)) {close();render();}});
  }

  const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,"0")).join("");
  const validSteps=steps=>Array.isArray(steps) && steps.length>0 && steps.length<=40 &&
    steps.every(s=>P.text(s?.text,140) && P.text(s.id,100));
  const templates=raw=>list(raw).filter(t=>P.text(t?.name,80) && validSteps(t.steps) && /^[a-f0-9]{16}$/.test(t.code));
  const runOf=t=>t.run && validSteps(t.run.steps) && Array.isArray(t.run.events) &&
    t.run.events.length<=t.run.steps.length ? t.run : null;
  function routines() {
    const raw=read("routines");
    sheet("Routines","One step at a time. Progress stays here. Templates have their own export.",hub);
    main(actions(body),"New routine",()=>editRoutine(raw));
    for (const t of templates(raw)) {
      const run=runOf(t);
      menu(body,t.name,run?run.events.length+" of "+run.steps.length+" reviewed · Resume":"Start a fresh run",()=>routine(raw,t));
    }
    importFile("Import a routine",data=>{
      if (data?.type!=="quick-capture-routine" || data.version!==1 || !P.text(data.name,80) ||
          !Array.isArray(data.steps) || !data.steps.length || data.steps.length>40 ||
          !data.steps.every(s=>P.text(s,140) && !/[\r\n]/.test(s))) throw Error();
      editRoutine(raw,null,data);
    });
  }
  function editRoutine(raw,t,data) {
    sheet(t?"Edit routine":data?"Review routine":"New routine","One step per line, up to 40 steps of 140 characters. Edits apply to the next run.",routines);
    const name=field(body,"Routine name","text",t?.name||data?.name||"",80);
    const lines=field(body,"Steps","textarea",t?.steps.map(s=>s.text).join("\n")||data?.steps.join("\n")||"",5640);
    lines.rows=6;
    main(actions(body),"Save routine",()=>{
      const parts=lines.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      const steps=parts.map((text,i)=>({text,id:t?.steps[i]?.text===text?t.steps[i].id:newId()}));
      if (!P.text(name.value,80)||!validSteps(steps)) return message("Name the routine and check each step.");
      const value={...t,name:name.value.trim(),code:t?.code||token(),steps};
      if (store("routines",raw,t?list(raw).map(x=>x===t?value:x):[value,...list(raw)])) routines();
    });
    if (t) {
      const remove=check(body,"Also erase any current run",false);
      button(body,"Delete routine",()=>{
        if (!remove.checked) return message("Confirm removal of this routine and its progress.",remove);
        if (store("routines",raw,raw.filter(x=>x!==t))) routines();
      },"qc-link");
    }
  }
  function routine(raw,t) {
    const run=runOf(t);
    sheet(t.name,run?"A running checklist uses the steps it started with.":"Ready when you are.",routines);
    const change=next=>{
      const update={...t,run:next};
      const updated=raw.map(x=>x===t?update:x);
      if (store("routines",raw,updated)) next?routine(updated,update):routines();
    };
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
      if (step) button(body,"End run early",()=>{if (confirm("End this run and clear its progress?")) change(null);},"qc-link");
    }
    const row=actions(body);
    button(row,"Edit routine",()=>editRoutine(raw,t));
    button(row,"Export routine",()=>download(JSON.stringify({type:"quick-capture-routine",version:1,name:t.name,steps:t.steps.map(s=>s.text)},null,2),"application/json","quick-capture-routine.json"));
  }

  function home(root) {
    const raw=read("trail");
    if (raw) menu(root,"Return from a detour",resolve(raw.current)?label(resolve(raw.current)):"Check your return path",returnPath);
  }
  function focus(card,e) {
    if (focusedTask?.line) callout(card,"Return here · "+focusedTask.line);
    if (read("trail")) button(actions(card),"Return from a detour",returnPath,"qc-link");
  }
  return {routines,detour,home,focus,together};
}
if (typeof module!=="undefined") module.exports={priorityOptions};
