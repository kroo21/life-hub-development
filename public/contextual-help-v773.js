/* Phase 2B: contextual guidance, no record writes. */
(function(){
'use strict';
const guides={"connections":["Connections & Imports",[["Calendar connections","Connect Google Calendar or import an Apple Calendar .ics file."],["Importing records","Choose a supported service or file, then review the imported records. Canvas sync updates only Canvas-owned fields; private feed URLs are excluded from backups."],["Troubleshooting","Check the last import status before trying again."]]],"grades":["Import Canvas Grades",[["Export from Canvas","Save your course grade report as a PDF."],["Review matches","Check assignment names, scores and categories before importing."],["Confirm","Save reviewed grades. Existing manual weights remain protected."],["Review before saving","Imports are reviewed before saving. Existing matches are preferred."],["Missing assignments","Missing historical assignments require explicit confirmation."],["Ungraded entries","Ungraded entries are not treated as zero."]]],"sync":["Data & Sync",[["Check cloud status","Confirm that your latest changes have synced. Sync now works even when automatic sync is off."],["Resolve conflicts","Review both versions before choosing which to keep."],["Protect your data","Export a backup before clearing browser data. Never clear browser data while changes are unsynced."]]],"design":["Design Studio",[["Choose a page","Select the page or Space you want to customize."],["Adjust appearance","Use the existing theme, color, typography and card controls."],["Apply Design","Review the live preview and apply your changes."]]],"calendar":["Calendar",[["Calendar sources","Use the source filters to choose which events to display."],["Edit an event","Select an event, class or task to open its editor directly. Imported records retain their existing source rules; save or cancel when finished."]]],"today":["Today",[["Plan your day","Review scheduled items and upcoming deadlines."],["Work sessions","Use the available planning controls to schedule work."]]],"notifications":["Notifications",[["Review reminders","Open a notification to review its details."],["Preferences","Manage reminder rules and delivery in Settings."]]],"organizations":["Import & Autofill",[["Upload documents","Choose the supported document file."],["Review matches","Review extracted details before saving to the appropriate meeting."]]]};
guides['organization-workspace']=['Organizations',[['Organizations','Open an organization to review its initiatives, tasks, meetings and notes.'],['New work','Use the header actions to create initiatives or tasks.'],['Customize','Arrange the current workspace using Customize.']]];
guides.covers=['Cover images',[['Choose a card','Select an image-enabled card from your page.'],['Pick a source','Upload a private image, use a URL, choose a gallery image or select a supported gradient.'],['Adjust and apply','Review fit, crop, focal point, overlay and cover text before applying. Removing a cover does not delete the record.']]];
Object.assign(guides,{home:['Home',[['Your workspace','Review upcoming items, featured Spaces and quick actions.'],['Make it yours','Use Customize or Design Studio to change the appearance.']]],spaces:['Spaces',[['Open a Space','Select a Space to open its records.'],['Change cover','Select Change cover to customize its image without changing records.']]],kitchen:['My Kitchen',[['Recipes','Add recipes manually or import supported recipe files in Connections & Imports.'],['Shopping','Review your pantry and shopping list.']]],reading:['Reading',[['Library','Open a book to update reading progress.'],['Diary','Record notes or reading sessions.']]],inbox:['Inbox',[['Capture now','Save tasks, ideas, notes and links here until you are ready to organize them.'],['Process later','Move captured items to the appropriate workspace.']]],content:['Content',[['Plan content','Open a content record to update its platform, date and status.']]],school:['School',[['Courses','Open a course to access assignments, notes, grades and syllabus.']]],personal:['Personal',[['Your records','Open existing goals, projects and routines to edit them.']]],career:['Career & Work',[['Work records','Open a project, task or opportunity to update its details.']]]});
if(typeof module==='object'&&module.exports){module.exports=guides;return;}
const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n};
let active=null;
function close(){if(active&&active.open)active.close()}
function open(key,trigger){
 if(!guides[key])return;
 if(active){active.remove();active=null}
 const [title,sections]=guides[key],d=make('dialog','lh773-help-dialog');active=d;
 d.setAttribute('aria-labelledby','lh773-help-title');
 const heading=make('header','lh773-help-head'),h=make('h2','',title);h.id='lh773-help-title';
 const x=make('button','lh773-help-close','×');x.type='button';x.setAttribute('aria-label','Close help');x.onclick=close;heading.append(h,x);
 const body=make('div','lh773-help-body');for(const [name,desc] of sections){const s=make('section','lh773-help-section');s.append(make('h3','',name),make('p','',desc));body.append(s)}
 const foot=make('footer','lh773-help-foot'),done=make('button','btn primary','Got it');done.type='button';done.onclick=close;foot.append(done);d.append(heading,body,foot);
 const cs=getComputedStyle(trigger);for(const name of ['--lh-accent','--lh-panel','--lh-ink','--lh-muted','--lh-line','--font-body']){const v=cs.getPropertyValue(name).trim();if(v)d.style.setProperty(name,v)}
 d.addEventListener('close',()=>{d.remove();if(active===d)active=null;if(trigger.isConnected)trigger.focus()});
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
 document.body.append(d);d.showModal();x.focus();
}
function attach(host,key){if(!host||!guides[key]||host.querySelector(':scope > [data-lh773-help]'))return;const b=make('button','lh773-help-trigger');b.type='button';b.dataset.lh773Help=key;b.setAttribute('aria-haspopup','dialog');const icon=make('span','lh773-help-icon','?');icon.setAttribute('aria-hidden','true');b.append(icon,document.createTextNode('How it works'));b.onclick=()=>open(key,b);host.append(b)}
/* Shared page chrome: preserve native actions and their event handlers. */
function workspaceChrome(root,id){
 const selectors={personal:'.lhp-header',professional:'.lhcw-header',career:'.lhcw-header',school:'.v630-titlebar',kitchen:'.lhk-heading',organizations:'.lh812-title-row',reading:'.topbar',content:'.topbar',inbox:'.topbar',spaces:'.sg-head',calendar:'.lhc-page-heading'};
 const selector=selectors[id];if(!selector)return null;
 const header=root.querySelector(selector);if(!header){root.querySelector(':scope > .lh813-relocated-toolbar')?.classList.remove('lh813-relocated-toolbar');return null;}
 header.classList.add('lh813-header');
 let actions=header.querySelector(':scope > .lh813-actions,:scope > .lhp-header-actions,:scope > .lhcw-top-actions,:scope > .lhe803-actions,:scope > .k721-header-actions,:scope > .lhc-heading-actions,:scope > .actions');
 if(!actions){actions=make('div','lh813-actions');header.append(actions)}
 actions.classList.add('lh813-actions');
 const copy=[...header.children].find(n=>n!==actions&&!n.matches('button,.lh773-help-trigger')&&(n.matches('h1,h2,.lh803-header,.lhe-head')||n.querySelector('h1,h2')));
 if(copy)copy.classList.add('lh813-copy');
 const schoolCustomize=header.querySelector(':scope > .v630-customize');if(schoolCustomize)actions.append(schoolCustomize);
 const oldBack=root.querySelector(':scope > .row > #backSpaces'),legacy=oldBack?.parentElement;
 const add=(key,label,callback,primary=false)=>{if(actions.querySelector('[data-lh813-action="'+key+'"]'))return;const b=make('button','btn '+(primary?'primary lh813-primary':'')+(key==='customize'?' lh813-customize':''),label);b.type='button';b.dataset.lh813Action=key;b.onclick=callback;actions.append(b);return b};
 if(oldBack&&!actions.querySelector('[data-lhp-back],[data-e=leave-space],[data-lh813-action=back]')){
  add('back','← All Spaces',()=>root.querySelector('#backSpaces')?.click());
 }
 if(id==='school'&&legacy&&legacy.classList.contains('schoolSpaceToolbar')){
  if(legacy.querySelector('[data-add-class]'))add('class','+ Class',()=>legacy.querySelector('[data-add-class]')?.click());
  if(legacy.querySelector('[data-add-task]'))add('task','+ Task',()=>legacy.querySelector('[data-add-task]')?.click(),true);
 }
 if(legacy&&(id==='school'||['personal','professional','career','kitchen','organizations','reading','content'].includes(id)))legacy.classList.add('lh813-relocated-toolbar');
 if(['reading','content','inbox'].includes(id)&&!Array.from(actions.querySelectorAll('button')).some(b=>/customize/i.test(b.textContent||'')||/customize/i.test(b.getAttribute('aria-label')||''))){
  add('customize','Customize',()=>{window.LifeHubWorkspaceWidgetsV807?.openWidgetCustomizer(id)});
 }
 if(id==='reading'||id==='content'){
  const title=copy?.querySelector('h1')||(copy?.matches('h1')?copy:null),space=typeof state!=='undefined'&&state.spaces?.find(s=>s.id===id);const name=space?.name||(id==='reading'?'Reading':'Content');if(title&&title.textContent!==name)title.textContent=name;
 }
 // Keep the primary creation action at the right; existing Customize follows the Today button treatment.
 const custom=actions.querySelector('[data-lhp-customize],[data-cw-appearance],[data-e=header-customize],[data-k721-appearance],[data-lhc-customize],.v630-customize,.sg-customize,[data-lh813-action=customize]');
 if(custom&&custom.textContent.trim()==='Appearance')custom.textContent='Customize';
 const primary=[...actions.children].filter(n=>n.matches('button.primary,button.lhp-primary,button.lhcw-primary,button.lhk-add,button.lhc-primary,button[data-lhp-new],button.lhe-action:not(.secondary)'));
 if(primary.length&&primary[primary.length-1]!==actions.lastElementChild)for(const n of primary){n.classList.add('lh813-primary');actions.append(n)}
 else for(const n of primary)n.classList.add('lh813-primary');
 return header;
}

function enhance(){
 const root=document.querySelector('#main');if(!root)return;
 const settings=root.querySelector('.lhSettingsMainV696');if(settings){
 const activeTab=root.querySelector('[data-lh-settings-tab].active')?.dataset.lhSettingsTab||((typeof settingsTab!=='undefined')?settingsTab:null);
 const key=['integrations','imports','historyV696'].includes(activeTab)?'connections':['cloud','data','restoreV696'].includes(activeTab)?'sync':activeTab==='notifications'?'notifications':null;
 if(key)attach(settings.querySelector('.lhSettingsCategoryHeadingV696')||settings.querySelector('.lh744-heading'),key);
 }
 attach(root.querySelector('.ds775-topbar')||root.querySelector('.ds748-tabs')?.parentElement,'design');
 attach(root.querySelector('.ds748-cover'),'covers');
 const grade=root.querySelector('#importCanvasGrades,#v540-review-pdf');if(grade)attach(grade.closest('.v540-import')?.querySelector('.v540-head')||grade.parentElement,'grades');
 const id=typeof view==='undefined'?'':view==='spaces'?(selectedSpace||'spaces'):view;
 attach(root.querySelector('.tp-header .actions')||root.querySelector('.tp-header'),'today');
 const generic={home:'home',spaces:'spaces',school:'school',kitchen:'kitchen',reading:'reading',inbox:'inbox',content:'content',personal:'personal',professional:'career',career:'career',organizations:'organization-workspace',calendar:'calendar'}[id];
 const pageHeader=workspaceChrome(root,id);
 if(generic){if(pageHeader){for(const old of root.querySelectorAll('[data-lh773-help="'+generic+'"]'))if(old.parentElement!==pageHeader&&!old.closest('dialog'))old.remove();attach(pageHeader,generic);}else if(id==='home')attach(root.querySelector('.iosHomeHeader'),generic);else if(id==='school')attach(root.querySelector('.v630-hero'),generic);}

 const org=root.querySelector('#lhe-import-meeting-docs');if(org)attach(org.querySelector('.row')||org,'organizations');
 const orgImportHead=root.querySelector('#lhe-import-root .lhi-head');if(orgImportHead)attach(orgImportHead,'organizations');
}
window.LifeHubContextHelp={open,attach};
let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;enhance()})}
new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});schedule();
})();
