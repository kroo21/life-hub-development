const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const model = require('../public/universal-customize-model-v737.js');
const ingredientContext = vm.createContext({window:{}});
vm.runInContext(fs.readFileSync('public/kitchen-ingredients-v644.js','utf8'),ingredientContext);
const ingredients = ingredientContext.window.LifeHubKitchenIngredientsV644;
const src = fs.readFileSync('public/kitchen-figma-v647.js', 'utf8');
const between = (a,b) => src.slice(src.indexOf(a),src.indexOf(b));

test('every Kitchen preset has different cover artwork behind the real photo', () => {
  const context = vm.createContext({
    I: {photoSrc: r => r.url},
    escH: v => v,
    validColor: (v,f) => /^#[\da-f]{6}$/i.test(v) ? v : f,
    window: {LifeHubCustomizeModel: model},
    kitchenPageTheme: () => ({theme: model.preset(context.preset)})
  });
  vm.runInContext(between('function photo(r)', 'function hookPhotos'), context);
  const drawings = new Set();
  for (const preset of Object.keys(model.palettes)) {
    context.preset = preset;
    const cover = vm.runInContext('photoHtml({name:"Dinner",url:"https://example.com/dinner.jpg"})', context);
    assert.ok(cover.includes(`data-recipe-art="${preset}"`));
    assert.ok(cover.includes(`--cover-base:${model.preset(preset).softHighlight}`));
    assert.match(cover, /aria-hidden="true"[^]*<\/svg><img alt="Dinner"/);
    drawings.add(cover.split('stroke-linecap="round"/>')[1]);
  }
  assert.equal(drawings.size, Object.keys(model.palettes).length);
});

test('reading list keeps recipe order and preparation without pantry controls', () => {
  const context = vm.createContext({
    I: ingredients,
    C: {parseLine: raw => raw==='About 2 onions' ? {quantity:'2',name:'onions'} : ingredients.parse(raw)[0]},
    rows: [...ingredients.parse('2 cups diced tomatoes\n½ tsp salt\nPepper to taste'),{quantity:'2',name:'onions',raw:'About 2 onions'}],
    escH: String,
    ingredientIdentity: row => row.name
  });
  vm.runInContext(between('function ingredientReadingList', 'function openIngredientReview'), context);
  assert.equal(vm.runInContext('ingredientReadingList(rows)', context),
    '<ul class="lhk-ingredient-list"><li>2 cups diced tomatoes</li><li>½ tsp salt</li><li>Pepper to taste</li><li>About 2 onions</li></ul>');
});

test('instruction reading view preserves introductory text, saved numbers, and punctuation', () => {
  const quality = vm.createContext({window:{LifeHubKitchenIngredientsV644:ingredients}});
  vm.runInContext(fs.readFileSync('public/kitchen-quality-v645.js','utf8'),quality);
  const {instructions} = quality.window.LifeHubKitchenQualityV645;
  const context = vm.createContext({escH: s => s.replaceAll('<','&lt;'), instructions});
  vm.runInContext(between('function instructionReadingList', 'function openIngredientReview'), context);
  assert.equal(vm.runInContext('instructionReadingList(instructions("Before you start | Step 2: Mix for 2.5 min. | Step 4: Bake < 10 min."))', context),
    '<p class="lhk-instruction-intro">Before you start</p><ol class="lhk-instruction-list"><li value="2">Mix for 2.5 min.</li><li value="4">Bake &lt; 10 min.</li></ol>');
  assert.match(vm.runInContext('instructionReadingList(instructions(""))', context), /No instructions added yet/);
});
