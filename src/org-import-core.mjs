/* Life Hub Organizations Import & Autofill: pure import safety and matching. */
export const CATEGORIES=['task','meeting','initiative','legislation','decision'];
export const TYPES=['Agenda','Docket','Meeting Minutes','Meeting Notes','Committee Report','Legislation','Planning Document','General Reference','Other'];
const str=(v,n=4000)=>String(v??'').trim().slice(0,n);
const arr=v=>Array.isArray(v)?v:[];
export const norm=v=>str(v,200000).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
export const verifiedExcerpt=(text,quote)=>{const a=norm(text),b=norm(quote);return b.length>=18&&a.includes(b)};
export const collectionFor=c=>({task:'orgTasks',meeting:'events',initiative:'orgInitiatives',legislation:'orgLegislation',decision:'orgNotes'})[c]||null;
const id=()=> 'li-'+crypto.randomUUID();
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||''))?v:'';
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const rows=(s,c,o)=>arr(s[collectionFor(c)]).filter(r=>String(r.orgId)===String(o));
export function detectMatch(state,orgId,r){
 const candidates=rows(state,r.category,orgId);let best=null,score=0;
 const title=norm(r.title),number=norm(r.identifier);
 for(const a of candidates){
  const current=norm(a.title);let weight=0;
  // A recurring meeting with the same title on a different date is NOT the same event.
  if(r.category==='meeting'&&r.date&&a.date&&r.date!==a.date)continue;
  if(number&&norm(a.identifier)===number)weight=1;
  else if(title&&title===current)weight=.94;
  else if(title.length>19&&current.length>19&&(title.includes(current)||current.includes(title)))weight=.77;
  if(r.category==='meeting'){
   if(r.date&&a.date===r.date&&title&&title===current)weight=1;
   else if(!r.date||!a.date)weight=Math.min(weight,.78);
  }
  if(weight>score){best=a;score=weight}
 }
 return score>=.77?{id:best.id,score,ambiguous:score<.92}:null;
}
function sourceSection(text,quote){
 const words=norm(quote).slice(0,40);if(!words)return '';
 const source=String(text||''),at=source.toLowerCase().indexOf(String(quote||'').slice(0,25).toLowerCase());
 const before=source.slice(0,Math.max(0,at));
 const markers=before.match(/(?:^|\n)\s*(?:#{1,4}\s+.{3,80}|\[page\s+\d+\]|page\s+\d+\s*[:\-])/gim);
 return (markers?.at(-1)||'').trim().replace(/^#+\s*/,'').slice(0,90);
}
export function annotateFindings(result,text,state,orgId,docId){
 const seen=new Set(),out=[];
 for(const raw of arr(result?.findings).slice(0,70)){
  const category=str(raw?.category,30).toLowerCase(),title=str(raw?.title,240);
  if(!CATEGORIES.includes(category)||!title)continue;
  const key=category+'|'+norm(title);if(seen.has(key))continue;seen.add(key);
  const quote=str(raw.sourceQuote,500),evidenceVerified=verifiedExcerpt(text,quote);
  const match=detectMatch(state,orgId,{...raw,category,title});
  const hasOwner=!!str(raw.assignee,180);
  const requiresIndividual=!evidenceVerified||!!match||(category==='task'&&!hasOwner)||['legislation','decision','meeting'].includes(category);
  out.push({
   id:id(),category,title,description:str(raw.description,3500),
   assignee:str(raw.assignee,180),dueDate:date(raw.dueDate),date:date(raw.date),
   time:str(raw.time,20),location:str(raw.location,200),initiativeId:str(raw.initiativeId,150),
   identifier:str(raw.identifier,120),committee:str(raw.committee,200),sponsor:str(raw.sponsor,200),
   status:str(raw.status,80),milestone:str(raw.milestone,250),
   sourceQuote:quote,sourceSection:evidenceVerified?sourceSection(text,quote):'',evidenceVerified,
   match:match?{id:match.id,score:match.score}:null,requiresIndividual,
   clarification:!evidenceVerified?'Source excerpt not found':category==='task'&&!hasOwner?'Assignee unclear':match?.ambiguous?'Possible existing match':requiresIndividual?'Individual approval required':'',
   documentId:docId
  });
 }
 return out;
}
const correctionFields={task:['title','description','assignee','dueDate','initiativeId'],meeting:['title','description','date','time','location','initiativeId'],initiative:['title','description','milestone','targetDate'],legislation:['title','identifier','committee','status','sponsor'],decision:['title','description','status','meetingId']};
export function validateSelection(f,choice,source){
 if(choice?.decision!=='approve')return null;
 if(!verifiedExcerpt(source,f.sourceQuote))throw Error('Source excerpt could not be verified for an approved suggestion.');
 if(f.requiresIndividual&&choice.reviewed!==true)throw Error('Review uncertain and consequential suggestions individually before approving.');
 const corrected={...f},ov=choice.overrides||{};
 if(typeof ov!=='object'||Array.isArray(ov))throw Error('Invalid suggested corrections.');
 for(const [key,value] of Object.entries(ov)){
  if(!correctionFields[f.category]?.includes(key))throw Error('Unsupported correction '+key);
  corrected[key]=str(value,key==='description'?3500:250);
 }
 if(!corrected.title)throw Error('An approved record needs a title.');
 if(corrected.date&&!date(corrected.date))throw Error('Invalid date.');
 if(corrected.dueDate&&!date(corrected.dueDate))throw Error('Invalid due date.');
 if(f.category==='legislation'&&['Passed','Approved','Adopted'].includes(corrected.status)&&(!/\b(passed|approved|adopted|carried)\b/i.test(f.sourceQuote)||/\b(not passed|did not pass|failed to pass|vote postponed)\b/i.test(f.sourceQuote)))throw Error('The source does not confirm that legislative outcome.');
 return corrected;
}
const reference=(r,doc,f)=>{const current=arr(r.importReferences);if(!current.some(x=>x.documentId===doc.id&&x.findingId===f.id))r.importReferences=[...current,{documentId:doc.id,findingId:f.id,sourceSection:f.sourceSection||''}];};
const append=(old,val,docId)=>{const copy=str(val,3500);if(!copy)return old||'';const tagged='[Imported '+docId+'] '+copy;return String(old||'').includes(tagged)?old:(old?old+'\n\n':'')+tagged;};
export function makeRecord(category,d,orgId,doc){
 const common={id:id(),orgId,sourceDocumentId:doc.id,importReferences:[{documentId:doc.id,findingId:d.id,sourceSection:d.sourceSection||''}]};
 if(category==='task')return {...common,title:d.title,status:'Not Started',priority:'Should',assignee:d.assignee||'Unassigned',date:d.dueDate||'',time:'',notes:d.description||'',initiativeId:d.initiativeId||'',checklist:[]};
 if(category==='meeting')return {...common,title:d.title,spaceId:'organizations',date:d.date||'',start:d.time||'',end:'',location:d.location||'',agenda:d.description||'',notes:'',decisions:'',initiativeId:d.initiativeId||'',importDocumentIds:[doc.id]};
 if(category==='initiative')return {...common,title:d.title,status:'Planning',description:d.description||'',nextMilestone:d.milestone||'',targetDate:d.targetDate||'',notes:'',createdAt:new Date().toISOString()};
 if(category==='legislation')return {...common,title:d.title,identifier:d.identifier||'',committee:d.committee||'',sponsor:d.sponsor||'',status:d.status||'Unconfirmed',kind:'Legislation',sourceQuote:d.sourceQuote,createdAt:new Date().toISOString()};
 if(category==='decision')return {...common,title:d.title,type:'Decision Record',body:d.description+'\n\nSource: '+(d.sourceSection||doc.filename),eventId:d.meetingId||'',initiativeId:'',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
 throw Error('Unsupported extracted record.');
}
export function prepareApply(state,orgId,doc,review){
 const next=JSON.parse(JSON.stringify(state)),ops=[],pending=[],counts={created:0,updated:0,notApplied:0};let selected=0;
 if(!arr(next.orgs).some(x=>String(x.id)===String(orgId)))throw Error('Unknown organization.');
 for(const f of arr(doc.findings)){
  const decision=review?.[f.id];
  if(decision?.decision!=='approve'){pending.push(f.id);continue}
  const d=validateSelection(f,decision,doc.sourceText||'');selected++;
  const collection=collectionFor(f.category);
  if(!collection)throw Error('Unsupported record type');
  next[collection]=arr(next[collection]);
  const records=next[collection],matchId=decision.matchId===null?'':str(decision.matchId,150)||f.match?.id||'';
  const ix=matchId?records.findIndex(x=>String(x.id)===matchId&&String(x.orgId)===String(orgId)):-1;
  if(matchId&&ix<0)throw Error('Matching record is unavailable or outside the organization.');
  if(d.initiativeId&&!arr(next.orgInitiatives).some(x=>String(x.id)===String(d.initiativeId)&&String(x.orgId)===String(orgId)))throw Error('Linked initiative belongs to another organization.');
  if(ix>=0){
   const rec=records[ix],before=JSON.parse(JSON.stringify(rec));
   if(f.category==='task'){if(d.dueDate)rec.date=d.dueDate;if(d.assignee)rec.assignee=d.assignee;if(d.description)rec.notes=append(rec.notes,d.description,doc.id);}
   if(f.category==='meeting'){if(d.date&&!rec.date)rec.date=d.date;if(d.time&&!rec.start)rec.start=d.time;if(d.location&&!rec.location)rec.location=d.location;if(d.description)rec.agenda=append(rec.agenda,d.description,doc.id);rec.importDocumentIds=[...new Set([...arr(rec.importDocumentIds),doc.id])];}
   if(f.category==='initiative'){if(d.milestone)rec.nextMilestone=d.milestone;if(d.description)rec.notes=append(rec.notes,d.description,doc.id);}
   if(f.category==='legislation'){if(d.status&&d.status!==rec.status)rec.status=d.status;if(d.committee)rec.committee=d.committee;if(d.sponsor)rec.sponsor=d.sponsor;}
   if(f.category==='decision')rec.body=append(rec.body,d.description||d.title,doc.id);
   reference(rec,doc,f);
   if(!equal(before,rec)){ops.push({kind:'updated',collection,id:rec.id,before,after:JSON.parse(JSON.stringify(rec))});counts.updated++;}
  }else{
   const rec=makeRecord(f.category,d,orgId,doc);records.push(rec);
   ops.push({kind:'created',collection,id:rec.id,before:null,after:JSON.parse(JSON.stringify(rec))});counts.created++;
   if(f.category==='legislation'){const o=next.orgs.find(x=>String(x.id)===String(orgId));if(!o.legislationEnabled){const before=JSON.parse(JSON.stringify(o));o.legislationEnabled=true;ops.push({kind:'updated',collection:'orgs',id:o.id,before,after:JSON.parse(JSON.stringify(o))});}}
  }
 }
 if(!selected)throw Error('Select at least one finding to apply.');
 counts.notApplied=pending.length;next.updatedAt=new Date().toISOString();
 return {state:next,operations:ops,counts,pending,appliedCount:selected};
}
export function prepareUndo(state,orgId,audit,requested){
 const next=JSON.parse(JSON.stringify(state)),done=new Set(arr(audit.undone)),ops=arr(audit.operations),allowed=requested?new Set(requested.map(Number)):null,undone=[],skipped=[];
 for(let i=ops.length-1;i>=0;i--){
  if(done.has(i)||(allowed&&!allowed.has(i)))continue;
  const op=ops[i],records=arr(next[op.collection]),at=records.findIndex(x=>String(x.id)===String(op.id)&&String(x.orgId||x.id)===String(orgId));
  if(at<0){skipped.push({index:i,reason:'Record no longer exists'});continue}
  if(!equal(records[at],op.after)){skipped.push({index:i,reason:'Record changed after import'});continue}
  if(op.kind==='created'&&op.collection==='orgInitiatives'){
   const linked=arr(next.orgTasks).some(t=>t.initiativeId===op.id&&!ops.some((k,j)=>k.kind==='created'&&k.id===t.id&&k.collection==='orgTasks'&&!done.has(j)));
   if(linked){skipped.push({index:i,reason:'Initiative has newer linked tasks'});continue}
  }
  if(op.kind==='created')records.splice(at,1);else records[at]=JSON.parse(JSON.stringify(op.before));
  next[op.collection]=records;done.add(i);undone.push(i);
 }
 if(undone.length)next.updatedAt=new Date().toISOString();
 return {state:next,undone,skipped,undoneIndices:[...done].sort((a,b)=>a-b)};
}
