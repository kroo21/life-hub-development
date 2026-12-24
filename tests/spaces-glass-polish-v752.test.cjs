'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const css=read('public/spaces-glass-polish-v752.css');
const html=read('public/index.html');
const sw=read('public/sw.js');
const source=read('public/spaces-glass-v736.js');
test('Space cards display translucent liquid glass using the existing Space palette',()=>{
 for(const s of ['#main .spaceGrid .spaceCard','--space-color','linear-gradient','backdrop-filter:blur(12px)','border-radius:25px','inset 0 2px','spaceIconBubble'])assert.ok(css.includes(s),s);
 assert.ok(css.includes('#main #lhSpacesGlassV736 .sg-tile'));
});
test('preserve actual glass Space renderer and click navigation',()=>{
 assert.ok(source.includes("M.visible(state.spaces,appearance)"));
 assert.ok(source.includes("data-space-open"));
 assert.ok(source.includes("window.openLifeHubSpace"));
 assert.ok(source.includes("t.photo"));
 assert.ok(source.includes("t.mode==='photo'"));
});
test('glass polish loads after previous styles and is cached offline',()=>{
 const asset='/spaces-glass-polish-v752.css?v=752';
 assert.ok(html.includes(asset));
 assert.ok(sw.includes(asset));
 assert.ok(html.lastIndexOf(asset)>html.lastIndexOf('/spaces-glass-v736.css?v=736'));
 assert.ok(css.includes('@media(prefers-reduced-motion:reduce)'));
});
