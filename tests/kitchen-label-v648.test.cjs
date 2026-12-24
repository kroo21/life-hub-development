'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=n=>fs.readFileSync(path.resolve(__dirname,'../public',n),'utf8');
test('Kitchen has an independent heading instead of a Personal breadcrumb',()=>{
  const kitchen=read('kitchen-figma-v647.js');
  assert.match(kitchen,/<h2>Kitchen<\/h2>/);
  assert.doesNotMatch(kitchen,/<div class="lhk-kicker">MY KITCHEN<\/div>/);
  assert.doesNotMatch(kitchen,/PERSONAL\s*\/\s*KITCHEN/i);
  assert.match(kitchen,/function tabButton\(id,label\)/);
  assert.match(kitchen,/renderKitchen=function\(\)/);
});
test('Kitchen remains a separate space and Personal stays distinct',()=>{
  const html=read('index.html');
  assert.match(html,/id:'kitchen',icon:/);
  assert.match(html,/id:'personal',icon:/);
  assert.match(html,/else if\(id==='personal'\)renderPersonal\(\);else if\(id==='kitchen'\)renderKitchen\(\)/);
});
test('fresh Kitchen cache and script URL deploy corrected header',()=>{
  const html=read('index.html'),sw=read('sw.js');
  const asset='/kitchen-figma-v647.js?v=767';
  assert.ok(html.includes(asset));
  assert.ok(sw.includes(asset));
  assert.match(sw,/life-hub-organizations-illustrated-v663/);
});
