const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const Module=require('node:module');
const {spawnSync}=require('node:child_process');
function load(name){const m=new Module(name);const original=m.require.bind(m);m.require=(p)=>p==='./normalize-legacy'?load('normalize-legacy'):original(p);m._compile(ts.transpileModule(fs.readFileSync('src/database/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,name+'.cjs');return m.exports;}
const {buildImportPlan}=load('legacy-persistence');
const state={tasks:[{id:'same',title:"O'Brien",attachments:[{id:'file'}],priority:'high'}],orgTasks:[],workProjects:[],personalProjects:[],orgInitiatives:[],events:[]};
test('actual schema accepts both profiles and preserves payload; duplicate import rolls back',()=>{
 const plans=['fresh','populated'].map(p=>buildImportPlan(p,state,'2026-01-01T00:00:00Z'));
 const result=spawnSync('python3',['-c',`import sqlite3,json,sys
c=sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
for p in ['0001_database_foundation.sql','0002_database_profile_isolation.sql']:
 c.executescript(open('migrations/'+p).read())
plans=json.load(sys.stdin)
for plan in plans:
 with c:
  for s in plan['statements']: c.execute(s['sql'],s['params'])
assert c.execute('select count(*) from lh_records').fetchone()[0]==2
assert c.execute('select count(distinct profile_id) from lh_databases').fetchone()[0]==2
assert all(json.loads(r[0])['attachments']==[{'id':'file'}] for r in c.execute("select v.value_json from lh_property_values v join lh_properties p on p.id=v.property_id where p.name='Original record'"))
assert c.execute("select count(*) from lh_property_values v join lh_properties p on p.id=v.property_id where p.name='priority' and json_extract(v.value_json,'$')='high'").fetchone()[0]==2
try:
 with c:
  for s in plans[0]['statements']: c.execute(s['sql'],s['params'])
except sqlite3.IntegrityError: pass
else: raise AssertionError('duplicate accepted')
assert c.execute('select count(*) from lh_records').fetchone()[0]==2
assert not c.execute('pragma foreign_key_check').fetchall()
`],{input:JSON.stringify(plans),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
});
test('invalid input fails closed',()=>{assert.throws(()=>buildImportPlan('fresh',{},'2026-01-01'));assert.throws(()=>buildImportPlan('fresh',state,'bad'));});

test('relationship targets are profile scoped and missing targets fail closed',()=>{
 const s={...state,tasks:[{id:'t',title:'Task',projectId:'p'}],workProjects:[{id:'p',name:'Project'}]};
 for(const profile of ['fresh','populated']){
  const plan=buildImportPlan(profile,s,'2026-01-01');
  const links=plan.statements.filter(s=>s.sql.startsWith('INSERT INTO lh_relations'));
  assert.equal(links.length,1);
  assert.deepEqual(JSON.parse(links[0].params[1]),[profile,'tasks','t']);
  assert.deepEqual(JSON.parse(links[0].params[2]),[profile,'workProjects','p']);
 }
 assert.throws(()=>buildImportPlan('fresh',{...s,workProjects:[]},'2026-01-01'),/Unresolved/);
});
