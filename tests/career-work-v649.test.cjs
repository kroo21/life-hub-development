'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,'../public',n),'utf8');
const js=read('career-work-v650.js'),css=read('career-work-v649.css'),html=read('index.html'),sw=read('sw.js');
function boot(view='home'){
 const state={
  spaces:[{id:'career',name:'Career',visible:false,color:'#ad90b2'},{id:'professional',name:'Professional',visible:true,color:'#6f918b'}],
  settings:{home:{favoriteSpaces:['career','professional','school']},professionalLinks:{feHub:'https://example.com/fe'}},
  tasks:[{id:'t1',title:'Check inlet elevations',spaceId:'professional',status:'In Progress',date:'2026-11-10',notes:'saved',attachments:[{id:'a1',name:'Existing attachment',key:'attachments/task/file'}]},{id:'t2',title:'FE preparation',spaceId:'professional',status:'Not Started',date:'',notes:'learning'},{id:'s1',title:'Course homework',spaceId:'school',status:'Not Started',courseId:'course1'}],
  opportunities:[{id:'o1',name:'Transportation Engineer',type:'Job',organization:'HNTB',status:'Applied',attachments:[{id:'doc1',name:'Resume.pdf'}]}],
  workProjects:[],workGuides:[],workMilestones:[]
 };
 const body={innerHTML:'',style:{cssText:''},dataset:{},classList:{add(){}},querySelectorAll(){return[]},querySelector(){return null}};
 let saved=0;
 const context={window:{},state,selectedSpace:'professional',view,document:{getElementById:id=>id==='spaceBody'?body:null},
 defaultEntity:(kind,base)=>({id:'new-'+kind,...base}),save:()=>{saved++},toast:()=>{},uid:()=>String(Date.now())+'-test',
 confirm:()=>true,alert:()=>{},Date,JSON,Set,Number,String,Object,Array,Map,Math,console,URL,FormData:function(){}};
 vm.createContext(context);vm.runInContext(js,context,{timeout:5000});
 return{context,state,body,getSaved:()=>saved,api:context.window.LifeHubCareerWorkV650};
}
test('Career and Professional are one visual space while preserving original record arrays and IDs',()=>{
 const {context,state,api,getSaved}=boot();
 assert.equal(state.spaces.find(x=>x.id==='career').visible,false);
 assert.equal(state.spaces.find(x=>x.id==='professional').name,'Career & Work');
 assert.equal(state.opportunities[0].id,'o1');assert.equal(state.tasks[0].id,'t1');
 assert.deepEqual(Array.from(state.settings.home.favoriteSpaces),['professional','school']);
 assert.equal(typeof context.window.renderProfessional,'function');
 assert.equal(state.tasks.length,3);
 assert.equal(api.workTasks().length,2);
 assert.equal(getSaved(),0,'initial Career defaults are not queued as user edits');
});
test('renders all five tabs, Guides naming, saved opportunities and existing professional tasks',()=>{
 const {state,body,context}=boot('spaces');
 assert.match(body.innerHTML,/Career &amp; Work/);
 for(const label of['Overview','My Work','Guides','Growth','Opportunities'])assert.ok(body.innerHTML.includes(label),label);
 assert.match(body.innerHTML,/Check inlet elevations/);
 assert.doesNotMatch(body.innerHTML,/Transportation Engineer/,'overview must not reveal applications by default');
 assert.doesNotMatch(body.innerHTML,/playbooks?/i);
 assert.equal(state.tasks.length,3);
 context.window.renderProfessional();
 assert.equal(state.tasks.length,3,'rendering must not clone tasks');
});
test('project/task relationships reuse existing task objects and preserve unrelated course tasks',()=>{
 const {state,api}=boot();
 state.workProjects.push({id:'p1',name:'Example engineering project',status:'Active'});
 state.tasks[0].projectId='p1';
 assert.equal(api.projectTasks('p1').length,1);
 assert.equal(api.projectTasks('p1')[0].id,'t1');
 assert.equal(api.workTasks().some(x=>x.id==='s1'),false);
 assert.equal(state.tasks.find(x=>x.id==='s1').courseId,'course1');
});
test('existing opportunities, FE link, attachments and saved project records remain untouched by reinitialization',()=>{
 const {api,state}=boot(),snapshot=JSON.stringify({tasks:state.tasks,opportunities:state.opportunities});
 api.init();api.init();
 assert.equal(JSON.stringify({tasks:state.tasks,opportunities:state.opportunities}),snapshot);
 assert.equal(state.settings.professionalLinks.feHub,'https://example.com/fe');
 assert.equal(state.tasks[0].attachments[0].id,'a1');
 assert.equal(state.opportunities[0].attachments[0].id,'doc1');
});
test('color preferences validate custom hex and retain all independent card color controls',()=>{
 const {state,api}=boot();
 state.settings.careerWork={accent:'#155899',cardColor:'#c0ffee',projectCardColor:'#aabbcc',guideCardColor:'#101112',taskColor:'#bacaef',surface:'#fafafa',visibleTabs:['guides','work'],tabOrder:['guides','work','overview']};
 const a=api.appearance();assert.equal(a.accent,'#155899');assert.equal(a.cardColor,'#c0ffee');
 assert.equal(a.projectCardColor,'#aabbcc');assert.equal(a.guideCardColor,'#101112');
 assert.equal(a.taskColor,'#bacaef');assert.equal(a.surface,'#fafafa');
 assert.equal(a.visibleTabs.length,2);assert.equal(a.tabOrder.includes('overview'),true);
 state.settings.careerWork.accent='invalid';assert.equal(api.appearance().accent,state.settings.appearance?.accent||'#505D68');
});
test('appearance panel supports accent, surface, project, guide and task colors, density, tab visibility and tab ordering',()=>{
 for(const name of['accent','surface','cardColor','projectCardColor','guideCardColor','taskColor','defaultProjectColor','density','projectView','taskView','taskGroup','opportunityView','tabOrder','visibleTabs']){
  assert.ok(js.includes(name),'missing customization: '+name);
 }
 assert.match(js,/function appearancePanel\(/);
 assert.match(js,/data-cw-setting-flag/);assert.match(js,/data-cw-setting-tab/);
 assert.match(js,/state\.settings\.careerWork=next;persist/);
 assert.match(css,/--lhcw-accent/);assert.match(css,/--lhcw-project-card/);
 assert.match(css,/--lhcw-guide-card/);assert.match(css,/data-density=compact/);
});
test('all editors are right-side overlays, preserve source records, and protect pending changes',()=>{
 assert.match(js,/function openPanel\(kind,id=null,defaults=\{\}\)/);
 assert.match(js,/role="dialog" aria-modal="true"/);
 assert.match(js,/if\(unsaved&&!confirm\('Discard unsaved changes\?'\)\)return/);
 assert.match(js,/if\(isNew\)arr\.push\(obj\);else/);
 assert.match(js,/arr\[i\]=\{\.\.\.arr\[i\],\.\.\.obj\}/);
 assert.match(css,/#lhcw-drawer \.lhcw-editor/);
 assert.match(css,/width:min\(520px,100vw\)/);
});
test('Guide processes support repeatable ordered steps, checks, links, project relationships and screenshots',()=>{
 assert.match(js,/data-cw-list="steps"/);
 assert.match(js,/obj\.steps=\(root\.querySelector/);
 assert.match(js,/obj\.projectIds=\[\.\.\.root\.querySelectorAll/);
 assert.match(js,/checks/);assert.match(js,/software/);
 assert.match(js,/data-cw-upload/);
 assert.match(js,/\/api\/files\/upload/);
 assert.match(js,/ownerKind','career-'/);
 assert.match(js,/25\*1024\*1024/);
});
test('Today and Calendar use original state.tasks without a second work-task list',()=>{
 assert.match(js,/const existingTasks=\(\)=>state\.tasks\.filter/);
 assert.doesNotMatch(js,/state\.workTasks\s*=/);
 assert.doesNotMatch(js,/state\.tasks=\[/);
 assert.match(js,/obj\.spaceId='professional'/);
 assert.match(js,/obj\.guideIds=/);
});
test('source files and service worker precache match',()=>{
 for(const name of['/career-work-v649.css?v=649','/career-work-v650.js?v=771']){
  assert.ok(html.includes(name));assert.ok(sw.includes(name));
 }
 assert.ok(html.indexOf('/career-work-v650.js?v=771')>html.indexOf('/kitchen-figma-v647.js?v=737'));
 assert.match(sw,/life-hub-organizations-illustrated-v663/);
});

test('Approved landing displays imported records without replacing IDs, links, or attachments',()=>{
 const {state,body,context}=boot('spaces');
 state.workProjects.push({id:'import-p',name:'Imported project',status:'Active',link:'https://example.com/project',attachments:[{key:'attachments/project/a'}]});
 state.tasks[0].projectId='import-p';
 state.workGuides.push({id:'import-g',title:'Imported guide',projectIds:['import-p']});
 state.workMilestones.push({id:'import-m',title:'Professional milestone',progress:35});
 const before=JSON.stringify([state.workProjects,state.workGuides,state.workMilestones,state.tasks,state.opportunities]);
 context.window.renderProfessional();context.window.renderProfessional();
 for(const phrase of ['Imported project','Imported guide','Professional milestone','35%'])assert.ok(body.innerHTML.includes(phrase),phrase);
 assert.match(body.innerHTML,/data-cw-project="import-p"/);
 assert.match(body.innerHTML,/lh804-career-overview/);
 assert.equal(JSON.stringify([state.workProjects,state.workGuides,state.workMilestones,state.tasks,state.opportunities]),before);
});

test('Career only renders career applications and awards, leaving scholarship records intact',()=>{
 const {state,body,context,api}=boot('spaces');
 state.opportunities.push({id:'sch',name:'Academic Scholarship',type:'Other',status:'Saved'},{id:'fell',name:'Academic fellowship',type:'Fellowship',status:'Saved'},{id:'aw',name:'Engineering leadership award',type:'Award',status:'Saved'},{id:'generic',name:'Old academic entry',type:'Opportunity',status:'Saved'});
 const before=JSON.stringify(state.opportunities);
 context.window.renderProfessional();
 assert.doesNotMatch(body.innerHTML,/Engineering leadership award|Academic Scholarship|Academic fellowship|Old academic entry/,'application names must not leak into the overview');
 assert.match(body.innerHTML,/data-cw-tab="opportunities"/,'dedicated opportunities tab remains available');
 assert.equal(api.careerOpportunity(state.opportunities.find(o=>o.id==='sch')),false);
 assert.equal(api.careerOpportunity(state.opportunities.find(o=>o.id==='aw')),true);
 assert.equal(JSON.stringify(state.opportunities),before);
});
