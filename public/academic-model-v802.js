/* Phase 4: pure, non-mutating academic calculations and reviewed imports. */
(function(root,factory){const node=typeof module==='object'&&module.exports;const api=factory(node?require('./today-planner-model-v734.js'):root.LifeHubTodayModel,node?require('./lifehub-grade-engine.js'):root.LifeHubGradeEngine);if(node)module.exports=api;else root.LifeHubAcademicModel=api;})(typeof window!=='undefined'?window:globalThis,function(M,G){
'use strict';
const arr=x=>Array.isArray(x)?x:[],num=x=>x!==''&&x!=null&&Number.isFinite(Number(x))?Number(x):null,positive=x=>num(x)>0?Number(x):0,open=t=>!M.closed(t),school=t=>t.spaceId==='school'||!!t.courseId,taskList=(s,c)=>arr(s.tasks).filter(t=>school(t)&&(!c||t.courseId===c)),exam=t=>/^(exam|quiz|midterm|final exam|test)$/i.test(t.type||'')||/\b(exam|midterm|quiz|test)\b/i.test(t.title||''),week=d=>M.addDays(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7));
const normText=x=>String(x||'').trim().toLowerCase().replace(/\s+/g,' ');
const cleanTitle=x=>normText(String(x||'').replace(/\[[^\]]{2,80}\]\s*$/,''));
const tokens=x=>new Set(cleanTitle(x).replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean));
const dayNames=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function workload(s,start,end,c){const rows=taskList(s,c).filter(t=>open(t)&&t.date>=start&&t.date<=end&&!arr(s.tasks).some(p=>p.id===t.academicParentId&&open(p)&&p.date>=start&&p.date<=end&&(!c||p.courseId===c))),groups=new Map();for(const t of rows){const k=t.courseId||'',r=groups.get(k)||{courseId:k,count:0,estimate:0,allocated:0,unknown:0,unallocated:0};r.count++;const n=positive(t.minutes);if(!n)r.unknown++;r.estimate+=n;const child=arr(s.tasks).filter(x=>x.academicParentId===t.id&&open(x)&&M.dateOK(x.workDate)).reduce((a,x)=>a+positive(x.workDuration),0);const a=Math.min(n,(M.dateOK(t.workDate)?positive(t.workDuration):0)+child);r.allocated+=a;r.unallocated+=n-a;groups.set(k,r);}const g=[...groups.values()];return {groups:g,...Object.fromEntries(['count','estimate','allocated','unknown','unallocated'].map(k=>[k,g.reduce((n,x)=>n+x[k],0)]))};}
function focus(s,start,end,c){return arr(s.settings?.todayPlannerV734?.focusSessions).filter(x=>x.date>=start&&x.date<=end).filter(x=>{const t=arr(s.tasks).find(t=>'task:'+t.id===x.key);return c?(x.courseId||t?.courseId)===c:x.spaceId==='school'||school(t||{});}).reduce((n,x)=>n+positive(x.seconds)/60,0);}
function gradeScenario(s,c,overrides={}){const all=taskList(s,c.id).filter(t=>!t.academicParentId),cats=arr(c.gradeCategories),total=cats.reduce((n,x)=>n+Number(x.weight),0);if(cats.length&&(!Number.isFinite(total)||Math.abs(total-100)>0.001||cats.some(x=>num(x.weight)===null||Number(x.weight)<0)))return {error:'Category weights must total 100%.'};const tasks=all.map(t=>Object.hasOwn(overrides,t.id)?{...t,pointsEarned:overrides[t.id]}:t);for(const t of tasks){if(Object.hasOwn(overrides,t.id)&&(num(t.pointsEarned)===null||Number(t.pointsEarned)<0||!positive(t.pointsPossible)||Number(t.pointsEarned)>Number(t.pointsPossible)))return {error:'Scenario scores must be within possible points.'};}const relevant=tasks.filter(t=>t.status!=='Archived'||t.gradeIncludeArchived===true);const unknown=relevant.filter(t=>positive(t.pointsPossible)&&num(t.pointsEarned)===null);const result=G.calculate({...s,tasks},c);if(result.unmatched.length)return {error:'Some graded work has no confirmed category.',unknown:unknown.length};return {current:result.current??result.unweighted,final:unknown.length||(cats.length&&Math.abs(result.usedWeight-100)>0.001)?null:result.current??result.unweighted,unknown:unknown.length};}
function required(s,c,id,target,overrides={}){const t=taskList(s,c.id).find(t=>t.id===id);if(!t||!positive(t.pointsPossible)||num(target)===null||Number(target)<0||Number(target)>100)return {error:'Choose an assessment and target from 0–100%.'};const a=gradeScenario(s,c,{...overrides,[id]:0}),b=gradeScenario(s,c,{...overrides,[id]:Number(t.pointsPossible)});if(a.error||b.error||a.final===null||b.final===null||a.final===undefined||b.final===undefined||b.final<=a.final)return {error:a.error||b.error||'Enter scenarios for all other ungraded assessments first.'};const pct=(Number(target)-a.final)/(b.final-a.final)*100;return {percent:Math.max(0,pct),maximum:b.final,possible:pct<=100};}
function gpa(rows,priorCredits=0,priorGpa=0){if(num(priorCredits)===null||Number(priorCredits)<0||num(priorGpa)===null||Number(priorGpa)<0||Number(priorGpa)>4)return null;let credits=0,points=0;for(const r of rows){const c=num(r.credits),p=num(r.points);if(c===null||p===null||c<=0||p<0||p>4)return null;credits+=c;points+=c*p;}return {credits,term:credits?points/credits:null,cumulative:credits+Number(priorCredits)?(points+Number(priorCredits)*Number(priorGpa))/(credits+Number(priorCredits)):null};}
function syllabusCandidates(pages){const out=[];for(const [i,page] of pages.entries())for(const raw of String(page).split('\n')){const line=raw.trim();if(!line||line.length>600)continue;if(/\b(exam|quiz|assignment|homework|project|office hours|midterm|final|due|deadline)\b/i.test(line)&&/\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{1,2}\b|\b\d{1,2}\/\d{1,2}\b/i.test(line))out.push({page:i+1,excerpt:line,kind:'date'});else if(/\b\d{1,3}(?:\.\d+)?\s*%/.test(line)&&/grade|exam|homework|quiz|project|participation|lab|weight/i.test(line))out.push({page:i+1,excerpt:line,kind:'weight'});}return out.slice(0,200);}
function validatePolicyWeights(rows){const list=arr(rows),names=new Set();let total=0;for(const r of list){const name=normText(r?.name),raw=String(r?.weight??'').trim(),w=num(r?.weight);if(!name||names.has(name)||raw===''||w===null||w<0||w>100)return {valid:false,total:null,error:'Enter unique category names and weights from 0 to 100%.'};names.add(name);total+=w;}const rounded=Number(total.toFixed(4));if(!list.length||Math.abs(total-100)>0.001)return {valid:false,total:rounded,error:'Category weights must total 100%.'};return {valid:true,total:rounded,error:''};}
function syllabusWeightPlan(course,evidenceList){const existing=arr(course?.gradeCategories).map(x=>({name:String(x?.name||'').trim(),weight:num(x?.weight)??0,original:String(x?.name||'').trim()}));const byNorm=new Map(existing.map(x=>[normText(x.name),x]));const dedup=new Map();for(const item of arr(evidenceList)){if(item?.kind!=='weight')continue;if(course?.id&&item.courseId&&item.courseId!==course.id)continue;const label=String(item.title||'').trim(),w=num(item.value);if(!label||w===null||w<0||w>100)continue;const prev=byNorm.get(normText(label));dedup.set(normText(label),{name:label,weight:w,original:prev?.name||'',key:item.key||'',page:item.page||'',excerpt:item.excerpt||'',source:item.source||'',applied:!!item.recordId});}const confirmed=[...dedup.values()],rows=confirmed.map(({name,weight,original,key})=>({name,weight,original,sourceKey:key}));let running=rows.reduce((s,r)=>s+Number(r.weight||0),0);if(running<99.999){for(const ex of existing){if(!dedup.has(normText(ex.name))&&running+ex.weight<=100.001){rows.push({...ex,sourceKey:''});running+=ex.weight;}}}return {confirmed,existing,rows,hasManualWeights:Boolean(course?.gradeWeightsManual&&existing.length),validation:validatePolicyWeights(rows)};}
function applySyllabusWeights(course,rows,options={}){if(!course)return {error:'Select a course first.'};const check=validatePolicyWeights(rows);if(!check.valid)return {error:check.error,total:check.total};if(course.gradeWeightsManual&&arr(course.gradeCategories).length&&!options.allowManualOverride)return {error:'Course has manually edited grade weights. Confirm replacement before applying syllabus rules.'};const renamed={};for(const r of arr(rows)){const orig=String(r?.original||'').trim(),next=String(r?.name||'').trim();if(orig&&next&&orig!==next)renamed[orig]=next;}const gradeCategories=arr(rows).map(r=>({name:String(r.name||'').trim(),weight:Number(r.weight)}));const appliedKeys=arr(rows).map(r=>r.sourceKey).filter(Boolean);return {gradeCategories,renamedCategories:renamed,appliedKeys,total:check.total,manualReplaced:Boolean(course.gradeWeightsManual&&arr(course.gradeCategories).length)};}
function sourceSnapshot(s){return [...arr(s.tasks),...arr(s.events)].filter(t=>t.source==='Canvas'&&t.sourceKey).map(t=>({key:t.sourceKey,title:t.title,date:t.date,time:t.time||t.start||'',courseId:t.courseId||'',pointsEarned:t.pointsEarned??'',pointsPossible:t.pointsPossible??''}));}
function diff(before,after){const a=new Map(before.map(t=>[t.key,t])),b=new Map(after.map(t=>[t.key,t]));return {added:after.filter(t=>!a.has(t.key)),changed:after.filter(t=>a.has(t.key)&&JSON.stringify(a.get(t.key))!==JSON.stringify(t)).map(t=>({before:a.get(t.key),after:t})),absent:before.filter(t=>!b.has(t.key))};}
function fallbackCourseMatch(record,appState){const courses=arr(appState?.courses).filter(c=>!c.archived),mappings=appState?.settings?.integrations?.canvas?.courseMappings||{};const labelMatch=String(record?.title||'').match(/\[([^\]]{2,80})\]\s*$/);const context=normText([record?.location,record?.categories,record?.canvasDescription,record?.notes,labelMatch?.[1]].filter(Boolean).join(' '));const urlMatch=String(record?.link||'').match(/\/courses\/([^/?#]+)/i);const urlKey=urlMatch?'canvas-course:'+String(urlMatch[1]).toLowerCase():'';const key=urlKey||(labelMatch?'canvas-label:'+normText(labelMatch[1]):'');const mapped=key&&mappings[key]?.courseId;if(mapped&&courses.some(c=>c.id===mapped))return {courseId:mapped,info:{key,label:labelMatch?.[1]||mapped,context},reason:'saved mapping'};const hasWhole=(hay,needle)=>{const a=' '+normText(hay).replace(/[^a-z0-9]+/g,' ').trim()+' ',b=normText(needle).replace(/[^a-z0-9]+/g,' ').trim();return !!b&&a.includes(' '+b+' ');};const byCode=courses.filter(c=>c.code&&(hasWhole(context,c.code)||hasWhole(record?.title,c.code)));if(byCode.length===1)return {courseId:byCode[0].id,info:{key,label:`${byCode[0].code} · ${byCode[0].name}`,context},reason:'exact course code'};if(byCode.length>1)return {courseId:'',info:{key,label:labelMatch?.[1]||'Ambiguous course',context},reason:'ambiguous course code'};const byName=courses.filter(c=>c.name&&hasWhole(context,c.name));if(byName.length===1)return {courseId:byName[0].id,info:{key,label:byName[0].name,context},reason:'exact course name'};return {courseId:'',info:{key,label:labelMatch?.[1]||'Unidentified Canvas course',context},reason:byName.length>1?'ambiguous course name':''};}
function candidateCourses(record,appState){const courses=arr(appState?.courses).filter(c=>!c.archived),hay=normText([record?.location,record?.categories,record?.canvasDescription,record?.notes,record?.title].filter(Boolean).join(' '));return courses.filter(c=>{const code=normText(c.code),name=normText(c.name);return (code&&hay.includes(code))||(name&&hay.includes(name));});}
function taskMatchCandidates(event,appState,courseId){const clean=cleanTitle(event?.title),evTokens=tokens(event?.title),pool=arr(appState?.tasks).filter(t=>t.status!=='Archived'&&school(t)&&(!courseId||!t.courseId||t.courseId===courseId));const gradePdf=pool.filter(t=>t.gradeImportSource==='canvas-grade-pdf'&&(!courseId||t.courseId===courseId)&&clean&&cleanTitle(t.title)===clean);const similar=pool.filter(t=>{if(t.source==='Canvas'&&t.sourceKey)return false;if(gradePdf.includes(t))return false;const ct=cleanTitle(t.title);if(clean&&ct===clean)return true;if(courseId&&t.courseId===courseId&&event?.date&&t.date===event.date&&evTokens.size){const tt=tokens(t.title);let hit=0;for(const w of evTokens)if(tt.has(w))hit++;if(hit/Math.max(evTokens.size,tt.size)>=0.6)return true;}return false;});return {gradePdf,similar};}
function fieldDiffs(existing,incoming,resolvedCourseId){const diffs=[];if((existing.title||'')!==(incoming.title||''))diffs.push(`Title ${existing.title||'blank'} → ${incoming.title||'blank'}`);if((existing.date||'')!==(incoming.date||''))diffs.push(`Due date ${existing.date||'none'} → ${incoming.date||'none'}`);const oldTime=existing.time||existing.start||'',newTime=incoming.start||'';if(oldTime!==newTime)diffs.push(`Time ${oldTime||'none'} → ${newTime||'none'}`);if(!existing.courseId&&resolvedCourseId)diffs.push('Class assigned');if(num(incoming.pointsEarned)!==null&&num(existing.pointsEarned)!==null&&Number(incoming.pointsEarned)!==Number(existing.pointsEarned))diffs.push(`Grade ${existing.pointsEarned} → ${incoming.pointsEarned}`);return diffs;}
function previewCanvasSync(appState,incomingEvents,options={}){
 const matchFn=options.matchCourse||fallbackCourseMatch,classifyFn=options.classify||(e=>e.canvasClassification||'Assignment'),isEventFn=options.isEvent||(c=>c==='Class meeting'||c==='Academic event');
 const tasks=arr(appState?.tasks),events=arr(appState?.events),incoming=arr(incomingEvents);
 const newItems=[],updatedItems=[],unchangedItems=[],ambiguousItems=[],courseMap=new Map(),incomingKeys=new Set();
 for(const e of incoming){
  const sourceKey=e.sourceKey||('canvas|'+(e.uid||e.id));
  if(sourceKey)incomingKeys.add(sourceKey);
  const classification=e.canvasClassification||classifyFn(e);
  if(classification==='Needs review')continue;
  const oldTask=tasks.find(t=>(t.sourceKey||'')===sourceKey||(t.source==='Canvas'&&t.id===e.id));
  const oldEvent=events.find(t=>(t.sourceKey||'')===sourceKey||(t.source==='Canvas'&&t.id===e.id));
  let matched=oldTask||oldEvent||null,autoRecoveredPdf=false;
  const m=matchFn(e,appState)||{courseId:'',info:{key:'',label:'Unidentified Canvas course'},reason:''};
  const info=m.info||{key:'',label:'Unidentified Canvas course'};
  const resolvedCourseId=e.resolvedCourseId||matched?.courseId||m.courseId||'';
  const courseReason=String(m.reason||'');
  const isCourseUnmapped=!matched?.courseId&&!e.resolvedCourseId&&!m.courseId&&!courseReason.startsWith('ambiguous');
  if(isCourseUnmapped&&info.key){
   if(!courseMap.has(info.key))courseMap.set(info.key,{key:info.key,label:info.label||'Unidentified Canvas course',reason:courseReason||'unmapped',count:0,candidates:candidateCourses(e,appState).map(c=>c.id)});
   courseMap.get(info.key).count++;
  }
  if(!matched&&!isEventFn(classification)){
   const cands=taskMatchCandidates(e,appState,resolvedCourseId);
   if(cands.gradePdf.length===1&&!cands.similar.length){matched=cands.gradePdf[0];autoRecoveredPdf=true;}
   else if(cands.gradePdf.length>1||cands.similar.length>0||courseReason.startsWith('ambiguous')){
    const candidateTasks=[...cands.gradePdf,...cands.similar].map(t=>({id:t.id,title:t.title,date:t.date||'',courseId:t.courseId||'',source:t.gradeImportSource==='canvas-grade-pdf'?'Canvas PDF grade':(t.source||'Manual'),hasGrade:num(t.pointsEarned)!==null}));
    ambiguousItems.push({sourceKey,event:e,courseKey:info.key||'',courseLabel:info.label||'',resolvedCourseId,courseAmbiguous:courseReason.startsWith('ambiguous'),courseCandidates:candidateCourses(e,appState).map(c=>c.id),candidateTasks});
   }
  }
  if(matched){
   const diffs=fieldDiffs(matched,e,resolvedCourseId);
   if(autoRecoveredPdf)diffs.unshift('Matches Canvas grade PDF record (preserves grade)');
   if(diffs.length)updatedItems.push({sourceKey,event:e,existingId:matched.id,diffs,courseId:resolvedCourseId,courseKey:info.key||''});
   else unchangedItems.push({sourceKey,event:e,existingId:matched.id});
  }else if(!ambiguousItems.some(a=>a.sourceKey===sourceKey&&a.candidateTasks.length)){
   newItems.push({sourceKey,event:e,courseId:resolvedCourseId,courseKey:info.key||'',courseLabel:info.label||'',classification});
  }
 }
 const existingCanvas=tasks.filter(t=>t.source==='Canvas'&&t.status!=='Archived'&&t.sourceKey);
 const missingItems=options.detectMissing!==false&&incoming.length>0?existingCanvas.filter(t=>!incomingKeys.has(t.sourceKey)).map(t=>({id:t.id,sourceKey:t.sourceKey,title:t.title,date:t.date||'',courseId:t.courseId||'',defaultResolution:'keep-flag'})):[];
 return {
  incomingCount:incoming.length,
  newItems,updatedItems,unchangedItems,ambiguousItems,unmappedCourses:[...courseMap.values()],missingItems,
  partialFailureRisk:incoming.length===0&&existingCanvas.length>0,
  summary:{newCount:newItems.length,updatedCount:updatedItems.length,unchangedCount:unchangedItems.length,reviewCount:ambiguousItems.length+courseMap.size+missingItems.length,missingCount:missingItems.length}
 };
}
function buildAuditEntry(before,after,meta={}){const d=diff(before,after);return {date:new Date().toISOString(),added:d.added,changed:d.changed,absent:d.absent,meta:{ambiguousResolved:Number(meta.ambiguousResolved||0),coursesMapped:Number(meta.coursesMapped||0),missingFlagged:Number(meta.missingFlagged||0),missingArchived:Number(meta.missingArchived||0),source:String(meta.source||'Canvas')}};}
function termForCourse(course,appState){const sem=normText(course?.semester);if(!sem)return null;return arr(appState?.settings?.academicV802?.terms).find(t=>normText(t?.title)===sem)||null;}
function courseOccursOnDate(course,dateStr,appState,baseOccurs){
 if(!course||!M.dateOK(dateStr))return false;
 const term=termForCourse(course,appState);
 if(term){
  if(term.status==='Archived')return false;
  if(M.dateOK(term.start)&&dateStr<term.start)return false;
  if(M.dateOK(term.end)&&dateStr>term.end)return false;
  if(arr(term.holidays).includes(dateStr))return false;
 }
 if(arr(course?.schedule?.canceledDates).includes(dateStr))return false;
 if(typeof baseOccurs==='boolean')return baseOccurs;
 const sched=course.schedule;
 if(!course.active||!sched)return false;
 if(sched.startDate&&dateStr<sched.startDate)return false;
 if(sched.until){const u=String(sched.until).slice(0,8);if(/^\d{8}$/.test(u)&&dateStr>`${u.slice(0,4)}-${u.slice(4,6)}-${u.slice(6,8)}`)return false;}
 const wd=new Date(dateStr+'T12:00:00Z').getUTCDay();
 return arr(sched.days).includes(dayNames[wd]);
}
function semesterTransitionPlan(appState,term){
 const title=normText(term?.title),allTerms=arr(appState?.settings?.academicV802?.terms);
 const matched=arr(appState?.courses).filter(c=>!c.archived&&title&&normText(c.semester)===title);
 const courses=matched.map(c=>{
  const calc=G?G.calculate(appState,c):{current:null},openCount=taskList(appState,c.id).filter(open).length;
  const recorded=num(c.currentGrade)??calc.current;
  const confirmedGrade=Boolean(c.finalGradeConfirmed||num(c.currentGrade)!==null||(calc.current!==null&&openCount===0));
  return {id:c.id,name:c.name,code:c.code||'',status:c.status||'Current',grade:recorded,openCount,confirmedGrade,defaultAction:confirmedGrade?'complete':'keep-open'};
 });
 const nextTerms=allTerms.filter(t=>t.id!==term?.id&&t.status==='Planned');
 return {term,courses,pendingCount:courses.filter(c=>!c.confirmedGrade).length,confirmedCount:courses.filter(c=>c.confirmedGrade).length,nextTerms};
}
function applySemesterTransition(appState,termId,choices={}){
 const terms=arr(appState?.settings?.academicV802?.terms),term=terms.find(t=>t.id===termId);
 if(!term)return {error:'Semester not found.'};
 const courseActions=choices.courseActions||{},courseUpdates={};
 for(const c of arr(appState?.courses)){
  if(normText(c.semester)!==normText(term.title)||c.archived)continue;
  const action=courseActions[c.id];
  if(action==='complete')courseUpdates[c.id]={status:'Completed',finalGradeConfirmed:true};
  else if(action==='keep-open')courseUpdates[c.id]={status:'Current',finalGradeConfirmed:false};
 }
 const nextTerms=terms.map(t=>{
  if(t.id===term.id&&choices.archiveTerm!==false)return {...t,status:'Archived',transitionedAt:new Date().toISOString()};
  if(choices.nextTermId&&t.id===choices.nextTermId)return {...t,status:'Current'};
  return t;
 });
 return {terms:nextTerms,courseUpdates,archivedTermId:choices.archiveTerm!==false?term.id:'',activatedTermId:choices.nextTermId||''};
}
const optionalWidgets=[
 {id:'academicExams',name:'Upcoming exams',help:'Exams due in the next 14 days with reviewed topic count.'},
 {id:'academicWorkload',name:'Academic workload',help:'Weekly estimated vs allocated academic hours by course.'},
 {id:'academicGoals',name:'Study goals',help:'Actual focus hours this week compared against weekly goals.'},
 {id:'academicMilestones',name:'Project milestones',help:'Linked subtasks and planned work dates.'},
 {id:'academicDeadlines',name:'Academic deadlines',help:'Upcoming coursework deadlines in the next 7 days.'},
 {id:'academicReviews',name:'Study review queue',help:'Lecture notes and exam topics due for review.'}
];
function reconcileCanvasGrades(appState,payload){
 const items=arr(payload?.items),coursesIn=arr(payload?.courses),allCourses=arr(appState?.courses).filter(c=>!c.archived),mappings=appState?.settings?.integrations?.canvas?.courseMappings||{};
 const tasks=arr(appState?.tasks).filter(t=>t.status!=='Archived'&&school(t));
 const resolveCourse=(courseKey,label)=>{
  if(courseKey&&mappings[courseKey]?.courseId&&allCourses.some(c=>c.id===mappings[courseKey].courseId))return mappings[courseKey].courseId;
  const normLabel=normText(label);
  const byCode=allCourses.filter(c=>c.code&&normText(c.code)===normLabel);
  if(byCode.length===1)return byCode[0].id;
  const byName=allCourses.filter(c=>c.name&&normText(c.name)===normLabel);
  return byName.length===1?byName[0].id:'';
 };
 const gradeChanges=[],unmatchedGrades=[],unmappedCourses=new Map();
 let unchangedCount=0;
 for(const g of items){
  const courseId=resolveCourse(g.courseKey,g.courseLabel);
  if(!courseId&&g.courseKey&&!unmappedCourses.has(g.courseKey))unmappedCourses.set(g.courseKey,{key:g.courseKey,label:g.courseLabel||'Canvas course'});
  const nextEarned=num(g.pointsEarned),nextPossible=num(g.pointsPossible);
  if(nextEarned===null||nextPossible===null||nextPossible<=0)continue;
  const clean=cleanTitle(g.title);
  const byKey=tasks.find(t=>t.canvasGradeSourceKey===g.sourceKey||(g.assignmentId&&String(t.sourceKey||'').endsWith('|'+g.assignmentId)));
  const candidates=byKey?[byKey]:tasks.filter(t=>(!courseId||t.courseId===courseId)&&clean&&cleanTitle(t.title)===clean);
  if(candidates.length===1){
   const t=candidates[0],prevE=num(t.pointsEarned),prevP=num(t.pointsPossible);
   if(prevE===nextEarned&&prevP===nextPossible){unchangedCount++;continue;}
   gradeChanges.push({
    taskId:t.id,sourceKey:g.sourceKey,title:t.title,courseId:t.courseId||courseId,
    prevEarned:prevE,prevPossible:prevP,nextEarned,nextPossible,
    isPdfOrigin:t.gradeImportSource==='canvas-grade-pdf',
    priorSnapshot:prevE===null?'Ungraded':`${prevE} / ${prevP??nextPossible}`,
    nextSnapshot:`${nextEarned} / ${nextPossible}`
   });
  }else{
   unmatchedGrades.push({sourceKey:g.sourceKey,title:g.title,courseId,courseKey:g.courseKey||'',courseLabel:g.courseLabel||'',date:g.date||'',pointsEarned:nextEarned,pointsPossible:nextPossible,link:g.link||''});
  }
 }
 return {
  gradeChanges,unchangedCount,unmatchedGrades,unmappedCourses:[...unmappedCourses.values()],
  courseScores:coursesIn.map(c=>({courseKey:c.courseKey,courseId:resolveCourse(c.courseKey,c.courseCode||c.name),name:c.name,currentScore:num(c.currentScore),currentGrade:c.currentGrade||''}))
 };
}
function applyCanvasGradeUpdates(appState,acceptedChanges){
 const byId=new Map(arr(appState?.tasks).map(t=>[t.id,t])),patches=[],now=new Date().toISOString();
 for(const item of arr(acceptedChanges)){
  const t=byId.get(item.taskId);
  if(!t||t.status==='Archived')continue;
  const nextE=num(item.nextEarned),nextP=num(item.nextPossible);
  if(nextE===null||nextP===null||nextP<=0)continue;
  patches.push({
   taskId:t.id,
   pointsEarned:nextE,
   pointsPossible:nextP,
   canvasGradeSourceKey:item.sourceKey||t.canvasGradeSourceKey||'',
   canvasGradeSyncedAt:now,
   priorSnapshot:{pointsEarned:t.pointsEarned??'',pointsPossible:t.pointsPossible??'',recordedAt:now}
  });
 }
 return {patches,appliedCount:patches.length};
}
function compareGradeWithScenario(appState,course,scenarioOverrides={}){
 if(!course)return {error:'Select a course first.'};
 const recorded=gradeScenario(appState,course,{});
 if(recorded.error)return {error:recorded.error};
 const hasOverrides=Object.keys(scenarioOverrides||{}).length>0;
 const scenario=hasOverrides?gradeScenario(appState,course,scenarioOverrides):recorded;
 if(scenario.error)return {error:scenario.error,recorded:recorded.current};
 const recVal=recorded.current,scenVal=scenario.final??scenario.current;
 const delta=recVal!==null&&recVal!==undefined&&scenVal!==null&&scenVal!==undefined?Number((scenVal-recVal).toFixed(2)):null;
 return {recorded:recVal,scenario:scenVal,delta,unknown:recorded.unknown,hasScenario:hasOverrides};
}
function courseGradeSummary(appState){
 const list=arr(appState?.courses).filter(c=>!c.archived&&c.status!=='Completed');
 return list.map(c=>{
  const calc=G?G.calculate(appState,c):{current:null,unweighted:null,usedWeight:0,weightTotal:0,matchedCount:0,scoredCount:0,unmatched:[]};
  const grade=calc.current??calc.unweighted;
  const total=arr(c.gradeCategories).reduce((n,x)=>n+(num(x.weight)||0),0);
  const weightsValid=!arr(c.gradeCategories).length||Math.abs(total-100)<=0.001;
  const ungradedCount=taskList(appState,c.id).filter(t=>t.status!=='Archived'&&!t.academicParentId&&positive(t.pointsPossible)&&num(t.pointsEarned)===null).length;
  const target=num(c.targetGrade);
  return {id:c.id,name:c.name,code:c.code||'',grade,weightTotal:Number(total.toFixed(2)),weightsValid,manualWeights:Boolean(c.gradeWeightsManual),matchedCount:calc.matchedCount,ungradedCount,targetGrade:target,onTrack:grade!==null&&target!==null?grade>=target:null};
 });
}
function studyWeekBreakdown(appState,weekStart,courseId){
 const labels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],end=M.addDays(weekStart,6);
 const allTasks=taskList(appState,courseId).filter(t=>open(t)&&M.dateOK(t.workDate)&&t.workDate>=weekStart&&t.workDate<=end);
 const days=labels.map((label,i)=>{
  const date=M.addDays(weekStart,i);
  const tasks=allTasks.filter(t=>t.workDate===date);
  const plannedMinutes=tasks.reduce((n,t)=>n+(positive(t.workDuration)||positive(t.minutes)),0);
  return {date,label,plannedMinutes,plannedHours:Number((plannedMinutes/60).toFixed(2)),tasks};
 });
 const goals=appState?.settings?.academicV802?.goals||{};
 const active=arr(appState?.courses).filter(c=>!c.archived&&c.status!=='Completed'&&(!courseId||c.id===courseId));
 const goalProgress=active.filter(c=>num(goals[c.id])!==null&&Number(goals[c.id])>0).map(c=>{
  const goalHours=Number(goals[c.id]),actualHours=Number((focus(appState,weekStart,end,c.id)/60).toFixed(2));
  const remainingHours=Number(Math.max(0,goalHours-actualHours).toFixed(2)),pct=Math.min(100,Math.round(actualHours/goalHours*100));
  return {courseId:c.id,name:c.name,goalHours,actualHours,remainingHours,pct};
 });
 return {weekStart,end,days,goalProgress};
}
return {arr,num,positive,open,school,taskList,exam,week,workload,focus,gradeScenario,required,gpa,syllabusCandidates,validatePolicyWeights,syllabusWeightPlan,applySyllabusWeights,sourceSnapshot,diff,cleanTitle,previewCanvasSync,buildAuditEntry,termForCourse,courseOccursOnDate,semesterTransitionPlan,applySemesterTransition,optionalWidgets,reconcileCanvasGrades,applyCanvasGradeUpdates,compareGradeWithScenario,courseGradeSummary,studyWeekBreakdown};
});