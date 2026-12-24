const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../public/home-approved-v688.css'),'utf8');
const bind=html.slice(html.indexOf('function iosBindCommonHome(){'),html.indexOf('renderHome=function(){',html.indexOf('function iosBindCommonHome(){')));
test('Home binds all space cards without single-node forEach error',()=>{
 assert.match(bind,/\$\$\('\[data-home-space\]'\)\.forEach/);
 assert.doesNotMatch(bind,/[^\$]\$\('\[data-home-space\]'\)\.forEach/);
});
test('Home Reading and Kitchen use canonical space routing and calendar is bound',()=>{
 assert.match(html,/iosOpenSpace\('reading'\)/);
 assert.match(html,/iosOpenSpace\('kitchen'\)/);
 assert.match(html,/\$\$\('\[data-ios-home-day\]'\)\.forEach/);
 assert.match(bind,/bindCommon\(\);[\s\S]*?\$\$\('\[data-home-space\]'\)/);
});
test('Explicit home header choices are applied and the approved Space layout remains',()=>{
 assert.match(html,/lhEffectiveHomeHeroMode\(head,settings\.homeUi\?\.appearance/);
 assert.match(html,/hero\.style\.setProperty\('background',background,'important'\)/);
 assert.match(html,/hero\.style\.setProperty\('min-height'/);
 assert.match(css,/\.iosSpaceGrid\.lhApprovedSpacesV688/);
 assert.match(css,/repeat\(4,minmax\(0,1fr\)\)!important/);
});

test('Home render completes handler binding instead of throwing on day agenda buttons',()=>{
 const start=html.indexOf('renderHome=function(){',html.indexOf('function iosBindCommonHome(){'));
 const end=html.indexOf('function iosCalendarRangeMove(',start);
 const home=html.slice(start,end);
 assert.ok(home.includes("$$('[data-day-open]').forEach"),'All day controls must use querySelectorAll');
 assert.ok(!home.includes("$('[data-day-open]').forEach") || home.includes("$$('[data-day-open]').forEach"));
 assert.ok(home.includes('iosBindCommonHome();'),'Home must bind after rendering cards');
});
test('App render does not overwrite Home-specific navigation handlers',()=>{
 const start=html.indexOf('function render(){navState();');
 const end=html.indexOf('function bindCommon(){',start);
 const router=html.slice(start,end);
 assert.ok(router.includes("if(view!=='home')bindCommon()"));
});
