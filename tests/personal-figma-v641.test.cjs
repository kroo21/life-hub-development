/* Personal Hub V6.4.1: synthetic data only; never reads or modifies real user records. */
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'../public',file),'utf8');
const js=read('personal-figma-v641.js');
const css=read('personal-figma-v641.css');
const html=read('index.html');
const sw=read('sw.js');
function fixture(){
 return {
   settings:{selectedSpace:'personal'},
   personalAdmin:[{id:'admin1',title:'Renew registration',dueDate:'2026-11-06',category:'Car',status:'Open',recurrence:'Yearly',notes:'Confirm details'}],
   routines:[{id:'r1',title:'Morning reset',frequency:'Daily',nextDue:'2026-11-04',showToday:true}],
   goals:[{id:'g1',title:'Save <money>',progress:42,area:'Finances',why:'Emergencies',nextAction:'Transfer savings'}],
   personalProjects:[{id:'p1',title:'Organize apartment',progress:30,status:'Active',nextAction:'Check closet'}],
   personalLists:[{id:'l1',title:'Packing',category:'Travel',items:'[x] Chargers\n[ ] Socks'}],
   tasks:[{id:'t1',title:'Email advisor',date:'2026-11-05',spaceId:'personal',status:'Not Started'},
     {id:'t2',title:'School assignment',date:'2026-11-04',spaceId:'school',courseId:'c1',status:'Not Started'}]
 };
}
function load(data=fixture(),withDOM=false){
 const root=withDOM?{classList:{added:[],add(v){this.added.push(v)},remove(){}},
    style:{setProperty(){}},innerHTML:'',querySelectorAll(){return []}}:null;
 const context={
   state:data,renderPersonal(){},personalTab:'overview',console:{error(){},warn(){}},
   window:{},document:{getElementById:id=>id==='spaceBody'?root:null},
   Intl,Date,Array,String,Number,Math,RegExp,
   parseListItems:s=>String(s).split(/\n/).filter(Boolean).map(line=>({done:/^\[x\]/i.test(line),text:line.replace(/^\[[ x]\]\s*/i,'')})),
   serializeListItems:items=>items.map(x=>'['+(x.done?'x':' ')+'] '+x.text).join('\n')
 };
 vm.runInNewContext(js,context,{timeout:3000,filename:'personal-figma-v641.js'});
 return {api:context.window.LifeHubPersonalV641,data,context,root};
}
test('JavaScript loads and replaces Personal renderer without replacing any stored data',()=>{
 assert.doesNotThrow(()=>new Function(js));
 const d=fixture(),before=JSON.stringify(d),x=load(d);
 assert.equal(typeof x.context.renderPersonal,'function');
 assert.equal(typeof x.api.renderMarkup,'function');
 assert.equal(JSON.stringify(d),before);
});
test('Personal overview follows Figma visual hierarchy using actual dynamic records',()=>{
 const x=load();const out=x.api.renderMarkup(x.data,'overview',x.api.prefs());
 for(const phrase of ['Personal','This week','Routines &amp; recurring','Active goals','Personal projects','Quick actions'])assert.ok(out.includes(phrase),phrase);
 for(const tab of ['overview','admin','routines','goals','projects','lists'])assert.ok(out.includes('data-lhp-tab="'+tab+'"'),tab);
 for(const name of ['Renew registration','Morning reset','Save &lt;money&gt;','Organize apartment','Email advisor'])assert.ok(out.includes(name),name);
 assert.ok(!out.includes('School assignment'),'School tasks must not leak into Personal');
 assert.doesNotMatch(out,/personal-hero-figma\.svg/);
 assert.match(out,/data-lhp-customize/);
 assert.match(out,/data-lhp-new="task"/);
 assert.match(out,/data-lhp-back/);
});
test('Life Admin retains recurrence, categories, details and original edit action',()=>{
 const x=load(),out=x.api.renderMarkup(x.data,'admin',x.api.prefs());
 assert.match(out,/Renew registration/);assert.match(out,/Yearly/);
 assert.match(out,/data-lhp-open="admin"/);assert.match(out,/data-lhp-edit="personalAdmin"/);
 assert.match(out,/data-lhp-filter="admin"/);assert.match(out,/data-lhp-new="personalAdmin"/);
});
test('Routines reuse existing recurrence completion and full editor',()=>{
 const x=load(),out=x.api.renderMarkup(x.data,'routines',x.api.prefs());
 assert.match(out,/data-lhp-complete="r1"/);
 assert.match(out,/data-lhp-edit="routine"/);
 assert.match(out,/data-lhp-frequency="daily"/);
 assert.match(js,/completeRoutine\(b\.dataset\.lhpComplete\)/);
});
test('Goals and projects keep progress, next actions and their original editing schemas',()=>{
 const x=load(),g=x.api.renderMarkup(x.data,'goals',x.api.prefs()),p=x.api.renderMarkup(x.data,'projects',x.api.prefs());
 assert.match(g,/42%/);assert.match(g,/Save &lt;money&gt;/);assert.match(g,/Why: Emergencies/);
 assert.match(g,/data-lhp-edit="goal"/);
 assert.match(p,/30%/);assert.match(p,/Check closet/);assert.match(p,/data-lhp-edit="personalProject"/);
});
test('Lists preserve checkbox state, item text and existing list serialization',()=>{
 const x=load(),out=x.api.renderMarkup(x.data,'lists',x.api.prefs());
 assert.match(out,/data-lhp-list="l1" data-lhp-list-index="0" checked/);
 assert.match(out,/data-lhp-list="l1" data-lhp-list-index="1"/);
 assert.match(out,/data-lhp-edit="personalList"/);
 assert.match(js,/serializeListItems\(items\)/);
});
test('Personal customization hides overview cards, not their saved underlying data',()=>{
 const d=fixture(),before=JSON.stringify(d),x=load(d);
 const custom={...x.api.prefs(),showWeek:false,showQuick:false,showRoutines:false};
 const out=x.api.renderMarkup(d,'overview',custom);
 assert.ok(!out.includes('lhp-overview-week'));
 assert.ok(!out.includes('lhp-quick-grid'));
 assert.ok(!out.includes('lhp-overview-routines'));
 assert.ok(out.includes('Active goals'));
 assert.equal(JSON.stringify(d),before);
});
test('Manual Personal theme change is saved by existing cloud persistence, not a new store',()=>{
 assert.match(js,/state\.settings\.personalAppearance=\{\.\.\.draft/);
 assert.match(js,/try\{save\(\)\}catch/);
 assert.match(js,/state\.settings\.personalAppearance=prior/);
 assert.match(js,/openEditor\(b\.dataset\.lhpEdit,b\.dataset\.lhpId\)/);
});
test('Personal renderer applies class only to #spaceBody and runs without requiring app-wide mutations',()=>{
 const x=load(fixture(),true);x.context.renderPersonal();
 assert.ok(x.root.classList.added.includes('lhp-v641'));
 assert.match(x.root.innerHTML,/Personal/);
 assert.match(css,/#spaceBody\.lhp-v641/);
 assert.match(css,/#main:has\(#spaceBody\.lhp-v641\)/);
 assert.match(css,/@media\(max-width:650px\)/);
});
test('Personal overview no longer renders the pink and yellow hero graphic',()=>{
 const x=load(),overview=x.api.renderMarkup(x.data,'overview',x.api.prefs());
 assert.match(overview,/lh804-personal-overview/);
 assert.doesNotMatch(overview,/lhp-metrics|A little more room to breathe/);
 assert.doesNotMatch(overview,/personal-hero-figma\.svg/);
 assert.doesNotMatch(js,/personal-hero-figma\.svg/);
 assert.doesNotMatch(css,/\.lhp-overview-hero img/);
 assert.match(html,/personal-figma-v641\.js\?v=771/);
 assert.match(html,/personal-figma-v641\.css\?v=643/);
 assert.doesNotMatch(sw,/personal-hero-figma\.svg/);
 assert.match(sw,/life-hub-organizations-illustrated-v663/);
});


test('Personal status filters are scoped to the currently rendered tab',()=>{
 const x=load();
 const admin=x.api.renderMarkup(x.data,'admin',x.api.prefs());
 const goals=x.api.renderMarkup(x.data,'goals',x.api.prefs());
 assert.match(admin,/data-lhp-status="upcoming"/);
 assert.match(goals,/data-lhp-status="active"/);
 assert.match(js,/if\(root\.querySelectorAll\('\[data-lhp-filter=/);
 assert.match(js,/f==='daily'/);
});
test('Original Add Personal Task entry point remains available after replacing the legacy header',()=>{
 const x=load();
 const out=x.api.renderMarkup(x.data,'overview',x.api.prefs());
 assert.match(out,/data-lhp-new="task"/);
 assert.match(js,/openEditor\(b\.dataset\.lhpNew,null,b\.dataset\.lhpNew==='task'\?\{spaceId:'personal'\}:\{\}\)/);
});
