/* Life Hub v6.3.8 — Unified Task & Assignment Details Sidebar
   Figma: Unified Drawers / 01 · School assignment / Details (76:324)
   Read-only drawer with explicit, existing record actions. No duplicate database. */
(function(){
  'use strict';
  if(typeof document==='undefined'||!window.LifeHubHybridTasks)return;
  const api=window.LifeHubHybridTasks;
  let current=null,lastFocus=null,previousOverflow=null;
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const isHex=value=>/^#[0-9a-f]{6}$/i.test(String(value||''))?String(value).toLowerCase():'';
  const date=value=>{
    if(!value)return 'Not scheduled';
    try{ return typeof fmtDate==='function'?fmtDate(value):String(value); }
    catch{return String(value);}
  };
  const link=value=>{
    if(!value)return '';
    // Reuse the app's own attachment and outbound-link protection.
    try{return typeof attachmentHref==='function'?attachmentHref(value):
      (typeof safeUrl==='function'?safeUrl(value):'');}
    catch{return '';}
  };
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  function theme(){
    const computed=typeof getComputedStyle==='function'?getComputedStyle(document.documentElement):null;
    const accent=isHex(computed?.getPropertyValue('--lh-accent')?.trim())||isHex(state.settings?.appearance?.accent)||'#526475';
    const selected=accent;
    const light=rgb(accent).reduce((x,c,i)=>x+c*[.2126,.7152,.0722][i],0);
    return {accent,selected,on:light>170?'#2a2630':'#ffffff'};
  }
  const actual=key=>api.getTask?.(key)||null;
  function record(key){const t=actual(key);return t&&typeof t==='object'?t:null;}
  const source=key=>String(key||'').split(':')[0];
  const idOf=key=>String(key||'').split(':').slice(1).join(':');
  function course(t){return (state.courses||[]).find(c=>String(c.id)===String(t.courseId||''))||null;}
  function org(t){return (state.orgs||[]).find(o=>String(o.id)===String(t.orgId||''))||null;}
  const checklist=t=>api.checklistItems?.(t)||[];
  function academic(t){
    return t.source==='Canvas'||!!t.courseId||t.spaceId==='school';
  }
  function headerType(t,key){
    if(source(key)==='orgTask')return 'ORGANIZATION TASK';
    if(source(key)==='routine')return 'ROUTINE';
    return academic(t)?'VIEW ASSIGNMENT':'VIEW TASK';
  }
  function duration(t){return api.getDuration?.(t)||'';}
  function summary(){
    if(!current)return;
    const t=record(current.key);
    if(!t){close();return;}
    const isTaskDone=x=>String(x?.status||'').trim().toLowerCase()!=='archived'&&(window.LifeHubTodayModel?.closed?window.LifeHubTodayModel.closed(x):['done','complete','completed','finished','submitted','closed','cancelled','canceled','rejected','declined','withdrawn','turned in','graded'].includes(String(x?.status||'').trim().toLowerCase()));
    const c=course(t),o=org(t),isCompleted=isTaskDone(t),isArchived=t.status==='Archived';
    const steps=checklist(t),done=steps.filter(x=>x.done).length;
    const progress=steps.length?Math.round(done/steps.length*100):0;
    const bg=theme();
    const isAcademic=academic(t),isOrg=source(current.key)==='orgTask';
    const mark=isCompleted?'Reopen':source(current.key)==='routine'?'Complete routine':'Mark done';
    const notes=String(t.notes||t.canvasDescription||'').trim();
    const href=link(t.link);
    const files=Array.isArray(t.attachments)?t.attachments:[];
    const priority=t.priority?String(t.priority):'Not set';
    const label=c?[c.name,c.code].filter(Boolean).join(' · '):
      o?o.name:t.spaceId==='personal'?'Personal':t.spaceId==='professional'?'Professional':
      t.spaceId==='school'?'School':String(t.spaceId||current.page||'Task');
    const status=String(t.status||'Not Started');
    const courseColor=isHex(state.settings?.schoolFigma?.courseCards?.[t.courseId]?.bodyColor)||
      isHex(state.settings?.schoolFigma?.courseCards?.[t.courseId]?.primary)||
      isHex(c?.coverA)||bg.accent;
    const colors=rgb(courseColor);
    const soft='#'+colors.map(n=>Math.round(n*.24+255*.76).toString(16).padStart(2,'0')).join('');
    const academicMeta=[
      ['Type',t.type||'Task'],
      ['Grade category',t.gradeCategory],
      ['Points earned',t.pointsEarned],
      ['Points possible',t.pointsPossible],
      ['Semester',t.semester],
      ['Source',t.source],
    ].filter(([,v])=>v!==''&&v!==null&&v!==undefined);
    const extraMeta=[
      ...academicMeta,
      ...(isOrg?[['Organization',o?.name||'Unassigned']]:[]),
      ...(t.completedAt?[['Completed',date(String(t.completedAt).slice(0,10))]]:[]),
    ];
    const panel=document.querySelector('#v638-task-details');
    if(!panel)return;
    panel.style.setProperty('--v638-accent',bg.accent);
    panel.style.setProperty('--v638-on',bg.on);
    panel.style.setProperty('--v638-selected',bg.selected);
    panel.classList.toggle('v712-academic',isAcademic&&source(current.key)==='task');
    panel.style.setProperty('--v712-course',courseColor);
    if(isAcademic&&source(current.key)==='task'){
      renderAssignment(panel,t,c,soft);return;

    }
    panel.innerHTML=
      '<header class="v638-header">'+
        '<div class="v638-header-top"><span>'+esc(headerType(t,current.key))+'</span>'+
        '<button type="button" class="v638-close" data-v638-close aria-label="Close task details">×</button></div>'+
        '<h2 id="v638-title">'+esc(t.title||'Untitled task')+'</h2>'+
        '<p>'+esc(label)+'</p></header>'+
      '<div class="v638-body" id="v638-detail-scroll">'+
        '<div class="v638-tags"><span class="v638-status">'+esc(status.toUpperCase())+'</span>'+
        (c?'<button type="button" class="v638-course" data-v638-course="'+esc(c.id)+'" style="background:'+soft+'">'+esc(c.name)+'</button>':
          '<span class="v638-course">'+esc(o?.name||label)+'</span>')+'</div>'+
        '<section class="v638-section"><h3>At a glance</h3>'+
          '<p class="v638-description">Everything you need to know about this item.</p>'+
          '<div class="v638-facts"><div><small>DUE DATE</small><strong>'+esc(date(t.date))+'</strong></div>'+
          '<div><small>PLANNED WORK</small><strong>'+esc(date(t.workDate))+'</strong></div></div>'+
          '<div class="v638-time"><span>◷ '+esc(duration(t)||'No estimate')+'</span>'+
          '<span>⚑ '+esc(priority)+' priority</span></div></section>'+
        '<section class="v638-section"><h3>Description</h3>'+
          '<p class="v638-description">Your original notes remain connected to this item.</p>'+
          '<div class="v638-notes">'+esc(notes||'No description added yet.')+'</div>'+
          (t.source==='Canvas'?'<p class="v638-source-note">Canvas-linked assignment · Source-controlled fields remain protected in the editor.</p>':'')+
        '</section>'+
        '<section class="v638-section"><div class="v638-check-head"><h3>Checklist & progress</h3>'+
          '<span>'+done+' of '+steps.length+' completed</span></div>'+
          '<div class="v638-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+progress+'" aria-label="Checklist completion"><span style="width:'+progress+'%"></span></div>'+
          (steps.length?'<div class="v638-checklist">'+steps.map((step,i)=>
            '<label class="v638-check-item"><input type="checkbox" data-v638-step="'+esc(step.id)+'" '+(step.done?'checked':'')+
            ' '+(isArchived?'disabled':'')+'><span>'+esc(step.text||'Subtask')+'</span></label>').join('')+'</div>':
            '<p class="v638-empty">No subtasks yet. Add them using Edit.</p>')+'</section>'+
        (extraMeta.length?'<section class="v638-section"><h3>'+esc(isAcademic?'Academic details':isOrg?'Organization details':'Task details')+'</h3>'+
          '<p class="v638-description">Supporting information from the saved record.</p>'+
          '<dl class="v638-meta">'+extraMeta.map(([name,value])=>'<div><dt>'+esc(name)+'</dt><dd>'+esc(String(value))+'</dd></div>').join('')+'</dl></section>':'')+
        (files.length||href?'<section class="v638-section"><h3>Attachments & links</h3>'+
          '<div class="v638-files">'+files.map(f=>{const url=link(f.url);
            return '<div class="v638-file"><span>📎 '+esc(f.name||'Attachment')+'</span>'+
              (url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Open ↗</a>':'')+'</div>';
          }).join('')+
          (href?'<div class="v638-file"><span>↗ Task link</span><a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Open ↗</a></div>':'')+
          '</div></section>':'')+
        '<p class="v638-preserve">View mode · Your original task, grades, Canvas information and attachments remain unchanged.</p>'+
      '</div>'+
      '<footer class="v638-footer"><div class="v638-actions">'+
        '<button type="button" class="v638-edit" data-v638-edit>✎ Edit full '+(isAcademic?'assignment':'task')+'</button>'+
        '<button type="button" class="v638-focus" data-v638-focus '+(isArchived?'disabled':'')+'>▶ Focus</button>'+
        '<button type="button" class="v638-done" data-v638-complete '+(isArchived?'disabled':'')+'>'+esc(mark)+'</button>'+
      '</div></footer>';
    wire();
  }
  function renderAssignment(panel,t,c,soft){
    const key=current.key,id=idOf(key),canvas=t.source==='Canvas',archived=t.status==='Archived',disabled=archived?' disabled':'';
    const original=()=>JSON.stringify([...panel.querySelectorAll('[data-v717-field]')].map(n=>[n.dataset.v717Field,n.value]));
    const input=(k,v,type='text',attrs='')=>'<input data-v717-field="'+esc(k)+'" aria-label="'+esc(k)+'" type="'+type+'" value="'+esc(v??'')+'" '+attrs+disabled+'>';
    const select=(k,v,opts)=>'<select data-v717-field="'+esc(k)+'" aria-label="'+esc(k)+'"'+disabled+'>'+opts.map(o=>Array.isArray(o)?o:[o,o]).concat(opts.some(o=>String(Array.isArray(o)?o[0]:o)===String(v??''))?[]:[[v??'',v||'Not set']]).map(([x,l])=>'<option value="'+esc(x)+'" '+(String(x)===String(v??'')?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select>';
    const field=(label,control)=>'<label class="v717-field"><small>'+esc(label)+'</small>'+control+'</label>';
    const tile=(label,control)=>'<div>'+field(label,control)+'</div>';
    const card=(title,body)=>'<section class="v638-section"><h3>'+title+'</h3>'+body+'</section>';
    const categories=()=>['',...(course({courseId:panel.querySelector('[data-v717-field="courseId"]')?.value??t.courseId})?.gradeCategories||[]).map(x=>x.name)];
    let reminders=Array.isArray(t.assignmentReminders)?t.assignmentReminders.map(r=>({...r})):[];
    let mode=t.reminderMode||'default',legacy=String(t.reminders||'');
    const formatInstruction=s=>{let out='',last=0;for(const m of String(s).matchAll(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g)){out+=esc(s.slice(last,m.index));const u=link(m[2]);out+=u?'<a class="v717-document" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer"><strong>'+esc(m[1])+'</strong><small>Canvas document · Open ↗</small></a>':esc(m[0]);last=m.index+m[0].length}return out+esc(s.slice(last))};
    panel.innerHTML='<header class="v638-header"><div class="v638-header-top"><span>ASSIGNMENT DETAILS</span><div class="v712-top-actions"><details class="v717-menu"><summary aria-label="More actions">•••</summary><button type="button" data-v717-archive'+disabled+'>Archive assignment</button><button type="button" data-v717-delete'+disabled+'>Delete assignment</button></details><button type="button" data-v638-close>× Close</button></div></div><div class="v712-title"><h2 id="v638-title">'+(canvas?esc(t.title):input('title',t.title,'text','required'))+'</h2><div class="v638-tags">'+select('courseId',t.courseId,[['','No course'],...state.courses.map(c=>[c.id,c.name])])+select('status',t.status||'Not Started',['Not Started','In Progress','Waiting','Done','Archived'])+'</div></div></header>'+
    '<div class="v638-body" id="v638-detail-scroll"><div class="v638-facts">'+tile('Due date',canvas?'<strong>'+esc(date(t.date))+'</strong><small>Canvas synced</small>':input('date',t.date,'date'))+tile('Work date',input('workDate',t.workDate,'date'))+tile('Estimated time (min)',input('minutes',t.minutes??30,'number','min="0" step="1"'))+tile('Priority',select('priority',t.priority||'Should',['Must','Should','Could']))+'</div><div class="v712-grid"><div class="v712-column">'+
    card('Subtasks','<div data-v717-checks></div><div class="v712-add"><input aria-label="New subtask" maxlength="240" placeholder="Add a subtask"'+disabled+'><button type="button" data-v717-add'+disabled+'>＋ Add subtask</button></div>')+
    card('Personal notes','<textarea data-v717-field="notes" aria-label="Personal notes" placeholder="Add calculations, reminders or questions…"'+disabled+'>'+esc(t.notes||'')+'</textarea>')+
    card('Reminders','<div class="v717-reminder-mode"><label>Reminder settings<select data-v717-mode'+disabled+'><option value="default">Use defaults</option><option value="custom">Custom</option><option value="off">Off</option></select></label></div><div data-v717-reminders></div><div data-v717-add-reminder><label class="v717-field">Remind me<select data-v717-anchor><option value="due">Before due date</option><option value="work">Before work date</option><option value="custom">Custom date</option></select></label><div class="v717-pair"><label class="v717-field" data-v717-days-wrap>Days before<input type="number" min="0" max="365" value="1" data-v717-days></label><label class="v717-field" data-v717-date-wrap hidden>Date<input type="date" data-v717-date></label><label class="v717-field">Time<input type="time" value="09:00" data-v717-time></label></div><button class="v712-link" type="button" data-v717-reminder-add'+disabled+'>＋ Add reminder</button></div><p class="v712-muted">Uses your existing push notification and quiet-hour preferences.</p>')+'</div><div class="v712-column">'+
    card('Instructions',canvas?'<div class="v712-instructions">'+formatInstruction(String(t.canvasDescription||'No Canvas instructions available.'))+'</div>':'<textarea data-v717-field="canvasDescription" aria-label="Instructions"'+disabled+'>'+esc(t.canvasDescription||'')+'</textarea>')+
    card('Attachments','<div data-v717-files></div><button type="button" class="v712-link" data-v717-attach'+disabled+'>＋ Attach file or link</button>')+
    card('Grade','<p data-v717-score class="v712-muted"></p><div class="v717-pair">'+field('Points earned',input('pointsEarned',t.pointsEarned,'number','min="0" step="any"'))+field('Points possible',input('pointsPossible',t.pointsPossible,'number','min="0" step="any"'))+'</div>'+field('Grade category',select('gradeCategory',t.gradeCategory,categories().map(v=>[v,v||'No grade category']))))+
    card('Planned work',field('Start time',input('workStart',t.workStart,'time'))+field('Duration (min)',input('workDuration',t.workDuration,'number','min="5" max="720" step="1"')))+card('Additional details','<details><summary>More settings</summary>'+field('Assignment type',select('type',t.type,['Assignment','Exam','Quiz','Project','Reading','Study','Meeting','Task','Other']))+field('Semester',input('semester',t.semester))+field('Effort',select('effort',t.effort,['Quick','Medium','Deep']))+field('Space',select('spaceId',t.spaceId,state.spaces.map(s=>[s.id,s.name])))+field('Organization',select('orgId',t.orgId,[['','None'],...state.orgs.map(o=>[o.id,o.name])]))+(canvas?'<p class="v712-muted">Canvas-managed title, deadline, time and link remain protected.</p>':field('Due time',input('time',t.time,'time'))+field('Link',input('link',t.link,'url')))+'</details>')+
    '</div></div><p class="v717-error" role="alert"></p></div><footer class="v638-footer"><span class="v712-muted">Source: '+esc(t.source||'Life Hub')+' · Save changes to apply edits and removals; new attachments upload immediately</span><div class="v638-actions"><button type="button" data-v638-focus'+disabled+'>▶ Focus</button><button type="button" class="v717-complete" data-v638-complete'+disabled+'>'+(String(t.status||'').trim().toLowerCase()!=='archived'&&(window.LifeHubTodayModel?.closed?.(t)||['done','complete','completed','finished','submitted','closed','cancelled','canceled','rejected','declined','withdrawn','turned in','graded'].includes(String(t.status||'').trim().toLowerCase()))?'Reopen':'Mark complete')+'</button><button type="button" class="v638-done" data-v717-save'+disabled+'>Save changes</button></div></footer>';
    if(canvas&&link(t.link))panel.querySelector('.v712-instructions').insertAdjacentHTML('afterend','<a class="v712-link" href="'+esc(link(t.link))+'" target="_blank" rel="noopener noreferrer">Open in Canvas ↗</a>');
    const q=s=>panel.querySelector(s), all=s=>[...panel.querySelectorAll(s)], value=k=>q('[data-v717-field="'+k+'"]')?.value;
    if(canvas)q('[data-v717-field="courseId"]').disabled=true;
    const draftChecks=Array.isArray(t.checklist)?t.checklist.map(x=>x&&typeof x==='object'?{...x}:x):[];
    let baseChecks=JSON.stringify(draftChecks);
    const removedAttachments=new Set();
    let baseline=original(),baseRem=JSON.stringify([mode,reminders,legacy]);current.dirty=()=>baseline!==original()||baseRem!==JSON.stringify([mode,reminders,legacy])||baseChecks!==JSON.stringify(draftChecks)||removedAttachments.size>0;
    function err(msg){q('.v717-error').textContent=msg;return false}
    function persist(){const live=record(key);if(!live||archived)return false;const next={};for(const n of all('[data-v717-field]')){if(n.disabled)continue;const k=n.dataset.v717Field;next[k]=n.type==='number'?(n.value===''?'':Number(n.value)):n.value;if(!n.checkValidity())return err('Check '+k+' before saving.')}
      if((next.workStart||next.workDuration)&&!next.workDate)return err('Choose a work date for the planned session.');
      if(next.workStart&&!next.workDuration)return err('Enter planned session duration.');
      if(next.workStart&&next.workDuration){const [h,m]=next.workStart.split(':').map(Number);if(h*60+m+Number(next.workDuration)>1440)return err('The session must end before midnight.');}
      if(!String(next.title??live.title).trim())return err('Enter an assignment title.');
      if(next.pointsEarned!==''&&next.pointsEarned!=null&&!(Number(next.pointsPossible)>0))return err('Enter positive points possible for a recorded grade.');
      const doneNow=String(next.status||'').trim().toLowerCase()!=='archived'&&(window.LifeHubTodayModel?.closed?window.LifeHubTodayModel.closed(next):['done','complete','completed','finished','submitted','closed','cancelled','canceled','rejected','declined','withdrawn','turned in','graded'].includes(String(next.status||'').trim().toLowerCase()));
      if(next.status==='Archived'){}else if(doneNow){next.completedAt=live.completedAt||new Date().toISOString();}else{next.completedAt='';delete live.statusBeforeCompletionV815;}
      live.attachments=(live.attachments||[]).filter(f=>!removedAttachments.has(String(f.id)));removedAttachments.clear();
      Object.assign(live,next,{checklist:draftChecks.map(x=>x&&typeof x==='object'?{...x}:x),reminderMode:mode,reminders:legacy,assignmentReminders:reminders.map(r=>({...r}))});if(current?.draftId===id)current.draftId=null;save();api.refresh?.();baseline=original();baseChecks=JSON.stringify(draftChecks);baseRem=JSON.stringify([mode,reminders,legacy]);err('');return true;}
    function checks(){const items=draftChecks,done=items.filter(x=>x?.done).length,pct=items.length?Math.round(100*done/items.length):0;q('[data-v717-checks]').innerHTML='<div class="v717-progress-label">'+done+' of '+items.length+' completed · '+pct+'%</div><div class="v638-progress"><span style="width:'+pct+'%"></span></div>'+(items.map((x,i)=>x&&typeof x==='object'?'<div class="v717-step"><input type="checkbox" aria-label="Complete subtask" data-v717-check="'+i+'" '+(x.done?'checked':'')+disabled+'><input aria-label="Subtask text" data-v717-text="'+i+'" value="'+esc(x.text||x.title||'')+'"'+disabled+'><button type="button" data-v717-up="'+i+'" aria-label="Move up" '+(i===0?'disabled':disabled)+'>↑</button><button type="button" data-v717-remove="'+i+'" aria-label="Remove subtask"'+disabled+'>×</button></div>':'').join('')||'<p class="v638-empty">No subtasks yet.</p>');const change=fn=>{fn(items);checks()};all('[data-v717-check]').forEach(n=>n.onchange=()=>change(a=>a[Number(n.dataset.v717Check)].done=n.checked));all('[data-v717-text]').forEach(n=>n.onchange=()=>{if(n.value.trim())change(a=>a[Number(n.dataset.v717Text)].text=n.value.trim());else checks()});all('[data-v717-remove]').forEach(n=>n.onclick=()=>{if(confirm('Remove this subtask?'))change(a=>a.splice(Number(n.dataset.v717Remove),1))});all('[data-v717-up]').forEach(n=>n.onclick=()=>change(a=>{const i=Number(n.dataset.v717Up);if(i>0)[a[i-1],a[i]]=[a[i],a[i-1]]}));}
    q('[data-v717-add]').onclick=()=>{const n=q('.v712-add input'),v=n.value.trim();if(!v)return;draftChecks.push({id:'sub-'+uid(),text:v,done:false});n.value='';checks();n.focus()};checks();
    function files(){q('[data-v717-files]').innerHTML=(record(key).attachments||[]).filter(f=>!removedAttachments.has(String(f.id))).map(f=>'<div class="v638-file"><div><strong>'+esc(f.name||'Attachment')+'</strong><small>'+esc(f.provider||'File')+'</small></div>'+(link(f.url)?'<a href="'+esc(link(f.url))+'" target="_blank" rel="noopener noreferrer">Open ↗</a>':'')+'<button type="button" data-v717-file-remove="'+esc(f.id)+'"'+disabled+'>×</button></div>').join('')||'<p class="v638-empty">No attachments yet.</p>';all('[data-v717-file-remove]').forEach(n=>n.onclick=async()=>{if(confirm('Unlink this attachment when changes are saved?')){removedAttachments.add(n.dataset.v717FileRemove);files()}})}
    files();q('[data-v717-attach]').onclick=()=>{openEntityAttachment('task',id,false);const attachment=document.getElementById('attachmentBack');const observer=new MutationObserver(()=>{if(!attachment.classList.contains('show')){observer.disconnect();if(panel.isConnected)files()}});observer.observe(attachment,{attributes:true,attributeFilter:['class']})};
    let editIndex=-1;const anchor=q('[data-v717-anchor]'),days=q('[data-v717-days]'),dt=q('[data-v717-date]'),tm=q('[data-v717-time]');
    function anchorChange(){q('[data-v717-days-wrap]').hidden=anchor.value==='custom';q('[data-v717-date-wrap]').hidden=anchor.value!=='custom'}
    anchor.onchange=anchorChange;anchorChange();
    function drawRem(){q('[data-v717-mode]').value=mode;q('[data-v717-add-reminder]').hidden=mode!=='custom'||archived;const label=r=>r.anchor==='custom'?r.date:(r.days? r.days+' day'+(r.days===1?'':'s')+' before ':'On ')+(r.anchor==='work'?'work date':'due date');q('[data-v717-reminders]').innerHTML=mode==='off'?'<p class="v638-empty">Reminders disabled.</p>':mode==='default'?'<p class="v638-empty">Using your default task reminders.</p>':(legacy?'<p class="v712-muted">Existing deadline offsets: '+esc(legacy)+' minutes <button type="button" class="v712-link" data-v717-clear-legacy'+disabled+'>Remove offsets</button></p>':'')+(reminders.map((r,i)=>'<div class="v717-reminder-row"><div><strong>'+esc(label(r))+'</strong><small>'+esc(r.time)+(r.anchor==='work'&&!value('workDate')?' · Pending work date':'')+'</small></div><button type="button" data-v717-r-edit="'+i+'"'+disabled+'>Edit</button><button type="button" data-v717-r-remove="'+i+'"'+disabled+'>×</button></div>').join('')||'<p class="v638-empty">No custom reminders yet.</p>');q('[data-v717-clear-legacy]')?.addEventListener('click',()=>{legacy='';drawRem()});all('[data-v717-r-remove]').forEach(n=>n.onclick=()=>{reminders.splice(Number(n.dataset.v717RRemove),1);editIndex=-1;q('[data-v717-reminder-add]').textContent='＋ Add reminder';drawRem()});all('[data-v717-r-edit]').forEach(n=>n.onclick=()=>{editIndex=Number(n.dataset.v717REdit);const r=reminders[editIndex];anchor.value=r.anchor;days.value=r.days||0;dt.value=r.date||'';tm.value=r.time;anchorChange();q('[data-v717-reminder-add]').textContent='Update reminder';anchor.focus()})}
    q('[data-v717-mode]').onchange=e=>{mode=e.target.value;drawRem()};q('[data-v717-reminder-add]').onclick=()=>{const r={id:editIndex<0?uid():reminders[editIndex].id,anchor:anchor.value,days:Number(days.value),date:dt.value,time:tm.value};if(!/^\d{2}:\d{2}$/.test(r.time)||(r.anchor==='custom'?!/^\d{4}-\d{2}-\d{2}$/.test(r.date):!Number.isInteger(r.days)||r.days<0||r.days>365))return err('Enter a valid reminder date and time.');if(editIndex<0)reminders.push(r);else reminders[editIndex]=r;editIndex=-1;q('[data-v717-reminder-add]').textContent='＋ Add reminder';err('');drawRem()};drawRem();
    const score=()=>{const a=value('pointsEarned'),b=value('pointsPossible');q('[data-v717-score]').textContent=a!==''&&Number(b)>0?(100*Number(a)/Number(b)).toFixed(1)+'%':'Not graded'};q('[data-v717-field="pointsEarned"]').oninput=score;q('[data-v717-field="pointsPossible"]').oninput=score;score();
    q('[data-v717-field="courseId"]').onchange=()=>{const n=q('[data-v717-field="gradeCategory"]'),v=n.value;n.innerHTML=[...new Set([...categories(),v])].map(x=>'<option value="'+esc(x)+'">'+esc(x||'No grade category')+'</option>').join('');n.value=v};q('[data-v717-field="workDate"]').onchange=drawRem;
    q('[data-v638-close]').onclick=()=>close();q('[data-v717-save]').onclick=()=>{if(persist()){close({force:true});toast('Assignment saved')}};
    q('[data-v638-focus]').onclick=()=>{if(!persist())return;const live=record(key);close({force:true,skipFocus:true});api.focusTask?.({...live,_taskSource:'task'})};
    q('[data-v638-complete]').onclick=()=>{if(!persist())return;const cur=record(key),closedNow=String(cur?.status||'').trim().toLowerCase()!=='archived'&&(window.LifeHubTodayModel?.closed?window.LifeHubTodayModel.closed(cur):cur?.status==='Done');const mark=!closedNow;close({force:true,skipFocus:true});api.completeTask?.(key,mark)};
    q('[data-v717-archive]').onclick=()=>{if(confirm('Archive this assignment?')){q('[data-v717-field="status"]').value='Archived';if(persist())close({force:true})}};
    q('[data-v717-delete]').onclick=()=>{if(!confirm('Delete this assignment?'))return;if((record(key).attachments||[]).length)return err('Remove attachments before deleting this assignment.');state.tasks=state.tasks.filter(x=>x.id!==id);save();api.refresh?.();close({force:true})};
  }
  function close(options={}){
    if(!options.force&&current?.dirty?.()&&!confirm('Discard unsaved assignment changes?'))return false;
    if(current?.draftId){const draftId=current.draftId;state.tasks=state.tasks.filter(x=>String(x.id)!==String(draftId));}
    const el=document.getElementById('v638-details-backdrop');
    if(el)el.remove();
    if(previousOverflow!==null){
      document.body.style.overflow=previousOverflow;
      previousOverflow=null;
    }
    document.removeEventListener('keydown',onKey);
    current=null;
    if(!options.skipFocus&&lastFocus?.isConnected&&typeof lastFocus.focus==='function')lastFocus.focus();
    lastFocus=null;return true;
  }
  function onKey(e){
    if(document.getElementById('attachmentBack')?.classList.contains('show'))return;
    if(e.key==='Escape'){e.preventDefault();close();return;}
    if(e.key!=='Tab')return;
    const panel=document.getElementById('v638-task-details');if(!panel)return;
    const items=Array.from(panel.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled])'))
      .filter(n=>n.getClientRects().length>0);
    if(!items.length)return;
    if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items[items.length-1].focus();}
    else if(!e.shiftKey&&document.activeElement===items[items.length-1]){e.preventDefault();items[0].focus();}
  }
  function wire(){
    const root=document.getElementById('v638-task-details');if(!root||!current)return;
    root.querySelectorAll('[data-v638-close]').forEach(b=>b.onclick=()=>close());
    const key=current.key,kind=source(key),id=idOf(key);
    root.querySelectorAll('[data-v638-edit]').forEach(b=>b.onclick=()=>{
      close({skipFocus:true});
      // Reuse v636's Figma full editor drawer (Canvas protections and cloud save included).
      openEditor(kind==='orgTask'?'orgTask':kind==='routine'?'routine':'task',id);
    });
    root.querySelector('[data-v638-focus]').onclick=()=>{
      const t=record(key);if(!t)return;
      close({skipFocus:true});
      api.focusTask?.({...t,_taskSource:kind});
    };
    root.querySelector('[data-v638-complete]').onclick=()=>{
      const t=record(key);if(!t)return;
      const closedNow=String(t.status||'').trim().toLowerCase()!=='archived'&&(window.LifeHubTodayModel?.closed?window.LifeHubTodayModel.closed(t):t.status==='Done');
      const mark=!closedNow;
      close({skipFocus:true});
      api.completeTask?.(key,mark); // Uses existing save(), rerender and seven-second Undo.
    };
    root.querySelectorAll('[data-v638-course]').forEach(b=>b.onclick=()=>{
      const id=b.dataset.v638Course;close({skipFocus:true});api.openTaskCourse?.(id);
    });
    function refreshPanel(){const top=root.querySelector('#v638-detail-scroll')?.scrollTop||0;const draft=root.querySelector('[data-v712-notes]')?.value;api.refresh?.();summary();const sc=root.querySelector('#v638-detail-scroll');if(sc)sc.scrollTop=top;const field=root.querySelector('[data-v712-notes]');if(field&&draft!==undefined)field.value=draft;}
    const noteSave=root.querySelector('[data-v712-save-notes]');
    if(noteSave)noteSave.onclick=()=>{const t=record(key);if(!t||t.status==='Archived')return;t.notes=root.querySelector('[data-v712-notes]').value;save();api.refresh?.();root.querySelector('[data-v712-note-status]').textContent='Saved';};
    const add=root.querySelector('[data-v712-add]');
    if(add)add.onsubmit=e=>{e.preventDefault();const t=record(key),value=add.querySelector('input').value.trim();if(!t||t.status==='Archived'||!value)return;t.checklist=Array.isArray(t.checklist)?t.checklist:[];t.checklist.push({id:'sub-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),text:value.slice(0,240),done:false});save();refreshPanel();root.querySelector('[data-v712-add] input')?.focus();};
    const attach=root.querySelector('[data-v712-attach]');
    if(attach)attach.onclick=()=>{close({skipFocus:true});openEditor('task',id);document.getElementById('editorAddAttachment')?.click();};
    root.querySelectorAll('[data-v638-step]').forEach(input=>input.onchange=()=>{
      const t=record(key);if(!t||t.status==='Archived'||!Array.isArray(t.checklist))return;
      const stepId=input.dataset.v638Step;
      const item=t.checklist.find((v,i)=>v&&typeof v==='object'&&String(v.id||i)===stepId);
      if(!item)return;
      item.done=input.checked;
      save(); // Native Life Hub cloud-sync; does not complete parent task.
      refreshPanel();
    });
  }
  function open(key,page,options={}){
    const t=record(key);
    if(!t)return false;
    if(close({skipFocus:true})===false)return true;
    if(!options.viewOnly&&!academic(t)&&t.status!=='Archived'&&['task','orgTask'].includes(source(key))){openEditor(source(key),idOf(key));window.LifeHubEditorsV797?.addTaskActions(key,page);return true;}
    current={key,page};
    lastFocus=document.activeElement;
    previousOverflow=document.body.style.overflow||'';
    document.body.style.overflow='hidden';
    const overlay=document.createElement('div');
    overlay.id='v638-details-backdrop';
    overlay.className='v638-backdrop';
    const panel=document.createElement('aside');
    panel.id='v638-task-details';
    panel.className='v638-panel';
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-labelledby','v638-title');
    overlay.appendChild(panel);
    overlay.addEventListener('mousedown',event=>{
      if(event.target===overlay)close();
    });
    document.body.appendChild(overlay);
    document.addEventListener('keydown',onKey);
    summary();
    panel.querySelector('[data-v638-close]')?.focus({preventScroll:true});
    return true;
  }
  function createAssignment(defaults={}){
    const draft={id:uid(),title:'',spaceId:'school',courseId:'',type:'Assignment',date:'',workDate:'',time:'',status:'Not Started',priority:'Should',effort:'Medium',minutes:30,gradeCategory:'',pointsEarned:'',pointsPossible:'',semester:'',completedAt:'',link:'',notes:'',checklist:[],attachments:[],...defaults,spaceId:'school'};
    if(!close({skipFocus:true}))return false;
    state.tasks.push(draft);
    const opened=open('task:'+draft.id,'school',{viewOnly:true});
    if(!opened){state.tasks=state.tasks.filter(x=>x.id!==draft.id);return false;}
    current.draftId=draft.id;
    const panel=document.getElementById('v638-task-details');
    // Preserve the editable title input; replacing the heading text destroys the form field.
    const titleInput=panel?.querySelector('[data-v717-field="title"]');
    if(titleInput)titleInput.setAttribute('placeholder','New assignment');
    const saveButton=panel?.querySelector('[data-v717-save]');
    if(saveButton)saveButton.textContent='Create assignment';
    const focusButton=panel?.querySelector('[data-v638-focus]');
    if(focusButton)focusButton.disabled=true;
    const attachButton=panel?.querySelector('[data-v717-attach]');
    if(attachButton)attachButton.disabled=true;
    return true;
  }
  window.LifeHubUnifiedDrawers={open,close,createAssignment,isOpen:()=>!!current,academic};
})();