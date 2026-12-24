(function installHybridTasks(){
  'use strict';
  if(typeof document==='undefined'||typeof state==='undefined'||typeof renderSchoolHubView!=='function')return;
  const CONFIG_KEY='taskAppearance';
  const DEFAULT={grouping:'due',density:'compact',showCourse:true,showTime:true,showProgress:true,showPriority:false,labelColors:'course',trackFocus:true,overrides:{}};
  const VIEWS={flow:'Assignments',plan:'Planner',course:'Course assignments',today:'Today',overview:'School Overview',personal:'Personal',professional:'Professional',organization:'Organizations',custom:'Custom spaces'};
  const expandedByPage=new Map(); // per-list explicit expansion overrides
  const listStates=new Map();
  let toastTimer=null;
  let focusClose=null;
  const idOf=t=>String(t.id||'');
  const encode=val=>String(val??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const hex=val=>/^#[0-9a-f]{6}$/i.test(String(val||''))?String(val).toLowerCase():'';
  const schoolTask=t=>t.spaceId==='school'||!!t.courseId;
  const CLOSED_STATUSES_V815=new Set(['done','complete','completed','finished','archived','submitted','closed','cancelled','canceled','rejected','declined','withdrawn','turned in','graded']);
  const archived=t=>String(t?.status||'').trim().toLowerCase()==='archived';
  const complete=t=>!archived(t)&&(window.LifeHubTodayModel?.closed?window.LifeHubTodayModel.closed(t):CLOSED_STATUSES_V815.has(String(t?.status||'').trim().toLowerCase()));
  const validGrouping=v=>['due','course'].includes(v)?v:DEFAULT.grouping;
  const validDensity=v=>['compact','expanded'].includes(v)?v:DEFAULT.density;
  function config(page){
    const raw=state.settings?.[CONFIG_KEY]||{};
    const override=raw.overrides&&typeof raw.overrides==='object'?raw.overrides[page]||{}:{};
    return {
      grouping:validGrouping(override.grouping||raw.grouping),
      density:validDensity(override.density||raw.density),
      subtasks:['expanded','collapsed','hidden'].includes(override.subtasks||raw.subtasks)?(override.subtasks||raw.subtasks):'expanded',
      showCourse:raw.showCourse!==false,
      showTime:raw.showTime!==false,
      showProgress:raw.showProgress!==false,
      showPriority:raw.showPriority===true,
      labelColors:['course','neutral','accent'].includes(raw.labelColors)?raw.labelColors:'course',
      trackFocus:raw.trackFocus!==false
    };
  }
  function saveConfig(partial){
    state.settings=state.settings||{};
    state.settings[CONFIG_KEY]={...DEFAULT,...(state.settings[CONFIG_KEY]||{}),...partial};
    save();
  }
  function localState(page){
    if(!listStates.has(page))listStates.set(page,{filter:'active',search:''});
    return listStates.get(page);
  }
  function dateGroup(t,today){
    if(complete(t))return 'Completed';
    if(archived(t))return 'Archived';
    if(!t.date)return 'No date';
    const date=String(t.date).slice(0,10);
    const end=new Date(today+'T12:00:00');end.setDate(end.getDate()+7);
    if(date<today)return 'Overdue';
    if(date===today)return 'Today';
    const tomorrow=new Date(today+'T12:00:00');tomorrow.setDate(tomorrow.getDate()+1);
    const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    if(date===iso(tomorrow))return 'Tomorrow';
    if(date<=iso(end))return 'This week';
    return 'Later';
  }
  function duration(t){const n=Number(t.minutes);if(!Number.isFinite(n)||n<=0)return '';return window.LifeHubDesignV771.formatDuration(n);}
  function course(t){return (state.courses||[]).find(c=>c.id===t.courseId)||null;}
  function labelStyle(t,prefs){
    if(!t.courseId||prefs.labelColors==='neutral')return '';
    let v='';
    if(prefs.labelColors==='accent')v=hex(state.settings?.schoolFigma?.accent);
    else{
      const cfg=state.settings?.schoolFigma?.courseCards?.[t.courseId]||{};
      const c=course(t);
      v=(c&&window.LifeHubTodayModel?.courseRailColor?.(state,c))||hex(cfg.bodyColor)||hex(cfg.primary)||hex(c?.coverA);
    }
    if(!v)return '';
    function mix(a,b,k){const v=i=>parseInt(a.slice(i,i+2),16);const w=i=>parseInt(b.slice(i,i+2),16);return '#'+[1,3,5].map(i=>Math.round(v(i)*(1-k)+w(i)*k).toString(16).padStart(2,'0')).join('')}
    const base=mix(v,'#ffffff',.72);
    const lum=[1,3,5].map(i=>parseInt(base.slice(i,i+2),16)/255).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
    return 'style="background:'+base+';color:'+(lum>.6?'#27372e':'#ffffff')+'"';
  }
  function allFor(page,courseId){
    if(page==='today'){
      const active=[...(state.tasks||[]).filter(t=>!complete(t)&&!archived(t)).map(t=>({...t,_taskSource:'task'})),
        ...(state.orgTasks||[]).filter(t=>!complete(t)&&!archived(t)).map(t=>({...t,_taskSource:'orgTask'})),
        ...(state.routines||[]).filter(t=>t.showToday&&t.nextDue&&t.nextDue<=todayISO()).map(t=>({...t,date:t.nextDue,status:'Not Started',minutes:10,spaceId:'personal',_taskSource:'routine'}))];
      const chosen=active.sort((a,b)=>(typeof taskScore==='function'?taskScore(b)-taskScore(a):0)).slice(0,3);
      return chosen;
    }
    if(page==='course')return (state.tasks||[]).filter(t=>t.courseId===courseId);
    if(page==='personal')return (state.tasks||[]).filter(t=>(t.spaceId||'personal')==='personal');
    if(page==='professional')return (state.tasks||[]).filter(t=>t.spaceId==='professional');
    if(page==='custom')return (state.tasks||[]).filter(t=>t.spaceId===courseId);
    if(page==='organization')return (state.orgTasks||[]).filter(t=>t.orgId===courseId).map(t=>({...t,_taskSource:'orgTask'}));
    return (state.tasks||[]).filter(schoolTask);
  }
  const sortByDate=(a,b)=>String(a.date||'9999-12-31').localeCompare(String(b.date||'9999-12-31'))||String(a.title||'').localeCompare(String(b.title||''));
  function groups(items,prefs){
    const output=new Map();
    const today=todayISO();
    items.slice().sort(prefs.grouping==='course'?(a,b)=>(course(a)?.name||a.spaceId||'General').localeCompare(course(b)?.name||b.spaceId||'General')||sortByDate(a,b):sortByDate).forEach(t=>{
      const name=prefs.grouping==='course'?(course(t)?.name|| (t.spaceId==='school'?'General School':t.spaceId||'Unassigned')):dateGroup(t,today);
      if(!output.has(name))output.set(name,[]);
      output.get(name).push(t);
    });
    const order=['Overdue','Today','Tomorrow','This week','Later','No date','Completed','Archived'];
    return [...output.entries()].sort((a,b)=>prefs.grouping==='due'?order.indexOf(a[0])-order.indexOf(b[0]):a[0].localeCompare(b[0]));
  }
  function taskKey(t){return (t._taskSource||'task')+':'+idOf(t)}
  function liveTask(key){
    const [source,...parts]=key.split(':');const id=parts.join(':');
    return (source==='routine'?state.routines:source==='orgTask'?state.orgTasks:state.tasks||[]||[]).find(t=>String(t.id)===id)||null;
  }
  function checklistItems(t){
    if(!Array.isArray(t.checklist))return [];
    return t.checklist.map((x,i)=>x&&typeof x==='object'?({id:String(x.id||i),text:String(x.text||x.title||'').slice(0,240),done:!!x.done}):null).filter(Boolean);
  }
  function dueLabel(t){
    if(complete(t))return 'Completed';
    if(archived(t))return 'Archived';
    if(!t.date)return 'No date';
    const grp=dateGroup(t,todayISO());return grp==='Overdue'?'Overdue · '+fmtDate(t.date):grp==='Today'?'Today':grp==='Tomorrow'?'Tomorrow':fmtDate(t.date);
  }
  function inlinePage(page){return page==='flow'||page==='overview';}
  function isExpanded(page,key,prefs){return expandedByPage.get(page)?.get(key)??(prefs.subtasks==='expanded');}
  function setExpanded(page,key,value){if(!expandedByPage.has(page))expandedByPage.set(page,new Map());expandedByPage.get(page).set(key,value);}
  function inlineSubtasks(t,page,prefs,items,done,key){
    if(!inlinePage(page)||prefs.subtasks==='hidden')return '';
    const active=!archived(t),expanded=isExpanded(page,key,prefs),pct=items.length?Math.round(100*done/items.length):0;
    if(!items.length)return active?'<div class="lhh-inline-empty"><button type="button" data-lhh-inline-add="'+encode(key)+'">＋ Add subtask</button></div>':'';
    return '<div class="lhh-inline lhh-inline-subtasks" data-lhh-inline-panel><button type="button" class="lhh-inline-toggle" data-lhh-expand="'+encode(key)+'" aria-expanded="'+expanded+'"><strong>'+(expanded?'⌄':'›')+' Subtasks</strong><span>'+done+'/'+items.length+' completed · '+pct+'%</span></button><div class="lhh-track" role="progressbar" aria-label="Subtask completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><span style="width:'+pct+'%"></span></div>'+
      (expanded?'<div class="lhh-checklist">'+items.map(x=>'<label class="lhh-inline-check"><input type="checkbox" data-lhh-subtask="'+encode(key)+'" data-lhh-subid="'+encode(x.id)+'" '+(x.done?'checked ':'')+(!active?'disabled ':'')+'><span class="'+(x.done?'done':'')+'">'+encode(x.text)+'</span></label>').join('')+'</div>'+(active?'<button type="button" class="lhh-inline-add" data-lhh-inline-add="'+encode(key)+'">＋ Add subtask</button>':''):'')+'</div>';
  }
  function row(t,page,prefs){
    const key=taskKey(t),items=checklistItems(t),done=items.filter(x=>x.done).length;
    const c=course(t),durationText=duration(t),active=!archived(t);
    const schoolRow=page==='school'||page==='course'||page==='flow'||schoolTask(t);const cfg=state.settings?.schoolFigma?.courseCards?.[t.courseId]||{};const rail=(c&&window.LifeHubTodayModel?.courseRailColor?.(state,c))||hex(cfg.bodyColor)||hex(cfg.primary)||hex(c?.coverA)||'#9275c5';
    const secondary=[
      prefs.showTime&&durationText?'<span>◷ '+encode(durationText)+'</span>':'',
      (schoolRow||prefs.showProgress)&&items.length?'<span>☑ '+done+'/'+items.length+' tasks</span>':'',
      prefs.showPriority&&t.priority?'<span>⚑ '+encode(t.priority)+'</span>':'',
      t.source==='Canvas'?'<span>Canvas</span>':''
    ].filter(Boolean).join('');
    const tag=(schoolRow||prefs.showCourse)&&c?'<button type="button" class="lhh-course-tag" data-lhh-course="'+encode(c.id)+'" '+labelStyle(t,prefs)+'>'+encode(c.name)+'</button>':
      prefs.showCourse?'<span class="lhh-course-tag neutral">'+encode(t.spaceId==='school'?'School':t.spaceId||'General')+'</span>':'';
    const actions='<div class="lhh-row-actions"><span class="lhh-due '+(dateGroup(t,todayISO())==='Overdue'?'late':'')+'">'+encode(dueLabel(t))+'</span>'+
      '<button type="button" class="lhh-focus" data-lhh-focus="'+encode(key)+'" '+(active&&!complete(t)?'':'disabled')+'>▶ Focus</button></div>';
    return '<article class="lhh-task '+(complete(t)?'completed':'')+(schoolRow?' wfSchoolTask':'')+'" style="--wf-accent:'+rail+'" data-v638-row="'+encode(key)+'">'+
      '<div class="lhh-task-head"><input class="lhh-task-check" type="checkbox" data-lhh-toggle="'+encode(key)+'" '+(complete(t)?'checked':'')+' '+(!active?'disabled':'')+' aria-label="'+encode((complete(t)?'Reopen ':'Complete ')+(t.title||'Task'))+'">'+
      '<div class="lhh-task-main"><button type="button" class="lhh-task-toggle" data-v638-details="'+encode(key)+'" aria-haspopup="dialog" aria-label="View details for '+encode(t.title||'Untitled task')+'"><strong>'+encode(t.title||'Untitled task')+'</strong><span class="lhh-chevron">›</span></button>'+
      '<div class="lhh-meta">'+tag+secondary+'</div>'+
      (prefs.density==='expanded'?'<p class="lhh-preview">'+encode((t.notes||t.type||'').slice(0,125))+'</p>':'')+
      '</div>'+actions+'</div>'+inlineSubtasks(t,page,prefs,items,done,key)+'</article>';
  }
  function markup(page,opts={}){
    const prefs=config(page),store=localState(page),courseId=opts.courseId;
    const all=allFor(page,courseId);
    const counts={open:all.filter(t=>!complete(t)&&!archived(t)).length,done:all.filter(complete).length,archived:all.filter(archived).length};
    const query=store.search.trim().toLowerCase();
    let filtered=all.filter(t=>{
      const f=store.filter;
      const valid=f==='all'||(f==='active'&&!complete(t)&&!archived(t))||(f==='completed'&&complete(t))||(f==='archived'&&archived(t));
      return valid&&(!query||[t.title,t.notes,t.type,course(t)?.name,t.priority].some(x=>String(x||'').toLowerCase().includes(query)));
    });
    const grouped=groups(filtered,prefs);
    return '<div class="lhh-widget" data-lhh-page="'+encode(page)+'" data-lhh-course-id="'+encode(courseId||'')+'">'+
      '<div class="lhh-header"><div>'+(opts.hideTitle?'':'<h2>'+encode(opts.title||'Your tasks')+'</h2>')+'<p>'+counts.open+' open · '+counts.done+' completed · '+all.length+' total'+(opts.courseName?' · '+encode(opts.courseName):'')+'</p></div>'+
      '<div class="lhh-header-actions"><button type="button" data-lhh-settings aria-label="Customize task appearance">⚙ Appearance</button><button type="button" class="lhh-primary" data-lhh-add>＋ '+(page==='course'?'Academic item':'Add task')+'</button></div></div>'+
      // Grouping and density are intentionally configured only in Appearance.
      '<div class="lhh-find"><input type="search" data-lhh-search aria-label="Search tasks" placeholder="⌕ Search tasks or courses…" value="'+encode(store.search)+'">'+
      '<div class="lhh-filters" role="group" aria-label="Task status">'+[['active','Active'],['completed','Completed'],['all','All'],['archived','Archived']].map(([v,label])=>'<button type="button" data-lhh-filter="'+v+'" class="'+(store.filter===v?'active':'')+'">'+label+'</button>').join('')+'</div></div>'+
      (inlinePage(page)&&prefs.subtasks!=='hidden'?'<div class="lhh-inline-controls"><button type="button" data-lhh-expand-all="true">Expand all</button><button type="button" data-lhh-expand-all="false">Collapse all</button></div>':'')+
      '<div class="lhh-groups" aria-live="polite">'+(grouped.map(([name,tasks])=>'<section class="lhh-group"><h3 class="'+(name==='Overdue'?'late':'')+'">'+encode(name.toUpperCase())+' <span>'+tasks.length+'</span></h3>'+
        '<div class="lhh-items">'+tasks.map(t=>row(t,page,prefs)).join('')+'</div></section>').join('')||'<div class="lhh-empty">No tasks match this view. Try another filter or add a task.</div>')+'</div></div>';
  }
  function focusOn(t){
    if(typeof window!=='undefined'&&window.LifeHubTodayV734?.startFocusForTask){
      window.LifeHubTodayV734.startFocusForTask({...t,_taskSource:t._taskSource||'task'});
      return;
    }
    if(focusClose)focusClose();
    const key=taskKey(t);
    const target=liveTask(key)||t;
    document.querySelector('#lhh-focus-modal')?.remove();
    const backdrop=document.createElement('div');
    backdrop.className='lhh-overlay';backdrop.id='lhh-focus-modal';
    backdrop.innerHTML='<section class="lhh-dialog lhh-focus-modal" role="dialog" aria-modal="true" aria-labelledby="lhh-focus-title">'+
      '<div class="lhh-dialog-head"><div><small>FOCUS ON WHAT MATTERS</small><h2 id="lhh-focus-title">Focus on one thing.</h2><p>'+encode(t.title||'Task')+'</p></div><button type="button" data-lhh-focus-close aria-label="Close">×</button></div>'+
      '<div class="lhh-timer" aria-live="off">25:00</div><p class="lhh-timer-note">Session ready · Estimated task time: '+encode(duration(t)||'Not set')+'</p>'+
      '<div class="lhh-dialog-footer"><button type="button" data-lhh-focus-close>Back to tasks</button><button type="button" class="lhh-primary" data-lhh-timer-start>▶ Start focus</button><button type="button" data-lhh-timer-finish disabled>Finish session</button></div>'+
      '<p class="lhh-hint">Actual focus time is separate from your task estimate.</p></section>';
    document.body.appendChild(backdrop);
    let timer=null,remaining=25*60,elapsed=0,running=false;
    const display=backdrop.querySelector('.lhh-timer');
    const start=backdrop.querySelector('[data-lhh-timer-start]');
    const end=backdrop.querySelector('[data-lhh-timer-finish]');
    function tick(){remaining=Math.max(0,remaining-1);elapsed++;display.textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');if(remaining===0)pause();}
    function pause(){if(timer){clearInterval(timer);timer=null}running=false;start.textContent='▶ Resume';}
    function close(){pause();document.removeEventListener('keydown',escape);backdrop.remove();if(focusClose===close)focusClose=null;}
    focusClose=close;
    function escape(e){if(e.key==='Escape')close();}
    document.addEventListener('keydown',escape);
    backdrop.querySelectorAll('[data-lhh-focus-close]').forEach(b=>b.onclick=close);
    backdrop.onclick=e=>{if(e.target===backdrop)close();};
    start.onclick=()=>{if(running){pause();return}running=true;start.textContent='Ⅱ Pause';end.disabled=false;timer=setInterval(tick,1000);};
    end.onclick=()=>{pause();if(config('flow').trackFocus&&target&&elapsed>0){target.focusSeconds=(Number(target.focusSeconds)||0)+elapsed;save();}close();notify('Focus session recorded');};
    start.focus();
  }
  function notify(message,undo){
    document.querySelector('#lhh-toast')?.remove();
    if(toastTimer)clearTimeout(toastTimer);
    const node=document.createElement('div');node.className='lhh-toast';node.id='lhh-toast';node.setAttribute('role','status');
    node.innerHTML='<span>'+encode(message)+'</span>'+(undo?'<button type="button">Undo</button>':'');
    document.body.appendChild(node);if(undo)node.querySelector('button').onclick=()=>{undo();node.remove();};
    toastTimer=setTimeout(()=>node.remove(),7000);
  }
  function updated(){
    if(view==='today')renderToday();
    else if(view==='spaces'){
      if(selectedSpace==='school')renderSchool();
      else if(selectedSpace==='personal')renderPersonal();
      else if(selectedSpace==='professional')renderProfessional();
      else if(selectedSpace==='organizations')renderOrganizations();
      else if(typeof renderCustomSpace==='function')renderCustomSpace(selectedSpace);
    }
  }
  function setDone(key,checked){
    const t=liveTask(key);if(!t||archived(t))return;
    if(key.startsWith('routine:')){
      const previous={lastDone:t.lastDone,nextDue:t.nextDue};
      t.lastDone=todayISO();
      if(typeof routineAdvanceDate==='function')t.nextDue=routineAdvanceDate(t);
      save();updated();notify('Routine completed',()=>{t.lastDone=previous.lastDone;t.nextDue=previous.nextDue;save();updated();});
      return;
    }
    const previous={status:t.status,completedAt:t.completedAt,statusBeforeCompletionV815:t.statusBeforeCompletionV815};
    if(typeof setSchoolTaskDone==='function'&&schoolTask(t))setSchoolTaskDone(t,checked);
    else if(window.LifeHubTodayModel?.setTaskChecked)window.LifeHubTodayModel.setTaskChecked(t,checked,new Date().toISOString());
    else{t.status=checked?'Done':'Not Started';t.completedAt=checked?new Date().toISOString():'';}
    save();updated();
    notify(checked?'Task completed':'Task reopened',()=>{
      t.status=previous.status;t.completedAt=previous.completedAt;
      if(previous.statusBeforeCompletionV815===undefined)delete t.statusBeforeCompletionV815;
      else t.statusBeforeCompletionV815=previous.statusBeforeCompletionV815;
      save();updated();
    });
  }
  function toggleChecklist(key,subId,checked){
    const t=liveTask(key);if(!t||archived(t)||!Array.isArray(t.checklist))return;
    const item=t.checklist.find((x,i)=>x&&typeof x==='object'&&String(x.id||i)===subId);
    if(!item)return;item.done=checked;save();updated();
  }
  function removeChecklist(key,subId){
    const t=liveTask(key);if(!t||!Array.isArray(t.checklist)||archived(t))return;
    t.checklist=t.checklist.filter((x,i)=>String(x.id||i)!==subId);
    save();updated();
  }
  function addChecklist(key,value){
    const t=liveTask(key),title=String(value||'').trim().slice(0,240);
    if(!t||!title||archived(t))return;
    t.checklist=Array.isArray(t.checklist)?t.checklist:[];
    t.checklist.push({id:'sub-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),text:title,done:false});
    save();updated();
  }
  function openCourse(id){
    const c=(state.courses||[]).find(x=>String(x.id)===id);if(!c)return;
    selectedSpace='school';schoolCourseId=c.id;schoolTab='overview';setView('spaces');
  }
  function attach(host,page,opts={}){
    function rerender(){
      host.innerHTML=markup(page,opts);
      bind(host,page,opts);
    }
    rerender();
  }
  function bind(host,page,opts){
    const stateOf=localState(page);
    const query=host.querySelector('[data-lhh-search]');
    if(query)query.oninput=()=>{
      stateOf.search=query.value;
      const index=query.selectionStart;
      host.innerHTML=markup(page,opts);bind(host,page,opts);
      const input=host.querySelector('[data-lhh-search]');if(input){input.focus();input.setSelectionRange(index,index);}
    };
    host.querySelectorAll('[data-lhh-filter]').forEach(b=>b.onclick=()=>{stateOf.filter=b.dataset.lhhFilter;attach(host,page,opts)});
    host.querySelectorAll('[data-lhh-settings]').forEach(b=>b.onclick=()=>openSettings(page));
    host.querySelectorAll('[data-lhh-add]').forEach(b=>b.onclick=()=>page==='organization'?openEditor('orgTask',null,{orgId:opts.courseId}):
      openEditor('task',null,{spaceId:page==='today'||page==='personal'?'personal':page==='professional'?'professional':page==='custom'?opts.courseId:'school',
        type:page==='course'?'Assignment':'Task',...(page==='course'&&opts.courseId?{courseId:opts.courseId}:{})}));
    const openDetails=key=>{
      if(window.LifeHubUnifiedDrawers?.open)return window.LifeHubUnifiedDrawers.open(key,page);
      // Gracefully preserve the original editor when the optional drawer fails to load.
      const source=key.split(':')[0];
      return openEditor(source==='orgTask'?'orgTask':source==='routine'?'routine':'task',key.split(':').slice(1).join(':'));
    };
    host.querySelectorAll('[data-v638-details]').forEach(button=>button.onclick=()=>openDetails(button.dataset.v638Details));
    host.querySelectorAll('[data-v638-row]').forEach(article=>article.onclick=event=>{
      if(event.target.closest('button,input,a,label,[role="button"],[data-lhh-inline-panel],.lhh-inline-empty'))return;
      openDetails(article.dataset.v638Row);
    });
    host.querySelectorAll('[data-lhh-expand]').forEach(b=>b.onclick=()=>{setExpanded(page,b.dataset.lhhExpand,b.getAttribute('aria-expanded')!=='true');attach(host,page,opts);});
    host.querySelectorAll('[data-lhh-expand-all]').forEach(b=>b.onclick=()=>{allFor(page,opts.courseId).forEach(t=>setExpanded(page,taskKey(t),b.dataset.lhhExpandAll==='true'));attach(host,page,opts);});
    host.querySelectorAll('[data-lhh-inline-add]').forEach(b=>b.onclick=()=>{const key=b.dataset.lhhInlineAdd;if(!liveTask(key)||archived(liveTask(key)))return;const value=window.prompt('New subtask');if(value&&value.trim()){setExpanded(page,key,true);addChecklist(key,value);}});
    host.querySelectorAll('[data-lhh-toggle]').forEach(c=>c.onchange=()=>setDone(c.dataset.lhhToggle,c.checked));
    host.querySelectorAll('[data-lhh-subtask]').forEach(c=>c.onchange=()=>toggleChecklist(c.dataset.lhhSubtask,c.dataset.lhhSubid,c.checked));
    host.querySelectorAll('[data-lhh-remove-subtask]').forEach(b=>b.onclick=()=>removeChecklist(b.dataset.lhhRemoveSubtask,b.dataset.lhhSubid));
    host.querySelectorAll('[data-lhh-add-subtask]').forEach(f=>f.onsubmit=e=>{e.preventDefault();addChecklist(f.dataset.lhhAddSubtask,f.querySelector('input')?.value);});
    host.querySelectorAll('[data-lhh-edit]').forEach(b=>b.onclick=()=>{const key=b.dataset.lhhEdit,source=key.split(':')[0];openEditor(source==='orgTask'?'orgTask':'task',key.split(':').slice(1).join(':'));});
    host.querySelectorAll('[data-lhh-focus]').forEach(b=>b.onclick=()=>{const t=liveTask(b.dataset.lhhFocus);if(t)focusOn({...t,_taskSource:b.dataset.lhhFocus.split(':')[0]});});
    host.querySelectorAll('[data-lhh-course]').forEach(b=>b.onclick=()=>openCourse(b.dataset.lhhCourse));
    host.querySelectorAll('[data-lhh-link]').forEach(b=>b.onclick=()=>{
      const t=liveTask(b.dataset.lhhLink);if(!t)return;
      const url=safeUrl(t.link);if(url)window.open(url,'_blank','noopener,noreferrer');
    });
  }
  function openSettings(page='flow'){
    document.querySelector('#lhh-settings')?.remove();
    const draft={...config(page)};
    const raw=state.settings?.[CONFIG_KEY]||{};
    const dialog=document.createElement('div');dialog.id='lhh-settings';dialog.className='lhh-overlay';
    dialog.innerHTML='<section class="lhh-dialog" role="dialog" aria-modal="true" aria-labelledby="lhh-appearance-title">'+
      '<div class="lhh-dialog-head"><div><small>YOUR WORKSPACE, YOUR WAY</small><h2 id="lhh-appearance-title">Task Appearance</h2><p>Customize grouping, density and task details here. Your task lists stay uncluttered.</p></div><button type="button" data-lhh-close aria-label="Close">×</button></div>'+
      '<div class="lhh-settings-group"><h3>Apply layout to</h3><select data-lhh-settings-scope aria-label="Settings scope"><option value="global"'+(page==='global'?' selected':'')+'>All task lists (default)</option>'+
      Object.entries(VIEWS).map(([v,l])=>'<option value="'+v+'" '+(v===page?'selected':'')+'>'+l+' only</option>').join('')+
      '</select><p>Change grouping and density for all lists, or customize just this page.</p></div>'+
      '<div class="lhh-settings-group"><h3>Group tasks by</h3><div class="lhh-choice">'+[['due','Due date'],['course','By course']].map(([v,l])=>'<label><input name="lhh-group" type="radio" value="'+v+'" '+(draft.grouping===v?'checked':'')+'>'+l+'</label>').join('')+'</div></div>'+
      '<div class="lhh-settings-group"><h3>Task display density</h3><div class="lhh-choice">'+[['compact','Compact'],['expanded','Expanded']].map(([v,l])=>'<label><input name="lhh-density" type="radio" value="'+v+'" '+(draft.density===v?'checked':'')+'>'+l+'</label>').join('')+'</div></div>'+
      '<div class="lhh-settings-group"><h3>Inline subtasks (Assignments and School Overview)</h3><select data-lhh-subtask-mode>'+[['expanded','Expanded by default'],['collapsed','Collapsed by default'],['hidden','Hidden']].map(([v,l])=>'<option value="'+v+'" '+(draft.subtasks===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div>'+
      '<div class="lhh-settings-group"><h3>Visible task information</h3>'+
      [['showCourse','Course labels'],['showTime','Estimated duration'],['showProgress','Subtask progress'],['showPriority','Priority']].map(([v,label])=>'<label class="lhh-option"><input type="checkbox" data-lhh-pref="'+v+'" '+(draft[v]?'checked':'')+'>'+label+'</label>').join('')+'</div>'+
      '<div class="lhh-settings-group"><h3>Course label colors</h3><select data-lhh-labels aria-label="Task label colors">'+[['course','Use each course color'],['neutral','Neutral labels'],['accent','Use School accent color']].map(([v,l])=>'<option value="'+v+'" '+(draft.labelColors===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div>'+
      '<div class="lhh-settings-group"><h3>Focus</h3><label class="lhh-option"><input type="checkbox" data-lhh-pref="trackFocus" '+(draft.trackFocus?'checked':'')+'>Track completed focus sessions separately from estimates</label></div>'+
      '<p class="lhh-appearance-note">Course labels, metadata and Focus preferences apply across Life Hub. Grouping and density can be customized by page.</p>'+
      '<div class="lhh-dialog-footer"><button type="button" data-lhh-reset>Reset defaults</button><button type="button" data-lhh-close>Cancel</button><button type="button" class="lhh-primary" data-lhh-save>Save preferences</button></div></section>';
    document.body.appendChild(dialog);
    // Phase 3B: preview the current draft without writing task records or preferences.
    const panel=dialog.querySelector('.lhh-dialog'),head=panel.querySelector('.lhh-dialog-head'),footer=panel.querySelector('.lhh-dialog-footer');
    dialog.classList.add('lh798-appearance');
    head.querySelector('small').textContent='Design Studio · Tasks';head.querySelector('p').remove();head.querySelector('button').textContent='Close';
    const body=document.createElement('div');body.className='lh798-appearance-body';
    const controls=document.createElement('div');controls.className='lh798-appearance-controls';controls.innerHTML='<h3>List layout</h3><p>These options apply to the selected page or the global default.</p>';
    const groups=[...panel.querySelectorAll(':scope > .lhh-settings-group')];groups.forEach((n,i)=>{if(i===4){const h=document.createElement('h3');h.textContent='Across Life Hub';controls.append(h);const p=document.createElement('p');p.textContent='These preferences apply to all task lists, regardless of layout scope.';controls.append(p)}controls.append(n)});
    controls.append(panel.querySelector('.lhh-appearance-note'));
    const preview=document.createElement('section');preview.className='lh798-appearance-preview';preview.innerHTML='<h3>Task list preview</h3><p>Your changes update this preview before you apply them.</p><div class="lh798-preview-rows"></div><p>Preview only. Task records and saved preferences are unchanged until Apply.</p>';
    const tabs=document.createElement('div');tabs.className='lh798-preview-tabs';tabs.innerHTML='<button type="button" aria-pressed="true">Settings</button><button type="button" aria-pressed="false">Preview</button>';
    tabs.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{body.dataset.tab=i?'preview':'settings';tabs.querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)))});
    body.dataset.tab='settings';body.append(controls,preview);panel.insertBefore(tabs,footer);panel.insertBefore(body,footer);
    footer.querySelector('[data-lhh-save]').textContent='Apply';
    const previewDraft=()=>{
      const group=dialog.querySelector('input[name="lhh-group"]:checked')?.value||'due',dense=dialog.querySelector('input[name="lhh-density"]:checked')?.value||'compact';
      const opts=Object.fromEntries([...dialog.querySelectorAll('[data-lhh-pref]')].map(n=>[n.dataset.lhhPref,n.checked]));
      const label=dialog.querySelector('[data-lhh-labels]').value,sub=dialog.querySelector('[data-lhh-subtask-mode]').value;
      const samples=[{title:'Review drainage notes',course:'Advanced Hydrology',date:'Due today',color:'#5e8979',priority:'Must',progress:'1 of 2 subtasks',time:'45 min'},{title:'Beam design problem set',course:'Reinforced Concrete',date:'This week',color:'#a58065',priority:'Should',progress:'0 of 2 subtasks',time:'45 min'}];
      preview.querySelector('.lh798-preview-rows').innerHTML=samples.map(t=>'<h4>'+encode(group==='course'?t.course:t.date)+'</h4><div class="lh798-preview-task '+dense+'"><div class="lh798-preview-title"><span class="lh798-sample-checkbox" aria-hidden="true"></span>'+encode(t.title)+'</div><div class="lh798-preview-meta">'+(opts.showCourse?'<span '+(label==='course'?'style="color:'+t.color+'"':label==='accent'?'class="lh798-accent-label"':'')+'>'+encode(t.course)+'</span>':'')+(opts.showTime?'<span>'+t.time+'</span>':'')+(opts.showProgress?'<span>'+t.progress+'</span>':'')+(opts.showPriority?'<span>'+t.priority+'</span>':'')+'</div>'+(dense==='expanded'?'<p>Sample task description</p>':'')+(sub==='expanded'?'<small>□ Review work &nbsp; □ Complete task</small>':sub==='collapsed'?'<small>▸ Subtasks</small>':'')+'</div>').join('');
    };
    dialog.addEventListener('change',previewDraft);previewDraft();
    let resetDraft=false;
    const dismiss=()=>{document.removeEventListener('keydown',escape);dialog.remove();};
    function escape(e){if(e.key==='Escape')dismiss();}
    document.addEventListener('keydown',escape);
    dialog.onclick=e=>{if(e.target===dialog)dismiss();};
    dialog.querySelectorAll('[data-lhh-close]').forEach(b=>b.onclick=dismiss);
    // Changing the target page shows its saved layout rather than stale selections.
    dialog.querySelector('[data-lhh-settings-scope]').onchange=e=>{
      const selected=config(e.target.value);dialog.querySelector('[data-lhh-subtask-mode]').value=selected.subtasks;
      for(const [name,value] of [['lhh-group',selected.grouping],['lhh-density',selected.density]]){
        const option=Array.from(dialog.querySelectorAll('input[name="'+name+'"]')).find(input=>input.value===value);
        if(option)option.checked=true;
      }
    };
    dialog.querySelector('[data-lhh-reset]').onclick=()=>{resetDraft=true;const scope=dialog.querySelector('[data-lhh-settings-scope]').value;for(const [name,value] of [['lhh-group',DEFAULT.grouping],['lhh-density',DEFAULT.density]])dialog.querySelector('input[name="'+name+'"][value="'+value+'"]').checked=true;dialog.querySelector('[data-lhh-subtask-mode]').value='expanded';if(scope==='global'){dialog.querySelectorAll('[data-lhh-pref]').forEach(n=>n.checked=!!DEFAULT[n.dataset.lhhPref]);dialog.querySelector('[data-lhh-labels]').value=DEFAULT.labelColors;}previewDraft();};
    dialog.querySelector('[data-lhh-save]').onclick=()=>{
      const group=dialog.querySelector('input[name="lhh-group"]:checked')?.value||'due';
      const density=dialog.querySelector('input[name="lhh-density"]:checked')?.value||'compact';
      const labels=dialog.querySelector('[data-lhh-labels]')?.value||'course';
      const scope=dialog.querySelector('[data-lhh-settings-scope]')?.value||'global';
      const prefs=resetDraft&&scope==='global'?{...raw,overrides:{}}:{...raw};
      dialog.querySelectorAll('[data-lhh-pref]').forEach(input=>prefs[input.dataset.lhhPref]=input.checked);
      prefs.labelColors=labels;
      const subtasks=dialog.querySelector('[data-lhh-subtask-mode]').value;
      if(scope==='global'){prefs.grouping=group;prefs.density=density;prefs.subtasks=subtasks;expandedByPage.clear();}
      else {prefs.overrides={...(raw.overrides||{}),[scope]:{...(raw.overrides?.[scope]||{}),grouping:group,density,subtasks}};if(resetDraft)delete prefs.overrides[scope];expandedByPage.delete(scope);}
      saveConfig(prefs);dismiss();updated();notify('Task appearance saved');
    };
    dialog.querySelector('[data-lhh-close]').focus();
  }
  function enhancePlanner(){
    const root=document.querySelector('#schoolHubBody');
    const target=root?.querySelector('.v633-planner-assignments-target .schoolSection');if(!target)return;
    const original=document.createElement('details');
    original.className='lhh-classic';
    original.innerHTML='<summary>Advanced planner tools and Canvas mapping</summary>';
    for(const child of Array.from(target.children))original.appendChild(child);
    const slot=document.createElement('div');slot.className='lhh-planner-slot';
    target.appendChild(slot);target.appendChild(original);
    attach(slot,'plan',{title:'Assignments & tasks'});
  }
  function enhanceOverview(){
    const root=document.querySelector('#schoolHubBody');
    const section=root?.querySelector('.v630-deadlines');if(!section)return;
    const buttons=section.querySelectorAll('.v630-due-row');
    buttons.forEach(b=>b.remove());
    const slot=document.createElement('div');slot.className='lhh-overview-slot';section.appendChild(slot);
    attach(slot,'overview',{title:'Upcoming coursework',hideTitle:true});
  }
  const legacyHub=renderSchoolHubView;
  renderSchoolHubView=function(){
    if(schoolView==='flow'){
      legacyHub();
      const host=document.querySelector('#schoolHubBody');if(!host)return;
      if(host.querySelector('.v630-legacy-back'))return; // Honor the original advanced view.
      host.className='v630-tab-layout lhh-school-page';
      host.innerHTML=
        '<div class="lhh-page-grid"><section class="v630-card lhh-primary-panel"><div id="lhh-school-assignments"></div></section>'+
        '<aside class="lhh-side"><section class="v630-card"><h2>Your week at a glance</h2><p>Stay focused without the extra noise.</p><div id="lhh-task-metrics"></div></section>'+
        '<section class="v630-card"><h2>Quick actions</h2><button type="button" data-lhh-quick="new">＋ New task</button><button type="button" data-lhh-quick="plan">▦ Planner</button><button type="button" data-lhh-quick="calendar">▤ Calendar</button></section></aside></div>';
      const all=allFor('flow');const open=all.filter(t=>!complete(t)&&!archived(t));
      const overdue=open.filter(t=>t.date&&t.date<todayISO()).length;
      host.querySelector('#lhh-task-metrics').innerHTML='<span><strong>'+open.length+'</strong>To do</span><span><strong>'+overdue+'</strong>Overdue</span><span><strong>'+open.filter(t=>['High','Must'].includes(t.priority)).length+'</strong>High priority</span>';
      const slot=host.querySelector('#lhh-school-assignments');attach(slot,'flow',{title:'Your tasks'});
      host.querySelectorAll('[data-lhh-quick]').forEach(b=>b.onclick=()=>{
        if(b.dataset.lhhQuick==='new')openEditor('task',null,{spaceId:'school'});
        else if(b.dataset.lhhQuick==='plan'){schoolView='plan';renderSchool();}
        else {selectedDate=todayISO();calendarCursor=new Date(todayISO()+'T12:00:00');setView('calendar');}
      });
      return;
    }
    legacyHub();
    if(schoolView==='plan')enhancePlanner();
    if(schoolView==='overview')enhanceOverview();
  };
  const legacyDetail=renderSchoolDetail;
  renderSchoolDetail=function(c){
    legacyDetail(c);
    if(schoolTab!=='assignments')return;
    const target=document.querySelector('#schoolDetail');if(!target)return;
    const old=document.createElement('details');old.className='lhh-classic';
    old.innerHTML='<summary>Advanced course table, Canvas history & grade tools</summary>';
    while(target.firstChild)old.appendChild(target.firstChild);
    const slot=document.createElement('div');target.appendChild(slot);target.appendChild(old);
    attach(slot,'course',{courseId:c.id,courseName:c.name,title:'Course assignments'});
  };
  const legacyToday=renderToday;
  renderToday=function(){
    legacyToday();
    const sections=Array.from(document.querySelectorAll('.today > section'));
    const section=sections.find(node=>node.querySelector('.eyebrow')?.textContent?.trim()==='Do next');
    const list=section?.querySelector('.surface.cleanList');
    if(!list)return;
    const old=document.createElement('details');old.className='lhh-classic';
    old.innerHTML='<summary>Original Today task controls</summary>';
    while(list.firstChild)old.appendChild(list.firstChild);
    const slot=document.createElement('div');slot.className='lhh-today-slot';
    list.appendChild(slot);list.appendChild(old);
    attach(slot,'today',{title:'Do next'});
  };
  function swapClassic(target,page,opts){
    if(!target||target.querySelector('.lhh-widget'))return;
    const old=document.createElement('details');old.className='lhh-classic';
    old.innerHTML='<summary>Original task list</summary>';
    while(target.firstChild)old.appendChild(target.firstChild);
    const slot=document.createElement('div');target.appendChild(slot);target.appendChild(old);
    attach(slot,page,opts);
  }
  if(typeof renderProfessional==='function'){
    const priorProfessional=renderProfessional;
    renderProfessional=function(){
      priorProfessional();
      const root=document.querySelector('#spaceBody');
      swapClassic(root?.querySelector('.surface.cleanList'),'professional',{title:'Professional tasks'});
    };
  }
  if(typeof renderCustomSpace==='function'){
    const priorCustom=renderCustomSpace;
    renderCustomSpace=function(id){
      priorCustom(id);
      swapClassic(document.querySelector('#spaceBody .surface.cleanList'),'custom',{courseId:id,title:'Tasks'});
    };
  }
  if(typeof renderOrganizations==='function'){
    const priorOrganizations=renderOrganizations;
    renderOrganizations=function(){
      priorOrganizations();
      if(orgTab==='tasks'&&orgId){
        swapClassic(document.querySelector('#orgDetail .surface.cleanList'),'organization',{courseId:orgId,title:'Organization tasks'});
      }
    };
  }
  if(typeof renderPersonal==='function'){
    const priorPersonal=renderPersonal;
    renderPersonal=function(){
      priorPersonal();
      if(personalTab!=='overview')return;
      const root=document.querySelector('#personalBody');if(!root)return;
      const section=document.createElement('section');section.className='surface card lhh-personal-list';
      root.appendChild(section);attach(section,'personal',{title:'Personal tasks'});
    };
  }
  if(typeof renderSettingsBody==='function'){
    const previousSettings=renderSettingsBody;
    renderSettingsBody=function(){previousSettings();if(settingsTab!=='appearance')return;
      const body=document.querySelector('#settingsBody');
      if(!body||body.querySelector('#lhh-task-settings-entry'))return;
      const element=document.createElement('section');element.id='lhh-task-settings-entry';
      element.className='surface card lhh-settings-entry';
      element.innerHTML='<h2>Task Appearance</h2><p>Customize task density, grouping, metadata and labels across Life Hub.</p><button type="button" class="btn" id="lhh-open-global-settings">⚙ Customize tasks</button>';
      body.appendChild(element);element.querySelector('button').onclick=()=>openSettings('global');
    };
  }
  // Shared, native task actions used by the unified v638 read-only details drawer.
  // They preserve the existing cloud save, school completion and Focus workflows.
  window.LifeHubHybridTasks={config,groups,markup,openSettings,checklistItems,
    getTask:liveTask,completeTask:setDone,focusTask:focusOn,openTaskCourse:openCourse,
    refresh:updated,getDateLabel:dueLabel,getDuration:duration};
  if(typeof view!=='undefined'){
    if(view==='spaces'&&selectedSpace==='school')renderSchool();
    if(view==='today')renderToday();
  }
})();