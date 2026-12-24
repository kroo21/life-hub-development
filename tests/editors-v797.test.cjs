const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'../public',n),'utf8');
test('Phase 3A uses semantic colors and preserves original native form handlers',()=>{
 const js=read('editors-v797.js'),css=read('editors-v797.css'),h=read('index.html'),sw=read('sw.js');
 assert.match(js,/const result=native\(kind,id,defaults\)/);assert.doesNotMatch(js,/state\.(?:tasks|courses|recipes)\s*=/);
 assert.match(css,/var\(--lh-panel/);assert.match(css,/border-left:4px solid/);assert.match(css,/overflow-y:auto/);assert.match(css,/visualViewport|lh797-viewport/);assert.match(css,/grid-template-columns:1fr/);
 assert.match(h,/editors-v797\.js\?v=797/);assert.match(sw,/editors-v797\.js\?v=797/);
});
