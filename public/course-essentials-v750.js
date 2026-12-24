/* v750 — Course Essentials + Weekly Focus, based on approved Figma node 50:5267.
   Extend the existing dynamic course dashboard rather than replacing the grade engine or task handlers. */
(function(){
  'use strict';
  if(typeof renderSchoolDetail!=='function')return;
  const prior=renderSchoolDetail;
  const node=(tag,cls,txt)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(txt!==undefined)el.textContent=String(txt);
    return el;
  };
  const action=(label,click)=>{
    const b=node('button','v750-action',label);
    b.type='button';b.onclick=click;return b;
  };
  const content=(value,fallback='Not added')=>String(value||'').trim()||fallback;
  function addTile(host,label,primary,help,buttonLabel,callback,cls=''){
    const tile=node('article','v750-essential '+cls);
    tile.append(node('span','v750-essential-label',label),node('strong','v750-essential-primary',primary));
    if(help)tile.append(node('p','v750-essential-help',help));
    tile.append(action(buttonLabel,callback));
    host.append(tile);
  }
  function essentials(dashboard,c){
    const old=dashboard.querySelector('.v530-progress');
    if(!old)return;
    const grade=old.querySelector('.v530-metric strong')?.textContent?.trim()||'—';
    const professor=content(c.professor,'Instructor not added');
    const contacts=[c.professorEmail&&String(c.professorEmail).trim(),c.officeHours&&'Office hours: '+String(c.officeHours).trim()].filter(Boolean);
    const days=Array.isArray(c.schedule?.days)?c.schedule.days.filter(Boolean).join(', '):'';
    const time=String(c.timeText||'').trim()||([c.schedule?.start,c.schedule?.end].filter(Boolean).join('–'));
    const room=String(c.location||'').trim();
    const schedule=[days,time].filter(Boolean).join(' · ');
    const editCourse=()=>openEditor('course',c.id);
    const replacement=node('section','v530-card v530-progress v750-essentials');
    const head=node('header');const wrap=node('div');
    wrap.append(node('h3','','Course at a glance'),node('p','','Your most important course information'));
    head.append(wrap);replacement.append(head);
    const tiles=node('div','v750-essential-grid');
    addTile(tiles,'Current grade',grade,grade==='—'?'No graded work yet':'Based on graded work','View grades',()=>{schoolTab='grades';renderSchool()},'v750-grade');
    addTile(tiles,'Instructor & office hours',professor,contacts.length?contacts.join(' · '):'Add contact details and office hours',c.professor?'Edit information':'+ Add information',editCourse,'v750-instructor');
    addTile(tiles,'Class schedule',schedule||'Schedule not added',room?room:'Add meeting times and classroom',schedule?'Edit information':'+ Add information',editCourse,'v750-schedule');
    replacement.append(tiles);old.replaceWith(replacement);
    const resource=dashboard.querySelector('.v530-resources');
    if(resource)resource.remove(); // These controls remain in their existing dedicated tabs.
    const details=dashboard.querySelector('.v530-details');
    if(details)details.remove(); // Instructor and schedule are now visible above.
  }
  function gradeBreakdown(dashboard){
    const grading=dashboard.querySelector('.v530-grading');
    if(!grading)return;
    const title=grading.querySelector('header h3');
    if(title)title.textContent='Grade breakdown';
    const caption=grading.querySelector('header p');
    if(caption)caption.textContent='Weights set in this course';
  }
  function weeklyFocus(dashboard,c){
    const week=dashboard.querySelector('.v530-week');
    if(!week)return;
    week.classList.add('v750-weekly');
    const h=week.querySelector('header h3');
    if(h)h.textContent='Weekly Focus';
    const sub=week.querySelector('header p');
    if(sub)sub.textContent='Your priority for this course this week';
    const focus=node('div','v750-focus-editor');
    const main=node('div','v750-focus-text');
    const saved=String(c.weeklyFocus||'').trim();
    const label=node('strong','',saved||'No weekly focus added yet.');
    main.append(label);
    const note=node('p','',saved?'Your focus stays with this course until you change it.':'Set a weekly priority without changing assignments or grades.');
    main.append(note);focus.append(main);
    const edit=action(saved?'Edit weekly focus':'Set weekly focus',()=>{
      focus.replaceChildren();
      const form=node('form','v750-focus-form');
      const field=node('label','v750-focus-label','What do you want to focus on this week?');
      const area=node('textarea','v750-focus-input');
      area.value=String(c.weeklyFocus||'');area.maxLength=600;area.rows=3;
      area.placeholder='Example: Review practice problems and prepare for the next exam.';
      field.append(area);
      const actions=node('div','v750-focus-actions');
      const cancel=action('Cancel',()=>{renderSchool();});
      const saveButton=node('button','v750-focus-save','Save weekly focus');saveButton.type='submit';
      actions.append(cancel,saveButton);
      form.append(field,actions);
      form.onsubmit=event=>{
        event.preventDefault();
        const value=area.value.trim();
        c.weeklyFocus=value;
        save();renderSchool();toast(value?'Weekly focus saved':'Weekly focus cleared');
      };
      focus.append(form);area.focus();
    });
    focus.append(edit);
    const header=week.querySelector('header');
    if(header)header.insertAdjacentElement('afterend',focus);
    else week.prepend(focus);
    // Keep the existing functional seven-day course planner below the weekly priority.
    const grid=week.querySelector('.v530-week-grid');if(grid)grid.setAttribute('aria-label','Assignments due this week');
    const link=week.querySelector('[data-v530-calendar]');if(link)link.textContent='Open course calendar →';
  }
  function build(c){
    const dashboard=document.querySelector('#spaceBody #schoolDetail .v530-dashboard');
    if(!dashboard || dashboard.classList.contains('v750-overview'))return;
    dashboard.classList.add('v750-overview');
    essentials(dashboard,c);
    gradeBreakdown(dashboard);
    weeklyFocus(dashboard,c);
    // Restore intended order; keep existing task/calendar/grade handlers attached to the moved nodes.
    const sections=['v530-progress','v530-radar','v530-coursework','v530-grading','v530-week'];
    for(const cls of sections){const item=dashboard.querySelector('.'+cls);if(item)dashboard.append(item);}
  }
  function ensureCurrentCourse(){
    if(typeof schoolCourseId==='undefined'||!schoolCourseId||schoolTab!=='overview')return;
    const course=state.courses.find(c=>c.id===schoolCourseId);
    if(course)build(course);
  }
  // Some School renderers replace the detail panel after renderSchoolDetail runs.
  // Observe the final DOM, not only a particular renderer wrapper, so the approved
  // Course Essentials cannot silently disappear behind a later renderer.
  let queued=false;
  const ensureLater=()=>{
    if(queued)return;
    queued=true;
    queueMicrotask(()=>{queued=false;ensureCurrentCourse();});
  };
  renderSchoolDetail=function(course){
    const result=prior.apply(this,arguments);
    if(schoolTab==='overview'&&course)build(course);
    ensureLater();
    return result;
  };
  if(typeof renderSchool==='function'){
    const beforeSchool=renderSchool;
    renderSchool=function(){
      const result=beforeSchool.apply(this,arguments);
      ensureCurrentCourse();
      return result;
    };
  }
  const scope=document.querySelector('#main')||document.body;
  if(scope && typeof MutationObserver!=='undefined'){
    new MutationObserver(()=>{
      const ready=scope.querySelector('#spaceBody #schoolDetail .v530-dashboard:not(.v750-overview)');
      if(ready)ensureLater();
    }).observe(scope,{subtree:true,childList:true});
  }
  ensureLater();
})();
