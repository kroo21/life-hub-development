'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(__dirname,'../public'),read=x=>fs.readFileSync(path.join(dir,x),'utf8');
function load(){
 const ctx={window:{},Date,Math,Number,String,Set,Map,Array,Error,console};
 vm.createContext(ctx);
 vm.runInContext(read('kitchen-ingredients-v644.js'),ctx,{timeout:3000});
 vm.runInContext(read('kitchen-quality-v645.js'),ctx,{timeout:3000});
 return ctx.window.LifeHubKitchenQualityV645;
}
const ui=read('kitchen-figma-v647.js'),css=read('kitchen-quality-v645.css'),html=read('index.html'),sw=read('sw.js');
test('seven pipe-delimited Chicken Pho steps render independently, without altering original text',()=>{
 const Q=load();
 const original='Step 1: Shred all chicken/meat off the rotisserie chicken and set the chicken aside. | Step 2: Toast all pho spices in a dry skillet. Use a premade pho spice kit or the individual spices. | Step 3: In the same skillet, toast the onion and ginger until charred. | Step 4: Add chicken carcass, charred onion and ginger, rock sugar, chicken drippings, and water to a pot. | Step 5: When simmering is complete, remove the bones. | Step 6: Season the broth to taste with chicken bouillon. | Step 7: Assemble bowls with pho noodles, shredded chicken, chopped scallion, and chopped cilantro.';
 const result=Q.instructions(original);
 assert.equal(result.length,7);
 for(let i=0;i<7;i++){assert.equal(result[i].number,i+1);assert.ok(result[i].text.length>10);assert.ok(!result[i].text.includes('| Step'))}
 assert.match(result[6].text,/shredded chicken/);
 assert.match(original,/\| Step 7/,'source stays untouched');
});
test('ordinary paragraphs and already numbered lines are not split at sentence periods',()=>{
 const Q=load();
 const p=Q.instructions('Cook the pasta. Reserve water. Finish with basil.');
 assert.equal(p.length,1);
 const numbered=Q.instructions('1. Preheat oven\n2. Roast vegetables\n3. Serve');
 assert.equal(numbered.length,3);assert.equal(numbered[1].text,'Roast vegetables');
});
test('ingredient capitalization and common plurals consolidate safely',()=>{
 const Q=load();
 assert.equal(Q.exactKey('TOMATOES'),Q.exactKey('tomato'));
 assert.equal(Q.exactKey('GARLIC'),Q.exactKey('garlic'));
 const pantry=[{id:'p1',name:'Tomato',status:'On Hand'},{id:'p2',name:'tomatoes',status:'On Hand'}];
 const m=Q.match('TOMATOES',pantry);
 assert.equal(m.kind,'exact');assert.equal(m.status,'On Hand');
 assert.equal(Q.groupPantry(pantry).length,1);
});
test('chicken thighs and shredded chicken group together but are NOT silently interchangeable',()=>{
 const Q=load(),pantry=[{id:'ch1',name:'Chicken thighs',status:'On Hand'}];
 assert.equal(Q.canonicalKey('Shredded Chicken'),Q.canonicalKey('Chicken Thighs'));
 assert.notEqual(Q.exactKey('Shredded Chicken'),Q.exactKey('Chicken Thighs'));
 const m=Q.match('shredded chicken',pantry);
 assert.equal(m.kind,'suggested');assert.equal(m.status,'Unknown');
 assert.equal(m.candidates[0].id,'ch1');
 const userConfirmed=Q.match('shredded chicken',pantry,{[Q.exactKey('shredded chicken')]:'ch1'});
 assert.equal(userConfirmed.kind,'confirmed');assert.equal(userConfirmed.status,'On Hand');
 assert.equal(pantry[0].name,'Chicken thighs');
});
test('chicken broth, chicken thighs, garlic powder and garlic remain separate food families',()=>{
 const Q=load();
 assert.notEqual(Q.canonicalKey('chicken broth'),Q.canonicalKey('shredded chicken'));
 assert.notEqual(Q.canonicalKey('garlic powder'),Q.canonicalKey('garlic'));
 assert.notEqual(Q.canonicalKey('tomato sauce'),Q.canonicalKey('tomatoes'));
});
test('conflicting duplicate statuses never imply On Hand automatically',()=>{
 const Q=load(),pantry=[{id:'a',name:'garlic',status:'On Hand'},{id:'b',name:'GARLIC',status:'Need to Buy'}];
 const result=Q.match('Garlic',pantry);
 assert.equal(result.kind,'conflict');assert.equal(result.status,'Unknown');
});
test('shredded chicken preparation note is suggested only if instructions do not already mention shredding',()=>{
 const Q=load(),rows=[{name:'2 cups shredded chicken'}];
 const missing=Q.preparationHints(rows,'Add chicken and simmer in broth');
 assert.equal(missing.length,1);assert.match(missing[0].text,/Shred the chicken/);
 const already=Q.preparationHints(rows,'Shred all the rotisserie chicken first.');
 assert.equal(already.length,0);
});
test('shopping names dedupe punctuation/case but do not merge different cuts',()=>{
 const Q=load(),list=[{id:'s1',name:'TOMATOES',done:false},{id:'s2',name:'Chicken thighs',done:false}];
 assert.equal(Q.alreadyOnShoppingList('Tomato',list),true);
 assert.equal(Q.alreadyOnShoppingList('shredded chicken',list),false);
});
test('photo is constrained to its drawer image container, never positioned over the entire panel',()=>{
 assert.match(css,/#lhk-drawer \.lhk-photo\{position:relative!important/);
 assert.match(css,/#lhk-drawer \.lhk-photo img\{position:absolute!important;inset:0!important/);
 assert.match(css,/\.lhk-cover-large \.lhk-photo\{height:230px!important/);
 assert.match(css,/\.lhk-panel-content\{position:relative;overflow-y:auto!important/);
});
test('user controls clearly distinguish inventory, shopping and pending ingredient match review',()=>{
 assert.match(ui,/Select to buy/);
 assert.match(ui,/I have this/);
 assert.match(ui,/Review pantry match/);
 assert.match(ui,/data-lhk-stock/);
 assert.match(ui,/Bought → On Hand/);
 assert.match(ui,/settings\(\)\.ingredientMatches/);
 assert.match(ui,/Q\.groupPantry/);
 assert.match(ui,/data-lhk-selected-count/);
 assert.match(ui,/data-lhk-add-selected/);
 assert.match(ui,/original ingredient names and instructions will not change/i);
});
test('original recipes and recipe IDs remain intact: no destructive bulk ingredient migrations',()=>{
 assert.match(ui,/state\.recipes/);
 assert.match(ui,/state\.pantry\.push/);
 assert.match(ui,/save\(\)/);
 assert.doesNotMatch(ui,/state\.recipes\s*=\s*\[/);
 assert.doesNotMatch(ui,/state\.pantry\s*=\s*\[/);
 assert.doesNotMatch(ui,/state\.recipes\.splice/);
 assert.match(ui,/Q\.instructions\(r\.instructions/);
 assert.match(ui,/Original instruction text/);
 assert.match(ui,/Q\.preparationHints/);
});
test('v645 assets are loaded in correct dependency order and are precached',()=>{
 const order=['/kitchen-ingredients-v644.js?v=644','/kitchen-quality-v645.js?v=645','/kitchen-curation-v646.js?v=646','/kitchen-photo-v647.js?v=647','/kitchen-figma-v647.js?v=767'];
 for(const src of order){assert.ok(html.includes(src));assert.ok(sw.includes(src))}
 assert.ok(html.indexOf(order[0])<html.indexOf(order[1]));
 assert.ok(html.indexOf(order[1])<html.indexOf(order[2]));
 assert.ok(html.includes('/kitchen-quality-v645.css?v=645'));
 assert.ok(sw.includes('/kitchen-quality-v645.css?v=645'));
 assert.match(sw,/life-hub-organizations-illustrated-v663/);
});
