/* Life Hub V6.4.2 — universal right-side editing.
 * Original openEditor, saveEditor, attachment handling and entity schemas remain
 * authoritative. Extra repeat controls enrich existing Personal records only.
 */
(function(){
 'use strict';
 if(window.__lhpUniversalV642||typeof openEditor!=='function')return;
 window.__lhpUniversalV642=true;
 const nativeOpen=openEditor;
 const back=()=>document.getElementById('editorBack');
 const form=()=>document.getElementById('editorForm');
 const PERSONAL=new Set(['personalAdmin','routine','goal','personalProject','personalList']);
 const labels={personalAdmin:'Life Admin',routine:'Habit / Routine',goal:'Goal',personalProject:'Personal Project',personalList:'List / Collection',org:'Organization',event:'Event',course:'Class',note:'Note',opportunity:'Opportunity',recipe:'Recipe',pantry:'Pantry Item',shopping:'Shopping Item',book:'Book',readingEntry:'Reading Entry',content:'Content Item',inbox:'Inbox Item',space:'Space'};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const el=(tag,cls)=>{const n=document.createElement(tag);n.className=cls||'';return n};
 const titleFor=kind=>labels[kind]||'Item';
 // Use the same reusable drawer for every entity, but never label an
 // Organization, Calendar or School record as a Personal-space item.
 function contextFor(kind,obj={}){
   if(PERSONAL.has(kind))return {name:'PERSONAL',description:'Make changes without leaving your Personal space.'};
   if(kind==='org'||(kind==='event'&&(obj.orgId||obj.spaceId==='organizations'||(typeof selectedSpace!=='undefined'&&selectedSpace==='organizations'))))
     return {name:'ORGANIZATIONS',description:kind==='org'?'Update your organization role, links and notes.':'Edit an organization meeting linked to your main calendar.'};
   if(kind==='event')return {name:'CALENDAR',description:'Update this event without leaving your calendar.'};
   if(kind==='course'||kind==='note')return {name:'SCHOOL',description:'Update this record in your School space.'};
   if(kind==='opportunity')return {name:'CAREER & WORK',description:'Update this opportunity in your professional space.'};
   if(['recipe','pantry','shopping'].includes(kind))return {name:'KITCHEN',description:'Make changes to your saved kitchen item.'};
   if(['book','readingEntry'].includes(kind))return {name:'READING',description:'Update your reading library.'};
   if(kind==='content')return {name:'CONTENT',description:'Update this content item.'};
   if(kind==='inbox')return {name:'INBOX',description:'Process this capture without leaving your inbox.'};
   if(kind==='space')return {name:'SPACES',description:'Customize this Space.'};
   return {name:'LIFE HUB',description:'Update this saved record.'};
 }
 let currentKind=null,initialValues='',originalSubmit=null,returnFocus=null,initialDue='',originalRule=null;
 function fieldsSignature(){
   const root=back();if(!root)return'';
   return JSON.stringify({fields:[...root.querySelectorAll('#editorForm input,#editorForm select,#editorForm textarea')].map(x=>[x.dataset.field||x.dataset.lhpRecur||x.name||'',x.type==='checkbox'?x.checked:x.value]),checklist:editorCtx?.obj?.checklist||[],attachments:editorCtx?.obj?.attachments||[]});
 }
 function remember(){initialValues=fieldsSignature()}
 function isDirty(){return initialValues!==fieldsSignature()}
 function confirmClose(){
   if(back()?.classList.contains('lhk-recipe-editor')&&window.LifeHubKitchenV647?.recipeEditorCanClose)return window.LifeHubKitchenV647.recipeEditorCanClose();
   if(currentKind&&!back()?.classList.contains('show'))return true;
   return !isDirty()||confirm('Discard your unsaved changes? Your saved item will stay unchanged.');
 }
 function resetLayout(){
   const root=back(),f=form();if(!root||!f)return;
   const wrap=f.querySelector('.lhp-universal-scroll'),fields=document.getElementById('editorFields'),files=document.getElementById('editorAttachments');
   if(wrap){if(fields)f.insertBefore(fields,wrap);if(files)f.insertBefore(files,wrap);wrap.remove();}
   root.classList.remove('lhp-universal-editor');
   root.removeAttribute('data-lhp-universal-kind');
   f.querySelector('.lhp-editor-recurring')?.remove();
   fields?.classList.remove('lhp-universal-fields');
   const header=root.querySelector(':scope > .modal')?.querySelector(':scope > .row.between');
   header?.classList.remove('lhp-universal-heading');
   const footer=f.querySelector('.lhp-universal-footer');
   footer?.classList.remove('lhp-universal-footer');
   if(footer)footer.style.marginTop='16px';
   root.querySelector('.lhp-universal-subtitle')?.remove();
   currentKind=null;
 }
 function row(container,name,content){
   const n=el('label','lhp-recur-field');n.innerHTML='<span>'+esc(name)+'</span>'+content;container.appendChild(n);return n;
 }
 function repeatSection(kind,obj){
   const Rec=window.LifeHubRecurrence,rule=Rec?.ruleFor(obj,kind)||null;
   const existingLabel=kind==='routine'?obj.frequency:obj.recurrence;
   const unresolved=Rec?.unresolved(obj,kind)||false;
   const section=el('section','lhp-editor-recurring');
   section.innerHTML='<h3>↻ Repeat settings</h3><p>One item connects Life Admin, Routines & Recurring, Today and Calendar.</p>'+
    (unresolved?'<p class="lhp-legacy-warning">This existing repeat label needs review: <strong>'+esc(existingLabel)+'</strong>. Nothing will be automatically rescheduled until you confirm a repeat rule.</p>':'');
   const toggles=el('div','lhp-rec-switches');section.appendChild(toggles);
   toggles.innerHTML='<label class="lhp-rec-toggle"><span><strong>Repeat this item</strong><small>Keep one master record and a separate completion history.</small></span>'+
     '<input type="checkbox" data-lhp-recur="enabled" '+(kind==='routine'||!!rule?'checked':'')+'></label>';
   const controls=el('div','lhp-recur-controls');section.appendChild(controls);
   const interval=rule?.interval||1,unit=rule?.unit|| (kind==='routine'?'week':'month'),method=rule?.method||'fixed';
   const intervalLine=el('div','lhp-recur-duo');controls.appendChild(intervalLine);
   row(intervalLine,'Repeat every','<input type="number" min="1" max="365" step="1" data-lhp-recur="interval" value="'+interval+'">');
   row(intervalLine,'Interval','<select data-lhp-recur="unit">'+['day','week','month','year'].map(u=>'<option value="'+u+'" '+(u===unit?'selected':'')+'>'+u[0].toUpperCase()+u.slice(1)+'(s)</option>').join('')+'</select>');
   row(controls,'Scheduling method','<select data-lhp-recur="method"><option value="fixed" '+(method==='fixed'?'selected':'')+'>Fixed calendar schedule</option><option value="after" '+(method==='after'?'selected':'')+'>Interval after completion</option></select>');
   const savedDate=rule?.anchorDate||(kind==='routine'?obj.nextDue:obj.dueDate)||'';
   row(controls,'First scheduled due date / original anchor','<input type="date" data-lhp-recur="anchorDate" value="'+esc(savedDate)+'">');
   controls.innerHTML+='<p class="lhp-recur-help" data-lhp-recur-preview>Fixed dates do not drift when you finish early or late.</p>';
   controls.innerHTML+='<label class="lhp-rec-toggle"><span><strong>Show in Today</strong><small>Display when this occurrence is due or overdue.</small></span>'+
     '<input type="checkbox" data-lhp-recur="showToday" '+(rule?rule.showToday!==false:kind==='routine'?'checked':'checked')+'></label>'+
     '<label class="lhp-rec-toggle"><span><strong>Ask for completion details</strong><small>Habits default to one-click. Life Admin can include notes and proof.</small></span>'+
     '<input type="checkbox" data-lhp-recur="askDetails" '+(rule?rule.askDetails:kind==='personalAdmin'?'checked':'')+'></label>'+
     '<label class="lhp-rec-toggle"><span><strong>Pause recurrence</strong><small>Hide future occurrences without deleting your history.</small></span>'+
     '<input type="checkbox" data-lhp-recur="paused" '+(rule?.paused?'checked':'')+'></label>';
   const enabled=section.querySelector('[data-lhp-recur="enabled"]');
   const refresh=()=>{
     controls.hidden=!enabled.checked;
     const current=section.querySelector('[data-lhp-recur="method"]').value;
     section.querySelector('[data-lhp-recur-preview]').textContent=current==='fixed'
       ?'Next due follows the calendar anchor, including the last valid day of short months.'
       :'Next due is calculated from the day you actually finish the occurrence.';
   };
   section.addEventListener('change',refresh);refresh();
   originalRule=rule;initialDue=kind==='routine'?obj.nextDue||'':obj.dueDate||'';
   return section;
 }
 function syncRepeat(kind,context){
   if(!PERSONAL.has(kind)||!['routine','personalAdmin'].includes(kind))return true;
   const root=back(),query=name=>root.querySelector('[data-lhp-recur="'+name+'"]');
   const obj=context?.obj;if(!obj)return true;
   const enabled=query('enabled')?.checked;
   if(!enabled){
     // Unknown legacy labels are review-only: editing an unrelated field must
     // never silently disable or reinterpret a saved recurrence string.
     if(obj.recurrenceRule||!String(kind==='routine'?obj.frequency:obj.recurrence||'').trim())
       obj.recurrenceRule={...(obj.recurrenceRule||{}),enabled:false};
     return true;
   }
   const interval=Number(query('interval')?.value),unit=query('unit')?.value,method=query('method')?.value,anchorDate=query('anchorDate')?.value;
   if(!Number.isInteger(interval)||interval<1||interval>365||!['day','week','month','year'].includes(unit)||
      !window.LifeHubRecurrence?.validDate(anchorDate)){
     alert('Choose a valid interval and first due date before saving the repeat schedule.');return false;
   }
   const oldRule=obj.recurrenceRule;
   const recordDateInput=root.querySelector('[data-field="'+(kind==='routine'?'nextDue':'dueDate')+'"]');
   const dueDate=recordDateInput?.value||anchorDate;
   const anchor=oldRule?.anchorDate&&recordDateInput?.value===initialDue&&query('anchorDate')?.value===oldRule.anchorDate
     ?oldRule.anchorDate:anchorDate;
   obj.recurrenceRule={enabled:true,interval,unit,method,anchorDate:anchor,anchorDay:Number(anchor.slice(8)),
     showToday:query('showToday').checked,askDetails:query('askDetails').checked,paused:query('paused').checked,source:'saved'};
   if(kind==='routine'){
     const f=root.querySelector('[data-field="frequency"]');
     const key=interval+' '+unit;
     const legacy={'1 day':'Daily','1 week':'Weekly','2 week':'Biweekly','1 month':'Monthly',
       '3 month':'Quarterly','6 week':'Every 6 weeks','6 month':'Every 6 months','1 year':'Yearly'}[key]||'Custom';
     if(f)f.value=legacy;
     if(recordDateInput&&!recordDateInput.value)recordDateInput.value=dueDate;
     const todayField=root.querySelector('[data-field="showToday"]');if(todayField)todayField.checked=query('showToday').checked;
   }else{
     const legacy=root.querySelector('[data-field="recurrence"]');
     if(legacy)legacy.value=interval===1?({day:'Daily',week:'Weekly',month:'Monthly',year:'Yearly'}[unit]):'Every '+interval+' '+unit+(interval===1?'':'s');
     if(recordDateInput&&!recordDateInput.value)recordDateInput.value=dueDate;
   }
   return true;
 }
 function decorate(kind){
   const root=back(),f=form(),modal=root?.querySelector(':scope > .modal'),fields=document.getElementById('editorFields'),files=document.getElementById('editorAttachments');
   if(!root||!f||!fields||!files||!root.classList.contains('show'))return;
   root.classList.add('lhp-universal-editor');root.dataset.lhpUniversalKind=kind;currentKind=kind;
   const accent=state?.settings?.personalAppearance?.accent||state?.settings?.appearance?.accent||'#8d72b2';
   root.style.setProperty('--lhp-edit-accent',/^#[a-f0-9]{6}$/i.test(accent)?accent:'#8d72b2');
   const header=modal.querySelector(':scope > .row.between');
   header.classList.add('lhp-universal-heading');
   const eyebrow=header.querySelector('#editorEyebrow'),title=header.querySelector('#editorTitle');
   const obj=editorCtx?.obj||{},context=contextFor(kind,obj),label=titleFor(kind);
   const savedName=String(kind==='org'?obj.name:(obj.title||obj.name||'')).trim();
   if(eyebrow)eyebrow.textContent=context.name+' · '+(editorCtx?.isNew?'CREATE':'EDIT')+' '+label.toUpperCase();
   if(title)title.textContent=editorCtx?.isNew?'New '+label:(savedName||'Edit '+label);
   const note=el('p','lhp-universal-subtitle');note.textContent=context.description;
   title?.insertAdjacentElement('afterend',note);
   const scroll=el('div','lhp-universal-scroll');f.insertBefore(scroll,fields);
   scroll.appendChild(fields);
   scroll.appendChild(files);
   fields.classList.add('lhp-universal-fields');
   // Preserve every original field and its data-field key; only presentation changes.
   if(kind==='routine'||kind==='personalAdmin'){
     const repeat=repeatSection(kind,editorCtx?.obj||{});scroll.insertBefore(repeat,files);
     const legacy=fields.querySelector('[data-field="'+(kind==='routine'?'frequency':'recurrence')+'"]');
     if(legacy)legacy.closest('.field').classList.add('lhp-legacy-field-hidden');
   }
   const footer=Array.from(f.children).find(n=>n.classList?.contains('row')&&n.classList.contains('between'));
   footer?.classList.add('lhp-universal-footer');
   // The Save/Cancel action row must always be a direct child of the form,
   // outside the scrolling body, so it remains reachable on short screens.
   if(footer&&footer.parentNode!==f)f.appendChild(footer);
   const save=footer?.querySelector('button.btn.primary');if(save)save.textContent=editorCtx?.isNew?'Create item':'Save changes';
   fields.querySelector('[data-field="title"]')?.focus({preventScroll:true});
   remember();
 }
 openEditor=function(kind,id=null,defaults={}){
   if(back()?.classList.contains('show')&&currentKind&&!confirmClose())return;
   resetLayout();
   returnFocus=document.activeElement;
   const value=nativeOpen(kind,id,defaults);
   if(kind==='task'||kind==='orgTask'){
     const color=state?.settings?.personalAppearance?.accent;
     if(kind==='task'&&(defaults?.spaceId==='personal'||editorCtx?.obj?.spaceId==='personal')&&color)back()?.style.setProperty('--lhh-editor-accent',color);
     currentKind=kind;remember();return value;
   }
   decorate(kind);
   return value;
 };
 const f=form();
 if(f){
   originalSubmit=f.onsubmit;
   f.onsubmit=function(e){
     if(currentKind&&!syncRepeat(currentKind,editorCtx)){e.preventDefault();return false}
     const result=originalSubmit?originalSubmit.call(this,e):true;
     if(!back()?.classList.contains('show'))currentKind=null;
     return result;
   };
 }
 document.addEventListener('click',e=>{
   if(!back()?.classList.contains('show')||(!back()?.classList.contains('lhp-universal-editor')&&!back()?.classList.contains('lhh-task-editor')))return;
   const target=e.target;
   if(target===back()||target.closest?.('[data-close="editorBack"]')){
     if(!confirmClose()){e.preventDefault();e.stopImmediatePropagation();return}
     currentKind=null;
   }
 },true);
 document.addEventListener('keydown',e=>{
   if(document.getElementById('attachmentBack')?.classList.contains('show'))return;
   if(e.key!=='Escape'||!back()?.classList.contains('show')||(!back()?.classList.contains('lhp-universal-editor')&&!back()?.classList.contains('lhh-task-editor')))return;
   e.preventDefault();e.stopImmediatePropagation();
   if(confirmClose()){back().classList.remove('show');returnFocus?.focus?.();currentKind=null}
 },true);
 window.LifeHubUniversalEditorV642={isDirty,resetLayout,confirmClose,contextFor,remember};
})();
