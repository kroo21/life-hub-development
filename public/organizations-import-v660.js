/* Life Hub v660 — Organizations Import & Autofill, Figma page 16. */
(function(){
'use strict';
if(window.LifeHubOrgImportV660)return;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=v=>Array.isArray(v)?v:[];
const cut=(v,n=250)=>String(v??'').slice(0,n);
const categories=[['task','Tasks & follow-ups'],['meeting','Meetings'],['initiative','Initiatives'],['legislation','Legislation'],['decision','Decisions & motions']];
const types=['All','Agenda','Docket','Meeting Minutes','Meeting Notes','Committee Report','Legislation','Planning Document','General Reference','Other'];
let tab='library',org='',context={},docs=[],current=null,busy='',notice='',error='',query='',type='All',openGroups=new Set(['task']),drawerId='',editValues={},searchTimer=null,capabilities=null,initializedOrg='',loading=false,recapText='',undoConflicts=[],groupFilter='all',showGroupEditor=false;
const root=()=>document.getElementById('lhe-import-root');
const orgName=()=>arr(state.orgs).find(o=>String(o.id)===String(org))?.name||'Organization';
const orgRecord=()=>arr(state.orgs).find(o=>String(o.id)===String(org));
const documentGroups=()=>arr(orgRecord()?.documentGroups);
const validGroup=d=>documentGroups().some(g=>String(g.id)===String(d?.context?.groupId));
const documentGroupId=d=>validGroup(d)?String(d.context.groupId):'';
const groupName=d=>documentGroups().find(g=>String(g.id)===documentGroupId(d))?.name||'Unfiled';
const groupSelect=(selected='',input='group-change')=>'<select data-oi-input="'+input+'" aria-label="Document group"><option value="">Unfiled</option>'+
 documentGroups().map(g=>'<option value="'+esc(g.id)+'"'+(String(g.id)===String(selected)?' selected':'')+'>'+esc(g.name)+'</option>').join('')+'</select>';
function groupManager(){
 return '<details class="lhi-group-manager" '+(showGroupEditor?'open':'')+'><summary>Manage groups</summary>'+
 '<p>Groups belong only to '+esc(orgName())+'. Your other organizations keep their own categories.</p>'+
 '<div class="lhi-group-add"><input data-oi-input="new-group" placeholder="New group name (e.g. Sponsorships)" maxlength="70">'+button('Add group','group-add','secondary')+'</div>'+
 documentGroups().map(g=>'<div class="lhi-group-line"><span>'+esc(g.name)+'</span>'+button('Rename','group-rename','secondary','data-id="'+esc(g.id)+'"')+button('Delete','group-delete','secondary','data-id="'+esc(g.id)+'"')+'</div>').join('')+
 '<p class="lhi-subtle">Deleting a group does not delete its documents; they become Unfiled.</p></details>';
}

const fileURL=d=>'/api/org-import/file?id='+encodeURIComponent(d.id)+'&orgId='+encodeURIComponent(org);
const fmtDate=d=>{if(!d)return 'Date not set';try{return new Date(d).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}catch{return d}};
const asTwelveHour=v=>{const m=String(v||'').trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);if(!m)return String(v||'');let h=Number(m[1]),min=Number(m[2]);if(h>23||min>59)return String(v);if(m[3])h=h%12+(m[3].toUpperCase()==='PM'?12:0);return(h%12||12)+':'+String(min).padStart(2,'0')+' '+(h>=12?'PM':'AM')};

const currentChoices=()=>current?.review||{};
const isAttached=d=>!!arr(state.orgResources).some(r=>String(r.orgId)===String(org)&&String(r.sourceDocumentId)===String(d?.id));
const attachControl=d=>isAttached(d)?'<span class="lhi-attached-message">✓ Document in workspace</span>':button('Add document to workspace','attach-document','primary');
const linkedMeetingIds=d=>{
 const id=String(d?.id||'');
 return new Set(arr(state.events).filter(e=>String(e.orgId)===String(org)&&(
   arr(e.importDocumentIds).some(x=>String(x)===id)||String(d?.context?.eventId||'')===String(e.id)
 )).map(e=>String(e.id)));
};
function meetingLinkControl(d){
 if(!d?.id)return '';
 const all=arr(state.events).filter(e=>String(e.orgId)===String(org))
  .slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
 const linked=linkedMeetingIds(d),available=all.filter(e=>!linked.has(String(e.id)));
 const linkedLabels=all.filter(e=>linked.has(String(e.id))).map(e=>'<span class="lhi-meeting-chip">'+esc(e.title||'Meeting')+' · '+esc(e.date||'No date')+'</span>').join('');
 return '<section class="lhi-meeting-link"><h2>Attach to an existing meeting</h2>'+
 '<p>Connect this saved document to a meeting at any time. You do not need to upload it again or redo the review.</p>'+
 (linkedLabels?'<div class="lhi-meeting-links"><strong>Already attached</strong>'+linkedLabels+'</div>':'')+
 (available.length?'<div class="lhi-meeting-picker"><label for="lhiMeetingLink">Choose a meeting<select id="lhiMeetingLink" data-oi-input="meeting-link"><option value="">Select an existing meeting</option>'+
 available.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.title||'Meeting')+' · '+esc(e.date||'No date')+'</option>').join('')+
 '</select></label>'+button('Attach to meeting','link-meeting','primary')+'</div>':
 all.length?'<p class="lhi-muted">This document is already attached to every meeting in this organization.</p>':
 '<p class="lhi-muted">No meetings exist yet. Create a meeting in Organizations → Meetings first.</p>')+
 '</section>';
}

const title=(eyebrow,heading,sub)=>'<header class="lhi-head"><div class="lhi-eyebrow">'+esc(eyebrow)+'</div><h1>'+esc(heading)+'</h1><p>'+esc(sub)+'</p></header>';
const button=(text,action,cls='',extra='')=>'<button type="button" class="lhi-btn '+cls+'" data-oi="'+action+'" '+extra+'>'+esc(text)+'</button>';
const linkBtn=(label,action,extra='')=>'<button type="button" class="lhi-text-link" data-oi="'+action+'" '+extra+'>'+esc(label)+'</button>';
const showError=()=>error?'<div class="lhi-alert lhi-danger" role="alert">'+esc(error)+' '+linkBtn('Dismiss','clear-error')+'</div>':'';
const showNotice=()=>notice?'<div class="lhi-alert lhi-notice" role="status">'+esc(notice)+'</div>':'';
const busyText=()=>busy?'<div class="lhi-alert lhi-notice" role="status">↻  '+esc(busy)+'</div>':'';
const docStatus=d=>({saved:'Original saved · Ready to analyze',review:'Awaiting review',applied:'Applied to Life Hub',partially_undone:'Partially undone',undone:'Undone',archived:'Archived'})[d.status]||d.status;
function normalError(e){return String(e?.message||e||'Request failed').slice(0,350)}
async function api(path,body){
 const options={credentials:'same-origin',cache:'no-store'};
 if(body!==undefined){options.method='POST';options.body=body instanceof FormData?body:JSON.stringify(body);if(!(body instanceof FormData))options.headers={'content-type':'application/json'};}
 const r=await fetch('/api/org-import/'+path,options);
 let data;try{data=await r.json()}catch{data={error:'The server returned an unexpected response.'}}
 if(!r.ok)throw Object.assign(new Error(data.error||'Request failed'),{status:r.status,data});
 return data;
}
function go(target){tab=target;drawerId='';error='';notice='';render();if(target==='library'||target==='history')loadList();if(target==='document'&&current?.id)loadDoc(current.id);}
function navigate(target,ctx={}){tab=target||'library';context=ctx||{};drawerId='';error='';notice='';}
async function loadList(){
 if(!org)return;
 try{
  const result=await api('documents?orgId='+encodeURIComponent(org)+(query?'&q='+encodeURIComponent(query):''));docs=result.documents||[];
  if(tab==='library'||tab==='history'||tab==='legislation')render();
 }catch(e){error=normalError(e);render()}
}
async function loadDoc(id){
 if(!id)return;
 try{
  const result=await api('document?orgId='+encodeURIComponent(org)+'&id='+encodeURIComponent(id));
  current=result.document;render();
 }catch(e){error=normalError(e);render()}
}
function mount(info){
 const host=root();if(!host)return;
 const id=String(info.orgId||'');if(id!==org){org=id;docs=[];current=null;initializedOrg='';groupFilter='all';type='All';showGroupEditor=false;}
 if(!org)return;
 render();
 if(initializedOrg!==org){initializedOrg=org;loadList();api('capabilities').then(c=>{capabilities=c;if(tab==='upload')render()}).catch(()=>{});}
 else if(tab==='history'||tab==='library')loadList();
}
function cardRow(d){
 const meta=[groupName(d),d.docType,d.context?.eventId?'Linked meeting':''].filter(Boolean).join(' · ');
 return '<button class="lhi-doc-row" data-oi="open-doc" data-id="'+esc(d.id)+'"><span class="lhi-file-symbol" aria-hidden="true">▤</span><span class="lhi-doc-text"><strong>'+esc(d.title||d.filename)+'</strong><small>'+esc(meta)+'</small>'+(query&&d.excerpt?'<small class="lhi-excerpt">'+esc(d.excerpt)+'</small>':'')+'</span><span class="lhi-row-action">Open →</span></button>';
}
function library(){
 const groups=documentGroups(),results=docs.filter(d=>
   (groupFilter==='all'||(groupFilter==='unfiled'?!documentGroupId(d):documentGroupId(d)===groupFilter))&&
   (type==='All'||d.docType===type));
 return title(orgName()+' / Documents','Document library','Everything saved for this organization, organized your way.')+
 '<div class="lh808-doc-grid"><section class="surface card lh808-doc-main"><div class="lhi-toolbar"><label class="lhi-search"><span aria-hidden="true">Search</span><input data-oi-input="search" aria-label="Search documents" placeholder="Search documents…" value="'+esc(query)+'"></label>'+button('+ Add document','go-upload','primary')+'</div>'+
 '<div class="lhi-group-toolbar"><label>Group<select data-oi-input="group-filter" aria-label="Filter documents by group">'+
 '<option value="all"'+(groupFilter==='all'?' selected':'')+'>All documents ('+docs.length+')</option>'+
 '<option value="unfiled"'+(groupFilter==='unfiled'?' selected':'')+'>Unfiled</option>'+
 groups.map(g=>'<option value="'+esc(g.id)+'"'+(groupFilter===g.id?' selected':'')+'>'+esc(g.name)+'</option>').join('')+'</select></label>'+
 '<label>Document type<select data-oi-input="type-select" aria-label="Filter by document type">'+types.filter(t=>t!=='Docket'&&t!=='Legislation'||!!orgRecord()?.legislationEnabled).map(t=>'<option value="'+esc(t)+'"'+(type===t?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label></div>'+
  '<div class="lhi-section-title"><div><h2>Documents</h2><p>'+results.length+' document'+(results.length===1?'':'s')+'</p></div></div>'+
 (results.length?results.map(cardRow).join(''):empty('No documents in this view','Try another group or import a document.','go-upload','+ Add document'))+'</section><div class="lh807-column"><section class="surface card lh808-doc-aside"><h2>Import &amp; Autofill</h2><p>Review the original source before applying suggested updates.</p>'+button('Import document','go-upload','primary')+'</section><section class="surface card lh808-doc-aside"><h2>Document collections</h2>'+groupManager()+'</section></div></div>';
}
function empty(t,sub,act,label){
 return '<div class="lhi-empty"><strong>'+esc(t)+'</strong><p>'+esc(sub)+'</p>'+(act?linkBtn(label,act):'')+'</div>';
}
function uploadPage(){
 const selected=current&&current.status==='saved';
 const valid=capabilities?.aiAvailable!==false;
 return title(orgName()+' / Import & Autofill','Turn documents into action.','Upload an agenda, docket, minutes, report, screenshot, or paste text to begin.')+
 '<nav class="lhi-steps"><strong>01  Upload</strong><span>—</span><span>02  Review</span><span>—</span><span>03  Apply</span></nav>'+
 (selected?'<div class="lhi-upload-saved"><h2>✓ Original securely saved</h2><p>'+esc(current.filename)+' · '+esc(orgName())+'</p><p>Your document is in the library. Add it directly to the workspace without analyzing it, or optionally extract suggestions.</p>'+attachControl(current)+'</div>':
 '<label class="lhi-drop"><span class="lhi-upload-icon">⇧</span><strong>Drop a file here or choose one</strong><small>PDF · DOCX · JPG · PNG · TXT · Markdown · Up to 12 MB</small><input data-oi-input="file" type="file" accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg"></label>'+
 '<div class="lhi-paste"><label for="lhiPasteText">Or paste document text instead</label><textarea id="lhiPasteText" data-oi-input="paste" placeholder="Paste an agenda, committee report or meeting notes…" rows="3"></textarea></div>'+
 '<div class="lhi-document-group"><label>File in group'+groupSelect('','upload-group')+'</label><small>Each organization has its own groups. You can change this later.</small></div>'+ 
 '<div class="lhi-context"><label>Organization<span>'+esc(orgName())+'</span></label><label>Related initiative<span>'+esc(context.initiativeId?arr(state.orgInitiatives).find(i=>i.id===context.initiativeId)?.title||'Existing initiative':'None selected')+'</span></label><label>Related meeting<span>'+esc(context.eventId?arr(state.events).find(e=>e.id===context.eventId)?.title||'Existing meeting':'Auto-detect')+'</span></label></div>'+
 button('Save original document','upload-original','primary'))+
 '<div class="lhi-consent"><label><input type="checkbox" data-oi-input="consent"> I authorize Cloudflare Workers AI to process this document for text extraction and suggested records.</label><p>Documents may be sent to Cloudflare AI for processing. The original stays in your private Life Hub storage. Nothing creates tasks or changes legislation without your approval.</p></div>'+
 (selected?button('Analyze document & suggest changes','analyze','primary')+' '+linkBtn('Keep original only','go-library'):(!valid?'<p class="lhi-warning">AI processing is not configured; originals can still be stored.</p>':''))+
 '<p class="lhi-footnote">You can retry processing a saved original later. All proposed actions require review.</p>';
}
function detail(){
 if(!current)return empty('Document not found','Return to your library.','go-library','Back to library');
 const d=current;
 return title(orgName()+' / Document library',d.title||d.filename,docStatus(d)+' · '+fmtDate(d.createdAt))+
 '<div class="lhi-toolbar">'+linkBtn('← Document library','go-library')+attachControl(d)+'<a class="lhi-btn secondary" href="'+esc(fileURL(d))+'" rel="noopener" download>Download original ↗</a></div>'+
 '<div class="lhi-section-title"><div><h2>Document details</h2><p>Source organization: '+esc(orgName())+'</p></div></div>'+
 '<div class="lhi-detail-grid"><div><small>DOCUMENT TYPE</small><strong>'+esc(d.docType)+'</strong></div><div><small>STATUS</small><strong>'+esc(docStatus(d))+'</strong></div><div><small>DATE SAVED</small><strong>'+esc(fmtDate(d.createdAt))+'</strong></div></div>'+
 '<div class="lhi-document-group"><label>Document group'+groupSelect(documentGroupId(d),'document-group')+'</label><small>Change this anytime. It only affects this organization.</small></div>'+
 meetingLinkControl(d)+
 extractedReadout(d)+
 (d.status==='review'?button('Resume reviewing findings','go-review','primary')+' '+linkBtn('Retry extraction','retry-extraction'):d.status==='saved'?button('Analyze this document','go-upload','primary'):d.status==='applied'?button('View import summary','go-summary','primary'):'')+
 (d.sourceText?'<section class="lhi-section"><h2>Searchable source text</h2><div class="lhi-source-long">'+esc(d.sourceText.slice(0,24000))+'</div></section>':'')+
 '<p class="lhi-footnote">The original and extraction history remain attached to this organization.</p>';
}

const decision=f=>currentChoices()[f.id]||{decision:'pending',reviewed:false,overrides:{}};
const groupLabel=id=>categories.find(x=>x[0]===id)?.[1]||id;
const groupedFindings=()=>arr(current?.findings);
const selected=()=>groupedFindings().filter(f=>decision(f).decision==='approve');
const unresolved=()=>groupedFindings().filter(f=>f.requiresIndividual&&decision(f).decision==='pending');
const statusLabel=f=>{const d=decision(f);return d.decision==='approve'?'Selected':d.decision==='dismiss'?'Dismissed':f.requiresIndividual?'Needs review':'Not selected'};
function findingRow(f){
 const d=decision(f),evidence=f.sourceQuote||'',meta=[f.assignee?'Assignee: '+f.assignee:'',f.dueDate||f.date?'Date: '+(f.dueDate||f.date):'',f.match?'Possible existing match':''].filter(Boolean).join('  ·  ');
 return '<div class="lhi-finding"><div class="lhi-find-main">'+
 (!f.requiresIndividual&&f.evidenceVerified?'<input type="checkbox" data-oi-input="select" data-id="'+esc(f.id)+'" aria-label="Select '+esc(f.title)+'" '+(d.decision==='approve'?'checked':'')+'>':'<span class="lhi-flag">!</span>')+
 '<div class="lhi-find-info"><strong>'+esc(d.overrides?.title||f.title)+'</strong><small>'+esc(meta||'Source details available')+'</small>'+
 '<a class="lhi-evidence" href="'+esc(fileURL(current))+'" download>Source: '+esc(f.sourceSection||current.filename)+' ↗</a>'+
 '<blockquote>'+esc(evidence||'No verifiable excerpt supplied')+'</blockquote></div></div>'+
 '<div class="lhi-find-actions"><span class="'+(f.requiresIndividual?'lhi-needs-review':'lhi-muted')+'">'+esc(statusLabel(f))+'</span>'+
 linkBtn('Edit / compare →','edit-finding','data-id="'+esc(f.id)+'"')+
 (d.decision==='approve'?linkBtn('Remove','unselect','data-id="'+esc(f.id)+'"'):d.decision==='dismiss'?linkBtn('Reconsider','unselect','data-id="'+esc(f.id)+'"'):linkBtn('Dismiss','dismiss','data-id="'+esc(f.id)+'"'))+
 '</div></div>';
}
function categoryBlock(id,label){
 const findings=groupedFindings().filter(x=>x.category===id);
 if(!findings.length)return '';
 const expanded=openGroups.has(id),safe=findings.filter(f=>!f.requiresIndividual&&f.evidenceVerified);
 return '<section class="lhi-review-group"><button type="button" data-oi="toggle-group" data-id="'+id+'" class="lhi-group-head" aria-expanded="'+expanded+'"><strong>'+(expanded?'⌄':'›')+'  '+esc(label)+'</strong><span>'+findings.length+' finding'+(findings.length===1?'':'s')+'</span></button>'+
 (expanded?'<div class="lhi-group-body">'+(safe.length?'<div class="lhi-group-actions">'+linkBtn('Select all eligible','approve-safe','data-category="'+id+'"')+'</div>':'')+findings.map(findingRow).join('')+'</div>':'')+'</section>';
}
function extractedReadout(d){
 const info=d?.meeting||{},meeting=info.meeting||null,items=arr(info.agendaItems);
 if(!info.sourceCharacters&&!d?.sourceText&&!d?.summary)return '';
 const stats=Number(info.sourceCharacters||d?.sourceText?.length||0);
 return '<section class="lhi-readout"><div class="lhi-section-title"><div><h2>What Life Hub read</h2><p>Extracted source information is separate from actionable suggestions.</p></div></div>'+
 '<div class="lhi-read-indicator"><strong>✓  Document text extracted</strong><span>'+stats.toLocaleString()+' characters · '+Number(info.sourceLines||0)+' nonempty lines</span></div>'+
 (d.summary?'<div class="lhi-read-section"><h3>Document overview</h3><p>'+esc(d.summary)+'</p></div>':'')+
 (meeting?'<div class="lhi-read-section"><h3>Recognized meeting</h3><strong>'+esc(meeting.title||'Meeting title not identified')+'</strong><p>'+esc([meeting.date||'Date not confirmed',meeting.time||'',meeting.location||''].filter(Boolean).join('  ·  '))+'</p><small>Planned meeting details only. No decisions or votes inferred.</small></div>':'')+
 (items.length?'<div class="lhi-read-section"><h3>Agenda topics ('+items.length+')</h3><p>These are topics for discussion, not automatically created tasks or confirmed decisions.</p><div class="lhi-agenda-list">'+items.map(item=>'<div class="lhi-agenda-item"><strong>'+esc(item.title)+'</strong><small>Evidence: '+esc(cut(item.sourceQuote,180))+'</small></div>').join('')+'</div></div>':'')+
 '<details class="lhi-text-preview"><summary>Preview extracted source text</summary><pre>'+esc((d.sourceText||'').slice(0,12000)||'Text preview unavailable; open the original document.')+'</pre></details></section>';
}
function reviewPage(){
 if(!current)return empty('Choose a document','Open an import from your library.','go-library','Document library');
 const all=groupedFindings(),approved=selected().length,saved=all.filter(f=>Object.keys(decision(f).overrides||{}).length>0).length;
 const rows=all.map(f=>{
  const d=decision(f),o=d.overrides||{},checked=d.decision==='approve';
  const stateText=checked?'Selected for import':d.decision==='dismiss'?'Skipped':Object.keys(o).length?'Edits saved — not selected':'Not selected';
  const details=[o.assignee||f.assignee,o.dueDate||o.date||f.dueDate||f.date].filter(Boolean).join(' · ');
  const choice=!f.evidenceVerified?'<span class="lhi-unverified" title="The source excerpt could not be verified">Source needs checking</span>':checked?button('✓ Selected','unselect','secondary','data-id="'+esc(f.id)+'"'):f.requiresIndividual?button('Review & select','review-select','primary','data-id="'+esc(f.id)+'"'):button('Select','select-finding','primary','data-id="'+esc(f.id)+'"');
  return '<article class="lhi-simple-item"><div class="lhi-simple-item-main"><span class="lhi-simple-kind">'+esc(groupLabel(f.category))+'</span><h3>'+esc(o.title||f.title)+'</h3>'+(details?'<p>'+esc(details)+'</p>':'')+'<small>'+esc(stateText)+'</small></div><div class="lhi-simple-actions">'+choice+button('Edit','edit-finding','secondary','data-id="'+esc(f.id)+'"')+'</div></article>';
 }).join('');
 const info=current.meeting||{},agenda=arr(info.agendaItems);
 return '<div class="lhi-simple-review">'+
 title(orgName()+' / Document import','Your document is ready','Add the original document to your workspace, or optionally review suggested tasks and updates below.')+
 '<div class="lhi-simple-source"><strong>'+esc(current.filename)+'</strong><span>Original saved</span>'+attachControl(current)+'<a href="'+esc(fileURL(current))+'" download>View original</a></div>'+
 meetingLinkControl(current)+
 (current.summary?'<div class="lhi-simple-overview"><h2>At a glance</h2><p>'+esc(current.summary)+'</p></div>':'')+
 '<div class="lhi-simple-heading"><div><h2>Information found</h2><p>'+all.length+' suggestions · '+saved+' edited drafts · '+approved+' selected</p></div>'+(all.some(f=>f.evidenceVerified&&!f.requiresIndividual)?button('Select all straightforward items','select-all-simple','secondary'):'')+'</div>'+
 (all.length?'<div class="lhi-simple-list">'+rows+'</div>':'<div class="lhi-empty"><strong>No suggested updates</strong><p>The document was saved. You can still view the original or inspect the extracted text below.</p></div>')+
 '<div class="lhi-simple-footer"><span>Edits are saved to this import. Nothing applied to your workspace until you confirm selected items.</span>'+button('Apply '+approved+' suggested changes','go-apply','secondary',approved?'':'disabled')+'</div>'+
 '<details class="lhi-simple-more"><summary>More details &amp; extraction review</summary>'+
 (agenda.length?'<section><h3>Agenda topics</h3>'+agenda.map(x=>'<p>'+esc(x.title)+'</p>').join('')+'</section>':'')+
 extractedReadout(current)+
 '<p>'+linkBtn('Retry extraction','retry-extraction')+'</p></details>'+
 '</div>';
}
function matchRecord(f){
 const collection={task:'orgTasks',meeting:'events',initiative:'orgInitiatives',legislation:'orgLegislation',decision:'orgNotes'}[f.category];
 return arr(state[collection]).find(x=>String(x.id)===String(f.match?.id)&&String(x.orgId)===String(org))||null;
}
function fieldInput(k,label,value,type='text'){
 return '<label class="lhi-field">'+esc(label)+'<input data-oi-field="'+esc(k)+'" type="'+type+'" value="'+esc(value||'')+'" maxlength="3000"></label>';
}
function editor(){
 if(!drawerId||!current)return '';
 const f=groupedFindings().find(x=>x.id===drawerId);if(!f)return '';
 const d=decision(f),o=d.overrides||{},match=matchRecord(f),choices={...f,...o};
 let inputs=fieldInput('title','Title',choices.title);
 if(f.category==='task'){inputs+=fieldInput('assignee','Assigned to (leave blank if unclear)',choices.assignee);inputs+=fieldInput('dueDate','Due date',choices.dueDate,'date');}
 if(f.category==='meeting'){inputs+=fieldInput('date','Meeting date',choices.date,'date');inputs+=fieldInput('time','Time',choices.time);}
 if(f.category==='legislation'){inputs+=fieldInput('identifier','Official identifier',choices.identifier);inputs+=fieldInput('status','Status (evidence required)',choices.status);}
 inputs+='<label class="lhi-field">Notes / description<textarea data-oi-field="description" rows="4">'+esc(choices.description||'')+'</textarea></label>';
 const before=match?'<div class="lhi-before-after"><div><small>CURRENT IN LIFE HUB</small><strong>'+esc(match.title||'Existing record')+'</strong><p>'+esc(match.date||match.status||match.assignee||'No value set')+'</p></div><div><small>PROPOSED</small><strong>'+esc(choices.title)+'</strong><p>'+esc(choices.dueDate||choices.date||choices.status||'Needs verification')+'</p></div></div>':'<div class="lhi-subtle">No strong existing record match was identified. This may create a new record.</div>';
 return '<div class="lhi-overlay" role="presentation"><div class="lhi-shade" data-oi="close-drawer"></div><aside class="lhi-drawer" role="dialog" aria-modal="true" aria-label="Edit import suggestion"><header><div><small>REVIEW EXTRACTED INFORMATION</small><h2>'+esc(f.title)+'</h2></div><button type="button" data-oi="close-drawer" aria-label="Close">×</button></header><div class="lhi-drawer-scroll">'+
 '<h3>Before & after</h3>'+before+
 '<h3>Correct the extracted information</h3><div class="lhi-form">'+inputs+'</div>'+
 (match?'<label class="lhi-check"><input type="checkbox" data-oi-input="use-match" '+(d.matchId===null?'':'checked')+'> Update the matched existing record (otherwise create separately)</label>':'')+
 '<h3>Source evidence</h3><div class="lhi-source-box"><small>'+esc(f.sourceSection||current.filename)+'</small><p>'+esc(f.sourceQuote||'No verified excerpt')+'</p></div>'+
 (f.clarification?'<p class="lhi-warning">'+esc(f.clarification)+'. Verify the original before proceeding.</p>':'')+
 '</div><footer><span>Suggestions are staged until Apply</span><div>'+button('Dismiss','editor-dismiss','secondary')+' '+button('Save changes','editor-save','secondary')+' '+button('Save & select','editor-approve','primary')+'</div></footer></aside></div>';
}
function applyPage(){
 if(!current)return '';
 const approved=selected();
 return title(orgName()+' / Confirm import','Review before applying','Only the selected, reviewed findings will create or update active Life Hub records.')+
 '<nav class="lhi-steps"><span>✓  Upload</span><span>✓  Review</span><strong>03  Apply</strong></nav>'+
 '<div class="lhi-summary-strip"><strong>'+approved.length+' selected changes</strong><span>'+arr(current.findings).length-approved.length+' not selected</span></div>'+
 '<div class="lhi-section-title"><div><h2>Changes to apply</h2><p>Every proposed update remains linked to its original document.</p></div></div>'+
 (approved.length?approved.map(f=>'<div class="lhi-apply-row"><strong>'+esc(f.title)+'</strong><small>'+esc(groupLabel(f.category))+' · '+(f.match?'Update possible match':'Create new record')+'</small><span>'+esc(f.sourceSection||current.filename)+'</span></div>').join(''):empty('No selections','Go back and review suggestions.','go-review','Back to review'))+
 '<div class="lhi-clarify"><strong>Final confirmation</strong><p>Applying an import may change existing organization records. The operation checks your cloud revision and saves an audit history for safe Undo.</p></div>'+
 (typeof cloudMeta!=='undefined'&&cloudMeta.dirty?'<p class="lhi-warning">Your device has unsynced edits. Sync them first to prevent a conflict.</p>'+button('Sync pending edits','sync-before-apply','secondary'):'')+
 '<div class="lhi-bottom-actions">'+button('← Back to review','go-review','secondary')+button('Apply '+approved.length+' selected changes','apply-import','primary',!approved.length?'disabled':'')+'</div>';
}
function historyPage(){
 const rows=docs.slice().sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
 return title(orgName()+' / Organization info & files','Import history','Revisit original documents, extraction reviews, approvals, and safe Undo.')+
 '<div class="lhi-section-title"><div><h2>Recent imports</h2><p>Source files remain private, with a durable history of applied changes.</p></div>'+linkBtn('+ Import new document','go-upload')+'</div>'+
 (rows.length?rows.map(d=>'<button class="lhi-doc-row" data-oi="open-doc" data-id="'+esc(d.id)+'"><span class="lhi-file-symbol">▤</span><span class="lhi-doc-text"><strong>'+esc(d.filename)+'</strong><small>'+esc(docStatus(d))+' · '+fmtDate(d.createdAt)+'</small></span><span class="lhi-row-action">Details →</span></button>').join(''):empty('No imports yet','Import your first agenda or meeting notes.','go-upload','Start importing'))+
 '<div class="lhi-clarify"><strong>Safe Undo</strong><p>Undo compares imported changes with your current records. Edits made afterward are kept and reported as conflicts rather than overwritten.</p></div>';
}
function summaryPage(){
 if(!current)return '';
 const a=current.audit||{},stats=a.counts||{},pending=arr(current.findings).filter(f=>current.review?.[f.id]?.decision!=='approve');
 return (window.LifeHubArtV663?.summaryHero(org,current.status,current.filename)||title(orgName()+' / Import & Autofill','Import '+(current.status==='undone'?'undone':current.status==='partially_undone'?'partially undone':'complete'),
  current.filename+' · Source, approvals, and history preserved'))+
 (window.LifeHubArtV663?'':'<div class="lhi-success"><strong>✓  '+(current.status==='applied'?'Approved changes saved to Life Hub':'Import history saved')+'</strong><span>The original document is available in the library.</span></div>')+
 '<div class="lhi-results"><div><strong>'+Number(stats.created||0)+'</strong><small>Records created</small></div><div><strong>'+Number(stats.updated||0)+'</strong><small>Records updated</small></div><div><strong>'+pending.length+'</strong><small>Not applied</small></div></div>'+
 '<div class="lhi-section-title"><div><h2>What changed</h2><p>Applied records stay linked to the original document and source excerpt.</p></div></div>'+
 arr(a.operations).filter(op=>op.collection!=='orgs').map(op=>'<div class="lhi-apply-row"><strong>'+esc(op.after?.title||'Record')+'</strong><small>'+esc(op.kind==='created'?'Created':'Updated')+' · '+esc(op.collection)+'</small></div>').join('')+
 '<div class="lhi-bottom-actions">'+button('Generate meeting recap','recap','secondary')+button('View history','go-history','secondary')+
 (['applied','partially_undone'].includes(current.status)?button('Undo safe changes','undo-import','secondary'):'')+'</div>'+
 (undoConflicts.length?'<div class="lhi-clarify"><strong>Changes not reversed</strong>'+undoConflicts.map(c=>'<p>'+esc(c.reason)+'</p>').join('')+'</div>':'')+
 '<p class="lhi-footnote">Undo never deletes the original file or import audit history.</p>';
}
function legislationPage(){
 const o=orgRecord(),list=arr(state.orgLegislation).filter(x=>String(x.orgId)===String(org));
 const allowed=o&&(o.legislationEnabled||/senate|student government|legislativ/i.test([o.name,o.type,o.role].join(' '))||list.length);
 if(!allowed)return title(orgName()+' / Optional tools','Legislation register','Enable this only in organizations that track bills, resolutions or motions.')+empty('Legislation tracking is disabled','Enable it under Organization info & files.','go-library','Back to document library');
 return title(orgName()+' / Legislation','Legislation & bill writing','Draft bills and resolutions, then track official outcomes with their original sources.')+
 '<section class="surface card lh808-doc-main"><div class="lhi-section-title"><div><h2>Legislation register</h2><p>Drafts are private. No bill is submitted or marked passed automatically.</p></div><div class="lhi-bottom-actions">'+button('+ Write bill','bill-new','primary')+linkBtn('Import docket →','go-upload')+'</div></div>'+
 '<div class="lhi-group-toolbar"><label>Search legislation<input type="search" data-lh808-bill-search placeholder="Title, number, committee or sponsor"></label><label>Status<select data-lh808-bill-status><option value="">All statuses</option>'+[...new Set(list.map(r=>r.status||'Draft'))].sort().map(status=>'<option>'+esc(status)+'</option>').join('')+'</select></label></div>'+
 (list.length?'<p data-lh808-bill-count class="lhi-subtle">'+list.length+' records</p>'+list.map(r=>'<div class="lhi-doc-row" data-lh808-bill-row data-status="'+esc(r.status||'Draft')+'" data-search="'+esc([r.title,r.identifier,r.committee,r.sponsor,r.billType].filter(Boolean).join(' ').toLowerCase())+'"><span class="lhi-file-symbol">▤</span><span class="lhi-doc-text"><strong>'+esc(r.title)+'</strong><small>'+esc([r.identifier,r.billType,r.committee,r.status||'Draft'].filter(Boolean).join(' · '))+'</small></span>'+button(r.status==='Draft'?'Edit draft':'Open bill','bill-open','secondary','data-id="'+esc(r.id)+'"')+'</div>').join(''):empty('No legislation tracked yet','Write a bill or import an official docket.','bill-new','Write your first bill'))+
 '<div class="lhi-subtle">Legislation is scoped to this organization.</div></section>';
}
function saveBillDraft(model,orgId,id,values){
 const o=arr(model.orgs).find(x=>String(x.id)===String(orgId));if(!o)throw Error('Organization no longer exists');
 const rows=arr(model.orgLegislation),record=id?rows.find(x=>String(x.id)===String(id)&&String(x.orgId)===String(orgId)):null;
 if(id&&!record)throw Error('Bill no longer exists in this organization');
 const title=cut(values.title,240).trim();if(!title)throw Error('A bill title is required');
 const allowedStatus=['Draft','Introduced','In Committee','Passed','Tabled','Withdrawn'];
 const nextStatus=values.status!==undefined&&allowedStatus.includes(String(values.status))?String(values.status):'';
 const patch={title,identifier:cut(values.identifier,120),committee:cut(values.committee,240),sponsor:cut(values.sponsor,240),billType:['Bill','Resolution','Motion'].includes(values.billType)?values.billType:'Bill',...(nextStatus?{status:nextStatus}:{}),draftText:cut(values.draftText,100000),draftUpdatedAt:new Date().toISOString()};
 if(record){Object.assign(record,patch);return record;}
 const next={...patch,id:globalThis.crypto.randomUUID(),orgId:String(orgId),status:nextStatus||'Draft',createdAt:new Date().toISOString()};
 model.orgLegislation=rows;rows.push(next);return next;
}
function openBill(id=''){
 const orgId=org,record=id?arr(state.orgLegislation).find(x=>String(x.id)===String(id)&&String(x.orgId)===String(orgId)):null;if(id&&!record)return;
 const dialog=document.createElement('dialog');dialog.className='lh805-bill-dialog';dialog.setAttribute('aria-label',id?'Edit legislation':'Write bill');
 const node=(tag,txt)=>{const x=document.createElement(tag);if(txt)x.textContent=txt;return x;};
 const form=node('form');form.append(node('h2',id?'Edit legislation':'Write bill'),node('p','Private draft · '+orgName()+' · '+(record?.status||'Draft')));
 const controls={};
 for(const [key,label] of [['title','Title'],['identifier','Bill number'],['committee','Committee'],['sponsor','Sponsor / author'],['billType','Type'],['status','Official status'],['draftText','Bill text']]){
  const l=node('label',label),v=node(key==='draftText'?'textarea':(key==='billType'||key==='status')?'select':'input');v.name=key;
  if(key==='billType')for(const type of ['Bill','Resolution','Motion']){const opt=node('option',type);opt.value=type;v.append(opt);}
  if(key==='status')for(const st of [...new Set(['Draft','Introduced','In Committee','Passed','Tabled','Withdrawn',...(record?.status?[record.status]:[])])]){const opt=node('option',st);opt.value=st;v.append(opt);}
  if(key==='draftText'){v.rows=16;v.placeholder='Purpose, findings, provisions, implementation and effective date…';}
  if(key==='title')v.required=true;
  v.value=record?.[key]??(key==='billType'?'Bill':key==='status'?'Draft':key==='draftText'?(record?.description||''):'');controls[key]=v;l.append(v);form.append(l);
 }
 const actions=node('div'),cancel=node('button','Cancel'),submit=node('button','Save draft'),message=node('p');actions.className='lhi-bottom-actions';cancel.type='button';cancel.className='lhi-btn secondary';submit.type='submit';submit.className='lhi-btn primary';message.setAttribute('role','alert');actions.append(cancel,submit);form.append(message,actions);dialog.append(form);
 cancel.onclick=()=>dialog.close();form.onsubmit=e=>{e.preventDefault();try{if(org!==orgId)throw Error('Switch back to the original organization before saving');saveBillDraft(state,orgId,id,Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,v.value])));save();dialog.close();render();}catch(err){message.textContent=err.message;}};
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();
}
function recapPage(){
 if(!current)return '';
 return title(orgName()+' / Meeting recap','Generated meeting recap · Draft','Edit before saving. This is not official minutes and will never be distributed automatically.')+
 '<div class="lhi-clarify">A generated recap summarizes extracted meeting information, but it does not certify decisions or replace the original minutes.</div>'+
 '<label class="lhi-field">Editable draft<textarea data-oi-input="recap" rows="16">'+esc(recapText)+'</textarea></label>'+
 '<div class="lhi-bottom-actions">'+button('Cancel','go-summary','secondary')+button('Save editable draft','save-recap','primary')+'</div>';
}

function render(){
 const host=root();if(!host)return;
 const page=tab==='upload'?uploadPage():tab==='review'?reviewPage():tab==='apply'?applyPage():tab==='history'?historyPage():tab==='summary'?summaryPage():tab==='legislation'?legislationPage():tab==='document'?detail():tab==='recap'?recapPage():library();
 host.innerHTML='<div class="lhi-work">'+showError()+showNotice()+busyText()+page+'</div>'+editor();
 const review=host.querySelector('.lhi-simple-review');if(review){const source=review.querySelector('.lhi-simple-source'),summary=review.querySelector('.lhi-simple-overview'),heading=review.querySelector('.lhi-simple-heading'),list=review.querySelector('.lhi-simple-list'),footer=review.querySelector('.lhi-simple-footer');if(source&&heading&&list&&footer){const layout=document.createElement('div'),left=document.createElement('section'),right=document.createElement('section');layout.className='lh807-import-grid';left.className='surface card lh807-import-card';right.className='surface card lh807-import-card';source.before(layout);layout.append(left,right);left.append(source);if(summary)left.append(summary);right.append(heading,list,footer)}}
 host.onclick=clicked;host.onchange=changed;host.oninput=typed;host.onkeydown=keyed;
 if(tab==='legislation'){const q=host.querySelector('[data-lh808-bill-search]'),status=host.querySelector('[data-lh808-bill-status]'),count=host.querySelector('[data-lh808-bill-count]');const filter=()=>{let n=0;for(const row of host.querySelectorAll('[data-lh808-bill-row]')){const match=(!q?.value||row.dataset.search.includes(q.value.trim().toLowerCase()))&&(!status?.value||row.dataset.status===status.value);row.hidden=!match;if(match)n++;}if(count)count.textContent=n+' records';};q?.addEventListener('input',filter);status?.addEventListener('change',filter);}

 const drop=host.querySelector('.lhi-drop');
 if(drop){
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('lhi-over')};
  drop.ondragleave=()=>drop.classList.remove('lhi-over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('lhi-over');if(e.dataTransfer?.files?.[0]){selectedFile=e.dataTransfer.files[0];notice='Selected: '+selectedFile.name;render()}};
 }
}
let selectedFile=null;
async function saveDecisions(){
 if(!current)return;
 const result=await api('review',{orgId:org,id:current.id,review:current.review||{}});
 current.review=result.review;notice='Review selections saved. No live records changed.';render();
}
async function setChoice(f,patch){
 if(!current)return;
 const previous=structuredClone(current.review||{});
 const currentChoice=decision(f);
 current.review={...(current.review||{}),[f.id]:{...currentChoice,...patch}};
 try{await saveDecisions()}catch(e){current.review=previous;error='Review could not be saved: '+normalError(e);render()}
}
function openDoc(id){current={id};tab='document';render();loadDoc(id)}
function clickLocked(){return !!busy}
async function handleUpload(){
 const file=selectedFile||root()?.querySelector('[data-oi-input="file"]')?.files?.[0];
 const paste=root()?.querySelector('[data-oi-input="paste"]')?.value.trim()||'';
 if(!file&&!paste){error='Choose a file or paste text before saving.';render();return}
 const form=new FormData();form.append('orgId',org);
 if(file)form.append('file',file,file.name);else{form.append('text',paste);form.append('title','Pasted document')}
 if(context.initiativeId)form.append('initiativeId',context.initiativeId);
 if(context.eventId)form.append('eventId',context.eventId);
 const uploadGroup=root()?.querySelector('[data-oi-input="upload-group"]')?.value||'';
 if(uploadGroup)form.append('groupId',uploadGroup);
 busy='Saving the original securely…';error='';render();
 try{
  const result=await api('upload',form);
  current=result.document;notice=result.duplicate?'This original was already saved; opening the existing record.':'Original saved privately. AI processing has not run.';
  selectedFile=null;busy='';
  if(result.duplicate&&current.status==='review')tab='review';
  else if(result.duplicate&&current.status==='applied')tab='summary';
  render();loadList();
 }catch(e){busy='';error=normalError(e);render()}
}
async function analyze(retry=false){
 if(!current?.id)return;
 const consent=retry?confirm('Reprocess the saved document with Cloudflare Workers AI? This replaces existing extracted suggestions and any un-applied review decisions. Original file and previously applied records stay unchanged.'):root()?.querySelector('[data-oi-input="consent"]')?.checked;
 if(!consent){if(!retry){error='Check the Cloudflare AI processing consent box before analyzing.';render()}return}
 busy='Reading the original and preparing source-supported meeting details and suggestions…';error='';render();
 try{
  const response=await api('extract',{id:current.id,orgId:org,consent:true,replaceReview:retry});
  current=response.document;tab='review';busy='';
  const amount=arr(current.findings).length,topics=arr(current.meeting?.agendaItems).length;
  notice=response.warning||('Text extracted: '+amount+' record suggestion'+(amount===1?'':'s')+' and '+topics+' agenda topic'+(topics===1?'':'s')+'. Review the information below.');
  render();loadList();
 }catch(e){busy='';error='Original preserved; processing failed: '+normalError(e);render()}
}
async function linkDocumentToMeeting(meetingId,docId=current?.id,returnToMeeting=false){
 if(!docId||!meetingId||busy)return;
 if(typeof cloudMeta==='undefined'||cloudMeta.dirty||cloudMeta.status==='syncing'||cloudMeta.status==='conflict'){
  error='Sync your pending workspace edits before attaching to a meeting.';render();return;
 }
 busy='Linking the existing document to your meeting…';error='';render();
 try{
  const result=await api('link-meeting',{orgId:org,id:docId,meetingId,baseRevision:Number(cloudMeta.revision||0)});
  busy='';
  if(result.state&&typeof cloudApplyRemote==='function'){
   cloudApplyRemote({state:result.state,revision:result.revision,updatedAt:result.updatedAt},'Document linked to organization meeting');
  }
  notice=result.alreadyLinked?'Document is already linked to this meeting.':'Document linked to the selected meeting. Open the meeting to see it under Linked source documents.';
  render();
 }catch(e){busy='';error='Document could not be attached to the meeting: '+normalError(e);render()}
}
async function attachDocument(){
 if(!current?.id||busy)return;
 if(isAttached(current)){notice='This document is already linked in your organization workspace.';render();return}
 if(typeof cloudMeta==='undefined'||cloudMeta.dirty||cloudMeta.status==='syncing'||cloudMeta.status==='conflict'){
  error='Your workspace has pending cloud changes. Sync them first, then add the document.';render();return;
 }
 const docId=current.id;
 busy='Adding the original document to your organization workspace…';error='';render();
 try{
  const result=await api('attach',{orgId:org,id:docId,baseRevision:Number(cloudMeta.revision||0)});
  busy='';
  if(result.state&&typeof cloudApplyRemote==='function'){
   cloudApplyRemote({state:result.state,revision:result.revision,updatedAt:result.updatedAt},'Organization document added to workspace');
  }
  notice=result.alreadyAttached?'This document is already in your workspace.':'Document added to the organization workspace. Find it in Organization info & files → Organization-wide resources'+(result.resource?.initiativeId?' and your initiative Files & links':'')+'.';
  render();
 }catch(e){busy='';error='Document was not added: '+normalError(e);render()}
}
async function confirmApply(){
 if(!selected().length){error='No reviewed findings have been selected.';render();return}
 if(typeof cloudMeta==='undefined'||cloudMeta.dirty||cloudMeta.status==='syncing'||cloudMeta.status==='conflict'){
  error='Sync your pending Life Hub changes first. Do not overwrite newer cloud work.';render();return;
 }
 if(!confirm('Apply '+selected().length+' selected findings to '+orgName()+'? This creates or updates real Life Hub records.'))return;
 busy='Applying approved changes and recording a reversible audit…';error='';render();
 try{
  const result=await api('apply',{id:current.id,orgId:org,baseRevision:Number(cloudMeta.revision||0)});
  busy='';current.status='applied';current.audit=result.audit;tab='summary';notice=result.alreadyApplied?'This import had already been applied.':'Approved changes applied successfully.';
  if(result.state&&typeof cloudApplyRemote==='function')cloudApplyRemote({state:result.state,revision:result.revision,updatedAt:result.updatedAt},'Import applied to Life Hub');
  render();await loadDoc(current.id);await loadList();
 }catch(e){busy='';error=normalError(e);render()}
}
async function undoImport(){
 if(!['applied','partially_undone'].includes(current?.status||''))return;
 if(typeof cloudMeta==='undefined'||cloudMeta.dirty||cloudMeta.status==='conflict'){
  error='Sync your device changes before undoing an import.';render();return;
 }
 if(!confirm('Undo only changes that are still unchanged since this import? Newer edits will be preserved.'))return;
 busy='Checking each imported change against your current records…';error='';render();
 try{
  const result=await api('undo',{id:current.id,orgId:org,baseRevision:Number(cloudMeta.revision||0)});
  undoConflicts=result.conflicts||[];
  current.status=result.status;current.audit=result.audit;busy='';tab='summary';
  notice=result.undone.length+' change(s) safely reversed.'+(undoConflicts.length?' '+undoConflicts.length+' newer edits preserved.':'');
  if(result.state&&typeof cloudApplyRemote==='function')cloudApplyRemote({state:result.state,revision:result.revision,updatedAt:result.updatedAt},'Safe import undo complete');
  render();await loadDoc(current.id);await loadList();
 }catch(e){busy='';undoConflicts=e.data?.conflicts||[];error=normalError(e);render()}
}
async function saveEditor(){
 if(!current||!drawerId)return;
 const f=groupedFindings().find(x=>x.id===drawerId);if(!f)return;
 const overrides={};
 root().querySelectorAll('[data-oi-field]').forEach(el=>{overrides[el.dataset.oiField]=el.value.trim()});
 const matchBox=root().querySelector('[data-oi-input="use-match"]');
 const previous=decision(f);
 const matchId=matchBox?(matchBox.checked?(f.match?.id||null):null):(previous.matchId??null);
 drawerId='';
 await setChoice(f,{decision:previous.decision==='dismiss'?'pending':previous.decision,reviewed:previous.reviewed||false,overrides,matchId});
 notice='Your manual edits were saved as a draft. Nothing has been added to your workspace.';
 render();
}
async function approveEditor(){
 if(!current||!drawerId)return;
 const f=groupedFindings().find(x=>x.id===drawerId);if(!f)return;
 if(!f.evidenceVerified){error='Source excerpt could not be verified. You may dismiss the suggestion or retry extraction, but cannot apply unsupported information.';drawerId='';render();return}
 const overrides={};
 root().querySelectorAll('[data-oi-field]').forEach(el=>{overrides[el.dataset.oiField]=el.value.trim()});
 const matchBox=root().querySelector('[data-oi-input="use-match"]');
 const matchId=matchBox?(matchBox.checked?(f.match?.id||null):null):(decision(f).matchId??(f.match?.id||null));
 drawerId='';
 await setChoice(f,{decision:'approve',reviewed:true,overrides,matchId});
}
function recap(){
 if(!current)return;
 recapText='MEETING RECAP · DRAFT — Not official minutes\n\nSource: '+current.filename+'\n\nDiscussion highlights\n'+(current.summary||'No verified discussion summary available.')+
 '\n\nApproved follow-up items\n'+selected().filter(f=>f.category==='task').map(f=>'- '+(f.overrides?.title||f.title)).join('\n')+
 '\n\nLegislation and decisions\n'+selected().filter(f=>['legislation','decision'].includes(f.category)).map(f=>'- '+f.title+' (reviewed item)').join('\n')+
 '\n\nOpen the original document to verify the source before distribution.';
 go('recap');
}
function saveRecap(){
 const body=root()?.querySelector('[data-oi-input="recap"]')?.value.trim()||recapText;
 if(!body){error='Write a recap before saving.';render();return}
 try{
  const note=window.LifeHubOrganizationsV654?.createNote({orgId:org,initiativeId:current.context?.initiativeId||'',eventId:current.context?.eventId||'',title:'Meeting recap — '+current.title,type:'Meeting Notes'});
  if(!note)throw Error('Notes are not available');
  note.title='Meeting recap — '+current.title;note.body=body;note.generatedDraft=true;note.sourceDocumentId=current.id;
  if(typeof save==='function')save();
  tab='summary';notice='Editable recap saved as a draft note. It has not been shared or substituted for official minutes.';render();
 }catch(e){error=normalError(e);render()}
}
async function changeGroup(operation,groupId,name){
 if(typeof cloudMeta==='undefined'||cloudMeta.dirty||cloudMeta.status==='syncing'||cloudMeta.status==='conflict'){
  error='Sync pending workspace edits before changing document groups.';render();return;
 }
 busy='Saving document groups…';error='';showGroupEditor=true;render();
 try{
  const response=await api('groups',{orgId:org,operation,groupId,name,baseRevision:Number(cloudMeta.revision||0)});
  busy='';if(response.state&&typeof cloudApplyRemote==='function')cloudApplyRemote({state:response.state,revision:response.revision,updatedAt:response.updatedAt},'Document groups saved');
  if(groupId&&operation==='delete'&&groupFilter===groupId)groupFilter='unfiled';
  notice='Document groups saved for '+orgName()+'.';render();
 }catch(e){busy='';error='Could not save group: '+normalError(e);render()}
}
async function categorizeCurrent(groupId){
 if(!current?.id)return;
 const previous=structuredClone(current);
 try{
  const result=await api('categorize',{orgId:org,id:current.id,groupId});
  current={...current,context:result.document.context};
  docs=docs.map(d=>String(d.id)===String(current.id)?{...d,context:current.context}:d);
  notice='Document moved to '+groupName(current)+'.';render();
 }catch(e){current=previous;error='Could not move document: '+normalError(e);render()}
}
function clicked(e){
 const el=e.target.closest?.('[data-oi]');if(!el||clickLocked())return;
 const op=el.dataset.oi,id=el.dataset.id;
 if(op==='bill-new'){openBill();return}
 if(op==='bill-open'){openBill(id);return}
 if(op==='clear-error'){error='';render();return}
 if(op==='go-library'){go('library');return}
 if(op==='go-history'){go('history');return}
 if(op==='go-upload'){if(!(tab==='document'&&current?.status==='saved'))current=null;go('upload');return}
 if(op==='go-review'){go('review');return}
 if(op==='go-summary'){go('summary');return}
 if(op==='go-apply'){if(selected().length)go('apply');return}
 if(op==='open-doc'){openDoc(id);return}
 if(op==='type-filter'){type=el.dataset.type;render();return}
 if(op==='group-add'){const name=root()?.querySelector('[data-oi-input="new-group"]')?.value?.trim();if(!name){error='Enter a group name.';render();return}changeGroup('create','',name);return}
 if(op==='group-rename'){const item=documentGroups().find(g=>String(g.id)===String(id));if(!item)return;const name=prompt('Rename this document group:',item.name);if(name!==null&&name.trim())changeGroup('rename',id,name.trim());return}
 if(op==='group-delete'){const item=documentGroups().find(g=>String(g.id)===String(id));if(item&&confirm('Delete group "'+item.name+'"? Its documents will become Unfiled.'))changeGroup('delete',id,'');return}

 if(op==='toggle-group'){if(openGroups.has(id))openGroups.delete(id);else openGroups.add(id);render();return}
 if(op==='edit-finding'){drawerId=id;render();return}
 if(op==='review-select'){
  const finding=groupedFindings().find(f=>f.id===id);
  if(!finding)return;
  if(!finding.evidenceVerified){error='This suggestion cannot be selected because its source excerpt was not verified. Open the original document to check it.';render();return}
  drawerId=finding.id;error='';render();return;
 }
 if(op==='close-drawer'){drawerId='';render();return}
 if(op==='upload-original'){handleUpload();return}
 if(op==='analyze'){analyze();return}
 if(op==='retry-extraction'){analyze(true);return}
 if(op==='attach-document'){attachDocument();return}
 if(op==='link-meeting'){const choice=root()?.querySelector('[data-oi-input="meeting-link"]')?.value;if(!choice){error='Choose a meeting from the list first.';render();return}linkDocumentToMeeting(choice);return}
 if(op==='apply-import'){confirmApply();return}
 if(op==='undo-import'){undoImport();return}
 if(op==='recap'){recap();return}
 if(op==='save-recap'){saveRecap();return}
 if(op==='sync-before-apply'){if(typeof cloudPush==='function')cloudPush(false,false);notice='Sync requested. Confirm Cloud status is Synced before applying.';render();return}
 if(op==='dismiss'||op==='unselect'||op==='editor-dismiss'){
  const f=groupedFindings().find(x=>x.id===(op==='editor-dismiss'?drawerId:id));
  drawerId='';if(f)setChoice(f,{decision:op==='unselect'?'pending':'dismiss',reviewed:false});return;
 }
 if(op==='select-all-simple'){
  const eligible=groupedFindings().filter(f=>f.evidenceVerified&&!f.requiresIndividual);
  if(!eligible.length)return;
  const previous=structuredClone(current.review||{});
  current.review={...(current.review||{})};
  eligible.forEach(f=>{current.review[f.id]={...decision(f),decision:'approve',reviewed:false}});
  saveDecisions().catch(err=>{current.review=previous;error=normalError(err);render()});
  return;
 }
 if(op==='editor-save'){saveEditor();return}
 if(op==='select-finding'){const f=groupedFindings().find(x=>x.id===id);if(f){if(f.requiresIndividual){drawerId=id;render()}else setChoice(f,{decision:'approve',reviewed:false})}return}
 if(op==='editor-approve'){approveEditor();return}
 if(op==='approve-safe'){
  const group=el.dataset.category,eligible=groupedFindings().filter(f=>f.category===group&&!f.requiresIndividual&&f.evidenceVerified);
  const prior=structuredClone(current.review||{});
  for(const f of eligible)current.review[f.id]={...decision(f),decision:'approve',reviewed:false};
  saveDecisions().catch(err=>{current.review=prior;error=normalError(err);render()});return;
 }
}
function changed(e){
 const el=e.target;
 if(el.dataset.oiInput==='group-filter'){groupFilter=el.value;render();return}
 if(el.dataset.oiInput==='type-select'){type=el.value;render();return}
 if(el.dataset.oiInput==='document-group'){categorizeCurrent(el.value);return}

 if(el.matches?.('[data-oi-input="select"]')){
  const f=groupedFindings().find(x=>x.id===el.dataset.id);
  if(f&&!f.requiresIndividual&&f.evidenceVerified)setChoice(f,{decision:el.checked?'approve':'pending',reviewed:false});
 }
 if(el.matches?.('[data-oi-input="file"]')&&el.files?.length){selectedFile=el.files[0];notice='Selected file: '+selectedFile.name;render()}
}
function typed(e){
 const el=e.target;
 if(el.dataset.oiInput==='search'){
  query=el.value;clearTimeout(searchTimer);searchTimer=setTimeout(()=>{loadList().then(()=>{const search=root()?.querySelector('[data-oi-input="search"]');if(search){search.focus();search.setSelectionRange(query.length,query.length)}})},360);
 }
 if(el.dataset.oiInput==='recap')recapText=el.value;
}
function keyed(e){if(e.key==='Escape'&&drawerId){drawerId='';render()}}
async function mountMeeting(info){
 const host=document.getElementById('lhe-import-meeting-docs');if(!host)return;
 try{
  const orgId=String(info.orgId||''),meetingId=String(info.meetingId||'');
  const data=await api('documents?orgId='+encodeURIComponent(orgId));
  const event=arr(state.events).find(e=>String(e.id)===meetingId&&String(e.orgId)===orgId);
  if(!event||!host.isConnected)return;
  const linked=arr(data.documents).filter(d=>String(d.context?.eventId||'')===meetingId||arr(event.importDocumentIds).some(id=>String(id)===String(d.id)));
  const available=arr(data.documents).filter(d=>!linked.some(x=>String(x.id)===String(d.id)));
  host.innerHTML=(linked.length?linked.map(d=>'<div class="lhi-meeting-source lhi-autofill-source"><span>▤ <a href="/api/org-import/file?orgId='+encodeURIComponent(orgId)+'&id='+encodeURIComponent(d.id)+'">'+esc(d.filename)+'</a><small>'+esc(d.docType)+'</small></span><span class="lhi-autofill-source-actions"><button type="button" class="lhi-btn secondary" data-preview-meeting-doc="'+esc(d.id)+'">Preview autofill</button><button type="button" class="lhi-btn primary" data-save-meeting-doc="'+esc(d.id)+'">Save document details</button></span></div>').join(''):'<p class="lhe-empty">No linked documents yet.</p>')+
   '<div id="lhi-meeting-autofill-preview" aria-live="polite"></div>'+
   (available.length?'<div class="lhi-meeting-picker"><label for="lhiMeetingExistingDoc">Attach a document from your library<select id="lhiMeetingExistingDoc"><option value="">Choose saved document</option>'+
    available.map(d=>'<option value="'+esc(d.id)+'">'+esc(d.filename)+'</option>').join('')+'</select></label><button type="button" class="lhi-btn primary" data-link-existing-meeting-doc>Attach document</button></div>':
    '<p class="lhi-muted">All saved documents are linked, or no documents have been imported yet.</p>');
  const previewHost=host.querySelector('#lhi-meeting-autofill-preview');
  const showProblem=message=>{if(!previewHost)return;let area=previewHost.querySelector('[data-autofill-feedback]');if(!area){area=document.createElement('div');area.setAttribute('data-autofill-feedback','');previewHost.prepend(area)}area.innerHTML='<p role="alert" class="lhi-warning">'+esc(message)+'</p>'};
  for(const saveBtn of host.querySelectorAll('[data-save-meeting-doc]')){
   saveBtn.onclick=async e=>{
    e.preventDefault();e.stopPropagation();
    const docId=saveBtn.dataset.saveMeetingDoc;
    if(!docId)return;
    if(typeof cloudMeta==='undefined'||cloudMeta.dirty||cloudMeta.status==='syncing'||cloudMeta.status==='conflict'){
     showProblem('Sync pending workspace edits, then save document details to the meeting.');return;
    }
    saveBtn.disabled=true;saveBtn.textContent='Reading document…';
    try{
     const preview=await api('meeting-autofill-preview',{orgId,meetingId,id:docId,consent:true});
     const p=preview.proposal||{},existing=preview.existing||{};
     const fields={agenda:!!p.agenda,date:!!p.date&&!existing.date,start:!!p.start&&!existing.start,location:!!p.location&&!existing.location,discussions:!!p.discussions?.length,decisions:!!p.decisions?.length,actions:!!p.actions?.length};
     if(!Object.values(fields).some(Boolean)){showProblem('The meeting already has these details, or this document has nothing new to add.');return}
     const summary=[p.agenda?'Agenda topics: '+p.agenda:'',fields.date?'Date: '+p.date:'',fields.start?'Time: '+asTwelveHour(p.start):'',fields.location?'Location: '+p.location:'',fields.discussions?'Discussion notes: '+p.discussions.length:'',fields.decisions?'Confirmed decisions: '+p.decisions.length:'',fields.actions?'Follow-up tasks to create: '+p.actions.length:''].filter(Boolean).join('\\n');
     if(!confirm('Save these document details to the existing meeting? Existing agenda entries will be preserved.\\n\\n'+summary))return;
     saveBtn.textContent='Saving to meeting…';
     const applied=await api('meeting-autofill-apply',{orgId,meetingId,id:docId,consent:true,fields,outcomes:{discussions:p.discussions||[],decisions:p.decisions||[],actions:p.actions||[]},baseRevision:Number(cloudMeta.revision||0)});
     if(applied.state&&typeof cloudApplyRemote==='function')cloudApplyRemote({state:applied.state,revision:applied.revision,updatedAt:applied.updatedAt},'Meeting agenda saved successfully');
     const updatedHost=document.getElementById('lhe-import-meeting-docs');
     if(updatedHost){await mountMeeting(info);const fresh=document.getElementById('lhe-import-meeting-docs');if(fresh){const notice=document.createElement('p');notice.className='lhi-autofill-success';notice.setAttribute('role','status');notice.textContent=applied.alreadyCurrent?'This meeting already had the agenda details.':'Saved document details to meeting successfully.';fresh.prepend(notice)}}
    }catch(err){showProblem('Could not save agenda: '+normalError(err))}
    finally{if(saveBtn.isConnected){saveBtn.disabled=false;saveBtn.textContent='Save document details'}}
   };
  }
  for(const btn of host.querySelectorAll('[data-preview-meeting-doc]')){
   btn.onclick=async ev=>{
    ev.stopPropagation();
    const docId=btn.dataset.previewMeetingDoc;
    if(!docId)return;
    btn.disabled=true;btn.textContent='Reading document…';
    try{
     const result=await api('meeting-autofill-preview',{orgId,meetingId,id:docId,consent:true});
     const proposal=result.proposal||{},existing=result.existing||{},fields=[['agenda','Agenda items'],['date','Date (if blank)'],['start','Time (if blank)'],['location','Location (if blank)']];
     const details=fields.map(([key,label])=>{
      const value=key==='start'?asTwelveHour(proposal[key]):proposal[key]||'';
      if(!value)return '';
      return '<label class="lhi-autofill-field"><input type="checkbox" data-autofill-field="'+key+'" '+(key==='agenda'||!existing[key]?'checked':'disabled')+'><span><strong>'+esc(label)+'</strong><small>'+esc(key!=='agenda'&&existing[key]?'Already entered: '+existing[key]:'From '+result.filename)+'</small><pre>'+esc(value)+'</pre></span></label>';
     }).join('');
     const outcomeGroups=[['discussions','Discussion & minutes','text'],['decisions','Confirmed decisions','text'],['actions','Follow-up actions','title']];
     const outcomeDetails=outcomeGroups.map(([key,label,field])=>{
      const items=Array.isArray(proposal[key])?proposal[key]:[];
      if(!items.length)return '';
      return '<section class="lhi-autofill-outcomes"><h4>'+esc(label)+'</h4><p>Choose which source-supported entries to save.</p>'+
       items.map((item,i)=>'<label class="lhi-autofill-field"><input type="checkbox" data-autofill-outcome="'+key+'" data-outcome-index="'+i+'" checked><span><strong>'+esc(item[field])+'</strong>'+
       (key==='actions'?'<small>'+esc([item.assignee?'Owner: '+item.assignee:'Owner not specified',item.dueDate?'Due: '+item.dueDate:'No due date stated'].join(' · '))+'</small>':'')+
       '<small>Source: '+esc(item.sourceQuote)+'</small></span></label>').join('')+'</section>';
     }).join('');
     if(previewHost)previewHost.innerHTML='<div class="lhi-autofill-panel"><div data-autofill-feedback role="status" aria-live="polite"></div><div class="lhi-autofill-top"><h3>Preview meeting autofill</h3><button type="button" class="lhi-btn primary" data-autofill-save>Save to meeting</button></div><p>Review the information extracted from '+esc(result.filename)+'. Existing agenda entries are preserved, and already-filled date, time, and location are not replaced. Minutes and decisions are never inferred from an agenda.</p>'+details+outcomeDetails+
      '<div class="lhi-autofill-actions"><button type="button" class="lhi-btn secondary" data-autofill-cancel>Cancel</button><button type="button" class="lhi-btn primary" data-autofill-save>Save to meeting</button></div></div>';
     if(previewHost){
      previewHost.scrollIntoView?.({behavior:'smooth',block:'nearest'});
      previewHost.querySelectorAll('[data-autofill-cancel]').forEach(cancel=>cancel.onclick=()=>{previewHost.innerHTML=''});
      const saveButtons=[...previewHost.querySelectorAll('[data-autofill-save]')];
      const saveAction=async e=>{
       e.stopPropagation();e.preventDefault();
       if(typeof cloudMeta==='undefined'||cloudMeta.dirty||cloudMeta.status==='syncing'||cloudMeta.status==='conflict'){
        showProblem('Sync pending Life Hub edits before autofilling this meeting. Your selections have been preserved.');return;
       }
       const selected={};previewHost.querySelectorAll('[data-autofill-field]').forEach(input=>{selected[input.dataset.autofillField]=input.checked&&!input.disabled});
       const outcomes={discussions:[],decisions:[],actions:[]};
       previewHost.querySelectorAll('[data-autofill-outcome]').forEach(input=>{
        if(input.checked){const key=input.dataset.autofillOutcome,idx=Number(input.dataset.outcomeIndex);if(outcomes[key]&&proposal[key]?.[idx])outcomes[key].push(proposal[key][idx])}
       });
       for(const key of Object.keys(outcomes))selected[key]=outcomes[key].length>0;
       if(!Object.values(selected).some(Boolean)){showProblem('Select at least one available field. Your preview remains open.');return}
       saveButtons.forEach(save=>{save.disabled=true;save.textContent='Saving…'});
       try{
        const applied=await api('meeting-autofill-apply',{orgId,meetingId,id:docId,consent:true,fields:selected,outcomes,baseRevision:Number(cloudMeta.revision||0)});
        if(applied.state&&typeof cloudApplyRemote==='function'){
         cloudApplyRemote({state:applied.state,revision:applied.revision,updatedAt:applied.updatedAt},'Meeting autofill saved');
        }
        const target=document.getElementById('lhe-import-meeting-docs');
        if(target){
         const success=document.createElement('p');success.className='lhi-autofill-success';success.setAttribute('role','status');
         success.textContent=applied.alreadyCurrent?'Meeting already contains these details. No changes were needed.':'Saved to meeting: '+(applied.changed||[]).join(', ')+'.';
         target.prepend(success);
         mountMeeting(info);
        }
       }catch(err){
        saveButtons.forEach(save=>{save.disabled=false;save.textContent='Save to meeting'});
        showProblem('Save failed: '+normalError(err));
       }
      };
      saveButtons.forEach(save=>save.onclick=saveAction);
     }
    }catch(err){showProblem(normalError(err))}
    finally{btn.disabled=false;btn.textContent='Autofill meeting'}
   };
  }
  const linkBtn=host.querySelector('[data-link-existing-meeting-doc]');
  if(linkBtn)linkBtn.onclick=async ev=>{
   ev.stopPropagation();
   const selected=host.querySelector('#lhiMeetingExistingDoc')?.value;
   if(!selected){showProblem('Choose a saved document first.');return}
   if(typeof cloudMeta==='undefined'||cloudMeta.dirty||cloudMeta.status==='syncing'||cloudMeta.status==='conflict'){
    showProblem('Sync your pending workspace changes, then try again.');return;
   }
   linkBtn.disabled=true;linkBtn.textContent='Attaching…';
   try{
    const result=await api('link-meeting',{orgId,id:selected,meetingId,baseRevision:Number(cloudMeta.revision||0)});
    if(result.state&&typeof cloudApplyRemote==='function')cloudApplyRemote({state:result.state,revision:result.revision,updatedAt:result.updatedAt},'Document linked to existing meeting');
    const target=document.getElementById('lhe-import-meeting-docs');
    if(target)mountMeeting(info);
   }catch(err){linkBtn.disabled=false;linkBtn.textContent='Attach document';showProblem(normalError(err))}
  };
 }catch{if(host.isConnected)host.textContent='Linked document information is temporarily unavailable.'}
}
window.LifeHubOrgImportV660={mount,navigate,render,loadList,loadDoc,mountMeeting,saveBillDraft};
})();
