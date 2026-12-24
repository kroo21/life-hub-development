const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
const ts=require('typescript');
const cache=new Map();
function load(name){
 if(cache.has(name))return cache.get(name).exports;
 const m=new Module('src/database/'+name+'.ts');cache.set(name,m);
 m.require=p=>p.startsWith('./')?load(p.slice(2)):require(p);
 m._compile(ts.transpileModule(fs.readFileSync('src/database/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,name+'.cjs');
 return m.exports;
}
const {normalizeLegacy,collections}=load('normalize-legacy');
const {buildImportPlan}=load('legacy-persistence');
const empty=()=>Object.fromEntries(collections.map(k=>[k,[]]));
const stamp='2026-01-01T00:00:00.000Z';
test('synthetic records are scoped to their profile',()=>{
 const state={...empty(),tasks:[{id:'example',title:'Synthetic task',spaceId:'demo'}]};
 const fresh=normalizeLegacy('fresh',state),populated=normalizeLegacy('populated',state);
 assert.equal(fresh.canImport,true);
 assert.equal(populated.canImport,true);
 assert.notEqual(fresh.records[0].id,populated.records[0].id);
 assert.notEqual(fresh.records[0].databaseId,populated.records[0].databaseId);
});
test('synthetic import refuses missing relationship targets',()=>{
 const state={...empty(),tasks:[{id:'t',title:'Example',projectId:'missing-project'}]};
 assert.throws(()=>buildImportPlan('fresh',state,stamp),/Unresolved migrated record relationships/);
});
test('synthetic import includes valid task to project relationship',()=>{
 const state={...empty(),tasks:[{id:'t',title:'Example',projectId:'p'}],workProjects:[{id:'p',title:'Example project'}]};
 const plan=buildImportPlan('fresh',state,stamp);
 assert.equal(plan.recordCount,2);
 assert.equal(plan.statements.filter(s=>s.sql.startsWith('INSERT INTO lh_relations')).length,1);
});
test('invalid duplicate IDs and malformed collections are not imported',()=>{
 const state={...empty(),events:[{id:'same',title:'One'},{id:'same',title:'Two'}]};
 assert.equal(normalizeLegacy('fresh',state).canImport,false);
 assert.throws(()=>buildImportPlan('fresh',state,stamp),/Invalid legacy input/);
 const malformed={...empty(),events:null};
 assert.equal(normalizeLegacy('fresh',malformed).canImport,false);
});
