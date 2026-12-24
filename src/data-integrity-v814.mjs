import '../public/data-integrity-v814.js';
const M=globalThis.LifeHubIntegrityV814;
const PREFIX='recovery/v814/revisions/';
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const revKey=rev=>PREFIX+String(rev)+'.json';
const validRev=rev=>Number.isSafeInteger(rev)&&rev>0;
export async function readCheckpoint(env,rev){
 if(!env.FILES||!validRev(rev))return null;
 const o=await env.FILES.get(revKey(rev));if(!o)return null;
 const raw=await o.text();if(!o.customMetadata?.sha256||await sha(raw)!==o.customMetadata.sha256)throw Error('Backup checksum mismatch');
 return {state:M.validate(JSON.parse(raw)),revision:rev,savedAt:o.customMetadata.savedAt,reason:o.customMetadata.reason,sha256:o.customMetadata.sha256};
}
export async function checkpoint(env,row,reason='Before sync'){
 if(!env.FILES)throw Error('Private recovery storage unavailable');
 if(!row||!validRev(Number(row.revision)))throw Error('No cloud revision to protect');
 const revision=Number(row.revision),raw=row.state_json,digest=await sha(raw);
 M.validate(JSON.parse(raw));
 const existing=await readCheckpoint(env,revision);
 if(existing){if(existing.sha256!==digest)throw Error('Revision changed without advancing');return existing}
 await env.FILES.put(revKey(revision),raw,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'},customMetadata:{sha256:digest,savedAt:new Date().toISOString(),reason}});
 const verified=await readCheckpoint(env,revision);
 if(!verified||verified.sha256!==digest)throw Error('Checkpoint verification failed');
 return verified;
}
export async function protectCurrent(env,reason){
 if(!env.DB)throw Error('Database unavailable');
 const row=await env.DB.prepare('SELECT revision, state_json, updated_at FROM lifehub_state WHERE id = ?').bind(env.PROFILE).first();
 return row?checkpoint(env,row,reason):null;
}
export async function recoveryRoute(request,env){
 const u=new URL(request.url);
 try{
  if(!env.FILES||!env.DB)return response({error:'Backup storage or database unavailable'},503);
  if(u.pathname==='/api/recovery/checkpoint'&&request.method==='POST'){
   const c=await protectCurrent(env,'Manual or recovery checkpoint');return c?response({ok:true,revision:c.revision,savedAt:c.savedAt,sha256:c.sha256}):response({error:'No cloud state to back up'},404)
  }
  if(u.pathname==='/api/recovery/history'&&request.method==='GET'){
   const page=await env.FILES.list({prefix:PREFIX,include:['customMetadata'],limit:100,cursor:u.searchParams.get('cursor')||undefined});
   const items=page.objects.map(o=>({revision:Number(o.key.slice(PREFIX.length,-5)),savedAt:o.customMetadata?.savedAt||null,reason:o.customMetadata?.reason||'Checkpoint',sha256:o.customMetadata?.sha256||null,size:o.size})).filter(x=>validRev(x.revision)).sort((a,b)=>b.revision-a.revision);
   return response({items,cursor:page.truncated?page.cursor:null})
  }
  if(u.pathname==='/api/recovery/snapshot'&&request.method==='GET'){
   const c=await readCheckpoint(env,Number(u.searchParams.get('revision')));return c?response(c):response({error:'Backup not found'},404)
  }
  if(u.pathname==='/api/recovery/files'&&request.method==='POST'){
   const p=await request.json();if(!Array.isArray(p.keys)||p.keys.length>200||p.keys.some(k=>typeof k!=='string'||! /^(attachments|notes)\//.test(k)))return response({error:'Invalid file list'},400);
   const items=[];for(const key of [...new Set(p.keys)]){const o=await env.FILES.head(key);items.push({key,exists:!!o,size:o?.size??null,etag:o?.etag??null})}return response({items})
  }
  if(u.pathname==='/api/recovery/restore-file'&&request.method==='POST'){
   const p=await request.json();if(typeof p.key!=='string'||!/^(attachments|notes)\//.test(p.key)||typeof p.base64!=='string'||p.base64.length>36_000_000||typeof p.sha256!=='string'||!/^[a-f0-9]{64}$/.test(p.sha256))return response({error:'Invalid recovery attachment'},400);
   const data=Uint8Array.from(atob(p.base64),c=>c.charCodeAt(0));const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
   if(data.length>25*1024*1024||await hash(data)!==p.sha256)return response({error:'Attachment checksum mismatch'},400);
   const prior=await env.FILES.get(p.key);
   if(prior){if(await hash(await prior.arrayBuffer())!==p.sha256)return response({error:'Existing private file differs; it has not been overwritten'},409);return response({ok:true,alreadyExists:true})}
   await env.FILES.put(p.key,data,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:String(p.type||'application/octet-stream').slice(0,200)},customMetadata:{originalName:String(p.name||'Recovered attachment').slice(0,200)}});
   const verified=await env.FILES.get(p.key);if(!verified||await hash(await verified.arrayBuffer())!==p.sha256)throw Error('Recovered file could not be verified');return response({ok:true})
  }
  return response({error:'Not found'},404)
 }catch(e){return response({error:e.message||'Recovery request failed'},503)}
}
