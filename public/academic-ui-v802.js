/* v802 academic tools, additive to the existing School workspace. */
(function(){
'use strict';
const A=window.LifeHubAcademicModel,M=window.LifeHubTodayModel,B=window.LifeHubBulkModel;if(!A||!M)return;
const main=document.getElementById('main'),ar=A.arr,E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),today=()=>todayISO(),name=id=>state.courses.find(c=>c.id===id)?.name||'Unassigned course',hours=n=>Number((n/60).toFixed(2))+'h';
const data=()=>state.settings.academicV802||{},items=k=>ar(data()[k]),put=(k,v)=>{state.settings.academicV802={...data(),[k]:v};save();};
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const button=(s,f,kind='')=>{const b=el('button','btn '+kind,s);b.type='button';b.onclick=f;return b;},note=s=>el('p','lh802-note',s);
const banner=(cls,title,body)=>{const n=el('div','lh802-banner '+cls);n.append(el('strong','',title),el('p','',body));return n;};
const row=(...ns)=>{const n=el('div','lh802-row');n.append(...ns);return n;},card=(s,...ns)=>{const n=el('section','lh802-card');n.append(el('h3','',s),...ns);return n;};
function record(title,context,detail,action,actionLabel='Open'){const copy=el('div','lh802-copy');copy.append(el('strong','',title),el('small','',context),el('small','',detail));return row(copy,...(action?[button(actionLabel,action)]:[]));}
function field(label,value='',type='text',opts=null){const l=el('label','lh802-field'),n=el(opts?'select':type==='textarea'?'textarea':'input');if(opts){for(const [v,s] of opts){const o=el('option','',s);o.value=v;n.append(o)}}else if(type!=='textarea')n.type=type;n.value=value??'';n.setAttribute('aria-label',label);l.append(el('span','',label),n);return [l,n];}
function metric(v,l){const n=el('div','tp799-metric');n.append(el('strong','',String(v)),el('small','',l));return n;}
const metrics=(...pairs)=>{const n=el('div','tp799-metrics');n.append(...pairs.map(x=>metric(...x)));return n;};
const toolLayouts={
 'Study planning settings':['goals','Set weekly course goals and decide which preferences apply to new study proposals.'],
 'Canceled class dates':['exceptions','Manage individual class exceptions without changing the weekly schedule.'],
 'Weekly academic planning':['week','Review your workload, schedule study sessions, and track actual focus separately.'],
 'Review study week':['proposal','These sessions won’t appear on your calendar until you confirm them.'],
 'Project milestones':['milestones','Pick an assignment to see the deadline and manage its linked milestones.'],
 'Grade projection':['grades','Compare recorded grades and hypothetical scores without changing your gradebook.'],
 'Semester GPA projection':['gpa','Review course grades, then enter credits and grade points for a what-if GPA.'],
 'Study review queue':['reviews','See what’s due to review and open the original course notes and study topics.'],
 'Lecture notes':['notes','Search and open course notes, or update their topic, tags, and review date.'],
 'Review syllabus details':['syllabus','Read the source excerpt before confirming a date or grading rule.'],
 'Semester planning':['semester','Review term dates, breaks, and transition decisions without changing historical records.'],
 'Review changed grade':['canvas','Compare the saved snapshot with the incoming Canvas value before accepting an update.'],
 'Add or unhide academic cards':['widgets','Set the visibility and display of widgets for this School page.']
};
function decorateTool(title,dialog,body,header){
 const layout=toolLayouts[title]||(/^Canvas|^Review Canvas|^Review.*import/i.test(title)?['canvas','Review source changes before applying anything to your records.']:null);
 if(!layout)return;
 dialog.dataset.tool=layout[0];
 header.append(el('p','lh829-tool-intro',layout[1]));
 body.classList.add('lh829-tool-body');
}
let overlay=null,returnFocus=null;function close(){overlay?.remove();overlay=null;returnFocus?.focus?.();}
function panel(title,context='School · Academic planning'){if(overlay)overlay.remove();else returnFocus=document.activeElement;const o=el('div','lh800-overlay lh802-overlay'),d=el('section','lh800-dialog lh802-dialog'),h=el('header','lh800-head'),c=el('div');d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',title);c.append(el('p','lh800-muted',context),el('h2','',title));h.append(c,button('Close',close,'lh800-ghost'));const body=el('div','lh800-body'),foot=el('footer','lh800-footer');decorateTool(title,d,body,c);d.append(h,body,foot);o.append(d);document.body.append(o);overlay=o;o.onclick=e=>{if(e.target===o)close()};o.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close()}if(e.key==='Tab'){const a=[...d.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]')].filter(x=>x.getClientRects().length);if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0]?.focus()}}};h.querySelector('button').focus();return {body,foot,overlay:o};}
const courses=()=>ar(state.courses).filter(c=>!c.archived&&c.status!=='Completed'),allActiveCourses=()=>ar(state.courses).filter(c=>!c.archived),courseOptions=()=>courses().map(c=>[c.id,c.name]),task=id=>state.tasks.find(t=>t.id===id),course=id=>state.courses.find(c=>c.id===id);
const exams=(c)=>A.taskList(state,c).filter(t=>A.open(t)&&A.exam(t)&&t.date>=today()).sort((a,b)=>a.date.localeCompare(b.date));
function openTask(t){close();openEditor('task',t.id)}
function studyGoals(c){
 const {body,foot}=panel('Study planning settings'),goals=data().goals||{},inputs=[];
 for(const x of courses().filter(x=>!c||x.id===c)){
  const [l,n]=field(x.name+' · weekly hours',goals[x.id]??'','number');
  n.min=0;n.max=168;n.step=.25;body.append(l);inputs.push([x.id,n]);
 }
 const prefs=data().studyPreferencesV815||{},[enableLabel,enable]=field('Use preferred study scheduling','','checkbox'),
  [weekendLabel,weekends]=field('Include weekend study sessions','','checkbox'),
  [sessionLabel,session]=field('Fallback session length (minutes)',prefs.defaultSessionMinutes??60,'number'),
  [capLabel,cap]=field('Maximum planned study time per day (minutes)',prefs.maxDailyMinutes??180,'number');
 enableLabel.classList.add('lh802-study-toggle');weekendLabel.classList.add('lh802-study-toggle');
 enable.checked=!!prefs.enabled;weekends.checked=prefs.includeWeekends!==false;
 session.min=5;session.max=720;session.step=5;cap.min=30;cap.max=720;cap.step=15;
 body.append(card('Scheduling preferences',enableLabel,weekendLabel,sessionLabel,capLabel,
  note('These settings are optional and apply only to new reviewed study-week proposals. Existing tasks, estimates, deadlines and plans stay unchanged.')),
  note('Actual focus sessions are counted separately from planned work. Unlinked sessions are not assigned to a course.'));
 foot.append(button('Cancel',close),button('Apply',()=>{
  const next={...goals};
  for(const [id,n] of inputs){
   if(n.value===''){delete next[id];continue;}
   if(!Number.isFinite(+n.value)||+n.value<0||+n.value>168)return alert('Choose hours between 0 and 168.');
   next[id]=+n.value;
  }
  const fallback=Number(session.value),limit=Number(cap.value);
  if(!Number.isInteger(fallback)||fallback<5||fallback>720||!Number.isInteger(limit)||limit<30||limit>720)return alert('Choose valid study-session and daily-limit minutes.');
  state.settings.academicV802={...data(),goals:next,studyPreferencesV815:{enabled:enable.checked,includeWeekends:weekends.checked,defaultSessionMinutes:fallback,maxDailyMinutes:limit}};
  save();planning(c);
 },'primary'));
}
function workloadCard(c,start,end){const w=A.workload(state,start,end,c);return card('Academic workload',el('small','lh800-muted',start+' – '+end+' · incomplete assignments due'),metrics([w.count,'Assignments'],[hours(w.estimate),'Estimated'],[hours(w.unallocated),'Unallocated effort']),...w.groups.map(g=>record(name(g.courseId),hours(g.allocated)+' / '+hours(g.estimate)+' allocated',hours(g.unallocated)+' unallocated'+(g.unknown?' · '+g.unknown+' unknown':''))),...(w.unknown?[note(w.unknown+' assignments have no estimate; excluded from hours.')]:[]));}
function canceledClasses(c=null){
 if(!c)return selectCourse('Canceled class dates',x=>canceledClasses(x));
 const {body,foot}=panel('Canceled class dates',c.name),term=A.termForCourse(c,state);
 const dates=ar(c.schedule?.canceledDates).slice().sort(),[dl,dn]=field('Cancel single class date','','date');
 body.append(note('Cancel an individual meeting without changing weekly schedule rules. Calendar, Today, and School daily view hide this class on canceled dates.'),dl);
 const listCard=card('Course exceptions',...(dates.length?dates.map(d=>record(d,'Canceled class meeting','Hidden on calendar and Today',()=>{c.schedule={...(c.schedule||{}),canceledDates:dates.filter(x=>x!==d)};save();if(typeof render==='function')render();canceledClasses(c);},'Restore')):([note('No individual class cancellations added.')])));
 body.append(listCard);
 if(term&&ar(term.holidays).length)body.append(card('Semester break / holiday dates ('+term.title+')',...ar(term.holidays).map(d=>record(d,'Semester break','Managed in Semester planning'))));
 foot.append(button('Back',()=>planning(c.id)),button('Add canceled date',()=>{
  const v=dn.value.trim();if(!M.dateOK(v))return alert('Choose a valid date.');
  c.schedule={...(c.schedule||{}),canceledDates:[...new Set([...dates,v])].sort()};
  save();if(typeof render==='function')render();canceledClasses(c);
 },'primary'));
}
function planning(c=null,offset=0){const {body,foot}=panel('Weekly academic planning',c?name(c):'School · Academic planning'),start=M.addDays(A.week(today()),offset*7),end=M.addDays(start,6);body.append(row(button('Previous',()=>planning(c,offset-1)),el('strong','',start+' – '+end),button('Next',()=>planning(c,offset+1))),workloadCard(c,start,end));
const wb=A.studyWeekBreakdown(state,start,c),maxHrs=Math.max(1,...wb.days.map(d=>d.plannedHours));
const barsWrap=el('div','lh802-week-bars'),dayDetail=el('div');
function showDay(d){
 dayDetail.replaceChildren(el('small','lh800-muted',d.label+' · '+d.date+' · '+d.plannedHours+'h planned'),...(d.tasks.length?d.tasks.map(t=>record(t.title,name(t.courseId),t.workStart||'Anytime',()=>openTask(t))):[note('No study sessions planned for '+d.label+'.')]));
}
for(const d of wb.days){
 const col=el('button','lh802-bar-btn');col.type='button';col.setAttribute('aria-label',d.label+' '+d.plannedHours+' hours');
 const track=el('span','lh802-bar-track'),fill=el('span','lh802-bar-fill');
 fill.style.height=Math.max(4,Math.round(d.plannedHours/maxHrs*100))+'%';
 track.append(fill);col.append(track,el('small','',d.label),el('small','',d.plannedHours+'h'));
 col.onclick=()=>showDay(d);barsWrap.append(col);
}
if(wb.days.length)showDay(wb.days.find(d=>d.date===today())||wb.days[0]);
body.append(card('Weekly study schedule',barsWrap,dayDetail,note('Tap a day for its study sessions. Actual focused time is counted separately.')));
const goalBars=wb.goalProgress.map(gp=>{const box=el('div','lh802-goal-row'),trk=el('div','lh802-progress-track'),fl=el('div','lh802-progress-fill');fl.style.width=gp.pct+'%';trk.append(fl);box.append(row(el('strong','',gp.name),el('small','',gp.actualHours+' / '+gp.goalHours+'h · '+gp.remainingHours+'h remaining')),trk);return box;});
const g=card('Goals · actual focused time',...courses().filter(x=>!c||x.id===c).map(x=>record(x.name,hours(A.focus(state,start,end,x.id))+' actual focused time',data().goals?.[x.id]!=null?'Goal '+data().goals[x.id]+'h':'No goal set')),...goalBars,row(button('Edit goals',()=>studyGoals(c)),button('Canceled class dates',()=>canceledClasses(c?course(c):null))));
const ex=card('Exam preparation',...exams(c).slice(0,10).map(t=>{const topics=items('topics').filter(x=>x.examId===t.id);return record(t.title,name(t.courseId),t.date+' · '+topics.filter(x=>x.done).length+' of '+topics.length+' topics reviewed',()=>examPlan(t),'Open exam prep');}));if(ex.children.length===1)ex.append(note('No upcoming exams. Add an exam in the existing assignment editor.'));
const planned=A.taskList(state,c).filter(t=>A.open(t)&&t.workDate>=start&&t.workDate<=end).sort((a,b)=>a.workDate.localeCompare(b.workDate));
const sessions=card('Study sessions',note('Scheduled time is separate from time already focused.'),button('Preview available times',()=>planWeek(c,start,end),'primary'),...planned.map(t=>statusRecord(t.title,t.workDate+' · '+(t.workStart||'Anytime'),t.workDuration?hours(t.workDuration):'Duration not set','Confirmed',()=>openTask(t))),...(planned.length?[]:[note('No confirmed sessions this week.')]));
const lower=el('div','lh829-planning-lower'),aside=el('div','lh829-stack');aside.append(g,ex);lower.append(sessions,aside);body.append(lower);
foot.append(button('Done',close,'primary'));}
function statusRecord(title,context,detail,status,action){
 const n=record(title,context,detail,action);
 const chip=el('span','lh829-status',status);chip.dataset.status=status;n.insertBefore(chip,n.querySelector('button'));
 return n;
}
function planWeek(c,start,end){if(!B)return;const {body,foot}=panel('Review study week');const from=start<today()?today():start;if(from>end){body.append(note('Choose a current or future week.'));foot.append(button('Back',()=>planning(c)));return;}const tasks=A.taskList(state,c).filter(t=>A.open(t)&&!M.dateOK(t.workDate)&&t.date>=from&&t.date<=end&&!state.tasks.some(x=>x.academicParentId===t.id&&A.open(x))).map(t=>({...t,kind:'task'}));
const context=()=>({today:today(),now:(()=>{const z=typeof getAppTimeZone==='function'?getAppTimeZone():Intl.DateTimeFormat().resolvedOptions().timeZone;const p=new Intl.DateTimeFormat('en-US',{timeZone:z,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());return +p.find(x=>x.type==='hour').value*60 + +p.find(x=>x.type==='minute').value;})(),window:state.settings.todayPlannerV734?.planningWindow||{},agenda:d=>{const entries=agendaFor(d),keys=new Set(entries.filter(x=>x.planned).map(x=>x.kind+':'+x.id));return M.schedule([...entries,...M.blocks(state,d).filter(x=>!keys.has(x.kind+':'+x.id))],0).timed;}});const pref=data().studyPreferencesV815||{},opt={start:from,end};
 if(pref.enabled){
  opt.allowedWeekdays=pref.includeWeekends===false?[1,2,3,4,5]:[0,1,2,3,4,5,6];
  opt.maxDailyMinutes=Number(pref.maxDailyMinutes);
  opt.durations=Object.fromEntries(tasks.filter(t=>!Number.isInteger(Number(t.minutes))||Number(t.minutes)<5).map(t=>[B.key(t),Number(pref.defaultSessionMinutes)]));
 }
 const preview=B.propose(tasks,opt,context());body.append(metrics([hours(preview.changes.reduce((n,x)=>n+x.patch.workDuration,0)),'Proposed'],[hours(preview.available),'Available']),card('Proposed sessions',...(preview.changes.length?preview.changes.map(x=>statusRecord(x.title,x.description,'Deadline and estimate unchanged','Proposed')):[note('No sessions fit within this week.')])));if(preview.skipped.length)body.append(card('Not scheduled',...preview.skipped.map(x=>statusRecord(x.title,'No block will be created',x.reason,'Not scheduled'))));const allow=el('input');allow.type='checkbox';if(preview.skipped.length){const l=el('label','lh802-check');l.append(allow,document.createTextNode(' Apply only sessions that fit'));body.append(l);}const go=button('Confirm plans',()=>{const live=tasks.map(x=>task(x.id)).filter(Boolean).map(x=>({...x,kind:'task'}));const fresh=B.propose(live,opt,context());if(JSON.stringify(fresh.changes)!==JSON.stringify(preview.changes)||B.conflicts(fresh.changes,live,context()).length)return alert('Records or calendar changed. Reopen preview.');for(const p of fresh.changes)Object.assign(task(p.key.slice(5)),p.patch);save();planning(c);},'primary');go.disabled=!preview.changes.length||!!preview.skipped.length;allow.onchange=()=>go.disabled=!preview.changes.length||!allow.checked;foot.append(button('Back',()=>planning(c)),go);}
function examPlan(t){const {body,foot}=panel(t.title,name(t.courseId)),topics=items('topics').filter(x=>x.examId===t.id);body.append(metrics([Math.max(0,Math.round((new Date(t.date+'T12:00:00Z')-new Date(today()+'T12:00:00Z'))/86400000)),'Days until exam'],[topics.filter(x=>x.done).length+' / '+topics.length,'Topics reviewed']));for(const x of topics){const cb=el('input');cb.type='checkbox';cb.checked=!!x.done;cb.setAttribute('aria-label','Review '+x.title);cb.onchange=()=>{put('topics',items('topics').map(z=>z.id===x.id?{...z,done:cb.checked}:z));examPlan(t)};body.append(row(cb,record(x.title,x.confidence||'Not rated',x.reviewDate||'No review date',()=>topicEdit(x,t))));}body.append(button('+ Add topic',()=>topicEdit({id:uid(),examId:t.id,courseId:t.courseId},t),'primary'),button('Plan study session',()=>{close();openEditor('task',null,{title:'Study: '+t.title,spaceId:'school',courseId:t.courseId,date:t.date,minutes:60});}));foot.append(button('Back',()=>planning(t.courseId)),button('Done',close,'primary'));}
function topicEdit(x,t){const {body,foot}=panel(x.title||'Study topic'),[tl,tn]=field('Topic',x.title),[cl,cn]=field('Confidence',x.confidence||'Needs practice','text',['Needs practice','Improving','Confident'].map(v=>[v,v])),[rl,rn]=field('Next review',x.reviewDate,'date'),[nl,nn]=field('Linked note',x.noteId||'','text',[['','None'],...ar(state.notes).filter(n=>n.courseId===x.courseId).map(n=>[n.id,n.title])]);body.append(tl,cl,rl,nl);const refs=ar(x.resourceRefs);if(refs.length)body.append(card('Linked study resources',...refs.map(r=>record(r.label||r.attachmentKey||'Linked resource',r.type==='file'?'Existing private file':'Existing note',r.attachmentKey||'Read-only reference',r.noteId&&state.notes.some(n=>n.id===r.noteId)?()=>{close();openEditor('note',r.noteId)}:null,'Open'))));if(x.noteId&&state.notes.some(n=>n.id===x.noteId))body.append(button('Open linked note',()=>{close();openEditor('note',x.noteId)}));body.append(button('Link resource',()=>attachStudyResource({...x,title:tn.value.trim(),confidence:cn.value,reviewDate:rn.value,noteId:nn.value},t)));foot.append(button('Cancel',()=>t?examPlan(t):reviews(x.courseId)),button('Save topic',()=>{if(!tn.value.trim())return alert('Enter a topic.');put('topics',[...items('topics').filter(z=>z.id!==x.id),{...x,title:tn.value.trim(),confidence:cn.value,reviewDate:rn.value,noteId:nn.value}]);t?examPlan(t):reviews(x.courseId)},'primary'));}
function attachStudyResource(x,t){
 const {body,foot}=panel('Link resource','School · Academic planning');
 const [tl,tn]=field('Resource type','all','text',[['all','All existing resources'],['file','Existing file'],['note','Existing note']]);
 const [sl,sn]=field('Search','');
 const list=el('div'),selected=new Map(ar(x.resourceRefs).map(r=>[r.id,r]));
 const candidates=[];
 for(const n of ar(state.notes).filter(n=>(n.courseId||n.spaceId==='school')&&(!x.courseId||n.courseId===x.courseId)&&!n.academicArchived)){
  candidates.push({id:'note:'+n.id,type:'note',noteId:n.id,attachmentKey:'',label:n.title||'Untitled note',ctx:'Course note'});
  for(const a of ar(n.attachments)){
   const key=a.key||a.url||a.id||'';
   if(key)candidates.push({id:'file:'+n.id+':'+key,type:'file',noteId:n.id,attachmentKey:key,label:a.name||'Private file',ctx:n.title||'Private file'});
  }
 }
 function paint(){
  list.replaceChildren();
  const q=sn.value.trim().toLowerCase(),kind=tn.value;
  const rows=candidates.filter(r=>(kind==='all'||r.type===kind)&&(!q||[r.label,r.ctx].join(' ').toLowerCase().includes(q)));
  if(!rows.length){list.append(note('No matching existing notes or files in this course.'));return;}
  for(const r of rows){
   const cb=el('input');cb.type='checkbox';cb.checked=selected.has(r.id);
   cb.onchange=()=>{if(cb.checked)selected.set(r.id,r);else selected.delete(r.id);};
   const lbl=el('label','lh802-study-toggle');lbl.append(el('span','',r.label+' · '+r.ctx),cb);
   list.append(lbl);
  }
 }
 tn.onchange=paint;sn.oninput=paint;paint();
 body.append(tl,sl,list,banner('lh802-info','Keep file access unchanged','Links reference existing file IDs. No public links or duplicate file uploads are created.'));
 foot.append(button('Cancel',()=>topicEdit(x,t)),button('Save links',()=>{
  const nextTopic={...x,resourceRefs:[...selected.values()]};
  put('topics',[...items('topics').filter(z=>z.id!==x.id),nextTopic]);
  topicEdit(nextTopic,t);
 },'primary'));
}
function milestones(c){const {body,foot}=panel('Project milestones');const tasks=A.taskList(state,c).filter(t=>A.open(t)&&!t.academicParentId);const [l,n]=field('Assignment',tasks[0]?.id,'text',tasks.map(t=>[t.id,t.title]));body.append(l);const slot=el('div');body.append(slot);function paint(){slot.replaceChildren();const parent=task(n.value);if(!parent){slot.append(note('No active assignments.'));return;}const children=state.tasks.filter(t=>t.academicParentId===parent.id&&t.status!=='Archived');slot.append(note('Parent deadline: '+(parent.date||'None')+' · Estimate: '+(parent.minutes||'Unknown')+' min. Milestones are local linked tasks.'),...children.map(t=>record(t.title,t.status,t.workDate?'Planned '+t.workDate:'Unplanned',()=>openTask(t))),button('+ Add milestone',()=>{close();openEditor('task',null,{title:'',spaceId:'school',courseId:parent.courseId,date:parent.date,minutes:30,academicParentId:parent.id,type:'Task'});}));}n.onchange=paint;paint();foot.append(button('Done',close,'primary'));}
function grades(c){if(!c){return selectCourse('Grades & GPA',grades);}const {body,foot}=panel('Grade projection',c.name),tasks=A.taskList(state,c.id).filter(t=>t.status!=='Archived'&&!t.academicParentId),base=A.gradeScenario(state,c);body.append(metrics([base.current==null?'—':base.current.toFixed(1)+'%','Recorded grade'],[base.unknown??'—','Ungraded assessments']),note(base.error||'Blank scores are not zero. Scenarios do not change recorded grades.'));const scenarios=items('scenarios').filter(x=>x.courseId===c.id),[sl,sn]=field('Saved scenario','','text',[['','New scenario'],...scenarios.map(x=>[x.id,x.title])]),[tl,tn]=field('Scenario name',''),[gl,gn]=field('Target grade',c.targetGrade||90,'number'),[al,an]=field('Required score assessment','','text',[['','Choose assessment'],...tasks.filter(t=>A.positive(t.pointsPossible)).map(t=>[t.id,t.title])]);body.append(sl,tl,gl,al);const fields=card('Recorded grades and hypothetical scores'),ins={};for(const t of tasks.filter(t=>A.positive(t.pointsPossible))){const [l,n]=field(t.title+' · '+(A.num(t.pointsEarned)===null?'Ungraded':t.pointsEarned)+' / '+t.pointsPossible,'','number');n.min=0;n.max=t.pointsPossible;n.step='any';ins[t.id]=n;fields.append(l);}body.append(fields);const result=card('Scenario only');body.append(result);const overrides=()=>Object.fromEntries(Object.entries(ins).filter(([k,n])=>n.value!=='').map(([k,n])=>[k,+n.value]));function paint(){const r=A.gradeScenario(state,c,overrides()),q=an.value?A.required(state,c,an.value,gn.value,overrides()):null;result.replaceChildren(el('h3','','Scenario only'),r.error?note(r.error):metric(r.final==null?'—':r.final.toFixed(1)+'%','Projected final'),...(r.unknown?[note(r.unknown+' assessments still ungraded; enter hypothetical scores for final projection.')]:[]),...(q?[note(q.error||('Required: '+q.percent.toFixed(1)+'%'+(q.possible?'':' · Target cannot be reached without additional credit.')))]:[]));}sn.onchange=()=>{const s=scenarios.find(x=>x.id===sn.value);tn.value=s?.title||'';for(const [k,n] of Object.entries(ins))n.value=s?.scores?.[k]??'';paint()};for(const n of [...Object.values(ins),gn,an])n.oninput=paint;paint();body.append(row(button('GPA scenario',gpa),button('Compare source & scenario',()=>gradeDiscrepancy(c,overrides()))));foot.append(button('Close',close),button('Save scenario',()=>{if(!tn.value.trim()||A.gradeScenario(state,c,overrides()).error)return alert('Enter a name and valid scores.');put('scenarios',[...items('scenarios').filter(x=>x.id!==sn.value),{id:sn.value||uid(),courseId:c.id,title:tn.value.trim(),scores:overrides()}]);grades(c)},'primary'));}
function gradeDiscrepancy(c,scenarioOverrides={}){
 const {body,foot}=panel('Compare source and local grade',['School',c.semester,c.name].filter(Boolean).join(' · '));
 const cmp=A.compareGradeWithScenario(state,c,scenarioOverrides);
 if(cmp.error){body.append(banner('lh802-warn','Cannot compare grades',cmp.error));foot.append(button('Back',()=>grades(c)));return;}
 body.append(
  record('Recorded source grade',cmp.recorded==null?'Ungraded':cmp.recorded.toFixed(1)+'% / 100%',(c.gradeWeightsSource==='syllabus'?'Syllabus weights':'Course gradebook')+(cmp.unknown?' · '+cmp.unknown+' ungraded':'')),
  record('Local scenario projection',cmp.scenario==null?'Ungraded':cmp.scenario.toFixed(1)+'% / 100%',cmp.hasScenario?(cmp.delta!=null?(cmp.delta>=0?'+':'')+cmp.delta+'% hypothetical difference':'Hypothetical scenario'):'Matches recorded grade (no overrides entered)'),
  banner('lh802-info','Source grade retained','A scenario cannot override the Canvas grade. Refresh Canvas if the recorded grade is stale.')
 );
 foot.append(button('Back',()=>grades(c)),button('Done',close,'primary'));
}
function selectCourse(title,fn){const {body,foot}=panel(title),[l,n]=field('Course',courses()[0]?.id,'text',courseOptions());body.append(l);foot.append(button('Open',()=>{const c=course(n.value);if(c)fn(c)},'primary'),button('Cancel',close));}
function gpa(){const {body,foot}=panel('Semester GPA projection'),summary=A.courseGradeSummary(state);if(summary.length)body.append(card('Course grade summary',...summary.map(s=>record((s.code?s.code+' · ':'')+s.name,s.grade==null?'Ungraded':s.grade.toFixed(1)+'%'+(s.targetGrade!=null?' · Target '+s.targetGrade+'%':''),(s.weightsValid?(s.weightTotal?s.weightTotal+'% weights':'Unweighted'):'Weights '+s.weightTotal+'% (must total 100%)')+(s.ungradedCount?' · '+s.ungradedCount+' ungraded':''),()=>grades(course(s.id)),'Scenario'))));const [cl,cn]=field('Prior completed credits',0,'number'),[gl,gn]=field('Prior GPA',0,'number');body.append(cl,gl);const rows=[];for(const c of courses()){const [l,n]=field(c.name+' · credits',c.credits??'','number'),[p,q]=field('Projected grade points (0–4)','','number');body.append(card(c.name,l,p));rows.push([n,q]);}const out=note('Enter verified credits and grade points.');body.append(out);const calc=()=>A.gpa(rows.filter(([n,q])=>n.value!==''||q.value!=='').map(([n,q])=>({credits:n.value,points:q.value})),cn.value,gn.value);foot.append(button('Calculate',()=>{const x=calc();out.textContent=x?'Term GPA '+(x.term?.toFixed(2)??'—')+' · Cumulative '+(x.cumulative?.toFixed(2)??'—'):'Enter valid credit and grade-point values.'},'primary'),button('Done',close));}
function reviews(c){const {body,foot}=panel('Study review queue',c?name(c):'School'),notes=ar(state.notes).filter(n=>(n.courseId||n.spaceId==='school')&&(!c||n.courseId===c)&&!n.academicArchived&&n.reviewDate&&n.reviewDate<=today()),topics=items('topics').filter(x=>(!c||x.courseId===c)&&x.reviewDate&&x.reviewDate<=today());body.append(...notes.map(n=>record(n.title,n.reviewDate,n.topic||'Lecture note',()=>{close();openEditor('note',n.id)})),...topics.map(x=>record(x.title,x.reviewDate,x.confidence||'Not rated',()=>topicEdit(x,task(x.examId)))));if(!notes.length&&!topics.length)body.append(note('Nothing due for review. Set a review date on a note or topic.'));foot.append(button('Done',close,'primary'));}
function reviewGradingPolicy(c,focusKey=''){
 if(!c)return selectCourse('Grading policy review',reviewGradingPolicy);
 const {body,foot}=panel('Confirm extracted weights',['School',c.semester,c.name].filter(Boolean).join(' · '));
 const plan=A.syllabusWeightPlan(c,items('syllabusEvidence'));
 const rows=plan.rows.map(r=>({...r,weight:String(r.weight??'')}));
 const evCard=card('Confirmed syllabus weight rules',...(plan.confirmed.length?plan.confirmed.map(w=>record(w.name+' · '+w.weight+'%',(w.source||'Syllabus')+(w.page?' · p. '+w.page:''),(w.excerpt||'Confirmed rule')+(w.applied?' · Applied':''),null)):[note('No confirmed weight rules saved yet. Confirm excerpts in Syllabus review, or add rules below.')]));
 if(focusKey){const match=plan.confirmed.find(x=>x.key===focusKey);if(match)evCard.append(note('Reviewing rule: '+match.name+' ('+match.weight+'%)'));}
 body.append(evCard);
 const listWrap=el('div'),listCard=card('Course grade categories',listWrap,button('+ Add category',()=>{rows.push({name:'',weight:'',original:'',sourceKey:''});draw();})),totalMetric=metric('—','Total category weight'),statusMsg=el('p','lh802-note','');
 body.append(listCard,totalMetric,statusMsg);
 let allowManual=null;
 if(plan.hasManualWeights){
  const [ml,mc]=field('Replace my manually edited grade weights','','checkbox');
  ml.classList.add('lh802-study-toggle');
  allowManual=mc;
  body.append(banner('lh802-warn','Manual grade weights active','This course uses manually customized weights ('+plan.existing.map(x=>x.name+' '+x.weight+'%').join(', ')+'). Confirm replacement before applying syllabus weights.'),ml);
 }
 body.append(banner('lh802-info','Confirmed rules only','Recorded scores are retained; category renames update linked assignments cleanly.'));
 const saveBtn=button('Confirm weights',()=>{
  const res=A.applySyllabusWeights(c,rows,{allowManualOverride:!!allowManual?.checked});
  if(res.error)return alert(res.error);
  const renames=res.renamedCategories||{};
  for(const t of ar(state.tasks)){if(t.courseId===c.id&&renames[t.gradeCategory])t.gradeCategory=renames[t.gradeCategory];}
  c.gradeCategories=res.gradeCategories;
  c.gradeWeightsManual=false;
  c.gradeWeightsSource='syllabus';
  const now=new Date().toISOString();
  put('syllabusEvidence',items('syllabusEvidence').map(y=>y.courseId===c.id&&y.kind==='weight'&&(res.appliedKeys.includes(y.key)||res.gradeCategories.some(g=>g.name.toLowerCase()===String(y.title||'').trim().toLowerCase()))?{...y,appliedAt:now}:y));
  if(typeof renderSchool==='function')renderSchool();
  if(typeof toast==='function')toast('Grading weights applied to '+c.name);
  syllabus(c);
 },'primary');
 function update(){
  const v=A.validatePolicyWeights(rows);
  totalMetric.querySelector('strong').textContent=v.total===null?'—':v.total+'%';
  statusMsg.textContent=v.valid?'Ready to apply to '+c.name+'.':v.error;
  statusMsg.hidden=v.valid;
  saveBtn.disabled=!v.valid||(plan.hasManualWeights&&!allowManual?.checked);
 }
 if(allowManual)allowManual.onchange=update;
 function draw(){
  listWrap.replaceChildren();
  for(const r of rows){
   const wrap=el('div','lh802-weight-row');
   const [nl,ni]=field('Category',r.name);
   const [wl,wi]=field('Weight (%)',r.weight,'number');wi.min=0;wi.max=100;wi.step='any';
   ni.oninput=()=>{r.name=ni.value;update()};
   wi.oninput=()=>{r.weight=wi.value;update()};
   const rm=button('Remove',()=>{rows.splice(rows.indexOf(r),1);draw();});
   wrap.append(nl,wl,rm);listWrap.append(wrap);
  }
  update();
 }
 draw();
 foot.append(button('Back',()=>syllabus(c)),saveBtn);
}
function syllabus(c){if(!c)return selectCourse('Syllabus management',syllabus);const {body,foot}=panel('Review syllabus details',c.name),source=c.syllabusPdfName||c.syllabusTitle||'Syllabus',text=String(c.syllabusText||'');let pages=text.split(/(?:^|\n)PAGE \d+\s*\n/).slice(text.startsWith('PAGE ')?1:0);const candidates=A.syllabusCandidates(pages),confirmed=items('syllabusEvidence').filter(x=>x.courseId===c.id),weightConfirmed=confirmed.filter(x=>x.kind==='weight');body.append(note('Original PDF remains unchanged. Verify each excerpt and date against the source.'),...confirmed.map(x=>record(x.title,(x.source||source)+' · p. '+x.page,x.excerpt+' · '+x.value+(x.kind==='weight'?'%'+(x.appliedAt?' · Applied':''):''),()=>evidenceAction(c,x))));
if(weightConfirmed.length)body.append(row(note(weightConfirmed.length+' confirmed grading weight rule(s) ready to review and apply to grade categories.'),button('Review grading policy ('+weightConfirmed.length+')',()=>reviewGradingPolicy(c),'primary')));
if(!candidates.length)body.append(note('No reliable date or weight candidates in saved extracted text. Import an accessible PDF in the existing Syllabus tab, or enter verified details manually.'));
const rows=[];for(const x of candidates){const block=card(x.kind==='date'?'Proposed date':'Proposed grading policy',el('small','lh800-muted',source+' · page '+x.page),el('p','',x.excerpt));const [tl,tn]=field('Confirmed label',''),[dl,dn]=field(x.kind==='date'?'Confirmed date':'Confirmed weight (%)','',x.kind==='date'?'date':'number');const cb=el('input');cb.type='checkbox';const label=el('label','lh802-check');label.append(cb,document.createTextNode(' Confirm this evidence'));block.append(tl,dl,label);body.append(block);rows.push({x,tn,dn,cb});}foot.append(button('Cancel',close),button('Save confirmed evidence',()=>{const selected=rows.filter(r=>r.cb.checked);if(!selected.length)return alert('Select reviewed evidence.');if(selected.some(r=>!r.tn.value.trim()||!r.dn.value||(r.x.kind==='date'?!M.dateOK(r.dn.value):+r.dn.value<0||+r.dn.value>100)))return alert('Enter valid labels and values.');const next=items('syllabusEvidence').slice();for(const r of selected){const value=r.dn.value;const key=[c.id,c.syllabusAttachment?.key||source,r.x.page,r.x.excerpt].join('|');if(next.some(x=>x.key===key))continue;next.push({...r.x,key,courseId:c.id,title:r.tn.value.trim(),value,source});}put('syllabusEvidence',next);syllabus(c)},'primary'));}
function evidenceAction(c,x){if(x.kind==='weight')return reviewGradingPolicy(c,x.key);const {body,foot}=panel('Review confirmed evidence',c.name);body.append(record(x.title,(x.source||'Syllabus')+' · p. '+x.page,x.excerpt),note('Confirmed value: '+x.value));if(x.kind!=='date'||x.recordId){foot.append(button('Back',()=>syllabus(c)));return;}const matches=A.taskList(state,c.id).filter(t=>t.date===x.value||String(t.title).trim().toLowerCase()===x.title.trim().toLowerCase());
 if(matches.length)body.append(card('Possible match',...matches.slice(0,5).map(t=>record(t.title,(t.source||'Local')+' · '+(t.date||'No date'),'ID '+t.id+(t.sourceKey?' · '+t.sourceKey:'')))));
 const [l,n]=field('Action',matches[0]?.id||'','text',[...matches.map(t=>[t.id,'Link to existing assignment · '+t.title+' ('+(t.date||'No date')+')']),['','Create local assignment']]);
 body.append(l,banner('lh802-info','No duplicate creation','Linking updates existing assignment metadata without duplicating Canvas or local tasks.'));foot.append(button('Cancel',()=>syllabus(c)),button('Confirm import',()=>{const current=items('syllabusEvidence').find(y=>y.key===x.key);if(!current||current.recordId)return alert('Evidence already imported or changed.');let target=task(n.value);if(n.value&&(!target||target.courseId!==c.id))return alert('Record changed. Review again.');if(!target){if(state.tasks.some(t=>t.courseId===c.id&&String(t.title).trim().toLowerCase()===x.title.trim().toLowerCase()))return alert('An assignment with this title exists. Select it instead.');target=defaultEntity('task',{title:x.title,courseId:c.id,spaceId:'school',date:x.value,type:A.exam({title:x.title})?'Exam':'Assignment',minutes:'',source:'Manual'});state.tasks.push(target);}put('syllabusEvidence',items('syllabusEvidence').map(y=>y.key===x.key?{...y,recordId:target.id}:y));syllabus(c)},'primary'));}
function noteTools(c){const {body,foot}=panel('Lecture notes',c?name(c):'School'),[l,n]=field('Search title, topic or tags',''),list=el('div');body.append(l,list);function paint(){list.replaceChildren();const query=n.value.toLowerCase();for(const x of ar(state.notes).filter(x=>(x.courseId||x.spaceId==='school')&&(!c||x.courseId===c)&&[x.title,x.topic,x.academicTags].join(' ').toLowerCase().includes(query))){list.append(record(x.title,x.academicArchived?'Archived':x.topic||'Lecture note',x.academicTags||'No tags',()=>editNoteMeta(x,c)));}if(!list.children.length)list.append(note('No matching notes.'));}n.oninput=paint;paint();foot.append(button('New note',()=>{close();openEditor('note',null,{spaceId:'school',courseId:c||''})}),button('Done',close,'primary'));}
function editNoteMeta(x,c){const {body,foot}=panel(x.title||'Lecture note'),[tl,tn]=field('Tags',x.academicTags),[rl,rn]=field('Review date',x.reviewDate,'date'),[pl,pn]=field('Topic',x.topic);body.append(tl,rl,pl,button('Open existing note',()=>{close();openEditor('note',x.id)}));for(const a of ar(x.attachments))body.append(record(a.name||'Private attachment','Existing attachment','Open through original note'));body.append(button(x.academicArchived?'Restore note':'Archive note',()=>{if(!confirm('Change note archive status? Linked files and study topics are retained.'))return;x.academicArchived=!x.academicArchived;save();noteTools(c)}));foot.append(button('Cancel',()=>noteTools(c)),button('Save review details',()=>{x.academicTags=tn.value.trim();x.reviewDate=rn.value;x.topic=pn.value.trim();save();noteTools(c)},'primary'));}
function semesters(){const {body,foot}=panel('Semester planning'),terms=items('terms');body.append(note('Planning records do not alter historical courses, earned credits or official GPA. Semester dates and holidays hide inactive class meetings on Calendar.'),...terms.map(t=>row(record(t.title,t.start+' – '+t.end,t.status+' · '+(t.creditGoal||0)+' planned credits'+(ar(t.holidays).length?' · '+ar(t.holidays).length+' break date(s)':''),()=>termEdit(t),'Edit'),...(t.status!=='Archived'?[button('Transition',()=>semesterTransition(t))]:[]))),button('+ Plan semester',()=>termEdit({id:uid(),status:'Planned'}),'primary'));foot.append(button('Done',close));}
function termEdit(t){const {body,foot}=panel(t.title||'Plan semester'),[tl,tn]=field('Semester',t.title),[sl,sn]=field('Start date',t.start,'date'),[elab,en]=field('End date',t.end,'date'),[hl,hn]=field('Break / holiday dates (YYYY-MM-DD, comma or line separated)',ar(t.holidays).join(', '),'textarea'),[cl,cn]=field('Credit goal',t.creditGoal,'number'),[gl,gn]=field('Target GPA',t.targetGpa,'number'),[ol,on]=field('Academic objective',t.objective,'textarea'),[st,ss]=field('Status',t.status,'text',['Planned','Current','Archived'].map(v=>[v,v]));body.append(tl,sl,elab,hl,cl,gl,ol,st,note('Archiving this planning record does not delete course records, notes, or grades. Break dates hide scheduled class meetings on Calendar.'));foot.append(button('Cancel',semesters),button('Save semester',()=>{const holidays=hn.value.split(/[\s,;]+/).map(x=>x.trim()).filter(Boolean);if(!tn.value.trim()||!M.dateOK(sn.value)||!M.dateOK(en.value)||sn.value>en.value||+cn.value<0||+gn.value<0||+gn.value>4||holidays.some(d=>!M.dateOK(d)))return alert('Check name, dates, break dates (YYYY-MM-DD), credits and GPA.');put('terms',[...items('terms').filter(x=>x.id!==t.id),{...t,title:tn.value.trim(),start:sn.value,end:en.value,holidays:[...new Set(holidays)].sort(),creditGoal:cn.value,targetGpa:gn.value,objective:on.value,status:ss.value}]);if(typeof render==='function')render();semesters()},'primary'));}
function semesterTransition(t){
 const plan=A.semesterTransitionPlan(state,t),{body,foot}=panel('Review '+t.title+' transition','School · Academic planning');
 if(plan.pendingCount)body.append(banner('lh802-warn',plan.pendingCount+' grade(s) still unconfirmed','Keep awaiting grades open or archive the term record without automatically marking pending courses complete.'));
 const courseActions={};
 if(plan.courses.length){
  const list=card('Courses in '+t.title);
  for(const c of plan.courses){
   courseActions[c.id]=c.defaultAction;
   const [cl,cn]=field((c.code?c.code+' · ':'')+c.name+' ('+(c.confirmedGrade?'Grade: '+(c.grade!=null?c.grade.toFixed(1)+'%':'confirmed'):'Final grade pending')+(c.openCount?' · '+c.openCount+' open task(s)':'')+')',c.defaultAction,'text',[['keep-open','Keep course open (do not mark complete)'],['complete','Mark course Completed']]);
   cn.onchange=()=>{courseActions[c.id]=cn.value;};
   list.append(cl);
  }
  body.append(list);
 }else body.append(note('No active courses carry semester "'+t.title+'". Archiving this term still preserves all course notes and assignments.'));
 const [nl,nn]=field('Activate next planned semester','','text',[['','Do not activate another term'],...plan.nextTerms.map(x=>[x.id,x.title+' ('+x.start+' – '+x.end+')'])]);
 const [al,ac]=field('Archive '+t.title+' term record','','checkbox');al.classList.add('lh802-study-toggle');ac.checked=true;
 body.append(nl,al,banner('lh802-info','Historical records preserved','Course notes, R2 files, recorded grades, and assignment history remain intact.'));
 foot.append(button('Back',semesters),button('Confirm transition',()=>{
  const out=A.applySemesterTransition(state,t.id,{archiveTerm:ac.checked,nextTermId:nn.value,courseActions});
  if(out.error)return alert(out.error);
  for(const [cid,patch] of Object.entries(out.courseUpdates)){const c=course(cid);if(c)Object.assign(c,patch);}
  put('terms',out.terms);
  if(typeof render==='function')render();
  if(typeof toast==='function')toast('Semester transition saved');
  semesters();
 },'primary'));
}
function reviewCanvasImport(events){
 return new Promise(resolve=>{
  const matchFn=typeof bestCanvasCourseMatch==='function'?bestCanvasCourseMatch:undefined;
  const preview=A.previewCanvasSync(state,events,{matchCourse:matchFn,classify:window.LifeHubPhase1?.classifyCanvas,isEvent:window.LifeHubPhase1?.isEvent});
  const {body,foot,overlay:dlgOverlay}=panel('Review Canvas changes','School · Academic planning');
  let finished=false;const finish=val=>{if(finished)return;finished=true;resolve(val);};
  dlgOverlay.onclick=e=>{if(e.target===dlgOverlay){close();finish(null);}};
  if(dlgOverlay.querySelector('header button'))dlgOverlay.querySelector('header button').onclick=()=>{close();finish(null);};
  dlgOverlay.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close();finish(null);}};
  body.append(metrics([preview.summary.newCount,'New'],[preview.summary.updatedCount,'Updated'],[preview.summary.reviewCount,'Review']));
  if(preview.partialFailureRisk)body.append(banner('lh802-warn','No incoming Canvas items','Your existing Canvas items, grades, and plans remain unchanged until a populated sync arrives.'));
  const courseList=allActiveCourses(),courseMapSelections={},taskLinkSelections={},itemCourseSelections={},missingSelections={};
  if(preview.unmappedCourses.length){
   const sec=card('Course matching ('+preview.unmappedCourses.length+')',banner('lh802-warn','No automatic match','Choose the matching Life Hub class or leave unsorted. Remembered mappings apply automatically on future syncs.'));
   for(const u of preview.unmappedCourses){
    const ordered=[...courseList].sort((a,b)=>(u.candidates.includes(b.id)?1:0)-(u.candidates.includes(a.id)?1:0));
    const [sl,sn]=field(u.label+' ('+u.count+' item'+(u.count===1?'':'s')+')','','text',[['','Leave unsorted'],...ordered.map(c=>[c.id,(c.code?c.code+' · ':'')+c.name])]);
    sn.onchange=()=>{if(sn.value)courseMapSelections[u.key]={courseId:sn.value,label:u.label};else delete courseMapSelections[u.key];};
    sec.append(sl);
   }
   body.append(sec);
  }
  if(preview.ambiguousItems.length){
   const sec=card('Match imported assignments ('+preview.ambiguousItems.length+')',banner('lh802-warn','Confirm ambiguous matches','Choose the existing local record to link, or keep as a separate Canvas record.'));
   for(const a of preview.ambiguousItems){
    const box=el('div','lh802-card');
    box.append(record(a.event.title,'Canvas · '+(a.courseLabel||'Course review'),'Due '+(a.event.date||'No date')));
    if(a.candidateTasks.length){
     const [rl,rn]=field('Resolution','','text',[['','Keep as separate Canvas record'],...a.candidateTasks.map(t=>[t.id,t.title+' · '+(t.date||'No date')+' · '+t.source+(t.hasGrade?' (graded)':'')])]);
     rn.onchange=()=>{if(rn.value)taskLinkSelections[a.sourceKey]=rn.value;else delete taskLinkSelections[a.sourceKey];validateLinks();};
     box.append(rl);
    }
    if(a.courseAmbiguous||!a.resolvedCourseId){
     const opts=(a.courseCandidates.length?courseList.filter(c=>a.courseCandidates.includes(c.id)):courseList);
     const [cl,cn]=field('Assign class',a.resolvedCourseId||'','text',[['','Leave unassigned'],...opts.map(c=>[c.id,(c.code?c.code+' · ':'')+c.name])]);
     cn.onchange=()=>{if(cn.value)itemCourseSelections[a.sourceKey]=cn.value;else delete itemCourseSelections[a.sourceKey];};
     box.append(cl);
    }
    sec.append(box);
   }
   body.append(sec);
  }
  const linkWarn=el('p','lh802-note','');linkWarn.hidden=true;if(preview.ambiguousItems.length)body.append(linkWarn);
  if(preview.updatedItems.length){
   body.append(card('Safe source updates ('+preview.updatedItems.length+')',...preview.updatedItems.slice(0,25).map(u=>record(u.event.title,u.sourceKey,u.diffs.join(' · ')))));
  }
  if(preview.newItems.length){
   body.append(card('New Canvas items ('+preview.newItems.length+')',...preview.newItems.slice(0,20).map(n=>record(n.event.title,n.courseId?name(n.courseId):(n.courseLabel||'Unsorted class'),(n.event.date||'No date')+' · '+n.classification))));
  }
  if(preview.missingItems.length){
   const sec=card('Missing source items ('+preview.missingItems.length+')',banner('lh802-warn','Absence does not imply deletion','These previously synced items were not returned in this feed. They may be unpublished, inaccessible, or omitted.'));
   for(const m of preview.missingItems){
    missingSelections[m.id]='keep-flag';
    const [ml,mn]=field(m.title+' ('+(m.date||'No date')+')','keep-flag','text',[['keep-flag','Keep and flag for review'],['keep','Keep unchanged'],['archive','Archive task']]);
    mn.onchange=()=>{missingSelections[m.id]=mn.value;};
    sec.append(ml);
   }
   body.append(sec);
  }
  body.append(banner('lh802-info','Local fields preserved','Work sessions, notes, milestones, grades and priority are unchanged.'));
  const applyBtn=button('Apply safe updates',()=>{
   const resolvedEvents=ar(events).map(e=>{
    const key=e.sourceKey||('canvas|'+(e.uid||e.id));
    const overrideCourse=itemCourseSelections[key]||'';
    return overrideCourse?{...e,resolvedCourseId:overrideCourse}:e;
   });
   close();
   finish({events:resolvedEvents,courseMappings:courseMapSelections,taskLinks:taskLinkSelections,missingResolutions:missingSelections,preview});
  },'primary');
  function validateLinks(){
   const picked=Object.values(taskLinkSelections).filter(Boolean);
   const dup=picked.length!==new Set(picked).size;
   linkWarn.hidden=!dup;linkWarn.textContent=dup?'Two Canvas items cannot link to the same existing local task.':'';
   applyBtn.disabled=dup;
  }
  foot.append(button('Cancel',()=>{close();finish(null);}),applyBtn);
 });
}
function reconnectCanvas(reason=''){
 const {body,foot}=panel('Reconnect Canvas','School · Academic planning');
 body.append(
  banner('lh802-warn','Connection expired',reason||'Existing academic data and local plans remain intact.'),
  button('Open connection settings',()=>{close();if(typeof setView==='function')setView('settings');},''),
  banner('lh802-info','Credentials stay protected','Do not expose tokens in logs, previews or screenshots.')
 );
 foot.append(button('Cancel',canvas),button('Done',close,'primary'));
}
function reviewCanvasGradeDiscrepancies(gradePlan){
 const {body,foot}=panel('Review changed grade','School · Academic planning');
 const changes=ar(gradePlan?.gradeChanges);
 if(!changes.length){
  body.append(banner('lh802-info','Canvas grades up to date',(gradePlan?.unchangedCount||0)+' matching assignment score(s) already match Canvas; '+(gradePlan?.unmatchedGrades?.length||0)+' new/unmatched grade(s) left separate.'));
  foot.append(button('Back',canvas),button('Done',close,'primary'));
  return;
 }
 const picks=new Set(changes.filter(x=>!x.isPdfOrigin).map(x=>x.taskId));
 for(const g of changes){
  const comparison=el('div','lh829-source-comparison');comparison.append(
   record('Previous source snapshot',g.priorSnapshot,g.isPdfOrigin?'Canvas PDF grade (explicit check required)':'Recorded'),
   record('New Canvas response',g.nextSnapshot,'Updated')
  );
  const box=card(g.title,comparison);
  const cb=el('input');cb.type='checkbox';cb.checked=picks.has(g.taskId);
  cb.onchange=()=>{if(cb.checked)picks.add(g.taskId);else picks.delete(g.taskId);};
  const lbl=el('label','lh802-study-toggle');lbl.append(el('span','','Accept source update'),cb);
  box.append(lbl);body.append(box);
 }
 body.append(banner('lh802-info','Recorded source value','Keep prior snapshot in history and recalculate with confirmed rules. Scenario scores remain separate.'));
 foot.append(button('Cancel',canvas),button('Accept source update',()=>{
  const chosen=changes.filter(g=>picks.has(g.taskId));
  if(!chosen.length)return canvas();
  const beforeSnap=A.sourceSnapshot(state);
  const out=A.applyCanvasGradeUpdates(state,chosen);
  for(const p of out.patches){
   const t=task(p.taskId);if(!t)continue;
   t.canvasGradeHistory=[...ar(t.canvasGradeHistory),p.priorSnapshot].slice(-10);
   t.pointsEarned=p.pointsEarned;t.pointsPossible=p.pointsPossible;
   t.canvasGradeSourceKey=p.canvasGradeSourceKey;t.canvasGradeSyncedAt=p.canvasGradeSyncedAt;
  }
  audit(beforeSnap,A.sourceSnapshot(state),{source:'Canvas Grades'});
  save();if(typeof renderSchool==='function')renderSchool();
  if(typeof toast==='function')toast(out.appliedCount+' grade(s) updated from Canvas');
  canvas();
 },'primary'));
}
async function syncCanvasLiveGrades(){
 if(typeof fetch!=='function')return reconnectCanvas('Network fetch is unavailable in this environment.');
 try{
  const res=await fetch('/api/canvas/grades',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({})});
  const payload=await res.json().catch(()=>({}));
  if(res.status===401||res.status===403||res.status===503||payload.reconnectRequired){
   return reconnectCanvas(payload.error||'Canvas API credentials need attention.');
  }
  if(!res.ok)return alert(payload.error||'Live Canvas grade sync failed.');
  reviewCanvasGradeDiscrepancies(A.reconcileCanvasGrades(state,payload));
 }catch(err){
  reconnectCanvas('Canvas connection could not be reached. Existing grades and plans remain intact.');
 }
}
function reviewMissingTask(t){
 const {body,foot}=panel('Review missing source item','School · Academic planning');
 body.append(record(t.title,'Previously imported · '+(t.sourceKey||'Canvas'),'Not returned in latest sync'),banner('lh802-warn','Absence does not imply deletion','It may be unpublished, inaccessible or omitted by a failed page request. Verify before archiving.'));
 const [rl,rn]=field('Resolution',t.canvasMissingFromFeed?'keep-flag':'keep','text',[['keep-flag','Keep and flag for review'],['keep','Keep unchanged (clear flag)'],['archive','Archive task']]);
 body.append(rl);
 foot.append(button('Back',canvas),button('Save resolution',()=>{
  if(rn.value==='archive'){t.status='Archived';t.canvasMissingFromFeed=false;}
  else if(rn.value==='keep'){t.canvasMissingFromFeed=false;}
  else{t.canvasMissingFromFeed=true;}
  save();canvas();
 },'primary'));
}
function resolveCanvasCourses(){
 const unmappedTasks=ar(state.tasks).filter(t=>t.source==='Canvas'&&!t.courseId&&t.status!=='Archived');
 const byKey=new Map();
 for(const t of unmappedTasks){
  const key=t.canvasCourseKey||t.canvasCourseLabel||t.id,label=t.canvasCourseLabel||'Unidentified Canvas course';
  if(!byKey.has(key))byKey.set(key,{key,label,tasks:[]});
  byKey.get(key).tasks.push(t);
 }
 const {body,foot}=panel('Match Canvas courses','School · Academic planning'),groups=[...byKey.values()],courseList=allActiveCourses(),sels=[];
 if(!groups.length){body.append(banner('lh802-info','All Canvas items mapped','Every active Canvas record is assigned to a Life Hub course.'));foot.append(button('Back',canvas));return;}
 body.append(banner('lh802-warn','No automatic match','Choose the matching Life Hub class to assign these records without overwriting grades or plans.'));
 for(const g of groups){
  const [sl,sn]=field(g.label+' ('+g.tasks.length+' record'+(g.tasks.length===1?'':'s')+')','','text',[['','Leave unassigned'],...courseList.map(c=>[c.id,(c.code?c.code+' · ':'')+c.name])]);
  body.append(sl);sels.push([g,sn]);
 }
 foot.append(button('Back',canvas),button('Confirm match',()=>{
  let updated=0;
  state.settings.integrations=state.settings.integrations||{};
  state.settings.integrations.canvas=state.settings.integrations.canvas||{};
  state.settings.integrations.canvas.courseMappings=state.settings.integrations.canvas.courseMappings||{};
  for(const [g,sn] of sels){
   if(!sn.value)continue;
   if(String(g.key).startsWith('canvas-'))state.settings.integrations.canvas.courseMappings[g.key]={courseId:sn.value,label:g.label,updatedAt:new Date().toISOString()};
   for(const t of g.tasks){t.courseId=sn.value;t.spaceId='school';updated++;}
  }
  save();if(typeof toast==='function')toast(updated+' Canvas record(s) assigned');canvas();
 },'primary'));
}
function canvas(){
 const {body,foot}=panel('Canvas integration'),snap=A.sourceSnapshot(state),history=items('canvasAudit');
 const unmapped=snap.filter(x=>!x.courseId),flagged=ar(state.tasks).filter(t=>t.source==='Canvas'&&t.canvasMissingFromFeed&&t.status!=='Archived');
 body.append(metrics([new Set(snap.map(x=>x.courseId).filter(Boolean)).size,'Connected courses'],[unmapped.length+flagged.length,'Needs review'],[history.length,'Import runs']),banner('lh802-info','Read-only source sync','Local work plans, notes, priority, milestones and history remain yours.'),button('Open existing Canvas settings',()=>{close();setView('settings');}));
 body.append(card('Sync review',
  record('Live Canvas grades','Optional API grade sync','Compare against Canvas scores without overwriting PDF imports',syncCanvasLiveGrades,'Sync grades'),
  record('Course matching',unmapped.length?unmapped.length+' unmapped record(s)':'All matched','Review manually',resolveCanvasCourses),
  record('Missing source items',flagged.length?flagged.length+' flagged for review':'None flagged','Verify before archiving',flagged.length?()=>reviewMissingTask(flagged[0]):null),
  record('Import history','Last '+Math.min(history.length,10)+' runs','View changes',history.length?()=>auditDetail(history[history.length-1]):null)
 ));
 if(flagged.length)body.append(card('Missing source items',...flagged.map(t=>record(t.title,t.canvasCourseLabel||'Canvas',t.date||'No date',()=>reviewMissingTask(t)))));
 body.append(card('Import history',...history.slice(-10).reverse().map(h=>record(h.date,(h.added?.length||0)+' added · '+(h.changed?.length||0)+' changed',(h.absent?.length||0)+' absent · '+(h.meta?.ambiguousResolved||0)+' linked',()=>auditDetail(h))),...(history.length?[]:[note('No recorded v802 imports yet.')])));
 foot.append(button('Done',close,'primary'));
}
function formatAuditChange(x){
 const b=x.before||{},a=x.after||{},parts=[];
 if(b.date!==a.date)parts.push('Due date '+(b.date||'none')+' → '+(a.date||'none'));
 if((b.time||'')!==(a.time||''))parts.push('Time '+(b.time||'none')+' → '+(a.time||'none'));
 if((b.title||'')!==(a.title||''))parts.push('Title renamed');
 if((b.courseId||'')!==(a.courseId||''))parts.push('Course updated');
 if(String(b.pointsEarned??'')!==String(a.pointsEarned??''))parts.push('Score '+String(b.pointsEarned??'blank')+' → '+String(a.pointsEarned??'blank'));
 return parts.length?parts.join(' · '):'Source metadata refreshed';
}
function auditDetail(h){const {body,foot}=panel('Canvas import details','School · Import history');if(!h){body.append(note('No import audit selected.'));foot.append(button('Back',canvas));return;}body.append(banner('lh802-info','Audit trail','Timestamps, source IDs, field changes and outcomes; never access tokens.'),...(h.added||[]).map(x=>record(x.title,'Added',x.date||'No date')),...(h.changed||[]).map(x=>record(x.after?.title||'Updated record','Updated',formatAuditChange(x))),...(h.absent||[]).map(x=>record(x.title,'No longer in feed','Review source before archiving')));foot.append(button('Back',canvas),button('Done',close));}
let suppressInnerAudit=false;
function audit(before,after,meta){if(suppressInnerAudit)return;const entry=A.buildAuditEntry(before,after,meta);state.settings.academicV802={...data(),canvasAudit:[...items('canvasAudit'),entry].slice(-30)};}
function captureMergeProtect(){
 return {
  courses:new Map(ar(state.courses).map(c=>[c.id,{gradeCategories:c.gradeCategories?JSON.parse(JSON.stringify(c.gradeCategories)):c.gradeCategories,gradeWeightsManual:c.gradeWeightsManual,gradeWeightsSource:c.gradeWeightsSource}])),
  tasks:new Map(ar(state.tasks).map(t=>[t.id,{
   type:t.type,canvasClassification:t.canvasClassification,gradeCategory:t.gradeCategory,
   classificationManual:Boolean(t.classificationManual||(t.canvasClassification&&t.type&&t.type!==t.canvasClassification)),
   pointsEarned:t.pointsEarned,pointsPossible:t.pointsPossible,gradeImportSource:t.gradeImportSource,
   notes:t.notes,attachments:t.attachments,workDate:t.workDate,workStart:t.workStart,workDuration:t.workDuration,
   priority:t.priority,status:t.status,completedAt:t.completedAt
  }]))
 };
}
function restoreMergeProtect(snap){
 for(const c of ar(state.courses)){
  const cs=snap.courses.get(c.id);
  if(cs){c.gradeCategories=cs.gradeCategories;c.gradeWeightsManual=cs.gradeWeightsManual;c.gradeWeightsSource=cs.gradeWeightsSource;}
 }
 for(const t of ar(state.tasks)){
  const ts=snap.tasks.get(t.id);
  if(!ts)continue;
  if(ts.classificationManual){t.type=ts.type;t.canvasClassification=ts.canvasClassification;t.classificationManual=true;}
  if(ts.gradeCategory)t.gradeCategory=ts.gradeCategory;
  if(ts.notes!==undefined&&ts.notes!=='')t.notes=ts.notes;
  if(Array.isArray(ts.attachments)&&ts.attachments.length)t.attachments=ts.attachments;
  if(ts.workDate!==undefined&&ts.workDate!=='')t.workDate=ts.workDate;
  if(ts.workStart!==undefined&&ts.workStart!=='')t.workStart=ts.workStart;
  if(ts.workDuration!==undefined&&ts.workDuration!=='')t.workDuration=ts.workDuration;
  if(ts.priority)t.priority=ts.priority;
  if(ts.status)t.status=ts.status;
  if(ts.completedAt&&!t.completedAt)t.completedAt=ts.completedAt;
  if(ts.pointsEarned!==undefined&&ts.pointsEarned!==''&&ts.pointsEarned!==null){t.pointsEarned=ts.pointsEarned;t.pointsPossible=ts.pointsPossible;if(ts.gradeImportSource)t.gradeImportSource=ts.gradeImportSource;}
 }
}
function installPhase4RuntimeHooks(){
 const origReview=window.reviewIncomingCanvas,origMerge=window.mergeCanvasEvents,origOccurs=window.classOccurs;
 if(typeof origOccurs==='function'&&!origOccurs.__phase4Wrapped){
  window.classOccurs=function(c,dateStr){return A.courseOccursOnDate(c,dateStr,state,origOccurs(c,dateStr));};
  window.classOccurs.__phase4Wrapped=true;
 }
 if(typeof origReview==='function'&&!origReview.__phase4Wrapped){
  window.reviewIncomingCanvas=async function(events){
   const classified=await origReview(events);
   if(!classified||!classified.length)return classified;
   return reviewCanvasImport(classified);
  };
  window.reviewIncomingCanvas.__phase4Wrapped=true;
 }
 if(typeof origMerge==='function'&&!origMerge.__phase4Wrapped){
  window.mergeCanvasEvents=function(input){
   const isPlan=input&&!Array.isArray(input)&&Array.isArray(input.events);
   if(!isPlan){const ps=captureMergeProtect();const r=origMerge(input);restoreMergeProtect(ps);return r;}
   const events=input.events,courseMappings=input.courseMappings||{},taskLinks=input.taskLinks||{},missingResolutions=input.missingResolutions||{};
   let coursesMapped=0,ambiguousResolved=0;
   if(Object.keys(courseMappings).length){
    state.settings.integrations=state.settings.integrations||{};
    state.settings.integrations.canvas=state.settings.integrations.canvas||{};
    state.settings.integrations.canvas.courseMappings=state.settings.integrations.canvas.courseMappings||{};
    for(const [k,v] of Object.entries(courseMappings)){
     if(k&&v?.courseId){
      state.settings.integrations.canvas.courseMappings[k]={courseId:v.courseId,label:v.label||k,updatedAt:new Date().toISOString()};
      coursesMapped++;
     }
    }
   }
   const protectSnap=captureMergeProtect();
   const beforeSnap=A.sourceSnapshot(state);
   for(const [sourceKey,taskId] of Object.entries(taskLinks)){
    const t=ar(state.tasks).find(x=>x.id===taskId&&x.status!=='Archived');
    if(t&&!t.sourceKey){t.sourceKey=sourceKey;ambiguousResolved++;}
   }
   suppressInnerAudit=true;
   let res;
   try{res=origMerge(events);}finally{suppressInnerAudit=false;}
   restoreMergeProtect(protectSnap);
   let extraSorted=0;
   for(const e of ar(events)){
    const sourceKey=e.sourceKey||('canvas|'+(e.uid||e.id));
    const t=ar(state.tasks).find(x=>x.sourceKey===sourceKey);
    if(t){
     delete t.canvasMissingFromFeed;delete t.canvasLastMissingAt;
     if(e.resolvedCourseId&&!t.courseId){t.courseId=e.resolvedCourseId;t.spaceId='school';extraSorted++;}
    }
   }
   let missingFlagged=0,missingArchived=0;
   for(const [taskId,resolution] of Object.entries(missingResolutions)){
    const mt=ar(state.tasks).find(t=>t.id===taskId);
    if(!mt)continue;
    if(resolution==='archive'){mt.status='Archived';mt.canvasMissingFromFeed=false;missingArchived++;}
    else if(resolution==='keep'){mt.canvasMissingFromFeed=false;}
    else{mt.canvasMissingFromFeed=true;mt.canvasLastMissingAt=new Date().toISOString();missingFlagged++;}
   }
   audit(beforeSnap,A.sourceSnapshot(state),{ambiguousResolved,coursesMapped,missingFlagged,missingArchived});
   return {...(res||{add:0,upd:0,sorted:0}),sorted:(res?.sorted||0)+extraSorted,ambiguousResolved,missingFlagged,missingArchived};
  };
  window.mergeCanvasEvents.__phase4Wrapped=true;
 }
}
installPhase4RuntimeHooks();
const schoolScopeKey=()=>typeof schoolCourseId!=='undefined'&&schoolCourseId?'school:course:'+schoolCourseId:'school:hub:'+(typeof schoolView!=='undefined'?schoolView:'overview');
function widgetPrefs(scope){return data().schoolWidgets?.[scope]||{enabled:[],sizes:{},configs:{}};}
function widgetConfig(scope,key){
 const wp=widgetPrefs(scope),cfg=wp.configs?.[key]||{};
 return {size:cfg.size||wp.sizes?.[key]||'medium',color:cfg.color||'default',showBorder:cfg.showBorder!==false,range:cfg.range||'week',courseFilter:cfg.courseFilter||'',showUnknown:cfg.showUnknown!==false,showAllocation:cfg.showAllocation!==false};
}
function widgetSettings(scope=schoolScopeKey(),key='academicWorkload',cId=null){
 const wInfo=A.optionalWidgets.find(w=>w.id===key)||{name:labels[key]||key};
 const {body,foot}=panel(wInfo.name,'School · Customize');
 const cfg=widgetConfig(scope,key);
 const [zl,zn]=field('Card size',cfg.size,'text',[['small','Small'],['medium','Medium'],['large','Large']]);
 const [cl,cn]=field('Card color',cfg.color,'text',[['default','Theme default'],['#89613f','Warm brown'],['#4f7766','Sage green'],['#4c6b8a','Slate blue']]);
 const [bl,bc]=field('Show border','','checkbox');bl.classList.add('lh802-study-toggle');bc.checked=cfg.showBorder;
 const [rl,rn]=field('Date range',cfg.range,'text',[['week','This week'],['14d','Next 14 days'],['30d','Next 30 days']]);
 const [fl,fn]=field('Course filter',cfg.courseFilter,'text',[['','All active courses'],...courseOptions()]);
 const [ul,uc]=field('Show unknown estimates','','checkbox');ul.classList.add('lh802-study-toggle');uc.checked=cfg.showUnknown;
 const [al,ac]=field('Show allocated and unallocated work','','checkbox');al.classList.add('lh802-study-toggle');ac.checked=cfg.showAllocation;
 body.append(zl,cl,bl,rl,fl,ul,al);
 foot.append(button('Cancel',()=>customizeSchoolWidgets(scope,cId)),button('Apply',()=>{
  const cur=widgetPrefs(scope),nextEnabled=new Set(ar(cur.enabled));nextEnabled.add(key);
  const nextSizes={...(cur.sizes||{}),[key]:zn.value||'medium'};
  const nextConfigs={...(cur.configs||{}),[key]:{size:zn.value||'medium',color:cn.value||'default',showBorder:bc.checked,range:rn.value||'week',courseFilter:fn.value||'',showUnknown:uc.checked,showAllocation:ac.checked}};
  put('schoolWidgets',{...(data().schoolWidgets||{}),[scope]:{enabled:[...nextEnabled],sizes:nextSizes,configs:nextConfigs}});
  close();if(typeof renderSchool==='function')renderSchool();else scan();
 },'primary'));
}
function customizeSchoolWidgets(scope=schoolScopeKey(),cId=null){
 const {body,foot}=panel('Add or unhide academic cards','School · Optional academic widgets');
 const cur=widgetPrefs(scope),enabled=new Set(ar(cur.enabled)),sizes={...(cur.sizes||{})};
 body.append(note('Optional academic cards are hidden by default so your existing School and course layouts stay unchanged. Enable only the cards you want on this view.'));
 const controls=[];
 for(const w of A.optionalWidgets){
  const [cl,cc]=field(w.name,'','checkbox');cl.classList.add('lh802-study-toggle');cc.checked=enabled.has(w.id);
  const [sl,ss]=field(w.name+' · size',sizes[w.id]||'medium','text',[['small','Small'],['medium','Medium'],['large','Large']]);
  body.append(card(w.name,el('small','lh800-muted',w.help),cl,sl,button('Widget settings',()=>widgetSettings(scope,w.id,cId))));
  controls.push([w.id,cc,ss]);
 }
 foot.append(button('Cancel',close),button('Apply widgets',()=>{
  const nextEnabled=[],nextSizes={};
  for(const [id,cc,ss] of controls){if(cc.checked)nextEnabled.push(id);nextSizes[id]=ss.value||'medium';}
  put('schoolWidgets',{...(data().schoolWidgets||{}),[scope]:{enabled:nextEnabled,sizes:nextSizes,configs:cur.configs||{}}});
  close();
  if(typeof renderSchool==='function')renderSchool();else scan();
 },'primary'));
}
const labels={academicExams:'Upcoming exams',academicWorkload:'Academic workload',academicGoals:'Study goals',academicMilestones:'Project milestones',academicReviews:'Study review queue',academicDeadlines:'Academic deadlines'};
function open(key,c){if(key==='academicWorkload'||key==='academicExams'||key==='academicDeadlines')planning(c);else if(key==='academicGoals')studyGoals(c);else if(key==='academicMilestones')milestones(c);else if(key==='academicReviews')reviews(c);}
function widget(key,sizeOrCfg,cId=null){
 const cfg=typeof sizeOrCfg==='object'&&sizeOrCfg?sizeOrCfg:{size:sizeOrCfg||'medium'};
 const size=cfg.size||'medium',limit=size==='small'?2:size==='large'?6:3;
 const week=A.week(today()),end=cfg.range==='30d'?M.addDays(today(),30):cfg.range==='14d'?M.addDays(today(),14):M.addDays(week,6),deadEnd=cfg.range==='30d'?M.addDays(today(),30):cfg.range==='14d'?M.addDays(today(),14):M.addDays(today(),6);
 const targetCourse=cId||(cfg.courseFilter||'');
 const rec=(title,ctx,detail)=>'<div class="lh802-widget-row"><strong>'+E(title)+'</strong><small>'+E(ctx)+'</small><small>'+E(detail)+'</small></div>',empty=s=>'<p class="tp-meta">'+E(s)+'</p>';let html='';
 if(key==='academicWorkload'){const w=A.workload(state,week,end,targetCourse||null);html=empty(week+' – '+end)+'<div class="tp799-metric"><strong>'+hours(w.unallocated)+'</strong><small>Unallocated effort · '+hours(w.estimate)+' estimated</small></div>'+w.groups.slice(0,limit).map(g=>rec(name(g.courseId),cfg.showAllocation!==false?hours(g.allocated)+' / '+hours(g.estimate)+' allocated':hours(g.estimate)+' estimated',cfg.showAllocation!==false?hours(g.unallocated)+' unallocated':g.count+' items')).join('')+(cfg.showUnknown!==false&&w.unknown?empty(w.unknown+' unknown estimates'):'');}
 if(key==='academicExams')html=exams(targetCourse||null).filter(t=>t.date<=M.addDays(today(),cfg.range==='30d'?30:14)).slice(0,limit).map(t=>rec(t.title,name(t.courseId),t.date+' · '+items('topics').filter(x=>x.examId===t.id&&x.done).length+' topics reviewed')).join('');
 if(key==='academicGoals')html=courses().filter(c=>(!targetCourse||c.id===targetCourse)&&data().goals?.[c.id]!=null).slice(0,limit).map(c=>rec(c.name,hours(A.focus(state,week,end,c.id))+' actual focused time','Goal '+data().goals[c.id]+'h')).join('');
 if(key==='academicMilestones')html=A.taskList(state,targetCourse||null).filter(t=>A.open(t)&&t.academicParentId).slice(0,limit).map(t=>rec(t.title,name(t.courseId),t.status+' · '+(t.workDate||'Unplanned'))).join('');
 if(key==='academicDeadlines')html=A.taskList(state,targetCourse||null).filter(t=>A.open(t)&&t.date>=today()&&t.date<=deadEnd).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,limit).map(t=>rec(t.title,name(t.courseId),t.date)).join('');
 if(key==='academicReviews')html=[...items('topics'),...ar(state.notes).filter(n=>(n.courseId||n.spaceId==='school')&&(!targetCourse||n.courseId===targetCourse))].filter(x=>x.reviewDate&&x.reviewDate<=today()&&!x.academicArchived&&(!targetCourse||x.courseId===targetCourse)).slice(0,limit).map(x=>rec(x.title,name(x.courseId),x.reviewDate)).join('');
 return (html||empty('Nothing to display yet.'))+'<button type="button" class="btn" data-tp="academic-open" data-academic="'+E(key)+'"'+(targetCourse?' data-course-id="'+E(targetCourse)+'"':'')+'>Open '+E((labels[key]||key).toLowerCase())+'</button>';
}
function scan(){if(typeof view==='undefined'||view!=='spaces'||selectedSpace!=='school')return;const host=document.getElementById(schoolCourseId?'schoolDetail':'spaceBody');if(!host||host.querySelector('.lh802-tools'))return;const c=course(schoolCourseId),scope=schoolScopeKey(),wp=widgetPrefs(scope),bar=el('section','lh802-tools');bar.append(el('h3','','Academic tools'));const nav=row(button('Academic planning',()=>planning(c?.id)),button('Project milestones',()=>milestones(c?.id)),button('Grades & GPA',()=>grades(c)),button('Study review',()=>reviews(c?.id)),button('Lecture notes',()=>noteTools(c?.id)),button('Syllabus review',()=>syllabus(c)),button('Semester planning',semesters),button('Canvas review',canvas),button('Academic widgets',()=>customizeSchoolWidgets(scope,c?.id||null)));bar.append(nav);
const enabled=ar(wp.enabled).filter(k=>labels[k]);
if(enabled.length){const grid=el('div','lh802-widget-grid');for(const k of enabled){const cfg=widgetConfig(scope,k),box=el('section','lh802-card'+(cfg.showBorder?'':' lh802-widget-borderless'));if(cfg.color&&cfg.color!=='default')box.style.setProperty('--lh-accent',cfg.color);const head=row(el('h3','',labels[k]),button('Settings',()=>widgetSettings(scope,k,c?.id||null)));head.classList.add('lh802-widget-head');const content=el('div');content.innerHTML=widget(k,cfg,c?.id||null);content.querySelectorAll('[data-tp="academic-open"]').forEach(btn=>{btn.onclick=()=>open(btn.dataset.academic,btn.dataset.courseId||c?.id);});box.append(head,content);grid.append(box);}bar.append(grid);}
host.append(bar);}
new MutationObserver(scan).observe(main,{childList:true,subtree:true});scan();
window.LifeHubAcademicV802={widget,open,planning,canceledClasses,grades,gradeDiscrepancy,attachStudyResource,reviews,syllabus,reviewGradingPolicy,semesters,semesterTransition,canvas,reviewCanvasImport,syncCanvasLiveGrades,reviewCanvasGradeDiscrepancies,reconnectCanvas,customizeSchoolWidgets,widgetSettings,audit};
})();
