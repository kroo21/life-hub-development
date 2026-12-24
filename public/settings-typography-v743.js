/* Settings v743: keep the live control handlers and state model; add visual navigation and typography. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports){module.exports=api;return;}root.LifeHubTypography=api;
const F=api.fonts;
function picker(value,size,onFont,onSize){
 const wrap=document.createElement('div');wrap.className='lh743-picker';const grid=document.createElement('div');grid.className='lh743-font-grid';wrap.append(grid);
 const preview=document.createElement('div');preview.className='lh743-font-preview';preview.innerHTML='<h3>My Life Hub</h3><p>Your day, beautifully organized.</p><p>Today · 3 tasks · 2 upcoming events</p>';wrap.append(preview);
 const sizes=document.createElement('div');sizes.className='lh743-size';const label=document.createElement('label');label.textContent='Text size';const select=document.createElement('select');select.setAttribute('aria-label','Text size');for(const [v,n] of [['small','Small'],['standard','Default'],['large','Large']])select.add(new Option(n,v));select.value=api.size(size);sizes.append(label,select);wrap.append(sizes);
 let chosen=api.normalize(value);const buttons=[];
 function update(){const f=F.find(x=>x.id===chosen);preview.style.fontFamily=f.body;preview.querySelector('h3').style.fontFamily=f.heading;preview.style.fontSize=({small:'12px',standard:'14px',large:'17px'})[select.value];preview.querySelector('h3').style.fontSize=({small:'22px',standard:'26px',large:'30px'})[select.value];buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.font===chosen)));}
 for(const f of F){const b=document.createElement('button');b.type='button';b.className='lh743-font';b.dataset.font=f.id;const sample=document.createElement('span');sample.className='lh743-aa';sample.textContent='Aa';sample.style.fontFamily=f.heading;const words=document.createElement('span'),name=document.createElement('strong'),desc=document.createElement('small');name.textContent=f.label;desc.textContent=f.description;words.append(name,desc);b.append(sample,words);b.onclick=()=>{chosen=f.id;onFont(chosen);update();};buttons.push(b);grid.append(b);}
 select.onchange=()=>{onSize(select.value);update();};wrap.refresh=(v,s)=>{chosen=api.normalize(v);select.value=api.size(s);update();};update();return wrap;
}
root.LifeHubTypography.picker=picker;
const previous=renderSettings;
renderSettings=function(){previous();const shell=document.querySelector('#main .lhSettingsV696');if(!shell)return;const body=shell.querySelector('#settingsBody'),nav=shell.querySelector('.lhSettingsSideV696');
 const heading=document.createElement('div');heading.className='lhSettingsCategoryHeadingV696';heading.innerHTML='<div class="lhSettingsEyebrowV696">LIFE HUB</div><h1>Settings</h1><p>Personalize your workspace.</p>';nav.prepend(heading);
 const search=document.createElement('div');search.className='lh743-search';const input=document.createElement('input');input.type='search';input.placeholder='Search settings…';input.setAttribute('aria-label','Search settings');const result=document.createElement('div');result.setAttribute('aria-live','polite');search.append(input,result);nav.insertBefore(search,nav.querySelector('#lhSettingsAllV696'));
 input.oninput=()=>{const q=input.value.trim().toLowerCase();result.replaceChildren();if(!q)return;const matches=LH_SETTINGS_GROUPS_V696.flatMap(g=>g.tabs.filter(t=>(g.title+' '+t[1]+' '+t[2]).toLowerCase().includes(q)));for(const t of matches){const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=t[1];b.onclick=()=>lhSettingsActionV696(t[0]);result.append(b);}if(!matches.length)result.textContent='No matching settings';};
 for(const b of shell.querySelectorAll('.lhSettingsDirectoryRowV696')){const g=LH_SETTINGS_GROUPS_V696.find(x=>x.id===b.dataset.lhSettingsGroup);if(!g)continue;const visual=document.createElement('span');visual.className='lh743-directory-preview';visual.setAttribute('aria-hidden','true');for(let i=0;i<7;i++)visual.append(document.createElement('i'));b.prepend(visual);const detail=b.querySelector('small');if(detail)detail.textContent=g.tabs.map(t=>t[1]).join(' · ');}
 if(!body)return;
 if(settingsTab==='appearance'){const a=state.settings.appearance;const panel=document.createElement('section');panel.className='surface card lh743-full';panel.innerHTML='<h2 class="sectionTitle">Typography</h2><p class="small muted">Choose a font and preview before saving.</p>';let draft=api.normalize(a.font),size=api.size(a.textSize);const p=picker(draft,size,v=>draft=v,v=>size=v);panel.append(p);const saveBtn=document.createElement('button');saveBtn.type='button';saveBtn.className='btn primary';saveBtn.textContent='Save typography';saveBtn.onclick=()=>{a.font=draft;a.textSize=size;save();renderSettings();toast('Typography saved');};panel.append(saveBtn);const studio=body.querySelector('#uc-global-open')?.closest('.surface.card');if(studio)studio.after(panel);else body.prepend(panel);
 const legacy=body.querySelector('#fontStyle');if(legacy){legacy.closest('.field')?.classList.add('lhSettingsLegacyHiddenV696');}
 }
 for(const el of body.querySelectorAll('.lhSettingsSaveV696,.lhSettingsAppearancePreviewV696,#saveAppearance'))el.classList.add('lh743-full');
};
if(view==='settings')renderSettings();
})(typeof window!=='undefined'?window:globalThis,function(){
 const fonts=[
 {id:'mixed',label:'Georgia + Inter',description:'Editorial',heading:'Georgia, serif',body:'Inter, sans-serif'},
 {id:'system',label:'Inter',description:'Clean',heading:'Inter, sans-serif',body:'Inter, sans-serif'},
 {id:'rounded',label:'Trebuchet MS',description:'Rounded',heading:'Trebuchet MS, sans-serif',body:'Trebuchet MS, sans-serif'},
 {id:'serif',label:'Georgia',description:'Classic',heading:'Georgia, serif',body:'Georgia, serif'},
 {id:'dmsans',label:'DM Sans',description:'Minimal',heading:'DM Sans, sans-serif',body:'DM Sans, sans-serif'},
 {id:'playfair',label:'Playfair Display',description:'Elegant',heading:'Playfair Display, Georgia, serif',body:'Inter, sans-serif'},
 {id:'plexmono',label:'IBM Plex Mono',description:'Technical',heading:'IBM Plex Mono, monospace',body:'IBM Plex Mono, monospace'}];
 return {fonts,normalize:v=>fonts.some(f=>f.id===v)?v:'mixed',size:v=>['small','standard','large'].includes(v)?v:'standard'};
});
