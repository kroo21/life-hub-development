/* Life Hub hybrid task editor drawer v6.3.6
   Adapted from Figma Task System / 05 (66:666).
   All existing task form fields, attachment handlers, and original saveEditor remain authoritative. */
(function(){
  'use strict';
  if(typeof openEditor!=='function'||typeof document==='undefined')return;
  const previousOpenEditor=openEditor;
  let returnFocus=null;
  const supported=new Set(['task','orgTask']);
  const enc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const safeColor=s=>/^#[0-9a-f]{6}$/i.test(String(s||''))?String(s).toLowerCase():'';
  const DRAFT_DEFAULT={checklist:[]};
  const groupSpecs={
    task:[
      {name:'Task name',description:'The item you want to get done.',keys:['title'],flat:true},
      {name:'Schedule & deadlines',description:'Due date and planned work date stay separate.',keys:['date','workDate','time']},
      {name:'Planning',description:'Set priority, status and estimated work time.',keys:['priority','minutes','status','effort']},
      {name:'Linked workspace',description:'Keep this connected to the right class or space.',keys:['courseId','spaceId','orgId','type','semester']},
      {name:'Description & links',description:'Instructions and useful links for this task.',keys:['notes','link']},
      {name:'Grades & academic details',description:'Original assignment, Canvas and grade fields remain editable where permitted.',keys:['gradeCategory','pointsEarned','pointsPossible'],collapsed:true}
    ],
    orgTask:[
      {name:'Task details',description:'Your organization task.',keys:['title'],flat:true},
      {name:'Planning',description:'Keep your work on schedule.',keys:['date','time','status','priority']},
      {name:'Organization & links',description:'Preserve original organization task details.',keys:['orgId','link','notes']}
    ]
  };
  function back(){
    return document.getElementById('editorBack');
  }
  function isOpen(){
    return !!back()?.classList.contains('show')&&back()?.classList.contains('lhh-task-editor');
  }
  function dismiss(){
    back()?.classList.remove('show');
    if(returnFocus?.isConnected&&typeof returnFocus.focus==='function')returnFocus.focus();
    returnFocus=null;
  }
  function updateTheme(root){
    const school=typeof state!=='undefined'?state.settings?.schoolFigma||{}:{};
    const shared=typeof state!=='undefined'?state.settings?.appearance||{}:{};
    const color=safeColor(school.accent)||safeColor(shared.accent)||'#588879';
    const selected=safeColor(school.selection)||color;
    root.style.setProperty('--lhh-editor-accent',color);
    root.style.setProperty('--lhh-editor-selected',selected);
    const nums=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255);
    const brightness=.2126*nums[0]+.7152*nums[1]+.0722*nums[2];
    root.style.setProperty('--lhh-editor-on',brightness>.62?'#24202a':'#ffffff');
  }
  function section(spec,nodes){
    const tag=spec.collapsed?'details':'section';
    const wrapper=document.createElement(tag);
    wrapper.className='lhh-editor-section'+(spec.flat?' lhh-editor-section-main':'');
    wrapper.dataset.lhhSection=spec.name;
    if(spec.collapsed){
      const summary=document.createElement('summary');
      summary.textContent=spec.name;
      wrapper.appendChild(summary);
      const nonempty=spec.keys.some(k=>{
        const field=nodes.get(k)?.querySelector('[data-field]');
        return field&&field.value!==''&&field.value!==null&&field.value!==undefined&&field.value!=='0';
      });
      if(nonempty)wrapper.open=true;
    }else{
      const heading=document.createElement('h3');heading.textContent=spec.name;wrapper.appendChild(heading);
    }
    if(spec.description){
      const desc=document.createElement('p');
      desc.className='lhh-editor-description';
      desc.textContent=spec.description;
      wrapper.appendChild(desc);
    }
    const grid=document.createElement('div');grid.className='lhh-editor-grid';
    for(const key of spec.keys){
      const field=nodes.get(key);
      if(field){grid.appendChild(field);nodes.delete(key);}
    }
    wrapper.appendChild(grid);
    return wrapper;
  }
  function rebuildFields(kind,fields){
    const remaining=new Map();
    for(const node of Array.from(fields.children)){
      const input=node.querySelector('[data-field]');
      if(input)remaining.set(input.dataset.field,node);
    }
    fields.className='lhh-editor-field-groups';
    for(const spec of groupSpecs[kind]||[]){
      const wrapper=section(spec,remaining);
      if(wrapper.querySelector('[data-field]'))fields.appendChild(wrapper);
    }
    if(remaining.size){
      fields.appendChild(section({name:'Additional details',description:'All other saved fields remain available.',keys:[...remaining.keys()]},remaining));
    }
  }
  function checklistDraft(){
    const obj=editorCtx?.obj;
    if(!obj)return [];
    if(!Array.isArray(obj.checklist))obj.checklist=[];
    // Always use a detached copy: Cancel must not modify state.tasks.
    if(!obj.__lhhChecklistDetached){
      obj.checklist=obj.checklist.filter(item=>item&&typeof item==='object')
        .map(item=>({...item}));
      Object.defineProperty(obj,'__lhhChecklistDetached',{value:true,enumerable:false,configurable:true});
    }
    return obj.checklist;
  }
  function buildChecklist(container){
    function draw(){
      const items=checklistDraft();
      const count=items.filter(x=>x.done).length;
      const pct=items.length?Math.round(100*count/items.length):0;
      container.innerHTML=
        '<div class="lhh-editor-check-head"><div><h3>Checklist & progress</h3><p>'+count+' of '+items.length+' subtasks complete · '+pct+'%</p></div></div>'+
        '<div class="lhh-editor-progress" role="progressbar" aria-label="Subtask completion" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+pct+'%"></span></div>'+
        '<div class="lhh-editor-check-items">'+(items.map((item,i)=>
          '<div class="lhh-editor-check-row"><label><input type="checkbox" data-lhh-editor-check="'+i+'" '+(item.done?'checked':'')+'><span>'+enc(item.text||item.title||'Subtask')+'</span></label>'+
          '<button type="button" data-lhh-editor-remove="'+i+'" aria-label="Remove '+enc(item.text||item.title||'subtask')+'">×</button></div>').join('')||'<p class="lhh-editor-empty">Break this task into smaller steps if you like.</p>')+
        '</div><div class="lhh-editor-add"><input type="text" maxlength="240" data-lhh-editor-new placeholder="Add a subtask" aria-label="New subtask"><button type="button" data-lhh-editor-add>＋ Add</button></div>';
      container.querySelectorAll('[data-lhh-editor-check]').forEach(input=>input.onchange=()=>{
        const task=checklistDraft()[Number(input.dataset.lhhEditorCheck)];
        if(task){task.done=input.checked;draw();}
      });
      container.querySelectorAll('[data-lhh-editor-remove]').forEach(button=>button.onclick=()=>{
        checklistDraft().splice(Number(button.dataset.lhhEditorRemove),1);draw();
      });
      const input=container.querySelector('[data-lhh-editor-new]');
      function add(){
        const value=input.value.trim();
        if(!value)return;
        checklistDraft().push({id:'step-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),text:value.slice(0,240),done:false});
        draw();container.querySelector('[data-lhh-editor-new]')?.focus();
      }
      container.querySelector('[data-lhh-editor-add]').onclick=add;
      input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();add();}};
    }
    draw();
  }
  function decorate(kind){
    const root=back();
    if(!root||!root.classList.contains('show'))return;
    root.classList.add('lhh-task-editor');
    root.dataset.lhhDrawerKind=kind;
    updateTheme(root);
    const modal=root.querySelector(':scope > .modal'),form=modal?.querySelector('#editorForm');
    const heading=modal?.querySelector(':scope > .row.between');
    const fields=form?.querySelector('#editorFields');
    const attachments=form?.querySelector('#editorAttachments');
    if(!modal||!form||!heading||!fields||!attachments)return;
    modal.setAttribute('role','dialog');
    modal.setAttribute('aria-modal','true');
    modal.setAttribute('aria-labelledby','editorTitle');
    heading.classList.add('lhh-editor-heading');
    const title=heading.querySelector('#editorTitle');
    const eyebrow=heading.querySelector('#editorEyebrow');
    const obj=editorCtx?.obj||{};
    eyebrow.textContent=(editorCtx?.isNew?'CREATE ':'EDIT ')+(kind==='orgTask'?'ORGANIZATION TASK':'TASK');
    title.textContent=editorCtx?.isNew?'New task':(obj.title||'Edit task');
    let subtitle=heading.querySelector('.lhh-editor-subtitle');
    if(!subtitle){
      subtitle=document.createElement('p');
      subtitle.className='lhh-editor-subtitle';
      title.insertAdjacentElement('afterend',subtitle);
    }
    subtitle.textContent='Make changes without leaving your task list.';
    const scroller=document.createElement('div');
    scroller.className='lhh-editor-scroll';
    form.insertBefore(scroller,fields);
    scroller.appendChild(fields);
    rebuildFields(kind,fields);
    const checklist=document.createElement('section');
    checklist.className='lhh-editor-checklist';
    checklist.id='lhh-editor-checklist';
    scroller.appendChild(checklist);
    if(kind==='task')buildChecklist(checklist);
    else checklist.remove();
    const originals=document.createElement('section');
    originals.className='lhh-editor-attachments';
    originals.appendChild(attachments);
    scroller.appendChild(originals);
    const note=document.createElement('p');
    note.className='lhh-editor-preserve';
    note.textContent=kind==='task'?'Your assignment IDs, Canvas matches, grading data and saved attachments remain connected.':'Your organization task remains linked to its saved record.';
    scroller.appendChild(note);
    const footer=Array.from(form.children).find(node=>node.classList?.contains('row')&&node.classList.contains('between'));
    if(footer){footer.classList.add('lhh-editor-footer');footer.removeAttribute('style');}
    const cancel=footer?.querySelector('[data-close="editorBack"]');
    const saveButton=footer?.querySelector('button[type="submit"],button.btn.primary');
    if(saveButton)saveButton.textContent=editorCtx?.isNew?'Create task':'Save changes';
    const del=footer?.querySelector('#editorDelete');
    if(del){del.textContent='Delete task';}
    if(cancel)cancel.textContent='Cancel';
    const field=fields.querySelector('[data-field="title"]');
    if(field&&!field.disabled)field.focus({preventScroll:true});else modal.focus?.();
  }
  // The core editor reuses one form for all entity types. Its fields were
  // moved into a task-only scroll container on the previous open. Restore
  // their original form positions BEFORE the core rebuilds another entity.
  // Otherwise an Organization (or any non-task) editor gets trapped inside
  // the old task scroller, pushing Save beneath the viewport.
  function resetLayout(){
    const root=back(),modal=root?.querySelector(':scope > .modal');
    const form=modal?.querySelector('#editorForm');
    if(!form)return;
    const scroll=form.querySelector('.lhh-editor-scroll');
    if(scroll){
      const fields=form.querySelector('#editorFields');
      const files=form.querySelector('#editorAttachments');
      if(fields)form.insertBefore(fields,scroll);
      if(files)form.insertBefore(files,scroll);
      scroll.remove();
    }
    const heading=modal.querySelector(':scope > .row.between');
    heading?.classList.remove('lhh-editor-heading');
    heading?.querySelector('.lhh-editor-subtitle')?.remove();
    const fields=form.querySelector('#editorFields');
    if(fields)fields.className='formgrid';
    const footer=Array.from(form.children).find(node=>node.classList?.contains('row')&&node.classList.contains('between'));
    footer?.classList.remove('lhh-editor-footer');
    if(footer)footer.style.marginTop='16px';
    root.classList.remove('lhh-task-editor');
    delete root.dataset.lhhDrawerKind;
  }
  openEditor=function(kind,id=null,defaults={}){
    resetLayout();
    if(!supported.has(kind))return previousOpenEditor(kind,id,defaults);
    returnFocus=document.activeElement;
    const result=previousOpenEditor(kind,id,defaults);
    decorate(kind);
    return result;
  };
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'&&!isOpen())return;
    if(!isOpen())return;
    const overlay=back();
    if(Array.from(document.querySelectorAll('.modalBack.show')).some(node=>node!==overlay))return;
    if(event.key==='Escape'){
      event.preventDefault();dismiss();return;
    }
    if(event.key!=='Tab')return;
    const focusable=Array.from(overlay.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]'))
      .filter(node=>node.getClientRects().length>0);
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  document.addEventListener('click',event=>{
    if(event.target===back()&&isOpen())dismiss();
  });
  window.LifeHubTaskEditorDrawer={decorate,rebuildFields,checklistDraft,isOpen,resetLayout};
})();
