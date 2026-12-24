'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'../public',n),'utf8'),html=read('index.html'),css=read('phase2a-v771.css'),sw=read('sw.js'),format=require('../public/phase2a-v771.js');
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)+a.length));
test('shared duration display uses hours and minutes, without changing saved numeric minutes',()=>{
 for(const [n,label] of [[15,'15 min'],[60,'1 hr'],[90,'1 hr 30 min'],[125,'2 hr 5 min']])assert.equal(format.formatDuration(n),label);
 assert.equal(format.formatDuration(0),'');assert.equal(format.formatDuration(-2),'');assert.equal(format.formatDuration('invalid'),'');
 assert.match(read('today-planner-v734.js'),/LifeHubDesignV771\.formatDuration\(t\.minutes\)/);
 assert.match(read('hybrid-task-system.js'),/LifeHubDesignV771\.formatDuration\(n\)/);
});
test('Apple calendar import records its own source and last import without modifying Canvas or Google settings',async()=>{
 const state={events:[],imports:[],settings:{integrations:{googleCalendar:{feedUrl:'private',lastImport:'earlier'},canvas:{feedUrl:'canvas'}}}};
 let saved=0;const errors=[];const ctx={state,view:'settings',parseICS:(text,source)=>[{uid:'apple-test',title:text,source,date:'2026-12-08'}],mergeBy:(a,b,key)=>{for(const x of b){const i=a.findIndex(y=>key(y)===key(x));if(i<0)a.push(x);else a[i]={...a[i],...x}}return {add:1,upd:0}},save:()=>saved++,renderSettings:()=>{},toast:()=>{},alert:x=>errors.push(x)};
 vm.runInNewContext(between('async function handleCalendarFile(', 'async function handleRecipeFiles(')+';this.doImport=handleCalendarFile;',ctx);
 const file={name:'apple.ics',text:async()=> 'Study group'};
 await ctx.doImport(file,false,'Apple Calendar');await ctx.doImport(file,false,'Apple Calendar');
 assert.equal(errors.length,0);assert.equal(saved,2);assert.equal(state.events.length,1);assert.equal(state.events[0].source,'Apple Calendar');assert.equal(state.imports[0].source,'Apple Calendar');
 assert.equal(state.settings.integrations.googleCalendar.lastImport,'earlier');assert.equal(state.settings.integrations.canvas.feedUrl,'canvas');assert.ok(state.settings.integrations.appleCalendar.lastImport);
});
test('Apple source is visible in Calendar and recognized by saved filter preferences',()=>{
 const w={};vm.runInNewContext(read('calendar-redesign-v698.js')+'\n'+read('calendar-customize-v699.js'),{window:w});
 assert.equal(w.LifeHubCalendarCustomizeV699.normalize({defaultSource:'Apple'}).defaultSource,'Apple');
 const m=w.LifeHubCalendarV698.build({mode:'agenda',source:'Apple',cursor:new Date(2026,11,8),selectedDate:'2026-12-08',today:'2026-12-08',agenda:d=>d==='2026-12-08'?[{kind:'event',id:'apple-event',title:'Study group',source:'Apple Calendar',time:'10:00'}]:[],tasks:[],time:t=>t,banner:''});
 assert.match(m,/data-lhc-source="Apple"/);assert.match(m,/lhc-source-apple/);assert.match(m,/data-lhc-event-date="2026-12-08"/);
});
test('Career record dialog is centered once, with no residual transform and scrollable body',()=>{
 assert.match(css,/#lhcw-drawer\.lhc[vw]-drawer\{position:fixed!important/);
 assert.match(css,/#lhcw-drawer\.lh-v719-career \.lhcw-editor\{[^}]*transform:none!important/);
 assert.match(css,/\.lhcw-editor-body\{min-height:0;overflow:auto/);
 assert.match(read('career-work-v650.js'),/focus\(\{preventScroll:true\}\)/);
});
test('page theme and global typography share appearance tokens without overriding stored presets',()=>{
 assert.match(css,/#main\{--lh-accent:var\(--uc-page-accent,var\(--accent/);
 assert.match(css,/--lh-heading-size:clamp/);
 assert.match(css,/--lh-text-scale/);
 assert.match(css,/font-family:var\(--font-body/);
 assert.match(read('career-work-v650.js'),/accent:global\.accent\|\|'#505D68'/);
 assert.match(read('career-work-v650.js'),/\.\.\.raw\}/);
});
test('new appearance assets load before duration consumers and offline cache is refreshed',()=>{
 for(const asset of ['phase2a-v771.js?v=771','phase2a-v771.css?v=771']){assert.ok(html.includes(asset));assert.ok(sw.includes(asset))}
 assert.ok(html.indexOf('phase2a-v771.js?v=771')<html.indexOf('hybrid-task-system.js?v=771'));
 assert.match(html,/Apple Calendar<\/div>/);assert.match(html,/pickAppleCalendarFile\(\)/);
 assert.doesNotThrow(()=>new vm.Script(read('phase2a-v771.js')));
});
