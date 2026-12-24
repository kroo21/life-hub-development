/* School enhancements: user-imported degree progress and a more useful course overview.
   No transcript or personal identifiers are included in this public source file. */
(() => {
  'use strict';
  const completedGrades = new Set(['A','B','C','D','TR','AP','CR']);
  const gradeOptions = ['','IP','A','B','C','D','F','W','TR','AP','CR','NC'];
  let degreeFilter = 'all', degreeSearch = '';
  const dayIndex = {sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6};
  const e = value => esc(String(value == null ? '' : value));
  const round = number => Math.round(number * 10) / 10;
  const sum = (items, fn) => items.reduce((n,x) => n + fn(x),0);
  const safeColor = value => /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#9077bd';

  function courseMeeting(course) {
    const schedule = course.schedule || {};
    const days = Array.isArray(schedule.days) ? schedule.days.filter(day => dayIndex[String(day).toLowerCase()] !== undefined) : [];
    const when = course.timeText || (schedule.start ? fmtTime(schedule.start) + (schedule.end ? ' – ' + fmtTime(schedule.end) : '') : 'Time not set');
    if (!days.length) return {next:'Day not set · ' + when, weekly:'Day not set · ' + when};
    const now = new Date(), today = now.getDay();
    const startTime = String(schedule.start || '').match(/^(\d{1,2}):(\d{2})$/);
    let nearest = null, distance = 8;
    for (const day of days) {
      let away = (dayIndex[day.toLowerCase()] - today + 7) % 7;
      if (away === 0 && startTime && (now.getHours() * 60 + now.getMinutes()) > (+startTime[1] * 60 + +startTime[2])) away = 7;
      if (away < distance) {distance = away;nearest = day;}
    }
    return {next:(nearest || days[0]) + ' · ' + when, weekly:days.join(' / ') + ' · ' + when};
  }
  function degreeStatus(course) {
    if (completedGrades.has(course.grade)) return 'completed';
    if (course.grade === 'IP') return 'progress';
    return 'remaining';
  }
  function degreeStats(data) {
    const categories = data.categories || [];
    const catalog = data.courses.filter(c => categories.includes(c.category));
    const required = sum(catalog,c => Number(c.credits)||0);
    const completed = sum(catalog,c => degreeStatus(c)==='completed' ? Number(c.credits)||0 : 0);
    const progress = sum(catalog,c => degreeStatus(c)==='progress' ? Number(c.credits)||0 : 0);
    return {required,completed,progress,remaining:Math.max(0,required-completed),future:Math.max(0,required-completed-progress),catalog};
  }
  function degreeGpa(courses) {
    const scale=new Map([['A',4],['B',3],['C',2],['D',1],['F',0]]);
    let credits=0, points=0, count=0;
    for(const course of courses){
      const weight=Number(course.credits);
      if(!scale.has(course.grade)||!Number.isFinite(weight)||weight<=0)continue;
      credits+=weight;points+=weight*scale.get(course.grade);count++;
    }
    return {value:credits?points/credits:null,credits,count};
  }
  const degreeGpaValue=gpa=>gpa.value===null?'—':gpa.value.toFixed(2);
  const degreeGradeLabel={IP:'In progress',W:'Withdrawn',TR:'Transfer credit',AP:'AP credit',CR:'Credit',NC:'No credit'};
  function renderDegreeGrades(host){
    const data=state.degreeTracker;
    const rows=data?.courses||[],gpa=degreeGpa(rows);
    const reported=data?.meta?.reportedInstitutionalGpa;
    host.innerHTML='<header><h2>Degree GPA</h2><p>Estimate from the final grades you record below. Does not change Canvas or your course gradebooks.</p></header>'+
      '<div class="lhDegreeGpaSummary" role="status"><div><span>Estimated cumulative GPA</span><strong>'+degreeGpaValue(gpa)+(gpa.value===null?'':' <small>/ 4.0</small>')+'</strong>'+
      '<span>'+(gpa.count?e(gpa.count+' graded '+(gpa.count===1?'course':'courses')+' · '+round(gpa.credits)+' GPA credits'):'No courses with a final grade and credits yet')+'</span></div>'+
      (reported!=null&&reported!==''?'<div><span>Reported institutional GPA</span><strong>'+e(reported)+'</strong><span>From your imported degree audit</span></div>':'')+'</div>'+
      '<p>Weighted by credits: A = 4, B = 3, C = 2, D = 1, F = 0. Non-letter grades and zero-credit entries are excluded. Institutional rules may differ.</p>'+
      (rows.length?'<form class="lhDegreeInlineForm"><label>Course<select name="course">'+rows.map(c=>'<option value="'+e(c.id)+'">'+e([c.code,c.title,c.term||c.curriculumTerm].filter(Boolean).join(' · '))+'</option>').join('')+'</select></label>'+
      '<label>Grade / status<select name="grade">'+gradeOptions.map(g=>'<option value="'+e(g)+'">'+e(degreeGradeLabel[g]||g||'Not taken / clear grade')+'</option>').join('')+'</select></label>'+
      '<button type="submit" class="btn">Save grade</button><p class="lhDegreeGradeFeedback" role="status"></p></form>':
      '<p>'+ (data?'Use Add or edit courses to add a course before entering a grade.':'Create or import a degree plan to start recording grades.')+'</p>');
    const form=host.querySelector('form');
    if(!form)return;
    const {course,grade}=form.elements;
    const feedback=form.querySelector('.lhDegreeGradeFeedback');
    const current=()=>state.degreeTracker?.courses.find(c=>c.id===course.value);
    const load=()=>{grade.value=current()?.grade||'';feedback.textContent='';};
    course.onchange=load;load();
    form.onsubmit=event=>{
      event.preventDefault();
      const entry=current();
      if(!entry||!gradeOptions.includes(grade.value))return;
      const selectedId=entry.id;
      entry.grade=grade.value;
      save();renderSchool();
      const next=host.ownerDocument.querySelector('#schoolHubBody .lhDegreeGpa form');
      if(next){
        next.elements.course.value=selectedId;
        next.elements.course.onchange();
        next.querySelector('.lhDegreeGradeFeedback').textContent='Grade updated in Degree Tracker.';
        next.elements.grade.focus();
      }
    };
  }
  function bindDegreePlanSetup(form){
    form.onsubmit=event=>{
      event.preventDefault();
      if(state.degreeTracker)return;
      const {program,completion,group}=form.elements;
      if(!program.value.trim()||!group.value.trim()){
        form.querySelector('[role="status"]').textContent='Enter a program name and requirement group.';
        (!program.value.trim()?program:group).focus();
        return;
      }
      state.degreeTracker={format:'life-hub-degree-tracker-v1',meta:{program:program.value.trim(),expectedCompletion:completion.value.trim()},categories:[group.value.trim()],courses:[],advisingNotes:[]};
      save();renderSchool();
      document.querySelector('[data-degree-manage]')?.focus();
    };
  }
  function renderRequirementChecklist(host,data){
    const rows=data.courses||[];
    host.innerHTML='';
    for(const [key,label,empty] of [['completed','Completed','No completed requirements recorded.'],['progress','In progress','No in-progress courses.'],['remaining','Still needed','No remaining entries in your saved plan.']]){
      const matching=rows.filter(c=>degreeStatus(c)===key),details=document.createElement('details');
      details.className='lh829-degree-checklist';
      details.open=key==='remaining'&&matching.length>0&&matching.length<=8;
      details.innerHTML='<summary>'+label+' · '+matching.length+'</summary>'+
        (matching.length?'<ul>'+matching.map(c=>'<li><strong>'+e([c.code,c.title].filter(Boolean).join(' · '))+'</strong><span>'+e([round(Number(c.credits)||0)+' credits',data.categories.includes(c.category)?c.category:'Unmapped requirement',c.term||c.curriculumTerm,c.grade].filter(Boolean).join(' · '))+'</span></li>').join('')+'</ul>':'<p>'+empty+'</p>');
      host.append(details);
    }
  }
  window.LifeHubDegreeView={renderGrades:renderDegreeGrades,bindSetup:bindDegreePlanSetup,openRequirements:openDegreeRequirements,renderChecklist:renderRequirementChecklist};
  function downloadDegreeTracker() {
    const data = state.degreeTracker;
    if (!data) return;
    const blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href=url;a.download='life-hub-degree-tracker-backup.json';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  function validDegreeData(data) {
    if (!data || data.format !== 'life-hub-degree-tracker-v1' || !Array.isArray(data.courses) || !Array.isArray(data.categories) ||
        (!data.courses.length && !data.categories.length) || data.courses.length > 400) throw Error('This is not a compatible Life Hub Degree Tracker file.');
    const validGrades = new Set(gradeOptions);
    const seen = new Set();
    for (const c of data.courses) {
      if (!c || !c.id || seen.has(c.id) || typeof c.title !== 'string' ||
          !Number.isFinite(Number(c.credits)) || Number(c.credits)<0 || Number(c.credits)>25 ||
          !validGrades.has(String(c.grade || '')) || typeof c.category !== 'string') throw Error('The file contains an invalid or duplicate course.');
      seen.add(c.id);
    }
    return {
      format:data.format,
      sourceWorkbook:String(data.sourceWorkbook || '').slice(0,100),
      meta:data.meta && typeof data.meta==='object'?data.meta:{},
      categories:data.categories.map(c=>String(c).slice(0,90)),
      courses:data.courses.map(c=>({
        id:String(c.id),code:String(c.code||'').slice(0,40),title:String(c.title).slice(0,250),
        credits:Number(c.credits),grade:String(c.grade||''),term:String(c.term||'').slice(0,100),
        category:String(c.category),year:Number(c.year)||0,curriculumTerm:String(c.curriculumTerm||'').slice(0,50),
        transferCredit:Boolean(c.transferCredit),substitutionNote:String(c.substitutionNote||'').slice(0,200)
      })),
      advisingNotes:Array.isArray(data.advisingNotes)?data.advisingNotes.map(x=>String(x).slice(0,700)).slice(0,30):[],
      importedAt:new Date().toISOString()
    };
  }
  async function importDegreeFile(file) {
    try {
      if (!file || file.size > 2*1024*1024) throw Error('Choose the prepared degree tracker JSON file, under 2 MB.');
      const data = validDegreeData(JSON.parse(await file.text()));
      const current=state.degreeTracker;
      if (current && !confirm('Replace your saved degree tracker with this file? Your existing course and grade records are not affected. Export a degree backup first if you have edited grades here.')) return;
      const stats=degreeStats(data);
      if (!confirm('Import ' + data.courses.length + ' checklist entries (' + stats.required + ' required credits) into School → Degree Tracker? This will not alter class assignments or grades.'))return;
      state.degreeTracker=data;save();renderSchool();
      toast('Degree tracker imported; verify Cloud Status: Synced.');
    } catch(err) {alert('Degree tracker was not imported: '+(err.message||err));}
  }
  function degreeAudit(data){
    const cats=new Set(data?.categories||[]),codeMap=new Map(),unmapped=[];
    for(const c of data?.courses||[]){
      if(!cats.has(c.category))unmapped.push(c);
      const code=String(c.code||'').trim().toUpperCase().replace(/\s+/g,' ');
      if(code){if(!codeMap.has(code))codeMap.set(code,[]);codeMap.get(code).push(c);}
    }
    const duplicateCodes=[...codeMap.entries()].filter(([,rows])=>rows.length>1).map(([code,rows])=>({code,rows}));
    return {unmapped,duplicateCodes};
  }
  function openDegreeRequirements(){
    const data=state.degreeTracker;if(!data)return;
    const stats=degreeStats(data),audit=degreeAudit(data);
    document.getElementById('lhDegreeReqBackdrop')?.remove();
    const back=document.createElement('div');back.id='lhDegreeReqBackdrop';back.className='wfEditorBackdrop';
    const catOpts=data.categories.map(c=>'<option value="'+e(c)+'">'+e(c)+'</option>').join('');
    const rowHtml=c=>{
      const allCats=data.categories.includes(c.category)?catOpts:'<option value="'+e(c.category)+'" selected>Unmapped: '+e(c.category||'None')+'</option>'+catOpts;
      return '<div class="v715-card" data-deg-row="'+e(c.id)+'" style="display:grid;gap:8px">'+
        '<strong>'+e((c.code||'Slot')+' · '+c.title)+(c.transferCredit?' (Transfer)':'')+'</strong>'+
        '<div class="lh829-degree-fields">'+
        '<label>Course code<input maxlength="40" data-deg-code value="'+e(c.code||'')+'"></label>'+
        '<label>Title<input maxlength="250" data-deg-title value="'+e(c.title)+'"></label>'+
        '<label>Category<select data-deg-cat="'+e(c.id)+'">'+allCats+'</select></label>'+
        '<label>Credits<input type="number" min="0" max="25" step="0.5" data-deg-cr="'+e(c.id)+'" value="'+e(c.credits)+'"></label>'+
        '<label>Term<input type="text" maxlength="50" data-deg-term="'+e(c.id)+'" value="'+e(c.term||c.curriculumTerm||'')+'"></label>'+
        '</div>'+
        '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">'+
        '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-deg-tr="'+e(c.id)+'" '+(c.transferCredit?'checked':'')+'> Transfer / substitution</label>'+
        '<label>Substitution / advisor note<input type="text" maxlength="200" data-deg-sub="'+e(c.id)+'" value="'+e(c.substitutionNote||'')+'"></label>'+
        '</div></div>';
    };
    const warnParts=[];
    if(audit.duplicateCodes.length)warnParts.push('Duplicate course code(s): '+audit.duplicateCodes.map(d=>d.code+' (x'+d.rows.length+')').join(', ')+'. Ensure no course is counted twice.');
    if(audit.unmapped.length)warnParts.push(audit.unmapped.length+' course(s) are in unmapped categories and excluded until assigned below.');
    const priorityRows=[...audit.unmapped,...data.courses.filter(c=>!audit.unmapped.includes(c))];
    back.innerHTML='<section class="wfEditorPanel v715-week-plan" role="dialog" aria-modal="true" aria-label="Review degree progress"><header class="wfEditorHeader"><div><small>SCHOOL · ACADEMIC PLANNING</small><div class="v715-title"><h2>Review degree requirements</h2><p>'+e(Math.round(stats.completed*10)/10)+' earned · '+e(Math.round(stats.future*10)/10)+' remaining credits</p></div></div><button type="button" data-deg-close aria-label="Close">×</button></header>'+
      '<div class="wfEditorForm" style="display:grid;gap:14px">'+
      (warnParts.length?'<div class="lhDegreeCaution" style="margin:0">'+e(warnParts.join(' '))+'</div>':'')+
      '<section class="v715-card"><h3>Add a requirement or course</h3><p>Leave the course code blank to add a requirement slot. New entries are not marked earned.</p><div class="lh829-degree-fields">'+
      '<label>Course code<input id="degAddCode" placeholder="e.g. CIEG 490" maxlength="40"></label>'+
      '<label>Title<input id="degAddTitle" placeholder="Course title" maxlength="250"></label>'+
      '<label>Requirement group<select id="degAddCat"><option value="">Choose a group</option>'+catOpts+'</select></label>'+
      '<label>Or create a new group<input id="degAddNewCat" maxlength="90"></label>'+
      '<label>Credits<input id="degAddCr" type="number" min="0" max="25" step="any" placeholder="Enter credits"></label>'+
      '<label>Term<input id="degAddTerm" placeholder="e.g. Spring 2027" maxlength="50"></label>'+
      '<label>Year<select id="degAddYear"><option value="1">Year 1</option><option value="2">Year 2</option><option value="3">Year 3</option><option value="4" selected>Year 4</option><option value="0">Additional / Transfer</option></select></label>'+
      '</div><div class="lh829-degree-fields"><label><input type="checkbox" id="degAddTr"> Transfer / substitution</label><label>Substitution or advisor note<input id="degAddSub" maxlength="200"></label></div><button type="button" class="btn" id="degAddBtn">Add entry</button></section>'+
      '<section class="v715-card"><h3>Requirement mapping &amp; substitutions</h3><div style="display:grid;gap:10px;max-height:320px;overflow:auto">'+priorityRows.map(rowHtml).join('')+'</div></section>'+
      '<div class="lhDegreeNotice" style="margin:0"><strong>User-verified requirements:</strong> No course counted twice. Verify substitutions, transfer credits and institutional rules. Does not alter course gradebooks.</div>'+
      '<footer class="wfEditorFooter"><button type="button" data-deg-close>Cancel</button><button type="button" class="wfEditorPrimary" id="degSaveReq">Update requirements</button></footer></div></section>';
    const opener=document.activeElement;
    document.body.appendChild(back);
    const close=()=>{back.remove();opener?.focus();};
    back.addEventListener('keydown',ev=>{
      if(ev.key==='Escape'){ev.preventDefault();close();}
      if(ev.key!=='Tab')return;
      const items=[...back.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled)')];
      const first=items[0],last=items.at(-1);
      if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();last?.focus();}
      else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first?.focus();}
    });
    back.querySelector('#degAddCode').focus();
    back.querySelectorAll('[data-deg-close]').forEach(b=>b.onclick=close);
    back.addEventListener('mousedown',ev=>{if(ev.target===back)close();});
    const codeKey=v=>String(v||'').trim().toUpperCase().replace(/\s+/g,' ');
    const value=selector=>back.querySelector(selector).value.trim();
    const validCredits=v=>v!==''&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=25;
    const refresh=()=>{close();renderSchool();document.querySelector('[data-degree-manage],#lhDegreeManage')?.focus();};
    back.querySelector('#degAddBtn').onclick=()=>{
      const code=value('#degAddCode'),title=value('#degAddTitle'),rawCredits=value('#degAddCr'),newGroup=value('#degAddNewCat'),term=value('#degAddTerm'),year=Number(value('#degAddYear')),transferCredit=back.querySelector('#degAddTr').checked,substitutionNote=value('#degAddSub');
      const category=(newGroup&&(data.categories.find(x=>x.toLowerCase()===newGroup.toLowerCase())||newGroup))||value('#degAddCat');
      if(!title||!validCredits(rawCredits)||!category)return alert('Enter a title, requirement group, and credits (0–25).');
      const normCode=codeKey(code);
      if(normCode&&data.courses.some(x=>codeKey(x.code)===normCode))return alert('Course '+normCode+' already exists in this degree checklist so it cannot be counted twice.');
      if(data.courses.length>=400)return alert('Maximum 400 checklist rows reached.');
      if(!data.categories.includes(category))data.categories.push(category);
      data.courses.push({id:uid(),code,title,credits:Number(rawCredits),grade:'',term,category,year,curriculumTerm:term,transferCredit,substitutionNote});
      save();refresh();toast('Entry added to degree plan');
    };
    back.querySelector('#degSaveReq').onclick=()=>{
      const edits=[...back.querySelectorAll('[data-deg-row]')].map(row=>{
        const get=field=>row.querySelector('[data-deg-'+field+']').value.trim(),c=priorityRows.find(x=>String(x.id)===row.dataset.degRow),raw=get('cr');
        return {c,raw,patch:{code:get('code'),title:get('title'),category:row.querySelector('[data-deg-cat]').value,credits:Number(raw),term:get('term'),transferCredit:row.querySelector('[data-deg-tr]').checked,substitutionNote:get('sub')}};
      });
      if(edits.some(({c,raw,patch})=>!c||!validCredits(raw)||(!patch.title&&c.title)))return alert('Keep an entry title and use credits between 0 and 25.');
      const codes=edits.map(({patch})=>codeKey(patch.code));
      if(edits.some(({c},i)=>codes[i]&&codes[i]!==codeKey(c.code)&&codes.some((k,j)=>i!==j&&k===codes[i])))return alert('Use a unique course code or leave it blank.');
      for(const {c,patch} of edits)Object.assign(c,patch);
      save();refresh();toast('Degree requirements updated');
    };
  }
  function renderDegreeTracker(){
    const root=document.querySelector('#schoolHubBody');if(!root)return;
    const data=state.degreeTracker;
    if (!data) {
      root.innerHTML='<section class="lhDegreeWelcome"><div class="lhDegreeWelcomeIcon">🎓</div><div class="eyebrow">Academic planning</div>'+
        '<h2>Degree Tracker</h2><p>Track requirements by category, keep your completed courses in view, and see exactly what remains between you and graduation.</p>'+
        '<div class="lhDegreeNotice">Import a Life Hub Degree Tracker JSON file to restore a saved plan. To start without a file, return to the main Degree Tracker and create a plan.</div>'+
        '<button class="btn primary" id="lhDegreeImportStart">Import my degree tracker</button><input id="lhDegreeFile" type="file" accept=".json,application/json" hidden></section>';
      document.querySelector('#lhDegreeImportStart').onclick=()=>document.querySelector('#lhDegreeFile').click();
      document.querySelector('#lhDegreeFile').onchange=event=>importDegreeFile(event.target.files[0]);
      return;
    }
    const stats=degreeStats(data), pct=stats.required?100*stats.completed/stats.required:0;
    const categoryCards=data.categories.map(category=>{
      const rows=stats.catalog.filter(c=>c.category===category),req=sum(rows,c=>c.credits);
      const done=sum(rows,c=>degreeStatus(c)==='completed'?c.credits:0);
      const ongoing=sum(rows,c=>degreeStatus(c)==='progress'?c.credits:0);
      const width=req?100*done/req:0, pending=req?100*ongoing/req:0;
      return '<div class="lhDegreeCategory"><div class="lhDegreeCategoryHead"><strong>'+e(category)+'</strong><span>'+round(done)+' / '+round(req)+' cr</span></div>'+
        '<div class="lhDegreeTrack"><span class="lhDegreeDone" style="width:'+Math.min(100,width)+'%"></span><span class="lhDegreePending" style="left:'+Math.min(100,width)+'%;width:'+Math.min(100-width,pending)+'%"></span></div>'+
        '<div class="small muted">'+round(ongoing)+' in progress · '+round(Math.max(0,req-done-ongoing))+' not started</div></div>';
    }).join('');
    const search=degreeSearch.toLowerCase().trim();
    const visible=data.courses.filter(c=>(degreeFilter==='all'||degreeStatus(c)===degreeFilter) &&
      (!search||[c.code,c.title,c.term,c.category].join(' ').toLowerCase().includes(search)));
    const groups=['Year 1','Year 2','Year 3','Year 4','Additional / Transfer'];
    const tables=groups.map((group,i)=>{
      const rows=visible.filter(c=>i===4?c.year===0:c.year===i+1);
      if(!rows.length)return'';
      return '<section class="lhDegreeTableGroup"><h3>'+e(group)+'</h3><div class="lhDegreeTableScroll"><table class="lhDegreeTable"><thead><tr><th>Course</th><th>Credits</th><th>Term</th><th>Grade / Status</th></tr></thead><tbody>'+
        rows.map(c=>{
          const status=degreeStatus(c), statusLabel=status==='completed'?'Completed':status==='progress'?'In progress':'Remaining';
          return '<tr><td><strong>'+e(c.code||'Elective slot')+'</strong><span class="lhDegreeCourseTitle">'+e(c.title)+'</span><span class="small muted">'+e(c.category)+'</span></td>'+
            '<td>'+round(c.credits)+'</td><td>'+e(c.term||c.curriculumTerm||'—')+'</td><td>'+
            '<select class="lhDegreeGrade" data-degree-course="'+e(c.id)+'" aria-label="Grade for '+e(c.title)+'">'+
            gradeOptions.map(g=>'<option value="'+e(g)+'"'+(c.grade===g?' selected':'')+'>'+(g||'Not taken')+'</option>').join('')+
            '</select><span class="lhDegreeStatus '+status+'">'+statusLabel+'</span></td></tr>';
        }).join('')+'</tbody></table></div></section>';
    }).join('');
    const notes=data.advisingNotes||[];
    const m=data.meta||{};
    root.innerHTML='<section class="lhDegreeHero"><div><span class="lhDegreeEyebrow">YOUR DEGREE AT A GLANCE</span><h2>'+e(m.program||'Degree Progress')+'</h2>'+
      '<p>'+e(m.institution||'')+' · '+e(m.catalogYear||'Catalog year not set')+' · Target '+e(m.expectedCompletion||'Date not set')+'</p>'+
      '<div class="lhDegreeHeroActions"><button class="btn" id="lhDegreeManage" type="button">Review requirements</button><button class="btn" id="lhDegreeExport">Export tracker</button><button class="btn" id="lhDegreeImportAgain">Update from file</button><input id="lhDegreeFile" type="file" accept=".json,application/json" hidden></div></div>'+
      '<div class="lhDegreePercent"><b>'+round(pct)+'%</b><span>Checklist completed</span></div></section>'+
      '<div class="lhDegreeMetrics"><div><strong>'+round(stats.required)+'</strong><span>Required credits</span></div><div><strong>'+round(stats.completed)+'</strong><span>Completed</span></div>'+
      '<div><strong>'+round(stats.progress)+'</strong><span>In progress</span></div><div><strong>'+round(stats.future)+'</strong><span>Not yet started</span></div></div>'+
      '<p class="lhDegreeCaution">Academic planning only—not an official graduation audit. In-progress courses do not count as earned. The workbook separately reports '+e(m.unallocatedTransferCredits||0)+' undistributed transfer credits and '+e(m.institutionalEarnedCredits||0)+' institutional earned credits; they are not automatically applied to the checklist.</p>'+
      '<section class="lhDegreeGpa lhDegreePanel"></section>'+
      '<section class="lhDegreePanel"><h3>Progress by requirement</h3><div class="lhDegreeCategories">'+categoryCards+'</div></section>'+
      '<section class="lhDegreePanel"><div class="lhDegreeListHead"><div><h3>Course checklist</h3><p>Change a course grade here as your transcript updates. This does not alter individual course gradebooks.</p></div>'+
      '<div class="lhDegreeFilters"><input id="lhDegreeSearch" class="search" placeholder="Search courses…" value="'+e(degreeSearch)+'">'+
      '<select id="lhDegreeFilter"><option value="all">All courses</option><option value="completed">Completed</option><option value="progress">In progress</option><option value="remaining">Remaining</option></select></div></div>'+
      (tables||'<div class="empty">No checklist rows match these filters.</div>')+'</section>'+
      '<section class="lhDegreePanel lhDegreeReview"><h3>Advisor review flags</h3><p>These items come from your degree workbook and remain open until confirmed with your academic advisor.</p>'+
      '<ol>'+notes.map(n=>'<li>'+e(n.replace(/^\d+\.\s*/,''))+'</li>').join('')+'</ol>'+
      '<div class="small muted">Workbook audit: '+e(m.auditDate||'Date not recorded')+' · Expected completion: '+e(m.expectedCompletion||'Not set')+
      ' · Reported institutional GPA: '+e(m.reportedInstitutionalGpa||'Not recorded')+'</div></section>';
    renderDegreeGrades(root.querySelector('.lhDegreeGpa'));
    if(document.querySelector('#lhDegreeManage'))document.querySelector('#lhDegreeManage').onclick=openDegreeRequirements;document.querySelector('#lhDegreeExport').onclick=downloadDegreeTracker;
    document.querySelector('#lhDegreeImportAgain').onclick=()=>document.querySelector('#lhDegreeFile').click();
    document.querySelector('#lhDegreeFile').onchange=event=>importDegreeFile(event.target.files[0]);
    const input=document.querySelector('#lhDegreeSearch');input.oninput=()=>{degreeSearch=input.value;const pos=input.selectionStart;renderDegreeTracker();document.querySelector('#lhDegreeSearch')?.focus();const fresh=document.querySelector('#lhDegreeSearch');if(fresh)fresh.setSelectionRange(pos,pos);};
    const sel=document.querySelector('#lhDegreeFilter');sel.value=degreeFilter;sel.onchange=()=>{degreeFilter=sel.value;renderDegreeTracker()};
    document.querySelectorAll('[data-degree-course]').forEach(select=>select.onchange=()=>{
      const course=data.courses.find(c=>c.id===select.dataset.degreeCourse);
      if(!course)return;
      course.grade=select.value;save();renderDegreeTracker();
      toast('Degree status updated; wait for Cloud Status: Synced.');
    });
  }
  // Figma School course workspace: keep the app's existing tabs, editors,
  // grade engine, attachment reader and saved settings. This function renders
  // the Overview only; it does not replace Assignments, Notes, Grades or Syllabus.

  // Weekly Focus uses the original assignment checklist objects, not copies.
  const focusWeeks = new Map();
  function focusISO(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function focusMonday(offset=0){const d=new Date(todayISO()+'T12:00:00');d.setDate(d.getDate()-(d.getDay()+6)%7+offset*7);return d}
  function focusColor(c){const p=state.settings?.schoolFigma?.courseCards?.[c.id]||{};return safeColor(p.bodyColor||p.primary||c.coverA)}
  const v560ClosedStatuses=new Set(['done','complete','completed','finished','archived','submitted','closed','cancelled','canceled','rejected','declined','withdrawn','turned in','graded']);
  function v560TaskOpen(t){const M=window.LifeHubTodayModel;if(M?.closed)return !M.closed(t);return !v560ClosedStatuses.has(String(t?.status||'').trim().toLowerCase())}
  function v560TaskDone(t){const v=String(t?.status||'').trim().toLowerCase();if(v==='archived')return false;const M=window.LifeHubTodayModel;if(M?.closed)return M.closed(t);return v560ClosedStatuses.has(v)}
  function focusDue(t){if(v560TaskDone(t))return 'Completed';if(!t.date)return 'No date';const n=Math.round((Date.parse(t.date.slice(0,10)+'T00:00:00Z')-Date.parse(todayISO()+'T00:00:00Z'))/86400000);return !Number.isFinite(n)?'No date':n<0?'Overdue':n===0?'Today':n===1?'Tomorrow':'In '+n+' days'}
  function focusTaskRow(t,c){const items=Array.isArray(t.checklist)?t.checklist.filter(x=>x&&typeof x==='object'):[],done=items.filter(x=>x.done).length,accent=focusColor(c),status=focusDue(t);return '<button type="button" class="lhFigmaTask wfTask" style="--wf-accent:'+accent+'" data-edit="task" data-id="'+e(t.id)+'"><span class="wfDate">'+e(t.date?fmtDate(t.date):'No date')+'</span><span class="lhFigmaTaskTitle"><strong>'+e(t.title||'Assignment')+'</strong><span class="wfMeta"><span class="wfTag">'+e(c.name)+'</span>'+(items.length?'<small>'+done+'/'+items.length+' tasks</small><progress max="'+items.length+'" value="'+done+'" aria-label="Subtask progress"></progress>':'<small>0 tasks</small>')+'</span></span><span class="wfStatus" data-status="'+e(status)+'">'+e(status)+'</span></button>'}
  function renderWeeklyFocus(c,root){
    const host=root.querySelector('.lhFigmaWeek');if(!host)return;
    const offset=focusWeeks.get(c.id)||0,start=focusMonday(offset),end=new Date(start);end.setDate(end.getDate()+6);
    const key=focusISO(start),last=focusISO(end),stored=c.weeklyFocus?.[key]||{},personal=Array.isArray(stored.priorities)?stored.priorities:[];
    const tasks=(state.tasks||[]).filter(t=>t.courseId===c.id&&t.status!=='Archived'&&[t.date,t.workDate].some(d=>d&&d>=key&&d<=last));
    const rows=[];tasks.forEach(t=>{const list=Array.isArray(t.checklist)?t.checklist:[];list.forEach((sub,i)=>{if(sub&&typeof sub==='object')rows.push({title:sub.text||sub.title||'Subtask',context:t.title+' · '+focusDue(t),done:!!sub.done,ref:sub})});if(!list.length)rows.push({title:t.title,context:'Assignment · '+focusDue(t),done:v560TaskDone(t),task:t})});
    personal.forEach(x=>rows.push({title:x.title,context:'Personal study priority',done:!!x.done,ref:x,personal:true}));
    const completed=rows.filter(x=>x.done).length,pct=rows.length?Math.round(completed/rows.length*100):0;
    const syllabus=String(c.syllabusText||''),weekNumber=stored.weekNumber||'',sourceLines=syllabus.split(/\r?\n/),weekLine=weekNumber?sourceLines.find(l=>new RegExp('^\\s*week\\s*'+Number(weekNumber)+'\\b','i').test(l)):null;
    const topic=stored.topic||weekLine||'No weekly topic added',objectives=String(stored.objectives||'').split(/\r?\n/).filter(Boolean);
    host.style.setProperty('--wf-accent',focusColor(c));
    host.innerHTML='<div class="lhFigmaPanelHeading"><div><h3>Weekly Focus</h3><p>'+e(fmtDate(key)+' – '+fmtDate(last))+'</p></div><div class="wfNav"><button type="button" data-wf-week="-1" aria-label="Previous week">‹</button><button type="button" data-wf-current> '+(offset===0?'This week':'Return to this week')+' </button><button type="button" data-wf-week="1" aria-label="Next week">›</button></div></div><div class="wfGrid"><section><div class="wfEyebrow">THIS WEEK IN CLASS</div><h4>'+e(topic)+'</h4><p>'+e(stored.summary||'Add your weekly topic from the syllabus.')+'</p><h5>Learning objectives</h5>'+(objectives.length?'<ul>'+objectives.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':'<p>No objectives added yet.</p>')+'<button class="wfLink" data-wf-edit type="button">Edit weekly learning plan</button><button class="wfLink" data-wf-material type="button">Course materials →</button><small>From your syllabus and notes</small></section><section><div class="wfEyebrow">WEEKLY PRIORITIES</div><div class="wfProgressLabel"><span>'+completed+' of '+rows.length+' completed</span><strong>'+pct+'%</strong></div><progress class="wfProgress" max="100" value="'+pct+'" aria-label="Weekly priority completion"></progress><div class="wfPriorities">'+(rows.length?rows.map((r,i)=>'<label class="wfPriority"><input type="checkbox" data-wf-check="'+i+'" '+(r.done?'checked':'')+'><span><strong>'+e(r.title)+'</strong><small>'+e(r.context)+'</small></span></label>').join(''):'<p>No priorities scheduled for this week.</p>')+'</div><button type="button" class="wfLink" data-wf-add>＋ Add weekly priority</button></section></div>';
    function record(){if(!c.weeklyFocus||typeof c.weeklyFocus!=='object')c.weeklyFocus={};return c.weeklyFocus[key]||(c.weeklyFocus[key]={})}
    function refresh(){save();renderSchool()}
    host.querySelectorAll('[data-wf-week]').forEach(b=>b.onclick=()=>{focusWeeks.set(c.id,offset+Number(b.dataset.wfWeek));renderWeeklyFocus(c,root)});
    host.querySelector('[data-wf-current]').onclick=()=>{focusWeeks.set(c.id,0);renderWeeklyFocus(c,root)};
    host.querySelectorAll('[data-wf-check]').forEach(b=>b.onchange=()=>{const r=rows[Number(b.dataset.wfCheck)];if(!r)return;if(r.task)setSchoolTaskDone(r.task,b.checked);else r.ref.done=b.checked;refresh()});
    host.querySelector('[data-wf-material]').onclick=()=>{schoolTab=c.syllabusText||c.syllabusUrl||c.syllabusAttachment?'syllabus':'notes';renderSchool()};
    function openWeeklyEditor(kind){
      const isPlan=kind==='plan';
      const trigger=host.querySelector(isPlan?'[data-wf-edit]':'[data-wf-add]');
      document.getElementById('wfEditorBackdrop')?.remove();
      const overlay=document.createElement('div');overlay.id='wfEditorBackdrop';overlay.className='wfEditorBackdrop';
      overlay.style.setProperty('--wf-editor-accent',focusColor(c));
      const range=fmtDate(key)+' – '+fmtDate(last);
      const fields=isPlan?'<div class="wfEditorFields"><div class="v715-summary"><div class="v715-tile"><label>Syllabus week<input aria-label="Syllabus week number" name="weekNumber" type="number" min="1" step="1" placeholder="Optional" value="'+e(stored.weekNumber||'')+'"></label></div><div class="v715-tile"><small>Week begins</small><strong>'+e(fmtDate(key))+'</strong></div><div class="v715-tile"><small>Week ends</small><strong>'+e(fmtDate(last))+'</strong></div></div><div class="v715-grid"><div class="v715-column"><section class="v715-card"><h3>Weekly topic</h3><label>Topic<input name="topic" placeholder="e.g. Final project presentations" value="'+e(stored.topic||weekLine||'')+'"></label></section><section class="v715-card"><h3>Topic summary</h3><textarea name="summary" aria-label="Topic summary" rows="5" placeholder="What are you covering this week?">'+e(stored.summary||'')+'</textarea></section></div><section class="v715-card"><h3>Learning objectives</h3><textarea name="objectives" aria-label="Learning objectives" rows="12" placeholder="Enter one objective per line">'+e(stored.objectives||'')+'</textarea><small>One objective per line. These appear as a list in Weekly Focus.</small></section></div><small>Optional syllabus week number matches the week in your saved syllabus.</small></div>':'<div class="wfEditorFields"><section class="v715-card"><h3>Priority</h3><label>Weekly study priority<input name="priority" required maxlength="240" placeholder="e.g. Review final report comments"></label></section><section class="v715-card"><h3>Week</h3><div class="v715-tile"><strong>'+e(range)+'</strong><small>Selected week</small></div></section></div>';
      overlay.innerHTML='<section class="wfEditorPanel '+(isPlan?'v715-week-plan':'v715-week-priority')+'" role="dialog" aria-modal="true" aria-labelledby="wfEditorTitle"><header class="wfEditorHeader"><div><small>'+(isPlan?'WEEKLY LEARNING PLAN':'ADD WEEKLY PRIORITY')+'</small><div class="v715-title"><h2 id="wfEditorTitle">'+e(isPlan?(stored.topic||weekLine||'Edit weekly learning plan'):'New weekly priority')+'</h2><p>'+e(c.name||'Course')+' · '+e(range)+'</p></div></div><button type="button" data-wf-close aria-label="Close">×</button></header><form class="wfEditorForm">'+fields+'<footer class="wfEditorFooter"><button type="button" data-wf-close>Cancel</button><button type="submit" class="wfEditorPrimary">'+(isPlan?'Save learning plan':'Add priority')+'</button></footer></form></section>';
      const previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
      function close(){document.removeEventListener('keydown',onKey);overlay.remove();document.body.style.overflow=previousOverflow;if(trigger?.isConnected)trigger.focus();}
      function onKey(ev){if(ev.key==='Escape'){ev.preventDefault();close();return;}if(ev.key!=='Tab')return;const items=Array.from(overlay.querySelectorAll('button,input,textarea')).filter(n=>!n.disabled);if(ev.shiftKey&&document.activeElement===items[0]){ev.preventDefault();items[items.length-1].focus()}else if(!ev.shiftKey&&document.activeElement===items[items.length-1]){ev.preventDefault();items[0].focus()}}
      overlay.querySelectorAll('[data-wf-close]').forEach(b=>b.onclick=close);
      overlay.addEventListener('mousedown',ev=>{if(ev.target===overlay)close()});
      overlay.querySelector('form').onsubmit=ev=>{ev.preventDefault();const data=new FormData(ev.currentTarget);
        if(isPlan){const week=String(data.get('weekNumber')||'');Object.assign(record(),{topic:String(data.get('topic')||'').trim(),summary:String(data.get('summary')||'').trim(),objectives:String(data.get('objectives')||'').split(/\r?\n|;/).map(x=>x.trim()).filter(Boolean).join('\n'),weekNumber:/^\d+$/.test(week)&&Number(week)>0?week:''});}
        else{const title=String(data.get('priority')||'').trim();if(!title)return;const entry=record();if(!Array.isArray(entry.priorities))entry.priorities=[];entry.priorities.push({id:uid(),title:title.slice(0,240),done:false});}
        close();refresh();
      };
      document.body.appendChild(overlay);document.addEventListener('keydown',onKey);overlay.querySelector('input')?.focus();
    }
    host.querySelector('[data-wf-add]').onclick=()=>openWeeklyEditor('priority');
    host.querySelector('[data-wf-edit]').onclick=()=>openWeeklyEditor('plan');
  }

  function renderCourseOverview(course){
    const root=document.querySelector('#schoolDetail');if(!root)return;
    const all=(state.tasks||[]).filter(t=>t.courseId===course.id&&t.status!=='Archived');
    const open=all.filter(v560TaskOpen);
    const completed=all.filter(v560TaskDone);
    const today=todayISO(), notes=(state.notes||[]).filter(n=>n.courseId===course.id);
    const due=open.filter(t=>t.date).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
    const dueToday=open.filter(t=>t.date===today);
    const grade=LifeHubGradeEngine.calculate(state,course),current=grade.current!==null?grade.current:grade.unweighted;
    const meeting=courseMeeting(course),accent=safeColor(course.coverA),cats=Array.isArray(course.gradeCategories)?course.gradeCategories:[];
    const hasSyllabus=!!(course.syllabusUrl||course.syllabusAttachment?.key||course.syllabusText);
    const gradeText=current===null?'—':current.toFixed(1)+'%';
    const categoryHtml=cats.length?cats.map((cat,i)=>{
      const weight=Number(cat.weight)||0;
      const stat=(grade.stats||[]).find(s=>s.name===cat.name);
      const average=stat?.avg===null||stat?.avg===undefined?'No grade yet':stat.avg.toFixed(1)+'% average';
      return '<div class="lhFigmaCategoryRow"><div class="lhFigmaCategoryText"><strong>'+e(cat.name)+'</strong><span>'+weight.toFixed(0)+'% · '+e(average)+'</span></div>'+
        '<div class="lhFigmaWeightTrack"><span style="width:'+Math.max(0,Math.min(100,weight))+'%;--lh-index:'+i+'"></span></div></div>';
    }).join(''):'<div class="lhFigmaMuted">Set up grading categories to see their weights here.</div>';
    const dateBadge=iso=>{
      if(!iso)return 'No date';
      const d=new Date(iso+'T12:00:00');
      return Number.isNaN(d.getTime())?iso:d.toLocaleDateString(undefined,{month:'short',day:'numeric'});
    };
    const tasksHtml=due.length?due.map(t=>focusTaskRow(t,course)).join(''):'<div class="lhFigmaEmpty">No upcoming assignments.</div>';
    const start=new Date(today+'T12:00:00');
    const week=Array.from({length:7},(_,i)=>{
      const d=new Date(start);d.setDate(d.getDate()+i);
      const iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      const scheduled=all.filter(t=>t.date===iso);
      return '<button class="lhFigmaWeekDay'+(i===0?' today':'')+'" type="button" data-school-overview-tab="assignments" title="'+e(scheduled.length+' assignment(s)')+'">'+
        '<span>'+e(d.toLocaleDateString(undefined,{weekday:'short'}))+'</span><strong>'+d.getDate()+'</strong>'+
        '<small>'+e(scheduled.length?scheduled.length+' item'+(scheduled.length===1?'':'s'):(i===0?'Today':'Clear'))+'</small></button>';
    }).join('');
    const todayNotice=dueToday.length?dueToday.length+' item'+(dueToday.length===1?'':'s')+' due today':'No assignments due today';
    root.innerHTML='<section class="lhFigmaSchool" style="--lh-school-accent:'+accent+'">'+
      '<div class="lhFigmaLayout"><div class="lhFigmaMain">'+
      '<article class="lhFigmaPanel lhFigmaProgress lh753Essentials"><div class="lhFigmaPanelHeading"><div><h3>Course at a glance</h3><p>Your most important course information</p></div></div>'+
      '<div class="lhFigmaMetrics lh753EssentialGrid">'+
      '<div class="lhFigmaMetric lh753EssentialCard"><span>Current grade</span><strong>'+e(gradeText)+'</strong><small>Based on graded work</small><button type="button" class="lh753CardAction" data-school-overview-tab="grades">View grades →</button></div>'+
      '<div class="lhFigmaMetric lh753EssentialCard"><span>Instructor &amp; office hours</span><strong>'+e(course.professor||'Instructor not added')+'</strong><small>'+e([course.professorEmail,course.officeHours&&('Office hours: '+course.officeHours)].filter(Boolean).join(' · ')||'Add contact details and office hours')+'</small><button type="button" class="lh753CardAction" data-school-overview-edit-course>'+(course.professor?'Edit information':'+ Add information')+'</button></div>'+
      '<div class="lhFigmaMetric lh753EssentialCard"><span>Class schedule</span><strong>'+e([course.schedule?.days&&Array.isArray(course.schedule.days)?course.schedule.days.join(', '):'',course.timeText].filter(Boolean).join(' · ')||'Schedule not added')+'</strong><small>'+e(course.location||'Add meeting times and classroom')+'</small><button type="button" class="lh753CardAction" data-school-overview-edit-course>'+(course.timeText?'Edit information':'+ Add information')+'</button></div>'+
      '</div></article>'+
      '<article class="lhFigmaPanel lhFigmaUpcoming"><div class="lhFigmaPanelHeading"><div><h3>Upcoming coursework</h3><p>Assignments and upcoming deadlines</p></div><button type="button" data-school-overview-tab="assignments">View all →</button></div>'+tasksHtml+'</article>'+
      '<article class="lhFigmaPanel lhFigmaWeek"><div class="lhFigmaPanelHeading"><div><h3>Next seven days</h3><p>Course deadlines at a glance</p></div><button type="button" data-school-overview-tab="assignments">Assignments →</button></div>'+
      '<div class="lhFigmaWeekStrip">'+week+'</div></article></div>'+
      '<aside class="lhFigmaAside"><article class="lhFigmaPanel lhFigmaNext"><div class="lhFigmaPanelHeading"><div><h3>Today in this course</h3><p>'+e(todayNotice)+'</p></div></div>'+
      '<div class="lhFigmaNextBody"><span>Next meeting</span><strong>'+e(meeting.next)+'</strong><small>'+e(course.location||'Location not added')+'</small></div></article>'+
      '<article class="lhFigmaPanel lhFigmaBreakdown"><div class="lhFigmaPanelHeading"><div><h3>Grade breakdown</h3><p>Weights set in this course</p></div><button type="button" data-school-overview-tab="grades">Details →</button></div>'+categoryHtml+
      '<p class="lhFigmaWeightNote">Categories without graded work are not treated as zeros.</p></article></aside></div>'+
      '</section>';
    const radar=root.querySelector('.lhFigmaNext');if(radar){radar.querySelector('h3').textContent='Next on your radar';radar.querySelector('p').textContent='Course timeline';const next=radar.querySelector('.lhFigmaNextBody');if(next){next.className='wfRadar';next.innerHTML=due.length?focusTaskRow(due[0],course):'<p class="lhFigmaMuted">No upcoming assignments.</p>'}}
    renderWeeklyFocus(course,root);
    root.querySelectorAll('[data-school-overview-tab]').forEach(btn=>btn.onclick=()=>{
      schoolTab=btn.dataset.schoolOverviewTab;renderSchool();
    });
    root.querySelectorAll('[data-school-overview-edit-course]').forEach(btn=>btn.onclick=()=>openEditor('course',course.id));
    bindCommon();
  }

  const originalDetail=renderSchoolDetail;
  renderSchoolDetail=function(c){if(schoolTab==='overview')return renderCourseOverview(c);return originalDetail(c)};

  // Figma Degree Tracker v600: recompose existing DOM rather than changing
  // the workbook, grade calculations, import validators, or cloud persistence.
  let v600Compact=false;
  function v600AdaptDegree(){
    const root=document.querySelector('#schoolHubBody');
    if(!root)return;
    const data=state.degreeTracker;
    if(!data){
      root.classList.add('v600DegreeEmpty');
      const welcome=root.querySelector('.lhDegreeWelcome');
      if(welcome&&!welcome.querySelector('.v600-back')){
        const back=document.createElement('button');back.className='v600-back';
        back.type='button';back.textContent='← Back to School';
        back.onclick=()=>{schoolView='overview';renderSchool()};
        welcome.prepend(back);
      }
      return;
    }
    const hero=root.querySelector('.lhDegreeHero');
    const metrics=root.querySelector('.lhDegreeMetrics');
    const caution=root.querySelector('.lhDegreeCaution');
    const gpa=root.querySelector('.lhDegreeGpa');
    const panels=root.querySelectorAll('.lhDegreePanel:not(.lhDegreeGpa)');
    const categories=panels[0],audit=panels[1],review=panels[2];
    if(!hero||!metrics||!categories||!audit||!review)return;
    const stats=degreeStats(data),meta=data.meta||{},flags=(data.advisingNotes||[]);
    const shell=document.createElement('div');shell.className='v600Degree'+(v600Compact?' compact':'');
    const back=document.createElement('button');
    back.className='v600-back';back.type='button';back.textContent='← Back to School';
    back.onclick=()=>{schoolView='overview';renderSchool()};
    const heading=hero.querySelector('h2');
    if(heading)heading.textContent='Degree Tracker';
    const text=hero.querySelector('p');
    if(text)text.textContent=(meta.program||'Degree Progress')+(meta.institution?' · '+meta.institution:'');
    hero.querySelector('.lhDegreeEyebrow')?.remove();
    const heroText=hero.firstElementChild,heroActions=hero.querySelector('.lhDegreeHeroActions');
    if(heroText)heroText.prepend(back);
    const subtitle=document.createElement('small');subtitle.className='v600-hero-caption';
    subtitle.textContent='Degree plan summary · not an official academic audit';
    heroText?.append(subtitle);
    const customize=document.createElement('button');
    customize.type='button';customize.className='btn v600-hero-btn';
    customize.textContent='✦ Customize page';customize.setAttribute('aria-expanded','false');
    heroActions?.prepend(customize);
    // Keep the original export/download and import/replace actions, but group
    // them behind the Import / Export control used in the Figma hero.
    if(heroActions){
      const controls=document.createElement('div');
      controls.className='v600-import-controls';controls.hidden=true;
      Array.from(heroActions.children).filter(node=>node!==customize&&node.id!=='lhDegreeManage').forEach(node=>controls.append(node));
      const menu=document.createElement('button');menu.type='button';menu.className='btn v600-hero-btn';
      menu.textContent='Import / Export';menu.setAttribute('aria-expanded','false');
      menu.onclick=()=>{controls.hidden=!controls.hidden;menu.setAttribute('aria-expanded',String(!controls.hidden))};
      heroActions.append(menu,controls);
    }
    const progress=document.createElement('section');
    progress.className='v600-progress v600-panel';
    progress.innerHTML='<div class="v600-section-head"><h3>Graduation progress</h3><p>'+e(Math.round(stats.required*10)/10)+'-credit curriculum checklist</p></div>';
    const progressBody=document.createElement('div');progressBody.className='v600-progress-body';
    progressBody.style.setProperty('--v600-pct',String(stats.required?100*stats.completed/stats.required:0)+'%');
    const ring=hero.querySelector('.lhDegreePercent');
    if(ring){ring.style.setProperty('--v600-pct',String(stats.required?100*stats.completed/stats.required:0)+'%');progressBody.append(ring)}
    const earned=metrics.children[1],inprogress=metrics.children[2],future=metrics.children[3],required=metrics.children[0];
    if(earned){earned.classList.add('v600-earned');progressBody.append(earned)}
    const divider=document.createElement('div');divider.className='v600-progress-divider';progressBody.append(divider);
    const tiles=document.createElement('div');tiles.className='v600-progress-tiles';
    for(const [el,cls] of [[inprogress,'lavender'],[future,'peach'],[required,'blue']]){
      if(el){el.classList.add('v600-tile',cls);tiles.append(el)}
    }
    progressBody.append(tiles);progress.append(progressBody);
    const catHead=document.createElement('div');catHead.className='v600-panel-heading';
    const originalCatTitle=categories.querySelector('h3');
    catHead.innerHTML='<div><h3>Requirement categories</h3><p>'+data.categories.length+' categories in your saved plan</p></div>';
    if(originalCatTitle)originalCatTitle.remove();
    const fullAudit=document.createElement('button');fullAudit.type='button';
    fullAudit.className='v600-view-all';fullAudit.textContent='View full audit →';
    catHead.append(fullAudit);categories.prepend(catHead);
    const catCards=categories.querySelectorAll('.lhDegreeCategory');
    catCards.forEach((card,i)=>{
      card.classList.add('v600-cat','v600-tone-'+(i%6));
      const content=document.createElement('div');content.className='v600-cat-content';
      while(card.firstChild)content.append(card.firstChild);
      const glyph=document.createElement('span');glyph.className='v600-cat-icon';
      glyph.textContent='▦';card.append(glyph,content);
      card.setAttribute('role','button');card.setAttribute('tabindex','0');
      const name=card.querySelector('strong')?.textContent||'';
      card.setAttribute('aria-label','Show '+name+' course requirements');
      const go=()=>{
        const input=root.querySelector('#lhDegreeSearch');
        if(!input)return;
        const filter=root.querySelector('#lhDegreeFilter');if(filter){filter.value='all';filter.onchange?.()}
        const fresh=root.querySelector('#lhDegreeSearch');
        if(fresh){fresh.value=name;fresh.oninput?.()}
        root.querySelector('#v600-audit')?.scrollIntoView({behavior:'smooth',block:'start'});
      };
      card.addEventListener('click',go);
      card.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();go()}});
    });
    const bottom=document.createElement('div');bottom.className='v600-bottom';
    audit.id='v600-audit';
    const auditHeader=audit.querySelector('.lhDegreeListHead');
    if(auditHeader){
      const title=auditHeader.querySelector('h3');if(title)title.textContent='Degree plan & courses';
      const description=auditHeader.querySelector('p');if(description)description.textContent='Review saved course status, term and requirement category; update grades below';
      const filter=audit.querySelector('#lhDegreeFilter');
      if(filter){
        const pills=document.createElement('div');pills.className='v600-filter-pills';
        for(const [value,label] of [['all','All'],['completed','Completed'],['progress','In progress'],['remaining','Not started']]){
          const b=document.createElement('button');b.type='button';b.textContent=label;
          b.className=degreeFilter===value?'active':'';
          b.setAttribute('aria-pressed',String(degreeFilter===value));
          b.onclick=()=>{const current=root.querySelector('#lhDegreeFilter');if(current){current.value=value;current.onchange?.()}};
          pills.append(b);
        }
        auditHeader.append(pills);
      }
    }
    const aside=document.createElement('aside');aside.className='v600-sidebar';
    const checklist=document.createElement('section');checklist.className='v600-advising v600-panel';
    checklist.innerHTML='<div class="v600-section-head"><h3>Advising checklist</h3><p>Important planning milestones</p></div>'
      +'<div class="v600-advising-row"><span class="v600-dot green">✓</span><span>'+e(Math.round(stats.completed*10)/10)+' credits checked as completed</span></div>'
      +'<div class="v600-advising-row"><span class="v600-dot purple">•</span><span>'+e(Math.round(stats.progress*10)/10)+' credits currently in progress</span></div>'
      +'<div class="v600-advising-row"><span class="v600-dot purple">•</span><span>'+e(Math.round(stats.future*10)/10)+' credits still to start</span></div>'
      +'<div class="v600-advising-row"><span class="v600-dot peach">!</span><span>'+flags.length+' workbook advisory flag'+(flags.length===1?'':'s')+'</span></div>';
    aside.append(checklist);
    const transfer=document.createElement('section');transfer.className='v600-transfer v600-panel';
    const unmapped=Number(meta.unallocatedTransferCredits)||0;
    transfer.innerHTML='<div class="v600-section-head"><h3>Transfer-credit review</h3><p>Keep these outside the checklist denominator</p></div>'
      +'<div class="v600-transfer-pill">'+e(Math.round(unmapped*10)/10)+' undistributed transfer credits</div>'
      +'<p>Do not add them to '+e(Math.round(stats.completed*10)/10)+'/'+e(Math.round(stats.required*10)/10)+' until requirements are mapped.</p>';
    aside.append(transfer);
    if(flags.length){
      review.classList.add('v600-review-detail');
      const details=document.createElement('details');details.className='v600-advisor-details';
      const summary=document.createElement('summary');summary.textContent='View all advisory flags';
      details.append(summary,review);aside.append(details);
    }else{
      review.classList.add('v600-review-detail');
      const details=document.createElement('details');details.className='v600-advisor-details';
      const summary=document.createElement('summary');summary.textContent='Workbook audit details';
      details.append(summary,review);aside.append(details);
    }
    bottom.append(audit,aside);
    caution.classList.add('v600-caution');
    root.replaceChildren(shell);
    shell.append(hero,progress,gpa,categories,bottom,caution);
    fullAudit.onclick=()=>{
      const filter=root.querySelector('#lhDegreeFilter');if(filter){filter.value='all';filter.onchange?.()}
      const search=root.querySelector('#lhDegreeSearch');
      if(search){search.value='';search.oninput?.()}
      root.querySelector('#v600-audit')?.scrollIntoView({behavior:'smooth',block:'start'});
    };
    const customizePanel=document.createElement('div');customizePanel.className='v600-customize-panel';customizePanel.hidden=true;
    const row=document.createElement('label');const toggle=document.createElement('input');
    toggle.type='checkbox';toggle.checked=v600Compact;
    toggle.onchange=()=>{v600Compact=toggle.checked;shell.classList.toggle('compact',v600Compact)};
    row.append(toggle,document.createTextNode(' Compact course rows'));
    const hint=document.createElement('small');hint.textContent='Display preference only — degree data is unchanged.';
    customizePanel.append(row,hint);hero.after(customizePanel);
    customize.onclick=()=>{customizePanel.hidden=!customizePanel.hidden;customize.setAttribute('aria-expanded',String(!customizePanel.hidden))};
    // Original import, export, degree search and grade selectors keep their
    // existing listeners, IDs, data fields and guarded persistence.
  }
  const v600OriginalDegree=renderDegreeTracker;
  renderDegreeTracker=function(){v600OriginalDegree();v600AdaptDegree()};

  const originalSchoolHubView=renderSchoolHubView;
  renderSchoolHubView=function(){if(schoolView==='degree')return renderDegreeTracker();return originalSchoolHubView()};
  const originalSchool=renderSchool;
  renderSchool=function(){
    originalSchool();
    if(!schoolCourseId){
      const nav=document.querySelector('.schoolHubNav');
      if(nav && !nav.querySelector('[data-school-view="degree"]')){
        const btn=document.createElement('button');
        btn.textContent='Degree Tracker';btn.dataset.schoolView='degree';
        btn.classList.toggle('active',schoolView==='degree');
        btn.onclick=()=>{schoolView='degree';renderSchool()};
        const library=nav.querySelector('[data-school-view="library"]');
        if(library)nav.insertBefore(btn,library);else nav.appendChild(btn);
      }
    } else {
      const c=state.courses.find(course=>course.id===schoolCourseId);
      const h=document.querySelector('.courseHeaderBody h2');
      const subtitle=h?.nextElementSibling;
      if(c&&subtitle&&subtitle.classList.contains('muted')) subtitle.textContent='Next meeting: '+courseMeeting(c).next+(c.location?' · '+c.location:'');
    }
  };

  // Assignments Figma layout (v560). Presentation only: existing task editor,
  // completion timestamping, cloud save, grades, and Canvas matching remain unchanged.
  let v560Course='',v560Search='';
  function v560DateLabel(value){
    if(!value)return 'No date';
    const date=new Date(String(value).slice(0,10)+'T12:00:00');
    return Number.isFinite(date.getTime())?date.toLocaleDateString(undefined,{month:'short',day:'2-digit'}):String(value);
  }
  function v560TaskStatus(t,today){
    if(t.status==='Archived')return {label:'Archived',tone:'archive'};
    if(v560TaskDone(t))return {label:t.status==='Done'?'Completed':String(t.status||'Completed'),tone:'complete'};
    if(t.date&&t.date<today)return {label:'Overdue',tone:'overdue'};
    if(t.status==='In Progress')return {label:'In progress',tone:'progress'};
    if(t.status==='Waiting')return {label:'Waiting',tone:'waiting'};
    return {label:'Upcoming',tone:'upcoming'};
  }
  function v560RenderAssignments(course){
    const root=document.querySelector('#schoolDetail');if(!root)return;
    if(v560Course!==course.id){v560Course=course.id;v560Search='';}
    const tasks=state.tasks.filter(t=>t.courseId===course.id);
    const current=tasks.filter(t=>t.status!=='Archived');
    const complete=current.filter(v560TaskDone);
    const outstanding=current.filter(v560TaskOpen);
    const archived=tasks.filter(t=>t.status==='Archived');
    const today=todayISO();
    // Keep the existing courseTaskFilter setting shared with the previous UI.
    if(!['upcoming','completed','all'].includes(courseTaskFilter))courseTaskFilter='upcoming';
    const sourceItems=courseTaskFilter==='completed'?complete:courseTaskFilter==='all'?tasks:outstanding;
    const sorted=sourceItems.slice().sort((a,b)=>{
      if(courseTaskFilter==='upcoming')return (a.date||'9999-12-31').localeCompare(b.date||'9999-12-31')||(a.title||'').localeCompare(b.title||'');
      return (b.date||'').localeCompare(a.date||'')||(a.title||'').localeCompare(b.title||'');
    });
    const total=tasks.length,done=complete.length;
    const rows=sorted.map(t=>{
      const status=v560TaskStatus(t,today),archivedTask=t.status==='Archived';
      const label=e(t.title||'Untitled assignment');
      const category=e(t.gradeCategory||t.type||'Academic item');
      const typ=t.gradeCategory&&t.type?'<small>'+e(t.type)+'</small>':'';
      const date=e(v560DateLabel(t.date));
      const rowDone=v560TaskDone(t),completeTitle=rowDone?'Mark incomplete':'Mark complete';
      const score=t.pointsEarned!==''&&t.pointsEarned!=null&&Number.isFinite(Number(t.pointsEarned))&&Number(t.pointsPossible)>0
        ?'<span class="v560-score">'+e(String(t.pointsEarned)+' / '+String(t.pointsPossible))+' points</span>':'';
      const completedAt=rowDone&&t.completedAt?'<small>Completed '+e(new Date(t.completedAt).toLocaleDateString())+'</small>':'';
      const provider=t.source==='Canvas'?' · Canvas calendar':t.gradeImportSource==='canvas-grade-pdf'?' · PDF backfill':'';
      return '<tr data-v560-row><td><input type="checkbox" class="v560-check" data-v560-check="'+e(t.id)+'" '
        +(rowDone?'checked ':'')+(archivedTask?'disabled ':'')
        +'aria-label="'+e(completeTitle+': '+String(t.title||'assignment'))+'"></td>'
        +'<td class="v560-due">'+date+'</td><td><div class="v560-title">'+label+'</div>'
        +'<div class="v560-details">'+e(t.priority||'')+e(provider)+score+completedAt+'</div></td>'
        +'<td class="v560-category">'+category+typ+'</td><td><span class="v560-status '+status.tone+'">'+status.label+'</span></td>'
        +'<td><button type="button" class="v560-edit" data-v560-edit="'+e(t.id)+'">Edit</button>'
        +(t.link?'<button type="button" class="v560-open" data-open-url="'+e(t.link)+'">Open ↗</button>':'')
        +'</td></tr>';
    }).join('');
    root.innerHTML=
      '<div class="v560-assignments" aria-label="Course assignments">'+
      '<section class="v560-panel v560-controls"><div class="v560-head"><div><h2>Assignments</h2><p>Upcoming, Completed, and All, with older coursework intact</p></div>'
      +'<button class="v560-add" id="v560-add" type="button">+ Academic Item</button></div>'
      +'<div class="v560-tools"><div class="v560-filters" role="group" aria-label="Assignment view">'
      +[['upcoming','Upcoming'],['completed','Completed'],['all','All']].map(([id,name])=>'<button type="button" class="'+(courseTaskFilter===id?'active':'')+'" data-v560-filter="'+id+'" aria-pressed="'+(courseTaskFilter===id?'true':'false')+'">'+name+'</button>').join('')
      +'</div><label class="v560-search-wrap"><span aria-hidden="true">⌕</span><span class="v560-sr">Search course assignments</span><input type="search" id="v560-search" autocomplete="off" placeholder="Search course assignments…" value="'+e(v560Search)+'"></label></div>'
      +'</section>'
      +'<section class="v560-panel v560-list"><div class="v560-head"><div><h2>Course assignments</h2><p>Check off, edit and revisit old assignments</p></div><span class="v560-count" id="v560-count"></span></div>'
      +'<div class="v560-table-scroll"><table class="v560-table"><thead><tr><th><span class="v560-sr">Done</span></th><th>Due</th><th>Assignment</th><th>Category / type</th><th>Status</th><th><span class="v560-sr">Actions</span></th></tr></thead><tbody>'+rows+'</tbody></table></div>'
      +'<div class="v560-noresults" id="v560-noresults" hidden>No assignments match this view. Try another filter or search.</div>'
      +'<p class="v560-footer">Select Edit to change status, date, notes, attachments, or grade information. Canvas-linked fields remain protected by the existing editor.</p>'
      +'</section>'
      +'<div class="v560-bottom"><section class="v560-panel"><h2>Historical assignments</h2><p>Your earlier coursework stays accessible</p>'
      +'<p>'+archived.length+' archived · '+done+' completed · '+total+' total course items</p>'
      +'<button class="v560-text-button" id="v560-history" type="button">Show all coursework →</button></section>'
      +'<section class="v560-panel"><h2>Import safely</h2><p>Maintain the original assignment records</p>'
      +'<p>Canvas calendar sync provides available dates. Historical PDF grades are reviewed before saving, matched to existing assignments first, and never automatically replace older records.</p>'
      +'<button class="v560-text-button" id="v560-gradebook" type="button">Review grades & Canvas matches →</button></section></div></div>';
    function updateSearch(){
      v560Search=document.querySelector('#v560-search')?.value||'';
      const q=v560Search.toLowerCase().trim();
      let visible=0;
      root.querySelectorAll('[data-v560-row]').forEach(row=>{
        row.hidden=!!q&&!row.textContent.toLowerCase().includes(q);
        if(!row.hidden)visible++;
      });
      const count=document.querySelector('#v560-count'),empty=document.querySelector('#v560-noresults');
      if(count)count.textContent=visible+' shown · '+outstanding.length+' open · '+done+' completed';
      if(empty)empty.hidden=visible!==0;
    }
    document.querySelector('#v560-search').oninput=updateSearch;
    root.querySelectorAll('[data-v560-filter]').forEach(btn=>btn.onclick=()=>{
      courseTaskFilter=btn.dataset.v560Filter;renderSchool();
    });
    root.querySelectorAll('[data-v560-edit]').forEach(btn=>btn.onclick=()=>openEditor('task',btn.dataset.v560Edit));
    root.querySelectorAll('[data-v560-check]').forEach(box=>box.onchange=()=>{
      const t=state.tasks.find(item=>item.id===box.dataset.v560Check&&item.courseId===course.id);
      if(!t||t.status==='Archived')return;
      setSchoolTaskDone(t,box.checked);save();renderSchool();
      toast(box.checked?'Assignment marked complete':'Assignment restored');
    });
    document.querySelector('#v560-add').onclick=()=>openEditor('task',null,{spaceId:'school',courseId:course.id,type:'Assignment'});
    document.querySelector('#v560-history').onclick=()=>{courseTaskFilter='all';renderSchool()};
    document.querySelector('#v560-gradebook').onclick=()=>{schoolTab='grades';renderSchool()};
    updateSearch();
    bindCommon();
  }
  const v560PreviousSchoolDetail=renderSchoolDetail;
  renderSchoolDetail=function(c){
    if(schoolTab==='assignments')return v560RenderAssignments(c);
    return v560PreviousSchoolDetail(c);
  };
  const v560PreviousSchool=renderSchool;
  renderSchool=function(){
    v560PreviousSchool();
    const panel=document.querySelector('#spaceBody');
    if(panel)panel.classList.toggle('assignmentDesignV560',!!schoolCourseId&&schoolTab==='assignments');
  };

  // The first page is rendered by the core script before this enhancement loads.
  // Refresh an already open School view so its Degree Tracker tab appears immediately.
  if(typeof view!=='undefined' && view==='spaces' && selectedSpace==='school') renderSchool();
})();
