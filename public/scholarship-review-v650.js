/* Scholarships v650: school-owned scholarships; reversible expiration/ineligibility review. */
(()=>{
'use strict';
if(window.LifeHubScholarshipReviewV650)return;
const e=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const n=x=>String(x||'').trim().toLowerCase();
// Match the exact opportunity categories displayed by the modern School scholarship tracker.
// The old scholarship-only check excluded fellowships, programs, conferences, and generic opportunities.
const scholarship=x=>{const type=n(x?.type);if(x?.scholarshipArchived||x?.scholarshipEligibility||/scholarship/i.test(String(x?.name||x?.title||'')))return true;return !['job','internship'].includes(type)&&(type.includes('scholarship')||type.includes('fellowship')||type.includes('conference')||type.includes('academic program')||type.includes('student program')||type==='opportunity')};
const awarded=x=>/awarded|won|received|accepted/i.test(String(x.status||''));
const submitted=x=>/applied|submitted|finalist|interview|awarded|won|received|accepted/i.test(String(x.status||''));
const iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x:'';
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const deadlinePassed=(x,reference=today())=>Boolean(iso(x.deadline)&&x.deadline<reference);
function status(x,reference=today()){
 if(x.scholarshipArchived)return 'Archived';
 if(x.scholarshipEligibility==='ineligible')return 'Marked ineligible';
 if(deadlinePassed(x,reference))return submitted(x)?'Past deadline · application/history retained':'Past deadline';
 if(!iso(x.deadline))return 'Deadline unknown';
 return 'Deadline upcoming';
}
function candidates(records,reference=today()){
 return records.filter(scholarship).map(x=>({record:x,reason:status(x,reference),preselect:!x.scholarshipArchived&&(x.scholarshipEligibility==='ineligible'||(deadlinePassed(x,reference)&&!submitted(x)))}));
}
function archive(ids,reason){
 const matches=new Set(ids.map(String));let count=0;
 state.opportunities.forEach(x=>{if(!scholarship(x)||!matches.has(String(x.id))||x.scholarshipArchived)return;x.scholarshipArchived=true;x.scholarshipArchivedAt=new Date().toISOString();x.scholarshipArchiveReason=reason[String(x.id)]||'Expired or reviewed for eligibility';count++});
 if(count)save();return count;
}
function restore(ids){
 const matches=new Set(ids.map(String));let count=0;
 state.opportunities.forEach(x=>{if(!scholarship(x)||!matches.has(String(x.id))||!x.scholarshipArchived)return;x.scholarshipArchived=false;x.scholarshipArchivedAt='';x.scholarshipArchiveReason='';count++});if(count)save();return count;
}

function auditTitleKey(value){
 return String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();
}
function parseAuditCsv(input){
 const text=String(input||'').replace(/^\uFEFF/,'');
 const rows=[];let cells=[],value='',quoted=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quoted){
   if(ch==='"'&&text[i+1]==='"'){value+='"';i++}
   else if(ch==='"')quoted=false;
   else value+=ch;
  }else if(ch==='"'&&value==='')quoted=true;
  else if(ch===','){cells.push(value);value=''}
  else if(ch==='\n'||ch==='\r'){
   if(ch==='\r'&&text[i+1]==='\n')i++;
   cells.push(value);value='';
   if(cells.some(x=>x.trim()))rows.push(cells);
   cells=[];
  }else value+=ch;
 }
 if(quoted)throw new Error('CSV contains an unfinished quoted field.');
 cells.push(value);if(cells.some(x=>x.trim()))rows.push(cells);
 if(rows.length<2)throw new Error('Audit CSV has no scholarship rows.');
 const header=rows.shift().map(x=>x.trim().toLowerCase());
 const at=(names)=>names.map(name=>header.indexOf(name)).find(i=>i>=0);
 const titleIndex=at(['scholarship / opportunity','scholarship','opportunity']);
 const assessmentIndex=at(['updated review status','eligibility assessment']);
 if(titleIndex===undefined||assessmentIndex===undefined)throw new Error('Choose the sample scholarship eligibility audit CSV, not the original scholarship list. Required columns: Scholarship / Opportunity and Updated review status (or Eligibility assessment).');
 return rows.map(row=>({name:row[titleIndex]||'',assessment:row[assessmentIndex]||''})).filter(x=>x.name.trim());
}
function reconcileAudit(rows,records){
 const byKey=new Map();
 records.filter(scholarship).forEach(o=>{
  const key=auditTitleKey(o.name);if(!key)return;
  if(!byKey.has(key))byKey.set(key,[]);
  byKey.get(key).push(o);
 });
 const matched=[],unmatched=[],ambiguous=[];
 rows.forEach(row=>{
  const key=auditTitleKey(row.name),hits=byKey.get(key)||[];
  if(hits.length===1)matched.push({...row,record:hits[0]});
  else if(hits.length>1)ambiguous.push(row);
  else unmatched.push(row);
 });
 return {matched,unmatched,ambiguous};
}
const confirmedIneligibleLabel=text=>/^(ineligible|likely ineligible)\b/i.test(String(text||'').trim());

function open(){
 const previous=document.getElementById('lh-scholar-review');previous?.remove();
 const rows=candidates(state.opportunities),archived=rows.filter(x=>x.record.scholarshipArchived),active=rows.filter(x=>!x.record.scholarshipArchived),prechecked=active.filter(x=>x.preselect).length;
 const node=document.createElement('div');node.id='lh-scholar-review';node.className='lhcw-drawer';
 node.innerHTML='<div class="lhcw-backdrop" data-sch-close></div><aside class="lhcw-editor" role="dialog" aria-modal="true" aria-label="Review scholarships" tabindex="-1">'+
 '<div class="lhcw-editor-head"><div><h2>Review scholarships</h2></div><button class="lhcw-button lhcw-light" data-sch-close type="button">×</button></div>'+
 '<div class="lhcw-editor-body"><p class="lh839-review-summary"><strong>'+prechecked+'</strong> suggested for archive · '+active.length+' active · '+archived.length+' archived</p>'+ 
 '<div class="lhcw-form-section"><h3>Current scholarships</h3>'+
 '<div class="lh-sch-tools" style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0">'+
 '<input type="search" id="lh-sch-search" placeholder="Search scholarship or organization…" aria-label="Search scholarships" style="flex:1 1 220px;min-width:0;padding:10px;border:1px solid var(--lh-line,var(--line));border-radius:10px">'+
 '<select id="lh-sch-filter" aria-label="Filter scholarships" style="padding:10px;border:1px solid var(--lh-line,var(--line));border-radius:10px"><option value="all">All current</option><option value="upcoming">Upcoming deadlines</option><option value="expired">Expired & unsubmitted</option><option value="unknown">Eligibility unknown</option><option value="ineligible">Marked not eligible</option></select></div>'+
 '<div class="lh-sch-tools" style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px">'+
 '<button type="button" class="lhcw-button lhcw-light" id="lh-sch-select-visible">Select all visible</button>'+
 '<button type="button" class="lhcw-button lhcw-light" id="lh-sch-clear-visible">Deselect visible</button>'+
 '<button type="button" class="lhcw-button lhcw-light" id="lh-sch-mark-ineligible">Mark selected not eligible</button>'+
 '<span id="lh-sch-selection-count" role="status" style="align-self:center;font-size:12px"></span></div>'+

 '<div id="lh-sch-current">'+(active.length?active.map(x=>{
 const o=x.record;return '<div class="lh-sch-row" data-sch-row="'+e(o.id)+'" data-sch-query="'+e(n([o.name,o.organization,o.deadline].join(' ')))+'" data-sch-status="'+e(x.reason)+'"><label><input type="checkbox" data-sch-archive="'+e(o.id)+'" '+(x.preselect?'checked':'')+'><span><strong>'+e(o.name)+'</strong><small>'+e(o.organization||'')+' · '+e(o.deadline||'No saved deadline')+' · '+e(x.reason)+'</small></span></label>'+
 '<select data-sch-eligibility="'+e(o.id)+'" aria-label="Eligibility for '+e(o.name)+'"><option value="" '+(!o.scholarshipEligibility?'selected':'')+'>Eligibility unknown</option><option value="eligible" '+(o.scholarshipEligibility==='eligible'?'selected':'')+'>Eligible</option><option value="ineligible" '+(o.scholarshipEligibility==='ineligible'?'selected':'')+'>Not eligible</option></select></div>';
 }).join('') :'<p>No current scholarships or programs. If your tracker has records, check that their Type is a school opportunity rather than Job or Internship.</p>')+'</div></div>'+
 '<div class="lhcw-form-section"><h3>Archived scholarships</h3><div id="lh-sch-archived">'+(archived.length?archived.map(x=>'<label class="lh-sch-archive"><input type="checkbox" data-sch-restore="'+e(x.record.id)+'"><span><strong>'+e(x.record.name)+'</strong><small>'+e(x.record.scholarshipArchiveReason||'Archived')+'</small></span></label>').join(''):'<p class="lhcw-hint">No archived scholarships.</p>')+'</div></div></div>'+
 '<footer class="lhcw-editor-foot"><button type="button" class="lhcw-button lhcw-light" data-sch-close>Cancel</button><button type="button" class="lhcw-button lhcw-primary" id="lh-sch-save">Save & archive</button></footer></aside>';
 document.body.appendChild(node);node.querySelectorAll('[data-sch-close]').forEach(x=>x.onclick=()=>node.remove());
 node.querySelectorAll('[data-sch-eligibility]').forEach(select=>select.onchange=()=>{
  const id=select.dataset.schEligibility,check=[...node.querySelectorAll('[data-sch-archive]')].find(x=>x.dataset.schArchive===id);
  if(select.value==='ineligible'&&check)check.checked=true;
  else if(select.value==='eligible'&&check&&!deadlinePassed(state.opportunities.find(x=>String(x.id)===id)))check.checked=false;
  updateSelection();
 });
 const searchInput=node.querySelector('#lh-sch-search'),filterInput=node.querySelector('#lh-sch-filter');
 const visibleRows=()=>[...node.querySelectorAll('[data-sch-row]')].filter(row=>!row.hidden);
 const updateSelection=()=>{
  const all=[...node.querySelectorAll('[data-sch-archive]')],count=all.filter(x=>x.checked).length;
  const visible=visibleRows().length;
  node.querySelector('#lh-sch-selection-count').textContent=count+' selected · '+visible+' visible';
 };
 const applyFilter=()=>{
  const query=n(searchInput.value),filter=filterInput.value;
  node.querySelectorAll('[data-sch-row]').forEach(row=>{
   const record=state.opportunities.find(o=>String(o.id)===row.dataset.schRow);
   const eligible=record?.scholarshipEligibility||'';
   const expired=record&&deadlinePassed(record)&&!submitted(record);
   const upcoming=record&&iso(record.deadline)&&!deadlinePassed(record);
   const matches=filter==='all'||(filter==='upcoming'&&upcoming)||(filter==='expired'&&expired)||(filter==='unknown'&&!eligible)||(filter==='ineligible'&&eligible==='ineligible');
   row.hidden=!(matches&&row.dataset.schQuery.includes(query));
   row.style.display=row.hidden?'none':'';
  });
  updateSelection();
 };
 searchInput.oninput=applyFilter;filterInput.onchange=applyFilter;
 node.querySelector('#lh-sch-select-visible').onclick=()=>{visibleRows().forEach(row=>{const box=row.querySelector('[data-sch-archive]');if(box)box.checked=true});updateSelection()};
 node.querySelector('#lh-sch-clear-visible').onclick=()=>{visibleRows().forEach(row=>{const box=row.querySelector('[data-sch-archive]');if(box)box.checked=false});updateSelection()};
 node.querySelector('#lh-sch-mark-ineligible').onclick=()=>{
  const chosen=visibleRows().filter(row=>row.querySelector('[data-sch-archive]')?.checked);
  if(!chosen.length){alert('Select scholarships first.');return}
  chosen.forEach(row=>{
   const sel=row.querySelector('[data-sch-eligibility]');if(sel)sel.value='ineligible';
  });
  updateSelection();
 };
 
 node.querySelectorAll('[data-sch-archive]').forEach(box=>box.onchange=updateSelection);
 updateSelection();
 node.querySelector('#lh-sch-save').onclick=()=>{
  const selected=[...node.querySelectorAll('[data-sch-archive]:checked')].map(x=>x.dataset.schArchive),restoreIds=[...node.querySelectorAll('[data-sch-restore]:checked')].map(x=>x.dataset.schRestore);
  const reviews=[...node.querySelectorAll('[data-sch-eligibility]')].map(x=>({id:x.dataset.schEligibility,value:x.value}));
  if(selected.length&&!confirm('Archive '+selected.length+' selected scholarship(s)? This hides them from the active School tracker but keeps every saved application and attachment available to restore.'))return;
  const reasons={};
  reviews.forEach(({id,value})=>{const o=state.opportunities.find(x=>String(x.id)===id);if(!o||!scholarship(o))return;
   const prev=o.scholarshipEligibility||'';if(prev!==value){o.scholarshipEligibility=value;o.scholarshipEligibilityReviewedAt=new Date().toISOString()}
   reasons[id]=value==='ineligible'?'Marked not eligible by user':deadlinePassed(o)?'Saved application deadline has passed':'Archived after review';
  });
  const c=archive(selected,reasons),restored=restore(restoreIds);if(!c&&!restored&&reviews.length)save();
  node.remove();try{renderSchool()}catch(e){location.reload()}
  toast?.('Scholarships reviewed · '+c+' archived · '+restored+' restored');
 };
 node.querySelector('aside')?.focus();
}
window.LifeHubScholarshipReviewV650={open,status,candidates,archive,restore,deadlinePassed,parseAuditCsv,reconcileAudit,confirmedIneligibleLabel};
})();