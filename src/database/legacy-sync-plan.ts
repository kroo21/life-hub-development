import {normalizeLegacy,type Profile} from './normalize-legacy';
/** Pure comparison only. Legacy remains authoritative; no writes occur here. */
export function buildLegacySyncPlan(profile:Profile,previous:unknown,next:unknown){
 const before=normalizeLegacy(profile,previous),after=normalizeLegacy(profile,next);
 if(!before.canImport||!after.canImport)throw new Error('Invalid legacy snapshot');
 const old=new Map(before.records.map(r=>[r.id,r]));
 const current=new Map(after.records.map(r=>[r.id,r]));
 const added=after.records.filter(r=>!old.has(r.id));
 const removed=before.records.filter(r=>!current.has(r.id));
 const changed=after.records.filter(r=>{const prior=old.get(r.id);return prior!==undefined&&(prior.databaseId!==r.databaseId||JSON.stringify(prior.raw)!==JSON.stringify(r.raw));});
 return {added,removed,changed,unchangedCount:after.records.length-added.length-changed.length,issues:after.issues};
}
