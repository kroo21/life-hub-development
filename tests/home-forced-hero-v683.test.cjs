const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'../public/sw.js'),'utf8');
test('current homepage hero ignores all stale cloud header modes',()=>{
  assert.match(html,/renderHome=function\(\)\{\s*prevHome\(\);\s*const mainHome=\$\('#main \.iosHome'\)/);
  assert.match(html,/mainHome\.classList\.add\('lhHomeRefreshDefaultHero','lhHomeV683'\)/);
  assert.match(html,/hero\.style\.removeProperty\('background'\)/);
  assert.match(html,/hero\.classList\.remove\('lhHeaderNoImage'\)/);
  assert.match(html,/hero\.dataset\.homeTheme='refreshed'/);
  assert.doesNotMatch(html,/hero\.style\.background=gradient\(h\.a,h\.b,h\.angle\)/);
  assert.doesNotMatch(html,/hero\.style\.background='var\(--paper\)'/);
});
test('current homepage theme has resilient scoped CSS regardless of user data',()=>{
  assert.match(html,/#main \.iosHome\.lhHomeV675 \.iosHomeTop\{/);
  assert.match(html,/background:linear-gradient\(116deg,#5e9fa7/);
  assert.match(html,/#main \.iosHome\.lhHomeV675 \.iosHomeTop:after\{/);
  assert.match(html,/Home design v688/);
  assert.match(sw,/home-approved-v688/);
});
