'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const file=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const js=file('public/course-essentials-v750.js');
const css=file('public/course-essentials-v750.css');
const html=file('public/index.html');
const sw=file('public/sw.js');
test('v750 JS parses, is installed after legacy course renderers, and precaches both versioned assets',()=>{
  assert.doesNotThrow(()=>new vm.Script(js));
  assert.ok(html.indexOf('/course-essentials-v750.js?v=751')>html.indexOf('/school-figma-integration.js?v=756'));
  assert.ok(html.includes('/course-essentials-v750.css?v=756'));
  assert.ok(sw.includes('course-essentials-v750'));
  for(const a of ['/course-essentials-v750.css?v=756','/course-essentials-v750.js?v=751'])assert.ok(sw.includes(a),a);
});
test('course essentials reuses actual calculated grade, saved instructor, schedule and existing course editor',()=>{
  for(const m of ['const prior=renderSchoolDetail','prior.apply(this,arguments)','v530-metric strong','c.professor','c.professorEmail','c.officeHours','c.schedule?.days','c.timeText','c.location',"openEditor('course',c.id)","schoolTab='grades'"])assert.ok(js.includes(m),m);
  assert.ok(js.includes("'Course at a glance'"));
  assert.ok(js.includes("'Instructor & office hours'"));
  assert.ok(js.includes("'Class schedule'"));
  assert.ok(!js.includes('100%'));
});
test('preserves existing upcoming coursework, radar and weighted grade calculation',()=>{
  for(const m of ["'v530-radar'","'v530-coursework'","'v530-grading'","'v530-week'"])assert.ok(js.includes(m),m);
  assert.ok(js.includes("title.textContent='Grade breakdown'"));
  assert.ok(js.includes("resource.remove()"));
  assert.ok(js.includes("details.remove()"));
});
test('weekly focus is editable and persists per course without deleting its seven day planner',()=>{
  assert.ok(js.includes('String(c.weeklyFocus||'));
  assert.ok(js.includes('area.maxLength=600'));
  assert.ok(js.includes('c.weeklyFocus=value'));
  assert.ok(js.includes("save();renderSchool();toast("));
  assert.ok(js.includes("'.v530-week-grid'"));
  assert.ok(js.includes("'.v530-week'"));
  assert.ok(!js.includes("grid.remove()"));
});
test('active course navigation is readable on brown and cards adapt for tablet and mobile',()=>{
  for(const m of ['color:#fff!important','-webkit-text-fill-color:#fff!important','background:var(--v630-accent,var(--accent))!important','v750-essential-grid','grid-area:weekly','@media(max-width:850px)','@media(max-width:610px)'])assert.ok(css.includes(m),m);
  assert.ok(css.includes('grid-template-areas:"essentials radar" "coursework grading" "weekly weekly"'));
});
