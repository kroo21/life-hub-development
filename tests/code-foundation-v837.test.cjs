const test=require('node:test');const assert=require('node:assert/strict');
const M=require('../consumer/model.cjs');const L=require('../public/layout-model-v784.js');
test('new consumer has no personal records or default organizations',()=>{assert.deepEqual(M.emptyWorkspace().records,[]);assert.equal(M.emptyWorkspace().preferences.completed,false);assert.deepEqual(M.onboarding({spaces:['school','organizations','school']}).spaces,['school']);});
test('consumer account namespaces cannot collide or traverse',()=>{assert.notEqual(M.attachmentKey('a','same'),M.attachmentKey('b','same'));assert.throws(()=>M.attachmentKey('a','../b'));assert.throws(()=>M.accountKey('a/b'));});
test('onboarding validates timezone',()=>{assert.throws(()=>M.onboarding({timeZone:'not-a-zone'}));assert.equal(M.onboarding({timeZone:'America/Chicago'}).completed,true);});
test('null layout can be normalized on all devices',()=>{for(const cols of [1,12]){const l=L.normalize(null,[{id:'a',w:6}],cols);assert.equal(l.sizes.a.w,Math.min(cols,6));}});
test('invalid self pair is discarded',()=>{assert.equal(L.normalize({pairs:[['a','a']]},[{id:'a'}]).pairs,undefined);});
