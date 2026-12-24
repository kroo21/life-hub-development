/* Phase 3B task editor: Figma 389:39, 389:338, 389:478, 389:611.
   Keep native form controls, serializer, record identifiers and cloud save. */
(function(){
'use strict';
const root=document.getElementById('editorBack'),form=document.getElementById('editorForm');
if(!root||!form||typeof openEditor!=='function')return;
const $=s=>root.querySelector(s), make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const button=(label,fn)=>{const b=make('button','btn lh798-ghost',label);b.type='button';b.onclick=fn;return b};
const help=text=>make('p','lh798-help',text);
function card(title,description){const n=make('section','v718-card lh798-card');n.append(make('h3','',title));if(description)n.append(help(description));return n}
function disclose(title,...nodes){const n=make('details','lh798-disclosure');n.append(make('summary','',title),...nodes.filter(Boolean));return n}
function pair(...nodes){const n=make('div','lh798-pair');n.append(...nodes.filter(Boolean));return n}
function labelField(name,label,type,value){const n=make('div','field');const l=make('label','',label),i=make('input');i.type=type;i.dataset.field=name;i.value=value??'';i.id='lh798-'+name;l.htmlFor=i.id;n.append(l,i);return n}
function numeric(n,min=0,max=1440){const i=n?.querySelector('input');if(i){i.min=String(min);i.max=String(max);i.step='1';}return n}
function layout(kind){
 const ctx=editorCtx,obj=ctx.obj,fields=document.getElementById('editorFields'),files=document.getElementById('editorAttachments');
 if(!fields||!files||!root.classList.contains('show'))return;
 root.classList.add('lh798-task','v718-direct');
 root.classList.toggle('lh798-quick',!!ctx.isNew);
 // Detached nested arrays; native link add/remove must never mutate the live record before Save.
 obj.attachments=Array.isArray(obj.attachments)?obj.attachments.map(a=>({...a})):[];
 obj.checklist=Array.isArray(obj.checklist)?obj.checklist.map(a=>a&&typeof a==='object'?{...a}:a):[];
 obj.assignmentReminders=Array.isArray(obj.assignmentReminders)?obj.assignmentReminders.map(a=>({...a})):[];
 const oldChecks=document.getElementById('lhh-editor-checklist');oldChecks?.remove();
 const reminder=fields.querySelector('.editorReminderBox');
 const entries=new Map();for(const input of fields.querySelectorAll('[data-field]')){const f=input.closest('.field');if(f&&!entries.has(input.dataset.field))entries.set(input.dataset.field,f);if(input.tagName==='SELECT'&&obj[input.dataset.field]!=null&&obj[input.dataset.field]!==''&&!Array.from(input.options).some(o=>o.value===String(obj[input.dataset.field]))){const o=make('option','',String(obj[input.dataset.field]));o.value=String(obj[input.dataset.field]);input.append(o);input.value=o.value;}}
 const take=(key,label)=>{const n=entries.get(key);entries.delete(key);if(n&&label){const l=n.querySelector('label');if(l)l.textContent=label}return n};
 const title=take('title'),date=take('date',ctx.isNew?'Deadline (optional)':'Due date'),time=take('time','Due time'),space=take('spaceId','Space'),course=take('courseId','Course (if applicable)'),organization=take('orgId','Organization');
 const notes=take('notes','Notes'),status=take('status'),priority=take('priority'),estimate=numeric(take('minutes','Task estimate (min)')||labelField('minutes','Task estimate (min)','number',obj.minutes??30)),type=take('type');
 const workDate=take('workDate')||labelField('workDate','Work date','date',obj.workDate),start=take('workStart')||labelField('workStart','Start time','time',obj.workStart),duration=numeric(take('workDuration')||labelField('workDuration','Duration (min)','number',obj.workDuration),5,720);
 const plan=card('Planned work','Your work session, separate from the deadline.');plan.append(pair(workDate,start,duration));
 const deadline=card('Deadline','When the task must be completed.');deadline.append(pair(date,time));
 const description=card('Description');if(obj.source==='Canvas'){description.append(help('Canvas instructions are source-managed. Your notes remain editable.'));const instructions=make('div','lh798-canvas-instructions',obj.canvasDescription||'No Canvas instructions available.');description.append(instructions);const href=typeof safeUrl==='function'?safeUrl(obj.link):'';if(href){const a=make('a','lh798-ghost','Open in Canvas');a.href=href;a.target='_blank';a.rel='noopener noreferrer';description.append(a)}}if(notes)description.append(notes);
 const details=card('Task details');details.append(...[status,priority,estimate,type].filter(Boolean));
 if(priority){const select=priority.querySelector('select');if(select){if(obj.priority&&!Array.from(select.options).some(o=>o.value===obj.priority)){const legacy=make('option','',obj.priority);legacy.value=obj.priority;select.append(legacy);select.value=obj.priority;}const radios=make('div','lh798-radio');select.hidden=true;for(const o of select.options){const l=make('label'),i=make('input');i.type='radio';i.name='lh798-priority';i.value=o.value;i.checked=select.value===o.value;i.disabled=select.disabled;i.onchange=()=>{if(i.checked){select.value=i.value;select.dispatchEvent(new Event('change',{bubbles:true}))}};l.append(i,document.createTextNode(o.textContent));radios.append(l)}priority.append(radios)}}
 const linked=card('Linked workspace');linked.append(...[space,course,organization].filter(Boolean));
 for(const f of [space,course,organization]){const s=f?.querySelector('select');if(!s||s.disabled)continue;const search=make('input','lh798-search');search.type='search';search.placeholder='Search options';search.setAttribute('aria-label','Search '+f.querySelector('label').textContent);search.oninput=()=>{const q=search.value.trim().toLowerCase();for(const o of s.options)o.hidden=!o.selected&&!o.textContent.toLowerCase().includes(q)};f.append(search)}
 const subs=card('Subtasks');const list=make('div','lh798-subtasks');subs.append(list);
 function draw(){
  list.replaceChildren();const steps=obj.checklist.filter(x=>x&&typeof x==='object'),done=steps.filter(x=>x.done).length;
  if(steps.length){list.append(help(done+' of '+steps.length+' completed'));const p=make('progress');p.max=steps.length;p.value=done;p.setAttribute('aria-label','Subtask completion');list.append(p)}
  for(const item of steps){const row=make('div','lh798-step');const check=make('input');check.type='checkbox';check.checked=!!item.done;check.setAttribute('aria-label','Complete '+(item.text||item.title||'subtask'));check.onchange=()=>{item.done=check.checked;draw()};
   const edit=make('input');edit.type='text';edit.maxLength=240;edit.value=item.text||item.title||'';edit.setAttribute('aria-label','Subtask text');edit.onchange=()=>{if(edit.value.trim())item.text=edit.value.trim();else edit.value=item.text||item.title||''};
   const menu=make('details','lh798-step-menu');const summary=make('summary','','More');summary.setAttribute('aria-label','Subtask actions');menu.append(summary);
   const move=d=>{const i=obj.checklist.indexOf(item),j=i+d;if(j>=0&&j<obj.checklist.length){[obj.checklist[i],obj.checklist[j]]=[obj.checklist[j],obj.checklist[i]];draw()}};
   menu.append(button('Move up',()=>move(-1)),button('Move down',()=>move(1)),button('Remove',()=>{if(confirm('Remove this subtask?')){obj.checklist.splice(obj.checklist.indexOf(item),1);draw()}}));row.append(check,edit,menu);list.append(row);
  }
  const add=make('input');add.type='text';add.placeholder='New subtask';add.setAttribute('aria-label','New subtask');add.maxLength=240;
  const addStep=()=>{if(!add.value.trim())return;obj.checklist.push({id:'sub-'+uid(),text:add.value.trim(),done:false});draw();list.querySelector('[aria-label="New subtask"]')?.focus()};
  add.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addStep()}};list.append(pair(add,button('+ Add subtask',addStep)));
 }
 draw();
 const attachments=card('Attachments');attachments.append(files);
 const advanced=card('Advanced settings'),other=make('div'),grades=make('div');
 for(const k of ['gradeCategory','pointsEarned','pointsPossible']){const f=take(k);if(f)grades.append(f)}
 for(const k of ['link','effort','semester']){const f=take(k);if(f)other.append(f)}
 for(const n of entries.values())other.append(n);
 if(reminder){const custom=make('div','lh798-reminders');const records=make('div');custom.append(records);
  const anchor=make('select');for(const [v,l] of [['due','Before due date'],['work','Before work date'],['custom','Custom date']]){const o=make('option','',l);o.value=v;anchor.append(o)}anchor.setAttribute('aria-label','Reminder reference');
  const days=make('input');days.type='number';days.min='0';days.max='365';days.step='1';days.value='1';days.setAttribute('aria-label','Days before');
  const rd=make('input');rd.type='date';rd.setAttribute('aria-label','Reminder date');const rt=make('input');rt.type='time';rt.value='09:00';rt.setAttribute('aria-label','Reminder time');
  let edit=-1;const sync=()=>{days.hidden=anchor.value==='custom';rd.hidden=anchor.value!=='custom'};anchor.onchange=sync;sync();
  const error=make('p','lh797-error');error.setAttribute('role','alert');
  function drawRem(){records.replaceChildren();for(const [i,r] of obj.assignmentReminders.entries()){const row=make('div','lh798-step');row.append(make('span','',r.anchor==='custom'?r.date+' · '+r.time:r.days+' day(s) before '+(r.anchor==='work'?'work':'due')+' · '+r.time),button('Edit',()=>{edit=i;anchor.value=r.anchor;days.value=r.days??0;rd.value=r.date||'';rt.value=r.time||'';sync()}),button('Remove',()=>{obj.assignmentReminders.splice(i,1);edit=-1;drawRem()}));records.append(row)}}
  const add=button('Add / update reminder',()=>{if(!rt.value||(anchor.value==='custom'?!rd.value:!days.checkValidity()||days.value==='')){error.textContent='Enter a valid date or offset and time.';return}const mode=reminder.querySelector('#editorReminderMode');if(mode){mode.value='custom';mode.dispatchEvent(new Event('change',{bubbles:true}))}const r={id:edit<0?uid():obj.assignmentReminders[edit].id,anchor:anchor.value,days:Number(days.value),date:rd.value,time:rt.value};if(edit<0)obj.assignmentReminders.push(r);else obj.assignmentReminders[edit]=r;edit=-1;error.textContent='';drawRem()});
  custom.append(anchor,pair(days,rd,rt),add,error);drawRem();reminder.append(custom);
  const mode=reminder.querySelector('#editorReminderMode');const update=()=>custom.hidden=mode?.value!=='custom';mode?.addEventListener('change',update);update();
  advanced.append(disclose('Reminders',reminder));
 }
 if(other.childElementCount)advanced.append(disclose('Links and additional details',other));
 if(grades.childElementCount){const g=disclose('Grades and academic details',grades);g.open=!!obj.courseId;advanced.append(g)}
 const retained=Array.from(fields.querySelectorAll('[data-field]')).filter(n=>!n.closest('.field')&&!reminder?.contains(n));
 const layout=make('div','lh798-layout v718-grid');fields.replaceChildren();
 if(ctx.isNew){
  const h=document.getElementById('editorTitle');h.textContent='New task';h.classList.remove('v718-title-placeholder');h.classList.add('lh798-create-title');
  if(title){title.classList.remove('v718-title-field');title.querySelector('label').textContent='Task title *';title.querySelector('input').placeholder='What do you need to do?';layout.append(title)}
  layout.append(...[space,organization,course,date].filter(Boolean),help('Only the task title is required. You can add a deadline or plan later.'));
  const work=disclose('Add a work plan',plan);work.open=!!obj.workDate;
  const more=disclose('More details',details,description,subs,attachments,advanced,time);layout.append(work,more);
 }else{
  if(title){title.classList.add('v718-title-field');fields.append(title)}
  layout.append(deadline,plan,description,details,subs,linked,attachments,advanced);
 }
 fields.append(layout,...retained);
 // Native serializer accepts added data-field keys; start/duration are existing planner keys.
 const scheduleError=make('p','lh797-error');scheduleError.setAttribute('role','alert');plan.append(scheduleError);
 const validate=()=>{const d=workDate.querySelector('input'),s=start.querySelector('input'),n=duration.querySelector('input');let msg='';if((s.value||n.value)&&!d.value)msg='Choose a work date for this session.';else if(s.value&&!n.value)msg='Enter the planned session duration.';else if(s.value&&n.value){const [h,m]=s.value.split(':').map(Number);if(h*60+m+Number(n.value)>1440)msg='The session must end before midnight.'}s.setCustomValidity(msg);scheduleError.textContent=msg;if(msg)plan.closest('details')?.setAttribute('open','');};
 for(const f of [workDate,start,duration])f.querySelector('input').addEventListener('input',validate);
 validate();root.dataset.lh798Kind=kind;
 const reminderSignature=make('input');reminderSignature.type='hidden';reminderSignature.name='lh798-reminder-signature';reminderSignature.value=JSON.stringify(obj.assignmentReminders);fields.append(reminderSignature);
 const syncReminderSignature=()=>{reminderSignature.value=JSON.stringify(obj.assignmentReminders)};
 advanced.addEventListener('click',syncReminderSignature);advanced.addEventListener('change',syncReminderSignature);
 if(obj.source==='Canvas'){for(const key of ['title','date','time','link','courseId']){const n=fields.querySelector('[data-field="'+key+'"]');if(n){n.disabled=true;n.title='Controlled by Canvas sync'}}}

 // Keep legacy stored files intact on Cancel; unlink only from the draft.
 const decorateAttachments=()=>{const add=files.querySelector('#editorAddAttachment');if(add&&add.textContent!=='+ Add attachment link')add.textContent='+ Add attachment link';for(const b of files.querySelectorAll('[data-editor-remove-attachment]')){b.onclick=()=>{if(confirm('Remove this attachment from the task when you save? The original file or share link will not be deleted.')){obj.attachments=obj.attachments.filter(a=>String(a.id)!==b.dataset.editorRemoveAttachment);renderEditorAttachments();decorateAttachments()}}}};
 decorateAttachments();const observer=new MutationObserver(decorateAttachments);observer.observe(files,{childList:true,subtree:true});const stop=new MutationObserver(()=>{if(!root.classList.contains('show')||editorCtx!==ctx){observer.disconnect();stop.disconnect()}});stop.observe(root,{attributes:true,attributeFilter:['class']});
 window.LifeHubUniversalEditorV642?.remember?.();
}
const native=openEditor;
openEditor=function(kind,id=null,defaults={}){const prior=editorCtx;const result=native(kind,id,defaults);if(editorCtx===prior)return result;root.classList.remove('lh798-task','lh798-quick');delete root.dataset.lh798Kind;document.getElementById('editorTitle')?.classList.remove('lh798-create-title');if(['task','orgTask'].includes(kind))layout(kind);return result};
 // Keep custom reminders in the native dirty signature even when inputs are reset.
 window.LifeHubTaskEditorsV798={active:()=>root.classList.contains('lh798-task')};
 form.addEventListener('submit',e=>{
  if(!root.classList.contains('lh798-task')||!editorCtx?.obj)return;
  const ctx=editorCtx,fields=document.getElementById('editorFields'),live=ctx.isNew?null:entityArray(ctx.kind).find(x=>x.id===ctx.id);
  if(!ctx.isNew&&(!live||live.status==='Archived')){e.preventDefault();e.stopImmediatePropagation();alert('This task is no longer editable. Close the editor and reopen it.');return;}
  const earned=fields.querySelector('[data-field="pointsEarned"]'),possible=fields.querySelector('[data-field="pointsPossible"]');
  if(earned?.value!==undefined&&earned.value!==''&&!(Number(possible?.value)>0)){e.preventDefault();e.stopImmediatePropagation();possible.closest('details')?.setAttribute('open','');possible.setCustomValidity('Enter positive points possible.');possible.reportValidity();possible.addEventListener('input',()=>possible.setCustomValidity(''),{once:true});return;}
  if(live?.source==='Canvas')for(const k of Object.keys(live))if(['title','date','time','link','courseId','source','type'].includes(k)||k.startsWith('canvas'))ctx.obj[k]=live[k];
 },true);
 // Subtask and attachment changes already participate in the native signature.
 // Expand disclosure before native invalid reporting.
 document.addEventListener('invalid',e=>{if(e.target.closest('#editorBack.lh798-task')){let p=e.target.parentElement;while(p&&p!==root){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement}}},true);
})();
