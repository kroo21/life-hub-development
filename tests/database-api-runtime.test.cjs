const test=require('node:test');const assert=require('node:assert/strict');
test('legacy audit validates real Life Hub collection names and flags duplicate IDs',async()=>{
 const {inspectLegacyState}=await import('../src/database/api.mjs');
 const sample={tasks:[{id:'t1',title:'Homework'},{id:'t1',title:'Duplicate'}],events:[{id:'e1',title:'Meeting'}],personalProjects:[{id:'p1',name:'Portfolio'}],orgTasks:[],courses:[],opportunities:[],books:[],readingEntries:[],content:[],goals:[],routines:[],orgs:[]};
 const result=inspectLegacyState(sample);
 assert.equal(result.collections.tasks.count,2);
 assert.equal(result.collections.tasks.duplicates,1);
 assert.equal(result.collections.personalProjects.count,1);
 assert.equal(result.readyForAutomaticMigration,false);
});
test('database endpoints are read-only and do not create D1 tables',async()=>{
 const {databaseApi}=await import('../src/database/api.mjs');
 const db={prepare(sql){if(/CREATE|ALTER|DROP|INSERT|UPDATE|DELETE/i.test(sql))throw Error('write attempted');return {bind(){return this},async all(){return {results:[]}},async first(){return null}}}};
 const env={DB:db,PROFILE:'fresh'};
 const base='https://sandbox.invalid';
 let response=await databaseApi(new Request(base+'/api/databases/status'),env,new URL(base+'/api/databases/status'));
 assert.equal(response.status,200);
 assert.equal((await response.json()).schemaInstalled,false);
 response=await databaseApi(new Request(base+'/api/databases/status',{method:'POST'}),env,new URL(base+'/api/databases/status'));
 assert.equal(response.status,405);
});
