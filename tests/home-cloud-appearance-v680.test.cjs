const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'../public/sw.js'),'utf8');
const match=html.match(/  function lhUpgradeHomePresentation\(h\)\{[\s\S]*?\n  \}/);
assert.ok(match,'Home cloud appearance migration must be present');
const context={};
vm.runInNewContext(match[0]+';this.upgrade=lhUpgradeHomePresentation;',context);
const upgrade=context.upgrade;

test('legacy cloud appearance is upgraded without dropping custom card covers or section choices',()=>{
  const home={appearance:{designVersion:0,width:'focused',background:'#121212',accent:'#aa2244'},cardColors:{focus:'#112233'},cardCovers:{focus:{src:'custom.jpg'}},hiddenSections:['week'],sectionOrder:['quick','spaces']};
  upgrade(home);
  assert.equal(home.appearance.designVersion,680);
  assert.equal(home.appearance.width,'wide');
  assert.equal(home.appearance.background,'#f8f7f4');
  assert.equal(home.appearance.accent,'#505D68');
  assert.equal(home.legacyAppearanceBeforeV680.background,'#121212');
  assert.equal(home.cardColors.focus,'#112233');
  assert.equal(home.cardCovers.focus.src,'custom.jpg');
  assert.equal(home.hiddenSections[0],'week');
  assert.equal(home.sectionOrder[0],'quick');
});
test('new saved Home choices are never overwritten by a subsequent migration',()=>{
  const home={appearance:{designVersion:680,background:'#ddecdd',accent:'#427755',width:'focused',density:'compact',focus:'school'}};
  upgrade(home);upgrade(home);
  assert.equal(home.appearance.background,'#ddecdd');
  assert.equal(home.appearance.width,'focused');
  assert.equal(home.appearance.focus,'school');
  assert.equal(home.legacyAppearanceBeforeV680,undefined);
});
test('initial render cannot show old layout before initial cloud hydration',()=>{
  assert.match(html,/<body class="lhHomeBooting">/);
  assert.match(html,/body\.lhHomeBooting #main\{visibility:hidden\}/);
  assert.match(html,/const lhInitialCloudSync=hydrateDeviceCache\(\)\.then\(\(\)=>cloudBootSync\(\)\)/);
  assert.match(html,/Promise\.race\(\[lhInitialCloudSync,fallback\]\)/);
  assert.match(html,/document\.body\.classList\.remove\('lhHomeBooting'\)/);
  assert.doesNotMatch(html,/ensureHomeUi\(\);save\(\);/);
  assert.doesNotMatch(html,/ensureV522\(\);if\(JSON\.stringify\(state\)!==initialLocalStateJson\)save\(\)/);
  assert.match(html,/ensureV522\(\);if\(JSON\.stringify\(state\)!==initialLocalStateJson\)cacheStateLocally\(\)/);
});
test('current presentation and cache are traceable',()=>{
  assert.match(html,/data-lh-design-version="688"/);
  assert.match(sw,/home-approved-v688/);
});
