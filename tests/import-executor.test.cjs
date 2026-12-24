const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const Module=require('node:module');
const {spawnSync}=require('node:child_process');
function load(name){const m=new Module(name);m.require=p=>load(p.replace(/^\.\//,''));m._compile(ts.transpileModule(fs.readFileSync('src/database/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,name+'.cjs');return m.exports;}
const {executeInitialImport}=load('import-executor');
test('executor guard rejects stale source and duplicate import atomically',async()=>{
 const state_json=JSON.stringify({tasks:[{id:'a',title:'A'}],orgTasks:[],workProjects:[],personalProjects:[],orgInitiatives:[],events:[]});
 const source={state_json,revision:4,updated_at:'2026-01-01T00:00:00Z'};
 let batch;
 const db={prepare(sql){return {sql,params:[],bind(...params){this.params=params;return this;},async first(){return source;}}},async batch(s){batch=s;return s.map(()=>({success:true}));}};
 await assert.rejects(executeInitialImport(db,'fresh',3),/revision/);
 await executeInitialImport(db,'fresh',4);
 const result=spawnSync('python3',['-c',`import sqlite3,json,sys
data=json.load(sys.stdin)
c=sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
c.execute('CREATE TABLE lifehub_state(id TEXT PRIMARY KEY,state_json TEXT,revision INTEGER,updated_at TEXT)')
for p in ['0001_database_foundation.sql','0002_database_profile_isolation.sql','0003_database_sync_revisions.sql']: c.executescript(open('migrations/'+p).read())
s=data['source']
c.execute('INSERT INTO lifehub_state VALUES (?,?,?,?)',('fresh',s['state_json'],5,s['updated_at']))
c.commit()
def run():
 c.execute('BEGIN')
 try:
  for stmt in data['batch']: c.execute(stmt['sql'],stmt['params'])
  c.commit()
  return True
 except sqlite3.IntegrityError:
  c.rollback()
  return False
assert not run()
assert c.execute('SELECT count(*) FROM lh_records').fetchone()[0]==0
c.execute('UPDATE lifehub_state SET revision=4')
c.commit()
assert run()
assert not run()
assert c.execute('SELECT source_revision FROM lh_sync_revisions WHERE profile_id="fresh"').fetchone()==(4,)
assert c.execute('SELECT count(*) FROM lh_records').fetchone()[0]==1
assert not c.execute("SELECT name FROM sqlite_master WHERE name='lh_import_guard'").fetchall()
`],{input:JSON.stringify({source,batch}),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
});
