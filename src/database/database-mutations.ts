import type {Profile} from './normalize-legacy';
interface Statement {bind(...params:unknown[]):Statement;run():Promise<{success:boolean;meta?:{changes?:number}}> }
interface DB {prepare(sql:string):Statement}
function validate(profile:Profile,name:string){
 if(!['fresh','populated'].includes(profile)||typeof name!=='string'||!name.trim()||name.length>100)throw new Error('Invalid database');
}
export async function createDatabase(db:DB,profile:Profile,name:string){
 validate(profile,name);
 const id=crypto.randomUUID(),stamp=new Date().toISOString();
 const r=await db.prepare('INSERT INTO lh_databases(id,name,created_at,updated_at,profile_id) VALUES (?,?,?,?,?)').bind(id,name.trim(),stamp,stamp,profile).run();
 if(!r.success||r.meta?.changes!==1)throw new Error('Database creation failed');
 return {id,name:name.trim()};
}
export async function renameDatabase(db:DB,profile:Profile,id:string,name:string){
 validate(profile,name);
 const r=await db.prepare("UPDATE lh_databases SET name=?,updated_at=? WHERE id=? AND profile_id=? AND substr(id,1,1)!='[' AND NOT EXISTS(SELECT 1 FROM lh_records WHERE database_id=lh_databases.id AND legacy_source IS NOT NULL)").bind(name.trim(),new Date().toISOString(),id,profile).run();
 if(!r.success)throw new Error('Database rename failed');
 return r.meta?.changes===1;
}
