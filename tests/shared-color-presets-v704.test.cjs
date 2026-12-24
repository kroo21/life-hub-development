'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const pub=path.join(__dirname,'..','public');
const read=n=>fs.readFileSync(path.join(pub,n),'utf8');
const g={window:{}};vm.runInNewContext(read('color-presets-v704.js'),g);
const h=g.window.LifeHubColorPresetsV704;
const expected={
 lavender:{accent:'#826caa',background:'#f8f6f9',card:'#fffdfc'},
 sage:{accent:'#608c79',background:'#f4f8f5',card:'#ffffff'},
 sky:{accent:'#5f87ae',background:'#f4f7fa',card:'#ffffff'},
 rose:{accent:'#aa748b',background:'#faf6f8',card:'#fffefe'},
 warm:{accent:'#a58064',background:'#faf7f1',card:'#fffdfa'}
};
test('Exact five named palettes match Calendar hex values',()=>{
 assert.deepEqual(JSON.parse(JSON.stringify(h.palettes)),expected);
 const cal=read('calendar-customize-v699.js');
 for(const [name,v] of Object.entries(expected))
   assert.ok(cal.includes(name+':{accent:"'+v.accent+'",background:"'+v.background+'",card:"'+v.card+'"}'),name);
});
test('Palette buttons have same names, dot indicators, accessible states',()=>{
 const html=h.markup('#608c79');
 for(const name of Object.keys(expected))assert.ok(html.includes('>'+name[0].toUpperCase()+name.slice(1)+'</button>'));
 assert.equal((html.match(/data-lh-color-preset=/g)||[]).length,5);
 assert.equal((html.match(/lh-color-preset-dot/g)||[]).length,5);
 assert.match(html,/aria-pressed="true"/);
 assert.match(read('color-presets-v704.css'),/:focus-visible/);
});
test('Palette values are copied, and active preset follows accent',()=>{
 const a=h.choose('sage');a.accent='#000000';assert.equal(h.choose('sage').accent,expected.sage.accent);
 assert.equal(h.choose('not-a-palette'),null);
 const buttons=Object.keys(expected).map(k=>({dataset:{lhColorPreset:k},classList:{active:false,toggle(n,on){this.active=on}},setAttribute(n,v){this[n]=v}}));
 h.mark({querySelectorAll:()=>buttons},expected.rose.accent);
 assert.equal(buttons.filter(b=>b.classList.active).length,1);
 assert.equal(buttons[3]['aria-pressed'],'true');
});
test('Home and School preserve their existing save handlers',()=>{
 const index=read('index.html'),school=read('school-figma-integration.js');
 assert.match(index,/LifeHubColorPresetsV704\.markup\(a\.accent\)/);
 assert.match(index,/Object\.assign\(lhHomePanelDraft\.appearance,\{accent:palette\.accent,background:palette\.background\}\)/);
 assert.match(school,/LifeHubColorPresetsV704\.markup\(draft\.accent\)/);
 assert.match(school,/LifeHubColorPresetsV704\.markup\(draft\.primary\)/);
 assert.match(school,/draft\.selection=palette\.accent/);
 assert.match(school,/draft\.background=palette\.background/);
 assert.match(school,/draft\.bodyColor=palette\.card/);
 assert.match(school,/data-v630-save/);
});
test('Organizations and Work preserve artwork, project controls, and save',()=>{
 const org=read('organizations-art-v663.js'),work=read('career-work-v650.js');
 assert.match(org,/LifeHubColorPresetsV704\.markup\(draft\.accent\)/);
 assert.match(org,/opened\.draft\.overrideAccent=true/);
 assert.match(org,/applyDraftPreview\(\)/);
 assert.match(org,/lhv-custom-file/);
 assert.match(work,/LifeHubColorPresetsV704\.markup\(a\.accent\)/);
 assert.match(work,/\['accent',palette\.accent\]/);
 assert.match(work,/\['surface',palette\.background\]/);
 assert.match(work,/\['cardColor',palette\.card\]/);
 assert.match(work,/state\.settings\.careerWork=next/);
});
test('Kitchen theme is independent of Personal after selection',()=>{
 const personal=read('personal-figma-v641.js'),kitchen=read('kitchen-figma-v647.js');
 assert.match(personal,/LifeHubColorPresetsV704\.markup\(draft\.accent\)/);
 assert.match(kitchen,/Object\.entries\(window\.LifeHubColorPresetsV704\.palettes\)/);
 assert.match(kitchen,/state\.settings\?\.kitchen\?\.accent\|\|state\.settings\?\.personalAppearance\?\.accent/);
 assert.match(kitchen,/Object\.assign\(settings\(\),kitchenPalette\(draft\)/);
 assert.match(kitchen,/syncBodyTheme\(\);renderKitchen\(\)/);
});
test('Versioned assets are loaded on page and pre-cached offline',()=>{
 const index=read('index.html'),sw=read('sw.js');
 for(const name of ['color-presets-v704.js','color-presets-v704.css','school-figma-integration.js','organizations-art-v663.js','career-work-v650.js','personal-figma-v641.js','kitchen-figma-v647.js'])
   {const asset=index.match(new RegExp('/'+name.replace('.','\\.')+'\\?v=\\d+'))?.[0];assert.ok(asset,name);assert.ok(sw.includes(asset),asset);}
 assert.match(sw,/color-presets-v704/);
});
test('All modified application scripts parse successfully',()=>{
 for(const name of ['color-presets-v704.js','school-figma-integration.js','organizations-art-v663.js','career-work-v650.js','personal-figma-v641.js','kitchen-figma-v647.js','sw.js'])
   assert.doesNotThrow(()=>new Function(read(name)),name);
 for(const match of read('index.html').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
   if(match[1].trim())assert.doesNotThrow(()=>new Function(match[1]));
});
