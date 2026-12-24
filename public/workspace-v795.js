/* Phase 2F v795: workspace preferences, immutable Studio drafts and accessible icon selection.
   SVG assets are the original 1.5px Figma exports in /icons/workspace/. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.LifeHubWorkspaceV795=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const KEY='workspaceV795';
const MAIN=[['home','Home','home'],['today','Today','clock'],['calendar','Calendar','calendar'],['spaces','Spaces','grid'],['inbox','Inbox','folder'],['settings','Settings','settings']];
const REQUIRED=new Set(['home','today','calendar','spaces','settings']);
const ICONS=[
 ['book','Book','read dictionary booklet magazine library study education'],
 ['book-open','Book open','read library study school education course'],
 ['bookmark','Bookmark','read clip marker tag save'],
 ['home','Home','house living personal'],
 ['calendar','Calendar','date schedule planning'],
 ['briefcase','Briefcase','work bag baggage folder career professional job'],
 ['heart','Heart','like love emotion health wellness'],
 ['folder','Folder','directory files projects inbox'],
 ['coffee','Coffee','drink cup mug tea cafe hot beverage kitchen'],
 ['star','Star','bookmark favorite like goal'],
 ['search','Search','find discover research'],
 ['grid','Grid','spaces dashboard overview'],
 ['settings','Settings','cog edit gear preferences'],
 ['users','Users','group community organization team'],
 ['globe','Globe','world browser language translate travel'],
 ['edit','Edit','pencil change notes write'],
 ['music','Music','note audio creative'],
 ['camera','Camera','photo video content'],
 ['sun','Sun','brightness weather light daily'],
 ['clock','Clock','time watch alarm today routine']
];
const iconIds=new Set(ICONS.map(x=>x[0]));
const defaults={school:'book-open',professional:'briefcase',career:'briefcase',organizations:'users',personal:'heart',kitchen:'coffee',reading:'book',content:'camera'};
const copy=x=>JSON.parse(JSON.stringify(x));
const string=(v,fallback='',max=80)=>typeof v==='string'?v.slice(0,max):fallback;
const own=(o,k)=>o&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
const ordered=(saved,allowed)=>[...new Set([...(Array.isArray(saved)?saved.filter(id=>allowed.includes(id)):[]),...allowed])];
const idsOf=st=>(st.spaces||[]).filter(s=>s&&typeof s.id==='string'&&s.id&&!['__proto__','constructor','prototype'].includes(s.id)&&!(s.id==='career'&&st.spaces.some(x=>x.id==='professional')));
const canonical=(id,spaces)=>id==='career'&&spaces.some(s=>s.id==='professional')?'professional':id;
const iconFor=(id,v)=>iconIds.has(v)?v:(defaults[id]||'folder');
function safeLogo(v){
 if(typeof v!=='string'||v.length>400000)return '';
 const s=v.trim();
 if(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(s))return s;
 if(/^\/api\/files\/download\?key=[^<>"'\s]+$/.test(s))return s;
 try{const u=new URL(s);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch(_){}
 return '';
}
function read(st){
 const settings=st.settings||{},stored=settings[KEY]||{},a=settings.appearance||{},spaces=idsOf(st),all=spaces.map(s=>s.id);
 const legacy=settings.homeUi?.homeSpaceIds??settings.home?.favoriteSpaces??['school','organizations','personal'];
 const selected=[...new Set((Array.isArray(legacy)?legacy:[]).map(id=>canonical(id,spaces)))].filter(id=>spaces.some(s=>s.id===id&&s.visible!==false));
 const homeIds=stored.homeCustomized===true?selected:selected.slice(0,3);
 const b=stored.branding||{};
 const prefs=Object.fromEntries(spaces.map(s=>{
   const p=own(stored.spaces,s.id)||{};
   return [s.id,{name:string(s.name,s.id),nav:s.visible!==false&&p.nav!==false,home:s.visible!==false&&homeIds.includes(s.id),icon:iconFor(s.id,p.icon)}];
 }));
 return {startView:settings.startView==='today'?'today':'home',
   sidebar:stored.sidebar==='compact'?'compact':'expanded',
   navOrder:[...ordered(stored.navOrder,MAIN.filter(x=>x[0]!=='settings').map(x=>x[0])),'settings'],
   spaceOrder:ordered(stored.spaceOrder,spaces.slice().sort((x,y)=>(x.order??99)-(y.order??99)).map(s=>s.id)),
   hiddenMain:(Array.isArray(stored.hiddenMain)?stored.hiddenMain:[]).filter(id=>MAIN.some(x=>x[0]===id)&&!REQUIRED.has(id)),
   spaces:prefs,
   branding:{logo:safeLogo(b.logo),showName:b.showName!==false,showTagline:b.showTagline!==false,showLogo:b.showLogo!==false,layout:b.layout==='compact'?'compact':'expanded'}};
}
function move(order,id,to){
 const a=order.slice(),from=a.indexOf(id);
 if(from<0||!Number.isInteger(to)||to<0||to>=a.length||from===to)return a;
 a.splice(from,1);a.splice(to,0,id);return a;
}
function navItems(d){return d.navOrder.map(id=>MAIN.find(x=>x[0]===id)).filter(x=>x&&!d.hiddenMain.includes(x[0]));}
function spaceItems(d,where){return d.spaceOrder.filter(id=>d.spaces[id]?.[where]).map(id=>({id,...d.spaces[id]}));}
function searchIcons(q){const terms=String(q||'').toLowerCase().trim().split(/\s+/).filter(Boolean);return ICONS.filter(x=>terms.every(t=>x.join(' ').toLowerCase().includes(t)));}
function commit(st,next,original=read(st)){
 const settings=st.settings??={},current=read(st),spaceRecords=idsOf(st),known=spaceRecords.map(s=>s.id);
 const changed=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
 const merged={...current,spaces:copy(current.spaces),branding:{...current.branding}};
 if(next.startView!==original.startView)merged.startView=next.startView==='today'?'today':'home';
 if(next.sidebar!==original.sidebar)merged.sidebar=next.sidebar==='compact'?'compact':'expanded';
 if(changed(next.navOrder,original.navOrder))merged.navOrder=[...ordered(next.navOrder,MAIN.filter(x=>x[0]!=='settings').map(x=>x[0])),'settings'];
 if(changed(next.spaceOrder,original.spaceOrder))merged.spaceOrder=ordered(next.spaceOrder,known);
 if(changed(next.hiddenMain,original.hiddenMain))merged.hiddenMain=next.hiddenMain.filter(id=>MAIN.some(x=>x[0]===id)&&!REQUIRED.has(id));
 for(const key of ['logo','showName','showTagline','showLogo','layout'])if(next.branding[key]!==original.branding[key]){
   merged.branding[key]=key==='logo'?safeLogo(next.branding[key]):key==='layout'?(next.branding[key]==='compact'?'compact':'expanded'):next.branding[key]!==false;
 }
 let homeChanged=changed(merged.spaceOrder,current.spaceOrder);
 for(const s of spaceRecords){
   const id=s.id,n=own(next.spaces,id),o=own(original.spaces,id);if(!n||!o)continue;
   const p=merged.spaces[id];
   if(n.name!==o.name){p.name=string(n.name,s.name).trim()||s.name;s.name=p.name;}
   if(n.icon!==o.icon)p.icon=iconFor(id,n.icon);
   if(n.nav!==o.nav)p.nav=!!n.nav;
   if(n.home!==o.home){p.home=!!n.home;homeChanged=true;}
   if(s.visible===false&&((n.nav!==o.nav&&p.nav)||(n.home!==o.home&&p.home)))s.visible=true;
 }
 if(homeChanged){
   const ids=spaceItems(merged,'home').map(s=>s.id);
   (settings.homeUi??={}).homeSpaceIds=ids;
   (settings.home??={}).favoriteSpaces=ids.slice();
 }
 settings.startView=merged.startView;
 settings[KEY]={sidebar:merged.sidebar,navOrder:merged.navOrder,spaceOrder:merged.spaceOrder,hiddenMain:merged.hiddenMain,
   spaces:Object.fromEntries(known.map(id=>[id,{nav:merged.spaces[id].nav,icon:merged.spaces[id].icon}])),branding:merged.branding,
   homeCustomized:homeChanged||settings[KEY]?.homeCustomized===true};
 return read(st);
}
function homeSpaces(st){const d=read(st);return spaceItems(d,'home').map(p=>(st.spaces||[]).find(s=>s.id===p.id)).filter(Boolean);}
function resetBrand(a,d){a.hubName='My Life Hub';a.tagline='one place for everything';d.branding={logo:'',showName:true,showTagline:true,showLogo:true,layout:'expanded'};}
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
function btn(text,fn,cls='ds748-secondary'){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b}
function glyph(id){const n=el('span','lh795-glyph');const name=iconIds.has(id)?id:'folder';n.dataset.icon=name;n.style.setProperty('--lh795-icon','url("/icons/workspace/'+name+'.svg")');n.setAttribute('aria-hidden','true');return n}
function field(label,value,onChange,type='text',max=80){
 const w=el('label','ds748-text-field'),n=el('input');n.type=type;n.value=value||'';n.maxLength=max;w.append(el('span','',label),n);n.onchange=()=>onChange(n.value,n);return {w,n};
}
function select(label,value,items,fn){
 const w=el('label','ds748-text-field'),n=el('select');for(const [id,name] of items){const o=el('option','',name);o.value=id;n.append(o);}n.value=value;n.onchange=()=>fn(n.value);w.append(el('span','',label),n);return w;
}
function toggle(label,on,fn){
 const w=el('label','lh795-toggle-row'),n=el('input','lh776-toggle');n.type='checkbox';n.checked=!!on;n.setAttribute('role','switch');n.setAttribute('aria-label',label);n.onchange=()=>fn(n.checked);w.append(n,el('span','',label));return w;
}
function initials(name){return String(name||'Life Hub').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'LH';}
function logo(a,b){
 const wrap=el('span','lh795-logo'),src=safeLogo(b.logo);
 if(src){const im=el('img');im.src=src;im.alt='';im.referrerPolicy='no-referrer';im.onerror=()=>{wrap.replaceChildren(el('span','',initials(a.hubName)))};wrap.append(im);}
 else wrap.append(el('span','',initials(a.hubName)));
 return wrap;
}
function brandNode(a,b,compact=false){
 const n=el('div','lh795-brand'+(b.layout==='compact'||compact?' lh795-brand-compact':''));
 if(b.showLogo)n.append(logo(a,b));
 const copy=el('div','lh795-brand-copy');if(b.showName)copy.append(el('strong','',a.hubName||'My Life Hub'));if(b.showTagline&&a.tagline)copy.append(el('small','',a.tagline));if(copy.childElementCount)n.append(copy);
 return n;
}
async function logoData(file){
 if(!file||!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type)||file.size>5*1024*1024)throw Error('Choose a PNG, JPG, WebP, GIF or SVG under 5 MB.');
 const u=URL.createObjectURL(file);
 try{
  const im=new Image();im.src=u;await im.decode();
  if(!im.naturalWidth||!im.naturalHeight)throw Error('This image cannot be opened.');
  const scale=Math.min(1,192/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  const result=c.toDataURL('image/png');if(!safeLogo(result))throw Error('Logo is too large. Choose a simpler image.');return result;
 }finally{URL.revokeObjectURL(u);}
}
function renderPanel({editor,tab,draft,d,local,refresh,update}){
 const panel=el('div','lh795-editor');editor.append(panel);
 const section=(name,desc)=>{const s=el('section','lh795-section');if(name)s.append(el('h3','',name));if(desc)s.append(el('p','ds748-help',desc));panel.append(s);return s};
 const heading=(title,desc)=>{panel.append(el('h2','',title));if(desc)panel.append(el('p','ds748-help',desc));};
 const back=()=>{local.edit='';local.hidden=false;local.search='';refresh()};
 if(tab==='Branding'){
   heading('Branding','Give your workspace a personal identity.');
   const identity=section('Identity');for(const [key,label,max] of [['hubName','Workspace name',80],['tagline','Tagline',180]]){const f=field(label,draft[key]??(key==='hubName'?'My Life Hub':'one place for everything'),v=>{draft[key]=v;update()},'text',max);f.n.oninput=()=>{draft[key]=f.n.value;update()};identity.append(f.w);}
   const logos=section('Logo'),line=el('div','lh795-logo-row'),file=el('input'),error=el('p','ds748-help');error.setAttribute('role','alert');error.hidden=true;file.type='file';file.accept='image/png,image/jpeg,image/webp,image/gif,image/svg+xml';file.hidden=true;
   const upload=btn(d.branding.logo?'Replace logo':'Upload logo',()=>file.click());file.onchange=async()=>{if(!file.files?.[0])return;upload.disabled=true;error.hidden=true;try{const src=await logoData(file.files[0]);if(!panel.isConnected)return;d.branding.logo=src;d.branding.showLogo=true;refresh();}catch(e){error.textContent=e.message;error.hidden=false;}finally{upload.disabled=false;file.value='';}};
   const actions=el('div','lh795-logo-actions');actions.append(upload,el('small','','PNG, JPG or SVG · 5 MB max'));if(d.branding.logo)actions.append(btn('Remove logo',()=>{d.branding.logo='';refresh()},'ds775-ghost'));line.append(logo(draft,d.branding),actions,file);logos.append(line,error);
   const url=field('Image URL',d.branding.logo.startsWith('https:')?d.branding.logo:'',(v,n)=>{const s=safeLogo(v);if(v.trim()&&!s){n.setCustomValidity('Enter a valid HTTPS image URL.');n.reportValidity();return;}n.setCustomValidity('');d.branding.logo=s;refresh()},'url',2048);url.n.placeholder='https://…';url.n.oninput=()=>url.n.setCustomValidity('');logos.append(url.w);
   const display=section('Display');for(const [key,label] of [['showName','Show workspace name'],['showTagline','Show tagline'],['showLogo','Show logo']])display.append(toggle(label,d.branding[key],v=>{d.branding[key]=v;update()}));display.append(select('Branding layout',d.branding.layout,[['expanded','Expanded'],['compact','Compact']],v=>{d.branding.layout=v;update()}));
   panel.append(btn('Restore defaults',()=>{resetBrand(draft,d);refresh()},'ds775-ghost'));return;
 }
 if(local.hidden){
   panel.append(btn('‹ Back to Navigation',back,'ds775-ghost'));heading('Hidden Spaces','Restore a Space without changing its saved information.');
   const s=section();const hidden=d.spaceOrder.filter(id=>d.spaces[id]&&!d.spaces[id].nav);
   if(!hidden.length)s.append(el('p','ds748-help','No hidden Spaces.'));
   for(const id of hidden){const p=d.spaces[id],r=el('div','lh795-edit-row');r.append(glyph(p.icon),el('strong','lh795-row-name',p.name),btn('Restore',()=>{p.nav=true;refresh()}));s.append(r);}
   panel.append(el('p','ds748-help','Hidden Spaces keep their tasks, records and files.'));return;
 }
 if(local.edit&&d.spaces[local.edit]){
   const p=d.spaces[local.edit];panel.append(btn('‹ Back to Navigation',back,'ds775-ghost'));heading('Edit Space');
   const f=field('Space name',p.name,(v,n)=>{p.name=v.trim()||p.name;n.value=p.name;update()});f.n.oninput=()=>{if(f.n.value.trim()){p.name=f.n.value;update()}};panel.append(f.w,toggle('Show in navigation',p.nav,v=>{p.nav=v;update()}),toggle('Show on Home',p.home,v=>{p.home=v;update()}));
   const icons=section('Space icon');const search=field('Search icons',local.search||'',()=>{},'search',80);search.n.placeholder='Search icons';icons.append(search.w);
   const grid=el('div','lh795-icon-grid'),status=el('p','ds748-help'),selected=el('p','ds748-help');status.setAttribute('role','status');
   const choose=btn('Use selected icon',()=>{p.icon=local.candidate||p.icon;refresh()});
   const clear=btn('Clear search',()=>{local.search='';search.n.value='';draw();search.n.focus()},'ds775-ghost');
   const draw=()=>{grid.replaceChildren();const results=searchIcons(local.search);status.textContent=results.length?results.length+' matching icon'+(results.length===1?'':'s'):'No matching icons. Try a different keyword.';clear.hidden=!local.search;for(const [id,name] of results){const b=btn('',()=>{local.candidate=id;draw()},'lh795-icon-tile');b.dataset.iconChoice=id;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String((local.candidate||p.icon)===id));b.append(glyph(id),el('span','',name));grid.append(b);}selected.textContent='Selected: '+(ICONS.find(x=>x[0]===(local.candidate||p.icon))?.[1]||'Folder');};
   search.n.oninput=()=>{local.search=search.n.value;draw()};icons.append(status,grid,clear,selected,choose);draw();return;
 }
 heading('Navigation','Choose what appears in your workspace.');
 const main=section('Main navigation','Core pages stay available.');
 main.append(select('Starting page',d.startView,[['home','Home'],['today','Today']],v=>{d.startView=v;update()}),select('Sidebar style',d.sidebar,[['expanded','Expanded'],['compact','Compact']],v=>{d.sidebar=v;update()}));
 function row(s,orderKey,id,name,icon,isSpace){
   const order=d[orderKey],idx=order.indexOf(id),pinned=orderKey==='navOrder'&&id==='settings',max=order.length-(orderKey==='navOrder'?2:1),r=el('div','lh795-edit-row'),handle=el('span','lh795-drag',pinned?'':'⋮⋮');r.draggable=!pinned;r.dataset.reorderId=id;handle.setAttribute('aria-hidden','true');
   r.ondragstart=e=>{if(pinned){e.preventDefault();return;}e.dataTransfer.setData('text/plain',orderKey+':'+id);e.dataTransfer.effectAllowed='move';r.classList.add('dragging')};r.ondragend=()=>r.classList.remove('dragging');
   r.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='move';r.classList.add('drop-target')};r.ondragleave=()=>r.classList.remove('drop-target');r.ondrop=e=>{e.preventDefault();r.classList.remove('drop-target');const key=e.dataTransfer.getData('text/plain');if(!pinned&&key.startsWith(orderKey+':')&&key.slice(orderKey.length+1)!=='settings'){d[orderKey]=move(order,key.slice(orderKey.length+1),idx);refresh();}};
   const label=el('strong','lh795-row-name',name),moves=el('span','lh795-moves');
   for(const [symbol,step,word] of [['↑',-1,'Move up'],['↓',1,'Move down']]){const b=btn(symbol,()=>{d[orderKey]=move(order,id,idx+step);refresh()},'lh795-move');b.disabled=pinned||idx+step<0||idx+step>max;b.setAttribute('aria-label',word+' '+name);moves.append(b);}
   r.append(handle,glyph(icon),label,moves);
   if(isSpace){const p=d.spaces[id],edit=btn('Edit',()=>{local.edit=id;local.search='';local.candidate=p.icon;refresh()},'ds775-ghost');edit.setAttribute('aria-label','Edit '+name);r.append(edit);}
   else if(REQUIRED.has(id))r.append(el('small','lh795-row-state','Required'));
   else{const hidden=d.hiddenMain.includes(id),b=btn(hidden?'Show':'Hide',()=>{d.hiddenMain=hidden?d.hiddenMain.filter(x=>x!==id):[...d.hiddenMain,id];refresh()},'ds775-ghost');b.setAttribute('aria-label',(hidden?'Show ':'Hide ')+name);r.append(b);}
   s.append(r);
 }
 for(const id of d.navOrder){const x=MAIN.find(m=>m[0]===id);if(x)row(main,'navOrder',id,x[1],x[2],false);}
 const spaces=section('Your Spaces','Select a Space to edit its settings.');
 for(const id of d.spaceOrder){const p=d.spaces[id];if(p?.nav)row(spaces,'spaceOrder',id,p.name,p.icon,true);}
 const hidden=d.spaceOrder.filter(id=>d.spaces[id]&&!d.spaces[id].nav);
 const manager=el('div','lh795-hidden-line');manager.append(el('span','ds748-help',hidden.length+' hidden Space'+(hidden.length===1?'':'s')),btn('Manage hidden Spaces',()=>{local.hidden=true;refresh()},'ds775-ghost'));spaces.append(manager);
 panel.append(el('p','ds748-help','Changes sync across devices. Your information is never deleted when a Space is hidden.'));
}
function primary(d){return navItems(d).filter(x=>['home','today','calendar','spaces'].includes(x[0]));}
function extra(d){return navItems(d).filter(x=>!['home','today','calendar','spaces','settings'].includes(x[0]));}
function preview(stage,d,a,device){
 stage.classList.add('lh795-personal-preview');stage.dataset.sidebar=d.sidebar;
 const mobile=device==='mobile',rail=el('div',mobile?'lh795-preview-brand':'lh795-preview-rail'),brand=brandNode(a,d.branding,d.sidebar==='compact');
 rail.append(brand);
 const mini=el('div','lh795-preview-menu');mini.hidden=true;
 const nav=el('div','lh795-preview-links');const entry=(name,ic)=>{const x=el('span','lh795-preview-link');x.append(glyph(ic),el('span','',name));return x};
 const more=btn('More',()=>{mini.hidden=!mini.hidden;more.setAttribute('aria-expanded',String(!mini.hidden))},'lh795-preview-more');more.setAttribute('aria-expanded','false');
 if(mobile||d.sidebar==='compact'){
   for(const x of primary(d))nav.append(entry(x[1],x[2]));nav.append(more);
   for(const x of extra(d))mini.append(entry(x[1],x[2]));for(const sp of spaceItems(d,'nav'))mini.append(entry(sp.name,sp.icon));mini.append(entry('Settings','settings'));
 }else{
   for(const x of navItems(d).filter(x=>x[0]!=='settings'))nav.append(entry(x[1],x[2]));
   nav.append(el('small','lh795-nav-caption','Spaces'));for(const sp of spaceItems(d,'nav'))nav.append(entry(sp.name,sp.icon));nav.append(entry('Settings','settings'));
 }
 if(mobile){stage.append(rail);return {finish:()=>stage.append(mini,nav)};}
 rail.append(nav,mini);stage.append(rail);return {finish:()=>{}};
}
function install(){
 if(typeof state==='undefined'||typeof document==='undefined'||window.__lh795Installed)return;
 window.__lh795Installed=true;
 let signature='',lastView='',moreDialog=null;
 function closeMore(){if(moreDialog?.open)moreDialog.close();}
 function openMore(){
   closeMore();const d=read(state),dlg=el('dialog','lh795-more-dialog');moreDialog=dlg;dlg.setAttribute('aria-label','More navigation');const header=el('header','lh795-more-head');header.append(el('h2','','More'),btn('Close',()=>dlg.close(),'ds775-ghost'));dlg.append(header,el('p','ds748-help','Your workspace'));
   const make=(name,ic,go)=>{const b=btn('',()=>{dlg.close();go()},'lh795-more-row');b.append(glyph(ic),el('span','',name),el('span','lh795-chevron','›'));return b};
   for(const x of extra(d))dlg.append(make(x[1],x[2],()=>setView(x[0])));
   dlg.append(el('h3','','Your Spaces'));for(const s of spaceItems(d,'nav'))dlg.append(make(s.name,s.icon,()=>window.openLifeHubSpace(s.id)));
   dlg.append(make('Settings','settings',()=>setView('settings')),btn('Customize navigation',()=>{dlg.close();setView('settings');lhSettingsActionV696('appearance');document.querySelector('.ds748-tabs button[data-lh795-tab="Navigation"]')?.click()}));
   dlg.addEventListener('close',()=>{dlg.remove();if(moreDialog===dlg)moreDialog=null},{once:true});document.body.append(dlg);dlg.showModal();
 }
 function navigationButton(item,isSpace=false){
   const [id,name,ic]=item,b=el('button','lh795-nav-button');b.type='button';b.title=name;b.setAttribute('aria-label',name);b.append(glyph(ic),el('span','txt',name));
   if(isSpace){b.dataset.lh795Space=id;b.onclick=()=>window.openLifeHubSpace(id);}
   else{b.dataset.view=id;b.onclick=()=>setView(id);}
   return b;
 }
 function moreButton(){const b=el('button','lh795-nav-button lh795-more-button');b.type='button';b.setAttribute('aria-label','More');b.setAttribute('aria-haspopup','dialog');b.append(el('span','lh795-more-symbol','•••'),el('span','txt','More'));b.onclick=openMore;return b;}
 function paintShell(){
   const desktop=document.getElementById('desktopNav'),mobile=document.getElementById('mobileNav'),brand=document.querySelector('.side .brand');if(!desktop||!mobile||!brand)return;
   const d=read(state),a=state.settings.appearance||{},v=typeof view==='string'?view:'home',sid=typeof selectedSpace==='string'?selectedSpace:'',sig=JSON.stringify([d,a.hubName,a.tagline]);
   document.body.classList.add('lh795-workspace');document.body.classList.toggle('lh795-compact-sidebar',d.sidebar==='compact');
   if(signature!==sig||!desktop.querySelector('.lh795-nav-button')){
     signature=sig;desktop.replaceChildren();mobile.replaceChildren();
     if(d.sidebar==='compact'){for(const x of primary(d))desktop.append(navigationButton(x));desktop.append(moreButton());}
     else{for(const x of navItems(d).filter(x=>x[0]!=='settings'))desktop.append(navigationButton(x));desktop.append(el('small','lh795-nav-caption','Spaces'));for(const p of spaceItems(d,'nav'))desktop.append(navigationButton([p.id,p.name,p.icon],true));desktop.append(navigationButton(MAIN.find(x=>x[0]==='settings')));}
     for(const x of primary(d))mobile.append(navigationButton(x));mobile.append(moreButton());
     const custom=brandNode(a,d.branding,d.sidebar==='compact'),name=brand.querySelector('#hubBrand'),tag=brand.querySelector('#hubTagline');
     // Retain legacy IDs for existing appearance application without duplicate names.
     brand.replaceChildren(custom);const nm=custom.querySelector('strong'),tg=custom.querySelector('small');
     if(nm)nm.id='hubBrand';else{const n=el('span');n.id='hubBrand';n.hidden=true;brand.append(n);}
     if(tg)tg.id='hubTagline';else{const n=el('small');n.id='hubTagline';n.hidden=true;brand.append(n);}
     brand.hidden=!d.branding.showName&&!d.branding.showTagline&&!d.branding.showLogo;
     if(d.sidebar==='compact')brand.setAttribute('title',a.hubName||'My Life Hub');else brand.removeAttribute('title');
   }
   for(const n of [desktop,mobile])for(const b of n.querySelectorAll('button')){
     const active=b.dataset.lh795Space?b.dataset.lh795Space===sid&&v==='spaces':b.dataset.view?b.dataset.view===v&&(v!=='spaces'||!sid):b.classList.contains('lh795-more-button')&&(v==='settings'||v==='inbox'||v==='spaces'&&!!sid);
     b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
   }
   if(lastView!==v){closeMore();lastView=v;}
 }
 function paintSpaceIcons(){
   const d=read(state);
   for(const tile of document.querySelectorAll('#main [data-home-space],#main .sg-tile[data-space-open],#main .iosSpaceFull[data-space-open]')){
     const id=tile.dataset.homeSpace||tile.dataset.spaceOpen,p=d.spaces[id];if(!p)continue;
     let slot=tile.querySelector('.lhHomeFeatureIconV693,.emoji,.spaceIconBubble,.lh795-space-glyph');
     if(!slot){slot=el('span','lh795-space-glyph');tile.prepend(slot);}
     if(slot.querySelector('[data-icon="'+p.icon+'"]'))continue;
     slot.replaceChildren(glyph(p.icon));
   }
 }
 function after(name,fn){const previous=window[name];if(typeof previous==='function')window[name]=function(){const result=previous.apply(this,arguments);fn();return result;};}
 after('applyAppearance',paintShell);after('render',()=>{paintShell();paintSpaceIcons()});after('renderHome',paintSpaceIcons);after('renderSpaces',paintSpaceIcons);
 paintShell();paintSpaceIcons();
}
if(typeof window==='object'&&typeof document==='object'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
return {KEY,MAIN,REQUIRED,ICONS,copy,read,commit,move,navItems,spaceItems,searchIcons,safeLogo,homeSpaces,resetBrand,renderPanel,preview,install};
});
