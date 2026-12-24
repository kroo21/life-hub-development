const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const js=read('public/school-figma-integration.js'),header=read('public/home-header-modern-v755.js'),css=read('public/responsive-theme-header-v757.css'),html=read('public/index.html'),sw=read('public/sw.js');
test('School tabs derive their accent from current page/global appearance, not stored selection',()=>{
 assert.match(js,/effectiveAccent=theme\?\.accent\|\|state\.settings\.appearance\?\.accent\|\|existing\.accent/);
 assert.match(js,/selection:safeHex\(effectiveAccent/);
 assert.match(css,/background:var\(--v630-accent,var\(--accent\)\)!important/);
});
test('Header custom artwork and height survive original renderer and active Home repaint',()=>{
 assert.doesNotThrow(()=>new vm.Script(header));
 assert.match(header,/hero\.style\.setProperty\('background',background,'important'\)/);
 assert.match(header,/hero\.style\.setProperty\('max-height','none','important'\)/);
 assert.match(header,/window\.LifeHubHomeBannerStudio/);
 assert.ok(!html.includes("if(mode==='gradient'||mode==='image')hero.style.removeProperty('background-image')"));
});
test('iPad uses container-width layout; Calendar and quick actions have viable widths',()=>{
 assert.ok(css.includes('@container lh-home (max-width: 900px)'));
 assert.ok(css.includes('minmax(min(100%,320px),1fr)'));
 assert.ok(css.includes('repeat(7,minmax(0,1fr))'));
 assert.ok(html.includes('/responsive-theme-header-v757.css?v=757'));
 assert.ok(sw.includes('/responsive-theme-header-v757.css?v=757'));
});
