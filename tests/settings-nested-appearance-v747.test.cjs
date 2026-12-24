'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const figma=read('public/settings-figma-fidelity-v744.js');
const functional=read('public/settings-functional-v745.js');
const inline=read('public/settings-inline-studio-v746.js');
const legacy=read('public/universal-customize-v737.js');
const html=read('public/index.html');
test('retired legacy appearance expander keeps the modern nested appearance layout functional',()=>{
 assert.doesNotMatch(legacy,/details\.append\(summary,stack\)/);
 const start=figma.indexOf('function appearance(body){');
 const end=figma.indexOf('function home(body){',start);
 const appearance=figma.slice(start,end);
 assert.ok(appearance.includes("const source=body.querySelector('.stack');"));
 assert.ok(!appearance.includes("body.querySelector(':scope > .stack')"));
 for(const expected of ['move(studio,grid)','move(typography,grid)','move(colors,grid)','body.replaceChildren(grid)'])assert.ok(appearance.includes(expected),expected);
});
test('downstream Appearance components can render after repaired nested lookup',()=>{
 assert.ok(functional.includes("body.querySelector('.lh744-appearance-grid')"));
 assert.ok(inline.includes("body.querySelector('.lh744-studio')"));
 assert.ok(inline.includes('window.LifeHubOpenInlineDesignStudio(mount)'));
 assert.ok(html.includes('/settings-figma-fidelity-v744.js?v=747'));
});
