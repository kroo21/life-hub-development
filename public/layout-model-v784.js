(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.LifeHubLayoutV784=api;})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Math.round(Number(n)||0)));
const copy=x=>JSON.parse(JSON.stringify(x));
function normalize(raw={},cards=[],cols=12){raw=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};const ids=cards.map(c=>c.id),order=[...new Set([...(Array.isArray(raw.order)?raw.order:[]).filter(x=>ids.includes(x)),...ids])],hidden=[...new Set((Array.isArray(raw.hidden)?raw.hidden:[]).filter(x=>ids.includes(x)&&!cards.find(c=>c.id===x)?.pinned))],sizes={};for(const c of cards){const s=raw.sizes?.[c.id];sizes[c.id]={w:clamp(s?.w??c.w??6,1,cols),h:clamp(s?.h??c.h??2,1,24),...(Number.isInteger(s?.col)?{col:clamp(s.col,0,Math.max(0,cols-1))}:{})}}const out={order,hidden,sizes,gap:clamp(raw.gap??16,4,64),columns:cols===1?1:clamp(raw.columns??(cards.length&&cards.every(c=>c.w===4)?3:2),1,4)};const used=new Set(),visible=order.filter(id=>!hidden.includes(id));const pairs=[];if(cols>1)for(const p of Array.isArray(raw.pairs)?raw.pairs:[]){if(!Array.isArray(p)||p.length!==2)continue;const [a,b]=p;if(a===b||!ids.includes(a)||!ids.includes(b)||!sizes[a]||!sizes[b]||hidden.includes(a)||hidden.includes(b)||used.has(a)||used.has(b)||visible.indexOf(b)!==visible.indexOf(a)+1||sizes[a].w+sizes[b].w>cols)continue;used.add(a);used.add(b);pairs.push([a,b]);}if(pairs.length)out.pairs=pairs;return out}
function move(raw,id,target,after,cards,cols){const l=normalize(raw,cards,cols);if(id===target||!l.order.includes(id)||cards.find(c=>c.id===id)?.pinned)return l;l.hidden=l.hidden.filter(x=>x!==id);if(l.pairs)l.pairs=l.pairs.filter(p=>!p.includes(id));l.order=l.order.filter(x=>x!==id);const i=l.order.indexOf(target);l.order.splice(i<0?l.order.length:i+(after?1:0),0,id);return normalize(l,cards,cols)}
function hide(raw,id,cards,cols){const l=normalize(raw,cards,cols);if(l.order.includes(id)&&!cards.find(c=>c.id===id)?.pinned&&!l.hidden.includes(id))l.hidden.push(id);return normalize(l,cards,cols)}
function resize(raw,id,w,h,cards,cols){const l=normalize(raw,cards,cols);if(l.sizes[id])l.sizes[id]={w:clamp(w,1,cols),h:clamp(h,1,24)};return normalize(l,cards,cols)}
function preset(raw,name,cards,cols){const l=normalize(raw,cards,cols);l.columns=cols===1?1:name==='stacked'?1:name==='three'?3:2;l.hidden=[];delete l.pairs;for(const c of cards)l.sizes[c.id]={w:name==='stacked'?cols:name==='three'?Math.max(1,Math.floor(cols/3)):Math.max(1,Math.floor(cols/2)),h:c.h||2};return l}
// Independent vertical tracks: preserve horizontal order and close each column vertically.
function pack(items,cols=12,gap=16,unit=4,pairs=[]){
 const sky=Array(cols).fill(0),out=[];let cursor=0;
 const width=item=>clamp(item.w,1,cols),height=item=>Math.max(1,Math.ceil((Math.max(0,Number(item.height)||0)+gap)/unit));
 for(let i=0;i<items.length;i++){
  const item=items[i],next=items[i+1],w=width(item);
  const paired=cols>1&&next&&pairs.some(p=>p[0]===item.id&&p[1]===next.id)&&w+width(next)<=cols;
  const group=paired?[item,next]:[item],total=group.reduce((sum,n)=>sum+width(n),0);
  if(!paired&&Number.isInteger(item.col)&&item.col+total<=cols)cursor=item.col;
  else if(cursor+total>cols)cursor=0;
  const y=Math.max(...sky.slice(cursor,cursor+total));
  for(const n of group){const x=cursor,nw=width(n),h=height(n);for(let j=x;j<x+nw;j++)sky[j]=y+h;out.push({id:n.id,col:x+1,row:y+1,w:nw,h});cursor=(x+nw)%cols;}
  if(paired)i++;
 }
 return out;
}
// A deliberate side drop creates an adjacent pair. Fit the dragged card first;
// only narrow its target if the target leaves no usable column space.
function placeBeside(raw,id,target,side,cards,cols=12){
 const l=normalize(raw,cards,cols);
 if(cols<2||id===target||!l.sizes[id]||!l.sizes[target]||l.hidden.includes(target)||cards.find(c=>c.id===id)?.pinned)return l;
 const next=move(l,id,target,side==='right',cards,cols);
 const minimum=Math.min(4,Math.floor(cols/2));
 if(next.sizes[id].w+next.sizes[target].w>cols){next.sizes[target].w=Math.min(next.sizes[target].w,cols-minimum);next.sizes[id].w=Math.min(next.sizes[id].w,cols-next.sizes[target].w);}
 next.pairs=(next.pairs||[]).filter(p=>!p.includes(id)&&!p.includes(target));
 next.pairs.push(side==='right'?[target,id]:[id,target]);
 return normalize(next,cards,cols);
}
// Prefer deliberate edges over the old mixed midpoint heuristic.
function dropSide(rect,x,y,allowSide=true){
 const nx=(x-rect.left)/Math.max(1,rect.width),ny=(y-rect.top)/Math.max(1,rect.height);
 if(allowSide&&ny>=-.12&&ny<=1.12&&(nx<=.30||nx>=.70))return nx<.5?'left':'right';
 return ny<.5?'before':'after';
}
function setColumns(raw,count,cards,cols=12){const l=normalize(raw,cards,cols),n=cols===1?1:clamp(count,1,4);if(n===l.columns)return l;l.columns=n;delete l.pairs;for(const c of cards){if(c.w===cols&&l.sizes[c.id].w===cols&&n>1)continue;l.sizes[c.id].w=Math.max(1,Math.floor(cols/n));}return l;}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
return{normalize,move,hide,resize,preset,copy,clamp,pack,setColumns,equal,placeBeside,dropSide};});
