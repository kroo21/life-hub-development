'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const source=read('public/school-enhancements.js');
const styles=read('public/course-essentials-real-v753.css');
const html=read('public/index.html'),sw=read('public/sw.js');
test('actual active course renderer contains Figma Course Essentials, not old activity counters',()=>{
 assert.doesNotThrow(()=>new vm.Script(source));
 const start=source.indexOf('function renderCourseOverview(course)');
 const end=source.indexOf('const originalDetail=renderSchoolDetail',start);
 assert.ok(start>=0&&end>start);
 const fn=source.slice(start,end);
 for(const label of ['Course at a glance','Your most important course information','Current grade','Instructor &amp; office hours','Class schedule','Schedule not added'])assert.ok(fn.includes(label),label);
 for(const old of ['<h3>Course progress</h3>','Assignments completed','Class notes saved'])assert.ok(!fn.includes(old),old);
 assert.ok(fn.includes('LifeHubGradeEngine.calculate(state,course)'));
 assert.ok(fn.includes('e(gradeText)'));
 assert.ok(fn.includes('course.professor'));
 assert.ok(fn.includes('course.professorEmail'));
 assert.ok(fn.includes('course.officeHours'));
 assert.ok(fn.includes('course.timeText'));
 assert.ok(fn.includes('course.location'));
 assert.ok(fn.includes("openEditor('course',course.id)"));
});
test('existing functional weekly focus stays intact with real course storage and navigation',()=>{
 const start=source.indexOf('function renderWeeklyFocus(c,root)');
 const end=source.indexOf('function renderCourseOverview(course)',start);
 assert.ok(start>=0&&end>start);
 const weekly=source.slice(start,end);
 for(const key of ['c.weeklyFocus?.[key]','stored.priorities','data-wf-edit','data-wf-add','data-wf-check','function refresh(){save();renderSchool()}'])assert.ok(weekly.includes(key),key);
 assert.ok(source.includes('renderWeeklyFocus(course,root)'));
 assert.ok(source.includes("root.querySelectorAll('[data-school-overview-tab]')"));
});
test('the new CSS styles the actual lhFigma overview classes and is responsive',()=>{
 for(const term of ['.lhFigmaProgress.lh753Essentials','.lh753EssentialGrid','.lh753EssentialCard','.lh753CardAction','@media(max-width:1200px)','@media(max-width:540px)'])assert.ok(styles.includes(term),term);
 assert.ok(!styles.includes('.v530-dashboard'));
});
test('the actual renderer is cache-busted, not only the dormant v530 renderer',()=>{
 for(const file of ['/school-enhancements.js?v=753','/course-essentials-real-v753.css?v=753']){
 assert.ok(html.includes(file),file);assert.ok(sw.includes(file),file);
 }
 assert.ok(sw.includes('real-course-overview-v753'));
});
