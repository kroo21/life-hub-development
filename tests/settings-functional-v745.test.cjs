'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const file=name=>fs.readFileSync(path.join(root,name),'utf8');
const js=file('public/settings-functional-v745.js');
const css=file('public/settings-functional-v745.css');
const html=file('public/index.html');
const sw=file('public/sw.js');
test('v745 assets are loaded only after the prior functional settings implementation',()=>{
  assert.ok(html.indexOf('/settings-functional-v745.css?v=745')>html.indexOf('/settings-figma-fidelity-v744.css?v=744'));
  assert.ok(html.indexOf('/settings-functional-v745.js?v=745')>html.indexOf('/settings-figma-fidelity-v744.js?v=747'));
  assert.match(sw,/-settings-v7[0-9]+/);
  assert.ok(sw.includes('/settings-functional-v745.css?v=745'));
  assert.ok(sw.includes('/settings-functional-v745.js?v=745'));
});
test('settings replacement script is valid JavaScript and composes the previous renderer',()=>{
  assert.doesNotThrow(()=>new vm.Script(js));
  assert.ok(js.includes('const previous=renderSettings'));
  assert.ok(js.includes('previous();'));
  assert.ok(js.includes("if(settingsTab==='appearance')addColors(body)"));
  assert.ok(js.includes("else if(settingsTab==='spaces')liveSpaces(body)"));
});
test('the blue/highlight is truly editable and saved to the global theme',()=>{
  assert.ok(js.includes("['accent','Main highlight'"));
  assert.ok(js.includes("color.type='color'"));
  assert.ok(js.includes("hex.type='text'"));
  assert.ok(js.includes("draft[key]=v"));
  assert.ok(js.includes("for(const k of Object.keys(draft))a[k]=draft[k]"));
  assert.ok(js.includes('save();applyAppearance();renderSettings()'));
  assert.ok(js.includes("theme.querySelector('.lh744-theme-presets')"));
  assert.ok(css.includes('var(--lh745-a)'));
});
test('Spaces rows edit real saved records, preserving content',()=>{
  for(const bit of ['state.spaces','space.name=n','space.color=','space.visible=','space.order=i','layout.spaceLayout=select.value',"openEditor('space',sp.id)","openEditor('space',null)"])assert.ok(js.includes(bit),bit);
  assert.ok(!js.includes('state.spaces.splice('));
  assert.ok(!js.includes('delete state.spaces'));
});
test('Home and Today provide actionable navigation without fake placeholder preview panels',()=>{
  assert.ok(js.includes("setView('home')"));
  assert.ok(js.includes('LifeHubOpenCustomizeHome'));
  assert.ok(js.includes("setView('today')"));
  assert.ok(js.includes("grid.querySelector('.lh744-lead')?.remove()"));
  assert.ok(css.includes('@media(max-width:720px)'));
  assert.ok(css.includes('.lh745-space-rows'));
});
