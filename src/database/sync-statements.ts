import {buildLegacySyncPlan} from './legacy-sync-plan';
import {buildImportPlan,type ImportStatement} from './legacy-persistence';
import {historicalLegacySource} from './historical-import-ids';
import {normalizeLegacy,type Profile} from './normalize-legacy';

/** Reconcile only changed legacy-owned records. Custom records, fields and views survive.
 * This plan MUST execute inside wrapSyncTransaction's source/revision-checked atomic batch.
 */
export function buildSyncStatements(profile:Profile,previous:unknown,next:unknown,stamp:string){
 const delta=buildLegacySyncPlan(profile,previous,next);
 const touched=[...delta.added,...delta.changed];
 const priorById=new Map(normalizeLegacy(profile,previous).records.map(r=>[r.id,r]));
 const plan=buildImportPlan(profile,next,stamp,new Set(touched.map(r=>r.id)));
 const statements:ImportStatement[]=[];
 const add=(sql:string,...params:unknown[])=>statements.push({sql,params});
 for(const record of touched){
  const prior=priorById.get(record.id);
  if(prior && prior.databaseId!==record.databaseId){
   // Moving a record must not strand user-defined properties or relations in the old database.
   // A CHECK failure aborts the whole atomic batch, including the legacy JSON write.
   add("INSERT INTO lh_sync_guard(ok) SELECT CASE WHEN EXISTS(SELECT 1 FROM lh_property_values v JOIN lh_properties p ON p.id=v.property_id WHERE v.record_id=? AND p.database_id=? AND p.id<>? AND substr(p.id,1,length(?)+7)<>?||':field:') OR EXISTS(SELECT 1 FROM lh_relations rel LEFT JOIN lh_properties p ON p.id=rel.property_id WHERE rel.source_record_id=? AND (p.id IS NULL OR substr(p.id,1,length(?)+10)<>?||':relation:')) THEN 0 ELSE 1 END",
     record.id,prior.databaseId,prior.databaseId+':raw',prior.databaseId,prior.databaseId,record.id,prior.databaseId,prior.databaseId);
  }
  const source=historicalLegacySource(profile,record.collection);
  // Generated relation fields belong to the old database for a moved record.
  add("DELETE FROM lh_relations WHERE source_record_id=? AND property_id IN (SELECT p.id FROM lh_properties p JOIN lh_records r ON r.id=? WHERE p.database_id=r.database_id AND substr(p.id,1,length(r.database_id)+10)=r.database_id||':relation:') AND EXISTS(SELECT 1 FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE r.id=? AND d.profile_id=? AND r.legacy_source=?)",record.id,record.id,record.id,profile,source);
  // Only legacy-generated values are refreshed; user-created properties are untouched.
  add("DELETE FROM lh_property_values WHERE record_id=? AND property_id IN (SELECT p.id FROM lh_properties p JOIN lh_records r ON r.id=? WHERE p.database_id=r.database_id AND (p.id=r.database_id||':raw' OR substr(p.id,1,length(r.database_id)+7)=r.database_id||':field:')) AND EXISTS(SELECT 1 FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE r.id=? AND d.profile_id=? AND r.legacy_source=?)",record.id,record.id,record.id,profile,source);
 }
 for(const record of delta.removed)
  add('UPDATE lh_records SET archived_at=?,updated_at=? WHERE id=? AND legacy_source=? AND database_id IN (SELECT id FROM lh_databases WHERE profile_id=?)',stamp,stamp,record.id,historicalLegacySource(profile,record.collection),profile);
 for(const s of plan.statements){
  let sql=s.sql;
  if(sql.startsWith('INSERT INTO lh_databases'))sql+=' ON CONFLICT(id) DO NOTHING';
  else if(sql.startsWith('INSERT INTO lh_properties'))sql+=' ON CONFLICT(id) DO NOTHING';
  else if(sql.startsWith('INSERT INTO lh_records'))sql+=' ON CONFLICT(id) DO UPDATE SET database_id=excluded.database_id,title=excluded.title,updated_at=excluded.updated_at,archived_at=NULL WHERE lh_records.legacy_source=excluded.legacy_source AND lh_records.legacy_id=excluded.legacy_id';
  else if(sql.startsWith('INSERT INTO lh_legacy_links'))sql+=' ON CONFLICT(source_kind,source_id) DO NOTHING';
  statements.push({sql,params:s.params});
 }
 return {statements,added:delta.added.length,changed:delta.changed.length,removed:delta.removed.length};
}
