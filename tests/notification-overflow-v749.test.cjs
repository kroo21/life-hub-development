'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const get=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const css=get('public/notifications-overflow-v749.css'),html=get('public/index.html'),sw=get('public/sw.js');
test('notification CSS is loaded last and versioned',()=>{
 assert.equal((html.match(/notifications-overflow-v749\.css\?v=749/g)||[]).length,1);
 assert.ok(html.lastIndexOf('/notifications-overflow-v749.css?v=749')>html.lastIndexOf('/design-studio-v748.css?v=748'));
 assert.ok(sw.includes('notifications-v749'));
 assert.ok(sw.includes('/notifications-overflow-v749.css?v=749'));
});
test('fix targets both notification timelines without modifying saved reminders',()=>{
 for(const key of ['#pushUpcoming','#pushHistory','.notifRow','.notifTime','.pill'])assert.ok(css.includes(key),key);
 assert.ok(css.includes('grid-template-columns:minmax(0,90px) minmax(0,1fr)'));
 assert.ok(css.includes('grid-column:2'));
 assert.ok(css.includes('overflow-wrap:anywhere'));
 assert.ok(css.includes('word-break:break-word'));
});
test('panels respond to available container width and collapse to one column',()=>{
 assert.ok(css.includes('container-type:inline-size'));
 assert.ok(css.includes('@container (max-width: 900px)'));
 assert.ok(css.includes('grid-template-columns:minmax(0,1fr)'));
 assert.ok(css.includes('@container (max-width: 430px)'));
 assert.ok(css.includes('@supports not (container-type:inline-size)'));
});
test('v529 notification rendering, reminders and API endpoints remain intact',()=>{
 const where=html.indexOf('async function v529LoadPushPanel()');
 assert.ok(where>=0);
 const source=html.slice(where,where+4000);
 assert.ok(source.includes('s.history?.length'));
 assert.ok(source.includes('s.upcoming?.length'));
 assert.ok(source.includes('n.body'));
 assert.ok(source.includes('n.title'));
 assert.ok(source.includes('n.whenLabel'));
});
