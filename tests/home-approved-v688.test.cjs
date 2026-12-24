const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pub=path.join(__dirname,'../public');
const html=fs.readFileSync(path.join(pub,'index.html'),'utf8');
const css=fs.readFileSync(path.join(pub,'home-approved-v688.css'),'utf8');
const sw=fs.readFileSync(path.join(pub,'sw.js'),'utf8');
test('approved reference is the actual homepage, not an overlay or screenshot asset',()=>{
 assert.match(html,/class="iosSpaceGrid lhApprovedSpacesV688 lhHomeFeatureGridV693"/);
 assert.match(html,/data-lh-design-version="688"/);
 assert.match(html,/Home design v688/);
 assert.doesNotMatch(html,/<\/section>\$\{overviewBody\}<div class="iosHomeGrid/);
 assert.match(html,/class="iosHomeGrid/);
 assert.match(html,/class="iosBottomGrid"/);
 assert.match(html,/const scheduleBody=\`\$\{iosMiniMonth\(today\)\}/);
 assert.match(html,/A calmer, more organized day starts here/);
 assert.match(html,/lhApprovedHeroDateV688/);
 assert.match(html,/data-lh-home-save/);
});
test('final CSS matches distinct screenshot characteristics and overrides earlier experiments',()=>{
 assert.ok(html.lastIndexOf('/home-approved-v688.css?v=742')>html.lastIndexOf('lh-home-visible-redesign-v687'));
 assert.match(css,/\.iosSpaceGrid\.lhApprovedSpacesV688\{[\s\S]*?repeat\(4,minmax\(0,1fr\)\)!important/);
 assert.match(css,/\.iosSpaceTile\.lhApprovedSpaceTileV688/);
 assert.match(css,/\.iosCardTitle h2:before/);
 assert.match(css,/\.iosMonthGrid\.iosHomeMonthGrid/);
 assert.match(css,/\.iosBottomGrid\{[\s\S]*?repeat\(3,minmax\(0,1fr\)\)!important/);
 assert.match(css,/\.lhApprovedHomeSettingsV688\{display:none!important\}/);
 assert.match(css,/\.lhHomeReleaseTag\{display:none!important\}/);
 assert.match(sw,/home-approved-v688\.css\?v=742/);
});
test('custom image and color bindings continue to exist',()=>{
 assert.match(html,/const customBackground=iosHomeCfg\(\)\.cardColors\[id\]/);
 assert.match(html,/const hasCover=!!sp\.coverUrl/);
 assert.match(html,/iosSpaceCoverStyle\(sp\)/);
 assert.match(html,/data-ios-card-color/);
 assert.match(html,/data-ios-space-cover/);
 assert.match(html,/data-home-live-book-cover/);
 assert.match(html,/data-home-live-recipe-photo/);
 assert.match(html,/homeHidden=new Set\(h\.hiddenSections\|\|\[\]\)/);
});
test('Home live template code is valid JavaScript',()=>{
 const start=html.indexOf('const spacesBody='),end=html.indexOf('    const upcomingBody=',start);
 assert.ok(start>0&&end>start);
 // Isolate the interpolated template and surrounding declaration in its defining scope.
 const snippet=html.slice(start,end).trim();
 assert.doesNotThrow(()=>new Function('visible','iosHomeCfg','IOS_SPACE_TINTS','iosSpaceCoverStyle','esc','homeSpaceSummary','state',snippet));
});