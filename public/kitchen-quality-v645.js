/* Life Hub Kitchen v645: safe recipe instructions and ingredient intelligence.
 * Non-destructive grouping: original names, cuts, preparations and recipe text
 * are never replaced. Only verified exact or user-confirmed variants can
 * inherit pantry availability.
 */
(function(root){
'use strict';
const Base=root.LifeHubKitchenIngredientsV644;
if(!Base)throw Error('Kitchen ingredients v644 must load before v645 intelligence');
const normalize=Base.normalize;
const unitWords=new Set(['tbsp','tablespoon','tablespoons','tsp','teaspoon','teaspoons','cup','cups','oz','ounce','ounces','g','gram','grams','kg','lb','lbs','pound','pounds','clove','cloves','can','cans','bunch','bunches']);
const aliases=new Map([
 ['scallion','green onion'],['scallions','green onion'],['spring onion','green onion'],['spring onions','green onion'],
 ['garbanzo beans','chickpea'],['garbanzo bean','chickpea'],['chickpeas','chickpea'],
 ['bell peppers','bell pepper'],['capsicum','bell pepper'],['capsicums','bell pepper'],
 ['confectioners sugar','powdered sugar'],['icing sugar','powdered sugar'],
 ['aubergine','eggplant'],['courgette','zucchini']
]);
const preps=new Set([
 'shredded','diced','chopped','minced','sliced','julienned','grated','crushed','cubed',
 'fresh','frozen','thawed','cooked','uncooked','raw','roasted','rotisserie','ground','pulled',
 'boneless','skinless','skin','bone','bones','thinly','finely','roughly','peeled','washed',
 'drained','rinsed','whole','precut','pre','bite','sized'
]);
const plurals=s=>{
 if(s==='tomatoes')return 'tomato';
 if(s==='potatoes')return 'potato';
 if(s==='leaves')return 'leaf';
 if(s==='berries')return 'berry';
 if(s==='peas')return 'pea';
 if(s==='beans')return 'bean';
 if(s.endsWith('ies')&&s.length>4)return s.slice(0,-3)+'y';
 if(s.endsWith('s')&&!s.endsWith('ss')&&!s.endsWith('us')&&s.length>3)return s.slice(0,-1);
 return s;
};
function exactKey(name){
 let s=normalize(name).replace(/\([^)]*\)/g,'').trim();
 s=aliases.get(s)||s;
 return s.split(' ').map(plurals).join(' ');
}
function canonicalKey(name){
 let clean=normalize(name).replace(/\b(?:approximately|about)\b/g,'').trim();
 clean=clean.split(/(?:,|;)/)[0].trim();
 clean=clean.replace(/\b(?:\d+(?:\/\d+)?|¼|½|¾|⅓|⅔)\b/g,'').trim();
 let tokens=clean.split(/\s+/).filter(Boolean).filter(x=>!unitWords.has(x));
 tokens=tokens.filter(x=>!preps.has(x));
 let core=tokens.join(' ').replace(/\s+/g,' ').trim();
 core=aliases.get(core)||core;
 // Explicit food family matching: different chicken cuts/preparations are
 // possible variants, NEVER verified equivalent quantities/preparations.
 if(/^chicken(?: meat| breast| breasts| thigh| thighs| drumstick| drumsticks| wing| wings| tenderloin| tenderloins| tender| tenders)?$/.test(core))return 'chicken';
 if(/^turkey(?: meat| breast| breasts| thigh| thighs)?$/.test(core))return 'turkey';
 // Preserve distinct products: chicken broth, chicken stock, chicken bouillon,
 // chicken sausage, garlic powder, tomato sauce, etc. MUST remain distinct.
 core=core.split(' ').map(plurals).join(' ');
 return core;
}
function displayName(key){return String(key||'Ingredient').replace(/\b\w/g,x=>x.toUpperCase())}
function groupPantry(pantry){
 const groups=new Map();
 for(const item of pantry||[]){
  const name=String(item?.name||'').trim();if(!name)continue;
  const key=canonicalKey(name)||exactKey(name);
  if(!groups.has(key))groups.set(key,{key,label:displayName(key),items:[],variants:new Set()});
  const group=groups.get(key);group.items.push(item);group.variants.add(name);
 }
 return [...groups.values()].map(g=>({...g,variants:[...g.variants]})).sort((a,b)=>a.label.localeCompare(b.label));
}
function match(name,pantry,confirmed={}){
 const requested=exactKey(name),group=canonicalKey(name);
 const exact=(pantry||[]).filter(p=>exactKey(p.name)===requested);
 if(exact.length){
  const statuses=[...new Set(exact.map(x=>x.status||'Unknown'))];
  return {kind:statuses.length>1?'conflict':'exact',status:statuses.length===1?statuses[0]:'Unknown',item:exact[0],candidates:exact,group};
 }
 const linkedId=confirmed?.[requested];
 if(linkedId){
  const linked=(pantry||[]).find(p=>String(p.id)===String(linkedId));
  if(linked)return{kind:'confirmed',status:linked.status||'Unknown',item:linked,candidates:[linked],group};
 }
 const candidates=(pantry||[]).filter(p=>canonicalKey(p.name)===group&&group);
 return {kind:candidates.length?'suggested':'none',status:'Unknown',item:null,candidates,group};
}
function instructions(raw){
 const original=String(raw||'').replace(/\r/g,'').trim();if(!original)return[];
 // Legacy imports frequently store "Step 1: ... | Step 2: ..." on a
 // single line. Keep sentence punctuation and do not split on full stops.
 const pattern=/\bStep\s*(\d+)\s*[:.)-]\s*/gi;
 const parts=[...original.matchAll(pattern)];
 if(parts.length){
  const out=[];
  const before=original.slice(0,parts[0].index).replace(/^\s*[\|\-•\s]+|\s*[\|\-•\s]+$/g,'').trim();
  if(before)out.push({number:null,text:before});
  for(let i=0;i<parts.length;i++){
   const start=parts[i].index+parts[i][0].length,end=parts[i+1]?.index??original.length;
   const body=original.slice(start,end).replace(/^\s*[\|\-•\s]+|\s*[\|\-•\s]+$/g,'').trim();
   if(body)out.push({number:Number(parts[i][1]),text:body});
  }
  return out;
 }
 const lines=original.split(/\n+|\s+\|\s+/).map(x=>x.trim()).filter(Boolean);
 const numbered=lines.map((x,i)=>{
  const m=x.match(/^(?:step\s*)?(\d+)[.)\-:]\s*(.+)$/i);
  return {number:m?Number(m[1]):i+1,text:m?m[2]:x};
 });
 return numbered;
}
function preparationHints(rows,instructionsText=''){
 const original=String(instructionsText||'');
 const hints=[];
 for(const row of rows||[]){
  const name=String(typeof row==='string'?row:row?.name||row?.raw||'').trim();
  if(/\b(?:shredded|pulled)\s+(?:rotisserie\s+)?chicken\b/i.test(name)&&
      !/\b(?:shred(?:ded|ding)?|pull(?:ed|ing)?)\b/i.test(original)&&
      !hints.some(x=>x.kind==='shred-chicken')){
   hints.push({kind:'shred-chicken',source:name,text:'Shred the chicken before using it in this dish.'});
  }
 }
 return hints;
}
function canonicalIngredientName(row){
 const text=typeof row==='string'?row:(row?.name||row?.raw||'');
 return canonicalKey(text)||exactKey(text);
}
function alreadyOnShoppingList(name,rows){
 return (rows||[]).some(x=>!x.done&&exactKey(x.name)===exactKey(name));
}
const API={exactKey,canonicalKey,displayName,groupPantry,match,instructions,preparationHints,canonicalIngredientName,alreadyOnShoppingList};
root.LifeHubKitchenQualityV645=API;
})(typeof window!=='undefined'?window:globalThis);
