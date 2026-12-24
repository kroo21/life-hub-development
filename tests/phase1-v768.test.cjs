'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const p=require('../public/phase1-v768.js');
const read=n=>fs.readFileSync(path.join(__dirname,'../public',n),'utf8'),html=read('index.html'),css=read('phase1-v768.css'),cal=read('calendar-redesign-v698.js'),sw=read('sw.js');
test('Canvas classification distinguishes timed class reminders and coursework',()=>{
 assert.equal(p.classifyCanvas({title:'2026 Fall Foundation, CIET, 433, 01 Foundations',start:'09:00',end:'10:00'}),'Class meeting');
 assert.equal(p.classifyCanvas({title:'Homework 4'}),'Assignment');
 assert.equal(p.classifyCanvas({title:'Midterm Exam'}),'Exam');
 assert.equal(p.classifyCanvas({title:'Quiz 3'}),'Quiz');
 assert.equal(p.classifyCanvas({title:'Department event'}),'Needs review');
 assert.equal(p.isEvent('Class meeting'),true);assert.equal(p.isEvent('Exam'),false);
});
test('weights require distinct categories and 100 percent',()=>{
 assert.equal(p.validateWeights([{name:'Homework',weight:50},{name:'Exam',weight:50}]).valid,true);
 assert.equal(p.validateWeights([{name:'Homework',weight:50},{name:'homework',weight:50}]).valid,false);
 assert.equal(p.validateWeights([{name:'Homework',weight:110}]).valid,false);
 assert.equal(p.validateWeights([{name:'Homework',weight:''}]).valid,false);
 assert.equal(p.validateWeights([{name:'Homework',weight:90}]).valid,false);
});
test('device recovery prefers newer pending snapshot but does not overwrite newer local edits',()=>{
 const state=updatedAt=>({updatedAt,tasks:[],spaces:[]});
 const b={state:JSON.stringify(state('2026-12-04T12:00:00Z')),meta:JSON.stringify({dirty:true,revision:4})};
 assert.equal(p.chooseSnapshot(null,b,{dirty:false,revision:0}),true);
 assert.equal(p.chooseSnapshot(JSON.stringify(state('2026-12-04T11:00:00Z')),b,{dirty:true,revision:4}),true);
 assert.equal(p.chooseSnapshot(JSON.stringify(state('2026-12-04T13:00:00Z')),b,{dirty:true,revision:4}),false);
});
test('approved date tile and new modules are wired into cached application',()=>{
 assert.match(css,/width:68px!important;height:68px!important/);
 assert.match(cal,/data-lhc-event-date/);
 assert.match(cal,/cx\.open\(button\.dataset\.lhcOpenKind,button\.dataset\.lhcOpenId,button\.dataset\.lhcEventDate/);
 assert.match(html,/function openAgendaItem\(kind,id,date\)/);
 assert.match(html,/window\.LifeHubEditGradeWeights\(c\)/);
 assert.match(html,/reviewIncomingCanvas\(ev\)/);
 for(const asset of ['phase1-v768.js?v=769','phase1-v768.css?v=768']){assert.ok(html.includes(asset));assert.ok(sw.includes(asset))}
 assert.doesNotThrow(()=>new vm.Script(read('phase1-v768.js')));
 assert.doesNotThrow(()=>new vm.Script(cal));
});
test('appearance retains tab navigation with toolbar and preview',()=>{
 assert.match(read('design-studio-v748.js'),/work\.append\(toolbar,content\)/);
});
test('all inline scripts still parse',()=>{
 for(const m of html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)){
   if(!m[1].trim())continue;assert.doesNotThrow(()=>new vm.Script(m[1]));
 }
});

test('grade weight editor keeps validation but omits redundant notices',()=>{const source=read('phase1-v768.js');assert.doesNotMatch(source,/Ready to save|Manual weights protected/);assert.match(source,/message\.hidden=result\.valid/);assert.match(source,/save\.disabled=!result\.valid/);});

test('calendar items open editable records directly and preserve original occurrence dates',()=>{const start=html.indexOf('function openAgendaItem('),end=html.indexOf('function spaceName',start);const calls=[],items=[{id:'record',date:'2026-12-01'}];const x={entityArray:()=>items,openEditor:(...args)=>calls.push(args),toast:()=>calls.push(['missing'])};vm.createContext(x);vm.runInContext(html.slice(start,end),x);for(const [kind,expected] of [['event','event'],['class','course'],['task','task'],['orgTask','orgTask'],['routine','routine'],['personalAdmin','personalAdmin']]){x.openAgendaItem(kind,'record','2026-12-04');assert.deepEqual(calls.pop(),[expected,'record']);assert.equal(items[0].date,'2026-12-01')}x.openAgendaItem('event','missing');assert.deepEqual(calls.pop(),['missing']);assert.doesNotMatch(html.slice(start,end),/LifeHubPhase1\.details|Edit Event/)});
