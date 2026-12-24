/* Life Hub Kitchen v644 — Figma Recipes library / drawers / Pantry.
 * This is a presentation and interaction layer over existing Life Hub state,
 * cloud save, R2 uploads and original recipe IDs.
 */
(function(){
'use strict';
if(window.__lifeHubKitchenV644||typeof renderKitchen!=='function'||typeof openEditor!=='function')return;
window.__lifeHubKitchenV644=true;
const I=window.LifeHubKitchenIngredientsV644;
const nativeOpenEditor=openEditor;
const nativeSaveHandler=document.getElementById('editorForm')?.onsubmit;
// The original form handler remains authoritative for add, edit, delete and sync.
const escH=s=>esc(String(s??''));
const settings=()=>{state.settings=state.settings||{};state.settings.kitchen=state.settings.kitchen||{};return state.settings.kitchen};
const theme=()=>{const a=state.settings?.personalAppearance?.accent;return /^#[0-9a-f]{6}$/i.test(a||'')?a:'#8d72b2'};
let recipeSearch='',pantrySearch='',pantryFilter='all',listSort='name',drawerReturn=null,recipeDraftRows=null,photoFile=null,photoRemove=false,photoUrlDraft='',photoObjectUrl=null,editorStartIngredients='',recipeEditorBusy=false,editorStartSnapshot='';
function photo(r){return I.photoSrc(r)}
function photoHtml(r,small=false){
 const src=photo(r),label=escH(r?.name||'Recipe');
 return '<div class="lhk-photo '+(small?'lhk-photo-sm':'')+'">'+
   '<div class="lhk-photo-fallback"><span>✿</span><small>YOUR RECIPE</small></div>'+
   (src?'<img alt="'+label+'" loading="lazy" src="'+escH(src)+'">':'')+'</div>';
}
function hookPhotos(root=document){
 root.querySelectorAll('.lhk-photo img').forEach(img=>{
  if(img.dataset.lhkReady)return;img.dataset.lhkReady='1';
  img.addEventListener('error',()=>{img.remove()});
 });
}
function syncBodyTheme(){const body=document.getElementById('spaceBody');if(body){body.classList.add('lhk-v644');body.style.setProperty('--lhk-accent',theme());body.style.setProperty('--lhk-photo-ratio',settings().ratio==='1/1'?'1 / 1':'4 / 3')}}
function tabButton(id,label){return '<button type="button" data-lhk-tab="'+id+'" class="'+(kitchenTab===id?'active':'')+'">'+label+'</button>'}
renderKitchen=function(){
 const body=document.getElementById('spaceBody');if(!body)return;
 syncBodyTheme();
 body.innerHTML='<div class="lhk-shell"><header class="lhk-heading"><div><div class="lhk-kicker">PERSONAL / KITCHEN</div>'+
  '<h2>'+escH(kitchenTab==='recipes'?'My Recipe Book':kitchenTab==='pantry'?'Pantry':kitchenTab==='shopping'?'Shopping List':'What Can I Make?')+'</h2>'+
  '<p>'+escH(kitchenTab==='recipes'?'Everything you love to cook, all in one place.':kitchenTab==='pantry'?'See what you have and what you still need.':kitchenTab==='shopping'?'The missing ingredients are one list away.':'Cook with what is already in your kitchen.')+'</p></div>'+
  '<button type="button" class="lhk-add" data-lhk-add="'+escH(kitchenTab)+'">＋ '+(kitchenTab==='recipes'?'Add recipe':kitchenTab==='pantry'?'Pantry item':kitchenTab==='shopping'?'Shopping item':'Recipe')+'</button></header>'+
  '<nav class="lhk-tabs" aria-label="My Kitchen sections">'+
  tabButton('recipes','Recipes')+tabButton('pantry','Pantry')+tabButton('shopping','Shopping List')+tabButton('make','What Can I Make?')+
  '</nav><main id="kitchenBody" class="lhk-body"></main></div>';
 body.querySelectorAll('[data-lhk-tab]').forEach(b=>b.onclick=()=>{kitchenTab=b.dataset.lhkTab;closeDrawer();renderKitchen()});
 body.querySelector('[data-lhk-add]').onclick=()=>openEditor(kitchenTab==='recipes'?'recipe':kitchenTab==='pantry'?'pantry':kitchenTab==='shopping'?'shopping':'recipe');
 renderKitchenTab();bindCommon();
};
function filterRecipes(){
 let out=[...(state.recipes||[])],q=I.normalize(recipeSearch);
 if(q)out=out.filter(r=>I.normalize([r.name,r.category,r.subcategory,r.cuisine,r.ingredients,r.creator].join(' ')).includes(q));
 if(recipeView==='favorites')out=out.filter(x=>x.favorite);
 else if(recipeView==='tried')out=out.filter(x=>x.tried);
 else if(recipeView==='want')out=out.filter(x=>!x.tried);
 else if(recipeView.startsWith('cat:'))out=out.filter(x=>x.category===recipeView.slice(4));
 if(listSort==='time')out.sort((a,b)=>(parseFloat(a.prepTime)||999)-(parseFloat(b.prepTime)||999));
 else if(listSort==='recent')out.reverse();
 else out.sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')));
 return out;
}
function recipeCard(r){
 return '<article class="lhk-recipe-card" data-lhk-recipe="'+escH(r.id)+'" tabindex="0" role="button" aria-label="Open '+escH(r.name)+'">'+
   photoHtml(r)+'<div class="lhk-recipe-meta"><div class="lhk-recipe-category"><span>'+escH(r.category||'Recipe')+'</span>'+
   '<button type="button" class="lhk-heart '+(r.favorite?'on':'')+'" aria-label="'+(r.favorite?'Remove favorite':'Add favorite')+'" aria-pressed="'+!!r.favorite+'" data-lhk-fav="'+escH(r.id)+'">'+(r.favorite?'♥':'♡')+'</button></div>'+
   '<strong>'+escH(r.name||'Untitled recipe')+'</strong>'+(settings().showPrep!==false?'<small>◷ '+escH(r.prepTime||'Time not set')+'</small>':'')+'</div></article>';
}
function recipeRow(r){
 return '<article class="lhk-recipe-row" role="button" tabindex="0" data-lhk-recipe="'+escH(r.id)+'">'+photoHtml(r,true)+
  '<div class="lhk-recipe-row-title"><strong>'+escH(r.name||'Untitled')+'</strong><small>'+escH(r.category||'Recipe')+' · '+escH(r.prepTime||'Time not set')+'</small></div>'+
  '<span class="lhk-status">'+(r.tried?'Tried':'Want to Try')+'</span><button type="button" data-lhk-fav="'+escH(r.id)+'" class="lhk-heart '+(r.favorite?'on':'')+'">'+(r.favorite?'♥':'♡')+'</button><span aria-hidden="true">›</span></article>';
}
function recipeBoard(list){
 const grouped=new Map();
 for(const r of list){const k=r.category||'Other';if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(r)}
 return '<div class="lhk-board">'+[...grouped].sort((a,b)=>a[0].localeCompare(b[0])).map(([name,items])=>
  '<section class="lhk-board-column"><h3>'+escH(name)+' <span>'+items.length+'</span></h3>'+
  items.map(r=>'<div class="lhk-board-item" data-lhk-recipe="'+escH(r.id)+'" tabindex="0" role="button">'+photoHtml(r,true)+'<div><strong>'+escH(r.name)+'</strong><small>'+escH(r.prepTime||'')+'</small></div></div>').join('')+'</section>').join('')+'</div>';
}
function drawRecipeResults(){
 const root=document.getElementById('lhk-recipe-results');if(!root)return;
 const list=filterRecipes(),layout=recipeLayout||'gallery';
 root.innerHTML='<div class="lhk-results-heading"><strong>'+escH(recipeView==='favorites'?'Favorites':recipeView==='want'?'Want to Try':recipeView==='tried'?'Tried':recipeView.startsWith('cat:')?recipeView.slice(4):'All recipes')+'</strong><span>'+list.length+' recipes</span></div>'+
 (list.length?layout==='list'?'<div class="lhk-list">'+list.map(recipeRow).join('')+'</div>':
   layout==='board'?recipeBoard(list):
   '<div class="lhk-gallery '+(settings().density==='compact'?'compact':'')+'">'+list.map(recipeCard).join('')+'</div>':
   '<div class="lhk-empty">No recipes found. Try another filter or add a recipe.</div>');
 root.querySelectorAll('[data-lhk-recipe]').forEach(b=>{
  b.onclick=e=>{if(e.target.closest('[data-lhk-fav]'))return;openDetails(b.dataset.lhkRecipe)};
  b.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&!e.target.closest('button')){e.preventDefault();openDetails(b.dataset.lhkRecipe)}};
 });
 root.querySelectorAll('[data-lhk-fav]').forEach(b=>b.onclick=e=>{e.stopPropagation();const r=state.recipes.find(x=>String(x.id)===b.dataset.lhkFav);if(r){r.favorite=!r.favorite;save();drawRecipeResults()}});
 hookPhotos(root);
}
function renderRecipeLibrary(){
 const el=document.getElementById('kitchenBody');if(!el)return;
 const categories=[...new Set((state.recipes||[]).map(x=>x.category).filter(Boolean))].sort();
 const layout=recipeLayout||'gallery',opts=[['all','All recipes'],['favorites','Favorites'],['want','Want to Try'],['tried','Tried']];
 const categoriesHtml=categories.map(c=>'<option value="cat:'+escH(c)+'" '+(recipeView==='cat:'+c?'selected':'')+'>'+escH(c)+'</option>').join('');
 el.innerHTML='<div class="lhk-toolbar"><label class="lhk-search-wrap"><span aria-hidden="true">⌕</span><input id="lhk-search" type="search" placeholder="Search recipes, ingredients, cuisine..." value="'+escH(recipeSearch)+'" aria-label="Search recipes"></label>'+
  '<button type="button" id="lhk-appearance" class="lhk-outline">⚙ Appearance</button>'+
  '<select id="lhk-sort" aria-label="Sort recipes"><option value="name">Sort: A–Z</option><option value="recent">Newest first</option><option value="time">Prep time</option></select></div>'+
  '<div class="lhk-filters">'+opts.map(([k,l])=>'<button type="button" data-lhk-filter="'+k+'" class="'+(recipeView===k?'active':'')+'">'+l+'</button>').join('')+
  '<select id="lhk-category-filter" aria-label="Filter by category"><option value="all">By Category</option>'+categoriesHtml+'</select></div>'+
  '<div class="lhk-inline-layout"><span>Layout</span>'+['gallery','list','board'].map(k=>'<button type="button" data-lhk-layout="'+k+'" class="'+(layout===k?'active':'')+'">'+k[0].toUpperCase()+k.slice(1)+'</button>').join('')+'</div>'+
  '<div id="lhk-recipe-results"></div>';
 el.querySelector('#lhk-search').oninput=e=>{recipeSearch=e.target.value;drawRecipeResults()};
 el.querySelector('#lhk-sort').value=listSort;
 el.querySelector('#lhk-sort').onchange=e=>{listSort=e.target.value;drawRecipeResults()};
 el.querySelectorAll('[data-lhk-filter]').forEach(b=>b.onclick=()=>{recipeView=b.dataset.lhkFilter;settings().recipeView=recipeView;save();renderRecipeLibrary()});
 el.querySelector('#lhk-category-filter').onchange=e=>{recipeView=e.target.value;settings().recipeView=recipeView;save();renderRecipeLibrary()};
 el.querySelectorAll('[data-lhk-layout]').forEach(b=>b.onclick=()=>{recipeLayout=b.dataset.lhkLayout;settings().recipeLayout=recipeLayout;save();renderRecipeLibrary()});
 el.querySelector('#lhk-appearance').onclick=showAppearance;
 drawRecipeResults();
}
function pantryBadge(status){return '<span class="lhk-pantry-badge '+(status==='On Hand'?'good':status==='Need to Buy'?'warn':'')+'">'+escH(status||'Unknown')+'</span>'}
function renderPantry(){
 const root=document.getElementById('kitchenBody'),rows=state.pantry||[];
 root.innerHTML='<div class="lhk-toolbar"><label class="lhk-search-wrap"><span>⌕</span><input type="search" id="lhk-pantry-search" value="'+escH(pantrySearch)+'" placeholder="Search pantry ingredients..."></label>'+
  '<button class="lhk-outline" id="lhk-sync-pantry" type="button">↻ Sync recipe ingredients</button></div>'+
  '<div class="lhk-filters">'+['all','On Hand','Low','Need to Buy','Unknown'].map(v=>'<button type="button" data-lhk-pantry-filter="'+escH(v)+'" class="'+(pantryFilter===v?'active':'')+'">'+(v==='all'?'All':v)+'</button>').join('')+'</div>'+
  '<div class="lhk-metrics">'+[['INGREDIENTS',rows.length],['ON HAND',rows.filter(x=>x.status==='On Hand').length],['NEED TO BUY',rows.filter(x=>x.status==='Need to Buy').length],['UNKNOWN',rows.filter(x=>x.status==='Unknown').length]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>'+
  '<section class="lhk-surface"><h3>Your ingredients</h3><p>Ingredients from recipes start as Unknown until you confirm what you have.</p><div id="lhk-pantry-rows"></div></section>';
 root.querySelector('#lhk-sync-pantry').onclick=()=>{const n=syncPantryFromRecipes(state);save();renderPantry();toast(n?('Added '+n+' ingredients'):'Pantry already synced')};
 root.querySelector('#lhk-pantry-search').oninput=e=>{pantrySearch=e.target.value;drawPantryRows()};
 root.querySelectorAll('[data-lhk-pantry-filter]').forEach(b=>b.onclick=()=>{pantryFilter=b.dataset.lhkPantryFilter;renderPantry()});
 drawPantryRows();
}
function drawPantryRows(){
 const root=document.getElementById('lhk-pantry-rows');if(!root)return;
 const rows=(state.pantry||[]).filter(x=>(pantryFilter==='all'||x.status===pantryFilter)&&I.normalize(x.name).includes(I.normalize(pantrySearch))).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')));
 root.innerHTML=rows.map(x=>'<div class="lhk-basic-row"><div><strong>'+escH(x.name)+'</strong><small>Used in '+recipeUsageCount(x.name)+' recipes'+(x.autoAdded?' · From recipes':'')+'</small></div>'+
  pantryBadge(x.status)+'<button type="button" class="lhk-outline" data-lhk-edit-pantry="'+escH(x.id)+'">Edit</button></div>').join('')||'<div class="lhk-empty">No ingredients match this view.</div>';
 root.querySelectorAll('[data-lhk-edit-pantry]').forEach(b=>b.onclick=()=>openEditor('pantry',b.dataset.lhkEditPantry));
}
function renderShopping(){
 const root=document.getElementById('kitchenBody');
 root.innerHTML='<section class="lhk-surface"><h3>Shopping essentials</h3><p>Check off purchased ingredients. Each item stays connected to your saved list.</p><div id="lhk-shopping-list">'+
  (state.shopping||[]).map(x=>'<div class="lhk-basic-row"><label><input type="checkbox" data-lhk-shop-check="'+escH(x.id)+'" '+(x.done?'checked':'')+'><span '+(x.done?'class="lhk-done"':'')+'>'+escH(x.name)+'</span></label><small>'+escH(x.quantity||'')+'</small><button type="button" class="lhk-outline" data-lhk-edit-shop="'+escH(x.id)+'">Edit</button></div>').join('')+
  '</div></section>';
 if(!state.shopping.length)root.querySelector('#lhk-shopping-list').innerHTML='<div class="lhk-empty">Your shopping list is clear.</div>';
 root.querySelectorAll('[data-lhk-shop-check]').forEach(b=>b.onchange=()=>{const x=state.shopping.find(v=>String(v.id)===b.dataset.lhkShopCheck);if(x){x.done=b.checked;save();renderShopping()}});
 root.querySelectorAll('[data-lhk-edit-shop]').forEach(b=>b.onclick=()=>openEditor('shopping',b.dataset.lhkEditShop));
}
function renderMake(){
 const root=document.getElementById('kitchenBody'),pantry=state.pantry||[],verified=pantry.filter(x=>x.status==='On Hand');
 const scores=(state.recipes||[]).map(r=>{const names=I.names(r),have=names.filter(n=>I.availability(n,pantry)==='On Hand').length;return {r,have,total:names.length,pct:names.length?Math.round(have/names.length*100):0}}).sort((a,b)=>b.pct-a.pct||String(a.r.name).localeCompare(String(b.r.name)));
 root.innerHTML='<section class="lhk-surface lhk-ready"><h3>You already have the ingredients for something good.</h3><p>Suggestions use only ingredients you explicitly marked On Hand. Unknown ingredients are not assumed available.</p>'+
  '<strong>'+verified.length+' ingredients On Hand · '+scores.length+' recipes analyzed</strong></section>'+
  (verified.length?'<div class="lhk-make-grid">'+scores.slice(0,24).map(x=>'<article class="lhk-make-card">'+photoHtml(x.r,true)+'<div><strong>'+escH(x.r.name)+'</strong><small>'+x.have+' of '+x.total+' ingredients matched</small>'+
  '<div class="lhk-progress"><span style="width:'+x.pct+'%"></span></div><div class="lhk-make-actions"><span>'+x.pct+'% ready</span><button class="lhk-outline" data-lhk-make-recipe="'+escH(x.r.id)+'">Open recipe</button></div></div></article>').join('')+'</div>':
  '<div class="lhk-empty">Mark ingredients On Hand in Pantry to see recipe matches.</div>');
 root.querySelectorAll('[data-lhk-make-recipe]').forEach(b=>b.onclick=()=>openDetails(b.dataset.lhkMakeRecipe));
 hookPhotos(root);
}
renderKitchenTab=function(){
 if(kitchenTab==='recipes')renderRecipeLibrary();
 else if(kitchenTab==='pantry')renderPantry();
 else if(kitchenTab==='shopping')renderShopping();
 else renderMake();
};
function createDrawer(title,kicker,body,footer){
 closeDrawer();
 drawerReturn=document.activeElement;
 const layer=document.createElement('div');layer.id='lhk-drawer';layer.className='lhk-drawer';
 layer.innerHTML='<div class="lhk-scrim" data-lhk-close></div><section class="lhk-panel" role="dialog" aria-modal="true" aria-labelledby="lhk-panel-title" tabindex="-1">'+
  '<header><div class="lhk-panel-top"><span>'+escH(kicker)+'</span><button data-lhk-close type="button" aria-label="Close panel">×</button></div><h2 id="lhk-panel-title">'+escH(title)+'</h2></header>'+
  '<div class="lhk-panel-content">'+body+'</div><footer>'+footer+'</footer></section>';
 document.body.appendChild(layer);
 layer.querySelectorAll('[data-lhk-close]').forEach(b=>b.onclick=closeDrawer);
 layer.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeDrawer()}});
 layer.querySelector('.lhk-panel').focus();
 hookPhotos(layer);
 return layer;
}
function closeDrawer(){
 document.getElementById('lhk-drawer')?.remove();
 if(drawerReturn?.isConnected)drawerReturn.focus();
 drawerReturn=null;
}
function addToShopping(name,quantity){
 if(!name||I.alreadyOnList(name,state.shopping))return false;
 state.shopping.push(defaultEntity('shopping',{name,quantity:quantity||''}));return true;
}
function openDetails(id){
 const r=(state.recipes||[]).find(x=>String(x.id)===String(id));if(!r)return;
 const rows=Array.isArray(r.ingredientRows)&&r.ingredientRows.length?r.ingredientRows:I.parse(r.ingredients||'');
 const ingredients=rows.map((x,i)=>{
  const name=x.name||x.raw||'',status=I.availability(name,state.pantry),chosen=status!=='On Hand';
  return '<label class="lhk-ingredient-line"><input type="checkbox" data-lhk-ingredient="'+i+'" '+(chosen?'checked':'')+'>'+
  '<span><strong>'+escH(I.serialize([x]))+'</strong><small>'+escH(status)+'</small></span>'+pantryBadge(status)+'</label>';
 }).join('');
 const instructions=String(r.instructions||'').split(/\n+/).filter(Boolean).map((s,i)=>'<div class="lhk-instruction"><span>'+String(i+1)+'</span><p>'+escH(s)+'</p></div>').join('')||'<p>No instructions added.</p>';
 const src=I.photoSrc(r),cover='<div class="lhk-cover-large">'+photoHtml(r)+'</div>';
 const external=/^https:\/\//i.test(r.link||'')?'<a href="'+escH(r.link)+'" target="_blank" rel="noopener noreferrer" class="lhk-outline">Original ↗</a>':'';
 const body=cover+'<div class="lhk-recipe-tags"><span>'+escH(r.category||'Recipe')+'</span><span>◷ '+escH(r.prepTime||'Time not set')+'</span><span>♧ '+escH(r.servings||'—')+' servings</span></div>'+
 '<div class="lhk-recipe-quick"><button type="button" data-lhk-detail-fav class="lhk-outline">'+(r.favorite?'♥ Favorite':'♡ Favorite')+'</button>'+
 '<button type="button" data-lhk-detail-tried class="lhk-outline">'+(r.tried?'✓ Tried':'Want to Try')+'</button>'+external+'</div>'+
 '<section class="lhk-detail-section"><h3>Ingredients <small>'+rows.length+' ingredients</small></h3><p>Select ingredients you need for your shopping list.</p>'+
 (ingredients||'<p>No ingredients added yet.</p>')+
 '<button type="button" class="lhk-add-shopping" data-lhk-add-selected>＋ Add selected to Shopping List</button>'+
 '<details><summary>Original ingredient measurements</summary><p class="lhk-raw">'+escH(r.rawIngredients||r.ingredients||'')+'</p></details></section>'+
 '<section class="lhk-detail-section"><h3>Instructions</h3>'+instructions+'</section>'+
 (r.notes?'<section class="lhk-detail-section"><h3>My notes</h3><p class="lhk-raw">'+escH(r.notes)+'</p></section>':'')+
 (r.equipment||r.creator||r.cuisine?'<section class="lhk-detail-section"><h3>More details</h3><p>'+escH([r.cuisine,r.equipment,r.creator].filter(Boolean).join(' · '))+'</p></section>':'');
 const pane=createDrawer(r.name,'MY KITCHEN / RECIPE DETAILS',body,
  '<button class="lhk-outline" type="button" data-lhk-close>Close</button><button class="lhk-add" type="button" data-lhk-edit-recipe>✎ Edit recipe</button>');
 pane.querySelector('[data-lhk-detail-fav]').onclick=()=>{r.favorite=!r.favorite;save();openDetails(id);drawRecipeResults()};
 pane.querySelector('[data-lhk-detail-tried]').onclick=()=>{r.tried=!r.tried;save();openDetails(id);drawRecipeResults()};
 pane.querySelector('[data-lhk-add-selected]').onclick=()=>{
  const picked=[...pane.querySelectorAll('[data-lhk-ingredient]:checked')].map(input=>rows[Number(input.dataset.lhkIngredient)]).filter(Boolean);
  let n=0;for(const item of picked){if(addToShopping(item.name||item.raw,I.serialize([item]).replace(item.name||'','').trim()))n++}
  if(n){save();toast('Added '+n+' items to Shopping List')}else toast('Selected items already on your list');
 };
 pane.querySelector('[data-lhk-edit-recipe]').onclick=()=>{closeDrawer();openEditor('recipe',id)};
}
renderRecipeDetail=function(id){openDetails(id)};
function showAppearance(){
 const old={density:settings().density||'comfortable',showPrep:settings().showPrep!==false,ratio:settings().ratio||'4/3',layout:recipeLayout};
 const draft={...old};
 const pane=createDrawer('Recipe appearance','MY KITCHEN / APPEARANCE',
 '<section class="lhk-detail-section"><h3>Gallery layout</h3><p>Change the view without changing your recipes.</p>'+
 '<div class="lhk-appearance-choices">'+['gallery','list','board'].map(x=>'<button type="button" data-lhk-appear-layout="'+x+'" class="'+(draft.layout===x?'active':'')+'">'+x[0].toUpperCase()+x.slice(1)+'</button>').join('')+'</div></section>'+
 '<section class="lhk-detail-section"><h3>Card density</h3><select id="lhk-density"><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select>'+
 '<h3>Photo crop</h3><select id="lhk-ratio"><option value="4/3">4:3 photography</option><option value="1/1">Square</option></select>'+
 '<label class="lhk-setting"><span>Show preparation time</span><input id="lhk-show-prep" type="checkbox"></label></section>'+
 '<p class="lhk-muted">These preferences apply to your Kitchen only. They save with your existing Life Hub account.</p>',
 '<button class="lhk-outline" data-lhk-close type="button">Cancel</button><button class="lhk-add" type="button" data-lhk-save-appearance>Save appearance</button>');
 pane.querySelector('#lhk-density').value=draft.density;pane.querySelector('#lhk-ratio').value=draft.ratio;
 pane.querySelector('#lhk-show-prep').checked=draft.showPrep;
 pane.querySelectorAll('[data-lhk-appear-layout]').forEach(b=>b.onclick=()=>{draft.layout=b.dataset.lhkAppearLayout;pane.querySelectorAll('[data-lhk-appear-layout]').forEach(n=>n.classList.toggle('active',n===b))});
 pane.querySelector('[data-lhk-save-appearance]').onclick=()=>{
  draft.density=pane.querySelector('#lhk-density').value;draft.ratio=pane.querySelector('#lhk-ratio').value;draft.showPrep=pane.querySelector('#lhk-show-prep').checked;
  Object.assign(settings(),{density:draft.density,ratio:draft.ratio,showPrep:draft.showPrep,recipeLayout:draft.layout});
  recipeLayout=draft.layout;save();closeDrawer();renderRecipeLibrary();toast('Kitchen appearance saved');
 };
}
function photoPreviewValue(){return photoFile?photoObjectUrl:photoRemove?'':photoUrlDraft}
function updateEditorPhotoPreview(){
 const el=document.querySelector('#editorBack .lhk-editor-image');if(!el)return;
 const val=photoPreviewValue();el.innerHTML=val&&(/^https:\/\//i.test(val)||/^blob:/i.test(val)||/^\/api\/files\/download\?key=/.test(val))?
  '<img src="'+escH(val)+'" alt="Recipe cover preview">':'<div class="lhk-cover-empty">✿<small>YOUR RECIPE PHOTO</small></div>';
 el.querySelector('img')?.addEventListener('error',e=>{e.currentTarget.remove();el.innerHTML='<div class="lhk-cover-empty">Image not available · choose another URL</div>'});
}
function renderIngredientEditor(){
 const root=document.querySelector('#editorBack .lhk-structured-ingredients');if(!root)return;
 if(!recipeDraftRows){root.innerHTML='<p class="lhk-muted">Paste ingredients, then choose Organize ingredients to review quantities and units.</p>';return}
 root.innerHTML='<div class="lhk-ingredient-editor-head"><strong>Review ingredient rows</strong><small>Edit any uncertain measurements before saving.</small></div>'+
 recipeDraftRows.map((x,i)=>'<div class="lhk-structured-row"><input data-lhk-part="quantity" data-lhk-row="'+i+'" aria-label="Quantity '+(i+1)+'" value="'+escH(x.quantity||'')+'" placeholder="Qty">'+
 '<input data-lhk-part="unit" data-lhk-row="'+i+'" aria-label="Unit '+(i+1)+'" value="'+escH(x.unit||'')+'" placeholder="Unit">'+
 '<input data-lhk-part="name" data-lhk-row="'+i+'" aria-label="Ingredient '+(i+1)+'" value="'+escH(x.name||'')+'" placeholder="Ingredient">'+
 '<button type="button" aria-label="Remove ingredient" data-lhk-remove-row="'+i+'">×</button></div>'+
 (x.confidence==='review'?'<small class="lhk-needs-review">Review: quantity or unit may be incomplete.</small>':'')).join('')+
 '<button class="lhk-outline" type="button" id="lhk-add-row">＋ Add ingredient row</button>';
 root.querySelectorAll('[data-lhk-part]').forEach(x=>x.oninput=()=>{recipeDraftRows[Number(x.dataset.lhkRow)][x.dataset.lhkPart]=x.value});
 root.querySelectorAll('[data-lhk-remove-row]').forEach(x=>x.onclick=()=>{recipeDraftRows.splice(Number(x.dataset.lhkRemoveRow),1);renderIngredientEditor()});
 root.querySelector('#lhk-add-row').onclick=()=>{recipeDraftRows.push({id:'row-'+recipeDraftRows.length,quantity:'',unit:'',name:'',confidence:'review',raw:''});renderIngredientEditor()};
}
openEditor=function(kind,id=null,defaults={}){
 document.getElementById('editorBack')?.classList.remove('lhk-recipe-editor');
 if(kind!=='recipe')return nativeOpenEditor(kind,id,defaults);
 if(photoObjectUrl){URL.revokeObjectURL(photoObjectUrl);photoObjectUrl=null}
 photoFile=null;photoRemove=false;recipeDraftRows=null;
 nativeOpenEditor(kind,id,defaults);
 if(!editorCtx||editorCtx.kind!=='recipe')return;
 const obj=editorCtx.obj;
 photoUrlDraft=photo(obj);
 editorStartIngredients=String(obj.ingredients||'');
 const back=document.getElementById('editorBack');back.classList.add('lhk-recipe-editor');
 const title=back.querySelector('#editorTitle');if(title)title.textContent=id?'Edit recipe':'Add a new recipe';
 const eyebrow=back.querySelector('#editorEyebrow');if(eyebrow)eyebrow.textContent='MY KITCHEN / '+(id?'EDIT RECIPE':'ADD RECIPE');
 const fields=back.querySelector('#editorFields');
 const section=document.createElement('section');section.className='lhk-cover-editor field full';
 section.innerHTML='<h3>Cover photo</h3><p>Upload JPG, PNG or WebP, or paste a direct HTTPS image URL.</p>'+
  '<div class="lhk-editor-image"></div><div class="lhk-photo-actions"><label class="lhk-outline" for="lhk-photo-file">↑ Upload photo</label><input id="lhk-photo-file" type="file" accept="image/jpeg,image/png,image/webp">'+
  '<button type="button" id="lhk-remove-photo" class="lhk-outline">Remove cover</button></div>'+
  '<label class="lhk-photo-url-label" for="lhk-photo-url">Direct image URL</label><input id="lhk-photo-url" type="url" placeholder="https://example.com/recipe.jpg" value="'+escH(/^https:\/\//i.test(photoUrlDraft)?photoUrlDraft:'')+'">'+
  '<p class="lhk-photo-feedback" role="status"></p>';
 fields.insertBefore(section,fields.firstChild);
 const ingredients=fields.querySelector('[data-field="ingredients"]');
 if(ingredients){
  const field=ingredients.closest('.field');
  field.classList.add('lhk-ingredients-legacy');
  const section=document.createElement('section');section.className='lhk-ingredient-editor field full';
  section.innerHTML='<h3>Hybrid smart ingredients</h3><p>Paste normally, organize into rows, and preserve the original text.</p>'+
   '<button type="button" id="lhk-parse-ingredients" class="lhk-outline">✦ Organize ingredients</button>'+
   '<div class="lhk-structured-ingredients"></div>';
  field.insertAdjacentElement('afterend',section);
  // Never manufacture saved structured rows just by opening legacy records.
  if(Array.isArray(obj.ingredientRows)&&obj.ingredientRows.length)recipeDraftRows=obj.ingredientRows.map(x=>({...x}));
  renderIngredientEditor();
  ingredients.addEventListener('input',()=>{recipeDraftRows=null;renderIngredientEditor()});
  section.querySelector('#lhk-parse-ingredients').onclick=()=>{recipeDraftRows=I.parse(ingredients.value);renderIngredientEditor()};
 }
 const fileInput=section.querySelector('#lhk-photo-file'),urlInput=section.querySelector('#lhk-photo-url');
 fileInput.onchange=()=>{
  const file=fileInput.files?.[0];if(!file)return;
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>10*1024*1024){fileInput.value='';alert('Choose a JPG, PNG or WebP file smaller than 10 MB.');return}
  if(photoObjectUrl)URL.revokeObjectURL(photoObjectUrl);
  photoFile=file;photoRemove=false;photoObjectUrl=URL.createObjectURL(file);
  section.querySelector('.lhk-photo-feedback').textContent='Photo selected. It will upload when you save the recipe.';
  updateEditorPhotoPreview();
 };
 urlInput.oninput=()=>{
  photoFile=null;photoRemove=false;if(photoObjectUrl){URL.revokeObjectURL(photoObjectUrl);photoObjectUrl=null}
  photoUrlDraft=urlInput.value.trim();updateEditorPhotoPreview();
 };
 section.querySelector('#lhk-remove-photo').onclick=()=>{
  photoFile=null;photoRemove=true;photoUrlDraft='';urlInput.value='';
  if(photoObjectUrl){URL.revokeObjectURL(photoObjectUrl);photoObjectUrl=null}
  updateEditorPhotoPreview();
 };
 updateEditorPhotoPreview();
 editorStartSnapshot=recipeEditorSnapshot();
};
function recipeEditorSnapshot(){
 const fields=document.querySelectorAll('#editorBack #editorForm [data-field]');
 return JSON.stringify({
  fields:[...fields].map(x=>[x.dataset.field,x.type==='checkbox'?x.checked:x.value]),
  rows:recipeDraftRows||null,photo:photoUrlDraft,remove:photoRemove,file:photoFile?.name||null
 });
}
function recipeEditorCanClose(){
 if(recipeEditorBusy){alert('The recipe is saving. Please finish saving before closing the editor.');return false}
 return editorStartSnapshot===recipeEditorSnapshot()||confirm('Discard unsaved recipe changes? Your saved recipe will remain unchanged.');
}
document.addEventListener('click',e=>{
 const back=document.getElementById('editorBack');
 if(!back?.classList.contains('show')||!back.classList.contains('lhk-recipe-editor'))return;
 if(e.target===back||e.target.closest?.('[data-close="editorBack"]')){
   if(!recipeEditorCanClose()){e.preventDefault();e.stopImmediatePropagation()}
 }
},true);
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 const back=document.getElementById('editorBack');
 if(!back?.classList.contains('show')||!back.classList.contains('lhk-recipe-editor'))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(recipeEditorCanClose()){back.classList.remove('show','lhk-recipe-editor');}
},true);
async function storeRecipePhoto(obj){
 if(photoRemove){obj.photo='';return}
 if(photoFile){
  const fd=new FormData();
  fd.append('file',photoFile);fd.append('ownerKind','recipe');fd.append('ownerId',obj.id);
  const resp=await fetch('/api/files/upload',{method:'POST',body:fd});
  if(resp.status===401)throw Error('Please sign in to upload a recipe photo.');
  const json=await resp.json().catch(()=>({}));
  if(!resp.ok)throw Error(json.error||'Photo upload failed');
  const att=json.attachment||{};
  if(!I.photoSrc({photo:att.url}))throw Error('Upload did not return a usable photo URL');
  obj.photo=att.url;
  obj.attachments=Array.isArray(obj.attachments)?obj.attachments:[];
  if(!obj.attachments.some(a=>a.id===att.id||a.key&&a.key===att.key))obj.attachments.push({...att,name:att.name||'Recipe cover'});
 }else if(photoUrlDraft){
  if(!/^https:\/\//i.test(photoUrlDraft))throw Error('Image URLs must begin with https://');
  obj.photo=photoUrlDraft;
 }else if(photoUrlDraft===''&&/^https:\/\//i.test(photo(editorCtx.obj)))obj.photo='';
}
if(nativeSaveHandler){
 document.getElementById('editorForm').onsubmit=async function(e){
  if(editorCtx?.kind!=='recipe')return nativeSaveHandler.call(this,e);
  e.preventDefault();
  if(recipeEditorBusy)return false;
  recipeEditorBusy=true;
  const submit=this.querySelector('button[type="submit"],button.btn.primary');if(submit)submit.disabled=true;
  try{
   const raw=this.querySelector('[data-field="ingredients"]')?.value||'';
   if(recipeDraftRows){
    editorCtx.obj.ingredientRows=recipeDraftRows.map((x,i)=>({id:x.id||'row-'+i,quantity:String(x.quantity||'').trim(),unit:String(x.unit||'').trim(),name:String(x.name||'').trim(),raw:x.raw||'',confidence:x.confidence||'review'})).filter(x=>x.name);
    editorCtx.obj.rawIngredients=raw;
    const input=this.querySelector('[data-field="ingredients"]');input.value=I.serialize(editorCtx.obj.ingredientRows);
   }else if(raw!==editorStartIngredients){
    editorCtx.obj.rawIngredients=raw;
    editorCtx.obj.ingredientRows=[]; // The original text is retained; unreviewed structure is not treated as verified.
    this.querySelector('[data-field="ingredients"]').value=I.divide(raw).join('; ');
   }
   await storeRecipePhoto(editorCtx.obj);
   nativeSaveHandler.call(this,e);
   document.getElementById('editorBack')?.classList.remove('lhk-recipe-editor');
   if(photoObjectUrl){URL.revokeObjectURL(photoObjectUrl);photoObjectUrl=null}
  }catch(err){alert('Recipe was not saved: '+(err.message||err))}
  finally{recipeEditorBusy=false;if(submit)submit.disabled=false}
  return false;
 };
}
window.LifeHubKitchenV644={renderKitchen,renderKitchenTab,openDetails,parseIngredients:I.parse,renderShopping,renderPantry,photoHtml,filterRecipes};
// The legacy app renders once before optional scripts load. Repaint only when
// Kitchen is already the selected space; do not disturb other open spaces.
if(typeof view!=='undefined'&&view==='spaces'&&typeof selectedSpace!=='undefined'&&selectedSpace==='kitchen')renderKitchen();
})();
