/* Career & Work v649 — unified Figma implementation.
   Existing career opportunities, professional tasks, FE links, attachments,
   and user-chosen space colors remain in their original records.
 */
(()=>{
'use strict';
if(window.__lhCareer649)return;window.__lhCareer649=true;
const TAB_NAMES={overview:'Overview',work:'My Work',guides:'Guides',growth:'Growth',opportunities:'Opportunities'};
const TABS=Object.keys(TAB_NAMES),DEFAULT={accent:'#8d72b2',surface:'#f7f4f0',density:'comfortable',radius:16,layout:'cards',taskGroup:'project',showMetrics:true,showQuickGuides:true,showProjects:true,showTasks:true,showGrowth:true,showOpportunities:true,showSubtitles:true,showSidebarStats:true,cardColor:'#ffffff',projectCardColor:'#ffffff',guideCardColor:'#ffffff',taskColor:'#f9f7fa',defaultProjectColor:'#deece1',visibleTabs:[...TABS],tabOrder:[...TABS],projectView:'cards',taskView:'list',opportunityView:'pipeline'};
let currentTab='overview',workTab='projects',currentProject='',openGuide='',filter='',workStatus='all',guideCategory='all',oppStatus='all',editorContext=null,returnFocus=null,unsaved=false;
const $id=id=>document.getElementById(id);
const records=()=>({projects:state.workProjects||[],guides:state.workGuides||[],milestones:state.workMilestones||[]});
const escH=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const safeHex=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
const openTask=t=>!['Done','Archived'].includes(t.status);
const workTasks=()=>state.tasks.filter(t=>t.spaceId==='professional'||t.spaceId==='career'||((t.spaceId==='professional'||t.spaceId==='career')&&t.projectId));
const existingTasks=()=>state.tasks.filter(t=>t.spaceId==='professional'||t.spaceId==='career');
const projectTasks=p=>existingTasks().filter(t=>String(t.projectId||'')===String(p));
const projectName=id=>records().projects.find(p=>String(p.id)===String(id))?.name||'No project';
const colors=()=>{const a=appearance();return {accent:a.accent,surface:a.surface}};
function appearance(){const raw=state.settings?.careerWork||{};let val={...DEFAULT,...raw};
 val.accent=safeHex(val.accent,DEFAULT.accent);val.surface=safeHex(val.surface,DEFAULT.surface);val.cardColor=safeHex(val.cardColor,DEFAULT.cardColor);val.projectCardColor=safeHex(val.projectCardColor,DEFAULT.projectCardColor);val.guideCardColor=safeHex(val.guideCardColor,DEFAULT.guideCardColor);val.taskColor=safeHex(val.taskColor,DEFAULT.taskColor);val.defaultProjectColor=safeHex(val.defaultProjectColor,DEFAULT.defaultProjectColor);
 val.visibleTabs=[...new Set((Array.isArray(val.visibleTabs)?val.visibleTabs:TABS).filter(k=>TABS.includes(k)))];if(!val.visibleTabs.length)val.visibleTabs=['overview'];
 val.tabOrder=[...new Set([...(Array.isArray(val.tabOrder)?val.tabOrder:TABS),...TABS].filter(k=>TABS.includes(k)))];
 return val;
}
function init(){
 state.settings=state.settings||{};
 state.workProjects=Array.isArray(state.workProjects)?state.workProjects:[];
 state.workGuides=Array.isArray(state.workGuides)?state.workGuides:[];
 state.workMilestones=Array.isArray(state.workMilestones)?state.workMilestones:[];
 const old=state.spaces?.find(x=>x.id==='professional'),career=state.spaces?.find(x=>x.id==='career');
 let changed=false;
 if(old){if(old.name!=='Career & Work'){old.name='Career & Work';changed=true}if(old.desc!=='Projects, assigned tasks, Guides, growth & opportunities'){old.desc='Projects, assigned tasks, Guides, growth & opportunities';changed=true}if(old.visible===false){old.visible=true;changed=true}}
 if(career&&career.visible!==false){career.visible=false;changed=true}
 if(selectedSpace==='career'){selectedSpace='professional';changed=true}
 if(Array.isArray(state.settings?.home?.favoriteSpaces)){
  const a=state.settings.home.favoriteSpaces,b=[...new Set(a.map(x=>x==='career'?'professional':x))];
  if(JSON.stringify(a)!==JSON.stringify(b)){state.settings.home.favoriteSpaces=b;changed=true}
 }
 if(changed)save();
}
function persist(){save();toast?.('Saved to Life Hub · cloud sync queued')}
function isActive(){return view==='spaces'&&(selectedSpace==='professional'||selectedSpace==='career')}
function setTab(tab){if(!TABS.includes(tab))return;currentTab=tab;if(!appearance().visibleTabs.includes(tab))currentTab='overview';filter='';currentProject='';openGuide='';renderProfessional()}
const url=u=>{const s=String(u||'').trim();return /^https:\/\//i.test(s)?s:''};
const safeHref=u=>url(u)||(/^\/api\/files\/download\?key=attachments%2F/i.test(String(u||''))?String(u):'');
const link=(u,label)=>safeHref(u)?'<a class="lhcw-link" href="'+escH(safeHref(u))+'" target="_blank" rel="noopener noreferrer">'+escH(label||'Open link')+' ↗</a>':'';
function pill(s,tone='purple'){return '<span class="lhcw-pill lhcw-'+tone+'">'+escH(s)+'</span>'}
function btn(s,attr='',cls=''){return '<button type="button" class="lhcw-button '+cls+'" '+attr+'>'+escH(s)+'</button>'}
function statusTone(s){return s==='In Progress'||s==='In progress'?'blue':s==='Waiting'?'peach':s==='Done'?'green':'purple'}
function niceDate(s){if(!s)return'No due date';try{return new Date(s+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}catch{return s}}
function header(title,subtitle,actions=''){
 return '<header class="lhcw-header"><div><div class="lhcw-eyebrow">YOUR PROFESSIONAL SPACE</div><h1>'+escH(title)+'</h1>'+
 (appearance().showSubtitles?'<p>'+escH(subtitle)+'</p>':'')+'</div><div class="lhcw-top-actions">'+actions+btn('⚙ Appearance','data-cw-appearance','lhcw-light')+'</div></header>';
}
function tabs(){const a=appearance();return '<nav class="lhcw-tabs" aria-label="Career and Work sections">'+a.tabOrder.filter(x=>a.visibleTabs.includes(x)).map(id=>'<button type="button" data-cw-tab="'+id+'" class="'+(id===currentTab?'active':'')+'">'+TAB_NAMES[id]+'</button>').join('')+'</nav>'}
function metrics(items){if(!appearance().showMetrics)return'';return '<div class="lhcw-metrics">'+items.map(x=>'<div class="lhcw-metric"><small>'+escH(x[0])+'</small><strong>'+escH(x[1])+'</strong><span>'+escH(x[2]||'')+'</span></div>').join('')+'</div>'}
function taskCard(t){const done=t.status==='Done';return '<article class="lhcw-task" data-cw-open-task="'+escH(t.id)+'" tabindex="0" role="button">'+
 '<button type="button" class="lhcw-circle '+(done?'done':'')+'" data-cw-toggle="'+escH(t.id)+'" aria-label="'+(done?'Mark incomplete':'Complete task')+'">'+(done?'✓':'')+'</button>'+
 '<div class="lhcw-task-details"><strong>'+escH(t.title||'Untitled task')+'</strong><small>'+escH(projectName(t.projectId))+' · '+escH(niceDate(t.date))+(t.guideIds?.length?' · '+t.guideIds.length+' linked Guides':'')+'</small></div>'+pill(t.status||'Not Started',statusTone(t.status))+'</article>'}
function projectCard(p){const tasks=projectTasks(p.id),total=tasks.length,done=tasks.filter(t=>t.status==='Done').length;
 return '<article class="lhcw-project" style="--lhcw-project-color:'+safeHex(p.color,appearance().defaultProjectColor)+'" tabindex="0" role="button" data-cw-project="'+escH(p.id)+'">'+
 '<div class="lhcw-project-banner"><span>'+escH(p.emoji||'▣')+'</span>'+pill(p.status||'Active','green')+'</div>'+
 '<div class="lhcw-project-body"><h3>'+escH(p.name||'Untitled project')+'</h3><p>'+escH(p.organization||'')+(p.discipline?' · '+escH(p.discipline):'')+'</p><small>'+total+' tasks · '+done+' completed</small><div class="lhcw-progress"><span style="width:'+(total?Math.round(done/total*100):0)+'%"></span></div><span class="lhcw-opening">Open project →</span></div></article>';
}
function guideCard(g){const uses=existingTasks().filter(t=>(t.guideIds||[]).includes(g.id)).length;
 return '<article tabindex="0" role="button" class="lhcw-guide" style="background:'+safeHex(g.color,appearance().guideCardColor)+'" data-cw-guide="'+escH(g.id)+'">'+pill(g.category||'General','green')+
 '<h3>'+escH(g.title||'Untitled Guide')+'</h3><p>'+escH(g.purpose||'Step-by-step process documentation')+'</p><div class="lhcw-guide-footer"><small>'+((g.steps||[]).length)+' steps · '+uses+' linked tasks</small><strong>Open Guide →</strong></div></article>'}
function overview(){
 const ts=existingTasks().filter(openTask),projects=records().projects.filter(p=>p.status!=='Archived'),guides=records().guides,opp=state.opportunities.filter(o=>!['Closed','Withdrawn','Rejected'].includes(o.status));
 const work=ts.slice().sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')).slice(0,5);
 return header('Career & Work','Your projects, assigned tasks, knowledge and professional growth.',btn('+ Quick capture','data-cw-new="task"','lhcw-primary'))+tabs()+
 metrics([['ACTIVE PROJECTS',projects.length,'Current project work'],['OPEN TASKS',ts.length,'Assigned to you'],['SAVED GUIDES',guides.length,'Reusable procedures'],['OPPORTUNITIES',opp.length,'Active applications']])+
 '<div class="lhcw-two"><section class="lhcw-panel"><div class="lhcw-section-head"><div><h2>Your work</h2><p>Tasks connected to projects and Guides</p></div>'+btn('View tasks →','data-cw-switch-work="tasks"','lhcw-light')+'</div>'+
 (work.length?work.map(taskCard).join(''):'<div class="lhcw-empty">No professional tasks yet. Capture your first assignment to get started.</div>')+
 (appearance().showTasks?btn('+ Add task','data-cw-new="task"','lhcw-secondary'):'')+'</section><div class="lhcw-stack">'+
 (appearance().showProjects?'<section class="lhcw-panel"><div class="lhcw-section-head"><h2>Active projects</h2>'+btn('View all →','data-cw-switch-work="projects"','lhcw-light')+'</div>'+ (projects.length?projects.slice(0,3).map(p=>'<button type="button" class="lhcw-quick-row" data-cw-project="'+escH(p.id)+'"><strong>'+escH(p.name)+'</strong><small>'+projectTasks(p.id).length+' tasks →</small></button>').join(''):'<p class="lhcw-hint">Create a project to organize your work.</p>')+'</section>':'')+
 (appearance().showQuickGuides?'<section class="lhcw-panel"><div class="lhcw-section-head"><h2>Quick access to Guides</h2>'+btn('All Guides →','data-cw-tab="guides"','lhcw-light')+'</div>'+(guides.length?guides.slice(0,4).map(g=>'<button type="button" class="lhcw-quick-row" data-cw-guide="'+escH(g.id)+'">▣ '+escH(g.title)+'</button>').join(''):'<p class="lhcw-hint">Build a Guide once, and link it to as many projects as you need.</p>')+'</section>':'')+'</div></div>';
}
function work(){
 const p=records().projects,ts=existingTasks(),projectsView=workTab==='projects'&&!currentProject;
 const bar='<div class="lhcw-toolbar"><div class="lhcw-search"><span>⌕</span><input type="search" data-cw-search placeholder="Search projects, tasks, and Guides…" value="'+escH(filter)+'"></div>'+
 btn('Projects','data-cw-workview="projects"',projectsView?'lhcw-selected':'lhcw-light')+btn('Assigned tasks','data-cw-workview="tasks"',workTab==='tasks'?'lhcw-selected':'lhcw-light')+'</div>';
 let content='';
 if(currentProject){const proj=p.find(x=>String(x.id)===String(currentProject));if(!proj){currentProject='';return work()}
 const rows=projectTasks(proj.id).filter(t=>(t.title||'').toLowerCase().includes(filter.toLowerCase()));
 const related=records().guides.filter(g=>(g.projectIds||[]).includes(proj.id)||rows.some(t=>(t.guideIds||[]).includes(g.id)));
 content='<div class="lhcw-project-title">'+btn('← Projects','data-cw-workview="projects"','lhcw-light')+'<div><h2>'+escH(proj.name)+'</h2><p>'+escH(proj.organization||'')+' · '+escH(proj.discipline||'Project')+'</p></div>'+btn('Edit project','data-cw-edit-project="'+escH(proj.id)+'"','lhcw-secondary')+'</div>'+
 '<div class="lhcw-two"><section class="lhcw-panel"><div class="lhcw-section-head"><h2>Assigned tasks</h2>'+btn('+ Add task','data-cw-new-task-project="'+escH(proj.id)+'"','lhcw-primary')+'</div>'+
 (rows.length?rows.map(taskCard).join(''):'<div class="lhcw-empty">No tasks linked to this project yet.</div>')+
 '<div class="lhcw-subpanel"><h3>Project notes and decisions</h3><p>'+escH(proj.notes||'Capture design decisions, blockers and lessons learned here.')+'</p></div></section>'+
 '<div class="lhcw-stack"><section class="lhcw-panel"><h2>Project details</h2>'+['Status','Discipline','Dates','Owner'].map((k,i)=>'<div class="lhcw-detail-line"><span>'+k+'</span><strong>'+escH([proj.status||'Active',proj.discipline||'—',proj.dates||'—',proj.owner||'—'][i])+'</strong></div>').join('')+link(proj.link,'Project resource')+'</section>'+
 '<section class="lhcw-panel"><h2>Linked Guides</h2>'+ (related.length?related.map(g=>'<button class="lhcw-quick-row" data-cw-guide="'+escH(g.id)+'">▣ '+escH(g.title)+'</button>').join(''):'<p class="lhcw-hint">Link relevant Guides to project tasks.</p>')+'</section>'+ (proj.attachments?.length?'<section class="lhcw-panel"><h2>Files & references</h2>'+proj.attachments.map(a=>'<div class="lhcw-quick-row"><strong>'+escH(a.name||'Attachment')+'</strong>'+link(a.url,'Open')+'</div>').join('')+'</section>':'')+'</div></div>';
 }else if(projectsView){const sorted=p.filter(x=>(x.name+' '+x.organization+' '+x.discipline).toLowerCase().includes(filter.toLowerCase()));
 content='<div class="lhcw-section-head"><h2>Your projects</h2>'+btn('+ New project','data-cw-new="project"','lhcw-primary')+'</div>'+
 (sorted.length?'<div class="lhcw-project-grid '+(appearance().projectView==='list'?'list':'')+'">'+sorted.map(projectCard).join('')+'</div>':'<div class="lhcw-empty">No projects yet. Start one for any employer or personal professional project.</div>');
 }else{
 const rows=ts.filter(t=>(t.title+' '+projectName(t.projectId)+' '+(t.notes||'')).toLowerCase().includes(filter.toLowerCase())&&(workStatus==='all'||(workStatus==='open'?openTask(t):t.status==='Done')));
 const grouped=appearance().taskGroup==='project'?[...new Set(rows.map(x=>x.projectId||''))].map(id=>({name:projectName(id),items:rows.filter(x=>(x.projectId||'')===id)})):
 [...new Set(rows.map(x=>!x.date?'No due date':x.date))].sort((a,b)=>(a==='No due date'?'9999':a).localeCompare(b==='No due date'?'9999':b)).map(date=>({name:date==='No due date'?date:niceDate(date),items:rows.filter(x=>(x.date||'No due date')===date)}));
 content='<div class="lhcw-section-head"><h2>Your assigned tasks</h2><div>'+btn('Open','data-cw-status="open"',workStatus==='open'?'lhcw-selected':'lhcw-light')+btn('Completed','data-cw-status="done"',workStatus==='done'?'lhcw-selected':'lhcw-light')+btn('All','data-cw-status="all"',workStatus==='all'?'lhcw-selected':'lhcw-light')+btn('+ Task','data-cw-new="task"','lhcw-primary')+'</div></div>'+
 (rows.length?grouped.map(g=>'<section class="lhcw-panel lhcw-group"><h3>'+escH(g.name)+'</h3>'+g.items.map(taskCard).join('')+'</section>').join(''):'<div class="lhcw-empty">No matching assigned tasks.</div>');
 }
 return header('Career & Work','Projects and assigned work in one connected place.',btn(projectsView?'+ New project':'+ Add task','data-cw-new="'+(projectsView?'project':'task')+'"','lhcw-primary'))+tabs()+bar+content;
}
function guides(){
 const gs=records().guides,opts=[...new Set(gs.map(g=>g.category).filter(Boolean))],term=filter.toLowerCase();
 const rows=gs.filter(g=>(g.title+' '+g.category+' '+g.purpose+' '+g.software).toLowerCase().includes(term)&&(guideCategory==='all'||g.category===guideCategory));
 const toolbar='<div class="lhcw-toolbar"><div class="lhcw-search"><span>⌕</span><input data-cw-search type="search" placeholder="Search Guides, tools and processes…" value="'+escH(filter)+'"></div>'+
 '<select data-cw-guide-category aria-label="Guide category"><option value="all">All categories</option>'+opts.map(o=>'<option '+(guideCategory===o?'selected':'')+'>'+escH(o)+'</option>').join('')+'</select></div>';
 if(openGuide){const g=gs.find(x=>x.id===openGuide);if(!g){openGuide='';return guides()}
 const related=records().projects.filter(p=>(g.projectIds||[]).includes(p.id)||projectTasks(p.id).some(t=>(t.guideIds||[]).includes(g.id)));
 return header('Career & Work','Reusable instructions and technical knowledge.',btn('+ New Guide','data-cw-new="guide"','lhcw-primary'))+tabs()+
 '<div class="lhcw-project-title">'+btn('← All Guides','data-cw-close-guide','lhcw-light')+'<div><h2>'+escH(g.title)+'</h2><p>'+escH(g.category||'General')+' · '+escH(g.software||'')+'</p></div>'+btn('Edit Guide','data-cw-edit-guide="'+escH(g.id)+'"','lhcw-secondary')+'</div>'+
 '<div class="lhcw-two"><section class="lhcw-panel"><h2>Step-by-step instructions</h2><p>'+escH(g.purpose||'')+'</p>'+
 ((g.steps||[]).length?g.steps.map((s,i)=>'<div class="lhcw-step"><span>'+(i+1)+'</span><div><strong>'+escH(s.title||('Step '+(i+1)))+'</strong><p>'+escH(s.description||'')+'</p>'+link(s.url,'Reference')+'</div></div>').join(''):'<p class="lhcw-hint">Add your process steps in Edit Guide.</p>')+'</section>'+
 '<div class="lhcw-stack"><section class="lhcw-panel"><h2>Checks & common mistakes</h2><p class="lhcw-prewrap">'+escH(g.checks||'Add a verification checklist.')+'</p></section>'+
 '<section class="lhcw-panel"><h2>Used in these projects</h2>'+(related.length?related.map(p=>'<button class="lhcw-quick-row" data-cw-project="'+escH(p.id)+'">'+escH(p.name)+'</button>').join(''):'<p class="lhcw-hint">Link this Guide to any project or task.</p>')+'</section>'+
 '<section class="lhcw-panel"><h2>References</h2>'+link(g.link,'Source or image reference')+'<p class="lhcw-hint">'+escH(g.notes||'')+'</p>'+(g.attachments?.length?g.attachments.map(a=>'<div class="lhcw-quick-row"><strong>'+escH(a.name||'Attachment')+'</strong>'+link(a.url,'Open')+'</div>').join(''):'')+'</section></div></div>';
 }
 return header('Career & Work','Document once. Reuse your processes across projects.',btn('+ New Guide','data-cw-new="guide"','lhcw-primary'))+tabs()+toolbar+
 '<div class="lhcw-section-head"><h2>Guides library</h2><span>'+rows.length+' Guides</span></div>'+
 (rows.length?'<div class="lhcw-guide-grid">'+rows.map(guideCard).join('')+'</div>':'<div class="lhcw-empty">No Guides match this view. Create your first reusable how-to Guide.</div>');
}
function growth(){
 const ts=existingTasks().filter(t=>!t.projectId),ms=records().milestones;
 return header('Career & Work','Build skills, keep learning, and track professional milestones.',btn('+ Milestone','data-cw-new="milestone"','lhcw-primary'))+tabs()+
 (appearance().showGrowth?'<div class="lhcw-two"><section class="lhcw-panel"><div class="lhcw-section-head"><h2>Professional growth</h2>'+btn('+ New milestone','data-cw-new="milestone"','lhcw-secondary')+'</div>'+
 (ms.length?ms.map(m=>'<article class="lhcw-task" data-cw-edit-milestone="'+escH(m.id)+'" tabindex="0" role="button"><div class="lhcw-task-details"><strong>'+escH(m.title)+'</strong><small>'+escH(m.area||'Professional')+' · '+escH(niceDate(m.targetDate))+'</small></div>'+pill(m.status||'Active','green')+'</article>').join(''):'<p class="lhcw-hint">Track certifications, skills, accomplishments and goals here.</p>')+
 '<div class="lhcw-section-head"><h2>Learning tasks</h2>'+btn('+ Learning task','data-cw-new-learning','lhcw-light')+'</div>'+
 (ts.length?ts.map(taskCard).join(''):'<p class="lhcw-hint">No general professional learning tasks yet.</p>')+'</section>'+
 '<div class="lhcw-stack">'+
 '<section class="lhcw-panel"><h2>Skills & accomplishments</h2><p>Record the engineering skills you develop through project work, then use those outcomes in applications and interviews.</p>'+
 btn('+ Record accomplishment','data-cw-new="milestone"','lhcw-primary')+'</section></div></div>':'<div class="lhcw-empty">Growth is hidden in Appearance. You can show it again anytime.</div>');
}
function opportunities(){
 const raw=state.opportunities,term=filter.toLowerCase(),rows=raw.filter(o=>(o.name+' '+o.organization+' '+o.contact+' '+o.notes).toLowerCase().includes(term)&&(oppStatus==='all'||o.status===oppStatus));
 const stages=['Saved','Preparing','Applied','Interview','Offer','Closed'];return header('Career & Work','Applications, interviews, networking and follow-ups in one place.',btn('+ Opportunity','data-cw-new="opportunity"','lhcw-primary'))+tabs()+
 metrics([['APPLICATIONS',raw.length,'Saved opportunities'],['INTERVIEWS',raw.filter(o=>o.status==='Interview').length,'Interview stage'],['OFFERS',raw.filter(o=>o.status==='Offer').length,'Active offers'],['FOLLOW-UPS',raw.filter(o=>o.contact).length,'Contacts tracked']])+
 '<div class="lhcw-toolbar"><div class="lhcw-search"><span>⌕</span><input data-cw-search type="search" value="'+escH(filter)+'" placeholder="Search positions, organizations or contacts…"></div>'+
 '<select data-cw-opp-status aria-label="Application stage"><option value="all">All stages</option>'+stages.map(s=>'<option '+(s===oppStatus?'selected':'')+'>'+s+'</option>').join('')+'</select>'+
 btn('Pipeline','data-cw-opp-view="pipeline"',appearance().opportunityView==='pipeline'?'lhcw-selected':'lhcw-light')+
 btn('List','data-cw-opp-view="list"',appearance().opportunityView==='list'?'lhcw-selected':'lhcw-light')+'</div>'+
 (appearance().opportunityView==='list'?'<section class="lhcw-panel">'+(rows.length?rows.map(o=>'<button class="lhcw-quick-row lhcw-opp-list" data-cw-edit-opportunity="'+escH(o.id)+'"><strong>'+escH(o.name)+'</strong><span>'+escH(o.organization||'')+' · '+escH(o.status||'Saved')+'</span></button>').join(''):'<p class="lhcw-hint">No applications yet.</p>')+'</section>':
 '<div class="lhcw-pipeline">'+stages.slice(0,5).map(stage=>'<section class="lhcw-stage"><h3>'+stage+'</h3>'+rows.filter(x=>x.status===stage).map(o=>'<button class="lhcw-opportunity-card" data-cw-edit-opportunity="'+escH(o.id)+'"><strong>'+escH(o.name)+'</strong><small>'+escH(o.organization||'')+'</small><span>'+niceDate(o.deadline)+'</span></button>').join('')+'</section>').join('')+'</div>');
}
function cssProps(){const a=appearance();const obj={accent:a.accent,surface:a.surface,card:a.cardColor,project:a.projectCardColor,guide:a.guideCardColor,task:a.taskColor,radius:a.radius,density:a.density};return '--lhcw-accent:'+obj.accent+';--lhcw-surface:'+obj.surface+';--lhcw-card:'+obj.card+';--lhcw-project-card:'+obj.project+';--lhcw-guide-card:'+obj.guide+';--lhcw-task:'+obj.task+';--lhcw-radius:'+Number(obj.radius||16)+'px;'}
function renderProfessional(){
 init();
 if(!isActive())return;
 if(!appearance().visibleTabs.includes(currentTab))currentTab=appearance().visibleTabs[0];
 const body=$id('spaceBody');if(!body)return;body.classList.add('lhcw-root');body.style.cssText=cssProps();body.dataset.density=appearance().density;body.dataset.taskView=appearance().taskView;
 body.innerHTML='<div class="lhcw-shell">'+({overview,work,guides,growth,opportunities}[currentTab]||overview)()+'</div>';
 bind(body);
}
function refresh(){if(!isActive())return;renderProfessional()}
function choose(kind,id){
 const collection=kind==='project'?records().projects:kind==='guide'?records().guides:kind==='milestone'?records().milestones:kind==='task'?state.tasks:state.opportunities;
 return collection.find(x=>String(x.id)===String(id));
}
function create(kind,defaults={}){
 const basics={project:{id:uid(),name:'',organization:'',discipline:'',status:'Active',emoji:'▣',color:appearance().defaultProjectColor,owner:'',dates:'',link:'',notes:''},
 guide:{id:uid(),title:'',category:'General',software:'',color:appearance().guideCardColor,purpose:'',steps:[],checks:'',projectIds:[],link:'',notes:'',attachments:[]},
 milestone:{id:uid(),title:'',area:'Technical Skills',status:'Active',targetDate:'',progress:0,notes:''}};
 if(basics[kind])return{...basics[kind],...defaults};
 if(kind==='task')return defaultEntity('task',{spaceId:'professional',status:'Not Started',projectId:'',assignedTo:'Me',guideIds:[],checklist:[],workLog:'',...defaults});
 if(kind==='opportunity')return defaultEntity('opportunity',defaults);
}
const fields={
 project:[['name','Project name','text',true],['organization','Company / organization'],['discipline','Discipline'],['status','Status','select:Active|On Hold|Completed|Archived'],['owner','Project contact / owner'],['dates','Timeline / dates'],['emoji','Project icon'],['color','Project card color','color'],['link','Project resource link','url'],['notes','Notes / decisions','textarea',true]],
 guide:[['title','Guide title','text',true],['category','Category'],['software','Software / tools'],['color','Guide card color','color'],['purpose','Goal / desired outcome','textarea',true],['link','Reference URL','url'],['checks','Quality checks / common mistakes','textarea',true],['notes','Additional notes','textarea',true]],
 task:[['title','Task title','text',true],['projectId','Project','project'],['assignedTo','Assigned to'],['date','Due date','date'],['workDate','Work date','date'],['status','Status','select:Not Started|In Progress|Waiting|Done'],['priority','Priority','select:Must|Should|Could'],['time','Time','time'],['minutes','Estimated minutes','number'],['notes','Task details','textarea',true],['link','Deliverable or reference link','url'],['workLog','Work updates / blockers','textarea',true]],
 opportunity:[['name','Opportunity / role','text',true],['type','Type','select:Job|Internship|Scholarship|Networking|Fellowship|Other'],['organization','Organization / company'],['status','Stage','select:Saved|Preparing|Applied|Interview|Offer|Closed'],['deadline','Deadline','date'],['contact','Recruiter / contact'],['location','Location'],['salary','Compensation'],['link','Posting URL','url'],['notes','Notes / follow-ups','textarea',true]],
 milestone:[['title','Milestone','text',true],['area','Focus area'],['status','Status','select:Active|In Progress|Completed|Paused'],['targetDate','Target date','date'],['progress','Progress %','number'],['notes','Notes / achievements','textarea',true]]
};
function fieldMarkup(f,obj){const [key,label,type='text',full]=f,value=obj[key]??'',v=escH(value);
 let input='';
 if(type.startsWith('select:'))input='<select data-cw-field="'+key+'">'+type.slice(7).split('|').map(x=>'<option '+(x===value?'selected':'')+'>'+escH(x)+'</option>').join('')+'</select>';
 else if(type==='project')input='<select data-cw-field="'+key+'"><option value="">No project (general learning)</option>'+records().projects.map(x=>'<option value="'+escH(x.id)+'" '+(String(value)===String(x.id)?'selected':'')+'>'+escH(x.name)+'</option>').join('')+'</select>';
 else if(type==='textarea')input='<textarea data-cw-field="'+key+'" rows="3">'+v+'</textarea>';
 else input='<input data-cw-field="'+key+'" type="'+type+'" value="'+v+'" '+((key==='title'||key==='name')?'required':'')+'>';
 return '<label class="lhcw-field '+(full?'full':'')+'"><span>'+escH(label)+'</span>'+input+'</label>';
}
function attachmentSection(kind,obj){
 const list=Array.isArray(obj.attachments)?obj.attachments:[];
 return '<section class="lhcw-form-section"><h3>Files & reference images</h3><p>Optional. Existing uploads stay attached unless you explicitly remove them through the original file manager. Keep employer-confidential material out unless permitted.</p>'+
 (list.length?list.map(a=>'<div class="lhcw-attachment"><strong>'+escH(a.name||'Attachment')+'</strong> '+(a.url?link(a.url,'Open file'):'')+'</div>').join(''):'<p class="lhcw-hint">No files attached to this record.</p>')+
 '<label class="lhcw-field full"><span>Add an optional file, drawing, screenshot or document (25 MB max)</span><input type="file" data-cw-upload></label></section>';
}
function formExtra(kind,obj){
 if(kind==='task'){const gids=Array.isArray(obj.guideIds)?obj.guideIds:[],check=Array.isArray(obj.checklist)?obj.checklist:[];
 return '<div class="lhcw-form-section"><h3>Checklist & progress</h3><p>One step per line. Prefix a completed step with [x].</p>'+
 '<textarea data-cw-list="checklist" rows="5">'+escH(check.map(x=>(x.done?'[x] ':'[ ] ')+(x.title||'')).join('\n'))+'</textarea></div>'+
 '<div class="lhcw-form-section"><h3>Linked Guides</h3><p>One Guide can support many projects and tasks.</p>'+
 (records().guides.length?records().guides.map(g=>'<label class="lhcw-option"><input type="checkbox" data-cw-guide-link="'+escH(g.id)+'" '+(gids.includes(g.id)?'checked':'')+'> '+escH(g.title)+'</label>').join(''):'<p class="lhcw-hint">Create a Guide to link it here.</p>')+'</div>';
 }
 if(kind==='guide'){return '<div class="lhcw-form-section"><h3>Steps</h3><p>One step per line: Step title | Step details | optional HTTPS reference URL. Edit the text to reorder.</p>'+
 '<textarea data-cw-list="steps" rows="7">'+escH((obj.steps||[]).map(x=>[x.title||'',x.description||'',x.url||''].join(' | ')).join('\n'))+'</textarea></div>'+
 '<div class="lhcw-form-section"><h3>Linked projects</h3>'+
 (records().projects.length?records().projects.map(p=>'<label class="lhcw-option"><input type="checkbox" data-cw-project-link="'+escH(p.id)+'" '+((obj.projectIds||[]).includes(p.id)?'checked':'')+'> '+escH(p.name)+'</label>').join(''):'<p class="lhcw-hint">Add a project to link this Guide.</p>')+'</div>'}
 if(kind==='opportunity'){return '<div class="lhcw-form-section"><h3>Existing attachments</h3><p>Documents already connected to this opportunity are preserved.</p>'+
 ((obj.attachments||[]).length?'<small>'+obj.attachments.length+' saved attachments</small>':'<p class="lhcw-hint">No attachments yet. Add new files through the existing attachment editor.</p>')+'</div>'}
 return'';
}
function openPanel(kind,id=null,defaults={}){
 if(!fields[kind])return;
 const existing=id?choose(kind,id):null;if(id&&!existing)return;
 editorContext={kind,id,obj:existing?JSON.parse(JSON.stringify(existing)):create(kind,defaults),isNew:!id};
 const obj=editorContext.obj;unsaved=false;returnFocus=document.activeElement;
 const root=document.createElement('div');root.id='lhcw-drawer';root.className='lhcw-drawer';root.innerHTML=
 '<div class="lhcw-backdrop" data-cw-panel-close></div><aside class="lhcw-editor" role="dialog" aria-modal="true" aria-label="'+(id?'Edit ':'New ')+kind+'" tabindex="-1">'+
 '<div class="lhcw-editor-head"><div><small>CAREER & WORK / '+kind.toUpperCase()+'</small><h2>'+(id?'Edit ':'New ')+({task:'assigned task',project:'project',guide:'Guide',milestone:'milestone',opportunity:'opportunity'}[kind])+'</h2></div>'+btn('×','data-cw-panel-close','lhcw-light')+'</div>'+
 '<form id="lhcw-form" class="lhcw-editor-form"><div class="lhcw-editor-body"><div class="lhcw-form-grid">'+fields[kind].map(f=>fieldMarkup(f,obj)).join('')+'</div>'+
 formExtra(kind,obj)+attachmentSection(kind,obj)+'</div><footer class="lhcw-editor-foot">'+(id?btn('Delete','data-cw-delete','lhcw-danger'):'')+
 btn('Cancel','data-cw-panel-close','lhcw-light')+'<button class="lhcw-button lhcw-primary" type="submit">Save '+kind+'</button></footer></form></aside>';
 document.body.appendChild(root);
 root.querySelector('.lhcw-editor').focus();root.querySelector('#lhcw-form').onsubmit=savePanel;
 root.querySelectorAll('[data-cw-panel-close]').forEach(x=>x.onclick=closePanel);
 root.querySelectorAll('input,textarea,select').forEach(x=>x.addEventListener('input',()=>{unsaved=true}));
 root.querySelector('[data-cw-delete]')?.addEventListener('click',deletePanel);
}
function closePanel(){
 if(unsaved&&!confirm('Discard unsaved changes?'))return;
 $id('lhcw-drawer')?.remove();editorContext=null;unsaved=false;returnFocus?.focus?.();
}
async function savePanel(e){
 e.preventDefault();if(!editorContext)return;
 const {kind,id,isNew}=editorContext,root=$id('lhcw-drawer'),obj={...editorContext.obj};
 root.querySelectorAll('[data-cw-field]').forEach(x=>{obj[x.dataset.cwField]=x.type==='number'?(x.value===''?'':Number(x.value)):x.value});
 if(!(obj.title||obj.name))return alert('Please add a name or title.');
 if(kind==='task'){
  obj.spaceId='professional';obj.courseId='';obj.guideIds=[...root.querySelectorAll('[data-cw-guide-link]:checked')].map(x=>x.dataset.cwGuideLink);
  obj.checklist=(root.querySelector('[data-cw-list="checklist"]')?.value||'').split('\n').filter(x=>x.trim()).map((x,i)=>({id:obj.checklist?.[i]?.id||uid(),title:x.replace(/^\s*\[(?:x| )\]\s*/i,'').trim(),done:/^\s*\[x\]/i.test(x)}));
  if(obj.status==='Done'&&!obj.completedAt)obj.completedAt=new Date().toISOString();if(obj.status!=='Done')obj.completedAt='';
 }
 if(kind==='guide'){
  obj.projectIds=[...root.querySelectorAll('[data-cw-project-link]:checked')].map(x=>x.dataset.cwProjectLink);
  obj.steps=(root.querySelector('[data-cw-list="steps"]')?.value||'').split('\n').filter(x=>x.trim()).map((x,i)=>{
   const parts=x.split(/\s+\|\s+/);const old=obj.steps?.[i]||{};return {...old,id:old.id||uid(),title:parts[0]||'',description:parts[1]||'',url:url(parts[2]||'')}
  });
 }
 if(kind==='project')obj.color=safeHex(obj.color,appearance().defaultProjectColor);
 if(kind==='guide')obj.color=safeHex(obj.color,appearance().guideCardColor);
 if(!isNew&&kind==='task'&&editorContext.obj.source==='Canvas'){alert('Canvas-managed tasks must be edited in their connected course.');return}
 const uploadFile=root.querySelector('[data-cw-upload]')?.files?.[0];
 const button=root.querySelector('[type="submit"]');
 if(uploadFile){
  if(uploadFile.size>25*1024*1024){alert('Files must be 25 MB or smaller.');return}
  button.disabled=true;button.textContent='Uploading file…';
  try{
   const fd=new FormData();fd.append('file',uploadFile,uploadFile.name);fd.append('ownerKind','career-'+kind);fd.append('ownerId',obj.id);
   const res=await fetch('/api/files/upload',{method:'POST',body:fd,cache:'no-store'});
   const payload=await res.json().catch(()=>({}));
   if(!res.ok||!payload.attachment?.key)throw Error(payload.error||'The file could not be uploaded');
   obj.attachments=Array.isArray(obj.attachments)?obj.attachments:[];
   obj.attachments.push(payload.attachment);
  }catch(e){alert('Your changes have not been saved. '+e.message);button.disabled=false;button.textContent='Save '+kind;return}
 }
 const arr=kind==='project'?state.workProjects:kind==='guide'?state.workGuides:kind==='milestone'?state.workMilestones:kind==='task'?state.tasks:state.opportunities;
 if(isNew)arr.push(obj);else{const i=arr.findIndex(x=>String(x.id)===String(id));if(i<0)return alert('This record no longer exists.');arr[i]={...arr[i],...obj}}
 unsaved=false;root.remove();editorContext=null;persist();refresh();
}
function deletePanel(){
 if(!editorContext||editorContext.isNew)return;
 const {kind,id}=editorContext;
 const message=kind==='project'?'Delete this project? Linked tasks will remain and become unassigned.':kind==='guide'?'Delete this Guide? Linked tasks will remain.':'Delete this item permanently?';
 if(!confirm(message))return;
 const arr=kind==='project'?state.workProjects:kind==='guide'?state.workGuides:kind==='milestone'?state.workMilestones:kind==='task'?state.tasks:state.opportunities;
 const idx=arr.findIndex(x=>String(x.id)===String(id));if(idx<0)return;
 arr.splice(idx,1);
 if(kind==='project'){state.tasks.forEach(x=>{if(x.projectId===id)x.projectId=''});state.workGuides.forEach(x=>{x.projectIds=(x.projectIds||[]).filter(y=>y!==id)});if(currentProject===id)currentProject=''}
 if(kind==='guide')state.tasks.forEach(x=>{x.guideIds=(x.guideIds||[]).filter(y=>y!==id)});
 unsaved=false;$id('lhcw-drawer')?.remove();editorContext=null;persist();refresh();
}
function appearancePanel(){
 const prev=$id('lhcw-appearance');if(prev)prev.remove();
 const a=appearance(),node=document.createElement('div');node.id='lhcw-appearance';node.className='lhcw-drawer';
 node.innerHTML='<div class="lhcw-backdrop" data-cw-settings-close></div><aside class="lhcw-editor" role="dialog" aria-modal="true" aria-label="Career and Work appearance" tabindex="-1">'+
 '<div class="lhcw-editor-head"><div><small>CAREER & WORK / CUSTOMIZATION</small><h2>Make this space yours</h2></div>'+btn('×','data-cw-settings-close','lhcw-light')+'</div>'+
 '<form id="lhcw-appearance-form" class="lhcw-editor-form"><div class="lhcw-editor-body">'+
 '<section class="lhcw-form-section"><h3>Colors</h3><p>Every card type and the selected accent can be changed independently.</p><div class="lhcw-form-grid">'+
 [['accent','Selected / accent color'],['surface','Page background'],['cardColor','Main card color'],['projectCardColor','Project card background'],['guideCardColor','Guide card background'],['taskColor','Task card background'],['defaultProjectColor','New project cover']].map(([key,label])=>fieldMarkup([key,label,'color'],a)).join('')+'</div></section>'+
 '<section class="lhcw-form-section"><h3>Layout & density</h3><div class="lhcw-form-grid">'+
 [['density','Information density','select:compact|comfortable'],['projectView','Projects view','select:cards|list'],['taskView','Tasks view','select:list|compact'],['taskGroup','Task grouping','select:project|due date'],['opportunityView','Applications view','select:pipeline|list'],['radius','Corner rounding','select:8|12|16|20|24']].map(x=>fieldMarkup(x,a)).join('')+'</div></section>'+
 '<section class="lhcw-form-section"><h3>Visible sections</h3><p>Switch off metrics, previews, and cards you do not need.</p>'+
 [['showMetrics','Dashboard metrics'],['showTasks','Quick tasks'],['showProjects','Project previews'],['showQuickGuides','Guide shortcuts'],['showGrowth','Growth overview'],['showSubtitles','Page subtitles']].map(([key,label])=>'<label class="lhcw-option"><input type="checkbox" data-cw-setting-flag="'+key+'" '+(a[key]?'checked':'')+'> '+label+'</label>').join('')+'</section>'+
 '<section class="lhcw-form-section"><h3>Navigation tabs</h3><p>Hide tabs you do not use. Overview cannot be hidden, and you can restore any tab here.</p>'+
 TABS.map(key=>'<label class="lhcw-option"><input type="checkbox" data-cw-setting-tab="'+key+'" '+(a.visibleTabs.includes(key)?'checked':'')+' '+(key==='overview'?'disabled':'')+'> '+TAB_NAMES[key]+'</label>').join('')+
 '<p class="lhcw-hint">Tab order (comma-separated): Overview, My Work, Guides, Growth, Opportunities</p><input id="lhcw-tab-order" value="'+escH(a.tabOrder.map(k=>TAB_NAMES[k]).join(', '))+'"></section>'+
 '</div><footer class="lhcw-editor-foot">'+btn('Restore defaults','data-cw-reset','lhcw-light')+btn('Cancel','data-cw-settings-close','lhcw-light')+'<button class="lhcw-button lhcw-primary" type="submit">Save appearance</button></footer></form></aside>';
 document.body.appendChild(node);node.querySelector('.lhcw-editor').focus();
 node.querySelectorAll('[data-cw-settings-close]').forEach(x=>x.onclick=()=>node.remove());
 node.querySelector('[data-cw-reset]').onclick=()=>{if(!confirm('Reset Career & Work appearance to the original design? This does not delete any projects, tasks or Guides.'))return;state.settings.careerWork={...DEFAULT,visibleTabs:[...TABS],tabOrder:[...TABS]};persist();node.remove();refresh()};
 node.querySelector('#lhcw-appearance-form').onsubmit=e=>{
  e.preventDefault();const next={...appearance()};
  node.querySelectorAll('[data-cw-field]').forEach(x=>next[x.dataset.cwField]=x.value);
  next.radius=Math.min(24,Math.max(8,Number(next.radius)||16));
  node.querySelectorAll('[data-cw-setting-flag]').forEach(x=>next[x.dataset.cwSettingFlag]=x.checked);
  next.visibleTabs=['overview',...Array.from(node.querySelectorAll('[data-cw-setting-tab]:checked')).map(x=>x.dataset.cwSettingTab).filter(x=>x!=='overview')];
  const names=Object.fromEntries(Object.entries(TAB_NAMES).map(([k,v])=>[v.toLowerCase(),k]));
  next.tabOrder=[...new Set(node.querySelector('#lhcw-tab-order').value.split(',').map(s=>names[s.trim().toLowerCase()]).filter(Boolean).concat(TABS))];
  state.settings.careerWork=next;persist();node.remove();refresh();
 };
}
function bind(root){
 root.querySelectorAll('[data-cw-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.cwTab));
 root.querySelector('[data-cw-appearance]')?.addEventListener('click',appearancePanel);
 root.querySelectorAll('[data-cw-search]').forEach(x=>x.addEventListener('input',()=>{const i=x.selectionStart;filter=x.value;refresh();const target=$id('spaceBody')?.querySelector('[data-cw-search]');target?.focus();target?.setSelectionRange?.(i,i)}));
 root.querySelectorAll('[data-cw-new]').forEach(b=>b.onclick=()=>openPanel(b.dataset.cwNew));
 root.querySelectorAll('[data-cw-new-learning]').forEach(b=>b.onclick=()=>openPanel('task',null,{projectId:''}));
 root.querySelectorAll('[data-cw-new-task-project]').forEach(b=>b.onclick=()=>openPanel('task',null,{projectId:b.dataset.cwNewTaskProject}));
 root.querySelectorAll('[data-cw-switch-work]').forEach(b=>b.onclick=()=>{currentTab='work';currentProject='';workTab=b.dataset.cwSwitchWork;refresh()});
 root.querySelectorAll('[data-cw-workview]').forEach(b=>b.onclick=()=>{currentProject='';workTab=b.dataset.cwWorkview;refresh()});
 root.querySelectorAll('[data-cw-project]').forEach(b=>{const open=()=>{currentTab='work';workTab='projects';currentProject=b.dataset.cwProject;filter='';refresh()};b.onclick=open;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}});
 root.querySelectorAll('[data-cw-guide]').forEach(b=>{const open=()=>{currentTab='guides';openGuide=b.dataset.cwGuide;filter='';refresh()};b.onclick=open;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}});
 root.querySelector('[data-cw-close-guide]')?.addEventListener('click',()=>{openGuide='';refresh()});
 root.querySelectorAll('[data-cw-open-task]').forEach(b=>{const open=e=>{if(e.target.closest?.('[data-cw-toggle]'))return;openPanel('task',b.dataset.cwOpenTask)};b.onclick=open;b.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();openPanel('task',b.dataset.cwOpenTask)}}});
 root.querySelectorAll('[data-cw-toggle]').forEach(b=>b.onclick=e=>{e.stopPropagation();const t=state.tasks.find(x=>String(x.id)===String(b.dataset.cwToggle));if(!t||t.source==='Canvas')return;if(t.status==='Done'){t.status='Not Started';t.completedAt=''}else{t.status='Done';t.completedAt=new Date().toISOString()}persist();refresh()});
 root.querySelectorAll('[data-cw-edit-project]').forEach(b=>b.onclick=()=>openPanel('project',b.dataset.cwEditProject));
 root.querySelectorAll('[data-cw-edit-guide]').forEach(b=>b.onclick=()=>openPanel('guide',b.dataset.cwEditGuide));
 root.querySelectorAll('[data-cw-edit-milestone]').forEach(b=>b.onclick=()=>openPanel('milestone',b.dataset.cwEditMilestone));
 root.querySelectorAll('[data-cw-edit-opportunity]').forEach(b=>b.onclick=()=>openPanel('opportunity',b.dataset.cwEditOpportunity));
 root.querySelectorAll('[data-cw-status]').forEach(b=>b.onclick=()=>{workStatus=b.dataset.cwStatus;refresh()});
 root.querySelector('[data-cw-guide-category]')?.addEventListener('change',e=>{guideCategory=e.target.value;refresh()});
 root.querySelector('[data-cw-opp-status]')?.addEventListener('change',e=>{oppStatus=e.target.value;refresh()});
 root.querySelectorAll('[data-cw-opp-view]').forEach(b=>b.onclick=()=>{state.settings.careerWork={...appearance(),opportunityView:b.dataset.cwOppView};persist();refresh()});
}
const publicRender=renderProfessional;
// The legacy app declared renderProfessional in a classic global script.
// Rebind the same global function so renderSpaceBody('professional') uses this UI.
window.renderProfessional=publicRender;
window.LifeHubCareerWorkV649={render:publicRender,appearance,openPanel,appearancePanel,init,workTasks,projectTasks,defaultSettings:DEFAULT};
init();
if(isActive())renderProfessional();
})();
