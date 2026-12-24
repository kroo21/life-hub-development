import {buildImportPlan} from './legacy-persistence';
import type {Profile} from './normalize-legacy';
interface Statement {bind(...params:unknown[]):Statement;first<T>():Promise<T|null>}
interface AtomicDatabase {prepare(sql:string):Statement;batch(statements:Statement[]):Promise<{success:boolean}[]>}
/** Offline sandbox maintenance only: caller must quiesce legacy writers.
 * D1 batch is atomic; the guard uses a CHECK constraint to abort stale imports.
 */
export async function executeInitialImport(db:AtomicDatabase,profile:Profile,expectedRevision:number){
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<1)throw new Error('Invalid revision');
 const source=await db.prepare('SELECT state_json,updated_at,revision FROM lifehub_state WHERE id=?').bind(profile).first<{state_json:string;updated_at:string;revision:number}>();
 if(!source||source.revision!==expectedRevision)throw new Error('Source revision mismatch');
 const plan=buildImportPlan(profile,JSON.parse(source.state_json),source.updated_at);
 const statements=[
 db.prepare('CREATE TABLE lh_import_guard (ok INTEGER NOT NULL CHECK(ok=1))'),
 db.prepare('INSERT INTO lh_import_guard(ok) SELECT CASE WHEN EXISTS(SELECT 1 FROM lifehub_state WHERE id=? AND revision=? AND state_json=?) AND NOT EXISTS(SELECT 1 FROM lh_databases WHERE profile_id=?) AND NOT EXISTS(SELECT 1 FROM lh_sync_revisions WHERE profile_id=?) THEN 1 ELSE 0 END').bind(profile,expectedRevision,source.state_json,profile,profile),
 ...plan.statements.map(s=>db.prepare(s.sql).bind(...s.params)),
 db.prepare('INSERT INTO lh_sync_revisions(profile_id,source_revision) VALUES (?,?)').bind(profile,expectedRevision),
 db.prepare('DROP TABLE lh_import_guard')
 ];
 const results=await db.batch(statements);
 if(results.length!==statements.length||results.some(r=>!r.success))throw new Error('Import batch failed');
 return {recordCount:plan.recordCount,databaseCount:plan.databaseCount,issues:plan.issues};
}
