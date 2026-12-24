const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../public/home-approved-v688.css'),'utf8');
const home=html.slice(html.indexOf('function iosVisibleSpaces(){'),html.indexOf('function iosCardShell('));
const drawer=html.slice(html.indexOf('function lhHomeDrawerMarkup(){'),html.indexOf('function iosBindCommonHome(){'));
const tiles=html.slice(html.indexOf('const spacesBody=',html.indexOf('function iosBindCommonHome(){')),html.indexOf('const upcomingBody=',html.indexOf('function iosBindCommonHome(){')));
test('Home defaults to three familiar Spaces, and respects custom saved selection',()=>{
 assert.match(home,/\['school','organizations','personal'\]/);
 assert.match(home,/home\.homeSpaceIds/);
 assert.match(home,/\.slice\(0,3\)/);
 assert.match(home,/state\.spaces\.filter\(sp=>sp\.visible!==false\)/);
});
test('Home draws full gradient cards using actual saved Space style, icon and counts',()=>{
 assert.match(tiles,/lhHomeFeatureGridV693/);
 assert.match(tiles,/iosSpaceCoverStyle\(sp\)/);
 assert.match(tiles,/lhHomeFeatureCoverV693/);
 assert.match(tiles,/esc\(sp\.icon\|\|'◫'\)/);
 assert.match(tiles,/homeSpaceSummary\(sp\.id\)/);
 assert.match(tiles,/data-home-space/);
 assert.match(css,/\.iosSpaceTile\.lhHomeFeatureSpaceV693/);
 assert.match(css,/height:238px!important/);
});
test('Customize Home lets users choose up to three Spaces saved in homeUi',()=>{
 assert.match(drawer,/\['spaces','My Spaces'\]/);
 assert.match(drawer,/data-lh-home-space/);
 assert.match(drawer,/homeSpaceIds:lhHomeSpaceIds\(\)/);
 assert.match(drawer,/h\.homeSpaceIds=\[\.\.\.lhHomePanelDraft\.homeSpaceIds\]/);
 assert.match(drawer,/ids\.length>=3/);
 assert.match(drawer,/lhHomeAvailableSpaces\(\)/);
});
test('My Spaces selection does not modify global Space visibility or existing routes',()=>{
 assert.doesNotMatch(drawer,/sp\.visible\s*=/);
 assert.match(tiles,/data-space-open/);
 assert.match(html,/iosOpenSpace\(b\.dataset\.homeSpace\)/);
});
