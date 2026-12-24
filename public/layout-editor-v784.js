/* Shared visual layout editor for Design Studio and page customization. */
(()=>{'use strict';const M=window.LifeHubLayoutV784;if(!M)return;
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const btn=(label,fn)=>{const n=el('button','btn lh784-button'+(label==='Apply Design'?' primary lh785-primary':''),label);n.type='button';n.onclick=fn;return n};
const device=()=>innerWidth<=760?'mobile':innerWidth<=1200?'tablet':'desktop',cols=d=>d==='mobile'?1:12;
const aliases={'Career & Work':'professional',Home:'home',Today:'today',Calendar:'calendar',Spaces:'spaces',School:'school',Kitchen:'kitchen',Reading:'reading',Personal:'personal',Organizations:'organizations',Content:'content',Inbox:'inbox'};
const nativePages=['home','today','calendar','spaces'],supported=[...nativePages,'personal','professional','organizations','reading','school','kitchen','content','inbox'];const adapter=()=>window.LifeHubWorkspaceWidgetsV807;const extended=page=>!nativePages.includes(page)&&supported.includes(page);const scopeFor=(page,root=document.getElementById('main'))=>{if(!extended(page))return page;const host=adapter()?.widgetRoot(page,root);return host?adapter().widgetScope(page,host)||page:page;};
const imageList=(page,root,images,I=window.LifeHubImageCardsV790)=>{if(!I)return [];const scope=scopeFor(page,root);return I.listScoped?I.listScoped(page,scope,images):I.list(scope,images);};
const currentPage=()=>view==='spaces'?(selectedSpace||'spaces'):view;
const read=(page,d,scope=scopeFor(page))=>state.settings.visualLayoutsV784?.[scope]?.[d];
function commit(page,d,l,scope=scopeFor(page)){if(page==='today')window.LifeHubTodayV734?.saveWidgetVisibility(d,l);const store=state.settings.visualLayoutsV784??={};(store[scope]??={})[d]=M.copy(l);}
const defaultLayout=(cards,d,page)=>{const p=page==='today'?window.LifeHubTodayV734?.widgetLayout(d):null;return M.normalize(p?{order:cards.map(c=>c.id),hidden:p.hidden}: {},cards,cols(d));};
function editorLayout(raw,cards,d,page){const p=page==='today'?window.LifeHubTodayV734?.widgetLayout(d):null;return M.normalize(raw&&p?{...raw,hidden:[...new Set([...(raw.hidden||[]),...p.hidden])]}:raw||defaultLayout(cards,d,page),cards,cols(d));}
const titleFor=p=>Object.keys(aliases).find(k=>aliases[k]===p)||p;
function describe(page,root,images=state.settings.imageCardsV790,preview=true){
 const defs=page==='home'?[['banner','Welcome banner','.iosHomeTop',12,3],['spaces','My Spaces','[data-home-card="focus"]',7,4],['calendar','Calendar','[data-home-card="calendar"]',5,5],['upcoming','Upcoming','[data-home-card="professionalFollowup"]',7,4],['quick','Quick Actions','[data-home-card="quickActions"]',5,3],['week','This Week','[data-home-card="week"]',7,3],['continue','Continue Reading / Kitchen / Inbox','.iosBottomGrid',12,4]]:page==='calendar'?[['calendar','Calendar','.lhc-main-panel',8,10],['showSelectedDay','Selected day','.lhc-side-selected',4,4],['showTasks','Tasks & deadlines','.lhc-side-tasks',4,3],['showUpcoming','Coming up next','.lhc-side-upcoming',4,5],['showOverview','Overview','.lhc-side-overview',4,3]]:[];
 let cards=defs.map(([id,name,selector,w,h])=>({id,name,w,h,node:root.querySelector(selector)})).filter(c=>c.node);
 if(page==='today')cards=[...root.querySelectorAll('[data-tp-widget]')].map(n=>({id:n.dataset.tpWidget,name:n.querySelector('h2,h3')?.textContent||({next:'Up next',stats:'Daily stats',focus:'My tasks',timeline:'My schedule'}[n.dataset.tpWidget]||n.dataset.tpWidget),w:['next','stats'].includes(n.dataset.tpWidget)?12:6,h:2,node:n}));
 if(page==='today'&&preview){const T=window.LifeHubTodayV734;for(const c of T?.widgetCatalog()||[]){if(cards.some(x=>x.id===c.id))continue;const node=T.widgetPreview(c.id);if(node)cards.push({...c,node,w:['next','stats'].includes(c.id)?12:6,h:2});}}
 if(page==='spaces')cards=[...root.querySelectorAll('.sg-tile-wrap')].map(n=>({id:n.querySelector('[data-space-open]')?.dataset.spaceOpen,name:n.querySelector('strong')?.textContent,w:4,h:3,node:n})).filter(c=>c.id);
 if(extended(page)){const A=adapter(),host=A?.widgetRoot(page,root);if(host)cards=A.widgetNodes(page,host).map(n=>({id:A.widgetId(n),name:n.querySelector('h2,h3,h4,strong')?.textContent.trim()||n.getAttribute('aria-label')||A.widgetId(n),w:n.matches('.lhcw-project,.lhcw-guide,.v630-course-card,.lhk-recipe-card')?6:n.matches('.v634-scholar-tracker,.lhp-quick,[data-uc-career="showOpportunities"],[data-uc-career="showMetrics"],[data-lh807-widget="content-pipeline"],[data-lh807-widget="habit-heatmap"]')?12:6,h:2,node:n}));}
 const I=window.LifeHubImageCardsV790;
 if(I&&I.supportsPage(scopeFor(page,root)))for(const c of imageList(page,root,images,I)){if(!preview&&!I.hasContent(c))continue;
   const existing=[...root.querySelectorAll('[data-image-card]')].find(n=>n.dataset.imageCard===c.id),signature=JSON.stringify(c);let node=existing;if(!node||node.dataset.imageSignature!==signature){node=I.node(c);node.dataset.imageSignature=signature;if(existing&&!preview)existing.replaceWith(node);}
   cards.push({id:c.id,name:c.heading||c.alt||'Image card',w:6,h:4,node});
 }
 return cards;
}
function hostFor(page,root){if(extended(page))return adapter()?.widgetRoot(page,root);return root.querySelector({home:'.iosHome',today:'.tp-root',calendar:'.lhc-page-grid',spaces:'.sg-grid'}[page]||'.lh785-no-match');}
function previewSource(page){
 const main=document.getElementById('main');if(!main||!supported.includes(page))return null;
 if(currentPage()===page)return main;if(extended(page))return null;
 // Use the actual renderer and current records. The real workspace and its listeners
 // stay attached; the temporary ID is restored synchronously, even on errors.
 const tmp=el('div');const oldView=view,oldSpace=selectedSpace;
 tmp.id='main';tmp.hidden=true;main.replaceWith(tmp);
 try{view=page;selectedSpace=null;({home:renderHome,today:renderToday,calendar:renderCalendar,spaces:renderSpaces}[page])();return tmp.cloneNode(true);}
 catch(err){console.warn('Layout preview unavailable',err);return null;}
 finally{tmp.replaceWith(main);view=oldView;selectedSpace=oldSpace;}
}
function catalog(page,config){if(!supported.includes(page))return [];if(currentPage()!==page)return [];const source=document.getElementById('main');return source?describe(page,source,config?.images||state.settings.imageCardsV790).map(({node,...c})=>c):[];}
// Shared packing for editor and applied layout. Widths are set before measuring
// so every track can close up independently when another card is taller.
const packing=new WeakMap();
function packGrid(grid,items,d,gap,pairs=[]){
 packing.get(grid)?.disconnect();const count=cols(d);grid.classList.toggle('lh786-packed',count>1);grid.style.setProperty('--lh784-cols',count);grid.style.setProperty('--lh785-gap',gap+'px');grid.style.setProperty('--lh784-gap',gap+'px');
 // Dashboard skins set gap with !important. Packing counts 4px rows, so any
 // inherited row gap multiplies by dozens of tracks. Own the track geometry.
 for(const [key,value] of Object.entries({'grid-template-columns':'repeat('+count+',minmax(0,1fr))','grid-template-rows':'none','grid-auto-rows':count>1?'4px':'auto','row-gap':count>1?'0px':gap+'px','column-gap':gap+'px','align-content':'start','align-items':'start'}))grid.style.setProperty(key,value,'important');

 for(const item of items){item.n.style.setProperty('grid-column','span '+Math.min(count,item.w),'important');item.n.style.removeProperty('grid-row');}
 if(count===1)return;
 // Track sizes use layout pixels, not the visually scaled preview pixels.
 let obs;const fit=()=>{if(!grid.isConnected){obs?.disconnect();return;}const active=items.filter(i=>i.n.parentElement===grid&&!i.n.hidden&&getComputedStyle(i.n).display!=='none');const positions=M.pack(active.map(i=>({id:i.id,w:i.w,col:i.col,height:i.n.offsetHeight+1})),count,gap,4,pairs);
 for(const p of positions){const n=active.find(i=>i.id===p.id).n,col=p.col+' / span '+p.w,row=p.row+' / span '+p.h;if(n.style.getPropertyValue('grid-column')!==col)n.style.setProperty('grid-column',col,'important');if(n.style.getPropertyValue('grid-row')!==row)n.style.setProperty('grid-row',row,'important');}};
 fit();requestAnimationFrame(fit);if(typeof ResizeObserver!=='undefined'){obs=new ResizeObserver(fit);packing.set(grid,obs);obs.observe(grid);for(const i of items)obs.observe(i.n);}
}
function applyExtended(page,host,cards,d,raw){
 const normalized=M.normalize(raw||{},cards,cols(d)),signature=JSON.stringify([scopeFor(page),d,normalized,imageList(page,document.getElementById('main'),state.settings.imageCardsV790)]);let grid=host.querySelector(':scope > .lh810-layout-grid');if(grid?.dataset.lh810Signature===signature&&cards.every(c=>c.node.parentElement===grid))return;
 if(!grid){grid=el('div','lh784-live-grid lh810-layout-grid');let anchor=cards[0].node;while(anchor.parentElement&&anchor.parentElement!==host)anchor=anchor.parentElement;if(anchor.parentElement===host)anchor.before(grid);else host.append(grid)}
 grid.dataset.lh810Signature=signature;
 const items=[],originalParents=new Set();
 for(const id of normalized.order){const c=cards.find(x=>x.id===id);if(!c)continue;const n=c.node;if(n.parentElement!==grid)originalParents.add(n.parentElement);n.classList.add('lh784-live-card');n.style.setProperty('--lh784-span',normalized.sizes[id].w);n.style.setProperty('--lh784-min',id.startsWith('image-')||normalized.sizes[id].h!==c.h?normalized.sizes[id].h*46+'px':'0px');if(id.startsWith('image-')){n.style.setProperty('height',normalized.sizes[id].h*46+'px','important');n.style.setProperty('min-height',normalized.sizes[id].h*46+'px','important');}n.hidden=normalized.hidden.includes(id);grid.append(n);items.push({id,n,w:normalized.sizes[id].w});}
 for(let n of originalParents){while(n&&n!==host&&n!==grid&&n.childElementCount===0&&!n.textContent.trim()){const parent=n.parentElement;n.remove();n=parent;}}
 packGrid(grid,items,d,normalized.gap,normalized.pairs);
}
function apply(){
 const root=document.getElementById('main'),page=currentPage(),d=device(),raw=read(page,d);
 if(!root||!supported.includes(page)||root.querySelector('.lh785-direct'))return;
 root.querySelector('[data-lh816-layout-entry]')?.remove();
 const activeImages=imageList(page,root,state.settings.imageCardsV790);
 if(!raw&&!root.querySelector('[data-image-card]')&&!activeImages.some(window.LifeHubImageCardsV790?.hasContent||(()=>false)))return;
 const imageIds=new Set(activeImages.filter(window.LifeHubImageCardsV790?.hasContent||(()=>false)).map(c=>c.id));for(const n of root.querySelectorAll('[data-image-card]'))if(!imageIds.has(n.dataset.imageCard))n.remove();const cards=describe(page,root,state.settings.imageCardsV790,false),host=hostFor(page,root);if(!host||!cards.length)return;if(extended(page)){if(raw||cards.some(c=>c.id.startsWith('image-')))applyExtended(page,host,cards,d,raw);return;}
 const l=M.normalize(raw||{},cards,cols(d));if(!cards.some(c=>c.id.startsWith('image-'))&&M.equal(l,defaultLayout(cards,d)))return; // old untouched v785 saves must keep the original layout
 const signature=JSON.stringify([l,activeImages]);if(host.dataset.lh786Applied===signature)return;
 host.dataset.lh786Applied=signature;host.classList.add('lh784-live-grid');
 const items=[];
 for(const id of l.order){const c=cards.find(x=>x.id===id);if(!c)continue;const n=c.node;if(c.id.startsWith('image-')){n.style.setProperty('height',l.sizes[id].h*46+'px','important');n.style.setProperty('min-height',l.sizes[id].h*46+'px','important');}if(page==='home'&&id==='banner'&&l.hidden.includes(id)){const actions=n.querySelector('.iosHomeTopActions');if(actions){actions.classList.add('lh786-banner-actions');host.prepend(actions);}}n.classList.add('lh784-live-card');n.style.setProperty('--lh784-span',l.sizes[id].w);n.style.setProperty('--lh784-min',id.startsWith('image-')||l.sizes[id].h!==c.h?l.sizes[id].h*46+'px':'0px');n.hidden=l.hidden.includes(id);host.append(n);items.push({id,n,w:l.sizes[id].w,col:l.sizes[id].col});}
 for(const q of ['.iosHomeLeft','.iosHomeRight','.iosHomeGrid','.lhc-side']){const n=host.querySelector(q);if(n&&!n.querySelector('section,button,[data-home-card]'))n.hidden=true;}
 // Keep headers and any unrelated content in their original order, at full width.
 const other=[...host.children].filter(n=>!items.some(i=>i.n===n)&&!n.hidden).map((n,i)=>({id:'other-'+i,n,w:cols(d)}));
 packGrid(host,[...other,...items],d,l.gap,l.pairs);
}
function cloneContent(n,preserveHidden=false){const copy=n.cloneNode(true);for(const q of [copy,...copy.querySelectorAll('*')]){q.removeAttribute('id');if(q===copy||!preserveHidden)q.removeAttribute('hidden');q.removeAttribute('data-uc-layout-card');q.removeAttribute('data-layout-id');q.classList.remove('lh784-live-card');if(q===copy){q.style.removeProperty('grid-row');q.style.removeProperty('grid-column');q.style.removeProperty('--lh784-min');q.style.removeProperty('--lh784-span');}for(const attr of [...q.attributes])if(attr.name.startsWith('on'))q.removeAttribute(attr.name);}
 for(const q of copy.querySelectorAll('.iosHomeTopActions,.iosCardEditStack,.sg-change-cover,[data-lh778-direct-cover],.lh785-edit-trigger'))q.remove();
 copy.inert=true;copy.classList.add('lh785-card-content');return copy;
}
function contextClasses(node,boundary,root){
 const skip=new Set(['lh784-live-grid','lh810-layout-grid','lh808-custom-grid','lh785-direct','lh784-grid','lh785-grid']);
 const classes=[];
 let cur=node?.parentElement;
 while(cur&&cur!==boundary&&cur!==root&&cur.id!=='main'){
  for(const cls of cur.classList)if(!skip.has(cls)&&!classes.includes(cls))classes.push(cls);
  cur=cur.parentElement;
 }
 return classes;
}
// Use the live card markup without moving it or copying interactive behavior.
function studioCards(page,images){
 const root=document.getElementById('main');
 if(!root||currentPage()!==page)return [];
 const cards=describe(page,root,images);
 cards.sort((a,b)=>{
  const liveA=root.contains(a.node),liveB=root.contains(b.node);
  if(!liveA||!liveB)return Number(liveB)-Number(liveA);
  return a.node.compareDocumentPosition(b.node)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1;
 });
 const pageWidth=hostFor(page,root)?.clientWidth||root.clientWidth;
 return cards.map(({node,...card})=>({...card,
  live:root.contains(node)&&!node.hidden&&!node.closest('[hidden]'),
  liveWidth:pageWidth&&node.offsetWidth?Math.max(1,Math.min(12,Math.round(node.offsetWidth/pageWidth*12))):card.w,
  create(){
  const copy=cloneContent(node,true);
  for(const input of copy.querySelectorAll('[name],[form]')){input.removeAttribute('name');input.removeAttribute('form');}
  const frame=el('div','uc-card-original '+contextClasses(node,root,root).join(' '));
  frame.inert=true;frame.setAttribute('aria-hidden','true');
  frame.append(copy);
  return frame;
 }}));
}
const studioPresets=[['current','Current'],['balanced','Two columns'],['stacked','Stacked'],['three','Three columns']];
function studioLayout(page,d,cards,raw){
 if(raw)return M.normalize(raw,cards,cols(d));
 const saved=read(page,d);
 if(saved)return editorLayout(saved,cards,d,page);
 // Current uses the mounted viewport. Other devices use their own defaults.
 return d===device()?M.normalize({
  order:cards.map(c=>c.id),hidden:cards.filter(c=>!c.live).map(c=>c.id),
  sizes:Object.fromEntries(cards.map(c=>[c.id,{w:c.liveWidth,h:c.h}]))
 },cards,cols(d)):editorLayout(null,cards,d,page);
}
function studioPreset(value,key,cards,d){
 if(key==='current')return value;
 const next=M.preset(value,key,cards,cols(d));
 // Changing columns should not unexpectedly bring back hidden cards.
 return {...next,hidden:[...value.hidden]};
}
function studioCanvas(host,cards,value,d){
 const grid=el('div','uc-layout-live-grid'),byId=new Map(cards.map(c=>[c.id,c]));
 grid.inert=true;grid.setAttribute('aria-hidden','true');
 const items=value.order.filter(id=>!value.hidden.includes(id)&&byId.has(id)).map(id=>{
  const c=byId.get(id),n=el('div','uc-layout-live-card');
  n.dataset.ucPreviewId=id;
  if(id.startsWith('image-')||value.sizes[id].h!==c.h)n.style.minHeight=value.sizes[id].h*46+'px';
  n.append(c.create());grid.append(n);
  return{id,n,w:value.sizes[id].w};
 });
 host.replaceChildren(grid);
 if(!items.length)host.append(el('p','','No visible cards in this layout.'));
 packGrid(grid,items,d,value.gap,value.pairs);
}
function editor(host,{page,d=device(),scope=scopeFor(page),initial,onChange,onApply,onCancel,onAdd,embedded=false,source=previewSource(page),theme=null,images=state.settings.imageCardsV790}={}){
 const actual=source?describe(page,source,images):[],cards=actual.map(({node,...c})=>c);if(!cards.length){host.append(el('p','lh785-unavailable','Layout editing is not available for this page yet.'));return;}
 const origSpace=!embedded?source?.querySelector('#spaceBody'):null;
 const cardContexts=new Map(actual.map(c=>[c.id,extended(page)?contextClasses(c.node,origSpace||source,source):[]]));
 const scopedImgs=imageList(page,source,images);
 const saved=read(page,d,scope);
 const content=new Map(actual.map(c=>[c.id,cloneContent(c.id.startsWith('image-')?window.LifeHubImageCardsV790.node(scopedImgs.find(x=>x.id===c.id),true):c.node)])),defaults=defaultLayout(cards,d,page),baseline=editorLayout(saved,cards,d,page);
 const renderCardContent=c=>{const node=content.get(c.id).cloneNode(true),ctx=cardContexts.get(c.id);if(!ctx?.length)return node;const wrap=el('div','lh785-card-context '+ctx.join(' '));wrap.append(node);return wrap;};
 let value=initial&&initial!==saved?M.normalize(initial,cards,cols(d)):editorLayout(initial||saved,cards,d,page);const notify=()=>onChange?.(M.copy(value),!M.equal(value,baseline));let history=[M.copy(value)],cursor=0,drag=null,selected=null,statusText='';
 const shell=el('section','lh784-editor lh785-editor');let measureObserver=null;shell.dataset.device=d;shell.dataset.page=page;shell.classList.toggle('lh785-embedded',embedded);if(theme){for(const [key,v] of Object.entries(theme))if(v)shell.style.setProperty(key,v);}host.append(shell);
 const announce=msg=>{statusText=msg;const n=shell.querySelector('[role="status"]');if(n)n.textContent=msg;};
function change(next){const before=new Map([...shell.querySelectorAll('[data-layout-id]')].map(n=>[n.dataset.layoutId,n.getBoundingClientRect()]));value=M.normalize(next,cards,cols(d));if(JSON.stringify(value)===JSON.stringify(history[cursor])){paint();return;}history=history.slice(0,cursor+1);history.push(M.copy(value));cursor++;notify();paint();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(const n of shell.querySelectorAll('[data-layout-id]')){const old=before.get(n.dataset.layoutId),now=n.getBoundingClientRect();if(old&&n.animate)n.animate([{transform:'translate('+(old.left-now.left)+'px,'+(old.top-now.top)+'px)'},{transform:'none'}],{duration:220,easing:'ease-out'});}shell.querySelector('[data-layout-id="'+CSS.escape(selected||'')+'"]')?.focus({preventScroll:true});}
function begin(e,type,id,edge){if(e.button!==0||drag)return;e.preventDefault();e.stopPropagation();const item=e.currentTarget.closest('[data-layout-id]'),rect=item?.getBoundingClientRect();drag={type,id,edge,x:e.clientX,y:e.clientY,pointer:e.pointerId,rect,start:M.copy(value),moved:false,frame:0};if(type==='move'||type==='preset'){const ghost=el('div','lh784-ghost');if(type==='move'&&content.has(id)){ghost.append(renderCardContent({id}));ghost.style.width=Math.min(rect?.width||300,420)+'px';}else ghost.textContent=id;(shell.querySelector('#spaceBody')||shell).append(ghost);ghost.hidden=true;drag.ghost=ghost;ghost.style.left='0';ghost.style.top='0';drag.offsetX=Math.min((rect?.width||300),420)*Math.max(0,Math.min(1,(e.clientX-(rect?.left??e.clientX))/(rect?.width||1)));drag.offsetY=Math.min(100,Math.max(0,e.clientY-(rect?.top??e.clientY)));}document.addEventListener('pointermove',moving,{passive:false});document.addEventListener('pointerup',end);document.addEventListener('pointercancel',cancel);}
function target(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-layout-id],.lh784-tray,.lh784-grid');}
function intent(e){
 const hit=target(e),grid=shell.querySelector('.lh784-grid');
 if(!hit||!shell.contains(hit))return null;
 if(hit.closest('.lh784-tray'))return {node:hit.closest('.lh784-tray'),side:'hide'};
 if(hit.closest('.lh784-grid')!==grid)return null;
 if(drag.type==='preset')return {node:grid,side:'preset'};
 let n=hit.dataset.layoutId&&hit.dataset.layoutId!==drag.id?hit:null;
 // Gutters are real drop targets as well; don't send a card to the end
 // just because the pointer is a few pixels outside the adjacent card.
 // Resolve empty column space and the dragged card's own footprint against
 // the nearest other tile. Otherwise the indicator can promise a drop that
 // resolves to no operation, especially beneath uneven-height columns.
 if(!n&&(hit===grid||hit.dataset.layoutId===drag.id)){
  let best=Infinity;
  for(const candidate of grid.children){if(candidate.dataset.layoutId===drag.id)continue;const r=candidate.getBoundingClientRect(),dx=Math.max(r.left-e.clientX,0,e.clientX-r.right),dy=Math.max(r.top-e.clientY,0,e.clientY-r.bottom),dist=Math.hypot(dx,dy);if(dist<best){best=dist;n=candidate;}}
 }
 if(!n)return hit===grid?{node:grid,side:'end'}:null;
 const r=n.getBoundingClientRect(),ny=(e.clientY-r.top)/Math.max(1,r.height);const allowSide=cols(d)>1&&n.dataset.layoutId!=='banner'&&drag.id!=='banner'&&ny>=0.25&&ny<=0.75;
 return {node:n,id:n.dataset.layoutId,side:M.dropSide(n.getBoundingClientRect(),e.clientX,e.clientY,allowSide)};
}
function showIntent(e){
 const next=intent(e),prev=drag.intent;
 if(prev?.node===next?.node&&prev?.side===next?.side)return;
 if(prev?.node){prev.node.classList.remove('lh784-drop','lh789-insert');prev.node.removeAttribute('data-lh789-drop');}
 drag.intent=next;
 if(next){next.node.classList.add(['left','right','before','after'].includes(next.side)?'lh789-insert':'lh784-drop');next.node.dataset.lh789Drop=next.side;}
}
function dragFrame(e){
 if(!drag||!shell.isConnected)return;
 if(drag.ghost){drag.ghost.hidden=false;drag.ghost.style.transform='translate3d('+(e.clientX-drag.offsetX)+'px,'+(e.clientY-drag.offsetY)+'px,0)';}
 showIntent(e);
}
function autoScrollDrag(){
 if(!drag)return;
 drag.frame=0;
 if(!shell.isConnected){clean();return;}
 const e=drag.event;
 const sc=host.closest('.uc-body')||document.scrollingElement;
 const bounds=sc===document.scrollingElement?{top:0,bottom:innerHeight}:sc.getBoundingClientRect();
 const edge=72;
 const speed=e.clientY<bounds.top+edge?-Math.min(22,(bounds.top+edge-e.clientY)/3):
   e.clientY>bounds.bottom-edge?Math.min(22,(e.clientY-bounds.bottom+edge)/3):0;
 const before=sc.scrollTop;
 if(speed)sc.scrollBy({top:speed,behavior:'instant'});
 dragFrame(e);
 if(sc.scrollTop!==before)drag.frame=requestAnimationFrame(autoScrollDrag);
}
function moving(e){if(!drag||e.pointerId!==drag.pointer)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;drag.moved=true;e.preventDefault();if(drag.type==='move'||drag.type==='preset'){drag.event=e;if(!drag.frame)drag.frame=requestAnimationFrame(autoScrollDrag);}if(drag.type==='resize'){const n=shell.querySelector('[data-layout-id="'+CSS.escape(drag.id)+'"]'),grid=shell.querySelector('.lh784-grid'),unit=(grid.clientWidth+value.gap)/cols(d),s=drag.start.sizes[drag.id],dx=(e.clientX-drag.x)/unit,dy=(e.clientY-drag.y)/46;const w=drag.edge.includes('e')?s.w+dx:drag.edge.includes('w')?s.w-dx:s.w,h=drag.edge.includes('s')?s.h+dy:drag.edge.includes('n')?s.h-dy:s.h;drag.next=M.resize(drag.start,drag.id,w,h,cards,cols(d));n.style.minHeight=drag.id.startsWith('image-')?drag.next.sizes[drag.id].h*46+'px':drag.next.sizes[drag.id].h===cards.find(c=>c.id===drag.id).h?'0':drag.next.sizes[drag.id].h*46+'px';packGrid(grid,[...grid.children].map(n=>({id:n.dataset.layoutId,n,w:drag.next.sizes[n.dataset.layoutId].w})),d,value.gap,drag.next.pairs);}if(drag.type==='gap'){drag.next={...drag.start,gap:[4,8,12,16,24,32,48,64].reduce((a,b)=>Math.abs(b-(drag.start.gap+e.clientX-drag.x))<Math.abs(a-(drag.start.gap+e.clientX-drag.x))?b:a)};const grid=shell.querySelector('.lh784-grid');packGrid(grid,[...grid.children].map(n=>({id:n.dataset.layoutId,n,w:value.sizes[n.dataset.layoutId].w})),d,drag.next.gap,value.pairs);}}
function clean(){if(drag?.frame)cancelAnimationFrame(drag.frame);drag?.ghost?.remove();drag=null;document.removeEventListener('pointermove',moving);document.removeEventListener('pointerup',end);document.removeEventListener('pointercancel',cancel);shell.querySelectorAll('.lh784-drop,.lh789-insert').forEach(x=>{x.classList.remove('lh784-drop','lh789-insert');x.removeAttribute('data-lh789-drop');});}
function cancel(){clean();paint();}
function end(e){
 if(!drag||e.pointerId!==drag.pointer)return;
 const g=drag,t=intent(e);if(!g.moved){clean();return;}
 let next=g.next;
 if(g.type==='preset'&&t&&t.side!=='hide')next=studioPreset(value,g.id,cards,d);
 if(g.type==='move'&&t){
  if(t.side==='hide')next=M.hide(value,g.id,cards,cols(d));
  else if(t.side==='left'||t.side==='right')next=M.placeBeside(value,g.id,t.id,t.side,cards,cols(d));
  else if(t.side==='before'||t.side==='after'||t.side==='end'){next=M.move(value,g.id,t.id,t.side!=='before',cards,cols(d));if(t.node&&t.id&&next.sizes[g.id]){const tc=parseInt(t.node.style.getPropertyValue('grid-column'),10);if(Number.isInteger(tc)&&tc>=1)next.sizes[g.id].col=tc-1;}}
 }
 clean();if(next)change(next);else paint();
}
function tile(c,hidden=false){const n=el('article','lh784-tile');n.dataset.layoutId=c.id;n.tabIndex=0;n.classList.toggle('lh785-selected',selected===c.id);n.setAttribute('aria-label',hidden?c.name+', hidden; press Enter or use Unhide card to restore':c.name+'; use arrow keys to move, Home or End to jump, Shift plus arrow keys to resize, Delete to hide');n.style.gridColumn='span '+value.sizes[c.id].w;n.style.minHeight=hidden?'0':c.id.startsWith('image-')?value.sizes[c.id].h*46+'px':value.sizes[c.id].h===c.h?'0':value.sizes[c.id].h*46+'px';if(hidden){n.classList.add('lh799-hidden-card');n.append(el('strong','',c.name));const restore=btn('Unhide card',()=>{selected=c.id;statusText='Restored '+c.name;change(M.move(value,c.id,null,true,cards,cols(d)));});restore.classList.add('lh799-visibility');restore.setAttribute('aria-label','Unhide '+c.name);n.append(restore);}else n.append(renderCardContent(c));
 const grip=el('div','lh784-grip');grip.setAttribute('aria-label','Drag '+c.name);grip.textContent='⋮⋮';n.append(grip);n.onpointerdown=e=>{if(e.target.closest('.lh784-handle,.lh799-visibility,.lh785-size-pills,.lh785-size-pill'))return;selected=c.id;n.focus({preventScroll:true});shell.querySelectorAll('.lh784-tile').forEach(x=>x.classList.toggle('lh785-selected',x===n));if(e.pointerType!=='touch'||e.target.closest('.lh784-grip'))begin(e,'move',c.id);};
 n.onfocus=()=>{selected=c.id;shell.querySelectorAll('.lh784-tile').forEach(x=>x.classList.toggle('lh785-selected',x===n));};
 if(!hidden&&!c.pinned&&d!=='mobile'){const sizeBar=el('div','lh785-size-pills');const curW=value.sizes[c.id]?.w||6;for(const [lbl,wVal] of [['S',4],['M',6],['L',8],['Full',12]]){const sb=btn(lbl,()=>{change(M.resize(value,c.id,wVal,value.sizes[c.id]?.h||2,cards,cols(d)));});sb.className='lh785-size-pill'+(curW===wVal?' active':'');sizeBar.append(sb);}const hb=btn('Hide',()=>{change(M.hide(value,c.id,cards,cols(d)));});hb.className='lh785-size-pill';sizeBar.append(hb);n.append(sizeBar);}
if(!hidden){for(const edge of ['n','s','e','w','ne','nw','se','sw']){const h=el('span','lh784-handle lh784-'+edge);h.onpointerdown=e=>begin(e,'resize',c.id,edge);n.append(h);}}
 n.onkeydown=e=>{
  if(e.target.closest('.lh799-visibility'))return;
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Delete','Backspace','Home','End','Enter'].includes(e.key))return;
  e.preventDefault();
  e.stopPropagation(); // Avoid triggering global keyboard shortcuts while moving or resizing layout cards.
  const s=value.sizes[c.id];
  const vis=value.order.filter(x=>!value.hidden.includes(x));
  if(e.key==='Delete'||e.key==='Backspace'){
   if(hidden||c.pinned)return;
   const idx=vis.indexOf(c.id);
   const nextFocus=vis[idx+1]||vis[idx-1]||null;
   selected=nextFocus;statusText='Hid '+c.name;
   change(M.hide(value,c.id,cards,cols(d)));
   if(!nextFocus)shell.querySelector('.lh799-unhide-link')?.focus({preventScroll:true});
   return;
  }
  if(e.key==='Enter'&&hidden){
   selected=c.id;statusText='Restored '+c.name;
   change(M.move(value,c.id,null,true,cards,cols(d)));
   return;
  }
  if(hidden)return;
  if(e.key==='Home'||e.key==='End'){
   const targetId=e.key==='Home'?vis[0]:vis[vis.length-1];
   if(targetId&&targetId!==c.id){
    statusText='Moved '+c.name+(e.key==='Home'?' to start':' to end');
    change(M.move(value,c.id,targetId,e.key==='End',cards,cols(d)));
   }
   return;
  }
  if(e.shiftKey){
   const nw=s.w+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0),nh=s.h+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0);
   const next=M.resize(value,c.id,nw,nh,cards,cols(d));
   statusText='Resized '+c.name+' to '+next.sizes[c.id].w+' of '+cols(d)+' columns';
   change(next);
   return;
  }
  const dir=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
  const t=vis[vis.indexOf(c.id)+dir];
  if(t){
   const next=M.move(value,c.id,t,dir>0,cards,cols(d));
   const nextVis=next.order.filter(x=>!next.hidden.includes(x));
   statusText='Moved '+c.name+' to position '+(nextVis.indexOf(c.id)+1)+' of '+nextVis.length;
   change(next);
  }
 };return n}
function paint(){measureObserver?.disconnect();shell.replaceChildren();const bar=el('div','lh784-toolbar');bar.append(el('strong','','Edit layout'),el('span','lh785-page-label',titleFor(page)));const undo=btn('Undo',()=>{if(cursor){value=M.copy(history[--cursor]);notify();paint()}}),redo=btn('Redo',()=>{if(cursor<history.length-1){value=M.copy(history[++cursor]);notify();paint()}});undo.disabled=!cursor;redo.disabled=cursor===history.length-1;bar.append(undo,redo,btn('Reset',()=>{statusText='Reset layout to defaults';change(defaults)}));if(!embedded){bar.append(btn('Cancel',()=>onCancel?.()),btn('Apply Design',()=>onApply?.(M.copy(value),!M.equal(value,baseline))));}if(!embedded)shell.append(bar);const heading=el('header','lh785-page-heading');heading.append(el('h1','',titleFor(page)),el('p','','Drag cards to move them · Pull a handle to resize · Arrow keys move · Shift+Arrows resize · Delete hides'));const unhide=btn('Add / unhide cards ('+value.hidden.length+')',()=>{const tray=shell.querySelector('.lh784-tray');tray?.scrollIntoView({block:'nearest'});tray?.querySelector('.lh799-visibility')?.focus({preventScroll:true});});unhide.classList.add('lh799-unhide-link');heading.append(unhide);if(onAdd){const add=btn('+ Add widget',()=>onAdd(M.copy(value),!M.equal(value,baseline),d));add.classList.add('lh799-unhide-link');heading.append(add);}const liveStatus=el('p','lh785-sr-only',statusText);liveStatus.setAttribute('role','status');liveStatus.setAttribute('aria-live','polite');heading.append(liveStatus);shell.append(heading);const grid=el('div','lh784-grid lh785-grid '+(page==='home'?'iosHome lhHomeV675':page==='today'?'tp-root':page==='calendar'?'lhCalV698':page==='spaces'?'sg-grid':''));grid.style.setProperty('--lh784-cols',cols(d));grid.style.gap=value.gap+'px';grid.style.setProperty('--lh785-gap',value.gap+'px');for(const id of value.order.filter(x=>!value.hidden.includes(x)))grid.append(tile(cards.find(c=>c.id===id)));let gridHost=shell;if(!embedded&&origSpace){const spaceWrap=el('div',origSpace.className);spaceWrap.id='spaceBody';if(origSpace.style.cssText)spaceWrap.style.cssText=origSpace.style.cssText;for(const attr of origSpace.attributes)if(attr.name.startsWith('data-'))spaceWrap.setAttribute(attr.name,attr.value);shell.append(spaceWrap);gridHost=spaceWrap;}gridHost.append(grid);
 // Match the live content viewport instead of stretching the overlay canvas
 // to its full width; this keeps narrow/standard/wide previews meaningful.
 if(!embedded&&source){const liveHost=hostFor(page,source)||source;const liveWidth=Math.round(liveHost.getBoundingClientRect().width);if(liveWidth>0){gridHost.style.width='100%';gridHost.style.maxWidth=liveWidth+'px';gridHost.style.marginInline='auto';}}
 packGrid(grid,[...grid.children].map(n=>({id:n.dataset.layoutId,n,w:value.sizes[n.dataset.layoutId].w,col:value.sizes[n.dataset.layoutId].col})),d,value.gap,value.pairs);const gap=el('div','lh784-gap','↔ Drag to adjust spacing · '+value.gap+' px');gap.onpointerdown=e=>{if(!e.target.closest('select'))begin(e,'gap')};
const spacing=el('select');spacing.setAttribute('aria-label','Card spacing');
for(const size of [4,8,12,16,24,32,48,64]){const option=el('option','',size+' px');option.value=size;spacing.append(option);}
spacing.value=value.gap;spacing.onchange=()=>{change({...value,gap:Number(spacing.value)});shell.querySelector('[aria-label="Card spacing"]')?.focus();};
gap.append(spacing);shell.append(gap);const tray=el('div','lh784-tray');tray.append(el('strong','','Hidden cards'),el('small','','Drop here to hide · Drag back or tap Unhide card to restore'));for(const id of value.hidden)tray.append(tile(cards.find(c=>c.id===id),true));if(!value.hidden.length)tray.append(el('small','','No hidden cards.'));const presets=el('div','lh784-presets');for(const [name,label] of studioPresets.filter(([id])=>id!=='current'&&(d!=='mobile'||id==='stacked'))){const p=btn(label,()=>{statusText='Previewing '+label.toLowerCase();change(studioPreset(value,name,cards,d));shell.querySelector('.lh784-grid')?.scrollIntoView({block:'nearest'});});p.classList.add('lh784-preset');p.onpointerdown=e=>begin(e,'preset',name);presets.append(p)}const options=el('details','lh785-presets');options.append(el('summary','','Layout presets'),presets);shell.append(options,tray);}
paint();return{get:()=>M.copy(value),dispose:()=>{clean();measureObserver?.disconnect();}};}
let disposeOpenLayout=null;
let layoutEditorActive=false;
let activeLayoutPage=null;
function open(page,config={}){
 const main=document.getElementById('main');if(!main||currentPage()!==page||!describe(page,main,config.images||state.settings.imageCardsV790).length)return false;
 if(main.querySelector('.lh785-direct'))return false;const source=main.cloneNode(true),original=[...main.children],stashedIds=[...main.querySelectorAll('#spaceBody,#readingBody')].map(n=>[n,n.id]),host=el('div','lh785-direct');for(const [n] of stashedIds)n.removeAttribute('id');for(const n of original){n.hidden=true;n.style.setProperty('display','none','important');}main.append(host);
 const scope=config.scope||scopeFor(page,main),d=config.device||device();
 let session;
 const key=e=>{if(e.key==='Escape'&&host.isConnected){e.preventDefault();close();}};
 const dispose=()=>{
  layoutEditorActive=false;
  activeLayoutPage=null;
  document.removeEventListener('keydown',key);
  session?.dispose();
  for(const [n,id] of stashedIds)n.id=id;
  disposeOpenLayout=null;
 };
 const close=(adding=false)=>{
  dispose();
  host.remove();render();
  if(!adding){config.onExit?.();if(!config.onExit)main.querySelector('#iosCustomizeHome,[data-lhp-customize],[data-cw-appearance],[data-e="header-customize"],.v630-customize,[data-uc-generic],#sgCustomize,[data-lhc-customize]')?.focus({preventScroll:true});}
 };
 document.addEventListener('keydown',key);
 disposeOpenLayout=dispose;
 layoutEditorActive=true;
 activeLayoutPage=page;
 session=editor(host,{page,d,scope,source,initial:config.initial,images:config.images||state.settings.imageCardsV790,onCancel:()=>close(),onAdd:config.onAdd?(l,dirty,dev)=>{close(true);config.onAdd(l,dirty,dev);}:undefined,onApply:(l,dirty)=>{if(dirty){commit(page,d,l,scope);save();config.onApplied?.(d);}close();if(dirty)toast('Layout saved')}});host.querySelector('.lh784-toolbar button:not(:disabled)')?.focus({preventScroll:true});return true;
}
window.LifeHubVisualLayout={catalog,read,commit,editor,open,aliases,device,apply,scopeFor,studioCards,studioLayout,studioPreset,studioPresets,studioCanvas};if(typeof renderToday==="function"){const prevToday=renderToday;renderToday=function(){if(layoutEditorActive&&currentPage()===activeLayoutPage&&document.querySelector("#main .lh785-direct"))return;return prevToday.apply(this,arguments);};}
const previous=render;render=function(){
 // Rendering unrelated widgets while editing must not destroy the live layout editor.
 if(layoutEditorActive&&currentPage()===activeLayoutPage&&document.querySelector("#main .lh785-direct"))return;
 if(layoutEditorActive){disposeOpenLayout?.();const host=document.querySelector('#main .lh785-direct');host?.remove();const main=document.getElementById('main');main?.querySelectorAll(':scope > [hidden]').forEach(n=>{n.hidden=false;n.style.removeProperty('display');});}
 const r=previous.apply(this,arguments);apply();return r;
};const main=document.getElementById('main');if(main){let scheduled=false;new MutationObserver(()=>{if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;apply()})}).observe(main,{childList:true,subtree:true});}apply();
})();
