(function(){
'use strict';
const byId=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n};
const specs={
task:[['date','workDate','minutes','priority'],['Task details','spaceId','courseId','orgId','type','status','effort','time','semester','link'],['Personal notes','notes'],['Grade','gradeCategory','pointsEarned','pointsPossible']],
orgTask:[['date','time','priority','status'],['Task details','orgId','link'],['Notes','notes']],
event:[['date','start','end'],['Event details','spaceId','orgId','location','link'],['Description','notes']],
course:[['semester','credits','targetGrade','status'],['Course identity','code','professor','professorEmail'],['Class schedule','timeText','location','officeHours'],['Course materials','canvasUrl','resourceUrl']],
note:[['date','courseId'],['Note content','body'],['Note details','type','topic','examRelevant','reviewDate','link','spaceId']],
opportunity:[['deadline','amount','status','priority'],['Application details','organization','type','location','salary'],['Requirements & notes','notes'],['Application link','link','contact']],
org:[['role','type'],['Organization details','website','drive','group'],['Description','notes']],
recipe:[['servings','prepTime','rating'],['Ingredients','ingredients'],['Preparation instructions','instructions'],['Recipe details','category','subcategory','cuisine','creator','equipment','link','favorite','tried'],['Notes','notes']],
pantry:[['quantity','status'],['Inventory','name']],
shopping:[['quantity','done'],['Grocery details','name']],
book:[['currentPage','pages','status','rating'],['Book details','author','genre','format','started','finished','favorite','link','cover'],['Reading notes','review','learned']],
readingEntry:[['date','page'],['Note content','thought'],['Book details','bookId']],
content:[[],['Publishing details','title','status','platform','date','tags','link'],['Script & filming','script','filmingNotes','notes']],
goal:[['targetDate','progress'],['Progress','milestones','nextAction'],['Plan','why','notes'],['Goal details','area']],
personalAdmin:[['dueDate','status'],['Record details','category','recurrence','link'],['Requirements','notes']],
routine:[['nextDue','frequency','lastDone'],['Routine details','category','showToday'],['Notes','notes']],
personalProject:[['targetDate','progress','status'],['Next steps','nextAction'],['Project details','area'],['Notes','notes']],
personalList:[[],['List items','items'],['List details','category'],['Notes','notes']],
inbox:[[],['Capture','notes']]
};
const colors={task:'#5e8979',event:'#5e8979',course:'#a58065',note:'#5e8979',opportunity:'#7396bb',org:'#505D68',orgTask:'#505D68',recipe:'#72967d',pantry:'#72967d',shopping:'#72967d'};
const back=byId('editorBack');
if(typeof FIELD_DEFS!=='undefined'&&Array.isArray(FIELD_DEFS.content)&&!FIELD_DEFS.content.some(f=>f[0]==='filmingNotes'))FIELD_DEFS.content.push(['filmingNotes','Filming notes / shot list','textarea',1]);
function card(name){const n=el('section','v718-card');n.append(el('h3','',name));return n}
function arrange(kind){
const spec=specs[kind],f=byId('editorFields'),title=byId('editorTitle');if(!spec||!f||!back?.classList.contains('show'))return;
back.classList.add('v718-direct');const scholarship=kind==='opportunity'&&back.dataset.v715Kind==='scholarship';
const obj=editorCtx?.obj||{},course=(state.courses||[]).find(c=>c.id===(kind==='course'?obj.id:obj.courseId)),space=(state.spaces||[]).find(s=>s.id===obj.spaceId);const valid=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v:'';const accent=valid(course?.color)||valid(course?.coverA)||valid(space?.color)||colors[kind]||valid(state.settings?.appearance?.accent)||'#a58b70';back.style.setProperty('--v718-accent',scholarship?'#a58065':accent);
const fields=[...f.querySelectorAll('[data-field]')].map(n=>({key:n.dataset.field,node:n.closest('.field'),input:n})).filter(v=>v.node);
const used=new Set();function take(k){const v=fields.find(x=>x.key===k&&!used.has(x.node));if(v){used.add(v.node);return v.node}}
if(kind==='content'){
 const name=fields.find(x=>x.key==='title');
 if(name&&title){name.node.classList.add('v718-title-field');name.input.setAttribute('aria-label','Record title');title.classList.add('v718-title-placeholder');}
 for(const [label,...keys] of spec.slice(1)){
  const nodes=keys.map(take).filter(Boolean);if(!nodes.length)continue;
  const section=el('section','lh829-content-editor-group');section.append(el('h3','',label),...nodes);f.append(section);
 }
 window.LifeHubUniversalEditorV642?.remember?.();
 return;
}
const name=fields.find(x=>['title','name'].includes(x.key));if(name&&title){used.add(name.node);name.node.classList.add('v718-title-field');f.prepend(name.node);title.classList.add('v718-title-placeholder');name.input.setAttribute('aria-label','Record title')}
const summary=el('div','v718-tiles');const keys=kind==='opportunity'&&!scholarship?['deadline','status','location','salary']:spec[0];for(const k of keys){const n=take(k);if(n)summary.append(n)}
const grid=el('div','v718-grid'),cols=[el('div','v718-col'),el('div','v718-col')];grid.append(...cols);
let i=0;for(const [label,...keys] of spec.slice(1)){const c=card(kind==='opportunity'&&!scholarship&&label==='Application details'?'Position details':label);for(const k of keys){const n=take(k);if(n)c.append(n)}if(c.childElementCount>1)cols[i++%2].append(c)}
const extra=card('Additional details');for(const v of fields){if(!used.has(v.node)){used.add(v.node);extra.append(v.node)}}if(extra.childElementCount>1)cols[1].append(extra);
const reminder=f.querySelector('.editorReminderBox,.editorReminders,.editorReminderPanel');if(reminder){const c=card('Reminders');c.append(reminder);cols[0].append(c)}
// Move existing controls, never replace them. Preserve checklist, recipe ingredients, recurrence and attachment handlers.
f.querySelectorAll('.v715-grid,.v715-summary').forEach(n=>{if(!n.querySelector('input,textarea,select,button'))n.remove()});
if(summary.childElementCount)f.append(summary);f.append(grid);const checklist=byId('lhh-editor-checklist');if(checklist){checklist.classList.add('v718-card');cols[0].prepend(checklist);}const repeat=back.querySelector('.lhp-editor-recurring');if(repeat)cols[1].append(repeat);const ingredients=f.querySelector('.lhk-ingredient-editor');if(ingredients){const target=cols[0].querySelector('.v718-card');if(target)target.append(ingredients)}const photo=f.querySelector('.lhk-cover-editor');if(photo)cols[1].append(photo);
const files=byId('editorAttachments');if(files){files.classList.add('v718-attachments');if(kind==='task'||kind==='orgTask'){const c=card('Attachments');c.append(files);cols[1].append(c);}}
window.LifeHubUniversalEditorV642?.remember?.();
}
const native=openEditor;openEditor=function(kind,id=null,defaults={}){const prior=editorCtx;const result=native(kind,id,defaults);if(editorCtx===prior||editorCtx?.kind!==kind)return result;back.classList.remove('v718-direct');byId('editorTitle')?.classList.remove('v718-title-placeholder');if(kind==='space'||['recipe','pantry','shopping'].includes(kind))return result;if(kind==='task'&&id&&(editorCtx.obj?.courseId||editorCtx.obj?.spaceId==='school'))return result;
try{arrange(kind)}catch(e){console.error('Direct editor layout',e)}return result};
})();
