import type {DatabaseDefinition,DatabaseRecord,DatabaseView,DatabasePage} from './models';
import type {Profile} from './normalize-legacy';

/** Read-only D1 boundary. Profile isolation is enforced here as well as at the HTTP layer. */
export interface Statement {bind(...values:unknown[]):Statement;all<T>():Promise<{results:T[]}>;first<T>():Promise<T|null>}
export interface DatabaseConnection {prepare(query:string):Statement}
const LIMIT_MAX=100;
function requireProfile(profile:Profile):Profile {
  if(profile!=='fresh'&&profile!=='populated')throw new Error('Invalid profile');
  return profile;
}
export function safePageSize(requested:number):number {
  if (!Number.isFinite(requested)) return 25;
  return Math.min(LIMIT_MAX,Math.max(1,Math.trunc(requested)));
}
export async function listDatabases(db:DatabaseConnection,profile:Profile,spaceId:string|null):Promise<DatabaseDefinition[]> {
  requireProfile(profile);
  const query=spaceId===null
    ? 'SELECT id,space_id AS spaceId,name,description,created_at AS createdAt,updated_at AS updatedAt FROM lh_databases WHERE profile_id=? AND space_id IS NULL ORDER BY name,id'
    : 'SELECT id,space_id AS spaceId,name,description,created_at AS createdAt,updated_at AS updatedAt FROM lh_databases WHERE profile_id=? AND space_id=? ORDER BY name,id';
  const stmt=db.prepare(query);
  return (await (spaceId===null?stmt.bind(profile):stmt.bind(profile,spaceId)).all<DatabaseDefinition>()).results;
}
export async function listRecords(db:DatabaseConnection,profile:Profile,databaseId:string,limit=25,cursor?:string):Promise<DatabasePage<DatabaseRecord>> {
  requireProfile(profile);
  const size=safePageSize(limit);
  const stmt=db.prepare('SELECT r.id,r.database_id AS databaseId,r.title,r.created_at AS createdAt,r.updated_at AS updatedAt,r.archived_at AS archivedAt,r.legacy_source AS legacySource,r.legacy_id AS legacyId FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE d.profile_id=? AND d.id=? AND r.archived_at IS NULL AND r.id>? ORDER BY r.id LIMIT ?');
  const rows=(await stmt.bind(profile,databaseId,cursor||'',size+1).all<DatabaseRecord>()).results;
  return {items:rows.slice(0,size),nextCursor:rows.length>size?rows[size-1].id:null};
}
export async function listViews(db:DatabaseConnection,profile:Profile,databaseId:string):Promise<DatabaseView[]> {
  requireProfile(profile);
  const rows=(await db.prepare('SELECT v.id,v.database_id AS databaseId,v.name,v.type,v.config_json AS configJson,v.position FROM lh_views v JOIN lh_databases d ON d.id=v.database_id WHERE d.profile_id=? AND d.id=? ORDER BY v.position,v.id').bind(profile,databaseId).all<Omit<DatabaseView,'config'> & {configJson:string}>()).results;
  return rows.map(({configJson,...view})=>({...view,config:JSON.parse(configJson) as Record<string,unknown>}));
}
