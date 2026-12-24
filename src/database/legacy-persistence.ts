import {normalizeLegacy,type Profile,type Collection} from './normalize-legacy';
import {historicalRecordId,historicalLegacySource,historicalRawPropertyId} from './historical-import-ids';
export interface ImportStatement {sql:string;params:unknown[]}
/** Initial import only. Execute atomically after verifying empty target and source revision.
 * Never execute against production or automatically at Worker startup.
 */
export function buildImportPlan(profile:Profile,state:unknown,stamp:string,onlyRecordIds?:ReadonlySet<string>){
 if(!stamp || !Number.isFinite(Date.parse(stamp)))throw new Error('Invalid timestamp');
 const normalized=normalizeLegacy(profile,state);
 if(!normalized.canImport)throw new Error('Invalid legacy input');
 const statements:ImportStatement[]=[];
 const add=(sql:string,...params:unknown[])=>statements.push({sql,params});
 const databases=new Set<string>();
 const properties=new Set<string>();
 for(const r of normalized.records){
  if(onlyRecordIds&&!onlyRecordIds.has(r.id))continue;
  if(!databases.has(r.databaseId)){
   databases.add(r.databaseId);
   add('INSERT INTO lh_databases(id,profile_id,space_id,name,created_at,updated_at) VALUES (?,?,?,?,?,?)',r.databaseId,profile,r.spaceId,r.collection,stamp,stamp);
   add('INSERT INTO lh_properties(id,database_id,name,type) VALUES (?,?,?,?)',historicalRawPropertyId(r.databaseId),r.databaseId,'Original record','text');
  }
  const source=historicalLegacySource(profile,r.collection);
  add('INSERT INTO lh_records(id,database_id,title,created_at,updated_at,legacy_source,legacy_id) VALUES (?,?,?,?,?,?,?)',r.id,r.databaseId,r.title,stamp,stamp,source,r.legacyId);
  add('INSERT INTO lh_property_values(record_id,property_id,value_json) VALUES (?,?,?)',r.id,historicalRawPropertyId(r.databaseId),JSON.stringify(r.raw));
  for(const [field,value] of Object.entries(r.properties)){
   const propertyId=r.databaseId+':field:'+field;
   if(!properties.has(propertyId)){
    properties.add(propertyId);
    add('INSERT INTO lh_properties(id,database_id,name,type) VALUES (?,?,?,?)',propertyId,r.databaseId,field,field==='progress'?'number':'text');
   }
   add('INSERT INTO lh_property_values(record_id,property_id,value_json) VALUES (?,?,?)',r.id,propertyId,JSON.stringify(value));
  }
  add('INSERT INTO lh_legacy_links(source_kind,source_id,record_id,created_at) VALUES (?,?,?,?)',source,r.legacyId,r.id,stamp);
 }
 const byId=new Map(normalized.records.map(r=>[r.id,r]));
 const unresolved:{recordId:string;field:string}[]=[];
 for(const r of normalized.records){
  if(onlyRecordIds&&!onlyRecordIds.has(r.id))continue;
  const references = r.collection==='tasks' ? [['projectId','workProjects']] : r.collection==='orgTasks' ? [['initiativeId','orgInitiatives']] : [];
  for(const [field,targetCollection] of references){
   const value=r.raw[field];
   if(typeof value!=='string'||!value.trim())continue;
   const target=byId.get(historicalRecordId(profile,targetCollection as Collection,value));
   if(!target){unresolved.push({recordId:r.id,field});continue;}
   const propertyId=r.databaseId+':relation:'+field;
   if(!properties.has(propertyId)){
    properties.add(propertyId);
    add('INSERT INTO lh_properties(id,database_id,name,type) VALUES (?,?,?,?)',propertyId,r.databaseId,field+' relation','relation');
   }
   add('INSERT INTO lh_relations(id,source_record_id,target_record_id,property_id,created_at) VALUES (?,?,?,?,?)',JSON.stringify([r.id,field,target.id]),r.id,target.id,propertyId,stamp);
  }
 }
 if(unresolved.length)throw new Error('Unresolved migrated record relationships');
 return {statements,recordCount:normalized.records.length,databaseCount:databases.size,issues:normalized.issues};
}
