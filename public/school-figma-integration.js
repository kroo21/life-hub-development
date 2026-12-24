(function installLifeHubSchoolFigma630() {
  'use strict';
  if (window.__lifehubSchoolFigma630) return;
  window.__lifehubSchoolFigma630 = true;

  const VIEWS = [
    ['overview', 'Overview'],
    ['courses', 'My Courses'],
    ['flow', 'Assignments'],
    ['plan', 'Planner'],
    ['grades', 'Grades'],
    ['degree', 'Degree Tracker'],
    ['scholarships', 'Scholarships'],
    ['library', 'Resources']
  ];
  const DEFAULT_SECTIONS = ['courses','deadlines','calendar','degree','scholarships','quick'];
  const TONES = ['#588879','#537aa0','#c17d62','#ac6985','#7663a8','#556c60','#b07f3e','#3b6873','#323d49'];
  const SELECTED = ['#426f62','#4a719c','#955c4b','#8d5477','#765c9a','#384754','#a87532','#2d626a','#111827'];
  const PAPER = ['#f7f4f0','#fffaf4','#f4f1f9','#edf4f0','#f2f5f7','#faf5ed'];
  const PREVIEW_NOTE = 'School settings only.';
  const snapshot = () => ({
    tabs: VIEWS.map(x => x[0]),
    sections: DEFAULT_SECTIONS.slice(),
    hiddenTabs: [],
    hiddenSections: [],
    width: 'standard',
    density: 'comfortable',
    accent: TONES[0],
    selection: SELECTED[0],
    background: PAPER[0],
    courseCards: {}
  });
  function safeHex(v,choices,fallback) {
    return /^#[0-9a-f]{6}$/i.test(String(v||'')) ? String(v).toLowerCase() : fallback;
  }
  function settings() {
    const existing=state.settings && state.settings.schoolFigma ? state.settings.schoolFigma : {};
    const defaults=snapshot();
    const custom=state.settings.universalCustomizeV737?.schoolLayouts?.[window.LifeHubUniversalCustomize?.device()];const theme=window.LifeHubUniversalCustomize?.pageTheme('school');
    const effectiveAccent=theme?.accent||state.settings.appearance?.accent||existing.accent;
    const safeList=(x,allowed,defaultList) => {
      const list=Array.isArray(x)?x:defaultList;
      return [...new Set(list.filter(v=>allowed.includes(v)))].concat(allowed.filter(v=>!list.includes(v)));
    };
    const tabs=safeList(existing.tabs,defaults.tabs,defaults.tabs);
    // Existing seven-tab users regain Planner beside Assignments; preserve any saved custom tab ordering.
    if(Array.isArray(existing.tabs)&&!existing.tabs.includes('plan')){
      const previous=tabs.indexOf('plan');
      if(previous>=0)tabs.splice(previous,1);
      const at=tabs.indexOf('flow');
      tabs.splice(at<0?1:at+1,0,'plan');
    }
    return {
      ...defaults,
      tabs,
      sections:safeList(custom?.order||existing.sections,defaults.sections,defaults.sections),
      hiddenTabs:Array.isArray(existing.hiddenTabs)?existing.hiddenTabs.filter(x=>defaults.tabs.includes(x)&&x!=='overview'):[],
      hiddenSections:Array.isArray(custom?.hidden||existing.hiddenSections)?(custom?.hidden||existing.hiddenSections).filter(x=>defaults.sections.includes(x)):[],
      width:['focused','standard','wide'].includes(existing.width)?existing.width:'standard',
      density:['compact','comfortable'].includes(existing.density)?existing.density:'comfortable',
      accent:safeHex(effectiveAccent,TONES,TONES[0]),
      selection:safeHex(effectiveAccent,TONES,TONES[0]),
      background:safeHex((state.settings.universalCustomizeV737?.pages?.school&&theme?.bg)||existing.background,PAPER,PAPER[0]),
      courseCards:existing.courseCards && typeof existing.courseCards==='object' && !Array.isArray(existing.courseCards)
        ? {...existing.courseCards} : {}
    };
  }

  function mixHex(a,b,part) {
    const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const x=channels(a),y=channels(b);
    return '#'+x.map((v,i)=>Math.round(v*(1-part)+y[i]*part).toString(16).padStart(2,'0')).join('');
  }
  function foreground(hex) {
    const ch=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
      .map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
    return ch[0]*.2126+ch[1]*.7152+ch[2]*.0722 > .179 ? '#20252a':'#ffffff';
  }

  // Course-card preferences are School-only; original course records and covers are never rewritten.
  const CARD_POSITIONS=['center','top','bottom','left','right'];
  function safeCoursePhoto(value){
    const url=String(value||'').trim();
    if(/^https:\/\/[^\s"'<>]+$/i.test(url))return url;
    if(/^\/api\/files\/download\?key=attachments(?:%2f|\/)[a-zA-Z0-9%._/-]+$/i.test(url))return url;
    if(/^data:image\/(?:png|jpeg|webp|gif|avif);base64,[a-z0-9+/=]+$/i.test(url))return url;
    return '';
  }
  function courseConfig(c,override){
    const stored=override || settings().courseCards[c.id] || {};
    const primary=safeHex(stored.primary,[],safeHex(c.coverA,[],'#78968a'));
    const secondary=safeHex(stored.secondary,[],safeHex(c.coverB,[],'#b4c5bc'));
    const legacyPhoto=safeCoursePhoto(c.coverUrl);
    const photo=safeCoursePhoto(stored.photo===undefined?legacyPhoto:stored.photo);
    const requested=stored.mode|| (photo?'photo':'gradient');
    return {
      mode:['gradient','solid','photo'].includes(requested)?requested:'gradient',
      primary, secondary,photo,
      emoji:String(stored.emoji===undefined?(c.coverEmoji||'📚'):stored.emoji).slice(0,10),
      showEmoji:stored.showEmoji!==false,
      overlay:Math.max(0,Math.min(70,Number(stored.overlay??18)||0)),
      fit:stored.fit==='contain'?'contain':'cover',
      position:CARD_POSITIONS.includes(stored.position)?stored.position:'center',
      // Empty bodyColor preserves the original automatic soft shade.
      bodyColor:/^#[0-9a-f]{6}$/i.test(String(stored.bodyColor||''))?String(stored.bodyColor).toLowerCase():''
    };
  }
  function paintCourseCards(root,overrides={}){
    if(!root||!root.querySelectorAll)return;
    root.querySelectorAll('[data-v632-card]').forEach(el=>{
      const c=state.courses.find(x=>x.id===el.dataset.v632Card);
      if(!c)return;
      const data=courseConfig(c,overrides[c.id]);
      const cover=el.querySelector('.v632-course-cover');
      if(!cover)return;
      el.style.setProperty('--v632-primary',data.primary);
      el.style.setProperty('--v632-secondary',data.secondary);
      const body=data.bodyColor||mixHex(data.primary,'#ffffff',.83);
      el.style.setProperty('--v632-soft',body);
      el.style.setProperty('--v633-body-bg',body);
      el.style.setProperty('--v633-body-text',foreground(body));
      cover.classList.toggle('v632-photo',data.mode==='photo'&&!!data.photo);
      cover.style.backgroundImage='';
      cover.style.backgroundColor='';
      cover.style.backgroundSize='';
      cover.style.backgroundPosition='';
      if(data.mode==='photo'&&data.photo){
        const shade=data.overlay/100;
        cover.style.backgroundImage='linear-gradient(rgba(0,0,0,'+shade+'),rgba(0,0,0,'+shade+')), url("'+data.photo+'")';
        cover.style.backgroundColor=data.primary;
        cover.style.backgroundSize='cover, '+data.fit;
        cover.style.backgroundPosition='center, '+data.position;
      } else if(data.mode==='solid'){
        cover.style.backgroundColor=data.primary;
      } else {
        cover.style.backgroundImage='linear-gradient(125deg,'+data.primary+','+data.secondary+')';
      }
      const emoji=cover.querySelector('.v632-cover-emoji');
      if(emoji)emoji.hidden=!data.showEmoji;
    });
  }
  function schoolOnly() {
    return view==='spaces' && selectedSpace==='school' && !schoolCourseId;
  }
  function goto(tab) {
    v630Legacy='';
    schoolCourseId=null;
    schoolView=tab;
    renderSchool();
  }
  function taskCourse(t) {
    const course=state.courses.find(c=>c.id===t.courseId);
    return course?course.name:(t.spaceId==='school'?'School':'Unassigned');
  }
  function activeCourses() {
    return (state.courses||[]).filter(c=>!c.archived&&c.status!=='Completed');
  }
  const CLOSED_TASK_STATUSES_V815=new Set(['done','complete','completed','finished','archived','submitted','closed','cancelled','canceled','rejected','declined','withdrawn','turned in','graded']);
  function isTaskOpen(t){const M=window.LifeHubTodayModel;if(M?.closed)return !M.closed(t);return !CLOSED_TASK_STATUSES_V815.has(String(t?.status||'').trim().toLowerCase())}
  function isTaskDone(t){const v=String(t?.status||'').trim().toLowerCase();if(v==='archived')return false;const M=window.LifeHubTodayModel;if(M?.closed)return M.closed(t);return CLOSED_TASK_STATUSES_V815.has(v)}
  function isOppActionable(o){const M=window.LifeHubTodayModel;if(M?.opportunityActionable)return M.opportunityActionable(o);if(!o||o.scholarshipArchived||o.scholarshipEligibility==='ineligible'||o.todayCompletedAt)return false;const v=String(o.status||'').trim().toLowerCase();return !/closed|complete|completed|done|archived|rejected|declined|withdrawn|not selected|cancelled|canceled|applied|submitted|finalist|interview|awarded|won|received|accepted/.test(v)}
  function activeTasks() {
    return (state.tasks||[]).filter(t=>isTaskOpen(t)&&
      (t.spaceId==='school'||t.courseId)).sort((a,b)=>(a.date||'9999-12-31').localeCompare(b.date||'9999-12-31'));
  }
  function degreeSummary() {
    const data=state.degreeTracker;
    if(!data || !Array.isArray(data.courses) || !Array.isArray(data.categories))return null;
    const counted=data.courses.filter(c=>data.categories.includes(c.category));
    const sum=arr=>arr.reduce((n,c)=>n+(Number(c.credits)||0),0);
    const done=new Set(['A','B','C','D','TR','AP','CR']);
    const required=sum(counted),completed=sum(counted.filter(c=>done.has(c.grade)));
    const progress=sum(counted.filter(c=>c.grade==='IP'));
    return {required,completed,progress,remaining:Math.max(0,required-completed-progress)};
  }
  function scholarships() {
    return (state.opportunities||[]).filter(o => {
      if (o.scholarshipArchived) return false;
      if (typeof isSchoolOpp === 'function') return isSchoolOpp(o);
      return /scholarship|fellowship|conference|academic program|student program/i.test(String(o.type||'')) || String(o.type||'').toLowerCase()==='opportunity';
    });
  }
  function heading(text,detail,action,tab) {
    return '<div class="v630-section-heading"><div><h2>'+esc(text)+'</h2><p>'+esc(detail)+'</p></div>'+
      (action?'<button type="button" class="v630-text-action" data-v630-go="'+tab+'">'+esc(action)+' →</button>':'')+'</div>';
  }
  function courseCard(c,i) {
    const next=activeTasks().find(t=>t.courseId===c.id);
    const stat=next?(next.date?fmtDate(next.date)+' · ':'')+next.title:'No upcoming assignments';
    const conf=courseConfig(c);
    return '<div class="v630-course-card" data-v632-card="'+esc(c.id)+'">'+
      '<button type="button" class="v632-course-cover" data-v632-customize-card="'+esc(c.id)+'" aria-label="Customize '+esc(c.name||'course')+' cover" title="Customize course cover">'+
      '<span class="v632-cover-emoji" aria-hidden="true">'+esc(conf.emoji)+'</span><span class="v632-cover-cta">✎ Customize</span></button>'+
      '<button type="button" class="v630-course-open" data-v630-course="'+esc(c.id)+'">'+
      '<strong>'+esc(c.name||'Untitled class')+'</strong><small>'+esc([c.code,c.semester].filter(Boolean).join(' · ')||'Course workspace')+'</small>'+
      '<span class="v630-course-next">'+esc(stat)+'</span></button>'+
      '<div class="v632-course-actions"><button type="button" data-v630-editcourse="'+esc(c.id)+'" aria-label="Edit '+esc(c.name||'course')+' details">Edit details</button></div>'+
      '</div>';
  }
  function openCourseCardCustomizer(courseId) {
  const course=state.courses.find(c=>c.id===courseId);
  if(!course){toast('That course was not found.');return;}
  document.querySelector('#v632-course-dialog .v630-dialog-close')?.click();
  const trigger=document.activeElement;
  const draft={...courseConfig(course)};
  let photoFile=null,previewBlob='';
  const dialog=document.createElement('div');
  dialog.id='v632-course-dialog';
  dialog.className='v630-dialog-cover v632-dialog-cover';
  dialog.innerHTML='<div class="v630-dialog v632-dialog" role="dialog" aria-modal="true" aria-labelledby="v632-title">'+
    '<div class="v630-dialog-heading"><div><small>PERSONALIZE YOUR COURSES</small><h2 id="v632-title">Customize course card</h2><p>'+esc(course.name||'Course')+'</p></div><button class="v630-dialog-close" type="button" aria-label="Close card editor">×</button></div>'+
    '<div class="v630-dialog-content">'+
    '<h3>Live preview</h3><div class="v632-card-preview" inert>'+courseCard(course,0)+'</div>'+
    '<h3>Top cover</h3>'+window.LifeHubColorPresetsV704.markup(draft.primary)+'<label class="v632-form-line">Style <select data-v632-mode><option value="gradient">Gradient</option><option value="solid">Solid color</option><option value="photo">Cover image</option></select></label>'+
    '<div class="v632-color-grid"><label>Primary color<div class="v632-color-controls"><input type="color" data-v632-picker="primary"><input type="text" maxlength="7" data-v632-hex="primary" aria-label="Primary color hex"></div></label>'+
    '<label>Secondary color<div class="v632-color-controls"><input type="color" data-v632-picker="secondary"><input type="text" maxlength="7" data-v632-hex="secondary" aria-label="Secondary color hex"></div></label></div>'+
    '<div class="v632-photo-settings"><label class="v632-field">Image URL (HTTPS)<input type="url" data-v632-image-url placeholder="https://..."></label>'+
    '<label class="v632-field">Or upload a private cover image<input type="file" data-v632-image-upload accept="image/png,image/jpeg,image/webp,image/gif,image/avif"></label>'+
    '<div class="v632-two-fields"><label>Image fit<select data-v632-fit><option value="cover">Fill cover</option><option value="contain">Fit whole image</option></select></label>'+
    '<label>Position<select data-v632-position><option value="center">Center</option><option value="top">Top</option><option value="bottom">Bottom</option><option value="left">Left</option><option value="right">Right</option></select></label></div>'+
    '<label class="v632-field">Dark overlay <span data-v632-overlay-label></span><input type="range" min="0" max="70" step="5" data-v632-overlay></label>'+
    '<p class="v632-help">Uploaded images stay in your existing private Life Hub file storage.</p></div>'+
    '<h3>Bottom card background</h3>'+
    '<div class="v633-body-picker"><div class="v633-body-swatches">'+['#f6f1ec','#e8f1ea','#e7edf6','#f7e8df','#f5eafa','#fff7df','#e6e9ed'].map(hex=>'<button type="button" data-v633-body-swatch="'+hex+'" aria-label="Set lower card color to '+hex+'" style="background:'+hex+'"></button>').join('')+'</div>'+
    '<div class="v632-color-controls"><label>Lower card color <input type="color" data-v633-body-picker aria-label="Pick lower course card color"></label>'+
    '<label>Hex <input type="text" maxlength="7" data-v633-body-hex aria-label="Lower card color hex"></label></div>'+
    '<button type="button" class="v633-body-reset" data-v633-body-reset>Use automatic lower color</button><small data-v633-body-label></small></div>'+
    '<h3>Card details</h3><div class="v632-two-fields"><label>Card emoji<input type="text" data-v632-emoji maxlength="10" placeholder="📚"></label>'+
    '<label class="v632-toggle"><input type="checkbox" data-v632-emoji-toggle> Show emoji on cover</label></div>'+
    ''+
    '<p role="status" aria-live="polite" class="v632-error" hidden></p></div>'+
    '<div class="v630-dialog-footer"><button type="button" data-v632-reset-card>Use course defaults</button><button type="button" data-v632-cancel>Cancel</button><button type="button" class="v630-save" data-v632-save>Save card</button></div></div>';
  document.body.appendChild(dialog);
  function cleanup(){
    if(previewBlob){URL.revokeObjectURL(previewBlob);previewBlob='';}
    document.removeEventListener('keydown',onKey);
    dialog.remove();
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
  }
  function onKey(e){
    if(e.key==='Escape'){e.preventDefault();cleanup();return;}
    if(e.key!=='Tab')return;
    const controls=[...dialog.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled)')].filter(el=>!el.closest('[inert]')&&el.getClientRects().length);
    const first=controls[0],last=controls.at(-1),active=document.activeElement;
    if(!controls.includes(active)||(e.shiftKey?active===first:active===last)){
      e.preventDefault();(e.shiftKey?last:first)?.focus();
    }
  }
  dialog.querySelector('.v630-dialog-close').onclick=cleanup;
  dialog.querySelector('[data-v632-cancel]').onclick=cleanup;
  dialog.addEventListener('click',e=>{if(e.target===dialog)cleanup();});
  document.addEventListener('keydown',onKey);
  const error=dialog.querySelector('.v632-error');
  const fail=s=>{error.textContent=s;error.hidden=false;};
  function refresh(){
    error.hidden=true;
    window.LifeHubColorPresetsV704.mark(dialog,draft.primary);
    dialog.querySelector('[data-v632-mode]').value=draft.mode;
    for(const k of ['primary','secondary']){
      dialog.querySelector('[data-v632-picker="'+k+'"]').value=draft[k];
      dialog.querySelector('[data-v632-hex="'+k+'"]').value=draft[k];
    }
    dialog.querySelector('[data-v632-image-url]').value=draft.photo||'';
    dialog.querySelector('[data-v632-fit]').value=draft.fit;
    dialog.querySelector('[data-v632-position]').value=draft.position;
    dialog.querySelector('[data-v632-overlay]').value=draft.overlay;
    dialog.querySelector('[data-v632-overlay-label]').textContent=draft.overlay+'%';
    dialog.querySelector('[data-v632-emoji]').value=draft.emoji;
    dialog.querySelector('[data-v632-emoji-toggle]').checked=draft.showEmoji;
    const visibleBody=draft.bodyColor||mixHex(draft.primary,'#ffffff',.83);
    dialog.querySelector('[data-v633-body-picker]').value=visibleBody;
    dialog.querySelector('[data-v633-body-hex]').value=visibleBody;
    dialog.querySelector('[data-v633-body-label]').textContent=draft.bodyColor?'Custom lower card color':'Automatic shade (based on cover)';
    dialog.querySelectorAll('[data-v633-body-swatch]').forEach(b=>b.setAttribute('aria-pressed',String(draft.bodyColor===b.dataset.v633BodySwatch)));
    dialog.querySelector('.v632-photo-settings').hidden=draft.mode!=='photo';
    updatePreview();
  }
  function updatePreview(){
    const parent=dialog.querySelector('.v632-card-preview');
    paintCourseCards(parent,{[course.id]:draft});
    const emoji=parent.querySelector('.v632-cover-emoji');
    if(emoji){emoji.textContent=draft.emoji;emoji.hidden=!draft.showEmoji;}
    if(previewBlob&&draft.mode==='photo'){
      const cover=parent.querySelector('.v632-course-cover');
      if(cover){const shade=draft.overlay/100;cover.style.backgroundImage='linear-gradient(rgba(0,0,0,'+shade+'),rgba(0,0,0,'+shade+')),url("'+previewBlob+'")';cover.style.backgroundColor=draft.primary;cover.style.backgroundSize='cover, '+draft.fit;cover.style.backgroundPosition='center, '+draft.position;}
    }
  }
  dialog.querySelectorAll('[data-lh-color-preset]').forEach(button=>button.onclick=()=>{const palette=window.LifeHubColorPresetsV704.choose(button.dataset.lhColorPreset);if(!palette)return;draft.__reset=false;draft.primary=palette.accent;draft.secondary=palette.background;draft.bodyColor=palette.card;draft.mode='gradient';refresh();});
  dialog.querySelector('[data-v632-mode]').onchange=e=>{draft.__reset=false;draft.mode=e.target.value;refresh();};
  for(const key of ['primary','secondary']){
    dialog.querySelector('[data-v632-picker="'+key+'"]').oninput=e=>{
      draft.__reset=false;draft[key]=e.target.value;
      if(key==='primary')window.LifeHubColorPresetsV704.mark(dialog,draft.primary);
      dialog.querySelector('[data-v632-hex="'+key+'"]').value=draft[key];
      updatePreview();
    };
    dialog.querySelector('[data-v632-hex="'+key+'"]').onchange=e=>{
      const value=e.target.value.trim();
      if(/^#[0-9a-f]{6}$/i.test(value)){draft.__reset=false;draft[key]=value.toLowerCase();}
      else fail('Enter a six-digit hex color such as #588879.');
      dialog.querySelector('[data-v632-hex="'+key+'"]').value=draft[key];
      updatePreview();
    };
  }
  dialog.querySelector('[data-v632-image-url]').onchange=e=>{
    const value=e.target.value.trim();
    if(value&&!safeCoursePhoto(value)){fail('Use an HTTPS image URL or upload your image.');return;}
    draft.__reset=false;draft.photo=value;
    if(value)draft.mode='photo';
    updatePreview();
  };
  dialog.querySelector('[data-v632-image-upload]').onchange=e=>{
    const file=e.target.files&&e.target.files[0];
    if(!file)return;
    if(!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type)||file.size>10*1024*1024){e.target.value='';fail('Choose a JPEG, PNG, WebP, GIF, or AVIF under 10 MB.');return;}
    draft.__reset=false;photoFile=file;
    if(previewBlob)URL.revokeObjectURL(previewBlob);
    previewBlob=URL.createObjectURL(file);
    draft.mode='photo';dialog.querySelector('[data-v632-mode]').value='photo';
    refresh();
  };
  dialog.querySelector('[data-v632-fit]').onchange=e=>{draft.__reset=false;draft.fit=e.target.value;updatePreview();};
  dialog.querySelector('[data-v632-position]').onchange=e=>{draft.__reset=false;draft.position=e.target.value;updatePreview();};
  dialog.querySelector('[data-v632-overlay]').oninput=e=>{
    draft.__reset=false;draft.overlay=Number(e.target.value);
    dialog.querySelector('[data-v632-overlay-label]').textContent=draft.overlay+'%';
    updatePreview();
  };
  // Changes to the lower card never modify cover colors, gradients or image settings.
  dialog.querySelectorAll('[data-v633-body-swatch]').forEach(b=>b.onclick=()=>{
    draft.__reset=false;draft.bodyColor=b.dataset.v633BodySwatch;refresh();
  });
  dialog.querySelector('[data-v633-body-picker]').oninput=e=>{
    draft.__reset=false;draft.bodyColor=e.target.value;
    dialog.querySelector('[data-v633-body-hex]').value=draft.bodyColor;
    dialog.querySelector('[data-v633-body-label]').textContent='Custom lower card color';
    updatePreview();
  };
  dialog.querySelector('[data-v633-body-picker]').onchange=refresh;
  dialog.querySelector('[data-v633-body-hex]').onchange=e=>{
    const value=e.target.value.trim();
    if(!/^#[0-9a-f]{6}$/i.test(value)){fail('Enter a six-digit hex color such as #e8f1ea.');return;}
    draft.__reset=false;draft.bodyColor=value.toLowerCase();refresh();
  };
  dialog.querySelector('[data-v633-body-reset]').onclick=()=>{
    draft.__reset=false;draft.bodyColor='';refresh();
  };
  dialog.querySelector('[data-v632-emoji]').oninput=e=>{draft.__reset=false;draft.emoji=e.target.value.slice(0,10);updatePreview();};
  dialog.querySelector('[data-v632-emoji-toggle]').onchange=e=>{draft.__reset=false;draft.showEmoji=e.target.checked;updatePreview();};
  dialog.querySelector('[data-v632-reset-card]').onclick=()=>{
    Object.assign(draft,courseConfig(course,{}));
    photoFile=null;
    if(previewBlob){URL.revokeObjectURL(previewBlob);previewBlob='';}
    dialog.querySelector('[data-v632-image-upload]').value='';
    draft.__reset=true;
    refresh();
  };
  dialog.querySelector('[data-v632-save]').onclick=async()=>{
    const saveButton=dialog.querySelector('[data-v632-save]');
    if(draft.mode==='photo'&&!draft.photo&&!photoFile){fail('Add a cover image, or select Gradient or Solid color.');return;}
    saveButton.disabled=true;
    saveButton.textContent=photoFile?'Uploading image…':'Saving…';
    try{
      if(photoFile&&draft.mode==='photo'){
        const fd=new FormData();
        fd.append('file',photoFile);
        fd.append('ownerKind','school-course-cover');
        fd.append('ownerId',course.id);
        let uploaded='';
        try{
          const response=await fetch('/api/files/upload',{method:'POST',body:fd});
          if(response.ok){
            const result=await response.json().catch(()=>({}));
            uploaded=safeCoursePhoto(result.attachment&&result.attachment.url);
          }
        }catch(_e){}
        if(!uploaded){
          uploaded=await new Promise((resolve,reject)=>{
            const r=new FileReader();
            r.onload=()=>resolve(safeCoursePhoto(String(r.result||'')));
            r.onerror=()=>reject(new Error('Could not read the selected image.'));
            r.readAsDataURL(photoFile);
          });
        }
        if(!uploaded)throw new Error('The uploaded image could not be saved.');
        draft.photo=uploaded;
      }
      state.settings=state.settings||{};
      const prefs=state.settings.schoolFigma||{};
      const current=prefs.courseCards&&typeof prefs.courseCards==='object'&&!Array.isArray(prefs.courseCards)?prefs.courseCards:{};
      const next={...current};
      if(draft.__reset)delete next[course.id];
      else next[course.id]={
        mode:draft.mode,primary:draft.primary,secondary:draft.secondary,
        photo:safeCoursePhoto(draft.photo),emoji:draft.emoji,
        showEmoji:!!draft.showEmoji,overlay:draft.overlay,
        fit:draft.fit,position:draft.position,bodyColor:draft.bodyColor||''
      };
      state.settings.schoolFigma={...prefs,courseCards:next};
      save();cleanup();renderSchool();
      if(!trigger?.isConnected)[...document.querySelectorAll('[data-v632-customize-card]')].find(el=>el.dataset.v632CustomizeCard===course.id)?.focus({preventScroll:true});
      toast('Course card appearance saved');
    }catch(e){fail(e.message||'Could not save course card.');saveButton.disabled=false;saveButton.textContent='Save card';}
  };
  refresh();
  dialog.querySelector('.v630-dialog-close').focus();
}
  function openCourseCardManager() {
  const list=activeCourses();
  if(!list.length){toast('Add a course first to customize its card.');return;}
  const existing=document.querySelector('#v632-course-manager');if(existing)existing.remove();
  const modal=document.createElement('div');
  modal.id='v632-course-manager';
  modal.className='v630-dialog-cover v632-dialog-cover';
  modal.innerHTML='<div class="v630-dialog v632-manager" role="dialog" aria-modal="true" aria-label="Choose a course card">'+
    '<div class="v630-dialog-heading"><div><small>MAKE IT YOURS</small><h2>Customize course cards</h2></div><button type="button" class="v630-dialog-close" aria-label="Close">×</button></div>'+
    '<div class="v630-dialog-content v632-manager-list">'+list.map(c=>'<button type="button" data-v632-pick="'+esc(c.id)+'">'+esc(c.name||'Course')+'<span>Customize →</span></button>').join('')+'</div></div>';
  document.body.appendChild(modal);
  const close=()=>{document.removeEventListener('keydown',onKey);modal.remove();};
  function onKey(e){if(e.key==='Escape')close();}
  document.addEventListener('keydown',onKey);
  modal.querySelector('.v630-dialog-close').onclick=close;
  modal.addEventListener('click',e=>{if(e.target===modal)close();});
  modal.querySelectorAll('[data-v632-pick]').forEach(b=>b.onclick=()=>{const id=b.dataset.v632Pick;close();openCourseCardCustomizer(id);});
  modal.querySelector('.v630-dialog-close').focus();
}

  function calendarMarkup(tasks) {
    const now=new Date(todayISO()+'T12:00:00');
    const y=now.getFullYear(),m=now.getMonth(),first=new Date(y,m,1).getDay(),last=new Date(y,m+1,0).getDate();
    const counts=new Map();
    tasks.forEach(t=>{if(t.date)counts.set(t.date,(counts.get(t.date)||0)+1);});
    const cells=Array.from({length:first},()=>'<span class="v630-day blank" aria-hidden="true"></span>');
    for(let n=1;n<=last;n++){
      const iso=[y,String(m+1).padStart(2,'0'),String(n).padStart(2,'0')].join('-');
      cells.push('<button type="button" class="v630-day'+(n===now.getDate()?' today':'')+'" data-v630-date="'+iso+'" aria-label="'+esc(iso)+(counts.has(iso)?' · '+counts.get(iso)+' due':'')+'">'+n+(counts.has(iso)?'<i aria-hidden="true"></i>':'')+'</button>');
    }
    return '<div class="v630-month-head">'+esc(now.toLocaleString(undefined,{month:'long',year:'numeric'}))+
       '<button type="button" data-v630-calendar>Calendar →</button></div>'+
       '<div class="v630-calendar-grid">'+['S','M','T','W','T','F','S'].map(d=>'<b>'+d+'</b>').join('')+cells.join('')+'</div>';
  }

  function v707DueRow(t) {
    const c=state.courses.find(c=>c.id===t.courseId),cfg=c?courseConfig(c):null,accent=cfg?(cfg.bodyColor||cfg.primary):settings().accent;
    const items=Array.isArray(t.checklist)?t.checklist.filter(x=>x&&typeof x==='object'):[],done=items.filter(x=>x.done).length;
    const days=t.date?Math.round((Date.parse(t.date.slice(0,10)+'T00:00:00Z')-Date.parse(todayISO()+'T00:00:00Z'))/86400000):NaN;
    const status=isTaskDone(t)?'Completed':!Number.isFinite(days)?'No date':days<0?'Overdue':days===0?'Today':days===1?'Tomorrow':'In '+days+' days';
    return '<button type="button" class="v630-due-row wfHubTask" style="--wf-accent:'+esc(accent)+'" data-v630-edit-task="'+esc(t.id)+'"><span class="v630-date">'+esc(t.date?fmtDate(t.date):'No date')+'</span><span class="wfHubDetail"><strong>'+esc(t.title||'Assignment')+'</strong><span class="wfMeta"><span class="wfTag">'+esc(taskCourse(t))+'</span><small>'+done+'/'+items.length+' tasks</small>'+(items.length?'<progress max="'+items.length+'" value="'+done+'" aria-label="Subtask progress"></progress>':'')+'</span><span class="wfStatus" data-status="'+esc(status)+'">'+esc(status)+'</span></span></button>';
  }

  function renderOverview() {
    const host=document.querySelector('#schoolHubBody'); if(!host)return;
    const p=settings(),courses=activeCourses(),allTasks=activeTasks(),upcoming=allTasks.slice(0,3);
    const degree=degreeSummary(),opps=scholarships();
    const awarded=opps.filter(o=>/award|won|received/i.test(String(o.status||''))).length;
    const sections={
      courses:'<section class="v630-card v630-courses">'+heading('My Courses','Your active class workspaces','View all','courses')+
        '<div class="v630-courses-grid">'+(courses.length?courses.slice(0,4).map(courseCard).join(''):'<p class="v630-empty">No active courses yet. Add your first course in My Courses.</p>')+'</div></section>',
      deadlines:'<section class="v630-card v630-deadlines">'+heading('Upcoming coursework','Due dates across your classes','All assignments','flow')+
        (upcoming.length?upcoming.map(v707DueRow).join(''):'<p class="v630-empty">Nothing due right now.</p>')+'</section>',
      calendar:'<section class="v630-card v630-calendar">'+heading('Academic calendar','Your month at a glance')+calendarMarkup(allTasks)+'</section>',
      degree:'<section class="v630-card v630-degree">'+heading('Degree progress','Civil & Environmental Engineering','Open tracker','degree')+
        (degree&&degree.required?'<div class="v630-degree-grid"><div><strong>'+degree.completed+'</strong><small>Completed</small></div><div><strong>'+degree.progress+'</strong><small>In progress</small></div><div><strong>'+degree.remaining+'</strong><small>Remaining</small></div><div><strong>'+degree.required+'</strong><small>Required</small></div></div>':'<p class="v630-empty">No degree plan yet.</p>')+'</section>',
      scholarships:'<section class="v630-card v630-scholarships">'+heading('Scholarships','Applications, awards, and renewal dates','Open tracker','scholarships')+
        '<div class="v630-scholar-grid"><span><b>'+opps.length+'</b>Saved</span><span><b>'+opps.filter(o=>/applying|applied|submitted|in progress/i.test(String(o.status||''))).length+'</b>Applications</span><span><b>'+awarded+'</b>Awards</span></div></section>',
      quick:'<section class="v630-card v630-quick">'+heading('Quick school actions','The tools you use most')+
        '<div class="v630-quick-grid"><button data-v630-action="assignment">＋ Assignment</button><button data-v630-go="courses">▦ Courses</button><button data-v630-action="note">✎ Note</button><button data-v630-go="degree">▤ Degree</button><button data-v630-go="plan">▣ Planner</button></div></section>'
    };
    host.className='v630-overview';
    host.innerHTML=
      '<div class="v630-dashboard-grid v711-dashboard">'+
      ['left','right'].map(col=>{const keys=col==='left'?['courses','deadlines']:['calendar','degree','quick'];return '<div class="v711-overview-column v711-'+col+'">'+p.sections.filter(k=>keys.includes(k)&&!p.hiddenSections.includes(k)).map(k=>sections[k]||'').join('')+'</div>';}).join('')+
      (!p.hiddenSections.includes('scholarships')?sections.scholarships:'')+'</div>';
    bindHubActions(host);
  }
  function renderCourses() {
    const host=document.querySelector('#schoolHubBody');if(!host)return;
    const courses=activeCourses(),tasks=activeTasks().slice(0,3);
    host.className='v630-course-hub';
    host.innerHTML=
      '<div class="v630-course-hub-grid"><section class="v630-card">'+heading('My Courses',courses.length+' active course'+(courses.length===1?'':'s'))+
      '<div class="v630-courses-grid">'+(courses.length?courses.map(courseCard).join(''):'<p class="v630-empty">No courses yet.</p>')+'</div>'+
      '<div class="v630-bottom-actions"><button type="button" class="v630-text-action" data-v632-manage-cards>✦ Customize cards</button><button type="button" class="v630-main-button" data-v630-action="course">＋ Add course</button></div></section>'+
      '<section class="v630-card">'+heading('Next on your radar','Across your active courses')+
      (tasks.length?tasks.map(v707DueRow).join(''):'<p class="v630-empty">No upcoming assignments.</p>')+
      '<button type="button" class="v630-text-action" data-v630-go="flow">All assignments →</button></section></div>';
    bindHubActions(host);
  }
  function bindHubActions(host) {
    paintCourseCards(host);
    host.querySelectorAll('[data-v632-customize-card]').forEach(el=>el.addEventListener('click',()=>openCourseCardCustomizer(el.dataset.v632CustomizeCard)));
    const manage=host.querySelector('[data-v632-manage-cards]');
    if(manage)manage.onclick=()=>openCourseCardManager();
    host.querySelectorAll('[data-v630-go]').forEach(el=>el.addEventListener('click',()=>goto(el.dataset.v630Go)));
    host.querySelectorAll('[data-v630-course]').forEach(el=>el.addEventListener('click',()=>{
      const course=state.courses.find(c=>c.id===el.dataset.v630Course);
      if(!course)return;schoolCourseId=course.id;schoolTab='overview';renderSchool();
    }));
    host.querySelectorAll('[data-v630-editcourse]').forEach(el=>el.addEventListener('click',()=>openEditor('course',el.dataset.v630Editcourse)));
    host.querySelectorAll('[data-v630-edit-task]').forEach(el=>el.addEventListener('click',()=>openEditor('task',el.dataset.v630EditTask)));
    host.querySelectorAll('[data-v630-action]').forEach(el=>el.addEventListener('click',()=>{
      const kind=el.dataset.v630Action;
      if(kind==='assignment')openEditor('task',null,{spaceId:'school',type:'Assignment'});
      else if(kind==='course')openEditor('course');
      else if(kind==='note')openEditor('note',null,{spaceId:'school'});
    }));
    host.querySelectorAll('[data-v630-calendar],[data-v630-date]').forEach(el=>el.addEventListener('click',()=>{
      const d=el.dataset.v630Date||todayISO();
      selectedDate=d;calendarCursor=new Date(d+'T12:00:00');setView('calendar');
    }));
  }
  function renderHeader(root) {
    const nav=root.querySelector('.schoolHubNav');if(!nav)return;
    const prefs=settings();
    root.classList.add('v630-school');root.classList.remove('v630-course-theme');
    root.style.setProperty('--v630-accent',prefs.accent);
    root.style.setProperty('--v630-selection',prefs.selection);
    root.style.setProperty('--v630-accent-on',foreground(prefs.accent));
    root.style.setProperty('--v630-selection-on',foreground(prefs.selection));
    root.style.setProperty('--v630-accent-soft',mixHex(prefs.accent,'#ffffff',0.88));
    root.style.setProperty('--v630-selection-soft',mixHex(prefs.selection,'#ffffff',0.88));
    root.style.setProperty('--v630-background',prefs.background);
    root.classList.toggle('v630-compact',prefs.density==='compact');
    root.classList.toggle('v630-focused',prefs.width==='focused');
    root.classList.toggle('v630-wide',prefs.width==='wide');
    const tabs=prefs.tabs.filter(t=>!prefs.hiddenTabs.includes(t)||t===schoolView);
    const old=nav.parentElement.querySelector('.v630-titlebar');
    if(old)old.remove();
    const header=document.createElement('div');
    header.className='v630-titlebar';
    const names=Object.fromEntries(VIEWS);
    header.innerHTML='<div>'+
      '<h1>School</h1></div>'+
      '<button type="button" class="v630-customize">✦ Customize</button>';
    nav.before(header);
    header.querySelector('button').addEventListener('click',openCustomization);
    nav.innerHTML=tabs.map(id=>'<button type="button" data-v630-tab="'+id+'" class="'+(schoolView===id?'active':'')+'">'+esc(names[id]||id)+'</button>').join('');
    nav.querySelectorAll('[data-v630-tab]').forEach(el=>el.addEventListener('click',()=>goto(el.dataset.v630Tab)));
    if(schoolView==='plan'){
      const back=document.createElement('button');back.type='button';back.className='v630-plan-back';back.textContent='← School overview';
      back.onclick=()=>goto('overview');nav.after(back);
    }
  }
  function openCustomization(legacyOnly=false) {
    const U=window.LifeHubUniversalCustomize;if(U&&legacyOnly!==true){const p=settings(),labels={courses:'My Courses',deadlines:'Upcoming coursework',calendar:'Academic calendar',degree:'Degree progress',scholarships:'Scholarships',quick:'Quick actions'},cards=DEFAULT_SECTIONS.map(id=>({id,name:labels[id],essential:['courses','deadlines'].includes(id)}));const base={order:p.sections,hidden:p.hiddenSections};return U.open({name:'School',title:'Customize School',values:U.pageValues('school',{...p,follow:false,bg:p.background,contentWidth:p.width}),cards,layouts:{default:base,...(state.settings.universalCustomizeV737?.schoolLayouts||{})},layoutFields:[['density','Spacing','Space between cards.',['compact','comfortable']],['contentWidth','Content width','Dashboard width.',['focused','standard','wide']]],legacy:()=>openCustomization(true),onSave:(d,ls)=>{U.savePage('school',d);state.settings.universalCustomizeV737.schoolLayouts=ls;const t=U.pageTheme('school');state.settings.schoolFigma={...p,width:d.contentWidth,density:d.density,accent:t.accent,selection:state.settings.schoolFigma?.selection||p.selection,background:t.bg,courseCards:{...p.courseCards}};save();renderSchool();U.decoratePage();}});}

    const prior=document.querySelector('#v630-school-dialog');if(prior)prior.remove();
    const draft=settings();
    const dialog=document.createElement('div');
    dialog.id='v630-school-dialog';
    dialog.className='v630-dialog-cover';
    dialog.innerHTML='<div class="v630-dialog" role="dialog" aria-modal="true" aria-labelledby="v630-dlg-title">'+
      '<div class="v630-dialog-heading"><div><small>PERSONALIZE YOUR SPACE</small><h2 id="v630-dlg-title">Customize School</h2><p>'+PREVIEW_NOTE+'</p></div><button class="v630-dialog-close" type="button" aria-label="Close customization">×</button></div>'+
      '<div class="v630-dialog-content v703-calendar-style"><section class="v703-setting-card"><h3>Appearance</h3>'+window.LifeHubColorPresetsV704.markup(draft.accent)+
      '<div class="v630-setting"><span>Background</span><div class="v630-swatches" data-v630-colors="background"></div></div>'+
      '<div class="v630-setting"><span>Buttons & accent</span><div class="v630-swatches" data-v630-colors="accent"></div></div>'+
      '<div class="v630-setting"><span>Selected tab & highlights</span><div class="v630-swatches" data-v630-colors="selection"></div></div>'+
      ''+
      '</section><section class="v703-setting-card"><h3>Layout & spacing</h3><div class="v703-field-grid"><label>Content width<select data-v630-select="width"><option value="focused">Focused</option><option value="standard">Standard</option><option value="wide">Wide</option></select></label>'+
      '<label>Spacing<select data-v630-select="density"><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label></div></section>'+
      '<section class="v703-setting-card"><h3>Visible tabs</h3><p>Overview stays visible.</p><div data-v630-editor="tabs"></div></section>'+
      '<section class="v703-setting-card"><h3>Dashboard cards</h3><div data-v630-editor="sections"></div></section>'+
      '<section class="v703-setting-card"><h3>Course card appearance</h3><div class="v632-manage-list">'+activeCourses().map(c=>'<button type="button" data-v632-edit-from-settings="'+esc(c.id)+'">✦ Customize '+esc(c.name||'Course')+'</button>').join('')+'</div>'+
      '<button type="button" class="v630-course-settings">Course cards →</button></section></div>'+
      '<div class="v630-dialog-footer"><button type="button" data-v630-reset>Reset defaults</button><button type="button" data-v630-cancel>Cancel</button><button type="button" class="v630-save" data-v630-save>Save preferences</button></div></div>';
    document.body.appendChild(dialog);
    const close=()=>{document.removeEventListener('keydown',escapeHandler);dialog.remove();};
    dialog.querySelector('.v630-dialog-close').onclick=close;
    dialog.querySelector('[data-v630-cancel]').onclick=close;
    dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
    const escapeHandler=e=>{if(e.key==='Escape'){close();document.removeEventListener('keydown',escapeHandler);}};
    document.addEventListener('keydown',escapeHandler,{once:true});
    dialog.querySelectorAll('[data-v630-select]').forEach(select=>{
      select.value=draft[select.dataset.v630Select];
      select.onchange=()=>{draft[select.dataset.v630Select]=select.value;};
    });
    function paintSwatches(){
      for(const key of ['background','accent','selection']){
        const choices=key==='accent'?TONES:key==='selection'?SELECTED:PAPER;
        const parent=dialog.querySelector('[data-v630-colors="'+key+'"]');
        parent.innerHTML=choices.map(c=>'<button type="button" data-color="'+c+'" style="background:'+c+'" aria-label="'+key+' '+c+'" aria-pressed="'+(draft[key]===c)+'">'+(draft[key]===c?'✓':'')+'</button>').join('')+
          '<label class="v630-custom-color"><span>Custom</span><input aria-label="Pick custom '+key+' color" type="color" data-v630-color-input="'+key+'" value="'+draft[key]+'"></label>'+
          '<input class="v630-hex-field" aria-label="'+key+' hexadecimal color" maxlength="7" value="'+draft[key]+'" data-v630-hex="'+key+'">';
        parent.querySelectorAll('[data-color]').forEach(btn=>btn.onclick=()=>{draft[key]=btn.dataset.color;paintSwatches();});
        parent.querySelector('[data-v630-color-input]').oninput=e=>{draft[key]=e.target.value;parent.querySelector('[data-v630-hex]').value=draft[key];};
        parent.querySelector('[data-v630-color-input]').onchange=paintSwatches;
        parent.querySelector('[data-v630-hex]').onchange=e=>{const candidate=e.target.value.trim();if(/^#[0-9a-f]{6}$/i.test(candidate))draft[key]=candidate.toLowerCase();paintSwatches();};
      }
      window.LifeHubColorPresetsV704.mark(dialog,draft.accent);
    }
    const titles=Object.fromEntries(VIEWS);
    titles.deadlines='Upcoming coursework';titles.calendar='Academic calendar';titles.degree='Degree progress';titles.courses='My Courses';titles.scholarships='Scholarships';titles.quick='Quick actions';
    function editor(kind) {
      const isTabs=kind==='tabs',items=draft[kind],hidden=draft[isTabs?'hiddenTabs':'hiddenSections'];
      const host=dialog.querySelector('[data-v630-editor="'+kind+'"]');
      host.innerHTML=items.map((id,i)=>'<div class="v630-order-row"><label><input type="checkbox" data-v630-toggle="'+id+'" '+(!hidden.includes(id)?'checked':'')+(isTabs&&id==='overview'?' disabled':'')+'><span>'+esc(titles[id]||id)+'</span></label><div><button type="button" data-v630-up="'+id+'"'+(i===0?' disabled':'')+' aria-label="Move '+esc(id)+' up">↑</button><button type="button" data-v630-down="'+id+'"'+(i===items.length-1?' disabled':'')+' aria-label="Move '+esc(id)+' down">↓</button></div></div>').join('');
      host.querySelectorAll('[data-v630-toggle]').forEach(el=>el.onchange=()=>{
        const id=el.dataset.v630Toggle;if(id==='overview')return;
        const ix=hidden.indexOf(id);
        if(el.checked&&ix>=0)hidden.splice(ix,1);
        if(!el.checked&&ix<0)hidden.push(id);
      });
      ['up','down'].forEach(direction=>host.querySelectorAll('[data-v630-'+direction+']').forEach(btn=>btn.onclick=()=>{
        const id=btn.dataset['v630'+direction[0].toUpperCase()+direction.slice(1)];
        const i=items.indexOf(id),j=i+(direction==='up'?-1:1);
        if(j<0||j>=items.length)return;
        [items[i],items[j]]=[items[j],items[i]];editor(kind);
      }));
    }
    dialog.querySelectorAll('[data-lh-color-preset]').forEach(button=>button.onclick=()=>{const palette=window.LifeHubColorPresetsV704.choose(button.dataset.lhColorPreset);if(!palette)return;draft.accent=palette.accent;draft.selection=palette.accent;draft.background=palette.background;paint();});
    function paint(){paintSwatches();window.LifeHubColorPresetsV704.mark(dialog,draft.accent);editor('tabs');editor('sections');dialog.querySelectorAll('[data-v630-select]').forEach(el=>el.value=draft[el.dataset.v630Select]);}
    dialog.querySelector('[data-v630-reset]').onclick=()=>{Object.assign(draft,snapshot());paint();};
    dialog.querySelector('.v630-course-settings').onclick=()=>{close();goto('courses');};
    dialog.querySelectorAll('[data-v632-edit-from-settings]').forEach(b=>b.onclick=()=>{close();openCourseCardCustomizer(b.dataset.v632EditFromSettings);});
    dialog.querySelector('[data-v630-save]').onclick=()=>{
      state.settings=state.settings||{};
      state.settings.schoolFigma={
        tabs:draft.tabs.slice(),sections:draft.sections.slice(),hiddenTabs:draft.hiddenTabs.slice(),
        hiddenSections:draft.hiddenSections.slice(),width:draft.width,density:draft.density,
        accent:draft.accent,selection:draft.selection,background:draft.background,
        courseCards:{...settings().courseCards}
      };
      save();close();renderSchool();toast('School preferences saved');
    };
    paint();
    dialog.querySelector('.v630-dialog-close').focus();
  }

  let v630Legacy = '';
  let v630AssignmentFilter = 'open';
  let v630AssignmentSearch = '';
  let v630ScholarshipFilter = 'all';
  let v630ScholarshipSearch = '';

  function metricCard(name,number,caption) {
    return '<div class="v630-metric"><small>'+esc(name)+'</small><strong>'+esc(number)+'</strong><span>'+esc(caption||'')+'</span></div>';
  }
  function goCourseTab(courseId,tab) {
    const c=state.courses.find(c=>c.id===courseId);
    if(!c)return;
    schoolCourseId=c.id;schoolTab=tab;renderSchool();
  }


  // v708: all summaries derive from the original synced records.
  const v708Colors={good:'#77a58a',warn:'#d9b64c',bad:'#cb747a',neutral:'#b9b1c2'};for(const tone of ['good','warn','bad'])document.documentElement?.style?.setProperty('--lh-grade-'+tone,v708Colors[tone]);
  const v708Ink={good:'#477252',warn:'#8c622d',bad:'#a34450',neutral:'#746d78'};
  function v708CourseColor(id){
    // Planned-work colors inherit the School/global Design Studio accent. A
    // deliberately customized course-card primary color remains authoritative.
    const courses=state.courses||[],index=courses.findIndex(x=>x.id===id);
    const custom=settings().courseCards?.[id];
    if(custom?.primary && /^#[0-9a-f]{6}$/i.test(custom.primary))return custom.primary;
    const accent=settings().accent;
    const paper=safeHex(state.settings.appearance?.paper,[],'#fffdfa');
    return mixHex(accent,paper,[0,.18,.34,.49][Math.max(0,index)%4]);
  }
  function v708Target(c){
    const v=c.targetGrade;
    return v!=null&&String(v).trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=100?Number(v):null;
  }
  function v708GradeState(g,t){return g===null||!Number.isFinite(g)||t===null?'neutral':g>=t?'good':g>=t-10?'warn':'bad';}
  function v708Stage(o){
    const s=String(o.status||'Saved').toLowerCase().trim();
    if(/closed|rejected|withdrawn|declined|not selected|unsuccessful|not awarded/.test(s))return 'closed';
    if(/award|won|received/.test(s))return 'awarded';
    if(/submitted|applied|finalist|interview|offer/.test(s))return 'submitted';
    if(/prepar|progress|applying|research|draft|working|started/.test(s)&&!/^not started$/.test(s))return 'progress';
    return 'saved';
  }
  function v708ScholarColor(o){return ({awarded:v708Colors.good,submitted:v708Colors.good,progress:v708Colors.warn,saved:v708Colors.bad,closed:v708Colors.neutral})[v708Stage(o)];}
  function v708Metric(label,value,detail='',tone='neutral'){
    return '<div class="v708-metric"><strong style="color:'+v708Ink[tone]+'">'+esc(String(value))+'</strong><span>'+esc(label)+'</span>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</div>';
  }
  function v708Date(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function v708Week(date,offset=0){
    const d=new Date(date+'T12:00:00');d.setDate(d.getDate()-(d.getDay()+6)%7+offset*7);
    return Array.from({length:7},(_,i)=>{const x=new Date(d);x.setDate(x.getDate()+i);return v708Date(x);});
  }
  let v708WeekOffset=0;
  function v708WeeklyData(open){
    const week=v708Week(todayISO(),v708WeekOffset),start=week[0],end=week[6],today=todayISO();
    const due=open.filter(t=>t.date>=start&&t.date<=end);
    const scheduled=due.filter(t=>t.workDate&&t.workDate<=t.date);
    const needs=due.filter(t=>!t.workDate||t.workDate>t.date);
    const overdue=v708WeekOffset===0?open.filter(t=>t.date&&t.date<today&&(!t.workDate||t.workDate>t.date)):[];
    return {week,due,scheduled,needs,unscheduled:[...new Map([...needs,...overdue].map(t=>[t.id,t])).values()],planned:open.filter(t=>t.workDate>=start&&t.workDate<=end)};
  }
  function v708PlannerOverview(open){
    const d=v708WeeklyData(open);
    const days=d.week.map(date=>{
      const groups=new Map();
      for(const t of d.planned.filter(t=>t.workDate===date)){const m=Number(t.minutes);if(Number.isFinite(m)&&m>0)groups.set(t.courseId||'',(groups.get(t.courseId||'')||0)+m);}
      return {date,groups,total:[...groups.values()].reduce((a,b)=>a+b,0)};
    });
    const max=Math.max(60,...days.map(x=>x.total));
    const ids=[...new Set(days.flatMap(x=>[...x.groups.keys()]))];
    const label=id=>(state.courses||[]).find(c=>c.id===id)?.name||'General School';
    return '<section class="v630-card v708-week"><div class="v708-top"><div><h2>Weekly workload</h2><p>'+esc(fmtDate(d.week[0])+' – '+fmtDate(d.week[6]))+'</p></div><div class="v708-controls"><button type="button" class="v630-text-action" data-v708-week="-1" aria-label="Previous week">‹</button><button type="button" class="v630-text-action" data-v708-week="0">This week</button><button type="button" class="v630-text-action" data-v708-week="1" aria-label="Next week">›</button></div></div>'+
      '<div class="v708-week-body"><div><div class="v708-metrics v708-three">'+v708Metric('Work due',d.due.length)+v708Metric('Work scheduled',d.scheduled.length)+v708Metric('Needs scheduling',d.needs.length,'',d.needs.length?'warn':'good')+'</div><p class="v708-hint">Plan work before the deadline. '+d.unscheduled.length+' item(s) need a work date or revised work date.</p><button type="button" class="v630-text-action" data-v708-review>Review unscheduled work →</button></div>'+
      '<div class="v708-chart"><strong>Planned work by day</strong><p>Estimated hours on scheduled tasks only</p><div class="v708-bars">'+days.map(x=>'<div class="v708-day"><small>'+esc((x.total/60).toFixed(1)+'h')+'</small><div class="v708-bar-stack" title="'+esc(fmtDate(x.date)+': '+(x.total/60).toFixed(1)+' hours')+'">'+[...x.groups].map(([id,m])=>'<i style="height:'+(100*m/max)+'%;background:'+v708CourseColor(id)+'" title="'+esc(label(id)+': '+m+' min')+'"></i>').join('')+'</div><span>'+esc(new Date(x.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'}))+'</span></div>').join('')+'</div><div class="v708-legend">'+ids.map(id=>'<span><i style="background:'+v708CourseColor(id)+'"></i>'+esc(label(id))+'</span>').join('')+(ids.length?'':'<span>No estimated work scheduled.</span>')+'</div></div></div></section>';
  }
  function v708Unscheduled(open){
    const d=v708WeeklyData(open);
    return '<section class="v630-card v708-unscheduled" id="v708-unscheduled">'+heading('Needs scheduling','Selected week · overdue items included in current week')+
      (d.unscheduled.map(t=>{const checks=Array.isArray(t.checklist)?t.checklist.filter(x=>x&&typeof x==='object'):[];const meta=[taskCourse(t),t.date?'Due '+fmtDate(t.date):'No deadline',t.workDate?'Work '+fmtDate(t.workDate):'No work date',checks.length?checks.filter(x=>x.done).length+'/'+checks.length+' tasks':''].filter(Boolean).join(' · ');
        return '<div class="v708-unscheduled-row" style="--v708-rail:'+v708CourseColor(t.courseId)+'"><div><strong>'+esc(t.title||'Task')+'</strong><small>'+esc(meta)+'</small></div><button type="button" class="v630-text-action" data-v708-schedule="'+esc(t.id)+'">Schedule →</button></div>';
      }).join('')||'<p class="v630-empty">All work due this week has a planned work date.</p>')+'</section>';
  }
  function v708Credit(c){
    if(Number(c.credits)>0)return Number(c.credits);
    const matches=(state.degreeTracker?.courses||[]).filter(d=>c.code&&String(d.code||'').replace(/\s/g,'').toUpperCase()===String(c.code).replace(/\s/g,'').toUpperCase());
    return matches.length===1&&Number(matches[0].credits)>0?Number(matches[0].credits):null;
  }
  function v708GradePoints(g){return g>=90?4:g>=80?3:g>=70?2:g>=60?1:0;}
  function v708Gpa(rows){
    const graded=rows.filter(r=>r.grade!==null),credits=graded.reduce((n,r)=>n+(v708Credit(r.c)||0),0),missing=graded.filter(r=>v708Credit(r.c)===null).length;
    return {value:credits&&!missing?(graded.reduce((n,r)=>n+v708GradePoints(r.grade)*v708Credit(r.c),0)/credits).toFixed(2):'—',missing,credits};
  }
  function v708Funding(o){const raw=String(o.amount||o.salary||'').trim();if(!/^\$?\s*\d[\d,]*(?:\.\d{1,2})?$/.test(raw))return null;const n=Number(raw.replace(/[$,\s]/g,''));return Number.isFinite(n)&&n>=0?n:null;}
  function v708Money(n){return n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0});}

  function renderPlannerLayout() {
    const host=document.querySelector('#schoolHubBody');
    if(!host)return;
    // The original renderer already created and bound these three sections.
    // Move the real DOM nodes; do not duplicate tasks or replace the original handlers.
    const existing=Array.from(host.querySelectorAll(':scope > .schoolSection'));
    const today=todayISO();
    const open=activeTasks();
    host.className='v632-planner v633-planner v708-planner';
    host.innerHTML=v708PlannerOverview(open)+
      '<div class="v633-planner-grid">'+
        '<div class="v633-planner-timeline-target"></div>'+
        '<aside class="v630-card v633-planner-quick">'+heading('Quick actions','Keep your day moving')+
          '<div class="v633-planner-actions">'+
            '<button type="button" class="v630-main-button" data-v633-planner-action="add">＋ Plan a task</button>'+
            '<button type="button" class="v633-planner-action" data-v633-planner-action="assignments">View assignments →</button>'+
            '<button type="button" class="v633-planner-action" data-v633-planner-action="calendar">Open calendar →</button>'+
            '<button type="button" class="v633-planner-action" data-v633-planner-action="courses">Go to courses →</button>'+
          '</div>'+
          '<p class="v633-planner-help">Your work dates, class schedule and due dates remain connected to their original records.</p>'+
        '</aside>'+
      '</div>'+
      '<div class="v633-planner-lower">'+v708Unscheduled(open)+'<div class="v633-planner-assignments-target"></div>'+
        '<div class="v633-planner-exams-target"></div></div>';
    const destinations=['.v633-planner-timeline-target','.v633-planner-assignments-target','.v633-planner-exams-target'];
    existing.forEach((section,i)=>{
      const target=host.querySelector(destinations[i])||host.querySelector('.v633-planner-lower');
      target.appendChild(section);
      section.classList.add('v633-planner-section');
    });
    host.querySelectorAll('[data-v708-week]').forEach(b=>b.onclick=()=>{const n=Number(b.dataset.v708Week);v708WeekOffset=n===0?0:v708WeekOffset+n;renderSchool();});
    host.querySelector('[data-v708-review]').onclick=()=>host.querySelector('#v708-unscheduled')?.scrollIntoView({block:'start',behavior:'smooth'});
    host.querySelectorAll('[data-v708-schedule]').forEach(b=>b.onclick=()=>openEditor('task',b.dataset.v708Schedule));
    host.querySelectorAll('.schoolTimelineRow').forEach(row=>{const button=row.querySelector('[data-course],[data-id]');if(!button)return;const t=state.tasks.find(t=>t.id===button.dataset.id);row.style.setProperty('--v708-rail',v708CourseColor(button.dataset.course||t?.courseId));row.classList.add('v708-timeline-row');});
    const title=existing[0]&&existing[0].querySelector('.sectionTitle');
    if(title)title.textContent='Today’s timeline';
    host.querySelectorAll('[data-v633-planner-action]').forEach(button=>button.onclick=()=>{
      const action=button.dataset.v633PlannerAction;
      if(action==='add')openEditor('task',null,{spaceId:'school',type:'Task',workDate:today});
      else if(action==='assignments')goto('flow');
      else if(action==='courses')goto('courses');
      else if(action==='calendar'){
        selectedDate=today;
        calendarCursor=new Date(today+'T12:00:00');
        setView('calendar');
      }
    });
  }

  function renderAssignments() {
    const root=document.querySelector('#schoolHubBody');if(!root)return;
    const all=(state.tasks||[]).filter(t=>t.spaceId==='school'||t.courseId);
    const open=all.filter(isTaskOpen);
    const overdue=open.filter(t=>t.date&&t.date<todayISO());
    const completed=all.filter(isTaskDone);
    const filtered=all.slice().sort((a,b)=>(a.date||'9999-12-31').localeCompare(b.date||'9999-12-31'));
    const buttons=[['open','Upcoming'],['all','All'],['done','Completed'],['archived','Archived']];
    root.className='v630-tab-layout';
    root.innerHTML=
      '<section class="v630-card">'+heading('Assignment overview','Based on your saved coursework')+
      '<div class="v630-metrics">'+metricCard('UPCOMING',open.length,'Not completed')+metricCard('OVERDUE',overdue.length,'Need attention')+metricCard('COMPLETED',completed.length,'Previously finished')+'</div></section>'+
      '<section class="v630-card">'+heading('All assignments','Search, filter, or open any assignment')+
      '<div class="v630-toolbar"><div class="v630-tab-filters">'+buttons.map(([id,name])=>'<button type="button" data-v630-filter="'+id+'" class="'+(v630AssignmentFilter===id?'active':'')+'">'+name+'</button>').join('')+'</div>'+
      '<input type="search" class="v630-search" data-v630-assignment-search placeholder="Search assignments or course" value="'+esc(v630AssignmentSearch)+'" aria-label="Search assignments">'+
      '<button type="button" class="v630-main-button" data-v630-action="assignment">＋ Add assignment</button></div>'+
      '<div class="v630-rows" id="v630-assignment-rows">'+filtered.map(t=>
        '<div class="v630-assignment-row" data-v630-task-row="'+esc(t.id)+'" data-status="'+esc(t.status||'Not Started')+'" data-done="'+(isTaskDone(t)?'1':'0')+'" data-archived="'+(t.status==='Archived'?'1':'0')+'">'+
        '<input type="checkbox" data-v630-done="'+esc(t.id)+'" '+(isTaskDone(t)?'checked':'')+(t.status==='Archived'?' disabled':'')+' aria-label="Mark '+esc(t.title||'assignment')+' complete">'+
        '<button type="button" class="v630-due-row" data-v630-edit-task="'+esc(t.id)+'"><span class="v630-date">'+esc(t.date?fmtDate(t.date):'No date')+'</span>'+
        '<span><strong>'+esc(t.title||'Assignment')+'</strong><small>'+esc(taskCourse(t))+' · '+esc(t.type||'Academic item')+'</small></span></button>'+
        '<span class="v630-row-status">'+esc(t.status||'Not Started')+'</span>'+
        (!isTaskDone(t)&&t.status!=='Archived'?'<button type="button" class="v630-focus-btn" data-v630-focus="'+esc(t.id)+'" aria-label="Start focus on '+esc(t.title||'assignment')+'">▶ Focus</button>':'')+
        '</div>').join('')+'</div>'+
      '<p class="v630-empty" id="v630-assignments-empty" hidden>No assignments match these filters.</p>'+
      '<div class="v630-bottom-actions"><button type="button" class="v630-text-action" data-v630-legacy="flow">Open original Focus Flow planner →</button></div></section>';
    bindHubActions(root);
    root.querySelectorAll('[data-v630-filter]').forEach(el=>el.onclick=()=>{
      v630AssignmentFilter=el.dataset.v630Filter;
      root.querySelectorAll('[data-v630-filter]').forEach(b=>b.classList.toggle('active',b===el));
      filterRows();
    });
    const search=root.querySelector('[data-v630-assignment-search]');
    search.oninput=()=>{v630AssignmentSearch=search.value;filterRows();};
    function filterRows() {
      const query=v630AssignmentSearch.trim().toLowerCase();
      let visible=0;
      root.querySelectorAll('[data-v630-task-row]').forEach(row=>{
        const isRowDone=row.dataset.done==='1',isRowArch=row.dataset.archived==='1';
        const matchFilter=v630AssignmentFilter==='all'||(v630AssignmentFilter==='open'&&!isRowDone&&!isRowArch)||
          (v630AssignmentFilter==='done'&&isRowDone)||(v630AssignmentFilter==='archived'&&isRowArch);
        const matchQuery=!query||row.textContent.toLowerCase().includes(query);
        row.hidden=!(matchFilter&&matchQuery);
        if(!row.hidden)visible++;
      });
      root.querySelector('#v630-assignments-empty').hidden=visible>0;
    }
    root.querySelectorAll('[data-v630-done]').forEach(el=>el.onchange=()=>{
      const t=state.tasks.find(t=>t.id===el.dataset.v630Done);if(!t||t.status==='Archived')return;
      setSchoolTaskDone(t,el.checked);save();renderSchool();
    });
    root.querySelectorAll('[data-v630-focus]').forEach(el=>el.onclick=e=>{
      e.stopPropagation();
      const t=(state.tasks||[]).find(x=>String(x.id)===String(el.dataset.v630Focus));
      if(t)window.LifeHubTodayV734?.startFocusForTask?.({...t,_taskSource:'task'});
    });
    filterRows();
    bindLegacyActions(root);
  }

  function renderGrades(){
    const root=document.querySelector('#schoolHubBody');if(!root)return;
    const courses=activeCourses().filter(c=>c.status!=='Upcoming'&&c.active!==false);
    const rows=courses.map(c=>{const raw=schoolCourseGrade(c),grade=raw!==null&&Number.isFinite(raw)?raw:null,target=v708Target(c);return {c,grade,target,tone:v708GradeState(grade,target)};});
    const graded=rows.filter(r=>r.grade!==null&&r.target!==null),good=graded.filter(r=>r.tone==='good'),warn=graded.filter(r=>r.tone==='warn'),bad=graded.filter(r=>r.tone==='bad');
    const attention=[...warn,...bad].sort((a,b)=>(a.grade-a.target)-(b.grade-b.target))[0],gpa=v708Gpa(rows);
    const opts=courses.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name||'Course')+'</option>').join('');
    const counts=[['good',good.length],['warn',warn.length],['bad',bad.length],['neutral',rows.length-graded.length]];
    root.className='v630-tab-layout v708-grades';
    root.innerHTML='<section class="v630-card v708-standing"><div class="v708-top"><div><h2>Academic standing</h2><p>Current semester · based on recorded grades</p></div><button type="button" class="v630-text-action" data-v630-legacy="grades">Gradebook tools →</button></div>'+
      '<div class="v708-metrics v708-four">'+v708Metric('Est. semester GPA',gpa.value,gpa.missing?'Set missing course credits':gpa.credits?'4.0 whole-letter estimate':'No graded courses')+v708Metric('Courses on target',good.length+'/'+graded.length,'','good')+v708Metric('Approaching target',warn.length,'','warn')+v708Metric('Below target',bad.length,'','bad')+'</div>'+
      '<div class="v708-standing-bar" aria-label="Course standing distribution">'+counts.filter(x=>x[1]>0).map(([tone,n])=>'<i style="width:'+(100*n/Math.max(rows.length,1))+'%;background:'+v708Colors[tone]+'" title="'+esc(tone+': '+n)+'"></i>').join('')+'</div>'+
      (attention?'<div class="v708-attention" style="--v708-rail:'+v708Colors[attention.tone]+'"><div><small>COURSE NEEDING ATTENTION</small><strong>'+esc(attention.c.name)+'</strong></div><span>Current '+attention.grade.toFixed(1)+'% · Target '+attention.target+'%</span><button class="v630-text-action" type="button" data-v630-course-grade="'+esc(attention.c.id)+'">'+(attention.target-attention.grade).toFixed(1)+' pts below →</button></div>':'<p class="v708-hint">'+(graded.length?'All courses with targets are on target.':'Set course targets to see academic standing.')+'</p>')+'</section>'+
      '<div class="v708-grade-grid"><section class="v630-card">'+heading('Grades by course','Current grades and individual targets')+
      (rows.map(r=>{const c=r.c,fill=r.grade===null?0:Math.max(0,Math.min(100,r.grade));const msg=r.grade===null?'No grades yet':r.target===null?'Target not set':r.tone==='good'?'On target':r.tone==='warn'?'Within 10 points':'Below target';
        return '<div class="v708-grade-row" style="--v708-rail:'+v708CourseColor(c.id)+'"><div class="v708-grade-top"><strong>'+esc(c.name||'Course')+'</strong><b>'+(r.grade===null?'—':r.grade.toFixed(2)+'%')+'</b></div><div class="v708-grade-bar" role="progressbar" aria-label="'+esc(c.name||'Course')+' current grade" aria-valuemin="0" aria-valuemax="100"'+(r.grade===null?'':' aria-valuenow="'+fill+'"')+'><i style="width:'+fill+'%;background:'+v708Colors[r.tone]+'"></i></div><div class="v708-grade-bottom"><span style="color:'+v708Ink[r.tone]+'">'+esc(msg+(r.target===null?'':' · Goal '+r.target+'%'))+'</span><button class="v630-text-action" type="button" data-v708-grade-settings="'+esc(c.id)+'">Target / credits</button><button class="v630-text-action" type="button" data-v630-course-grade="'+esc(c.id)+'">Gradebook →</button></div></div>';
      }).join('')||'<p class="v630-empty">No active courses yet.</p>')+
      '<div class="v630-bottom-actions"><button type="button" class="v630-text-action" data-v630-legacy="grades">Original grades overview →</button></div></section>'+
      '<aside class="v708-grade-aside"><section class="v630-card">'+heading('Canvas grade import','Review and match imported scores')+'<p class="v708-hint">Choose a course to open its existing gradebook import tools.</p><select aria-label="Course for import" data-v708-import-course>'+opts+'</select><button type="button" class="v630-main-button" data-v708-import>Open gradebook import →</button></section>'+
      '<section class="v630-card">'+heading('What-if grade calculator','Explore a hypothetical score without changing saved grades')+'<label>Course<select data-v708-calc-course>'+opts+'</select></label><label>Target grade (%)<input data-v708-calc-target type="number" min="0" max="100" step="0.1" value="90"></label><label>Remaining weight (%)<input data-v708-calc-weight type="number" min="0.1" max="100" step="0.1" placeholder="e.g. 30"></label><button type="button" class="v630-main-button" data-v708-calc>Calculate →</button><p data-v708-calc-result class="v708-hint" aria-live="polite"></p></section></aside></div>';
    root.querySelectorAll('[data-v630-course-grade]').forEach(el=>el.onclick=()=>goCourseTab(el.dataset.v630CourseGrade,'grades'));
    root.querySelectorAll('[data-v708-grade-settings]').forEach(el=>el.onclick=()=>{
      const c=courses.find(x=>x.id===el.dataset.v708GradeSettings);if(!c)return;
      const target=window.prompt('Target grade (0–100). Leave blank to clear.',v708Target(c)??'');if(target===null)return;
      if(target.trim()!==''&&(!Number.isFinite(Number(target))||Number(target)<0||Number(target)>100)){window.alert('Enter a grade between 0 and 100.');return;}
      const credits=window.prompt('Course credit hours. Leave blank if unknown.',v708Credit(c)??'');if(credits===null)return;
      if(credits.trim()!==''&&(!Number.isFinite(Number(credits))||Number(credits)<=0)){window.alert('Enter positive credit hours.');return;}
      c.targetGrade=target.trim()===''?'':Number(target);c.credits=credits.trim()===''?'':Number(credits);save();renderSchool();
    });
    root.querySelector('[data-v708-import]').onclick=()=>{const id=root.querySelector('[data-v708-import-course]').value;if(id)goCourseTab(id,'grades');};
    const sel=root.querySelector('[data-v708-calc-course]'),target=root.querySelector('[data-v708-calc-target]'),weight=root.querySelector('[data-v708-calc-weight]'),result=root.querySelector('[data-v708-calc-result]');
    function syncTarget(){const c=courses.find(x=>x.id===sel.value);target.value=c?(v708Target(c)??90):90;result.textContent='';}
    sel.onchange=syncTarget;syncTarget();
    root.querySelector('[data-v708-calc]').onclick=()=>{const r=rows.find(x=>x.c.id===sel.value),t=Number(target.value),w=Number(weight.value)/100;if(!r||r.grade===null){result.textContent='Select a course with recorded grades.';return;}if(!target.value||!weight.value||!Number.isFinite(t)||t<0||t>100||!Number.isFinite(w)||w<=0||w>1){result.textContent='Enter a target of 0–100 and remaining weight above 0 up to 100.';return;}const needed=(t-r.grade*(1-w))/w;result.textContent=(needed>100?'Target not reachable (requires '+needed.toFixed(1)+'%).':needed<=0?'Target already secured.':'Required average on remaining work: '+needed.toFixed(1)+'%.')+' Assumes current grade applies to completed weight.';};
    bindLegacyActions(root);
  }
  function renderDegree() {
    const root=document.querySelector('#schoolHubBody');if(!root)return;
    const data=state.degreeTracker,stats=degreeSummary();
    const categories=stats?data.categories:[];
    root.className='v630-tab-layout';
    root.innerHTML=
      (stats?'<section class="v630-card">'+heading('Graduation progress',[data.meta?.program,data.meta?.expectedCompletion?'Target: '+data.meta.expectedCompletion:''].filter(Boolean).join(' · ')||'Based on your saved degree plan')+
        (stats.required>0?
        '<div class="v630-metrics v630-four-metrics">'+metricCard('COMPLETED',stats.completed,'Earned credits')+
        metricCard('IN PROGRESS',stats.progress,'Current term')+metricCard('REMAINING',stats.remaining,'Future credits')+
        metricCard('REQUIRED',stats.required,'Degree total')+'</div><progress class="lh829-degree-progress" aria-label="Completed degree credits" value="'+stats.completed+'" max="'+stats.required+'"></progress><p class="lh829-degree-note">Progress counts earned credits only. In-progress credits are shown separately.</p>':'<p class="lh829-degree-note">Program credit requirements have not been entered.</p>')+'</section>':'')+
      '<section class="v630-card lhDegreeGpa"></section>'+
      (data?
        '<section class="v630-card">'+heading('Requirement categories','Open your degree audit to edit requirements')+
        '<div class="v630-requirements">'+categories.map((category,i)=>{
          const xs=data.courses.filter(c=>c.category===category),required=xs.reduce((n,c)=>n+(Number(c.credits)||0),0);
          const completed=xs.filter(c=>['A','B','C','D','TR','AP','CR'].includes(c.grade)).reduce((n,c)=>n+(Number(c.credits)||0),0);
          const progress=xs.filter(c=>c.grade==='IP').reduce((n,c)=>n+(Number(c.credits)||0),0);
          return '<div class="v630-requirement"><div class="v630-requirement-line"><strong>'+esc(category)+'</strong><span>'+completed+' / '+required+' credits</span></div>'+
            (required>0?'<progress class="lh829-degree-progress" aria-label="'+esc(category)+' completed credits" value="'+completed+'" max="'+required+'"></progress>':'')+
            '<p class="lh829-degree-note">'+(xs.length?progress+' in progress · '+Math.max(0,required-completed-progress)+' still needed':'No entries yet')+'</p></div>';
        }).join('')+'</div></section>'+
        '<section class="v630-card">'+heading('Degree checklist','Review course slots by status. Only mapped requirements contribute to graduation progress.')+'<div data-degree-checklist></div></section>':
        '<section class="v630-card">'+heading('Start your degree tracker','Create a plan or import your existing degree tracker file.')+
        '<form class="lhDegreeInlineForm" data-degree-setup><label>Program name<input name="program" required maxlength="120"></label>'+
        '<label>Expected completion<input name="completion" maxlength="100" placeholder="e.g. Spring 2028"></label>'+
        '<label>First requirement group<input name="group" required maxlength="90" placeholder="e.g. Core courses"></label>'+
        '<button type="submit" class="btn">Create plan</button><p class="lhDegreeGradeFeedback" role="status"></p></form></section>')+
      '<section class="v630-card"><div class="lhDegreeWorkspaceActions">'+
      (data?'<button type="button" class="btn" data-degree-manage>Add or edit courses</button>':'')+
      '<button type="button" class="btn" data-v630-legacy="degree">'+(data?'Full degree audit & backups':'Import degree tracker')+'</button></div></section>';
    const degreeView=window.LifeHubDegreeView;
    const grades=root.querySelector('.lhDegreeGpa');
    const checklist=root.querySelector('[data-degree-checklist]');
    const setup=root.querySelector('[data-degree-setup]'),manage=root.querySelector('[data-degree-manage]');
    if(grades&&degreeView)degreeView.renderGrades(grades);
    if(checklist&&degreeView&&data)degreeView.renderChecklist(checklist,data);
    if(setup&&degreeView)degreeView.bindSetup(setup);
    if(manage&&degreeView)manage.onclick=degreeView.openRequirements;
    bindLegacyActions(root);
  }

  // Full scholarship pipeline — reads the existing shared opportunities collection.
  // Only the original opportunity editor writes records; view controls are local.
  let v634ScholarView='cards';
  let v634ScholarSort='deadline';
  let v634ScholarStatus='all';
  let v634ScholarSearch='';
  function v634ScholarList() {
    const all=scholarships();
    const q=v634ScholarSearch.trim().toLowerCase();
    let rows=all.filter(o=>(v634ScholarStatus==='all'||String(o.status||'Saved').toLowerCase()===v634ScholarStatus.toLowerCase())&&
      (!q||[o.name,o.organization,o.location,o.contact,o.notes,o.type,o.status,o.amount,o.salary]
        .some(value=>String(value||'').toLowerCase().includes(q))));
    rows=rows.slice();
    if(v634ScholarSort==='deadline')rows.sort((a,b)=>String(a.deadline||'9999-12-31').localeCompare(String(b.deadline||'9999-12-31')));
    else if(v634ScholarSort==='organization')rows.sort((a,b)=>String(a.organization||'').localeCompare(String(b.organization||'')));
    else if(v634ScholarSort==='name')rows.sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')));
    else if(v634ScholarSort==='recent')rows.reverse(); // Original "recently added" order, without mutating state.
    return rows;
  }
  function v634ScholarDue(o) {
    return o.deadline?fmtDate(o.deadline):'No deadline';
  }
  function v634ScholarStatusBadge(o) {
    const v=String(o.status||'Saved');
    const kind=/award|won|received/i.test(v)?'awarded':/closed|rejected|withdrawn|declined/i.test(v)?'closed':/submitted|applied|finalist/i.test(v)?'submitted':'progress';
    return '<span class="v634-status '+kind+'">'+esc(v)+'</span>';
  }
  function v634ScholarCanFocus(o) {
     return !!o&&!o.scholarshipArchived&&String(o.scholarshipEligibility||'').toLowerCase()!=='ineligible'
       &&!/^(closed|rejected|withdrawn|declined|awarded|won|received|accepted|archived)$/i.test(String(o.status||'').trim());
   }
   function v634ScholarFocus(o) {
     return v634ScholarCanFocus(o)?'<button type="button" class="v634-scholar-focus" data-v634-scholar-focus="'+esc(o.id)+'" aria-label="Start focus on '+esc(o.name||o.title||'scholarship')+'">▶ Focus</button>':'';
   }
   function v634ScholarEditorLink(o,label='Edit application') {
    return '<button type="button" class="v634-scholar-edit" data-v634-scholar-edit="'+esc(o.id)+'">'+esc(label)+' →</button>';
  }
  function v634ScholarLink(o) {
    return o.link?'<button type="button" class="v634-scholar-link" data-v634-scholar-link="'+esc(o.id)+'">Application link ↗</button>':'';
  }
  function v634ScholarCard(o) {
    return '<article class="v634-scholar-card" style="--v708-rail:'+v708ScholarColor(o)+'" aria-label="'+esc((o.name||'Opportunity')+' — '+(o.status||'Saved'))+'">'+
      '<div class="v634-card-head"><span class="v634-type">'+esc(o.type||'Scholarship')+'</span></div>'+
      '<div class="v708-scholar-title" title="'+esc(o.status||'Saved')+'"><h3>'+esc(o.name||'Untitled opportunity')+'</h3>'+
      '<p class="v634-organization">'+esc(o.organization||'Organization not specified')+'</p></div>'+
      '<div class="v634-card-facts"><div><small>DEADLINE</small><strong>'+esc(v634ScholarDue(o))+'</strong></div>'+
      '<div><small>AWARD / FUNDING</small><strong>'+esc(o.amount||o.salary||'Not entered')+'</strong></div></div>'+
      (o.location?'<p class="v634-location">'+esc(o.location)+'</p>':'')+
      '<div class="v634-card-actions">'+v634ScholarFocus(o)+v634ScholarEditorLink(o)+v634ScholarLink(o)+'</div></article>';
  }
  function v634ScholarTable(rows) {
    return '<div class="v634-scholar-table-scroll"><table class="v634-scholar-table"><thead><tr>'+
      '<th>Opportunity</th><th>Organization</th><th>Status</th><th>Deadline</th><th>Funding</th><th>Actions</th></tr></thead><tbody>'+
      rows.map(o=>'<tr><td><strong>'+esc(o.name||'Untitled')+'</strong><small>'+esc(o.type||'Scholarship')+'</small></td>'+
      '<td>'+esc(o.organization||'—')+'</td><td>'+v634ScholarStatusBadge(o)+'</td>'+
      '<td>'+esc(v634ScholarDue(o))+'</td><td>'+esc(o.amount||o.salary||'—')+'</td>'+
      '<td><div class="v634-table-actions">'+v634ScholarFocus(o)+v634ScholarEditorLink(o,'Edit')+v634ScholarLink(o)+'</div></td></tr>').join('')+
      '</tbody></table></div>';
  }
  function v634ScholarPipeline(rows) {
    const preferred=['Saved','Preparing','Submitted','Finalist','Awarded','Closed'];
    const statuses=[...preferred,...new Set(rows.map(o=>o.status||'Saved').filter(status=>
      !preferred.some(name=>name.toLowerCase()===String(status).toLowerCase())))];
    return '<div class="v634-pipeline" aria-label="Scholarship pipeline">'+statuses.map(status=>{
      const items=rows.filter(o=>String(o.status||'Saved').toLowerCase()===status.toLowerCase());
      return '<section class="v634-pipeline-column"><div class="v634-pipeline-heading"><strong>'+esc(status)+'</strong><span>'+items.length+'</span></div>'+
        '<div class="v634-pipeline-items">'+(items.map(o=>'<article class="v634-pipeline-item"><strong>'+esc(o.name||'Untitled')+'</strong>'+
          '<small>'+esc(o.organization||'')+'</small>'+
          '<span>'+esc(v634ScholarDue(o))+'</span>'+v634ScholarFocus(o)+v634ScholarEditorLink(o,'Open')+'</article>').join('')||
          '<p class="v634-pipeline-empty">Nothing here yet.</p>')+'</div></section>';
    }).join('')+'</div>';
  }
  function v634ScholarDeadlines(rows) {
    const today=todayISO();
    const groups=[
      ['Upcoming deadlines',rows.filter(o=>o.deadline&&o.deadline>=today)],
      ['Past deadlines',rows.filter(o=>o.deadline&&o.deadline<today)],
      ['No deadline recorded',rows.filter(o=>!o.deadline)]
    ];
    return '<div class="v634-deadline-groups">'+groups.map(([name,items])=>'<section class="v634-deadline-group">'+
      '<h3>'+esc(name)+' <span>'+items.length+'</span></h3>'+
      (items.map(o=>'<div class="v634-deadline-row"><span class="v634-deadline-date">'+esc(v634ScholarDue(o))+'</span>'+
        '<div><strong>'+esc(o.name||'Untitled')+'</strong><small>'+esc(o.organization||'')+'</small></div>'+
        v634ScholarStatusBadge(o)+v634ScholarFocus(o)+v634ScholarEditorLink(o,'Open')+'</div>').join('')||
        '<p class="v634-pipeline-empty">No records in this group.</p>')+'</section>').join('')+'</div>';
  }
  function v634ScholarResults(rows) {
    if(!rows.length)return '<div class="v634-empty"><h3>No matching opportunities</h3>'+
      '<p>Adjust the search or status filter. You can also add your first scholarship or program.</p></div>';
    if(v634ScholarView==='table')return v634ScholarTable(rows);
    if(v634ScholarView==='pipeline')return v634ScholarPipeline(rows);
    if(v634ScholarView==='deadlines')return v634ScholarDeadlines(rows);
    return '<div class="v634-scholar-cards">'+rows.map(v634ScholarCard).join('')+'</div>';
  }
  function renderScholarships() {
    const root=document.querySelector('#schoolHubBody');if(!root)return;
    const all=scholarships();
    const today=todayISO();
    const awarded=all.filter(o=>v708Stage(o)==='awarded');
    const stages=['saved','progress','submitted','awarded','closed'].map(stage=>[stage,all.filter(o=>v708Stage(o)===stage).length]);
    const stageCount=stage=>stages.find(x=>x[0]===stage)[1];
    const amounts=awarded.map(v708Funding).filter(n=>n!==null),funding=amounts.reduce((a,b)=>a+b,0);
    const stageLabels={saved:'Not started',progress:'In progress',submitted:'Submitted',awarded:'Awarded',closed:'Closed'};
    const stageColors={saved:v708Colors.bad,progress:v708Colors.warn,submitted:v708Colors.good,awarded:v708Colors.good,closed:v708Colors.neutral};
    const upcoming=all.filter(o=>isOppActionable(o)&&o.deadline&&o.deadline>=today)
      .slice().sort((a,b)=>a.deadline.localeCompare(b.deadline));
    const statuses=['all',...new Set(all.map(o=>o.status||'Saved').filter(Boolean))];
    const viewNames=[['cards','Cards'],['table','Table'],['pipeline','Pipeline'],['deadlines','Deadlines']];
    const existingStatus=statuses.some(v=>String(v).toLowerCase()===String(v634ScholarStatus).toLowerCase());
    if(!existingStatus)v634ScholarStatus='all';
    root.className='v630-tab-layout v634-scholarships';
    root.innerHTML='<section class="v630-card v634-scholar-summary"><div class="v708-metrics v708-four">'+
        v708Metric('Not started',stageCount('saved'))+v708Metric('In progress',stageCount('progress'))+v708Metric('Submitted',stageCount('submitted'))+
        v708Metric('Awarded',amounts.length?v708Money(funding):awarded.length?'—':'$0',awarded.length+' awards'+(amounts.length<awarded.length?' · funding incomplete':''))+'</div></section>'+
      '<div class="v634-scholar-layout"><section class="v630-card v634-scholar-tracker">'+
      '<div class="v634-tracker-top">'+heading('My application tracker','Find, organize and update every opportunity')+
      '<div class="v634-scholar-actions"><button type="button" class="v630-text-action" data-v634-scholar-bulk>Review scholarships</button><button type="button" class="v630-main-button" data-v634-scholar-new>＋ Add scholarship</button></div></div>'+
      '<div class="v634-tracker-tools">'+
        '<div class="v634-search-row"><input class="v630-search" type="search" data-v634-scholar-search aria-label="Search applications" placeholder="Search scholarships, programs or contacts" value="'+esc(v634ScholarSearch)+'">'+
          '<select data-v634-scholar-status aria-label="Filter application status">'+
            statuses.map(status=>'<option value="'+esc(status)+'"'+(String(status).toLowerCase()===String(v634ScholarStatus).toLowerCase()?' selected':'')+'>'+esc(status==='all'?'All statuses':status)+'</option>').join('')+'</select>'+
          '<select data-v634-scholar-sort aria-label="Sort applications">'+
            [['deadline','Deadline soonest'],['organization','Organization A–Z'],['name','Name A–Z'],['recent','Recently added']].map(([key,label])=>'<option value="'+key+'"'+(v634ScholarSort===key?' selected':'')+'>'+label+'</option>').join('')+
          '</select></div>'+
        '<div class="v634-view-tabs" role="group" aria-label="Application tracker view">'+
          viewNames.map(([id,name])=>'<button type="button" data-v634-scholar-view="'+id+'" class="'+(v634ScholarView===id?'active':'')+'" aria-pressed="'+(v634ScholarView===id?'true':'false')+'">'+name+'</button>').join('')+
        '</div></div>'+
      '<div class="v708-legend v708-scholar-legend">'+['saved','progress','submitted','closed'].map(stage=>'<span><i style="background:'+stageColors[stage]+'"></i>'+stageLabels[stage]+'</span>').join('')+'</div>'+
      '<div class="v634-results-count" data-v634-count aria-live="polite">'+v634ScholarList().length+' of '+all.length+' opportunities</div>'+
      '<div class="v634-scholar-results" data-v634-scholar-results>'+v634ScholarResults(v634ScholarList())+'</div>'+
      '<details class="v634-original-tools"><summary>Original application tracker</summary>'+
        '<p>The previous full tracker is still available while the redesign is being tested.</p>'+
        '<button type="button" class="v630-text-action" data-v630-legacy="scholarships">Classic tracker →</button>'+
      '</details></section>'+
      '<aside class="v630-card v634-scholar-sidebar">'+
        heading('Upcoming deadlines','Applications that need your attention')+
        '<div class="v634-upcoming-list">'+
          (upcoming.slice(0,5).map(o=>'<div class="v634-upcoming-item"><span class="v634-upcoming-icon">▤</span>'+
            '<div><strong>'+esc(o.name||'Scholarship')+'</strong><small>'+esc(v634ScholarDue(o))+' · '+esc(o.organization||'')+'</small>'+
            v634ScholarFocus(o)+v634ScholarEditorLink(o,'Review')+'</div></div>').join('')||
            '<p class="v630-empty">No upcoming deadlines recorded yet.</p>')+'</div>'+
        '<div class="v634-sidebar-foot"><h3>Keep everything together</h3>'+
          '<p>Manage applications in one place.</p>'+
          '<button type="button" data-v634-scholar-new>＋ New opportunity</button></div>'+
      '<section class="v708-application-progress">'+heading('Application progress','Track each stage')+stages.map(([stage,n])=>'<div class="v708-stage-row"><span>'+stageLabels[stage]+'</span><div><i style="width:'+(100*n/Math.max(1,...stages.map(x=>x[1])))+'%;background:'+stageColors[stage]+'"></i></div><b>'+n+'</b></div>').join('')+'</section></aside></div>';
    const results=root.querySelector('[data-v634-scholar-results]');
    const count=root.querySelector('[data-v634-count]');
    function draw(){
      const rows=v634ScholarList();
      count.textContent=rows.length+' of '+all.length+' opportunities';
      results.innerHTML=v634ScholarResults(rows);
      root.querySelectorAll('[data-v634-scholar-view]').forEach(b=>{
        const checked=b.dataset.v634ScholarView===v634ScholarView;
        b.classList.toggle('active',checked);
        b.setAttribute('aria-pressed',String(checked));
      });
      bindRowActions(results);
    }
    function bindRowActions(scope){
      if(!scope||typeof scope.querySelectorAll!=='function')return;
      scope.querySelectorAll('[data-v634-scholar-focus]').forEach(button=>button.onclick=()=>{
         const entry=(state.opportunities||[]).find(o=>String(o.id)===String(button.dataset.v634ScholarFocus));
         if(!entry||!scholarships().some(o=>String(o.id)===String(entry.id))||!v634ScholarCanFocus(entry))return;
         window.LifeHubTodayV734?.startFocusForTask?.({...entry,kind:'opportunity',title:entry.name||entry.title||'Scholarship',spaceId:'school'});
       });
       scope.querySelectorAll('[data-v634-scholar-edit]').forEach(button=>button.onclick=()=>{
        const entry=state.opportunities.find(o=>o.id===button.dataset.v634ScholarEdit);
        if(entry&&scholarships().some(o=>o.id===entry.id))openEditor('opportunity',entry.id,{schoolScholarship:true});
      });
      scope.querySelectorAll('[data-v634-scholar-link]').forEach(button=>button.onclick=()=>{
        const entry=state.opportunities.find(o=>o.id===button.dataset.v634ScholarLink);
        if(!entry||!scholarships().some(o=>o.id===entry.id))return;
        const url=safeUrl(entry.link);
        if(url)window.open(url,'_blank','noopener,noreferrer');
      });
    }
    root.querySelectorAll('[data-v634-scholar-new]').forEach(button=>button.onclick=()=>openEditor('opportunity',null,{type:'Scholarship',status:'Saved'}));
    root.querySelectorAll('[data-v634-scholar-bulk]').forEach(button=>button.onclick=()=>window.LifeHubScholarshipReviewV650?.open());
    root.querySelector('[data-v634-scholar-search]').oninput=e=>{v634ScholarSearch=e.target.value;draw();};
    root.querySelector('[data-v634-scholar-status]').onchange=e=>{v634ScholarStatus=e.target.value;draw();};
    root.querySelector('[data-v634-scholar-sort]').onchange=e=>{v634ScholarSort=e.target.value;draw();};
    root.querySelectorAll('[data-v634-scholar-view]').forEach(button=>button.onclick=()=>{
      v634ScholarView=button.dataset.v634ScholarView;draw();
    });
    bindRowActions(root.querySelector('.v634-upcoming-list'));
    bindLegacyActions(root);
    draw();
  }
  function renderResources() {
    const root=document.querySelector('#schoolHubBody');if(!root)return;
    const notes=state.notes.filter(n=>n.spaceId==='school'||n.courseId)
      .slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    const courses=activeCourses();
    root.className='v630-tab-layout';
    root.innerHTML=
      '<div class="v630-two-column"><section class="v630-card">'+heading('Course resources','Your files are stored with their original courses')+
      '<div class="v630-list">'+courses.map((c,i)=>'<div class="v630-list-item"><span class="v630-list-icon v630-tone-'+(i%4)+'">▤</span>'+
      '<div><strong>'+esc(c.name||'Course')+'</strong><small>'+esc(c.code||'')+
      (c.syllabusAttachment||c.syllabusUrl?' · Syllabus available':' · Add syllabus')+'</small></div>'+
      '<button class="v630-text-action" type="button" data-v630-course-syllabus="'+esc(c.id)+'">Syllabus →</button></div>').join('')+
      (courses.length?'':'<p class="v630-empty">Add a course to organize its notes and syllabus.</p>')+'</div></section>'+
      '<section class="v630-card">'+heading('Lecture notes','Structured notes and study-review dates')+
      '<div class="v630-list">'+notes.slice(0,7).map(n=>'<div class="v630-list-item"><span class="v630-list-icon v630-tone-1">✎</span>'+
      '<div><strong>'+esc(n.title||'Untitled note')+'</strong><small>'+esc(n.courseId?taskCourse(n):'General School')+
      (n.reviewDate?' · Review '+esc(fmtDate(n.reviewDate)):'')+'</small></div>'+
      '<button class="v630-text-action" type="button" data-v630-edit-note="'+esc(n.id)+'">Edit →</button></div>').join('')+
      (notes.length?'':'<p class="v630-empty">No notes yet.</p>')+'</div>'+
      '<div class="v630-bottom-actions"><button type="button" class="v630-main-button" data-v630-action="note">＋ New note</button></div></section></div>'+
      '<div class="v630-bottom-actions"><button type="button" class="v630-text-action" data-v630-legacy="library">Open original resource library →</button></div>';
    bindHubActions(root);
    root.querySelectorAll('[data-v630-course-syllabus]').forEach(b=>b.onclick=()=>goCourseTab(b.dataset.v630CourseSyllabus,'syllabus'));
    root.querySelectorAll('[data-v630-edit-note]').forEach(b=>b.onclick=()=>openEditor('note',b.dataset.v630EditNote));
    bindLegacyActions(root);
  }
  function bindLegacyActions(root){
    root.querySelectorAll('[data-v630-legacy]').forEach(b=>b.onclick=()=>{
      v630Legacy=b.dataset.v630Legacy;renderSchool();
    });
  }
  function legacyViewActive() {
    return v630Legacy && v630Legacy===schoolView;
  }
  function legacyReturn(host) {
    if(!host)return;
    const back=document.createElement('button');
    back.className='v630-legacy-back';
    back.type='button';
    back.textContent='← Return to simplified '+(Object.fromEntries(VIEWS)[schoolView]||'School')+' view';
    back.onclick=()=>{v630Legacy='';renderSchool();};
    host.prepend(back);
  }

  const priorHub=renderSchoolHubView;
  renderSchoolHubView=function(){
    if(legacyViewActive()){priorHub();legacyReturn(document.querySelector('#schoolHubBody'));return;}
    if(schoolView==='overview')return renderOverview();
    if(schoolView==='courses')return renderCourses();
    if(schoolView==='flow')return renderAssignments();
    if(schoolView==='grades')return renderGrades();
    if(schoolView==='degree')return renderDegree();
    if(schoolView==='scholarships')return renderScholarships();
    if(schoolView==='library')return renderResources();
    if(schoolView==='plan'){
      priorHub(); // Keep the existing planner and all its bound editing/filtering controls.
      renderPlannerLayout();
      return;
    }
    return priorHub();
  };
  const priorSchool=renderSchool;
  renderSchool=function(){
    priorSchool();
    const root=document.querySelector('#spaceBody');
    if(!root)return;
    if(schoolOnly())renderHeader(root);
    else if(view==='spaces'&&selectedSpace==='school'&&schoolCourseId){
      root.classList.remove('v630-school','v630-compact','v630-focused','v630-wide');
      root.classList.add('v630-course-theme');
      if(!root.querySelector('[data-v632-customize-current]')){
        const button=document.createElement('button');
        button.type='button';
        button.className='btn small v632-course-header-action';
        button.dataset.v632CustomizeCurrent='true';
        button.textContent='✦ Customize course card';
        button.onclick=()=>openCourseCardCustomizer(schoolCourseId);
        const back=root.querySelector('#backClasses');
        if(back)back.insertAdjacentElement('afterend',button);
      }
      const prefs=settings();
      root.style.setProperty('--v630-selection',prefs.selection);
      root.style.setProperty('--v630-accent',prefs.accent);
      root.style.setProperty('--v630-selection-on',foreground(prefs.selection));
      root.style.setProperty('--v630-accent-on',foreground(prefs.accent));
      root.style.setProperty('--v630-selection-soft',mixHex(prefs.selection,'#ffffff',.88));
      root.style.setProperty('--v630-accent-soft',mixHex(prefs.accent,'#ffffff',.88));
    }else{
      root.classList.remove('v630-school','v630-compact','v630-focused','v630-wide','v630-course-theme');
      for(const prop of ['--v630-accent','--v630-selection','--v630-accent-on','--v630-selection-on','--v630-accent-soft','--v630-selection-soft','--v630-background'])root.style.removeProperty(prop);
    }
  };
  if(schoolOnly())renderSchool();
})();
