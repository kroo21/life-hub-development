/* Life Hub Kitchen v645 — Figma Recipes library / drawers / Pantry.
 * This is a presentation and interaction layer over existing Life Hub state,
 * cloud save, R2 uploads and original recipe IDs.
 */
(function(){
'use strict';
if(window.__lifeHubKitchenV646||typeof renderKitchen!=='function'||typeof openEditor!=='function')return;
window.__lifeHubKitchenV646=true;
const I=window.LifeHubKitchenIngredientsV644;
const Q=window.LifeHubKitchenQualityV645;
const C=window.LifeHubKitchenCurationV646;
if(!C)throw Error('Curated ingredient rules must load before v646 Kitchen');
if(!Q)throw Error('Kitchen quality helper must load first');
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
function safelySyncPantry(target=state){
 target.pantry=Array.isArray(target.pantry)?target.pantry:[];
 const groups=new Set(Q.groupPantry(target.pantry).map(g=>g.key));
 let added=0;
 for(const r of target.recipes||[]){
  for(const name of I.names(r)){
   const key=Q.canonicalKey(name);if(!key||groups.has(key))continue;
   const entry=defaultEntity('pantry',{name,status:'Unknown',quantity:'',autoAdded:true});
   target.pantry.push(entry);groups.add(key);added++;
  }
 }
 return added;
}
// Replace only automatic additions, not existing pantry records or IDs.
syncPantryFromRecipes=safelySyncPantry;
function renderPantry(){
 const root=document.getElementById('kitchenBody'),rows=state.pantry||[],groups=Q.groupPantry(rows);
 const familyCount=groups.length,aliases=groups.filter(g=>g.variants.length>1).length;
 root.innerHTML='<div class="lhk-toolbar"><label class="lhk-search-wrap"><span>⌕</span><input type="search" id="lhk-pantry-search" value="'+escH(pantrySearch)+'" placeholder="Search ingredient groups or saved names..."></label>'+
  '<button class="lhk-outline" id="lhk-sync-pantry" type="button">↻ Find ingredients from recipes</button></div>'+
  '<div class="lhk-filters">'+['all','On Hand','Low','Need to Buy','Unknown'].map(v=>'<button type="button" data-lhk-pantry-filter="'+escH(v)+'" class="'+(pantryFilter===v?'active':'')+'">'+(v==='all'?'All':v)+'</button>').join('')+'</div>'+
  '<div class="lhk-metrics">'+[['INGREDIENT GROUPS',familyCount],['ON HAND',rows.filter(x=>x.status==='On Hand').length],['NEED TO BUY',rows.filter(x=>x.status==='Need to Buy').length],['UNKNOWN',rows.filter(x=>!x.status||x.status==='Unknown').length]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>'+
  '<section class="lhk-surface"><h3>Your pantry · grouped automatically</h3>'+
  '<p>'+familyCount+' ingredient groups from '+rows.length+' saved names. '+aliases+' groups include naming or preparation variations. The original pantry entries and their quantities are preserved. Similar cuts/preparations still require your review before counting as On Hand.</p>'+
  '<div id="lhk-pantry-rows"></div></section>';
 root.querySelector('#lhk-sync-pantry').onclick=()=>{const n=safelySyncPantry(state);if(n)save();renderPantry();toast(n?'Added '+n+' new ingredient groups':'No new ingredient families needed')};
 root.querySelector('#lhk-pantry-search').oninput=e=>{pantrySearch=e.target.value;drawPantryRows()};
 root.querySelectorAll('[data-lhk-pantry-filter]').forEach(b=>b.onclick=()=>{pantryFilter=b.dataset.lhkPantryFilter;renderPantry()});
 drawPantryRows();
}
function drawPantryRows(){
 const root=document.getElementById('lhk-pantry-rows');if(!root)return;
 const groups=Q.groupPantry(state.pantry||[]).filter(g=>
   (pantryFilter==='all'||g.items.some(x=>(x.status||'Unknown')===pantryFilter))&&
   (I.normalize(g.label+' '+g.variants.join(' ')).includes(I.normalize(pantrySearch))));
 root.innerHTML=groups.map(g=>{
  const used=(state.recipes||[]).filter(r=>I.names(r).some(name=>Q.canonicalKey(name)===g.key)).length;
  return '<div class="lhk-pantry-group"><div class="lhk-pantry-group-heading"><strong>'+escH(g.label)+'</strong>'+
   '<span>'+g.items.length+' saved name'+(g.items.length===1?'':'s')+' · Used in '+used+' recipe'+(used===1?'':'s')+'</span></div>'+
   (g.variants.length>1?'<p class="lhk-family-note">Related naming or preparation variations. They are grouped for browsing, not assumed interchangeable.</p>':'')+
   g.items.map(x=>'<div class="lhk-basic-row lhk-pantry-variant"><div><strong>'+escH(x.name)+'</strong><small>'+escH(x.quantity||'No quantity')+
     (x.autoAdded?' · From recipe':'')+'</small></div>'+pantryBadge(x.status||'Unknown')+
     '<button type="button" class="lhk-outline" data-lhk-edit-pantry="'+escH(x.id)+'">Edit status</button></div>').join('')+'</div>';
 }).join('')||'<div class="lhk-empty">No ingredient groups match this view.</div>';
 root.querySelectorAll('[data-lhk-edit-pantry]').forEach(b=>b.onclick=()=>openEditor('pantry',b.dataset.lhkEditPantry));
}
function setShoppingItemOnHand(item){
 const name=String(item?.name||'').trim();if(!name)return false;
 const m=Q.match(name,state.pantry||[],settings().ingredientMatches||{});
 if(m.kind==='exact')for(const entry of m.candidates)entry.status='On Hand';
 else if(m.kind==='confirmed'&&m.item)m.item.status='On Hand';
 else state.pantry.push(defaultEntity('pantry',{name,status:'On Hand',quantity:String(item.quantity||''),autoAdded:false}));
 // Purchasing a different cut/form does not silently mark a related pantry record On Hand.
 item.done=true;save();return true;
}
function renderShopping(){
 const root=document.getElementById('kitchenBody');
 const items=state.shopping||[];
 root.innerHTML='<section class="lhk-surface"><h3>Shopping essentials</h3>'+
  '<div class="lhk-shopping-list-explain"><strong>Shopping List</strong> means you plan to buy an item. <strong>Pantry → On Hand</strong> means you actually have it. Checking Purchased does not change Pantry; choose "Bought → On Hand" to update both.</div>'+
  '<div id="lhk-shopping-list">'+
  items.map(x=>'<div class="lhk-basic-row lhk-shopping-row"><label><input type="checkbox" data-lhk-shop-check="'+escH(x.id)+'" '+(x.done?'checked':'')+'><span '+(x.done?'class="lhk-done"':'')+'>'+escH(x.name)+'</span></label>'+
    '<small>'+escH(x.quantity||'')+'</small>'+
    '<div class="lhk-shopping-item-buttons"><button type="button" class="lhk-outline" data-lhk-edit-shop="'+escH(x.id)+'">Edit</button>'+
    '<button type="button" class="lhk-outline lhk-stock-button" data-lhk-stock="'+escH(x.id)+'">Bought → On Hand</button></div></div>').join('')+
  '</div></section>';
 if(!items.length)root.querySelector('#lhk-shopping-list').innerHTML='<div class="lhk-empty">Your Shopping List is clear.</div>';
 root.querySelectorAll('[data-lhk-shop-check]').forEach(b=>b.onchange=()=>{const x=items.find(v=>String(v.id)===b.dataset.lhkShopCheck);if(x){x.done=b.checked;save();renderShopping()}});
 root.querySelectorAll('[data-lhk-edit-shop]').forEach(b=>b.onclick=()=>openEditor('shopping',b.dataset.lhkEditShop));
 root.querySelectorAll('[data-lhk-stock]').forEach(b=>b.onclick=()=>{
  const x=items.find(v=>String(v.id)===b.dataset.lhkStock);if(!x)return;
  if(setShoppingItemOnHand(x)){toast(x.name+' marked Purchased and On Hand');renderShopping()}
 });
}
function renderMake(){
 const root=document.getElementById('kitchenBody'),pantry=state.pantry||[],verified=pantry.filter(x=>x.status==='On Hand'),confirmed=settings().ingredientMatches||{};
 const scores=(state.recipes||[]).map(r=>{
  const rows=I.names(r),have=rows.filter(n=>Q.match(n,pantry,confirmed).status==='On Hand').length;
  const suggestions=rows.filter(n=>Q.match(n,pantry,confirmed).kind==='suggested').length;
  return {r,have,total:rows.length,pct:rows.length?Math.round(have/rows.length*100):0,suggestions};
 }).sort((a,b)=>b.pct-a.pct||String(a.r.name).localeCompare(String(b.r.name)));
 root.innerHTML='<section class="lhk-surface lhk-ready"><h3>What can I make from my Pantry?</h3><p>Only exact matches and variants you explicitly confirmed count as available. Similar cuts and preparations are never automatically treated as interchangeable.</p>'+
  '<strong>'+verified.length+' saved entries On Hand · '+scores.length+' recipes checked</strong></section>'+
  (verified.length?'<div class="lhk-make-grid">'+scores.slice(0,24).map(x=>'<article class="lhk-make-card">'+photoHtml(x.r,true)+'<div><strong>'+escH(x.r.name)+'</strong><small>'+x.have+' of '+x.total+' ingredients confirmed'+(x.suggestions?' · '+x.suggestions+' need match review':'')+'</small>'+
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
 if(!name||Q.alreadyOnShoppingList(name,state.shopping))return false;
 state.shopping.push(defaultEntity('shopping',{name,quantity:quantity||''}));return true;
}
function pantryMatch(name){return Q.match(name,state.pantry||[],settings().ingredientMatches||{})}
function ingredientIdentity(row){return String(row?.name||row?.raw||'').trim()}
function renderIngredientStatus(result){
 if(result.kind==='suggested')return '<span class="lhk-match-label suggestion">Possible match · needs review</span>';
 if(result.kind==='conflict')return '<span class="lhk-match-label warning">Conflicting pantry entries</span>';
 return '<span class="lhk-match-label '+(result.status==='On Hand'?'available':'')+'">'+
  (result.status==='On Hand'?'✓ In your pantry':result.status==='Need to Buy'?'Need to buy':result.status==='Low'?'Running low':'Not yet tracked')+'</span>';
}
function redisplayDetails(id,pane){
 const y=pane?.querySelector('.lhk-panel-content')?.scrollTop||0;
 openDetails(id);
 const body=document.querySelector('#lhk-drawer .lhk-panel-content');if(body)body.scrollTop=y;
}
function markOnHand(name,recipeId,pane){
 const result=pantryMatch(name);
 if(result.kind==='conflict'){toast('Review the conflicting pantry entries first.');return}
 if(result.kind==='exact'){
  for(const item of result.candidates)item.status='On Hand';
 }else if(result.kind==='confirmed'&&result.item){result.item.status='On Hand'}
 else{
  // Different cuts/preparations are not silently assumed interchangeable.
  const item=defaultEntity('pantry',{name,status:'On Hand',autoAdded:false});
  state.pantry.push(item);
 }
 save();toast('Marked '+name+' as On Hand in Pantry');redisplayDetails(recipeId,pane);
}
function reviewPossibleMatch(name,recipeId){
 const result=pantryMatch(name),variants=result.candidates;
 if(!variants.length)return openDetails(recipeId);
 const body='<section class="lhk-detail-section"><h3>Are these the same ingredient for your recipe?</h3>'+
  '<p><strong>'+escH(name)+'</strong> may belong to the same ingredient family, but its cut, preparation or form could be different. For example, chicken thighs are not automatically cooked shredded chicken.</p>'+
  '<p>Confirm a match only if the ingredient you have actually works for this recipe. Original ingredient names and instructions will not change.</p>'+
  variants.map(x=>'<div class="lhk-match-review-row"><div><strong>'+escH(x.name)+'</strong><small>'+escH(x.status||'Unknown')+' in your Pantry</small></div>'+
  '<button class="lhk-outline" type="button" data-lhk-confirm-pantry="'+escH(x.id)+'">Use this item</button></div>').join('')+
  '</section>';
 const panel=createDrawer('Review pantry match','KITCHEN / INGREDIENT MATCH',body,'<button class="lhk-outline" data-lhk-return-to-recipe type="button">Back to recipe</button>');
 panel.querySelector('[data-lhk-return-to-recipe]').onclick=()=>openDetails(recipeId);
 panel.querySelectorAll('[data-lhk-confirm-pantry]').forEach(b=>b.onclick=()=>{
  const item=state.pantry.find(x=>String(x.id)===String(b.dataset.lhkConfirmPantry));if(!item)return;
  if(!confirm('Use "'+item.name+'" for "'+name+'"? This only links pantry availability; it does not rewrite the ingredient or its preparation.'))return;
  settings().ingredientMatches=settings().ingredientMatches||{};
  settings().ingredientMatches[Q.exactKey(name)]=item.id;save();toast('Pantry match reviewed');openDetails(recipeId);
 });
}
function openDetails(id){
 const r=(state.recipes||[]).find(x=>String(x.id)===String(id));if(!r)return;
 const rows=Array.isArray(r.ingredientRows)&&r.ingredientRows.length?r.ingredientRows:I.parse(r.ingredients||'');
 const matches=rows.map(x=>pantryMatch(ingredientIdentity(x)));
 const ingredientRows=rows.map((x,i)=>{
  const name=ingredientIdentity(x),result=matches[i],already=Q.alreadyOnShoppingList(name,state.shopping);
  const sourceStatus=x.auditStatus||Q.flagRaw(x.raw||name).status;
  const sourceReview=['recipe-reference','unavailable-source','alternatives','compound','generic-review'].includes(sourceStatus);
  if(sourceReview)return '<div class="lhk-ingredient-v645 lhk-ingredient-source-review"><div class="lhk-ingredient-identity"><strong>'+escH(x.raw||name)+'</strong>'+
    '<small class="lhk-match-hint">Needs recipe-source review: '+escH(sourceStatus.replaceAll('-',' '))+'. This is not automatically treated as one grocery item.</small></div></div>';
  const suggestion=result.kind==='suggested'&&result.candidates.length?
   '<small class="lhk-match-hint">Similar in Pantry: '+escH(result.candidates.map(v=>v.name).join(', '))+'</small>':'';
  return '<div class="lhk-ingredient-v645"><div class="lhk-ingredient-identity"><strong>'+escH(I.serialize([x])||name)+'</strong>'+
    renderIngredientStatus(result)+(x.optional?'<small class="lhk-match-hint">Optional · not imported to Pantry automatically</small>':'')+suggestion+'</div>'+
    '<div class="lhk-ingredient-actions"><label class="lhk-to-buy"><input type="checkbox" data-lhk-ingredient="'+i+'" '+
    (already?'disabled':'')+'><span>'+(already?'Already on shopping list':'Select to buy')+'</span></label>'+
    (result.kind==='suggested'?'<button type="button" class="lhk-outline" data-lhk-review-match="'+i+'">Review pantry match</button>':'')+
    (result.kind!=='conflict'&&result.status!=='On Hand'?'<button type="button" class="lhk-outline" data-lhk-on-hand="'+i+'">I have this</button>':'')+
    (result.kind==='conflict'?'<button type="button" class="lhk-outline" data-lhk-pan-conflict="'+i+'">Review pantry</button>':'')+
    '</div></div>';
 }).join('');
 const steps=Q.instructions(r.instructions||'');
 const preparationHints=Q.preparationHints(rows,r.instructions||'');
 const instructionRows=steps.map((step,i)=>'<div class="lhk-instruction"><span>'+escH(step.number??(i+1))+'</span><p>'+escH(step.text)+'</p></div>').join('')||'<p>No instructions added.</p>';
 const body='<div class="lhk-cover-large">'+photoHtml(r)+'</div>'+
 '<div class="lhk-recipe-tags"><span>'+escH(r.category||'Recipe')+'</span><span>◷ '+escH(r.prepTime||'Time not set')+'</span><span>♧ '+escH(r.servings||'—')+' servings</span></div>'+
 '<div class="lhk-recipe-quick"><button type="button" data-lhk-detail-fav class="lhk-outline">'+(r.favorite?'♥ Favorite':'♡ Favorite')+'</button>'+
 '<button type="button" data-lhk-detail-tried class="lhk-outline">'+(r.tried?'✓ Tried':'Want to Try')+'</button>'+
 (/^https:\/\//i.test(r.link||'')?'<a href="'+escH(r.link)+'" target="_blank" rel="noopener noreferrer" class="lhk-outline">Original ↗</a>':'')+
 '</div><section class="lhk-detail-section"><h3>Ingredients <small>'+rows.length+' items</small></h3>'+
 '<div class="lhk-shopping-explain"><strong>Pantry = what you already have</strong><p>"I have this" updates Pantry. "Select to buy" adds only the checked ingredients to your Shopping List.</p><p>Similar ingredient names are suggested, not automatically counted as On Hand.</p></div>'+
 (ingredientRows||'<p>No ingredients added yet.</p>')+
 '<div class="lhk-shopping-toolbar"><span data-lhk-selected-count>0 ingredients selected</span><button type="button" class="lhk-add-shopping" data-lhk-add-selected disabled>＋ Add selected to Shopping List</button></div>'+
 '<details><summary>Original ingredient measurements</summary><p class="lhk-raw">'+escH(r.rawIngredients||r.ingredients||'')+'</p></details></section>'+
 '<section class="lhk-detail-section"><h3>Instructions <small>'+steps.length+' steps</small></h3>'+preparationHints.map(h=>'<div class="lhk-prep-hint"><strong>Preparation reminder from ingredients</strong><p>'+escH(h.text)+'</p><small>Suggestion only · original instructions unchanged</small></div>').join('')+instructionRows+
 '<details><summary>Original instruction text</summary><p class="lhk-raw">'+escH(r.instructions||'')+'</p></details></section>'+
 (r.notes?'<section class="lhk-detail-section"><h3>My notes</h3><p class="lhk-raw">'+escH(r.notes)+'</p></section>':'')+
 (r.equipment||r.creator||r.cuisine?'<section class="lhk-detail-section"><h3>More details</h3><p>'+escH([r.cuisine,r.equipment,r.creator].filter(Boolean).join(' · '))+'</p></section>':'');
 const pane=createDrawer(r.name,'MY KITCHEN / RECIPE DETAILS',body,
  '<button class="lhk-outline" type="button" data-lhk-close>Close</button><button class="lhk-add" type="button" data-lhk-edit-recipe>✎ Edit recipe</button>');
 const updateShopping=()=>{
  const count=pane.querySelectorAll('[data-lhk-ingredient]:checked').length;
  pane.querySelector('[data-lhk-selected-count]').textContent=count+' ingredient'+(count===1?'':'s')+' selected to buy';
  pane.querySelector('[data-lhk-add-selected]').disabled=!count;
 };
 pane.querySelectorAll('[data-lhk-ingredient]').forEach(b=>b.onchange=updateShopping);
 updateShopping();
 pane.querySelector('[data-lhk-detail-fav]').onclick=()=>{r.favorite=!r.favorite;save();redisplayDetails(id,pane);drawRecipeResults()};
 pane.querySelector('[data-lhk-detail-tried]').onclick=()=>{r.tried=!r.tried;save();redisplayDetails(id,pane);drawRecipeResults()};
 pane.querySelectorAll('[data-lhk-on-hand]').forEach(b=>b.onclick=()=>markOnHand(ingredientIdentity(rows[Number(b.dataset.lhkOnHand)]),id,pane));
 pane.querySelectorAll('[data-lhk-review-match]').forEach(b=>b.onclick=()=>reviewPossibleMatch(ingredientIdentity(rows[Number(b.dataset.lhkReviewMatch)]),id));
 pane.querySelectorAll('[data-lhk-pan-conflict]').forEach(b=>b.onclick=()=>{closeDrawer();kitchenTab='pantry';renderKitchen()});
 pane.querySelector('[data-lhk-add-selected]').onclick=()=>{
  const picked=[...pane.querySelectorAll('[data-lhk-ingredient]:checked')].map(input=>rows[Number(input.dataset.lhkIngredient)]).filter(Boolean);
  let count=0;for(const item of picked){const name=ingredientIdentity(item);if(addToShopping(name,[item.quantity,item.unit].filter(Boolean).join(' ')))count++}
  if(count){save();toast('Added '+count+' ingredients to Shopping List');redisplayDetails(id,pane)}
  else toast('Selected items are already on your Shopping List');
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
function renderPreparationSuggestions(){
 const root=document.querySelector('#editorBack #lhk-prep-suggestion');
 const instructions=document.querySelector('#editorBack [data-field="instructions"]');
 const ingredients=document.querySelector('#editorBack [data-field="ingredients"]');
 if(!root||!instructions||!ingredients)return;
 const rows=recipeDraftRows||I.parse(ingredients.value);
 const hints=Q.preparationHints(rows,instructions.value);
 root.innerHTML=hints.length?'<div class="lhk-prep-hint"><strong>Preparation note detected</strong><p>'+
  hints.map(x=>escH(x.text)).join(' ')+'</p><button type="button" id="lhk-insert-prep" class="lhk-outline">Add to my instructions</button>'+
  '<small>Only changes instructions when you choose this, then Save.</small></div>':'';
 root.querySelector('#lhk-insert-prep')?.addEventListener('click',()=>{
  const note=hints.map(x=>x.text).join(' ');
  instructions.value='Preparation note: '+note+(instructions.value?'\n'+instructions.value:'');
  instructions.dispatchEvent(new Event('input',{bubbles:true}));
  renderPreparationSuggestions();
 });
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
  ingredients.addEventListener('input',()=>{recipeDraftRows=null;renderIngredientEditor();renderPreparationSuggestions()});
  section.querySelector('#lhk-parse-ingredients').onclick=()=>{recipeDraftRows=I.parse(ingredients.value);renderIngredientEditor();renderPreparationSuggestions()};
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
 const instructionsField=fields.querySelector('[data-field="instructions"]');
 if(instructionsField){
  const suggestion=document.createElement('section');
  suggestion.className='lhk-prep-suggestions field full';suggestion.id='lhk-prep-suggestion';
  instructionsField.closest('.field')?.insertAdjacentElement('afterend',suggestion);
  instructionsField.addEventListener('input',renderPreparationSuggestions);
  renderPreparationSuggestions();
 }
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
function findMissingPantryIdentities(target=state){
 const existing=new Set((target.pantry||[]).map(p=>Q.exactKey(p.name)));
 const needed=new Map();
 for(const recipe of target.recipes||[])for(const name of I.names(recipe)){
  const key=Q.exactKey(name);if(!key||existing.has(key)||needed.has(key))continue;
  needed.set(key,{key,name,group:Q.canonicalKey(name),recipe:recipe.name});
 }
 return [...needed.values()];
}
function safelySyncPantry(target=state){
 const candidates=findMissingPantryIdentities(target);
 for(const item of candidates){
  target.pantry.push(defaultEntity('pantry',{name:item.name,status:'Unknown',quantity:'',autoAdded:true}));
 }
 return candidates.length;
}
syncPantryFromRecipes=safelySyncPantry;
function auditSnapshot(){return Q.curatedAudit(state.recipes||[],state.pantry||[],settings().ingredientMatches||{})}
function auditSummary(){
 const audit=auditSnapshot(),g=audit.counts;
 return '<section class="lhk-audit-intro"><strong>Read-only ingredient audit</strong><p>Based on all '+g.recipes+' recipes and '+g.pantryRecords+' saved pantry entries currently in this account. No recipe names, quantities, notes, or inventory records are overwritten.</p></section>'+
 '<div class="lhk-audit-stats">'+[['RECIPE ENTRIES',g.ingredientEntries],['FOOD FAMILIES',g.families],['EXACT IDENTITIES',g.uniqueExact],['GROUPS TO REVIEW',g.potentialVariants],['SOURCE ISSUES',g.manualSourceReview],['PANTRY MATCH REVIEW',g.needsMatchReview]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>'+
 '<p class="lhk-muted">Exact means same named product, case/plural or a verified synonym. Similar means a related form, cut, ingredient type, or alternative that needs your review. Food families are for browsing, not inventory equivalence.</p>';
}
function reviewAudit(){
 const data=auditSnapshot();
 const familyRows=data.families.map(g=>'<details class="lhk-audit-family"><summary><strong>'+escH(g.label)+'</strong>'+
 '<span>'+g.occurrences+' recipe uses · '+g.identities+' distinct forms'+(g.reviewNeeded?' · Review':'')+'</span></summary>'+
 '<div class="lhk-audit-family-body"><p>Saved ingredient descriptions: '+escH(g.variants.join(' · '))+'</p>'+
 '<p>Recipes: '+escH(g.recipeNames.join(', '))+'</p>'+
 (g.flags.some(x=>x!=='ready')?'<small>Source notes: '+escH(g.flags.join(', '))+'</small>':'')+'</div></details>').join('');
 const skipped=data.rows.filter(x=>['unavailable-source','recipe-reference','alternatives','compound','generic-review'].includes(x.sourceStatus));
 const rawNotes=skipped.length?'<section class="lhk-detail-section"><h3>Needs recipe-source review</h3><p>These are references, ingredient alternatives, vague descriptions or missing-source placeholders. They are not added to Pantry automatically.</p>'+
 skipped.map(x=>'<div class="lhk-audit-issue"><strong>'+escH(x.recipe)+'</strong><span>'+escH(x.original)+'</span><small>'+escH(x.sourceStatus)+'</small></div>').join('')+'</section>':'';
 const body=auditSummary()+'<div class="lhk-audit-explain"><strong>What this improves</strong><p>Scallions ↔ green onions can use one identity. Shredded chicken, rotisserie chicken, and chicken thighs share a visual family but retain their own Pantry items until you confirm a usable match. Bread flour and all-purpose flour are related, not automatically interchangeable.</p></div>'+
 '<section class="lhk-detail-section"><h3>Ingredient families <small>'+data.families.length+' groups</small></h3><p>Expand a group to inspect every ingredient form and its source recipes.</p>'+familyRows+'</section>'+rawNotes;
 const pane=createDrawer('Ingredient Audit','MY KITCHEN / SMART GROUPING',body,
 '<button type="button" class="lhk-outline" data-lhk-close>Close</button><button type="button" class="lhk-add" id="lhk-download-audit">↓ Export audit JSON</button>');
 pane.querySelector('#lhk-download-audit').onclick=()=>{
  // Browser-local download only. The audit does not send recipe data anywhere.
  const data=auditSnapshot(),blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='life-hub-ingredient-audit-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
 };
}
function attachAuditActions(){
 const bar=document.querySelector('#kitchenBody .lhk-toolbar');if(!bar)return;
 const audit=document.createElement('button');audit.type='button';audit.className='lhk-outline lhk-audit-action';audit.textContent='◎ Ingredient Audit';
 audit.onclick=reviewAudit;bar.appendChild(audit);
 const sync=document.getElementById('lhk-sync-pantry');
 if(sync)sync.onclick=()=>{
  const needed=findMissingPantryIdentities(state);
  if(!needed.length){toast('All identifiable grocery names are already represented.');return}
  const preview=needed.slice(0,7).map(x=>x.name).join(', ');
  if(!confirm('Add '+needed.length+' distinct grocery names to Pantry as Unknown? Related cuts/forms will remain separate entries.\n\nExamples: '+preview+(needed.length>7?', …':'')+'\n\nNothing existing will be deleted or overwritten.'))return;
  const count=safelySyncPantry(state);if(count)save();renderPantry();toast('Added '+count+' distinct ingredient names as Unknown');
 };
}
const renderPantryNativeV646=renderPantry;
renderPantry=function(){renderPantryNativeV646();attachAuditActions()};
window.LifeHubKitchenV646={renderKitchen,renderKitchenTab,openDetails,parseIngredients:I.parse,renderShopping,renderPantry,photoHtml,filterRecipes,reviewAudit,auditSnapshot,findMissingPantryIdentities};
// The legacy app renders once before optional scripts load. Repaint only when
// Kitchen is already the selected space; do not disturb other open spaces.
if(typeof view!=='undefined'&&view==='spaces'&&typeof selectedSpace!=='undefined'&&selectedSpace==='kitchen')renderKitchen();
})();
