const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const Module=require('node:module');
const {spawnSync}=require('node:child_process');
const m=new Module('mutations');
m._compile(ts.transpileModule(fs.readFileSync('src/database/record-mutations.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,'mutations.cjs');
test('write statements enforce profile ownership and legacy protection',async()=>{
 const statements=[];
 const db={prepare(sql){return {bind(...params){statements.push({sql,params});return this;},async run(){return {success:true,meta:{changes:1}};}}}};
 const {createRecord,renameRecord,archiveRecord}=m.exports;
 const record=await createRecord(db,'fresh','a','New');
 await renameRecord(db,'populated','a',record.id,'Denied');
 await renameRecord(db,'fresh','a','legacy','Denied');
 await renameRecord(db,'fresh','a',record.id,'Updated');
 await archiveRecord(db,'populated','a',record.id);
 await archiveRecord(db,'fresh','a',record.id);
 const result=spawnSync('python3',['-c',`import sqlite3,json,sys
c=sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
for p in ['0001_database_foundation.sql','0002_database_profile_isolation.sql']: c.executescript(open('migrations/'+p).read())
c.execute("INSERT INTO lh_databases(id,name,created_at,updated_at,profile_id) VALUES ('a','A','x','x','fresh')")
c.execute("INSERT INTO lh_records(id,database_id,title,created_at,updated_at,legacy_source) VALUES ('legacy','a','Original','x','x','tasks')")
changes=[]
for s in json.load(sys.stdin): changes.append(c.execute(s['sql'],s['params']).rowcount)
assert changes==[1,0,0,1,0,1],changes
assert c.execute("SELECT title FROM lh_records WHERE id='legacy'").fetchone()[0]=='Original'
assert c.execute("SELECT count(*) FROM lh_records WHERE title='Updated' AND archived_at IS NOT NULL").fetchone()[0]==1
`],{input:JSON.stringify(statements),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 await assert.rejects(createRecord(db,'fresh','a',' '),/Invalid/);
});
