/** Deterministic, side-effect-free legacy record mapping.
 * This module does not write to D1 or alter existing cloud state.
 */
export type LegacyKind='task'|'project'|'event';
export interface LegacyCandidate {kind:LegacyKind;legacyId:string;title:string;spaceId:string|null;updatedAt:string|null}
export interface MappingIssue {kind:LegacyKind;index:number;reason:string}
export interface MappingResult {candidates:LegacyCandidate[];issues:MappingIssue[]}
const object=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const text=(value:unknown):string=>typeof value==='string'?value.trim():'';
export function extractLegacyCandidates(source:Record<LegacyKind,unknown>):MappingResult{
 const candidates:LegacyCandidate[]=[];const issues:MappingIssue[]=[];const seen=new Set<string>();
 for(const kind of ['task','project','event'] as const){
  const input=source[kind];if(!Array.isArray(input)){issues.push({kind,index:-1,reason:'not_array'});continue;}
  input.forEach((raw,index)=>{
   if(!object(raw)){issues.push({kind,index,reason:'invalid_record'});return;}
   const legacyId=text(raw.id);const title=text(raw.title)||text(raw.name);
   if(!legacyId||!title){issues.push({kind,index,reason:'missing_id_or_title'});return;}
   const key=kind+':'+legacyId;
   if(seen.has(key)){issues.push({kind,index,reason:'duplicate_id'});return;}
   seen.add(key);
   candidates.push({kind,legacyId,title,spaceId:text(raw.spaceId)||null,updatedAt:text(raw.updatedAt)||null});
  });
 }
 return {candidates,issues};
}
export function migrationKey(candidate:LegacyCandidate):string{return candidate.kind+':'+candidate.legacyId;}
