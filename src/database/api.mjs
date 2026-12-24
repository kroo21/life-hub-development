/** Read-only, owner-authenticated database API. Called only after Worker session validation.
 * No remote migration or legacy writes are performed by these routes.
 */
const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const safeId=v=>typeof v==='string'&&v.length>0&&v.length<=128&&/^[A-Za-z0-9:_-]+$/.test(v);
// Composite IDs emitted by the migration are JSON tuples, URL-encoded in paths.
const safeRelationalId=v=>{
 if(safeId(v))return true;
 if(typeof v!=='string'||v.length>2048)return false;
 try{const a=JSON.parse(v);return Array.isArray(a)&&a.length===3&&['fresh','populated'].includes(a[0])&&a.every(x=>typeof x==='string'&&x.length>0)&&JSON.stringify(a)===v;}catch{return false;}
};
const decodeId=v=>{try{return decodeURIComponent(v);}catch{return '';}};
const safeLimit=v=>{const n=Number(v);return Number.isInteger(n)?Math.min(100,Math.max(1,n)):25};
const LEGACY_COLLECTIONS=['tasks','events','personalProjects','orgTasks','courses','opportunities','books','readingEntries','content','goals','routines','orgs'];
export function inspectLegacyState(state){
 const collections={};const issues=[];
 for(const key of LEGACY_COLLECTIONS){
  const items=state?.[key];
  if(!Array.isArray(items)){collections[key]={count:0,missing:true};issues.push(key+':not_array');continue;}
  const ids=new Set();let missingId=0,duplicates=0,missingTitle=0;
  for(const item of items){
   if(!item||typeof item!=='object'){missingId++;missingTitle++;continue;}
   const id=String(item.id??'').trim();
   if(!id)missingId++;else if(ids.has(id))duplicates++;else ids.add(id);
   if(!String(item.title??item.name??item.label??item.code??'').trim())missingTitle++;
  }
  collections[key]={count:items.length,missingId,duplicates,missingTitle};
  if(missingId||duplicates)issues.push(key+':id_integrity');
 }
 return {collections,issues,readyForAutomaticMigration:issues.length===0};
}
async function schemaStatus(db){
 try{
  const tables=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('lh_databases','lh_records','lh_views')").all();
  if(tables.results?.length!==3)return {installed:false,profileIsolated:false};
  const cols=await db.prepare('PRAGMA table_info(lh_databases)').all();
  return {installed:true,profileIsolated:cols.results?.some(row=>row.name==='profile_id')===true};
 }catch{return {installed:false,profileIsolated:false};}
}
const selectRows=async(stmt)=>{const result=await stmt.all();return result.results||[]};
export async function databaseApi(request,env,url){
 if(!['GET','HEAD'].includes(request.method))return respond({error:'Database API is read-only'},405);
 if(!env.DB)return respond({error:'Database unavailable'},503);
 const path=url.pathname;
 if(path==='/api/databases/sync-status'){
  if(!['fresh','populated'].includes(env.PROFILE))return respond({error:'Invalid profile'},403);
  try{
   const legacy=await env.DB.prepare('SELECT revision FROM lifehub_state WHERE id=?').bind(env.PROFILE).first();
   const table=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='lh_sync_revisions'").first();
   if(!table)return respond({profile:env.PROFILE,enabled:false,checkpoint:null,sourceRevision:legacy?.revision??null,revisionAligned:false});
   const checkpoint=await env.DB.prepare('SELECT source_revision FROM lh_sync_revisions WHERE profile_id=?').bind(env.PROFILE).first();
   return respond({profile:env.PROFILE,enabled:env.DATABASE_SYNC_WRITES==='enabled',checkpoint:checkpoint?.source_revision??null,sourceRevision:legacy?.revision??null,revisionAligned:legacy?.revision!==undefined&&checkpoint?.source_revision===legacy.revision});
  }catch{return respond({error:'Synchronization status unavailable'},503);}
 }
 if(path==='/api/databases/status'){
  const schema=await schemaStatus(env.DB);
  return respond({ok:true,profile:env.PROFILE,schemaInstalled:schema.installed,profileIsolated:schema.profileIsolated,legacySource:'lifehub_state',migrationApplied:schema.profileIsolated,readOnly:true});
 }
 if(path==='/api/databases/legacy-audit'){
  try{
   const row=await env.DB.prepare('SELECT revision,state_json FROM lifehub_state WHERE id=?').bind(env.PROFILE).first();
   if(!row)return respond({profile:env.PROFILE,revision:0,empty:true,audit:inspectLegacyState({})});
   const state=JSON.parse(row.state_json);
   return respond({profile:env.PROFILE,revision:Number(row.revision),audit:inspectLegacyState(state)});
  }catch{return respond({error:'Legacy audit unavailable'},503);}
 }
 const schema=await schemaStatus(env.DB);
 if(!schema.profileIsolated)return respond({error:'Relational reads disabled pending profile-scoped migration'},503);
 try{
  if(path==='/api/databases/global-records'){
   const groups={tasks:['tasks','orgTasks'],projects:['workProjects','personalProjects','orgInitiatives'],events:['events']};
   const kind=url.searchParams.get('type');
   if(!Object.prototype.hasOwnProperty.call(groups,kind||''))return respond({error:'Invalid global record type'},400);
   const collections=groups[kind];
   const limit=safeLimit(url.searchParams.get('limit')||'25'),cursor=url.searchParams.get('cursor')||'';
   if(cursor&&!safeRelationalId(cursor))return respond({error:'Invalid cursor'},400);
   const revisions=await env.DB.prepare('SELECT s.revision AS sourceRevision,sr.source_revision AS checkpointRevision FROM lifehub_state s LEFT JOIN lh_sync_revisions sr ON sr.profile_id=s.id WHERE s.id=?').bind(env.PROFILE).first();
   if(!revisions||revisions.sourceRevision!==revisions.checkpointRevision)return respond({error:'Relational snapshot needs synchronization',code:'RELATIONAL_SNAPSHOT_STALE'},503);
   const placeholders=collections.map(()=>'?').join(',');
   const rows=await selectRows(env.DB.prepare(
    `SELECT r.id,r.database_id AS databaseId,r.title,r.created_at AS createdAt,r.updated_at AS updatedAt,d.space_id AS spaceId,d.name AS sourceCollection
     FROM lh_records r JOIN lh_databases d ON d.id=r.database_id
     WHERE d.profile_id=? AND d.name IN (${placeholders}) AND r.archived_at IS NULL AND r.id>?
     ORDER BY r.id LIMIT ?`).bind(env.PROFILE,...collections,cursor,limit+1));
   return respond({type:kind,items:rows.slice(0,limit),nextCursor:rows.length>limit?rows[limit-1].id:null});
  }
  if(path==='/api/databases'){
   const space=url.searchParams.get('spaceId');
   if(space!==null&&!safeId(space))return respond({error:'Invalid spaceId'},400);
   const rows=space===null
    ?await selectRows(env.DB.prepare('SELECT id,space_id AS spaceId,name,description,created_at AS createdAt,updated_at AS updatedAt FROM lh_databases WHERE profile_id=? ORDER BY name,id LIMIT 100').bind(env.PROFILE))
    :await selectRows(env.DB.prepare('SELECT id,space_id AS spaceId,name,description,created_at AS createdAt,updated_at AS updatedAt FROM lh_databases WHERE profile_id=? AND space_id=? ORDER BY name,id LIMIT 100').bind(env.PROFILE,space));
   return respond({items:rows});
  }
  const parts=path.split('/');
  if(parts.length===7&&parts[1]==='api'&&parts[2]==='databases'&&parts[4]==='records'&&parts[6]==='values'){
   const databaseId=decodeId(parts[3]),recordId=decodeId(parts[5]);
   if(!safeRelationalId(databaseId)||!safeRelationalId(recordId))return respond({error:'Invalid identifier'},400);
   const owner=await env.DB.prepare('SELECT r.id FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE d.id=? AND d.profile_id=? AND r.id=? AND r.archived_at IS NULL').bind(databaseId,env.PROFILE,recordId).first();
   if(!owner)return respond({error:'Record not found'},404);
   const rows=await selectRows(env.DB.prepare('SELECT p.id AS propertyId,v.value_json AS valueJson FROM lh_property_values v JOIN lh_properties p ON p.id=v.property_id JOIN lh_records r ON r.id=v.record_id JOIN lh_databases d ON d.id=r.database_id WHERE d.id=? AND d.profile_id=? AND r.id=? AND r.archived_at IS NULL AND p.database_id=d.id ORDER BY p.position,p.id LIMIT 101').bind(databaseId,env.PROFILE,recordId));
   return respond({items:rows.slice(0,100).map(({propertyId,valueJson})=>({propertyId,value:JSON.parse(valueJson)})),truncated:rows.length>100});
  }
  const match=parts.length===5&&parts[1]==='api'&&parts[2]==='databases'&&['records','views','properties'].includes(parts[4])&&safeRelationalId(decodeId(parts[3]))?[null,decodeId(parts[3]),parts[4]]:null;
  if(match){
   const [,databaseId,kind]=match;
   if(!safeRelationalId(databaseId))return respond({error:'Invalid databaseId'},400);
   const owner=await env.DB.prepare('SELECT id FROM lh_databases WHERE id=? AND profile_id=?').bind(databaseId,env.PROFILE).first();
   if(!owner)return respond({error:'Database not found'},404);
   if(kind==='properties'){
    const rows=await selectRows(env.DB.prepare('SELECT id,name,type,required,config_json AS configJson,position FROM lh_properties WHERE database_id=? ORDER BY position,id LIMIT 100').bind(databaseId));
    return respond({items:rows.map(({configJson,...property})=>({...property,required:Boolean(property.required),config:JSON.parse(configJson)}))});
   }
   if(kind==='views'){
    const rows=await selectRows(env.DB.prepare('SELECT id,database_id AS databaseId,name,type,config_json AS configJson,position FROM lh_views WHERE database_id=? ORDER BY position,id LIMIT 100').bind(databaseId));
    return respond({items:rows.map(({configJson,...view})=>({...view,config:JSON.parse(configJson)}))});
   }
   const limit=safeLimit(url.searchParams.get('limit')||'25'),cursor=url.searchParams.get('cursor')||'';
   if(cursor&&!safeRelationalId(cursor))return respond({error:'Invalid cursor'},400);
   const rows=await selectRows(env.DB.prepare('SELECT id,database_id AS databaseId,title,created_at AS createdAt,updated_at AS updatedAt,archived_at AS archivedAt,legacy_source AS legacySource,legacy_id AS legacyId FROM lh_records WHERE database_id=? AND archived_at IS NULL AND id>? ORDER BY id LIMIT ?').bind(databaseId,cursor,limit+1));
   return respond({items:rows.slice(0,limit),nextCursor:rows.length>limit?rows[limit-1].id:null});
  }
  return respond({error:'Not found'},404);
 }catch{return respond({error:'Relational database read unavailable'},503);}

}
