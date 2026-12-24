import type {Collection,Profile} from './normalize-legacy';

/** Compatibility keys for the RESTORE-TEST historical import only.
 * These functions are pure; they do not authorize writes or rewrite existing IDs.
 */
function validate(profile:Profile,collection:Collection) {
 if(!['fresh','populated'].includes(profile))throw new Error('Invalid profile');
 if(!['tasks','orgTasks','workProjects','personalProjects','orgInitiatives','events'].includes(collection))throw new Error('Invalid collection');
}
function hex(value:string):string {
 return Array.from(new TextEncoder().encode(value),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
}
export function historicalLegacySource(profile:Profile,collection:Collection):string {
 validate(profile,collection);
 return profile+':'+collection;
}
export function historicalDatabaseId(profile:Profile,collection:Collection,spaceId:string|null):string {
 validate(profile,collection);
 if(spaceId!==null&&(typeof spaceId!=='string'||!spaceId.trim()))throw new Error('Invalid space');
 return historicalLegacySource(profile,collection)+':'+(spaceId===null?'':hex(spaceId));
}
export function historicalRecordId(profile:Profile,collection:Collection,legacyId:string):string {
 validate(profile,collection);
 if(typeof legacyId!=='string'||!legacyId.trim())throw new Error('Invalid legacy ID');
 return historicalLegacySource(profile,collection)+':'+hex(legacyId);
}
export function historicalRawPropertyId(databaseId:string):string {
 if(typeof databaseId!=='string'||!databaseId)throw new Error('Invalid database ID');
 return databaseId+':raw';
}
