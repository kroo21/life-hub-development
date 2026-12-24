const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
const ts=require('typescript');
const filename='src/database/sync-transaction.ts';
const m=new Module(filename);
m._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
const {wrapSyncTransaction}=m.exports;
test('synthetic sync guard cannot skip a source revision',()=>{
 const snapshot=JSON.stringify({tasks:[{id:'synthetic-task',title:'Example only'}]});
 const statement={sql:'SELECT ?',params:['synthetic-value']};
 const plan=wrapSyncTransaction('populated',57,58,snapshot,[statement]);
 assert.equal(plan.length,5);
 assert.match(plan[0].sql,/CHECK\(ok=1\)/);
 assert.deepEqual(plan[1].params,['populated',57,'populated',58,snapshot]);
 assert.equal(plan[2],statement);
 assert.deepEqual(plan[3].params,[58,'populated',57]);
 assert.match(plan[4].sql,/DROP TABLE lh_sync_guard/);
});
test('synthetic sync guard rejects invalid revisions and profiles',()=>{
 for(const args of [['fresh',4,6,'{}',[]],['unknown',4,5,'{}',[]],['populated',0,1,'{}',[]],['fresh',4,5,'',[]]])assert.throws(()=>wrapSyncTransaction(...args));
});
