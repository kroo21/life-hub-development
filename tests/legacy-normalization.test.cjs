const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const Module=require('node:module');
function load(name){const m=new Module(name);m.require=p=>p.startsWith('./')?load(p.slice(2)):require(p);m._compile(ts.transpileModule(fs.readFileSync('src/database/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,name+'.cjs');return m.exports;}
const {normalizeLegacy,collections}=load('normalize-legacy');
const empty=()=>Object.fromEntries(collections.map(c=>[c,[]]));
test('preserves raw fields and untitled records',()=>{const s=empty();s.tasks=[{id:'a',attachments:[{id:'file'}],priority:'high',pointsPossible:10}];const r=normalizeLegacy('populated',s);assert.equal(r.canImport,true);assert.equal(r.records.length,1);assert.deepEqual(r.records[0].raw,s.tasks[0]);assert.equal(r.records[0].properties.priority,'high');assert.equal(r.issues[0].reason,'missing_title');});
test('identifiers isolate profiles and collections',()=>{const s=empty();s.tasks=[{id:'a',title:'Task'}];s.orgTasks=[{id:'a',title:'Org'}];const a=normalizeLegacy('fresh',s),b=normalizeLegacy('populated',s);assert.equal(new Set([...a.records,...b.records].map(r=>r.id)).size,4);assert.notEqual(a.records[0].databaseId,b.records[0].databaseId);});
test('rejects duplicate and invalid IDs and missing arrays',()=>{const s=empty();s.tasks=[{id:'a'},{id:'a'},{id:''}];s.events={};assert.equal(normalizeLegacy('fresh',s).canImport,false);});
test('work project name is recognized',()=>{const s=empty();s.workProjects=[{id:'x',name:'Project'}];assert.equal(normalizeLegacy('fresh',s).records[0].title,'Project');});

test('absent empty legacy collections remain compatible without accepting malformed present arrays',()=>{const s=empty();delete s.orgInitiatives;const n=normalizeLegacy('fresh',s);assert.equal(n.canImport,true);assert.equal(n.records.length,0);s.orgInitiatives=null;assert.equal(normalizeLegacy('fresh',s).canImport,false);});
