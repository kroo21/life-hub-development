/* Standalone decorative cards: stored with normal synced design settings. */
(function(root){
'use strict';
const pages=['home','today','calendar','spaces'];
const workspaces=['personal','professional','organizations','reading','school','kitchen','content','inbox'];
const destinations=[...pages,...workspaces];
const pageNames={home:'Home',today:'Today',calendar:'Calendar',spaces:'Spaces',personal:'Personal',professional:'Career & Work',organizations:'Organizations',reading:'Reading',school:'School',kitchen:'Kitchen',content:'Content',inbox:'Inbox'};
const supportsPage=page=>typeof page==='string'&&(destinations.includes(page)||/^(?:personal|professional|organizations|reading|school|kitchen|content|inbox|space):[^\s]+$/.test(page));
const defaults={src:'',alt:'',heading:'',subtitle:'',fit:'cover',x:50,y:50,opacity:100,shade:0,radius:null,border:false,shadow:'inherit',font:'inherit',size:26,color:'#ffffff',align:'center',vertical:'center',linkType:'none',link:'',buttonLabel:''};
const clamp=(n,min,max,f)=>Number.isFinite(Number(n))&&n!==null?Math.max(min,Math.min(max,Number(n))):f;
const safeSrc=v=>typeof v==='string'&&(/^(https:\/\/[^\s]+|\/api\/files\/download\?key=[^\s]+)$/i.test(v))?v:'';
const safeLink=v=>typeof v==='string'&&/^https:\/\/[^\s]+$/i.test(v)?v:'';
const create=(raw={})=>({...defaults,...raw,id:raw.id||'image-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)),src:safeSrc(raw.src)});
const list=(page,store)=>Array.isArray(store?.[page])?store[page].filter(c=>c&&typeof c.id==='string'&&/^image-[a-z0-9-]+$/i.test(c.id)):[];
const listScoped=(page,scope,store)=>{const items=[],seen=new Set();for(const key of scope&&scope!==page?[scope,page]:[page])for(const item of list(key,store))if(!seen.has(item.id)){seen.add(item.id);items.push(item);}return items;};
const hasContent=c=>!!(safeSrc(c?.src)||c?.heading?.trim()||c?.subtitle?.trim());
function node(c,preview=false){
 const n=document.createElement('article');n.className='lh790-image-card';n.dataset.imageCard=c.id;
 Object.assign(n.style,{position:'relative',overflow:'hidden',isolation:'isolate',display:'grid',minHeight:'184px',height:'100%',borderRadius:c.radius==null?'var(--radius,20px)':clamp(c.radius,0,32,16)+'px',border:c.border?'1px solid var(--line,#ddd)':'0',background:'var(--ds-bg,var(--paper,#eee))',boxShadow:c.shadow==='soft'?'0 4px 12px #0002':c.shadow==='none'?'none':''});
 const src=safeSrc(c.src);if(!preview&&!hasContent(c)){n.hidden=true;n.style.setProperty('display','none','important');return n;}if(src){const image=document.createElement('img');image.src=src;image.alt=c.alt||'';image.draggable=false;Object.assign(image.style,{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:['cover','contain','fill'].includes(c.fit)?c.fit:'cover',objectPosition:clamp(c.x,0,100,50)+'% '+clamp(c.y,0,100,50)+'%',opacity:clamp(c.opacity,0,100,100)/100});image.className='lh794-image-media';for(const [k,v] of Object.entries({'position':'absolute','inset':'0','width':'100%','height':'100%','max-width':'none','max-height':'none','margin':'0','padding':'0','border-radius':'0','object-fit':['cover','contain','fill'].includes(c.fit)?c.fit:'cover','object-position':clamp(c.x,0,100,50)+'% '+clamp(c.y,0,100,50)+'%'}))image.style.setProperty(k,v,'important');n.append(image);}
 const shade=document.createElement('div');Object.assign(shade.style,{position:'absolute',inset:0,background:'black',opacity:clamp(c.shade,0,80,0)/100,pointerEvents:'none'});n.append(shade);
 const body=document.createElement('div');Object.assign(body.style,{position:'relative',padding:'18px',alignSelf:['start','center','end'].includes(c.vertical)?c.vertical:'center',textAlign:['left','center','right'].includes(c.align)?c.align:'center',color:/^#[0-9a-f]{6}$/i.test(c.color)?c.color:'#fff',fontFamily:['inherit','Georgia','Arial','Verdana','Trebuchet MS','Playfair Display','DM Sans','IBM Plex Mono'].includes(c.font)?c.font:'inherit',overflowWrap:'anywhere'});
 if(c.heading){const h=document.createElement('strong');h.textContent=c.heading;h.style.display='block';h.style.fontSize=clamp(c.size,12,48,26)+'px';body.append(h);}
 if(c.subtitle){const p=document.createElement('div');p.textContent=c.subtitle;p.style.whiteSpace='pre-wrap';body.append(p);}
 if(!src&&!c.heading&&!c.subtitle){n.classList.add('lh793-empty');const p=document.createElement('strong');p.textContent='Add an image';p.style.cssText='display:block;font:600 18px/26px Inter,system-ui,sans-serif;color:var(--ds-ink,var(--ink,#25231f))';const hint=document.createElement('small');hint.textContent='Upload or paste an image URL';hint.style.cssText='display:block;margin-top:8px;color:var(--ds-muted,var(--muted,#686058));font:400 12px/18px Inter,system-ui,sans-serif';body.append(p,hint);n.style.background='var(--ds-line,var(--line,#eee5d9))';n.style.borderRadius=c.radius==null?'16px':n.style.borderRadius;}
 const valid=c.linkType==='internal'?(destinations.includes(c.link)||/^space:[a-z0-9-]+$/i.test(c.link||'')):c.linkType==='external'&&safeLink(c.link);
 if(valid){if(c.buttonLabel){const label=document.createElement('span');label.textContent=c.buttonLabel;Object.assign(label.style,{display:'inline-block',marginTop:'10px',padding:'7px 12px',borderRadius:'8px',background:'var(--accent,#777)',color:'white'});body.append(label);}
 if(!preview){n.tabIndex=0;n.setAttribute('role','link');n.setAttribute('aria-label',c.heading||c.alt||c.buttonLabel||'Open linked page');const activate=()=>{if(c.linkType==='external')window.open(safeLink(c.link),'_blank','noopener,noreferrer');else if([...pages,'inbox'].includes(c.link))setView(c.link);else{const target=String(c.link||'').replace(/^space:/,'');if(typeof window.openLifeHubSpace==='function')window.openLifeHubSpace(target);else{setView('spaces');if(typeof openSpace==='function')openSpace(target);}}};n.onclick=activate;n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}};n.style.cursor='pointer';}}
 n.append(body);return n;
}
const api={pages,workspaces,destinations,pageNames,supportsPage,create,list,listScoped,node,safeSrc,safeLink,hasContent};if(typeof module==='object'&&module.exports)module.exports=api;else root.LifeHubImageCardsV790=api;
})(typeof window!=='undefined'?window:globalThis);
