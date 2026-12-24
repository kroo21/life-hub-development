(function calendarScript(){
  "use strict";
  if(window.LifeHubCalendarV698)return;
  const MODES=["day","week","month","agenda"];
  const SOURCES=["All","Classes","Canvas","Google","Apple","Outlook","Life Hub"];
  const WEEK=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const MONTH_FMT={month:"long",year:"numeric"};
  function html(v){return String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
  function iso(d){const x=new Date(d);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");}
  function date(ds){return new Date(String(ds)+"T12:00:00");}
  function addDays(ds,offset){const d=date(ds);d.setDate(d.getDate()+offset);return iso(d);}
  function startWeek(ds,firstDay=0){const d=date(ds);d.setDate(d.getDate()-((d.getDay()-firstDay+7)%7));return iso(d);}
  function list(ctx,ds){const v=ctx.agenda(ds);return Array.isArray(v)?v.map(it=>({...it,date:ds})):[];}
  function timeMin(s){if(!/^\d{1,2}:\d{2}$/.test(String(s||"")))return null;const [h,m]=String(s).split(":").map(Number);return h>=0&&h<=23&&m<=59?h*60+m:null;}
  function timeLabel(ctx,item){return item.time?(ctx.preferences?.timeFormat==="24"?String(item.time):ctx.time(item.time)):item.due?"Deadline":"Anytime";}
  function classify(item){
    const src=String(item.source||"").toLowerCase();
    const space=String(item.spaceId||"").toLowerCase();
    if(item.due)return"deadline";
    if(item.kind==="orgTask"||space==="organizations")return"organizations";
    if(space==="professional"||space==="career")return"work";
    if(src.includes("canvas"))return"canvas";
    if(src.includes("google"))return"google";
    if(src.includes("outlook"))return"outlook";
    if(src.includes("apple"))return"apple";
    if(item.kind==="class"||src.includes("class")||space==="school")return"school";
    return"life";
  }
  function itemTitle(item){return html(item.title||"Untitled");}
  function eventTag(ctx,it,extra=""){
    const type=classify(it);
    return `<button type="button" class="lhc-event ${extra} lhc-source-${type}" data-lhc-open-kind="${html(it.kind)}" data-lhc-open-id="${html(it.id)}" data-lhc-event-date="${html(it.date||ctx.selectedDate)}" title="${itemTitle(it)}"><span class="lhc-event-title">${itemTitle(it)}</span><span class="lhc-event-time">${html(timeLabel(ctx,it))}</span></button>`;
  }
  function eventRow(ctx,it,extra=""){
    const type=classify(it),subtitle=[it.source,it.location].filter(Boolean).join(" · ");
    return `<button type="button" class="lhc-event-row lhc-source-${type} ${extra}" data-lhc-open-kind="${html(it.kind)}" data-lhc-open-id="${html(it.id)}" data-lhc-event-date="${html(it.date||ctx.selectedDate)}"><span class="lhc-event-row-time">${html(timeLabel(ctx,it))}</span><span class="lhc-event-row-copy"><strong>${itemTitle(it)}</strong><small>${html(subtitle||"Life Hub")}</small></span><span aria-hidden="true" class="lhc-chevron">›</span></button>`;
  }
  function empty(msg="Nothing scheduled here."){return `<p class="lhc-empty">${html(msg)}</p>`;}
  function fmtDate(ds,opts){return date(ds).toLocaleDateString(undefined,opts);}
  function getPeriod(ctx){
    if(ctx.mode==="month")return new Date(ctx.cursor).toLocaleDateString(undefined,MONTH_FMT);
    if(ctx.mode==="day")return fmtDate(ctx.selectedDate,{weekday:"long",month:"short",day:"numeric"});
    if(ctx.mode==="week"){
      const a=startWeek(ctx.selectedDate),b=addDays(a,6);
      return fmtDate(a,{month:"short",day:"numeric"})+" – "+fmtDate(b,{month:"short",day:"numeric"});
    }
    return "Next 14 days";
  }
  function toolbar(ctx){
    const tabs=MODES.map(m=>`<button type="button" class="${ctx.mode===m?"is-active":""}" data-lhc-mode="${m}" aria-pressed="${ctx.mode===m}">${m[0].toUpperCase()+m.slice(1)}</button>`).join("");
    const sources=SOURCES.map(name=>`<button type="button" class="${ctx.source===name?"is-active":""}" data-lhc-source="${name}" aria-pressed="${ctx.source===name}">${name}</button>`).join("");
    return `<div class="lhc-toolbar"><div class="lhc-toolbar-top"><div class="lhc-period"><h2>${html(getPeriod(ctx))}</h2><div class="lhc-nav"><button type="button" data-lhc-prev aria-label="Previous ${ctx.mode}">‹</button><button type="button" data-lhc-next aria-label="Next ${ctx.mode}">›</button><button type="button" class="lhc-today" data-lhc-today>Today</button></div></div><div class="lhc-modes" role="group" aria-label="Calendar view">${tabs}</div></div><div class="lhc-sources"><span class="lhc-source-label">Show calendars</span><div class="lhc-source-list">${sources}</div></div></div>`;
  }
  function month(ctx){
    const cursor=new Date(ctx.cursor),y=cursor.getFullYear(),m=cursor.getMonth(),first=new Date(y,m,1);
    const firstDay=ctx.preferences?.weekStart==="monday"?1:0;
    const start=new Date(y,m,1-((first.getDay()-firstDay+7)%7));
    const weekdays=Array.from({length:7},(_,i)=>WEEK[(i+firstDay)%7]).filter(name=>ctx.preferences?.showWeekends!==false||!["Sun","Sat"].includes(name));
    let out='<div class="lhc-month-grid" role="grid" aria-label="'+html(cursor.toLocaleDateString(undefined,MONTH_FMT))+'">';
    out+=weekdays.map(day=>`<div role="columnheader" class="lhc-week-label">${day}</div>`).join("");
    for(let i=0;i<42;i++){
      const d=new Date(start);d.setDate(start.getDate()+i);
      if(ctx.preferences?.showWeekends===false&&(d.getDay()===0||d.getDay()===6))continue;
      const ds=iso(d),items=list(ctx,ds),dim=d.getMonth()!==m,selected=ds===ctx.selectedDate,today=ds===ctx.today;
      const dots=items.slice(0,4).map(it=>`<span class="lhc-event-dot lhc-source-${classify(it)}"></span>`).join("");
      const chips=items.slice(0,2).map(it=>eventTag(ctx,it,"lhc-month-event")).join("");
      out+=`<div role="gridcell" class="lhc-day-cell ${dim?"is-other":""} ${selected?"is-selected":""} ${today?"is-today":""}" data-lhc-date="${ds}" tabindex="0" aria-selected="${selected}"><span class="lhc-day-number">${d.getDate()}</span><div class="lhc-month-events">${chips}${items.length>2?`<small>+${items.length-2} more</small>`:""}</div><div class="lhc-mobile-dots" aria-hidden="true">${dots}</div></div>`;
    }
    out+='</div><div class="lhc-legend"><span>COLOR KEY</span><span><i class="lhc-source-school"></i>School</span><span><i class="lhc-source-organizations"></i>Organizations</span><span><i class="lhc-source-work"></i>Work</span><span><i class="lhc-source-deadline"></i>Deadlines</span></div>';
    return out;
  }
  function week(ctx){
    const first=startWeek(ctx.selectedDate,ctx.preferences?.weekStart==="monday"?1:0),days=[];
    for(let i=0;i<7;i++){
      const ds=addDays(first,i),d=date(ds);
      if(ctx.preferences?.showWeekends===false&&(d.getDay()===0||d.getDay()===6))continue;
      const items=list(ctx,ds),active=ds===ctx.selectedDate;
      days.push(`<section class="lhc-week-column ${active?"is-selected":""}"><button type="button" class="lhc-week-date" data-lhc-date="${ds}" aria-pressed="${active}"><small>${WEEK[d.getDay()]}</small><strong>${d.getDate()}</strong><span class="lhc-week-dots">${items.slice(0,3).map(it=>`<i class="lhc-event-dot lhc-source-${classify(it)}"></i>`).join("")}</span></button><div class="lhc-week-events">${items.length?items.map(it=>eventTag(ctx,it,"lhc-week-event")).join(""):empty("Clear")}</div></section>`);
    }
    const selected=list(ctx,ctx.selectedDate);
    return `<div class="lhc-week-board">${days.join("")}</div><div class="lhc-week-selected"><h3>${html(fmtDate(ctx.selectedDate,{weekday:"long",month:"long",day:"numeric"}))}</h3><small>${selected.length} scheduled item${selected.length===1?"":"s"}</small><div>${selected.length?selected.map(it=>eventRow(ctx,it)).join(""):empty("Nothing on this day.")}</div><button type="button" class="lhc-link" data-lhc-mode="day">Open day view →</button></div>`;
  }
  function day(ctx){
    const items=list(ctx,ctx.selectedDate);
    const timed=items.filter(it=>timeMin(it.time)!==null);
    const untimed=items.filter(it=>timeMin(it.time)===null);
    const preferredStart=Number(ctx.preferences?.startHour??7);
    const preferredEnd=Number(ctx.preferences?.endHour??20);
    const minTime=timed.length?Math.min(...timed.map(it=>timeMin(it.time))):preferredStart*60;
    const maxTime=timed.length?Math.max(...timed.map(it=>timeMin(it.end)??(timeMin(it.time)+60))):(preferredEnd-1)*60;
    const startHour=Math.max(0,Math.min(preferredStart,Math.floor(minTime/60)));
    const endHour=Math.min(24,Math.max(preferredEnd,Math.ceil(maxTime/60)+1));
    const range=endHour-startHour,step=65;
    let slots='';
    for(let h=startHour;h<endHour;h++){
      const ts=new Date(2000,0,1,h);
      const hourText=ctx.preferences?.timeFormat==="24"?String(h).padStart(2,"0")+":00":ts.toLocaleTimeString(undefined,{hour:"numeric"});
      slots+=`<div class="lhc-hour-line" style="top:${(h-startHour)*step}px"><span>${html(hourText)}</span></div>`;
    }
    const blocks=timed.map((it,idx)=>{
      const begin=timeMin(it.time),end=timeMin(it.end);
      const top=(begin-startHour*60)/60*step+3;
      const height=Math.max(42,Math.min(180,(((end??(begin+55))-begin)/60)*step-5));
      const type=classify(it);
      // Same-time items stack side-by-side rather than concealing one another.
      const sameStart=timed.slice(0,idx).filter(x=>timeMin(x.time)===begin).length;
      const total=timed.filter(x=>timeMin(x.time)===begin).length;
      const width=100/total,left=sameStart*width;
      return `<button type="button" class="lhc-time-block lhc-source-${type}" style="top:${top.toFixed(1)}px;height:${height.toFixed(1)}px;left:calc(84px + (100% - 92px)*${left/100});width:calc((100% - 92px)*${width/100} - 5px)" data-lhc-open-kind="${html(it.kind)}" data-lhc-open-id="${html(it.id)}" data-lhc-event-date="${html(it.date||ctx.selectedDate)}"><strong>${itemTitle(it)}</strong><span>${html(timeLabel(ctx,it))}${it.location?" · "+html(it.location):""}</span></button>`;
    }).join("");
    return `<div class="lhc-day-summary"><strong>${html(fmtDate(ctx.selectedDate,{weekday:"long",month:"long",day:"numeric"}))}</strong><span>${items.length} scheduled item${items.length===1?"":"s"} · ${untimed.length} without a set time</span></div>${untimed.length?`<div class="lhc-all-day"><small>UNTIMED & DEADLINES</small><div>${untimed.map(it=>eventRow(ctx,it)).join("")}</div></div>`:""}<div class="lhc-day-scroll"><div class="lhc-hour-grid" style="height:${range*step}px">${slots}${blocks}</div></div>${items.length?"":empty("Nothing scheduled for this day.")}`;
  }
  function agenda(ctx){
    const groups=[],totals=[];
    for(let i=0;i<14;i++){
      const ds=addDays(ctx.selectedDate,i),items=list(ctx,ds);
      totals.push(...items);
      if(!items.length)continue;
      const d=date(ds);
      groups.push(`<section class="lhc-agenda-group"><div class="lhc-agenda-date"><div class="lhc-date-badge"><small>${html(d.toLocaleDateString(undefined,{month:"short"}).toUpperCase())}</small><strong>${String(d.getDate()).padStart(2,"0")}</strong><small>${html(WEEK[d.getDay()].toUpperCase())}</small></div><div class="lhc-agenda-date-label"><strong>${html(fmtDate(ds,{weekday:"long",month:"long",day:"numeric"}))}</strong><small>${items.length} item${items.length===1?"":"s"}</small></div></div><div class="lhc-agenda-list">${items.map(it=>eventRow(ctx,it)).join("")}</div></section>`);
    }
    return `<div class="lhc-agenda-intro"><strong>Your next two weeks</strong><small>${html(fmtDate(ctx.selectedDate,{month:"short",day:"numeric"}))} – ${html(fmtDate(addDays(ctx.selectedDate,13),{month:"short",day:"numeric"}))} · ${totals.length} calendar items · ${totals.filter(x=>x.due).length} deadlines</small></div><div class="lhc-agenda-groups">${groups.join("")||empty("Nothing scheduled in the next 14 days.")}</div>`;
  }
  function tasksFor(ctx,ds){const M=window.LifeHubTodayModel;return (ctx.tasks||[]).filter(t=>t.date===ds&&!(M?.closed?.(t)??["Done","Archived"].includes(t.status)));}
  function sideDay(ctx){
    const items=list(ctx,ctx.selectedDate),tasks=tasksFor(ctx,ctx.selectedDate);
    const label=fmtDate(ctx.selectedDate,{weekday:"long",month:"long",day:"numeric"});
    return `<section class="lhc-side-card lhc-side-selected"><span class="lhc-eyebrow">SELECTED DAY</span><div class="lhc-selected-heading"><div class="lhc-date-badge"><small>${html(date(ctx.selectedDate).toLocaleDateString(undefined,{weekday:"short"}).toUpperCase())}</small><strong>${date(ctx.selectedDate).getDate()}</strong></div><div><h3>${html(label)}</h3><p>${items.length} events & deadlines · ${tasks.length} tasks</p></div></div><div class="lhc-side-list">${items.length?items.slice(0,5).map(it=>eventRow(ctx,it)).join(""):empty("Nothing scheduled.")}</div><button type="button" class="lhc-soft-action" data-lhc-add-event>+ Add event for this day</button></section>`;
  }
  function sideTasks(ctx){
    const tasks=tasksFor(ctx,ctx.selectedDate);
    return `<section class="lhc-side-card lhc-side-tasks"><div class="lhc-card-heading"><h3>Tasks & deadlines</h3><button type="button" class="lhc-link" data-lhc-add-task>+ Add</button></div><div class="lhc-task-list">${tasks.length?tasks.slice(0,5).map(t=>`<div class="lhc-task-row"><button type="button" class="lhc-checkbox" data-lhc-complete-kind="${html(t._kind||"task")}" data-lhc-complete-id="${html(t.id)}" aria-label="Complete ${html(t.title)}"></button><button type="button" class="lhc-task-title" data-lhc-open-kind="${html(t._kind||"task")}" data-lhc-open-id="${html(t.id)}"><strong>${html(t.title)}</strong><small>${t.time?html(ctx.time(t.time)):"Due today"}</small></button></div>`).join(""):empty("No open tasks for this day.")}</div></section>`;
  }
  function sideUpcoming(ctx){
    const next=[];
    for(let d=1;d<=14&&next.length<4;d++){
      const ds=addDays(ctx.selectedDate,d);
      for(const it of list(ctx,ds).slice(0,3)){next.push({...it,date:ds});if(next.length>=4)break;}
    }
    return `<section class="lhc-side-card lhc-side-upcoming"><h3>Coming up next</h3><p class="lhc-card-description">The next events and deadlines</p><div class="lhc-upcoming-list">${next.length?next.map(it=>`<button type="button" class="lhc-upcoming-row lhc-source-${classify(it)}" data-lhc-open-kind="${html(it.kind)}" data-lhc-open-id="${html(it.id)}" data-lhc-event-date="${html(it.date||ctx.selectedDate)}"><span><small>${html(fmtDate(it.date,{month:"short",day:"numeric"}).toUpperCase())}</small><strong>${itemTitle(it)}</strong><em>${html(timeLabel(ctx,it))}</em></span></button>`).join(""):empty("Nothing coming up.")}</div></section>`;
  }
  function sideWeek(ctx){
    const ds=startWeek(ctx.selectedDate,ctx.preferences?.weekStart==="monday"?1:0),items=[];
    for(let i=0;i<7;i++)items.push(...list(ctx,addDays(ds,i)));
    return `<section class="lhc-side-card lhc-side-overview"><span class="lhc-eyebrow">THIS WEEK</span><h3>A clearer week ahead.</h3><p class="lhc-card-description">${items.length} scheduled items · ${items.filter(x=>x.due).length} deadlines</p><div class="lhc-source-legend">${["School","Organizations","Work","Deadlines"].map((n,i)=>`<span><i class="lhc-source-${["school","organizations","work","deadline"][i]}"></i>${n}</span>`).join("")}</div></section>`;
  }
  function sideAgenda(ctx){
    const items=[];for(let i=0;i<14;i++)items.push(...list(ctx,addDays(ctx.selectedDate,i)));
    return `<section class="lhc-side-card lhc-side-overview"><span class="lhc-eyebrow">NEXT 14 DAYS</span><h3>A calmer overview.</h3><p class="lhc-card-description">${items.length} scheduled items · ${items.filter(x=>x.due).length} deadlines</p><div class="lhc-source-legend">${["School","Organizations","Work","Deadlines"].map((n,i)=>`<span><i class="lhc-source-${["school","organizations","work","deadline"][i]}"></i>${n}</span>`).join("")}</div></section>`;
  }
  function build(ctx){
    const mode=MODES.includes(ctx.mode)?ctx.mode:"month",model={...ctx,mode};
    const body=mode==="month"?month(model):mode==="week"?week(model):mode==="day"?day(model):agenda(model);
    return `${ctx.banner||""}<div class="lhCalV698" data-lhc-mode="${mode}"><header class="lhc-page-heading"><div><h1>Calendar</h1></div><div class="lhc-heading-actions"><button type="button" data-lhc-customize class="lhc-customize-trigger" aria-haspopup="dialog">✦ Customize</button><button type="button" data-lhc-search class="lhc-search">Search events, tasks & more</button><button type="button" data-lhc-add-event class="lhc-primary">+ Add event</button></div></header><div class="lhc-page-grid"><main class="lhc-main-panel">${toolbar(model)}<div class="lhc-primary-view lhc-view-${mode}">${body}</div></main><aside class="lhc-side">${mode==="agenda"?sideAgenda(model):mode==="week"?sideWeek(model):""}${sideDay(model)}${sideTasks(model)}${sideUpcoming(model)}</aside></div></div>`;
  }
  function render(ctx){
    const root=ctx.root;
    if(!root)throw Error("Calendar mount unavailable");
    root.__lhcV698=ctx;
    root.innerHTML=build(ctx);
    if(root.__lhcV698Bound)return;
    root.__lhcV698Bound=true;
    root.addEventListener("click",e=>{
      const target=e.target.closest(".lhCalV698");
      if(!target||!root.contains(target))return;
      const button=e.target.closest("[data-lhc-open-kind],[data-lhc-complete-id],[data-lhc-mode],[data-lhc-source],[data-lhc-date],[data-lhc-prev],[data-lhc-next],[data-lhc-today],[data-lhc-search],[data-lhc-add-task],[data-lhc-add-event],[data-lhc-customize]");
      if(!button||!root.contains(button))return;
      const cx=root.__lhcV698;if(!cx)return;
      if(button.hasAttribute("data-lhc-open-kind")){e.stopPropagation();cx.open(button.dataset.lhcOpenKind,button.dataset.lhcOpenId,button.dataset.lhcEventDate||cx.selectedDate);}
      else if(button.hasAttribute("data-lhc-complete-id")){cx.complete(button.dataset.lhcCompleteKind,button.dataset.lhcCompleteId);}
      else if(button.hasAttribute("data-lhc-mode"))cx.modeChange(button.dataset.lhcMode);
      else if(button.hasAttribute("data-lhc-source"))cx.sourceChange(button.dataset.lhcSource);
      else if(button.hasAttribute("data-lhc-date"))cx.dateChange(button.dataset.lhcDate);
      else if(button.hasAttribute("data-lhc-prev"))cx.previous();
      else if(button.hasAttribute("data-lhc-next"))cx.next();
      else if(button.hasAttribute("data-lhc-today"))cx.resetToday();
      else if(button.hasAttribute("data-lhc-search"))cx.search();
      else if(button.hasAttribute("data-lhc-customize"))cx.customize?.();
      else if(button.hasAttribute("data-lhc-add-task"))cx.addTask();
      else if(button.hasAttribute("data-lhc-add-event"))cx.addEvent();
    });
    root.addEventListener("keydown",e=>{
      if(e.key!=="Enter"&&e.key!==" ")return;
      const cell=e.target.closest('.lhCalV698 [role="gridcell"][data-lhc-date]');
      if(cell&&e.target===cell){e.preventDefault();root.__lhcV698?.dateChange(cell.dataset.lhcDate);}
    });
  }
  window.LifeHubCalendarV698={build,render,iso,addDays,startWeek,classify};
})();
