/* Phase 2C: independent, validated appearance and cover drafts. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LifeHubRefinementsV778=api})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const copy=v=>JSON.parse(JSON.stringify(v||{})),hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const clamp=(v,min,max,f)=>v!==null&&v!==''&&Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):f;
const safeKey=v=>typeof v==='string'&&v.length>0&&v.length<=200&&!['__proto__','constructor','prototype'].includes(v);
function normalize(v){const o={};if(hex(v?.paper))o.paper=v.paper;if(v?.radius!=null)o.radius=clamp(v.radius,0,32,16);if(v?.outlineWidth!=null)o.outlineWidth=clamp(v.outlineWidth,0,5,1);if(['none','low','medium'].includes(v?.shadowStrength))o.shadowStrength=v.shadowStrength;if(['flat','soft','elevated'].includes(v?.cardStyle))o.cardStyle=v.cardStyle;return o}
function key(ctx){return ctx?.kind+':'+String(ctx?.id)}
function map(v){return Object.fromEntries(Object.entries(v||{}).filter(([k])=>safeKey(k)).map(([k,x])=>[k,normalize(x)]))}
function draft(v){return {pages:map(v?.pages),cards:map(v?.cards)}}
function resolve(global,scopes,page,ctx){return {...normalize(global),...normalize(scopes?.pages?.[page]),...normalize(scopes?.cards?.[key(ctx)])}}
function patch(scopes,scope,page,ctx,v){const target=scope==='page'?scopes.pages:scopes.cards,k=scope==='page'?page:key(ctx);if(!safeKey(k))return;target[k]={...normalize(target[k]),...normalize(v)}}
function reset(scopes,scope,page,ctx){const target=scope==='page'?scopes.pages:scopes.cards,k=scope==='page'?page:key(ctx);if(safeKey(k))delete target[k]}
function cover(v){return {zoom:clamp(v?.zoom,100,200,100),x:clamp(v?.x,0,100,50),y:clamp(v?.y,0,100,50),showText:v?.showText!==false}}
function position(v){return v?.position==='custom'?cover(v).x+'% '+cover(v).y+'%':['center','top','bottom','left','right'].includes(v?.position)?v.position:'center'}
function style(node,v){if(!node)return;const n=normalize(v);for(const [p,x] of Object.entries({'--lh778-card-bg':n.paper,'--lh778-card-radius':n.radius==null?null:n.radius+'px','--lh778-card-border':n.outlineWidth==null?null:n.outlineWidth+'px','--lh778-card-shadow':n.shadowStrength==='none'?'none':n.shadowStrength==='medium'?'0 6px 16px #0002':n.shadowStrength==='low'?'0 2px 8px #0001':null})){if(x!=null)node.style.setProperty(p,x);else node.style.removeProperty(p)}node.classList.toggle('lh778-card-override',Object.keys(n).length>0);node.dataset.lh778Overrides=Object.keys(n).join(' ')}
function paint(media,v){if(!media)return;const c=cover(v);media.style.backgroundPosition=position(v);media.style.backgroundSize=v.fit==='contain'?'contain':c.zoom>100?c.zoom+'% auto':'cover';media.style.backgroundRepeat='no-repeat';media.style.setProperty('--lh778-cover-zoom',String(c.zoom/100));media.style.setProperty('--lh778-cover-position',position(v));media.classList.toggle('lh778-hide-cover-text',!c.showText)}
return {copy,normalize,key,draft,resolve,patch,reset,cover,position,style,paint};
});
