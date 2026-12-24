const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const root=path.join(__dirname,'../public'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
test('approved Home retains live existing cards and customization controls',()=>{
 for(const title of ['My Spaces','Upcoming','Calendar','Continue Reading','Kitchen','Inbox','This Week','Quick Access'])assert.match(html,new RegExp(title));
 for(const control of ['data-ios-card-color','data-ios-card-cover','data-ios-space-cover','data-ios-upcoming','data-day-open','data-home-live-book-cover','data-home-live-recipe-photo'])assert.ok(html.includes(control));
 assert.match(html,/homeHidden=new Set\(h\.hiddenSections\|\|\[\]\)/);
 assert.match(html,/homeOrder=lhHomeOrder\(h\)/);
});
test('approved month calendar and real deadlines replace experimental section decorations',()=>{
 assert.match(html,/\$\{iosMiniMonth\(today\)\}/);
 assert.match(html,/\$\{esc\(u\.title\)\}/);
 assert.match(html,/data-lh-design-version="688"/);
 assert.match(sw,/home-approved-v688/);
});