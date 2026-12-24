import type {Profile} from './normalize-legacy';
export interface PropertyFilter {propertyId:string;value:string|number|boolean|null}
export interface ViewQuery {search?:string;sort?:'title'|'updatedAt'|'createdAt';direction?:'asc'|'desc';limit?:number;offset?:number;filter?:PropertyFilter;filters?:PropertyFilter[]}
export function buildViewQuery(profile:Profile,databaseId:string,options:ViewQuery={}){
 if(!['fresh','populated'].includes(profile))throw new Error('Invalid profile');
 const columns={title:'r.title COLLATE NOCASE',updatedAt:'r.updated_at',createdAt:'r.created_at'};
 const sort=options.sort??'title',direction=options.direction??'asc';
 if(!Object.prototype.hasOwnProperty.call(columns,sort)||!['asc','desc'].includes(direction))throw new Error('Invalid sort');
 const limit=options.limit??25,offset=options.offset??0;
 if(!Number.isSafeInteger(limit)||limit<1||limit>100||!Number.isSafeInteger(offset)||offset<0||offset>100000)throw new Error('Invalid page');
 const params:unknown[]=[databaseId,profile];
 let sql='SELECT r.id,r.title,r.created_at AS createdAt,r.updated_at AS updatedAt FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE d.id=? AND d.profile_id=? AND r.archived_at IS NULL';
 if(options.search!==undefined){
  if(typeof options.search!=='string'||options.search.length>500)throw new Error('Invalid search');
  sql+=' AND instr(lower(r.title),lower(?))>0';params.push(options.search);
 }
 if(options.filters!==undefined&&(!Array.isArray(options.filters)||options.filters.length>10))throw new Error('Invalid filters');
 for(const filter of [...(options.filter?[options.filter]:[]),...(options.filters??[])]){
  const {propertyId,value}=filter;
  if(typeof propertyId!=='string'||!propertyId||propertyId.length>4096||!(value===null||typeof value==='string'||typeof value==='boolean'||(typeof value==='number'&&Number.isFinite(value))))throw new Error('Invalid filter');
  sql+=' AND EXISTS(SELECT 1 FROM lh_property_values v JOIN lh_properties p ON p.id=v.property_id WHERE v.record_id=r.id AND p.database_id=d.id AND p.id=? AND json(v.value_json)=json(?))';
  params.push(propertyId,JSON.stringify(value));
 }
 sql+=' ORDER BY '+columns[sort]+' '+direction.toUpperCase()+',r.id ASC LIMIT ? OFFSET ?';
 params.push(limit,offset);
 return {sql,params};
}
