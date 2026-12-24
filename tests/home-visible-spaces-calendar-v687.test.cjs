const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
test('Home shows selected spacious gradient cards instead of the horizontal experiment',()=>{
 assert.match(html,/class="iosSpaceGrid lhApprovedSpacesV688 lhHomeFeatureGridV693"/);
 assert.match(html,/class="iosSpaceTile lhApprovedSpaceTileV688/);
 assert.match(html,/Open space →/);
 assert.match(html,/onclick="return window\.openLifeHubSpace/);
 assert.match(html,/data-ios-space-cover/);
 assert.match(html,/data-ios-card-color/);
 assert.doesNotMatch(html,/class="iosSpaceGrid lhSpaceRowsV687"/);
});
test('approved Home displays the full current month directly and live agenda',()=>{
 assert.match(html,/const scheduleBody=\x60\$\{iosMiniMonth\(today\)\}/);
 assert.match(html,/\$\{agenda\.slice\(0,5\)/);
 assert.match(html,/data-ios-home-day/);
 assert.match(html,/data-view="calendar"/);
 assert.doesNotMatch(html,/<details class="lhCalendarMonthDetailsV687">/);
});
test('live book and recipe photos and section personalization survive',()=>{
 assert.match(html,/data-home-live-book-cover/);
 assert.match(html,/data-home-live-recipe-photo/);
 assert.match(html,/homeHidden=new Set\(h\.hiddenSections\|\|\[\]\)/);
 assert.match(html,/homeOrder=lhHomeOrder\(h\)/);
});