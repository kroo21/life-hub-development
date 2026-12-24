/* Grade import and course ownership regressions. Test data is synthetic. */
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');

function fn(name) {
  const start=html.indexOf('function '+name+'(');
  assert.ok(start>=0,'Missing '+name);
  // Function-expression extractor that ignores delimiters in strings/comments and templates.
  const begin=html.indexOf('{',start),endMarker=html.indexOf('\nfunction ',begin+1);
  return html.slice(start,endMarker<0?begin+10000:endMarker);
}
test('grade importer uses a scope-local cached PDF.js loader with multiple CDN fallbacks',()=>{
  assert.match(fn('parseGradePdf'),/const pdfjs=await loadGradePdfJs\(\)/);
  assert.match(fn('loadGradePdfJs'),/window\.__lifeHubPdfJs/);
  assert.match(fn('loadGradePdfJs'),/cdn\.jsdelivr\.net/);
  assert.match(fn('loadGradePdfJs'),/cdnjs\.cloudflare\.com/);
  assert.match(fn('loadGradePdfJs'),/unpkg\.com/);
  assert.match(fn('parseGradePdf'),/Nothing was imported/);
  assert.match(fn('openGradePdf'),/if\(!c\|\|!host\|\|!modal\|\|!status\)/);
});
test('both grade category save handlers iterate all selects rather than one or undefined helper',()=>{
  assert.doesNotMatch(html,/\$\$\$\('\[data-lh-grade-cat\]'\)/);
  assert.doesNotMatch(html,/(?<!\$)\$\('\[data-lh-grade-cat\]'\)\.forEach/);
  assert.equal([...html.matchAll(/\$\$\('\[data-lh-grade-cat\]'\)\.forEach/g)].length,2);
});
test('Canvas course mapping matches complete labels and rejects ambiguous candidates',()=>{
  const source=html.slice(html.indexOf('function canvasHasWholeTerm('),html.indexOf('function repairCanvasCourseAssignments(',html.indexOf('function canvasHasWholeTerm(')));
  const ctx={norm:v=>String(v||'').toLowerCase().trim(),firstUrl:()=>'',canvasCourseUrlKey:()=>'',state:{},};vm.createContext(ctx);
  vm.runInContext(source+'\nthis.match=bestCanvasCourseMatch;this.term=canvasHasWholeTerm;',ctx);
  const courses=[
    {id:'pm',code:'CIEG 331',name:'Project Management'},
    {id:'design',code:'CIEG 433',name:'Reinforced Concrete Design'},
    {id:'physics',code:'CIEG 33',name:'Example partial code'}
  ];
  const data={courses,settings:{integrations:{canvas:{courseMappings:{}}}}};
  assert.equal(ctx.term('CIEG 331 Construction Planning','CIEG 33'),false,'partial code must not match');
  assert.equal(ctx.match({title:'CIEG 433 beam schedule',location:'CIEG 433'},data).courseId,'design');
  assert.equal(ctx.match({title:'Project Management assignment',location:'Project Management'},data).courseId,'pm');
  assert.equal(ctx.match({title:'Generic assignment',location:'Project Management / Reinforced Concrete Design'},data).courseId,'','competing explicit course labels remain unassigned');
});
test('gradebook Move class requires destination selection and confirmation and never deletes task data',()=>{
 const src=html.slice(html.indexOf('function v540MoveTaskToCourse('),html.indexOf('function v540RenderGrades('));
 assert.match(src,/confirm\(/);
 assert.match(src,/task\.courseId=target\.id/);
 assert.match(src,/task\.spaceId='school'/);
 assert.match(src,/save\(\)/);
 assert.doesNotMatch(src,/\.splice\(|delete task|pointsEarned\s*=|checklist\s*=|attachments\s*=/);
 assert.match(html,/data-v540-move/);
});
test('grades remain review-only until original import approval and duplicate validation',()=>{
 assert.match(fn('commitGradeRows'),/if\(!confirm\(message\)\)return/);
 assert.match(fn('commitGradeRows'),/if\(r\.duplicate\)return alert/);
 assert.match(fn('commitGradeRows'),/if\(ids\.has\(task\.id\)\)return alert/);
});
