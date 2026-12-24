const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript'),fs=require('node:fs'),Module=require('node:module');
const {spawnSync}=require('node:child_process');
const m=new Module('group-query');
m._compile(ts.transpileModule(fs.readFileSync('src/database/group-query.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,'group-query.cjs');
test('grouping counts active records only and isolates profiles',()=>{
 const plans=['fresh','populated'].map(p=>m.exports.buildGroupQuery(p,'a','p'));
 const r=spawnSync('python3',['-c',`import sqlite3,json,sys
c=sqlite3.connect(':memory:')
for p in ['0001_database_foundation.sql','0002_database_profile_isolation.sql']: c.executescript(open('migrations/'+p).read())
c.execute("INSERT INTO lh_databases(id,name,created_at,updated_at,profile_id) VALUES ('a','A','x','x','fresh')")
c.execute("INSERT INTO lh_properties(id,database_id,name,type) VALUES ('p','a','Status','text')")
for i,archived in [('1',None),('2',None),('3',None),('4','x')]:
 c.execute("INSERT INTO lh_records(id,database_id,title,created_at,updated_at,archived_at) VALUES (?,'a','Task','x','x',?)",(i,archived))
 if i!='3': c.execute("INSERT INTO lh_property_values VALUES (?,'p',?)",(i,json.dumps('Open')))
rows=[c.execute(p['sql'],p['params']).fetchall() for p in json.load(sys.stdin)]
assert rows==[[(None,1),(json.dumps('Open'),2)],[]],rows
`],{input:JSON.stringify(plans),encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);
});
