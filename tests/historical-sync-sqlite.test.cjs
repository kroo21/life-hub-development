const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
const ts=require('typescript');
const {spawnSync}=require('node:child_process');
function load(name){
 const m=new Module(name);
 m.require=p=>p.startsWith('./')?load(p.slice(2)):require(p);
 m._compile(ts.transpileModule(fs.readFileSync('src/database/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,name+'.cjs');
 return m.exports;
}
const {buildImportPlan}=load('legacy-persistence');
const {buildSyncStatements}=load('sync-statements');
const {wrapSyncTransaction}=load('sync-transaction');
const state=tasks=>({tasks,orgTasks:[],workProjects:[{id:'p',title:'Project'}],personalProjects:[],orgInitiatives:[],events:[]});
test('SQLite historical sync preserves IDs/custom data and rejects stale revision atomically',()=>{
 const before=state([{id:'a',title:'A',priority:'high',spaceId:'one'},{id:'b',title:'B'},{id:'c',title:'C',spaceId:'one'}]);
 const after=state([{id:'a',title:'A edited',priority:'low',spaceId:'one',projectId:'p'},{id:'c',title:'C',spaceId:'two'},{id:'d',title:'D'}]);
 const initial=buildImportPlan('populated',before,'2026-01-01T00:00:00Z');
 const delta=buildSyncStatements('populated',before,after,'2026-01-02T00:00:00Z');
 assert.deepEqual([delta.added,delta.changed,delta.removed],[1,2,1]);
 const afterJson=JSON.stringify(after);
 const batch=wrapSyncTransaction('populated',7,8,afterJson,delta.statements);
 const py=`import sqlite3,json,sys
data=json.load(sys.stdin)
db=sqlite3.connect(':memory:')
db.execute('PRAGMA foreign_keys=ON')
db.execute('CREATE TABLE lifehub_state(id TEXT PRIMARY KEY,state_json TEXT,revision INTEGER,updated_at TEXT)')
for file in ('0001_database_foundation.sql','0002_database_profile_isolation.sql','0003_database_sync_revisions.sql','0004_relation_profile_guards.sql'):
 db.executescript(open('migrations/'+file).read())
for s in data['initial']['statements']: db.execute(s['sql'],s['params'])
db.execute('INSERT INTO lh_sync_revisions VALUES (?,?)',('populated',7))
db.execute('INSERT INTO lifehub_state VALUES (?,?,?,?)',('populated',data['after'],8,'2026-01-02T00:00:00Z'))
db.execute('INSERT INTO lh_properties(id,database_id,name,type) VALUES (?,?,?,?)',('custom-note','populated:tasks:6F6E65','User note','text'))
db.execute('INSERT INTO lh_property_values VALUES (?,?,?)',('populated:tasks:61','custom-note','"keep me"'))
db.execute('INSERT INTO lh_views(id,database_id,name,type) VALUES (?,?,?,?)',('custom-view','populated:tasks:6F6E65','Personal view','table'))
db.commit()
def apply():
 db.execute('BEGIN')
 try:
  for s in data['batch']: db.execute(s['sql'],s['params'])
  db.commit()
  return True
 except sqlite3.Error:
  db.rollback()
  return False
db.execute('INSERT INTO lh_properties(id,database_id,name,type) VALUES (?,?,?,?)',('custom-on-moving-record','populated:tasks:6F6E65','Custom on moving record','text'))
db.execute('INSERT INTO lh_property_values VALUES (?,?,?)',('populated:tasks:63','custom-on-moving-record','"preserve"'))
db.commit()
assert not apply(), 'moving record with a custom property must roll back'
assert db.execute('select source_revision from lh_sync_revisions').fetchone()==(7,)
assert db.execute('select database_id from lh_records where id=?',('populated:tasks:63',)).fetchone()==('populated:tasks:6F6E65',)
assert not db.execute("select name from sqlite_master where name='lh_sync_guard'").fetchall()
db.execute('DELETE FROM lh_property_values WHERE record_id=? AND property_id=?',('populated:tasks:63','custom-on-moving-record'))
db.commit()
assert apply(), 'expected valid historical sync'
assert db.execute('select count(*) from lh_records').fetchone()[0]==5
assert db.execute('select database_id,title from lh_records where id=?',('populated:tasks:61',)).fetchone()==('populated:tasks:6F6E65','A edited')
assert db.execute('select archived_at is not null from lh_records where id=?',('populated:tasks:62',)).fetchone()==(1,)
assert db.execute('select database_id from lh_records where id=?',('populated:tasks:63',)).fetchone()==('populated:tasks:74776F',)
assert db.execute('select id from lh_records where id=?',('populated:tasks:64',)).fetchone()==('populated:tasks:64',)
assert db.execute('select value_json from lh_property_values where record_id=? and property_id=?',('populated:tasks:61','custom-note')).fetchone()==('"keep me"',)
assert db.execute('select id from lh_views where id=?',('custom-view',)).fetchone()==('custom-view',)
assert db.execute('select source_revision from lh_sync_revisions').fetchone()==(8,)
assert db.execute('select count(*) from lh_relations').fetchone()[0]==1
assert not db.execute("select name from sqlite_master where name='lh_sync_guard'").fetchall()
assert not db.execute('pragma foreign_key_check').fetchall()
snapshot=db.execute('select count(*) from lh_property_values').fetchone()[0]
assert not apply(), 'stale revision should trigger rollback'
assert db.execute('select count(*) from lh_property_values').fetchone()[0]==snapshot
assert db.execute('select source_revision from lh_sync_revisions').fetchone()==(8,)
assert not db.execute("select name from sqlite_master where name='lh_sync_guard'").fetchall()
assert not db.execute('pragma foreign_key_check').fetchall()
`;
 const p=spawnSync('python3',['-c',py],{input:JSON.stringify({initial,after:afterJson,batch}),encoding:'utf8'});
 assert.equal(p.status,0,p.stderr||p.stdout);
});
