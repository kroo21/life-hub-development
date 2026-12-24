const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
const ts=require('typescript');
function load(name){
 const m=new Module(name);
 m.require=p=>p.startsWith('./')?load(p.slice(2)):require(p);
 m._compile(ts.transpileModule(fs.readFileSync('src/database/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,name+'.cjs');
 return m.exports;
}
const {commitLegacyAndRelational}=load('legacy-dual-write');
const empty=()=>({tasks:[],orgTasks:[],workProjects:[],personalProjects:[],orgInitiatives:[],events:[]});
const initial=empty(),next={...empty(),tasks:[{id:'new',title:'Task'}]};
function fake({source=initial,revision=4,checkpoint=4,rows=[],failBatch=false}={}){
 const state={batchCalls:0,prepared:[],batch:null};
 const db={prepare(sql){
  const stmt={sql,params:[],bind(...p){this.params=p;return this;},
   async first(){
    if(sql.includes('FROM lifehub_state'))return {revision,state_json:JSON.stringify(source)};
    if(sql.includes('FROM lh_sync_revisions'))return checkpoint===null?null:{source_revision:checkpoint};
    throw new Error('Unexpected first query '+sql);
   },
   async all(){
    if(!sql.includes('FROM lh_records'))throw new Error('Unexpected parity query');
    return {results:rows};
   }};
  state.prepared.push(stmt);
  return stmt;
 },async batch(statements){
  state.batchCalls++;state.batch=statements;
  if(failBatch)throw new Error('CHECK constraint failed');
  return statements.map((s,i)=>({success:true,meta:{changes:i===1?1:0}}));
 }};
 return {db,state};
}
test('atomic dual-write refuses stale checkpoints, bad source and partial batch failure',async()=>{
 const stale=fake({checkpoint:3});
 await assert.rejects(commitLegacyAndRelational(stale.db,'fresh',4,initial,next,'2026-12-23T12:00:00Z'),/checkpoint/);
 assert.equal(stale.state.batchCalls,0);
 const drift=fake();
 await assert.rejects(commitLegacyAndRelational(drift.db,'fresh',4,next,next,'2026-12-23T12:00:00Z'),/snapshot/);
 assert.equal(drift.state.batchCalls,0);
 const mismatch=fake({rows:[{id:'unexpected'}]});
 await assert.rejects(commitLegacyAndRelational(mismatch.db,'fresh',4,initial,next,'2026-12-23T12:00:00Z'),/parity/);
 assert.equal(mismatch.state.batchCalls,0);
 const rollback=fake({failBatch:true});
 await assert.rejects(commitLegacyAndRelational(rollback.db,'fresh',4,initial,next,'2026-12-23T12:00:00Z'),/CHECK constraint/);
 assert.equal(rollback.state.batchCalls,1);
});
test('atomic dual-write puts legacy CAS, guarded revision and relational additions in one D1 batch',async()=>{
 const {db,state}=fake();
 const result=await commitLegacyAndRelational(db,'fresh',4,initial,next,'2026-12-23T12:00:00Z');
 assert.equal(result.revision,5);
 assert.equal(result.added,1);
 assert.equal(state.batchCalls,1);
 assert.match(state.batch[1].sql,/UPDATE lifehub_state SET state_json=\?,revision=\?,updated_at=\?/);
 assert.match(state.batch[2].sql,/changes\(\)=1/);
 assert.ok(state.batch.some(s=>s.sql.includes('CREATE TABLE lh_sync_guard')));
 assert.ok(state.batch.some(s=>s.sql.includes('INSERT INTO lh_records')));
 assert.ok(state.batch.some(s=>s.sql.includes('UPDATE lh_sync_revisions')));
 assert.ok(state.batch.some(s=>s.sql.includes('DROP TABLE lh_sync_guard')));
});
