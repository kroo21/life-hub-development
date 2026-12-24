const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const Module=require('node:module');
const {spawnSync}=require('node:child_process');
const m=new Module('properties');
m._compile(ts.transpileModule(fs.readFileSync('src/database/property-mutations.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,'properties.cjs');
test('custom property writes are scoped and validated',async()=>{
 const statements=[];
 const db={prepare(sql){return {bind(...params){statements.push({sql,params});return this;},async run(){return {success:true,meta:{changes:1}};}}}};
 const {createProperty,setPropertyValue}=m.exports;
 const p=await createProperty(db,'fresh','a','Score','number');
 await setPropertyValue(db,'fresh','a','r',p.id,'number',42);
 await setPropertyValue(db,'populated','a','r',p.id,'number',99);
 await setPropertyValue(db,'fresh','a','legacy',p.id,'number',99);
 await setPropertyValue(db,'fresh','a','r',p.id,'number',43);
 await assert.rejects(setPropertyValue(db,'fresh','a','r',p.id,'number','bad'),/Invalid/);
 const result=spawnSync('python3',['-c',`import sqlite3,json,sys
c=sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
for p in ['0001_database_foundation.sql','0002_database_profile_isolation.sql']: c.executescript(open('migrations/'+p).read())
c.execute("INSERT INTO lh_databases(id,name,created_at,updated_at,profile_id) VALUES ('a','A','x','x','fresh')")
c.execute("INSERT INTO lh_records(id,database_id,title,created_at,updated_at) VALUES ('r','a','R','x','x')")
c.execute("INSERT INTO lh_records(id,database_id,title,created_at,updated_at,legacy_source) VALUES ('legacy','a','L','x','x','tasks')")
changes=[c.execute(s['sql'],s['params']).rowcount for s in json.load(sys.stdin)]
assert changes==[1,1,0,0,1],changes
assert c.execute('SELECT value_json FROM lh_property_values').fetchall()==[('43',)]
`],{input:JSON.stringify(statements),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
});

test('dropdown choices and deletion safeguards use actual SQLite constraints',async()=>{
 const statements=[];
 const db={prepare(sql){return {bind(...params){statements.push({sql,params});return this;},async run(){return {success:true,meta:{changes:1}};}}}};
 const {createProperty,setPropertyValue,renameProperty,deleteEmptyProperty}=m.exports;
 const p=await createProperty(db,'fresh','a','Status','select',['Open','Done']);
 await setPropertyValue(db,'fresh','a','r',p.id,'select','Open');
 await setPropertyValue(db,'fresh','a','r',p.id,'select','Unknown');
 await renameProperty(db,'fresh','a',p.id,'State');
 await deleteEmptyProperty(db,'fresh','a',p.id);
 const q=await createProperty(db,'fresh','a','Tags','multi_select',['A','B']);
 await setPropertyValue(db,'fresh','a','r',q.id,'multi_select',['A','B']);
 await setPropertyValue(db,'fresh','a','r',q.id,'multi_select',['C']);
 await assert.rejects(createProperty(db,'fresh','a','Bad','select',['A','A']),/Invalid/);
 const result=spawnSync('python3',['-c',`import sqlite3,json,sys
c=sqlite3.connect(':memory:')
for p in ['0001_database_foundation.sql','0002_database_profile_isolation.sql']: c.executescript(open('migrations/'+p).read())
c.execute("INSERT INTO lh_databases(id,name,created_at,updated_at,profile_id) VALUES ('a','A','x','x','fresh')")
c.execute("INSERT INTO lh_records(id,database_id,title,created_at,updated_at) VALUES ('r','a','R','x','x')")
changes=[c.execute(s['sql'],s['params']).rowcount for s in json.load(sys.stdin)]
assert changes==[1,1,0,1,0,1,1,0],changes
`],{input:JSON.stringify(statements),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
});
