const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const publicFile=name=>fs.readFileSync(path.join(__dirname,'../public',name),'utf8');
function browserExport(name,api){const window={};vm.runInNewContext(publicFile(name),{window,console});return window[api];}
const R=browserExport('personal-recurrence-v642.js','LifeHubRecurrence');
const H=browserExport('headers-v803.js','LifeHubHeadersV803');
test('v812: compact default header and intentional customization',()=>{
 const def=H.resolve({},'space:personal','desktop');
 assert.equal(def.style,'plain');assert.equal(def.showLabel,false);assert.equal(def.showSubtitle,false);assert.equal(def.showSummary,false);
 const html=H.html('space:personal',{title:'Personal',label:'PERSONAL SPACE',subtitle:'Filler',summary:'Zero items'},{},'desktop');
 assert.match(html,/<h1[^>]*>Personal<\/h1>/);assert.doesNotMatch(html,/PERSONAL SPACE|Filler|Zero items/);
 const custom=H.resolve({'space:personal':{base:{style:'banner',cover:'https://example.com/cover.jpg',showSubtitle:true}}},'space:personal','desktop');
 assert.equal(custom.style,'banner');assert.equal(custom.showSubtitle,true);assert.equal(custom.cover,'https://example.com/cover.jpg');
});
test('v812: overdue daily habit completes once, advances to tomorrow and undoes',()=>{
 const item={id:'habit',title:'Make Bed',frequency:'Daily',nextDue:'2026-12-13'};
 const result=R.apply(item,'routine','completed',{completedOn:'2026-12-15'});
 assert.equal(result.record.nextDue,'2026-12-16');assert.equal(result.record.occurrenceHistory.length,1);
 assert.throws(()=>R.apply(result.record,'routine','completed',{completedOn:'2026-12-15'}),/Already checked/);
 const undo=R.undo(result.record,'routine',result.entry.id).record;
 assert.equal(undo.nextDue,item.nextDue);assert.equal(undo.occurrenceHistory.length,0);assert.equal(item.occurrenceHistory,undefined);
});
test('v812: monthly bill completion preserves its fixed due date and undo',()=>{
 const item={id:'bill',title:'Credit Card',status:'Open',recurrence:'Monthly',dueDate:'2026-12-09'};
 const result=R.apply(item,'personalAdmin','completed',{completedOn:'2026-12-15'});
 assert.equal(result.record.dueDate,'2027-01-09');assert.equal(result.entry.scheduledDate,item.dueDate);
 assert.equal(R.undo(result.record,'personalAdmin',result.entry.id).record.dueDate,item.dueDate);
});
test('v812: shared spacing stylesheet and updated scripts are precached',()=>{
 const index=publicFile('index.html'),sw=publicFile('sw.js'),css=publicFile('page-rhythm-v812.css');
 assert.match(index,/href="\/page-rhythm-v812\.css\?v=812"/);assert.match(sw,/-v811-v812/);
 assert.match(css,/--lh-page-gutter:22px/);assert.match(css,/--lh-page-gap:18px/);assert.match(css,/--lh-page-gutter:12px/);
 for(const m of index.matchAll(/(?:src|href)="([^"]+rhythm=812)"/g))assert.ok(sw.includes(m[1]),m[1]+' missing from cache');
});
