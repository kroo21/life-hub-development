/* Career & Work v650: private, opt-in OneNote import. No employer notes bundled in public app. */
(()=>{
'use strict';
if(window.LifeHubCareerOneNoteV650)return;
const esc=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const norm=x=>String(x??'').trim().toLowerCase().replace(/\s+/g,' ');
const sourceKey=x=>String(x?.importKey||x?.id||'');
const list=(value)=>Array.isArray(value)?value:[];
const kinds=[['projects','workProjects'],['guides','workGuides'],['tasks','tasks'],['milestones','workMilestones']];
let pack=null,archiveIndex=0;
function ensure(){state.workProjects=Array.isArray(state.workProjects)?state.workProjects:[];state.workGuides=Array.isArray(state.workGuides)?state.workGuides:[];state.workMilestones=Array.isArray(state.workMilestones)?state.workMilestones:[];state.workSourceArchives=Array.isArray(state.workSourceArchives)?state.workSourceArchives:[]}
function validate(p){
 if(!p||p.format!=='LIFE_HUB_CAREER_ONENOTE_IMPORT'||p.version!==1||typeof p.bundleId!=='string'||!Array.isArray(p.sourcePages)||p.sourcePages.length<1)throw Error('Please select a compatible Career & Work OneNote JSON import file.');
 for(const [group]of kinds){if(!Array.isArray(p[group])||p[group].some(x=>!x||typeof x.id!=='string'||x.id.length>180||typeof (x.name||x.title)!=='string'))throw Error('Invalid '+group+' in this import file.')}
 if(p.projects.length>200||p.tasks.length>2000||p.guides.length>300||p.milestones.length>300||p.sourcePages.length>600)throw Error('The import file contains an unexpected number of records.');
 if(p.sourcePages.some(pg=>typeof pg.page!=='number'||typeof pg.text!=='string'))throw Error('The source-page archive is incomplete.');
 if(JSON.stringify(p).length>4*1024*1024)throw Error('The file is too large for the safe OneNote importer.');
 const keys=kinds.flatMap(([x])=>p[x].map(sourceKey));
 if(new Set(keys).size!==keys.length)throw Error('Duplicate record IDs in the import package.');
 const ids=new Set(p.projects.map(x=>x.id));
 for(const t of p.tasks){if(t.projectId&&!ids.has(t.projectId))throw Error('A task references a project that is missing from this import package.')}
 return p;
}
function lookup(existing,source,kind,projectId=''){
 const ident=sourceKey(source);
 const match=existing.find(x=>sourceKey(x)===ident||x.id===source.id);
 if(match)return match;
 if(kind==='task')return existing.find(x=>x.spaceId==='professional'&&norm(x.title)===norm(source.title)&&String(x.projectId||'')===String(projectId||''))||null;
 return existing.find(x=>norm(x.name||x.title)===norm(source.name||source.title))||null;
}
function counts(p){
 ensure();
 const seen={projects:0,guides:0,tasks:0,milestones:0};
 const projectIds=new Map();
 for(const src of p.projects){const old=lookup(state.workProjects,src,'project');projectIds.set(src.id,old?.id||src.id);if(!old)seen.projects++}
 for(const src of p.guides){if(!lookup(state.workGuides,src,'guide'))seen.guides++}
 for(const src of p.tasks){if(!lookup(state.tasks,src,'task',projectIds.get(src.projectId)||src.projectId))seen.tasks++}
 for(const src of p.milestones){if(!lookup(state.workMilestones,src,'milestone'))seen.milestones++}
 seen.pages=state.workSourceArchives.some(x=>x.bundleId===p.bundleId)?0:p.sourcePages.length;
 return seen;
}
function close(){document.getElementById('lhcw-onenote-import')?.remove()}
function shell(title,body,foot){
 close();
 const d=document.createElement('div');d.id='lhcw-onenote-import';d.className='lhcw-drawer';
 d.innerHTML='<div class="lhcw-backdrop" data-oi-close></div><aside class="lhcw-editor" role="dialog" aria-modal="true" aria-label="'+esc(title)+'" tabindex="-1">'+
 '<div class="lhcw-editor-head"><div><small>CAREER & WORK / PRIVATE NOTES</small><h2>'+esc(title)+'</h2></div><button type="button" class="lhcw-button lhcw-light" data-oi-close>×</button></div>'+
 '<div class="lhcw-editor-body" id="lhcw-oi-body">'+body+'</div><footer class="lhcw-editor-foot">'+foot+'</footer></aside>';
 document.body.appendChild(d);d.querySelectorAll('[data-oi-close]').forEach(b=>b.onclick=close);d.querySelector('aside')?.focus();
 return d;
}
function open(){
 pack=null;
 const d=shell('Import your OneNote',
 '<section class="lhcw-form-section"><h3>Keep your project notes private</h3><p>This imports locally selected JSON into your signed-in Life Hub cloud state. The OneNote contents are NOT published to GitHub. Importing may store employer or client information in your personal account; only proceed if permitted.</p></section>'+
 '<label class="lhcw-field full"><span>Life Hub OneNote JSON import file</span><input type="file" id="lhcw-oi-json" accept=".json,application/json"></label>'+
 '<label class="lhcw-field full"><span>Optional: original PDF for diagrams, screenshots and images</span><input type="file" id="lhcw-oi-pdf" accept=".pdf,application/pdf"></label>'+
 '<div class="lhcw-form-section" id="lhcw-oi-preview"><p>Select the JSON file to preview what will be added.</p></div>'+
 '<p class="lhcw-hint">Historical due dates are NOT imported as upcoming deadlines. Existing records and edits are preserved. Re-imports skip matching records instead of duplicating them.</p>',
 '<button type="button" class="lhcw-button lhcw-light" data-oi-close>Cancel</button><button type="button" class="lhcw-button lhcw-primary" id="lhcw-oi-commit" disabled>Import to my account</button>');
 d.querySelector('#lhcw-oi-json').onchange=async ev=>{
  const preview=d.querySelector('#lhcw-oi-preview'),file=ev.target.files?.[0];pack=null;d.querySelector('#lhcw-oi-commit').disabled=true;
  if(!file)return;
  try{
   if(file.size>4*1024*1024)throw Error('JSON file is too large.');
   pack=validate(JSON.parse(await file.text()));
   const c=counts(pack);
   preview.innerHTML='<h3>Import preview</h3><p><strong>'+esc(pack.sourceFile||'OneNote')+'</strong> · '+pack.sourcePages.length+' PDF pages</p>'+
    '<div class="lhcw-oi-counts">'+kinds.map(([name])=>'<div><strong>'+c[name]+'</strong><span> new '+name+'</span><small> / '+pack[name].length+' in package</small></div>').join('')+'</div>'+
    '<p><strong>Projects:</strong> '+esc(pack.projects.map(p=>p.name).join(' · '))+'</p>'+
    '<p><strong>Source archive:</strong> '+(c.pages?'All '+c.pages+' pages will be saved.':'Already imported; source notes will not duplicate.')+'</p>'+
    '<p class="lhcw-hint">The import does not replace your saved records. Existing named projects can receive their original source notes without overwriting the fields you edited.</p>';
   d.querySelector('#lhcw-oi-commit').disabled=false;
  }catch(e){preview.textContent='Could not read import: '+e.message}
 };
 d.querySelector('#lhcw-oi-commit').onclick=async()=>{
  if(!pack)return;
  if(!confirm('Import '+pack.projects.length+' projects, '+pack.tasks.length+' task candidates, '+pack.guides.length+' Guides and '+pack.milestones.length+' goals into your private Life Hub account? Confirm your employer permits this content.'))return;
  const b=d.querySelector('#lhcw-oi-commit');b.disabled=true;b.textContent='Importing…';
  try{
   // PDF upload happens before any state mutation: failed uploads cannot partially import data.
   const pdf=d.querySelector('#lhcw-oi-pdf').files?.[0];let attachment=null;
   if(pdf){
    if(pdf.size>25*1024*1024)throw Error('PDF files must be 25 MB or less.');
    const fd=new FormData();fd.append('file',pdf,pdf.name);fd.append('ownerKind','career-onenote');fd.append('ownerId',pack.bundleId);
    const res=await fetch('/api/files/upload',{method:'POST',body:fd,cache:'no-store'});
    const payload=await res.json().catch(()=>({}));
    if(!res.ok||!payload.attachment?.key)throw Error(payload.error||'Could not privately upload the original PDF.');
    attachment=payload.attachment;
   }
   const tally=apply(pack,attachment);
   b.textContent='Imported';toast?.('Imported '+tally.projects+' projects, '+tally.tasks+' tasks and '+tally.guides+' Guides');
   close();window.renderProfessional?.();
  }catch(err){alert('Import not completed: '+err.message);b.disabled=false;b.textContent='Import to my account'}
 };
}
function appendNotes(existing,source){
 const original=String(source.notes||'');if(!original)return;
 // Only append raw source when this exact import has not already been attached.
 const mark='[OneNote import '+sourceKey(source)+']';
 if(!String(existing.notes||'').includes(mark)){
  existing.notes=(String(existing.notes||'').trim()?String(existing.notes).trim()+'\n\n':'')+mark+'\n'+original;
 }
 existing.sourcePages=[...new Set([...list(existing.sourcePages),...list(source.sourcePages)])];
}
function apply(p,attachment=null){
 validate(p);ensure();
 const c={projects:0,tasks:0,guides:0,milestones:0,pages:0};
 const projectMap=new Map(),guideMap=new Map();
 for(const src of p.projects){
  const old=lookup(state.workProjects,src,'project');
  if(old){projectMap.set(src.id,old.id);old.importKey=old.importKey||sourceKey(src);appendNotes(old,src)}
  else {state.workProjects.push({...src});projectMap.set(src.id,src.id);c.projects++}
 }
 for(const src of p.guides){
  const projectIds=list(src.projectIds).map(x=>projectMap.get(x)||x);
  const old=lookup(state.workGuides,src,'guide');
  if(old){guideMap.set(src.id,old.id);old.importKey=old.importKey||sourceKey(src);appendNotes(old,src);old.projectIds=[...new Set([...list(old.projectIds),...projectIds])]}
  else{state.workGuides.push({...src,projectIds});guideMap.set(src.id,src.id);c.guides++}
 }
 for(const src of p.tasks){
  const projectId=projectMap.get(src.projectId)||src.projectId;
  const old=lookup(state.tasks,src,'task',projectId);
  if(old)continue; // Never reset already-edited task statuses or due dates.
  const guideIds=list(src.guideIds).map(g=>guideMap.get(g)||g);
  state.tasks.push({...src,projectId,guideIds});c.tasks++;
 }
 for(const src of p.milestones){
  const old=lookup(state.workMilestones,src,'milestone');
  if(old)continue;state.workMilestones.push({...src});c.milestones++
 }
 let archive=state.workSourceArchives.find(x=>x.bundleId===p.bundleId);
 if(!archive){
  archive={id:'lh-onenote-archive-'+p.bundleId,bundleId:p.bundleId,title:'Imported sample notebook',sourceFile:p.sourceFile,
   pages:p.sourcePages.map(pg=>({...pg})),attachments:attachment?[attachment]:[],createdAt:new Date().toISOString()};
  state.workSourceArchives.push(archive);c.pages=p.sourcePages.length;
 }else if(attachment){
  archive.attachments=Array.isArray(archive.attachments)?archive.attachments:[];
  if(!archive.attachments.some(a=>a.key===attachment.key))archive.attachments.push(attachment);
 }
 save();return c;
}
function openArchive(){
 ensure();const archives=state.workSourceArchives;
 if(!archives.length){alert('No OneNote source archive imported yet. Use Import OneNote first.');return}
 archiveIndex=0;
 const d=shell('OneNote source archive','<div class="lhcw-form-section"><p>Private source notes. Select a page to see original extracted text; open an attached PDF to see diagrams and layouts.</p></div>'+
 '<label class="lhcw-field full"><span>Imported notebook</span><select id="lhcw-oi-archive-select">'+archives.map((a,i)=>'<option value="'+i+'">'+esc(a.title||a.sourceFile||'OneNote')+'</option>').join('')+'</select></label>'+
 '<div id="lhcw-oi-archive-files"></div>'+
 '<label class="lhcw-field full"><span>Source PDF page</span><select id="lhcw-oi-page-select"></select></label>'+
 '<div class="lhcw-form-section"><pre id="lhcw-oi-page-text" style="white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.6 inherit"></pre></div>',
 '<button type="button" class="lhcw-button lhcw-light" data-oi-close>Close</button>');
 const render=()=>{
  const a=archives[archiveIndex],chooser=d.querySelector('#lhcw-oi-page-select');chooser.replaceChildren();
  list(a.pages).forEach((page,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent='Page '+page.page+' · '+String(page.heading||'').slice(0,62);chooser.appendChild(option)});
  const at=d.querySelector('#lhcw-oi-archive-files');at.replaceChildren();
  list(a.attachments).forEach(file=>{const src=String(file.url||'');if(!(/^https:\/\//i.test(src)||/^\/api\/files\/download\?key=attachments%2F/i.test(src)))return;const link=document.createElement('a');link.href=src;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open original PDF ↗';at.appendChild(link)});
  const show=()=>{d.querySelector('#lhcw-oi-page-text').textContent=String(a.pages?.[Number(chooser.value)]?.text||'No text extracted from this page. Refer to the original PDF for images.')};
  chooser.onchange=show;show();
 };
 d.querySelector('#lhcw-oi-archive-select').onchange=e=>{archiveIndex=Number(e.target.value);render()};render();
}
window.LifeHubCareerOneNoteV650={open,openArchive,validate,counts,apply,hasArchive:()=>Array.isArray(state.workSourceArchives)&&state.workSourceArchives.length>0};
})();