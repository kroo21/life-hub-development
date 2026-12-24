/* Career & Work v649 — unified Figma implementation.
   Existing career opportunities, professional tasks, FE links, attachments,
   and user-chosen space colors remain in their original records.
 */
(()=>{
'use strict';
if(window.__lhCareer650)return;window.__lhCareer650=true;
const TAB_NAMES={overview:'Overview',work:'My Work',guides:'Guides',growth:'Growth',opportunities:'Opportunities'};
const TABS=Object.keys(TAB_NAMES),DEFAULT={accent:'#505D68',surface:'#f7f4f0',density:'comfortable',radius:16,layout:'cards',taskGroup:'project',showMetrics:true,showQuickGuides:true,showProjects:true,showTasks:true,showGrowth:true,showOpportunities:true,showSubtitles:true,showSidebarStats:true,cardColor:'#ffffff',projectCardColor:'#ffffff',guideCardColor:'#ffffff',taskColor:'#f9f7fa',defaultProjectColor:'#deece1',visibleTabs:[...TABS],tabOrder:[...TABS],projectView:'cards',taskView:'list',opportunityView:'pipeline'};
let currentTab='overview',workTab='projects',currentProject='',openGuide='',filter='',workStatus='all',guideCategory='all',oppStatus='all',editorContext=null,returnFocus=null,unsaved=false;
const $id=id=>document.getElementById(id);
const careerOpportunity=o=>{const type=String(o?.type||'').trim().toLowerCase();return !o.scholarshipArchived&&!o.scholarshipEligibility&&!/scholarship|fellowship|conference|academic program|student program/i.test(type)&&!(/scholarship/i.test(String(o.name||o.title||'')))&&['job','job application','internship','internship application','award','professional award','recognition','networking','professional development','career opportunity','other'].includes(type);};
const records=()=>({projects:state.workProjects||[],guides:state.workGuides||[],milestones:state.workMilestones||[]});
const escH=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const safeHex=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
function selectionColors(accent,contrast){
 const bg=safeHex(accent,DEFAULT.accent), white='#ffffff';
 if(!contrast||contrast(bg,white)>=4.5)return {fill:bg,ink:white};
 const channels=bg.slice(1).match(/../g).map(n=>parseInt(n,16));
 // Preserve white labels on mid-tone accents without darkening very light palettes.
 for(let step=1;step<=18;step++){
  const shade='#'+channels.map(n=>Math.round(n*(1-step/100)).toString(16).padStart(2,'0')).join('');
  if(contrast(shade,white)>=4.5)return {fill:shade,ink:white};
 }
 return {fill:bg,ink:'#000000'};
}
const CLOSED_STATUSES_V815=new Set(['done','complete','completed','finished','archived','submitted','closed','cancelled','canceled','rejected','declined','withdrawn','turned in','graded']);
const archivedTask=t=>String(t?.status||'').trim().toLowerCase()==='archived';
const openTask=t=>window.LifeHubTodayModel?!window.LifeHubTodayModel.closed(t):!CLOSED_STATUSES_V815.has(String(t?.status||'').trim().toLowerCase());
const doneTask=t=>!archivedTask(t)&&!openTask(t);
const workTasks=()=>state.tasks.filter(t=>t.spaceId==='professional'||t.spaceId==='career'||((t.spaceId==='professional'||t.spaceId==='career')&&t.projectId));
const existingTasks=()=>state.tasks.filter(t=>t.spaceId==='professional'||t.spaceId==='career');
const projectTasks=p=>existingTasks().filter(t=>String(t.projectId||'')===String(p));
const projectName=id=>records().projects.find(p=>String(p.id)===String(id))?.name||'No project';
const colors=()=>{const a=appearance();return {accent:a.accent,surface:a.surface}};
function appearance(){const raw=state.settings?.careerWork||{};const global=state.settings?.appearance||{};let val={...DEFAULT,accent:global.accent||'#505D68',surface:global.bg||'#F5F5F5',cardColor:global.paper||'#FFFFFF',projectCardColor:global.paper||'#FFFFFF',guideCardColor:global.paper||'#FFFFFF',taskColor:global.paper||'#FFFFFF',...raw};
 val.accent=safeHex(val.accent,safeHex(global.accent,'#505D68'));val.surface=safeHex(val.surface,DEFAULT.surface);val.cardColor=safeHex(val.cardColor,DEFAULT.cardColor);val.projectCardColor=safeHex(val.projectCardColor,DEFAULT.projectCardColor);val.guideCardColor=safeHex(val.guideCardColor,DEFAULT.guideCardColor);val.taskColor=safeHex(val.taskColor,DEFAULT.taskColor);val.defaultProjectColor=safeHex(val.defaultProjectColor,DEFAULT.defaultProjectColor);
 val.visibleTabs=[...new Set((Array.isArray(val.visibleTabs)?val.visibleTabs:TABS).filter(k=>TABS.includes(k)))];if(!val.visibleTabs.length)val.visibleTabs=['overview'];
 val.tabOrder=[...new Set([...(Array.isArray(val.tabOrder)?val.tabOrder:TABS),...TABS].filter(k=>TABS.includes(k)))];
 const u=window.LifeHubUniversalCustomize,p=state.settings.universalCustomizeV737?.pages?.professional,l=state.settings.universalCustomizeV737?.careerLayouts?.[u?.device()];if(u){const t=u.pageTheme('professional');Object.assign(val,{accent:t.accent,surface:t.bg,cardColor:t.paper,projectCardColor:t.paper,guideCardColor:t.paper,taskColor:t.paper,defaultProjectColor:t.paper});}if(l)for(const k of ['showMetrics','showProjects','showQuickGuides','showGrowth','showOpportunities'])val[k]=!l.hidden.includes(k);
 return val;
}
function init(){
 state.settings=state.settings||{};
 state.workProjects=Array.isArray(state.workProjects)?state.workProjects:[];
 state.workGuides=Array.isArray(state.workGuides)?state.workGuides:[];
 state.workMilestones=Array.isArray(state.workMilestones)?state.workMilestones:[];
 const old=state.spaces?.find(x=>x.id==='professional'),career=state.spaces?.find(x=>x.id==='career');
 if(old){
  old.name='Career & Work';
  old.desc='Projects, assigned tasks, Guides, growth & opportunities';
  old.visible=true;
 }
 if(career)career.visible=false;
 if(selectedSpace==='career')selectedSpace='professional';
 if(Array.isArray(state.settings?.home?.favoriteSpaces)){
  state.settings.home.favoriteSpaces=[...new Set(state.settings.home.favoriteSpaces.map(x=>x==='career'?'professional':x))];
 }
 // Applying display defaults must not queue a write before the first cloud read.
}
function persist(){save();toast?.('Saved to Life Hub · cloud sync queued')}
function isActive(){return view==='spaces'&&(selectedSpace==='professional'||selectedSpace==='career')}
function setTab(tab){if(!TABS.includes(tab))return;currentTab=tab;if(!appearance().visibleTabs.includes(tab))currentTab='overview';filter='';currentProject='';openGuide='';goalView810='';renderProfessional()}
const url=u=>{const s=String(u||'').trim();return /^https:\/\//i.test(s)?s:''};
const safeHref=u=>url(u)||(/^\/api\/files\/download\?key=attachments%2F/i.test(String(u||''))?String(u):'');
const link=(u,label)=>safeHref(u)?'<a class="lhcw-link" href="'+escH(safeHref(u))+'" target="_blank" rel="noopener noreferrer">'+escH(label||'Open link')+' ↗</a>':'';
function pill(s,tone='accent'){return '<span class="lhcw-pill lhcw-'+tone+'">'+escH(s)+'</span>'}
function btn(s,attr='',cls=''){return '<button type="button" class="lhcw-button '+cls+'" '+attr+'>'+escH(s)+'</button>'}
function statusTone(s){return s==='In Progress'||s==='In progress'?'blue':s==='Waiting'?'peach':s==='Done'?'green':'purple'}
function niceDate(s){if(!s)return'No due date';try{return new Date(s+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}catch{return s}}
function header(title,subtitle,actions=''){
 const ctx={title,subtitle,label:'PROFESSIONAL SPACE',summary:records().projects.filter(p=>p.status!=='Archived').length+' projects · '+existingTasks().filter(openTask).length+' open tasks'};
 const hero=window.LifeHubHeadersV803?.html('space:professional',ctx)||'<h1>'+escH(title)+'</h1>';
 return '<div class="lhcw-header">'+hero+'<div class="lhcw-top-actions">'+actions+btn('Import OneNote','data-cw-onenote-import','lhcw-light')+btn('Source notes','data-cw-onenote-archive','lhcw-light')+btn('Recover projects','data-cw-recovery','lhcw-light')+btn('Customize','data-cw-appearance','lhcw-light')+'</div></div>';
}
function tabs(){const a=appearance();return '<nav class="lhcw-tabs" aria-label="Career and Work sections">'+a.tabOrder.filter(x=>a.visibleTabs.includes(x)).map(id=>'<button type="button" data-cw-tab="'+id+'"'+(id===currentTab?' class="active" aria-current="page"':'')+'>'+TAB_NAMES[id]+'</button>').join('')+'</nav>'}
function metrics(items){if(!appearance().showMetrics)return'';return '<div class="lhcw-metrics" data-uc-career="showMetrics">'+items.map(x=>'<div class="lhcw-metric"><small>'+escH(x[0])+'</small><strong>'+escH(x[1])+'</strong><span>'+escH(x[2]||'')+'</span></div>').join('')+'</div>'}
function taskCard(t){const done=doneTask(t);return '<article class="lhcw-task" data-cw-open-task="'+escH(t.id)+'" tabindex="0" role="button">'+
 '<button type="button" class="lhcw-circle '+(done?'done':'')+'" data-cw-toggle="'+escH(t.id)+'" aria-label="'+(done?'Mark incomplete':'Complete task')+'">'+(done?'✓':'')+'</button>'+
 '<div class="lhcw-task-details"><strong>'+escH(t.title||'Untitled task')+'</strong><small>'+escH(projectName(t.projectId))+' · '+escH(niceDate(t.date))+(t.guideIds?.length?' · '+t.guideIds.length+' linked Guides':'')+'</small></div>'+(!done&&!archivedTask(t)?'<button type="button" class="lhcw-focus-btn" data-cw-focus="'+escH(t.id)+'" aria-label="Start focus on '+escH(t.title||'task')+'">▶ Focus</button>':'')+pill(t.status||'Not Started',statusTone(t.status))+'</article>'}
function projectCard(p){const tasks=projectTasks(p.id).filter(t=>t.status!=='Archived'),total=tasks.length,done=tasks.filter(doneTask).length,pct=total?Math.round(done/total*100):0;
 return '<article class="lhcw-project lh810-project" data-lh807-widget="project-'+escH(p.id)+'"><button type="button" class="lh810-project-main" data-cw-project="'+escH(p.id)+'"><div class="lh810-project-top"><span class="lh810-project-icon" aria-hidden="true">'+escH(p.emoji||'▣')+'</span><span><small>'+escH(p.organization||'Project')+'</small><strong>'+escH(p.name||'Untitled project')+'</strong></span>'+pill(p.status||'Active',p.status==='Completed'?'green':'accent')+'</div><div class="lh810-tags">'+String(p.discipline||'').split(',').map(x=>x.trim()).filter(Boolean).map(x=>pill(x)).join('')+'</div><div class="lh810-progress-label"><span>Project progress</span><strong>'+done+' of '+total+' tasks</strong></div>'+progress810(pct,'Project progress')+'<div class="lh810-progress-label"><small>'+(total-done)+' open tasks</small><span class="lhcw-opening">Open project →</span></div></button><div class="lh810-project-actions">'+btn('Edit','data-cw-edit-project="'+escH(p.id)+'"','lhcw-light')+'</div></article>';
}
function progress810(value,label){const n=Math.max(0,Math.min(100,Number(value)||0)),tone=n>=75?'good':n>=35?'warn':'bad';return '<div class="lh810-progress" role="progressbar" aria-label="'+escH(label)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+n+'"><i data-tone="'+tone+'" style="width:'+n+'%"></i></div>'}
let projectCompany810='',projectDiscipline810='',projectSort810='name',guideFavorite810=false,guideSoftware810='',guideRecent810=false,goalView810='';
function select810(attr,label,options,value){return '<select '+attr+' aria-label="'+escH(label)+'"><option value="">'+escH(label)+'</option>'+options.map(x=>'<option value="'+escH(x)+'" '+(x===value?'selected':'')+'>'+escH(x)+'</option>').join('')+'</select>'}
function inlineProject810(proj,key,label){return '<div class="lhcw-detail-line"><span>'+escH(label)+'</span><button type="button" class="lh810-inline" data-cw-inline-project="'+escH(proj.id)+'" data-field="'+key+'" aria-label="Edit '+escH(label)+'">'+escH(proj[key]||(key==='status'?'Active':'—'))+' <span aria-hidden="true">✎</span></button></div>'}
function editProject810(button){const p=choose('project',button.dataset.cwInlineProject),key=button.dataset.field;if(!p||!['status','discipline','dates','owner','notes','name','organization'].includes(key))return;const form=document.createElement('form');form.className='lh810-inline-form';const field=document.createElement(key==='status'?'select':key==='notes'||key==='dates'?'textarea':'input');field.setAttribute('aria-label','New '+key);if(key==='status'){for(const status of [...new Set(['Active','On Hold','Completed','Archived',p.status].filter(Boolean))]){const o=document.createElement('option');o.value=status;o.textContent=status;field.append(o)}}field.value=p[key]||(key==='status'?'Active':'');const saveButton=document.createElement('button');saveButton.type='submit';saveButton.textContent='Save';saveButton.className='lhcw-button lhcw-primary';const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.className='lhcw-button lhcw-light';cancel.onclick=()=>form.replaceWith(button);form.append(field,saveButton,cancel);button.replaceWith(form);field.focus();form.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();cancel.click()}};form.onsubmit=e=>{e.preventDefault();const val=field.value.trim();if(key==='name'&&!val)return;const live=choose('project',p.id);if(!live)return;const old=live[key];live[key]=val;try{persist();refresh()}catch(err){live[key]=old;alert('Could not save project changes.')}}}


function guideCard(g){const uses=existingTasks().filter(t=>(t.guideIds||[]).includes(g.id)).length,projects=records().projects.filter(p=>(g.projectIds||[]).includes(p.id)||projectTasks(p.id).some(t=>(t.guideIds||[]).includes(g.id))).length;
 return '<article class="lhcw-guide lh810-guide" data-lh807-widget="guide-'+escH(g.id)+'"><div class="lh810-guide-head"><span class="lh810-tags">'+pill(g.category||'General')+'</span><button type="button" class="lhcw-button lhcw-light" data-cw-favorite810="'+escH(g.id)+'" aria-pressed="'+Boolean(g.favoriteV810)+'">'+(g.favoriteV810?'★ Saved':'☆ Save')+'</button></div><button type="button" class="lh810-guide-main" data-cw-guide="'+escH(g.id)+'"><h3>'+escH(g.title||'Untitled Guide')+'</h3><small>'+escH(g.software||'Reference guide')+'</small><p>'+escH(g.purpose||'Step-by-step process documentation')+'</p><div class="lhcw-guide-footer"><small>'+((g.steps||[]).length)+' steps · '+uses+' linked tasks · '+projects+' projects</small><strong>Open guide →</strong></div></button></article>'}
let guideRunProject810='';
function guideRuns810(g){const all=Array.isArray(g.steps)?g.steps:[],options=records().projects.filter(p=>(g.projectIds||[]).includes(p.id)||projectTasks(p.id).some(t=>(t.guideIds||[]).includes(g.id)));if(guideRunProject810&&!options.some(p=>String(p.id)===guideRunProject810))guideRunProject810='';const key=guideRunProject810,run=key?(state.settings.guideRunsV810||{})[g.id+'|'+key]||[]:[];return '<div class="lh810-guide-run"><label>Project checklist '+select810('data-cw-run-project810','Choose a linked project',options.map(p=>String(p.id)),key).replace(/<option value="([^"]+)"([^>]*)>[^<]*<\/option>/g,(m,id,attrs)=>'<option value="'+id+'"'+attrs+'>'+escH(options.find(p=>String(p.id)===id)?.name||id)+'</option>')+'</label>'+ (key?progress810(all.length?all.filter((step,i)=>run.includes(String(step.id||i))).length/all.length*100:0,'Project checklist progress')+btn('Create task checklist','data-cw-guide-task810="'+escH(g.id)+'"','lhcw-light'):'<p class="lhcw-hint">Select a linked project to track completion. The master instructions stay unchanged.</p>')+'</div>'}
function stepEdit810(g,i,field,compact=false){const step=g.steps[i];if(!step)return'';const label='Edit step '+(i+1)+' '+field;return '<button type="button" class="lh810-inline lh810-step-edit'+(compact?' lh813-title-pencil':'')+'" aria-label="'+escH(label)+'" title="'+escH(label)+'" data-cw-step810="'+escH(g.id)+'" data-index="'+i+'" data-field="'+field+'">'+(compact?'':escH(step[field]||(field==='title'?'Step '+(i+1):'Add instructions'))+' ')+'<span aria-hidden="true">✎</span></button>'}
function guideStep813(g,s,i){const meaningful=String(s.title||'').trim()&&!/^step\s+\d+$/i.test(String(s.title||'').trim());const run=guideRunProject810?'<label><input type="checkbox" data-cw-run-step810="'+escH(g.id)+'" data-index="'+i+'" '+(((state.settings.guideRunsV810||{})[g.id+'|'+guideRunProject810]||[]).includes(String(s.id||i))?'checked':'')+'> Completed for this project</label>':'';const move=(dir,label,disabled)=>btn(dir<0?'↑':'↓','data-cw-step-move810="'+escH(g.id)+'" data-index="'+i+'" data-dir="'+dir+'" aria-label="'+label+'" title="'+label+'" '+(disabled?'disabled':''),'lhcw-light');return '<div class="lhcw-step lh813-guide-step"><span aria-label="Step '+(i+1)+'">'+(i+1)+'</span><div class="lh813-guide-copy">'+(meaningful?stepEdit810(g,i,'title'):'')+stepEdit810(g,i,'description')+link(s.url,'Reference')+run+'</div><div class="lh810-step-actions lh813-guide-actions">'+(meaningful?'':stepEdit810(g,i,'title',true))+move(-1,'Move step up',i===0)+move(1,'Move step down',i===g.steps.length-1)+'</div></div>'}


function overview(){
 const ts=existingTasks().filter(openTask),projects=records().projects.filter(p=>p.status!=='Archived'&&p.status!=='Completed'),guides=records().guides,opp=state.opportunities.filter(o=>careerOpportunity(o)&&!['closed','withdrawn','rejected','declined','completed','done','archived'].includes(String(o.status||'').trim().toLowerCase())),milestones=records().milestones||[];
 const work=ts.slice().sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')).slice(0,5);
 const ap=appearance(),layout=state.settings?.universalCustomizeV737?.careerLayouts?.[window.LifeHubUniversalCustomize?.device?.()];
 const panel=(key,title,sub,action,body)=>'<section class="lhcw-panel" data-uc-career="'+key+'"><div class="lhcw-section-head"><div><h2>'+title+'</h2><p class="lh804-muted">'+sub+'</p></div>'+action+'</div>'+body+'</section>';
 const row=(attr,title,meta)=>'<button type="button" class="lh804-record-row" '+attr+'><span><strong>'+escH(title)+'</strong><small>'+escH(meta)+'</small></span><span>Open →</span></button>';
 const pipelineStages=[...new Set(['Saved','Applied','Interview','Offer',...opp.map(o=>o.status||'Saved')])];
 const pipeline='<div class="lh807-career-pipeline">'+pipelineStages.map(stage=>'<section class="lh807-org-lane"><div class="lh807-org-lane-head"><strong>'+escH(stage)+'</strong><small>'+opp.filter(o=>(o.status||'Saved')===stage).length+'</small></div>'+opp.filter(o=>(o.status||'Saved')===stage).map(o=>'<button type="button" class="lh807-org-tile" data-cw-edit-opportunity="'+escH(o.id)+'"><strong>'+escH(o.name||o.title||'Opportunity')+'</strong><small>'+escH([o.organization,o.deadline?niceDate(o.deadline):''].filter(Boolean).join(' · '))+'</small></button>').join('')+'</section>').join('')+'</div>';
 const cards={
 showTasks:panel('showTasks','Your work','Upcoming tasks',btn('View all','data-cw-switch-work="tasks"','lhcw-light'),work.length?work.map(taskCard).join(''):'<p class="lhcw-empty">No open tasks.</p>'),
 showProjects:panel('showProjects','Active projects','Current project work',btn('View all','data-cw-switch-work="projects"','lhcw-light'),projects.length?projects.slice(0,4).map(p=>row('data-cw-project="'+escH(p.id)+'"',p.name||p.title||'Untitled project',[p.discipline,p.status,projectTasks(p.id).length+' tasks'].filter(Boolean).join(' · '))).join(''):'<p class="lhcw-hint">No active projects yet.</p>'),
 showQuickGuides:panel('showQuickGuides','Quick access to guides','Your reference procedures',btn('View all','data-cw-tab="guides"','lhcw-light'),guides.length?guides.slice(0,4).map(g=>row('data-cw-guide="'+escH(g.id)+'"',g.title||'Untitled guide',g.category||'Guide')).join(''):'<p class="lhcw-hint">No guides yet.</p>'),
 showGrowth:panel('showGrowth','Professional growth','Your milestones',btn('View all','data-cw-tab="growth"','lhcw-light'),milestones.length?milestones.slice(0,4).map(m=>{const n=m.progress!==''&&m.progress!=null&&Number.isFinite(Number(m.progress))?Math.max(0,Math.min(100,Number(m.progress))):null;return '<button type="button" class="lh804-record-row lh804-milestone" data-cw-edit-milestone="'+escH(m.id)+'"><span><strong>'+escH(m.title)+'</strong><small>'+escH(m.area||m.status||'Milestone')+'</small>'+(n===null?'':progress810(n,'Goal progress'))+'</span><span>'+(n===null?'Open →':n+'%')+'</span></button>';}).join(''):'<p class="lhcw-hint">No milestones yet.</p>'),
 showOpportunities:panel('showOpportunities','Opportunity pipeline','Applications and next steps',btn('All opportunities','data-cw-tab="opportunities"','lhcw-light'),pipeline)
 };
 const order=[...new Set([...(layout?.order||[]),...Object.keys(cards)])].filter(k=>cards[k]&&!layout?.hidden?.includes(k)&&(k==='showTasks'||ap[k]!==false));
 if(!layout?.order?.includes('showOpportunities')&&order.includes('showOpportunities'))order.splice(order.indexOf('showOpportunities'),1); // Opportunities remain in their dedicated tab unless explicitly added to overview.
 const columns=[[],[]];const right=new Set(['showProjects','showGrowth']);const featured=false; // Never surface sensitive applications as a default overview hero.
 if(layout?.order?.some(k=>cards[k]))order.forEach((k,i)=>columns[i%2].push(k));else order.forEach(k=>columns[right.has(k)?1:0].push(k));
 const showMetrics=layout?.order?.includes('showMetrics')?!layout.hidden?.includes('showMetrics'):state.settings?.careerWork?.showMetrics===true;
 return header('Career & Work','Manage your projects, tasks and professional growth.',btn('+ New task','data-cw-new="task"','lhcw-primary'))+tabs()+(featured?cards.showOpportunities:'')+(showMetrics?metrics([['ACTIVE PROJECTS',projects.length,'Current project work'],['OPEN TASKS',ts.length,'Assigned to you'],['SAVED GUIDES',guides.length,'Reusable procedures'],['OPPORTUNITIES',opp.length,'Active applications']]):'')+'<div class="lhcw-two lh804-career-overview">'+columns.map(col=>'<div class="lh804-stack">'+col.map(k=>cards[k]).join('')+'</div>').join('')+'</div>';
}
function work(){
 const p=records().projects,ts=existingTasks(),projectsView=workTab==='projects'&&!currentProject;
 const bar='<div class="lhcw-toolbar"><div class="lhcw-search"><input type="search" data-cw-search aria-label="Search projects or tasks" placeholder="Search projects or tasks…" value="'+escH(filter)+'"></div>'+
 btn('Projects','data-cw-workview="projects" aria-pressed="'+projectsView+'"',projectsView?'lhcw-selected':'lhcw-light')+btn('Tasks','data-cw-workview="tasks" aria-pressed="'+(workTab==='tasks')+'"',workTab==='tasks'?'lhcw-selected':'lhcw-light')+'</div>';
 let content='';
 if(currentProject){const proj=p.find(x=>String(x.id)===String(currentProject));if(!proj){currentProject='';return work()}
 const rows=projectTasks(proj.id).filter(t=>(t.title||'').toLowerCase().includes(filter.toLowerCase()));
 const related=records().guides.filter(g=>(g.projectIds||[]).includes(proj.id)||rows.some(t=>(t.guideIds||[]).includes(g.id)));
 content='<div class="lhcw-project-title">'+btn('← Projects','data-cw-workview="projects"','lhcw-light')+'<div><h2>'+escH(proj.name)+'</h2><p>'+escH(proj.organization||'')+' · '+escH(proj.discipline||'Project')+'</p></div>'+btn('Edit project','data-cw-edit-project="'+escH(proj.id)+'"','lhcw-secondary')+'</div>'+
 '<div class="lhcw-two"><div class="lhcw-stack"><section class="lhcw-panel"><div class="lhcw-section-head"><h2>Assigned tasks</h2>'+btn('+ Add task','data-cw-new-task-project="'+escH(proj.id)+'"','lhcw-primary')+'</div>'+
 (rows.length?rows.map(taskCard).join(''):'<div class="lhcw-empty">No project tasks yet.</div>')+
 '</section><section class="lhcw-panel"><h2>Project notes and decisions</h2>'+inlineProject810(proj,'notes','Notes')+'</section></div>'+
 '<div class="lhcw-stack"><section class="lhcw-panel"><h2>Project details</h2>'+[['status','Status'],['discipline','Discipline'],['dates','Dates'],['owner','Owner']].map(([key,label])=>inlineProject810(proj,key,label)).join('')+link(proj.link,'Project resource')+'</section>'+
 '<section class="lhcw-panel"><h2>Linked Guides</h2>'+ (related.length?related.map(g=>'<button class="lhcw-quick-row" data-cw-guide="'+escH(g.id)+'">▣ '+escH(g.title)+'</button>').join(''):'<p class="lhcw-hint">Link relevant Guides to project tasks.</p>')+'</section>'+ (proj.attachments?.length?'<section class="lhcw-panel"><h2>Files & references</h2>'+proj.attachments.map(a=>'<div class="lhcw-quick-row"><strong>'+escH(a.name||'Attachment')+'</strong>'+link(a.url,'Open')+'</div>').join('')+'</section>':'')+'</div></div>';
 }else if(projectsView){const sorted=p.filter(x=>(x.name+' '+x.organization+' '+x.discipline).toLowerCase().includes(filter.toLowerCase())&&(!projectCompany810||x.organization===projectCompany810)&&(!projectDiscipline810||String(x.discipline||'').split(',').map(d=>d.trim()).includes(projectDiscipline810))).sort((a,b)=>projectSort810==='progress'?projectTasks(b.id).filter(doneTask).length/Math.max(1,projectTasks(b.id).length)-projectTasks(a.id).filter(doneTask).length/Math.max(1,projectTasks(a.id).length):String(a.name||'').localeCompare(String(b.name||'')));
 content='<div class="lhcw-toolbar">'+select810('data-cw-company810','All companies',[...new Set(p.map(x=>x.organization).filter(Boolean))],projectCompany810)+select810('data-cw-discipline810','All disciplines',[...new Set(p.flatMap(x=>String(x.discipline||'').split(',').map(d=>d.trim())).filter(Boolean))],projectDiscipline810)+btn(projectSort810==='name'?'Sort: Name':'Sort: Progress','data-cw-sort810','lhcw-light')+btn(appearance().projectView==='list'?'Grid view':'List view','data-cw-project-view810','lhcw-light')+'</div>'+(sorted.length?'<div class="lhcw-project-grid '+(appearance().projectView==='list'?'list':'')+'">'+sorted.map(projectCard).join('')+'</div>':'<div class="lhcw-empty">'+(p.length?'No matching projects.':'No projects yet.')+'</div>');
 }else{
 const rows=ts.filter(t=>(t.title+' '+projectName(t.projectId)+' '+(t.notes||'')).toLowerCase().includes(filter.toLowerCase())&&(workStatus==='all'||(workStatus==='open'?openTask(t):doneTask(t))));
 const grouped=appearance().taskGroup==='project'?[...new Set(rows.map(x=>x.projectId||''))].map(id=>({name:projectName(id),items:rows.filter(x=>(x.projectId||'')===id)})):
 [...new Set(rows.map(x=>!x.date?'No due date':x.date))].sort((a,b)=>(a==='No due date'?'9999':a).localeCompare(b==='No due date'?'9999':b)).map(date=>({name:date==='No due date'?date:niceDate(date),items:rows.filter(x=>(x.date||'No due date')===date)}));
 content='<div class="lhcw-section-head"><h2>Tasks</h2><div>'+btn('Open','data-cw-status="open"',workStatus==='open'?'lhcw-selected':'lhcw-light')+btn('Completed','data-cw-status="done"',workStatus==='done'?'lhcw-selected':'lhcw-light')+btn('All','data-cw-status="all"',workStatus==='all'?'lhcw-selected':'lhcw-light')+btn('+ Task','data-cw-new="task"','lhcw-primary')+'</div></div>'+
 (rows.length?grouped.map(g=>'<section class="lhcw-panel lhcw-group"><h3>'+escH(g.name)+'</h3>'+g.items.map(taskCard).join('')+'</section>').join(''):'<div class="lhcw-empty">No matching assigned tasks.</div>');
 }
 return header('Career & Work','Projects and tasks.',btn(projectsView?'+ New project':'+ Add task','data-cw-new="'+(projectsView?'project':'task')+'"','lhcw-primary'))+tabs()+bar+content;
}
function guides(){
 const gs=records().guides,opts=[...new Set(gs.map(g=>g.category).filter(Boolean))],term=filter.toLowerCase();
 const rows=gs.filter(g=>(g.title+' '+g.category+' '+g.purpose+' '+g.software).toLowerCase().includes(term)&&(guideCategory==='all'||g.category===guideCategory)&&(!guideFavorite810||g.favoriteV810)&&(!guideSoftware810||g.software===guideSoftware810)).sort((a,b)=>guideRecent810?String(b.lastViewedV810||'').localeCompare(String(a.lastViewedV810||'')):0);
 const toolbar='<div class="lhcw-toolbar"><div class="lhcw-search"><input data-cw-search type="search" aria-label="Search guides" placeholder="Search guides…" value="'+escH(filter)+'"></div>'+
 '<select data-cw-guide-category aria-label="Guide category"><option value="all">All categories</option>'+opts.map(o=>'<option '+(guideCategory===o?'selected':'')+'>'+escH(o)+'</option>').join('')+'</select>'+select810('data-cw-software810','All software',[...new Set(gs.map(g=>g.software).filter(Boolean))],guideSoftware810)+btn(guideFavorite810?'★ Favorites':'☆ Favorites','data-cw-guide-favorites810',guideFavorite810?'lhcw-selected':'lhcw-light')+btn('Recently viewed','data-cw-guide-recent810',guideRecent810?'lhcw-selected':'lhcw-light')+'</div>';
 if(openGuide){const g=gs.find(x=>x.id===openGuide);if(!g){openGuide='';return guides()}
 const related=records().projects.filter(p=>(g.projectIds||[]).includes(p.id)||projectTasks(p.id).some(t=>(t.guideIds||[]).includes(g.id)));
 return header('Career & Work','Technical reference guides.',btn('+ New Guide','data-cw-new="guide"','lhcw-primary'))+tabs()+
 '<div class="lhcw-project-title">'+btn('← Guides','data-cw-close-guide','lhcw-light')+'<div><h2>'+escH(g.title)+'</h2><p>'+escH(g.category||'General')+' · '+escH(g.software||'')+'</p></div>'+btn('Edit Guide','data-cw-edit-guide="'+escH(g.id)+'"','lhcw-secondary')+'</div>'+
 '<div class="lhcw-two lh813-guide-layout"><section class="lhcw-panel" data-lh807-widget="guide-instructions"><h2>Step-by-step instructions</h2><p>'+escH(g.purpose||'')+'</p>'+guideRuns810(g)+
 ((g.steps||[]).length?g.steps.map((s,i)=>guideStep813(g,s,i)).join(''):'<p class="lhcw-hint">Add your process steps in Edit Guide.</p>')+btn('+ Add step','data-cw-step-add810="'+escH(g.id)+'"','lhcw-light')+'</section>'+
 '<div class="lhcw-stack"><section class="lhcw-panel"><h2>Checks & common mistakes</h2><p class="lhcw-prewrap">'+escH(g.checks||'Add a verification checklist.')+'</p></section>'+
 '<section class="lhcw-panel"><h2>Used in these projects</h2>'+(related.length?related.map(p=>'<button class="lhcw-quick-row" data-cw-project="'+escH(p.id)+'">'+escH(p.name)+'</button>').join(''):'<p class="lhcw-hint">Link this Guide to any project or task.</p>')+'</section>'+
 '<section class="lhcw-panel"><h2>References</h2>'+link(g.link,'Source or image reference')+'<p class="lhcw-hint">'+escH(g.notes||'')+'</p>'+(g.attachments?.length?g.attachments.map(a=>'<div class="lhcw-quick-row"><strong>'+escH(a.name||'Attachment')+'</strong>'+link(a.url,'Open')+'</div>').join(''):'')+'</section></div></div>';
 }
 const recentRows=gs.filter(g=>g.lastViewedV810).sort((a,b)=>String(b.lastViewedV810||'').localeCompare(String(a.lastViewedV810||''))).slice(0,4);
 const recentCard=recentRows.length?'<section class="lhcw-panel lh813-recent-guides" data-lh807-widget="career-recent-guides"><h2>Recently viewed</h2>'+recentRows.map(g=>'<button type="button" class="lh804-record-row" data-cw-guide="'+escH(g.id)+'"><span><strong>'+escH(g.title||'Untitled Guide')+'</strong><small>'+escH([g.category||'General',g.software||'Reference guide'].filter(Boolean).join(' · '))+'</small></span><span>Open →</span></button>').join('')+'</section>':'';
 return header('Career & Work','Document once. Reuse your processes across projects.',btn('+ New Guide','data-cw-new="guide"','lhcw-primary'))+tabs()+(gs.length?toolbar:'')+
 (rows.length?'<div class="lhcw-guide-grid">'+rows.map(guideCard).join('')+'</div>':'<div class="lhcw-empty">'+(gs.length?'No matching guides.':'No guides yet.')+'</div>')+recentCard;
}
function careerGoalPct810(m){const steps=Array.isArray(m.milestonesV810)?m.milestonesV810:[];return m.progressModeV810==='milestones'&&steps.length?Math.round(steps.filter(x=>x.done).length/steps.length*100):Math.max(0,Math.min(100,Number(m.progress)||0))}
function careerGoalHistory810(m,previous){const pct=careerGoalPct810(m);if(pct!==previous){m.progressHistoryV810=[...(m.progressHistoryV810||[]),{date:new Date().toISOString(),progress:pct}];m.progress=pct}}
function goalSteps810(m){const steps=Array.isArray(m.milestonesV810)?m.milestonesV810:[];return steps.length?steps.map(x=>'<label class="lh810-goal-step"><input type="checkbox" data-cw-goal-step810="'+escH(m.id)+'" data-step="'+escH(x.id)+'" '+(x.done?'checked':'')+'> '+escH(x.title)+'</label>').join(''):'<p class="lhcw-hint">Add milestones to break this goal into actionable steps.</p>'}
function growth(){const ts=existingTasks().filter(t=>!t.projectId),ms=records().milestones,selected=ms.find(m=>String(m.id)===goalView810);
 const header810=header('Career & Work','Build skills, keep learning, and track professional milestones.',btn('+ Goal','data-cw-new="milestone"','lhcw-primary'))+tabs();
 function goal(m){const pct=careerGoalPct810(m);return '<section class="lhcw-panel lh810-goal" data-lh807-widget="career-goal-'+escH(m.id)+'"><div class="lh810-progress-label">'+pill(m.area||'Professional')+pill(m.status||'Active')+'</div><h2>'+escH(m.title)+'</h2><div class="lh810-progress-label"><strong class="lh810-goal-pct">'+pct+'%</strong><small>'+escH(m.targetDate?niceDate(m.targetDate):'No target date')+'</small></div>'+progress810(pct,'Goal progress')+(m.notes?'<p>'+escH(m.notes)+'</p>':'')+goalSteps810(m)+'<div class="lh810-step-actions">'+btn('Open goal','data-cw-goal810="'+escH(m.id)+'"','lhcw-light')+btn('Edit progress','data-cw-edit-milestone="'+escH(m.id)+'"','lhcw-light')+'</div></section>'}
 const learning='<section class="lhcw-panel" data-lh807-widget="career-learning"><div class="lhcw-section-head"><h2>Learning tasks</h2>'+btn('+ Task','data-cw-new-learning','lhcw-light')+'</div>'+(ts.length?ts.map(taskCard).join(''):'<p class="lhcw-hint">No learning tasks yet.</p>')+'</section>';
 if(selected){const linked=ts.filter(t=>String(t.milestoneId||'')===String(selected.id));return header810+btn('← Goals','data-cw-goal810=""','lhcw-light')+'<div class="lhcw-two"><div class="lhcw-stack">'+goal(selected)+'<section class="lhcw-panel" data-lh807-widget="career-goal-history"><h2>Progress history</h2>'+((selected.progressHistoryV810||[]).slice().reverse().map(h=>'<div class="lhcw-detail-line"><span>'+escH(niceDate(String(h.date).slice(0,10)))+'</span><strong>'+escH(h.progress)+'%</strong></div>').join(''))+'<p class="lhcw-hint">Only recorded changes appear here.</p></section><section class="lhcw-panel" data-lh807-widget="career-goal-tasks"><h2>Linked learning tasks</h2>'+(linked.length?linked.map(taskCard).join(''):'<p>No linked tasks.</p>')+btn('+ Learning task','data-cw-learning-goal810="'+escH(selected.id)+'"','lhcw-light')+'</section></div><section class="lhcw-panel" data-lh807-widget="career-goal-notes"><h2>Notes & evidence</h2><p>'+escH(selected.notes||'No notes yet.')+'</p>'+btn('Edit goal','data-cw-edit-milestone="'+escH(selected.id)+'"','lhcw-light')+'</section></div>'}
 return header810+'<div class="lhcw-two"><div class="lhcw-stack">'+(ms.filter(m=>m.status!=='Completed').map(goal).join('')||'<section class="lhcw-panel"><h2>Professional goals</h2><p>No active goals yet.</p></section>')+'</div><div class="lhcw-stack">'+learning+'<section class="lhcw-panel" data-lh807-widget="career-completed-goals"><h2>Completed goals</h2>'+(ms.filter(m=>m.status==='Completed').map(m=>btn(m.title,'data-cw-goal810="'+escH(m.id)+'"','lhcw-light')).join('')||'<p class="lhcw-hint">No completed goals yet.</p>')+'</section><section class="lhcw-panel" data-lh807-widget="career-accomplishments"><h2>Skills & accomplishments</h2>'+btn('+ Record accomplishment','data-cw-accomplishment810','lhcw-primary')+'</section></div></div>'
}

function opportunities(){
 const raw=state.opportunities.filter(careerOpportunity),term=filter.toLowerCase(),rows=raw.filter(o=>(o.name+' '+o.organization+' '+o.contact+' '+o.notes).toLowerCase().includes(term)&&(oppStatus==='all'||o.status===oppStatus));
 const stages=[...new Set(['Saved','Preparing','Applied','Interview','Offer','Awarded','Closed',...raw.map(o=>o.status||'Saved')])];return header('Career & Work','Job applications, professional awards and networking. Scholarships stay in School.',btn('+ Opportunity','data-cw-new="opportunity"','lhcw-primary'))+tabs()+
 metrics([['APPLICATIONS',raw.length,'Saved opportunities'],['INTERVIEWS',raw.filter(o=>o.status==='Interview').length,'Interview stage'],['OFFERS',raw.filter(o=>o.status==='Offer').length,'Active offers'],['FOLLOW-UPS',raw.filter(o=>o.contact).length,'Contacts tracked']])+
 '<div class="lhcw-toolbar"><div class="lhcw-search"><span>⌕</span><input data-cw-search type="search" value="'+escH(filter)+'" placeholder="Search positions, organizations or contacts…"></div>'+
 '<select data-cw-opp-status aria-label="Application stage"><option value="all">All stages</option>'+stages.map(s=>'<option '+(s===oppStatus?'selected':'')+'>'+s+'</option>').join('')+'</select>'+
 btn('Pipeline','data-cw-opp-view="pipeline"',appearance().opportunityView==='pipeline'?'lhcw-selected':'lhcw-light')+
 btn('List','data-cw-opp-view="list"',appearance().opportunityView==='list'?'lhcw-selected':'lhcw-light')+'</div>'+
 (appearance().opportunityView==='list'?'<section class="lhcw-panel">'+(rows.length?rows.map(o=>'<button class="lhcw-quick-row lhcw-opp-list" data-cw-edit-opportunity="'+escH(o.id)+'"><strong>'+escH(o.name)+'</strong><span>'+escH(o.organization||'')+' · '+escH(o.status||'Saved')+'</span></button>').join(''):'<p class="lhcw-hint">No applications yet.</p>')+'</section>':
 '<div class="lhcw-pipeline">'+stages.map(stage=>'<section class="lhcw-stage"><h3>'+stage+'</h3>'+rows.filter(x=>(x.status||'Saved')===stage).map(o=>'<button class="lhcw-opportunity-card" data-cw-edit-opportunity="'+escH(o.id)+'"><strong>'+escH(o.name)+'</strong><small>'+escH(o.organization||'')+'</small><span>'+niceDate(o.deadline)+'</span></button>').join('')+'</section>').join('')+'</div>');
}
function cssProps(){
 const a=appearance(), model=window.LifeHubCustomizeModel;
 const selection=model?selectionColors(a.accent,model.contrast):null;
 return '--lhcw-accent:'+a.accent+';--lhcw-surface:'+a.surface+';--lhcw-card:'+a.cardColor+';--lhcw-project-card:'+a.projectCardColor+';--lhcw-guide-card:'+a.guideCardColor+';--lhcw-task:'+a.taskColor+';--lhcw-radius:'+Number(a.radius||16)+'px;'+(selection?'--lhcw-selected:'+selection.fill+';--lhcw-on-selected:'+selection.ink+';':'');
}
function renderProfessional(){
 init();
 if(!isActive())return;
 if(!appearance().visibleTabs.includes(currentTab))currentTab=appearance().visibleTabs[0];
 const body=$id('spaceBody');if(!body)return;body.classList.add('lhcw-root');body.style.cssText=cssProps();body.dataset.density=appearance().density;body.dataset.taskView=appearance().taskView;
 body.dataset.lh810Scope='professional:'+currentTab+(currentTab==='work'?':'+(currentProject?'project-detail':workTab):currentTab==='guides'&&openGuide?':detail':currentTab==='growth'&&goalView810?':detail':'');body.innerHTML='<div class="lhcw-shell">'+({overview,work,guides,growth,opportunities}[currentTab]||overview)()+'</div>';
 window.LifeHubWorkspaceWidgetsV807?.mountLandingCover?.(body,'career');
 bind(body);window.LifeHubVisualLayout?.apply?.();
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
 if(kind==='opportunity')return defaultEntity('opportunity',{type:'Job',...defaults});
}
const fields={
 project:[['name','Project name','text',true],['organization','Company / organization'],['discipline','Discipline'],['status','Status','select:Active|On Hold|Completed|Archived'],['owner','Project contact / owner'],['dates','Timeline / dates'],['emoji','Project icon'],['color','Project card color','color'],['link','Project resource link','url'],['notes','Notes / decisions','textarea',true]],
 guide:[['title','Guide title','text',true],['category','Category'],['software','Software / tools'],['color','Guide card color','color'],['purpose','Goal / desired outcome','textarea',true],['link','Reference URL','url'],['checks','Quality checks / common mistakes','textarea',true],['notes','Additional notes','textarea',true]],
 task:[['title','Task title','text',true],['projectId','Project','project'],['assignedTo','Assigned to'],['date','Due date','date'],['workDate','Work date','date'],['status','Status','select:Not Started|In Progress|Waiting|Done'],['priority','Priority','select:Must|Should|Could'],['time','Time','time'],['minutes','Estimated minutes','number'],['notes','Task details','textarea',true],['link','Deliverable or reference link','url'],['workLog','Work updates / blockers','textarea',true]],
 opportunity:[['name','Opportunity / role','text',true],['type','Type','select:Job|Internship|Award|Recognition|Networking|Professional Development|Other'],['organization','Organization / company'],['status','Stage','select:Saved|Preparing|Applied|Interview|Offer|Awarded|Closed'],['deadline','Deadline','date'],['contact','Recruiter / contact'],['location','Location'],['salary','Compensation'],['link','Posting URL','url'],['notes','Notes / follow-ups','textarea',true]],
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
 (list.length?list.map(a=>'<div class="lhcw-attachment"><strong>'+escH(a.name||'Attachment')+'</strong> '+(a.url?link(a.url,'Open file'):'')+'</div>').join(''):'<p class="lhcw-hint">No files attached.</p>')+
 '<label class="lhcw-field full"><span>Add an optional file, drawing, screenshot or document (25 MB max)</span><input type="file" data-cw-upload></label></section>';
}
function formExtra(kind,obj){
 if(kind==='task'){const gids=Array.isArray(obj.guideIds)?obj.guideIds:[],check=Array.isArray(obj.checklist)?obj.checklist:[];
 return '<div class="lhcw-form-section"><h3>Checklist & progress</h3><p>One step per line. Prefix a completed step with [x].</p>'+
 '<textarea data-cw-list="checklist" rows="5">'+escH(check.map(x=>(x.done?'[x] ':'[ ] ')+(x.title||'')).join('\n'))+'</textarea></div>'+
 '<div class="lhcw-form-section"><h3>Linked Guides</h3>'+
 (records().guides.length?records().guides.map(g=>'<label class="lhcw-option"><input type="checkbox" data-cw-guide-link="'+escH(g.id)+'" '+(gids.includes(g.id)?'checked':'')+'> '+escH(g.title)+'</label>').join(''):'<p class="lhcw-hint">Create a Guide to link it here.</p>')+'</div>';
 }
 if(kind==='guide'){return '<div class="lhcw-form-section"><h3>Steps</h3><p>One step per line: Step title | Step details | optional HTTPS reference URL. Edit the text to reorder.</p>'+
 '<textarea data-cw-list="steps" rows="7">'+escH((obj.steps||[]).map(x=>[x.title||'',x.description||'',x.url||''].join(' | ')).join('\n'))+'</textarea></div>'+
 '<div class="lhcw-form-section"><h3>Linked projects</h3>'+
 (records().projects.length?records().projects.map(p=>'<label class="lhcw-option"><input type="checkbox" data-cw-project-link="'+escH(p.id)+'" '+((obj.projectIds||[]).includes(p.id)?'checked':'')+'> '+escH(p.name)+'</label>').join(''):'<p class="lhcw-hint">Add a project to link this Guide.</p>')+'</div>'}
 if(kind==='milestone'){return '<div class="lhcw-form-section"><h3>Goal milestones</h3><label>Progress calculation<select data-cw-field="progressModeV810"><option value="manual" '+(obj.progressModeV810!=='milestones'?'selected':'')+'>Manual progress</option><option value="milestones" '+(obj.progressModeV810==='milestones'?'selected':'')+'>Completed milestones</option></select></label><p>One milestone per line. Use [x] for a completed milestone.</p><textarea data-cw-list="goal-milestones" rows="5">'+escH((obj.milestonesV810||[]).map(x=>(x.done?'[x] ':'[ ] ')+x.title).join('\n'))+'</textarea></div>'}
 if(kind==='opportunity'){return '<div class="lhcw-form-section"><h3>Existing attachments</h3>'+
 ((obj.attachments||[]).length?'<small>'+obj.attachments.length+' saved attachments</small>':'<p class="lhcw-hint">No attachments yet.</p>')+'</div>'}
 return'';
}
function openPanel(kind,id=null,defaults={}){
 if(!fields[kind])return;
 const existing=id?choose(kind,id):null;if(id&&!existing)return;if(kind==='opportunity'&&existing&&!careerOpportunity(existing))return;
 editorContext={kind,id,obj:existing?JSON.parse(JSON.stringify(existing)):create(kind,defaults),isNew:!id};
 const obj=editorContext.obj;unsaved=false;returnFocus=document.activeElement;
 if($id('lhcw-drawer'))return;const root=document.createElement('div');root.id='lhcw-drawer';root.className='lhcw-drawer';root.style.setProperty('--lhcw-accent',appearance().accent);root.innerHTML=
 '<div class="lhcw-backdrop" data-cw-panel-close></div><aside class="lhcw-editor" role="dialog" aria-modal="true" aria-label="'+(id?'Edit ':'New ')+kind+'" tabindex="-1">'+
 '<div class="lhcw-editor-head"><div><small>CAREER & WORK / '+kind.toUpperCase()+'</small><h2>'+(id?'Edit ':'New ')+({task:'assigned task',project:'project',guide:'Guide',milestone:'milestone',opportunity:'opportunity'}[kind])+'</h2></div>'+btn('×','data-cw-panel-close','lhcw-light')+'</div>'+
 '<form id="lhcw-form" class="lhcw-editor-form"><div class="lhcw-editor-body"><div class="lhcw-form-grid">'+fields[kind].map(f=>fieldMarkup(f,obj)).join('')+'</div>'+
 formExtra(kind,obj)+attachmentSection(kind,obj)+'</div><footer class="lhcw-editor-foot">'+(id?btn('Delete','data-cw-delete','lhcw-danger'):'')+
 btn('Cancel','data-cw-panel-close','lhcw-light')+'<button class="lhcw-button lhcw-primary" type="submit">Save '+kind+'</button></footer></form></aside>';
 document.body.appendChild(root);
 root.querySelector('.lhcw-editor').focus({preventScroll:true});root.querySelector('#lhcw-form').onsubmit=savePanel;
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
  const requestedStatus=obj.status,previousStatus=editorContext.obj.status||'Not Started',M=window.LifeHubTodayModel;
  if(M?.setTaskChecked&&requestedStatus!==previousStatus){
   obj.status=previousStatus;
   if(requestedStatus==='Done')M.setTaskChecked(obj,true,new Date().toISOString());
   else if(M.done(obj)){M.setTaskChecked(obj,false);obj.status=requestedStatus;}
   else obj.status=requestedStatus;
  }
  if(obj.status==='Done'&&!obj.completedAt)obj.completedAt=new Date().toISOString();
  if(obj.status!=='Done')obj.completedAt='';
 }
 if(kind==='guide'){
  obj.projectIds=[...root.querySelectorAll('[data-cw-project-link]:checked')].map(x=>x.dataset.cwProjectLink);
  obj.steps=(root.querySelector('[data-cw-list="steps"]')?.value||'').split('\n').filter(x=>x.trim()).map((x,i)=>{
   const parts=x.split(/\s+\|\s+/);const old=obj.steps?.[i]||{};return {...old,id:old.id||uid(),title:parts[0]||'',description:parts[1]||'',url:url(parts[2]||'')}
  });
 }
 if(kind==='milestone'){const previous=careerGoalPct810(editorContext.obj),old=obj.milestonesV810||[];obj.milestonesV810=(root.querySelector('[data-cw-list="goal-milestones"]')?.value||'').split('\n').filter(x=>x.trim()).map(x=>{const title=x.replace(/^\s*\[(?:x| )\]\s*/i,'').trim();return {id:old.find(v=>v.title===title)?.id||uid(),title,done:/^\s*\[x\]/i.test(x)}});careerGoalHistory810(obj,previous);}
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
function appearancePanel(legacyOnly=false){
 const prev=$id('lhcw-appearance');if(prev)prev.remove();
 const a=appearance(),U=window.LifeHubUniversalCustomize;if(U&&legacyOnly!==true){const cards=[{id:'showTasks',name:'Your work',essential:true,pinned:true},{id:'showProjects',name:'Active projects',essential:true},{id:'showQuickGuides',name:'Guides',optional:true},{id:'showGrowth',name:'Professional growth',optional:true},{id:'showOpportunities',name:'Opportunities',optional:true},{id:'showMetrics',name:'Dashboard metrics',optional:true}],base={order:cards.map(c=>c.id),hidden:cards.filter(c=>!c.pinned&&(c.id==='showMetrics'?state.settings?.careerWork?.showMetrics!==true:a[c.id]===false)).map(c=>c.id)};return U.open({name:'Career & Work',title:'Customize Career & Work',headerKey:'space:professional',values:U.pageValues('professional',{follow:true,accent:a.accent,bg:a.surface,paper:a.cardColor,density:a.density,projectView:a.projectView,taskView:a.taskView,taskGroup:a.taskGroup,opportunityView:a.opportunityView,showSubtitles:a.showSubtitles}),cards,layouts:{default:base,...(state.settings.universalCustomizeV737?.careerLayouts||{})},layoutFields:[['density','Spacing','Information density.',['compact','comfortable']],['projectView','Projects view','Display projects.',['cards','list']],['taskView','Tasks view','Display tasks.',['list','compact']]],preferences:[['taskGroup','Task grouping','Organize your tasks.',['project','due date']],['opportunityView','Applications','Display applications.',['pipeline','list']],['showSubtitles','Page subtitles','Show descriptions.','bool']],legacy:()=>appearancePanel(true),onSave:(d,ls)=>{U.savePage('professional',d);state.settings.universalCustomizeV737.careerLayouts=ls;const t=U.pageTheme('professional');state.settings.careerWork={...state.settings.careerWork,accent:t.accent,surface:t.bg,cardColor:t.paper,density:d.density,projectView:d.projectView,taskView:d.taskView,taskGroup:d.taskGroup,opportunityView:d.opportunityView,showSubtitles:d.showSubtitles};save();renderProfessional();U.decoratePage();}});}
 const node=document.createElement('div');node.id='lhcw-appearance';node.className='lhcw-drawer';
 node.innerHTML='<div class="lhcw-backdrop" data-cw-settings-close></div><aside class="lhcw-editor" role="dialog" aria-modal="true" aria-label="Career and Work appearance" tabindex="-1">'+
 '<div class="lhcw-editor-head"><div><small>CAREER & WORK / CUSTOMIZATION</small><h2>Make this space yours</h2></div>'+btn('×','data-cw-settings-close','lhcw-light')+'</div>'+
 '<form id="lhcw-appearance-form" class="lhcw-editor-form"><div class="lhcw-editor-body">'+
 '<section class="lhcw-form-section"><h3>Colors</h3>'+window.LifeHubColorPresetsV704.markup(a.accent)+'<div class="lhcw-form-grid">'+
 [['accent','Selected / accent color'],['surface','Page background'],['cardColor','Main card color'],['projectCardColor','Project card background'],['guideCardColor','Guide card background'],['taskColor','Task card background'],['defaultProjectColor','New project cover']].map(([key,label])=>fieldMarkup([key,label,'color'],a)).join('')+'</div></section>'+
 '<section class="lhcw-form-section"><h3>Layout & density</h3><div class="lhcw-form-grid">'+
 [['density','Information density','select:compact|comfortable'],['projectView','Projects view','select:cards|list'],['taskView','Tasks view','select:list|compact'],['taskGroup','Task grouping','select:project|due date'],['opportunityView','Applications view','select:pipeline|list'],['radius','Corner rounding','select:8|12|16|20|24']].map(x=>fieldMarkup(x,a)).join('')+'</div></section>'+
 '<section class="lhcw-form-section"><h3>Visible sections</h3>'+
 [['showMetrics','Dashboard metrics'],['showTasks','Quick tasks'],['showProjects','Project previews'],['showQuickGuides','Guide shortcuts'],['showGrowth','Growth overview'],['showSubtitles','Page subtitles']].map(([key,label])=>'<label class="lhcw-option"><input type="checkbox" data-cw-setting-flag="'+key+'" '+(a[key]?'checked':'')+'> '+label+'</label>').join('')+'</section>'+
 '<section class="lhcw-form-section"><h3>Navigation tabs</h3><p>Overview stays visible.</p>'+
 TABS.map(key=>'<label class="lhcw-option"><input type="checkbox" data-cw-setting-tab="'+key+'" '+(a.visibleTabs.includes(key)?'checked':'')+' '+(key==='overview'?'disabled':'')+'> '+TAB_NAMES[key]+'</label>').join('')+
 '<p class="lhcw-hint">Tab order (comma-separated): Overview, My Work, Guides, Growth, Opportunities</p><input id="lhcw-tab-order" value="'+escH(a.tabOrder.map(k=>TAB_NAMES[k]).join(', '))+'"></section>'+
 '</div><footer class="lhcw-editor-foot">'+btn('Restore defaults','data-cw-reset','lhcw-light')+btn('Cancel','data-cw-settings-close','lhcw-light')+'<button class="lhcw-button lhcw-primary" type="submit">Save appearance</button></footer></form></aside>';
 document.body.appendChild(node);node.querySelector('.lhcw-editor').focus();
 node.querySelectorAll('[data-lh-color-preset]').forEach(button=>button.onclick=()=>{const palette=window.LifeHubColorPresetsV704.choose(button.dataset.lhColorPreset);if(!palette)return;for(const [field,color] of [['accent',palette.accent],['surface',palette.background],['cardColor',palette.card]]){const input=node.querySelector('[data-cw-field="'+field+'"]');if(input)input.value=color;}window.LifeHubColorPresetsV704.mark(node,palette.accent);});
 node.querySelector('[data-cw-field="accent"]')?.addEventListener('input',e=>window.LifeHubColorPresetsV704.mark(node,e.target.value));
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
 const on=(selector,fn,event='click')=>root.querySelectorAll(selector).forEach(n=>n.addEventListener(event,()=>fn(n)));
 on('[data-cw-inline-project]',editProject810);
 on('[data-cw-company810]',n=>{projectCompany810=n.value;refresh()},'change');on('[data-cw-discipline810]',n=>{projectDiscipline810=n.value;refresh()},'change');on('[data-cw-sort810]',()=>{projectSort810=projectSort810==='name'?'progress':'name';refresh()});on('[data-cw-project-view810]',()=>{state.settings.careerWork={...state.settings.careerWork,projectView:appearance().projectView==='list'?'cards':'list'};persist();refresh()});
 on('[data-cw-guide-favorites810]',()=>{guideFavorite810=!guideFavorite810;refresh()});on('[data-cw-guide-recent810]',()=>{guideRecent810=!guideRecent810;refresh()});on('[data-cw-software810]',n=>{guideSoftware810=n.value;refresh()},'change');on('[data-cw-favorite810]',n=>{const g=choose('guide',n.dataset.cwFavorite810);if(g){g.favoriteV810=!g.favoriteV810;persist();refresh()}});
 on('[data-cw-guide-task810]',n=>{const g=choose('guide',n.dataset.cwGuideTask810);if(!g||!guideRunProject810)return;openPanel('task',null,{projectId:guideRunProject810,title:g.title,guideIds:[g.id],checklist:(g.steps||[]).map(step=>({id:uid(),title:[step.title,step.description].filter(Boolean).join(': '),done:false}))})});
 on('[data-cw-run-project810]',n=>{guideRunProject810=n.value;refresh()},'change');
 on('[data-cw-run-step810]',n=>{const g=choose('guide',n.dataset.cwRunStep810),step=g?.steps?.[Number(n.dataset.index)];if(!step||!guideRunProject810)return;const k=g.id+'|'+guideRunProject810,id=String(step.id||n.dataset.index),store=state.settings.guideRunsV810??={},set=new Set(store[k]||[]);n.checked?set.add(id):set.delete(id);store[k]=[...set];persist();refresh()},'change');
 on('[data-cw-step-add810]',n=>{const g=choose('guide',n.dataset.cwStepAdd810);if(!g)return;(g.steps??=[]).push({id:uid(),title:'New step',description:'',url:''});persist();refresh()});
 on('[data-cw-step-move810]',n=>{const g=choose('guide',n.dataset.cwStepMove810),i=Number(n.dataset.index),j=i+Number(n.dataset.dir);if(!g?.steps?.[i]||!g.steps[j])return;for(const step of g.steps)if(!step.id)step.id=uid();[g.steps[i],g.steps[j]]=[g.steps[j],g.steps[i]];persist();refresh()});
 on('[data-cw-step810]',n=>{const g=choose('guide',n.dataset.cwStep810),step=g?.steps?.[Number(n.dataset.index)],field=n.dataset.field;if(!step||!['title','description'].includes(field))return;const form=document.createElement('form'),input=document.createElement(field==='description'?'textarea':'input'),saveButton=document.createElement('button'),cancel=document.createElement('button');form.className='lh810-inline-form';input.value=step[field]||'';input.setAttribute('aria-label','Edit step '+field);saveButton.textContent='Save';saveButton.type='submit';cancel.textContent='Cancel';cancel.type='button';cancel.onclick=()=>form.replaceWith(n);form.append(input,saveButton,cancel);n.replaceWith(form);input.focus();form.onsubmit=e=>{e.preventDefault();step[field]=input.value;persist();refresh()}});
 on('[data-cw-goal-step810]',n=>{const m=choose('milestone',n.dataset.cwGoalStep810),step=m?.milestonesV810?.find(x=>String(x.id)===n.dataset.step);if(!step)return;const previous=careerGoalPct810(m);step.done=n.checked;careerGoalHistory810(m,previous);persist();refresh()},'change');
 on('[data-cw-goal810]',n=>{goalView810=n.dataset.cwGoal810;refresh()});on('[data-cw-learning-goal810]',n=>openPanel('task',null,{projectId:'',milestoneId:n.dataset.cwLearningGoal810}));on('[data-cw-accomplishment810]',()=>openPanel('milestone',null,{status:'Completed',progress:100}));

 root.querySelectorAll('[data-cw-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.cwTab));
 root.querySelector('[data-cw-appearance]')?.addEventListener('click',()=>{if(!window.LifeHubWorkspaceWidgetsV807?.openWidgetCustomizer?.('professional','space:professional'))appearancePanel()});root.querySelector('[data-cw-recovery]')?.addEventListener('click',()=>window.LifeHubCareerRecoveryV804?.open());
 root.querySelectorAll('[data-cw-search]').forEach(x=>x.addEventListener('input',()=>{const i=x.selectionStart;filter=x.value;refresh();const target=$id('spaceBody')?.querySelector('[data-cw-search]');target?.focus();target?.setSelectionRange?.(i,i)}));
 root.querySelectorAll('[data-cw-new]').forEach(b=>b.onclick=()=>openPanel(b.dataset.cwNew));
 root.querySelectorAll('[data-cw-new-learning]').forEach(b=>b.onclick=()=>openPanel('task',null,{projectId:''}));
 root.querySelectorAll('[data-cw-new-task-project]').forEach(b=>b.onclick=()=>openPanel('task',null,{projectId:b.dataset.cwNewTaskProject}));
 root.querySelectorAll('[data-cw-switch-work]').forEach(b=>b.onclick=()=>{currentTab='work';currentProject='';workTab=b.dataset.cwSwitchWork;refresh()});
 root.querySelector('[data-cw-onenote-import]')?.addEventListener('click',()=>window.LifeHubCareerOneNoteV650?.open());
 root.querySelector('[data-cw-onenote-archive]')?.addEventListener('click',()=>window.LifeHubCareerOneNoteV650?.openArchive());
 root.querySelectorAll('[data-cw-workview]').forEach(b=>b.onclick=()=>{currentProject='';workTab=b.dataset.cwWorkview;refresh()});
 root.querySelectorAll('[data-cw-project]').forEach(b=>{const open=()=>{currentTab='work';workTab='projects';currentProject=b.dataset.cwProject;filter='';refresh()};b.onclick=open;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}});
 root.querySelectorAll('[data-cw-guide]').forEach(b=>{const open=()=>{currentTab='guides';openGuide=b.dataset.cwGuide;guideRunProject810='';const g=choose('guide',openGuide);if(g){for(const step of g.steps||[])if(!step.id)step.id=uid();g.lastViewedV810=new Date().toISOString();save()}filter='';refresh()};b.onclick=open;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}});
 root.querySelector('[data-cw-close-guide]')?.addEventListener('click',()=>{openGuide='';refresh()});
 root.querySelectorAll('[data-cw-open-task]').forEach(b=>{const open=e=>{if(e.target.closest?.('[data-cw-toggle],[data-cw-focus]'))return;openPanel('task',b.dataset.cwOpenTask)};b.onclick=open;b.onkeydown=e=>{if(e.target===b&&e.key==='Enter'){e.preventDefault();openPanel('task',b.dataset.cwOpenTask)}}});
 root.querySelectorAll('[data-cw-focus]').forEach(b=>b.onclick=e=>{e.stopPropagation();const t=state.tasks.find(x=>String(x.id)===String(b.dataset.cwFocus));if(t)window.LifeHubTodayV734?.startFocusForTask?.({...t,_taskSource:'task'});});
 root.querySelectorAll('[data-cw-toggle]').forEach(b=>b.onclick=e=>{e.stopPropagation();const t=state.tasks.find(x=>String(x.id)===String(b.dataset.cwToggle));if(!t||t.source==='Canvas')return;if(window.LifeHubTodayModel?.setTaskChecked)window.LifeHubTodayModel.setTaskChecked(t,t.status!=='Done',new Date().toISOString());else if(t.status==='Done'){t.status='Not Started';t.completedAt=''}else{t.status='Done';t.completedAt=new Date().toISOString()}persist();refresh()});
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
window.LifeHubCareerWorkV650={render:publicRender,appearance,openPanel,appearancePanel,init,workTasks,projectTasks,defaultSettings:DEFAULT,careerOpportunity,selectionColors};
init();
if(isActive())renderProfessional();
})();
