'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'../public',name),'utf8');
test('Home notification and customization action share the same row and height',()=>{
 const s=read('notification-experience-v733.css');
 assert.match(s,/\.iosHomeTopActions\{display:flex!important;align-items:center!important/);
 assert.match(s,/#lhNotificationButton\{display:inline-grid!important;place-items:center!important/);
 assert.match(s,/height:42px!important/);
 assert.match(s,/#iosCustomizeHome,\.lh755-home-button/);
 assert.match(read('notification-experience-v733.js'),/host\.prepend\(btn\)/);
});
test('Neutral defaults do not force purple onto new users',()=>{
 const index=read('index.html');
 assert.match(index,/accentColor:'#505D68'/);
 assert.match(index,/background:'#f7f3ec',accent:state\.settings\.appearance\?\.accent\|\|'#505D68'/);
 assert.match(read('notification-experience-v733.js'),/colorSource:'global'/);
 assert.match(read('notification-experience-v733.js'),/customColor:'#505D68'/);
});
test('Previously themed Home and Settings primary controls use current appearance',()=>{
 for(const name of ['home-customize-v675.css','home-header-modern-v755.css','settings-unified-v696.css']){
  const css=read(name);
  assert.doesNotMatch(css,/#(?:806ba4|876ba1|826cb0)\b/i,name);
  assert.match(css,/var\(--lh-accent,var\(--accent\)\)/);
 }
});
test('New offline cache ensures older iPad service workers refresh',()=>{
 assert.match(read('sw.js'),/v770-v771-v772/);
});
