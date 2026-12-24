'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const nav=read('public/settings-navigation-v751.js');
const styles=read('public/settings-navigation-v751.css');
const course=read('public/course-essentials-v750.js');
const html=read('public/index.html');
const sw=read('public/sw.js');
test('Settings navigation JS runs last, uses original live settings buttons, and retains callbacks',()=>{
 assert.doesNotThrow(()=>new vm.Script(nav));
 assert.ok(html.lastIndexOf('/settings-navigation-v751.js?v=761')>html.lastIndexOf('/design-studio-v748.js?v=761'));
 assert.ok(nav.includes('const existing=b.onclick'));
 assert.ok(nav.includes('existing.call(b,event)'));
 assert.ok(nav.includes('document.startViewTransition'));
 assert.ok(nav.includes('previous();'));
});
test('Figma tab hierarchy has one rounded primary rail, conditional subtabs and no duplicate Appearance tab',()=>{
 assert.ok(nav.includes("categories.classList.add('lh751-primary-rail')"));
 assert.ok(nav.includes("sections.hidden=!hasMultiple"));
 assert.ok(nav.includes("if(settingsTab==='appearance')heading.remove()"));
 assert.ok(nav.includes("controls.remove()"));
 assert.ok(nav.includes("label.textContent='SECTIONS'"));
 assert.ok(nav.includes("'--lh751-tabs'"));
 assert.ok(styles.includes('border-radius:21px'));
 assert.ok(styles.includes('.lh751-secondary-rail'));
 assert.ok(styles.includes('.lh751-secondary-rail[hidden]{display:none!important}'));
 assert.ok(styles.includes('color:#fff!important'));
});
test('course overview patch re-runs after the final School renderer and DOM replacements',()=>{
 assert.doesNotThrow(()=>new vm.Script(course));
 assert.ok(course.includes('const beforeSchool=renderSchool'));
 assert.ok(course.includes('renderSchool=function()'));
 assert.ok(course.includes('ensureCurrentCourse()'));
 assert.ok(course.includes('new MutationObserver('));
 assert.ok(course.includes('.v530-dashboard:not(.v750-overview)'));
 assert.ok(course.includes("scope.querySelector('#spaceBody #schoolDetail"));
 assert.ok(course.includes('ensureLater();'));
});
test('course changes are still data driven and save existing weekly focus',()=>{
 assert.ok(course.includes('schoolCourseGrade')===false); // reuses calculated grade DOM rather than recalculating
 assert.ok(course.includes('c.professor'));
 assert.ok(course.includes('c.schedule?.days'));
 assert.ok(course.includes('c.weeklyFocus=value'));
 assert.ok(course.includes('save();renderSchool()'));
 assert.ok(course.includes("schoolTab='grades'"));
 assert.ok(course.includes('gradeBreakdown(dashboard)'));
});
test('updated v751 assets are cached and newest course JS version is loaded',()=>{
 for(const a of ['/settings-navigation-v751.js?v=761','/settings-navigation-v751.css?v=761','/course-essentials-v750.js?v=751']){
  assert.ok(html.includes(a),a);assert.ok(sw.includes(a),a);
 }
 assert.ok(sw.includes('settings-course-v751'));
});
