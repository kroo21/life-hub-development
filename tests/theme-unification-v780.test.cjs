'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,'../public',n),'utf8');
test('single course-cover customization and no duplicate injected cover button',()=>{
 const school=read('school-figma-integration.js');
 const live=read('phase2-live-v778.js');
 assert.match(school,/<button type="button" class="v632-course-cover" data-v632-customize-card=/);
 assert.match(school,/<span class="v632-cover-cta">/);
 assert.match(school,/<div class="v632-course-actions"><button type="button" data-v630-editcourse=/);
 assert.doesNotMatch(school,/v632-course-actions"><button type="button" data-v632-customize-card=/);
 assert.match(live,/kind==='course'&&node.matches\('\[data-v632-card\]'\)/);
 assert.doesNotThrow(()=>new vm.Script(school));
 assert.doesNotThrow(()=>new vm.Script(live));
});
test('week color palette and navigation follow global Design Studio tokens',()=>{
 const css=read('theme-unification-v780.css');
 const school=read('school-figma-integration.js');
 assert.match(css,/html body \.side\{/);
 assert.match(css,/--uc-paper/);
 assert.match(css,/--uc-ink/);
 assert.match(css,/--uc-accent/);
 assert.match(css,/\.v530-weekday\.current/);
 assert.match(css,/\.v530-cat-fill/);
 assert.match(css,/\.mobileBar button\.active/);
 assert.match(school,/const accent=settings\(\)\.accent/);
 assert.match(school,/if\(custom\?\.primary/);
 assert.doesNotMatch(school,/const palette=\['lavender','sage','peach','blue'\]/);
});
test('v780 assets are loaded and precached in new offline release',()=>{
 const html=read('index.html'),sw=read('sw.js');
 for(const asset of ['theme-unification-v780.css?v=782','school-figma-integration.js?v=780','school-figma-integration.css?v=780','phase2-live-v778.js?v=780']){
  assert.ok(html.includes(asset),'HTML missing '+asset);
  assert.ok(sw.includes(asset),'offline cache missing '+asset);
 }
 assert.match(sw,/v779-v780/);
});

test('actual School assignment week metrics use theme tokens instead of fixed pastels',()=>{const css=read('theme-unification-v780.css');assert.match(read('hybrid-task-system.js'),/Your week at a glance/);assert.match(css,/#lhh-task-metrics span:nth-child\(n\)\{background:var\(--lh-soft/);assert.match(css,/#lhh-task-metrics strong\{color:var\(--lh-ink/);});
