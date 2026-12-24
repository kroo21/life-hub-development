/* Regression checks for the Gradebook styling restoration. Pure static verification;
   never connects to Cloudflare or reads real grades. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../public',file),'utf8');
const html=read('index.html');
const css=read('school-redesign.css');
const sw=read('sw.js');

test('Gradebook CSS remains available when the legacy gradeDesign class is absent',()=>{
  const robust=':is(#spaceBody.gradeDesignV540, #spaceBody:has(.v540-layout))';
  assert.match(css,/:has\(\.v540-layout\)/);
  assert.ok(css.includes(robust+' .v540-hero'),'Hero must have the tolerant selector');
  assert.ok(css.includes(robust+' .v540-layout'),'Card grid must have the tolerant selector');
  assert.ok(css.includes(robust+' .v540-card'),'Card surfaces must have the tolerant selector');
  assert.ok(css.includes(robust+' .v540-score-ring'),'Grade progress ring must have the tolerant selector');
  assert.ok(css.includes(robust+' .v540-cat'),'Category weight bars must have the tolerant selector');
  assert.ok(css.includes(robust+' .v540-history'),'Assignment history must have the tolerant selector');
  assert.ok(css.includes(robust+' .v540-action'),'Grade import buttons must have the tolerant selector');
  assert.ok(css.includes(robust+' .v540-review'),'Category review must have the tolerant selector');
  assert.equal(css.includes('#spaceBody.gradeDesignV540 .v540-hero'),false,
    'Do not accidentally regress to class-only styling');
});

test('Gradebook stylesheet loads from a root-relative cache-busted URL and SW precaches that version',()=>{
  assert.match(html,/href="\/school-redesign\.css\?v=706"/);
  assert.match(sw,/['"]\/school-redesign\.css\?v=706['"]/);
  assert.match(sw,/life-hub-organizations-illustrated-v663/);
});

test('Gradebook still renders original cards with existing score and review actions',()=>{
  const features=['v540-hero','v540-layout','v540-score-ring','v540-cat','v540-import','v540-history','v540-review'];
  for(const c of features)assert.ok(html.includes(c),'Missing rendered class '+c);
  for(const fn of ['v540RenderGrades','v540MoveTaskToCourse','openGradePdf','commitGradeRows'])
    assert.ok(html.includes('function '+fn+'('),'Original handler missing: '+fn);
  assert.ok(html.includes("LifeHubGradeEngine.calculate(state,c)"),'Original grade engine remains the source of truth');
});

test('Responsive gradebook design and scope remain intact',()=>{
  assert.match(css,/@media\s*\(max-width:\s*760px\)/);
  assert.match(css,/#spaceBody:has\(\.v540-layout\)/);
  assert.doesNotMatch(css,/body\s*\{\s*display\s*:\s*none/);
});
