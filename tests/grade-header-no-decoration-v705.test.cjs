'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../public');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'school-redesign.css'),'utf8');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');

test('Grades header uses one clean shared template without the purple art block',()=>{
  assert.match(html,/'<section class="v540-hero">'\s*\+/);
  assert.doesNotMatch(html,/v540-hero-art/);
  assert.doesNotMatch(css,/v540-hero-art/);
  assert.match(html,/function v540RenderGrades\(c\)/);
});
test('Header text, course context and course-action buttons remain',()=>{
  for(const token of [
    'v540-hero-copy','v540-back','v540-title-row','v540-code',
    'v540-hero-meta','v540-hero-actions','v540-settings','v540-import'
  ])assert.ok(html.includes(token),token);
  assert.match(html,/Import Canvas PDF/);
  assert.match(html,/Course settings/);
  assert.match(html,/Most recent reviewed PDF grade update/);
});
test('Only decorative grade art is removed: other course images remain intact',()=>{
  assert.match(html,/courseHeaderCoverV522/);
  assert.match(html,/heroCover/);
  assert.match(css,/\.courseHeaderCoverV522/);
  assert.match(css,/\.v540-hero\{/);
  assert.match(css,/\.v540-hero-actions/);
});
test('New stylesheet version and service worker cache prevent stale header art',()=>{
  assert.match(html,/\/school-redesign\.css\?v=706/);
  assert.match(sw,/\/school-redesign\.css\?v=706/);
  assert.match(sw,/no-empty-art-v706/);
  assert.doesNotMatch(html,/\/school-redesign\.css\?v=639/);
  assert.doesNotMatch(sw,/\/school-redesign\.css\?v=639/);
});
test('App inline JavaScript and service worker still parse',()=>{
  const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(x=>x.trim());
  assert.ok(scripts.length>=5);
  for(const source of scripts)assert.doesNotThrow(()=>new Function(source));
  assert.doesNotThrow(()=>new Function(sw));
});
