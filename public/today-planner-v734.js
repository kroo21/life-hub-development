/* Today v734 — uses existing records and cloud save; no separate task store. */
(()=>{ 'use strict';
const M=window.LifeHubTodayModel;if(!M)return;
const E=v=>esc(String(v??'')),arr=M.array;
const names={next:'Up next',stats:'Daily statistics',focus:'My tasks',timeline:'My schedule',priorities:'Top 3 priorities',progress:'Daily progress',routines:'Daily routines',timer:'Focus session',notes:'Daily notes',meals:'Today’s meals',deadlines:'Upcoming deadlines',tomorrow:'Tomorrow preview',quick:'Quick capture',workload:'Daily workload',unscheduled:'Unscheduled tasks',windows:'Available work windows',weeklyWorkload:'Weekly workload',suggestions:'Suggested next tasks',timeTracking:'Time tracking',recurringUpcoming:'Upcoming recurring commitments',weeklyConsistency:'Weekly consistency',academicExams:'Upcoming exams',academicWorkload:'Academic workload',academicGoals:'Study goals',academicMilestones:'Project milestones',academicDeadlines:'Academic deadlines',academicReviews:'Study review queue'};
const defaultOrder=Object.keys(names),defaultHidden=['timer','notes','meals','deadlines','quick',...M.optionalWidgets];
let filter='all',past=false,completedOpen=false,expanded=false,focusTimer=null,timerHandle=null,modal=null,weekOffset=0;
const day=()=>todayISO(),now=()=>M.minutes(dateTimeInZone(new Date(),getAppTimeZone()).time)||0;
const dateOf=ts=>{try{return dateTimeInZone(new Date(ts),getAppTimeZone()).date}catch{return ''}};
const dateText=d=>new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
const time=t=>t==='24:00'?'12:00 AM':fmtTime(t);
const settings=()=>state.settings.todayUiV734||{};
const old=()=>state.settings.todayUiV696||{};
const data=()=>state.settings.todayPlannerV734||{};
const updateData=(patch)=>{state.settings.todayPlannerV734={...data(),...patch};save()};
const layoutKey=()=>window.LifeHubCustomizeModel?.device(innerWidth)||(matchMedia('(max-width:760px)').matches?'mobile':'desktop');
function prefs(device=layoutKey()){const p=settings(),legacy=old(),d=p[device]||(device==='tablet'?p.desktop:null)||{},layout=M.migrateLayout({...d,order:Array.isArray(d.order)?d.order:Array.isArray(legacy.order)?legacy.order:defaultOrder,hidden:Array.isArray(d.hidden)?d.hidden:[...new Set([...defaultHidden,...arr(legacy.hidden)])]},defaultOrder,defaultHidden),{order,hidden}=layout;return {...p,order:[...new Set([...order.filter(k=>names[k]),...defaultOrder])],hidden,sizes:d.sizes||legacy.sizes||{},colors:d.colors||{},density:p.density||'comfortable',mode:p.mode||'agenda',accentMode:p.accentMode||'space',taskLimit:p.taskLimit??legacy.taskLimit??'all',sort:p.sort||legacy.sort||'due',tomorrowLimit:p.tomorrowLimit??legacy.tomorrowLimit??5,custom:!!d.order||!!legacy.order?.length};}
const patchPrefs=p=>{state.settings.todayUiV734={...settings(),...p};save()};
const color=item=>M.itemColor(state,item,prefs().accentMode);
const btn=(a,label,cls='',extra='')=>'<button type="button" class="tp-btn '+cls+'" data-tp="'+E(a)+'" '+extra+'>'+label+'</button>';
const icon=(name)=>{const paths={clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18"/>',plus:'<path d="M12 5v14M5 12h14"/>',sliders:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="var(--paper)"/><circle cx="15" cy="12" r="2" fill="var(--paper)"/><circle cx="10" cy="18" r="2" fill="var(--paper)"/>',check:'<path d="m5 12 4 4L19 6"/>',chevron:'<path d="m9 6 6 6-6 6"/>',list:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7 9 1.5 1.5L11 8M13 9h4M7 15h4M13 15h4"/>',alert:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16h.01"/>'};return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||'')+'</svg>';};
const actions=(t)=>'data-kind="'+E(t.kind)+'" data-id="'+E(t.id)+'"';
const find=(kind,id)=>entityArray(kind).find(x=>String(x.id)===String(id));
const title=t=>t.title||t.name||'Untitled';
const ctx=t=>[t.courseId&&state.courses.find(c=>c.id===t.courseId)?.name,spaceName(t.spaceId||'personal')].filter(Boolean).join(' · ');
const empty=s=>'<p class="tp-empty">'+E(s)+'</p>';
const header=(title,side='')=>'<div class="tp-heading"><h2>'+E(title)+'</h2>'+side+'</div>';
const section=(id,body)=>{const p=prefs(),c=p.colors[id],style=' style="--tp-order:'+p.order.indexOf(id)+(/^#[0-9a-f]{6}$/i.test(c||'')?';--tp-card-color:'+E(c):'')+'"';return '<section class="tp-card" data-tp-widget="'+id+'" data-size="'+E(p.sizes[id]||'medium')+'"'+style+'>'+body+'</section>';};
const pill=(a,label,on)=>btn(a,E(label),'tp-pill'+(on?' active':''),'aria-pressed="'+!!on+'"');
const progress=(n,total)=>total?Math.round(n/total*100):0;
function openOriginal(kind,id){if(kind==='class')openAgendaItem(kind,id);else if(find(kind,id))openEditor(kind,id);else window.LifeHubSeriesV801?.openVirtual(kind,id);}
const sourceAgenda=agendaFor;
agendaFor=function(date){return [...sourceAgenda(date),...M.blocks(state,date)].sort((a,b)=>String(a.time||'99:99').localeCompare(String(b.time||'99:99')))};
function getPlan(date=day()){const recurring=window.LifeHubRecurrence?.dueToday(state,date)||[];return M.partition(state,date,now(),dateOf,recurring);}
function row(t,group){
 const completed=group==='completed',routine=group==='routines',timing=completed?'Completed'+(t.completedAt?' · '+fmtTimestamp(t.completedAt):''):routine?'Scheduled routine':group==='overdue'?'Overdue · '+fmtDate(t.date):group==='due'?'Due today'+(t.time?' · '+time(t.time):''):('Planned today'+(t.date?' · Due '+fmtDate(t.date):''));
 const check=('<input type="checkbox" class="tp-check" data-tp-check="'+E(t.kind)+'" data-id="'+E(t.id)+'" '+(completed?'checked ':'')+(t.occurrenceId?'data-occurrence="'+E(t.occurrenceId)+'" ':'')+'aria-label="'+E((completed?'Reopen ':'Complete ')+title(t))+'">');
 const focusBtn=!completed&&((t.kind==='opportunity'&&M.schoolOpportunity(t))||t.kind!=='opportunity')?btn('focus-now','▶ Focus','tp-focus-btn',actions(t)+' data-title="'+E(title(t))+'" aria-label="Start focus on '+E(title(t))+'"'):'';
 return '<div class="tp-task '+(completed?'tp-done':'')+'" style="--tp-space:'+E(color(t))+'">'+check+'<button type="button" class="tp-taskcopy" data-tp="'+(completed||routine||t.kind==='opportunity'?'original':'plan')+'" '+actions(t)+'><strong>'+E(title(t))+'</strong><small class="tp-context"><i></i>'+E(ctx(t))+'</small><span class="tp-taskmeta"><span class="'+(group==='overdue'?'tp-danger':'')+'">'+E(timing)+'</span>'+(Number(t.minutes)>0&&!completed?'<span>'+E(window.LifeHubDesignV771.formatDuration(t.minutes))+'</span>':'')+'</span></button>'+focusBtn+btn(completed||routine||t.kind==='opportunity'?'original':'plan',icon('chevron'),'tp-icon-plain',actions(t)+' aria-label="Open '+E(title(t))+'"')+'</div>';
}
function taskWidget(p){const q=prefs(),total=p.open.length+p.completed.length,pc=progress(p.completed.length,total);let left=q.taskLimit==='all'||expanded?Infinity:Math.max(1,Number(q.taskLimit)||6);const groups=[['overdue','Overdue',p.overdue],['due','Due today',p.due],['planned','Planned for today',p.planned],['routines','Daily routines',q.hidden.includes('routines')?p.routines:[]]];
 const out=groups.map(([k,label,list])=>{if(filter!=='all'&&filter!==k||!list.length||left<=0)return '';const sorted=q.sort==='priority'?list.slice().sort((a,b)=>priorityScore(b.priority)-priorityScore(a.priority)):list;const shown=sorted.slice(0,left);left-=shown.length;return '<div class="tp-group"><h3 class="'+(k==='overdue'?'tp-danger':'')+'">'+label+'</h3>'+shown.map(t=>row(t,k)).join('')+'</div>';}).join('');
 return header('My tasks','<small>'+p.completed.length+' of '+total+' done</small>')+'<progress class="tp-progress" value="'+pc+'" max="100" aria-label="Daily progress"></progress><div class="tp-pills">'+[['all','All'],['due','Due today'],['overdue','Overdue'],['planned','Planned']].map(([k,l])=>pill('filter:'+k,l,filter===k)).join('')+'</div>'+ (out||empty(filter==='all'?'Nothing needs your attention today.':'No tasks in this view.'))+((expanded||(left===0&&p.open.length>Number(q.taskLimit)))?btn('expand',expanded?'Show fewer':'Show all tasks','tp-link'):'')+'<div class="tp-taskfoot">'+btn('choose','+ Plan a task','tp-link')+btn('completed',(completedOpen?'Hide':'Show')+' completed · '+p.completed.length,'tp-link')+'</div>'+(completedOpen?p.completed.map(t=>row(t,'completed')).join(''):'');
}
function details(e){return [e.end?'Until '+time(e.end):'',e.planned?'Focus block':e.kind==='class'?'Class':spaceName(e.spaceId||'personal'),e.location].filter(Boolean).join(' · ');}
function eventRow(e){return '<div class="tp-eventrow '+(e.state==='past'?'tp-past':'')+'"><time>'+E(e.time?time(e.time):'Anytime')+'</time><button type="button" class="tp-event" style="--tp-space:'+E(color(e))+'" data-tp="'+(e.planned?'plan':'original')+'" '+actions(e)+'><strong>'+E(e.title)+'</strong><small>'+E(details(e)+(e.state==='past'?' · Ended':e.state==='current'?' · In progress':''))+'</small></button></div>';}
function timeGrid(s){
 const earliest=Math.min(480,planning().start,...s.timed.map(e=>e.startMinute)),latest=Math.max(1140,planning().end,...s.timed.map(e=>e.endMinute??e.startMinute+15));const start=Math.floor(earliest/60)*60,end=Math.min(1440,Math.ceil(latest/60)*60),scale=62/60,H=(end-start)*scale;
 const y=m=>(m-start)*scale;let marks='';for(let m=start;m<=end;m+=60)marks+='<div class="tp-hour" style="top:'+y(m)+'px"><time>'+E(time(m===1440?'24:00':M.clock(m)))+'</time><i></i></div>';
 const blocks=M.lanes(s.timed).map(e=>{const duration=Math.max(15,e.visualEnd-e.startMinute),durActual=Math.max(5,Math.min(720,(e.endMinute??e.startMinute+30)-e.startMinute)),top=y(e.startMinute),height=Math.max(16,duration*scale-2),drag=e.planned&&['task','orgTask'].includes(e.kind);return '<button type="button" class="tp-block '+(e.state==='past'?'tp-past':'')+'" style="--tp-space:'+E(color(e))+';--tp-top:'+top+'px;--tp-height:'+height+'px;--tp-lane:'+e.lane+';--tp-cols:'+e.columns+'" data-tp="'+(e.planned?'plan':'original')+'" '+(drag?'draggable="true" data-tp-draggable="1" data-start-min="'+e.startMinute+'" data-duration="'+durActual+'" ':'')+actions(e)+' title="'+E(e.title+' · '+time(e.time)+(drag?' (drag or press ↑/↓ to reschedule)':''))+'"><strong>'+E(e.title)+'</strong>'+(height>=37?'<small>'+E([time(e.time),e.end?time(e.end):''].filter(Boolean).join(' – '))+'</small>':'')+'</button>';}).join('');
 const gaps=usable().filter(g=>g.start>=start&&g.end<=end).map(g=>'<button class="tp-gap" type="button" data-tp="choose" data-start="'+M.clock(g.start)+'" data-duration="'+Math.min(720,g.end-g.start)+'" style="top:'+y(g.start)+'px;height:'+Math.max(22,(g.end-g.start)*scale-2)+'px"><strong>Available · '+window.LifeHubDesignV771.formatDuration(g.end-g.start)+'</strong><small>+ Schedule a task</small></button>').join('');
 return '<div class="tp-timegrid" data-grid-start="'+start+'" data-grid-end="'+end+'" data-grid-scale="'+scale+'" style="height:'+H+'px">'+marks+'<div class="tp-lanes">'+gaps+blocks+'</div><div class="tp-drop-preview" hidden></div>'+(now()>=start&&now()<=end?'<div class="tp-nowline" style="top:'+y(now())+'px"><span>'+E(time(M.clock(now())))+'</span><i></i></div>':'')+'</div>';
}
function scheduleWidget(s){const mode=prefs().mode;return header('My schedule','<div class="tp-pills">'+btn('workload-detail','Workload','tp-link')+btn('calendar',icon('calendar'),'tp-icon-plain','aria-label="Open calendar"')+'</div>')+'<div class="tp-pills">'+pill('mode:agenda','Agenda',mode==='agenda')+pill('mode:blocks','Time blocks',mode==='blocks')+'</div>'+(mode==='blocks'?timeGrid(s):((s.past.length?btn('past',(past?'Hide ':'Show ')+s.past.length+' earlier event'+(s.past.length===1?'':'s'),'tp-link'):'')+(past?s.past.map(eventRow).join(''):'')+'<div class="tp-now"><span>'+E(time(M.clock(now())))+'</span><i></i></div>'+[...s.current,...s.future,...s.anytime].map(eventRow).join('')+(!s.current.length&&!s.future.length&&!s.anytime.length?empty('No upcoming events today.'):'')))+(mode==='blocks'&&s.anytime.length?'<h3 class="tp-label">Anytime</h3>'+s.anytime.map(eventRow).join(''):'')+'<div class="tp-taskfoot">'+btn('event','+ Add to schedule')+btn('choose','+ Schedule a task','tp-link')+'</div>';}
function formatCountdown(minutes){const total=Math.max(0,Math.ceil(Number(minutes)||0));return total<60?total+' MIN':Math.floor(total/60)+' HR '+(total%60)+' MIN';}
function nextWidget(s){const e=s.next;if(!e)return '<div class="tp-up-label">'+icon('clock')+' UP NEXT</div><h2 class="tp-nexttitle">No more timed events today</h2>'+empty(s.anytime.length?'You still have '+s.anytime.length+' anytime event(s).':'Your schedule is clear.')+btn('event','+ Add event','tp-link');const n=s.future.find(x=>x!==e);return '<div class="tp-heading"><div class="tp-up-label">'+icon('clock')+' '+(e.state==='current'?'HAPPENING NOW':'UP NEXT · IN '+formatCountdown(e.startMinute-now()))+'</div>'+btn(e.planned?'plan':'original','View event ›','tp-link',actions(e))+'</div><h2 class="tp-nexttitle">'+E(e.title)+'</h2><p class="tp-meta">'+E([time(e.time)+(e.end?' – '+time(e.end):''),e.location].filter(Boolean).join(' · '))+'</p>'+(n?'<div class="tp-after">After that: '+E(n.title)+' · '+E(time(n.time))+'</div>':'');}
function listTomorrow(ds){return [...agendaFor(ds),...M.deadlines(state).filter(x=>x.date===ds)].sort((a,b)=>String(a.time||'99:99').localeCompare(String(b.time||'99:99')));}
function previewRows(items,limit){return items.slice(0,limit).map(e=>'<button class="tp-previewrow" type="button" data-tp="original" '+actions(e)+'><span>'+E(e.title||e.name)+'</span><small>'+E(e.time?time(e.time):e.due?'Due':'Anytime')+'</small></button>').join('');}
function priorities(p){const keys=arr(data().priorities?.[day()]),all=[...M.records(state),...M.deadlines(state)];const items=keys.map(k=>all.find(t=>M.key(t)===k)).filter(Boolean);return header('Top 3 priorities',btn('priority-picker','Edit','tp-link'))+(items.length?items.map(t=>row(t,M.done(t)?'completed':t.date&&t.date<day()?'overdue':t.date===day()?'due':'planned')).join(''):'<div class="tp-priority-empty">'+[1,2,3].map(n=>btn('priority-picker','<span>'+n+'</span> Choose a priority','tp-priority-slot')).join('')+'</div>');}
function meals(){const plan=data().meals?.[day()]||{},kPlan=state.settings?.kitchen?.mealPlannerV825?.days?.[day()]||{};return header('Today’s meals',btn('meal-editor','Plan','tp-link'))+['Breakfast','Lunch','Dinner'].map(m=>'<div class="tp-previewrow"><strong>'+m+'</strong><span>'+E(plan[m]||kPlan[m]?.label||'Not planned')+'</span></div>').join('')+btn('kitchen','Open Kitchen','tp-link');}

const fmtDur=n=>{n=Math.max(0,Math.round(Number(n)||0));return (n>=60?Math.floor(n/60)+'h'+(n%60?' '+n%60+'m':''):n+' min');};
const planning=()=>M.planningWindow(data().planningWindow);
const capFor=(date=day(),futureOnly=false)=>{const w=planning(),start=futureOnly&&date===day()?Math.min(w.end,Math.max(w.start,Math.ceil(now()/5)*5)):w.start;return M.capacity(M.schedule(agendaFor(date),0).timed,start,w.end);};
const usable=(date=day())=>capFor(date,true).openings.filter(g=>g.end-g.start>=planning().min);
const countFor=id=>({small:2,medium:3,large:6})[prefs().sizes[id]||'medium']||3;
const meta=s=>'<p class="tp-meta">'+E(s)+'</p>';
const metric=(label,value)=>'<div class="tp799-metric"><strong>'+E(value)+'</strong><small>'+E(label)+'</small></div>';
const metrics=(pairs)=>'<div class="tp799-metrics">'+pairs.map(([label,value])=>metric(label,value)).join('')+'</div>';
const clockLabel=m=>time(m===1440?'24:00':M.clock(m));
const dueLabel=t=>t.date?(t.date===day()?'Due today':t.date<day()?'Overdue · '+fmtDate(t.date):'Due '+fmtDate(t.date)):'No deadline';
function planRow(t,reason='',opening=null,date=day()){return '<div class="tp799-row"><div><strong>'+E(title(t))+'</strong><small>'+E([ctx(t),dueLabel(t),reason,Number(t.minutes)>0?fmtDur(t.minutes):'No estimate'].filter(Boolean).join(' · '))+'</small></div>'+btn('plan','Plan','tp-link',actions(t)+(opening?' data-start="'+E(M.clock(opening.start))+'" data-duration="'+E(t.minutes)+'" data-date="'+E(date)+'"':''))+'</div>';}
function capacityBody(date=day()){const c=capFor(date),w=planning();const vals=[['Planned work',c.work,'work'],['Fixed events',c.fixed,'fixed'],['Open time',c.free,'free']];return meta(dateText(date)+' · '+clockLabel(w.start)+'–'+clockLabel(w.end))+metrics(vals.map(([l,v])=>[l,fmtDur(v)]))+'<div class="tp799-capacity" aria-label="Daily workload">'+vals.map(([l,v,k])=>'<span class="tp799-'+k+'" style="flex:'+v+'" title="'+E(l+': '+fmtDur(v))+'"></span>').join('')+'</div>'+vals.map(([l,v,k])=>'<div class="tp799-legend"><i class="tp799-'+k+'"></i><span>'+E(l)+'</span><strong>'+E(fmtDur(v))+'</strong></div>').join('')+(c.overlap?meta(fmtDur(c.overlap)+' overlapping time; fixed events take precedence in the capacity breakdown.'):'');}
function windowsBody(date=day(),limit=6){const g=usable(date);return meta('Openings of '+planning().min+' minutes or more')+(g.length?g.slice(0,limit).map(x=>'<div class="tp799-window"><div><strong>'+E(clockLabel(x.start)+' – '+clockLabel(x.end))+'</strong><small>'+E(fmtDur(x.end-x.start))+'</small></div>'+btn('choose','Plan task','tp-link','data-start="'+M.clock(x.start)+'" data-duration="'+Math.min(720,x.end-x.start)+'" data-date="'+E(date)+'"')+'</div>').join('')+meta(fmtDur(g.reduce((n,x)=>n+x.end-x.start,0))+' in usable openings'):empty('No usable openings. Adjust planning hours or reschedule work.'));}
function workloadDialog(date=day()){const el=openModal('Workload',capacityBody(date)+'<div class="tp-card">'+header('Available work windows')+windowsBody(date,99)+'</div>'+btn('planning-hours','Adjust planning hours')+btn('close','Close','tp-primary'));return el;}
function planningHours(){const w=planning(),el=openModal('Planning preferences','<form>'+field('Day starts','start',M.clock(w.start),'time','required')+field('Day ends','end',M.clock(Math.min(1439,w.end)),'time','required')+field('Minimum opening (minutes)','min',w.min,'number','required min="5" max="720" step="1"')+meta('These settings affect availability suggestions, not existing events or deadlines.')+'<p class="tp-error" role="alert"></p><button class="tp-btn tp-primary" type="submit">Apply</button></form>');el.querySelector('form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);if(M.minutes(f.get('end'))<=M.minutes(f.get('start'))){el.querySelector('.tp-error').textContent='End time must be after start time.';return;}updateData({planningWindow:{start:f.get('start'),end:f.get('end'),min:Number(f.get('min'))}});closeModal();rerender();};}
function weeklyBody(){const d=new Date(day()+'T12:00:00Z'),monday=M.addDays(day(),-((d.getUTCDay()+6)%7)+weekOffset*7),days=Array.from({length:7},(_,i)=>{const date=M.addDays(monday,i);return {date,...capFor(date)}}),max=Math.max(60,...days.map(x=>x.total));return '<div class="tp-heading">'+meta(fmtDate(monday)+' – '+fmtDate(days[6].date))+'<div class="tp-pills">'+btn('week-prev','Prev','tp-link')+btn('week-next','Next','tp-link')+'</div></div><div class="tp799-week"><div class="tp799-axis">'+[max,max*.75,max*.5,max*.25,0].map(x=>'<small>'+E(fmtDur(x))+'</small>').join('')+'</div>'+days.map((x,i)=>'<button class="tp799-day" type="button" data-tp="workload-detail" data-date="'+E(x.date)+'" aria-label="'+E(dateText(x.date)+': '+fmtDur(x.work)+' planned, '+fmtDur(x.fixed)+' events')+'"><span class="tp799-daybar"><i class="tp799-fixed" style="height:'+x.fixed/max*100+'%"></i><i class="tp799-work" style="height:'+x.work/max*100+'%"></i></span><small>'+['M','T','W','T','F','S','S'][i]+'</small></button>').join('')+'</div><div class="tp799-legend"><i class="tp799-work"></i><span>Planned work</span><i class="tp799-fixed"></i><span>Events</span></div>'+meta('Tap a day for its workload details.');}
function sessions(){return arr(data().focusSessions).filter(x=>x.date===day());}
function trackingBody(){const list=sessions(),total=list.reduce((n,x)=>n+Number(x.seconds||0),0),spaces={};for(const x of list){const key=x.spaceId||'general';spaces[key]=(spaces[key]||0)+Number(x.seconds||0);}return (list.length?metrics([['Actual focus time',fmtDur(total/60)],['Completed sessions',String(list.length)]])+Object.entries(spaces).map(([k,v])=>'<div class="tp799-legend"><strong>'+E(k==='general'?'General focus':spaceName(k))+'</strong><span></span><small>'+E(fmtDur(v/60))+'</small></div>').join(''):empty('No focus sessions recorded. Complete a focus session to see actual work time.'))+btn('session-history','Session history','tp-link')+btn('timer-config',loadTimer()&&!focusTimer.recorded?'Open focus session':'Start focus','tp-link');}
function history(){const list=arr(data().focusSessions).slice().reverse();openModal('Focus session history',(list.length?list.map(x=>'<div class="tp799-row"><div><strong>'+E(x.title)+'</strong><small>'+E(fmtDate(x.date)+' · '+fmtDur(x.seconds/60))+'</small></div></div>').join(''):empty('No sessions recorded.'))+btn('close','Done','tp-primary'));}
let widgetFactories={};
function renderPlanner(){
 if(window.LifeHubSeriesV801?.sync())save();
 const date=day(),p=getPlan(date),s=M.schedule(agendaFor(date),now()),q=prefs(),total=p.open.length+p.completed.length,pc=progress(p.completed.length,total),tm=listTomorrow(M.addDays(date,1)),upcoming=[...M.records(state),...M.deadlines(state)].filter(t=>!M.closed(t)&&t.date>date&&t.date<=M.addDays(date,7)).sort((a,b)=>a.date.localeCompare(b.date));
 const widgets={
 next:()=>section('next',nextWidget(s)),
 stats:()=>'<div class="tp-stats" data-tp-widget="stats"'+(/^#[0-9a-f]{6}$/i.test(q.colors.stats||'')?' style="--tp-card-color:'+E(q.colors.stats)+'"':'')+'>'+[['due',p.due.length,'Due today','list'],['overdue',p.overdue.length,'Overdue','alert'],['events',s.timed.length+s.anytime.length,'Events','calendar']].map(([k,n,l,i])=>btn(k==='events'?'jump-schedule':'filter:'+k,'<span class="tp-stat-icon">'+icon(i)+'</span><span class="tp-stat-copy"><b>'+n+'</b><span>'+l+'</span></span>','tp-stat tp-stat-'+k)).join('')+'</div>',
 focus:()=>section('focus',taskWidget(p)),timeline:()=>section('timeline',scheduleWidget(s)),
 priorities:()=>section('priorities',priorities(p)),progress:()=>section('progress',header('Daily progress','<small class="tp-good">'+pc+'%</small>')+'<div class="tp-ringrow"><div class="tp-ring" style="--tp-progress:'+pc+'%"><span>'+p.completed.length+'/'+total+'</span></div><div><strong>'+p.completed.length+' task'+(p.completed.length===1?'':'s')+' completed</strong><p class="tp-meta">'+p.open.length+' remaining in your daily plan.</p></div></div>'),
 routines:()=>section('routines',header('Daily routines')+(p.routines.length?p.routines.map(t=>row(t,'routines')).join(''):empty('No routines due today.'))),
 timer:()=>section('timer',header('Focus session')+'<p class="tp-meta" id="tpTimerTitle">'+E(focusTimer?.title||'Choose a task to focus on')+'</p><div class="tp-timer" id="tpTimerClock">25:00</div><div class="tp-pills">'+btn('timer-start',focusTimer?.running?'Pause':'Start focus','tp-primary')+btn('timer-config','Change duration')+btn('timer-finish','Finish session','tp-link')+btn('timer-reset','Reset','tp-link')+'</div>'),
 notes:()=>section('notes',header('Daily notes')+'<textarea id="tpDailyNote" rows="4" placeholder="What’s on your mind today?">'+E(data().notes?.[date]||'')+'</textarea>'+btn('save-note','Save note')),
 meals:()=>section('meals',meals()),deadlines:()=>section('deadlines',header('Upcoming deadlines')+(upcoming.length?upcoming.slice(0,8).map(e=>'<button type="button" class="tp-previewrow" data-tp="original" '+actions(e)+'><span>'+E(title(e))+'</span><small>'+E(fmtDate(e.date))+'</small></button>').join(''):empty('Nothing due in the next seven days.'))+btn('calendar','Open calendar','tp-link')),
 tomorrow:()=>section('tomorrow',header('A look at tomorrow','<small>'+tm.length+' items</small>')+(tm.length?previewRows(tm,Math.max(1,Math.min(30,Number(q.tomorrowLimit)||5))):empty('Nothing scheduled yet.'))),
 quick:()=>section('quick',header('Quick capture')+'<div class="tp-pills">'+btn('new-task','+ Task')+btn('event','+ Event')+btn('new-note','+ Note')+btn('inbox','Inbox')+'</div>'),
 workload:()=>section('workload',header(names.workload)+capacityBody()+btn('workload-detail','View workload','tp-link')),
 unscheduled:()=>{const list=M.unscheduled(state);return section('unscheduled',header(names.unscheduled,'<small>'+list.length+'</small>')+meta('Tasks without a work date')+(list.length?list.slice(0,countFor('unscheduled')).map(t=>planRow(t)).join(''):empty('Everything has a work date.'))+btn('choose-unscheduled','View all tasks','tp-link'));},
 windows:()=>section('windows',header(names.windows)+windowsBody(date,countFor('windows'))+btn('planning-hours','Adjust planning hours','tp-link')),
 weeklyWorkload:()=>section('weeklyWorkload',header(names.weeklyWorkload)+weeklyBody()),
 suggestions:()=>{const list=M.suggestions(state,date,usable(date));return section('suggestions',header(names.suggestions)+meta('Based on deadlines, priorities and available time.')+(list.length?list.slice(0,countFor('suggestions')).map(t=>planRow(t,'Fits an opening',t.opening)).join(''):empty('No eligible tasks fit your available time.'))+meta('Nothing is scheduled without your approval.'));},
 timeTracking:()=>section('timeTracking',header(names.timeTracking)+trackingBody()),
 recurringUpcoming:()=>section('recurringUpcoming',header(names.recurringUpcoming)+(window.LifeHubSeriesV801?.widget('recurringUpcoming',q.sizes.recurringUpcoming)||empty('No recurring commitments.'))),
 weeklyConsistency:()=>section('weeklyConsistency',header(names.weeklyConsistency)+(window.LifeHubSeriesV801?.widget('weeklyConsistency',q.sizes.weeklyConsistency)||empty('No recurring tasks.'))),
 academicExams:()=>section('academicExams',header(names.academicExams)+(window.LifeHubAcademicV802?.widget('academicExams',q.sizes.academicExams)||empty('No academic data.'))),
 academicWorkload:()=>section('academicWorkload',header(names.academicWorkload)+(window.LifeHubAcademicV802?.widget('academicWorkload',q.sizes.academicWorkload)||empty('No academic data.'))),
 academicGoals:()=>section('academicGoals',header(names.academicGoals)+(window.LifeHubAcademicV802?.widget('academicGoals',q.sizes.academicGoals)||empty('No academic data.'))),
 academicMilestones:()=>section('academicMilestones',header(names.academicMilestones)+(window.LifeHubAcademicV802?.widget('academicMilestones',q.sizes.academicMilestones)||empty('No academic data.'))),
 academicDeadlines:()=>section('academicDeadlines',header(names.academicDeadlines)+(window.LifeHubAcademicV802?.widget('academicDeadlines',q.sizes.academicDeadlines)||empty('No academic data.'))),
 academicReviews:()=>section('academicReviews',header(names.academicReviews)+(window.LifeHubAcademicV802?.widget('academicReviews',q.sizes.academicReviews)||empty('No academic data.')))
 };
 widgetFactories=widgets;
 const shown=k=>!q.hidden.includes(k),get=k=>shown(k)?widgets[k]():'';let panels;
 if(q.custom){panels='<div class="tp-customgrid tp-independent">'+M.widgetBands(q.order,q.hidden,q.sizes).map(b=>b.wide?get(b.wide):'<div class="tp-stack-row">'+b.columns.map(col=>'<div class="tp-stack">'+col.map(get).join('')+'</div>').join('')+'</div>').join('')+'</div>';}
 else{panels=(shown('next')||shown('stats')?'<div class="tp-summary'+(shown('next')&&shown('stats')?'':' tp-summary-single')+'">'+get('next')+get('stats')+'</div>':'')+'<div class="tp-columns"><div class="tp-col">'+['focus','priorities','routines','notes'].map(get).join('')+'</div><div class="tp-col">'+['timeline','progress','timer','meals','deadlines','tomorrow','quick',...M.optionalWidgets].map(get).join('')+'</div></div>';}
 const root=document.getElementById('main');root.innerHTML='<div class="today tp-root tp-'+E(q.density)+'"><header class="tp-header"><div class="tp-headerline"><div class="tp-header-copy"><span class="tp-date">'+E(dateText(date).toUpperCase())+'</span><h1>Today</h1><p>'+p.open.length+' open '+(p.open.length===1?'item':'items')+' · '+(s.timed.length+s.anytime.length)+' scheduled '+(s.timed.length+s.anytime.length===1?'event':'events')+'</p></div><div class="tp-header-actions lhTodayHeaderActionsV694">'+btn('customize',icon('sliders')+'<span>Customize</span>','tp-toolbar','aria-label="Customize Today"')+btn('add',icon('plus')+'<span>Add to Today</span>','tp-toolbar tp-primary','aria-label="Add to Today"')+'</div></div></header>'+panels+'</div>';
 root.querySelector('.tp-root').addEventListener('click',handleClick);
 root.querySelector('.tp-root').addEventListener('change',handleCheck);bindTimelineDrag(root.querySelector('.tp-root'));bindCommon();tickTimer();
}
function rerender(){if(view==='today')renderPlanner();}
function handleCheck(e){const b=e.target;if(!b.matches('[data-tp-check]'))return;const kind=b.dataset.tpCheck,id=b.dataset.id,t=find(kind,id);if(!t)return;try{
 if(kind==='routine'||kind==='personalAdmin'){if(b.checked){if(window.LifeHubRecurrence){Object.assign(t,window.LifeHubRecurrence.apply(t,kind,'completed',{completedOn:day()}).record);}else{if(kind==='routine'){completeRoutine(id);return;}window.LifeHubPersonalV642?.complete(kind,id);return;}}else if(b.dataset.occurrence){Object.assign(t,window.LifeHubRecurrence.undo(t,kind,b.dataset.occurrence).record);}else return;}
 else if(kind==='opportunity'){M.setOpportunityChecked(t,b.checked,new Date().toISOString());}
 else {M.setTaskChecked(t,b.checked,new Date().toISOString());}
 save();rerender();toast(b.checked?'Task completed':'Task reopened');
 }catch(err){b.checked=!b.checked;toast('Could not update: '+err.message);}}
function openModal(title,body,drawer=false){closeModal();const el=document.createElement('div');el.className='tp-modal'+(drawer?' tp-drawer':'');el.innerHTML='<div class="tp-overlay" data-tp="close"></div><section class="tp-dialog" role="dialog" aria-modal="true" aria-label="'+E(title)+'"><div class="tp-heading"><h2>'+E(title)+'</h2>'+btn('close','×','tp-icon','aria-label="Close"')+'</div>'+body+'</section>';document.body.append(el);modal=el;el.addEventListener('click',handleClick);el.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();if(e.key==='Tab'){const focusable=[...el.querySelectorAll('button:not([disabled]),input,select,textarea')];if(!focusable.length)return;if(e.shiftKey&&document.activeElement===focusable[0]){e.preventDefault();focusable.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===focusable.at(-1)){e.preventDefault();focusable[0].focus()}}});el.querySelector('input,select,button')?.focus();return el;}
function closeModal(){modal?.remove();modal=null;}
const field=(label,name,value,type='text',extra='')=>'<label class="tp-field">'+E(label)+'<input name="'+name+'" type="'+type+'" value="'+E(value)+'" '+extra+'></label>';
const select=(label,name,choices,value)=>'<label class="tp-field">'+E(label)+'<select name="'+name+'">'+choices.map(([k,l])=>'<option value="'+E(k)+'" '+(String(k)===String(value)?'selected':'')+'>'+E(l)+'</option>').join('')+'</select></label>';
function choose(start='',duration='',date=day(),onlyUnscheduled=false){const list=(onlyUnscheduled?M.unscheduled(state):M.records(state).filter(t=>!M.closed(t))).sort((a,b)=>String(a.date||'9999').localeCompare(String(b.date||'9999')));const el=openModal('Plan a task','<p class="tp-meta">Select existing work. Its due date will not change.</p><input id="tpFindTask" class="tp-search" placeholder="Search tasks" aria-label="Search tasks"><div id="tpChooseList">'+list.map(t=>'<button class="tp-previewrow" type="button" data-tp="plan" '+actions(t)+' data-start="'+E(start)+'" data-duration="'+E(start&&Number(t.minutes)>0?Math.min(Number(duration)||720,Number(t.minutes)):duration)+'" data-date="'+E(date)+'"><span>'+E(title(t))+'</span><small>'+E([ctx(t),dueLabel(t),Number(t.minutes)>0?fmtDur(t.minutes):'No estimate'].join(' · '))+'</small></button>').join('')+'</div>'+(!list.length?empty('No unfinished tasks. Create one first.'):'')+btn('new-task','+ New task','tp-primary'));el.querySelector('#tpFindTask').oninput=e=>{const q=e.target.value.toLowerCase();el.querySelectorAll('#tpChooseList button').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(q))};}
function plan(kind,id,start='',duration='',date=''){const t=find(kind,id);if(!t)return;if(!['task','orgTask'].includes(kind)||M.closed(t)){closeModal();openOriginal(kind,id);return;}const key=kind+':'+id;const el=openModal(t.workDate?'Reschedule work':'Plan work','<div class="tp-card tp799-identity"><h3>'+E(title(t))+'</h3>'+meta(ctx(t))+meta('Deadline (unchanged): '+(t.date?fmtDate(t.date):'No deadline')+(t.time?' · '+time(t.time):''))+meta('Task estimate: '+(Number(t.minutes)>0?fmtDur(t.minutes):'Not set'))+'</div><form id="tpPlanForm"><div class="tp-card"><h3>Planned work</h3>'+meta('Choose when you will work. The deadline and task estimate do not change.')+field('Work date','date',date||t.workDate||day(),'date','required')+'<div class="tp799-pair">'+field('Start time (optional)','start',start||t.workStart||'','time')+field('Session duration (minutes)','duration',duration||t.workDuration||t.minutes||30,'number','min="5" max="720" step="1" required')+'</div><p id="tp799End" class="tp-meta"></p></div><div id="tp799Conflict" class="tp799-notice" role="status"></div><div id="tp799Alternatives"></div><label id="tp799Allow" hidden><input type="checkbox" name="allow"> Allow this overlap anyway</label><label><input type="checkbox" name="pin"> Add to this day’s top 3</label><div class="tp-error" id="tpPlanError" role="alert"></div><div class="tp799-actions">'+btn('close','Cancel','tp-link')+'<button class="tp-btn tp-primary" type="submit">Save plan</button></div></form><div class="tp-card">'+header('Quick actions')+btn('focus-task','Start focus','tp-link',actions({kind,id}))+btn('complete-now','Mark complete','tp-link',actions({kind,id}))+btn('move-tomorrow','Move work to tomorrow','tp-link',actions({kind,id}))+btn('unplan','Remove work plan','tp-link',actions({kind,id}))+btn('original','Open original record','tp-link',actions({kind,id}))+'</div>');
 const form=el.querySelector('form'),get=()=>({date:form.elements.date.value,start:form.elements.start.value,duration:Number(form.elements.duration.value)});function check(reset=false){const x=get(),err=M.validatePlan(x.date,x.start,x.duration),items=M.dateOK(x.date)?M.schedule(agendaFor(x.date),0).timed:[],clash=err?[]:M.conflicts(items,x.start,x.duration,kind,id),notice=el.querySelector('#tp799Conflict'),alternatives=el.querySelector('#tp799Alternatives');if(reset)form.elements.allow.checked=false;el.querySelector('#tp799Allow').hidden=!clash.length;notice.classList.toggle('tp799-warning',!!clash.length);notice.textContent=err?'':clash.length?'This overlaps: '+clash.map(z=>z.title+' ('+clockLabel(z.startMinute)+'–'+clockLabel(z.endMinute??z.startMinute+15)+')').join('; '):x.start?'Fits your day — no scheduling conflicts.':'No time block yet. Choose a start time later.';el.querySelector('#tp799End').textContent=!err&&x.start?'Ends at '+clockLabel(M.minutes(x.start)+x.duration):'';el.querySelector('#tpPlanError').textContent=err;form.querySelector('[type=submit]').disabled=!!err||!!clash.length&&!form.elements.allow.checked;alternatives.replaceChildren();if(clash.length){const w=planning(),g=M.capacity(items.filter(z=>!(z.planned&&z.kind===kind&&String(z.id)===String(id))),w.start,w.end).openings.filter(z=>z.end-z.start>=x.duration).slice(0,3);for(const z of g){const b=document.createElement('button');b.type='button';b.className='tp-btn';b.textContent='Use '+clockLabel(z.start)+' – '+clockLabel(z.start+x.duration);b.onclick=()=>{form.elements.start.value=M.clock(z.start);check(true)};alternatives.append(b)}}return {x,err,clash};}
 form.elements.pin.checked=arr(data().priorities?.[get().date]).includes(key);for(const n of ['date','start','duration'])form.elements[n].addEventListener('input',()=>{if(n==='date')form.elements.pin.checked=arr(data().priorities?.[get().date]).includes(key);check(true)});form.elements.allow.onchange=()=>check();check();
 form.onsubmit=e=>{e.preventDefault();const {x,err,clash}=check();if(err||clash.length&&!form.elements.allow.checked)return;if(clash.length&&!confirm('Save this intentional overlap? Other events will remain unchanged.'))return;const live=find(kind,id);if(!live||M.closed(live)){closeModal();rerender();return;}const keys=arr(data().priorities?.[x.date]);if(form.elements.pin.checked&&!keys.includes(key)&&keys.length>=3){el.querySelector('#tpPlanError').textContent='This day already has three priorities.';return;}live.workDate=x.date;live.workStart=x.start;live.workDuration=x.duration;state.settings.todayPlannerV734={...data(),priorities:{...data().priorities,[x.date]:form.elements.pin.checked?[...new Set([...keys,key])]:keys.filter(k=>k!==key)}};save();closeModal();rerender();toast('Work plan saved · deadline and estimate unchanged');};}
function pickPriorities(){const keys=arr(data().priorities?.[day()]);const list=[...M.records(state),...M.deadlines(state)].filter(t=>!M.closed(t)||keys.includes(M.key(t)));const el=openModal('Top 3 priorities','<p class="tp-meta">Pick up to three existing responsibilities.</p><form id="tpPriorityForm">'+list.map(t=>'<label class="tp-prefrow"><input type="checkbox" name="priority" value="'+E(M.key(t))+'" '+(keys.includes(M.key(t))?'checked':'')+'><span>'+E(title(t))+'</span></label>').join('')+'<p class="tp-error"></p><button type="submit" class="tp-btn tp-primary">Save priorities</button></form>');el.querySelector('form').onsubmit=e=>{e.preventDefault();const k=new FormData(e.target).getAll('priority');if(k.length>3){el.querySelector('.tp-error').textContent='Choose no more than three.';return;}updateData({priorities:{...data().priorities,[day()]:k}});closeModal();rerender();};}
function widgetLayout(device=layoutKey()){const p=prefs(device),visual=state.settings.visualLayoutsV784?.today?.[device];return {order:p.order,hidden:[...new Set([...p.hidden,...arr(visual?.hidden).filter(k=>names[k])])],sizes:p.sizes,colors:p.colors};}
function widgetCatalog(){return defaultOrder.map(id=>({id,name:names[id]}));}
function widgetPreview(id){const fn=widgetFactories[id];if(!fn)return null;const temp=document.createElement('template');temp.innerHTML=fn();return temp.content.firstElementChild;}
function saveWidgetVisibility(device,layout){const base=widgetLayout(device),ids=arr(layout.order).filter(k=>names[k]);state.settings.todayUiV734={...settings(),[device]:{...base,order:[...new Set([...base.order,...ids])],hidden:base.order.filter(k=>ids.includes(k)?arr(layout.hidden).includes(k):base.hidden.includes(k))}};}
function syncGalleryVisibility(device,before,after){const visual=state.settings.visualLayoutsV784?.today?.[device];if(!visual)return;const changed=defaultOrder.filter(k=>before.hidden.includes(k)!==after.hidden.includes(k));if(!changed.length)return;visual.hidden=[...new Set([...arr(visual.hidden).filter(k=>!changed.includes(k)),...changed.filter(k=>after.hidden.includes(k))])];}
function customize(){const p=prefs(),key=layoutKey(),U=window.LifeHubUniversalCustomize;if(U){const cards=defaultOrder.map(id=>({id,name:names[id],essential:['next','focus','timeline'].includes(id),optional:defaultHidden.includes(id),sizes:['next','stats'].includes(id)?[]:['small','medium','large']}));const base=widgetLayout(key),initialLayouts=Object.fromEntries(['desktop','tablet','mobile'].map(d=>[d,widgetLayout(d)]));return U.open({name:'Today',title:'Customize Today',values:U.pageValues('today',{density:p.density,mode:p.mode,accentMode:p.accentMode,sort:p.sort,taskLimit:p.taskLimit,tomorrowLimit:p.tomorrowLimit}),cards,cardColors:true,cardOutline:(id,d)=>d.cardOutlines?.[id]||d.cardOutline,layouts:{default:base,...initialLayouts},defaultLayouts:{default:{order:defaultOrder,hidden:defaultHidden,sizes:{},colors:{}}},layoutFields:[['density','Spacing','Space between cards.',['compact','comfortable','spacious']]],preferences:[['mode','Schedule view','Default schedule display.',[['agenda','Agenda'],['blocks','Time blocks']]],['accentMode','Event color indicators','Course and event colors always match their records; choose a fallback for other items.',[['space','Space colors'],['global','Highlight Color']]],['sort','Sort tasks','Order your tasks.',[['due','Due date'],['priority','Priority']]],['taskLimit','Tasks shown','Initial task list.',['3','5','7','all']],['tomorrowLimit','Tomorrow items','Number of preview items.',['3','5','7']]],onSave:(d,ls)=>{U.savePage('today',d);const patch={density:d.density,mode:d.mode,accentMode:d.accentMode,sort:d.sort,taskLimit:d.taskLimit,tomorrowLimit:Number(d.tomorrowLimit)};for(const k of ['desktop','tablet','mobile']){patch[k]=window.LifeHubCustomizeModel.layout(ls[k]||ls.default,cards);syncGalleryVisibility(k,initialLayouts[k],patch[k]);}patchPrefs(patch);rerender();U.decoratePage();}});}const el=openModal('Customize Today','<p class="tp-meta">Make your daily workspace yours.</p><form id="tpCustomizeForm"><div class="tp-card">'+select('Layout density','density',[['compact','Compact'],['comfortable','Comfortable'],['spacious','Spacious']],p.density)+select('Default schedule view','mode',[['agenda','Agenda'],['blocks','Time blocks']],p.mode)+select('Other event accents','accentMode',[['space','Space colors'],['global','Global accent']],p.accentMode)+select('Task sort','sort',[['due','Due date'],['priority','Priority']],p.sort)+select('Tasks shown','taskLimit',[['3','3'],['5','5'],['7','7'],['all','All']],p.taskLimit)+select('Tomorrow items','tomorrowLimit',[[3,'3'],[5,'5'],[7,'7']],p.tomorrowLimit)+'</div><div class="tp-card">'+header('Visible widgets')+'<p class="tp-meta">Editing '+key+' layout. Reorder with the arrows.</p><div id="tpWidgetOrder">'+p.order.map(k=>'<div class="tp-prefrow" data-widget="'+k+'"><input type="checkbox" name="show-'+k+'" '+(!p.hidden.includes(k)?'checked':'')+' aria-label="Show '+E(names[k])+'"><span>'+E(names[k])+'</span>'+btn('up','↑','tp-icon-plain','aria-label="Move '+E(names[k])+' up"')+btn('down','↓','tp-icon-plain','aria-label="Move '+E(names[k])+' down"')+'</div><div class="tp-widget-options" data-for="'+k+'">'+select('Size','size-'+k,[['small','Small'],['medium','Medium'],['large','Large']],p.sizes[k]||'medium')+'<label class="tp-field tp-colorfield">Card color<input type="color" name="color-'+k+'" value="'+E(p.colors[k]||'#ffffff')+'"><input type="checkbox" name="use-color-'+k+'" '+(p.colors[k]?'checked':'')+'> Custom</label></div>').join('')+'</div></div><div class="tp-pills"><button class="tp-btn tp-primary" type="submit">Done</button>'+btn('reset-layout','Restore defaults')+'</div></form>',true);
 el.querySelector('form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),order=[...el.querySelectorAll('[data-widget]')].map(x=>x.dataset.widget),hidden=order.filter(k=>!f.has('show-'+k)),sizes={},colors={};for(const k of order){sizes[k]=f.get('size-'+k);if(f.has('use-color-'+k))colors[k]=f.get('color-'+k);}patchPrefs({density:f.get('density'),mode:f.get('mode'),accentMode:f.get('accentMode'),sort:f.get('sort'),taskLimit:f.get('taskLimit'),tomorrowLimit:Number(f.get('tomorrowLimit')),[key]:{order,hidden,sizes,colors}});closeModal();rerender();toast('Today preferences saved');};}
function mealEditor(){const p=data().meals?.[day()]||{};const el=openModal('Plan today’s meals','<form id="tpMealForm">'+['Breakfast','Lunch','Dinner'].map(m=>field(m,m,p[m]||'')).join('')+'<button class="tp-btn tp-primary" type="submit">Save meals</button></form>');el.querySelector('form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),meals=Object.fromEntries(['Breakfast','Lunch','Dinner'].map(m=>[m,String(f.get(m)||'')]));updateData({meals:{...data().meals,[day()]:meals}});closeModal();rerender();};}
function loadTimer(){if(!focusTimer&&data().activeFocus&&typeof data().activeFocus==='object')focusTimer={...data().activeFocus};return focusTimer;}
function persistTimer(){updateData({activeFocus:focusTimer?{...focusTimer}:null});}
function finishFocus(){const f=loadTimer();if(!f||f.recorded)return;const remaining=f.running?Math.max(0,Math.ceil((f.end-Date.now())/1000)):f.remaining;const seconds=Math.max(0,Math.min(f.duration*60,f.duration*60-remaining));f.remaining=remaining;f.running=false;f.recorded=true;const list=arr(data().focusSessions);const record={id:f.id,date:day(),title:f.title,key:f.key,spaceId:f.spaceId,courseId:find('task',String(f.key||'').replace(/^task:/,''))?.courseId||'',opportunityId:String(f.key||'').startsWith('opportunity:')?String(f.key).slice('opportunity:'.length):'',seconds,finishedAt:new Date().toISOString()};state.settings.todayPlannerV734={...data(),activeFocus:{...f},focusSessions:seconds>0&&!list.some(x=>x.id===f.id)?[...list,record]:list};save();toast(seconds>0?'Focus time recorded':'No elapsed focus time to record');renderFloatingFocus();if(view==='today'&&!modal)rerender();}
function startFocusForTask(item,durationMinutes){const rawKind=item?.kind||item?._taskSource||'task',id=item?.id!=null?String(item.id):'',key=id?rawKind+':'+id:'',taskTitle=item?.title||item?.name||'Focus session',spaceId=item?.spaceId||(rawKind==='orgTask'?'organizations':''),current=loadTimer();if(current&&!current.recorded&&current.key&&key&&current.key===key){if(!current.running){current.end=Date.now()+current.remaining*1000;current.running=true;}floatingExpanded=true;persistTimer();closeModal();tickTimer();rerender();toast('Focus resumed · '+taskTitle);return current;}if(current&&!current.recorded&&(current.running||current.remaining<current.duration*60)){if(typeof confirm==='function'&&!confirm('Replace active focus session ("'+(current.title||'Current session')+'") with "'+taskTitle+'"?'))return null;}const d=Math.max(1,Math.min(180,Math.round(Number(durationMinutes)||Number(current?.duration)||25)));focusTimer={id:'focus-'+Date.now()+'-'+Math.random().toString(36).slice(2),key,title:taskTitle,spaceId,duration:d,remaining:d*60,running:true,end:Date.now()+d*60000,recorded:false};floatingExpanded=true;persistTimer();closeModal();tickTimer();rerender();toast('Focus started · '+taskTitle);return focusTimer;}
function timerConfig(selected=''){const current=loadTimer();if(current&&!current.recorded&&(current.running||current.remaining<current.duration*60)){openModal('Focus session',meta(current.title+' · '+fmtDur(current.remaining/60)+' remaining')+btn('timer-start',current.running?'Pause':'Resume','tp-primary')+btn('timer-finish','Finish session','tp-link')+btn('close','Close'));return;}const list=[...M.records(state).filter(t=>!M.closed(t)),...arr(state.opportunities).filter(o=>M.schoolOpportunity(o)&&!o.scholarshipArchived&&String(o.scholarshipEligibility||'').toLowerCase()!=='ineligible'&&!/^(closed|rejected|withdrawn|declined|awarded|won|received|accepted|archived)$/i.test(String(o.status||''))).map(o=>({...o,kind:'opportunity',title:o.name||o.title,spaceId:'school'}))];const el=openModal('Start focus','<form id="tpFocusForm">'+select('Task or scholarship','task',[['','General focus'],...list.map(t=>[M.key(t),title(t)])],selected||current?.key||'')+field('Session length (minutes)','duration',current?.duration||25,'number','min="1" max="180" step="1" required')+meta('Actual focus time is recorded separately from your estimate and planned work.')+'<button class="tp-btn tp-primary" type="submit">Start focus</button></form>');el.querySelector('form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),d=Math.max(1,Math.min(180,Math.round(Number(f.get('duration'))||25))),k=f.get('task'),t=list.find(t=>M.key(t)===k);focusTimer={id:'focus-'+Date.now()+'-'+Math.random().toString(36).slice(2),key:k,title:t?title(t):'General focus',spaceId:t?.spaceId||'',duration:d,remaining:d*60,running:true,end:Date.now()+d*60000,recorded:false};floatingExpanded=true;persistTimer();closeModal();rerender();toast('Focus started');};}
let dragBlock=null,floatingExpanded=false,focusImmersive=false;
const focusPercent=f=>{const total=Math.max(60,(Number(f?.duration)||25)*60);return Math.max(0,Math.min(100,Math.round((total-Math.max(0,Number(f?.remaining)||0))/total*100)))};
const focusProgressColor=p=>p<34?'#dc4545':p<67?'#e4aa21':'#198754';
function bindTimelineDrag(scope){
 const grid=scope?.querySelector?.('.tp-timegrid');if(!grid)return;
 const startMin=Number(grid.dataset.gridStart||480),endMin=Number(grid.dataset.gridEnd||1380),scale=Number(grid.dataset.gridScale||62/60),preview=grid.querySelector('.tp-drop-preview');
 const hidePreview=()=>{if(preview){preview.hidden=true;preview.textContent='';}};
 const dropMinute=(clientY,duration)=>{
  const rect=grid.getBoundingClientRect(),relY=Math.max(0,clientY-rect.top);
  return M.snapMinute(startMin+relY/scale,15,startMin,endMin,duration);
 };
 grid.querySelectorAll('.tp-block[data-tp-draggable="1"]').forEach(b=>{
  b.addEventListener('dragstart',e=>{
   dragBlock={kind:b.dataset.kind,id:b.dataset.id,duration:Math.max(5,Math.min(720,Number(b.dataset.duration)||30))};
   b.classList.add('is-dragging');
   if(e.dataTransfer){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',b.dataset.kind+':'+b.dataset.id);}
  });
  b.addEventListener('dragend',()=>{b.classList.remove('is-dragging');dragBlock=null;hidePreview();});
  b.addEventListener('keydown',e=>{
   if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
   const delta=(e.key==='ArrowUp'?-1:1)*(e.altKey?30:15),cur=Number(b.dataset.startMin),dur=Math.max(5,Number(b.dataset.duration)||30);
   const t=find(b.dataset.kind,b.dataset.id);if(!t||!Number.isFinite(cur))return;
   e.preventDefault();
   const nextMin=M.snapMinute(cur+delta,15,0,1440,dur),nextStart=M.clock(nextMin),res=M.rescheduleWorkSession(t,day(),nextStart,dur);
   if(!res.ok){toast(res.error);return;}
   save();rerender();toast('Moved work session to '+time(nextStart));
   requestAnimationFrame(()=>document.querySelector('.tp-block[data-kind="'+b.dataset.kind+'"][data-id="'+b.dataset.id+'"]')?.focus());
  });
 });
 grid.addEventListener('dragover',e=>{
  if(!dragBlock)return;e.preventDefault();
  const min=dropMinute(e.clientY,dragBlock.duration),endM=Math.min(1440,min+dragBlock.duration);
  if(preview){preview.hidden=false;preview.style.top=((min-startMin)*scale)+'px';preview.style.height=Math.max(22,dragBlock.duration*scale-2)+'px';preview.textContent='Drop at '+time(M.clock(min))+' – '+time(endM===1440?'24:00':M.clock(endM));}
 });
 grid.addEventListener('dragleave',e=>{if(!grid.contains(e.relatedTarget))hidePreview();});
 grid.addEventListener('drop',e=>{
  if(!dragBlock)return;e.preventDefault();
  const d=dragBlock;dragBlock=null;hidePreview();
  const t=find(d.kind,d.id);if(!t)return;
  const min=dropMinute(e.clientY,d.duration),nextStart=M.clock(min),res=M.rescheduleWorkSession(t,day(),nextStart,d.duration);
  if(!res.ok){toast(res.error);return;}
  save();rerender();toast('Rescheduled work session to '+time(nextStart));
 });
}
function renderFloatingFocus(){
 const f=loadTimer(),existing=document.getElementById('lh807-floating-focus');
 if(!f||f.recorded){existing?.remove();focusImmersive=false;document.body?.classList?.remove?.('lh-focus-immersive');return}
 let panel=existing;
 if(!panel){
  panel=document.createElement('aside');panel.id='lh807-floating-focus';panel.setAttribute('aria-label','Active focus session');
  panel.innerHTML='<div class="lh807-immersive-toolbar"><span>Focus mode</span>'+btn('float-immersive','Expand focus','tp-link')+'</div><div class="lh807-float-head"><button type="button" class="lh807-float-pill" data-tp="float-toggle" aria-expanded="false" aria-label="Expand focus timer"><i class="lh807-float-dot" aria-hidden="true"></i><div class="lh807-float-meta"><strong data-focus-title></strong><span data-focus-sub></span></div><span class="lh807-float-clock" data-focus-clock></span></button><div class="lh807-float-actions">'+btn('timer-start','Pause','tp-primary')+btn('timer-finish','Finish','tp-link')+'</div></div><div class="lh807-float-drawer" hidden><div class="lh807-float-progress" role="progressbar" aria-label="Focus session progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span data-focus-bar></span></div><div class="lh807-float-extra">'+btn('timer-extend','+5 min')+btn('timer-reset','Reset','tp-link')+btn('open-today','Open Today','tp-link')+'</div></div>';
  panel.addEventListener('click',handleClick);document.body.append(panel);
 }
 const n=Math.max(0,f.remaining||0),pct=focusPercent(f);
 panel.dataset.expanded=(floatingExpanded||focusImmersive)?'true':'false';
 panel.dataset.immersive=focusImmersive?'true':'false';document.body?.classList?.toggle?.('lh-focus-immersive',focusImmersive);
 const immersiveBtn=panel.querySelector('[data-tp="float-immersive"]');if(immersiveBtn){immersiveBtn.textContent=focusImmersive?'Exit expanded focus':'Expand focus';immersiveBtn.setAttribute('aria-pressed',String(focusImmersive));}
 panel.dataset.running=f.running?'true':'false';
 panel.querySelector('[data-tp="float-toggle"]').setAttribute('aria-expanded',String(floatingExpanded));
 panel.querySelector('[data-focus-title]').textContent=f.title||'Focus session';
 panel.querySelector('[data-focus-sub]').textContent=(f.running?'In focus':'Paused')+' · '+pct+'%';
 panel.querySelector('[data-focus-clock]').textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 panel.querySelector('[data-tp="timer-start"]').textContent=f.running?'Pause':'Resume';
 const openTodayBtn=panel.querySelector('[data-tp="open-today"]');if(openTodayBtn)openTodayBtn.hidden=(typeof view!=='undefined'&&view==='today');
 const bar=panel.querySelector('[data-focus-bar]'),prog=panel.querySelector('.lh807-float-progress'),drawer=panel.querySelector('.lh807-float-drawer');
 if(bar){bar.style.width=pct+'%';bar.style.backgroundColor=focusProgressColor(pct);}
 if(prog)prog.setAttribute('aria-valuenow',String(pct));
 if(drawer)drawer.hidden=!(floatingExpanded||focusImmersive);
 const extend=panel.querySelector('[data-tp="timer-extend"]');if(extend)extend.disabled=f.duration>=180;
}
function tickTimer(){loadTimer();if(focusTimer?.running){focusTimer.remaining=Math.max(0,Math.ceil((focusTimer.end-Date.now())/1000));if(!focusTimer.remaining){finishFocus();}}
 const el=document.getElementById('tpTimerClock');if(el){const n=focusTimer?.remaining??1500;el.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');const b=document.querySelector('[data-tp="timer-start"]');if(b)b.textContent=focusTimer?.running?'Pause':focusTimer&&!focusTimer.recorded&&focusTimer.remaining<focusTimer.duration*60?'Resume':'Start focus';const titleEl=document.getElementById('tpTimerTitle');if(titleEl)titleEl.textContent=focusTimer?.title||'Choose a task to focus on';}renderFloatingFocus();}
function handleClick(e){const b=e.target.closest('[data-tp]');if(!b||b.type==='submit')return;const a=b.dataset.tp,k=b.dataset.kind,id=b.dataset.id;const act=()=>{closeModal();rerender();};
 if(a.startsWith('filter:')){filter=a.slice(7);if(prefs().hidden.includes('focus')){toast('Enable My tasks in Customize Today');return;}rerender();document.querySelector('[data-tp-widget="focus"]')?.scrollIntoView({block:'nearest',behavior:'smooth'});}
 else if(a.startsWith('mode:')){patchPrefs({mode:a.slice(5)});rerender();}
 else switch(a){
 case 'float-immersive':focusImmersive=!focusImmersive;floatingExpanded=true;renderFloatingFocus();break;
 case 'close':closeModal();break;case 'customize':customize();break;case 'past':past=!past;rerender();break;case 'completed':completedOpen=!completedOpen;rerender();break;case 'expand':expanded=!expanded;rerender();break;
 case 'jump-schedule':if(prefs().hidden.includes('timeline')){toast('Enable My schedule in Customize Today');break;}document.querySelector('[data-tp-widget="timeline"]')?.scrollIntoView({block:'nearest',behavior:'smooth'});break;
 case 'original':closeModal();openOriginal(k,id);break;case 'plan':plan(k,id,b.dataset.start,b.dataset.duration,b.dataset.date);break;case 'choose':choose(b.dataset.start,b.dataset.duration,b.dataset.date);break;case 'choose-unscheduled':choose('','',day(),true);break;
 case 'workload-detail':workloadDialog(b.dataset.date||day());break;case 'planning-hours':planningHours();break;case 'week-prev':weekOffset--;rerender();break;case 'week-next':weekOffset++;rerender();break;case 'session-history':history();break;case 'recurring-manager':window.LifeHubSeriesV801?.manager();break;case 'academic-open':window.LifeHubAcademicV802?.open(b.dataset.academic);break;case 'focus-task':startFocusForTask({...(find(k,id)||{id}),kind:k});break;case 'focus-now':{const rec=find(k,id)||{id,title:b.dataset.title||'Focus session'};startFocusForTask({...rec,kind:k});break;}
 case 'add':openModal('Add to Today','<div class="tp-card">'+btn('new-task','+ New task')+btn('choose','Plan existing task')+btn('event','+ New event')+btn('new-note','+ Note')+'</div>');break;
 case 'event':closeModal();openEditor('event',null,{date:day()});break;case 'new-task':closeModal();openEditor('task',null,{workDate:day()});break;case 'new-note':closeModal();openEditor('note',null,{date:day()});break;
 case 'calendar':closeModal();selectedDate=day();calendarCursor=new Date(day()+'T12:00:00');setView('calendar');break;case 'inbox':closeModal();setView('inbox');break;case 'kitchen':closeModal();if(typeof kitchenTab!=='undefined')kitchenTab='planner';window.openLifeHubSpace('kitchen',{reset:false});break;
 case 'complete-now':{const t=find(k,id);if(t&&!M.closed(t)){M.setTaskChecked(t,true,new Date().toISOString());save();act();toast('Task completed');}break;}
 case 'move-tomorrow':{const t=find(k,id);if(t)plan(k,id,t.workStart,t.workDuration,M.addDays(day(),1));break;}case 'unplan':{const t=find(k,id);if(t&&!M.closed(t)&&confirm('Remove the work plan? The task, deadline and estimate will stay unchanged.')){t.workDate='';t.workStart='';t.workDuration='';save();act();toast('Work plan removed · task preserved');}break;}
 case 'pin':{const key=k+':'+id,keys=arr(data().priorities?.[day()]);if(!keys.includes(key)&&keys.length>=3){toast('Choose no more than three priorities');break;}updateData({priorities:{...data().priorities,[day()]:keys.includes(key)?keys.filter(x=>x!==key):[...keys,key]}});act();break;}
 case 'priority-picker':pickPriorities();break;case 'save-note':{const v=document.getElementById('tpDailyNote')?.value||'';updateData({notes:{...data().notes,[day()]:v}});toast('Daily note saved');break;}
 case 'meal-editor':mealEditor();break;case 'timer-config':timerConfig();break;case 'float-toggle':{floatingExpanded=!floatingExpanded;renderFloatingFocus();break;}case 'timer-extend':{const f=loadTimer();if(!f||f.recorded)break;const duration=Number(f.duration)||25,extra=Math.min(5,180-duration);if(extra<=0)break;f.duration=duration+extra;f.remaining+=extra*60;if(f.running)f.end+=extra*60000;persistTimer();tickTimer();rerender();toast('Added 5 minutes to focus timer');break;}case 'open-today':{if(typeof setView==='function')setView('today');break;}case 'timer-start':{const f=loadTimer();if(!f||f.recorded){timerConfig();break;}if(f.running){f.remaining=Math.max(0,Math.ceil((f.end-Date.now())/1000));f.running=false;if(!f.remaining){finishFocus();break;}}else{f.end=Date.now()+f.remaining*1000;f.running=true;}persistTimer();closeModal();tickTimer();rerender();break;}
 case 'timer-finish':{const f=loadTimer();if(f&&!f.recorded&&confirm('Finish this focus session and record elapsed time?')){closeModal();finishFocus();}break;}
 case 'timer-reset':if(loadTimer()&&confirm('Reset this timer without recording unfinished time?')){focusTimer=null;persistTimer();tickTimer();rerender();}break;
 case 'up':case 'down':{const row=b.closest('[data-widget]'),opt=row?.nextElementSibling;if(!row||!opt)return;const other=a==='up'?row.previousElementSibling?.previousElementSibling:opt.nextElementSibling;if(!other)return;const otherOpt=other.nextElementSibling;if(a==='up'){other.before(row,opt);}else{otherOpt.after(row,opt);}break;}
 case 'reset-layout':{const s={...settings()};delete s[layoutKey()];s[layoutKey()]={order:defaultOrder,hidden:defaultHidden,sizes:{},colors:{}};state.settings.todayUiV734=s;save();closeModal();rerender();break;}
 }
}
renderToday=renderPlanner;
if(typeof lhSettingsCustomPanelV696==='function'){
 const oldPanel=lhSettingsCustomPanelV696;
 lhSettingsCustomPanelV696=function(tab){
   if(tab!=='todayV696')return oldPanel(tab);
   const el=document.getElementById('settingsBody');if(!el)return;
   el.innerHTML='<div class="surface card"><h2 class="sectionTitle">Customize Today</h2><p class="small muted">Manage your daily planner layout, widget colors, schedule view, and task preferences directly from Today.</p><button class="btn primary" id="tpOpenCustomize">Open Today customization</button></div>';
   el.querySelector('#tpOpenCustomize').onclick=()=>{setView('today');customize();};
 };
}
(function installPhase2CrossPageSyncV819(){
  const isArchivedV819 = t => String(t?.status || '').trim().toLowerCase() === 'archived';
  const isDoneClosedV819 = t => !isArchivedV819(t) && M.closed(t);
  const normTaskForView = t => t && isDoneClosedV819(t) && t.status !== 'Done' ? { ...t, status: 'Done' } : t;
  const withViewTasks = fn => function(){
    if (typeof state !== 'object' || !state || !Array.isArray(state.tasks)) return fn.apply(this, arguments);
    const rawTasks = state.tasks;
    state.tasks = rawTasks.map(normTaskForView);
    try { return fn.apply(this, arguments); } finally { state.tasks = rawTasks; }
  };
  const withViewOrgTasks = fn => function(){
    if (typeof state !== 'object' || !state || !Array.isArray(state.orgTasks)) return fn.apply(this, arguments);
    const rawOrgTasks = state.orgTasks;
    state.orgTasks = rawOrgTasks.map(normTaskForView);
    try { return fn.apply(this, arguments); } finally { state.orgTasks = rawOrgTasks; }
  };
  if (typeof FIELD_DEFS === 'object' && FIELD_DEFS && Array.isArray(FIELD_DEFS.opportunity)) {
    const sf = FIELD_DEFS.opportunity.find(f => Array.isArray(f) && f[0] === 'status');
    if (sf) sf[2] = 'select:Saved|Preparing|Applied|Submitted|Interview|Offer|Finalist|Awarded|Declined|Closed';
  }
  if (typeof openEditor === 'function') {
    const prevOpenEditor = openEditor;
    openEditor = function(kind, id = null, defaults = {}){
      const res = prevOpenEditor.apply(this, arguments);
      if (typeof document !== 'undefined' && id != null && typeof entityArray === 'function') {
        const rec = entityArray(kind).find(x => String(x.id) === String(id));
        const back = document.getElementById('editorBack');
        if (rec && back) {
          for (const sel of back.querySelectorAll('select[data-field]')) {
            const k = sel.dataset.field, v = rec[k];
            if (v !== undefined && v !== null && v !== '' && !Array.from(sel.options).some(o => o.value === String(v))) {
              const opt = document.createElement('option');
              opt.value = String(v);
              opt.textContent = String(v);
              sel.insertBefore(opt, sel.firstChild);
              sel.value = String(v);
            }
          }
        }
      }
      return res;
    };
  }
  if (typeof saveEditor === 'function' && typeof document !== 'undefined') {
    const prevSaveEditor = saveEditor;
    const wrappedSaveEditor = function(e){
      const ctx = typeof editorCtx !== 'undefined' ? editorCtx : null;
      const before = ctx && !ctx.isNew && typeof entityArray === 'function' ? entityArray(ctx.kind).find(x => x.id === ctx.id) : null;
      const wasDone = before ? isDoneClosedV819(before) : false;
      const prevCompletedAt = before?.completedAt || ctx?.obj?.completedAt || '';
      const res = prevSaveEditor.apply(this, arguments);
      if (ctx && (ctx.kind === 'task' || ctx.kind === 'orgTask') && typeof entityArray === 'function') {
        const saved = entityArray(ctx.kind).find(x => x.id === (ctx.isNew ? ctx.obj?.id : ctx.id));
        if (saved && !isArchivedV819(saved)) {
          if (isDoneClosedV819(saved)) {
            if (!saved.completedAt) saved.completedAt = (wasDone && prevCompletedAt) ? prevCompletedAt : new Date().toISOString();
            if (typeof save === 'function') save();
          } else if (saved.completedAt || saved.statusBeforeCompletionV815 !== undefined) {
            saved.completedAt = '';
            delete saved.statusBeforeCompletionV815;
            if (typeof save === 'function') save();
          }
        }
      }
      return res;
    };
    saveEditor = wrappedSaveEditor;
    const form = document.getElementById('editorForm');
    if (form) form.onsubmit = wrappedSaveEditor;
  }
  if (typeof taskScore === 'function') {
    const prevTaskScore = taskScore;
    taskScore = function(t){ if (M.closed(t)) return -999; return prevTaskScore.apply(this, arguments); };
  }
  if (typeof homeSpaceSummary === 'function' && typeof state === 'object') {
    const prevHomeSpaceSummary = homeSpaceSummary;
    homeSpaceSummary = function(id){
      if ((id === 'career' || id === 'professional') && Array.isArray(state.opportunities)) {
        const rawOpps = state.opportunities;
        state.opportunities = rawOpps.filter(o => M.opportunityActionable(o));
        try { return prevHomeSpaceSummary.apply(this, arguments); } finally { state.opportunities = rawOpps; }
      }
      return prevHomeSpaceSummary.apply(this, arguments);
    };
  }
  if (typeof renderHome === 'function' && typeof state === 'object') {
    const prevRenderHome = renderHome;
    renderHome = function(){
      if (!Array.isArray(state.opportunities)) return prevRenderHome.apply(this, arguments);
      const rawOpps = state.opportunities;
      state.opportunities = rawOpps.filter(o => M.opportunityActionable(o));
      try { return prevRenderHome.apply(this, arguments); } finally { state.opportunities = rawOpps; }
    };
  }
  if (typeof schoolActiveTasks === 'function' && typeof schoolTasks === 'function') {
    schoolActiveTasks = function(){ return schoolTasks().filter(t => !M.closed(t)); };
  }
  if (typeof schoolTaskListForFilter === 'function') {
    schoolTaskListForFilter = function(tasks, filter){
      let list = tasks.slice();
      if (filter === 'active' || filter === 'upcoming') list = list.filter(t => !M.closed(t));
      else if (filter === 'completed') list = list.filter(t => isDoneClosedV819(t));
      if (filter === 'completed') return list.sort((a, b) => String(b.completedAt || b.date || '').localeCompare(String(a.completedAt || a.date || '')));
      return list.sort((a, b) => {
        const ad = isDoneClosedV819(a) ? 1 : 0, bd = isDoneClosedV819(b) ? 1 : 0;
        if (ad !== bd) return ad - bd;
        return String(a.date || '9999').localeCompare(String(b.date || '9999'));
      });
    };
  }
  if (typeof schoolTaskRow === 'function') {
    const prevSchoolTaskRow = schoolTaskRow;
    schoolTaskRow = function(t, showCourse = true){ return prevSchoolTaskRow.call(this, normTaskForView(t), showCourse); };
  }
  if (typeof renderSchoolHubView === 'function') renderSchoolHubView = withViewTasks(renderSchoolHubView);
  if (typeof renderSchoolDetail === 'function') renderSchoolDetail = withViewTasks(renderSchoolDetail);
  if (typeof renderOrgDetail === 'function') {
    const prevRenderOrgDetail = withViewOrgTasks(renderOrgDetail);
    renderOrgDetail = function(o){
      const res = prevRenderOrgDetail.apply(this, arguments);
      if (typeof document !== 'undefined') {
        document.querySelectorAll('[data-org-done]').forEach(box => {
          box.onchange = () => {
            const t = (state.orgTasks || []).find(item => String(item.id) === String(box.dataset.orgDone));
            if (t) {
              M.setTaskChecked(t, box.checked, new Date().toISOString());
              if (typeof save === 'function') save();
              if (typeof renderOrganizations === 'function') renderOrganizations();
            }
          };
        });
      }
      return res;
    };
  }
})();
window.LifeHubTodayV734={render:renderPlanner,customize,widgetCatalog,widgetPreview,widgetLayout,saveWidgetVisibility,renderFloatingFocus,startFocusForTask};
timerHandle=setInterval(tickTimer,1000);
let previousDay=day();setInterval(()=>{if(view!=='today'||document.hidden||modal||document.activeElement?.matches('textarea,input,select')||document.querySelector('.modalBack.show,#lhNotificationOverlay:not([hidden])'))return;const note=document.getElementById('tpDailyNote');if(note&&note.value!==(data().notes?.[day()]||''))return;const next=day();if(next!==previousDay){previousDay=next;filter='all';past=false;completedOpen=false;}rerender();},60000);
if(view==='today')renderPlanner();
})();