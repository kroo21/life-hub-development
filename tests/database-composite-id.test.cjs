const {test}=require('node:test');
const assert=require('node:assert/strict');
test('encoded migrated database IDs and cursors retain ownership checks',async()=>{
 const {databaseApi}=await import('../src/database/api.mjs');
 const id=JSON.stringify(['populated','tasks','space:school']);
 const cursor=JSON.stringify(['populated','tasks','a']);
 const calls=[];
 const DB={prepare(sql){return {params:[],bind(...p){this.params=p;return this;},async first(){calls.push(this.params);return this.params[1]==='populated'?{id}:null;},async all(){calls.push(this.params);return {results:sql.includes('sqlite_master')?[{},{},{}]:sql.includes('PRAGMA')?[{name:'profile_id'}]:[]};}}}};
 const url=new URL('https://example.test/api/databases/'+encodeURIComponent(id)+'/records?cursor='+encodeURIComponent(cursor));
 const req=new Request(url);
 assert.equal((await databaseApi(req,{DB,PROFILE:'fresh'},url)).status,404);
 assert.equal((await databaseApi(req,{DB,PROFILE:'populated'},url)).status,200);
 assert.ok(calls.some(p=>p[0]===id&&p[1]===cursor));
});
