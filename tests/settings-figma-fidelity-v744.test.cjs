'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const file=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=file('public/index.html'),js=file('public/settings-figma-fidelity-v744.js'),css=file('public/settings-figma-fidelity-v744.css'),sw=file('public/sw.js');
test('v744 assets are versioned and loaded after the existing functional Settings implementation',()=>{
  const cssV743=html.indexOf('/settings-typography-v743.css?v=743');
  const jsV743=html.indexOf('/settings-typography-v743.js?v=743');
  const cssV744=html.indexOf('/settings-figma-fidelity-v744.css?v=744');
  const jsV744=html.indexOf('/settings-figma-fidelity-v744.js?v=747');
  assert.ok(cssV743>=0&&jsV743>=0&&cssV744>cssV743&&jsV744>jsV743);
  assert.equal((html.match(/settings-figma-fidelity-v744\.js\?v=747/g)||[]).length,1);
  assert.match(sw,/settings-v7[0-9]+/);
  assert.ok(sw.includes('/settings-figma-fidelity-v744.css?v=744'));
  assert.ok(sw.includes('/settings-figma-fidelity-v744.js?v=747'));
});
test('v744 script parses without introducing a competing saved-data model',()=>{
  assert.doesNotThrow(()=>new vm.Script(js));
  assert.ok(js.includes('const previousRenderSettings=renderSettings'));
  assert.ok(js.includes('previousRenderSettings();'));
  assert.ok(js.includes('const previousSetView=setView'));
  assert.ok(!js.includes('localStorage.setItem('));
  assert.ok(!js.includes('cloudPush('));
});
test('Settings preserves four functional categories and Design Studio and their nine panels',()=>{
  const source=html.slice(html.indexOf('const LH_SETTINGS_GROUPS_V696='),html.indexOf('function lhSettingsGroupForTabV696('));
  for(const title of ['General','Notifications','Connections & Imports','Data & Sync','Design Studio'])assert.ok(source.includes("title:'"+title+"'"),title);
  for(const id of ['appearance','time','notifications','integrations','imports','historyV696','cloud','data','restoreV696'])assert.ok(source.includes("['"+id+"'"),id);
});
test('v744 includes working access to primary Figma settings layouts, not only recolored old cards',()=>{
  for(const marker of ['lh744-header','lh744-directory-items','lh744-appearance-grid','lh744-space-cards','lh744-import-steps','lh744-typography','lh744-quiet-times'])assert.ok(js.includes(marker)||css.includes(marker),marker);
  assert.ok(js.includes('move(identity,grid)'));
  assert.ok(js.includes('move(typography,grid)'));
  assert.ok(js.includes('move(sections,grid)'));
  assert.ok(js.includes('move(favorites,grid)'));
  assert.ok(js.includes("selector.value=button.dataset.font"));
});
test('v744 avoids nonfunctional data changes and keeps settings selectors',()=>{
  const original=html.slice(html.indexOf('function renderSettingsBody()'),html.indexOf('function renderSettingsBody()')+15000);
  for(const id of ['hubName','tagline','accentColor','bgColor','paperColor','inkColor','cardStyle','density','radius','contentWidth','saveAppearance'])assert.ok(original.includes(id),'Existing selector '+id);
  for(const p of ['@media(max-width:790px)','@media(max-width:460px)','--lh744-highlight:var(','--lh744-border:var('])assert.ok(css.includes(p),p);
  assert.ok(css.includes('scroll-snap-type:x proximity'));
});
