/* Life Hub Kitchen v646 — curated 81-recipe ingredient taxonomy.
 * Read-only curation over existing recipe + pantry records. No destructive
 * migrations; exact aliases can match inventory, related food forms cannot.
 * Sources informing caution: USDA FoodData Central food descriptions; King
 * Arthur Baking substitution/ingredient references; BBC Good Food chicken.
 */
(function(root){
 'use strict';
 const Base=root.LifeHubKitchenIngredientsV644,Q=root.LifeHubKitchenQualityV645;
 if(!Base||!Q)throw Error('Kitchen v644 and v645 must initialize before curation');
 const rawNorm=x=>String(x??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();
 const units=new Set(['cup','cups','c','tablespoon','tablespoons','tbsp','tbsps','teaspoon','teaspoons','tsp','tsps','ounce','ounces','oz','gram','grams','g','kilogram','kilograms','kg','lb','lbs','pound','pounds','quart','quarts','qt','pint','pints','pt','stick','sticks','clove','cloves','whole','piece','pieces','pinch','pinches','pod','pods','knob','knobs','can','cans','package','packages','packet','packets','scoop','scoops','slice','slices','batch','batches','bottle','bottles','jar','jars','drop','drops','chicken','lemon','cookies','cookie','large','small','medium']);
 const measureWords=new Set(['to','taste','as','needed','desired','for','serving','topping','approx','approximately','about']);
 const reduceWord=s=>s==='tomatoes'?'tomato':s==='potatoes'?'potato':s==='leaves'?'leaf':s==='berries'?'berry':s==='cherries'?'cherry':s==='peaches'?'peach':s==='scallions'?'scallion':s==='children'?'child':s.endsWith('ies')&&s.length>4?s.slice(0,-3)+'y':s.endsWith('s')&&!s.endsWith('ss')&&!s.endsWith('us')&&s.length>3?s.slice(0,-1):s;
 // Verified naming aliases, NOT swaps between different products.
 const equivalent=new Map(Object.entries({
  'scallion':'green onion','scallions':'green onion','spring onion':'green onion','spring onions':'green onion',
  'green onions':'green onion','cilantro leaves':'cilantro','fresh cilantro':'cilantro',
  'garbanzo bean':'chickpea','garbanzo beans':'chickpea','chickpeas':'chickpea',
  'packed brown sugar':'brown sugar','lightly packed brown sugar':'brown sugar',
  'granulated white sugar':'granulated sugar','white granulated sugar':'granulated sugar',
  'table salt':'salt','warm water':'water','lukewarm water':'water',
  'instant dry yeast':'instant yeast','instant dried yeast':'instant yeast',
  'mini chocolate chip':'mini chocolate chips','chocolate sandwich cookie':'chocolate sandwich cookies',
  'green scallion':'green onion'
 }));
 const alwaysSeparate=[
  ['chicken meat','chicken broth'],['chicken meat','chicken stock'],['chicken meat','chicken bouillon'],
  ['chicken meat','chicken drippings'],['garlic','garlic powder'],['garlic','garlic paste'],
  ['ground cinnamon','cinnamon stick'],['vanilla extract','vanilla bean'],
  ['bread flour','all purpose flour'],['heavy cream','coconut cream'],
  ['soy sauce','teriyaki sauce'],['whole milk','oat milk'],['egg','egg yolk']
 ];
 const flagRaw=x=>{
  const src=String(x||'').trim();
  const unknown=/additional ingredients|ingredients obscured|unknown ingredient|not visible|obscured/i.test(src);
  const reference=/(?:^|\s)(?:base recipe|recipe base|refer to recipe)\b/i.test(src);
  const choice=/\[(?:choose one|choice)\]/i.test(src)||/\s+or\s+/i.test(src)||/,\s*or\s+/i.test(src);
  const bundle=/\b(?:and)\b/i.test(src)&&/^(?:brewed coffee and coffee creamer|almond milk and coffee creamer)$/i.test(src);
  const mixed=/coriander\s*\/\s*cumin/i.test(src);
  const generic=/\b(?:cheese of choice|fresh fruit|canned fruit|pie filling|bottled smoothie|additional ingredients)\b/i.test(src);
  const optional=/\[(?:optional|choose one)\]|\(optional\)|^(?:to taste|as needed|as desired|for serving|for topping|optional)\s+/i.test(src.trim());
  return{unknown,reference,choice,bundle:bundle||mixed,generic,optional,
   status:unknown?'unavailable-source':reference?'recipe-reference':choice?'alternatives':bundle||mixed?'compound':generic?'generic-review':optional?'optional':'ready'};
 };
 function parseLine(raw,index=0){
  const source=String(raw||'').trim(),flag=flagRaw(source);
  let text=source.replace(/\[[^\]]*\]/g,'').trim();
  let qualifier='';
  const q=text.match(/^(to taste|as needed|as desired|for serving|for topping|optional)\s+/i);
  if(q){qualifier=q[1];text=text.slice(q[0].length).trim()}
  const first=text.match(/^(\d+(?:\s+\d+\/\d+|\/\d+|\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?|[¼½¾⅓⅔⅛⅜⅝⅞])\s+(.*)$/u);
  let quantity='',unit='',name=text;
  if(first){quantity=first[1];text=first[2].trim();
   const can=text.match(/^(\d+(?:[-–]\d+)?)-oz\s+(can|cans)\s+(.+)$/i);
   if(can){quantity+=' × '+can[1]+' oz';unit=can[2];text=can[3].trim()}
   if(!unit){
    const u=text.match(/^([a-z]+)\b\s+(.+)$/i);
    if(u&&units.has(u[1].toLowerCase())){unit=u[1];text=u[2].trim()}
   }
   const addition=text.match(/^\+\s*(\d+(?:\/\d+)?)\s+([a-z]+)\s+(.*)$/i);
   if(addition&&units.has(addition[2].toLowerCase())){quantity+=' '+unit+' + '+addition[1];unit=addition[2];text=addition[3]}
  }
  text=text.replace(/^(?:approx\.?|approximately|about)\s+/i,'').replace(/^\s*\(\s*\d+[-–]\d+\s*(?:oz|g|ml)\s*\)\s*/i,'').trim();
  name=text||source;
  // A count such as "1 chicken Rotisserie chicken" refers to one chicken, not
  // an ingredient literally named "chicken rotisserie chicken".
  const row={id:'row-'+index,quantity,unit,name,raw:source,qualifier,confidence:flag.status==='ready'?(quantity||!unit?'parsed':'review'):'review',
   auditStatus:flag.status,optional:flag.optional,flags:flag};
  return row;
 }
 function parse(text){return String(text||'').replace(/\r/g,'').split(/[;\n]+/).map(x=>x.trim()).filter(Boolean).map(parseLine)}
 function serial(rows){return (rows||[]).map(x=>{
  // Preserve ambiguous or optional source lines unchanged until explicitly edited.
  if(x.raw){const original=parseLine(x.raw);if(String(original.quantity)===String(x.quantity||'')&&String(original.unit)===String(x.unit||'')&&String(original.name)===String(x.name||''))return x.raw}
  return[x.quantity,x.unit,x.name].filter(Boolean).join(' ').replace(/\s+/g,' ').trim();
 }).filter(Boolean).join('; ')}
 function groceryRows(recipe){return (Array.isArray(recipe?.ingredientRows)&&recipe.ingredientRows.length?recipe.ingredientRows:parse(recipe?.ingredients||''))
  .map((r,i)=>({...r,id:r.id||'row-'+i,...(r.auditStatus?{}:{auditStatus:flagRaw(r.raw||r.name).status}),optional:r.optional===undefined?flagRaw(r.raw||r.name).optional:!!r.optional}))
  .filter(x=>!['unavailable-source','recipe-reference','alternatives','compound','generic-review'].includes(x.auditStatus)&&!x.optional);
 }
 function names(recipe){return groceryRows(recipe).map(x=>String(x.name||'').trim()).filter(Boolean)}
 function cleanName(x){const src=String(x||'').trim();const first=parseLine(src);return first.name||src}
 function exactKey(value){
  let s=rawNorm(cleanName(value)).replace(/\b(?:approx|approximately)\b/g,'').replace(/\s+/g,' ').trim();
  if(equivalent.has(s))s=equivalent.get(s);
  s=s.split(' ').map(reduceWord).join(' ');
  if(equivalent.has(s))s=equivalent.get(s);
  return s;
 }
 // Culinary hierarchy is deliberately specific. Related forms are offered
 // together for review but never auto-confirmed as "On Hand".
 function familyKey(value){
  const s=exactKey(value);
  if(!s)return'';
  if(/chicken\s+(?:stock|broth|bouillon|dripping)|chicken\s+(?:sausage|wing\s+sauce)/.test(s))return s;
  if(/\bchicken\b/.test(s)&&!/(?:seasoning|sauce|powder|stock|broth|bouillon|dripping)/.test(s))return 'chicken';
  if(/\bturkey\b/.test(s)&&!/(?:seasoning|sauce|stock|broth|sausage)/.test(s))return'turkey';
  if(/^chicken carcass$/.test(s))return'chicken'; // show family, never auto-use as meat
  if(/\b(?:green onion|scallion|spring onion)\b/.test(s))return'green onion';
  if(/\b(?:red|yellow|white|sweet|vidalia)\s+onion\b/.test(s)||s==='onion')return'onion';
  if(/(?:^|\s)garlic\s+(?:powder|paste|clove|salt)$/.test(s)||s==='garlic'||/^minced garlic$/.test(s))return'garlic';
  if(/ginger garlic paste/.test(s))return'ginger garlic paste'; // mixed product
  if(/(?:^|\s)ginger\b/.test(s)&&!/\bgingerbread\b/.test(s))return'ginger';
  if(/^(?:smoked|sweet|hot)?\s*paprika$/.test(s))return'paprika';
  if(/(?:^|\s)oregano\b/.test(s))return'oregano';
  if(/(?:^|\s)cinnamon\b/.test(s))return'cinnamon';
  if(/(?:^|\s)cardamom\b/.test(s))return'cardamom';
  if(/(?:^|\s)vanilla (?:bean|extract|paste)$/.test(s))return'vanilla';
  if(s==='milk'||/^(?:whole|skim|low fat|fat free|reduced fat|2 percent|1 percent) milk$/.test(s))return'dairy milk';
  if(/^(?:oat|almond|rice|soy|coconut) milk$/.test(s))return s;
  if(/^(?:heavy|heavy whipping|whipping|light) cream$/.test(s))return'dairy cream';
  if(/^unsweetened coconut cream$/.test(s))return'coconut cream';
  if(/^cream cheese$/.test(s)||/^vegan cream cheese$/.test(s))return s;
  if(/^(?:light|dark|packed|granulated|white|raw|rock)?\s*sugar$/.test(s))return'sugar';
  if(/^brown sugar$/.test(s)||/^granulated sugar$/.test(s)||/^light brown sugar$/.test(s))return'sugar';
  if(/^(?:mini |dark |semi sweet |milk |mini dark |mini sugar free )*chocolate chips?$/.test(s))return'chocolate chips';
  if(/^(?:red|green|yellow|bell)\s+pepper$/.test(s))return'bell pepper';
  if(/(?:^|\s)black pepper$/.test(s))return'black pepper';
  if(/(?:^|\s)white pepper$/.test(s))return'white pepper';
  if(/^(?:basmati|jasmine|white|brown)\s+rice$/.test(s)||s==='rice')return'rice';
  if(/^(?:pho|rice)\s+noodle$/.test(s))return'rice noodles';
  if(/^(?:elbow|macaroni)\s+pasta$/.test(s))return'elbow pasta';
  if(/^(?:bread|all purpose|self rising|cake|pastry|whole wheat)\s+flour$/.test(s))return'flour';
  if(/^chili oil$/.test(s))return'chili oil';
  if(/^olive oil$/.test(s)||/^sesame oil$/.test(s)||/^avocado oil$/.test(s))return s;
  if(/^(?:soy|vegetable|neutral|cooking)?\s*oil$/.test(s))return'neutral cooking oil';
  if(/^(?:rice|apple cider|white|red wine|balsamic)?\s*vinegar$/.test(s))return'vinegar';
  if(/^(?:light |dark )?soy sauce$/.test(s))return'soy sauce';
  if(/(?:^|\s)tomato(?:es)?$/.test(s)||/^(?:crushed|diced|canned|fresh)\s+tomato$/.test(s))return'tomato';
  if(/^tomato (?:sauce|paste)$/.test(s))return s;
  if(/^lemon (?:zest|juice|extract)$/.test(s)||s==='lemon')return'lemon';
  if(/^lime juice$/.test(s)||s==='lime')return'lime';
  if(/^(?:fresh |frozen |dried )?strawberry$/.test(s))return'strawberry';
  if(/^(?:fresh |frozen |canned )?blueberry$/.test(s))return'blueberry';
  if(/^(?:fresh |frozen |canned )?cherry$/.test(s))return'cherry';
  if(/^(?:whole |ground |toasted )?cumin$/.test(s))return'cumin';
  if(/^(?:whole |ground |toasted )?coriander(?: seed)?$/.test(s))return'coriander';
  if(s==='egg'||s==='egg yolk'||s==='egg white')return'egg';
  if(/^(?:fresh |dried |frozen )?basil$/.test(s))return'basil';
  if(/^(?:fresh |dried |frozen )?parsley$/.test(s))return'parsley';
  if(s==='greek yogurt'||s==='yogurt'||/yogurt$/.test(s))return'yogurt';
  if(s==='cheese'||s==='cheese of choice')return'generic cheese';
  if(/(?:^|\s)mozzarella cheese$/.test(s))return'mozzarella cheese';
  if(/(?:^|\s)parmesan cheese$/.test(s))return'parmesan cheese';
  return s;
 }
 function groupPantry(pantry){
  const groups=new Map();
  for(const entry of pantry||[]){
   const name=String(entry?.name||'').trim();if(!name)continue;
   const family=familyKey(name)||exactKey(name);
   if(!groups.has(family))groups.set(family,{key:family,label:family.replace(/\b\w/g,c=>c.toUpperCase()),items:[],variants:new Set(),exactGroups:new Map()});
   const g=groups.get(family);g.items.push(entry);g.variants.add(name);
   const key=exactKey(name);if(!g.exactGroups.has(key))g.exactGroups.set(key,[]);g.exactGroups.get(key).push(entry);
  }
  return [...groups.values()].map(g=>({key:g.key,label:g.label,items:g.items,variants:[...g.variants],
   exactCount:g.exactGroups.size,reviewNeeded:g.exactGroups.size>1,
   hasConflicts:[...g.exactGroups.values()].some(a=>new Set(a.map(x=>x.status||'Unknown')).size>1)}))
  .sort((a,b)=>a.label.localeCompare(b.label));
 }
 function match(name,pantry,confirmed={}){
  const requested=exactKey(name),family=familyKey(name);
  if(!requested)return{kind:'none',status:'Unknown',item:null,candidates:[],group:family};
  const exact=(pantry||[]).filter(p=>exactKey(p.name)===requested);
  if(exact.length){
   const statuses=[...new Set(exact.map(p=>p.status||'Unknown'))];
   return{kind:statuses.length>1?'conflict':'exact',status:statuses.length===1?statuses[0]:'Unknown',item:exact[0],candidates:exact,group:family};
  }
  const link=confirmed?.[requested];
  if(link){
   const linked=(pantry||[]).find(p=>String(p.id)===String(link));
   if(linked)return{kind:'confirmed',status:linked.status||'Unknown',item:linked,candidates:[linked],group:family};
  }
  const candidates=family?(pantry||[]).filter(p=>familyKey(p.name)===family):[];
  return{kind:candidates.length?'suggested':'none',status:'Unknown',item:null,candidates,group:family};
 }
 function auditedRows(recipes,pantry=[],links={}){
  const out=[];for(const r of recipes||[]){
   const entries=Array.isArray(r.ingredientRows)&&r.ingredientRows.length?r.ingredientRows:parse(r.ingredients||'');
   for(const [i,x]of entries.entries()){
    const f=x.flags||flagRaw(x.raw||x.name),name=x.name||x.raw||'',m=match(name,pantry,links);
    out.push({recipeId:String(r.id||''),recipe:String(r.name||''),index:i+1,original:String(x.raw||name),
     parsedName:String(name),amount:String(x.quantity||''),unit:String(x.unit||''),qualifier:String(x.qualifier||''),
     exactKey:exactKey(name),family:familyKey(name),sourceStatus:f.status||x.auditStatus||'ready',
     optional:Boolean(f.optional||x.optional),matchKind:m.kind,inventoryStatus:m.status,
     candidates:m.candidates.map(z=>({id:z.id,name:z.name,status:z.status||'Unknown'}))});
   }
  }return out;
 }
 function audit(recipes,pantry=[],links={}){
  const rows=auditedRows(recipes,pantry,links),groups=new Map();
  for(const row of rows){
   if(!groups.has(row.family))groups.set(row.family,{key:row.family,rows:[],identities:new Set(),recipes:new Set(),flags:new Set()});
   const g=groups.get(row.family);g.rows.push(row);g.identities.add(row.exactKey);g.recipes.add(row.recipe);g.flags.add(row.sourceStatus);
  }
  const families=[...groups.values()].map(g=>({key:g.key,label:g.key.replace(/\b\w/g,c=>c.toUpperCase()),
   occurrences:g.rows.length,recipes:g.recipes.size,identities:g.identities.size,reviewNeeded:g.identities.size>1||[...g.flags].some(f=>f!=='ready'),
   variants:[...new Set(g.rows.map(x=>x.parsedName))],recipeNames:[...g.recipes],flags:[...g.flags]})).sort((a,b)=>b.occurrences-a.occurrences||a.key.localeCompare(b.key));
  const counts={recipes:(recipes||[]).length,ingredientEntries:rows.length,uniqueExact:new Set(rows.map(x=>x.exactKey)).size,
   families:families.length,manualSourceReview:rows.filter(x=>['unavailable-source','recipe-reference','alternatives','compound','generic-review'].includes(x.sourceStatus)).length,
   optional:rows.filter(x=>x.optional).length,potentialVariants:families.filter(g=>g.identities>1).length,
   pantryRecords:(pantry||[]).length,pantryGroups:groupPantry(pantry).length,
   confirmedInPantry:rows.filter(x=>['exact','confirmed'].includes(x.matchKind)&&x.inventoryStatus==='On Hand').length,
   needsMatchReview:rows.filter(x=>x.matchKind==='suggested'||x.matchKind==='conflict').length};
  return{version:'v646',source:'read-only actual Life Hub saved records at time of audit',generatedAt:new Date().toISOString(),counts,families,rows};
 }
 Base.parseLine=parseLine;Base.parse=parse;Base.serialize=serial;Base.names=names;Base.groceryRows=groceryRows;
 Q.exactKey=exactKey;Q.canonicalKey=familyKey;Q.groupPantry=groupPantry;Q.match=match;
 Q.flagRaw=flagRaw;Q.curatedAudit=audit;Q.auditRows=auditedRows;Q.curatedParser=parse;
 Q.equivalents=[...equivalent.entries()];Q.separationExamples=alwaysSeparate;
 root.LifeHubKitchenCurationV646={parse,parseLine,exactKey,familyKey,flagRaw,groupPantry,match,audit,names,alwaysSeparate};
})(typeof window!=='undefined'?window:globalThis);
