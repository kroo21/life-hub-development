const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

// Python SQLite is already used by the repository's migration checks.
const script = `
import sqlite3,json,sys
p=json.load(sys.stdin)
db=sqlite3.connect(':memory:')
db.row_factory=sqlite3.Row
db.executescript("""
CREATE TABLE lh_databases(id TEXT PRIMARY KEY, profile_id TEXT, space_id TEXT, name TEXT, description TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE lh_records(id TEXT PRIMARY KEY,database_id TEXT,title TEXT,created_at TEXT,updated_at TEXT,archived_at TEXT,legacy_source TEXT,legacy_id TEXT);
CREATE TABLE lh_views(id TEXT PRIMARY KEY,database_id TEXT,name TEXT,type TEXT,config_json TEXT,position INTEGER);
INSERT INTO lh_databases VALUES ('a','fresh','school','A','','',''),('b','populated','school','B','','','');
INSERT INTO lh_records VALUES ('r1','a','A record','','',NULL,'tasks','1'),('r2','b','B record','','',NULL,'tasks','2'),('r3','a','Archived','','','yes','tasks','3'),('r4','a','Second','','',NULL,'tasks','4');
INSERT INTO lh_views VALUES ('v1','a','A view','table','{}',0),('v2','b','B view','table','{}',0);
""")
print(json.dumps([dict(r) for r in db.execute(p['sql'],p['args'])]))
`;
function query(sql,args) {
 const p=spawnSync('python3',['-c',script],{input:JSON.stringify({sql,args}),encoding:'utf8'});
 assert.equal(p.status,0,p.stderr);
 return JSON.parse(p.stdout);
}
const DB={prepare(sql){let args=[];return {bind(...v){args=v;return this},async all(){return {results:query(sql,args)}},async first(){return query(sql,args)[0]??null}}}};
test('real SQLite: profiles cannot list or access each other’s records or views',async()=>{
 const {databaseApi}=await import('../src/database/api.mjs');
 async function get(profile,path){
  const url=new URL('https://sandbox.invalid'+path);
  const response=await databaseApi(new Request(url),{DB,PROFILE:profile},url);
  return {status:response.status,body:await response.json()};
 }
 for(const [profile,own,other,record,view] of [['fresh','a','b','r1','v1'],['populated','b','a','r2','v2']]){
  for(const suffix of ['', '?spaceId=school']){
   const result=await get(profile,'/api/databases'+suffix);
   assert.equal(result.status,200);
   assert.deepEqual(result.body.items.map(x=>x.id),[own]);
  }
  for(const kind of ['records','views']){
   assert.equal((await get(profile,'/api/databases/'+other+'/'+kind)).status,404);
  }
  const records=await get(profile,'/api/databases/'+own+'/records?limit=1');
  assert.equal(records.status,200);
  assert.deepEqual(records.body.items.map(x=>x.id),[record]);
  const views=await get(profile,'/api/databases/'+own+'/views');
  assert.equal(views.status,200);
  assert.deepEqual(views.body.items.map(x=>x.id),[view]);
 }
 const next=await get('fresh','/api/databases/a/records?limit=1&cursor=r1');
 assert.deepEqual(next.body.items.map(x=>x.id),['r4']);
 assert.equal(next.body.nextCursor,null);
});
