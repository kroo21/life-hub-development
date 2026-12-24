/* Life Hub Personal Space V6.4.1
 * Approved Figma: Personal Hub (84:451, 86:2, 86:238, 86:472, 86:705, 86:920).
 * Reuses original state records, editors, routine advancement, cloud save and list formats.
 */
(function(){
  'use strict';
  if(window.__lifeHubPersonalV641)return;
  window.__lifeHubPersonalV641=true;
  const TABS=[['overview','Overview'],['admin','Life Admin'],['routines','Habits & Routines'],['goals','Goals'],['projects','Projects'],['lists','Lists']];
  const COLORS=['#505D68','#507e66','#b77e92','#6384b3','#c27d5a'];
  const DEFAULT={accent:'#505D68',showWeek:true,showRoutines:true,showGoals:true,showProjects:true,showQuick:true};
  const localFilters={admin:'all',routines:'all',goals:'active',projects:'active'};
  let draft=null;
  const escValue=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeHex=x=>/^#[0-9a-fA-F]{6}$/.test(String(x||''))?x:DEFAULT.accent;
  const rows=(state,key)=>Array.isArray(state[key])?state[key]:[];
  const byDate=(a,b)=>(a.dueDate||a.date||a.nextDue||a.targetDate||'9999').localeCompare(b.dueDate||b.date||b.nextDue||b.targetDate||'9999');
  const CLOSED_STATUSES_V815=new Set(['done','complete','completed','finished','archived','submitted','closed','cancelled','canceled','rejected','declined','withdrawn','turned in','graded']);
  const done=x=>window.LifeHubTodayModel?.closed?window.LifeHubTodayModel.closed(x):CLOSED_STATUSES_V815.has(String(x?.status||'').trim().toLowerCase());
  const humanDate=date=>{
    if(!date)return 'No date';
    const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(date));
    if(!m)return String(date);
    const day=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]),12);
    return day.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  };
  function prefs(){
    const settings=state.settings||{};
    const p={...DEFAULT,...(settings.personalAppearance||{}),accent:safeHex(settings.personalAppearance?.accent||settings.appearance?.accent||'#505D68')};const U=window.LifeHubUniversalCustomize,l=settings.universalCustomizeV737?.personalLayouts?.[U?.device()];if(U)p.accent=U.pageTheme('personal').accent;if(l)for(const k of ['showWeek','showRoutines','showGoals','showProjects','showQuick'])p[k]=!l.hidden.includes(k);return p;
  }
  function period(){
    return new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(new Date()).toUpperCase();
  }
  function progress(value){const n=Number(value);return Number.isFinite(n)?Math.max(0,Math.min(100,n)):0;}
  function titleBar(title,subtitle,action=''){
    return '<div class="lhp-card-heading"><div><h2>'+escValue(title)+'</h2>'+(subtitle?'<p>'+escValue(subtitle)+'</p>':'')+'</div>'+action+'</div>';
  }
  function button(text,action,extra=''){
    return '<button type="button" class="lhp-btn '+extra+'" '+action+'>'+escValue(text)+'</button>';
  }
  function jump(tab,label){
    return button(label||'View all','data-lhp-tab="'+tab+'"','lhp-link');
  }
  function taskMeta(task,admin){
    return (admin?'Life Admin':'Personal task')+' · '+(admin?(task.category||'General'):(task.category||task.type||'Personal'));
  }
  function weekCard(item,isAdmin){
    const id=escValue(item.id),title=escValue(item.title||'Untitled'),date=item.dueDate||item.date;
    const kind=isAdmin?'admin':'task';
    return '<button type="button" class="lhp-week-row" data-lhp-open="'+kind+'" data-lhp-id="'+id+'">'+
      '<span class="lhp-date-box">'+escValue(humanDate(date))+'</span>'+
      '<span class="lhp-item-main"><strong>'+title+'</strong><small>'+escValue(taskMeta(item,isAdmin))+'</small></span></button>';
  }
  function routineRow(item,small){
    const id=escValue(item.id),name=escValue(item.title||'Untitled routine');
    return '<div class="lhp-routine-row"><button type="button" class="lhp-roundcheck" data-lhp-complete="'+id+'" aria-label="Complete '+name+'">○</button>'+
      '<button type="button" class="lhp-item-main lhp-textbutton" data-lhp-edit="routine" data-lhp-id="'+id+'"><strong>'+name+'</strong><small>'+escValue(item.frequency||'Weekly')+(small?'':' · '+humanDate(item.nextDue))+'</small></button>'+
      '<span class="lhp-due-chip">'+escValue(humanDate(item.nextDue))+'</span></div>';
  }
  function goalTile(g,full){
    const pct=progress(g.progress),id=escValue(g.id);
    return '<article class="lhp-progress-item" data-lhp-status="'+(pct>=100?'completed':'active')+'">'+
      '<div class="lhp-progress-title"><button type="button" data-lhp-edit="goal" data-lhp-id="'+id+'">'+escValue(g.title||'Untitled goal')+'</button><span>'+pct+'%</span></div>'+
      (full?'<p>'+escValue(g.area||'Personal')+' · Target '+escValue(humanDate(g.targetDate))+'</p>':'')+
      '<div class="lhp-track"><span style="width:'+pct+'%"></span></div>'+
      '<small>Next: '+escValue(g.nextAction||'Choose a next action')+'</small>'+
      (full&&g.why?'<small>Why: '+escValue(g.why)+'</small>':'')+'</article>';
  }
  function projectTile(p,full){
    const pct=progress(p.progress),id=escValue(p.id);
    return '<article class="lhp-project-item" data-lhp-status="'+(done(p)?'completed':'active')+'">'+
      '<div class="lhp-progress-title"><button type="button" data-lhp-edit="personalProject" data-lhp-id="'+id+'">'+escValue(p.title||'Untitled project')+'</button><span>'+pct+'%</span></div>'+
      (full?'<p>'+escValue(p.area||'Personal')+' · '+escValue(p.status||'Active')+' · Target '+escValue(humanDate(p.targetDate))+'</p>':'')+
      (full?'<div class="lhp-track"><span style="width:'+pct+'%"></span></div>':'')+
      '<small>Next: '+escValue(p.nextAction||'Choose a next action')+'</small></article>';
  }
  function totals(data){
    const admin=rows(data,'personalAdmin'),tasks=rows(data,'tasks').filter(t=>(t.spaceId||'personal')==='personal');
    const day=new Date(),deadline=new Date(day.getFullYear(),day.getMonth(),day.getDate()+7,23,59,59);
    const count=[...admin.filter(x=>!done(x)).map(x=>x.dueDate),...tasks.filter(x=>!done(x)).map(x=>x.date)]
      .filter(d=>d&&new Date(d+'T12:00:00')<=deadline).length;
    return {due:count,routines:rows(data,'routines').length,goals:rows(data,'goals').filter(g=>progress(g.progress)<100).length,
      projects:rows(data,'personalProjects').filter(p=>!done(p)).length};
  }
  function overview(data,settings){
    const admin=rows(data,'personalAdmin').filter(x=>!done(x)),tasks=rows(data,'tasks')
      .filter(t=>(t.spaceId||'personal')==='personal'&&!done(t));
    const thisWeek=[...admin.map(x=>({x,admin:true})),...tasks.map(x=>({x,admin:false}))].filter(z=>z.x.dueDate||z.x.date)
      .sort((a,b)=>byDate(a.x,b.x)).slice(0,4);
    const routines=rows(data,'routines').slice().sort(byDate).slice(0,4);
    const goals=rows(data,'goals').filter(g=>progress(g.progress)<100).slice(0,3);
    const projects=rows(data,'personalProjects').filter(p=>!done(p)).slice(0,3);
    const cards={
      showWeek:'<section class="lhp-card lhp-overview-week" data-uc-personal="showWeek">'+titleBar('This week','Upcoming responsibilities',jump('admin','Life Admin'))+(thisWeek.length?thisWeek.map(z=>weekCard(z.x,z.admin)).join(''):'<p class="lhp-empty">Nothing personal due soon.</p>')+'</section>',
      showRoutines:'<section class="lhp-card lhp-overview-routines" data-uc-personal="showRoutines">'+titleBar('Routines & recurring','Recurring responsibilities',jump('routines','All routines'))+(routines.length?routines.map(r=>routineRow(r,true)).join(''):'<p class="lhp-empty">No routines yet.</p>')+'</section>',
      showGoals:'<section class="lhp-card" data-uc-personal="showGoals">'+titleBar('Active goals','Targets and milestones',jump('goals','All goals'))+(goals.length?goals.map(g=>goalTile(g,false)).join(''):'<p class="lhp-empty">No goals added yet.</p>')+'</section>',
      showProjects:'<section class="lhp-card" data-uc-personal="showProjects">'+titleBar('Personal projects','Projects and next actions',jump('projects','All projects'))+(projects.length?projects.map(p=>projectTile(p,false)).join(''):'<p class="lhp-empty">No active projects.</p>')+'</section>'
    };
    const layout=data.settings?.universalCustomizeV737?.personalLayouts?.[window.LifeHubUniversalCustomize?.device?.()];
    const keys=[...new Set([...(layout?.order||[]),...Object.keys(cards)])].filter(k=>cards[k]&&settings[k]&&!layout?.hidden?.includes(k));
    let out='<div class="lhp-overview-grid lh804-personal-overview">'+[0,1].map(col=>'<div class="lh804-stack">'+keys.filter((k,i)=>i%2===col).map(k=>cards[k]).join('')+'</div>').join('')+'</div>';
    if(settings.showQuick){
      out+='<section class="lhp-card lhp-quick" data-uc-personal="showQuick">'+titleBar('Quick actions','Jump directly to the tools you use most.')+
      '<div class="lhp-quick-grid">'+[
        ['＋ Life Admin','personalAdmin','lav'],['＋ Routine','routine','sage'],['＋ Goal','goal','peach'],
        ['＋ Project','personalProject','blue'],['＋ List','personalList','lav']
      ].map(([label,type,tone])=>button(label,'data-lhp-new="'+type+'"','lhp-quick-'+tone)).join('')+
      '</div></section>';
    }
    return out;
  }
  function filterBar(tab,labels,selected){
    return '<div class="lhp-filterbar" role="group" aria-label="Filter '+escValue(tab)+'">'+labels.map(([id,name])=>
      '<button type="button" class="lhp-filter '+(selected===id?'active':'')+'" data-lhp-filter="'+tab+'" data-lhp-filter-value="'+id+'" aria-pressed="'+(selected===id)+'">'+escValue(name)+'</button>'
    ).join('')+'</div>';
  }
  function panelIntro(tab,title,subtitle){
    return ''; // The active page tab already identifies the section.
  }
  function adminView(data){
    const records=rows(data,'personalAdmin').slice().sort(byDate);
    let out=panelIntro('admin','Life Admin','Renewals, appointments, bills and documents—all organized.');
    out+='<section class="lhp-card lhp-toolbar-card">'+titleBar('Your life admin','Keep recurring dates, categories and status editable.',button('＋ Add admin item','data-lhp-new="personalAdmin"','lhp-primary'))+
      filterBar('admin',[['all','All'],['upcoming','Upcoming'],['completed','Completed']],localFilters.admin)+'</section>';
    out+='<section class="lhp-card">'+titleBar('Responsibilities','Open any item to review details without leaving the list.');
    if(!records.length)out+='<p class="lhp-empty">No life admin items yet. Add bills, appointments or renewals whenever you need them.</p>';
    for(const a of records){
      const state=done(a)?'completed':'upcoming';
      out+='<article class="lhp-admin-row" data-lhp-status="'+state+'"><button type="button" class="lhp-admin-icon" data-lhp-open="admin" data-lhp-id="' +escValue(a.id)+'">'+(done(a)?'✓':'◯')+'</button>'+
      '<button type="button" class="lhp-item-main lhp-textbutton" data-lhp-open="admin" data-lhp-id="'+escValue(a.id)+'"><strong>'+escValue(a.title||'Untitled item')+'</strong>'+
      '<small>'+escValue(a.category||'Life Admin')+' · '+escValue(a.recurrence||'No recurrence')+' · '+escValue(a.status||'Open')+'</small></button>'+
      '<span class="lhp-due-chip">'+escValue(humanDate(a.dueDate))+'</span>'+
      button('Edit','data-lhp-edit="personalAdmin" data-lhp-id="'+escValue(a.id)+'"','lhp-small')+'</article>';
    }
    out+='</section><section class="lhp-card lhp-categories">'+titleBar('Organize it your way','Categories and recurring schedules are fully editable.')+
      '<div class="lhp-category-row">'+['Bills','Appointments','Documents','Car & transportation','Home'].map((c,i)=>
      '<span class="lhp-category lhp-tone-'+(i%4)+'">'+escValue(c)+'</span>').join('')+'</div></section>';
    return out;
  }
  function routineView(data){
    const arr=rows(data,'routines').slice().sort(byDate);
    let out=panelIntro('routines','Routines','Recurring tasks that advance when you complete them.');
    out+='<section class="lhp-card lhp-toolbar-card">'+titleBar('Your recurring routines','Keep recurring maintenance manageable.',button('＋ Routine','data-lhp-new="routine"','lhp-primary'))+
      filterBar('routines',[['all','All'],['daily','Daily'],['weekly','Weekly'],['monthly','Monthly']],localFilters.routines)+'</section>';
    out+='<section class="lhp-card">'+titleBar('Coming up','Completion advances the next occurrence using your existing repeat rule.');
    if(!arr.length)out+='<p class="lhp-empty">No routines added yet.</p>';
    arr.forEach(r=>{
      const f=String(r.frequency||'Weekly').toLowerCase(),group=f==='daily'||f.includes('day')?'daily':f.includes('week')?'weekly':f.includes('month')||f.includes('quarter')||f.includes('year')?'monthly':'other';
      out+='<article class="lhp-routine-wrap" data-lhp-frequency="'+group+'">'+routineRow(r,false)+
        '<div class="lhp-row-actions">'+(r.showToday?'<span>Appears in Today</span>':'')+
        button('Edit routine','data-lhp-edit="routine" data-lhp-id="'+escValue(r.id)+'"','lhp-small')+'</div></article>';
    });
    out+='</section><section class="lhp-card lhp-aside-note">'+titleBar('Keep control of your routines','Frequency, category, next due date and whether a routine appears in Today remain editable.')+'</section>';
    return out;
  }
  function goalView(data){
    const arr=rows(data,'goals');
    let out=panelIntro('goals','Goals','Keep the why, milestones and next actions close.');
    out+='<section class="lhp-card lhp-toolbar-card">'+titleBar('Goals in progress','Every goal should have a meaningful next step.',button('＋ New goal','data-lhp-new="goal"','lhp-primary'))+
      filterBar('goals',[['all','All'],['active','Active'],['completed','Completed']],localFilters.goals)+'</section>';
    out+='<section class="lhp-card">'+titleBar('What you are working toward','Open a goal to edit progress, milestones, or its next action.')+
      '<div class="lhp-goal-grid">'+(arr.length?arr.map(g=>goalTile(g,true)).join(''):'<p class="lhp-empty">Add your first goal to start tracking progress.</p>')+'</div></section>';
    return out;
  }
  function projectView(data){
    const arr=rows(data,'personalProjects');
    let out=panelIntro('projects','Projects','Give bigger personal plans a home without the overwhelm.');
    out+='<section class="lhp-card lhp-toolbar-card">'+titleBar('Your personal projects','Projects keep the next action and target date visible.',button('＋ New project','data-lhp-new="personalProject"','lhp-primary'))+
      filterBar('projects',[['all','All'],['active','Active'],['completed','Completed']],localFilters.projects)+'</section>';
    out+='<section class="lhp-card">'+titleBar('Your projects','Choose one to edit its status, progress and next step.')+
      '<div class="lhp-project-stack">'+(arr.length?arr.map(p=>projectTile(p,true)).join(''):'<p class="lhp-empty">No personal projects yet.</p>')+'</div></section>';
    return out;
  }
  function listView(data){
    const arr=rows(data,'personalLists');
    let out=panelIntro('lists','Lists & collections','A flexible home for the lists you never want to lose.');
    out+='<section class="lhp-card lhp-toolbar-card">'+titleBar('Lists & collections','Build your own categories and check items off without losing them.',button('＋ New collection','data-lhp-new="personalList"','lhp-primary'))+'</section>';
    out+='<section class="lhp-card">'+titleBar('Your collections','Packing lists, gifts, groceries, someday ideas and more.')+'<div class="lhp-list-grid">';
    if(!arr.length)out+='<p class="lhp-empty">Create your first collection.</p>';
    for(const l of arr){
      const items=typeof parseListItems==='function'?parseListItems(l.items):[];
      out+='<section class="lhp-list-card"><div class="lhp-progress-title"><strong>'+escValue(l.title||'Untitled list')+'</strong>'+
        button('Edit','data-lhp-edit="personalList" data-lhp-id="'+escValue(l.id)+'"','lhp-small')+'</div>'+
        '<span class="lhp-category">'+escValue(l.category||'Custom collection')+'</span><div class="lhp-list-items">';
      for(let i=0;i<items.length;i++){
        const item=items[i];
        out+='<label><input type="checkbox" data-lhp-list="'+escValue(l.id)+'" data-lhp-list-index="'+i+'" '+(item.done?'checked':'')+'><span>'+escValue(item.text)+'</span></label>';
      }
      out+=(!items.length?'<p class="lhp-empty">No items yet.</p>':'')+'</div></section>';
    }
    out+='</div></section>';
    return out;
  }
  function markup(data,tab,appearance){
    const selected=TABS.some(x=>x[0]===tab)?tab:'overview';
    let content=selected==='overview'?overview(data,appearance):selected==='admin'?adminView(data):
      selected==='routines'?routineView(data):selected==='goals'?goalView(data):
      selected==='projects'?projectView(data):listView(data);
    return '<div class="lhp-header">'+(window.LifeHubHeadersV803?.html('space:personal',{title:'Personal',subtitle:'Manage your responsibilities, routines, goals and personal projects.',label:'PERSONAL SPACE',summary:totals(data).due+' due · '+totals(data).projects+' active projects'})||'<h1>Personal</h1>')+
      '<div class="lhp-header-actions">'+button('← All Spaces','data-lhp-back','lhp-back')+button('＋ New item','data-lhp-new="task"','lhp-quick-neutral')+button('Customize','data-lhp-customize','lhp-customize')+'</div></div>'+
      '<nav class="lhp-tabs" aria-label="Personal sections">'+TABS.map(([key,label])=>'<button type="button" data-lhp-tab="'+key+'" class="'+(selected===key?'active':'')+'" aria-current="'+(selected===key?'page':'false')+'">'+label+'</button>').join('')+'</nav>'+
      '<main class="lhp-content" id="lhp-content">'+content+'</main>';
  }
  function applyFilter(root,tab){
    const val=localFilters[tab]||'all';
    root.querySelectorAll('[data-lhp-filter="'+tab+'"]').forEach(b=>{
      const active=b.dataset.lhpFilterValue===val;
      b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
    });
    const selector=tab==='routines'?'[data-lhp-frequency]':'[data-lhp-status]';
    root.querySelectorAll(selector).forEach(node=>{
      const actual=tab==='routines'?node.dataset.lhpFrequency:node.dataset.lhpStatus;
      node.hidden=val!=='all'&&val!==actual;
    });
  }
  function closeDrawer(){
    const el=document.getElementById('lhp-drawer');if(el)el.remove();
    draft=null;
  }
  function drawer(title,subtitle,content,footer){
    closeDrawer();
    const overlay=document.createElement('div');overlay.id='lhp-drawer';
    overlay.className='lhp-drawer-layer';
    overlay.innerHTML='<div class="lhp-drawer-scrim" data-lhp-close></div><section class="lhp-drawer-panel" role="dialog" aria-modal="true" aria-labelledby="lhp-drawer-title" tabindex="-1">'+
      '<header><div class="lhp-drawer-top"><span>PERSONAL · DETAILS</span>'+button('×','data-lhp-close','lhp-close')+'</div>'+
      '<h2 id="lhp-drawer-title">'+escValue(title)+'</h2><p>'+escValue(subtitle)+'</p></header>'+
      '<div class="lhp-drawer-scroll">'+content+'</div><footer>'+footer+'</footer></section>';
    document.body.appendChild(overlay);
    overlay.querySelectorAll('[data-lhp-close]').forEach(n=>n.addEventListener('click',closeDrawer));
    overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeDrawer()}});
    overlay.querySelector('.lhp-drawer-panel')?.focus();
    return overlay;
  }
  function adminDetails(id){
    openEditor('personalAdmin',id);return;
    const a=rows(state,'personalAdmin').find(x=>String(x.id)===String(id));
    if(!a)return;
    const line=(label,value)=>'<div class="lhp-detail-line"><span>'+escValue(label)+'</span><strong>'+escValue(value||'—')+'</strong></div>';
    const content='<div class="lhp-detail-badge">'+escValue(a.status||'Open')+'</div>'+
      '<section class="lhp-detail-card"><h3>At a glance</h3>'+line('Due date',humanDate(a.dueDate))+line('Category',a.category)+
      line('Recurrence',a.recurrence||'None')+line('Status',a.status||'Open')+'</section>'+
      '<section class="lhp-detail-card"><h3>Notes</h3><p>'+escValue(a.notes||a.description||'No notes added.')+'</p></section>';
    const el=drawer(a.title||'Untitled item','Life Admin',content,button('✎ Edit item','data-lhp-admin-edit="'+escValue(a.id)+'"','lhp-primary')+button('Close','data-lhp-close','lhp-small'));
    el.querySelector('[data-lhp-admin-edit]').onclick=()=>{closeDrawer();openEditor('personalAdmin',id)};
    el.querySelectorAll('[data-lhp-close]').forEach(x=>x.onclick=closeDrawer);
  }
  function customizer(legacyOnly=false){
    const U=window.LifeHubUniversalCustomize;if(U&&legacyOnly!==true){const p=prefs(),cards=[['showWeek','Weekly priorities'],['showRoutines','Routines'],['showGoals','Goals'],['showProjects','Projects'],['showQuick','Quick actions']].map(([id,name])=>({id,name,essential:id==='showWeek'}));const base={order:cards.map(c=>c.id),hidden:cards.filter(c=>!p[c.id]).map(c=>c.id)};return U.open({name:'Personal',title:'Customize Personal',headerKey:'space:personal',values:U.pageValues('personal',{follow:true,accent:p.accent}),cards,layouts:{default:base,...(state.settings.universalCustomizeV737?.personalLayouts||{})},onSave:(d,ls)=>{U.savePage('personal',d);state.settings.universalCustomizeV737.personalLayouts=ls;state.settings.personalAppearance={...DEFAULT,...state.settings.personalAppearance,accent:U.pageTheme('personal').accent};save();renderPersonal();U.decoratePage();}});}
    draft=prefs();
    const boxes=[['showWeek','Show weekly priorities','Upcoming tasks and Life Admin.'],
      ['showRoutines','Show routines','Recurring habits on the overview.'],
      ['showGoals','Show goals','Track progress on the overview.'],
      ['showProjects','Show projects','Keep active plans in view.'],
      ['showQuick','Show quick actions','Shortcuts to your most-used tools.']];
    const palette='<div class="lhp-swatch-row">'+COLORS.map(color=>'<label><input type="radio" name="lhp-accent" value="'+color+'" '+(safeHex(draft.accent)===color?'checked':'')+'><span style="background:'+color+'"></span></label>').join('')+'</div>';
    const toggles=boxes.map(([key,label,desc])=>'<label class="lhp-setting-row"><span><strong>'+label+'</strong><small>'+desc+'</small></span><input type="checkbox" data-lhp-pref="'+key+'" '+(draft[key]?'checked':'')+'></label>').join('');
    const content='<section class="lhp-detail-card"><h3>Appearance</h3><p>Choose your Personal accent without changing other spaces.</p>'+window.LifeHubColorPresetsV704.markup(draft.accent)+palette+'</section>'+
      '<section class="lhp-detail-card"><h3>Dashboard sections</h3><p>Show only the sections you want on the overview.</p>'+toggles+'</section>'+
      '<section class="lhp-detail-card"><h3>Navigation</h3><p>All six Personal tabs remain available. Your existing data is preserved.</p></section>';
    const el=drawer('Customize Personal','Make this space work for you.',content,
      button('Reset','data-lhp-pref-reset','lhp-small')+button('Cancel','data-lhp-close','lhp-small')+
      button('Save preferences','data-lhp-pref-save','lhp-primary'));
    el.querySelectorAll('[data-lh-color-preset]').forEach(button=>button.onclick=()=>{const palette=window.LifeHubColorPresetsV704.choose(button.dataset.lhColorPreset);if(!palette)return;draft.accent=palette.accent;el.querySelectorAll('input[name="lhp-accent"]').forEach(r=>r.checked=false);window.LifeHubColorPresetsV704.mark(el,draft.accent);});
    el.querySelectorAll('input[name="lhp-accent"]').forEach(r=>r.onchange=()=>{draft.accent=r.value;window.LifeHubColorPresetsV704.mark(el,draft.accent);});
    el.querySelectorAll('[data-lhp-pref]').forEach(c=>c.onchange=()=>{draft[c.dataset.lhpPref]=c.checked});
    el.querySelector('[data-lhp-pref-reset]').onclick=()=>{draft={...DEFAULT};el.querySelectorAll('input[name="lhp-accent"]').forEach(x=>x.checked=x.value===DEFAULT.accent);el.querySelectorAll('[data-lhp-pref]').forEach(x=>x.checked=true);window.LifeHubColorPresetsV704.mark(el,draft.accent)};
    el.querySelector('[data-lhp-pref-save]').onclick=()=>{
      try{
        state.settings=state.settings||{};
        const prior=state.settings.personalAppearance;
        state.settings.personalAppearance={...draft,accent:safeHex(draft.accent)};
        try{save()}catch(error){state.settings.personalAppearance=prior;throw error}
        closeDrawer();renderPersonal();
      }catch(error){alert('Personal preferences were not saved: '+(error.message||error))}
    };
  }
  function openTask(id){
    if(window.LifeHubUnifiedDrawer?.open&&window.LifeHubUnifiedDrawer.open('task:'+id))return;
    openEditor('task',id);
  }
  function wire(root){
    root.querySelectorAll('[data-lhp-tab]').forEach(b=>b.onclick=()=>{personalTab=b.dataset.lhpTab;renderPersonal()});
    root.querySelectorAll('[data-lhp-new]').forEach(b=>b.onclick=()=>openEditor(b.dataset.lhpNew,null,b.dataset.lhpNew==='task'?{spaceId:'personal'}:{}));
    root.querySelectorAll('[data-lhp-edit]').forEach(b=>b.onclick=()=>openEditor(b.dataset.lhpEdit,b.dataset.lhpId));
    root.querySelectorAll('[data-lhp-complete]').forEach(b=>b.onclick=()=>completeRoutine(b.dataset.lhpComplete));
    root.querySelectorAll('[data-lhp-open]').forEach(b=>b.onclick=()=>b.dataset.lhpOpen==='admin'?adminDetails(b.dataset.lhpId):openTask(b.dataset.lhpId));
    root.querySelectorAll('[data-lhp-filter]').forEach(b=>b.onclick=()=>{localFilters[b.dataset.lhpFilter]=b.dataset.lhpFilterValue;applyFilter(root,b.dataset.lhpFilter)});
    root.querySelectorAll('[data-lhp-list]').forEach(b=>b.onchange=()=>{
      const list=rows(state,'personalLists').find(x=>String(x.id)===b.dataset.lhpList);
      if(!list)return;
      const items=parseListItems(list.items),item=items[Number(b.dataset.lhpListIndex)];
      if(!item)return;
      const before=list.items;item.done=b.checked;list.items=serializeListItems(items);
      try{save();renderPersonal()}catch(error){list.items=before;alert('List was not saved. '+(error.message||error));renderPersonal()}
    });
    root.querySelectorAll('[data-lhp-customize]').forEach(b=>b.onclick=customizer);

    root.querySelectorAll('[data-lhp-back]').forEach(b=>b.onclick=()=>document.getElementById('backSpaces')?.click());
    for(const key of ['admin','routines','goals','projects'])if(root.querySelectorAll('[data-lhp-filter="'+key+'"]').length)applyFilter(root,key);
  }
  const oldRender=typeof renderPersonal==='function'?renderPersonal:null;
  function renderV641(){
    const host=document.getElementById('spaceBody');
    if(!host){if(oldRender)return oldRender();return}
    try{
      const tab=typeof personalTab!=='undefined'?personalTab:'overview';
      const appearance=prefs();
      host.classList.add('lhp-v641');
      host.style.setProperty('--lhp-accent',safeHex(appearance.accent));
      host.innerHTML=markup(state,tab,appearance);
      wire(host);
    }catch(error){
      console.error('Personal redesign failed; falling back to original Personal view',error);
      host.classList.remove('lhp-v641');
      if(oldRender)return oldRender();
    }
  }
  renderPersonal=renderV641;
  window.LifeHubPersonalV641={renderMarkup:markup,totals,prefs,render:renderV641,closeDrawer};
  if(typeof selectedSpace!=='undefined'&&selectedSpace==='personal'&&typeof view!=='undefined'&&view==='spaces')
    renderV641();
})();