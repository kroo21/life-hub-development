import {normalizeLegacy,type Profile} from './normalize-legacy';
import {historicalDatabaseId,historicalLegacySource,historicalRawPropertyId,historicalRecordId} from './historical-import-ids';

interface StoredRow {id:string;database_id:string;legacy_source:string|null;legacy_id:string|null;title:string;archived_at:string|null;property_id:string|null;value_json:string|null}
interface Statement {bind(...args:unknown[]):Statement;all<T>():Promise<{results:T[]}>}
interface ReadOnlyDB {prepare(sql:string):Statement}

/** Non-mutating, fail-closed preflight for restore-test's historical import layout.
 * A passed audit is a prerequisite, NOT authorization to initialize a checkpoint or dual-write.
 */
export async function auditHistoricalImport(db:ReadOnlyDB,profile:Profile,state:unknown){
 const normalized=normalizeLegacy(profile,state);
 if(!normalized.canImport)throw new Error('Legacy snapshot invalid');
 const rows=(await db.prepare(
  "SELECT r.id,r.database_id,r.legacy_source,r.legacy_id,r.title,r.archived_at,v.property_id,v.value_json FROM lh_records r JOIN lh_databases d ON d.id=r.database_id LEFT JOIN lh_property_values v ON v.record_id=r.id AND v.property_id=r.database_id||':raw' WHERE d.profile_id=? AND r.legacy_source IS NOT NULL AND r.archived_at IS NULL ORDER BY r.id"
 ).bind(profile).all<StoredRow>()).results;
 const expected=new Map(normalized.records.map(r=>[historicalRecordId(profile,r.collection,r.legacyId),r]));
 const issues:string[]=[];
 if(rows.length!==expected.size)issues.push('record_count_mismatch');
 const seen=new Set<string>();
 for(const row of rows){
  if(seen.has(row.id)){issues.push('duplicate_row');continue;}
  seen.add(row.id);
  const item=expected.get(row.id);
  if(!item){issues.push('unmapped_imported_record');continue;}
  if(row.database_id!==historicalDatabaseId(profile,item.collection,item.spaceId))issues.push('database_id_mismatch');
  if(row.legacy_source!==historicalLegacySource(profile,item.collection)||row.legacy_id!==item.legacyId)issues.push('legacy_link_mismatch');
  if(row.property_id!==historicalRawPropertyId(row.database_id))issues.push('raw_property_missing');
  if(row.archived_at!==null)issues.push('unexpected_archive');
  if(row.title!==item.title)issues.push('title_mismatch');
  try{if(JSON.stringify(JSON.parse(row.value_json??'null'))!==JSON.stringify(item.raw))issues.push('raw_json_mismatch');}
  catch{issues.push('invalid_stored_json');}
 }
 for(const key of expected.keys())if(!seen.has(key))issues.push('missing_imported_record');
 return {expected:expected.size,actual:rows.length,compatible:issues.length===0,issues};
}
