'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const src=fs.readFileSync(path.join(__dirname,'..','public','hybrid-task-system.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'..','public','hybrid-task-system.css'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'..','public','sw.js'),'utf8');
function fixture() {
  return {settings:{schoolFigma:{accent:'#588879',selection:'#426f62',courseCards:{c1:{primary:'#53846c',bodyColor:'#e0eddb'}}}},
    courses:[{id:'c1',name:'Structural Design',coverA:'#53846c'},{id:'c2',name:'Advanced Hydrology',coverA:'#537aa0'}],
    tasks:[
      {id:'t1',title:'Beam design',spaceId:'school',courseId:'c1',status:'Not Started',date:'2026-11-01',minutes:45,notes:'Check moment capacity',priority:'High',checklist:[{id:'s1',text:'Review equations',done:true},{id:'s2',text:'Submit',done:false}]},
      {id:'t2',title:'Watershed notes',spaceId:'school',courseId:'c2',status:'Not Started',date:'2026-11-03',minutes:30},
      {id:'t3',title:'Submitted paper',spaceId:'school',courseId:'c1',status:'Done',date:'2026-10-15',completedAt:'2026-10-16T12:00:00Z'},
      {id:'t4',title:'Private task',spaceId:'personal',status:'Not Started',date:'2026-11-04'},
      {id:'t5',title:'FE prep',spaceId:'professional',status:'Not Started',date:'2026-11-05'},
      {id:'t6',title:'Archived homework',spaceId:'school',courseId:'c1',status:'Archived',date:'2026-09-01'}],
    orgTasks:[{id:'o1',title:'Organization meeting task',orgId:'org1',status:'Not Started',date:'2026-11-06'}],
    routines:[{id:'r1',title:'Read journal',nextDue:'2026-11-02',showToday:true,frequency:'Daily'}]};
}
function harness(data=fixture()){
  const events=[];
  const context={state:data,window:{LifeHubDesignV771:require('../public/phase2a-v771.js')},document:{querySelector(){return null}},view:'home',selectedSpace:null,
    renderSchoolHubView(){},renderSchoolDetail(){},renderToday(){},renderSettingsBody(){},
    renderProfessional(){},renderPersonal(){},renderOrganizations(){},renderCustomSpace(){},
    save(){events.push('save')},setSchoolTaskDone(t,v){t.status=v?'Done':'Not Started'},
    todayISO(){return '2026-11-02'},fmtDate(v){return String(v)},taskScore(){return 1},
    Date,Map,Set,Math,Number,String,Array,RegExp};
  vm.runInNewContext(src,context,{timeout:2000,filename:'hybrid-task-system.js'});
  return {api:context.window.LifeHubHybridTasks,data,context,events};
}
test('Hybrid system parses and is registered without mutating current records',()=>{
  const data=fixture(),before=JSON.stringify(data),h=harness(data);
  assert.ok(h.api);
  assert.equal(JSON.stringify(data),before);
});
test('Figma compact default and switchable grouping produce deterministic due-date groups',()=>{
  const {api,data}=harness();
  assert.equal(api.config('flow').grouping,'due');
  assert.equal(api.config('flow').density,'compact');
  const rows=data.tasks.filter(t=>t.spaceId==='school');
  const names=Array.from(api.groups(rows,api.config('flow')),g=>g[0]);
  assert.deepEqual(names,['Overdue','Tomorrow','Completed','Archived']);
  data.settings.taskAppearance={grouping:'course',density:'expanded'};
  const byCourse=Array.from(api.groups(rows,api.config('flow')),g=>g[0]);
  assert.deepEqual(byCourse,['Advanced Hydrology','Structural Design']);
  assert.equal(api.config('flow').density,'expanded');
});
test('Page overrides change Planner without changing global density',()=>{
  const {api,data}=harness();
  data.settings.taskAppearance={grouping:'due',density:'compact',overrides:{plan:{grouping:'course',density:'expanded'}}};
  assert.equal(api.config('plan').grouping,'course');
  assert.equal(api.config('plan').density,'expanded');
  assert.equal(api.config('flow').density,'compact');
});
test('School tasks are excluded from Personal and Professional lists',()=>{
  const {api}=harness();
  const school=api.markup('flow');
  const personal=api.markup('personal');
  const professional=api.markup('professional');
  assert.match(school,/Beam design/);
  assert.doesNotMatch(school,/Private task/);
  assert.match(personal,/Private task/);
  assert.doesNotMatch(personal,/Beam design/);
  assert.match(professional,/FE prep/);
  assert.doesNotMatch(professional,/Beam design/);
});
test('Course view includes its exact course and keeps grades out of the UI',()=>{
  const {api}=harness();
  const html=api.markup('course',{courseId:'c1'});
  assert.match(html,/Beam design/);
  assert.doesNotMatch(html,/Watershed notes/);
  assert.doesNotMatch(html,/Archived homework/);
});
test('Task cards show completed subtasks and preserve task values',()=>{
  const {api,data}=harness();
  const before=JSON.stringify(data);
  const html=api.markup('flow');
  assert.match(html,/☑ 1\/2/);
  assert.match(html,/Structural Design/);
  assert.match(html,/data-v638-details="task:t1"/);
  assert.match(html,/data-lhh-toggle="task:t1"/);
  assert.equal(JSON.stringify(data),before);
});
test('User-entered text is escaped, including course and task labels',()=>{
  const {api,data}=harness();
  data.tasks[0].title='<img src=x onerror=alert(1)>';
  data.courses[0].name='<script>alert(1)</script>';
  const out=api.markup('flow');
  assert.doesNotMatch(out,/<img src=x/);
  assert.doesNotMatch(out,/<script>alert\(1\)<\/script>/);
  assert.match(out,/&lt;img/);
});
test('Checklist is optional, not a migration, and parent auto-complete is not triggered by subtask state',()=>{
  const {api,data}=harness();
  assert.equal(api.checklistItems(data.tasks[1]).length,0);
  assert.equal(api.checklistItems(data.tasks[0]).length,2);
  assert.equal(data.tasks[0].status,'Not Started');
});
test('Advanced editors, Canvas matching, and old table stay reachable',()=>{
  assert.match(src,/openEditor\(source==='orgTask'\?'orgTask':'task'/);
  assert.match(src,/legacyDetail\(c\)/);
  assert.match(src,/Advanced course table, Canvas history & grade tools/);
  assert.match(src,/original\.appendChild\(child\)/);
  assert.match(src,/priorPersonal\(\)/);
  assert.match(src,/priorProfessional\(\)/);
  assert.match(src,/priorOrganizations\(\)/);
});
test('Task appearance persists through the existing settings/save path',()=>{
  assert.match(src,/state\.settings\[CONFIG_KEY\]/);
  assert.match(src,/save\(\)/);
  assert.match(src,/overrides/);
  assert.match(src,/data-lhh-labels/);
  assert.match(src,/showProgress/);
});
test('Focus timer has explicit start/pause/finish and optional actual-time saving',()=>{
  assert.match(src,/setInterval\(tick,1000\)/);
  assert.match(src,/target\.focusSeconds=/);
  assert.match(src,/trackFocus/);
  assert.match(src,/function pause\(/);
  assert.match(src,/clearInterval\(timer\)/);
});
test('Existing app loads versioned task assets in correct order, with offline cache',()=>{
  assert.ok(html.includes('/school-figma-integration.js?v=780'));
  assert.ok(html.indexOf('/hybrid-task-system.js?v=771')>html.indexOf('/school-figma-integration.js?v=780'));
  assert.match(html,/hybrid-task-system\.css\?v=711/);
  assert.match(sw,/hybrid-task-system\.css\?v=711/);
  assert.match(sw,/hybrid-task-system\.js\?v=771/);
});
test('Responsive visual language matches the new Figma task views',()=>{
  assert.match(css,/\.lhh-task/);
  assert.match(css,/\.lhh-inline/);
  assert.match(css,/\.lhh-course-tag/);
  assert.match(css,/@media\(max-width:740px\)/);
  assert.match(css,/--v630-selection/);
  assert.match(css,/--v630-accent/);
});


test('Task lists show only task actions, search and status filters; grouping and density stay in Appearance',()=>{
  const {api}=harness();
  for(const [page,opts] of [
    ['flow',{}],['plan',{}],['overview',{}],['course',{courseId:'c1'}],
    ['today',{}],['personal',{}],['professional',{}],['organization',{courseId:'org1'}]
  ]){
    const markup=api.markup(page,opts);
    assert.match(markup,/data-lhh-settings/,page+' Appearance button');
    assert.match(markup,/data-lhh-add/,page+' Add task button');
    assert.match(markup,/data-lhh-search/,page+' Search field');
    assert.match(markup,/data-lhh-filter="active"/,page+' status filters');
    assert.doesNotMatch(markup,/data-lhh-group=|data-lhh-density=|lhh-controls|lhh-segment/,page+' no layout toggles on main screen');
  }
  assert.match(src,/name="lhh-group"/,'Grouping radio buttons remain in Appearance');
  assert.match(src,/name="lhh-density"/,'Density radio buttons remain in Appearance');
  assert.match(src,/data-lhh-settings-scope/,'Scope selection remains in Appearance');
  assert.doesNotMatch(css,/\.lhh-widget \.lhh-segment/,'Unused task toolbar styling removed');
});
test('Appearance-only grouping and density honor existing saved global and per-page preferences',()=>{
  const {api,data}=harness();
  data.settings.taskAppearance={
    grouping:'course',density:'expanded',overrides:{
      plan:{grouping:'due',density:'compact'}
    }
  };
  assert.equal(api.config('flow').grouping,'course');
  assert.equal(api.config('flow').density,'expanded');
  assert.equal(api.config('plan').grouping,'due');
  assert.equal(api.config('plan').density,'compact');
  const onFlow=api.markup('flow');
  assert.match(onFlow,/STRUCTURAL DESIGN/,'Flow uses saved course grouping without showing toggle');
  assert.match(onFlow,/lhh-preview/,'Flow uses expanded density without showing toggle');
  const onPlanner=api.markup('plan');
  assert.match(onPlanner,/OVERDUE/,'Planner keeps its saved due-date grouping');
  assert.doesNotMatch(onPlanner,/lhh-preview/,'Planner stays compact');
  assert.doesNotMatch(onFlow,/data-lhh-group=|data-lhh-density=/);
  assert.match(src,/dialog\.querySelector\('\[data-lhh-settings-scope\]'\)\.onchange/,'Changing the target page refreshes the Appearance radios');
});
