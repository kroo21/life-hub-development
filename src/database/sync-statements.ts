import {buildLegacySyncPlan} from './legacy-sync-plan';
import {buildImportPlan,type ImportStatement} from './legacy-persistence';
import type {Profile} from './normalize-legacy';
/** Reconcile legacy-owned records only. Custom records and views are preserved.
 * Must run inside a revision-checked atomic transaction.
 */
export function buildSyncStatements(profile:Profile,previous:unknown,next:unknown,stamp:string){
 const delta=buildLegacySyncPlan(profile,previous,next);
 const plan=buildImportPlan(profile,next,stamp);
 const statements:ImportStatement[]=[];
 const add=(sql:string,...params:unknown[])=>statements.push({sql,params});
 // Refresh generated values only for records present in the next snapshot.
 for(const s of plan.statements){
  if(!s.sql.startsWith('INSERT INTO lh_records'))continue;
  const id=s.params[0];
  add("DELETE FROM lh_relations WHERE source_record_id=? AND property_id IN (SELECT p.id FROM lh_properties p JOIN lh_databases d ON d.id=p.database_id WHERE d.profile_id=? AND substr(p.id,1,1)='[') AND EXISTS(SELECT 1 FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE r.id=? AND d.profile_id=? AND r.legacy_source IS NOT NULL)",id,profile,id,profile);
  add("DELETE FROM lh_property_values WHERE record_id=? AND property_id IN (SELECT p.id FROM lh_properties p JOIN lh_databases d ON d.id=p.database_id WHERE d.profile_id=? AND substr(p.id,1,1)='[') AND EXISTS(SELECT 1 FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE r.id=? AND d.profile_id=? AND r.legacy_source IS NOT NULL)",id,profile,id,profile);
 }
 for(const r of delta.removed)add('UPDATE lh_records SET archived_at=?,updated_at=? WHERE id=? AND legacy_source=? AND database_id IN (SELECT id FROM lh_databases WHERE profile_id=?)',stamp,stamp,r.id,JSON.stringify([profile,r.collection]),profile);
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
