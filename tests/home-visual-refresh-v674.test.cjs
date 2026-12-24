const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'public/index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'public/home-refresh-v674.css'),'utf8');
const sw=fs.readFileSync(path.join(root,'public/sw.js'),'utf8');
test('home refresh preserves the original section layout and live information',()=>{
  for(const label of ['My Spaces','Upcoming','Continue Reading','Kitchen','Inbox','This Week','Quick Access','Calendar'])
    assert.match(html,new RegExp(label));
  assert.match(html,/class="iosHomeGrid \$\{/);
  assert.match(html,/class="iosBottomGrid"/);
  assert.match(html,/class="iosHomeRight"/);
  assert.match(html,/state\.books\.find\(b=>b\.status==='Reading'\)/);
  assert.match(html,/state\.recipes\.find\(r=>r\.favorite\)/);
  assert.match(html,/data-home-live-book-cover/);
  assert.match(html,/currentBook\?\.cover\|\|IOS_ASSETS\.book/);
  assert.match(html,/data-home-live-recipe-photo/);
  assert.match(html,/LifeHubKitchenIngredientsV644\?\.photoSrc\?\.\(recipe\)\|\|IOS_ASSETS\.recipe/);
  assert.match(html,/bookPhoto\.onerror=\(\)=>/);
  assert.match(html,/recipePhoto\.onerror=\(\)=>/);
  assert.match(html,/data-ios-upcoming/);
  assert.match(html,/iosMiniMonth\(today\)/);
});
test('home visual styles are scoped and preserve personal color settings',()=>{
 assert.match(html,/home-refresh-v674\.css\?v=674/);
 assert.match(css,/\.iosHome \.iosBookCover img\{[^}]*object-fit:cover/);
 assert.match(css,/\.iosHome \.iosRecipeThumb img\{[^}]*object-fit:cover/);
 assert.match(css,/\.iosHome\.lhHomeRefreshDefaultHero \.iosHomeTop/);
 assert.match(html,/explicitCleanHeader/);
 assert.doesNotMatch(css,/\.iosHome \.iosCard\{[^}]*background:/);
 assert.match(sw,/life-hub-organizations-illustrated-v663-home-approved-v693/);
 assert.match(sw,/home-refresh-v674\.css\?v=674/);
});
