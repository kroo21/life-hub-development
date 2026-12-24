/* v800 Phase 3D — pure bulk changes; native records stay authoritative. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./today-planner-model-v734.js'):root.LifeHubTodayModel);if(typeof module==='object'&&module.exports)module.exports=api;else root.LifeHubBulkModel=api;})(typeof window!=='undefined'?window:globalThis,function(M){
'use strict';
const key=t=>t.kind+':'+String(t.id);
const protectedSource=t=>String(t.source||'').toLowerCase()==='canvas'||/^canvas[|:]/i.test(String(t.sourceKey||''));
const archived=t=>String(t.status||'').toLowerCase()==='archived';
const fingerprint=t=>JSON.stringify(t);
function review(tasks,action,opt={},context={}){
 const out=[],skip=[];const reject=(t,reason)=>skip.push({key:key(t),title:t.title||'Untitled task',reason});
 for(const t of tasks){
  if(t.kind==='opportunity'){
   const status=String(t.status||'Saved');let patch={},description='';
   if(t.scholarshipArchived){reject(t,'Archived scholarship');continue;}
   if(action==='status'&&['Saved','Preparing','Applied','Submitted','Finalist','Awarded','Closed'].includes(opt.status)){patch={status:opt.status};description=status+' → '+opt.status;}
   else if(action==='priority'&&['Must','Should','Could'].includes(opt.priority)){patch={priority:opt.priority};description=(t.priority||'Not set')+' → '+opt.priority;}
   else if(action==='deadline'&&M.dateOK(opt.date)){patch={deadline:opt.date};description=(t.deadline||'No deadline')+' → '+opt.date;}
   else if(action==='archive'){patch={scholarshipArchived:true,scholarshipArchivedAt:context.stamp||new Date().toISOString(),scholarshipArchiveReason:'Archived after manual bulk selection'};description='Archive (reversible); keep application history';}
   else{reject(t,'Unsupported or invalid scholarship action');continue;}
   out.push({key:key(t),title:t.title||t.name||'Untitled opportunity',before:fingerprint(t),patch,description,delete:false});continue;
  }
  if(!['task','orgTask'].includes(t.kind)){reject(t,'Unsupported record');continue;}
  if(archived(t)&&action!=='restore'&&action!=='delete'){reject(t,'Archived record');continue;}
  if(action==='delete'&&t.recurrenceSeriesId){reject(t,'Remove recurring occurrences using the recurring schedule manager');continue;}
  if(['deadline','move','delete'].includes(action)&&protectedSource(t)){reject(t,'Canvas source-managed record');continue;}
  let patch={},description='';
  if(action==='status'){if(!['Not Started','In Progress','Done'].includes(opt.status)){reject(t,'Choose a valid status');continue;}patch={status:opt.status,completedAt:opt.status==='Done'?(t.completedAt||context.stamp||new Date().toISOString()):''};description=(t.status||'Not Started')+' → '+opt.status;}
  else if(action==='priority'){if(!['Must','Should','Could'].includes(opt.priority)){reject(t,'Choose a priority');continue;}patch={priority:opt.priority};description=(t.priority||'Not set')+' → '+opt.priority;}
  else if(action==='deadline'){if(!M.dateOK(opt.date)){reject(t,'Choose a valid deadline');continue;}if(opt.time&&M.minutes(opt.time)===null){reject(t,'Invalid due time');continue;}patch={date:opt.date,...(opt.time?{time:opt.time}:{})};description=(t.date||'No deadline')+' → '+opt.date;}
  else if(action==='move'){
   if(t.kind!=='task'||t.orgId){reject(t,'Organization-linked tasks must be moved individually');continue;}
   if(!context.spaces?.some(s=>s.id===opt.spaceId&&s.visible!==false)||opt.spaceId==='organizations'){reject(t,'Choose an eligible destination');continue;}
   if(t.courseId&&opt.spaceId!=='school'){reject(t,'Course-linked records must be moved individually to protect grades');continue;}
   patch={spaceId:opt.spaceId};description=(t.spaceId||'personal')+' → '+(context.spaces.find(s=>s.id===opt.spaceId).name||opt.spaceId);
  }else if(action==='archive'){patch={status:'Archived'};description=(t.status||'Active')+' → Archived';}
  else if(action==='restore'){if(!archived(t)){reject(t,'Not archived');continue;}patch={status:t.completedAt?'Done':'Not Started'};description='Archived → '+patch.status;}
  else if(action==='delete'){description='Delete task and local subtasks; linked files retained';}
  else if(action==='reschedule'){if(M.closed(t)||!M.dateOK(t.workDate)){reject(t,'No active work plan');continue;}const shift=Number(opt.shift);if(!Number.isInteger(shift)||!shift||Math.abs(shift)>365){reject(t,'Choose a nonzero shift of up to 365 days');continue;}patch={workDate:M.addDays(t.workDate,shift)};description=t.workDate+' → '+patch.workDate;}
  else{reject(t,'Unsupported action');continue;}
  out.push({key:key(t),title:t.title||'Untitled task',before:fingerprint(t),patch,description,delete:action==='delete'});
 }
 return {changes:out,skipped:skip};
}
function propose(tasks,opt,context){
 const changes=[],skipped=[],slots=[],w=M.planningWindow(context.window),allowedDays=Array.isArray(opt.allowedWeekdays)?new Set(opt.allowedWeekdays):null,dailyCap=Number.isInteger(Number(opt.maxDailyMinutes))&&Number(opt.maxDailyMinutes)>0?Number(opt.maxDailyMinutes):null,existingByDay={},scheduledByDay={};
 const reject=(t,reason)=>skipped.push({key:key(t),title:t.title||'Untitled task',reason});
 if(!M.dateOK(opt.start)||!M.dateOK(opt.end)||opt.start>opt.end||opt.end>M.addDays(opt.start,30)||opt.start<context.today)return {changes,skipped:tasks.map(t=>({key:key(t),title:t.title,reason:'Choose a planning range from today, up to 31 days'})),available:0};
 for(let d=opt.start;d<=opt.end;d=M.addDays(d,1)){
  if(allowedDays&&!allowedDays.has(new Date(d+'T12:00:00Z').getUTCDay()))continue;
  const start=d===context.today?Math.max(w.start,Math.ceil(context.now/5)*5):w.start;
  if(start>=w.end)continue;
  const agenda=context.agenda(d);
  if(dailyCap!==null)existingByDay[d]=M.capacity(agenda.filter(item=>item.planned),0,1440).work;
  for(const gap of M.capacity(agenda,start,w.end).openings){
   if(gap.end-gap.start>=w.min)slots.push({date:d,...gap});
  }
 }
 const openByDay={};for(const slot of slots)openByDay[slot.date]=(openByDay[slot.date]||0)+slot.end-slot.start;
 const available=Object.entries(openByDay).reduce((n,[d,free])=>n+(dailyCap===null?free:Math.min(free,Math.max(0,dailyCap-(existingByDay[d]||0)))),0);
 const priority={Must:3,Should:2,Could:1,High:3,Medium:2,Low:1};
 const ordered=tasks.slice().sort((a,b)=>opt.order==='priority'?(priority[b.priority]||0)-(priority[a.priority]||0)||String(a.date||'9999').localeCompare(String(b.date||'9999')):String(a.date||'9999').localeCompare(String(b.date||'9999'))||(priority[b.priority]||0)-(priority[a.priority]||0));
 for(const t of ordered){
  if(!['task','orgTask'].includes(t.kind)){reject(t,'Only tasks can be scheduled');continue;}
  if(M.closed(t)){reject(t,'Closed task');continue;}
  if(M.dateOK(t.workDate)){reject(t,'Existing plan retained; reschedule separately');continue;}
  const duration=Number(opt.durations?.[key(t)]??t.minutes);
  if(!Number.isInteger(duration)||duration<5||duration>720){reject(t,'Enter a session duration of 5–720 minutes');continue;}
  const slot=slots.find(g=>g.end-g.start>=duration&&(dailyCap===null||(existingByDay[g.date]||0)+(scheduledByDay[g.date]||0)+duration<=dailyCap));
  if(!slot){reject(t,'No available opening fits '+duration+' minutes');continue;}
  const patch={workDate:slot.date,workStart:M.clock(slot.start),workDuration:duration};
  changes.push({key:key(t),title:t.title||'Untitled task',before:fingerprint(t),patch,description:slot.date+' · '+M.clock(slot.start)+'–'+(slot.start+duration===1440?'24:00':M.clock(slot.start+duration))+' · '+duration+' min'});
  scheduledByDay[slot.date]=(scheduledByDay[slot.date]||0)+duration;slot.start+=duration;
 }
 return {changes,skipped,available};
}
function conflicts(changes,tasks,context){const moving=new Set(changes.map(c=>c.key)),out=[],byDate={};for(const c of changes){const t=tasks.find(t=>key(t)===c.key);if(!t)continue;const date=c.patch.workDate,start=c.patch.workStart??t.workStart,duration=c.patch.workDuration??t.workDuration;if(!date||!start)continue;const err=M.validatePlan(date,start,duration);if(err){out.push({key:c.key,title:c.title,reason:err});continue;}const other=context.agenda(date).filter(x=>!(x.planned&&moving.has(x.kind+':'+x.id)));const previous=byDate[date]||[];const clash=M.conflicts([...other,...previous],start,duration,t.kind,t.id);if(clash.length)out.push({key:c.key,title:c.title,reason:'Overlaps '+clash.map(x=>x.title||'scheduled item').join(', ')});(byDate[date]??=[]).push({kind:t.kind,id:t.id,title:t.title,planned:true,startMinute:M.minutes(start),endMinute:M.minutes(start)+Number(duration)});}return out;}
return {key,protectedSource,fingerprint,review,propose,conflicts};
});
