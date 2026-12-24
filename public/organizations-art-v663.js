/* Life Hub v663 — Figma page 17 illustrated Organizations system.
   Original Figma SVGs: /illustrations/org-*.svg. No demo records are created. */
(function(){
'use strict';
if(window.LifeHubArtV663)return;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
const arr=v=>Array.isArray(v)?v:[];
const source='/illustrations/org-';
const PRESETS=['paper','architecture','botanical','geometry'];
const INTENSITIES=['calm','balanced','expressive'];
const COLORS=['#906fa9','#6790a9','#64987b','#cc8a83','#b18da8','#4c7b8f'];
const HEX=/^#[0-9a-fA-F]{6}$/;
const cut=(v,n=240)=>String(v??'').trim().slice(0,n);
const ownedOrg=id=>arr(state.orgs).find(o=>String(o.id)===String(id))||null;
const ownedProject=(orgId,id)=>arr(state.orgInitiatives).find(p=>String(p.id)===String(id)&&String(p.orgId)===String(orgId))||null;
const isLive=()=>typeof view!=='undefined'&&view==='spaces'&&typeof selectedSpace!=='undefined'&&selectedSpace==='organizations';
const orgAccent=o=>window.LifeHubOrganizationsV654?.orgAccent(o)||o?.accent||'#906fa9';
const safeCustomKey=key=>{
 const value=String(key||'');
 return /^attachments\/(organization-illustration|initiative-illustration)\/[a-zA-Z0-9_%-]+\/[a-zA-Z0-9_%().-]+$/.test(value)?value:'';
};
const imgUrl=(kind,key)=>{
 if(kind==='custom'){const safe=safeCustomKey(key);return safe?'/api/files/download?key='+encodeURIComponent(safe):''}
 return PRESETS.includes(kind)?source+kind+'.svg':'';
};
const defaultArt=(o,project,context)=>{
 if(project&&/clean|environment|garden|green|nature|outreach/i.test(project.title||''))return 'botanical';
 if(context==='library'||context==='summary'||context==='upload')return 'paper';
 if(/senate|government|council/i.test(o?.name||''))return 'architecture';
 if(/\bnsbe\b|engineer/i.test(o?.name||''))return 'geometry';
 return 'paper';
};
function resolve(orgId,projectId,context='home'){
 const o=ownedOrg(orgId),p=projectId?ownedProject(orgId,projectId):null;
 const a=o?.visualV663||{},b=p?.visualV663||{};
 const intensity=INTENSITIES.includes(b.intensity)?b.intensity:INTENSITIES.includes(a.intensity)?a.intensity:'balanced';
 const picked=PRESETS.includes(b.artwork)||b.artwork==='custom'?b.artwork:PRESETS.includes(a.artwork)||a.artwork==='custom'?a.artwork:defaultArt(o,p,context);
 const customKey=b.artwork==='custom'?b.customKey:a.customKey;
 const chosen=picked==='custom'&&!safeCustomKey(customKey)?defaultArt(o,p,context):picked;
 return {intensity,artwork:chosen,customKey:chosen==='custom'?customKey:'',visible:typeof b.visible==='boolean'?b.visible:typeof a.visible==='boolean'?a.visible:true,
 accent:HEX.test(b.accent||'')?b.accent:orgAccent(o),organization:o,project:p};
}
const docMeta=d=>[d.docType,d.context?.eventId?'Linked to meeting':'',d.context?.initiativeId?'Linked to initiative':''].filter(Boolean).join(' · ');
function artImage(theme,cls,alt=''){
 if(!theme.visible)return '';
 const url=imgUrl(theme.artwork,theme.customKey);
 return url?'<div class="'+esc(cls)+'"><img class="lhv-illustration" src="'+esc(url)+'" width="320" height="228" alt="'+esc(alt)+'" decoding="async"></div>':'';
}
function hero(options={}){
 const o=ownedOrg(options.orgId),p=options.projectId?ownedProject(options.orgId,options.projectId):null;
 if(!o)return '';
 const context=options.kind||'home',t=resolve(o.id,p?.id,context);
 const actionName=cut(options.actionLabel||'',42),action=options.actionType==='import'?'data-oi="'+esc(options.action||'go-upload')+'"':'data-e="'+esc(options.action||'quick-initiative')+'"';
 const validStyle=INTENSITIES.includes(t.intensity)?t.intensity:'balanced';
 const decorative=artImage(t,'lhv-hero-art','');
 return '<header class="lhv-hero lhv-style-'+validStyle+' lhv-art-'+esc(t.artwork)+(t.visible?'':' lhv-no-art')+' lhv-kind-'+esc(context)+'" style="--lhv-user-accent:'+esc(t.accent)+';--lhv-on-accent:'+esc(window.LifeHubOrganizationsV654?.contrast?.(t.accent)||'#fff')+'">'+
 '<div class="lhv-hero-copy"><p class="lhv-kicker">'+esc(options.eyebrow||o.name)+'</p><h1 class="lhv-hero-title">'+esc(options.title||o.name)+'</h1>'+
 (options.subtitle?'<p class="lhv-hero-description">'+esc(options.subtitle)+'</p>':'')+
 (actionName?'<button type="button" class="lhv-primary-action" '+action+(options.actionTab?' data-tab="'+esc(options.actionTab)+'"':'')+'>'+esc(actionName)+'</button>':'')+
 '</div>'+decorative+
 '<button type="button" class="lhv-customize" data-lhv-open="'+(p?'initiative':'organization')+'" '+(p?'data-lhv-project="'+esc(p.id)+'" ':'')+'aria-label="Customize illustrated header" title="Customize header appearance">✦ <span>Customize</span></button></header>';
}
function homeHero(o){
 const senate=/senate|government|council/i.test(o.name);
 const nsbe=/\bnsbe\b|engineer/i.test(o.name);
 return hero({orgId:o.id,kind:'home',eyebrow:o.name.toUpperCase()+' / YOUR LEADERSHIP WORK',
   title:senate?'Lead with intention.':nsbe?'Make room for big ideas.':'Your leadership work',
   subtitle:senate?'A home for your committees, people, and progress.':nsbe?'Organize programs, outreach, and the work that moves everyone forward.':cut(o.role||'Keep your initiatives, people, and priorities in one place.',95),
   actionLabel:'+ New initiative',action:'quick-initiative'});
}
function projectHero(o,i,action='project-new-task'){
 return hero({orgId:o.id,projectId:i.id,kind:'project',eyebrow:o.name.toUpperCase()+' / INITIATIVE',
  title:i.title||'Untitled initiative',subtitle:cut(i.description||'Plan your next milestone and keep your work connected.',120),
  actionLabel:'+ Add task',action});
}
function libraryHero(orgId,docs=[],query=''){
 const o=ownedOrg(orgId);if(!o)return '';
 const total=arr(docs).length,pending=arr(docs).filter(d=>d.status==='review').length,meetings=arr(docs).filter(d=>!!d.context?.eventId).length;
 const banner=hero({orgId,kind:'library',eyebrow:o.name.toUpperCase()+' / DOCUMENTS',title:'Everything in its place.',
  subtitle:'Your documents, meeting notes, and important records—beautifully organized.',actionLabel:'+ Import document',actionType:'import',action:'go-upload'});
 return banner+'<div class="lhv-document-metrics" aria-label="Library summary"><span class="lhv-pill">'+total+' '+(query?'matching ':'')+'document'+(total===1?'':'s')+'</span>'+
 (meetings?'<span class="lhv-pill lhv-pill-green">'+meetings+' linked to meetings</span>':'')+
 (pending?'<span class="lhv-pill lhv-pill-peach">'+pending+' need review</span>':'')+'</div>';
}
function stripeAccent(project){
 const chosen=project?.visualV663?.accent;
 if(HEX.test(chosen||''))return chosen;
 const seed=String(project?.id||project?.title||'').split('').reduce((n,ch)=>(n*31+ch.charCodeAt(0))>>>0,0);
 return COLORS[seed%COLORS.length];
}
function initiativeTile(project,status='',sub=''){
 const orgId=project?.orgId,o=ownedOrg(orgId);if(!o||!project)return '';
 const t=resolve(orgId,project.id,'project');
 const stripe=stripeAccent(project);
 return '<button type="button" class="lhv-initiative-tile lhv-tile-'+esc(t.artwork)+' lhv-style-'+esc(t.intensity)+(t.visible?'':' lhv-no-art')+'" style="--lhv-tile-accent:'+esc(stripe)+'" data-e="project-open" data-id="'+esc(project.id)+'">'+
 '<span class="lhv-tile-text"><strong>'+esc(project.title||'Untitled initiative')+'</strong><small>'+esc([status,cut(sub,75)].filter(Boolean).join(' · '))+'</small></span></button>';
}
function emptyLibrary(){
 return '<div class="lhv-empty-library"><img src="'+source+'empty.svg" width="320" height="228" alt="" decoding="async">'+
 '<h2>A good place to begin.</h2><p>Import a document to get started.</p>'+
 '<button type="button" class="lhv-primary-action" data-oi="go-upload">+ Import your first document</button></div>';
}
function summaryHero(orgId,status,filename){
 const o=ownedOrg(orgId);if(!o)return '';
 const good=status==='applied',message=good?'Your document is organized.':status==='undone'?'This import was safely undone.':'Review the updated import history.';
 return '<div class="lhv-hero lhv-summary-hero lhv-style-balanced lhv-art-paper">'+
 '<div class="lhv-hero-copy"><p class="lhv-kicker">'+esc(o.name.toUpperCase())+' / IMPORT '+(good?'COMPLETE':'HISTORY')+'</p>'+
 '<h1 class="lhv-hero-title">'+esc(message)+'</h1><p class="lhv-hero-description">'+esc(cut(filename,90))+' · '+(good?'Your approved changes were saved. The original stays in your private library.':'Your source document and audit history remain available.')+'</p>'+
 '<button type="button" class="lhv-primary-action" data-oi="go-history">View history →</button></div>'+
 '<div class="lhv-hero-art"><img class="lhv-illustration" src="'+source+'paper.svg" width="320" height="228" alt=""></div></div>';
}
let opened=null;
function close(){
 if(!opened)return;
 const {node,restoreFocus,keyHandler,previewUrl}=opened;document.removeEventListener('keydown',keyHandler);if(previewUrl&&typeof URL!=='undefined')URL.revokeObjectURL(previewUrl);node.remove();opened=null;
 if(restoreFocus&&typeof restoreFocus.focus==='function'&&restoreFocus.isConnected)restoreFocus.focus();
}
function applyDraftPreview(){
 if(!opened)return;
 const {draft,node,org,project}=opened;
 window.LifeHubColorPresetsV704.mark(node,draft.accent);
 const img=imgUrl(draft.artwork,draft.customKey);
 node.style.setProperty('--lhv-accent',draft.overrideAccent&&HEX.test(draft.accent)?draft.accent:orgAccent(org));
 node.style.setProperty('--lhv-on-accent',window.LifeHubOrganizationsV654?.contrast?.(draft.overrideAccent&&HEX.test(draft.accent)?draft.accent:orgAccent(org))||'#fff');
 const preview=node.querySelector('[data-lhv-preview]');
 if(preview){preview.className='lhv-drawer-preview lhv-style-'+draft.intensity+(draft.visible?'':' lhv-no-art');preview.style.setProperty('--lhv-user-accent',draft.overrideAccent&&HEX.test(draft.accent)?draft.accent:orgAccent(org))}
 const previewImg=node.querySelector('[data-lhv-preview-image]');
 if(previewImg){const shown=opened.previewUrl||img;previewImg.src=shown;previewImg.hidden=!draft.visible||!shown}
 node.querySelectorAll('[data-lhv-intensity]').forEach(b=>{const selected=b.dataset.lhvIntensity===draft.intensity;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))});
 node.querySelectorAll('[data-lhv-artwork]').forEach(b=>{const selected=b.dataset.lhvArtwork===draft.artwork;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))});
 node.querySelectorAll('[data-lhv-accent]').forEach(b=>b.classList.toggle('selected',b.dataset.lhvAccent.toLowerCase()===draft.accent.toLowerCase()&&draft.overrideAccent));
 const display=node.querySelector('[data-lhv-visible]');if(display)display.checked=draft.visible;
 const inherited=node.querySelector('[data-lhv-inherit]');if(inherited)inherited.checked=!draft.overrideAccent;
 const hexValue=node.querySelector('[data-lhv-hex]');if(hexValue&&document.activeElement!==hexValue)hexValue.value=draft.accent;
 const upload=node.querySelector('[data-lhv-selected]');if(upload)upload.textContent=opened.file?'Selected: '+opened.file.name:draft.artwork==='custom'?'Custom illustration selected':'';
 const info=node.querySelector('[data-lhv-override-help]');if(info)info.textContent=project?'Changes apply to this initiative.':'This organization can have its own accent.';
}
function renderDrawer(){
 const ctx=opened;if(!ctx)return;const {node,draft,org,project}=ctx,theme=resolve(org.id,project?.id);
 const tag=project?'INITIATIVE APPEARANCE':'ORGANIZATION APPEARANCE';
 const subject=project?.title||org.name;
 const artBtns=[['paper','Editorial'],['architecture','Campus'],['botanical','Nature'],['geometry','Abstract']]
  .map(([key,label])=>'<button type="button" data-lhv-artwork="'+key+'" class="lhv-art-choice" aria-pressed="false"><img src="'+source+key+'.svg" width="320" height="228" alt=""><span>'+label+'</span></button>').join('');
 node.innerHTML='<div class="lhv-backdrop" data-lhv-close></div><section class="lhv-drawer" role="dialog" aria-modal="true" aria-labelledby="lhv-appearance-title">'+
 '<header class="lhv-drawer-head"><div><small>'+tag+'</small><h2 id="lhv-appearance-title">Make this space yours.</h2></div><button type="button" data-lhv-close aria-label="Close appearance settings">×</button></header>'+
 '<div class="lhv-drawer-content"><fieldset class="lhv-custom-section"><legend>Header preview</legend><p class="lhv-label">LIVE HEADER PREVIEW</p>'+
 '<div class="lhv-drawer-preview lhv-style-'+esc(theme.intensity)+'" data-lhv-preview><div><small>'+esc(org.name.toUpperCase())+'</small><strong>'+esc(cut(subject,60))+'</strong><p>Your workspace, your way.</p></div><img width="320" height="228" alt="" data-lhv-preview-image src="'+esc(imgUrl(draft.artwork,draft.customKey))+'"></div>'+
 '</fieldset><fieldset class="lhv-custom-section"><legend>Header personality</legend><div class="lhv-segment" role="group" aria-label="Illustration personality">'+
 INTENSITIES.map(k=>'<button type="button" data-lhv-intensity="'+k+'" aria-pressed="false">'+(k==='calm'?'Calm':k==='balanced'?'Balanced':'Expressive')+'</button>').join('')+'</div>'+
 '</fieldset><fieldset class="lhv-custom-section"><legend>Header artwork</legend><p class="lhv-label">CHOOSE A GRAPHIC</p><div class="lhv-art-gallery">'+artBtns+'</div>'+
 '<div class="lhv-upload-row"><label for="lhv-custom-file">+ Upload your own graphic</label><input id="lhv-custom-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif"><span data-lhv-selected></span></div>'+
 '</fieldset><fieldset class="lhv-custom-section"><legend>Accent color</legend>'+window.LifeHubColorPresetsV704.markup(draft.accent)+'<div class="lhv-swatches" role="group" aria-label="Other accent colors">'+
 COLORS.map(c=>'<button type="button" class="lhv-swatch" data-lhv-accent="'+c+'" aria-label="Select color '+c+'" style="background:'+c+'"></button>').join('')+'</div>'+
 '<label class="lhv-custom-color">Custom hex <input type="text" maxlength="7" inputmode="text" data-lhv-hex aria-label="Custom accent hex" value="'+esc(draft.accent)+'"></label>'+
 '<label class="lhv-drawer-check"><input type="checkbox" data-lhv-inherit> Inherit '+(project?'organization':'Spaces')+' accent color</label>'+
 '<p class="lhv-hint" data-lhv-override-help></p>'+
 '<label class="lhv-drawer-check"><input type="checkbox" data-lhv-visible> Show illustrated headers</label>'+
 (!project?'<details class="lhv-color-advanced"><summary>Global &amp; Spaces accent settings</summary><div class="lhv-advanced-grid">'+
 '<label>Global accent <input type="color" data-lhv-global value="'+esc(draft.global)+'"></label>'+
 '<label>Organizations Space <input type="color" data-lhv-space value="'+esc(draft.space)+'"></label>'+
 '</div><label class="lhv-drawer-check"><input type="checkbox" data-lhv-space-inherit '+(draft.inheritSpace?'checked':'')+'> Inherit global color for Organizations Space</label></details>':'')+
 '</fieldset></div><footer class="lhv-drawer-footer"><span data-lhv-error role="alert" aria-live="polite"></span><div class="lhv-drawer-buttons"><button type="button" data-lhv-close class="lhv-cancel">Cancel</button><button type="button" data-lhv-save class="lhv-save">Save appearance</button></div></footer></section>';
 applyDraftPreview();
 node.onclick=onDrawerClick;node.onchange=onDrawerChange;node.oninput=onDrawerInput;
 const panel=node.querySelector('.lhv-drawer');if(panel)panel.scrollTop=0;
 node.querySelector('[data-lhv-save]')?.focus();
}
function sayError(message){
 if(!opened)return;
 const msg=opened.node.querySelector('[data-lhv-error]');if(msg)msg.textContent=cut(message,300);
}
async function uploadCustom(file,org,project){
 if(!file||!/^(image\/png|image\/jpeg|image\/webp|image\/gif|image\/avif)$/.test(file.type))throw Error('Choose a PNG, JPEG, WebP, GIF, or AVIF image.');
 if(file.size>5*1024*1024||file.size===0)throw Error('Choose an image under 5 MB.');
 const fd=new FormData();fd.append('file',file);fd.append('ownerKind',project?'initiative-illustration':'organization-illustration');fd.append('ownerId',project?.id||org.id);
 const response=await fetch('/api/files/upload',{method:'POST',body:fd,credentials:'same-origin'});
 const body=await response.json().catch(()=>({}));
 if(!response.ok||!body?.attachment?.key)throw Error(body?.error||'Image upload failed. Nothing was changed.');
 const key=safeCustomKey(body.attachment.key);
 if(!key)throw Error('The server returned an invalid illustration path.');
 return key;
}
async function saveAppearance(){
 if(!opened||opened.saving)return;
 const {org,project,draft,node}=opened,original=project||org;
 const color=cut(draft.accent,7);
 if(draft.overrideAccent&&!HEX.test(color)){sayError('Enter a valid six-digit HEX color.');return}
 opened.saving=true;const saveBtn=node.querySelector('[data-lhv-save]');if(saveBtn){saveBtn.disabled=true;saveBtn.textContent='Saving…'}
 try{
  if(opened.file){draft.customKey=await uploadCustom(opened.file,org,project);draft.artwork='custom'}
  const old=original.visualV663||{};
  original.visualV663={...old,intensity:draft.intensity,artwork:draft.artwork,visible:draft.visible,...(draft.artwork==='custom'?{customKey:draft.customKey}:{})};
  if(project){if(draft.overrideAccent)original.visualV663.accent=color;else delete original.visualV663.accent}
  if(!project){
   if(draft.overrideAccent)org.accent=color;else delete org.accent;
   if(!state.settings)state.settings={};
   state.settings.appearance=state.settings.appearance||{};
   if(HEX.test(draft.global)&&draft.global!==opened.originalGlobal)state.settings.appearance.accent=draft.global;
   state.settings.orgEditorialV654=state.settings.orgEditorialV654||{};
   if(draft.inheritSpace&&opened.originalInheritSpace===false)delete state.settings.orgEditorialV654.accent;
   else if(!draft.inheritSpace&&HEX.test(draft.space)&&(!opened.originalSpace||draft.space!==opened.originalSpace))state.settings.orgEditorialV654.accent=draft.space;
  }
  save();
  close();window.LifeHubOrganizationsV654?.render();
 }catch(e){opened.saving=false;sayError(e.message||String(e));if(saveBtn){saveBtn.disabled=false;saveBtn.textContent='Save appearance'}}
}
function onDrawerClick(e){
 const btn=e.target.closest('button');if(e.target.hasAttribute('data-lhv-close')||btn?.hasAttribute('data-lhv-close')){close();return}
 if(!opened||!btn)return;
 if(btn.dataset.lhColorPreset){const palette=window.LifeHubColorPresetsV704.choose(btn.dataset.lhColorPreset);if(!palette)return;opened.draft.accent=palette.accent;opened.draft.overrideAccent=true;applyDraftPreview();return}
 if(btn.dataset.lhvIntensity){opened.draft.intensity=btn.dataset.lhvIntensity;applyDraftPreview();return}
 if(btn.dataset.lhvArtwork){opened.draft.artwork=btn.dataset.lhvArtwork;opened.file=null;if(opened.previewUrl)URL.revokeObjectURL(opened.previewUrl);opened.previewUrl=null;applyDraftPreview();return}
 if(btn.dataset.lhvAccent){opened.draft.accent=btn.dataset.lhvAccent;opened.draft.overrideAccent=true;applyDraftPreview();return}
 if(btn.hasAttribute('data-lhv-save'))saveAppearance();
}
function onDrawerChange(e){
 if(!opened)return;const el=e.target,d=opened.draft;
 if(el.hasAttribute('data-lhv-visible'))d.visible=el.checked;
 if(el.hasAttribute('data-lhv-inherit'))d.overrideAccent=!el.checked;
 if(el.hasAttribute('data-lhv-global'))d.global=el.value;
 if(el.hasAttribute('data-lhv-space'))d.space=el.value;
 if(el.hasAttribute('data-lhv-space-inherit'))d.inheritSpace=el.checked;
 if(el.id==='lhv-custom-file'&&el.files?.length){
  const file=el.files[0];if(!/^(image\/png|image\/jpeg|image\/webp|image\/gif|image\/avif)$/.test(file.type)||file.size>5*1024*1024||!file.size){sayError('Choose a PNG, JPEG, WebP, GIF, or AVIF image under 5 MB.');el.value='';return}
  opened.file=file;d.artwork='custom';
  const preview=opened.node.querySelector('[data-lhv-preview-image]');
  if(preview){const previous=opened.previewUrl;if(previous)URL.revokeObjectURL(previous);opened.previewUrl=URL.createObjectURL(file);preview.src=opened.previewUrl}
 }
 applyDraftPreview();
}
function onDrawerInput(e){if(!opened)return;if(e.target.hasAttribute('data-lhv-hex')){opened.draft.accent=e.target.value;opened.draft.overrideAccent=true;if(HEX.test(e.target.value))applyDraftPreview()}}
function openAppearance(orgId,projectId=''){
 const org=ownedOrg(orgId),project=projectId?ownedProject(orgId,projectId):null;if(!org||projectId&&!project)return;
 close();
 const obj=project||org,t=resolve(orgId,projectId),old=obj.visualV663||{};
 const global=state.settings?.appearance?.accent||'#906fa9',space=state.settings?.orgEditorialV654?.accent||global;
 const node=document.createElement('div');node.id='lhv-appearance-overlay';node.className='lhv-overlay';
 const keyHandler=e=>{
  if(!opened)return;
  if(e.key==='Escape'){e.preventDefault();close();return}
  if(e.key==='Tab'){const controls=[...node.querySelectorAll('button:not([disabled]),input:not([disabled]),summary')].filter(x=>x.offsetParent!==null);
    if(!controls.length)return;const first=controls[0],last=controls[controls.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
 };
 opened={org,project,node,restoreFocus:document.activeElement,keyHandler,file:null,previewUrl:null,saving:false,originalGlobal:state.settings?.appearance?.accent||'',originalSpace:state.settings?.orgEditorialV654?.accent||'',originalInheritSpace:!state.settings?.orgEditorialV654?.accent,draft:{
   intensity:INTENSITIES.includes(old.intensity)?old.intensity:t.intensity,
   artwork:old.artwork||t.artwork,customKey:old.customKey||t.customKey,
   visible:typeof old.visible==='boolean'?old.visible:t.visible,
   accent:t.accent,overrideAccent:!!(project?old.accent:org.accent),
   global:HEX.test(global)?global:'#906fa9',space:HEX.test(space)?space:'#906fa9',
   inheritSpace:!state.settings?.orgEditorialV654?.accent
 }};
 document.body.appendChild(node);document.addEventListener('keydown',keyHandler);renderDrawer();
}
document.addEventListener('click',e=>{
 const target=e.target.closest?.('[data-lhv-open]');if(!target||!isLive())return;
 const projectId=target.dataset.lhvProject||'';
 // The active selection is resolved from the Organizations controller, never from DOM data.
 const id=typeof window.LifeHubOrgActiveIdV663==='function'?window.LifeHubOrgActiveIdV663():'';
 if(id)openAppearance(id,projectId);
});
window.LifeHubArtV663={hero,homeHero,projectHero,libraryHero,initiativeTile,emptyLibrary,summaryHero,resolve,openAppearance,close,imgUrl,safeCustomKey};
if(isLive()&&window.LifeHubOrganizationsV654?.render)window.LifeHubOrganizationsV654.render();
})();
