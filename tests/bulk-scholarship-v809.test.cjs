'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),B=require('../public/bulk-model-v800.js');
const opportunity={kind:'opportunity',id:'sch',name:'Scholarship',status:'Saved',deadline:'2027-01-01',priority:'Should',attachments:[{id:'keep'}]};
test('scholarship bulk edits use opportunity fields and do not replace application records',()=>{
 for(const [action,opt,expected] of [['status',{status:'Submitted'},{status:'Submitted'}],['deadline',{date:'2027-02-01'},{deadline:'2027-02-01'}],['priority',{priority:'Must'},{priority:'Must'}]]){
  const r=B.review([opportunity],action,opt);assert.equal(r.skipped.length,0);assert.deepEqual(r.changes[0].patch,expected);assert.equal(r.changes[0].key,'opportunity:sch');
 }
 const r=B.review([opportunity],'archive',{}, {stamp:'2026-12-15T00:00:00Z'});assert.equal(r.changes[0].patch.scholarshipArchived,true);assert.equal(r.changes[0].delete,false);assert.equal(r.changes[0].patch.status,undefined);assert.equal(opportunity.status,'Saved');assert.equal(opportunity.attachments[0].id,'keep');
 for(const action of ['delete','move','reschedule','restore'])assert.equal(B.review([opportunity],action,{}).changes.length,0);
 assert.equal(B.review([{...opportunity,scholarshipArchived:true}],'status',{status:'Submitted'}).changes.length,0);
});
