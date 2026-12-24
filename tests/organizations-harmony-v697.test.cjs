/* Visual-harmony regression guard: styling must remain Organizations-only. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','public');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const css=read('organizations-harmony-v697.css');
const html=read('index.html');
const sw=read('sw.js');
const org=read('organizations-v654.js');
const art=read('organizations-art-v663.js');

test('Organizations harmony stylesheet loads after its illustrated theme',()=>{
 const artLink=html.indexOf('/organizations-art-v663.css?v=663');
 const harmonyLink=html.indexOf('/organizations-harmony-v697.css?v=697');
 assert.ok(artLink>=0 && harmonyLink>artLink);
 assert.match(sw,/\/organizations-harmony-v697\.css\?v=697/);
 assert.match(sw,/org-harmony-v697/);
});
test('New CSS stays inside Organizations and keeps custom accent inheritance',()=>{
 assert.match(css,/#spaceBody\.lhe-root \.lhe-layout/);
 assert.match(css,/#spaceBody\.lhe-root \.lhv-hero/);
 assert.match(css,/#spaceBody\.lhe-root \.lhv-home-grid/);
 assert.match(css,/body:has\(#spaceBody\.lhe-root\) \.main/);
 assert.doesNotMatch(css,/(^|\n)\s*body\s*\{/);
 assert.doesNotMatch(css,/(^|\n)\s*#main\s/);
 assert.doesNotMatch(css,/(^|\n)\s*\.homeV522\b/);
 assert.doesNotMatch(css,/--lhe-accent\s*:/);
 assert.match(css,/var\(--lhe-accent\)/);
});
test('Desktop and mobile structure are styled without replacing functionality',()=>{
 assert.match(css,/grid-template-columns:232px minmax\(0,1fr\)/);
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(css,/\.lhe-mobile-top/);
 assert.match(css,/\.lhe-rail/);
 assert.match(org,/host\.onclick=onClick;host\.onchange=onChange/);
 assert.match(org,/class="lhe803-tabs"/);assert.match(read("workspace-v803.css"),/repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(org,/data-e="leave-space"/);
 assert.match(org,/data-e="import-nav"/);
 assert.match(org,/data-e="appearance"/);
 assert.match(art,/lhv-hero/);
 assert.match(art,/data-lhv-artwork/);
});

test('Initiative cards stay text-led while the organization hero keeps its illustrations',()=>{
 assert.match(css,/\.lhv-initiative-tile \.lhv-tile-art\s*\{\s*display:none;/);
 assert.match(css,/\.lhv-initiative-tile\s*\{\s*grid-template-columns:minmax\(0,1fr\)/);
 assert.match(css,/\.lhv-initiative-tile \.lhv-tile-text strong/);
 assert.match(art,/function homeHero\(o\)/);
 assert.match(art,/function initiativeTile\(project/);
});

test('Initiative cards use a neutral fill and a persistent color stripe',()=>{
 assert.ok(css.includes('button.lhv-initiative-tile[class*="lhv-tile-"]{')&&css.includes('background:#fff;'));
 assert.ok(css.includes('button.lhv-initiative-tile[class*="lhv-tile-"]::before{'));
 assert.ok(css.includes('background:var(--lhv-tile-accent,var(--lhe-accent))'));
 assert.ok(css.includes('width:5px;'));
 assert.ok(art.includes('style="--lhv-tile-accent:'));
 assert.ok(!art.includes("const art=artImage(t,'lhv-tile-art','');"));
 assert.doesNotThrow(()=>new Function(art));
});
