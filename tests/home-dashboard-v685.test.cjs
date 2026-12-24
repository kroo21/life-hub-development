const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','public');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'home-dashboard-v685.css'),'utf8');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
test('dashboard overview uses live records and existing functional navigation',()=>{
  assert.match(html,/const todayOpenTasks=\[\.\.\.state\.tasks,\.\.\.state\.orgTasks\]\.filter/);
  assert.match(html,/t\.date===today/);
  assert.match(html,/\$\{agenda\.length\}/);
  assert.match(html,/\$\{inboxCount\}/);
  assert.match(html,/aria-label="Today at a glance"/);
  for(const route of ['today','calendar','inbox'])assert.match(html,new RegExp('data-view="'+route+'" class="lhOverviewMetric"'));
  assert.doesNotMatch(html, /<\/section>\$\{overviewBody\}<div class="iosHomeGrid/);
  assert.match(html,/function iosBindCommonHome\(\)/);
  assert.match(html,/bindCommon\(\);/);
});
test('existing cards, actual book and recipe photos, settings persist without new stored fields',()=>{
  for(const id of ['spaces','upcoming','continue','week','quick'])assert.match(html,new RegExp(id+':iosCardShell|'+id+':'));
  assert.match(html,/data-home-live-book-cover/);
  assert.match(html,/data-home-live-recipe-photo/);
  assert.match(html,/homeHidden=new Set\(h\.hiddenSections\|\|\[\]\)/);
  assert.match(html,/homeOrder=lhHomeOrder\(h\)/);
  assert.doesNotMatch(html,/h\.overview=/);
});
test('redesign rules are scoped, responsive and do not override user saved card colors',()=>{
  assert.match(css,/#main \.iosHome\.lhHomeV675 \.lhOverviewV685/);
  assert.match(css,/#main \.iosHome\.lhHomeV675 \.iosSpaceTile/);
  assert.match(css,/@media\(max-width:820px\)/);
  assert.match(css,/@media\(max-width:610px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.doesNotMatch(css,/\.iosCard\s*\{[^}]*background\s*:/);
  assert.doesNotMatch(css,/\.iosSpaceTile\s*\{[^}]*background\s*:/);
  assert.match(html,/home-dashboard-v685\.css\?v=685/);
  assert.match(sw,/home-dashboard-v685\.css\?v=685/);
  assert.match(sw,/home-approved-v688/);
});