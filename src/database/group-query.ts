import type {Profile} from './normalize-legacy';
export function buildGroupQuery(profile:Profile,databaseId:string,propertyId:string){
 if(!['fresh','populated'].includes(profile)||typeof propertyId!=='string'||!propertyId||propertyId.length>4096)throw new Error('Invalid grouping');
 return {sql:`SELECT v.value_json AS valueJson,count(r.id) AS recordCount
 FROM lh_databases d JOIN lh_properties p ON p.database_id=d.id
 JOIN lh_records r ON r.database_id=d.id AND r.archived_at IS NULL
 LEFT JOIN lh_property_values v ON v.record_id=r.id AND v.property_id=p.id
 WHERE d.id=? AND d.profile_id=? AND p.id=?
 GROUP BY v.value_json ORDER BY v.value_json LIMIT 101`,params:[databaseId,profile,propertyId]};
}
