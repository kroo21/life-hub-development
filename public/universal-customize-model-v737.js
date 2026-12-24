/* Shared appearance and layout state, independent of records. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LifeHubCustomizeModel=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const palettes={
signature:['Signature','#F5F5F5','#FFFFFF','#505D68','#E5E9EC','#A99C8F','#343A40','#616970','#E0E0E0'],
lavender:['Lavender Mist','#F4F0F7','#FFFDFF','#75569A','#E9DFF3','#C5A0B0','#362D43','#6D6279','#E0E0E0'],
botanical:['Botanical','#EFF4F0','#FCFEFC','#416D57','#DCEBE0','#91AD86','#293D33','#596C61','#E0E0E0'],
linen:['Warm Linen','#F5F0E9','#FFFDFA','#8C503B','#F3E0D5','#CB9180','#40352D','#74665C','#E0E0E0'],
coastal:['Coastal','#EDF2F7','#FCFEFF','#396D94','#DEEAF5','#78A6A2','#283E50','#566B7C','#E0E0E0'],
midnight:['Midnight','#222326','#303135','#A8BDEB','#404A60','#BBA5CD','#F2F3F6','#B5BAC5','#494B50']};
const keys=['bg','paper','accent','softHighlight','complementary','ink','supportingText','cardOutline'];
const hex=(v,f)=>/^#[0-9a-f]{6}$/i.test(String(v||''))?String(v).toUpperCase():f;
const lum=h=>{const c=hex(h,'#FFFFFF').slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const onColor=c=>contrast(c,'#FFFFFF')>=contrast(c,'#222326')?'#FFFFFF':'#222326';
const dark=c=>lum(c)<.25;
function preset(id){if(!Object.prototype.hasOwnProperty.call(palettes,id))return null;return {...Object.fromEntries(keys.map((k,i)=>[k,palettes[id][i+1]])),preset:id,outlineWidth:1,mode:id==='midnight'?'dark':'light'};}
function appearance(raw={}){const base=preset('signature'),o={...base,...raw};for(const k of ['bg','paper','accent','ink'])o[k]=hex(raw[k],base[k]);const d=dark(o.paper);o.cardOutline=hex(raw.cardOutline,d?'#494B50':'#E0E0E0');o.supportingText=hex(raw.supportingText,d?'#B5BAC5':'#616970');o.softHighlight=hex(raw.softHighlight,'');o.complementary=hex(raw.complementary,base.complementary);o.navigationBackground=hex(raw.navigationBackground,o.paper);o.completedColor=hex(raw.completedColor,d?'#A1D0B1':'#416D57');o.warningColor=hex(raw.warningColor,d?'#F0A2A6':'#A25252');o.outlineWidth=[0,1,2,3].includes(Number(raw.outlineWidth))?Number(raw.outlineWidth):1;return o;}
function layout(raw={},cards=[]){const ids=cards.map(c=>c.id),pinned=new Set(cards.filter(c=>c.pinned).map(c=>c.id));const order=[...new Set([...(Array.isArray(raw.order)?raw.order.filter(id=>ids.includes(id)):[]),...ids])];const hidden=[...new Set((Array.isArray(raw.hidden)?raw.hidden:[]).filter(id=>ids.includes(id)&&!pinned.has(id)))];const sizes={},colors={};for(const c of cards){const allowed=c.sizes||[];if(allowed.includes(raw.sizes?.[c.id]))sizes[c.id]=raw.sizes[c.id];if(hex(raw.colors?.[c.id],''))colors[c.id]=hex(raw.colors[c.id]);}return{order,hidden,sizes,colors};}
function move(l,id,target,cards){const p=layout(l,cards),a=p.order.indexOf(id),b=p.order.indexOf(target);if(a<0||b<0||a===b||cards.find(c=>c.id===id)?.pinned||cards.find(c=>c.id===target)?.pinned)return p;const order=p.order.slice();order.splice(a,1);order.splice(b,0,id);return{...p,order};}
function layoutPreset(name,raw,cards){const p=layout(raw,cards);const essential=cards.filter(c=>c.essential||c.pinned).map(c=>c.id);const ids=cards.map(c=>c.id);if(name==='minimal')p.hidden=ids.filter(id=>!essential.includes(id));else if(name==='detailed')p.hidden=[];else if(name==='productivity'){p.order=[...new Set([...essential,...p.order])];p.hidden=cards.filter(c=>c.optional&&!c.pinned).map(c=>c.id);}else if(name==='balanced'){p.order=ids;p.hidden=cards.filter(c=>c.optional&&!c.pinned).map(c=>c.id);}return layout(p,cards);}
const device=w=>w<=760?'mobile':w<=1200?'tablet':'desktop';
return {palettes,preset,appearance,hex,contrast,onColor,dark,layout,move,layoutPreset,device};
});
