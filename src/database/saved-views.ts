import {buildViewQuery,type ViewQuery} from './view-query';
import type {Profile} from './normalize-legacy';
interface Statement {bind(...params:unknown[]):Statement;run():Promise<{success:boolean;meta?:{changes?:number}}> }
interface DB {prepare(sql:string):Statement}
const types=['table','board','calendar','list','gallery'] as const;
type ViewType=typeof types[number];
function config(profile:Profile,databaseId:string,name:string,type:ViewType,query:ViewQuery & {groupBy?:string}){
 if(typeof name!=='string'||!name.trim()||name.length>100||!types.includes(type))throw new Error('Invalid view');
 buildViewQuery(profile,databaseId,query);
 if(query.groupBy!==undefined&&(typeof query.groupBy!=='string'||!query.groupBy||query.groupBy.length>4096))throw new Error('Invalid grouping');
 const clean={search:query.search,sort:query.sort,direction:query.direction,filter:query.filter,filters:query.filters,groupBy:query.groupBy};
 return JSON.stringify(clean);
}
async function write(db:DB,sql:string,...params:unknown[]){
 const result=await db.prepare(sql).bind(...params).run();
 if(!result.success)throw new Error('View write failed');
 return result.meta?.changes===1;
}
export async function createView(db:DB,profile:Profile,databaseId:string,name:string,type:ViewType,query:ViewQuery & {groupBy?:string}={}){
 const json=config(profile,databaseId,name,type,query),id=crypto.randomUUID();
 const ok=await write(db,'INSERT INTO lh_views(id,database_id,name,type,config_json,position) SELECT ?,id,?,?,?,coalesce((SELECT max(position)+1 FROM lh_views WHERE database_id=lh_databases.id),0) FROM lh_databases WHERE id=? AND profile_id=?',id,name.trim(),type,json,databaseId,profile);
 return ok?{id,name:name.trim(),type}:null;
}
export async function updateView(db:DB,profile:Profile,databaseId:string,id:string,name:string,type:ViewType,query:ViewQuery & {groupBy?:string}={}){
 const json=config(profile,databaseId,name,type,query);
 return write(db,'UPDATE lh_views SET name=?,type=?,config_json=? WHERE id=? AND database_id=? AND EXISTS(SELECT 1 FROM lh_databases WHERE id=? AND profile_id=?)',name.trim(),type,json,id,databaseId,databaseId,profile);
}

export async function deleteView(db:DB,profile:Profile,databaseId:string,id:string){
 if(!['fresh','populated'].includes(profile))throw new Error('Invalid profile');
 return write(db,'DELETE FROM lh_views WHERE id=? AND database_id=? AND EXISTS(SELECT 1 FROM lh_databases WHERE id=? AND profile_id=?)',id,databaseId,databaseId,profile);
}
