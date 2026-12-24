import type {Profile} from './normalize-legacy';
interface Statement {bind(...params:unknown[]):Statement;run():Promise<{success:boolean;meta?:{changes?:number}}> }
interface DB {prepare(sql:string):Statement}
const types=['text','number','checkbox','date','url','email','select','multi_select'] as const;
type Kind=typeof types[number];
function valid(type:Kind,value:unknown):boolean {
 if(value===null)return true;
 switch(type){
 case 'select':return typeof value==='string'&&value.length>0&&value.length<=100;
 case 'multi_select':return Array.isArray(value)&&value.length<=100&&value.every(v=>typeof v==='string'&&v.length>0&&v.length<=100)&&new Set(value).size===value.length;
 case 'number':return typeof value==='number'&&Number.isFinite(value);
 case 'checkbox':return typeof value==='boolean';
 case 'date':return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
 case 'url':try{return typeof value==='string'&&['https:','http:'].includes(new URL(value).protocol);}catch{return false;}
 case 'email':return typeof value==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
 case 'text':return typeof value==='string'&&value.length<=20000;
 default:return false;
 }
}
async function write(db:DB,sql:string,...params:unknown[]){
 const r=await db.prepare(sql).bind(...params).run();
 if(!r.success)throw new Error('Property write failed');
 return r.meta?.changes===1;
}
export async function createProperty(db:DB,profile:Profile,databaseId:string,name:string,type:Kind,options:string[]=[]){
 if(!['fresh','populated'].includes(profile)||typeof name!=='string'||!name.trim()||name.length>100||!types.includes(type))throw new Error('Invalid property');
 if(!Array.isArray(options)||options.length>100||options.some(v=>typeof v!=='string'||!v.trim()||v.length>100)||new Set(options).size!==options.length||(!['select','multi_select'].includes(type)&&options.length))throw new Error('Invalid options');
 const id=crypto.randomUUID();
 const ok=await write(db,"INSERT INTO lh_properties(id,database_id,name,type,config_json,position) SELECT ?,id,?,?,?,coalesce((SELECT max(position)+1 FROM lh_properties WHERE database_id=lh_databases.id),0) FROM lh_databases WHERE id=? AND profile_id=?",id,name.trim(),type,JSON.stringify({custom:true,options}),databaseId,profile);
 return ok?{id,name:name.trim(),type}:null;
}
export async function setPropertyValue(db:DB,profile:Profile,databaseId:string,recordId:string,propertyId:string,type:Kind,value:unknown){
 if(!['fresh','populated'].includes(profile)||!types.includes(type)||!valid(type,value))throw new Error('Invalid property value');
 return write(db,"INSERT INTO lh_property_values(record_id,property_id,value_json) SELECT r.id,p.id,? FROM lh_records r JOIN lh_databases d ON d.id=r.database_id JOIN lh_properties p ON p.database_id=d.id WHERE d.id=? AND d.profile_id=? AND r.id=? AND p.id=? AND p.type=? AND json_extract(p.config_json,'$.custom')=1 AND r.archived_at IS NULL AND r.legacy_source IS NULL AND (p.required=0 OR ? IS NOT NULL) AND (p.type NOT IN ('select','multi_select') OR json_type(?)='null' OR NOT EXISTS(SELECT 1 FROM json_each(?) chosen WHERE NOT EXISTS(SELECT 1 FROM json_each(p.config_json,'$.options') opt WHERE opt.value=chosen.value))) ON CONFLICT(record_id,property_id) DO UPDATE SET value_json=excluded.value_json",JSON.stringify(value),databaseId,profile,recordId,propertyId,type,value===null?null:1,JSON.stringify(value),JSON.stringify(value));
}

export async function renameProperty(db:DB,profile:Profile,databaseId:string,propertyId:string,name:string){
 if(!['fresh','populated'].includes(profile)||typeof name!=='string'||!name.trim()||name.length>100)throw new Error('Invalid property');
 return write(db,"UPDATE lh_properties SET name=? WHERE id=? AND database_id=? AND json_extract(config_json,'$.custom')=1 AND EXISTS(SELECT 1 FROM lh_databases WHERE id=? AND profile_id=?)",name.trim(),propertyId,databaseId,databaseId,profile);
}
export async function deleteEmptyProperty(db:DB,profile:Profile,databaseId:string,propertyId:string){
 if(!['fresh','populated'].includes(profile))throw new Error('Invalid profile');
 return write(db,"DELETE FROM lh_properties WHERE id=? AND database_id=? AND json_extract(config_json,'$.custom')=1 AND NOT EXISTS(SELECT 1 FROM lh_property_values WHERE property_id=lh_properties.id) AND NOT EXISTS(SELECT 1 FROM lh_relations WHERE property_id=lh_properties.id) AND NOT EXISTS(SELECT 1 FROM lh_views WHERE database_id=lh_properties.database_id) AND EXISTS(SELECT 1 FROM lh_databases WHERE id=? AND profile_id=?)",propertyId,databaseId,databaseId,profile);
}
