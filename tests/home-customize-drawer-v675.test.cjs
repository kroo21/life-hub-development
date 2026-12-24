const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=path.join(__dirname,'..','public');
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
const css=fs.readFileSync(path.join(base,'home-customize-v675.css'),'utf8');
const sw=fs.readFileSync(path.join(base,'sw.js'),'utf8');
test('Customize Home uses the actual active iOS-style homepage and a persistent settings draft',()=>{
 assert.match(html,/function lhHomeOpenPanel\(\)/);
 assert.match(html,/function lhHomeDrawerMarkup\(\)/);
 assert.match(html,/function lhHomePanelRefresh\(\)/);
 assert.match(html,/window\.LifeHubOpenCustomizeHome=lhHomeOpenPanel/);
 assert.match(html,/function lhHomeCustomizeCapture\(e\)/);
 assert.match(html,/data-lh-home-save/);
 assert.match(html,/aria-haspopup="dialog"/);
 assert.match(html,/sectionOrder:\s*lhHomeOrder\(h\)/);
 assert.match(html,/hiddenSections:\s*\[\.\.\.\(h\.hiddenSections\|\|\[\]\)\]/);
 assert.match(html,/quickActions:Array\.isArray\(h\.quickActions\)/);
 assert.match(html,/h\.sectionOrder=\[\.\.\.lhHomePanelDraft\.sectionOrder\]/);
 assert.match(html,/h\.hiddenSections=\[\.\.\.lhHomePanelDraft\.hiddenSections\]/);
 assert.match(html,/h\.quickActions=\[\.\.\.lhHomePanelDraft\.quickActions\]/);
 assert.match(html,/save\(\);lhHomeClosePanel\(\);renderHome\(\)/);
});
test('Visibility, order and selected shortcuts change the actual homepage content',()=>{
 assert.match(html,/homeOrder=lhHomeOrder\(h\)/);
 assert.match(html,/homeHidden=new Set\(h\.hiddenSections\|\|\[\]\)/);
 assert.match(html,/homeOrder\.filter\(key=>key!=='calendar'&&key!=='quick'&&!homeHidden\.has\(key\)\)/);
 assert.match(html,/const calendarHtml=rightBody\?'<aside class="iosHomeRight">'/);
 assert.match(html,/Array\.isArray\(h\.quickActions\)\?h\.quickActions:LH_HOME_QUICK_IDS/);
 assert.match(html,/data-lh-home-move/);
 assert.match(html,/data-lh-home-section/);
 assert.match(html,/data-lh-home-quick/);
 assert.match(html,/data-lh-home-choice/);
 assert.match(html,/data-lh-home-swatch/);
 assert.match(html,/data-lh-home-save/);
});
test('Actual Home visual refresh and drawer are present after all earlier styles',()=>{
 assert.match(html,/home-customize-v675\.css\?v=728/);
 assert.ok(html.lastIndexOf('home-customize-v675.css?v=728')>html.lastIndexOf('home-refresh-v674.css?v=674'));
 assert.match(css,/\.iosHome\.lhHomeV675 \.iosCard/);
 assert.match(css,/#lhHomeDrawerRoot \.lhHomeSave/);
 assert.match(css,/#lhHomeDrawerRoot \.lhHomeDrawerScrim/);
 assert.match(sw,/life-hub-organizations-illustrated-v663-home-approved-v693/);
 assert.match(sw,/home-customize-v675\.css\?v=728/);
});
test('Live book and recipe photos remain displayed in their existing cards',()=>{
 assert.match(html,/data-home-live-book-cover/);
 assert.match(html,/currentBook\?\.cover\|\|IOS_ASSETS\.book/);
 assert.match(html,/data-home-live-recipe-photo/);
 assert.match(html,/LifeHubKitchenIngredientsV644\?\.photoSrc\?\.\(recipe\)/);
 assert.match(css,/\.iosHome\.lhHomeV675 \.iosBookCover img/);
 assert.match(css,/\.iosHome\.lhHomeV675 \.iosRecipeThumb img/);
});

test('Default Home refresh overrides old floral banner while keeping explicit user cover styles',()=>{
 assert.match(html,/hero\.dataset\.homeTheme='refreshed'/);
 assert.match(html,/mainHome\.classList\.add\('lhHomeRefreshDefaultHero','lhHomeV683'\)/);
 assert.match(css,/\.iosHome\.lhHomeV675\.lhHomeRefreshDefaultHero \.iosHomeTop\{/);
 assert.match(css,/background:linear-gradient\(108deg,#7eb0b1/);
 assert.match(css,/\.iosHome\.lhHomeV675\.lhHomeRefreshDefaultHero \.iosHomeTop:after\{/);
 assert.match(css,/display:none!important/);
});
