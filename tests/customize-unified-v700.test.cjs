'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../public');
const css=fs.readFileSync(path.join(root,'customize-unified-v700.css'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const componentSources=[
 'school-figma-integration.js','calendar-customize-v699.js',
 'organizations-art-v663.js','career-work-v650.js',
 'personal-figma-v641.js','kitchen-figma-v647.js'
].map(file=>fs.readFileSync(path.join(root,file),'utf8')).join('\n');
const scopes=[
 ['Home','#lhHomeDrawerRoot'],
 ['School','#v630-school-dialog'],
 ['School course card','#v632-course-dialog'],
 ['School course manager','#v632-course-manager'],
 ['Calendar','#lhc-customize-overlay'],
 ['Organizations','#lhv-appearance-overlay'],
 ['Career & Work','#lhcw-appearance'],
 ['Personal','#lhp-drawer:has([data-lhp-pref-save])'],
 ['Kitchen','#lhk-drawer:has([data-lhk-save-appearance])']
];
test('All nine page-specific customization surfaces share visual styling',()=>{
 for(const [name,id] of scopes)assert.ok(css.includes(id),name+' missing from shared skin');
 assert.match(css,/height:100dvh/);
 assert.match(css,/--lhcu-accent:var\(--lh-accent,var\(--accent\)\)/);
 assert.match(css,/--lhcu-radius:15px/);
});
test('Shared CSS loads after every existing section stylesheet and remains cacheable',()=>{
 const link='/customize-unified-v700.css?v=700';
 const last=html.lastIndexOf(link);
 assert.ok(last>=0);
 assert.ok(last>html.lastIndexOf('/settings-unified-v696.css?v=696'));
 assert.ok(last>html.lastIndexOf('/home-approved-v688.css?v=693'));
 assert.match(sw,/customize-unified-v700.css\?v=700/);
 assert.match(sw,/unified-v700/);
});
test('Colors, preferences and saving remain owned by each section',()=>{
 assert.doesNotMatch(css,/localStorage|fetch\(|indexedDB|document\.cookie/);
 for(const id of ['data-lhc-custom-save','data-lhv-save','data-v630-save','data-lhp-pref-save','data-lhk-save-appearance'])assert.ok(componentSources.includes(id)||html.includes(id),id+' removed');
 assert.match(css,/Presentation only: no settings schema/);
});
test('Only Personal and Kitchen customization drawers get new styling',()=>{
 assert.match(css,/#lhp-drawer:has\(\[data-lhp-pref-save\]\)/);
 assert.match(css,/#lhk-drawer:has\(\[data-lhk-save-appearance\]\)/);
 assert.doesNotMatch(css,/#lhp-drawer\s*\.lhp-detail-line/);
 assert.doesNotMatch(css,/#lhk-drawer\s*\.lhk-instruction/);
});
test('Mobile and keyboard support are explicitly included',()=>{
 assert.match(css,/@media\(max-width:700px\)/);
 assert.match(css,/:focus-visible/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/max-height:100dvh/);
 assert.match(css,/overscroll-behavior:contain/);
});
test('No unintended changes to original Home layout markup',()=>{
 assert.match(html,/lhHomeFeatureGridV693/);
 assert.match(html,/lhApprovedSpacesV688/);
 assert.match(html,/homeV522/);
});
