/* Life Hub Organizations v654 — Editorial Leadership Workspace.
   Implementation of Figma page 15. Data preserved: state.orgs, orgTasks, events,
   orgInitiatives, and all existing metadata and attachment links.
   Additional opt-in records: orgNotes and orgResources (no generated samples).
*/
(function(){
'use strict';
if(window.LifeHubOrganizationsV654)return;
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const arr=a=>Array.isArray(a)?a:[];
const find=(a,id)=>arr(a).find(x=>String(x.id)===String(id))||null;
const validHex=v=>/^#[0-9a-fA-F]{6}$/.test(String(v||'').trim());
const hex=(v,f)=>validHex(v)?v:f;
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const niceDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||''))?new Date(v+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'Not scheduled';
const safeUrl=u=>/^(https:\/\/[^\s<>]+|\/api\/files\/download\?key=[a-zA-Z0-9%/_-]+|\/api\/org-import\/file\?orgId=[a-zA-Z0-9%._-]+&id=[a-zA-Z0-9%._-]+)$/i.test(String(u||'').trim())?String(u).trim():'';
const live=()=>typeof view!=='undefined'&&view==='spaces'&&typeof selectedSpace!=='undefined'&&selectedSpace==='organizations';
const orgs=()=>arr(state.orgs),tasks=()=>arr(state.orgTasks),events=()=>arr(state.events),projects=()=>arr(state.orgInitiatives),notes=()=>arr(state.orgNotes),resources=()=>arr(state.orgResources);
const org=()=>find(orgs(),typeof orgId==='undefined'?null:orgId);
const orgTasks=id=>tasks().filter(t=>String(t.orgId)===String(id));
const orgEvents=id=>events().filter(e=>String(e.orgId)===String(id));
const orgProjects=id=>projects().filter(i=>String(i.orgId)===String(id));
const linked=id=>tasks().filter(t=>String(t.initiativeId||'')===String(id));
const orgNotes=(id,projectId)=>notes().filter(n=>String(n.orgId)===String(id)&&(projectId===undefined||String(n.initiativeId||'')===String(projectId||'')));
const orgResources=(id,projectId)=>resources().filter(r=>String(r.orgId)===String(id)&&(projectId===undefined||String(r.initiativeId||'')===String(projectId||'')));
const CLOSED_STATUSES_V815=new Set(['done','complete','completed','finished','archived','submitted','closed','cancelled','canceled','rejected','declined','withdrawn','turned in','graded']);
const taskDone=t=>String(t?.status||'').trim().toLowerCase()!=='archived'&&(window.LifeHubTodayModel?.closed?window.LifeHubTodayModel.closed(t):CLOSED_STATUSES_V815.has(String(t?.status||'').trim().toLowerCase()));
const taskGroup=t=>taskDone(t)?'done':t.status==='In Progress'?'progress':'todo';
const activeProject=i=>['Planning','In Progress','Active'].includes(i.status||'Planning');
const statusFor=s=>s==='In Progress'?'Active':s||'Planning';
const sortDate=(a,b)=>String(a.date||a.targetDate||'9999-99-99').localeCompare(String(b.date||b.targetDate||'9999-99-99'));
const orgName=id=>find(orgs(),id)?.name||'Organization';
const projectName=id=>find(projects(),id)?.title||'Other responsibilities';
const ownership=t=>String(t.assignee||t.assignedTo||'').trim();
const delegated=t=>{const a=ownership(t).toLowerCase();return !!a&&a!=='me'&&a!=='myself'};
const isOpen=t=>window.LifeHubTodayModel?!window.LifeHubTodayModel.closed(t):!CLOSED_STATUSES_V815.has(String(t?.status||'').trim().toLowerCase());
const shownLink=(url,label)=>safeUrl(url)?'<a href="'+esc(safeUrl(url))+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':'';
let page='directory',importSection='library',initiativeId=null,projectTab='overview',meetingId=null,noteId=null,allProjects=false,orgSwitch=false,mobileMenu=false,ownershipFilter='all',showPast=false,meetingGroup=false,quickInitiative=false,quickTask=false,quickOrg=false;
let changeTimer=new Map(),savePoll=null,lastEdit=null;
function orgAccent(o){
 const g=hex(state.settings?.appearance?.accent,'#8b72a4');
 const sp=hex(state.settings?.orgEditorialV654?.accent,g);
 return hex(o?.accent,sp);
}
function contrast(hexColor){const v=hex(hexColor,'#8b72a4').slice(1);const n=[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));return n[0]*.2126+n[1]*.7152+n[2]*.0722>.43?'#211d24':'#ffffff'}
function setTheme(){
 const o=org(),color=orgAccent(o),host=document.getElementById('spaceBody');
 if(host){host.style.setProperty('--lhe-accent','var(--lh-accent,var(--accent))');host.style.setProperty('--lhe-on-accent','var(--lh-on-accent,var(--uc-on-accent))')}
 const overlay=document.getElementById('lhe-overlay');
 if(overlay){overlay.style.setProperty('--lhe-accent',color);overlay.style.setProperty('--lhe-on-accent',contrast(color))}
}
function syncText(){
 try{
  if(typeof localStateCacheHealthy!=='undefined'&&!localStateCacheHealthy&&!(typeof cloudMeta!=='undefined'&&cloudMeta.status==='synced'&&!cloudMeta.dirty))return '⚠ Browser storage full · Keep this tab open until cloud sync completes';
  if(typeof cloudMeta==='undefined')return 'Saved on this device · Cloud status unavailable';
  if(cloudMeta.status==='synced'&&!cloudMeta.dirty)return '✓ Synced to cloud';
  if(['offline','error','conflict','setup'].includes(cloudMeta.status))return '⚠ Cloud sync needs attention · Your changes remain on this device';
  if(cloudMeta.status==='syncing')return '↻ Syncing to cloud…';
  return '✓ Saved on device · Waiting to sync';
 }catch(_){return 'Saved on device · Cloud status unavailable'}
}
function updateSync(){
 if(!live()&&!document.getElementById('lhe-overlay'))return;
 const text=syncText();
 document.querySelectorAll('[data-lhe-sync]').forEach(el=>{el.textContent=text});
 document.querySelectorAll('[data-lhe-undo]').forEach(el=>{el.hidden=!lastEdit});
 const canRetry=typeof cloudMeta!=='undefined'&&['error','offline','setup'].includes(cloudMeta.status);
 document.querySelectorAll('[data-lhe-retry]').forEach(el=>{el.hidden=!canRetry});
}
function persist(){
 if(typeof save!=='function')throw Error('Life Hub saving is not available');
 save();updateSync();
}
function ensureCollections(kind){
 if(kind==='note'&&!Array.isArray(state.orgNotes))state.orgNotes=[];
 if(kind==='resource'&&!Array.isArray(state.orgResources))state.orgResources=[];
 if(kind==='project'&&!Array.isArray(state.orgInitiatives))state.orgInitiatives=[];
}
function createProject(title,id){
 const o=find(orgs(),id);if(!o)throw Error('Select an existing organization');
 const name=String(title||'').trim();if(!name)throw Error('Enter an initiative name');
 ensureCollections('project');
 const item={id:uid(),orgId:o.id,title:name.slice(0,180),status:'Planning',description:'',nextMilestone:'',targetDate:'',progress:0,notes:'',createdAt:new Date().toISOString()};
 state.orgInitiatives.push(item);persist();return item;
}
function createTask(title,oId,pId=''){
 if(!find(orgs(),oId))throw Error('Choose an organization');
 const name=String(title||'').trim();if(!name)throw Error('Enter a task name');
 if(pId&&!projects().some(i=>String(i.id)===String(pId)&&String(i.orgId)===String(oId)))throw Error('Initiative belongs to another organization');
 const item={id:uid(),orgId:oId,initiativeId:pId||'',title:name.slice(0,240),date:'',time:'',status:'Not Started',priority:'Should',assignee:'Me',notes:'',link:'',checklist:[]};
 state.orgTasks.push(item);persist();return item;
}
function createMeeting(data){
 const o=find(orgs(),data.orgId);if(!o)throw Error('Choose an organization');
 const title=String(data.title||'').trim();if(!title)throw Error('Enter a meeting title');
 if(data.initiativeId&&!orgProjects(o.id).some(i=>i.id===data.initiativeId))throw Error('Invalid meeting initiative');
 const item={id:uid(),title:title.slice(0,240),date:/^\d{4}-\d{2}-\d{2}$/.test(data.date||'')?data.date:'',start:data.start||'',end:'',orgId:o.id,spaceId:'organizations',location:'',link:'',notes:'',agenda:'',decisions:'',meetingSeries:String(data.series||'').slice(0,140),initiativeId:data.initiativeId||''};
 state.events.push(item);persist();return item;
}
function createNote(data){
 if(!find(orgs(),data.orgId))throw Error('Choose an organization');
 ensureCollections('note');
 const type=['Blank','Meeting Notes','Decision Record'].includes(data.type)?data.type:'Blank';
 const initial={Blank:'','Meeting Notes':'Agenda\n\nAttendees\n\nDiscussion\n\nDecisions\n\nAction Items\n', 'Decision Record':'Decision\n\nContext\n\nReasoning\n\nApproved by\n\nNext steps\n'}[type];
 const item={id:uid(),orgId:data.orgId,initiativeId:data.initiativeId||'',eventId:data.eventId||'',title:String(data.title||('Untitled '+(type==='Blank'?'note':type.toLowerCase()))).slice(0,220),type,body:initial,link:'',attachments:[],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
 state.orgNotes.push(item);persist();return item;
}
function taskStatus(t,next){
 if(!t||!['Not Started','In Progress','Done','Waiting'].includes(next)||t.status==='Archived')return false;
 if(t.status===next)return false;
 const before=t.status,wasCompleted=t.completedAt||'',completionStatusBefore=t.statusBeforeCompletionV815;
 const M=window.LifeHubTodayModel;
 if(M?.setTaskChecked){
  if(next==='Done')M.setTaskChecked(t,true,new Date().toISOString());
  else if(M.done(t)){M.setTaskChecked(t,false);t.status=next;}
  else{t.status=next;t.completedAt='';}
 }else{
  t.status=next;
  if(next==='Done')t.completedAt=t.completedAt||new Date().toISOString();
  else t.completedAt='';
 }
 lastEdit={kind:'task',id:t.id,key:'status',previous:before,next,completedAtBefore:wasCompleted,completionStatusBefore,orgId:t.orgId};
 persist();return true;
}
function updateRecord(kind,id,key,val){
 const table={org:orgs(),project:projects(),task:tasks(),meeting:events(),note:notes(),resource:resources()};
 const allowed={org:['name','role','type','website','drive','group','notes','accent'],
  project:['title','status','targetDate','description','nextMilestone','notes','link'],
  task:['title','status','date','time','priority','assignee','notes','link','initiativeId','followUpDate'],
  meeting:['title','date','start','end','location','link','notes','agenda','decisions','meetingSeries','initiativeId'],
  note:['title','body','type','link'],resource:['title','url']};
 if(!allowed[kind]?.includes(key))throw Error('Unsupported field');
 const object=find(table[kind],id);if(!object)throw Error('Record was not found');
 if(kind!=='org'&&String(object.orgId)!==String(orgId))throw Error('Record does not belong to this organization');
 if(kind==='org'&&String(object.id)!==String(orgId))throw Error('Select the organization to edit');
 let value=String(val??'');
 if(['title','name'].includes(key)){value=value.trim().slice(0,240);if(!value)throw Error('Name cannot be empty')}
 if(key==='date'||key==='targetDate'||key==='followUpDate'){if(value&&!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Invalid date')}
 if(['website','drive','group','link','url'].includes(key)&&value&&!safeUrl(value))throw Error('Use a valid HTTPS link');
 if(key==='status'&&kind==='project'&&!['Planning','In Progress','On Hold','Completed','Archived'].includes(value))throw Error('Invalid project status');
 if(key==='status'&&kind==='task'&&!['Not Started','In Progress','Waiting','Done'].includes(value))throw Error('Invalid task status');
 if(key==='initiativeId'&&value&&!orgProjects(orgId).some(p=>String(p.id)===value))throw Error('Invalid initiative');
 if(key==='accent'&&value&&!validHex(value))throw Error('Choose a six-digit HEX color');
 value=value.slice(0,key==='body'?100000:key==='notes'||key==='agenda'||key==='decisions'?24000:4000);
 if(String(object[key]??'')===value)return false;
 if(kind==='task'&&key==='status'){return taskStatus(object,value)}
 lastEdit={kind,id,key,previous:object[key],next:value,orgId:kind==='org'?object.id:object.orgId};
 object[key]=value;
 if(kind==='note')object.updatedAt=new Date().toISOString();
 persist();return true;
}
function undoLast(){
 if(!lastEdit)return false;
 const change=lastEdit;
 const collections={org:orgs(),project:projects(),task:tasks(),meeting:events(),note:notes(),resource:resources()};
 const target=find(collections[change.kind],change.id);
 if(!target||String(change.orgId)!==String(orgId)||String(target[change.key]??'')!==String(change.next??'')){lastEdit=null;return false}
 target[change.key]=change.previous;
 if(change.kind==='task'&&change.key==='status'){
  target.completedAt=change.completedAtBefore||'';
  if(change.completionStatusBefore===undefined)delete target.statusBeforeCompletionV815;
  else target.statusBeforeCompletionV815=change.completionStatusBefore;
 }
 lastEdit=null;persist();
 document.getElementById('lhe-overlay')?.remove();
 render();return true;
}
function retryCloud(){
 if(typeof cloudPush==='function')cloudPush(false,false);
 else if(typeof toast==='function')toast('Open Settings → Cloud to retry syncing.');
 updateSync();
}
function focusedTasks(oId){
 const limit=new Date();limit.setDate(limit.getDate()+7);
 const soon=[limit.getFullYear(),String(limit.getMonth()+1).padStart(2,'0'),String(limit.getDate()).padStart(2,'0')].join('-');
 return orgTasks(oId).filter(isOpen).filter(t=>!delegated(t)||(t.followUpDate&&t.followUpDate<=soon)||(t.followUp===true)).sort((a,b)=>{
  const overdue=v=>v.date&&v.date<today()?0:1;
  return overdue(a)-overdue(b)||String(a.date||'9999').localeCompare(String(b.date||'9999'));
 }).slice(0,5);
}
function taskFocusButton(t){
 return isOpen(t)?'<button type="button" class="lhe-focus-btn" data-e="org-task-focus" data-id="'+esc(t.id)+'" aria-label="Start focus on '+esc(t.title||'task')+'">▶ Focus</button>':'';
}
function taskRow(t){
 const done=taskGroup(t)==='done',owner=ownership(t),meta=[t.initiativeId?projectName(t.initiativeId):'',owner?'Assigned: '+owner:'Unassigned',t.date?niceDate(t.date):'',t.status==='Waiting'?'Waiting':''].filter(Boolean).join('  ·  ');
 return '<article class="lhe-task-row '+(done?'is-done':'')+'"><button class="lhe-task-check" data-e="task-check" data-id="'+esc(t.id)+'" aria-label="'+(done?'Mark incomplete':'Mark completed')+'">'+(done?'✓':'○')+'</button>'+
 '<button class="lhe-task-info" data-e="task-detail" data-id="'+esc(t.id)+'"><span class="lhe-row-title">'+esc(t.title||'Untitled task')+'</span><span class="lhe-row-meta">'+esc(meta||'No due date')+'</span></button>'+
 taskFocusButton(t)+
 '<button class="lhe-task-status" data-e="task-cycle" data-id="'+esc(t.id)+'" aria-label="Move task to next status">'+(taskGroup(t)==='todo'?'To Do':taskGroup(t)==='progress'?'In Progress':'Completed')+' ↗</button></article>';
}
function empty(title,details,action='',label=''){
 return '<div class="lhe-empty"><strong>'+esc(title)+'</strong>'+esc(details)+(action?'<p><button class="lhe-link" data-e="'+esc(action)+'">'+esc(label)+'</button></p>':'')+'</div>';
}
function projectRow(i){
 const all=linked(i.id).filter(t=>t.status!=='Archived'),done=all.filter(taskDone).length,meta=[statusFor(i.status),all.length?done+' of '+all.length+' tasks complete':'',i.targetDate?niceDate(i.targetDate):''].filter(Boolean).join('  ·  ');
 return '<button class="lhe-row" data-e="project-open" data-id="'+esc(i.id)+'"><span class="lhe-row-main"><span class="lhe-row-title">'+esc(i.title||'Untitled initiative')+'</span><span class="lhe-row-meta">'+esc(meta)+'</span></span><span class="lhe-row-arrow">Open →</span></button>';
}
function meetingRow(e){
 return '<button class="lhe-row" data-e="meeting-open" data-id="'+esc(e.id)+'"><span class="lhe-row-main"><span class="lhe-row-title">'+esc(e.title||'Untitled meeting')+'</span><span class="lhe-row-meta">'+esc([niceDate(e.date),e.start||'',e.location||'',e.meetingSeries||''].filter(Boolean).join('  ·  '))+'</span></span><span class="lhe-row-arrow">Open →</span></button>';
}
function resourceRow(r){
 const label=r.title||r.name||'Resource',url=r.attachment?.key?'/api/files/download?key='+encodeURIComponent(r.attachment.key):(r.url||'');
 return '<div class="lhe-resource"><span><strong>'+esc(label)+'</strong><span class="lhe-row-meta">'+esc(r.attachment||r.sourceDocumentId?'Private document':'Saved link')+'</span></span>'+
 (shownLink(url,'Open')||'<span class="lhe-row-meta">Unavailable</span>')+'</div>';
}
function noteRow(n){
 return '<button class="lhe-row" data-e="note-open" data-id="'+esc(n.id)+'"><span class="lhe-row-main"><span class="lhe-row-title">'+esc(n.title||'Untitled note')+'</span><span class="lhe-row-meta">'+esc((n.type||'Blank')+'  ·  '+(n.updatedAt?new Date(n.updatedAt).toLocaleDateString():'Not dated'))+'</span></span><span class="lhe-row-arrow">Open →</span></button>';
}
function head(eyebrow,title,sub){
 return '<header class="lhe-head"><div class="lhe-eyebrow">'+esc(eyebrow)+'</div><h1 class="lhe-h1">'+esc(title)+'</h1>'+(sub?'<p class="lhe-subtitle">'+esc(sub)+'</p>':'')+'</header>';
}
function section(title,help,body,right=''){
 return '<section class="lhe-section"><div class="lhe-split-title"><h2 class="lhe-section-title">'+esc(title)+'</h2>'+right+'</div>'+(help?'<p class="lhe-section-help">'+esc(help)+'</p>':'')+'<div>'+body+'</div></section>';
}
function action(label,event,id='',primary=false){
 return '<button type="button" class="lhe-action'+(primary?'':' secondary')+'" data-e="'+esc(event)+'"'+(id?' data-id="'+esc(id)+'"':'')+'>'+esc(label)+'</button>';
}
function meetingTimeLabel(value){
 const raw=String(value||'').trim(),matched=raw.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
 if(!matched)return raw;
 let hours=Number(matched[1]),minutes=Number(matched[2]);if(hours>23||minutes>59)return raw;
 if(matched[3]){if(hours>12||hours<1)return raw;hours=hours%12+(matched[3].toUpperCase()==='PM'?12:0)}
 return String(hours%12||12)+':'+String(minutes).padStart(2,'0')+' '+(hours>=12?'PM':'AM');
}
function inline(kind,id,key,value,type='text'){
 const val=String(value??''),opts=type==='status'?['Planning','In Progress','On Hold','Completed','Archived']:null;
 if(opts)return '<select class="lhe-inline-control" data-auto-kind="'+kind+'" data-auto-id="'+esc(id)+'" data-auto-key="'+key+'">'+opts.map(s=>'<option value="'+esc(s)+'"'+(s===val?' selected':'')+'>'+esc(statusFor(s))+'</option>').join('')+'</select>';
 if(kind==='meeting'&&key==='start'){
  const values=[''];for(let hour=0;hour<24;hour++)for(let minute=0;minute<60;minute+=15)values.push(String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0'));
  if(val&&!values.includes(val))values.push(val);
  return '<select class="lhe-inline-control" data-auto-kind="meeting" data-auto-id="'+esc(id)+'" data-auto-key="start" aria-label="Meeting time (12-hour clock)">'+values.map(v=>'<option value="'+esc(v)+'"'+(v===val?' selected':'')+'>'+esc(v?meetingTimeLabel(v):'Choose time')+'</option>').join('')+'</select>';
 }

 if(key==='description'||(key==='notes'&&kind==='org'))return '<textarea class="lhe-inline-control" data-auto-kind="'+esc(kind)+'" data-auto-id="'+esc(id)+'" data-auto-key="'+esc(key)+'" rows="4" aria-label="Edit '+esc(key)+'">'+esc(val)+'</textarea>';
 return '<input class="lhe-inline-control" data-auto-kind="'+esc(kind)+'" data-auto-id="'+esc(id)+'" data-auto-key="'+esc(key)+'" type="'+(type==='date'?'date':'text')+'" value="'+esc(val)+'" maxlength="'+(key==='title'?240:4000)+'" aria-label="Edit '+esc(key)+'">';
}
function inlineTrigger(kind,id,key,val,hint){
 return '<button class="lhe-inline-trigger" data-e="edit-inline" data-kind="'+esc(kind)+'" data-id="'+esc(id)+'" data-key="'+esc(key)+'">'+(val?'<span>'+esc(val)+'</span>':'<span class="lhe-row-meta">Click to add</span>')+'<span class="lhe-inline-muted">'+esc(hint||'Click to edit · Autosaves')+'</span></button>';
}
let inlineEditing=null;
function inlineView(kind,id,key,value,type='text',hint='Click to edit · Autosaves'){
 if(inlineEditing?.kind===kind&&inlineEditing.id===String(id)&&inlineEditing.key===key)
  return inline(kind,id,key,value,type);
 return inlineTrigger(kind,id,key,value,hint);
}
function tabs(){
 return '<nav class="lhe-tabs" aria-label="Initiative pages">'+[['overview','Overview'],['tasks','Tasks'],['notes','Notes & Files']].map(([k,s])=>'<button data-e="project-tab" data-tab="'+k+'" class="'+(projectTab===k?'active':'')+'">'+s+'</button>').join('')+'</nav>';
}
function header803(o){
 const title=o?.name||'Organizations',subtitle=o?(o.role||o.type||'Organization'):'Manage your organizations, initiatives and leadership commitments.';
 const summary=o?orgProjects(o.id).filter(activeProject).length+' active initiatives · '+orgTasks(o.id).filter(isOpen).length+' open tasks · '+orgEvents(o.id).filter(e=>e.date&&e.date>=today()).length+' upcoming meetings':orgs().length+' organization workspaces';
 return window.LifeHubHeadersV803?.html(o?'org:'+o.id:'space:organizations',{title,subtitle,label:o?'ORGANIZATIONS / '+o.name:'LEADERSHIP SPACE',summary})||head(o?'ORGANIZATIONS / '+o.name:'LEADERSHIP SPACE',title,subtitle);
}
function quick803(kind){return '<div class="lhe-add-row"><input class="lhe-quick-input" data-e-input="'+kind+'" aria-label="'+(kind==='org'?'Organization':'Initiative')+' name" placeholder="'+(kind==='org'?'Organization':'Initiative')+' name" maxlength="180"><button class="lhe-action" data-e="'+(kind==='org'?'org-create':'project-create')+'">Create</button></div>';}
function directory803(){
 const list=orgs(),now=today();
 const names=new Set(list.map(o=>String(o.id)));
 const upcoming=[...events().filter(e=>names.has(String(e.orgId))&&e.date>=now).map(e=>({...e,kind:'meeting'})),...tasks().filter(t=>names.has(String(t.orgId))&&isOpen(t)&&t.date).map(t=>({...t,kind:'task'}))].sort(sortDate);
 const active=list.map(o=>{
  const name=o.name||'Untitled organization',initials=name.trim().split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]).join('').toLocaleUpperCase();
  const initiatives=orgProjects(o.id).filter(activeProject).length,openTasks=orgTasks(o.id).filter(isOpen).length;
  const activity=[initiatives?initiatives+' active '+(initiatives===1?'initiative':'initiatives'):'',openTasks?openTasks+' open '+(openTasks===1?'task':'tasks'):''].filter(Boolean).join(' · ');
  return '<button type="button" class="lhe803-org-card" data-e="org-select" data-id="'+esc(o.id)+'"><span class="lhe803-org-mark" aria-hidden="true">'+esc(initials||'O')+'</span><span class="lhe803-org-name"><strong>'+esc(name)+'</strong>'+(o.role||o.type?'<span>'+esc(o.role||o.type)+'</span>':'')+'</span>'+(activity?'<span class="lhe803-org-meta">'+activity+'</span>':'')+'<span class="lhe803-org-arrow" aria-hidden="true">›</span></button>';
 }).join('');
 const commitments=upcoming.slice(0,8).map(x=>{
  const date=x.date<now?'Overdue · '+niceDate(x.date):x.date===now?'Today':niceDate(x.date);
  return '<button type="button" class="lhe-row" data-e="directory-record" data-id="'+esc(x.id)+'" data-org="'+esc(x.orgId)+'" data-kind="'+x.kind+'"><span class="lhe803-commit-kind" aria-hidden="true">'+(x.kind==='meeting'?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 3v6m8-6v6M4 11h16"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8"/><path d="m8 12 3 3 5-6"/></svg>')+'</span><span class="lhe-row-main"><span class="lhe-row-title">'+esc(x.title||'Untitled')+'</span><span class="lhe-row-meta">'+esc(orgName(x.orgId)+' · '+(x.kind==='meeting'?'Meeting':'Task'))+'</span></span><span class="lhe803-commit-date">'+esc(date)+'</span></button>';
 }).join('');
 return '<div class="lh812-title-row">'+header803(null)+'<div class="lhe803-actions"><button class="lhe-link" data-e="leave-space" aria-label="Back to All Spaces">← All Spaces</button>'+action('+ Organization','org-quick-toggle','',true)+action('Customize','header-customize')+'</div></div>'+((quickOrg||!list.length)?quick803('org'):'')+'<div class="lhe803-landing">'+section('Workspaces','',active?'<div class="lhe803-directory">'+active+'</div>':'<p class="lhe803-directory-empty">No organizations yet.</p>')+section('Due & upcoming','',commitments||'<p class="lhe803-directory-empty">No upcoming meetings or dated tasks.</p>','<button type="button" class="lhe-link" data-e="directory-calendar">Calendar</button>')+'</div>';
}
let initiativeBoardMode='board',overviewOwner='all';
function initiativeBoard(items){
 const rows=[['Planning',i=>!i.status||i.status==='Planning'],['In progress',i=>['Active','In Progress'].includes(i.status)],['Completed',i=>['Completed','Done'].includes(i.status)]];
 const remaining=items.filter(i=>!rows.some(x=>x[1](i)));if(remaining.length)rows.push(['Other',i=>remaining.includes(i)]);
 return '<div class="lh807-org-board">'+rows.map(([stage,predicate])=>{const group=items.filter(predicate);return '<section class="lh807-org-lane"><div class="lh807-org-lane-head"><strong>'+esc(stage)+'</strong><small>'+group.length+'</small></div>'+(group.length?group.map(i=>{const list=orgTasks(i.orgId).filter(t=>String(t.initiativeId||'')===String(i.id)&&t.status!=='Archived'),done=list.filter(t=>t.status==='Done').length,pct=list.length?Math.round(done/list.length*100):null;return '<button type="button" class="lh807-org-tile" data-e="project-open" data-id="'+esc(i.id)+'"><strong>'+esc(i.title||'Untitled initiative')+'</strong><small>'+esc(i.nextMilestone||i.nextAction||statusFor(i.status))+'</small>'+(pct===null?'<small>No linked tasks yet</small>':'<span class="lh807-native-progress" role="img" aria-label="'+done+' of '+list.length+' tasks completed"><i style="width:'+pct+'%"></i></span><small>'+pct+'% · '+done+' of '+list.length+' tasks</small>')+'<span>Open initiative →</span></button>'}).join(''):'<small>No initiatives in this stage.</small>')+'</section>'}).join('')+'</div>';
}
function home(o){
 const oi=orgProjects(o.id).filter(i=>activeProject(i)||['Completed','Done'].includes(i.status)),all=orgTasks(o.id).filter(isOpen).sort(sortDate),up=orgEvents(o.id).filter(e=>e.date&&e.date>=today()).sort(sortDate),docs=orgNotes(o.id).slice(0,3).map(noteRow).concat(orgResources(o.id).slice(0,3).map(resourceRow)).join('');
 const follow=t=>delegated(t)&&(t.followUp===true||t.status==='Waiting'||!!t.followUpDate);
 const groups=[['all','All',all],['mine','Mine',all.filter(t=>!delegated(t))],['delegated','Delegated',all.filter(delegated)],['followup','Needs follow-up',all.filter(follow)]];
 const focus=(groups.find(g=>g[0]===overviewOwner)||groups[0])[2].slice(0,6);
 const filter='<div class="lhe-chip-row">'+groups.map(([id,label,data])=>'<button type="button" class="lhe-chip '+(overviewOwner===id?'active':'')+'" data-e="overview-owner" data-filter="'+id+'" aria-pressed="'+String(overviewOwner===id)+'">'+esc(label)+' · '+data.length+'</button>').join('')+'</div>';
 const link=(label,p)=>'<button type="button" class="lhe-link" data-e="nav" data-page="'+p+'">'+label+'</button>';
 const meeting=up[0],meetingContent=meeting?meetingRow(meeting):empty('No upcoming meeting','','meeting-new','+ Meeting');
 const leg=arr(state.orgLegislation).filter(x=>String(x.orgId)===String(o.id)).slice(0,4);
 const legislation=legislative803(o)?section('Legislation','',leg.length?leg.map(x=>'<button type="button" class="lhe-row" data-e="import-nav" data-tab="legislation"><span class="lhe-row-main"><span class="lhe-row-title">'+esc(x.title||'Untitled bill')+'</span><span class="lhe-row-meta">'+esc(x.status||'Draft')+'</span></span><span class="lhe-row-arrow">Open →</span></button>').join(''):empty('No legislation tracked yet','Use the existing legislation register.'),'<button type="button" class="lhe-link" data-e="import-nav" data-tab="legislation">Register</button>'):section('Documents & resources','',docs||empty('No saved notes or resources',''),'<button type="button" class="lhe-link" data-e="import-nav" data-tab="library">Documents</button>');
 return '<div class="lhe803-dashboard lh807-org-overview"><div>'+section('Initiatives','',initiativeBoard(oi),link('All initiatives','allprojects'))+section('Action center','',filter+(focus.length?focus.map(taskRow).join(''):empty('No matching actions',''))+link('View all tasks','alltasks'),action('+ Task','task-quick','',true))+'</div><div>'+section('Next meeting','',meetingContent+(meeting?'<button type="button" class="lhe-action" data-e="meeting-open" data-id="'+esc(meeting.id)+'">Prepare agenda</button>':''),link('All meetings','meetings'))+legislation+'</div></div>';
}
function legislative803(o){return !!o&&(o.legislationEnabled||/senate|student government|legislativ/i.test([o.name,o.type,o.role].join(' '))||(state.orgLegislation||[]).some(r=>String(r.orgId)===String(o.id)));}
function more803(o){
 const items=[['Info & files','Organization details and resources','nav','info'],['Import & Autofill','Review and import source documents','import-nav','upload'],['Import history','Previous imports and changes','import-nav','history'],...(legislative803(o)?[['Legislation & bill writing','Draft bills and resolutions, and track legislation','import-nav','legislation']]:[]),['Appearance','Customize this organization','header-customize','']];
 return '<div class="lhe803-dashboard lh807-org-overview"><div>'+section('Organization tools','',items.map(([a,b,c,d])=>'<button class="lhe-row" data-e="'+c+'" '+(c==='nav'?'data-page': 'data-tab')+'="'+d+'"><span class="lhe-row-main"><span class="lhe-row-title">'+a+'</span><span class="lhe-row-meta">'+b+'</span></span><span class="lhe-row-arrow">Open →</span></button>').join(''))+'</div><div>'+section(o.name,'',[o.role,o.type].filter(Boolean).map(v=>'<p>'+esc(v)+'</p>').join('')+'<button type="button" class="lhe-link" data-e="nav" data-page="info">Edit organization</button><button type="button" class="lhe-link" data-e="directory">Switch organization</button>')+'</div></div>';
}
function nav803(o){
 const active=page==='project'||page==='allprojects'?'allprojects':page==='meeting'||page==='meetings'?'meetings':page==='import'&&importSection==='library'?'documents':page==='home'?'home':page==='alltasks'?'alltasks':'more';
 const tabs=[['home','Overview'],['allprojects','Initiatives'],['alltasks','Tasks'],['meetings','Meetings'],['documents','Documents'],['more','More']];
 const switcher=orgSwitch?'<div class="lhe803-switch">'+orgs().map(z=>action(z.name,'org-select',z.id)).join('')+'</div>':'';
 return '<div class="lh812-title-row">'+header803(o)+'<div class="lhe803-actions"><button class="lhe-link" data-e="leave-space" aria-label="Back to All Spaces">← All Spaces</button><button class="lhe-link" data-e="directory">All organizations</button><button class="lhe-action secondary" data-e="org-switch" aria-expanded="'+orgSwitch+'">Switch organization</button>'+action('+ Initiative','quick-initiative','',true)+action('+ Task','task-quick')+(legislative803(o)?'<button type="button" class="lhe-action secondary" data-e="import-nav" data-tab="legislation">Legislation &amp; bills</button>':'')+action('Customize','header-customize')+'</div></div>'+switcher+(quickInitiative?quick803('initiative'):'')+'<nav class="lhe803-tabs" aria-label="Organization sections">'+tabs.map(([k,label])=>'<button type="button" data-e="nav" data-page="'+k+'" class="'+(active===k?'active':'')+'" aria-current="'+(active===k?'page':'false')+'">'+label+'</button>').join('')+'</nav>';
}

function projectHome(i){
 const all=orgTasks(orgId).filter(t=>String(t.initiativeId||'')===String(i.id)&&t.status!=='Archived'),pi=all.filter(isOpen).sort(sortDate).slice(0,6),done=all.filter(t=>t.status==='Done').length,pct=all.length?Math.round(done/all.length*100):null;
 const nn=orgNotes(orgId,i.id).slice().sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||''))),rr=orgResources(orgId,i.id),last=nn[0];
 const status='<div class="lhe-status-row"><span class="lhe-badge">'+esc(statusFor(i.status))+'</span><button class="lhe-link" data-e="edit-inline" data-kind="project" data-key="status" data-id="'+esc(i.id)+'">Change status</button><span class="lhe-date">Target: '+esc(niceDate(i.targetDate))+'</span><button class="lhe-link" data-e="edit-inline" data-kind="project" data-key="targetDate" data-id="'+esc(i.id)+'">Edit date</button></div>'+(inlineEditing?.kind==='project'&&inlineEditing.id===String(i.id)&&['status','targetDate'].includes(inlineEditing.key)?inline('project',i.id,inlineEditing.key,i[inlineEditing.key]||'',inlineEditing.key==='status'?'status':'date'):'');
 const progress=pct===null?'<p>No linked tasks yet.</p>':'<strong class="lh807-org-progress-number">'+pct+'% complete</strong><span class="lh807-native-progress"><i style="width:'+pct+'%"></i></span><p>'+done+' of '+all.length+' linked tasks complete</p>';
 const next=section('Next actions','',pi.length?pi.map(taskRow).join(''):empty('No tasks linked yet',''),'<button class="lhe-link" data-e="project-tab" data-tab="tasks">All tasks →</button>');
 const update=section('Latest update','',last?noteRow(last):empty('No project updates',''),'<button class="lhe-link" data-e="note-new" data-template="Blank">+ Note</button>');
 const details=section('Progress & details','',progress+status+'<h3>Project objective</h3>'+inlineView('project',i.id,'description',i.description||'')+'<h3>Next milestone</h3>'+inlineView('project',i.id,'nextMilestone',i.nextMilestone||i.nextAction||''));
 const files=section('Notes & files','',nn.slice(0,3).map(noteRow).join('')+rr.slice(0,3).map(resourceRow).join('')||empty('No linked notes or files',''),'<button class="lhe-link" data-e="project-tab" data-tab="notes">Open →</button>');
 return (window.LifeHubArtV663?.projectHero(org(),i)||head(orgName(orgId)+' / INITIATIVES',i.title,'Initiative details'))+tabs()+'<div class="lhe803-dashboard lh807-org-overview"><div>'+next+update+(i.notes?section('Earlier initiative notes','Saved before this redesign.','<p style="white-space:pre-wrap">'+esc(i.notes)+'</p>'):'')+'</div><div>'+details+files+'</div></div><div class="lhe-save" data-lhe-sync>'+esc(syncText())+'</div>';
}

function taskGroups(data,withQuick){
 const labels=[['todo','To Do'],['progress','In Progress'],['done','Completed']];
 let body='';
 for(const [key,label] of labels){const grouped=data.filter(t=>taskGroup(t)===key);
  body+='<section class="lhe-task-group"><h2>'+label+'</h2><div class="lhe-task-count">'+grouped.length+' '+(key==='done'?'completed':'action'+(grouped.length===1?'':'s'))+'</div>'+
  (grouped.length?grouped.map(taskRow).join(''):empty('Nothing here yet',''))+'</section>';
 }
 if(withQuick)body='<div class="lhe-add-row"><input class="lhe-quick-input" data-e-input="task" placeholder="Add a task…" maxlength="240" aria-label="New task title"><button class="lhe-action" data-e="task-create">Add task</button></div>'+body;
 return body;
}
let initiativeTaskFilter='all',orgTaskSearch='';
function workspaceTaskTable(data,mode){
 const scoped=data.filter(t=>t.status!=='Archived'),filter=mode==='project'?initiativeTaskFilter:ownershipFilter,selected=scoped.filter(t=>filter==='completed'?t.status==='Done':filter==='mine'?!delegated(t):filter==='delegated'?delegated(t):true);
 const search='<input type="search" class="lhe-quick-input lh807-task-search" aria-label="Search tasks" placeholder="Search tasks or initiative…" value="'+esc(orgTaskSearch)+'" data-e-input="workspace-task-search">';
 const controls='<div class="lhe-chip-row">'+[['all','All'],['mine','Mine'],['delegated','Delegated'],['completed','Completed']].map(([id,label])=>'<button type="button" class="lhe-chip '+(filter===id?'active':'')+'" data-e="workspace-owner-filter" data-filter="'+id+'">'+label+'</button>').join('')+'</div>';
 const rows=selected.map(t=>{const done=t.status==='Done',meta=[t.initiativeId?projectName(t.initiativeId):'',t.notes||''].filter(Boolean).join(' · ');return '<article class="lhe-task-row lh807-task-table-row" data-lh807-org-task="'+esc(t.id)+'" data-search="'+esc([t.title,meta,ownership(t),t.status,t.date].join(' ').toLowerCase())+'"><button type="button" class="lhe-task-check" data-e="task-check" data-id="'+esc(t.id)+'" aria-label="'+(done?'Mark incomplete':'Complete task')+'">'+(done?'✓':'○')+'</button><button type="button" class="lhe-task-info" data-e="task-detail" data-id="'+esc(t.id)+'"><span class="lhe-row-title">'+esc(t.title||'Untitled task')+'</span><span class="lhe-row-meta">'+esc(t.initiativeId?projectName(t.initiativeId):'Organization task')+'</span></button><span class="lh807-task-owner">'+esc(ownership(t)||'Unassigned')+'</span><span class="lh807-task-due">'+esc(t.date?niceDate(t.date):'Not set')+'</span><div class="lhe-task-controls"><button type="button" class="lhe-task-status" data-e="task-cycle" data-id="'+esc(t.id)+'">'+esc(t.status||'Not Started')+'</button>'+taskFocusButton(t)+'</div></article>'}).join('');
 const quick='<div class="lhe-add-row"><input class="lhe-quick-input" data-e-input="task" placeholder="Add a task…" maxlength="240" aria-label="New task title"><button type="button" class="lhe-action" data-e="task-create">Add task</button></div>';
 return '<section class="lhe-section lh807-org-task-table"><div class="lhe-split-title"><h2 class="lhe-section-title">'+(mode==='project'?'Initiative tasks':'All organization tasks')+'</h2>'+action('+ Task','focus-task')+'</div>'+controls+search+quick+'<div class="lh807-task-columns"><span></span><span>Action</span><span>Owner</span><span>Due</span><span>Status</span></div>'+rows+(!selected.length?empty('No matching tasks',''):'')+'</section>';
}
function taskPlanningSide(data){const pending=data.filter(t=>isOpen(t)&&delegated(t));return section('Waiting on others','',pending.length?pending.slice(0,8).map(taskRow).join(''):empty('No delegated open tasks',''))+section('Planning','Select eligible tasks and use Plan work to choose work dates and durations. The deadline remains unchanged.','<button type="button" class="lhe-link" data-e="directory-calendar">Open Calendar →</button>')}
function projectTasks(i){
 const list=orgTasks(orgId).filter(t=>String(t.initiativeId||'')===String(i.id));
 return (window.LifeHubArtV663?.projectHero(org(),i)||head(orgName(orgId)+' / '+i.title,'Action items','Initiative tasks'))+tabs()+'<div class="lhe803-dashboard lh807-org-overview"><div>'+workspaceTaskTable(list,'project')+'</div><div>'+taskPlanningSide(list)+'</div></div><div class="lhe-saved-line lhe-save" data-lhe-sync>'+esc(syncText())+'</div>';
}

function noteAndResources(i){
 const nn=orgNotes(orgId,i.id),rr=orgResources(orgId,i.id),legacy=(i.notes||''),attached=nn.flatMap(n=>arr(n.attachments).map(a=>({id:a.id,title:a.name,attachment:a})));
 const allResources=[...rr,...attached];
 return (window.LifeHubArtV663?.projectHero(org(),i)||head(orgName(orgId)+' / '+i.title,'Notes & Files','Your planning, decisions and resources in one place.'))+tabs()+
 section('Your notes','Start blank or choose a template when you need structure.',
 '<div class="lhe-template-strip"><strong>START WITH</strong><button data-e="note-new" data-template="Blank">Blank note</button><button data-e="note-new" data-template="Meeting Notes">Meeting notes</button><button data-e="note-new" data-template="Decision Record">Decision record</button></div>'+
 (nn.length?nn.slice().sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||''))).map(noteRow).join(''):empty('No notes yet',''))+
 (legacy?'<div class="lhe-soft" style="margin-top:14px"><strong>Earlier project notes</strong><p style="white-space:pre-wrap">'+esc(legacy)+'</p></div>':''),
 '<button class="lhe-link" data-e="note-new" data-template="Blank">+ New note</button>')+
 section('Files & links','',(allResources.length?allResources.map(resourceRow).join(''):empty('No files or links','')))+
 '<div class="lhe-actions" style="margin-top:-16px;margin-bottom:22px"><button class="lhe-link" data-e="resource-add">+ Add link</button><button class="lhe-link" data-e="resource-upload">+ Upload file</button><button class="lhe-link" data-e="import-nav" data-tab="upload">Import & Autofill →</button></div>'+
 '<input type="file" data-lhe-file style="display:none" aria-label="Upload project file">'+
 '<div class="lhe-save" data-lhe-sync>'+esc(syncText())+'</div>';
}
function projectPage(o){
 const i=find(orgProjects(o.id),initiativeId);
 if(!i){page='home';initiativeId=null;return home(o)}
 return projectTab==='tasks'?projectTasks(i):projectTab==='notes'?noteAndResources(i):projectHome(i);
}
function allTasks(o){
 const data=orgTasks(o.id).slice().sort(sortDate);
 return '<div class="lhe803-dashboard lh807-org-overview"><div>'+workspaceTaskTable(data,'organization')+'</div><div>'+taskPlanningSide(data)+'</div></div><div class="lhe-save" data-lhe-sync>'+esc(syncText())+'</div>';
}

function meetingsPage(o){
 const all=orgEvents(o.id).slice().sort(sortDate),up=all.filter(e=>!e.date||e.date>=today()),past=all.filter(e=>e.date&&e.date<today()).reverse(),next=up[0];
 let contents=up.map(meetingRow).join('');
 if(meetingGroup){const groups=new Map();for(const e of up){const name=e.meetingSeries||'Other meetings';if(!groups.has(name))groups.set(name,[]);groups.get(name).push(e)}contents=[...groups].map(([name,list])=>'<h3>'+esc(name)+'</h3>'+list.map(meetingRow).join('')).join('')}
 const toggle='<label class="lhe-subtitle"><input type="checkbox" data-e-change="meeting-group" '+(meetingGroup?'checked':'')+'> Group by recurring series</label>';
 const upcoming=section('Upcoming meetings','',toggle+(contents||empty('No upcoming meetings','')),action('+ Meeting','meeting-new'));
 const archive=section('Previous meetings','',((showPast?past:past.slice(0,4)).map(meetingRow).join('')||empty('No past meetings yet',''))+'<button type="button" class="lhe-link" data-e="meeting-view" data-view="'+(showPast?'up':'past')+'">'+(showPast?'Show fewer':'View archive')+'</button>');
 const prep=section('Meeting preparation','',next?meetingRow(next)+'<p>'+esc(next.agenda?'Agenda saved':'No agenda saved yet')+'</p><button type="button" class="lhe-action" data-e="meeting-open" data-id="'+esc(next.id)+'">Prepare agenda</button>':empty('No upcoming meeting',''));
 const follow=orgTasks(o.id).filter(t=>t.meetingId&&isOpen(t)).sort(sortDate);
 return '<div class="lhe803-dashboard lh807-org-overview"><div>'+upcoming+archive+'</div><div>'+prep+section('Action items','',follow.length?follow.slice(0,8).map(taskRow).join(''):empty('No meeting follow-ups',''))+'</div></div>';
}

function meetingPage(o){
 const e=find(orgEvents(o.id),meetingId);
 if(!e){page='meetings';return meetingsPage(o)}
 const related=orgNotes(o.id).filter(n=>n.eventId===e.id);
 return head(o.name+' / MEETINGS',e.title,'One shared Calendar event · '+niceDate(e.date)+(e.start?' · '+meetingTimeLabel(e.start):''))+
 section('Meeting details','', '<div class="lhe-form" style="grid-template-columns:repeat(2,minmax(0,1fr))">'+
 ['title','date','start','location','meetingSeries'].map(k=>'<label>'+esc({title:'Meeting title',date:'Date',start:'Time',location:'Location',meetingSeries:'Meeting series (optional)'}[k])+inline('meeting',e.id,k,e[k]||'',k==='date'?'date':'text')+'</label>').join('')+
 '<label>Linked initiative<select class="lhe-inline-control" data-auto-kind="meeting" data-auto-id="'+esc(e.id)+'" data-auto-key="initiativeId"><option value="">No initiative</option>'+orgProjects(o.id).map(i=>'<option value="'+esc(i.id)+'"'+(i.id===e.initiativeId?' selected':'')+'>'+esc(i.title)+'</option>').join('')+'</select></label></div>')+
 '<section class="lhe-field-section"><h2>Agenda</h2><textarea class="lhe-note-body" style="min-height:135px" data-auto-kind="meeting" data-auto-id="'+esc(e.id)+'" data-auto-key="agenda" placeholder="Add the topics to discuss…">'+esc(e.agenda||'')+'</textarea></section>'+
 '<section class="lhe-field-section"><h2>Discussion & minutes</h2><textarea class="lhe-note-body" style="min-height:165px" data-auto-kind="meeting" data-auto-id="'+esc(e.id)+'" data-auto-key="notes" placeholder="What was discussed?">'+esc(e.notes||'')+'</textarea></section>'+
 '<section class="lhe-field-section"><h2>Decisions</h2><textarea class="lhe-note-body" style="min-height:120px" data-auto-kind="meeting" data-auto-id="'+esc(e.id)+'" data-auto-key="decisions" placeholder="Decisions and agreements…">'+esc(e.decisions||'')+'</textarea></section>'+
 section('Follow-up actions','Tasks created here are part of this organization and can be linked to an initiative.',
 '<div class="lhe-add-row"><input class="lhe-quick-input" data-e-input="meeting-task" placeholder="Add a follow-up task…" maxlength="240"><button class="lhe-action" data-e="meeting-followup">Add task</button></div>'+
 tasks().filter(t=>t.meetingId===e.id).map(taskRow).join('')+
 '<div style="margin:18px 0"><button class="lhe-link" data-e="note-new" data-template="Meeting Notes">+ Additional meeting note</button></div>'+
 related.map(noteRow).join(''))+
 '<section class="lhe-section"><h2 class="lhe-section-title">Linked source documents</h2><div id="lhe-import-meeting-docs" data-meeting="'+esc(e.id)+'">Loading linked sources…</div><button class="lhe-link" data-e="import-nav" data-tab="upload">+ Import meeting document</button></section>'+ 
 '<div class="lhe-save" data-lhe-sync>'+esc(syncText())+'</div>';
}
function notePage(o){
 const n=find(orgNotes(o.id),noteId);if(!n){page='home';return home(o)}
 const path=n.initiativeId?projectName(n.initiativeId):'Organization notes';
 return head(o.name+' / '+path+' / NOTES',n.title,(n.type||'Blank')+' · Changes save as you write')+
 '<div class="lhe-heading-tools" style="margin:0 0 20px"><button class="lhe-link" data-e="notes-back">← All notes</button><span class="lhe-save" data-lhe-sync>'+esc(syncText())+'</span></div>'+
 '<div class="lhe-form"><label>Note title<input data-auto-kind="note" data-auto-id="'+esc(n.id)+'" data-auto-key="title" value="'+esc(n.title||'')+'" maxlength="220"></label></div>'+
 '<div class="lhe-template-strip"><strong>INSERT TEMPLATE</strong><button data-e="note-template" data-template="Meeting Notes">Meeting notes</button><button data-e="note-template" data-template="Decision Record">Decision record</button></div>'+
 '<textarea class="lhe-note-body" data-auto-kind="note" data-auto-id="'+esc(n.id)+'" data-auto-key="body" aria-label="Note content" placeholder="Start writing…">'+esc(n.body||'')+'</textarea>'+
 section('Files & links','',(arr(n.attachments).map(a=>resourceRow({title:a.name,attachment:a})).join('')+orgResources(o.id).filter(r=>r.noteId===n.id).map(resourceRow).join(''))||empty('No attachments','Upload a document or save a link with this note.'))+
 '<div class="lhe-actions"><button class="lhe-link" data-e="note-upload">+ Upload attachment</button><button class="lhe-link" data-e="note-link-add">+ Add link</button></div>'+
 '<input type="file" data-lhe-note-file style="display:none" aria-label="Upload note attachment">'+
 '<p style="margin-top:28px"><button class="lhe-link" data-e="note-delete">Delete this note</button></p>';
}
function orgInfo(o){
 const nn=orgNotes(o.id,''),rr=orgResources(o.id,'');
 const info=[['name','Organization name'],['role','Your role'],['type','Organization type'],['website','Website'],['drive','Shared Drive'],['group','Group or chat link'],['notes','General notes']];
 return head('ORGANIZATIONS / '+o.name,'Organization info & files','')+
 section('Documents & Import','One searchable library, with AI-assisted suggestions that require review.','<div class="lhe-actions"><button class="lhe-link" data-e="import-nav" data-tab="library">Documents →</button><button class="lhe-link" data-e="import-nav" data-tab="upload">+ Import document</button><button class="lhe-link" data-e="import-nav" data-tab="history">Import history →</button></div>')+
 ((/senate|student government|legislativ/i.test([o.name,o.type,o.role].join(' '))||o.legislationEnabled)?section('Legislation tracking','Optional for Senate or legislative organizations.','<label class="lhe-switch"><input type="checkbox" data-e-change="legislation-enable" '+(o.legislationEnabled?'checked':'')+'> Enable legislation register</label>'+(o.legislationEnabled?'<button class="lhe-link" data-e="import-nav" data-tab="legislation">Open register →</button>':'')):'')+
 
 '<div class="lhe-form">'+info.map(([key,label])=>'<label>'+label+inline('org',o.id,key,o[key]||'')+'</label>').join('')+'</div>'+
 '<div style="margin:30px 0">'+section('Organization-wide notes','For information not tied to a specific initiative.',nn.map(noteRow).join('')||empty('No organization-wide notes',''),'<button class="lhe-link" data-e="note-new" data-template="Blank">+ New note</button>')+'</div>'+
 section('Organization-wide resources','Your existing website, shared drive and group link stay intact.',rr.map(resourceRow).join('')+
 [['Website',o.website],['Shared Drive',o.drive],['Group / chat',o.group]].filter(x=>x[1]).map(x=>'<div class="lhe-resource"><strong>'+esc(x[0])+'</strong>'+shownLink(x[1],'Open')+'</div>').join('')+
 (arr(o.attachments).length?arr(o.attachments).map(a=>resourceRow({title:a.name,attachment:a})).join(''):'')+
 '<div class="lhe-actions" style="margin-top:15px"><button class="lhe-link" data-e="resource-add">+ Add link</button><button class="lhe-link" data-e="resource-upload">+ Upload file</button></div><input type="file" data-lhe-file style="display:none">')+
 '<div class="lhe-save" data-lhe-sync>'+esc(syncText())+'</div>';
}
function allProjectsPage(o){
 const all=orgProjects(o.id).slice().sort((a,b)=>Number(activeProject(b))-Number(activeProject(a))),focus=focusedTasks(o.id),milestones=all.filter(i=>i.targetDate&&i.targetDate>=today()&&activeProject(i)).sort(sortDate).slice(0,6);
 const toggle='<button type="button" class="lhe-link" data-e="initiative-board-toggle">'+(initiativeBoardMode==='board'?'List view':'Board view')+'</button>';
 return section('Initiative pipeline','',initiativeBoardMode==='board'?initiativeBoard(all):all.map(projectRow).join('')||empty('No initiatives yet',''),toggle)+'<div class="lhe803-dashboard lh807-org-overview"><div>'+section('Next actions','',focus.length?focus.map(taskRow).join(''):empty('No open actions',''),'<button type="button" class="lhe-link" data-e="nav" data-page="alltasks">Tasks</button>')+'</div><div>'+section('Upcoming milestones','',milestones.length?milestones.map(projectRow).join(''):empty('No dated milestones yet',''),'<button type="button" class="lhe-link" data-e="directory-calendar">Calendar</button>')+'</div></div>';
}

function noOrgs(){
 return head('ORGANIZATIONS','Your leadership workspace','A dedicated home for the organizations you lead.')+
 empty('No organizations yet','')+
 '<div class="lhe-add-row"><input class="lhe-quick-input" data-e-input="org" aria-label="Organization name" placeholder="Organization name" maxlength="180"><button class="lhe-action" data-e="org-create">Create</button></div>';
}
function sidebar(o){
 const current=orgProjects(o.id),shown=allProjects?current:current.filter(activeProject);
 return '<aside class="lhe-rail" aria-label="Organization navigation">'+
 '<div class="lhe-rail-exit"><button type="button" class="lhe-back-spaces" data-e="leave-space" aria-label="Back to All Spaces">← All Spaces</button></div>'+
 '<div class="lhe-rail-label">ORGANIZATION</div>'+
 '<button class="lhe-org-toggle" data-e="org-switch" aria-expanded="'+(orgSwitch?'true':'false')+'"><strong>'+esc(o.name)+'</strong><span aria-hidden="true">⌄</span></button>'+
 '<p class="lhe-org-role">'+esc(o.role||o.type||'Organization')+'</p>'+
 (orgSwitch?'<div class="lhe-org-switch">'+orgs().map(z=>'<button data-e="org-select" data-id="'+esc(z.id)+'">'+esc(z.name)+(z.id===o.id?' ✓':'')+'</button>').join('')+'<button data-e="org-quick-toggle">+ New organization</button>'+(quickOrg?'<div class="lhe-add-row"><input class="lhe-quick-input" data-e-input="org" placeholder="Organization name"><button data-e="org-create">Add</button></div>':'')+'</div>':'')+
 '<div class="lhe-rail-rule"></div><nav class="lhe-nav" aria-label="Organization sections">'+
 [['home','Overview'],['alltasks','Tasks'],['meetings','Meetings']].map(([id,label])=>'<button class="'+(page===id||(page==='meeting'&&id==='meetings')?'active':'')+'" data-e="nav" data-page="'+id+'">'+label+'</button>').join('')+'</nav>'+
 '<div class="lhe-section-label"><span>CURRENT INITIATIVES</span><button data-e="quick-initiative" title="New initiative" aria-label="New initiative">+</button></div>'+
 '<nav class="lhe-initiative-list" aria-label="Initiatives">'+shown.map(i=>'<button class="lhe-initiative-item '+(page==='project'&&initiativeId===i.id?'active':'')+'" data-e="project-open" data-id="'+esc(i.id)+'">· &nbsp;'+esc(i.title)+'</button>').join('')+
 (!shown.length?'<small style="color:var(--lhe-muted);padding:9px 12px">No current initiatives</small>':'')+'</nav>'+
 '<button class="lhe-rail-link" data-e="show-projects">'+(allProjects?'Show current':'Show all')+' →</button>'+
 (quickInitiative?'<div class="lhe-add-row"><input class="lhe-quick-input" data-e-input="initiative" aria-label="Initiative name" placeholder="Initiative name" maxlength="180"><button class="lhe-action" data-e="project-create">↵</button></div><div class="lhe-inline-help">Enter to create · Esc to cancel</div>':'<button class="lhe-rail-link" data-e="quick-initiative">+ Initiative</button>')+
 '<div class="lhe-rail-tail"><button data-e="nav" data-page="info">Organization info & files</button><div class="lhe-import-links"><button data-e="import-nav" data-tab="library">Documents</button><button data-e="import-nav" data-tab="upload">Import & Autofill</button><button data-e="import-nav" data-tab="history">Import history</button>'+(o.legislationEnabled?'<button data-e="import-nav" data-tab="legislation">Legislation register</button>':'')+'</div><button data-e="appearance">Appearance</button><br><button data-e="org-quick-toggle">+ Organization</button></div>'+
 (quickOrg&&!orgSwitch?'<div class="lhe-add-row"><input class="lhe-quick-input" data-e-input="org" placeholder="Organization name"><button data-e="org-create">Create</button></div>':'')+
 '</aside>';
}
function applyWorkspaceSearch(){const q=orgTaskSearch.toLowerCase().trim();for(const n of document.querySelectorAll('[data-lh807-org-task]'))n.hidden=!!q&&!n.dataset.search.includes(q)}
function organizeNativeSubpage(host){if(page!=='meeting'&&!(page==='project'&&projectTab==='notes'))return;const inner=host.querySelector?.('.lhe-inner');if(!inner)return;const children=[...inner.children];if(page==='meeting'){const fields=children.filter(n=>n.matches('.lhe-field-section,.lhe-section')),heading=n=>n.querySelector('h2')?.textContent.trim(),left=fields.filter(n=>['Agenda','Discussion & minutes','Decisions'].includes(heading(n))),right=fields.filter(n=>!left.includes(n));if(!left.length||!right.length)return;const layout=document.createElement('div'),l=document.createElement('div'),r=document.createElement('div');layout.className='lhe803-dashboard lh807-org-overview';layout.append(l,r);fields[0].before(layout);l.append(...left);r.append(...right)}else if(page==='project'&&projectTab==='notes'){const fields=children.filter(n=>n.matches('.lhe-section')),actions=children.find(n=>n.classList.contains('lhe-actions'));if(fields.length!==2)return;const layout=document.createElement('div'),l=document.createElement('div'),r=document.createElement('div');layout.className='lhe803-dashboard lh807-org-overview';layout.append(l,r);fields[0].before(layout);l.append(fields[0]);r.append(fields[1]);if(actions)r.append(actions)}}
function render(){
 if(!live())return;
 const host=document.getElementById('spaceBody');if(!host)return;
 host.classList.remove('lhorg-root','lhe-menu-open');host.classList.add('lhe-root','lhe803-root');
 const o=org();if(!o)page='directory';setTheme();
 const directory=page==='directory';
 let contents=directory?directory803():page==='more'?more803(o):page==='import'?'<div id="lhe-import-root" class="lhe-import-root" aria-live="polite">Loading import workspace…</div>':page==='project'?projectPage(o):page==='alltasks'?allTasks(o):page==='meetings'?meetingsPage(o):page==='meeting'?meetingPage(o):page==='note'?notePage(o):page==='info'?orgInfo(o):page==='allprojects'?allProjectsPage(o):home(o);
 host.innerHTML='<div class="lhe-layout lhe803-layout"><div class="lhe-work"><div class="lhe-inner">'+(directory?'':nav803(o))+contents+'<div class="lhe-undo-row"><button type="button" class="lhe-link" data-e="undo-last" data-lhe-undo '+(!lastEdit?'hidden':'')+'>↶ Undo last edit</button><button type="button" class="lhe-link" data-e="retry-sync" data-lhe-retry hidden>Retry cloud sync</button></div></div></div></div>';
 if(directory)window.LifeHubWorkspaceWidgetsV807?.mountLandingCover?.(host,'organizations');
 organizeNativeSubpage(host);applyWorkspaceSearch();host.onclick=onClick;host.onchange=onChange;host.oninput=onInput;host.onfocusout=onBlur;host.onkeydown=onKey;
 if(!directory&&page==='import')window.LifeHubOrgImportV660?.mount({orgId,initiativeId,meetingId});
 if(!directory&&page==='meeting')window.LifeHubOrgImportV660?.mountMeeting({orgId,meetingId});
 window.LifeHubWorkspaceWidgetsV807?.mountOrgWidgets?.(host,page,projectTab,importSection,orgId);
 if(!savePoll&&typeof setInterval==='function')savePoll=setInterval(updateSync,2500);
}

function navigate(next){
 if(next==='documents'){openImport('library');return;}page=next;mobileMenu=false;inlineEditing=null;quickTask=false;quickInitiative=false;orgSwitch=false;render();
}
function leaveOrganizations(){
 if(!live())return false;
 // Honor any pending inline autosaves before removing the Organizations view.
 for(const input of [...changeTimer.keys()])if(input&&input.isConnected!==false)flushField(input,false);
 // Delegate to the existing global Spaces back navigation, including its save behavior.
 const back=document.getElementById('backSpaces');
 if(back&&typeof back.click==='function'){back.click();return true}
 // Fallback if the global shell changes: show the Spaces overview without reload.
 selectedSpace=null;
 if(state.settings)state.settings.selectedSpace=null;
 save();
 if(typeof renderSpaces==='function')renderSpaces();
 return true;
}
function openImport(tab,context={}){
 importSection=tab||'library';page='import';mobileMenu=false;inlineEditing=null;
 window.LifeHubOrgImportV660?.navigate(tab||'library',context);
 render();
}
function selectOrg(id){
 orgTaskSearch='';overviewOwner='all';ownershipFilter='all';initiativeTaskFilter='all';
 if(!find(orgs(),id))return false;
 orgId=id;quickInitiative=false;quickOrg=false;initiativeId=null;meetingId=null;noteId=null;projectTab='overview';page='home';orgSwitch=false;allProjects=false;mobileMenu=false;inlineEditing=null;render();return true;
}
function selectProject(id,tab='overview'){
 orgTaskSearch='';initiativeTaskFilter='all';
 if(!orgProjects(orgId).some(i=>String(i.id)===String(id)))return false;
 initiativeId=id;projectTab=tab;page='project';mobileMenu=false;inlineEditing=null;render();return true;
}
function quickCreateFromInput(type){
 const input=document.querySelector('[data-e-input="'+type+'"]');const val=input?.value.trim();if(!val)return;
 try{
  if(type==='initiative'){const project=createProject(val,orgId);quickInitiative=false;selectProject(project.id)}
  if(type==='task'){createTask(val,orgId,page==='project'?initiativeId:'');render()}
  if(type==='meeting-task'){const t=createTask(val,orgId,find(events(),meetingId)?.initiativeId||'');t.meetingId=meetingId;persist();render()}
  if(type==='org'){const item={id:uid(),name:val.slice(0,180),type:'Organization',role:'',website:'',drive:'',group:'',notes:''};state.orgs.push(item);persist();quickOrg=false;selectOrg(item.id)}
 }catch(e){alert(e.message)}
}
function flushField(input,rebuild=false){
 if(!input?.dataset?.autoKind)return;
 if(changeTimer.has(input)){clearTimeout(changeTimer.get(input));changeTimer.delete(input)}
 const kind=input.dataset.autoKind,id=input.dataset.autoId,key=input.dataset.autoKey;
 try{updateRecord(kind,id,key,input.value)}catch(e){input.setCustomValidity?.(e.message);input.reportValidity?.();updateSync();return}
 input.setCustomValidity?.('');if(rebuild){inlineEditing=null;render()}
}
function onInput(e){
 if(e.target.matches('[data-e-input="workspace-task-search"]')){orgTaskSearch=e.target.value;applyWorkspaceSearch();return}
 const el=e.target;
 if(el.matches?.('[data-auto-kind]')){
  el.setCustomValidity?.('');if(changeTimer.has(el))clearTimeout(changeTimer.get(el));
  changeTimer.set(el,setTimeout(()=>flushField(el,false),750));
  const status=document.querySelectorAll('[data-lhe-sync]');status.forEach(n=>n.textContent='Editing · Autosaving…');
 }
 if(el.matches?.('[data-e-input="initiative"]')&&e.inputType==='insertLineBreak')quickCreateFromInput('initiative');
}
function onBlur(e){if(e.target.matches?.('[data-auto-kind]'))flushField(e.target,false)}
function onChange(e){
 const el=e.target;
 if(el.matches?.('[data-auto-kind]')){flushField(el,['status','date','targetDate','initiativeId'].includes(el.dataset.autoKey));return}
 if(el.dataset.eChange==='meeting-group'){meetingGroup=!!el.checked;render()}
 if(el.dataset.eChange==='legislation-enable'){const o=org();if(o){o.legislationEnabled=!!el.checked;persist();render()}}
}
function onKey(e){
 const el=e.target;
 if(el.matches?.('[data-auto-kind]')&&e.key==='Escape'){if(changeTimer.has(el)){clearTimeout(changeTimer.get(el));changeTimer.delete(el)}inlineEditing=null;render();return}
 if(el.matches?.('[data-auto-kind]')&&e.key==='Enter'&&el.tagName!=='TEXTAREA'){e.preventDefault();flushField(el,true);return}
 if(el.matches?.('[data-e-input]')&&e.key==='Enter'){e.preventDefault();const type=el.dataset.eInput;if(type==='initiative')quickCreateFromInput('initiative');else if(type==='task')quickCreateFromInput('task');else if(type==='org')quickCreateFromInput('org');else if(type==='meeting-task')quickCreateFromInput('meeting-task')}
 if(el.matches?.('[data-e-input="initiative"]')&&e.key==='Escape'){quickInitiative=false;render()}
}
function onClick(e){
 const el=e.target.closest?.('[data-e]');if(!el)return;
 const act=el.dataset.e,id=el.dataset.id;
 if(act==='directory'){orgId=null;page='directory';quickOrg=false;quickInitiative=false;orgSwitch=false;render();return}
 if(act==='directory-calendar'){setView('calendar');return}
 if(act==='directory-record'){if(!selectOrg(el.dataset.org))return;if(el.dataset.kind==='meeting'){meetingId=id;navigate('meeting')}else taskEditor(id);return}
 if(act==='initiative-board-toggle'){initiativeBoardMode=initiativeBoardMode==='board'?'list':'board';render();return}
 if(act==='overview-owner'){overviewOwner=['all','mine','delegated','followup'].includes(el.dataset.filter)?el.dataset.filter:'all';render();return}
 if(act==='workspace-owner-filter'){const filter=['all','mine','delegated','completed'].includes(el.dataset.filter)?el.dataset.filter:'all';if(page==='project')initiativeTaskFilter=filter;else ownershipFilter=filter;render();return}
 if(act==='owner-filter'){ownershipFilter=['mine','delegated','all'].includes(el.dataset.filter)?el.dataset.filter:'mine';render();return}
 if(act==='task-quick'){navigate('alltasks');document.querySelector('[data-e-input="task"]')?.focus();return}
 if(act==='header-customize'){const key=page==='directory'?'space:organizations':'org:'+orgId;if(window.LifeHubWorkspaceWidgetsV807?.openWidgetCustomizer?.('organizations',key))return;window.LifeHubHeadersV803?.open(key);return}
 if(act==='leave-space'){leaveOrganizations();return}
 if(act==='mobile-open'){mobileMenu=true;document.getElementById('spaceBody')?.classList.add('lhe-menu-open');return}
 if(act==='mobile-close'){mobileMenu=false;document.getElementById('spaceBody')?.classList.remove('lhe-menu-open');return}
 if(act==='org-switch'){orgSwitch=!orgSwitch;render();return}
 if(act==='org-select'){selectOrg(id);return}
 if(act==='nav'){navigate(el.dataset.page);return}
 if(act==='project-open'){selectProject(id);return}
 if(act==='project-tab'){projectTab=el.dataset.tab;inlineEditing=null;render();return}
 if(act==='show-projects'){allProjects=!allProjects;page='allprojects';render();return}
 if(act==='quick-initiative'){quickInitiative=!quickInitiative;render();document.querySelector('[data-e-input="initiative"]')?.focus();return}
 if(act==='project-create'){quickCreateFromInput('initiative');return}
 if(act==='task-create'){quickCreateFromInput('task');return}
 if(act==='meeting-followup'){quickCreateFromInput('meeting-task');return}
 if(act==='focus-task'){document.querySelector('[data-e-input="task"]')?.focus();return}
 if(act==='project-new-task'){projectTab='tasks';inlineEditing=null;render();document.querySelector('[data-e-input="task"]')?.focus();return}
 if(act==='task-check'){const t=find(orgTasks(orgId),id);if(t){taskStatus(t,t.status==='Done'?'Not Started':'Done');render()}return}
 if(act==='task-cycle'){const t=find(orgTasks(orgId),id);if(t){taskStatus(t,taskGroup(t)==='todo'?'In Progress':taskGroup(t)==='progress'?'Done':'Not Started');render()}return}
 if(act==='task-detail'){taskEditor(id);return}
 if(act==='org-task-focus'){const t=find(orgTasks(orgId),id);if(t)window.LifeHubTodayV734?.startFocusForTask?.({...t,_taskSource:'orgTask'});return}
 if(act==='meeting-new'){meetingQuickEditor();return}
 if(act==='meeting-open'){meetingId=id;navigate('meeting');return}
 if(act==='meeting-view'){showPast=el.dataset.view==='past';render();return}
 if(act==='note-new'){const n=createNote({orgId,initiativeId:page==='project'?initiativeId:'',eventId:page==='meeting'?meetingId:'',type:el.dataset.template||'Blank'});noteId=n.id;navigate('note');return}
 if(act==='note-open'){noteId=id;navigate('note');return}
 if(act==='notes-back'){if(find(notes(),noteId)?.initiativeId)selectProject(find(notes(),noteId).initiativeId,'notes');else navigate('info');return}
 if(act==='note-template'){const n=find(orgNotes(orgId),noteId);if(n){const type=el.dataset.template;const chunks={ 'Meeting Notes':'Agenda\n\nAttendees\n\nDiscussion\n\nDecisions\n\nAction Items\n','Decision Record':'Decision\n\nContext\n\nReasoning\n\nApproved by\n\nNext steps\n'};if(chunks[type]){updateRecord('note',n.id,'body',(n.body||'')+'\n'+chunks[type]);render()}}return}
 if(act==='note-delete'){const n=find(orgNotes(orgId),noteId);if(n&&confirm('Delete this note? Uploaded files are kept privately until removed.')){state.orgNotes=notes().filter(x=>x.id!==n.id);persist();if(n.initiativeId)selectProject(n.initiativeId,'notes');else navigate('info')}return}
 if(act==='edit-inline'){inlineEditing={kind:el.dataset.kind,id:String(id),key:el.dataset.key};render();document.querySelector('[data-auto-kind="'+el.dataset.kind+'"][data-auto-key="'+el.dataset.key+'"]')?.focus();return}
 if(act==='undo-last'){undoLast();return}
 if(act==='retry-sync'){retryCloud();return}
 if(act==='import-nav'){openImport(el.dataset.tab,{initiativeId:page==='project'?initiativeId:'',eventId:page==='meeting'?meetingId:''});return}
 if(act==='appearance'){if(window.LifeHubHeadersV803){window.LifeHubHeadersV803.open('org:'+orgId);return}if(window.LifeHubArtV663){window.LifeHubArtV663.openAppearance(orgId);return}appearanceEditor();return}
 if(act==='org-quick-toggle'){quickOrg=!quickOrg;orgSwitch=false;render();return}
 if(act==='org-create'){quickCreateFromInput('org');return}
 if(act==='resource-add'||act==='note-link-add'){resourceLinkEditor();return}
 if(act==='resource-upload'){document.querySelector('[data-lhe-file]')?.click();return}
 if(act==='note-upload'){document.querySelector('[data-lhe-note-file]')?.click();return}
}
function closeOverlay(){
 const el=document.getElementById('lhe-overlay');if(!el)return;
 el.querySelectorAll('[data-auto-kind]').forEach(i=>flushField(i,false));
 el.remove();render();
}
function drawer(title,subtitle,body,footer=''){
 document.getElementById('lhe-overlay')?.remove();
 const el=document.createElement('div');el.id='lhe-overlay';el.style.setProperty('--lhe-accent',orgAccent(org()));el.style.setProperty('--lhe-on-accent',contrast(orgAccent(org())));
 el.innerHTML='<div class="lhe-shade" data-close></div><aside class="lhe-drawer" role="dialog" aria-modal="true" aria-labelledby="lhe-dialog-title" tabindex="-1"><header class="lhe-drawer-head"><div><small>'+esc(subtitle)+'</small><h2 id="lhe-dialog-title">'+esc(title)+'</h2></div><button class="lhe-close" data-close aria-label="Close">×</button></header><div class="lhe-drawer-body">'+body+'</div><footer class="lhe-drawer-foot"><span class="lhe-sticky-status" data-lhe-sync>'+esc(syncText())+'</span><button type="button" class="lhe-link" data-lhe-undo '+(!lastEdit?'hidden':'')+'>↶ Undo</button><button type="button" class="lhe-link" data-lhe-retry hidden>Retry sync</button>'+footer+'</footer></aside>';
 document.body.appendChild(el);el.querySelectorAll('[data-close]').forEach(n=>n.onclick=closeOverlay);
 el.querySelector('[data-lhe-undo]').onclick=undoLast;
 el.querySelector('[data-lhe-retry]').onclick=retryCloud;
 el.oninput=e=>onInput(e);el.onfocusout=e=>onBlur(e);el.onchange=e=>onChange(e);
 el.onkeydown=e=>{if(e.key==='Escape'&&!e.target.matches('[data-auto-kind]')){closeOverlay();return}onKey(e)};
 el.querySelector('aside')?.focus();return el;
}
function taskEditor(id){
 const t=find(orgTasks(orgId),id);if(!t)return;
 const projectOpts='<option value="">Other responsibilities</option>'+orgProjects(orgId).map(i=>'<option value="'+esc(i.id)+'"'+(i.id===t.initiativeId?' selected':'')+'>'+esc(i.title)+'</option>').join('');
 const statusOpts=['Not Started','In Progress','Waiting','Done'],priority=['Must','Should','Could'];
 const field=(name,k,input)=>'<label>'+name+input+'</label>';
 const input=(key,type='text')=>'<input data-auto-kind="task" data-auto-id="'+esc(t.id)+'" data-auto-key="'+key+'" type="'+type+'" value="'+esc(t[key]||'')+'">';
 const options=(key,items)=>'<select data-auto-kind="task" data-auto-id="'+esc(t.id)+'" data-auto-key="'+key+'">'+items.map(x=>'<option'+(x===t[key]?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select>';
 const body='<div class="lhe-form">'+
 field('Task title','title',input('title'))+
 field('Status','status',options('status',statusOpts))+
 field('Assigned to (name or Me)','assignee',input('assignee'))+
 field('Due date','date',input('date','date'))+
 field('Priority','priority',options('priority',priority))+
 field('Initiative','initiativeId','<select data-auto-kind="task" data-auto-id="'+esc(t.id)+'" data-auto-key="initiativeId">'+projectOpts+'</select>')+
 field('Follow up on (optional)','followUpDate',input('followUpDate','date'))+
 field('Description','notes','<textarea data-auto-kind="task" data-auto-id="'+esc(t.id)+'" data-auto-key="notes">'+esc(t.notes||'')+'</textarea>')+
 field('Reference link','link',input('link'))+
 '</div><div class="lhe-label">Subtasks</div><div id="lhe-checklist">'+arr(t.checklist).map((item,i)=>'<div class="lhe-resource"><label><input type="checkbox" data-check-index="'+i+'" '+(item.done?'checked':'')+'> '+esc(item.text||item.title||'Subtask')+'</label><button class="lhe-link" data-remove-check="'+i+'">Remove</button></div>').join('')+
 '</div><div class="lhe-add-row"><input class="lhe-quick-input" data-subtask-text placeholder="Add a subtask" maxlength="240"><button class="lhe-action secondary" data-check-add>Add</button></div><p class="lhe-hint">Also appears in Today and Calendar.</p>';
 const el=drawer(t.title||'Task details','Task details · Autosave',body);
 const rerender=()=>{const current=find(tasks(),id);if(current){el.remove();taskEditor(id)}};
 el.querySelectorAll('[data-check-index]').forEach(input=>input.onchange=()=>{
  const obj=find(tasks(),id),item=obj?.checklist?.[Number(input.dataset.checkIndex)];if(item){item.done=input.checked;persist();}
 });
 el.querySelectorAll('[data-remove-check]').forEach(b=>b.onclick=()=>{
  const obj=find(tasks(),id);if(obj){obj.checklist.splice(Number(b.dataset.removeCheck),1);persist();rerender()}
 });
 const addSub=()=>{const input=el.querySelector('[data-subtask-text]'),value=input?.value.trim();if(!value)return;const obj=find(tasks(),id);if(obj){if(!Array.isArray(obj.checklist))obj.checklist=[];obj.checklist.push({id:uid(),text:value,done:false});persist();rerender()}};
 el.querySelector('[data-check-add]').onclick=addSub;
 el.querySelector('[data-subtask-text]').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addSub()}};
}
function meetingQuickEditor(){
 const body='<form id="lhe-meeting-form" class="lhe-form"><label>Meeting title<input name="title" maxlength="240" placeholder="Committee meeting" required></label><label>Date<input name="date" type="date"></label><label>Time (optional)<input name="start" type="time"></label><label>Meeting series (optional)<input name="series" placeholder="Committee meetings"></label><label>Linked initiative (optional)<select name="initiativeId"><option value="">None</option>'+orgProjects(orgId).map(i=>'<option value="'+esc(i.id)+'"'+(page==='project'&&i.id===initiativeId?' selected':'')+'>'+esc(i.title)+'</option>').join('')+'</select></label></form>';
 const el=drawer('New meeting','Calendar-linked event',body,'<button class="lhe-action" data-meeting-save>Create meeting</button>');
 el.querySelector('[data-meeting-save]').onclick=()=>{
  const form=el.querySelector('form');if(!form.reportValidity())return;
  const data=Object.fromEntries(new FormData(form).entries());
  try{const ev=createMeeting({...data,orgId});el.remove();meetingId=ev.id;navigate('meeting')}catch(err){alert(err.message)}
 };
}
function resourceLinkEditor(){
 const isNote=page==='note',n=isNote?find(notes(),noteId):null,forProject=page==='project'?initiativeId:n?.initiativeId||'';
 const body='<form class="lhe-form" id="lhe-resource-form"><label>Link name<input name="title" placeholder="Meeting agenda, Drive folder…" required maxlength="200"></label><label>HTTPS link<input name="url" type="url" placeholder="https://…" required></label></form>';
 const el=drawer('Add a link','Project resources',body,'<button class="lhe-action" data-resource-save>Add link</button>');
 el.querySelector('[data-resource-save]').onclick=()=>{
  const form=el.querySelector('form');if(!form.reportValidity())return;
  const d=Object.fromEntries(new FormData(form).entries());if(!safeUrl(d.url)){alert('Use a valid HTTPS link');return}
  ensureCollections('resource');state.orgResources.push({id:uid(),orgId,initiativeId:forProject,noteId:n?.id||'',title:d.title.trim().slice(0,200),url:d.url,createdAt:new Date().toISOString()});persist();el.remove();render();
 };
}
async function upload(file,forNote=false){
 if(!file)return;
 const n=forNote?find(notes(),noteId):null,projectId=page==='project'?initiativeId:n?.initiativeId||'';
 const fd=new FormData();fd.append('file',file,file.name);fd.append('ownerKind',forNote?'org-note':'org-resource');fd.append('ownerId',forNote?n?.id||orgId:orgId);
 const status=document.querySelectorAll('[data-lhe-sync]');status.forEach(el=>el.textContent='Uploading file…');
 try{
  const res=await fetch('/api/files/upload',{method:'POST',body:fd,cache:'no-store'});
  const data=await res.json();if(!res.ok||!data.attachment?.key)throw Error(data.error||'Upload failed');
  if(forNote&&n){if(!Array.isArray(n.attachments))n.attachments=[];n.attachments.push(data.attachment)}
  else{ensureCollections('resource');state.orgResources.push({id:uid(),orgId,initiativeId:projectId,title:file.name,attachment:data.attachment,createdAt:new Date().toISOString()})}
  persist();render();
 }catch(error){alert('File not saved: '+error.message);updateSync()}
}
function appearanceEditor(){
 const o=org(),g=hex(state.settings?.appearance?.accent,'#8b72a4'),sp=state.settings?.orgEditorialV654?.accent||'',oc=o?.accent||'';
 const row=(scope,name,value,inherited)=>'<div class="lhe-label">'+name+'</div>'+
 '<label class="lhe-hint"><input type="checkbox" data-color-inherit="'+scope+'" '+(inherited?'checked':'')+'> '+(scope==='org'?'Inherit Organizations color':'Inherit global color')+'</label>'+
 '<div class="lhe-color-row"><input type="color" data-color-scope="'+scope+'" value="'+esc(hex(value,g))+'" aria-label="'+name+' color picker"><input type="text" data-color-hex="'+scope+'" value="'+esc(value||g)+'" maxlength="7" placeholder="#8B72A4"></div>';
 const body='<p class="lhe-hint">Global colors may affect other Spaces. Space and organization overrides are local.</p>'+
 '<div class="lhe-form"><div class="lhe-label">GLOBAL ACCENT</div><div class="lhe-color-row"><input type="color" data-color-scope="global" value="'+esc(g)+'" aria-label="Global accent picker"><input type="text" data-color-hex="global" value="'+esc(g)+'" maxlength="7"></div>'+
 row('space','ORGANIZATIONS SPACE',sp||g,!sp)+
 (o?row('org',o.name.toUpperCase(),oc||sp||g,!oc):'')+'</div>'+
 '<div class="lhe-soft" style="margin-top:26px"><strong>Live preview</strong><div data-color-preview style="border-left:4px solid '+esc(orgAccent(o))+';padding:5px 10px">'+esc(o?.name||'Organizations')+' · Overview / Tasks / Notes</div></div>'+
 '<p class="lhe-hint">Colors autosave. Select Inherit to reset an override.</p>';
 const el=drawer('Make it yours','Appearance settings',body,'<button class="lhe-action secondary" data-reset-org>Reset organization override</button>');
 function updateColor(scope,value){
  if(!validHex(value))return false;
  if(scope==='global'){state.settings.appearance=state.settings.appearance||{};state.settings.appearance.accent=value}
  if(scope==='space'){state.settings.orgEditorialV654=state.settings.orgEditorialV654||{};state.settings.orgEditorialV654.accent=value}
  if(scope==='org'&&o)o.accent=value;
  persist();setTheme();el.querySelector('[data-color-preview]')?.style.setProperty('border-left-color',orgAccent(o));render();return true;
 }
 el.querySelectorAll('[data-color-scope]').forEach(input=>input.onchange=()=>{
  const scope=input.dataset.colorScope,hexInput=el.querySelector('[data-color-hex="'+scope+'"]');if(hexInput)hexInput.value=input.value;
  updateColor(scope,input.value);
 });
 el.querySelectorAll('[data-color-hex]').forEach(input=>input.onchange=()=>{
  if(updateColor(input.dataset.colorHex,input.value)){const picker=el.querySelector('[data-color-scope="'+input.dataset.colorHex+'"]');if(picker)picker.value=input.value;}
  else{input.setCustomValidity('Enter a six-digit HEX color');input.reportValidity()}
 });
 el.querySelectorAll('[data-color-inherit]').forEach(input=>input.onchange=()=>{
  const scope=input.dataset.colorInherit;
  if(input.checked){
   if(scope==='space'){state.settings.orgEditorialV654=state.settings.orgEditorialV654||{};delete state.settings.orgEditorialV654.accent}
   if(scope==='org'&&o)delete o.accent;
   persist();setTheme();render();
  }else{
   const val=orgAccent(o);updateColor(scope,val);
  }
 });
 el.querySelector('[data-reset-org]').onclick=()=>{if(o){delete o.accent;persist();setTheme();render();el.querySelector('[data-color-inherit="org"]').checked=true}};
}
const originalRender=typeof renderOrganizations==='function'?renderOrganizations:null;
if(originalRender)renderOrganizations=render;
window.renderOrganizations=render;
const openSpace803=window.openLifeHubSpace;window.openLifeHubSpace=function(id){if(String(id).toLowerCase()==='organizations'){page='directory';orgId=null;orgSwitch=false;quickOrg=false;quickInitiative=false;}return openSpace803.apply(this,arguments)};
window.LifeHubOrgActiveIdV663=()=>orgId;
window.LifeHubOrganizationsV654={render,openImport,leaveOrganizations,selectOrg,selectProject,createProject,createTask,createMeeting,createNote,updateRecord,taskStatus,undoLast,focusedTasks,orgTasks,orgEvents,orgProjects,orgNotes,orgResources,orgAccent,contrast,syncText};
document.addEventListener('change',e=>{
 if(e.target.matches?.('[data-lhe-file]')){const file=e.target.files?.[0];if(file)upload(file,false)}
 if(e.target.matches?.('[data-lhe-note-file]')){const file=e.target.files?.[0];if(file)upload(file,true)}
});
if(live())render();
})();
