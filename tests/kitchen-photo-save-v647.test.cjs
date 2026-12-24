'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(__dirname,'../public'),read=n=>fs.readFileSync(path.join(dir,n),'utf8');
function helper(){
 const ctx={window:{},String,Error};vm.createContext(ctx);
 vm.runInContext(read('kitchen-photo-v647.js'),ctx,{timeout:1000});
 return ctx.window.LifeHubKitchenPhotoV647;
}
test('an existing uploaded R2 photo never requires a new link when editing recipe details',()=>{
 const P=helper();
 const saved='/api/files/download?key=attachments%2Frecipe%2Fabc%2Fimage.webp';
 const recipe={id:'recipe-123',photo:saved,notes:'original',attachments:[{id:'att1',storage:'r2',key:'attachments/recipe/abc/image.webp'}]};
 const before=JSON.stringify(recipe);
 const action=P.intent({original:recipe.photo,enteredUrl:recipe.photo,urlEdited:false});
 assert.equal(action.action,'keep');
 assert.equal(JSON.stringify(recipe),before);
});
test('a recipe without any cover image can be saved without a photo URL or upload',()=>{
 const P=helper();assert.equal(P.intent({original:'',enteredUrl:'',urlEdited:false}).action,'keep');
});
test('an unchanged external HTTPS cover remains attached on ordinary edit',()=>{
 const P=helper(),url='https://example.com/tomato-pasta.jpg';
 assert.equal(P.intent({original:url,enteredUrl:url,urlEdited:false}).action,'keep');
});
test('blank photo URL field in an uploaded image editor is not treated as removal',()=>{
 const P=helper(),url='/api/files/download?key=attachments%2Frecipe%2Fabc%2Fcover.png';
 assert.equal(P.intent({original:url,enteredUrl:'',urlEdited:true}).action,'keep');
});
test('uploading a new valid photo overrides the unchanged old cover without requesting an external URL',()=>{
 const P=helper(),file={name:'new-cover.webp',type:'image/webp',size:11000};
 const result=P.intent({original:'/api/files/download?key=old',enteredUrl:'/api/files/download?key=old',file});
 assert.equal(result.action,'upload');assert.equal(result.file,file);
});
test('a newly entered HTTPS URL is accepted only when user explicitly edited it',()=>{
 const P=helper(),url='https://example.org/updated-cover.png';
 const result=P.intent({original:'/api/files/download?key=old',enteredUrl:url,urlEdited:true});
 assert.equal(result.action,'replace-url');assert.equal(result.url,url);
});
test('invalid image URL is rejected only for an attempted URL replacement',()=>{
 const P=helper();
 assert.equal(P.intent({original:'/api/files/download?key=old',enteredUrl:'http://example.com/a.jpg',urlEdited:false}).action,'keep');
 assert.throws(()=>P.intent({original:'',enteredUrl:'http://example.com/a.jpg',urlEdited:true}),/https:\/\//);
 assert.throws(()=>P.intent({original:'',enteredUrl:'/api/files/download?key=old',urlEdited:true}),/https:\/\//);
});
test('removing a cover requires explicit Remove cover action; no photo is otherwise required',()=>{
 const P=helper(),original='/api/files/download?key=old';
 assert.equal(P.intent({original,remove:true}).action,'remove');
 assert.equal(P.intent({original,enteredUrl:'',urlEdited:false}).action,'keep');
});
test('edited photo save uses intent, preserves native editor persistence, and does not force a URL',()=>{
 const ui=read('kitchen-figma-v647.js');
 assert.match(ui,/const P=window\.LifeHubKitchenPhotoV647/);
 assert.match(ui,/const choice=P\.intent\(/);
 assert.match(ui,/if\(choice\.action==='keep'\)return/);
 // Explicit removal also clears legacy aliases so the saved cover cannot reappear.
 assert.match(ui,/if\(choice\.action==='remove'\)\{obj\.photo='';obj\.imageUrl='';obj\.coverUrl='';return\}/);
 assert.match(ui,/if\(choice\.action==='replace-url'\)\{obj\.photo=choice\.url;return\}/);
 assert.match(ui,/if\(choice\.action==='upload'\)/);
 assert.match(ui,/await storeRecipePhoto\(editorCtx\.obj\)/);
 assert.match(ui,/nativeSaveHandler\.call\(this,e\)/);
 assert.match(ui,/Cover photo \(optional\)/);
 assert.match(ui,/photoUrlEdited=false;recipeDraftRows=null/);
 assert.match(ui,/photoUrlEdited=true;photoUrlDraft=urlInput\.value\.trim\(\)/);
 assert.doesNotMatch(ui,/else if\(photoUrlDraft\)\{\s*if\(!\/\^https/);
 assert.doesNotMatch(ui,/photoUrlDraft===''&&\/\^https/);
});
test('new optional-photo script is loaded before the active recipe editor, with fresh cache',()=>{
 const html=read('index.html'),sw=read('sw.js'),a='/kitchen-photo-v647.js?v=647',b='/kitchen-figma-v647.js?v=767';
 for(const file of [a,b]){assert.ok(html.includes(file));assert.ok(sw.includes(file))}
 assert.ok(html.indexOf(a)<html.indexOf(b));
 assert.ok(!html.includes('<script src="/kitchen-figma-v646.js?v=646"></script>'));
 assert.match(sw,/life-hub-organizations-illustrated-v663/);
});
