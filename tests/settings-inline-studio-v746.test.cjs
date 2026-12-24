'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const core=read('public/universal-customize-v737.js');
const embedded=read('public/settings-inline-studio-v746.js');
const css=read('public/settings-inline-studio-v746.css');
const html=read('public/index.html');
const sw=read('public/sw.js');
test('new scripts parse and use the existing working Design Studio',()=>{
 assert.doesNotThrow(()=>new vm.Script(core));
 assert.doesNotThrow(()=>new vm.Script(embedded));
 assert.match(core,/LifeHubOpenInlineDesignStudio/);
 assert.match(embedded,/window\.LifeHubOpenInlineDesignStudio\(mount\)/);
 assert.ok(!embedded.includes("innerHTML='<div class=\"uc-studio-grid\""));
});
test('inline mode keeps global save, skips modal focus trap, and cleans up when navigation changes',()=>{
 assert.match(core,/if\(!cfg\.mount\)document\.addEventListener\('keydown',keyHandler,true\)/);
 assert.match(core,/if\(mount\)\{applyAppearance\(\);\}else render\(\)/);
 assert.match(core,/const slot=document\.getElementById\('lh746-inline-mount'\)/);
 assert.match(embedded,/if\(old\)/);
 assert.match(embedded,/close\.click\(\)/);
});
test('font tile choices are compact and preview has dedicated limited space',()=>{
 for(const text of ['grid-template-columns:minmax(0,1fr) minmax(245px,320px)!important','grid-template-areas:"tiles preview" "sizes preview"','max-width:320px!important','max-height:190px!important','min-width:0!important'])assert.ok(css.includes(text),text);
 assert.match(css,/@media\(max-width:1190px\)/);
 assert.match(css,/@media\(max-width:800px\)/);
});
test('inline Settings stylesheet loads after previous Settings, and offline cache refreshes',()=>{
 assert.ok(html.indexOf('/settings-inline-studio-v746.css?v=746')>html.indexOf('/settings-functional-v745.css?v=745'));
 assert.ok(html.indexOf('/settings-inline-studio-v746.js?v=746')>html.indexOf('/settings-functional-v745.js?v=745'));
 for(const a of ['/settings-inline-studio-v746.css?v=746','/settings-inline-studio-v746.js?v=746'])assert.ok(sw.includes(a),a);
 assert.match(sw,/settings-v7[0-9]+/);
});
