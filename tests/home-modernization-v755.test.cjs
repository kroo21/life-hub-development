const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const js=read('public/home-header-modern-v755.js');
const css=read('public/home-header-modern-v755.css');
const html=read('public/index.html');
const sw=read('public/sw.js');
test('Modern Home header editor loads last and is cached',()=>{
 assert.ok(html.indexOf('/home-header-modern-v755.js?v=779')>html.indexOf('/home-spaces-glass-v754.js?v=754'));
 for(const asset of ['/home-header-modern-v755.js?v=779','/home-header-modern-v755.css?v=755']){
  assert.ok(html.includes(asset),asset);
  assert.ok(sw.includes(asset),asset);
 }
 assert.match(sw,/modern-header-legacy-cleanup-v755/);
});
test('Header customization writes the existing cloud-saved data contract',()=>{
 for(const term of ['state.settings.home.headerStyle','headerThemeChoiceVersion=682','/api/files/upload','ownerKind','home-hero']) {
  assert.ok(js.includes(term),term);
 }
 assert.match(js,/Math\.min\(550,Number\(saved\.height\)\)/);
 assert.match(js,/jpeg\|png\|webp\|gif\|avif/);
 assert.match(js,/window.LifeHubHomeBannerStudio/);
});
test('Legacy wrappers are removed without discarding the new task list',()=>{
 assert.match(js,/removeLegacyPanels\(\)/);
 assert.match(js,/details\.lhh-classic/);
 assert.match(js,/data-v630-legacy/);
 assert.doesNotMatch(js,/querySelector\('#schoolDetail'\)\.innerHTML\s*=/);
 assert.match(css,/details\.lhh-classic/);
});
test('Home Spaces text is white in every card variant',()=>{
 assert.match(css,/\.lhHomeFeatureLightV693/);
 assert.match(css,/color:#fff!important/);
 assert.match(css,/rgba\(18,24,31,.63\)/);
 assert.match(css,/\.lhHomeFeatureContentV693 :is\(strong,span,b,small\)/);
});
