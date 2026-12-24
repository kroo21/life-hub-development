import {buildSyncStatements} from './sync-statements';
import {wrapSyncTransaction} from './sync-transaction';
import {normalizeLegacy,type Profile} from './normalize-legacy';
import {historicalLegacySource,historicalRawPropertyId} from './historical-import-ids';
interface Statement {bind(...params:unknown[]):Statement;first<T>():Promise<T|null>}
interface DB {prepare(sql:string):Statement;batch(statements:Statement[]):Promise<{success:boolean}[]>}
/** Offline sandbox maintenance only. Previous snapshot must be the verified imported revision.
 * Never invoke automatically from a public request.
 */
export async function executeLegacySync(db:DB,profile:Profile,previousRevision:number,previous:unknown){
 const source=await db.prepare('SELECT state_json,revision,updated_at FROM lifehub_state WHERE id=?').bind(profile).first<{state_json:string;revision:number;updated_at:string}>();
 if(!source||source.revision!==previousRevision+1)throw new Error('Source revision mismatch');
 // Fail closed when the caller's previous snapshot disagrees with active imported rows.
 // Offline maintenance must quiesce all legacy and relational writers while this runs.
 const prior=normalizeLegacy(profile,previous);
 if(!prior.canImport)throw new Error('Invalid previous snapshot');
 const active=await db.prepare('SELECT COUNT(*) AS count FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE d.profile_id=? AND r.legacy_source IS NOT NULL AND r.archived_at IS NULL').bind(profile).first<{count:number}>();
 if(!active||active.count!==prior.records.length)throw new Error('Imported snapshot mismatch');
 for(const record of prior.records){
  const stored=await db.prepare("SELECT v.value_json AS raw_json FROM lh_records r JOIN lh_databases d ON d.id=r.database_id JOIN lh_property_values v ON v.record_id=r.id JOIN lh_properties p ON p.id=v.property_id WHERE r.id=? AND d.profile_id=? AND r.database_id=? AND r.archived_at IS NULL AND r.legacy_source=? AND r.legacy_id=? AND p.id=?").bind(record.id,profile,record.databaseId,historicalLegacySource(profile,record.collection),record.legacyId,historicalRawPropertyId(record.databaseId)).first<{raw_json:string}>();
  if(!stored||JSON.stringify(JSON.parse(stored.raw_json))!==JSON.stringify(record.raw))throw new Error('Imported snapshot mismatch');
 }
 const plan=buildSyncStatements(profile,previous,JSON.parse(source.state_json),source.updated_at);
 const batch=wrapSyncTransaction(profile,previousRevision,source.revision,source.state_json,plan.statements);
 // Verify exact source contents inside the same transaction without binding a large JSON blob.
 // Revision is authoritative; legacy writers must increment it on every change.
 const results=await db.batch(batch.map(s=>{const stmt=db.prepare(s.sql);return s.params.length?stmt.bind(...s.params):stmt;}));
 if(results.length!==batch.length||results.some(r=>!r.success))throw new Error('Synchronization batch failed');
 return {revision:source.revision,added:plan.added,changed:plan.changed,removed:plan.removed};
}
