'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(__dirname,'../public'),read=name=>fs.readFileSync(path.join(dir,name),'utf8');
function load(){
 const context={window:{},Date,Math,Number,String,Set,Map,Array,Error,console};
 vm.createContext(context);
 for(const file of ['kitchen-ingredients-v644.js','kitchen-quality-v645.js','kitchen-curation-v646.js'])vm.runInContext(read(file),context,{timeout:4000});
 return {I:context.window.LifeHubKitchenIngredientsV644,Q:context.window.LifeHubKitchenQualityV645,C:context.window.LifeHubKitchenCurationV646};
}
function seed(){return [{id:'demo-soup',name:'Sample soup',ingredients:'1 cooked Rotisserie chicken; 2 whole Star anise; 4-5 quarts Water; to taste Scallions'},{id:'demo-rice',name:'Sample rice',ingredients:'1 batch Base recipe; Additional ingredients obscured; 1 cup Basmati or jasmine rice; 2 Tbsp Garlic'}]}
test('audits all synthetic recipe ingredients without mutating records',()=>{const {C}=load(),data=seed(),before=JSON.stringify(data),report=C.audit(data);assert.equal(report.counts.recipes,2);assert.equal(report.rows.length,8);assert.equal(JSON.stringify(data),before);assert.ok(report.rows.every(x=>typeof x.original==='string'&&x.recipeId));});
test('synthetic source entries preserve unavailable, reference and alternative statuses',()=>{const {C}=load(),report=C.audit(seed());for(const status of ['recipe-reference','unavailable-source','alternatives'])assert.ok(report.rows.some(x=>x.sourceStatus===status));});
test('synthetic soup parses quantities and optional ingredients',()=>{const {I,C}=load(),recipe=seed()[0],rows=I.parse(recipe.ingredients);assert.equal(rows.length,4);assert.equal(rows[1].name,'Star anise');assert.equal(rows[2].quantity,'4-5');assert.equal(rows[3].name,'Scallions');assert.equal(C.names(recipe).includes('Scallions'),false);});
test('legacy 1/4, 2/3 and 1 15-oz can quantities are parsed and raw source retained',()=>{
 const {I}=load();
 let row=I.parseLine('1/4 cup Mini chocolate chips',0);
 assert.equal(row.quantity,'1/4');assert.equal(row.unit,'cup');assert.equal(row.name,'Mini chocolate chips');
 row=I.parseLine('2/3 cup Whole milk',1);assert.equal(row.quantity,'2/3');assert.equal(row.name,'Whole milk');
 row=I.parseLine('1 15-oz can Canned blueberries in light syrup',2);
 assert.equal(row.name,'Canned blueberries in light syrup');assert.equal(row.raw,'1 15-oz can Canned blueberries in light syrup');
});
test('a base recipe, obscured data and alternatives are flagged as not blindly purchasable',()=>{
 const {I,C}=load();
 const r={ingredients:'1 batch Base recipe; Additional ingredients obscured; 1 cup Basmati or jasmine rice; Calamansi juice or lemon juice; 2 Tbsp Garlic'};
 const rows=I.parse(r.ingredients);
 assert.equal(rows[0].auditStatus,'recipe-reference');
 assert.equal(rows[1].auditStatus,'unavailable-source');
 assert.equal(rows[2].auditStatus,'alternatives');
 assert.equal(rows[3].auditStatus,'alternatives');
 assert.deepEqual(Array.from(C.names(r)),['Garlic']);
});
test('same named ingredient with case/plural or trusted synonym matches exactly',()=>{
 const {C}=load(),pantry=[{id:'g',name:'green onions',status:'On Hand'},{id:'t',name:'tomato',status:'On Hand'},{id:'s',name:'packed brown sugar',status:'On Hand'}];
 assert.equal(C.exactKey('scallions'),C.exactKey('green onions'));
 assert.equal(C.match('Scallions',pantry).status,'On Hand');
 assert.equal(C.match('TOMATOES',pantry).status,'On Hand');
 assert.equal(C.match('brown sugar',pantry).status,'On Hand');
 assert.equal(C.groupPantry(pantry).length,3);
});
test('related chicken cuts are grouped for review, not equated in inventory',()=>{
 const {C}=load(),pantry=[{id:'c',name:'chicken thighs',status:'On Hand'}];
 assert.equal(C.familyKey('shredded chicken'),'chicken');
 assert.equal(C.familyKey('rotisserie chicken'),'chicken');
 assert.equal(C.match('shredded chicken',pantry).status,'Unknown');
 assert.equal(C.match('shredded chicken',pantry).kind,'suggested');
 assert.equal(C.match('shredded chicken',pantry,{[C.exactKey('shredded chicken')]:'c'}).status,'On Hand');
 assert.equal(pantry[0].name,'chicken thighs');
});
test('preserves culinary distinctions in milk, cream, sauces, flour and extracts',()=>{
 const {C}=load();
 for(const [a,b] of [['whole milk','oat milk'],['heavy cream','coconut cream'],['chicken stock','chicken thigh'],['garlic','garlic powder'],['bread flour','all-purpose flour'],['vanilla extract','vanilla bean'],['chocolate chips','cocoa powder'],['chicken bouillon','rotisserie chicken'],['scallions','yellow onion']]){
  assert.notEqual(C.exactKey(a),C.exactKey(b),a+' vs '+b);
 }
 const pantry=[{id:'p',name:'bread flour',status:'On Hand'}];
 assert.equal(C.match('all-purpose flour',pantry).status,'Unknown');
});
test('exact duplicate with conflicting pantry status remains unknown and needs review',()=>{
 const {C}=load(),p=[{id:'a',name:'Garlic',status:'On Hand'},{id:'b',name:'GARLIC',status:'Need to Buy'}];
 assert.equal(C.match('garlic',p).kind,'conflict');
 assert.equal(C.match('garlic',p).status,'Unknown');
});
test('pantry grouping does not mutate, delete, or merge original user records',()=>{
 const {C}=load(),pantry=[{id:'1',name:'Chicken thighs',status:'On Hand',quantity:'1 lb'},{id:'2',name:'shredded chicken',status:'Unknown',quantity:'2 cups'}];
 const before=JSON.stringify(pantry);
 const groups=C.groupPantry(pantry);
 assert.equal(groups.length,1);assert.equal(groups[0].items.length,2);assert.equal(groups[0].exactCount,2);
 assert.equal(JSON.stringify(pantry),before);
});
test('current saved account audit runs read-only and provides family/recipe traceability',()=>{
 const {C}=load();const state=[{id:'r1',name:'Soup',ingredients:'1 chicken Rotisserie chicken; 2 cups water; 3 scallions'}];
 const original=JSON.stringify(state),out=C.audit(state,[{id:'p1',name:'green onions',status:'On Hand'}]);
 assert.equal(out.rows.length,3);assert.equal(out.rows[2].inventoryStatus,'On Hand');
 assert.equal(JSON.stringify(state),original);
 assert.ok(out.families.every(g=>g.recipeNames.length>=1));
});
test('v646 UI exposes read-only family drilldown and original cloud data remains saved via existing engine',()=>{
 const ui=read('kitchen-figma-v647.js'),css=read('kitchen-curation-v646.css');
 assert.match(ui,/Q\.curatedAudit\(state\.recipes/);
 assert.match(ui,/function reviewAudit\(/);
 assert.match(ui,/audited ingredient|Ingredient Audit|ingredient audit/i);
 assert.match(ui,/Download|Export audit JSON/);
 assert.match(ui,/URL\.createObjectURL/);
 assert.match(ui,/function findMissingPantryIdentities/);
 assert.match(ui,/Q\.exactKey\(p\.name\)/);
 assert.match(ui,/confirm\('Add '/);
 assert.match(ui,/save\(\)/);
 assert.doesNotMatch(ui,/state\.recipes\.splice/);
 assert.match(css,/\.lhk-audit-family/);
});
test('v646 scripts and styles are correctly ordered for the existing SPA and service worker',()=>{
 const html=read('index.html'),sw=read('sw.js'),sources=['/kitchen-ingredients-v644.js?v=644','/kitchen-quality-v645.js?v=645','/kitchen-curation-v646.js?v=646','/kitchen-photo-v647.js?v=647','/kitchen-figma-v647.js?v=767'];
 for(const name of sources){assert.ok(html.includes(name));assert.ok(sw.includes(name))}
 for(let i=1;i<sources.length;i++)assert.ok(html.indexOf(sources[i-1])<html.indexOf(sources[i]));
 assert.ok(sw.includes('/kitchen-curation-v646.css?v=646'));
 assert.match(sw,/life-hub-organizations-illustrated-v663/);
});
