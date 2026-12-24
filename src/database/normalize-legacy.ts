import {historicalRecordId,historicalDatabaseId} from './historical-import-ids';
export const collections = ['tasks','orgTasks','workProjects','personalProjects','orgInitiatives','events'] as const;
export type Collection = typeof collections[number];
export type Profile = 'fresh'|'populated';
type Obj = Record<string,unknown>;
const isObject = (v:unknown):v is Obj => typeof v==='object' && v!==null && !Array.isArray(v);
const text = (v:unknown):string => typeof v==='string' ? v.trim() : '';
export function normalizeLegacy(profile:Profile,state:unknown) {
 if(profile!=='fresh' && profile!=='populated') throw new Error('Invalid profile');
 if(!isObject(state)) throw new Error('Invalid state');
 const records: {id:string;databaseId:string;profile:Profile;collection:Collection;legacyId:string;title:string;spaceId:string|null;raw:Obj;properties:Obj}[]=[];
 const issues:{collection:Collection;index:number;reason:string}[]=[];
 const seen=new Set<string>();
 for(const collection of collections){
  const items=state[collection];
  if(items===undefined&&!Object.prototype.hasOwnProperty.call(state,collection))continue;
  if(!Array.isArray(items)){issues.push({collection,index:-1,reason:'not_array'});continue;}
  items.forEach((raw:unknown,index:number)=>{
   if(!isObject(raw)||typeof raw.id!=='string'||!raw.id.trim()){issues.push({collection,index,reason:'invalid_id_or_record'});return;}
   const id=historicalRecordId(profile,collection,raw.id);
   if(seen.has(id)){issues.push({collection,index,reason:'duplicate_id'});return;}
   seen.add(id);
   const title=text(raw.title)||text(raw.name);
   if(!title)issues.push({collection,index,reason:'missing_title'});
   const spaceId=text(raw.spaceId)||null;
   const properties:Obj={};
   for(const field of ['status','priority','date','dueDate','start','end','progress','courseId','projectId','orgId','initiativeId'])if(Object.prototype.hasOwnProperty.call(raw,field))properties[field]=raw[field];
   records.push({id,databaseId:historicalDatabaseId(profile,collection,spaceId),profile,collection,legacyId:raw.id,title:title||'[Untitled legacy record]',spaceId,raw,properties});
  });
 }
 return {records,issues,canImport:issues.every(i=>i.reason==='missing_title')};
}
