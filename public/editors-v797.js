/* Phase 3A: direct-edit presentation on the native record forms. No replacement of
   entity serializers, source restrictions, uploads, recurrence or save handlers. */
(function(){
'use strict';
const root=document.getElementById('editorBack'),form=document.getElementById('editorForm');
if(!root||!form||typeof openEditor!=='function')return;
const native=openEditor;
if(typeof FIELD_DEFS!=='undefined'&&Array.isArray(FIELD_DEFS.course)&&!FIELD_DEFS.course.some(f=>f[0]==='credits'))FIELD_DEFS.course.push(['credits','Credits','number']);
const known=new WeakMap();
let serial=0,taskMenu=null;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:'';
function fieldLabel(control,field){
 const labels=control.labels;
 if(labels?.length)return labels[0];
 return field?.querySelector(':scope > label, :scope > span, :scope > small');
}
function annotate(container){
 for(const n of container.querySelectorAll('input:not([type=hidden]),select,textarea')){
  if(n.type==='file'||n.type==='button'||n.type==='submit')continue;
  const field=n.closest('.field,.lhcw-field,.v717-field,.v715-field,label');
  if(!field)continue;
  const label=fieldLabel(n,field);
  if(label&&label.tagName==='LABEL'&&!label.contains(n)){if(!n.id)n.id='lh797-field-'+(++serial);label.htmlFor=n.id;}
  if(!n.getAttribute('aria-label')&&label&&!n.labels?.length)n.setAttribute('aria-label',label.textContent.trim());
  if(n.required&&!n.disabled&&label&&!label.querySelector('.lh797-required')){
   const star=el('span','lh797-required',' *');star.setAttribute('aria-hidden','true');
   // Labels that wrap controls need the marker before the control, not after it.
   if(label.contains(n))label.insertBefore(star,n.parentNode===label?n:null);else label.append(star);
  }
  if(n.disabled&&/canvas|sync|source/i.test(n.title||''))n.setAttribute('aria-description',n.title);
 }
}
function clearError(n){const m=known.get(n);if(!m)return;m.remove();known.delete(n);n.removeAttribute('aria-invalid');const ids=(n.getAttribute('aria-describedby')||'').split(/\s+/).filter(x=>x&&x!==m.id);if(ids.length)n.setAttribute('aria-describedby',ids.join(' '));else n.removeAttribute('aria-describedby');}
function validation(event){
 const n=event.target,field=n.closest?.('.field,.lhcw-field,.v717-field,.v715-field,label');if(!field)return;
 clearError(n);const m=el('span','lh797-error',n.validity?.valueMissing?'This field is required.':n.validationMessage||'Enter a valid value.');m.id='lh797-error-'+(++serial);m.setAttribute('role','alert');field.append(m);n.setAttribute('aria-invalid','true');n.setAttribute('aria-describedby',[n.getAttribute('aria-describedby'),m.id].filter(Boolean).join(' '));known.set(n,m);
}
function decorate(){
 if(!root.classList.contains('show'))return;
 const ctx=editorCtx||{},obj=ctx.obj||{},kind=ctx.kind;
 if(!kind)return;
 root.classList.add('lh797-editor');root.dataset.lh797Kind=kind;root.classList.toggle('lh797-new',!!ctx.isNew);
 const modal=root.querySelector(':scope > .modal'),head=modal?.querySelector(':scope > .row.between'),fields=document.getElementById('editorFields');
 if(!modal||!head||!fields)return;
 modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
 modal.setAttribute('aria-label',(ctx.isNew?'Create ':'Edit ')+kind);
 const name=fields.querySelector('[data-field="title"],[data-field="name"]');
 if(name){name.setAttribute('aria-label','Record title');if(!ctx.isNew&&name.value)modal.setAttribute('aria-label',name.value);}
 const eyebrow=document.getElementById('editorEyebrow'),course=(state.courses||[]).find(c=>c.id===(kind==='course'?obj.id:obj.courseId)),space=(state.spaces||[]).find(s=>s.id===obj.spaceId);
 if(eyebrow&&kind==='course'&&obj.code)eyebrow.textContent=obj.code;
 else if(eyebrow&&space&&!ctx.isNew)eyebrow.textContent=space.name+' · '+(kind==='orgTask'?'Organization task':kind==='task'?'Task':kind);
 const accent=hex(course?.color)||hex(course?.coverA)||hex(space?.color)||hex(root.style.getPropertyValue('--v718-accent'))||hex(root.style.getPropertyValue('--lhk-direct-accent'))||hex(root.style.getPropertyValue('--lhh-editor-accent'));
 if(accent)root.style.setProperty('--lh797-accent',accent);else root.style.removeProperty('--lh797-accent');
 const close=head.querySelector('[data-close="editorBack"]');if(close){close.type='button';close.textContent='Close';close.setAttribute('aria-label','Close editor');}
 const footer=form.querySelector(':scope > .row.between');
 if(footer){footer.classList.add('lh797-actions');const save=footer.querySelector('.btn.primary');if(save&&!save.disabled)save.textContent=ctx.isNew?'Create':'Save changes';const del=footer.querySelector('#editorDelete');if(del)del.textContent='Delete';}
 // Restore the original nodes to their own existing layout; no controls cloned.
 if(kind==='recipe'){
   const cover=fields.querySelector('.lhk-cover-editor'),right=fields.querySelector('.lhk720-grid>.lhk720-column:nth-child(2)');
   if(cover&&right&&cover.parentNode!==right){const section=el('section','lhk720-card lh797-photo-card');section.append(el('h3','','Recipe photo'),cover);right.prepend(section);}
   // All sections remain accessible on wide screens; mobile retains existing tab workflow.
   const tabs=fields.querySelector('.k721-workspace-tabs');if(tabs)tabs.classList.add('lh797-recipe-tabs');
 }
 if(kind==='readingEntry'&&!fields.querySelector('.lh808-entry-context')){
   const context=el('section','lh808-entry-context surface card'),title=el('h3','','Selected book'),info=el('div','lh808-entry-book'),name=el('strong'),meta=el('small','muted'),progress=el('div','progress'),fill=el('span');
   progress.append(fill);info.append(name,meta,progress,el('p','small muted','Your diary entry stays linked to this book. Page logging is separate.'));context.append(title,info);
   const book=fields.querySelector('[data-field="bookId"]'),update=()=>{const b=(state.books||[]).find(x=>String(x.id)===String(book?.value));name.textContent=b?.title||'Choose a book';const pages=Number(b?.pages)||0,pos=Number(b?.currentPage)||0;meta.textContent=b?[b.author,pos+(pages?' / '+pages:'')+' pages'].filter(Boolean).join(' · '):'Select a book from your library.';fill.style.width=pages?Math.max(0,Math.min(100,pos/pages*100))+'%':'0%';progress.hidden=!pages};book?.addEventListener('change',update);const column=el('div','lh808-entry-fields');const original=[...fields.children];column.append(...original);fields.append(column,context);fields.classList.add('lh808-entry-layout');update();
 }else if(kind!=='readingEntry')fields.classList.remove('lh808-entry-layout');
 if(kind==='course'){const credits=fields.querySelector('[data-field=credits]');if(credits){credits.min='0.01';credits.step='any';}const target=fields.querySelector('[data-field=targetGrade]');if(target){target.min='0';target.max='100';target.step='any';}}
 annotate(root);window.LifeHubUniversalEditorV642?.remember?.();
}
function cleanup(){
 taskMenu?.remove();taskMenu=null;
 root.classList.remove('lh797-editor','lh797-new');delete root.dataset.lh797Kind;
}
openEditor=function(kind,id=null,defaults={}){
 const prior=editorCtx;const result=native(kind,id,defaults);
 if(editorCtx!==prior&&root.classList.contains('show')){cleanup();decorate();}
 return result;
};
function addTaskActions(key,page){
 if(!root.classList.contains('show')||!editorCtx||editorCtx.isNew||editorCtx.kind!==key.split(':')[0]||String(editorCtx.id)!==key.split(':').slice(1).join(':'))return;
 const head=root.querySelector(':scope > .modal > .row.between');if(!head)return;
 const api=window.LifeHubHybridTasks,t=api?.getTask?.(key);if(!t)return;
 taskMenu=el('details','lh797-task-menu');const trigger=el('summary','','More');trigger.setAttribute('aria-label','More task actions');taskMenu.append(trigger);
 const go=(label,fn)=>{const b=el('button','btn',label);b.type='button';b.onclick=()=>{if(window.LifeHubUniversalEditorV642?.isDirty?.()&&!confirm('Discard unsaved changes?'))return;root.classList.remove('show');taskMenu?.remove();fn();};taskMenu.append(b);};
 go('View task details',()=>window.LifeHubUnifiedDrawers.open(key,page,{viewOnly:true}));
 go('Focus',()=>api.focusTask?.({...t,_taskSource:key.split(':')[0]}));
 go(t.status==='Done'?'Reopen':'Mark done',()=>api.completeTask?.(key,t.status!=='Done'));
 head.insertBefore(taskMenu,head.querySelector('[data-close="editorBack"]'));
}
function fit(){
 const v=window.visualViewport;if(!v)return;
 const size=Math.max(1,Math.floor(v.height)),top=Math.max(0,Math.floor(v.offsetTop));
 document.documentElement.style.setProperty('--lh797-viewport',size+'px');
 document.documentElement.style.setProperty('--lh797-top',top+'px');
}
window.visualViewport?.addEventListener('resize',fit);window.visualViewport?.addEventListener('scroll',fit);window.addEventListener('resize',fit);fit();
document.addEventListener('invalid',e=>{if(e.target.closest('#editorBack.lh797-editor,#lhcw-drawer.lh-v719-career,#lhorg-overlay.lh-v719-initiative,#v715-dialog'))validation(e)},true);
document.addEventListener('input',e=>{if(known.has(e.target)&&e.target.validity?.valid)clearError(e.target)},true);
function scan(){
 for(const n of document.querySelectorAll('#lhcw-drawer.lh-v719-career,#lhorg-overlay.lh-v719-initiative,#v715-dialog,#v638-task-details.v712-academic')){
  if(n.dataset.lh797Ready)continue;n.dataset.lh797Ready='1';annotate(n);
 }
}
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});scan();
window.LifeHubEditorsV797={decorate,addTaskActions};
})();
