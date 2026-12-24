const {test}=require('node:test');
const assert=require('node:assert/strict');
function env(profile,sourceRevision,checkpointRevision,flag=''){
 const seen=[];
 const DB={prepare(sql){const stmt={sql,bind(...args){seen.push({sql,args});return this;},async first(){
 if(sql.includes('FROM lifehub_state'))return {revision:sourceRevision};
 if(sql.includes('sqlite_master'))return {name:'lh_sync_revisions'};
 if(sql.includes('FROM lh_sync_revisions'))return checkpointRevision===null?null:{source_revision:checkpointRevision};
 throw Error('Unexpected SQL '+sql);
 }};return stmt;}};
 return {DB,PROFILE:profile,DATABASE_SYNC_WRITES:flag,seen};
}
test('synchronization status reports only authorized profile revision metadata',async()=>{
 const {databaseApi}=await import('../src/database/api.mjs');
 const scope=env('fresh',4,4);
 const url=new URL('https://sandbox.invalid/api/databases/sync-status');
 const res=await databaseApi(new Request(url),scope,url);
 assert.equal(res.status,200);
 assert.deepEqual(await res.json(),{profile:'fresh',enabled:false,checkpoint:4,sourceRevision:4,revisionAligned:true});
 assert.ok(scope.seen.every(x=>x.args.length===1&&x.args[0]==='fresh'));
});
test('synchronization status detects drift and rejects invalid profiles',async()=>{
 const {databaseApi}=await import('../src/database/api.mjs');
 const scope=env('populated',58,57,'enabled');
 const url=new URL('https://sandbox.invalid/api/databases/sync-status');
 const res=await databaseApi(new Request(url),scope,url);
 assert.deepEqual(await res.json(),{profile:'populated',enabled:true,checkpoint:57,sourceRevision:58,revisionAligned:false});
 const bad=await databaseApi(new Request(url),env('other',4,4),url);
 assert.equal(bad.status,403);
});
