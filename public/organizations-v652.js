/* Organizations v652 - Figma Command Center + organization workspace.
 * Reuses the existing state.orgs, state.orgTasks and state.events collections.
 * No sample/illustrative records are seeded into a signed-in account.
 */
(()=>{
"use strict";
if(window.LifeHubOrganizationsV652)return;
const TABS=[["overview","Overview"],["organizations","Organizations"],["tasks","My tasks"],["meetings","Meetings & events"],["resources","Resources"]];
const DETAIL=[["overview","Overview"],["tasks","Tasks"],["meetings","Meetings & events"],["initiatives","Initiatives"],["resources","Resources"]];
const DEFAULT={accent:"#8d72b2",surface:"#f8f6f3",card:"#ffffff",density:"comfortable",orgLayout:"cards",showMetrics:true};
let tab="overview",detailTab="overview",query="",showArchived=false;
const esc=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const list=value=>Array.isArray(value)?value:[];
const live=()=>typeof view!=="undefined"&&view==="spaces"&&typeof selectedSpace!=="undefined"&&selectedSpace==="organizations";
const orgs=()=>list(state.orgs),tasks=()=>list(state.orgTasks),events=()=>list(state.events),initiatives=()=>list(state.orgInitiatives);
const settings=()=>({...DEFAULT,...(state.settings?.orgVisualV652||{})});
const hex=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(String(value||""))?value:fallback;
const isOpen=task=>!["Done","Archived"].includes(task.status);
const upcoming=event=>!event.date||event.date>=new Date().toLocaleDateString("en-CA",{year:"numeric",month:"2-digit",day:"2-digit"});
const byDate=(a,b)=>String(a.date||"9999").localeCompare(String(b.date||"9999"));
const nameFor=id=>orgs().find(o=>String(o.id)===String(id))?.name||"Unassigned organization";
const getOrg=()=>orgs().find(o=>String(o.id)===String(orgId))||null;
const forOrg=id=>tasks().filter(t=>String(t.orgId)===String(id));
const meetingsFor=id=>events().filter(e=>String(e.orgId)===String(id));
const initiativesFor=id=>initiatives().filter(i=>String(i.orgId)===String(id)&&(showArchived||i.status!=="Archived"));
const safeUrl=url=>/^https:\/\//i.test(String(url||"").trim())?String(url).trim():"";
const link=(value,label)=>safeUrl(value)?"<a class='lhorg-link' target='_blank' rel='noopener noreferrer' href='"+esc(safeUrl(value))+"'>"+esc(label)+" <span aria-hidden='true'>↗</span></a>":"";
const dateText=d=>d&&/^\d{4}-\d{2}-\d{2}$/.test(d)?new Date(d+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}):"No date set";
const button=(label,action,id="",kind="soft")=>"<button class='lhorg-btn "+kind+"' type='button' data-lhorg-action='"+esc(action)+"'"+(id?" data-lhorg-id='"+esc(id)+"'":"")+">"+esc(label)+"</button>";
const empty=(title,description,action="",label="")=>"<div class='lhorg-empty'><strong>"+esc(title)+"</strong><p>"+esc(description)+"</p>"+(action?button(label,action,"","soft"):"")+"</div>";
function metrics(items){if(!settings().showMetrics)return"";return"<section class='lhorg-metrics' aria-label='Organization metrics'>"+items.map(([label,value])=>"<div class='lhorg-metric'><small>"+esc(label)+"</small><strong>"+esc(value)+"</strong></div>").join("")+"</section>"}
function navigation(items,active){return"<nav class='lhorg-tabs' aria-label='Organizations sections'>"+items.map(([key,label])=>"<button type='button' class='"+(key===active?"active":"")+"' data-lhorg-tab='"+esc(key)+"' aria-current='"+(key===active?"page":"false")+"'>"+esc(label)+"</button>").join("")+"</nav>"}
function orgCard(o){
 const count=forOrg(o.id).filter(isOpen).length;
 return"<button type='button' class='lhorg-org-card' data-lhorg-open='"+esc(o.id)+"'><span class='lhorg-type'>"+esc(o.type||"Organization")+"</span><strong>"+esc(o.name||"Unnamed organization")+"</strong><span class='lhorg-role'>"+esc(o.role||"Role not recorded")+"</span><span class='lhorg-card-foot'>"+count+" open task"+(count===1?"":"s")+" <b>Open workspace →</b></span></button>"
}
function taskRow(task){
 return"<article class='lhorg-task-row'><button type='button' class='lhorg-check "+(task.status==="Done"?"done":"")+"' data-lhorg-done='"+esc(task.id)+"' aria-label='"+(task.status==="Done"?"Mark task incomplete":"Mark task complete")+"'>"+(task.status==="Done"?"✓":"○")+"</button><button type='button' class='lhorg-task-info' data-lhorg-edit-task='"+esc(task.id)+"'><strong>"+esc(task.title||"Untitled task")+"</strong><small>"+esc(nameFor(task.orgId))+" · "+esc(dateText(task.date))+" · "+esc(task.status||"Not Started")+"</small></button><span class='lhorg-priority'>"+esc(task.priority||"Should")+"</span></article>"
}
function meetingRow(event){
 return"<button type='button' class='lhorg-item-row' data-lhorg-edit-event='"+esc(event.id)+"'><span class='lhorg-item-main'><strong>"+esc(event.title||"Untitled event")+"</strong><small>"+esc(nameFor(event.orgId))+" · "+esc(dateText(event.date))+(event.start?" · "+esc(event.start):"")+(event.location?" · "+esc(event.location):"")+"</small></span><span>Open →</span></button>"
}
function initiativeRow(item){
 const count=tasks().filter(t=>t.initiativeId===item.id).length;
 return"<button type='button' class='lhorg-initiative' data-lhorg-edit-initiative='"+esc(item.id)+"'><span class='lhorg-initiative-top'><strong>"+esc(item.title||"Untitled initiative")+"</strong><em>"+esc(item.status||"Planning")+"</em></span><span class='lhorg-initiative-desc'>"+esc(item.description||"No description added")+"</span><span class='lhorg-initiative-bottom'>"+Math.min(100,Math.max(0,Number(item.progress)||0))+"% progress · "+count+" linked task"+(count===1?"":"s")+" · "+esc(item.targetDate?dateText(item.targetDate):"No target date")+"</span><span class='lhorg-progress'><span style='width:"+Math.min(100,Math.max(0,Number(item.progress)||0))+"%'></span></span></button>"
}
function resourceRows(o){
 const rows=[["Website",o.website],["Shared Drive",o.drive],["Group / chat",o.group]];
 return rows.map(([name,url])=>"<div class='lhorg-resource'><strong>"+esc(name)+"</strong>"+(link(url,"Open "+name)||"<span class='lhorg-muted'>Not added</span>")+"</div>").join("")
}
function overview(){
 const all=orgs(),open=tasks().filter(isOpen).slice().sort(byDate),upcomingEvents=events().filter(e=>!!e.orgId&&upcoming(e)).slice().sort(byDate);
 return metrics([["ORGANIZATIONS",all.length],["OPEN COMMITMENTS",tasks().filter(isOpen).length],["UPCOMING EVENTS",upcomingEvents.length],["ACTIVE INITIATIVES",initiatives().filter(i=>!["Completed","Archived"].includes(i.status)).length]])+
 "<div class='lhorg-heading'><div><h2>My organizations</h2><p>Each organization has its own work, meetings and reference library.</p></div>"+button("View all","tab-organizations")+"</div>"+
 (all.length?"<section class='lhorg-org-grid'>"+all.slice(0,6).map(orgCard).join("")+"</section>":empty("No organizations yet","Create an organization to start keeping leadership work in one place.","new-org","Add organization"))+
 "<div class='lhorg-two'><section class='lhorg-panel'><h2>Your organization commitments</h2><p class='lhorg-muted'>Across your saved organizations, with the original task status and due dates.</p>"+(open.length?open.slice(0,5).map(taskRow).join(""):empty("No open tasks","Create a task in an organization when you have your next action."))+button("All tasks","tab-tasks")+"</section>"+
 "<section class='lhorg-panel'><h2>Meetings & events</h2><p class='lhorg-muted'>Connected to the main Life Hub calendar.</p>"+(upcomingEvents.length?upcomingEvents.slice(0,4).map(meetingRow).join(""):empty("No upcoming meetings","Events linked to organizations will appear here."))+button("See events","tab-meetings")+"</section></div>"
}
function allOrganizations(){
 const filtered=orgs().filter(o=>(o.name+" "+(o.type||"")+" "+(o.role||"")).toLowerCase().includes(query.toLowerCase()));
 return"<div class='lhorg-heading'><div><h2>Organizations</h2><p>Open an organization to manage its own work.</p></div>"+button("+ Add organization","new-org","","primary")+"</div>"+
 "<label class='lhorg-search'><span>Search organizations</span><input type='search' data-lhorg-search placeholder='Search name, type or role' value='"+esc(query)+"'></label>"+
 (filtered.length?"<section class='lhorg-org-grid "+(settings().orgLayout==="list"?"list":"")+"'>"+filtered.map(orgCard).join("")+"</section>":empty("No matching organizations","Try another search or add a new organization."))
}
function allTasks(){
 const all=tasks().filter(t=>(t.title+" "+nameFor(t.orgId)).toLowerCase().includes(query.toLowerCase())).slice().sort(byDate);
 return"<div class='lhorg-heading'><div><h2>My tasks</h2><p>Tasks remain part of Today and Calendar; this is another view of the same records.</p></div>"+button("+ Organization task","new-task","","primary")+"</div>"+
 "<label class='lhorg-search'><span>Find a task</span><input type='search' data-lhorg-search placeholder='Search tasks or organizations' value='"+esc(query)+"'></label>"+
 "<section class='lhorg-panel'>"+(all.length?all.map(taskRow).join(""):empty("No organization tasks","Create a task and link it to an organization."))+"</section>"
}
function allMeetings(){
 const all=events().filter(e=>!!e.orgId).slice().sort(byDate);
 return"<div class='lhorg-heading'><div><h2>Meetings & events</h2><p>These are the same events shown on the main Life Hub calendar.</p></div>"+button("+ Meeting / event","new-event","","primary")+"</div>"+
 "<section class='lhorg-panel'>"+(all.length?all.map(meetingRow).join(""):empty("No organization events","Add a meeting linked to any organization."))+"</section>"
}
function allResources(){
 return"<div class='lhorg-heading'><div><h2>Resources</h2><p>One place to find links already stored with your organizations.</p></div></div>"+
 (orgs().length?"<div class='lhorg-resource-grid'>"+orgs().map(o=>"<section class='lhorg-panel'><h2>"+esc(o.name)+"</h2>"+resourceRows(o)+button("Edit links","edit-org",o.id)+"</section>").join("")+"</div>":empty("No resources yet","Add an organization first to save your links."))
}
function detailOverview(o,ot,oe,oi){
 return metrics([["OPEN TASKS",ot.filter(isOpen).length],["UPCOMING MEETINGS",oe.filter(upcoming).length],["ACTIVE INITIATIVES",oi.filter(i=>!["Completed","Archived"].includes(i.status)).length],["SAVED RESOURCES",[o.website,o.drive,o.group].filter(Boolean).length]])+
 "<div class='lhorg-work-grid'><div class='lhorg-stack'>"+
 "<section class='lhorg-panel'><div class='lhorg-panel-head'><h2>Current initiatives</h2>"+button("+ Initiative","new-initiative")+"</div><p class='lhorg-muted'>Track leadership projects separately from routine tasks.</p>"+(oi.length?oi.slice(0,3).map(initiativeRow).join(""):empty("No initiatives added","Start a project such as an outreach campaign or organizational event."))+"</section>"+
 "<section class='lhorg-panel'><div class='lhorg-panel-head'><h2>Organization action items</h2>"+button("+ Task","new-task")+"</div><p class='lhorg-muted'>Your original organization tasks also appear in Today and Calendar.</p>"+(ot.length?ot.filter(isOpen).slice().sort(byDate).slice(0,4).map(taskRow).join(""):empty("No open tasks","Create the next action for this organization."))+"</section></div>"+
 "<div class='lhorg-stack'><section class='lhorg-panel'><h2>Next meeting or event</h2>"+(oe.filter(upcoming).sort(byDate).length?meetingRow(oe.filter(upcoming).sort(byDate)[0]):empty("Nothing scheduled","Add a meeting, including a date, location or notes."))+button("+ Meeting","new-event")+"</section>"+
 "<section class='lhorg-panel'><h2>Organization resources</h2>"+resourceRows(o)+"</section>"+
 "<section class='lhorg-panel'><h2>Leadership details</h2><div class='lhorg-resource'><strong>Organization type</strong><span>"+esc(o.type||"Organization")+"</span></div><div class='lhorg-resource'><strong>Your role</strong><span>"+esc(o.role||"Not recorded")+"</span></div><p class='lhorg-notes'>"+esc(o.notes||"No notes added yet.")+"</p></section></div></div>"
}
function detailTasks(o,ot){
 const sorted=ot.slice().sort(byDate);
 return"<div class='lhorg-heading'><div><h2>"+esc(o.name)+" tasks</h2><p>Update status here or open the original task editor.</p></div>"+button("+ Task","new-task","","primary")+"</div><section class='lhorg-panel'>"+(sorted.length?sorted.map(taskRow).join(""):empty("No tasks yet","Add this organization's first task."))+"</section>"
}
function detailMeetings(o,oe){
 return"<div class='lhorg-heading'><div><h2>Meetings & events</h2><p>Linked events also appear in your main calendar.</p></div>"+button("+ Meeting / event","new-event","","primary")+"</div><section class='lhorg-panel'>"+(oe.length?oe.slice().sort(byDate).map(meetingRow).join(""):empty("No meetings yet","Schedule the next meeting or event."))+"</section>"
}
function detailInitiatives(o,oi){
 return"<div class='lhorg-heading'><div><h2>Initiatives</h2><p>Plan, track progress and document longer-running organizational work.</p></div>"+button("+ Initiative","new-initiative","","primary")+"</div><label class='lhorg-archived'><input type='checkbox' data-lhorg-archived "+(showArchived?"checked":"")+"> Show archived initiatives</label><section class='lhorg-initiative-grid'>"+(oi.length?oi.map(initiativeRow).join(""):empty("No initiatives","Create the first initiative for this organization."))+"</section>"
}
function detailResources(o){
 return"<div class='lhorg-heading'><div><h2>Resources & notes</h2><p>Maintain important links without moving or deleting the original records.</p></div>"+button("Edit organization","edit-org",o.id,"primary")+"</div><section class='lhorg-panel'>"+resourceRows(o)+"<h3>Notes and decisions</h3><p class='lhorg-notes'>"+esc(o.notes||"No notes added yet.")+"</p></section>"
}
function renderOrganizationsV652(){
 if(!live())return;
 const host=document.getElementById("spaceBody");if(!host)return;
 const cfg=settings(),current=getOrg();
 host.classList.add("lhorg-root");
 host.dataset.density=cfg.density==="compact"?"compact":"comfortable";
 host.style.setProperty("--lhorg-accent",hex(cfg.accent,DEFAULT.accent));
 host.style.setProperty("--lhorg-surface",hex(cfg.surface,DEFAULT.surface));
 host.style.setProperty("--lhorg-card",hex(cfg.card,DEFAULT.card));
 if(orgId&&!current)orgId=null;
 const o=getOrg();
 let content="",heading="",sub="",nav="";
 if(o){
   const ot=forOrg(o.id),oe=meetingsFor(o.id),oi=initiativesFor(o.id);
   heading=esc(o.name||"Organization");sub=esc(o.role||"Role not recorded")+" · "+esc(o.type||"Organization");
   nav=navigation(DETAIL,detailTab);
   content=({overview:()=>detailOverview(o,ot,oe,oi),tasks:()=>detailTasks(o,ot),meetings:()=>detailMeetings(o,oe),initiatives:()=>detailInitiatives(o,oi),resources:()=>detailResources(o)}[detailTab]||(()=>detailOverview(o,ot,oe,oi)))();
 }else{
   heading="Organizations";sub="One connected home for commitments, meetings, initiatives and resources.";
   nav=navigation(TABS,tab);
   content=({overview,organizations:allOrganizations,tasks:allTasks,meetings:allMeetings,resources:allResources}[tab]||overview)();
 }
 const eyebrow=o?"<button class='lhorg-back' type='button' data-lhorg-action='back'>ORGANIZATIONS</button> / "+esc(o.name):"YOUR LEADERSHIP SPACE";
 const primary=o?button("+ New action","new-task","","primary"):button("+ Add organization","new-org","","primary");
 host.innerHTML="<div class='lhorg-shell'><header class='lhorg-header'><div><div class='lhorg-eyebrow'>"+eyebrow+"</div><h1>"+heading+"</h1><p>"+sub+"</p></div><div class='lhorg-top-actions'>"+button(o?"Edit organization":"Customize",o?"edit-org":"customize",o?o.id:"")+primary+"</div></header>"+nav+"<main class='lhorg-content'>"+content+"</main></div>";
 host.onclick=onClick;host.onchange=onChange;host.onkeydown=onKeydown;
}
function selectOrg(id){if(!orgs().some(o=>String(o.id)===String(id)))return;orgId=id;detailTab="overview";orgTab="overview";query="";renderOrganizationsV652()}
function goBack(){orgId=null;detailTab="overview";orgTab="overview";tab="overview";renderOrganizationsV652()}
function setTab(key){
 if(orgId){if(DETAIL.some(x=>x[0]===key)){detailTab=key;orgTab=key}}else if(TABS.some(x=>x[0]===key)){tab=key}
 renderOrganizationsV652();
}
function onClick(e){
 const el=e.target.closest("[data-lhorg-action],[data-lhorg-tab],[data-lhorg-open],[data-lhorg-edit-task],[data-lhorg-edit-event],[data-lhorg-done],[data-lhorg-edit-initiative]");
 if(!el)return;
 if(el.dataset.lhorgTab){setTab(el.dataset.lhorgTab);return}
 if(el.dataset.lhorgOpen){selectOrg(el.dataset.lhorgOpen);return}
 if(el.dataset.lhorgEditTask){openEditor("orgTask",el.dataset.lhorgEditTask);return}
 if(el.dataset.lhorgEditEvent){openEditor("event",el.dataset.lhorgEditEvent);return}
 if(el.dataset.lhorgEditInitiative){initiativeEditor(el.dataset.lhorgEditInitiative);return}
 if(el.dataset.lhorgDone){const t=tasks().find(x=>String(x.id)===String(el.dataset.lhorgDone));if(t){t.status=t.status==="Done"?"Not Started":"Done";if(t.status==="Done"&&!t.completedAt)t.completedAt=new Date().toISOString();else if(t.status!=="Done")t.completedAt="";save();renderOrganizationsV652()}return}
 const action=el.dataset.lhorgAction;
 if(action==="back"){goBack();return}
 if(action==="customize"){appearanceEditor();return}
 if(action==="tab-organizations"){tab="organizations";renderOrganizationsV652();return}
 if(action==="tab-tasks"){tab="tasks";renderOrganizationsV652();return}
 if(action==="tab-meetings"){tab="meetings";renderOrganizationsV652();return}
 if(action==="new-org"){openEditor("org");return}
 if(action==="edit-org"){openEditor("org",el.dataset.lhorgId||orgId);return}
 if(action==="new-task"){if(!orgId&&!orgs().length){openEditor("org");return}openEditor("orgTask",null,{orgId:orgId||orgs()[0].id});return}
 if(action==="new-event"){if(!orgId&&!orgs().length){openEditor("org");return}openEditor("event",null,{spaceId:"organizations",orgId:orgId||orgs()[0].id});return}
 if(action==="new-initiative"){if(!orgId){tab="organizations";renderOrganizationsV652();return}initiativeEditor();return}
}
function onChange(e){
 if(e.target.matches("[data-lhorg-archived]")){showArchived=!!e.target.checked;renderOrganizationsV652()}
 if(e.target.matches("[data-lhorg-search]")){query=e.target.value;renderOrganizationsV652()}
}
function onKeydown(e){if(e.target.matches("[data-lhorg-search]")&&e.key==="Enter"){query=e.target.value;renderOrganizationsV652()}}
function overlay(title,body,footer){
 document.getElementById("lhorg-overlay")?.remove();
 const el=document.createElement("div");el.id="lhorg-overlay";
 el.innerHTML="<div class='lhorg-overlay-shade' data-lhorg-close></div><aside class='lhorg-drawer' role='dialog' aria-modal='true' aria-labelledby='lhorg-overlay-title' tabindex='-1'><header><h2 id='lhorg-overlay-title'>"+esc(title)+"</h2><button type='button' aria-label='Close' data-lhorg-close>×</button></header><div class='lhorg-drawer-body'>"+body+"</div><footer>"+footer+"</footer></aside>";
 document.body.appendChild(el);
 const close=()=>el.remove();el.querySelectorAll("[data-lhorg-close]").forEach(b=>b.onclick=close);
 el.querySelector("aside")?.focus();el.addEventListener("keydown",event=>{if(event.key==="Escape")close()});
 return el;
}
function createInitiative(record){
 const id=String(record?.orgId||"");if(!orgs().some(o=>String(o.id)===id))throw Error("Choose a saved organization");
 const title=String(record.title||"").trim();if(!title)throw Error("Initiative title is required");
 if(!Array.isArray(state.orgInitiatives))state.orgInitiatives=[];
 const old=record.id?initiatives().find(i=>i.id===record.id):null;
 const safe={title:title.slice(0,180),orgId:id,description:String(record.description||"").slice(0,3000),notes:String(record.notes||"").slice(0,12000),status:["Planning","In Progress","On Hold","Completed","Archived"].includes(record.status)?record.status:"Planning",targetDate:/^\d{4}-\d{2}-\d{2}$/.test(record.targetDate||"")?record.targetDate:"",progress:Math.max(0,Math.min(100,Number(record.progress)||0)),link:safeUrl(record.link)};
 if(old)Object.assign(old,safe);else state.orgInitiatives.push({id:uid(),createdAt:new Date().toISOString(),...safe});
 save();renderOrganizationsV652();return old||state.orgInitiatives[state.orgInitiatives.length-1];
}
function initiativeEditor(id=""){
 const item=id?initiatives().find(x=>x.id===id):null;
 const currentOrg=item?.orgId||orgId;if(!currentOrg)return;
 const form="<form id='lhorg-initiative-form'><label>Initiative title<input name='title' required maxlength='180' value='"+esc(item?.title||"")+"' placeholder='Example: Community service campaign'></label><label>Description<textarea name='description' rows='3'>"+esc(item?.description||"")+"</textarea></label><div class='lhorg-form-two'><label>Status<select name='status'>"+["Planning","In Progress","On Hold","Completed","Archived"].map(s=>"<option "+(s===(item?.status||"Planning")?"selected":"")+">"+s+"</option>").join("")+"</select></label><label>Progress (%)<input name='progress' type='number' min='0' max='100' value='"+esc(item?.progress??0)+"'></label></div><label>Target date<input name='targetDate' type='date' value='"+esc(item?.targetDate||"")+"'></label><label>Reference link (HTTPS)<input name='link' type='url' value='"+esc(item?.link||"")+"' placeholder='https://...'></label><label>Notes and decisions<textarea name='notes' rows='4'>"+esc(item?.notes||"")+"</textarea></label><p class='lhorg-muted'>Saved privately with your other Life Hub records. Nothing from the Figma sample is imported automatically.</p></form>";
 const footer=button("Cancel","close-overlay")+button("Save initiative","save-initiative","","primary");
 const ov=overlay(item?"Edit initiative":"New initiative",form,footer);
 ov.querySelector("[data-lhorg-action='close-overlay']").onclick=()=>ov.remove();
 ov.querySelector("[data-lhorg-action='save-initiative']").onclick=()=>{
  const form=ov.querySelector("#lhorg-initiative-form");if(!form.reportValidity())return;
  const d=Object.fromEntries(new FormData(form).entries());
  try{createInitiative({...d,orgId:currentOrg,...(item?{id:item.id}:{})});ov.remove();toast?.("Initiative saved")}
  catch(error){alert(error.message)}
 };
}
function appearanceEditor(){
 const a=settings();
 const form="<form id='lhorg-appearance-form'><label>Accent color<input name='accent' type='color' value='"+esc(hex(a.accent,DEFAULT.accent))+"'></label><label>Workspace background<input name='surface' type='color' value='"+esc(hex(a.surface,DEFAULT.surface))+"'></label><label>Card background<input name='card' type='color' value='"+esc(hex(a.card,DEFAULT.card))+"'></label><label>Organization cards<select name='orgLayout'><option value='cards' "+(a.orgLayout==="cards"?"selected":"")+">Cards</option><option value='list' "+(a.orgLayout==="list"?"selected":"")+">List</option></select></label><label>Spacing<select name='density'><option value='comfortable' "+(a.density!=="compact"?"selected":"")+">Comfortable</option><option value='compact' "+(a.density==="compact"?"selected":"")+">Compact</option></select></label><label class='lhorg-checkbox'><input type='checkbox' name='showMetrics' "+(a.showMetrics?"checked":"")+"> Show overview metrics</label></form>";
 const ov=overlay("Customize Organizations",form,button("Cancel","close-overlay")+button("Save appearance","save-appearance","","primary"));
 ov.querySelector("[data-lhorg-action='close-overlay']").onclick=()=>ov.remove();
 ov.querySelector("[data-lhorg-action='save-appearance']").onclick=()=>{
  const f=ov.querySelector("form");const data=Object.fromEntries(new FormData(f).entries());
  state.settings=state.settings||{};state.settings.orgVisualV652={...settings(),accent:hex(data.accent,DEFAULT.accent),surface:hex(data.surface,DEFAULT.surface),card:hex(data.card,DEFAULT.card),orgLayout:data.orgLayout==="list"?"list":"cards",density:data.density==="compact"?"compact":"comfortable",showMetrics:!!f.elements.showMetrics.checked};
  save();ov.remove();renderOrganizationsV652();toast?.("Organizations appearance saved");
 };
}
if(typeof renderOrganizations==="function")renderOrganizations=renderOrganizationsV652;
window.renderOrganizations=renderOrganizationsV652;
window.LifeHubOrganizationsV652={render:renderOrganizationsV652,selectOrg,goBack,setTab,createInitiative,initiativesFor,forOrg,meetingsFor,metrics,settings};
if(live())renderOrganizationsV652();
})();