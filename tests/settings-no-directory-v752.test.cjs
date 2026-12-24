'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const nav=read('public/settings-navigation-v751.js');
const html=read('public/index.html');
const sw=read('public/sw.js');
test('Settings opens directly to an actual category rather than its redundant category directory',()=>{
 assert.doesNotThrow(()=>new vm.Script(nav));
 assert.ok(nav.includes("if(lhSettingsCategoryV696==='overview')"));
 assert.ok(nav.includes("lhSettingsCategoryV696='appearance'"));
 assert.ok(nav.includes("settingsTab='appearance'"));
 assert.ok(nav.indexOf("lhSettingsCategoryV696='appearance'")<nav.lastIndexOf('previous();'));
});
test('all four top navigation buttons and multi-section tabs retain their original actions',()=>{
 assert.ok(nav.includes('const existing=b.onclick'));
 assert.ok(nav.includes('existing.call(b,event)'));
 assert.ok(nav.includes("sections.hidden=!hasMultiple"));
 assert.ok(nav.includes("categories.classList.add('lh751-primary-rail')"));
 assert.ok(nav.includes("if(back)back.remove()"));
});
test('updated script is loaded and precached under a fresh service worker key',()=>{
 const asset='/settings-navigation-v751.js?v=761';
 assert.ok(html.includes(asset));
 assert.ok(sw.includes(asset));
 assert.ok(sw.includes('no-settings-directory-v752'));
});
