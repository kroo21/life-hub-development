const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript'),fs=require('node:fs'),Module=require('node:module');
const {spawnSync}=require('node:child_process');
const m=new Module('view-query');
m._compile(ts.transpileModule(fs.readFileSync('src/database/view-query.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,'view-query.cjs');
const {buildViewQuery}=m.exports;
test('view query filters, sorts and isolates records',()=>{
 const plans=[buildViewQuery('fresh','a',{search:'task',direction:'desc',filter:{propertyId:'p',value:'high'}}),buildViewQuery('populated','a'),buildViewQuery('fresh','a',{search:"' OR 1=1 --"})];
 const r=spawnSync('python3',['-c',`import sqlite3,json,sys
c=sqlite3.connect(':memory:')
for p in ['0001_database_foundation.sql','0002_database_profile_isolation.sql']: c.executescript(open('migrations/'+p).read())
c.execute("INSERT INTO lh_databases(id,name,created_at,updated_at,profile_id) VALUES ('a','A','x','x','fresh')")
c.execute("INSERT INTO lh_properties(id,database_id,name,type) VALUES ('p','a','Priority','text')")
for i,title,archived in [('1','Task A',None),('2','Task B',None),('3','Task C','x')]:
 c.execute("INSERT INTO lh_records(id,database_id,title,created_at,updated_at,archived_at) VALUES (?,'a',?,'x','x',?)",(i,title,archived))
 c.execute("INSERT INTO lh_property_values VALUES (?,'p',?)",(i,json.dumps('high')))
rows=[[r[0] for r in c.execute(p['sql'],p['params'])] for p in json.load(sys.stdin)]
assert rows==[['2','1'],[],[]],rows
`],{input:JSON.stringify(plans),encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);
 assert.throws(()=>buildViewQuery('fresh','a',{sort:'constructor'}),/Invalid/);
});
