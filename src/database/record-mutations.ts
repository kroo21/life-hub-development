import type {Profile} from './normalize-legacy';
interface Statement {bind(...params:unknown[]):Statement;run():Promise<{success:boolean;meta?:{changes?:number}}> }
interface DB {prepare(sql:string):Statement}
const validate=(profile:Profile,title:string)=>{if(!['fresh','populated'].includes(profile)||typeof title!=='string'||!title.trim()||title.length>500)throw new Error('Invalid record');};
async function change(db:DB,sql:string,...params:unknown[]){
 const result=await db.prepare(sql).bind(...params).run();
 if(!result.success)throw new Error('Write failed');
 return result.meta?.changes===1;
}
/** Standalone records only; legacy-linked records remain read-only until synchronization exists. */
export async function createRecord(db:DB,profile:Profile,databaseId:string,title:string){
 validate(profile,title);
 const id=crypto.randomUUID(),stamp=new Date().toISOString();
 const ok=await change(db,'INSERT INTO lh_records(id,database_id,title,created_at,updated_at) SELECT ?,id,?,?,? FROM lh_databases WHERE id=? AND profile_id=?',id,title.trim(),stamp,stamp,databaseId,profile);
 return ok?{id,title:title.trim()}:null;
}
export async function renameRecord(db:DB,profile:Profile,databaseId:string,id:string,title:string){
 validate(profile,title);
 return change(db,'UPDATE lh_records SET title=?,updated_at=? WHERE id=? AND database_id=? AND archived_at IS NULL AND legacy_source IS NULL AND EXISTS(SELECT 1 FROM lh_databases WHERE id=? AND profile_id=?)',title.trim(),new Date().toISOString(),id,databaseId,databaseId,profile);
}
export async function archiveRecord(db:DB,profile:Profile,databaseId:string,id:string){
 validate(profile,'archive');
 const stamp=new Date().toISOString();
 return change(db,'UPDATE lh_records SET archived_at=?,updated_at=? WHERE id=? AND database_id=? AND archived_at IS NULL AND legacy_source IS NULL AND EXISTS(SELECT 1 FROM lh_databases WHERE id=? AND profile_id=?)',stamp,stamp,id,databaseId,databaseId,profile);
}
