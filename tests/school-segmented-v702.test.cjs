/* School v702 segmented navigation regression checks. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const pub=path.join(__dirname,'..','public');
const css=fs.readFileSync(path.join(pub,'school-figma-integration.css'),'utf8');
const js=fs.readFileSync(path.join(pub,'school-figma-integration.js'),'utf8');
const html=fs.readFileSync(path.join(pub,'index.html'),'utf8');
const sw=fs.readFileSync(path.join(pub,'sw.js'),'utf8');
const start=css.indexOf('/* v702: School main tabs');
const segment=css.slice(start);
test('Segmented menu applies only to School main tabs',()=>{
 assert.ok(start>=0);
 assert.match(segment,/#spaceBody\.v630-school \.schoolHubNav\{/);
 assert.doesNotMatch(segment,/(^|\n)\s*\.schoolHubNav\{/);
 assert.doesNotMatch(segment,/\.lhc-modes/);
 assert.match(segment,/background:#f1eff2!important/);
 assert.match(segment,/border-radius:17px!important/);
});
test('Active segment keeps user-selected color and white contrast fallback',()=>{
 assert.match(segment,/\.schoolHubNav button\.active\{/);
 assert.match(segment,/background:var\(--v630-selection,#608d7b\)!important/);
 assert.match(segment,/color:var\(--v630-selection-on,#fff\)!important/);
 assert.match(js,/root\.style\.setProperty\('--v630-selection',prefs\.selection\)/);
 assert.match(js,/root\.style\.setProperty\('--v630-selection-on',foreground\(prefs\.selection\)\)/);
});
test('Segment buttons are rounded and equal on desktop, scroll on mobile',()=>{
 assert.match(segment,/flex:1 1 0/);
 assert.match(segment,/border-radius:12px!important/);
 assert.match(segment,/@media\(max-width:850px\)/);
 assert.match(segment,/overflow-x:auto/);
 assert.match(segment,/flex:0 0 auto/);
 assert.match(segment,/scroll-snap-type:x proximity/);
 assert.match(segment,/prefers-reduced-motion:reduce/);
 assert.match(segment,/:focus-visible/);
});
test('Existing School tabs and navigation remain wired',()=>{
 assert.match(js,/nav\.querySelectorAll\('\[data-v630-tab\]'\)/);
 for(const v of ['overview','courses','flow','grades','degree','scholarships','library','plan'])assert.ok(js.includes("'"+v+"'"),v);
 assert.match(js,/schoolView===id\?'active':''/);
});
test('New visual version is referenced in site and service-worker cache',()=>{
 assert.ok(html.includes('/school-figma-integration.css?v=780'));
 assert.ok(sw.includes('/school-figma-integration.css?v=780'));
 assert.match(sw,/school-segmented-v702/);
 const assets=[...html.matchAll(/href="(\/school-figma-integration\.css\?v=\d+[^"]*)"/g)];
 assert.equal(assets.length,1);
 assert.ok(sw.includes(assets[0][1]));
});
