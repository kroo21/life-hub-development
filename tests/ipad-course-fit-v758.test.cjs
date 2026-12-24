'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('public/index.html'),sw=read('public/sw.js'),css=read('public/ipad-course-fit-v758.css'),school=read('public/school-enhancements.js');
test('portrait restores labels in the existing six-item navigation and closes the phone breakpoint gap',()=>{
  for(const v of ['home','today','calendar','spaces','inbox','settings'])assert.ok(html.includes('data-view="'+v+'"'));
  assert.match(html,/id="desktopNav"/);assert.match(html,/id="mobileNav"/);
  assert.match(css,/@media \(min-width:761px\) and \(max-width:1100px\)/);
  assert.match(css,/#desktopNav button \.txt\{\s*display:inline!important;visibility:visible!important/);
  assert.match(css,/width:172px!important/);assert.match(css,/margin-left:172px!important/);
  assert.match(css,/@media \(max-width:760px\)/);
  assert.match(css,/#mobileNav\{\s*position:fixed/);
  assert.match(css,/grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
});
test('compact course overview targets the current real renderer and uses available content width',()=>{
  for(const token of ['lhFigmaSchool','lhFigmaLayout','lh753EssentialGrid','lh753EssentialCard','wfRadar','wfDate','wfStatus','lhFigmaTaskTitle','lhFigmaBreakdown'])assert.ok(school.includes(token),token);
  assert.match(css,/container-name:lh-course-overview;container-type:inline-size/);
  assert.match(css,/@container lh-course-overview \(max-width:1100px\)/);
  assert.match(css,/\.lh753EssentialGrid\{\s*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css,/\.lh753EssentialCard\{\s*min-height:0;padding:11px 9px/);
  assert.match(css,/@container lh-course-overview \(max-width:790px\)/);
  assert.match(css,/@container lh-course-essentials \(max-width:390px\)/);
  assert.match(css,/\.wfRadar \.lhFigmaTaskTitle\{grid-column:1\/-1/);
});
test('new responsive stylesheet is loaded after earlier fixes and included in the refreshed offline cache',()=>{
  const asset='/ipad-course-fit-v758.css?v=758';
  assert.ok(html.indexOf(asset)>html.indexOf('/responsive-theme-header-v757.css?v=757'));
  assert.ok(sw.includes(asset));assert.match(sw,/ipad-v757-course-fit-v758/);
});
