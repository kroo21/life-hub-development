const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript'),fs=require('node:fs'),Module=require('node:module');
function load(name){const m=new Module(name);m.require=id=>load(id.replace('./',''));m._compile(ts.transpileModule(fs.readFileSync('src/database/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,name+'.cjs');return m.exports;}
const {buildLegacySyncPlan}=load('legacy-sync-plan');
const state=tasks=>({tasks,orgTasks:[],workProjects:[],personalProjects:[],orgInitiatives:[],events:[]});
test('detect additions removals edits moves and unchanged records',()=>{
 const a=state([{id:'a',title:'A'},{id:'b',title:'B'},{id:'c',title:'C',spaceId:'one'},{id:'d',title:'D'},{id:'e',title:'E'}]);
 const b=state([{id:'a',title:'Edited'},{id:'c',title:'C',spaceId:'two'},{id:'d',title:'D'},{id:'e',title:'E'},{id:'f',title:'F'}]);
 const p=buildLegacySyncPlan('fresh',a,b);
 assert.deepEqual(p.added.map(r=>r.legacyId),['f']);
 assert.deepEqual(p.removed.map(r=>r.legacyId),['b']);
 assert.deepEqual(p.changed.map(r=>r.legacyId),['a','c']);
 assert.equal(p.unchangedCount,2);
 assert.throws(()=>buildLegacySyncPlan('fresh',a,state([{id:'a'},{id:'a'}])),/Invalid/);
});
