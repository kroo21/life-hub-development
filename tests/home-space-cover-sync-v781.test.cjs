const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'../public',n),'utf8');
test('Home uses the same Space model and saved adjustments without modifying records',()=>{
 const s=read('home-space-cover-sync-v781.js');assert.doesNotThrow(()=>new vm.Script(s));assert.match(s,/M.tile\(sp,appearance\)/);assert.match(s,/coverAdjustmentsV778/);assert.match(s,/img.src=t.photo/);assert.match(s,/R.position/);assert.match(s,/R.cover/);assert.doesNotMatch(s,/save\(/);
});
test('shared cover assets loaded last and cached',()=>{for(const a of ['home-space-cover-sync-v781.js?v=781','home-space-cover-sync-v781.css?v=781']){assert.ok(read('index.html').includes(a));assert.ok(read('sw.js').includes(a))}assert.match(read('sw.js'),/v780-v781/);});
