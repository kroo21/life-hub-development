const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const code=fs.readFileSync('public/academic-editor-routing-v850.js','utf8');
function setup(){
 const calls=[];
 const ctx={state:{tasks:[{id:'a',spaceId:'school'},{id:'b',spaceId:'professional'},{id:'c',courseId:'ce'}]},openEditor(...args){calls.push(['native',...args]);return 'native'},window:{LifeHubUnifiedDrawers:{academic:t=>t.spaceId==='school'||!!t.courseId,open(...args){calls.push(['drawer',...args]);return true}}}};
 vm.createContext(ctx);vm.runInContext(code,ctx);return {ctx,calls};
}
test('existing school and course tasks use assignment details',()=>{const {ctx,calls}=setup();for(const id of ['a','c'])assert.equal(ctx.openEditor('task',id),true);assert.deepEqual(calls.map(c=>c.slice(0,3)),[['drawer','task:a','school'],['drawer','task:c','school']]);});
test('creation, professional tasks and other entities preserve native editor',()=>{const {ctx,calls}=setup();const defaults={spaceId:'school'};ctx.openEditor('task',null,defaults);ctx.openEditor('task','b');ctx.openEditor('note','a');assert.deepEqual(calls,[['native','task',null,defaults],['native','task','b'],['native','note','a']]);});
