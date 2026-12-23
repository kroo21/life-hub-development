const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs'),ts=require('typescript'),Module=require('node:module'),{spawnSync}=require('node:child_process');
const cache=new Map();function load(name){if(cache.has(name))return cache.get(name);const m=new Module(name);cache.set(name,m.exports);const orig=m.require.bind(m);m.require=p=>p.startsWith('./')?load(p.slice(2)):orig(p);m._compile(ts.transpileModule(fs.readFileSync('src/database/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,name+'.cjs');cache.set(name,m.exports);return m.exports;}
const {buildImportPlan}=load('legacy-persistence');const {buildSyncStatements}=load('sync-statements');const {wrapSyncTransaction}=load('sync-transaction');const {collections}=load('normalize-legacy');
const state=()=>Object.fromEntries(collections.map(x=>[x,[]]));const prior=state();prior.tasks=[{id:'t',title:'Before',priority:'low'}];const next=state();next.tasks=[{id:'t',title:'After',priority:'high'},{id:'new',title:'New'}];
const stamp='2026-01-01T00:00:00Z';const initial=buildImportPlan('fresh',prior,stamp).statements;const delta=buildSyncStatements('fresh',prior,next,stamp).statements;const transaction=wrapSyncTransaction('fresh',5,6,JSON.stringify(next),delta);
const script=String.raw`import json,sqlite3,sys
from pathlib import Path
payload=json.load(sys.stdin)
c=sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
c.execute('CREATE TABLE lifehub_state(id TEXT PRIMARY KEY,state_json TEXT NOT NULL,revision INTEGER NOT NULL,updated_at TEXT NOT NULL)')
for n in ('0001_database_foundation.sql','0002_database_profile_isolation.sql','0003_database_sync_revisions.sql','0004_relation_profile_guards.sql'):
 c.executescript(Path('migrations',n).read_text())
c.execute('INSERT INTO lifehub_state VALUES (?,?,?,?)',('fresh',json.dumps(payload['next'],separators=(',',':')),6,'2026-01-01T00:00:00Z'))
with c:
 for s in payload['initial']:c.execute(s['sql'],s['params'])
 c.execute('INSERT INTO lh_sync_revisions VALUES (?,?)',('fresh',5))
def run(statements):
 try:
  c.execute('BEGIN')
  for s in statements:c.execute(s['sql'],s['params'])
  c.commit()
  return True
 except sqlite3.Error:
  c.rollback()
  return False
def snapshot():
 return (list(c.execute('SELECT id,title,archived_at FROM lh_records ORDER BY id')),list(c.execute('SELECT source_revision FROM lh_sync_revisions')),list(c.execute('SELECT record_id,property_id,value_json FROM lh_property_values ORDER BY 1,2')))
baseline=snapshot()
assert not run([{**s,'params':([4 if i==1 else p for i,p in enumerate(s['params'])] if 'INSERT INTO lh_sync_guard' in s['sql'] else s['params'])} for s in payload['transaction']])
assert snapshot()==baseline
c.execute('UPDATE lifehub_state SET state_json=? WHERE id=?',('{\"tampered\":true}','fresh'));c.commit()
assert not run(payload['transaction'])
assert snapshot()==baseline
c.execute('UPDATE lifehub_state SET state_json=? WHERE id=?',(json.dumps(payload['next'],separators=(',',':')),'fresh'));c.commit()
# A late foreign-key failure must roll back all earlier sync changes.
failed=payload['transaction'][:-1]+[{'sql':'INSERT INTO lh_records(id,database_id,title,created_at,updated_at) VALUES (?,?,?,?,?)','params':['broken','missing','Broken','now','now']},payload['transaction'][-1]]
assert not run(failed)
assert snapshot()==baseline
assert run(payload['transaction'])
assert c.execute('SELECT source_revision FROM lh_sync_revisions').fetchone()[0]==6
assert sorted(r[0] for r in c.execute('SELECT title FROM lh_records'))==['After','New']
assert not c.execute('PRAGMA foreign_key_check').fetchall()
print('PASS: generated SQL; stale guard, changed source, late rollback, successful sync')`;
test('actual generated sync SQL is atomic in SQLite, including failed guards',()=>{const result=spawnSync('python3',['-c',script],{input:JSON.stringify({initial,transaction,next}),encoding:'utf8'});assert.equal(result.status,0,result.stderr||result.stdout);});
