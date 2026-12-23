const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript'),fs=require('node:fs'),Module=require('node:module');
const compiled=ts.transpileModule(fs.readFileSync('src/database/legacy-mapping.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const mod=new Module('legacy-mapping');mod._compile(compiled,'legacy-mapping.cjs');
const {extractLegacyCandidates,migrationKey}=mod.exports;
const empty=()=>({task:[],project:[],event:[]});
test('maps synthetic legacy records without modifying input',()=>{
 const source=empty();source.task=[{id:'t1',title:'Review notes',spaceId:'class',updatedAt:'2026-01-01'}];
 const snapshot=JSON.stringify(source);const result=extractLegacyCandidates(source);
 assert.equal(result.issues.length,0);assert.equal(result.candidates.length,1);
 assert.equal(migrationKey(result.candidates[0]),'task:t1');
 assert.equal(result.candidates[0].spaceId,'class');assert.equal(JSON.stringify(source),snapshot);
});
test('rejects invalid records and duplicate identifiers independently per kind',()=>{
 const source=empty();source.task=[{id:'a',title:'One'},{id:'a',title:'Two'},null,{id:'',title:'Missing'}];
 source.project=[{id:'a',name:'Different collection'}];
 const result=extractLegacyCandidates(source);
 assert.equal(result.candidates.length,2);
 assert.deepEqual(result.issues.map(x=>x.reason),['duplicate_id','invalid_record','missing_id_or_title']);
});
test('requires arrays for all source kinds',()=>{
 const result=extractLegacyCandidates({task:[],project:null,event:undefined});
 assert.deepEqual(result.issues.map(x=>x.reason),['not_array','not_array']);
});
