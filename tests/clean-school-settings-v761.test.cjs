'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('public/index.html'),school=read('public/school-figma-integration.js'),nav=read('public/settings-navigation-v751.js'),css=read('public/settings-navigation-v751.css'),studio=read('public/design-studio-v748.js'),universal=read('public/universal-customize-v737.js'),spaces=read('public/spaces-glass-v736.js'),sw=read('public/sw.js');
test('School pages start with functional content rather than decorative welcome boxes',()=>{
 assert.doesNotMatch(school,/class="v630-welcome"|portalHero\(|Everything for your semester/);
 for(const s of ['v630-dashboard-grid','v630-card','Academic standing'])assert.ok(school.includes(s),s);
});
test('Settings category list has only four categories and retired routes return to Design Studio',()=>{
 const a=html.indexOf('const LH_SETTINGS_GROUPS_V696='),b=html.indexOf('function lhSettingsGroupForTabV696',a);
 const groups=vm.runInNewContext(html.slice(a,b)+';LH_SETTINGS_GROUPS_V696');
 assert.equal(Array.from(groups,g=>g.id).join(','),'time,notifications,connections,data,appearance');
 assert.match(nav,/lhSettingsCategoryV696==='pages'/);assert.match(css,/repeat\(var\(--lh751-count,4\)/);
});
test('useful navigation and Space identity controls remain accessible in Design Studio',()=>{
 for(const s of ['Starting page','W.commit(state,navigation,navigationOriginal)','Apply Design'])assert.ok(studio.includes(s),s);
 for(const s of ['Space name','Space color','Visible in Life Hub','Every Space needs a name','LifeHubOpenSpacesStudio=spaces'])assert.ok(universal.includes(s),s);
 const W=require('../public/workspace-v795.js');const st={settings:{startView:'home'},spaces:[]};const original=W.read(st),draft=W.copy(original);draft.startView='today';W.commit(st,draft,original);assert.equal(st.settings.startView,'today');
 assert.match(spaces,/LifeHubOpenSpacesStudio/);
 assert.match(spaces,/visible!==false/);
});
test('release assets refreshed',()=>{for(const p of ['school-figma-integration.js','settings-navigation-v751.js','settings-navigation-v751.css','design-studio-v748.js','universal-customize-v737.js','spaces-glass-v736.js']){assert.ok(html.includes(p+'?v='+(p==='universal-customize-v737.js'?'765':p==='spaces-glass-v736.js'?'766':p==='design-studio-v748.js'?'779':p==='school-figma-integration.js'?'780':'761')),p);assert.ok(sw.includes(p+'?v='+(p==='universal-customize-v737.js'?'765':p==='spaces-glass-v736.js'?'766':p==='design-studio-v748.js'?'779':p==='school-figma-integration.js'?'780':'761')),p);}});
