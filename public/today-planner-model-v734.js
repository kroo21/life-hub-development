/* Today planner — pure date, task and timeline helpers. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LifeHubTodayModel=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const array=a=>Array.isArray(a)?a:[];
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const addDays=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const minutes=t=>{if(!/^\d{1,2}:\d{2}$/.test(String(t||'')))return null;const [h,m]=t.split(':').map(Number);return h>=0&&h<24&&m>=0&&m<60?h*60+m:null;};
const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const normalizedStatus=t=>String(t?.status||'').trim().toLowerCase();
const done=t=>['done','complete','completed','finished'].includes(normalizedStatus(t));
const closed=t=>done(t)||['archived','submitted','closed','cancelled','canceled','rejected','declined','withdrawn','turned in','graded'].includes(normalizedStatus(t));
// School opportunities retain their complete application history, but not every
// application status represents more work to plan in Today.
const schoolOpportunity=o=>{
 const type=String(o?.type||'').trim().toLowerCase();
 if(['job','job application','internship','internship application'].includes(type))return false;
 return !!(o?.scholarshipArchived||o?.scholarshipEligibility||/scholarship/i.test(String(o?.name||o?.title||''))||/scholarship|fellowship|conference|academic program|student program/.test(type)||type==='opportunity');
};
const inactiveSchoolApplication=o=>schoolOpportunity(o)&&(
 o.scholarshipArchived===true||String(o.scholarshipEligibility||'').trim().toLowerCase()==='ineligible'||
 /^(applied|submitted|finalist|interview|awarded|won|received|accepted|declined|rejected|withdrawn|closed|complete|completed|done|not selected)$/.test(normalizedStatus(o))
);
const opportunityActionable=o=>!closed(o)&&!o?.todayCompletedAt&&!inactiveSchoolApplication(o);
// Completing from School, Today or a connected workspace acts on the original
// task; restoring completion also restores its last unfinished status.
function setTaskChecked(t,checked,stamp){
 if(!t||closed(t)&&!done(t))return t;
 if(checked&&!done(t)){
  t.statusBeforeCompletionV815=t.status||'Not Started';
  t.status='Done';t.completedAt=stamp||new Date().toISOString();
 }else if(!checked&&done(t)){
  const before=t.statusBeforeCompletionV815;
  t.status=before&&!closed({status:before})?before:'Not Started';
  t.completedAt='';
  delete t.statusBeforeCompletionV815;
 }
 return t;
}
const key=t=>t.kind+':'+String(t.id);
function records(state){return [...array(state.tasks).map(t=>({...t,kind:'task',spaceId:t.spaceId|| (t.courseId?'school':'personal')})),...array(state.orgTasks).map(t=>({...t,kind:'orgTask',spaceId:'organizations'}))];}
function deadlines(state){return array(state.opportunities).filter(t=>opportunityActionable(t)&&dateOK(t.deadline)).map(t=>({...t,kind:'opportunity',title:t.name||t.title,date:t.deadline,spaceId:schoolOpportunity(t)?'school':(t.spaceId||'professional')}));}
function partition(state,date,now,completedDate,recurring=[]){
 const tasks=records(state),overdue=[],due=[],planned=[],completed=[],routines=[];
 for(const t of [...tasks,...deadlines(state)]){
   if(closed(t)){if(done(t)&&t.completedAt&&completedDate(t.completedAt)===date)completed.push(t);continue;}
   if(dateOK(t.date)&&(t.date<date||(t.date===date&&minutes(t.time)!==null&&minutes(t.time)<now)))overdue.push(t);
   else if(t.date===date)due.push(t);
   else if(t.workDate===date)planned.push(t);
 }
 for(const o of array(state.opportunities))if(o.todayCompletedAt&&completedDate(o.todayCompletedAt)===date)completed.push({...o,kind:'opportunity',title:o.name||o.title,date:o.deadline,spaceId:o.spaceId||'professional',completedAt:o.todayCompletedAt});
 for(const z of recurring){if(!z?.item||!z.kind)continue;routines.push({...z.item,kind:z.kind,date:z.due,spaceId:z.item.spaceId||'personal'});}
 for(const [kind,list] of [['routine',state.routines],['personalAdmin',state.personalAdmin]])for(const t of array(list)){
   for(const h of array(t.occurrenceHistory))if(h.outcome==='completed'&&h.completedOn===date)completed.push({...t,kind,occurrenceId:h.id,completedAt:h.completedAt});
 }
 const sorted=a=>a.sort((x,y)=>String(x.date||'9999').localeCompare(String(y.date||'9999'))||(minutes(x.time)??1440)-(minutes(y.time)??1440)||String(x.title||'').localeCompare(String(y.title||'')));
 return {overdue:sorted(overdue),due:sorted(due),planned:sorted(planned),routines:sorted(routines),completed,open:[...overdue,...due,...planned,...routines]};
}
function blocks(state,date){return records(state).filter(t=>!closed(t)&&t.workDate===date&&minutes(t.workStart)!==null&&Number(t.workDuration)>0).map(t=>{const start=minutes(t.workStart),end=Math.min(1440,start+Math.max(1,Math.round(Number(t.workDuration))));return {kind:t.kind,id:t.id,title:t.title||'Untitled task',time:t.workStart,end:end===1440?'24:00':clock(end),spaceId:t.spaceId,courseId:t.courseId,source:'Life Hub',planned:true,due:false};});}
function schedule(items,now){
 const timed=[],anytime=[];
 for(const item of array(items)){if(item.due)continue;const s=minutes(item.time);if(s===null){anytime.push(item);continue;}const e=item.end==='24:00'?1440:minutes(item.end);const end=e!==null&&e>s?e:null;timed.push({...item,startMinute:s,endMinute:end,state:end!==null&&s<=now&&now<end?'current':s<now?'past':'upcoming'});}
 timed.sort((a,b)=>a.startMinute-b.startMinute||String(a.title).localeCompare(String(b.title)));
 return {timed,anytime,past:timed.filter(t=>t.state==='past'),current:timed.filter(t=>t.state==='current'),future:timed.filter(t=>t.state==='upcoming'),next:timed.find(t=>t.state==='current')||timed.find(t=>t.state==='upcoming')||null};
}
function lanes(items){
 const active=[];let group=[],max=0,end=0;const result=[];
 function flush(){for(const it of group)result.push({...it,columns:max});group=[];max=0;active.length=0;}
 for(const it of items.slice().sort((a,b)=>a.startMinute-b.startMinute)){const s=it.startMinute,e=it.endMinute??Math.min(1440,s+15);if(group.length&&s>=end)flush();for(let i=0;i<active.length;i++)if(active[i]<=s)active[i]=0;let lane=active.findIndex(v=>!v);if(lane<0)lane=active.length;active[lane]=e;max=Math.max(max,active.length);end=group.length?Math.max(end,e):e;group.push({...it,lane,visualEnd:e});}flush();return result;
}
function gaps(items,from,to){const out=[];let cursor=from;for(const it of items.slice().sort((a,b)=>a.startMinute-b.startMinute)){const s=Math.max(from,it.startMinute),e=Math.min(to,it.endMinute??it.startMinute+15);if(e<=from||s>=to)continue;if(s-cursor>=30)out.push({start:cursor,end:s});cursor=Math.max(cursor,e);}if(to-cursor>=30)out.push({start:cursor,end:to});return out;}
function validatePlan(date,start,duration){if(!dateOK(date))return 'Choose a valid work date.';const d=Number(duration);if(!Number.isInteger(d)||d<5||d>720)return 'Choose a duration of 5–720 minutes.';if(!start)return '';const s=minutes(start);if(s===null||!Number.isInteger(d)||d<5||d>720||s+d>1440)return 'Choose a start time and duration that finish on the same day (5–720 minutes).';return '';}
// Match the existing School assignment rail: lower card color, primary, cover.
const hex=v=>/^#[0-9a-f]{6}$/i.test(String(v||''))?String(v):'';
function setOpportunityChecked(record,checked,stamp){if(checked)record.todayCompletedAt=stamp;else delete record.todayCompletedAt;return record;}
function courseRailColor(state,course){const cfg=state.settings?.schoolFigma?.courseCards?.[course?.id]||{};const candidates=[cfg.bodyColor,cfg.primary,course?.coverA,cfg.secondary,course?.coverB].map(hex).filter(Boolean);const visible=v=>{const rgb=[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722<.65;};return candidates.find(visible)||'#78968a';}
function itemColor(state,item,accentMode='space'){
 const id=String(item.id??'');
 const list=item.kind==='task'?state.tasks:item.kind==='orgTask'?state.orgTasks:item.kind==='event'?state.events:item.kind==='opportunity'?state.opportunities:null;
 const original=array(list).find(t=>String(t.id)===id)||{};
 const courseId=item.kind==='class'?id:(item.courseId||original.courseId);
 const course=courseId&&array(state.courses).find(c=>String(c.id)===String(courseId));
 if(course)return courseRailColor(state,course);
 const explicit=hex(item.color)||hex(original.color)||hex(item.eventColor)||hex(original.eventColor);
 if(explicit)return explicit;
 if(accentMode==='global')return 'var(--accent)';
 const space=item.spaceId||original.spaceId||'personal';
 return hex(array(state.spaces).find(s=>s.id===space)?.color)||'var(--accent)';
}
// Wide widgets intentionally break the column group; ordinary cards stack independently.
function widgetBands(order,hidden=[],sizes={}){
 const bands=[];let columns=[[],[]],index=0;
 const flush=()=>{if(columns.some(c=>c.length))bands.push({columns});columns=[[],[]];index=0;};
 for(const id of order){if(hidden.includes(id))continue;
  if(id==='next'||id==='stats'||sizes[id]==='large'){flush();bands.push({wide:id});}
  else {columns[index%2].push(id);index++;}
 }
 flush();return bands;
}

const optionalWidgets=['workload','unscheduled','windows','weeklyWorkload','suggestions','timeTracking','recurringUpcoming','weeklyConsistency','academicExams','academicWorkload','academicGoals','academicMilestones','academicDeadlines','academicReviews'];
// Only an explicitly known widget can be visible in a saved layout. No existing choice is reset.
function migrateLayout(layout,defaults,hiddenDefaults){const d=layout||{},order=Array.isArray(d.order)?d.order:defaults,hidden=Array.isArray(d.hidden)?d.hidden:hiddenDefaults;return {...d,order:[...new Set([...order,...defaults])],hidden:[...new Set([...hidden,...optionalWidgets.filter(k=>!order.includes(k))])]};}
function planningWindow(p={}){const a=minutes(p.start),b=p.end==='24:00'?1440:minutes(p.end),valid=a!==null&&b!==null&&b>a;return {start:valid?a:540,end:valid?b:1020,min:Math.max(5,Math.min(720,Math.round(Number(p.min)||30)))};}
function intervals(items,from,to){return array(items).map(t=>({start:Math.max(from,t.startMinute),end:Math.min(to,t.endMinute??t.startMinute+15),planned:!!t.planned})).filter(t=>Number.isFinite(t.start)&&Number.isFinite(t.end)&&t.end>t.start).sort((a,b)=>a.start-b.start);}
function capacity(items,from,to){const all=intervals(items,from,to),points=[...new Set([from,to,...all.flatMap(t=>[t.start,t.end])])].sort((a,b)=>a-b);let work=0,fixed=0,overlap=0;const openings=[];for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],active=all.filter(t=>t.start<b&&t.end>a),p=active.some(t=>t.planned),f=active.some(t=>!t.planned);if(f)fixed+=b-a;else if(p)work+=b-a;else {const prev=openings.at(-1);if(prev?.end===a)prev.end=b;else openings.push({start:a,end:b});}if(active.length>1)overlap+=b-a;}return {work,fixed,overlap,free:Math.max(0,to-from-work-fixed),total:Math.max(0,to-from),openings};}
function conflicts(items,start,duration,kind,id){const a=minutes(start),n=Number(duration);if(a===null||!Number.isFinite(n)||n<=0)return [];return array(items).filter(t=>!(t.planned&&t.kind===kind&&String(t.id)===String(id))&&t.startMinute<a+n&&(t.endMinute??t.startMinute+15)>a);}
function unscheduled(state){return records(state).filter(t=>!closed(t)&&!dateOK(t.workDate)).sort((a,b)=>String(a.date||'9999').localeCompare(String(b.date||'9999'))||String(a.title||'').localeCompare(String(b.title||'')));}
function suggestions(state,date,openings){const score={Must:3,High:3,Should:2,Medium:2,Could:1,Low:1};return unscheduled(state).filter(t=>Number(t.minutes)>0).map(t=>({...t,opening:openings.find(g=>g.end-g.start>=Number(t.minutes))})).filter(t=>t.opening).sort((a,b)=>Number(b.date&&b.date<=date)-Number(a.date&&a.date<=date)||(score[b.priority]||0)-(score[a.priority]||0)||String(a.date||'9999').localeCompare(String(b.date||'9999')));}

function snapMinute(minute,step=15,minStart=0,maxEnd=1440,duration=30){
 const s=Math.max(1,Math.round(Number(step)||15)),dur=Math.max(5,Math.min(720,Math.round(Number(duration)||30)));
 const lo=Math.max(0,Math.round(Number(minStart)||0)),hi=Math.max(lo,Math.min(1440,Math.round(Number(maxEnd)||1440))-dur);
 const raw=Number.isFinite(Number(minute))?Number(minute):lo;
 const snapped=Math.round(raw/s)*s;
 return Math.max(lo,Math.min(hi,snapped));
}
function rescheduleWorkSession(record,workDate,workStart,duration){
 if(!record||typeof record!=='object')return {ok:false,error:'Task not found.'};
 if(closed(record))return {ok:false,error:'Completed or archived tasks cannot be rescheduled.'};
 const dur=Math.max(5,Math.min(720,Math.round(Number(duration)||Number(record.workDuration)||Number(record.minutes)||30)));
 const err=validatePlan(workDate,workStart,dur);
 if(err)return {ok:false,error:err};
 record.workDate=workDate;
 record.workStart=workStart;
 record.workDuration=dur;
 return {ok:true,record};
}

return {array,dateOK,addDays,minutes,clock,closed,done,schoolOpportunity,inactiveSchoolApplication,opportunityActionable,setTaskChecked,key,records,deadlines,partition,blocks,schedule,lanes,gaps,validatePlan,snapMinute,rescheduleWorkSession,itemColor,widgetBands,courseRailColor,setOpportunityChecked,optionalWidgets,migrateLayout,planningWindow,capacity,conflicts,unscheduled,suggestions};
});