const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../public/home-approved-v688.css'),'utf8');
test('Quick Actions is a separate right-column card beneath Calendar',()=>{
 const home=html.slice(html.indexOf('const homeBlocks='),html.indexOf("$('#main').innerHTML=",html.indexOf('const homeBlocks=')));
 assert.match(home,/key!=='calendar'&&key!=='quick'/);
 assert.match(home,/homeHidden\.has\('calendar'\)\?'':iosCardShell\('calendar','Calendar'/);
 assert.match(home,/homeHidden\.has\('quick'\)\?'':iosCardShell\('quickActions','Quick Actions'/);
 assert.match(home,/const calendarHtml=rightBody\?'<aside class="iosHomeRight">'/);
});
test('Compact header, visual scale and symmetrical columns are styled without changing global zoom',()=>{
 assert.match(css,/max-height:205px!important/);
 assert.match(css,/max-width:min\(var\(--ios-home-width,1480px\),1480px\)!important/);
 assert.match(css,/grid-template-columns:minmax\(0,1\.7fr\) minmax\(335px,1fr\)!important/);
 assert.match(css,/\[data-home-card="quickActions"\]/);
 assert.doesNotMatch(css,/zoom:\s*0\.9/);
});
test('Previous Home click routing remains intact',()=>{
 assert.match(html,/\$\$\('\[data-home-space\]'\)\.forEach/);
 assert.match(html,/\$\$\('\[data-day-open\]'\)\.forEach/);
 assert.match(html,/iosOpenSpace\('reading'\)/);
 assert.match(html,/iosOpenSpace\('kitchen'\)/);
});
