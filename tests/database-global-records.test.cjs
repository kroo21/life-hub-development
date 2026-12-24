const {test}=require('node:test');
const assert=require('node:assert/strict');
function db(rows){
 const statements=[];
 return {statements,prepare(sql){
  const stmt={params:[],bind(...params){this.params=params;return this;},async first(){if(sql.includes('LEFT JOIN lh_sync_revisions'))return {sourceRevision:4,checkpointRevision:4};throw Error('Unexpected single-row query')},async all(){
   statements.push({sql,params:this.params});
   if(sql.includes('sqlite_master'))return {results:[{name:'lh_databases'},{name:'lh_records'},{name:'lh_views'}]};
   if(sql.includes('PRAGMA table_info'))return {results:[{name:'profile_id'}]};
   const types=this.params.slice(1,-2),profile=this.params[0],cursor=this.params.at(-2),limit=this.params.at(-1);
   return {results:rows.filter(x=>x.profile===profile&&types.includes(x.sourceCollection)&&x.id>cursor&&!x.archived).sort((a,b)=>a.id.localeCompare(b.id)).slice(0,limit)};
  }};
  return stmt;
 }};
}
test('global Tasks/Projects/Events reads are profile-scoped and cursor-paginated',async()=>{
 const {databaseApi}=await import('../src/database/api.mjs');
 const database=db([
  {id:'fresh:tasks:61',profile:'fresh',sourceCollection:'tasks'},
  {id:'fresh:orgTasks:62',profile:'fresh',sourceCollection:'orgTasks'},
  {id:'fresh:events:63',profile:'fresh',sourceCollection:'events'},
  {id:'fresh:workProjects:64',profile:'fresh',sourceCollection:'workProjects'},
  {id:'populated:tasks:61',profile:'populated',sourceCollection:'tasks'}
 ]);
 const env={DB:database,PROFILE:'fresh'};
 async function get(p){const url=new URL('https://sandbox.invalid'+p);return databaseApi(new Request(url),env,url)}
 const one=await get('/api/databases/global-records?type=tasks&limit=1');
 assert.equal(one.status,200);
 const page1=await one.json();
 assert.equal(page1.items.length,1);
 assert.equal(page1.nextCursor,'fresh:orgTasks:62');
 const page2=await (await get('/api/databases/global-records?type=tasks&limit=1&cursor='+encodeURIComponent(page1.nextCursor))).json();
 assert.deepEqual(page2.items.map(x=>x.id),['fresh:tasks:61']);
 assert.equal(page2.nextCursor,null);
 const projects=await (await get('/api/databases/global-records?type=projects')).json();
 assert.deepEqual(projects.items.map(x=>x.id),['fresh:workProjects:64']);
 const events=await (await get('/api/databases/global-records?type=events')).json();
 assert.deepEqual(events.items.map(x=>x.id),['fresh:events:63']);
 assert.ok(database.statements.filter(x=>x.sql.includes('FROM lh_records r JOIN lh_databases')).every(x=>x.sql.includes('d.profile_id=?')));
});
test('global record API rejects unknown types and invalid cursors',async()=>{
 const {databaseApi}=await import('../src/database/api.mjs');
 const env={DB:db([]),PROFILE:'populated'};
 const run=async(p)=>{const url=new URL('https://sandbox.invalid'+p);return databaseApi(new Request(url),env,url)};
 assert.equal((await run('/api/databases/global-records?type=unapproved')).status,400);
 assert.equal((await run('/api/databases/global-records?type=tasks&cursor=bad%20cursor')).status,400);
});

test('global records fail closed when checkpoint lags behind legacy state',async()=>{
 const {databaseApi}=await import('../src/database/api.mjs');
 const database=db([]);
 const original=database.prepare.bind(database);
 database.prepare=sql=>{
  const stmt=original(sql);
  if(sql.includes('LEFT JOIN lh_sync_revisions'))stmt.first=async()=>({sourceRevision:5,checkpointRevision:4});
  return stmt;
 };
 const url=new URL('https://sandbox.invalid/api/databases/global-records?type=events');
 const res=await databaseApi(new Request(url),{DB:database,PROFILE:'fresh'},url);
 assert.equal(res.status,503);
 assert.equal((await res.json()).code,'RELATIONAL_SNAPSHOT_STALE');
});
