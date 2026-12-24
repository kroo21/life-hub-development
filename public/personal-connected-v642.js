/* Life Hub Personal V6.4.2 — connected routines, smart completion, and
 * working Personal appearance. Builds on the approved Figma v641 components
 * without replacing any existing Life Hub data collection or save API.
 */
(function(){
 'use strict';
 if(window.__lhpConnectedV642||!window.LifeHubPersonalV641)return;
 window.__lhpConnectedV642=true;
 const base=window.LifeHubPersonalV641,Rec=window.LifeHubRecurrence;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const dateString=d=>{if(!d)return'No date';const x=new Date(d+'T12:00:00');return Number.isNaN(x.getTime())?String(d):x.toLocaleDateString('en-US',{month:'short',day:'numeric'})};
 const today=()=>Rec.today();
 const datePlus=n=>{const d=new Date(today()+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
 const button=(label,attr,cls='')=>'<button type="button" class="lhp-btn '+cls+'" '+attr+'>'+esc(label)+'</button>';
 const kindList=kind=>kind==='routine'?state.routines:state.personalAdmin;
 const record=(kind,id)=>kindList(kind)?.find(r=>String(r.id)===String(id));
 const ALL_SECTIONS=['week','routines','goals','projects'];
 const SECTION_NAMES={week:'This week',routines:'Routines & Recurring',goals:'Goals',projects:'Projects'};
 const DEFAULT={accent:'#8d72b2',showWeek:true,showRoutines:true,showGoals:true,showProjects:true,showQuick:true,personalOrder:ALL_SECTIONS};
 let filter='all',collapsed=false,drawerReturnFocus=null;
 function notify(text){if(typeof toast==='function')toast(text)}
 function appearance(){
   const current=state.settings?.personalAppearance||{};
   const val={...DEFAULT,...current};
   val.accent=/^#[0-9a-f]{6}$/i.test(val.accent)?val.accent:DEFAULT.accent;
   val.personalOrder=[...new Set([...(Array.isArray(val.personalOrder)?val.personalOrder:ALL_SECTIONS),...ALL_SECTIONS])]
     .filter(x=>ALL_SECTIONS.includes(x));
   return val;
 }
 function createDrawer(eyebrow,title,subtitle,body,footer){
   const prev=document.getElementById('lhp-drawer');if(prev)prev.remove();
   drawerReturnFocus=document.activeElement;
   const layer=document.createElement('div');layer.id='lhp-drawer';layer.className='lhp-drawer-layer lhp-connected-drawer';
   layer.innerHTML='<div class="lhp-drawer-scrim" data-v642-close></div><section class="lhp-drawer-panel" role="dialog" aria-modal="true" aria-labelledby="lhp-drawer-title" tabindex="-1">'+
     '<header><div class="lhp-drawer-top"><span>'+esc(eyebrow)+'</span>'+button('×','data-v642-close','lhp-close')+'</div>'+
     '<h2 id="lhp-drawer-title">'+esc(title)+'</h2><p>'+esc(subtitle)+'</p></header>'+
     '<div class="lhp-drawer-scroll">'+body+'</div><footer>'+footer+'</footer></section>';
   document.body.appendChild(layer);
   layer.querySelectorAll('[data-v642-close]').forEach(b=>b.onclick=closeDrawer);
   layer.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();closeDrawer()}};
   layer.querySelector('.lhp-drawer-panel').focus();
   return layer;
 }
 function closeDrawer(){document.getElementById('lhp-drawer')?.remove();if(drawerReturnFocus?.isConnected)drawerReturnFocus.focus();drawerReturnFocus=null}
 function safeAction(kind,id,outcome,options={}){
   const obj=record(kind,id);
   if(!obj){alert('This item no longer exists. Refresh Life Hub.');return}
   let before=null;
   try{
     const result=Rec.apply(obj,kind,outcome,options);
     before={...obj};Object.assign(obj,result.record);
     save();
     closeDrawer();refreshView();
     notify(outcome==='completed'?'Completed · next occurrence scheduled':'Occurrence skipped · history recorded');
     return result;
   }catch(e){if(before)Object.assign(obj,before);alert('No occurrence was saved: '+(e.message||e))}
 }
 function refreshView(){
   if(typeof view!=='undefined'&&view==='spaces'&&typeof selectedSpace!=='undefined'&&selectedSpace==='personal')renderPersonal();
   else if(typeof view!=='undefined'&&view==='today'&&typeof renderToday==='function')renderToday();
   else if(typeof view!=='undefined'&&view==='calendar'&&typeof renderCalendar==='function')renderCalendar();
 }
 function complete(kind,id){
   const item=record(kind,id),rule=Rec?.ruleFor(item,kind);
   if(!item)return;
   if(!rule){if(kind==='personalAdmin'&&!Rec.unresolved(item,kind)){const old=item.status;item.status=old==='Done'?'Open':'Done';try{save()}catch(e){item.status=old;alert('Item was not saved: '+e.message);return}closeDrawer();refreshView();notify(item.status==='Done'?'Completed':'Completion undone');return}alert('Review the item’s recurrence settings before completing it.');return}
   if(rule.paused){alert('This recurrence is paused. Unpause it in Edit to continue.');return}
   if(Rec.completedOnDay(item,kind,today())){notify('Already completed today');return;}
   return safeAction(kind,id,'completed');
 }
 function smartComplete(kind,id){
   const item=record(kind,id),scheduled=Rec.scheduleDate(item,kind);
   const next=Rec.nextDue(scheduled,today(),Rec.ruleFor(item,kind));
   const body='<section class="lhp-detail-card"><h3>Current occurrence</h3><div class="lhp-smart-summary"><strong>✓ '+esc(item.title)+'</strong>'+
      '<p>Originally due '+esc(dateString(scheduled))+' · completing '+esc(dateString(today()))+'</p><p>Next occurrence: '+esc(dateString(next))+'</p></div></section>'+
      '<section class="lhp-detail-card"><label class="lhp-input-label" for="lhp-completed-date">Completion date</label><input id="lhp-completed-date" type="date" value="'+today()+'">'+
      '<label class="lhp-input-label" for="lhp-completion-note">Optional note</label><textarea id="lhp-completion-note" rows="3" placeholder="Paid online, confirmation number, or other details"></textarea></section>'+
      '<section class="lhp-detail-card"><h3>Optional proof</h3><p>Choose any existing receipt to link to this specific completion, or add one through the original attachment editor.</p>'+
      (Array.isArray(item.attachments)?item.attachments:[]).map((attachment,index)=>'<label class="lhp-receipt-choice"><input type="checkbox" data-v642-receipt="'+index+'"> <span>'+esc(attachment.name||attachment.title||attachment.filename||'Saved attachment '+(index+1))+'</span></label>').join('')+
      button('Add or manage receipt','data-v642-edit-attachment="'+esc(id)+'"','lhp-small')+'</section>'+
      '<p class="lhp-panel-explain">Confirming moves this occurrence to Recently Completed for seven days and schedules the next one. History is preserved.</p>';
   const pane=createDrawer('PERSONAL / SMART COMPLETION','Confirm '+item.title,'Life Admin · '+(item.category||'Recurring responsibility'),body,
      button('Cancel','data-v642-close','lhp-small')+button('Confirm complete','data-v642-confirm="'+esc(id)+'"','lhp-primary'));
   pane.querySelector('[data-v642-confirm]').onclick=()=>{
     const d=pane.querySelector('#lhp-completed-date').value,n=pane.querySelector('#lhp-completion-note').value;
     if(!Rec.validDate(d)){alert('Choose a valid completion date.');return}
     const refs=[...pane.querySelectorAll('[data-v642-receipt]:checked')].map(b=>item.attachments[Number(b.dataset.v642Receipt)]).filter(Boolean);
     safeAction(kind,id,'completed',{completedOn:d,notes:n,attachments:refs});
   };
   pane.querySelector('[data-v642-edit-attachment]').onclick=()=>{closeDrawer();openEditor('personalAdmin',id)};
 }
 function undo(kind,id,entryId){
   const item=record(kind,id);if(!item)return;
   try{
     const res=Rec.undo(item,kind,entryId);
     const before={...item};Object.assign(item,res.record);
     try{save()}catch(e){Object.assign(item,before);throw e}
     closeDrawer();refreshView();notify('Completion undone · original due date restored');
   }catch(e){alert(e.message||e)}
 }
 function history(kind,id){
   const item=record(kind,id);if(!item)return;
   const rule=Rec.ruleFor(item,kind),all=Rec.entries(item);
   const parts=all.map((entry,i)=>'<div class="lhp-history-entry"><strong>'+esc(entry.outcome==='skipped'?'↷ Skipped':'✓ Completed')+' · '+esc(dateString(entry.scheduledDate))+'</strong>'+
      '<p>Recorded '+esc(dateString(entry.completedOn))+(entry.notes?' · '+esc(entry.notes):'')+'</p>'+
      (Array.isArray(entry.attachments)&&entry.attachments.length?'<p>Proof: '+entry.attachments.map(a=>esc(a.name||a.title||a.filename||'Saved attachment')).join(', ')+'</p>':'')+
      (i===0?button('Undo latest','data-v642-undo="'+esc(kind)+'" data-v642-id="'+esc(id)+'" data-v642-entry="'+esc(entry.id)+'"','lhp-small'):'')+'</div>').join('');
   const body='<section class="lhp-detail-card"><h3>Next occurrence</h3><div class="lhp-smart-summary"><strong>'+esc(dateString(Rec.scheduleDate(item,kind)))+'</strong><p>'+esc(rule?.method==='after'?'After completion':'Fixed calendar schedule')+'</p></div></section>'+
     '<section class="lhp-detail-card"><h3>Completion history</h3><p>Dates, notes, skips and attachment references stay with the original item.</p>'+
     (parts||'<p>No history yet. Nothing has been assumed about past completions.</p>')+'</section>';
   const pane=createDrawer('PERSONAL / HISTORY',item.title,'All recorded occurrences',body,
     button('Close','data-v642-close','lhp-small')+button('Edit schedule','data-v642-edit="'+esc(kind)+'" data-v642-id="'+esc(id)+'"','lhp-primary'));
   pane.querySelector('[data-v642-edit]').onclick=()=>{closeDrawer();openEditor(kind,id)};
   pane.querySelectorAll('[data-v642-undo]').forEach(b=>b.onclick=()=>undo(b.dataset.v642Undo,b.dataset.v642Id,b.dataset.v642Entry));
 }
 function details(kind,id){
   const item=kind==='routine'||kind==='personalAdmin'?record(kind,id):
     ({goal:state.goals,personalProject:state.personalProjects,personalList:state.personalLists}[kind]||[]).find(x=>String(x.id)===String(id));
   if(!item)return;
   const rule=Rec.ruleFor(item,kind),list=Rec.entries(item);
   const line=(name,val)=>'<div class="lhp-detail-line"><span>'+esc(name)+'</span><strong>'+esc(val||'—')+'</strong></div>';
   let body='<section class="lhp-detail-card"><h3>At a glance</h3>'+line('Category / Area',item.category||item.area||'Personal');
   if(rule)body+=line('Next occurrence',dateString(Rec.scheduleDate(item,kind)))+
     line('Repeat',rule.interval+' '+rule.unit+(rule.interval>1?'s':'')+' · '+(rule.method==='fixed'?'Fixed':'After completion'));
   if(item.targetDate)body+=line('Target date',dateString(item.targetDate));
   if(item.progress!==undefined)body+=line('Progress',item.progress+'%');
   if(item.status)body+=line('Status',item.status);
   if(item.nextAction)body+=line('Next action',item.nextAction);
   body+='</section><section class="lhp-detail-card"><h3>Notes</h3><p>'+esc(item.notes||item.why||'No notes added.')+'</p></section>';
   if(rule)body+='<section class="lhp-detail-card"><h3>Recent completion</h3><p>'+(list.length?
      esc(list[0].outcome+' · '+dateString(list[0].completedOn)):'No occurrences recorded yet.')+'</p>'+
      button('View full history','data-v642-history="'+esc(kind)+'" data-v642-id="'+esc(id)+'"','lhp-small')+
      button('Skip occurrence','data-v642-skip="'+esc(kind)+'" data-v642-id="'+esc(id)+'"','lhp-small')+(kind==='personalAdmin'?button('Complete with note or receipt','data-v642-smart="'+esc(id)+'"','lhp-small'):'')+'</section>';
   const footer=button('Close','data-v642-close','lhp-small')+button('Edit item','data-v642-edit="'+esc(kind)+'" data-v642-id="'+esc(id)+'"','lhp-primary')+
     (rule?button(kind==='personalAdmin'?'Mark done':'Complete','data-v642-complete="'+esc(kind)+'" data-v642-id="'+esc(id)+'"','lhp-primary'):'');
   const pane=createDrawer('PERSONAL / DETAILS',item.title,kind==='personalAdmin'?'Life Admin':kind==='routine'?'Habit / Routine':'Personal item',body,footer);
   pane.querySelector('[data-v642-edit]').onclick=()=>{closeDrawer();openEditor(kind,id)};
   pane.querySelectorAll('[data-v642-history]').forEach(b=>b.onclick=()=>history(b.dataset.v642History,b.dataset.v642Id));
   pane.querySelectorAll('[data-v642-skip]').forEach(b=>b.onclick=()=>{
     if(confirm('Skip this occurrence? It will be recorded as skipped, not completed.'))safeAction(kind,id,'skipped');
   });
   pane.querySelectorAll('[data-v642-complete]').forEach(b=>b.onclick=()=>complete(kind,id));
   pane.querySelectorAll('[data-v642-smart]').forEach(b=>b.onclick=()=>smartComplete(kind,id));
 }
 function completionCircle(kind,item,cls){const rule=Rec.ruleFor(item,kind),last=(Array.isArray(item.occurrenceHistory)?item.occurrenceHistory:[]).at(-1),checked=rule?Rec.completedOnDay(item,kind,today()):item.status==='Done',undoable=checked&&rule&&last?.outcome==='completed'&&last.completedOn===today()&&last.snapshot&&Rec.scheduleDate(item,kind)===last.nextDue;const title=(checked?'Undo ':'Complete ')+(item.title||'item');const blocked=rule?.paused||(rule&&checked&&!undoable)||(!rule&&Rec.unresolved(item,kind))||(kind==='routine'&&rule?.unit==='day'&&rule.interval===1&&!checked&&Rec.scheduleDate(item,kind)>today());return '<button type="button" class="'+cls+'" aria-label="'+esc(title)+'" aria-pressed="'+Boolean(checked)+'" '+(undoable?'data-v642-undo="'+esc(kind)+'" data-v642-entry="'+esc(last.id)+'"':'data-v642-complete="'+esc(kind)+'"')+' data-v642-id="'+esc(item.id)+'" '+(blocked?'disabled':'')+'>'+(checked?'✓':'○')+'</button>';}
 function recurringRow(z){
   const kind=z.kind,item=z.item,rule=z.rule,id=esc(item.id),due=Rec.scheduleDate(item,kind);
   return '<div class="lhp-recurring-row" data-v642-due="'+esc(due||'')+'">'+
     completionCircle(kind,item,'lhp-rec-icon')+
     '<button type="button" class="lhp-item-main lhp-textbutton" data-v642-details="'+kind+'" data-v642-id="'+id+'"><strong>'+esc(item.title||'Untitled')+'</strong><small>'+esc(rule.interval+' '+rule.unit+(rule.interval>1?'s':'')+' · '+(rule.method==='fixed'?'Fixed schedule':'After completion'))+(rule.paused?' · Paused':'')+'</small></button>'+
     '<span class="lhp-due-chip">'+esc(dateString(due))+'</span>'+
     '</div>';
 }
 function renderRecurring(){
   const all=Rec.recurring(state),habits=all.filter(x=>x.kind==='routine'),admin=all.filter(x=>x.kind==='personalAdmin');
   const recent=Rec.recent(state),limit=datePlus(7),due=all.filter(x=>!x.rule.paused&&x.due&&x.due<=limit).length;
   const metrics=[['DUE THIS WEEK',due,'Habits + obligations','lav'],['COMPLETED RECENTLY',recent.length,'Last seven days','sage'],
       ['RECURRING ITEMS',all.length,'One record each','peach'],['NEXT UP',dateString(all.find(x=>!x.rule.paused)?.due),'Upcoming','blue']];
   const counters='<div class="lhp-metrics lhp-rec-metrics">'+metrics.map(([t,n,d,c])=>
     '<div class="lhp-metric"><span>'+esc(t)+'</span><div><strong>'+esc(n)+'</strong><em class="lhp-'+c+'">'+esc(d)+'</em></div></div>').join('')+'</div>';
   const headline='<section class="lhp-hero lhp-tab-hero"><span class="lhp-kicker">ROUTINES & RECURRING</span><h2>Your rhythms, your responsibilities.</h2><p>Habits, bills and renewals in one view. Complete once; every connected space updates.</p></section>';
   const tabs=['all','due','completed'].map((v,i)=>'<button type="button" class="lhp-filter '+(filter===v?'active':'')+'" data-v642-filter="'+v+'">'+['All','Due soon','Completed'][i]+'</button>').join('');
   const controls='<section class="lhp-card lhp-toolbar-card"><div class="lhp-card-heading"><div><h2>Recurring responsibilities</h2><p>Fixed calendar dates or after-completion repeats.</p></div>'+
     button('＋ Add recurring item','data-v642-create','lhp-primary')+'</div><div class="lhp-filterbar">'+tabs+'</div></section>';
   const filtered=z=>filter!=='due'||(z.due&&z.due<=limit&&!z.rule.paused);
   const habitList='<section class="lhp-card lhp-rec-list" '+(filter==='completed'?'hidden':'')+'>'+
     '<div class="lhp-card-heading"><div><h2>Habits & Routines</h2><p>One-click completion for everyday habits.</p></div></div>'+
     (habits.filter(filtered).map(recurringRow).join('')||'<p class="lhp-empty">No habits for this filter.</p>')+'</section>';
   const adminList='<section class="lhp-card lhp-rec-list" '+(filter==='completed'?'hidden':'')+'>'+
     '<div class="lhp-card-heading"><div><h2>Recurring Life Admin</h2><p>Same original records as Life Admin, without duplicates.</p></div></div>'+
     (admin.filter(filtered).map(recurringRow).join('')||'<p class="lhp-empty">No recurring Life Admin entries for this filter.</p>')+'</section>';
   const items=recent.map(x=>'<div class="lhp-recent-row"><span class="lhp-recent-check">✓</span><button type="button" class="lhp-item-main lhp-textbutton" data-v642-history="'+x.kind+'" data-v642-id="'+esc(x.item.id)+'"><strong>'+esc(x.item.title)+'</strong>'+
     '<small>Completed '+esc(dateString(x.entry.completedOn))+' · Originally due '+esc(dateString(x.entry.scheduledDate))+'</small></button>'+
     button('Undo','data-v642-undo="'+x.kind+'" data-v642-id="'+esc(x.item.id)+'" data-v642-entry="'+esc(x.entry.id)+'"','lhp-small')+'</div>').join('');
   const recentList='<section class="lhp-card lhp-rec-history"><div class="lhp-card-heading"><div><h2>Recently Completed · Last 7 days</h2><p>Completed occurrences stay here temporarily, then in each item’s history.</p></div>'+
     button(collapsed?'Expand':'Collapse','data-v642-collapse','lhp-small')+'</div>'+(collapsed?'':'<div data-v642-recent>'+ (items||'<p class="lhp-empty">No recorded completions in the last seven days.</p>')+'</div>')+'</section>';
   const review=[...(state.routines||[]).filter(x=>Rec.unresolved(x,'routine')).map(x=>({kind:'routine',item:x})),
     ...(state.personalAdmin||[]).filter(x=>Rec.unresolved(x,'personalAdmin')).map(x=>({kind:'personalAdmin',item:x}))];
   const warning=review.length?'<section class="lhp-card lhp-review-needed"><h2>Review repeat settings</h2><p>These older recurrence labels were not converted automatically.</p>'+
       review.map(x=>'<div class="lhp-review-row"><span>'+esc(x.item.title)+'</span>'+
       button('Review','data-v642-edit="'+x.kind+'" data-v642-id="'+esc(x.item.id)+'"','lhp-small')+'</div>').join('')+'</section>':'';
   return controls+habitList+adminList+recentList+warning;
 }
 function decorateOverview(host){
   const grid=host.querySelector('.lhp-overview-grid');
   const recurring=Rec.recurring(state);
   const block=host.querySelector('.lhp-overview-routines');
   if(block){
     const heading=block.querySelector('.lhp-card-heading h2');if(heading)heading.textContent='Routines & recurring';
     const desc=block.querySelector('.lhp-card-heading p');if(desc)desc.textContent='Habits, bills and renewals in one connected view.';
     const link=block.querySelector('[data-lhp-tab=routines]');if(link)link.textContent='View all';
     block.querySelectorAll('.lhp-routine-row').forEach(x=>x.remove());
     block.querySelectorAll('.lhp-empty').forEach(x=>x.remove());
     const fragment=document.createElement('div');
     fragment.innerHTML=recurring.slice(0,4).map(x=>'<div class="lhp-routine-row">'+completionCircle(x.kind,x.item,'lhp-roundcheck')+
       '<button type="button" class="lhp-item-main lhp-textbutton" data-v642-details="'+x.kind+'" data-v642-id="'+esc(x.item.id)+'"><strong>'+esc(x.item.title)+'</strong>'+
       '<small>'+esc(x.kind==='personalAdmin'?'Life Admin':'Habit')+' · '+esc(x.rule.interval+' '+x.rule.unit)+'</small></button>'+
       '<span class="lhp-due-chip">'+esc(dateString(x.due))+'</span></div>').join('')||
       '<p class="lhp-empty">Create a repeating habit or recurring Life Admin item.</p>';
     while(fragment.firstChild)block.appendChild(fragment.firstChild);
   }
   if(grid){
     const map={};for(const card of [...grid.children]){
       const h=card.querySelector('h2')?.textContent||'';
       const key=card.classList.contains('lhp-overview-week')?'week':card.classList.contains('lhp-overview-routines')?'routines':
         h.includes('Goals')?'goals':h.includes('projects')?'projects':null;
       if(key)map[key]=card;
     }
     const order=appearance().personalOrder;for(const key of order)if(map[key])grid.appendChild(map[key]);
   }
   const personalTasks=(state.tasks||[]).filter(t=>(t.spaceId||'personal')==='personal'&&!['Done','Archived'].includes(t.status));
   if(personalTasks.length&&grid){
     const section=document.createElement('section');section.className='lhp-card lhp-personal-task-preview';
     section.innerHTML='<div class="lhp-card-heading"><div><h2>Personal tasks</h2><p>Including tasks without due dates.</p></div>'+
       button('＋ Task','data-v642-new-task','lhp-primary')+'</div>'+
       personalTasks.slice(0,8).map(t=>'<button type="button" class="lhp-week-row" data-v642-task="'+esc(t.id)+'"><span class="lhp-date-box">'+esc(dateString(t.date))+'</span>'+
       '<span class="lhp-item-main"><strong>'+esc(t.title)+'</strong><small>'+esc(t.status||'Not Started')+'</small></span></button>').join('');
     grid.insertAdjacentElement('afterend',section);
   }
   const metric=host.querySelectorAll('.lhp-metric');if(metric.length>1){
     metric[1].querySelector('span').textContent='RECURRING ITEMS';
     metric[1].querySelector('strong').textContent=String(recurring.length);
   }
 }
 function decorateAdmin(host){
   const toolbar=host.querySelector('.lhp-toolbar-card');if(!toolbar)return;
   const linked=Rec.recurring(state).filter(x=>x.kind==='personalAdmin').length;
   const callout=document.createElement('section');callout.className='lhp-card lhp-admin-linked';
   callout.innerHTML='<div class="lhp-connected"><strong>↻ Recurring responsibilities are linked</strong>'+
     '<p>Complete once; your next bill or renewal updates here and in Routines & Recurring.</p><span>'+linked+' linked item(s)</span> '+
     button('View recurring','data-v642-nav-recurring','lhp-small')+'</div>';
   toolbar.insertAdjacentElement('afterend',callout);
   host.querySelectorAll('[data-lhp-open="admin"]').forEach(b=>{
     const item=record('personalAdmin',b.dataset.lhpId);if(b.classList.contains('lhp-admin-icon')&&item){const tmp=document.createElement('div');tmp.innerHTML=completionCircle('personalAdmin',item,'lhp-admin-icon');b.replaceWith(tmp.firstElementChild);return;}b.dataset.v642Details='personalAdmin';b.dataset.v642Id=b.dataset.lhpId;
   });
 }
 function mount(){
   const host=document.getElementById('spaceBody');if(!host)return;
   const a=appearance(),theme=window.LifeHubUniversalCustomize?.pageTheme('personal');host.style.setProperty('--lhp-accent',theme?.accent||state.settings.appearance?.accent||a.accent);
   host.classList.add('lhp-v642');
   const nav=host.querySelector('[data-lhp-tab="routines"]');if(nav)nav.textContent='Habits & Routines';
   if(personalTab==='routines')host.querySelector('#lhp-content').innerHTML=renderRecurring();
   if(personalTab==='overview')decorateOverview(host);
   if(personalTab==='admin')decorateAdmin(host);
   host.querySelectorAll('[data-lhp-customize]').forEach(b=>b.onclick=openCustomizer);
   if(!host.__lhpV642Bound){host.addEventListener('click',onClick,true);host.__lhpV642Bound=true}
 }
 function openChooser(){
   const body='<section class="lhp-detail-card"><h3>Choose what repeats</h3><p>Items keep their original home, and one recurrence rule powers every view.</p>'+
     '<div class="lhp-chooser-options">'+button('＋ Habit / Routine','data-v642-new="routine"','lhp-primary')+
     '<p>Daily habits, wellness, reading, cleaning and personal maintenance.</p>'+
     button('＋ Recurring Life Admin','data-v642-new="personalAdmin"','lhp-primary')+
     '<p>Bills, appointments, renewals, forms and responsibilities.</p></div></section>'+
     '<p class="lhp-panel-explain">One master record. No duplicate tasks are created.</p>';
   const layer=createDrawer('PERSONAL / NEW RECURRING ITEM','What would you like to repeat?','Choose its original category.',body,
     button('Cancel','data-v642-close','lhp-small'));
   layer.querySelectorAll('[data-v642-new]').forEach(b=>b.onclick=()=>{
     const type=b.dataset.v642New;closeDrawer();
     const start=today();
     openEditor(type,null,type==='routine'?{nextDue:start,frequency:'Weekly'}:{dueDate:start,recurrence:'Monthly',status:'Open'});
   });
 }
 function openCustomizer(){
   if(window.LifeHubWorkspaceWidgetsV807?.openWidgetCustomizer?.('personal','space:personal'))return;if(window.LifeHubUniversalCustomize){window.LifeHubUniversalCustomize.open({name:'Personal',title:'Customize Personal',headerKey:'space:personal',values:window.LifeHubUniversalCustomize.pageValues('personal',{follow:true}),onSave:d=>{window.LifeHubUniversalCustomize.savePage('personal',d);save();renderPersonal()}});return;}
   let draft=appearance();
   const swatches=['#8d72b2','#507e66','#b77e92','#6384b3','#c27d5a'];
   const visible=[['showWeek','This week'],['showRoutines','Routines & Recurring'],['showGoals','Goals'],
     ['showProjects','Projects'],['showQuick','Quick actions']];
   const body='<section class="lhp-detail-card"><h3>Accent color</h3><p>Personal only. Your other Life Hub spaces keep their own colors.</p>'+
     '<div class="lhp-swatch-row">'+swatches.map(x=>'<label><input type="radio" name="v642-accent" value="'+x+'" '+(draft.accent===x?'checked':'')+'>'+
     '<span style="background:'+x+'"></span></label>').join('')+'</div>'+
     '<div class="lhp-personal-preview"><small>LIVE PREVIEW · UNSAVED</small><div class="lhp-personal-preview-hero"><strong>Your Personal HQ</strong><p>A little more room to breathe.</p></div>'+
     '<div class="lhp-preview-metrics"><span>This week · 3 due</span><span>Recurring · 2 today</span></div></div></section>'+
     '<section class="lhp-detail-card"><h3>Dashboard sections</h3><p>Hide a card without deleting any of its data.</p>'+
     visible.map(([key,label])=>'<label class="lhp-setting-row"><span><strong>'+esc(label)+'</strong><small>Only affects your Overview.</small></span>'+
     '<input type="checkbox" data-v642-pref="'+key+'" '+(draft[key]?'checked':'')+'></label>').join('')+'</section>'+
     '<section class="lhp-detail-card"><h3>Dashboard order</h3><p>Move cards up or down; every Personal tab remains available.</p>'+
     '<div data-v642-order></div></section><p class="lhp-panel-explain">Your changes are previews until you select Save preferences.</p>';
   const layer=createDrawer('PERSONAL / CUSTOMIZE','Make the space yours.','Preview, then save to your Personal settings.',body,
     button('Reset','data-v642-reset','lhp-small')+button('Cancel','data-v642-close','lhp-small')+
     button('Save preferences','data-v642-save','lhp-primary'));
   const drawOrder=()=>{
     const box=layer.querySelector('[data-v642-order]');
     box.innerHTML=draft.personalOrder.map((key,i)=>'<div class="lhp-order-row"><span>≡ &nbsp; '+(i+1)+' &nbsp; '+esc(SECTION_NAMES[key])+'</span><span>'+
       button('↑','data-v642-move="'+key+'" data-v642-dir="-1"','lhp-small')+
       button('↓','data-v642-move="'+key+'" data-v642-dir="1"','lhp-small')+'</span></div>').join('');
     box.querySelectorAll('[data-v642-move]').forEach(b=>b.onclick=()=>{
       const i=draft.personalOrder.indexOf(b.dataset.v642Move),j=i+Number(b.dataset.v642Dir);
       if(j<0||j>=draft.personalOrder.length)return;
       [draft.personalOrder[i],draft.personalOrder[j]]=[draft.personalOrder[j],draft.personalOrder[i]];
       drawOrder();
     });
   };
   const updatePreview=()=>{
     layer.querySelector('.lhp-personal-preview-hero').style.background=
       'color-mix(in srgb,'+draft.accent+' 18%,white)';
     layer.querySelector('.lhp-personal-preview-hero').style.borderLeft='4px solid '+draft.accent;
   };
   layer.querySelectorAll('input[name="v642-accent"]').forEach(b=>b.onchange=()=>{draft.accent=b.value;updatePreview()});
   layer.querySelectorAll('[data-v642-pref]').forEach(b=>b.onchange=()=>{draft[b.dataset.v642Pref]=b.checked});
   layer.querySelector('[data-v642-reset]').onclick=()=>{
     draft={...DEFAULT,personalOrder:ALL_SECTIONS.slice()};
     layer.querySelectorAll('input[name="v642-accent"]').forEach(b=>b.checked=b.value===draft.accent);
     layer.querySelectorAll('[data-v642-pref]').forEach(b=>b.checked=!!draft[b.dataset.v642Pref]);
     drawOrder();updatePreview();
   };
   layer.querySelector('[data-v642-save]').onclick=()=>{
     const old=state.settings?.personalAppearance;
     try{
       state.settings=state.settings||{};
       state.settings.personalAppearance={...draft,personalOrder:draft.personalOrder.slice()};
       save();closeDrawer();renderPersonal();notify('Personal preferences saved');
     }catch(e){state.settings.personalAppearance=old;alert('Preferences were not saved: '+(e.message||e))}
   };
   drawOrder();updatePreview();
 }
 function onClick(e){
   const buttonElement=e.target.closest?.('button');if(!buttonElement)return;
   const b=buttonElement,d=b.dataset;
   let hand=true;
   if(d.v642Filter){filter=d.v642Filter;renderPersonal()}
   else if('v642Collapse' in d){collapsed=!collapsed;renderPersonal()}
   else if('v642Create' in d)openChooser();
   else if('v642NavRecurring' in d){personalTab='routines';renderPersonal()}
   else if(d.v642Details)details(d.v642Details,d.v642Id);
   else if(d.v642History)history(d.v642History,d.v642Id);
   else if(d.v642Complete)complete(d.v642Complete,d.v642Id);
   else if(d.v642Undo)undo(d.v642Undo,d.v642Id,d.v642Entry);
   else if(d.v642Edit)openEditor(d.v642Edit,d.v642Id);
   else if('v642NewTask' in d)openEditor('task',null,{spaceId:'personal'});
   else if(d.v642Task){if(window.LifeHubUnifiedDrawer?.open)window.LifeHubUnifiedDrawer.open('task:'+d.v642Task);else openEditor('task',d.v642Task)}
   else if(d.lhpOpen==='admin')details('personalAdmin',d.lhpId);
   else if(d.lhpEdit&&['goal','personalProject','personalList'].includes(d.lhpEdit)&&
       (b.closest('.lhp-progress-title')||b.classList.contains('lhp-textbutton')))details(d.lhpEdit,d.lhpId);
   else hand=false;
   if(hand){e.preventDefault();e.stopImmediatePropagation()}
 }
 const originalRender=renderPersonal;
 renderPersonal=function(){const result=originalRender();try{mount()}catch(err){console.error('Personal connected view failed; original layout remains available',err)}return result};
 window.LifeHubPersonalV642={render:renderPersonal,appearance,renderRecurring,complete,history,details,safeAction,undo,openCustomizer,openChooser};
 if(typeof selectedSpace!=='undefined'&&selectedSpace==='personal'&&typeof view!=='undefined'&&view==='spaces')renderPersonal();
})();
