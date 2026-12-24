'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const pub=path.join(__dirname,'..','public');
const get=n=>fs.readFileSync(path.join(pub,n),'utf8');
const css=get('customize-calendar-pattern-v703.css');
const oldCss=get('customize-unified-v700.css');
const html=get('index.html');
const sw=get('sw.js');
const school=get('school-figma-integration.js');
const organizations=get('organizations-art-v663.js');
const work=get('career-work-v650.js');
const personal=get('personal-figma-v641.js');
const kitchen=get('kitchen-figma-v647.js');
test('All seven customization spaces receive the Calendar-style visual system',()=>{
 for(const id of ['#lhHomeDrawerRoot','#v630-school-dialog','#lhc-customize-overlay','#lhv-appearance-overlay','#lhcw-appearance','#lhp-drawer:has([data-lhp-pref-save])','#lhk-drawer:has([data-lhk-save-appearance])']){
   assert.ok(css.includes(id),id);
 }
 assert.ok(css.includes('Calendar Customize is the visual reference'));
 assert.ok(css.includes('--lh703-card-radius:18px'));
 assert.ok(css.includes('grid-template-columns:repeat(2,minmax(0,1fr))'));
 assert.match(css,/max-width:100vw/);
});
test('Existing unique customization choices are preserved by code',()=>{
 for(const token of ['data-v630-colors','data-v630-editor="tabs"','data-v630-editor="sections"','data-v632-edit-from-settings','data-v630-save'])assert.ok(school.includes(token),token);
 for(const token of ['data-lhv-artwork','data-lhv-intensity','data-lhv-inherit','data-lhv-global','data-lhv-visible','data-lhv-save'])assert.ok(organizations.includes(token),token);
 for(const token of ['data-cw-setting-flag','data-cw-setting-tab','lhcw-tab-order','lhcw-primary'])assert.ok(work.includes(token),token);
 for(const token of ['data-lhp-pref-save','lhp-swatch-row'])assert.ok(personal.includes(token),token);
 for(const token of ['data-lhk-save-appearance',"select('layout','Recipe view'","toggle('showPrep','Show preparation time'"])assert.ok(kitchen.includes(token),token);
});
test('School and Organizations customization sections are grouped, not stripped',()=>{
 assert.equal((school.match(/v703-setting-card/g)||[]).length,5);
 assert.equal((organizations.match(/lhv-custom-section/g)||[]).length,4);
 assert.match(organizations,/data-lhv-preview-image/);
 assert.match(school,/paintSwatches\(\)/);
 assert.match(html,/lhHomeCustomSection/);
});
test('Selected School tab always renders white text with a sufficiently dark tint',()=>{
 assert.match(css,/#spaceBody\.v630-school \.schoolHubNav button\.active\{/);
 assert.match(css,/color:#fff!important/);
 assert.match(css,/-webkit-text-fill-color:#fff!important/);
 assert.match(css,/color-mix\(in srgb,var\(--v630-selection,#608d7b\) 80%,#214236\)/);
});
test('New stylesheet and modified JS use versioned assets and updated offline cache',()=>{
 assert.ok(html.includes('/customize-calendar-pattern-v703.css?v=703'));
 assert.ok(sw.includes('/customize-calendar-pattern-v703.css?v=703'));
 assert.ok(html.includes('/school-figma-integration.js?v=780'));
 assert.ok(html.includes('/organizations-art-v663.js?v=704'));
 assert.ok(sw.includes('/school-figma-integration.js?v=780'));
 assert.ok(sw.includes('/organizations-art-v663.js?v=704'));
 assert.ok(sw.includes('calendar-panels-v703'));
 assert.ok(oldCss.includes('visual system for ALL Customize panels'));
});
test('Calendar and Home existing layout sources remain intact',()=>{
 assert.ok(html.includes('lhApprovedSpacesV688'));
 assert.ok(html.includes('lhHomeFeatureGridV693'));
 assert.ok(html.includes('window.LifeHubCalendarV698.render({'));
 assert.ok(get('calendar-customize-v699.js').includes('lhc-custom-section'));
});
test('Mobile and keyboard treatments preserve customizer accessibility',()=>{
 assert.match(css,/@media\(max-width:700px\)/);
 assert.match(css,/:focus-visible/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.ok(css.includes('overscroll-behavior') || oldCss.includes('overscroll-behavior'));
});
