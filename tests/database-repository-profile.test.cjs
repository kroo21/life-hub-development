const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');

function loadRepository(){
 const source=fs.readFileSync('src/database/repository.ts','utf8');
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const exports={};
 vm.runInNewContext(js,{exports,require}, {filename:'repository.js'});
 return exports;
}
function fakeDb(rows){
 const calls=[];
 return {calls,prepare(sql){
  const stmt={params:[],bind(...params){this.params=params;return this},
   async all(){calls.push({sql,params:this.params});return {results:rows.filter(row=>{
    if(sql.includes('FROM lh_databases WHERE'))return row.kind==='database'&&row.profile===this.params[0]&&(this.params.length===1?row.spaceId===null:row.spaceId===this.params[1]);
    if(sql.includes('FROM lh_records r JOIN'))return row.kind==='record'&&row.profile===this.params[0]&&row.databaseId===this.params[1]&&row.id>this.params[2]&&!row.archived;
    if(sql.includes('FROM lh_views v JOIN'))return row.kind==='view'&&row.profile===this.params[0]&&row.databaseId===this.params[1];
    return false;
   }).slice(0,sql.includes('LIMIT ?')?this.params[3]:undefined)};}};
  return stmt;
 }};
}
test('repository read helpers reject invalid profiles before executing SQL',async()=>{
 const repo=loadRepository(),db=fakeDb([]);
 await assert.rejects(repo.listDatabases(db,'other',null),/Invalid profile/);
 await assert.rejects(repo.listRecords(db,'other','db'),/Invalid profile/);
 await assert.rejects(repo.listViews(db,'other','db'),/Invalid profile/);
 assert.equal(db.calls.length,0);
});
test('database list cannot leak another profile or space',async()=>{
 const repo=loadRepository(),db=fakeDb([
  {kind:'database',id:'a',profile:'fresh',spaceId:null},
  {kind:'database',id:'b',profile:'populated',spaceId:null},
  {kind:'database',id:'c',profile:'fresh',spaceId:'school'}]);
 assert.deepEqual(Array.from(await repo.listDatabases(db,'fresh',null),x=>x.id),['a']);
 assert.deepEqual(Array.from(await repo.listDatabases(db,'fresh','school'),x=>x.id),['c']);
 assert.ok(db.calls.every(c=>c.sql.includes('profile_id=?')));
});
test('records are profile-scoped, paginated and exclude archived records',async()=>{
 const repo=loadRepository(),db=fakeDb([
  {kind:'record',id:'a',profile:'fresh',databaseId:'db'},
  {kind:'record',id:'b',profile:'fresh',databaseId:'db'},
  {kind:'record',id:'c',profile:'fresh',databaseId:'db',archived:true},
  {kind:'record',id:'d',profile:'populated',databaseId:'db'}]);
 const first=await repo.listRecords(db,'fresh','db',1);
 assert.deepEqual(Array.from(first.items,x=>x.id),['a']);
 assert.equal(first.nextCursor,'a');
 const second=await repo.listRecords(db,'fresh','db',1,first.nextCursor);
 assert.deepEqual(Array.from(second.items,x=>x.id),['b']);
 assert.equal(second.nextCursor,null);
 assert.ok(db.calls.every(c=>c.sql.includes('d.profile_id=?')));
});
test('views cannot cross profiles even when database identifiers are supplied',async()=>{
 const repo=loadRepository(),db=fakeDb([
  {kind:'view',id:'v1',profile:'fresh',databaseId:'db',configJson:'{}'},
  {kind:'view',id:'v2',profile:'populated',databaseId:'db',configJson:'{}'}]);
 const views=await repo.listViews(db,'fresh','db');
 assert.deepEqual(Array.from(views,x=>x.id),['v1']);
 assert.ok(db.calls[0].sql.includes('d.profile_id=?'));
});
