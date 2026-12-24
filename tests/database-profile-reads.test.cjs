const test=require('node:test');const assert=require('node:assert/strict');
test('profile isolation is mandatory before relational data can be read',async()=>{
 const {databaseApi}=await import('../src/database/api.mjs');
 const statements=[];
 const db={prepare(sql){statements.push(sql);return {bind(...args){this.args=args;return this},async all(){if(sql.includes('sqlite_master'))return {results:[{name:'lh_databases'},{name:'lh_records'},{name:'lh_views'}]};if(sql.includes('PRAGMA'))return {results:[{name:'profile_id'}]};return {results:[]}},async first(){return {id:'db1'}}}}};
 const env={DB:db,PROFILE:'populated'};
 const invoke=async(path)=>databaseApi(new Request('https://sandbox.invalid'+path),env,new URL('https://sandbox.invalid'+path));
 let res=await invoke('/api/databases');assert.equal(res.status,200);assert.ok(statements.some(s=>s.includes('WHERE profile_id=?')));
 res=await invoke('/api/databases/db1/records');assert.equal(res.status,200);assert.ok(statements.some(s=>s.includes('id=? AND profile_id=?')));
 res=await invoke('/api/databases/db1/views');assert.equal(res.status,200);
});
test('reads refuse pre-isolation schema',async()=>{
 const {databaseApi}=await import('../src/database/api.mjs');
 const db={prepare(sql){return {async all(){return {results:sql.includes('sqlite_master')?[{name:'lh_databases'},{name:'lh_records'},{name:'lh_views'}]:[]}}}}};
 const res=await databaseApi(new Request('https://sandbox.invalid/api/databases'),{DB:db,PROFILE:'fresh'},new URL('https://sandbox.invalid/api/databases'));
 assert.equal(res.status,503);
});
