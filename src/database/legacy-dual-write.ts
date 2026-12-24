import {buildSyncStatements} from './sync-statements';
import {wrapSyncTransaction} from './sync-transaction';
import {auditHistoricalImport} from './historical-import-audit';
import type {Profile} from './normalize-legacy';

interface Statement {
 bind(...params:unknown[]):Statement;
 first<T>():Promise<T|null>;
 all<T>():Promise<{results:T[]}>;
}
interface Result {success:boolean;meta?:{changes?:number}}
interface Database {prepare(sql:string):Statement;batch(statements:Statement[]):Promise<Result[]>}

/** Sandbox-only feature-gated transactional bridge.
 * Caller has already authenticated, validated, and protected the legacy state.
 * Source state and relational rows commit atomically; no failed write may advance either.
 * Do not enable until isolated sandbox live tests pass. Never target production.
 */
export async function commitLegacyAndRelational(
 db:Database,profile:Profile,previousRevision:number,previous:unknown,
 next:unknown,updatedAt:string,
):Promise<{revision:number;added:number;changed:number;removed:number}> {
 if(!['fresh','populated'].includes(profile)||!Number.isSafeInteger(previousRevision)||previousRevision<1)
  throw new Error('Invalid profile or revision');
 if(!updatedAt||!Number.isFinite(Date.parse(updatedAt)))throw new Error('Invalid timestamp');
 const stored=await db.prepare('SELECT state_json,revision FROM lifehub_state WHERE id=?')
  .bind(profile).first<{state_json:string;revision:number}>();
 if(!stored||stored.revision!==previousRevision)throw new Error('Source revision mismatch');
 if(JSON.stringify(JSON.parse(stored.state_json))!==JSON.stringify(previous))
  throw new Error('Source snapshot mismatch');
 const checkpoint=await db.prepare('SELECT source_revision FROM lh_sync_revisions WHERE profile_id=?')
  .bind(profile).first<{source_revision:number}>();
 if(checkpoint?.source_revision!==previousRevision)throw new Error('Synchronization checkpoint mismatch');
 const parity=await auditHistoricalImport(db,profile,previous);
 if(!parity.compatible)throw new Error('Relational parity mismatch: '+parity.issues.join(','));
 const raw=JSON.stringify(next);
 if(raw===undefined)throw new Error('Invalid next snapshot');
 const revision=previousRevision+1;
 const plan=buildSyncStatements(profile,previous,next,updatedAt);
 const guard=wrapSyncTransaction(profile,previousRevision,revision,raw,plan.statements);
 // The CAS row-count guard must execute immediately after UPDATE; changes() is
 // connection-local and would be reset by another statement. Both checks are in D1.batch.
 const statements=[
  guard[0],
  {sql:'UPDATE lifehub_state SET state_json=?,revision=?,updated_at=? WHERE id=? AND revision=? AND state_json=?',params:[raw,revision,updatedAt,profile,previousRevision,stored.state_json]},
  {sql:'INSERT INTO lh_sync_guard(ok) VALUES (CASE WHEN changes()=1 THEN 1 ELSE 0 END)',params:[]},
  ...guard.slice(1)
 ];
 const batch=statements.map(s=>db.prepare(s.sql).bind(...s.params));
 const result=await db.batch(batch);
 if(result.length!==batch.length||result.some(r=>!r.success))throw new Error('Atomic synchronization failed');
 if(result[1]?.meta?.changes!==1)throw new Error('Source update was not applied exactly once');
 return {revision,added:plan.added,changed:plan.changed,removed:plan.removed};
}
