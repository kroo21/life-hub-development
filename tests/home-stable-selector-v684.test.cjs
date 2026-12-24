const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
test('homepage styling targets invariant markup rather than a late JS-applied class',()=>{
 assert.match(html,/class="iosHome lhHomeV675  \$\{iosHomeCustomize\?'customizing':''\}"/);
 assert.match(html,/#main \.iosHome\.lhHomeV675 \.iosHomeTop\{/);
 assert.match(html,/#main \.iosHome\.lhHomeV675 \.iosHomeTop:after\{/);
 assert.doesNotMatch(html,/#main \.iosHome\.lhHomeV675\.lhHomeV683 \.iosHomeTop\{/);
 assert.match(html,/background:linear-gradient\(116deg,#5e9fa7/);
 assert.match(html,/display:none!important;content:none!important;background-image:none!important/);
});
