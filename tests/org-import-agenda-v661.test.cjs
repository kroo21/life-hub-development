'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),load=p=>fs.readFileSync(path.join(root,p),'utf8');
const core=import('../src/org-import-core.mjs'),agenda=import('../src/org-import-agenda.mjs');
const original='# HUSA Senate General Body Meeting Agenda\nNovember 4, 2026\nLocation: Senate Chamber\n\n## Agenda\nI. Call to Order\nII. Roll Call and Attendance\nIII. Committee Reports and Updates\nIV. New Business: Campus Accessibility\nV. Adjournment\n';
const state=()=>({orgs:[{id:'senate',name:'HUSA Senate'}],orgTasks:[],orgInitiatives:[],events:[],orgLegislation:[],orgNotes:[]});
test('Meeting-only agenda creates a verified reviewable meeting, even with zero AI action findings',async()=>{
 const {buildAgendaReadout}=await agenda,{annotateFindings,prepareApply}=await core,s=state();
 const {readout,meetingFinding}=buildAgendaReadout({source:original,filename:'11_4_2026 GBM Agenda (1).pdf',documentType:'Agenda',meeting:{title:'HUSA Senate General Body Meeting',date:'2026-11-04',location:'Senate Chamber'},agendaItems:[],modelFindings:[]});
 assert.equal(readout.meeting.title,'HUSA Senate General Body Meeting');
 assert.equal(readout.meeting.date,'2026-11-04');
 assert.equal(readout.meeting.location,'Senate Chamber');
 assert.ok(readout.agendaItems.length>=4);
 assert.ok(meetingFinding.sourceQuote.includes('HUSA Senate'));
 assert.match(meetingFinding.description,/Agenda topics/);
 const findings=annotateFindings({findings:[meetingFinding]},original,s,'senate','doc1');
 assert.equal(findings.length,1);assert.equal(findings[0].evidenceVerified,true);
 assert.equal(findings[0].requiresIndividual,true);
 assert.throws(()=>prepareApply(s,'senate',{id:'doc1',filename:'agenda.pdf',sourceText:original,findings},{[findings[0].id]:{decision:'approve',reviewed:false}}),/Review/);
 const out=prepareApply(s,'senate',{id:'doc1',filename:'agenda.pdf',sourceText:original,findings},{[findings[0].id]:{decision:'approve',reviewed:true}});
 assert.equal(out.state.events.length,1);assert.equal(out.state.events[0].date,'2026-11-04');
 assert.match(out.state.events[0].agenda,/Planned meeting agenda/);
 assert.equal(s.events.length,0,'No live event changed until approved Apply');
});
test('Agenda topics do not become automatic tasks or fake decisions',async()=>{
 const {buildAgendaReadout}=await agenda;
 const read=buildAgendaReadout({source:original,filename:'GBM Agenda.pdf',documentType:'Agenda',meeting:{title:'HUSA Senate General Body Meeting'},modelFindings:[]});
 assert.equal(read.meetingFinding.category,'meeting');
 assert.equal(read.readout.agendaItems.length>0,true);
 assert.equal(read.meetingFinding.status,undefined);
 assert.equal(read.meetingFinding.assignee,undefined);
});
test('Filename does not create a date that is absent in the source',async()=>{
 const {buildAgendaReadout}=await agenda;
 const data=buildAgendaReadout({source:'# General Body Meeting Agenda\n- Call to Order and Attendance\n',filename:'11_4_2026_GBM_Agenda.pdf',documentType:'Agenda',meeting:{title:'General Body Meeting',date:'2026-11-04'},agendaItems:[]});
 assert.equal(data.readout.meeting.date,'');
});
test('A recurring meeting with a different explicit date is not matched to an earlier event',async()=>{
 const {detectMatch}=await core,s=state();s.events=[{id:'meeting-old',orgId:'senate',title:'HUSA Senate General Body Meeting',date:'2026-10-28'}];
 const different=detectMatch(s,'senate',{category:'meeting',title:'HUSA Senate General Body Meeting',date:'2026-11-04'});
 assert.equal(different,null);
 const same=detectMatch(s,'senate',{category:'meeting',title:'HUSA Senate General Body Meeting',date:'2026-10-28'});
 assert.equal(same.id,'meeting-old');
});
test('Missing or unverified AI agenda quotes are not promoted to source-backed topics',async()=>{
 const {buildAgendaReadout}=await agenda;
 const result=buildAgendaReadout({source:original,filename:'agenda.pdf',documentType:'Agenda',meeting:{title:'HUSA Senate General Body Meeting'},agendaItems:[{title:'Secret vote approved',sourceQuote:'We passed a secret vote by unanimous consent and everyone agreed.'}]});
 assert.equal(result.readout.agendaItems.some(x=>x.title==='Secret vote approved'),false);
});
test('Recognition and date parsing handle typical senate agenda date formats',async()=>{
 const {documentDates}=await agenda;
 assert.deepEqual(documentDates('November 4, 2026'),['2026-11-04']);
 assert.deepEqual(documentDates('11/04/2026'),['2026-11-04']);
 assert.deepEqual(documentDates('2026-11-04'),['2026-11-04']);
 assert.deepEqual(documentDates('A vote occurs 13/45/2026'),[]);
});
test('Review shows recognized meeting, agenda topics, source text and a retry action',()=>{
 const ui=load('public/organizations-import-v660.js');
 new vm.Script(ui);
 assert.match(ui,/function extractedReadout/);
 assert.match(ui,/Document text extracted/);
 assert.match(ui,/Recognized meeting/);
 assert.match(ui,/Agenda topics/);
 assert.match(ui,/Preview extracted source text/);
 assert.match(ui,/retry-extraction/);
 assert.match(ui,/Reprocess the saved document with Cloudflare Workers AI/);
 const api=load('src/org-import.mjs');
 assert.match(api,/buildAgendaReadout/);
 assert.match(api,/meetingFinding/);
 assert.match(api,/agendaItems:\{type:'array'/);
 assert.match(api,/Confirm resetting them before re-extraction/);
});
