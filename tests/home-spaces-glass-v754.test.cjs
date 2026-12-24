'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('public/index.html');
const sw=read('public/sw.js');
const script=read('public/home-spaces-glass-v754.js');
const css=read('public/home-spaces-glass-v754.css');
test('targets actual Home My Spaces tiles rather than standalone Spaces page',()=>{
 assert.ok(html.includes('lhHomeFeatureSpaceV693'));
 assert.ok(html.includes('lhHomeFeatureCoverV693'));
 assert.ok(script.includes('.lhHomeFeatureSpaceV693[data-space-open]'));
 assert.ok(script.includes("document.querySelector('#main .iosHome.lhHomeV675')"));
 assert.ok(css.includes('#main .iosHome.lhHomeV675'));
 assert.ok(!css.includes('#lhSpacesGlassV736'));
});
test('decorator wraps the final Home renderer and does not modify user records or clicks',()=>{
 assert.doesNotThrow(()=>new vm.Script(script));
 assert.ok(script.includes('const before=renderHome'));
 assert.ok(script.includes('renderHome=function()'));
 assert.ok(script.includes('before.apply(this,arguments)'));
 assert.ok(script.includes('decorateHomeSpaces()'));
 assert.ok(!script.includes('save()'));
 assert.ok(!script.includes('innerHTML'));
 assert.ok(!script.includes('openLifeHubSpace'));
});
test('preserves original cover artwork, photo detection, and per-Space colors',()=>{
 for(const q of ["sp.coverMode==='photo'","sp.coverUrl","sp.coverGradient?.text","sp.color","--lh754-glass-accent","tile.classList.toggle('lh754-glass-photo'","tile.classList.toggle('lh754-glass-dark'"])assert.ok(script.includes(q),q);
 assert.ok(css.includes('.lhHomeFeatureCoverV693'));
 assert.ok(css.includes('background-size:cover!important'));
 assert.ok(css.includes('.lh754-glass-photo'));
 assert.ok(css.includes('.lh754-glass-dark'));
});
test('liquid-glass styling overrides old opaque v693 panel while keeping accessibility',()=>{
 for(const q of ['.lh754-liquid-glass','border-radius:27px!important','backdrop-filter:blur(16px)','backdrop-filter:blur(15px)','rgba(255,255,255,.28)','rgba(16,19,25,.43)','!important','focus-visible','prefers-reduced-motion'])assert.ok(css.includes(q),q);
 assert.ok(html.includes('home-approved-v688.css'));
});
test('v754 stylesheet and script load LAST and are cached under new SW version',()=>{
 const a='/home-spaces-glass-v754.css?v=754',b='/home-spaces-glass-v754.js?v=754';
 for(const name of [a,b]){assert.ok(html.includes(name));assert.ok(sw.includes(name))}
 assert.ok(html.lastIndexOf(a)>html.lastIndexOf('/spaces-glass-polish-v752.css?v=752'));
 assert.ok(html.lastIndexOf(b)>html.lastIndexOf('/spaces-glass-v736.js?v=737'));
 assert.ok(sw.includes('home-glass-v754'));
});
