'use strict';const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');const read=p=>fs.readFileSync(path.join(__dirname,'../public',p),'utf8');
test('card picker reads correct keys and shows actual draft background and outline',()=>{
 const u=read('universal-customize-v737.js');assert.match(u,/field\(\{cardColor:layout.colors/);assert.match(u,/field\(\{individualOutline:cfg.cardOutline/);assert.match(u,/style="background:'\+E\(bg\)/);assert.match(u,/setCardColor\(value\)/);assert.match(u,/dataset.ucField==='cardColor'/);assert.match(read('today-planner-refinement-v763.css'),/background:var\(--tp-card-color\)!important/);
});
test('Today opportunity rows render real checkboxes and use dedicated completion state',()=>{const s=read('today-planner-v734.js');assert.doesNotMatch(s,/t.kind==='opportunity'\?'<span class="tp-check-placeholder"/);assert.match(s,/M.setOpportunityChecked\(t,b.checked/);});
test('Kitchen custom accent overrides stale button color on page and drawer',()=>{
 const s=read('kitchen-figma-v647.js'),part=s.slice(s.indexOf('const theme='),s.indexOf('function editorialSummary')),props={},state={settings:{kitchen:{accent:'#a58064',button:'#a58064'},universalCustomizeV737:{pages:{kitchen:{follow:false}}}}};
 const ctx={state,window:{LifeHubUniversalCustomize:{pageTheme:()=>({accent:'#42715c',bg:'#fffdfc',paper:'#fffdfc',ink:'#333333',supportingText:'#666666',cardOutline:'#dddddd'})}},settings:()=>state.settings.kitchen,root:{id:'spaceBody',style:{setProperty:(k,v)=>props[k]=v}}};
 vm.runInNewContext(part+';applyKitchenPalette(root);',ctx);assert.equal(props['--k723-primary'],'#42715c');assert.equal(props['--k721-button'],'#42715c');ctx.root.id='editorBack';vm.runInNewContext('applyKitchenPalette(root);',ctx);assert.equal(props['--k723-primary'],'#42715c');
});
