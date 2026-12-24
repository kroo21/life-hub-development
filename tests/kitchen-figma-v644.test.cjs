'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(__dirname,'../public'),read=x=>fs.readFileSync(path.join(dir,x),'utf8');
const engine=read('kitchen-ingredients-v644.js'),ui=read('kitchen-figma-v647.js'),css=read('kitchen-figma-v644.css')+'\n'+read('kitchen-quality-v645.css');
const html=read('index.html'),sw=read('sw.js');
function load(){const ctx={window:{},Date,Math,Number,Set,Array,String,Error,console};vm.createContext(ctx);vm.runInContext(engine,ctx,{timeout:3000});return ctx.window.LifeHubKitchenIngredientsV644}
test('hybrid parser retains each raw line and uses review state for uncertain units',()=>{
 const I=load();
 const r=I.parse('8 oz pasta\n3 cloves garlic\n1 cup heavy cream\nFresh basil to taste');
 assert.equal(r.length,4);assert.equal(r[0].quantity,'8');assert.equal(r[0].unit,'oz');
 assert.equal(r[0].name,'pasta');assert.equal(r[1].name,'garlic');
 assert.equal(r[2].name,'heavy cream');assert.equal(r[3].raw,'Fresh basil to taste');
 assert.equal(r[3].confidence,'review');
 assert.equal(I.serialize(r).includes('8 oz pasta'),true);
});
test('legacy semicolon ingredient text is parsed read-only; preserved without mutations',()=>{
 const I=load(),old={id:'recipe-original',name:'Dinner',ingredients:'2 cups rice; 1 tbsp oil; salt to taste'};
 const before=JSON.stringify(old),r=I.names(old);
 assert.equal(r.length,3);assert.equal(r[0],'rice');assert.equal(r[1],'oil');
 assert.equal(JSON.stringify(old),before);
});
test('Pantry matching uses exact normalized names and Unknown as default',()=>{
 const I=load(),pantry=[{name:'Pasta',status:'On Hand'},{name:'Olive oil',status:'Need to Buy'}];
 assert.equal(I.availability('pasta',pantry),'On Hand');
 assert.equal(I.availability('Oil',pantry),'Unknown');
 assert.equal(I.availability('Cream',pantry),'Unknown');
 assert.equal(I.missing({ingredients:'1 cup pasta; 2 tbsp olive oil; 1 cup cream'},pantry).length,2);
});
test('Shopping duplicate protection is case-insensitive and excludes purchased entries',()=>{
 const I=load(),rows=[{name:'Heavy Cream',done:false},{name:'Tomatoes',done:true}];
 assert.equal(I.alreadyOnList('heavy cream',rows),true);
 assert.equal(I.alreadyOnList('tomatoes',rows),false);
});
test('Recipe photo inputs reject scripts, data URIs and unapproved relative links',()=>{
 const I=load();
 assert.equal(I.photoSrc({photo:'javascript:alert(1)'}),'');
 assert.equal(I.photoSrc({photo:'data:image/png;base64,AAA'}),'');
 assert.equal(I.photoSrc({photo:'http://unsecured.example/photo.png'}),'');
 assert.equal(I.photoSrc({photo:'https://example.com/food.png'}),'https://example.com/food.png');
 assert.equal(I.photoSrc({photo:'/api/files/download?key=example'}),'/api/files/download?key=example');
});
test('Library uses actual saved recipe records, dynamic photos and existing persistence',()=>{
 assert.match(ui,/state\.recipes/);assert.match(ui,/data-lhk-recipe/);
 assert.match(ui,/function photoHtml/);assert.match(ui,/I\.photoSrc/);
 assert.match(ui,/r\.favorite=!r\.favorite;save\(\)/);
 assert.match(ui,/settings\(\)\.recipeLayout=recipeLayout;save\(\)/);
 assert.match(ui,/renderKitchenTab=function/);
});
test('Recipe edit wraps existing editor and cloud-aware save, without rebuilding recipes',()=>{
 assert.match(ui,/nativeOpenEditor\(kind,id,defaults\)/);
 assert.match(ui,/nativeSaveHandler\.call\(this,e\)/);
 assert.match(ui,/editorCtx\.obj\.ingredientRows/);
 assert.match(ui,/editorCtx\.obj\.rawIngredients/);
 assert.match(ui,/await storeRecipePhoto\(editorCtx\.obj\)/);
 assert.match(ui,/\/api\/files\/upload/);
 assert.doesNotMatch(ui,/state\.recipes=\[/);
});
test('Drawers include notes, source, unmodified original ingredients, and Pantry/Shopping actions',()=>{
 assert.match(ui,/role="dialog"/);
 assert.match(ui,/Original ingredient measurements/);
 assert.match(ui,/data-lhk-add-selected/);
 assert.match(ui,/Q\.match/);
 assert.match(ui,/r\.instructions/);
 assert.match(ui,/r\.notes/);
 assert.match(css,/#lhk-drawer .lhk-panel/);
 assert.match(css,/@media\(max-width:650px\)/);
});
test('Existing Kitchen navigation and original non-Kitchen routes remain intact',()=>{
 assert.match(html,/function renderKitchen\(\)/);
 assert.match(html,/function renderRecipeDetail\(id\)/);
 assert.match(html,/function openEditor\(kind,id=null,defaults=\{\}\)/);
 assert.match(html,/function saveEditor\(e\)/);
 assert.match(html,/function renderPersonal\(\)/);
 for(const [name,version] of [['kitchen-ingredients-v644.js',644],['kitchen-figma-v644.css',644],['kitchen-quality-v645.js',645],['kitchen-quality-v645.css',645],['kitchen-curation-v646.js',646],['kitchen-curation-v646.css',646],['kitchen-photo-v647.js',647],['kitchen-figma-v647.js',767]]){
   assert.ok(html.includes('/'+name+'?v='+version),name+' not loaded by HTML');
   assert.ok(sw.includes('/'+name+'?v='+version),name+' not pre-cached');
 }
 assert.match(sw,/life-hub-organizations-illustrated-v663/);
});
