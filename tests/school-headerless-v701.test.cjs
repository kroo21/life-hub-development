'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'../public');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'school-figma-integration.css'),'utf8');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
function functionCode(start,end){
  const a=html.indexOf(start),b=html.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a,'Required app function not found: '+start);
  return html.slice(a,b);
}
const renderCode=functionCode('function renderSpaces(){','function spaceActions(');
const actionsCode=functionCode('function spaceActions(','function renderSpaceBody(');
function execute(spaceId,tab){
  const main={innerHTML:''},back={onclick:null};
  const app={
    selectedSpace:spaceId,
    schoolView:tab,
    state:{spaces:[
      {id:'school',name:'School',icon:'🎓',desc:'Classes, assignments, notes, grades & scholarships',visible:true},
      {id:'organizations',name:'Organizations',icon:'🏛️',desc:'Leadership',visible:true}
    ],settings:{layout:{spaceLayout:'grid'}}},
    $:s=>s==='#main'?main:s==='#backSpaces'?back:undefined,
    $$:()=>[],
    esc:s=>String(s),
    topbar:(title,sub,actions)=>'<div class="topbar"><h1>'+title+'</h1><p>'+sub+'</p>'+actions+'</div>',
    renderSpaceBody:()=>{},
    save:()=>{},
    renderSpaces:()=>{},
    homeSpaceSummary:()=>'',stateName:''
  };
  vm.runInNewContext(renderCode+'\n'+actionsCode+'\nrenderSpaces();',app);
  return {html:main.innerHTML,back};
}
test('All School tabs omit the global School topbar',()=>{
 for(const tab of ['overview','courses','flow','grades','library','scholarships','plan','degree']){
   const view=execute('school',tab);
   assert.doesNotMatch(view.html,/class="topbar"/,tab+' still contains the shared gradient header');
   assert.match(view.html,/class="row schoolSpaceToolbar"/);
   assert.match(view.html,/id="spaceBody"/);
   assert.match(view.html,/id="backSpaces"/);
   assert.equal(typeof view.back.onclick,'function','All Spaces navigation must remain clickable');
 }
});
test('Add Class and Add Task controls remain available outside the old banner',()=>{
 const view=execute('school','overview');
 assert.match(view.html,/class="schoolSpaceQuickActions"/);
 assert.match(view.html,/data-add-class/);
 assert.match(view.html,/data-add-task="school"/);
 assert.match(view.html,/\+ Class/);
 assert.match(view.html,/\+ Task/);
});
test('Other Spaces continue to use their existing topbars',()=>{
 const view=execute('organizations','overview');
 assert.match(view.html,/class="topbar"/);
 assert.doesNotMatch(view.html,/schoolSpaceQuickActions/);
 assert.match(view.html,/data-add-org/);
});
test('The School customization and course-specific headers are preserved',()=>{
 const school=fs.readFileSync(path.join(root,'school-figma-integration.js'),'utf8');
 assert.match(school,/className='v630-titlebar'/);
 assert.match(school,/class="v630-customize"/);
 assert.match(school,/v630-course-theme/);
 assert.match(html,/class="courseHeaderCoverV522\$\{/);
});
test('Responsive quick actions and versioned stylesheet are deployed together',()=>{
 assert.match(css,/#main \.schoolSpaceToolbar/);
 assert.match(css,/#main \.schoolSpaceQuickActions/);
 assert.match(css,/@media\(max-width:600px\)/);
 assert.match(html,/school-figma-integration\.css\?v=780/);
 assert.match(sw,/school-figma-integration\.css\?v=780/);
 assert.match(sw,/school-bannerless-v701/);
});
