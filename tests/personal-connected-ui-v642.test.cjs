'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const dir=path.resolve(__dirname,'../public');
const engine=fs.readFileSync(path.join(dir,'personal-recurrence-v642.js'),'utf8');
const ui=fs.readFileSync(path.join(dir,'personal-connected-v642.js'),'utf8');
function create(){
  const bill={id:'bill',title:'Pay electricity bill',category:'Bills',dueDate:'2026-11-05',status:'Open',notes:'Persist',
    recurrenceRule:{enabled:true,interval:1,unit:'month',method:'fixed',anchorDate:'2026-11-05',anchorDay:5,
      showToday:true,askDetails:false},attachments:[{id:'attachment1',name:'Receipt.pdf'}]};
  const routine={id:'routine',title:'Morning reset',frequency:'Daily',nextDue:'2026-11-03',showToday:true};
  const state={settings:{personalAppearance:{accent:'#507e66',personalOrder:['goals','week','routines','projects']}},
    personalAdmin:[bill],routines:[routine],tasks:[],goals:[],personalProjects:[],personalLists:[]};
  let saves=0;
  const ctx={window:{LifeHubPersonalV641:{render:()=>{}}},state,renderPersonal:()=>{},
    personalTab:'routines',selectedSpace:'personal',view:'home',
    document:{getElementById:()=>null},Date,Math,Number,Set,Array,String,Error,Intl,console,
    save:()=>{saves++},toast:()=>{},alert:message=>{throw Error(message)},confirm:()=>true};
  vm.createContext(ctx);
  vm.runInContext(engine,ctx,{timeout:3000});
  vm.runInContext(ui,ctx,{timeout:3000});
  return {ctx,state,api:ctx.window.LifeHubPersonalV642,get saves(){return saves}};
}
test('Combined Personal view reads two original item types without copying or mutating them',()=>{
 const x=create(),before=JSON.stringify(x.state);
 const markup=x.api.renderRecurring();
 assert.ok(markup.includes('Habits & Routines'));
 assert.ok(markup.includes('Recurring Life Admin'));
 assert.ok(markup.includes('Morning reset'));
 assert.ok(markup.includes('Pay electricity bill'));
 assert.ok(markup.includes('Recently Completed'));
 assert.equal(JSON.stringify(x.state),before);
 assert.equal(x.state.routines.length,1);
 assert.equal(x.state.personalAdmin.length,1);
});
test('One-click habit completion advances exactly one original record and records recent history',()=>{
 const x=create(),oldId=x.state.routines[0].id;
 x.api.complete('routine',oldId);
 assert.equal(x.saves,1);
 assert.equal(x.state.routines.length,1);
 assert.equal(x.state.routines[0].id,oldId);
 assert.equal(x.state.routines[0].occurrenceHistory.length,1);
 assert.ok(x.api.renderRecurring().includes('Morning reset'));
});
test('Life Admin with completion confirmation turned off can complete immediately, preserving attachments',()=>{
 const x=create(),original=x.state.personalAdmin[0].attachments[0].id;
 x.api.complete('personalAdmin','bill');
 assert.equal(x.saves,1);
 assert.equal(x.state.personalAdmin.length,1);
 assert.equal(x.state.personalAdmin[0].attachments[0].id,original);
 assert.equal(x.state.personalAdmin[0].occurrenceHistory.length,1);
 assert.equal(x.state.personalAdmin[0].dueDate,'2026-12-05');
});
test('Personal appearance respects saved accent and reordered dashboard sections',()=>{
 const x=create(),p=x.api.appearance();
 assert.equal(p.accent,'#507e66');
 assert.equal(JSON.stringify(p.personalOrder),JSON.stringify(['goals','week','routines','projects']));
 assert.equal(typeof x.api.openCustomizer,'function');
 assert.equal(typeof x.api.history,'function');
});
