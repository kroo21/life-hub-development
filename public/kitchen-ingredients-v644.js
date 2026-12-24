/* Life Hub Kitchen v644 — safe, editable ingredient parsing.
 * No data migration: legacy recipe.ingredients remains the source until
 * the user explicitly reviews and saves structured ingredient rows.
 */
(function(root){
 'use strict';
 const UNITS=['tbsp','tablespoon','tablespoons','tsp','teaspoon','teaspoons','cup','cups','c','oz','ounce','ounces','lb','lbs','pound','pounds','g','gram','grams','kg','ml','l','liter','liters','clove','cloves','can','cans','package','packages','packet','packets','jar','jars','pinch','pinches','slice','slices','piece','pieces','bunch','bunches','stick','sticks','qt','pint','pints'];
 const units=new Set(UNITS);
 const normalize=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[^\w\s]/g,' ').replace(/\s+/g,' ').trim();
 const divide=text=>String(text||'').replace(/\r/g,'').split(/\n|;/g).map(x=>x.replace(/^\s*(?:[-*•]\s*)/,'').trim()).filter(Boolean);
 function parseLine(line,index){
   const raw=String(line||'').trim();
   // Numeric amounts are advisory: retain the unmodified line even if parsing is uncertain.
   const m=raw.match(/^((?:\d+\s+)?\d+\/\d+|[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?)(?:\s+|$)(.*)$/u);
   let quantity='',unit='',name=raw,confidence='review';
   if(m){quantity=m[1];const rest=(m[2]||'').trim();
     const p=rest.match(/^([A-Za-z]+)\b\s*(.*)$/);
     if(p&&units.has(p[1].toLowerCase())){unit=p[1];name=p[2]||rest;confidence=name.trim()?'parsed':'review'}
     else{name=rest;confidence=name?'review':'review'}
   }
   return {id:'row-'+index,quantity,unit,name,raw,confidence};
 }
 function parse(text){return divide(text).map(parseLine)}
 function line(row){return [row.quantity,row.unit,row.name].map(x=>String(x||'').trim()).filter(Boolean).join(' ')}
 function serialize(rows){return (rows||[]).map(line).filter(Boolean).join('; ')}
 function names(recipe){
   const rows=Array.isArray(recipe?.ingredientRows)&&recipe.ingredientRows.length?recipe.ingredientRows:parse(recipe?.ingredients||'');
   return rows.map(x=>String(x.name||'').trim()).filter(Boolean);
 }
 function reliableMatch(name,pantry){
   const needle=normalize(name);
   if(!needle)return null;
   return (pantry||[]).find(x=>normalize(x.name)===needle)||null;
 }
 function availability(name,pantry){return reliableMatch(name,pantry)?.status||'Unknown'}
 function missing(recipe,pantry){return names(recipe).filter(x=>availability(x,pantry)!=='On Hand')}
 function alreadyOnList(name,shopping){return (shopping||[]).some(x=>normalize(x.name)===normalize(name)&&!x.done)}
 function photoSrc(recipe){
   // Same-origin R2 uploads / strictly HTTPS remote images; no javascript/data URLs.
   for(const candidate of [recipe?.photo,recipe?.imageUrl,recipe?.coverUrl]){
     const val=String(candidate||'').trim();
     if(/^https:\/\//i.test(val)||/^\/api\/files\/download\?key=[^#]+$/i.test(val))return val;
   }
   return '';
 }
 const roundCents=n=>Math.round(Number(n)*100)/100;
 const numOrNull=v=>{if(v===''||v===null||v===undefined||typeof v==='boolean')return null;const n=Number(v);return Number.isFinite(n)&&n>=0?roundCents(n):null;};
 function parseServingsCount(raw){
  if(typeof raw==='number'&&Number.isFinite(raw)&&raw>0)return raw;
  const m=String(raw||'').match(/\d+(?:\.\d+)?/);
  if(!m)return null;const n=Number(m[0]);return Number.isFinite(n)&&n>0?n:null;
 }
 function ingredientCost(row){
  if(!row||typeof row!=='object')return null;
  for(const cand of [row.unitPrice,row.estimatedCost,row.cost]){const n=numOrNull(cand);if(n!==null)return n;}
  return null;
 }
 function recipeCostSummary(recipe){
  const rows=Array.isArray(recipe?.ingredientRows)&&recipe.ingredientRows.length?recipe.ingredientRows:parse(recipe?.ingredients||'');
  let rowSum=0,pricedCount=0;
  for(const r of rows){const c=ingredientCost(r);if(c!==null){rowSum+=c;pricedCount++;}}
  const explicit=numOrNull(recipe?.estimatedCost??recipe?.packageCost);
  const totalCost=pricedCount>0?roundCents(rowSum):explicit;
  const servings=parseServingsCount(recipe?.servings);
  const perServing=totalCost!==null&&servings?roundCents(totalCost/servings):null;
  return {totalCost,perServing,pricedCount,totalCount:rows.length,servings};
 }
 function shoppingBudgetSummary(items,budgetCfg={}){
  const list=Array.isArray(items)?items:[];
  let estimatedTotal=0,actualTotal=0,pricedCount=0,actualCount=0,purchasedCount=0;
  for(const x of list){
   if(x?.done)purchasedCount++;
   const est=numOrNull(x?.estimatedPrice);
   const act=numOrNull(x?.actualPrice);
   if(est!==null){estimatedTotal+=est;pricedCount++;}
   if(act!==null){actualTotal+=act;actualCount++;}
  }
  const weeklyBudget=numOrNull(budgetCfg?.weeklyLimit);
  const spendBasis=actualCount>0?roundCents(actualTotal):pricedCount>0?roundCents(estimatedTotal):null;
  const remaining=weeklyBudget!==null&&weeklyBudget>0?roundCents(weeklyBudget-(spendBasis??0)):null;
  return {estimatedTotal:roundCents(estimatedTotal),actualTotal:roundCents(actualTotal),pricedCount,actualCount,purchasedCount,itemCount:list.length,weeklyBudget:weeklyBudget!==null&&weeklyBudget>0?weeklyBudget:null,remaining,overBudget:remaining!==null&&remaining<0};
 }
 const MEAL_SLOTS=['Breakfast','Lunch','Dinner','Snack'];
 const validMealDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
 function addMealDay(d,n){if(!validMealDay(d))return d;const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);}
 function mealWeekDates(anchorDate,weekOffset=0){
  const base=validMealDay(anchorDate)?anchorDate:new Date().toISOString().slice(0,10);
  const wd=new Date(base+'T12:00:00Z').getUTCDay();
  const mon=addMealDay(base,-((wd+6)%7)+7*(Number(weekOffset)||0));
  return Array.from({length:7},(_,i)=>addMealDay(mon,i));
 }
 function getMealSlot(settingsObj,date,slot,todayMealsObj){
  const saved=settingsObj?.kitchen?.mealPlannerV825?.days?.[date]?.[slot];
  if(saved&&typeof saved==='object'&&(saved.recipeId||String(saved.label||'').trim()||String(saved.notes||'').trim())){
   return {recipeId:String(saved.recipeId||''),label:String(saved.label||'').trim(),servings:numOrNull(saved.servings)||1,notes:String(saved.notes||'').trim(),fromToday:false};
  }
  const legacy=String(todayMealsObj?.[date]?.[slot]||'').trim();
  if(legacy)return {recipeId:'',label:legacy,servings:1,notes:'',fromToday:true};
  return null;
 }
 function setMealSlot(settingsObj,date,slot,entry){
  if(!settingsObj||typeof settingsObj!=='object'||!validMealDay(date)||!MEAL_SLOTS.includes(slot))return null;
  const k=(settingsObj.kitchen??={});
  const mp=(k.mealPlannerV825??={days:{}});
  mp.days=mp.days||{};
  const cleanLabel=String(entry?.label||'').trim();
  const cleanRecipeId=String(entry?.recipeId||'');
  const cleanNotes=String(entry?.notes||'').trim();
  if(!cleanLabel&&!cleanRecipeId&&!cleanNotes){
   if(mp.days[date]){delete mp.days[date][slot];if(!Object.keys(mp.days[date]).length)delete mp.days[date];}
   return null;
  }
  mp.days[date]=mp.days[date]||{};
  const sv=numOrNull(entry?.servings);
  const record={recipeId:cleanRecipeId,label:cleanLabel,servings:sv&&sv>0?sv:1,notes:cleanNotes};
  mp.days[date][slot]=record;
  return record;
 }
 function copyMealWeek(settingsObj,fromDates,toDates,todayMealsObj){
  if(!settingsObj||!Array.isArray(fromDates)||!Array.isArray(toDates))return 0;
  let copied=0;
  for(let i=0;i<Math.min(fromDates.length,toDates.length);i++){
   const srcDay=fromDates[i],dstDay=toDates[i];
   if(!validMealDay(srcDay)||!validMealDay(dstDay))continue;
   for(const slot of MEAL_SLOTS){
    if(getMealSlot(settingsObj,dstDay,slot,todayMealsObj))continue;
    const prev=getMealSlot(settingsObj,srcDay,slot,todayMealsObj);
    if(prev){setMealSlot(settingsObj,dstDay,slot,prev);copied++;}
   }
  }
  return copied;
 }
 function weekMealSummary(settingsObj,recipes,pantry,shopping,dates,todayMealsObj,opts={}){
  const listDates=Array.isArray(dates)?dates:[],recList=Array.isArray(recipes)?recipes:[];
  const recipeById=new Map(recList.map(r=>[String(r.id),r]));
  const keyFn=typeof opts.exactKey==='function'?opts.exactKey:normalize;
  const onHandFn=typeof opts.isOnHand==='function'?opts.isOnHand:name=>availability(name,pantry)==='On Hand';
  const onShopFn=typeof opts.alreadyOnList==='function'?opts.alreadyOnList:name=>alreadyOnList(name,shopping);
  let plannedSlots=0,pricedMeals=0,weekCost=0;
  const uniqueRecipeIds=new Set(),missingMap=new Map();
  for(const d of listDates){
   for(const slot of MEAL_SLOTS){
    const entry=getMealSlot(settingsObj,d,slot,todayMealsObj);
    if(!entry)continue;
    plannedSlots++;
    const recipe=entry.recipeId?recipeById.get(String(entry.recipeId)):null;
    if(!recipe)continue;
    uniqueRecipeIds.add(String(recipe.id));
    const rc=recipeCostSummary(recipe);
    if(rc.totalCost!==null){
     const mult=entry.servings>0&&rc.perServing!==null?rc.perServing*entry.servings:rc.totalCost;
     weekCost+=mult;pricedMeals++;
    }
    const rows=Array.isArray(recipe.ingredientRows)&&recipe.ingredientRows.length?recipe.ingredientRows:parse(recipe.ingredients||'');
    for(const row of rows){
     if(row?.optional)continue;
     const ingName=String(row?.name||'').trim();if(!ingName)continue;
     if(onHandFn(ingName))continue;
     const k=keyFn(ingName)||normalize(ingName);if(!k)continue;
     const qty=[row.quantity,row.unit].map(v=>String(v||'').trim()).filter(Boolean).join(' ');
     let agg=missingMap.get(k);
     if(!agg){agg={key:k,name:ingName,quantities:[],recipeNames:[],onShoppingList:!!onShopFn(ingName)};missingMap.set(k,agg);}
     if(qty&&!agg.quantities.includes(qty))agg.quantities.push(qty);
     if(recipe.name&&!agg.recipeNames.includes(recipe.name))agg.recipeNames.push(recipe.name);
    }
   }
  }
  return {
   plannedSlots,
   uniqueRecipes:uniqueRecipeIds.size,
   pricedMeals,
   estimatedWeekCost:pricedMeals>0?roundCents(weekCost):null,
   missingItems:[...missingMap.values()].sort((a,b)=>a.name.localeCompare(b.name))
  };
 }
 root.LifeHubKitchenIngredientsV644={parse,parseLine,divide,serialize,names,reliableMatch,availability,missing,alreadyOnList,photoSrc,normalize,parseServingsCount,ingredientCost,recipeCostSummary,shoppingBudgetSummary,MEAL_SLOTS,mealWeekDates,getMealSlot,setMealSlot,copyMealWeek,weekMealSummary};
})(typeof window!=='undefined'?window:globalThis);