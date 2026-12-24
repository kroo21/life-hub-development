const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../public',p),'utf8');
const js=read('kitchen-figma-v647.js');
const css=read('kitchen-direct-v720.css');
test('v720 scripts parse and versioned assets are loaded and cached',()=>{
 for(const name of ['kitchen-figma-v647.js','personal-universal-editor-v642.js','global-direct-edit-v718.js','sw.js'])new vm.Script(read(name));
 const html=read('index.html'),sw=read('sw.js');
 for(const asset of ['kitchen-figma-v647.js?v=767','personal-universal-editor-v642.js?v=720','global-direct-edit-v718.js?v=778','kitchen-direct-v720.css?v=720']){
  assert.ok(html.includes('/'+asset),asset+' missing from document');assert.ok(sw.includes('/'+asset),asset+' missing from cache');
 }
});
test('native recipe controls remain connected and photo section precedes summary and cards',()=>{
 assert.match(js,/function arrangeKitchenRecord\(kind,back,fields,id\)/);
 assert.match(js,/controls\.querySelector\('#lhk-photo-file'\)\?\.click\(\)/);
 assert.match(js,/fields\.append\(cover\)/);assert.match(js,/fields\.append\(tiles,grid\)/);
 assert.match(js,/arrangeKitchenRecord\(kind,back,fields,id\);\s*updateEditorPhotoPreview\(\);\s*editorStartSnapshot=recipeEditorSnapshot\(\)/);
 assert.match(js,/if\(smart\)edit\.append\(smart\)/);
 assert.match(js,/ing\.append\(reading\)[^]*ing\.append\(edit,pantry\)/);
 assert.match(js,/attachments\.append\(files\)/);
 assert.match(js,/nativeSaveHandler\.call\(this,e\)/);
 assert.match(js,/obj\.photo='';obj\.imageUrl='';obj\.coverUrl=''/);
 assert.match(js,/openEditor\('recipe',id\)/);assert.match(js,/openIngredientReview\(id,showPantry=false\)/);
 assert.match(read('global-direct-edit-v718.js'),/\['recipe','pantry','shopping'\]\.includes\(kind\)/);
});
test('photo intent retains private uploads until an explicit change',()=>{
 const ctx=vm.createContext({});new vm.Script(read('kitchen-photo-v647.js')).runInContext(ctx);
 const f=ctx.LifeHubKitchenPhotoV647.intent;
 const original='/api/files/download?key=attachments%2Fprivate%2Frecipe.jpg';
 assert.equal(f({original}).action,'keep');assert.equal(f({original,urlEdited:true,enteredUrl:''}).action,'keep');
 assert.equal(f({original,remove:true}).action,'remove');assert.equal(f({original,urlEdited:true,enteredUrl:'https://example.org/meal.jpg'}).action,'replace-url');
 assert.throws(()=>f({original,urlEdited:true,enteredUrl:'javascript:alert(1)'}));
});
test('mobile layout stacks cover and cards; save remains outside scrolling body',()=>{
 assert.match(css,/@media\(max-width:700px\)/);assert.match(css,/\.lhk-cover-editor\{grid-template-columns:1fr\}/);
 assert.match(css,/\.lhk720-grid\{grid-template-columns:1fr\}/);
 assert.match(css,/#editorForm>\.row\.between\{/);
 assert.match(css,/object-fit:cover/);
});
