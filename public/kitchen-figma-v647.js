/* Life Hub Kitchen v645 — Figma Recipes library / drawers / Pantry.
 * This is a presentation and interaction layer over existing Life Hub state,
 * cloud save, R2 uploads and original recipe IDs.
 */
(function(){
'use strict';
if(window.__lifeHubKitchenV647||typeof renderKitchen!=='function'||typeof openEditor!=='function')return;
window.__lifeHubKitchenV647=true;
const I=window.LifeHubKitchenIngredientsV644;
const Q=window.LifeHubKitchenQualityV645;
const C=window.LifeHubKitchenCurationV646;
const P=window.LifeHubKitchenPhotoV647;
if(!P)throw Error('Kitchen cover intent helper must load before v647 editor');
if(!C)throw Error('Curated ingredient rules must load before v646 Kitchen');
if(!Q)throw Error('Kitchen quality helper must load first');
if(typeof FIELD_DEFS!=='undefined'){
 if(Array.isArray(FIELD_DEFS.shopping)){
  if(!FIELD_DEFS.shopping.some(f=>f[0]==='estimatedPrice'))FIELD_DEFS.shopping.splice(2,0,['estimatedPrice','Estimated price ($)','number']);
  if(!FIELD_DEFS.shopping.some(f=>f[0]==='actualPrice'))FIELD_DEFS.shopping.splice(3,0,['actualPrice','Actual price paid ($)','number']);
 }
 if(Array.isArray(FIELD_DEFS.recipe)&&!FIELD_DEFS.recipe.some(f=>f[0]==='estimatedCost')){
  const idx=FIELD_DEFS.recipe.findIndex(f=>f[0]==='servings');
  FIELD_DEFS.recipe.splice(idx>=0?idx+1:FIELD_DEFS.recipe.length,0,['estimatedCost','Estimated total cost ($)','number']);
 }
}
function moneyLabel(n){return n===null||n===undefined||!Number.isFinite(Number(n))?'':'$'+Number(n).toFixed(2);}
function budgetConfig(){const k=settings();k.kitchenBudgetV824=k.kitchenBudgetV824||{weeklyLimit:'',history:[]};if(!Array.isArray(k.kitchenBudgetV824.history))k.kitchenBudgetV824.history=[];return k.kitchenBudgetV824;}
const nativeOpenEditor=openEditor;
const nativeSaveHandler=document.getElementById('editorForm')?.onsubmit;
// The original form handler remains authoritative for add, edit, delete and sync.
const escH=s=>esc(String(s??''));
const settings=()=>{state.settings=state.settings||{};state.settings.kitchen=state.settings.kitchen||{};return state.settings.kitchen};
const theme=()=>{const a=state.settings?.kitchen?.accent||state.settings?.personalAppearance?.accent;return /^#[0-9a-f]{6}$/i.test(a||'')?a:'#526f59'};
const kitchenColors={accent:'#526f59',background:'#f7f5ef',card:'#fffdfc',button:'#526f59',text:'#322d39',border:'#e6e2db',muted:'#77736d'};
const validColor=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
function kitchenPalette(d=settings()){return Object.fromEntries(Object.entries(kitchenColors).map(([k,v])=>[k,validColor(d[k],k==='accent'?theme():k==='button'?validColor(d.accent,theme()):v)]))}
function contrast(hex){const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?'#000000':'#ffffff'}
function kitchenPageTheme(){
 const w=typeof window==='undefined'?null:window;
 const u=w?.LifeHubUniversalCustomize,pages=state.settings?.universalCustomizeV737?.pages||{};
 const scope=w?.LifeHubVisualLayout?.scopeFor('kitchen');
 const key=pages[scope]?scope:'kitchen';
 return {theme:u?.pageTheme(key),hasPage:!!pages[key]};
}
function applyKitchenPalette(root,d=settings()){
 if(!root)return;
 const {theme:t,hasPage}=kitchenPageTheme(),legacy=kitchenPalette(d);
 const inherited=t?{accent:t.accent,background:t.bg,card:t.paper,button:t.accent,text:t.ink,muted:t.supportingText,border:t.cardOutline}:legacy;
 // Follow the hub by default; keep both existing scoped and legacy Kitchen choices.
 const p=hasPage?inherited:Object.fromEntries(Object.keys(kitchenColors).map(k=>[k,validColor(d[k],inherited[k])]));
 p.button=p.accent;
 for(const [k,v] of Object.entries(p))root.style.setProperty('--k721-'+k,v);
 for(const [k,v] of Object.entries({'--k721-button-ink':contrast(p.button),'--k723-primary':p.accent,'--lhk-accent':p.accent,'--lhk-direct-accent':p.accent,'--lhk-ink':p.text,'--lhk-muted':p.muted,'--lhk-cream':p.background,'--lhk-green':p.accent,'--lhk-line':p.border}))root.style.setProperty(k,v);
}
function editorialSummary(){const recipes=state.recipes||[],pantry=state.pantry||[],shopping=state.shopping||[];const ranked=recipes.map(r=>{const names=I.names(r),have=names.filter(n=>pantryMatch(n).status==='On Hand').length;return {r,have,total:names.length,score:names.length?have/names.length:0}}).sort((a,b)=>b.score-a.score||Number(!!photo(b.r))-Number(!!photo(a.r)));const f=ranked[0];return '<section class="k721-summary">'+(f?'<article class="k721-feature">'+photoHtml(f.r)+'<div><small>FROM YOUR RECIPE BOOK</small><h3>What’s for dinner?</h3><strong>'+escH(f.r.name)+'</strong><p>'+f.have+' of '+f.total+' ingredients available</p><div class="lhk-progress"><span style="width:'+Math.round(f.score*100)+'%"></span></div><button type="button" class="lhk-add" data-k721-feature="'+escH(f.r.id)+'">Open recipe</button></div></article>':'<article class="k721-feature-empty"><h3>Your recipe book starts here</h3><p>Add a recipe to see suggestions.</p></article>')+'<div class="k721-snapshots"><article><small>PANTRY</small><div><b>'+pantry.filter(x=>x.status==='On Hand').length+'</b> ingredients on hand</div><button type="button" data-k721-go="pantry">Manage pantry ›</button></article><article><small>SHOPPING LIST</small><div><b>'+shopping.filter(x=>!x.done).length+'</b> items left to buy</div><button type="button" data-k721-go="shopping">Open list ›</button></article></div></section><div class="k721-book-heading"><h3>Recipe Book</h3><p>Your saved recipes, all in one place.</p></div>'}
let recipeSearch='',pantrySearch='',pantryFilter='all',listSort='name',drawerReturn=null,recipeDraftRows=null,photoFile=null,photoRemove=false,photoUrlDraft='',photoUrlEdited=false,photoObjectUrl=null,editorStartIngredients='',recipeEditorBusy=false,editorStartSnapshot='';
function photo(r){return I.photoSrc(r)}
const coverMotifs={
 signature:'<path d="M122 104c-14-11-7-32 9-34 13-2 21-17 35-10 18 8 8 24 17 32 11 10 1 27-14 27-17 1-35 2-47-15Z" fill="currentColor" fill-opacity=".18"/><path d="M158 82c8 0 14 6 14 13s-6 13-14 13-14-6-14-13 6-13 14-13Z" fill="var(--cover-garnish)"/>',
 lavender:'<path d="M131 117c8-26 23-38 50-49m-41 33c-9-11-7-21-2-28 8 5 11 14 8 21m5-7c-2-12 3-22 10-25 4 8 1 16-4 21m9-7c6-11 14-14 23-13-2 8-11 14-23 13m-21 21c13 3 23 0 29-8-9-4-20-1-29 8" fill="var(--cover-garnish)" stroke="currentColor" stroke-width="2"/>',
 botanical:'<path d="M155 111c-5-29 9-47 35-50-1 25-10 46-35 50Zm0 0c-24-2-35-14-38-34 22 0 36 11 38 34Z" fill="var(--cover-garnish)" stroke="currentColor" stroke-width="2"/><path d="m148 121 29-44m-23 35-24-24" fill="none" stroke="currentColor" stroke-width="2"/>',
 linen:'<path d="M132 108c-13-14-5-34 12-35 7-14 24-11 31 0 17 1 25 21 12 35l-7 8h-41Z" fill="var(--cover-garnish)" stroke="currentColor" stroke-width="2"/><path d="m144 88 7 7m6-13 7 8m6 3 6 7" fill="none" stroke="currentColor" stroke-width="2.5"/>',
 coastal:'<path d="M119 104c15 0 23-8 31-20 8-12 23-17 36-9-7 1-10 7-9 12 2 7 13 11 24 9-12 15-27 19-43 12-14-5-24 5-39-4Z" fill="var(--cover-garnish)" stroke="currentColor" stroke-width="2"/><path d="M127 115c14 4 22-5 33-1s19 5 30 0" fill="none" stroke="currentColor" stroke-width="2"/>',
 midnight:'<path d="M169 63a27 27 0 1 0 17 44 25 25 0 0 1-17-44Z" fill="var(--cover-garnish)" stroke="currentColor" stroke-width="2"/><path d="M189 72v12m-6-6h12m-68-1v10m-5-5h10m56 23v9m-5-5h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
};
function recipePlaceholder(){
 const {theme:t}=kitchenPageTheme();
 const model=window.LifeHubCustomizeModel;
 const preset=model?.preset(t?.preset)||model?.preset('signature');
 const id=preset?.preset||'signature';
 const colors={'base':t?.softHighlight||preset?.softHighlight||'#E5E9EC','paper':t?.paper||preset?.paper||'#FFFFFF','ink':t?.ink||preset?.ink||'#343A40','garnish':t?.complementary||preset?.complementary||'#A99C8F'};
 const style=Object.entries(colors).map(([k,v])=>'--cover-'+k+':'+validColor(v,'#E5E9EC')).join(';');
 return '<svg class="lhk-recipe-art" data-recipe-art="'+id+'" style="'+style+'" viewBox="64 15 180 150" aria-hidden="true" focusable="false">'+
  '<circle cx="162" cy="94" r="63" fill="currentColor" opacity=".09"/><circle cx="158" cy="90" r="63" fill="var(--cover-paper)" stroke="currentColor" stroke-opacity=".36" stroke-width="1.5"/>'+
  '<circle cx="158" cy="90" r="49" fill="var(--cover-base)" fill-opacity=".36" stroke="currentColor" stroke-opacity=".24"/>'+
  '<path d="M77 56v20q0 9 10 9t10-9V56M87 56v69m144 0V55q-12 9-12 29h12" fill="none" stroke="currentColor" stroke-opacity=".65" stroke-width="2.5" stroke-linecap="round"/>'+coverMotifs[id]+'</svg>';
}
function photoHtml(r,small=false){
 const src=photo(r),label=escH(r?.name||'Recipe');
 return '<div class="lhk-photo '+(small?'lhk-photo-sm':'')+'">'+
   recipePlaceholder()+
   (src?'<img alt="'+label+'" loading="lazy" src="'+escH(src)+'">':'')+'</div>';
}
function hookPhotos(root=document){
 root.querySelectorAll('.lhk-photo img').forEach(img=>{
  if(img.dataset.lhkReady)return;img.dataset.lhkReady='1';
  if(img.complete&&!img.naturalWidth)img.remove();
  else img.addEventListener('error',()=>{img.remove()},{once:true});
 });
}
function syncBodyTheme(){const body=document.getElementById('spaceBody');if(body){body.classList.add('lhk-v644');applyKitchenPalette(body);const l=state.settings.universalCustomizeV737?.kitchenLayouts?.[window.LifeHubUniversalCustomize?.device()];body.classList.toggle('k722-hide-feature',l?l.hidden.includes('showFeatured'):settings().showFeatured===false);body.classList.toggle('k722-hide-snapshots',l?l.hidden.includes('showSnapshots'):settings().showSnapshots===false);body.classList.toggle('k722-hide-prep',settings().showPrep===false);body.style.setProperty('--lhk-photo-ratio',settings().ratio==='1/1'?'1 / 1':'4 / 3')}}
function tabButton(id,label){return '<button type="button" data-lhk-tab="'+id+'" class="'+(kitchenTab===id?'active':'')+'">'+label+'</button>'}
renderKitchen=function(){
 const body=document.getElementById('spaceBody');if(!body)return;
 syncBodyTheme();
 body.innerHTML='<div class="lhk-shell"><header class="lhk-heading"><div>'+
  '<h2>Kitchen</h2>'+
  '</div>'+
  '<div class="k721-header-actions"><button type="button" class="lhk-outline" data-k721-appearance>Appearance</button><button type="button" class="lhk-add" data-lhk-add="'+escH(kitchenTab)+'">＋ '+(kitchenTab==='recipes'?'Add recipe':kitchenTab==='pantry'?'Add item':kitchenTab==='shopping'?'Shopping item':kitchenTab==='planner'?'Plan meal':'Recipe')+'</button></div></header>'+
  '<nav class="lhk-tabs" aria-label="My Kitchen sections">'+
  tabButton('recipes','Recipe Book')+tabButton('pantry','Pantry')+tabButton('shopping','Shopping List')+tabButton('planner','Meal Planner')+tabButton('make','What Can I Make?')+
  '</nav><main id="kitchenBody" class="lhk-body"></main></div>';
 body.querySelectorAll('[data-lhk-tab]').forEach(b=>b.onclick=()=>{kitchenTab=b.dataset.lhkTab;closeDrawer();renderKitchen()});
 body.querySelector('[data-lhk-add]').onclick=()=>{if(kitchenTab==='planner')openMealSlotDrawer(todayLocalISO(),'Dinner');else openEditor(kitchenTab==='recipes'?'recipe':kitchenTab==='pantry'?'pantry':kitchenTab==='shopping'?'shopping':'recipe');};
 body.querySelector('[data-k721-appearance]').onclick=showAppearance;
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
 el.innerHTML=editorialSummary()+'<div class="lhk-toolbar"><label class="lhk-search-wrap"><span aria-hidden="true">⌕</span><input id="lhk-search" type="search" placeholder="Search recipes, ingredients, cuisine..." value="'+escH(recipeSearch)+'" aria-label="Search recipes"></label>'+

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
 const feature=el.querySelector('[data-k721-feature]');if(feature)feature.onclick=()=>openDetails(feature.dataset.k721Feature);el.querySelectorAll('[data-k721-go]').forEach(b=>b.onclick=()=>{kitchenTab=b.dataset.k721Go;renderKitchen()});hookPhotos(el);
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
const pantryStatuses=['On Hand','Low','Need to Buy','Unknown'];
const collapsedPantryFamilies=new Set();
function pantryStatus(x){return pantryStatuses.includes(x.status)?x.status:'Unknown'}
function pantryVisibleGroups(rows,filter,search){
 const query=I.normalize(search||'');
 return Q.groupPantry(rows).map(g=>{
  const familyMatch=I.normalize(g.label).includes(query);
  const matches=g.items.filter(x=>(filter==='all'||pantryStatus(x)===filter)&&(!query||familyMatch||I.normalize(x.name).includes(query)));
  return {...g,items:matches};
 }).filter(g=>g.items.length);
}
function pantryItemMarkup(x){
 const status=pantryStatus(x),id=escH(x.id),name=escH(x.name);
 return '<div class="k725-pantry-row" data-status="'+status+'"><span class="k725-status-rail" aria-hidden="true"></span><button type="button" class="k725-item-name" data-lhk-edit-pantry="'+id+'">'+name+'</button>'+
 '<select class="k725-status-select" data-k725-status="'+id+'" aria-label="Availability of '+name+'">'+pantryStatuses.map(s=>'<option value="'+s+'"'+(s===status?' selected':'')+'>'+s+'</option>').join('')+'</select>'+
 '<button type="button" class="k725-item-open" data-lhk-edit-pantry="'+id+'" aria-label="Edit '+name+'">›</button></div>';
}
function renderPantry(){
 const root=document.getElementById('kitchenBody'),rows=state.pantry||[],view=settings().pantryView==='all'?'all':'grouped';
 root.innerHTML='<div class="k725-pantry"><section class="k725-pantry-summary" aria-label="Pantry inventory summary">'+pantryStatuses.slice(0,3).map(s=>'<button type="button" data-k725-summary="'+s+'" aria-pressed="'+(pantryFilter===s)+'"><strong>'+rows.filter(x=>pantryStatus(x)===s).length+'</strong><span>'+s+'</span></button>').join('')+'</section>'+
 '<label class="lhk-search-wrap k725-pantry-search"><input type="search" id="lhk-pantry-search" aria-label="Search pantry" value="'+escH(pantrySearch)+'" placeholder="Search pantry…"></label>'+
 '<div class="k725-pantry-tools"><div class="lhk-filters" aria-label="Filter pantry by status">'+['all',...pantryStatuses].map(v=>'<button type="button" data-lhk-pantry-filter="'+v+'" aria-pressed="'+(pantryFilter===v)+'" class="'+(pantryFilter===v?'active':'')+'">'+(v==='all'?'All':v)+'</button>').join('')+'</div>'+
 '<div class="lhk-inline-layout k725-view" aria-label="Pantry view">'+[['grouped','Grouped'],['all','All ingredients']].map(([v,label])=>'<button type="button" data-k725-view="'+v+'" aria-pressed="'+(view===v)+'" class="'+(view===v?'active':'')+'">'+label+'</button>').join('')+'</div></div>'+
 '<section class="k725-pantry-list" id="lhk-pantry-rows" aria-label="Pantry ingredients"></section>'+
 '<div class="k725-pantry-footer"><span id="k725-item-count" aria-live="polite"></span><button type="button" id="lhk-sync-pantry">Find ingredients from recipes</button></div></div>';
 root.querySelector('#lhk-sync-pantry').onclick=()=>{const n=safelySyncPantry(state);if(n)save();renderPantry();toast(n?'Added '+n+' new ingredient groups':'No new ingredient families needed')};
 root.querySelector('#lhk-pantry-search').oninput=e=>{pantrySearch=e.target.value;drawPantryRows()};
 root.querySelectorAll('[data-lhk-pantry-filter]').forEach(b=>b.onclick=()=>{pantryFilter=b.dataset.lhkPantryFilter;renderPantry()});
 root.querySelectorAll('[data-k725-summary]').forEach(b=>b.onclick=()=>{pantryFilter=pantryFilter===b.dataset.k725Summary?'all':b.dataset.k725Summary;renderPantry()});
 root.querySelectorAll('[data-k725-view]').forEach(b=>b.onclick=()=>{settings().pantryView=b.dataset.k725View;save();renderPantry()});
 drawPantryRows();
}
function drawPantryRows(){
 const root=document.getElementById('lhk-pantry-rows');if(!root)return;
 const groups=pantryVisibleGroups(state.pantry||[],pantryFilter,pantrySearch);
 const flat=groups.flatMap(g=>g.items),grouped=settings().pantryView!=='all',searching=!!I.normalize(pantrySearch)||pantryFilter!=='all';
 root.innerHTML=(grouped?groups.map(g=>{
  if(g.items.length===1&&!searching&&g.variants.length===1)return pantryItemMarkup(g.items[0]);
  const closed=collapsedPantryFamilies.has(g.key)&&!searching;
  return '<section class="k725-family"><button type="button" class="k725-family-heading" data-k725-family="'+escH(g.key)+'" aria-expanded="'+!closed+'"'+(searching?' disabled':'')+'><span aria-hidden="true">'+(closed?'›':'⌄')+'</span><strong>'+escH(g.label)+'</strong><small>'+g.items.length+' ingredient'+(g.items.length===1?'':'s')+'</small></button>'+
  (closed?'':'<div class="k725-family-items">'+g.items.map(pantryItemMarkup).join('')+'</div>')+'</section>';
 }).join(''):flat.sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(pantryItemMarkup).join(''))||'<div class="lhk-empty">No ingredients match this view.</div>';
 const count=document.getElementById('k725-item-count');if(count)count.textContent=flat.length+' item'+(flat.length===1?'':'s');
 root.querySelectorAll('[data-lhk-edit-pantry]').forEach(b=>b.onclick=()=>openEditor('pantry',b.dataset.lhkEditPantry));
 root.querySelectorAll('[data-k725-family]').forEach(b=>b.onclick=()=>{const key=b.dataset.k725Family;if(searching)return;if(collapsedPantryFamilies.has(key))collapsedPantryFamilies.delete(key);else collapsedPantryFamilies.add(key);drawPantryRows();[...root.querySelectorAll('[data-k725-family]')].find(x=>x.dataset.k725Family===key)?.focus()});
 root.querySelectorAll('[data-k725-status]').forEach(el=>el.onchange=()=>{const item=(state.pantry||[]).find(x=>String(x.id)===el.dataset.k725Status);if(!item||!pantryStatuses.includes(el.value))return;item.status=el.value;save();renderPantry();[...document.querySelectorAll('[data-k725-status]')].find(x=>x.dataset.k725Status===String(item.id))?.focus();toast('Pantry status updated')});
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
let shopSearch='',shopFilter='all',shopBudgetOpen=false,makeSearch='',makeFilter='all',makeSort='missing',makeLimit=24;
function kitchenTabsFilter(options,selected,attr){
 return '<div class="lhk-filters k730-filters">'+options.map(([key,label])=>'<button type="button" '+attr+'="'+key+'" class="'+(selected===key?'active':'')+'" aria-pressed="'+(selected===key)+'">'+escH(label)+'</button>').join('')+'</div>';
}
function k730Summary(metrics,attr,selected){
 return '<section class="k730-summary">'+metrics.map(([key,n,label])=>'<button type="button" '+attr+'="'+key+'" aria-pressed="'+(selected===key)+'"><strong>'+n+'</strong><span>'+escH(label)+'</span></button>').join('')+'</section>';
}
function renderShopping(){
 const root=document.getElementById('kitchenBody'),items=state.shopping||[],pending=items.filter(x=>!x.done),done=items.filter(x=>x.done);
 const pct=items.length?Math.round(done.length/items.length*100):0,bcfg=budgetConfig(),bsum=I.shoppingBudgetSummary(items,bcfg);
 const budgetStatus=bsum.weeklyBudget!==null?(bsum.overBudget?moneyLabel(Math.abs(bsum.remaining))+' over target':moneyLabel(bsum.remaining)+' remaining'):'Set a weekly target';
 const budgetPct=bsum.weeklyBudget===null?null:Math.min(100,Math.max(0,Math.round((1-bsum.remaining/bsum.weeklyBudget)*100)));
 const budgetBasis=bsum.actualCount?'Based on actual prices':bsum.pricedCount?'Based on estimated prices':'Add prices to your shopping items';
 const historyHtml=bcfg.history.length?'<details class="k730-budget-history"><summary>Spend history ('+bcfg.history.length+' saved)</summary>'+bcfg.history.slice().reverse().slice(0,10).map(h=>'<div class="k730-budget-hist-row"><span>'+escH(h.date)+' · '+h.purchasedCount+'/'+h.itemCount+' items</span><strong>'+escH(h.actualTotal>0?moneyLabel(h.actualTotal)+' paid':moneyLabel(h.estimatedTotal)+' est.')+'</strong></div>').join('')+'</details>':'';
 const budget='<section class="k730-card k730-budget-card" aria-labelledby="k730-budget-title"><h3 id="k730-budget-title">Grocery budget</h3>'+
 '<dl class="k832-budget-totals"><div><dt>Estimated list total</dt><dd>'+(bsum.pricedCount?moneyLabel(bsum.estimatedTotal):'Not entered')+'</dd></div><div><dt>Actual spent</dt><dd>'+(bsum.actualCount?moneyLabel(bsum.actualTotal):'Not entered')+'</dd></div></dl>'+
 (budgetPct===null?'':'<div class="k730-budget-track"><div class="k730-between"><strong>'+escH(budgetStatus)+'</strong><span>'+moneyLabel(bsum.weeklyBudget)+' target</span></div><div class="lhk-progress" role="progressbar" aria-label="Weekly grocery target used" aria-valuenow="'+budgetPct+'" aria-valuetext="'+escH(budgetStatus)+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+budgetPct+'%"></span></div><small>'+budgetBasis+'</small></div>')+
 '<details class="k832-budget-tools"'+(shopBudgetOpen?' open':'')+'><summary>'+(bsum.weeklyBudget===null?'Set a weekly target & log spending':'Budget settings & spend history')+'</summary><div class="k832-budget-controls"><label class="k730-budget-input"><small>Weekly target ($)</small><input id="k730-budget-limit" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Set amount" value="'+escH(bsum.weeklyBudget??'')+'"></label><button type="button" class="lhk-outline" id="k730-log-spend">Log spend</button></div>'+historyHtml+'</details></section>';
 root.innerHTML='<div class="k730-workspace k832-shopping">'+
 '<div class="k829-shopping-layout"><div class="k829-shopping-main">'+
 '<section class="k730-card k832-shopping-overview"><div class="k730-between"><h3>Shopping progress</h3><strong>'+done.length+' of '+items.length+' purchased</strong></div><div class="lhk-progress" role="progressbar" aria-label="Shopping progress" aria-valuenow="'+pct+'" aria-valuetext="'+done.length+' of '+items.length+' purchased" aria-valuemin="0" aria-valuemax="100"><span style="width:'+pct+'%"></span></div>'+
 '<div class="k730-tools"><label class="lhk-search-wrap"><input id="k730-shop-search" type="search" aria-label="Search shopping list" placeholder="Find an ingredient…" value="'+escH(shopSearch)+'"></label>'+kitchenTabsFilter([['all','All · '+items.length],['pending','To buy · '+pending.length],['done','Purchased · '+done.length]],shopFilter,'data-k730-shop-filter')+'</div>'+
 '<form id="k730-quick-add" class="k730-quick-add"><input name="name" required aria-label="Ingredient name" placeholder="Ingredient name"><input name="quantity" aria-label="Quantity or note" placeholder="Quantity or note"><button type="submit" class="lhk-add">Add ingredient</button></form></section>'+
 '<div id="k730-shopping-results"></div></div>'+budget+'</div><details class="k730-help"><summary>How Pantry and Shopping List work together</summary><p>Checking an item marks it purchased only. Use Add to Pantry to mark it On Hand as well. Related ingredient forms are not automatically interchangeable.</p></details></div>';
 root.querySelector('#k730-shop-search').oninput=e=>{shopSearch=e.target.value;drawShopping730()};
 root.querySelectorAll('[data-k730-shop-filter]').forEach(b=>b.onclick=()=>{shopFilter=b.dataset.k730ShopFilter;renderShopping();root.querySelector('[data-k730-shop-filter="'+shopFilter+'"]')?.focus({preventScroll:true})});
 const budgetTools=root.querySelector('.k832-budget-tools');budgetTools.ontoggle=()=>{if(budgetTools.isConnected)shopBudgetOpen=budgetTools.open;};
 root.querySelector('#k730-budget-limit')?.addEventListener('change',e=>{const raw=e.target.value.trim(),n=raw===''?null:Number(raw);if(n!==null&&(!Number.isFinite(n)||n<0)){toast('Enter a valid non-negative budget');return}const focused=document.activeElement===e.target;budgetConfig().weeklyLimit=n===null?'':Math.round(n*100)/100;save();renderShopping();if(focused)root.querySelector('#k730-budget-limit')?.focus({preventScroll:true});});
 root.querySelector('#k730-log-spend')?.addEventListener('click',()=>{if(!bsum.pricedCount&&!bsum.actualCount){toast('Add an estimated or actual price to any item first');return}budgetConfig().history.push({id:'shop-'+Date.now(),date:new Date().toISOString().slice(0,10),itemCount:bsum.itemCount,purchasedCount:bsum.purchasedCount,estimatedTotal:bsum.estimatedTotal,actualTotal:bsum.actualTotal});save();renderShopping();toast('Saved grocery spend snapshot')});
 root.querySelector('#k730-quick-add').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),name=String(f.get('name')||'').trim(),quantity=String(f.get('quantity')||'').trim();if(!name)return;if(!addToShopping(name,quantity)){toast('Already on your shopping list');return}save();shopFilter='all';shopSearch='';renderShopping();root.querySelector('[name="name"]')?.focus()};
 drawShopping730();
}
function drawShopping730(){
 const root=document.getElementById('k730-shopping-results');if(!root)return;
 const items=(state.shopping||[]).filter(x=>!shopSearch||I.normalize([x.name,x.quantity].join(' ')).includes(I.normalize(shopSearch)));
 const shopPriceTag=x=>{const price=v=>v!==''&&v!=null&&Number.isFinite(Number(v))?Number(v):null,a=price(x.actualPrice),e=price(x.estimatedPrice);return '<span class="k829-prices">'+(a!==null?'<span class="k730-price-tag">Paid '+moneyLabel(a)+'</span>':'')+'<span class="k730-price-tag">'+(e===null?'Estimate not entered':'Est. '+moneyLabel(e))+'</span></span>';};
 const row=x=>{
  const match=pantryMatch(x.name),onHand=match.status==='On Hand';
  const pantry=onHand?'On hand in Pantry':match.status==='Low'?'Low in Pantry':match.status==='Need to Buy'?'Pantry marked Need to Buy':['suggested','conflict'].includes(match.kind)?'Pantry match needs review':'Pantry status unknown';
  return '<div class="k730-shop-row '+(x.done?'is-purchased':'')+'"><label class="k730-check"><input type="checkbox" aria-label="Purchased '+escH(x.name)+'" data-lhk-shop-check="'+escH(x.id)+'" '+(x.done?'checked':'')+'><span aria-hidden="true"></span></label><button type="button" class="k730-shop-name" data-lhk-edit-shop="'+escH(x.id)+'"><strong>'+escH(x.name)+'</strong><small>'+escH([x.quantity,pantry].filter(Boolean).join(' · '))+'</small>'+shopPriceTag(x)+'</button><button type="button" class="lhk-outline k730-stock" data-lhk-stock="'+escH(x.id)+'" '+(onHand&&x.done?'disabled':'')+'>'+(onHand&&x.done?'In Pantry':'Add to Pantry')+'</button><button type="button" class="k730-chevron" aria-label="Edit '+escH(x.name)+'" data-lhk-edit-shop="'+escH(x.id)+'">›</button></div>';
 };
 const section=(label,rows,completed)=>'<section class="k730-card k730-list"><div class="k730-between"><h3>'+label+'</h3><span>'+rows.length+' items</span></div>'+(rows.length?rows.map(row).join(''):'<p class="k730-empty">Nothing here'+(shopSearch?' matching your search':'')+'.</p>')+(completed&&rows.length?'<button type="button" class="k730-text-action" data-k730-clear>Clear purchased items</button>':'')+'</section>';
 root.innerHTML=(shopFilter!=='done'?section('To buy',items.filter(x=>!x.done),false):'')+(shopFilter!=='pending'?section('Purchased',items.filter(x=>x.done),true):'');
 root.querySelectorAll('[data-lhk-shop-check]').forEach(b=>b.onchange=()=>{const x=(state.shopping||[]).find(v=>String(v.id)===b.dataset.lhkShopCheck);if(x){x.done=b.checked;save();renderShopping()}});
 root.querySelectorAll('[data-lhk-edit-shop]').forEach(b=>b.onclick=()=>openEditor('shopping',b.dataset.lhkEditShop));
 root.querySelectorAll('[data-lhk-stock]').forEach(b=>b.onclick=()=>{const x=(state.shopping||[]).find(v=>String(v.id)===b.dataset.lhkStock);if(x&&setShoppingItemOnHand(x)){toast(x.name+' marked Purchased and On Hand');renderShopping()}});
 const clear=root.querySelector('[data-k730-clear]');if(clear)clear.onclick=()=>{const ids=new Set(items.filter(x=>x.done).map(x=>x.id));if(ids.size&&confirm('Clear '+ids.size+' purchased items from this shopping list? Pantry will not change.')){state.shopping=state.shopping.filter(x=>!ids.has(x.id));save();renderShopping()}};
}
function scoreMake730(r){
 const rows=Array.isArray(r.ingredientRows)&&r.ingredientRows.length?r.ingredientRows:I.parse(r.ingredients||'');
 const review=rows.filter(x=>!x.optional&&['recipe-reference','unavailable-source','alternatives','compound','generic-review'].includes(x.auditStatus||Q.flagRaw(x.raw||x.name).status));
 const required=(I.groceryRows?I.groceryRows(r):rows).filter(x=>String(x.name||'').trim());
 const matched=required.map(row=>({row,m:pantryMatch(row.name)}));
 const missing=matched.filter(x=>x.m.status!=='On Hand');
 const total=matched.length,have=total-missing.length,pct=total?Math.round(have/total*100):0;
 const kind=!total||review.length?'review':!missing.length?'ready':missing.length<=2?'almost':'missing';
 return {r,total,have,pct,missing,review,kind};
}
function renderMake(){
 const root=document.getElementById('kitchenBody'),scores=(state.recipes||[]).map(scoreMake730);
 root.innerHTML='<div class="k730-workspace">'+k730Summary([['ready',scores.filter(x=>x.kind==='ready').length,'Ready to make'],['almost',scores.filter(x=>x.kind==='almost').length,'Almost ready'],['all',scores.length,'All recipes']],'data-k730-make-summary',makeFilter)+
 '<div class="k730-tools"><label class="lhk-search-wrap"><input id="k730-make-search" type="search" aria-label="Search recipes" placeholder="Search recipes or ingredients…" value="'+escH(makeSearch)+'"></label><select id="k730-make-sort" aria-label="Sort recipes"><option value="missing">Fewest missing</option><option value="pct">Highest match</option><option value="name">Recipe name</option></select></div>'+
 kitchenTabsFilter([['all','All recipes'],['ready','Ready now'],['almost','1–2 missing'],['missing','3+ missing'],['review','Needs review']],makeFilter,'data-k730-make-filter')+
 '<div id="k730-make-results"></div><details class="k730-help"><summary>How recipe readiness is calculated</summary><p>Only exact or confirmed On Hand matches count. Optional ingredients are excluded. Low stock is not counted as available; quantities are not validated. Recipes with unclear ingredient sources need review.</p></details></div>';
 root.querySelector('#k730-make-search').oninput=e=>{makeSearch=e.target.value;makeLimit=24;drawMake730(scores)};
 const sort=root.querySelector('#k730-make-sort');sort.value=makeSort;sort.onchange=()=>{makeSort=sort.value;makeLimit=24;drawMake730(scores)};
 root.querySelectorAll('[data-k730-make-summary],[data-k730-make-filter]').forEach(b=>b.onclick=()=>{makeFilter=b.dataset.k730MakeFilter||b.dataset.k730MakeSummary;makeLimit=24;renderMake()});
 drawMake730(scores);
}
function drawMake730(scores){
 const root=document.getElementById('k730-make-results');if(!root)return;
 const q=I.normalize(makeSearch),rank={ready:0,almost:1,missing:2,review:3},labels={ready:'Ready to make',almost:'Almost ready',missing:'Missing ingredients',review:'Needs review'};
 const list=scores.filter(x=>(makeFilter==='all'||x.kind===makeFilter)&&(!q||I.normalize([x.r.name,x.r.category,x.r.cuisine,...I.names(x.r)].join(' ')).includes(q))).sort((a,b)=>makeSort==='name'?String(a.r.name).localeCompare(String(b.r.name)):rank[a.kind]-rank[b.kind]||(makeSort==='pct'?b.pct-a.pct:a.missing.length-b.missing.length)||String(a.r.name).localeCompare(String(b.r.name)));
 root.innerHTML='<div class="k730-between k730-results"><strong>'+list.length+' recipe'+(list.length===1?'':'s')+'</strong><span>Based on your Pantry</span></div><div class="k730-make-grid">'+list.slice(0,makeLimit).map(x=>'<article class="k730-card k730-recipe">'+photoHtml(x.r)+'<div class="k730-recipe-body"><div class="k730-between"><span class="k730-readiness" data-kind="'+x.kind+'">'+labels[x.kind]+'</span><strong>'+x.pct+'%</strong></div><h3>'+escH(x.r.name)+'</h3><small>'+escH([x.r.category,x.r.prepTime].filter(Boolean).join(' · '))+'</small><div class="lhk-progress" role="progressbar" aria-label="Ingredient match" aria-valuenow="'+x.pct+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+x.pct+'%"></span></div><small>'+x.have+' of '+x.total+' required ingredients on hand</small>'+
 (x.missing.length?'<div class="k730-missing"><strong>Still need</strong><p>'+escH(x.missing.slice(0,4).map(y=>y.row.name).join(', '))+(x.missing.length>4?' + '+(x.missing.length-4)+' more':'')+'</p></div>':'')+
 (x.review.length?'<small>Review '+x.review.length+' unclear ingredient line(s).</small>':'')+
 '<div class="k730-recipe-actions"><button type="button" class="lhk-outline" data-lhk-make-recipe="'+escH(x.r.id)+'">Open recipe</button>'+(x.missing.length?'<button type="button" class="lhk-add" data-k730-add-missing="'+escH(x.r.id)+'">Review missing</button>':'')+'</div></div></article>').join('')+'</div>'+(!list.length?'<section class="k730-card k730-empty">No recipes match this view.</section>':'')+(list.length>makeLimit?'<button type="button" class="lhk-outline k730-more" data-k730-more>Show more recipes ('+(list.length-makeLimit)+' remaining)</button>':'');
 root.querySelectorAll('[data-lhk-make-recipe]').forEach(b=>b.onclick=()=>openDetails(b.dataset.lhkMakeRecipe));
 root.querySelectorAll('[data-k730-add-missing]').forEach(b=>b.onclick=()=>{const x=scores.find(y=>String(y.r.id)===b.dataset.k730AddMissing);if(!x)return;const pane=createDrawer(x.r.name,'MISSING INGREDIENTS','<section class="lhk-detail-section"><p>Select ingredients to add to your Shopping List. Similar or conflicting pantry matches may need review first.</p>'+x.missing.map((y,i)=>'<label class="k730-pick"><input type="checkbox" data-k730-pick="'+i+'" '+(y.m.kind==='suggested'||y.m.kind==='conflict'||Q.alreadyOnShoppingList(y.row.name,state.shopping)?'':'checked')+'><span><strong>'+escH(y.row.name)+'</strong><small>'+escH([y.row.quantity,y.row.unit].filter(Boolean).join(' '))+' · '+escH(y.m.kind==='suggested'?'Possible pantry match':y.m.kind==='conflict'?'Pantry conflict':y.m.status)+'</small></span></label>').join('')+'</section>','<button type="button" class="lhk-outline" data-lhk-close>Cancel</button><button type="button" class="lhk-add" data-k730-confirm>Add selected</button>');pane.querySelector('[data-k730-confirm]').onclick=()=>{let n=0;for(const b of pane.querySelectorAll('[data-k730-pick]:checked')){const y=x.missing[Number(b.dataset.k730Pick)];if(y&&addToShopping(y.row.name,[y.row.quantity,y.row.unit].filter(Boolean).join(' ')))n++}if(n)save();closeDrawer();toast(n?n+' ingredients added':'No new ingredients added');renderMake()}});
 const more=root.querySelector('[data-k730-more]');if(more)more.onclick=()=>{makeLimit+=24;drawMake730(scores)};
 hookPhotos(root);
}
let mealWeekOffset=0;
function todayLocalISO(){return typeof todayISO==='function'?todayISO():new Date().toISOString().slice(0,10);}
function fmtMealDate(d,opts={weekday:'short',month:'short',day:'numeric'}){return new Date(d+'T12:00:00Z').toLocaleDateString(undefined,{...opts,timeZone:'UTC'});}
function syncTodayMealSlot(date,slot,label){
 if(!['Breakfast','Lunch','Dinner'].includes(slot))return;
 state.settings.todayPlannerV734=state.settings.todayPlannerV734||{};
 state.settings.todayPlannerV734.meals=state.settings.todayPlannerV734.meals||{};
 if(!label){
  if(state.settings.todayPlannerV734.meals[date]){
   delete state.settings.todayPlannerV734.meals[date][slot];
   if(!Object.keys(state.settings.todayPlannerV734.meals[date]).length)delete state.settings.todayPlannerV734.meals[date];
  }
  return;
 }
 state.settings.todayPlannerV734.meals[date]=state.settings.todayPlannerV734.meals[date]||{};
 state.settings.todayPlannerV734.meals[date][slot]=label;
}
function openWeekGroceryReview(summary){
 const list=summary?.missingItems||[];
 if(!list.length){toast('All ingredients for this week are already in your Pantry');return;}
 const body='<section class="lhk-detail-section"><p>Review missing ingredients needed across this week’s planned recipes. Items already on your Shopping List are unchecked by default.</p>'+
  list.map((item,i)=>{
   const m=pantryMatch(item.name);
   const skipDefault=item.onShoppingList||m.kind==='suggested'||m.kind==='conflict';
   const qtyLabel=item.quantities.length?item.quantities.slice(0,2).join(' + '):'';
   return '<label class="k730-pick"><input type="checkbox" data-k825-pick="'+i+'" '+(skipDefault?'':'checked')+'><span><strong>'+escH(item.name)+'</strong><small>'+
    escH([qtyLabel,item.recipeNames.join(', '),item.onShoppingList?'Already on shopping list':m.kind==='suggested'?'Possible pantry match':m.status].filter(Boolean).join(' · '))+
    '</small></span></label>';
  }).join('')+'</section>';
 const pane=createDrawer('Missing week ingredients','KITCHEN / MEAL PLANNER',body,'<button type="button" class="lhk-outline" data-lhk-close>Cancel</button><button type="button" class="lhk-add" id="k825-confirm-shop">Add selected</button>');
 pane.querySelector('#k825-confirm-shop').onclick=()=>{
  let added=0;
  for(const box of pane.querySelectorAll('[data-k825-pick]:checked')){
   const item=list[Number(box.dataset.k825Pick)];
   if(item&&addToShopping(item.name,item.quantities[0]||''))added++;
  }
  if(added)save();
  closeDrawer();
  toast(added?'Added '+added+' ingredient(s) to Shopping List':'No new items added');
  if(kitchenTab==='planner')renderMealPlanner();
 };
}
function openMealSlotDrawer(dateStr,slot){
 const dates=I.mealWeekDates(todayLocalISO(),mealWeekOffset);
 const dayChoices=dates.includes(dateStr)?dates:[dateStr,...dates];
 const todayMeals=state.settings?.todayPlannerV734?.meals;
 const current=I.getMealSlot(state.settings,dateStr,slot,todayMeals);
 const recipes=[...(state.recipes||[])].sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')));
 const recipeOptions='<option value="">No recipe linked</option>'+recipes.map(r=>'<option value="'+escH(r.id)+'" '+(String(current?.recipeId||'')===String(r.id)?'selected':'')+'>'+escH(r.name||'Untitled recipe')+'</option>').join('');
 const pane=document.createElement('dialog');
 pane.className='k825-editor';
 pane.setAttribute('aria-labelledby','k825-editor-title');
 pane.innerHTML='<form id="k825-slot-form" class="k825-drawer-form">'+
  '<header class="k825-editor-head"><h2 id="k825-editor-title">'+(current?'Edit planned meal':'Plan meal')+'</h2><button type="button" class="btn" data-k825-close aria-label="Close meal editor">×</button></header>'+
  '<div class="k825-editor-body"><div class="k825-meal-name"><label class="k825-field">Meal name<input autofocus id="k825-slot-label" type="text" aria-describedby="k825-meal-error" placeholder="Name your meal" value="'+escH(current?.label||'')+'"></label><p id="k825-meal-error" role="alert"></p></div>'+
  '<div class="k825-editor-facts"><label class="k825-field">Day<select id="k825-slot-date">'+dayChoices.map(d=>'<option value="'+escH(d)+'" '+(d===dateStr?'selected':'')+'>'+escH(fmtMealDate(d))+'</option>').join('')+'</select></label>'+
  '<label class="k825-field">Meal slot<select id="k825-slot-name">'+I.MEAL_SLOTS.map(s=>'<option value="'+escH(s)+'" '+(s===slot?'selected':'')+'>'+escH(s)+'</option>').join('')+'</select></label>'+
  '<label class="k825-field">Servings<input id="k825-slot-servings" type="number" min="1" max="24" step="1" value="'+escH(current?.servings||1)+'"></label></div>'+
  '<section class="k825-editor-card"><label class="k825-field">Linked recipe<select id="k825-slot-recipe">'+recipeOptions+'</select></label>'+
  '<label class="k825-field">Prep notes<textarea id="k825-slot-notes" rows="2" placeholder="Prep ahead, sides, leftovers…">'+escH(current?.notes||'')+'</textarea></label>'+
  '<label class="k825-check-row"><input id="k825-sync-today" type="checkbox" '+(slot==='Snack'?'disabled':'checked')+'><span>Also show in Today’s meals card</span></label></section></div>'+
  '<footer class="k825-editor-actions">'+(current?'<button type="button" class="btn k825-remove" id="k825-clear-slot-btn">Remove meal</button>':'')+
  '<button type="button" class="btn" data-k825-close>Cancel</button><button type="submit" class="btn primary">Save meal</button></footer></form>';
 const opener=document.activeElement;
 document.body.append(pane);applyKitchenPalette(pane);
 pane.querySelectorAll('[data-k825-close]').forEach(b=>b.onclick=()=>pane.close());
 pane.addEventListener('close',()=>{pane.remove();if(opener?.isConnected)opener.focus({preventScroll:true});},{once:true});
 pane.showModal();
 function finish(d,s,message){
  save();pane.close();renderMealPlanner();
  const row=[...document.querySelectorAll('[data-k825-slot]')].find(el=>el.dataset.k825Slot===d+'|'+s);
  row?.querySelector('[data-k825-edit-slot]')?.focus({preventScroll:true});
  toast(message);
 }
 const rSel=pane.querySelector('#k825-slot-recipe'),lIn=pane.querySelector('#k825-slot-label'),sSel=pane.querySelector('#k825-slot-name'),tChk=pane.querySelector('#k825-sync-today');
 const error=pane.querySelector('#k825-meal-error');
 function clearError(){error.textContent='';lIn.removeAttribute('aria-invalid');}
 lIn.addEventListener('input',clearError);
 pane.querySelector('#k825-slot-notes').addEventListener('input',clearError);
 let lastRecipeName=recipes.find(r=>String(r.id)===String(rSel.value))?.name||'';
 rSel.onchange=()=>{
  clearError();
  const chosen=recipes.find(r=>String(r.id)===String(rSel.value));
  if(chosen&&(!lIn.value.trim()||lIn.value.trim()===lastRecipeName))lIn.value=chosen.name||'';
  lastRecipeName=chosen?.name||'';
 };
 sSel.onchange=()=>{tChk.disabled=sSel.value==='Snack';tChk.checked=!tChk.disabled;};
 pane.querySelector('#k825-clear-slot-btn')?.addEventListener('click',()=>{
  I.setMealSlot(state.settings,dateStr,slot,null);
  if(state.settings?.todayPlannerV734?.meals?.[dateStr]?.[slot])syncTodayMealSlot(dateStr,slot,'');
  finish(dateStr,slot,'Cleared meal slot');
 });
 pane.querySelector('#k825-slot-form').onsubmit=e=>{
  e.preventDefault();
  const d=pane.querySelector('#k825-slot-date').value,s=sSel.value,rid=rSel.value;
  const chosen=recipes.find(r=>String(r.id)===String(rid));
  const label=(lIn.value.trim()||chosen?.name||'').trim(),notes=pane.querySelector('#k825-slot-notes').value.trim(),servings=Number(pane.querySelector('#k825-slot-servings').value)||1;
  if(!rid&&!label&&!notes){error.textContent='Choose a recipe or enter a meal name.';lIn.setAttribute('aria-invalid','true');lIn.focus();return;}
  I.setMealSlot(state.settings,d,s,{recipeId:rid,label,servings,notes});
  if(tChk.checked&&['Breakfast','Lunch','Dinner'].includes(s))syncTodayMealSlot(d,s,label||chosen?.name||'');
  finish(d,s,'Saved meal plan');
 };
}
function mealSlotIcon(slot){
 const paths={Breakfast:'M3 17h18M5 13a7 7 0 0 1 14 0M12 3v2M4 6l2 2m14-2-2 2',Lunch:'M3 12h18a8 8 0 0 1-16 0m4 7v2m6-2v2M9 4v4m6-4v4',Dinner:'M5 3v6a3 3 0 0 0 6 0V3M8 3v18m11 0V3c-4 2-4 7-4 10h4',Snack:'M12 7c-2-4-8-3-8 3 0 5 3 10 6 10l2-1 2 1c3 0 6-5 6-10 0-6-6-7-8-3Zm0 0c0-3 1-4 3-5'};
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[slot]+'"/></svg>';
}
function renderMealPlanner(){
 const root=document.getElementById('kitchenBody');if(!root)return;
 const today=todayLocalISO(),dates=I.mealWeekDates(today,mealWeekOffset),todayMeals=state.settings?.todayPlannerV734?.meals;
 const recipes=state.recipes||[],recipeMap=new Map(recipes.map(r=>[String(r.id),r]));
 const summary=I.weekMealSummary(state.settings,recipes,state.pantry||[],state.shopping||[],dates,todayMeals,{isOnHand:n=>pantryMatch(n).status==='On Hand',exactKey:n=>Q.exactKey(n),alreadyOnList:n=>Q.alreadyOnShoppingList(n,state.shopping)});
 const rangeLabel=fmtMealDate(dates[0],{month:'short',day:'numeric'})+' – '+fmtMealDate(dates[6],{month:'short',day:'numeric'});
 const cards=dates.map(d=>{
  const isToday=d===today;
  const daySlots=I.MEAL_SLOTS.map(slot=>({slot,entry:I.getMealSlot(state.settings,d,slot,todayMeals)}));
  const slotsHtml=daySlots.map(({slot,entry})=>{
   const rec=entry?.recipeId?recipeMap.get(String(entry.recipeId)):null;
   const attrs=' data-k825-edit-slot="'+escH(d)+'" data-k825-slot-name="'+escH(slot)+'"';
   const icon='<span class="k825-slot-mark">'+mealSlotIcon(slot)+'</span>';
   if(!entry){
    return '<div class="k825-slot-row" data-k825-slot="'+escH(d+'|'+slot)+'"><button type="button" class="k825-slot-empty"'+attrs+' aria-label="Add '+escH(slot.toLowerCase()+' on '+fmtMealDate(d))+'">'+icon+'<span>'+escH(slot)+'</span><span class="k825-slot-plus" aria-hidden="true">+</span></button></div>';
   }
   const rc=rec&&I.recipeCostSummary?I.recipeCostSummary(rec):null;
   const costPill=rc&&rc.totalCost!==null?'<span class="lhk-cost-pill">'+moneyLabel(rc.perServing!==null&&entry.servings>0?rc.perServing*entry.servings:rc.totalCost)+'</span>':'';
   const titleHtml=rec?'<button type="button" class="k825-slot-title" data-k825-open-recipe="'+escH(rec.id)+'">'+escH(entry.label||rec.name)+'</button>':
    '<button type="button" class="k825-slot-title" data-k825-edit-slot="'+escH(d)+'" data-k825-slot-name="'+escH(slot)+'">'+escH(entry.label||entry.notes)+'</button>';
   const metaText=[entry.servings>1?entry.servings+' servings':'',entry.fromToday?'Synced from Today':'',entry.notes].filter(Boolean).join(' · ');
   return '<div class="k825-slot-row is-planned" data-k825-slot="'+escH(d+'|'+slot)+'">'+icon+'<div class="k825-slot-copy"><span class="k825-slot-label">'+escH(slot)+'</span><div class="k825-slot-fill">'+titleHtml+costPill+'</div>'+(metaText?'<small class="k825-slot-meta">'+escH(metaText)+'</small>':'')+'</div><button type="button" class="k825-icon-btn" aria-label="Edit '+escH(slot+' on '+fmtMealDate(d))+'"'+attrs+'>✎</button></div>';
  }).join('');
  const planned=daySlots.filter(x=>x.entry).length;
  return '<article class="k825-day-card'+(isToday?' is-today':'')+'" data-k825-day="'+escH(d)+'"><header class="k825-day-head"><time datetime="'+escH(d)+'" class="k825-date-tile"><span>'+escH(fmtMealDate(d,{month:'short'}))+'</span><strong>'+Number(d.slice(-2))+'</strong></time><div><h3>'+escH(fmtMealDate(d,{weekday:'long'}))+'</h3><small>'+planned+' of '+daySlots.length+' meals planned</small></div>'+(isToday?'<span class="k825-today-pill">Today</span>':'')+'</header><div class="k825-day-slots">'+slotsHtml+'</div></article>';
 }).join('');
 root.innerHTML='<div class="k730-workspace" data-k825-planner>'+
  '<section class="k730-card k825-planner-bar"><div class="k825-planner-nav"><h3 class="k825-planner-range" aria-live="polite">'+escH(rangeLabel)+'</h3><div class="k825-planner-actions"><button type="button" class="lhk-outline" data-k825-week="-1" aria-label="Previous week">‹ Prev</button><button type="button" class="lhk-outline" data-k825-week="0">This week</button><button type="button" class="lhk-outline" data-k825-week="1" aria-label="Next week">Next ›</button></div></div>'+
  '<div class="k825-planner-actions"><button type="button" class="lhk-add" id="k825-add-missing" '+(summary.missingItems.length?'':'disabled')+'>Add missing groceries</button><button type="button" class="lhk-outline" id="k825-copy-prev">Copy previous week</button><button type="button" class="lhk-outline" id="k825-clear-week" '+(summary.plannedSlots?'':'disabled')+'>Clear week</button></div></section>'+
  '<div class="k825-planner-grid">'+cards+'</div>'+
  '<section class="k730-card k825-week-summary" aria-label="Week summary"><div class="k825-summary-cell"><strong>'+summary.plannedSlots+'</strong><span>Planned meals</span></div><div class="k825-summary-cell"><strong>'+summary.uniqueRecipes+'</strong><span>Linked recipes</span></div>'+
  '<button type="button" class="k825-summary-cell" data-k825-summary="missing" '+(summary.missingItems.length?'':'disabled')+'><strong>'+summary.missingItems.length+'</strong><span>Missing groceries</span></button>'+
  (summary.estimatedWeekCost!==null?'<p class="k825-cost-note">Estimated recipe cost for the week: '+moneyLabel(summary.estimatedWeekCost)+'</p>':'')+'</section></div>';
 root.querySelectorAll('[data-k825-week]').forEach(b=>b.onclick=()=>{const v=Number(b.dataset.k825Week);mealWeekOffset=v===0?0:mealWeekOffset+v;renderMealPlanner();root.querySelector('[data-k825-week="'+v+'"]')?.focus({preventScroll:true});});
 root.querySelector('[data-k825-summary="missing"]')?.addEventListener('click',()=>openWeekGroceryReview(summary));
 root.querySelector('#k825-add-missing')?.addEventListener('click',()=>openWeekGroceryReview(summary));
 root.querySelector('#k825-copy-prev')?.addEventListener('click',()=>{
  const prevDates=I.mealWeekDates(today,mealWeekOffset-1);
  const n=I.copyMealWeek(state.settings,prevDates,dates,todayMeals);
  if(n){save();renderMealPlanner();toast('Copied '+n+' meal(s) into empty slots');}else toast('No empty slots to copy from previous week');
 });
 root.querySelector('#k825-clear-week')?.addEventListener('click',()=>{
  if(!confirm('Clear all Kitchen meal planner entries for '+rangeLabel+'? Saved recipes and pantry records will not change.'))return;
  for(const d of dates)for(const slot of I.MEAL_SLOTS)I.setMealSlot(state.settings,d,slot,null);
  save();renderMealPlanner();toast('Cleared Kitchen meal week');
 });
 root.querySelectorAll('[data-k825-edit-slot]').forEach(b=>b.onclick=()=>openMealSlotDrawer(b.dataset.k825EditSlot,b.dataset.k825SlotName));
 root.querySelectorAll('[data-k825-open-recipe]').forEach(b=>b.onclick=()=>openIngredientReview(b.dataset.k825OpenRecipe));
}
renderKitchenTab=function(){
 if(kitchenTab==='recipes')renderRecipeLibrary();
 else if(kitchenTab==='pantry')renderPantry();
 else if(kitchenTab==='shopping')renderShopping();
 else if(kitchenTab==='planner')renderMealPlanner();
 else renderMake();
};
function createDrawer(title,kicker,body,footer){
 closeDrawer();
 drawerReturn=document.activeElement;
 const layer=document.createElement('div');layer.id='lhk-drawer';layer.className='lhk-drawer';
 layer.innerHTML='<div class="lhk-scrim" data-lhk-close></div><section class="lhk-panel" role="dialog" aria-modal="true" aria-labelledby="lhk-panel-title" tabindex="-1">'+
  '<header><div class="lhk-panel-top"><span>'+escH(kicker)+'</span><button data-lhk-close type="button" aria-label="Close panel">×</button></div><h2 id="lhk-panel-title">'+escH(title)+'</h2></header>'+
  '<div class="lhk-panel-content">'+body+'</div><footer>'+footer+'</footer></section>';
 document.body.appendChild(layer);applyKitchenPalette(layer);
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
 openIngredientReview(id,!!pane?.querySelector('.lhk-pantry-review')?.open);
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
 if(!variants.length)return openIngredientReview(recipeId,true);
 const body='<section class="lhk-detail-section"><h3>Are these the same ingredient for your recipe?</h3>'+
  '<p><strong>'+escH(name)+'</strong> may belong to the same ingredient family, but its cut, preparation or form could be different. For example, chicken thighs are not automatically cooked shredded chicken.</p>'+
  '<p>Confirm a match only if the ingredient you have actually works for this recipe. Original ingredient names and instructions will not change.</p>'+
  variants.map(x=>'<div class="lhk-match-review-row"><div><strong>'+escH(x.name)+'</strong><small>'+escH(x.status||'Unknown')+' in your Pantry</small></div>'+
  '<button class="lhk-outline" type="button" data-lhk-confirm-pantry="'+escH(x.id)+'">Use this item</button></div>').join('')+
  '</section>';
 const panel=createDrawer('Review pantry match','KITCHEN / INGREDIENT MATCH',body,'<button class="lhk-outline" data-lhk-return-to-recipe type="button">Back to recipe</button>');
 panel.querySelector('[data-lhk-return-to-recipe]').onclick=()=>openIngredientReview(recipeId,true);
 panel.querySelectorAll('[data-lhk-confirm-pantry]').forEach(b=>b.onclick=()=>{
  const item=state.pantry.find(x=>String(x.id)===String(b.dataset.lhkConfirmPantry));if(!item)return;
  if(!confirm('Use "'+item.name+'" for "'+name+'"? This only links pantry availability; it does not rewrite the ingredient or its preparation.'))return;
  settings().ingredientMatches=settings().ingredientMatches||{};
  settings().ingredientMatches[Q.exactKey(name)]=item.id;save();toast('Pantry match reviewed');openIngredientReview(recipeId,true);
 });
}
function openDetails(id){openEditor('recipe',id)}
function ingredientReadingList(rows){
 const lines=rows.map(x=>{
  const original=x.raw&&C.parseLine(x.raw);
  return original&&['name','unit','quantity'].every(k=>String(x[k]||'')===String(original[k]||''))?x.raw:I.serialize([x]);
 }).filter(Boolean);
 return lines.length?'<ul class="lhk-ingredient-list">'+lines.map(line=>'<li>'+escH(line)+'</li>').join('')+'</ul>':'<p>No ingredients added yet.</p>';
}
function instructionReadingList(steps){
 if(!steps.length)return '<p>No instructions added yet.</p>';
 const intro=steps.filter(step=>step.number==null).map(step=>'<p class="lhk-instruction-intro">'+escH(step.text)+'</p>').join('');
 const numbered=steps.filter(step=>Number.isInteger(step.number));
 return intro+(numbered.length?'<ol class="lhk-instruction-list">'+numbered.map(step=>'<li value="'+step.number+'">'+escH(step.text)+'</li>').join('')+'</ol>':'');
}
function openIngredientReview(id,showPantry=false){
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
  const ic=I.ingredientCost?I.ingredientCost(x):null;
  return '<div class="lhk-ingredient-v645"><div class="lhk-ingredient-identity"><strong>'+escH(I.serialize([x])||name)+(ic!==null?' <span class="lhk-cost-pill">'+moneyLabel(ic)+'</span>':'')+'</strong>'+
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
 const cost=I.recipeCostSummary?I.recipeCostSummary(r):{totalCost:null,perServing:null};
 const costTag=cost.totalCost!==null?'<span class="lhk-cost-pill">'+moneyLabel(cost.totalCost)+(cost.perServing!==null?' · '+moneyLabel(cost.perServing)+'/serving':'')+'</span>':'';
 const body='<div class="lhk-cover-large">'+photoHtml(r)+'</div>'+
 '<div class="lhk-recipe-tags"><span>'+escH(r.category||'Recipe')+'</span><span>◷ '+escH(r.prepTime||'Time not set')+'</span><span>♧ '+escH(r.servings||'—')+' servings</span>'+costTag+'</div>'+
 '<div class="lhk-recipe-quick"><button type="button" data-lhk-detail-fav class="lhk-outline">'+(r.favorite?'♥ Favorite':'♡ Favorite')+'</button>'+
 '<button type="button" data-lhk-detail-tried class="lhk-outline">'+(r.tried?'✓ Tried':'Want to Try')+'</button>'+
 (/^https:\/\//i.test(r.link||'')?'<a href="'+escH(r.link)+'" target="_blank" rel="noopener noreferrer" class="lhk-outline">Original ↗</a>':'')+
 '</div><section class="lhk-detail-section"><h3>Ingredients <small>'+rows.length+' items</small></h3>'+
 ingredientReadingList(rows)+'<details class="lhk-ingredient-tools lhk-pantry-review"'+(showPantry?' open':'')+'><summary>Pantry &amp; shopping</summary>'+
 ingredientRows+
 '<div class="lhk-shopping-toolbar"><span data-lhk-selected-count>0 ingredients selected</span><button type="button" class="lhk-add-shopping" data-lhk-add-selected disabled>＋ Add selected to Shopping List</button></div>'+
 '</details><details class="lhk-ingredient-tools"><summary>Original ingredient measurements</summary><p class="lhk-raw">'+escH(r.rawIngredients||r.ingredients||'')+'</p></details></section>'+
 '<section class="lhk-detail-section"><h3>Instructions</h3>'+instructionReadingList(steps)+
 (preparationHints.length?'<details class="lhk-ingredient-tools"><summary>Preparation suggestions</summary><ul class="lhk-ingredient-list">'+preparationHints.map(h=>'<li>'+escH(h.text)+'</li>').join('')+'</ul></details>':'')+
 (steps.length?'<details class="lhk-ingredient-tools"><summary>Original instruction text</summary><p class="lhk-raw">'+escH(r.instructions||'')+'</p></details>':'')+'</section>'+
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
function showAppearance(legacyOnly=false){
 // Use Calendar's actual markup classes and stylesheet, not a lookalike drawer.
 if(document.getElementById('lhc-customize-overlay'))return;
 const defaults={...kitchenColors,density:'comfortable',ratio:'4/3',layout:'gallery',showPrep:true,showFeatured:true,showSnapshots:true};
 const old={...kitchenPalette(),density:settings().density||'comfortable',ratio:settings().ratio||'4/3',layout:recipeLayout||'gallery',showPrep:settings().showPrep!==false,showFeatured:settings().showFeatured!==false,showSnapshots:settings().showSnapshots!==false};
 const U=window.LifeHubUniversalCustomize;if(U&&legacyOnly!==true){const cards=[{id:'showFeatured',name:'Featured recipe',essential:true},{id:'showSnapshots',name:'Pantry & shopping summary',essential:true}],base={order:cards.map(c=>c.id),hidden:cards.filter(c=>!old[c.id]).map(c=>c.id)};return U.open({name:'Kitchen',title:'Customize Kitchen',values:U.pageValues('kitchen',{follow:false,accent:old.accent,bg:old.background,paper:old.card,ink:old.text,supportingText:old.muted,cardOutline:old.border,density:old.density,ratio:old.ratio,layout:old.layout,showPrep:old.showPrep}),cards,layouts:{default:base,...(state.settings.universalCustomizeV737?.kitchenLayouts||{})},layoutFields:[['density','Spacing','Space between cards.',['compact','comfortable']],['layout','Recipe view','Display your recipes.',['gallery','list','board']]],preferences:[['ratio','Photo crop','Recipe photo proportions.',[['4/3','4:3'],['1/1','Square']]],['showPrep','Preparation time','Show on recipe cards.','bool']],legacy:()=>showAppearance(true),onSave:(d,ls)=>{U.savePage('kitchen',d);state.settings.universalCustomizeV737.kitchenLayouts=ls;const t=U.pageTheme('kitchen');Object.assign(settings(),{accent:t.accent,background:t.bg,card:t.paper,button:t.accent,text:t.ink,muted:t.supportingText,border:t.cardOutline,density:d.density,ratio:d.ratio,layout:d.layout,showPrep:d.showPrep});recipeLayout=d.layout;save();renderKitchen();U.decoratePage();}});}
 const draft={...old},before=document.activeElement,root=document.getElementById('spaceBody');
 const pane=document.createElement('div');pane.id='lhc-customize-overlay';pane.dataset.kitchenCustomize='true';
 const color=(k,label)=>'<label class="lhc-custom-color-field"><span>'+label+'</span><input type="color" data-k721-color="'+k+'" value="'+draft[k]+'" aria-label="'+label+' color"></label>';
 const select=(k,label,opts)=>'<label class="lhc-custom-field"><span>'+label+'</span><select data-k722-pref="'+k+'">'+opts.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select></label>';
 const toggle=(k,label,help)=>'<label class="lhc-custom-toggle"><input type="checkbox" data-k722-pref="'+k+'"><span><strong>'+label+'</strong><small>'+help+'</small></span></label>';
 pane.innerHTML='<div class="lhc-custom-backdrop" data-lhc-custom-close aria-hidden="true"></div><section class="lhc-custom-panel" role="dialog" aria-modal="true" aria-labelledby="lhc-custom-title" aria-describedby="lhc-custom-description"><header class="lhc-custom-head"><div><span class="lhc-custom-eyebrow">YOUR KITCHEN, YOUR WAY</span><h2 id="lhc-custom-title">Customize Kitchen</h2><p id="lhc-custom-description">Make Kitchen feel like yours. Only Kitchen changes; your saved recipes and other spaces stay as they are.</p></div><button type="button" class="lhc-custom-close" data-lhc-custom-close aria-label="Close customization">×</button></header><div class="lhc-custom-body">'+
 '<fieldset class="lhc-custom-section"><legend>Appearance</legend><p>Start with a palette, then fine-tune your colors. Your choices preview on Kitchen.</p><div class="lhc-custom-presets">'+Object.entries(window.LifeHubColorPresetsV704.palettes).map(([k,p])=>'<button type="button" data-lh-color-preset="'+k+'" class="lhc-custom-preset"><span class="lhc-palette-dot" style="background:'+p.accent+'"></span>'+k[0].toUpperCase()+k.slice(1)+'</button>').join('')+'</div><div class="lhc-custom-colors">'+color('accent','Accent')+color('background','Page background')+color('card','Card background')+'</div><div class="lhc-custom-grid">'+select('density','Spacing',[['comfortable','Comfortable'],['compact','Compact']])+select('ratio','Photo crop',[['4/3','4:3 photography'],['1/1','Square']])+'</div></fieldset>'+
 '<fieldset class="lhc-custom-section"><legend>Additional colors</legend><p>Fine-tune individual elements if you prefer.</p><div class="lhc-custom-colors">'+color('button','Buttons')+color('text','Text')+color('muted','Secondary text')+color('border','Borders')+'</div></fieldset>'+
 '<fieldset class="lhc-custom-section"><legend>Kitchen layout</legend><div class="lhc-custom-grid">'+select('layout','Recipe view',[['gallery','Gallery'],['list','List'],['board','Board']])+'</div><div class="lhc-custom-toggle-group">'+toggle('showPrep','Show preparation time','Display preparation time on recipe cards.')+'</div></fieldset>'+
 '<fieldset class="lhc-custom-section"><legend>Overview cards</legend><p>Show only the information you want on your Kitchen page.</p><div class="lhc-custom-toggle-group">'+toggle('showFeatured','Featured recipe','Show a recipe suggestion and ingredient availability.')+toggle('showSnapshots','Pantry & shopping summary','Show ingredient and shopping counts.')+'</div></fieldset></div>'+
 '<footer class="lhc-custom-footer"><span id="lhc-custom-message" role="status">Live preview · Changes are saved only when you select Save.</span><div class="lhc-custom-footer-actions"><button type="button" data-k721-reset data-lhc-custom-reset class="lhc-custom-text">Reset defaults</button><button type="button" data-lhc-custom-close class="lhc-custom-outline">Cancel</button><button type="button" data-lhk-save-appearance class="lhc-custom-save">Save Kitchen</button></div></footer></section>';
 document.body.appendChild(pane);document.body.classList.add('lhc-customize-open');
 function preview(){applyKitchenPalette(pane,draft);applyKitchenPalette(root,draft);if(root){root.style.setProperty('--lhk-photo-ratio',draft.ratio==='1/1'?'1 / 1':'4 / 3');root.classList.toggle('k722-hide-feature',!draft.showFeatured);root.classList.toggle('k722-hide-snapshots',!draft.showSnapshots);root.querySelector('.lhk-gallery')?.classList.toggle('compact',draft.density==='compact');root.classList.toggle('k722-hide-prep',!draft.showPrep)}pane.querySelectorAll('[data-k721-color]').forEach(x=>x.value=draft[x.dataset.k721Color]);pane.querySelectorAll('[data-k722-pref]').forEach(x=>{const v=draft[x.dataset.k722Pref];if(x.type==='checkbox')x.checked=v;else x.value=v});window.LifeHubColorPresetsV704.mark(pane,draft.accent)}
 function close(saved=false){if(!saved){Object.assign(draft,old);preview()}document.removeEventListener('keydown',key,true);pane.remove();document.body.classList.remove('lhc-customize-open');if(before?.isConnected)before.focus()}
 function key(e){if(e.key==='Escape'){e.preventDefault();close();return}if(e.key!=='Tab')return;const nodes=[...pane.querySelectorAll('button,input,select')].filter(n=>!n.disabled&&n.offsetParent!==null);if(!nodes.length)return;if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0].focus()}}
 document.addEventListener('keydown',key,true);
 pane.querySelectorAll('[data-lhc-custom-close]').forEach(b=>b.onclick=()=>close());
 pane.querySelectorAll('[data-lh-color-preset]').forEach(b=>b.onclick=()=>{const p=window.LifeHubColorPresetsV704.choose(b.dataset.lhColorPreset);if(p){Object.assign(draft,p,{button:p.accent});preview()}});
 pane.querySelectorAll('[data-k721-color]').forEach(x=>x.oninput=()=>{draft[x.dataset.k721Color]=x.value;preview()});
 pane.querySelectorAll('[data-k722-pref]').forEach(x=>x.onchange=()=>{draft[x.dataset.k722Pref]=x.type==='checkbox'?x.checked:x.value;preview()});
 pane.querySelector('[data-k721-reset]').onclick=()=>{Object.assign(draft,defaults);preview()};
 pane.querySelector('[data-lhk-save-appearance]').onclick=()=>{Object.assign(settings(),kitchenPalette(draft),{density:draft.density,ratio:draft.ratio,showPrep:draft.showPrep,recipeLayout:draft.layout,showFeatured:draft.showFeatured,showSnapshots:draft.showSnapshots});delete settings().header;recipeLayout=draft.layout;save();close(true);syncBodyTheme();renderKitchen();toast('Kitchen appearance saved')};
 preview();pane.querySelector('.lhc-custom-close').focus();
}
function photoPreviewValue(){return photoFile?photoObjectUrl:photoRemove?'':photoUrlDraft||photo(editorCtx?.obj)}
function updateEditorPhotoPreview(){
 const el=document.querySelector('#editorBack .lhk-editor-image');if(!el)return;
 const val=photoPreviewValue();el.innerHTML=recipePlaceholder()+(val&&(/^https:\/\//i.test(val)||/^blob:/i.test(val)||/^\/api\/files\/download\?key=/.test(val))?
  '<img src="'+escH(val)+'" alt="Recipe cover preview">':'');
 el.querySelector('img')?.addEventListener('error',e=>{
  e.currentTarget.remove();
  const feedback=el.parentElement.querySelector('.lhk-photo-feedback');
  if(feedback)feedback.textContent='Couldn’t load this image. Try another photo or URL.';
 },{once:true});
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
 if(!recipeDraftRows){root.replaceChildren();return}
 const costSum=I.recipeCostSummary?I.recipeCostSummary({ingredientRows:recipeDraftRows,servings:document.querySelector('#editorBack [data-field="servings"]')?.value||editorCtx?.obj?.servings}):{totalCost:null,perServing:null};
 root.innerHTML=
 (costSum.totalCost!==null?'<p class="lhk-structured-cost">Ingredient total: <strong>'+moneyLabel(costSum.totalCost)+'</strong>'+(costSum.perServing!==null?' · '+moneyLabel(costSum.perServing)+' / serving':'')+'</p>':'')+
 recipeDraftRows.map((x,i)=>'<div class="lhk-structured-row"><input data-lhk-part="quantity" data-lhk-row="'+i+'" aria-label="Quantity '+(i+1)+'" value="'+escH(x.quantity||'')+'" placeholder="Qty">'+
 '<input data-lhk-part="unit" data-lhk-row="'+i+'" aria-label="Unit '+(i+1)+'" value="'+escH(x.unit||'')+'" placeholder="Unit">'+
 '<input data-lhk-part="name" data-lhk-row="'+i+'" aria-label="Ingredient '+(i+1)+'" value="'+escH(x.name||'')+'" placeholder="Ingredient">'+
 '<input class="lhk-cost-input" data-lhk-part="unitPrice" data-lhk-row="'+i+'" type="number" min="0" step="0.01" aria-label="Cost '+(i+1)+'" value="'+escH(x.unitPrice??'')+'" placeholder="$ Cost">'+
 '<button type="button" aria-label="Remove ingredient" data-lhk-remove-row="'+i+'">×</button></div>'+
 (x.confidence==='review'?'<small class="lhk-needs-review">Review: quantity or unit may be incomplete.</small>':'')).join('')+
 '<button class="lhk-outline" type="button" id="lhk-add-row">＋ Add ingredient row</button>';
 root.querySelectorAll('[data-lhk-part]').forEach(x=>x.oninput=()=>{const row=recipeDraftRows[Number(x.dataset.lhkRow)];if(x.dataset.lhkPart==='unitPrice'){const v=x.value.trim();if(v==='')delete row.unitPrice;else{const n=Number(v);if(Number.isFinite(n)&&n>=0)row.unitPrice=Math.round(n*100)/100;}}else row[x.dataset.lhkPart]=x.value;});
 root.querySelectorAll('[data-lhk-remove-row]').forEach(x=>x.onclick=()=>{recipeDraftRows.splice(Number(x.dataset.lhkRemoveRow),1);renderIngredientEditor()});
 root.querySelector('#lhk-add-row').onclick=()=>{recipeDraftRows.push({id:'row-'+recipeDraftRows.length,quantity:'',unit:'',name:'',confidence:'review',raw:''});renderIngredientEditor()};
}
/* v720 Kitchen-specific photo-forward workspace. Reparent the original inputs and controls. */
function arrangeKitchenRecord(kind,back,fields,id){
 if(!back||!fields||!['recipe','pantry','shopping'].includes(kind))return;
 back.classList.add('lhk-direct-v720');back.dataset.lhkDirectKind=kind;applyKitchenPalette(back);

 back.style.setProperty('--lhp-edit-accent',back.style.getPropertyValue('--lhk-direct-accent'));
 const make=(tag,cls,label)=>{const n=document.createElement(tag);n.className=cls||'';if(label)n.textContent=label;return n};
 const nodes=new Map([...fields.querySelectorAll('[data-field]')].map(n=>[n.dataset.field,n.closest('.field')]).filter(x=>x[1]));
 const taken=new Set();
 function take(key,target){const n=nodes.get(key);if(n&&!taken.has(n)){taken.add(n);target.append(n);return n}}
 function card(label){const n=make('section','lhk720-card');n.append(make('h3','',label));return n}
 const title=make('div','lhk720-title');const name=take('name',title);if(name){const input=name.querySelector('input');input?.setAttribute('aria-label',kind==='recipe'?'Recipe name':kind==='pantry'?'Ingredient name':'Shopping item name');}
 const eyebrow=back.querySelector('#editorEyebrow'),heading=back.querySelector('#editorTitle');
 if(eyebrow)eyebrow.textContent='MY KITCHEN / '+(id?'EDIT ':'ADD ')+(kind==='recipe'?'RECIPE':kind==='pantry'?'PANTRY ITEM':'GROCERY ITEM');
 if(heading)heading.textContent=kind==='recipe'?'Recipe details':kind==='pantry'?'Pantry item':'Grocery item';
 const tiles=make('div','lhk720-tiles');const grid=make('div','lhk720-grid');const left=make('div','lhk720-column'),right=make('div','lhk720-column');grid.append(left,right);
 fields.prepend(title);
 if(kind==='recipe'){
  const cover=fields.querySelector('.lhk-cover-editor');
  if(cover){
   const preview=cover.querySelector('.lhk-editor-image');const controls=make('div','lhk720-photo-controls');
   const title=cover.querySelector('h3');if(title)title.textContent='Recipe cover';
   const label=make('div','lhk720-photo-kicker','RECIPE COVER');
   const lead=make('h3','lhk720-photo-lead','Keep your meal in view');
   controls.append(label,lead);
   for(const child of [...cover.children])if(child!==preview&&child!==title)controls.append(child);
   title?.remove();cover.append(controls);if(preview)cover.prepend(preview);
   const upload=controls.querySelector('label[for="lhk-photo-file"]');if(upload){const button=make('button','lhk-outline','Change photo');button.type='button';button.onclick=()=>controls.querySelector('#lhk-photo-file')?.click();upload.replaceWith(button)}
   const remove=controls.querySelector('#lhk-remove-photo');if(remove)remove.textContent='Remove photo';
   const toggle=make('button','lhk-outline lhk-cover-toggle','Change cover');toggle.type='button';toggle.setAttribute('aria-expanded','false');controls.hidden=true;controls.style.display='none';toggle.onclick=()=>{const open=controls.hidden;controls.hidden=!open;controls.style.display=open?'':'none';toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'Hide cover options':'Change cover'};cover.insertBefore(toggle,controls);
   fields.append(cover);
  }
  for(const key of ['servings','prepTime','rating'])take(key,tiles);
  const ing=card('');ing.firstElementChild.remove();
  const reading=make('div','lhk-ingredient-reading');ing.append(reading);
  const edit=make('details','lhk-ingredient-tools');
  const editSummary=make('summary','','Edit ingredients');edit.append(editSummary);
  take('ingredients',edit);
  const smart=fields.querySelector('.lhk-ingredient-editor');if(smart)edit.append(smart);
  const pantry=make('details','lhk-ingredient-tools');
  const pantrySummary=make('summary','','Pantry & shopping');pantry.append(pantrySummary);
  const review=make('section','k721-inline-review');pantry.append(review);
  ing.append(edit,pantry);
  const readRows=()=>recipeDraftRows||I.parse(ing.querySelector('[data-field="ingredients"]')?.value||'');
  function refreshReading(){
   const rows=readRows();
   reading.innerHTML=ingredientReadingList(rows);
   if(!id&&!rows.length)edit.open=true;
  }
  function refreshReview(){
   const valid=readRows().filter(r=>ingredientIdentity(r)&&!['recipe-reference','unavailable-source','alternatives','compound','generic-review'].includes(r.auditStatus||Q.flagRaw(r.raw||ingredientIdentity(r)).status));
   const have=valid.filter(r=>pantryMatch(ingredientIdentity(r)).status==='On Hand').length;
   review.innerHTML='<div class="k721-review-head"><strong>'+have+' of '+valid.length+' on hand</strong></div><p>Check items to buy. Pantry and shopping changes save immediately.</p><div class="k721-review-rows"></div>';
   const root=review.querySelector('.k721-review-rows');
   for(const r of valid){const n=ingredientIdentity(r),m=pantryMatch(n),already=Q.alreadyOnShoppingList(n,state.shopping),row=make('div','k721-review-row');const check=make('input','');check.type='checkbox';check.disabled=already||m.status==='On Hand';check.setAttribute('aria-label','Select '+n+' to buy');const name=make('div','k721-ingredient-name');name.append(make('strong','',n),make('small','',[r.quantity,r.unit].filter(Boolean).join(' ')));row.append(check,name,make('span','',already?'On shopping list':m.kind==='suggested'?'Possible match':m.kind==='conflict'?'Conflicting entries':m.status==='On Hand'?'In pantry':'Need to buy'));
    if(m.kind==='suggested'){const select=make('select','');select.setAttribute('aria-label','Confirm pantry match for '+n);select.append(new Option('Review match',''));for(const item of m.candidates||[])select.append(new Option(item.name,item.id));select.onchange=()=>{if(!select.value)return;if(confirm('Confirm this pantry ingredient works for '+n+'?')){settings().ingredientMatches=settings().ingredientMatches||{};settings().ingredientMatches[Q.exactKey(n)]=select.value;save();refreshReview()}};row.append(select)}
    else if(m.kind!=='conflict'&&m.status!=='On Hand'){const button=make('button','lhk-outline','I have this');button.type='button';button.onclick=()=>{if(m.kind==='exact')for(const item of m.candidates)item.status='On Hand';else if(m.kind==='confirmed'&&m.item)m.item.status='On Hand';else state.pantry.push(defaultEntity('pantry',{name:n,status:'On Hand',autoAdded:false}));save();refreshReview()};row.append(button)}
    check.onchange=()=>{row.dataset.selected=check.checked?'1':'';add.textContent='Add '+root.querySelectorAll('[data-selected="1"]').length+' to shopping list';add.disabled=!root.querySelector('[data-selected="1"]')};row._ingredient=r;root.append(row)
   }
   const add=make('button','lhk-add','Add 0 to shopping list');add.type='button';add.disabled=true;add.onclick=()=>{let count=0;for(const row of root.querySelectorAll('[data-selected="1"]')){const r=row._ingredient;if(addToShopping(ingredientIdentity(r),[r.quantity,r.unit].filter(Boolean).join(' ')))count++}if(count)save();refreshReview();toast(count+' ingredients added to Shopping List')};review.append(add);
  }
  function refreshIngredients(){refreshReading();if(pantry.open)refreshReview()}
  refreshReading();
  pantry.addEventListener('toggle',()=>{if(pantry.open)refreshReview()});
  edit.addEventListener('input',refreshIngredients);
  edit.addEventListener('click',e=>{if(e.target.closest('button'))queueMicrotask(refreshIngredients)});
  const prep=card('');prep.firstElementChild.remove();
  const instructionReading=make('div','lhk-instruction-reading');
  const instructionEdit=make('details','lhk-ingredient-tools');
  instructionEdit.append(make('summary','','Edit instructions'));
  const instructionInput=take('instructions',instructionEdit)?.querySelector('[data-field="instructions"]');
  const hints=fields.querySelector('#lhk-prep-suggestion');if(hints)instructionEdit.append(hints);
  const refreshInstructions=()=>{instructionReading.innerHTML=instructionReadingList(Q.instructions(instructionInput?.value||''))};
  instructionEdit.open=!instructionInput?.value.trim();
  instructionInput?.addEventListener('input',refreshInstructions);
  refreshInstructions();
  prep.append(instructionReading,instructionEdit);
  left.append(ing,prep);
  const details=card('Recipe details');for(const key of ['estimatedCost','category','subcategory','cuisine','creator','equipment','link','favorite','tried'])take(key,details);for(const k of ['estimatedCost']){const inp=fields.querySelector('[data-field="'+k+'"]');if(inp){inp.step='0.01';inp.min='0';}}right.append(details);
  const notes=card('Notes');take('notes',notes);right.append(notes);
 }else{
  for(const key of ['quantity',kind==='pantry'?'status':'done'])take(key,tiles);
  if(kind==='shopping'){for(const key of ['estimatedPrice','actualPrice']){const n=take(key,tiles);const inp=n?.querySelector('input');if(inp){inp.step='0.01';inp.min='0';}}}
  const details=card(kind==='pantry'?'Inventory details':'Shopping details');
  const help=make('p','lhk720-help',kind==='pantry'?'Update what you have on hand. Your linked recipes keep their original ingredient descriptions.':'Purchased tracks shopping progress. Use Bought → On Hand in the shopping list to update your pantry too.');
  details.append(help);left.append(details);grid.classList.add('lhk720-compact');
 }
 const extra=card('Additional details');for(const [key] of nodes)take(key,extra);if(extra.childElementCount>1)right.append(extra);
 fields.append(tiles,grid);
 if(kind==='recipe'){
  const tabs=make('nav','k721-workspace-tabs');const sections=[['Ingredients',[left.children[0]]],['Instructions',[left.children[1]]],['Details & notes',[right]]];for(const [label,items] of sections){const b=make('button','lhk-outline',label);b.type='button';b.onclick=()=>{sections.forEach(([,nodes])=>nodes.forEach(n=>n.hidden=true));items.forEach(n=>n.hidden=false);tabs.querySelectorAll('button').forEach(n=>{n.classList.toggle('active',n===b);n.setAttribute('aria-pressed',String(n===b))});left.hidden=label==='Details & notes'};tabs.append(b)}grid.before(tabs);tabs.firstElementChild.click();
  const files=document.getElementById('editorAttachments');if(files){const attachments=card('Attachments');attachments.append(files);right.append(attachments)}
 }
 const footer=back.querySelector('#editorForm > .row.between');const saveButton=footer?.querySelector('button.btn.primary');if(saveButton)saveButton.textContent=id?'Save changes':kind==='recipe'?'Add recipe':'Add item';
 window.LifeHubUniversalEditorV642?.remember?.();
}
openEditor=function(kind,id=null,defaults={}){
 const prior=editorCtx;const result=nativeOpenEditor(kind,id,defaults);
 const opened=document.getElementById('editorBack');
 if(editorCtx===prior||editorCtx?.kind!==kind||!opened?.classList.contains('show'))return result;
 opened.classList.remove('lhk-recipe-editor','lhk-direct-v720');delete opened.dataset.lhkDirectKind;
 if(kind!=='recipe'){
  if(['pantry','shopping'].includes(kind))arrangeKitchenRecord(kind,opened,opened.querySelector('#editorFields'),id);
  return result;
 }
 if(photoObjectUrl){URL.revokeObjectURL(photoObjectUrl);photoObjectUrl=null}
 photoFile=null;photoRemove=false;photoUrlEdited=false;recipeDraftRows=null;
 const obj=editorCtx.obj;
 photoUrlDraft=photo(obj);
 editorStartIngredients=String(obj.ingredients||'');
 const back=document.getElementById('editorBack');back.classList.add('lhk-recipe-editor');
 const title=back.querySelector('#editorTitle');if(title)title.textContent=id?'Edit recipe':'Add a new recipe';
 const eyebrow=back.querySelector('#editorEyebrow');if(eyebrow)eyebrow.textContent='MY KITCHEN / '+(id?'EDIT RECIPE':'ADD RECIPE');
 const fields=back.querySelector('#editorFields');
 const section=document.createElement('section');section.className='lhk-cover-editor field full';
 section.innerHTML='<h3>Cover photo (optional)</h3><p>Choose a photo or paste an image URL.</p>'+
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
  const originalLabel=field.querySelector('label');
  if(originalLabel)originalLabel.textContent='Ingredient text';
  section.innerHTML='<button type="button" id="lhk-parse-ingredients" class="lhk-outline">Organize into rows</button>'+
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
  photoFile=file;photoRemove=false;photoUrlEdited=false;photoObjectUrl=URL.createObjectURL(file);
  section.querySelector('.lhk-photo-feedback').textContent='Photo selected. It will upload when you save the recipe.';
  updateEditorPhotoPreview();
 };
 urlInput.oninput=()=>{
  photoFile=null;photoRemove=false;if(photoObjectUrl){URL.revokeObjectURL(photoObjectUrl);photoObjectUrl=null}
  photoUrlEdited=true;photoUrlDraft=urlInput.value.trim();updateEditorPhotoPreview();
 };
 section.querySelector('#lhk-remove-photo').onclick=()=>{
  photoFile=null;photoRemove=true;photoUrlEdited=false;photoUrlDraft='';urlInput.value='';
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
 arrangeKitchenRecord(kind,back,fields,id);
 updateEditorPhotoPreview();
 editorStartSnapshot=recipeEditorSnapshot();
 return result;
};
function recipeEditorSnapshot(){
 const fields=document.querySelectorAll('#editorBack #editorForm [data-field]');
 return JSON.stringify({
  fields:[...fields].map(x=>[x.dataset.field,x.type==='checkbox'?x.checked:x.value]).sort((a,b)=>a[0].localeCompare(b[0])),
  rows:recipeDraftRows||null,photo:photoUrlDraft,urlEdited:photoUrlEdited,remove:photoRemove,file:photoFile?.name||null
 });
}
function recipeEditorCanClose(){
 if(recipeEditorBusy){alert('The recipe is saving. Please finish saving before closing the editor.');return false}
 return (editorStartSnapshot===recipeEditorSnapshot()&&!window.LifeHubUniversalEditorV642?.isDirty?.())||confirm('Discard unsaved recipe changes? Your saved recipe will remain unchanged.');
}
document.addEventListener('click',e=>{
 const back=document.getElementById('editorBack');
 if(!back?.classList.contains('show')||!back.classList.contains('lhk-recipe-editor')||back.classList.contains('lhp-universal-editor'))return;
 if(e.target===back||e.target.closest?.('[data-close="editorBack"]')){
   if(!recipeEditorCanClose()){e.preventDefault();e.stopImmediatePropagation()}
 }
},true);
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 const back=document.getElementById('editorBack');
 if(!back?.classList.contains('show')||!back.classList.contains('lhk-recipe-editor')||back.classList.contains('lhp-universal-editor'))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(recipeEditorCanClose()){back.classList.remove('show','lhk-recipe-editor');}
},true);
async function storeRecipePhoto(obj){
 const choice=P.intent({
  original:String(editorCtx?.obj?.photo||editorCtx?.obj?.imageUrl||''),
  file:photoFile,
  remove:photoRemove,
  enteredUrl:photoUrlDraft,
  urlEdited:photoUrlEdited
 });
 if(choice.action==='keep')return;
 if(choice.action==='remove'){obj.photo='';obj.imageUrl='';obj.coverUrl='';return}
 if(choice.action==='replace-url'){obj.photo=choice.url;return}
 if(choice.action==='upload'){
  const fd=new FormData();
  fd.append('file',choice.file);
  fd.append('ownerKind','recipe');
  fd.append('ownerId',obj.id);
  const resp=await fetch('/api/files/upload',{method:'POST',body:fd});
  if(resp.status===401)throw Error('Please sign in to upload a recipe photo.');
  const json=await resp.json().catch(()=>({}));
  if(!resp.ok)throw Error(json.error||'Photo upload failed');
  const att=json.attachment||{};
  if(!I.photoSrc({photo:att.url}))throw Error('Upload did not return a usable photo URL');
  obj.photo=att.url;
  obj.attachments=Array.isArray(obj.attachments)?obj.attachments:[];
  if(!obj.attachments.some(a=>a.id===att.id||a.key&&a.key===att.key))
   obj.attachments.push({...att,name:att.name||'Recipe cover'});
 }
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
    editorCtx.obj.ingredientRows=recipeDraftRows.map((x,i)=>{const row={id:x.id||'row-'+i,quantity:String(x.quantity||'').trim(),unit:String(x.unit||'').trim(),name:String(x.name||'').trim(),raw:x.raw||'',confidence:x.confidence||'review'};const up=x.unitPrice===''||x.unitPrice==null?NaN:Number(x.unitPrice);if(Number.isFinite(up)&&up>=0)row.unitPrice=Math.round(up*100)/100;return row;}).filter(x=>x.name);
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
window.LifeHubKitchenV647={renderKitchen,renderKitchenTab,openDetails,parseIngredients:I.parse,renderShopping,renderPantry,renderMealPlanner,openMealSlotDrawer,photoHtml,filterRecipes,reviewAudit,auditSnapshot,findMissingPantryIdentities,recipeEditorCanClose,openIngredientReview};
// The legacy app renders once before optional scripts load. Repaint only when
// Kitchen is already the selected space; do not disturb other open spaces.
if(typeof view!=='undefined'&&view==='spaces'&&typeof selectedSpace!=='undefined'&&selectedSpace==='kitchen')renderKitchen();
})();
