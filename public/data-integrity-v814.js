/* Pure recovery and three-way reconciliation model. No storage, network or DOM access. */
(function(root){
'use strict';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const unsafe=k=>['__proto__','constructor','prototype'].includes(k);
const stable=x=>x===undefined?'undefined':Array.isArray(x)?'['+x.map(stable).join(',')+']':obj(x)?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}':JSON.stringify(x);
const eq=(a,b)=>stable(a)===stable(b);
const keyed=a=>Array.isArray(a)&&a.every(x=>obj(x)&&typeof x.id==='string'&&x.id)&&new Set(a.map(x=>x.id)).size===a.length;
const key=(collection,id)=>JSON.stringify([collection,id]);
function validate(s){if(!obj(s)||!Array.isArray(s.tasks)||!Array.isArray(s.spaces))throw Error('Invalid workspace state');return s}
function merge(base,local,remote,choices={}){
 validate(base);validate(local);validate(remote);
 const conflicts=[];
 function walk(b,l,r,path){
  if(eq(l,r))return clone(l);
  if(eq(l,b))return clone(r);
  if(eq(r,b))return clone(l);
  if(path.length===1&&['updatedAt','appVersion','schemaVersion','_dataIntegrityV814'].includes(path[0]))return clone(r);
  if(obj(b)&&obj(l)&&obj(r)){const out={};for(const k of new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])){if(unsafe(k))throw Error('Unsafe field');const v=walk(b[k],l[k],r[k],path.concat(k));if(v!==undefined)out[k]=v}return out}
  if(keyed(b)&&keyed(l)&&keyed(r)){const maps=[b,l,r].map(a=>new Map(a.map(x=>[x.id,x])));const result=[];for(const id of new Set([...maps[2].keys(),...maps[1].keys(),...maps[0].keys()])){const v=walk(maps[0].get(id),maps[1].get(id),maps[2].get(id),path.concat(id));if(v!==undefined)result.push(v)}return result}
  const id=JSON.stringify(path);const choice=own(choices,id)?choices[id]:null;
  if(choice==='local'||choice==='remote')return clone(choice==='local'?l:r);
  conflicts.push({id,path,local:clone(l),remote:clone(r),base:clone(b)});return clone(r);
 }
 return {state:walk(base,local,remote,[]),conflicts};
}
// A pre-upgrade device may have no common revision. Never infer which side is newer.
function reviewUnknown(local,remote,choices={}){
 validate(local);validate(remote);const conflicts=[];
 function walk(l,r,path){
  if(eq(l,r))return clone(l);
  if(path.length===1&&['updatedAt','appVersion','schemaVersion','_dataIntegrityV814'].includes(path[0]))return clone(r);
  if(obj(l)&&obj(r)){const out={};for(const k of new Set([...Object.keys(l),...Object.keys(r)])){if(unsafe(k))throw Error('Unsafe field');const v=walk(l[k],r[k],path.concat(k));if(v!==undefined)out[k]=v}return out}
  if((keyed(l)||l===undefined)&&(keyed(r)||r===undefined)&&(Array.isArray(l)||Array.isArray(r))){const lm=new Map((l||[]).map(x=>[x.id,x])),rm=new Map((r||[]).map(x=>[x.id,x])),out=[];for(const id of new Set([...rm.keys(),...lm.keys()])){const v=walk(lm.get(id),rm.get(id),path.concat(id));if(v!==undefined)out.push(v)}return out}
  const id=JSON.stringify(path),choice=own(choices,id)?choices[id]:null;if(choice==='local'||choice==='remote')return clone(choice==='local'?l:r);
  conflicts.push({id,path,local:clone(l),remote:clone(r)});return clone(r)
 }
 return {state:walk(local,remote,[]),conflicts};
}
function inventory(s){validate(s);const records=[];for(const [collection,a] of Object.entries(s)){if(unsafe(collection)||!keyed(a))continue;for(const record of a)records.push({collection,id:record.id,key:key(collection,record.id),record})}return records}
function compare(current,backup){const a=new Map(inventory(current).map(x=>[x.key,x])),b=new Map(inventory(backup).map(x=>[x.key,x])),deleted=current._dataIntegrityV814?.deleted||{};return [...b.values()].map(x=>({...x,status:own(deleted,x.key)?'deleted':!a.has(x.key)?'missing':eq(a.get(x.key).record,x.record)?'unchanged':'different'})).concat([...a.values()].filter(x=>!b.has(x.key)).map(x=>({...x,status:'current-only'})))}
function protectDeletes(prior,next,restoreIds=[],now=new Date().toISOString()){
 const out=clone(validate(next)),previous=validate(prior);for(const [k,v] of Object.entries(previous)){if(!keyed(v)||!v.length)continue;if(out[k]===undefined)out[k]=clone(v);else if(!keyed(out[k]))throw Error('Invalid record collection: '+k)}const deleted={...(previous._dataIntegrityV814?.deleted||{}),...(out._dataIntegrityV814?.deleted||{})},before=inventory(previous),after=new Set(inventory(out).map(x=>x.key)),approved=new Set(restoreIds);
 for(const x of before)if(!after.has(x.key)&&!own(deleted,x.key))deleted[x.key]={collection:x.collection,id:x.id,deletedAt:now,record:clone(x.record)};
 for(const x of inventory(out)){if(!own(deleted,x.key))continue;if(approved.has(x.key)){delete deleted[x.key];continue}out[x.collection]=out[x.collection].filter(r=>r.id!==x.id)}
 out._dataIntegrityV814={...(out._dataIntegrityV814||{}),deleted};return out
}
function recover(current,backup,ids,{includeDeleted=false}={}){const out=clone(validate(current)),selected=new Set(ids),restored=[];for(const r of compare(current,backup)){if(!selected.has(r.key)||!(r.status==='missing'||includeDeleted&&r.status==='deleted'))continue;if(!Array.isArray(out[r.collection]))out[r.collection]=[];if(out[r.collection].some(x=>x.id===r.id))continue;out[r.collection].push(clone(r.record));restored.push(r.key);if(out._dataIntegrityV814?.deleted&&own(out._dataIntegrityV814.deleted,r.key))delete out._dataIntegrityV814.deleted[r.key]}return {state:out,restored}}
function files(s){const found=new Map();function walk(x){if(typeof x==='string'){try{const u=new URL(x,'https://lifehub.invalid');if(u.pathname==='/api/files/download'){const k=u.searchParams.get('key');if(k&&/^(attachments|notes)\//.test(k))found.set(k,{key:k,name:found.get(k)?.name||k.split('/').pop()})}}catch{}return}if(Array.isArray(x)){for(const v of x)walk(v);return}if(!obj(x))return;if(typeof x.key==='string'&&/^(attachments|notes)\//.test(x.key))found.set(x.key,{key:x.key,name:x.name||x.key.split('/').pop()});for(const v of Object.values(x))walk(v)}walk(s);return [...found.values()]}
root.LifeHubIntegrityV814={validate,clone,eq,merge,reviewUnknown,inventory,compare,protectDeletes,recover,files,key};
})(globalThis);
