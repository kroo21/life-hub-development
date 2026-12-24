/* Personal V6.4.2 contract tests.
 * Synthetic state only — no user data, network access or cloud writes.
 */
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'../public',p),'utf8');
const source=read('personal-recurrence-v642.js');
const shell=read('index.html'),sw=read('sw.js');
const editor=read('personal-universal-editor-v642.js');
const view=read('personal-connected-v642.js');
const css=read('personal-connected-v642.css');
function load(){
 const context={window:{},Date,Math,Number,Set,Array,String,Error,console};
 vm.createContext(context);vm.runInContext(source,context,{timeout:2500});
 return context.window.LifeHubRecurrence;
}
const bill=(due='2026-01-31')=>({id:'bill-1',title:'Electricity bill',category:'Bills',dueDate:due,status:'Open',
 recurrenceRule:{enabled:true,interval:1,unit:'month',method:'fixed',anchorDate:'2026-01-31',anchorDay:31,
   showToday:true,askDetails:true},notes:'Keep original metadata',attachments:[{id:'receipt-original'}]});
const habit=()=>({id:'h1',title:'Morning reset',nextDue:'2026-11-03',frequency:'Daily',
 showToday:true,lastDone:'',notes:'Original habit'});
test('monthly fixed schedule preserves the 31st after short months and leap years',()=>{
 const R=load(),i=bill(),a=R.apply(i,'personalAdmin','completed',{completedOn:'2026-01-28'}),
 b=R.apply(a.record,'personalAdmin','completed',{completedOn:'2026-02-25'});
 assert.equal(a.record.dueDate,'2026-02-28');assert.equal(b.record.dueDate,'2026-03-31');
 assert.equal(i.dueDate,'2026-01-31');assert.equal(i.attachments[0].id,'receipt-original');
 const leap={...i,dueDate:'2028-01-31',recurrenceRule:{...i.recurrenceRule,anchorDate:'2028-01-31'}};
 assert.equal(R.apply(leap,'personalAdmin','completed',{completedOn:'2028-01-31'}).record.dueDate,'2028-02-29');
});
test('completion-based next dates use completion date and not the original fixed anchor',()=>{
 const R=load(),item={...habit(),recurrenceRule:{enabled:true,interval:2,unit:'week',method:'after',
 anchorDate:'2026-11-03',showToday:true,askDetails:false}};
 const result=R.apply(item,'routine','completed',{completedOn:'2026-11-09'});
 assert.equal(result.record.nextDue,'2026-11-23');assert.equal(result.entry.scheduledDate,'2026-11-03');
});
test('strict legacy parsing never guesses ambiguous recurrence labels or mutates their records',()=>{
 const R=load(),old={id:'old',title:'Renew',recurrence:'Every 6 months',dueDate:'2026-11-03',notes:'unchanged'};
 const before=JSON.stringify(old);const r=R.ruleFor(old,'personalAdmin');
 assert.equal(r.interval,6);assert.equal(r.unit,'month');assert.equal(r.source,'legacy');
 assert.equal(JSON.stringify(old),before);
 assert.equal(R.ruleFor({recurrence:'Whenever necessary',dueDate:'2026-11-03'},'personalAdmin'),null);
 assert.equal(R.unresolved({recurrence:'Whenever necessary',dueDate:'2026-11-03'},'personalAdmin'),true);
 assert.equal(R.ruleFor({recurrenceRule:{enabled:false},recurrence:'Monthly',dueDate:'2026-11-03'},'personalAdmin'),null);
});
test('completing and skipping append occurrence history without duplicating master items',()=>{
 const R=load(),s={routines:[habit()],personalAdmin:[bill()]};
 const a=R.apply(s.routines[0],'routine','completed',{completedOn:'2026-11-03'});
 assert.equal(a.record.nextDue,'2026-11-04');
 assert.equal(a.record.occurrenceHistory.length,1);
 assert.equal(a.record.occurrenceHistory[0].outcome,'completed');
 const skipped=R.apply(a.record,'routine','skipped',{completedOn:'2026-11-04'});
 assert.equal(skipped.record.occurrenceHistory[1].outcome,'skipped');
 assert.equal(skipped.record.lastDone,'2026-11-03');
 assert.equal(s.routines.length,1,'no new master entity inserted');
 assert.equal(s.personalAdmin.length,1,'Life Admin original item remains');
});
test('undo restores latest previous due state and blocks undo of older linked occurrences',()=>{
 const R=load(),a=R.apply(bill(),'personalAdmin','completed',{completedOn:'2026-01-30'});
 const b=R.apply(a.record,'personalAdmin','completed',{completedOn:'2026-02-28'});
 assert.throws(()=>R.undo(b.record,'personalAdmin',a.entry.id),/newer occurrences/);
 const restored=R.undo(b.record,'personalAdmin',b.entry.id);
 assert.equal(restored.record.dueDate,'2026-02-28');
 assert.equal(restored.record.occurrenceHistory.length,1);
 assert.equal(restored.record.status,'Open');
});
test('recently completed is a seven-day per-occurrence view and excludes skips',()=>{
 const R=load(),a=R.apply(habit(),'routine','completed',{completedOn:'2026-11-03',completedAt:'2026-11-03T12:00:00.000Z'});
 const b=R.apply(a.record,'routine','skipped',{completedOn:'2026-11-04',completedAt:'2026-11-04T12:00:00.000Z'});
 const s={routines:[b.record],personalAdmin:[]};
 assert.equal(R.recent(s,'2026-11-04',7).length,1);
 assert.equal(R.recent(s,'2026-11-15',7).length,0);
 assert.equal(R.recurring(s).length,1);
});
test('Today and Calendar derive from the same original recurrence item and respect pause / visibility',()=>{
 const R=load(),s={routines:[habit()],personalAdmin:[{...bill('2026-11-03'),
 recurrenceRule:{...bill().recurrenceRule,anchorDate:'2026-11-03'}}]};
 const on=R.onDay(s,'2026-11-03');
 assert.equal(on.length,2);
 assert.deepEqual(Array.from(on,x=>x.kind).sort(),['personalAdmin','routine']);
 assert.equal(R.dueToday(s,'2026-11-03').length,2);
 s.personalAdmin[0].recurrenceRule.paused=true;
 assert.equal(R.onDay(s,'2026-11-03').length,1);
 s.routines[0].showToday=false;
 assert.equal(R.onDay(s,'2026-11-03').length,1,'Calendar continues to show a scheduled habit');
 assert.equal(R.dueToday(s,'2026-11-03').length,0,'Today honors its separate visibility setting');
});
test('shared source wiring uses existing cloud save and renders from the same recurrence API',()=>{
 assert.match(shell,/window\.LifeHubRecurrence\.apply\(item,'routine','completed'\)/);
 assert.match(shell,/window\.LifeHubRecurrence\.onDay\(state,dateStr\)/);
 assert.match(shell,/window\.LifeHubRecurrence\.dueToday\(state,today\)/);
 assert.match(shell,/kind==='routine'\|\|kind==='personalAdmin'/);
 assert.match(shell,/window\.LifeHubPersonalV642\?\.complete\('personalAdmin'/);
 assert.match(view,/Rec\.recurring\(state\)/);
 assert.match(view,/Rec\.recent\(state\)/);
 assert.match(view,/save\(\)/);
 assert.doesNotMatch(view,/state\.routines\.push\(.*state\.personalAdmin\.push/);
});
test('universal Personal editor preserves the original fields, attachments and form save',()=>{
 assert.match(editor,/const nativeOpen=openEditor/);
 assert.match(editor,/const value=nativeOpen\(kind,id,defaults\)/);
 assert.match(editor,/scroll\.appendChild\(fields\)/);
 assert.match(editor,/scroll\.appendChild\(files\)/);
 assert.match(editor,/obj\.recurrenceRule=\{/);
 assert.match(editor,/originalSubmit\.call\(this,e\)/);
 assert.match(editor,/Discard your unsaved changes/);
 assert.match(css,/#editorBack\.lhp-universal-editor\.show/);
 assert.match(css,/width:min\(520px,100vw\)/);
 assert.match(css,/@media\(max-width:650px\)/);
});
test('customization draft previews changes, saves via cloud-aware save(), and can reorder cards',()=>{
 assert.match(view,/let draft=appearance\(\)/);
 assert.match(view,/data-v642-save/);
 assert.match(view,/data-v642-reset/);
 assert.match(view,/data-v642-move/);
 assert.match(view,/draft\.personalOrder/);
 assert.match(view,/state\.settings\.personalAppearance=\{\.\.\.draft/);
 assert.match(view,/save\(\);closeDrawer\(\);renderPersonal\(\)/);
 assert.match(view,/draft\.accent=b\.value;updatePreview\(\)/);
});
test('all Personal v642 scripts stay pre-cached and hero illustration is removed',()=>{
 for(const name of ['personal-recurrence-v642.js','personal-universal-editor-v642.js','personal-connected-v642.js',
    'personal-connected-v642.css']){
   const version=name==='personal-universal-editor-v642.js'?720:name==='personal-connected-v642.css'?653:642;
   assert.ok(shell.includes('/'+name+'?v='+version),name+' missing from HTML');
   assert.ok(sw.includes('/'+name+'?v='+version),name+' missing from service worker');
 }
 assert.match(sw,/life-hub-organizations-illustrated-v663/);
 assert.ok(!read('personal-figma-v641.js').includes('/personal-hero-figma.svg'));
 assert.ok(!sw.includes('/personal-hero-figma.svg'));
 assert.match(css,/#spaceBody\.lhp-v642/);
 assert.match(shell,/task-editor-drawer\.js\?v=653/);
});


test('invalid calendar dates are rejected instead of normalizing silently',()=>{
 const R=load();
 assert.equal(R.validDate('2026-02-31'),false);
 assert.equal(R.validDate('2028-02-29'),true);
 assert.equal(R.validDate('2027-02-29'),false);
});
test('skipping an after-completion habit advances from the old scheduled date, not a fictitious completion',()=>{
 const R=load();
 const item={...habit(),recurrenceRule:{enabled:true,interval:1,unit:'week',method:'after',
   anchorDate:'2026-11-03',showToday:true}};
 const next=R.apply(item,'routine','skipped',{completedOn:'2026-11-10'});
 assert.equal(next.record.nextDue,'2026-11-10');
 assert.equal(next.record.lastDone,'');
 assert.equal(next.entry.outcome,'skipped');
});
