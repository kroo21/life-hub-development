/* Explicit, non-destructive career recovery. Never manufacture projects from task titles. */
(function(root){
'use strict';
const keys=['workProjects','workGuides','workMilestones','workSourceArchives'];
const clone=x=>JSON.parse(JSON.stringify(x));
const identity=x=>x&&typeof x==='object'&&typeof x.id==='string'&&x.id.trim()?x.id:null;
// Source keys match the private OneNote importer's identity rules, not record titles.
const sourceKey=x=>String(x?.importKey||x?.id||'');
function plan(current,source){
 const additions={},conflicts={},blocked={},maps={};
 const list=x=>Array.isArray(x)?x:[];
 for(const key of ['workProjects','workGuides','workMilestones','workSourceArchives','tasks']){
  const existing=list(current[key]).filter(identity),incoming=list(source?.[key]),ids=new Map(existing.map(x=>[x.id,x])),imports=new Map(existing.map(x=>[sourceKey(x),x])),bundles=new Map(existing.filter(x=>x.bundleId).map(x=>[x.bundleId,x])),seen=new Set();
  additions[key]=[];conflicts[key]=[];blocked[key]=[];maps[key]=new Map();
  for(const raw of incoming){
   if(!identity(raw)||seen.has(raw.id)||key==='tasks'&&!['professional','career'].includes(raw.spaceId))continue;
   seen.add(raw.id);const x=clone(raw),byId=ids.get(x.id),byImport=imports.get(sourceKey(x)),byBundle=key==='workSourceArchives'&&x.bundleId?bundles.get(x.bundleId):null;
   if(byId&&byImport&&byId.id!==byImport.id){blocked[key].push({id:x.id,reason:'Ambiguous record identity'});continue;}
   const old=byId||byImport||byBundle;
   if(old){
    if(key==='tasks'&&!['professional','career'].includes(old.spaceId)){blocked[key].push({id:x.id,reason:'ID belongs to another space'});continue;}
    if(byId&&byId.importKey&&x.importKey&&byId.importKey!==x.importKey){blocked[key].push({id:x.id,reason:'Conflicting source keys'});continue;}
    maps[key].set(x.id,old.id);if(JSON.stringify(old)!==JSON.stringify(x))conflicts[key].push(x.id);continue;
   }
   if(key==='workGuides'&&Array.isArray(x.projectIds))x.projectIds=x.projectIds.map(id=>maps.workProjects.get(id)||id);
   if(key==='tasks'){if(x.projectId)x.projectId=maps.workProjects.get(x.projectId)||x.projectId;if(Array.isArray(x.guideIds))x.guideIds=x.guideIds.map(id=>maps.workGuides.get(id)||id);}
   const projectIds=key==='workGuides'?list(x.projectIds):key==='tasks'&&x.projectId?[x.projectId]:[];
   const projectExists=id=>list(current.workProjects).some(p=>p.id===id)||additions.workProjects.some(p=>p.id===id);
   const guideExists=id=>list(current.workGuides).some(g=>g.id===id)||additions.workGuides.some(g=>g.id===id);
   if(projectIds.some(id=>!projectExists(id))||key==='tasks'&&list(x.guideIds).some(id=>!guideExists(id))){blocked[key].push({id:x.id,reason:'Linked record is absent from current data and selected backup'});continue;}
   additions[key].push(x);maps[key].set(raw.id,x.id);ids.set(x.id,x);imports.set(sourceKey(x),x);if(x.bundleId)bundles.set(x.bundleId,x);
  }
 }
 return {additions,conflicts,blocked};
}
function apply(current,source){const p=plan(current,source);for(const key of Object.keys(p.additions))if(p.additions[key].length){if(!Array.isArray(current[key]))current[key]=[];current[key].push(...p.additions[key]);}return p;}
async function candidates(){const found=[];try{for(const row of await root.LifeHubPhase1?.readCareerSnapshots?.()||[]){if(row?.data&&keys.some(x=>Array.isArray(row.data[x])&&row.data[x].length))found.push({name:'Protected device copy · '+new Date(row.savedAt).toLocaleString(),data:row.data});}}catch{}for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k!==KEY&&!k.startsWith(KEY+'_'))continue;try{const d=JSON.parse(localStorage.getItem(k));if(d&&keys.some(x=>Array.isArray(d[x])&&d[x].length))found.push({name:'Device backup · '+(d.updatedAt||k),data:d});}catch{}}
 try{const raw=await root.LifeHubPhase1?.readSnapshot();if(raw?.state){const d=JSON.parse(raw.state);if(keys.some(x=>Array.isArray(d[x])&&d[x].length))found.push({name:'Device database snapshot',data:d});}}catch{}return found.filter(x=>Object.values(plan(state,x.data).additions).some(rows=>rows.length));}
function open(){const dlg=document.createElement('dialog');dlg.className='lh775-cover-dialog';dlg.setAttribute('aria-label','Recover Career & Work records');const box=document.createElement('div');box.style.padding='24px';dlg.append(box);const el=(tag,t)=>{const n=document.createElement(tag);if(t)n.textContent=t;return n;};const title=el('h2','Recover Career & Work records'),help=el('p','Review missing records from a previous backup. Existing records are never overwritten; no records are recreated from guesses.'),list=el('div'),file=el('input'),report=el('p'),restore=el('button','Restore missing records'),cancel=el('button','Close');file.type='file';file.accept='.json,application/json';restore.disabled=true;restore.className='btn primary';cancel.className='btn';let source=null;const details=el('div');function choose(d){source=d;const p=plan(state,d);const count=Object.values(p.additions).reduce((n,x)=>n+x.length,0);report.textContent=Object.entries(p.additions).map(([k,x])=>k+': '+x.length+' missing').join(' · ')+' · '+Object.values(p.conflicts).reduce((n,x)=>n+x.length,0)+' existing differences kept unchanged. '+Object.values(p.blocked).reduce((n,x)=>n+x.length,0)+' unresolved links or identities skipped.';details.replaceChildren();for(const [k,rows] of Object.entries(p.additions)){if(!rows.length)continue;details.append(el('h3',k+' ('+rows.length+')'));const ul=el('ul');for(const x of rows)ul.append(el('li',x.name||x.title||x.id));details.append(ul);}restore.disabled=!count;}
 file.onchange=async()=>{try{const d=JSON.parse(await file.files[0].text());if(d?.format==='LIFE_HUB_CAREER_ONENOTE_IMPORT'){report.textContent='This is an original OneNote import bundle, not a backup. Close this window and choose Import OneNote to review and restore it.';restore.disabled=true;source=null;return;}const snapshot=d?.state&&typeof d.state==='object'?d.state:d;if(!snapshot||!keys.some(x=>Array.isArray(snapshot[x])))throw Error('No Career & Work collections found in this backup.');choose(snapshot);}catch(e){report.textContent=e.message;restore.disabled=true;source=null;}};
 restore.onclick=()=>{if(!source||!confirm('Merge the reviewed missing records into your current workspace? Existing records will stay unchanged.'))return;try{const backup=JSON.stringify(state);localStorage.setItem(KEY+'_before_career_recovery_'+Date.now(),backup);}catch{report.textContent='Cannot save a safety snapshot. Export a backup and free browser storage before restoring.';return;}apply(state,source);save();dlg.close();render();};
 cancel.onclick=()=>dlg.close();box.append(title,help,list,el('label','Or choose a previous Life Hub JSON backup'),file,report,details,restore,cancel);document.body.append(dlg);dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal();candidates().then(rows=>{if(!dlg.isConnected)return;list.append(el('p',rows.length?'Available device snapshots':'No Career & Work records found in saved device snapshots. Choose a previous export or use the original OneNote import bundle.'));for(const row of rows){const b=el('button',row.name);b.className='btn';b.onclick=()=>choose(row.data);list.append(b);}});}
const api={plan,apply,open};root.LifeHubCareerRecoveryV804=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
