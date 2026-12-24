'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');

function source(from,to){
  const start=html.indexOf(from);
  assert.ok(start>=0,'Missing start '+from);
  const end=html.indexOf(to,start+from.length);
  assert.ok(end>start,'Missing end '+to);
  return html.slice(start,end);
}
function makeCourse(){return {id:'course-1',code:'CIEG 464',name:'Engineering Project Management',gradeCategories:[]};}
function makeTask(){return {id:'task-1',title:'Example project estimate',courseId:'course-1',spaceId:'school',status:'Not Started',date:'2026-11-03',pointsPossible:'',pointsEarned:''};}
function gradeDomHarness(taskRecords){
  const c=makeCourse();
  const dom=Object.create(null);
  const selectors=['#schoolDetail','#v540-search','#v540-filter','#v540-count','#v540-back','#v540-settings','#v540-import','#v540-review-pdf','#v540-add-grade','#v540-weights'];
  for(const name of selectors)dom[name]={value:'',innerHTML:'',textContent:'',onclick:null,oninput:null,onchange:null};
  dom['#v540-filter'].value='all';
  const edit={dataset:{v540Edit:'task-1'},onclick:null},move={dataset:{v540Move:'task-1'},onclick:null};
  const sent=[],opened=[],edits=[],moves=[];
  const ctx={
    window:{LifeHubGradePdfImporter:{open:id=>opened.push(id)}},
    state:{courses:[c],tasks:taskRecords},
    schoolTab:'grades',v540Course:null,v540Search:'',v540Status:'all',
    LifeHubGradeEngine:{calculate:()=>({stats:[],unmatched:[],current:null,unweighted:null,matchedCount:0,usedWeight:0})},
    v540HasScore:()=>false,v540DateLabel:v=>String(v||''),v540ScoreLabel:()=>'',esc:v=>String(v??''),
    $:key=>dom[key]||null,
    $$:key=>key==='[data-v540-edit]'?[edit]:key==='[data-v540-move]'?[move]:[],
    openEditor:(...args)=>edits.push(args),v540MoveTaskToCourse:(...args)=>moves.push(args),
    editGradeWeights:()=>{},renderSchool:()=>{},toast:()=>{},alert:message=>sent.push(message)
  };
  const snippet=source('function v540LaunchGradePdf(','const v540PrevSchoolDetail=renderSchoolDetail;');
  vm.runInNewContext(snippet+'\nthis.gradeRender=v540RenderGrades;',ctx,{timeout:2000});
  return {ctx,c,dom,edit,move,opened,sent,edits,moves};
}

test('main and secondary import buttons open the original importer, even when the course has no assignments',()=>{
  const x=gradeDomHarness([]);
  assert.doesNotThrow(()=>x.ctx.gradeRender(x.c));
  assert.equal(typeof x.dom['#v540-import'].onclick,'function');
  assert.equal(typeof x.dom['#v540-review-pdf'].onclick,'function');
  x.dom['#v540-import'].onclick();
  x.dom['#v540-review-pdf'].onclick();
  assert.deepEqual(x.opened,['course-1','course-1']);
  assert.match(x.dom['#schoolDetail'].innerHTML,/v540-score-ring/);
  assert.match(x.dom['#schoolDetail'].innerHTML,/Import Canvas PDF/);
});
test('Edit and Move class handlers attach without interrupting later Import button listeners',()=>{
  const x=gradeDomHarness([makeTask()]);
  x.ctx.gradeRender(x.c);
  assert.equal(typeof x.edit.onclick,'function');
  assert.equal(typeof x.move.onclick,'function');
  x.edit.onclick();x.move.onclick();x.dom['#v540-import'].onclick();
  assert.deepEqual(x.edits,[['task','task-1']]);
  assert.deepEqual(x.moves,[['task-1','course-1']]);
  assert.deepEqual(x.opened,['course-1']);
  assert.doesNotMatch(source('function v540RenderGrades(','const v540PrevSchoolDetail=renderSchoolDetail;'),/(?<!\$)\$\('\[data-v540-(?:edit|move)\]'\)\.forEach/);
});
test('Both button paths show a useful error when importer is unavailable; never silently fail',()=>{
  const x=gradeDomHarness([]);
  x.ctx.window.LifeHubGradePdfImporter=null;
  x.ctx.gradeRender(x.c);
  x.dom['#v540-import'].onclick();
  assert.equal(x.sent.length,1);
  assert.match(x.sent[0],/importer is unavailable/i);
  assert.match(x.sent[0],/grades have not changed/i);
});
test('original importer has the expected modal, course validation, upload control and manual entry',()=>{
  const t=makeTask(),c=makeCourse(),opened=[],stubs=Object.create(null);
  stubs['#gradePdfPreview']={innerHTML:'',insertAdjacentHTML(where,markup){this.lastMarkup=markup}};
  stubs['#gradePdfBack']={classList:{add:name=>opened.push(name)}};
  stubs['#gradePdfStatus']={textContent:''};
  stubs['#lhManualPreview']={onclick:null};
  const ctx={state:{courses:[c],tasks:[t]},$:(id)=>stubs[id]||null,esc:value=>String(value||''),gradeImportCtx:null,manualGradeEntry:()=>{},alert:()=>{}};
  vm.runInNewContext(source('function openGradePdf(','function gradeKey(')+'\nthis.openModal=openGradePdf;',ctx,{timeout:2000});
  ctx.openModal(c.id);
  assert.deepEqual(opened,['show']);
  assert.match(stubs['#gradePdfStatus'].textContent,/review only/i);
  assert.match(stubs['#gradePdfPreview'].lastMarkup,/lhManualGradeTask/);
  assert.equal(typeof stubs['#lhManualPreview'].onclick,'function');
  assert.equal(ctx.gradeImportCtx.courseId,c.id);
  assert.match(html,/window\.LifeHubGradePdfImporter=\{open:openGradePdf\}/);
});
test('PDF reader is in the importers own script scope and reuses existing cached PDF library',async()=>{
  const cache={getDocument:()=>({})};
  const ctx={window:{__lifeHubPdfJs:cache}};
  vm.runInNewContext(source('async function loadGradePdfJs(','async function parseGradePdf(')+'\nthis.gradeLoader=loadGradePdfJs;',ctx,{timeout:2000});
  assert.equal(await ctx.gradeLoader(),cache);
  const gradeScript=html.lastIndexOf('<script>',html.indexOf('function parseGradePdf('));
  const syllScript=html.lastIndexOf('<script id="v529NotificationsAndSyllabus">',html.indexOf('function v529LoadPdfJs('));
  assert.ok(gradeScript>=0&&syllScript>=0&&gradeScript!==syllScript,'importer and syllabus helpers are in different scripts');
  assert.match(source('async function parseGradePdf(','function canvasGradeCategory('),/await loadGradePdfJs\(\)/);
  assert.doesNotMatch(source('async function parseGradePdf(','function canvasGradeCategory('),/await v529LoadPdfJs\(\)/);
});
test('Parsing a synthetic PDF previews rows and never writes grades without confirmation',async()=>{
  const status={textContent:''},preview={innerHTML:''},rowsSeen=[],textSeen=[];
  const mockPDF={getDocument:()=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:[{str:'Homework 1',transform:[1,0,0,1,23,610]},{str:'9 / 10',transform:[1,0,0,1,155,610]}]})})})})};
  const ctx={
    gradeImportCtx:{rows:[]},
    $:id=>id==='#gradePdfStatus'?status:id==='#gradePdfPreview'?preview:null,
    loadGradePdfJs:async()=>mockPDF,
    parseCanvasGradeLayout:()=>({rows:[{title:'Homework 1',earned:9,possible:10}],pending:0,reportedTotal:90}),
    parseGradeText:()=>[],showGradeImportRows:rows=>rowsSeen.push(rows),showGradeTextReview:text=>textSeen.push(text),
    saved:0,save(){this.saved++}
  };
  vm.runInNewContext(source('async function parseGradePdf(','function canvasGradeCategory(')+'\nthis.parsePdf=parseGradePdf;',ctx,{timeout:2000});
  await ctx.parsePdf({arrayBuffer:async()=>new ArrayBuffer(8)});
  assert.equal(rowsSeen.length,1);
  assert.equal(rowsSeen[0][0].earned,9);
  assert.equal(rowsSeen[0][0].possible,10);
  assert.equal(textSeen.length,1);
  assert.match(status.textContent,/1 posted assignment score/);
  assert.equal(ctx.saved,0,'review-only PDF parse must not change grades');
});
test('The same PDF file can be retried after failure or cancel',()=>{
  assert.match(html,/picker\.value='';picker\.click\(\)/);
  assert.match(html,/e\.target\.value='';if\(f\)parseGradePdf\(f\)/);
});
