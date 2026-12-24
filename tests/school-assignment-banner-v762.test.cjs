'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('actual hybrid School Assignments renderer has no decorative welcome banner and retains live task controls',()=>{
 const js=read('public/hybrid-task-system.js');
 const flow=js.slice(js.indexOf("if(schoolView==='flow')"),js.indexOf('const legacyDetail=renderSchoolDetail'));
 assert.ok(flow.includes('lhh-school-assignments'));
 assert.ok(flow.includes("attach(slot,'flow'"));
 assert.ok(flow.includes('lhh-task-metrics'));
 assert.ok(flow.includes('data-lhh-quick'));
 assert.doesNotMatch(flow,/v630-welcome|Your tasks, minus the clutter|CHECK IT OFF/);
});
test('School banner cleanup covers subsequent renderers and assets are refreshed',()=>{
 const js=read('public/home-header-modern-v755.js');
 assert.ok(js.includes('#schoolHubBody .v630-welcome,#schoolDetail .v630-welcome'));
 for(const p of ['public/index.html','public/sw.js'])for(const a of ['hybrid-task-system.js?v=771','home-header-modern-v755.js?v=779'])assert.ok(read(p).includes(a),a);
});
