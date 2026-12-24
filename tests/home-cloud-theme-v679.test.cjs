const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const functionSource=html.match(/  function lhEffectiveHomeHeroMode\(header,appearance\)\{[\s\S]*?\n  \}/)?.[0];
assert.ok(functionSource,'Home theme migration helper must be present');
const context={};
vm.runInNewContext(functionSource+';this.resolve=lhEffectiveHomeHeroMode;',context);
const resolve=context.resolve;

test('cloud-synced legacy hero cannot override the refreshed default',()=>{
  for(const mode of ['clean','solid','gradient','image','default',undefined]){
    assert.equal(resolve({mode,image:'https://example.org/old-cover.jpg'},{}),'default');
  }
});

test('explicit choices in the current homepage release are respected',()=>{
  for(const mode of ['clean','solid','gradient','image','default']){
    assert.equal(resolve({mode},{headerThemeChoiceVersion:682}),mode);
  }
  assert.equal(resolve({mode:'unknown'},{headerThemeChoiceVersion:682}),'default');
  assert.equal(resolve({mode:'image'},{headerThemeChoiceVersion:679}),'default');
  assert.equal(resolve({mode:'gradient'},{headerThemeChoiceVersion:680}),'default');
});

test('original saved settings remain available for later editing',()=>{
  assert.match(html,/const h=state\.settings\.home\?\.headerStyle\|\|\{\}/);
  assert.match(html,/headerThemeChoiceVersion=682/);
  assert.match(html,/mainHome\.classList\.add\('lhHomeRefreshDefaultHero','lhHomeV683'\)/);
  assert.match(html,/hero\.classList\.remove\('lhHeaderNoImage'\)/);
});
