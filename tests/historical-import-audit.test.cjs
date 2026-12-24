const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
const ts=require('typescript');
const cache=new Map();
function load(name){if(cache.has(name))return cache.get(name).exports;const m=new Module(name);cache.set(name,m);m.require=p=>p.startsWith('./')?load(p.slice(2)):require(p);m._compile(ts.transpileModule(fs.readFileSync('src/database/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,name+'.cjs');return m.exports;}
const {auditHistoricalImport}=load('historical-import-audit');
const {historicalRecordId,historicalDatabaseId,historicalLegacySource,historicalRawPropertyId}=load('historical-import-ids');
const collections=['tasks','orgTasks','workProjects','personalProjects','orgInitiatives','events'];
const state=()=>Object.fromEntries(collections.map(k=>[k,[]]));
const fake=rows=>({prepare(sql){assert.match(sql,/^SELECT /);return {bind(profile){assert.equal(profile,'fresh');return this;},async all(){return {results:rows};}}}});
test('read-only historical audit accepts matching synthetic snapshot',async()=>{
 const s={...state(),tasks:[{id:'demo',title:'Example task',spaceId:'test'}]};
 const id=historicalRecordId('fresh','tasks','demo'),database_id=historicalDatabaseId('fresh','tasks','test');
 const row={id,database_id,legacy_source:historicalLegacySource('fresh','tasks'),legacy_id:'demo',title:'Example task',archived_at:null,property_id:historicalRawPropertyId(database_id),value_json:JSON.stringify(s.tasks[0])};
 const result=await auditHistoricalImport(fake([row]),'fresh',s);
 assert.deepEqual(result,{expected:1,actual:1,compatible:true,issues:[]});
});
test('read-only historical audit rejects mismatched synthetic source',async()=>{
 const s={...state(),tasks:[{id:'demo',title:'Example task'}]};
 const result=await auditHistoricalImport(fake([]),'fresh',s);
 assert.equal(result.compatible,false);
 assert.ok(result.issues.includes('record_count_mismatch'));
 assert.ok(result.issues.includes('missing_imported_record'));
});
