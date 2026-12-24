const {test}=require('node:test');
const assert=require('node:assert/strict');
test('property values require profile-scoped active record ownership',async()=>{
 const {databaseApi}=await import('../src/database/api.mjs');
 for(const owned of [false,true]){
  const calls=[];
  const DB={prepare(sql){const args=[];return {bind(...v){args.push(...v);return this},async first(){calls.push({sql,args});return owned?{id:'r'}:null},async all(){calls.push({sql,args});if(sql.includes('sqlite_master'))return {results:[{},{},{}]};if(sql.includes('PRAGMA'))return {results:[{name:'profile_id'}]};return {results:[{propertyId:'p',valueJson:'false'}]}}}}};
  const url=new URL('https://example.test/api/databases/d/records/r/values');
  const response=await databaseApi(new Request(url),{DB,PROFILE:'fresh'},url);
  assert.equal(response.status,owned?200:404);
  const owner=calls.find(c=>c.sql.includes('SELECT r.id'));
  assert.deepEqual(owner.args,['d','fresh','r']);
  assert.match(owner.sql,/archived_at IS NULL/);
  if(owned)assert.deepEqual(await response.json(),{items:[{propertyId:'p',value:false}],truncated:false});
  else assert.equal(calls.some(c=>c.sql.includes('value_json')),false);
 }
});
