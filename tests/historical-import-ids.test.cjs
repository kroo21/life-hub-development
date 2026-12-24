const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
const ts=require('typescript');
const m=new Module('historical-import-ids');
m._compile(ts.transpileModule(fs.readFileSync('src/database/historical-import-ids.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,'historical-import-ids.cjs');
const {historicalRecordId,historicalDatabaseId,historicalLegacySource,historicalRawPropertyId}=m.exports;
test('synthetic historical IDs are deterministic and profile scoped',()=>{
 assert.equal(historicalRecordId('fresh','tasks','demo'),'fresh:tasks:64656D6F');
 assert.notEqual(historicalRecordId('fresh','tasks','demo'),historicalRecordId('populated','tasks','demo'));
 assert.equal(historicalDatabaseId('fresh','tasks',null),'fresh:tasks:');
 assert.equal(historicalLegacySource('fresh','tasks'),'fresh:tasks');
 assert.equal(historicalRawPropertyId('fresh:tasks:'),'fresh:tasks::raw');
});
test('historical ID helpers reject invalid inputs',()=>{
 assert.throws(()=>historicalRecordId('other','tasks','x'));
 assert.throws(()=>historicalRecordId('fresh','tasks',' '));
 assert.throws(()=>historicalDatabaseId('fresh','tasks',' '));
});
