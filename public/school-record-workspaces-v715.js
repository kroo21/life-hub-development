/* v715: School record workspaces. Never decorate task/assignment editors. */
(function(){
  'use strict';
  const $id=id=>document.getElementById(id);
  const h=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const date=v=>v?(typeof fmtDate==='function'?fmtDate(v):v):'Not set';
  const validColor=v=>/^#[0-9a-f]{6}$/i.test(String(v||''))?v:null;
  function color(c){const p=state.settings?.schoolFigma?.courseCards?.[c?.id]||{};return validColor(p.bodyColor)||validColor(p.primary)||validColor(c?.coverA)||validColor(state.settings?.appearance?.accent)||'#8c775e';}
  function scholarshipRecord(obj,explicit=false){
    if(explicit)return true;
    const type=String(obj?.type||'').trim().toLowerCase();
    return /scholarship|fellowship|academic program|student program|conference/.test(type)||type==='opportunity'||/\bscholarship\b/i.test(String(obj?.name||''))||/scholarships\.com\/|\/scholarships?\//i.test(String(obj?.link||''));
  }
  function schoolKind(kind,obj,explicit=false){
    if(kind==='course')return 'course';
    if(kind==='opportunity'&&scholarshipRecord(obj,explicit))return 'scholarship';
    if(kind==='note'&&(obj?.courseId||obj?.spaceId==='school'||(view==='spaces'&&selectedSpace==='school')))return 'note';
    return '';
  }
  const groups={
    course:[['Course identity',['name','code','professor','professorEmail']],['Class schedule',['timeText','location','officeHours']],['Course information',['canvasUrl','resourceUrl','notes','description']],['Academic settings',['currentGrade']]],
    scholarship:[['Application details',['name','organization','type']],['Application link',['link','contact']],['Requirements & notes',['notes']],['Additional information',['priority','location','salary']]],
    note:[['Note content',['body']],['Note details',['title','type','topic','spaceId','examRelevant','reviewDate','link']]]
  };
  const metrics={course:['semester','credits','targetGrade','status'],scholarship:['deadline','amount','status'],note:['courseId','date']};
  function section(title){const s=document.createElement('section');s.className='v715-card';const t=document.createElement('h3');t.textContent=title;s.append(t);return s;}
  function decorate(kind,obj){
    const back=$id('editorBack'),fields=$id('editorFields'),files=$id('editorAttachments'),modal=back?.querySelector(':scope > .modal');
    if(!back?.classList.contains('show')||!fields||!modal||!files)return;
    back.classList.add('v715-school-editor');back.dataset.v715Kind=kind;
    back.style.setProperty('--v715-accent',color(kind==='course'?obj:state.courses.find(c=>c.id===obj.courseId)));
    const header=modal.querySelector(':scope > .row.between'),eyebrow=$id('editorEyebrow'),title=$id('editorTitle');
    if(eyebrow)eyebrow.textContent=(editorCtx.isNew?'CREATE ':'EDIT ')+({course:'COURSE',scholarship:'SCHOLARSHIP',note:'ACADEMIC NOTE'})[kind];
    if(title)title.textContent=obj.name||obj.title||({course:'New course',scholarship:'New scholarship',note:'New academic note'})[kind];
    const sub=header?.querySelector('.lhp-universal-subtitle');if(sub)sub.textContent=kind==='course'?[obj.code,obj.semester].filter(Boolean).join(' · ')||'School · Course':kind==='scholarship'?[obj.organization,'Scholarship'].filter(Boolean).join(' · ')||'School · Scholarship':(state.courses.find(c=>c.id===obj.courseId)?.name||'School')+' · Academic note';
    const candidates=[...fields.querySelectorAll('[data-field]')].map(input=>({key:input.dataset.field,node:input.closest('.field')})).filter(x=>x.node);
    const used=new Set(),take=k=>{const x=candidates.find(v=>v.key===k&&!used.has(v.node));if(x){used.add(x.node);return x.node}return null};
    const strip=document.createElement('div');strip.className='v715-summary';
    for(const key of metrics[kind]){const node=take(key);if(node)strip.append(node);}
    const grid=document.createElement('div');grid.className='v715-grid';const cols=[document.createElement('div'),document.createElement('div')];cols.forEach(c=>{c.className='v715-column';grid.append(c)});
    groups[kind].forEach(([label,keys],i)=>{const card=section(label);let count=0;for(const key of keys){const node=take(key);if(node){card.append(node);count++}}if(count)cols[i%2].append(card)});
    const extra=candidates.filter(v=>!used.has(v.node));if(extra.length){const card=section('Additional details');for(const v of extra)if(!used.has(v.node)){used.add(v.node);card.append(v.node)}cols[1].append(card);}
    // Keep original fields, attachment DOM, reminder widgets and submit handler intact.
    fields.prepend(grid);if(strip.childElementCount)fields.prepend(strip);
    fields.classList.add('v715-fields');files.classList.add('v715-attachments');
    const footer=modal.querySelector('.lhp-universal-footer')||$id('editorForm')?.querySelector(':scope > .row.between');
    const saveButton=footer?.querySelector('button.btn.primary');if(saveButton)saveButton.textContent=({course:'Save course',scholarship:'Save scholarship',note:'Save note'})[kind];
    const close=header?.querySelector('[data-close="editorBack"]');if(close){close.setAttribute('aria-label','Close editor');}
  }
  // Add only a course credit field, before the original editor renders/records dirty state.
  if(typeof FIELD_DEFS!=='undefined'&&Array.isArray(FIELD_DEFS.course)&&!FIELD_DEFS.course.some(f=>f[0]==='credits'))FIELD_DEFS.course.push(['credits','Credits','number']);
  const nativeOpen=openEditor;
  openEditor=function(kind,id=null,defaults={}){
    const before=typeof editorCtx!=='undefined'?editorCtx:null;
    const result=nativeOpen(kind,id,defaults);
    if(editorCtx===before||editorCtx?.kind!==kind)return result;
    const back=$id('editorBack');back?.classList.remove('v715-school-editor');if(back)delete back.dataset.v715Kind;
    $id('editorFields')?.classList.remove('v715-fields');$id('editorAttachments')?.classList.remove('v715-attachments');
    const obj=editorCtx?.obj||{};const type=schoolKind(kind,obj,defaults?.schoolScholarship===true);
    if(type==='scholarship'){
      const field=$id('editorFields')?.querySelector('[data-field="type"]');
      const current=String(obj.type||'');
      const selected=/scholarship|fellowship|conference|academic program|student program/i.test(current)?current:'Scholarship';
      const status=$id('editorFields')?.querySelector('[data-field="status"]');
      function retain(select,value,choices){if(!select)return;for(const v of [...choices,value])if(v&&![...select.options].some(o=>o.value===v))select.add(new Option(v,v));select.value=value;}
      retain(field,selected,['Scholarship','Fellowship','Conference','Academic Program','Student Program']);
      retain(status,String(obj.status||'Saved'),['Saved','Not Started','Preparing','In Progress','Applied','Submitted','Awarded','Closed']);
    }
    if(type)decorate(type,obj);
    if(type)window.LifeHubUniversalEditorV642?.remember?.();
    return result;
  };
  function field(label,name,value,type='text',attrs=''){return '<label class="v715-field">'+h(label)+'<input name="'+h(name)+'" type="'+h(type)+'" value="'+h(value)+'" '+attrs+'></label>';}
  function area(label,name,value,rows=5){return '<label class="v715-field">'+h(label)+'<textarea name="'+h(name)+'" rows="'+rows+'">'+h(value)+'</textarea></label>';}
  function card(title,body){return '<section class="v715-card"><h3>'+h(title)+'</h3>'+body+'</section>';}
  function grid(left,right){return '<div class="v715-grid"><div class="v715-column">'+left+'</div><div class="v715-column">'+right+'</div></div>';}
  function tile(label,value){return '<div class="v715-tile"><small>'+h(label)+'</small><strong>'+h(value)+'</strong></div>';}
  function tiles(items){return '<div class="v715-summary">'+items.map(([l,v])=>tile(l,v)).join('')+'</div>';}
  function dialog({name,title,context='',accent='#8c775e',summary='',body,saveLabel,submit,compact=false,setup}){
    if($id('v715-dialog'))return;
    const focus=document.activeElement,oldOverflow=document.body.style.overflow,overlay=document.createElement('div');
    overlay.id='v715-dialog';overlay.className='v715-backdrop';overlay.style.setProperty('--v715-accent',validColor(accent)||'#8c775e');
    overlay.innerHTML='<section class="v715-panel'+(compact?' v715-compact':'')+'" role="dialog" aria-modal="true" aria-labelledby="v715-title"><header><div class="v715-top"><small>'+h(name.toUpperCase())+'</small><button type="button" data-v715-close>× Close</button></div><div class="v715-title"><h2 id="v715-title">'+h(title)+'</h2><p>'+h(context)+'</p></div></header><form><div class="v715-body">'+summary+body+'<p data-v715-error role="alert" class="v715-error"></p></div><footer><button type="button" data-v715-close>Cancel</button><button type="submit" class="v715-primary">'+h(saveLabel)+'</button></footer></form></section>';
    const form=overlay.querySelector('form');
    let baseline='';const signature=()=>JSON.stringify([...new FormData(form).entries()]);
    function close(force=false){if(force!==true&&baseline&&signature()!==baseline&&!confirm('Discard unsaved changes?'))return false;document.removeEventListener('keydown',key);overlay.remove();document.body.style.overflow=oldOverflow;if(focus?.isConnected)focus.focus();}
    function key(ev){if(ev.key==='Escape'){ev.preventDefault();close();return}if(ev.key!=='Tab')return;const a=[...overlay.querySelectorAll('button,input,select,textarea,a[href]')].filter(n=>!n.disabled&&n.getClientRects().length);if(ev.shiftKey&&document.activeElement===a[0]){ev.preventDefault();a.at(-1)?.focus()}else if(!ev.shiftKey&&document.activeElement===a.at(-1)){ev.preventDefault();a[0]?.focus()}}
    overlay.querySelectorAll('[data-v715-close]').forEach(b=>b.onclick=close);
    overlay.onclick=e=>{if(e.target===overlay)close()};
    form.onsubmit=ev=>{ev.preventDefault();try{const after=submit(new FormData(form));close(true);if(typeof after==='function')after();}catch(e){overlay.querySelector('[data-v715-error]').textContent=e.message||'Could not save changes.'}};
    document.body.append(overlay);document.body.style.overflow='hidden';document.addEventListener('keydown',key);setup?.(overlay,()=>close(true));baseline=signature();overlay.querySelector('input,select,textarea')?.focus();
  }
  function rerender(msg){save();renderSchool();toast(msg);}
  function editGrade(c){
    const tasks=state.tasks.filter(t=>t.courseId===c.id&&t.status!=='Archived');
    if(!tasks.length){toast('No assignment grade records to edit.');return}
    const initial=tasks.find(t=>t.pointsPossible!==''&&Number(t.pointsPossible)>0)||tasks[0];
    const options=tasks.map(t=>'<option value="'+h(t.id)+'" '+(t===initial?'selected':'')+'>'+h(t.title||'Assignment')+'</option>').join('');
    const categoryOptions=t=>['',...new Set([...(c.gradeCategories||[]).map(x=>x.name),...(t.gradeCategory?[t.gradeCategory]:[])])].map(v=>'<option value="'+h(v)+'" '+(v===(t.gradeCategory||'')?'selected':'')+'>'+h(v||'Uncategorized')+'</option>').join('');
    const score=t=>t.pointsEarned!==''&&t.pointsEarned!=null&&Number(t.pointsPossible)>0?(100*Number(t.pointsEarned)/Number(t.pointsPossible)).toFixed(1)+'%':'Not graded';
    dialog({name:'Edit grade',title:initial.title||'Grade record',context:c.name+' · Gradebook',accent:color(c),summary:tiles([['Points earned',initial.pointsEarned===''?'—':initial.pointsEarned??'—'],['Points possible',initial.pointsPossible||'—'],['Current score',score(initial)]]),
      body:grid(card('Score details',field('Points earned','earned',initial.pointsEarned??'','number','min="0" step="any"')+field('Points possible','possible',initial.pointsPossible??'','number','min="0" step="any"')),card('Feedback',area('Personal grading notes','feedback',initial.gradeFeedback||'',5)))+card('Grade record','<label class="v715-field">Assignment<select name="assignment">'+options+'</select></label><label class="v715-field">Grading category<select name="category">'+categoryOptions(initial)+'</select></label>'),
      saveLabel:'Save grade',setup:(o)=>{const f=o.querySelector('form');const update=()=>{const t=tasks.find(t=>t.id===f.elements.assignment.value);if(!t)return;f.elements.earned.value=t.pointsEarned??'';f.elements.possible.value=t.pointsPossible??'';f.elements.feedback.value=t.gradeFeedback||'';f.elements.category.innerHTML=categoryOptions(t);o.querySelector('#v715-title').textContent=t.title||'Grade record';updateTiles()};function updateTiles(){const a=f.elements.earned.value,b=f.elements.possible.value;const vals=[a||'—',b||'—',a!==''&&Number(b)>0?(Number(a)*100/Number(b)).toFixed(1)+'%':'Not graded'];o.querySelectorAll('.v715-tile strong').forEach((n,i)=>n.textContent=vals[i])}f.elements.assignment.onchange=update;f.elements.earned.oninput=updateTiles;f.elements.possible.oninput=updateTiles;},
      submit:d=>{const t=state.tasks.find(t=>t.id===d.get('assignment')&&t.courseId===c.id);if(!t)throw Error('Assignment no longer exists.');const a=String(d.get('earned')),b=String(d.get('possible'));if(a!==''&&(!Number.isFinite(Number(a))||Number(a)<0||!(Number(b)>0)))throw Error('Enter nonnegative points earned and positive points possible.');if(b!==''&&(!Number.isFinite(Number(b))||Number(b)<0))throw Error('Invalid points possible.');t.pointsEarned=a===''?'':Number(a);t.pointsPossible=b===''?'':Number(b);t.gradeCategory=String(d.get('category')||'');t.gradeFeedback=String(d.get('feedback')||'');return ()=>rerender('Grade saved');}});
  }
  function editDegree(){
    const data=state.degreeTracker;if(!Array.isArray(data?.courses))return;
    const m=data.meta||{},counted=data.courses.filter(c=>data.categories?.includes(c.category)),sum=a=>a.reduce((n,c)=>n+(Number(c.credits)||0),0),req=sum(counted),done=sum(counted.filter(c=>['A','B','C','D','TR','AP','CR'].includes(c.grade))),pct=req?Math.min(100,100*done/req):0;
    const notes=Array.isArray(data.advisingNotes)?data.advisingNotes.join('\n'):'';
    const opts=data.courses.map(c=>'<option value="'+h(c.id)+'">'+h([c.code,c.title].filter(Boolean).join(' · '))+'</option>').join('');
    dialog({name:'Edit degree plan',title:m.program||'Degree plan',context:'School · Degree Tracker',summary:tiles([['Required credits',req],['Completed credits',done],['Remaining credits',Math.max(0,req-done)]]),
      body:grid(card('Degree requirements',field('Program','program',m.program||'')+field('Expected completion','term',m.expectedCompletion||''))+card('Advising notes',area('Advisor review flags','notes',notes,5)),card('Credit progress','<strong>'+h(done)+' of '+h(req)+' credits completed</strong><progress value="'+pct+'" max="100"></progress><p class="v715-muted">'+Math.round(pct)+'% complete · calculated from saved course records</p>')+card('Course planning','<label class="v715-field">Course<select name="course"><option value="">Select a course to edit</option>'+opts+'</select></label>'+field('Course credits','credits','','number','min="0" step="any"')+field('Term','courseTerm',''))),
      saveLabel:'Save degree plan',setup:o=>{const f=o.querySelector('form');f.elements.course.onchange=()=>{const c=data.courses.find(c=>c.id===f.elements.course.value);f.elements.credits.value=c?.credits??'';f.elements.courseTerm.value=c?.term||''};},
      submit:d=>{const c=data.courses.find(c=>c.id===d.get('course')),v=String(d.get('credits')||'');if(c&&(v===''||!Number.isFinite(Number(v))||Number(v)<0))throw Error('Enter valid course credits.');data.meta={...m,program:String(d.get('program')||''),expectedCompletion:String(d.get('term')||'')};data.advisingNotes=String(d.get('notes')||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(c){c.credits=Number(v);c.term=String(d.get('courseTerm')||'')}return ()=>rerender('Degree plan saved');}});
  }
  function editSyllabus(c){
    dialog({name:'Edit syllabus',title:c.name||'Course syllabus',context:'Course materials · Syllabus',accent:color(c),
      body:grid(card('Syllabus text',area('Searchable syllabus text','text',c.syllabusText||'',14)),card('Source & attachments',field('Syllabus link','url',c.syllabusUrl||'','url')+'<p class="v715-muted">'+h(c.syllabusPdfName||c.syllabusAttachment?.name||'No PDF attached')+'</p><button type="button" class="v715-link" data-v715-pdf>＋ Attach syllabus PDF</button>')+card('Course context',field('Professor','professor',c.professor||'')+field('Email','email',c.professorEmail||'','email')+field('Office hours','office',c.officeHours||'')+area('Important dates','dates',(c.syllabusImportantDates||[]).join('\n'),3)+area('Important policies','policies',c.syllabusPolicies||'',3))),
      saveLabel:'Save syllabus',setup:(o,close)=>{o.querySelector('[data-v715-pdf]').onclick=()=>{if(!confirm('Open the existing PDF importer? Unsaved edits in this panel will not be saved.'))return;close();$id('v529SyllabusFile')?.click()}},
      submit:d=>{const url=String(d.get('url')||'').trim();if(url&&!/^https?:\/\//i.test(url))throw Error('Use an HTTPS or HTTP source link.');Object.assign(c,{syllabusText:String(d.get('text')||''),syllabusUrl:url,professor:String(d.get('professor')||''),professorEmail:String(d.get('email')||''),officeHours:String(d.get('office')||''),syllabusImportantDates:String(d.get('dates')||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),syllabusPolicies:String(d.get('policies')||'')});return ()=>rerender('Syllabus saved');}});
  }
  function editTargets(c){
    dialog({name:'Academic settings',title:c.name||'Course',context:'Grade target and credits',accent:color(c),compact:true,body:card('Academic settings',field('Target grade (%)','target',c.targetGrade??'','number','min="0" max="100" step="any"')+field('Credit hours','credits',c.credits??'','number','min="0" step="any"')),saveLabel:'Save settings',submit:d=>{const target=String(d.get('target')||''),credits=String(d.get('credits')||'');if(target!==''&&(!Number.isFinite(Number(target))||Number(target)<0||Number(target)>100))throw Error('Target must be between 0 and 100.');if(credits!==''&&(!Number.isFinite(Number(credits))||Number(credits)<=0))throw Error('Enter positive credits.');c.targetGrade=target===''?'':Number(target);c.credits=credits===''?'':Number(credits);return ()=>rerender('Academic settings saved');}});
  }
  // Existing navigation and handlers stay in place; add dedicated grade/degree/syllabus entry points.
  function button(label,handler){const b=document.createElement('button');b.type='button';b.className='btn v715-launch';b.textContent=label;b.onclick=handler;return b}
  function sync(){
    const c=state.courses.find(c=>c.id===schoolCourseId);
    const weights=$id('editWeights');if(c&&weights&&!$id('v715-grade-launch')){const b=button('Edit grade',()=>editGrade(c));b.id='v715-grade-launch';weights.insertAdjacentElement('afterend',b);}
    const syl=$id('v529EditSyllabusInfo');if(c&&syl&&!$id('v715-syllabus-launch')){const b=button('Edit syllabus',()=>editSyllabus(c));b.id='v715-syllabus-launch';syl.insertAdjacentElement('afterend',b);}
    const degree=$id('lhDegreeExport')||document.querySelector('[data-v630-legacy="degree"]');if(degree&&state.degreeTracker&&!$id('v715-degree-launch')){const b=button('Edit degree plan',editDegree);b.id='v715-degree-launch';degree.insertAdjacentElement('afterend',b);}
  }
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-v708-grade-settings]');if(!b)return;const c=state.courses.find(c=>c.id===b.dataset.v708GradeSettings);if(!c)return;e.preventDefault();e.stopImmediatePropagation();editTargets(c)},true);
  const root=$id('spaceBody');if(root)new MutationObserver(sync).observe(root,{childList:true,subtree:true});
  sync();
})();