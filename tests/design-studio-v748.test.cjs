'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const script=read('public/design-studio-v748.js'),css=read('public/design-studio-v748.css'),html=read('public/index.html'),sw=read('public/sw.js');
test('v748 code parses, loads last, and service worker has fresh asset version',()=>{
 assert.doesNotThrow(()=>new vm.Script(script));
 assert.ok(html.indexOf('/design-studio-v748.js?v=779')>html.indexOf('/settings-inline-studio-v746.js?v=746'));
 assert.ok(html.indexOf('/design-studio-v748.css?v=770')>html.indexOf('/settings-inline-studio-v746.css?v=746'));
 assert.ok(sw.includes('-settings-v748'));
 for(const p of ['/design-studio-v748.js?v=779','/design-studio-v748.css?v=770'])assert.ok(sw.includes(p));
});
test('one unified editor replaces all previous duplicate appearance cards',()=>{
 assert.ok(script.includes("host.replaceChildren();"));
 assert.ok(script.includes("host.className='ds748-host';"));
 assert.ok(script.includes('window.LifeHubOpenInlineDesignStudio=undefined;'));
 assert.ok(script.includes('window.LifeHubCloseInlineDesignStudio'));
 assert.ok(script.includes('try{previous()}finally'));
 assert.ok(!script.includes('renderSettingsBody=function'));
});
test('five approved sections are present with the updated labels',()=>{
 for(const name of ['Themes','Colors','Typography','Cards','Layout'])assert.ok(script.includes("'"+name+"'"));
 for(const term of ['Card Outline','Supporting Text','Custom color','Reset Color','Narrow','Standard','Wide','Compact','Comfortable','Spacious'])assert.ok(script.includes(term),term);
 assert.ok(!script.includes('Starting density'));
 assert.ok(!script.includes('Focused'));
});
test('all eight theme presets and all seven original font controls remain accessible',()=>{
 for(const t of ['Signature','Botanical','Lavender Mist','Coastal Blue','Rose Quartz','Sandstone','Midnight','Minimal Mono'])assert.ok(script.includes(t),t);
 for(const t of ['Georgia + Inter','Inter','Trebuchet MS','Georgia','DM Sans','Playfair Display','IBM Plex Mono'])assert.ok(script.includes(t),t);
 assert.ok(script.includes("draft.savedPresets"));
 assert.ok(script.includes("draft.preset=t.id"));
});
test('live preview uses draft colors, type, width, spacing and card style',()=>{
 for(const marker of ['--ds-bg','--ds-paper','--ds-ink','--ds-muted','--ds-line','--ds-accent','--ds-radius','--ds-font','--ds-side','--ds-padding','--ds-scale','draft.cardStyle','draft.contentWidth','draft.textSize'])assert.ok(script.includes(marker),marker);
 for(const marker of ['.ds748-stage-card','.ds748-role-circle','.ds748-theme-mini','.ds748-font-grid','.ds748-card-choices'])assert.ok(css.includes(marker),marker);
});
test('theme controls save only on Apply Design, via existing sync and appearance functions',()=>{
 assert.ok(script.includes('const original=JSON.parse(JSON.stringify(state.settings.appearance||{}))'));
 assert.ok(script.includes('const draft=JSON.parse(JSON.stringify(original))'));
 assert.ok(script.includes('Object.assign(state.settings.appearance,updated)'));
 assert.ok(script.includes('save();applyAppearance();'));
 const prefix=script.slice(0,script.indexOf("const apply=button('Apply Design'"));
 assert.ok(!prefix.includes('save();applyAppearance()'));
});
test('responsive layout has one preview and no duplicate typography or color blocks',()=>{
 assert.ok(css.includes('@media(max-width:810px)'));
 assert.ok(css.includes('@media(max-width:520px)'));
 assert.equal((script.match(/const preview=elem\('aside','ds748-preview'\)/g)||[]).length,1);
 assert.equal((script.match(/const tabs=elem\('nav','ds748-tabs'\)/g)||[]).length,1);
});

test('Settings and Design Studio preview inherit system typography',()=>{assert.match(css,/\.lh744-heading h1\{font-family:var\(--font-body/);assert.match(script,/LifeHubTypography\?\.fonts\?\.find\(x=>x\.id===draft\.font\)/);assert.match(script,/previewFont\?\.body/);assert.match(script,/previewFont\?\.heading/);});
test('Cards inspector uses summary state hints, Inbox scope, validated links, and aligned page disclosures',()=>{
 const uc=read('public/universal-customize-v737.js');
 assert.match(script,/Inbox:'inbox'/);
 assert.match(script,/ds816-summary-hint/);
 assert.match(script,/if\(!inline\)s\.append\(select\('Page or Space'/);
 assert.match(script,/if\(!inline\)s\.append\(select\('Card'/);
 assert.match(script,/Enter a valid HTTPS destination URL/);
 assert.match(uc,/class="ds816-disclosure" data-uc-disclosure/);
 assert.match(uc,/ds816-summary-hint/);
 assert.match(uc,/images:imageDraft/);
});
