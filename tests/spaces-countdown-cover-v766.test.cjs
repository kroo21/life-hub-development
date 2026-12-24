const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=p=>fs.readFileSync(require('node:path').join(__dirname,'..',p),'utf8');
test('Today countdown switches to hours after 59 minutes and keeps minute remainder',()=>{
 const code=read('public/today-planner-v734.js');
 const match=code.match(/function formatCountdown\(minutes\)\{[^}]+\}/);
 assert.ok(match,'countdown formatter exists');
 const format=vm.runInNewContext('('+match[0]+')');
 assert.equal(format(0),'0 MIN');
 assert.equal(format(59),'59 MIN');
 assert.equal(format(60),'1 HR 0 MIN');
 assert.equal(format(61),'1 HR 1 MIN');
 assert.equal(format(419),'6 HR 59 MIN');
 assert.equal(format(-3),'0 MIN');
 assert.ok(code.includes('formatCountdown(e.startMinute-now())'));
});
test('Spaces title uses the same responsive weight and scale as Today',()=>{
 const css=read('public/spaces-glass-v736.css');
 assert.match(css,/\.sg-head h1\{[^}]*font-family:var\(--font-body\);[^}]*font-size:clamp\(32px,4vw,44px\);[^}]*font-weight:800/);
});
test('Every modern Space gallery card has a separate cover control',()=>{
 const js=read('public/spaces-glass-v736.js');
 assert.ok(js.includes('sg-tile-wrap'));
 assert.ok(js.includes('data-space-cover'));
 assert.ok(js.includes('LifeHubOpenCoverEditor'));
 assert.ok(js.includes("e.stopPropagation()"));
 assert.ok(js.includes("window.openLifeHubSpace"));
});
test('Cover upload still uses original private R2 storage and direct iPad picker click',()=>{
 const html=read('public/index.html');
 assert.ok(html.includes('window.LifeHubOpenCoverEditor=ctx=>iosOpenCoverEditor(ctx)'));
 assert.ok(html.includes("$('#iosCoverPick').onclick=()=>$('#iosCoverFile').click()"));
 assert.ok(html.includes("lhUploadImageToR2(draft.uploadFile"));
 assert.ok(html.includes("fetch('/api/files/upload'"));
 assert.ok(html.includes("'/api/files/download?key='"));
 assert.ok(!html.includes('for="iosCoverFile">Upload image</label>'));
});
test('HTML and service worker refresh all updated assets',()=>{
 const html=read('public/index.html'),sw=read('public/sw.js');
 for(const path of ['/today-planner-v734.js?v=771','/spaces-glass-v736.js?v=766','/spaces-glass-v736.css?v=766']){
   assert.ok(html.includes(path),path+' missing from HTML');
   assert.ok(sw.includes(path),path+' missing from offline cache');
 }
 assert.ok(sw.includes('spaces-cover-countdown-v766'));
});
