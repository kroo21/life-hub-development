/* v775 Settings navigation and common functional controls. Existing handlers remain authoritative. */
(()=>{'use strict';
if(typeof renderSettings!=='function')return;
const previous=renderSettings;let mobileDetail=false;
const narrow=()=>matchMedia('(max-width:760px)').matches;
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
function field(label,value){const n=el('label','lh775-field');n.append(el('span','',label));const input=el('input');input.value=value||'';n.append(input);return [n,input]}
function group(title){const s=el('section','lh776-group');s.append(el('h2','',title));return s}
function action(label,fn,kind=''){const b=el('button','btn '+kind,label);b.type='button';b.onclick=fn;return b}
function row(title,description,control){const n=el('div','lh776-row'),copy=el('div','lh776-row-copy');copy.append(el('strong','',title));if(description)copy.append(el('small','',description));n.append(copy);if(control)n.append(control);return n}
function toggle(label,description,value,onchange){const control=el('input','lh776-toggle');control.type='checkbox';control.checked=!!value;control.setAttribute('role','switch');control.setAttribute('aria-label',label);control.onchange=()=>onchange(control.checked);return row(label,description,control)}
function fields(...nodes){const g=el('div','lh776-fields');g.append(...nodes.filter(Boolean));return g}
function nativeField(body,id,label){const input=body.querySelector('#'+id);if(!input)return null;const wrap=el('label','lh775-field');wrap.append(el('span','',label),input);return wrap}
function saveRow(body,save){const bar=el('div','lh775-actions');bar.append(action('Cancel',()=>renderSettings(),'lh776-ghost'),save);save.textContent='Save changes';save.classList.add('primary');body.append(bar)}
function general(body){
 const a=state.settings.appearance||{},old=body.querySelector('#saveTimeRegion'),mode=body.querySelector('#tzMode');if(!old||!mode)return;
 const handler=old.onclick,zone=nativeField(body,'timeZone','Time zone'),format=nativeField(body,'timeFormat','Time format');
 const identity=group('Workspace'),[name,ni]=field('Workspace name',a.hubName),[person,pi]=field('Your name',state.settings.personalName||''),[tag,ti]=field('Tagline',a.tagline);identity.append(fields(name,person,tag));
 const time=group('Time & region');mode.hidden=true;time.append(mode,toggle('Automatic time zone','Use your device’s current time zone.',mode.value==='device',v=>{mode.value=v?'device':'fixed';mode.dispatchEvent(new Event('change'))}),fields(zone,format));
 const nav=group('Navigation'),sel=el('select');for(const [v,label] of [['home','Home'],['today','Today']]){const o=el('option','',label);o.value=v;sel.append(o)}sel.value=state.settings.startView||'home';sel.setAttribute('aria-label','Starting page');nav.append(row('Starting page','Where Life Hub opens',sel));
 const accessibility=group('Accessibility');let reduced=!!state.settings.reduceMotion;accessibility.append(toggle('Reduce motion','Use fewer interface animations.',reduced,v=>reduced=v));
 old.onclick=()=>{state.settings.appearance.hubName=ni.value.trim()||'My Life Hub';state.settings.appearance.tagline=ti.value.trim();state.settings.personalName=pi.value.trim();state.settings.startView=sel.value;state.settings.reduceMotion=reduced;applyAppearance();document.documentElement.classList.toggle('lh775-reduced-motion',reduced);handler.call(old)};
 body.replaceChildren(identity,time,nav,accessibility);saveRow(body,old)
}
function connections(body){
 const canvas=body.querySelector('#canvasFeed')?.closest('.surface.card'),apple=body.querySelector('#importCalendar'),notion=body.querySelector('#importNotion'),recipes=body.querySelector('#importRecipes');if(!canvas||!apple||!notion||!recipes)return;
 const mapping=[...body.querySelectorAll('.surface.card')].filter(c=>c!==canvas&&!c.contains(apple)&&!c.contains(notion)&&!c.contains(recipes)&&!c.classList.contains('lh744-lead'));
 const integ=state.settings.integrations||{},health=(base,cfg,count=0,unit='item')=>{
  const bits=[base];
  if(count)bits.push(count+' saved '+unit+(count===1?'':'s'));
  if(cfg?.lastSync)bits.push('Last synced '+fmtTimestamp(cfg.lastSync));
  else if(cfg?.lastImport)bits.push('Last imported '+fmtTimestamp(cfg.lastImport));
  if(cfg?.lastError)bits.push('Last error: '+cfg.lastError);
  return bits.join(' · ');
 };
 const connected=group('Connected apps'),details=el('details','lh776-details');details.append(el('summary','','Manage Canvas'),canvas,...mapping);
 const canvasBtns=integ.canvas?.lastError?fields(action('Retry',()=>syncCanvasFeed(),'primary'),action('Manage',()=>{details.open=!details.open;if(details.open)details.querySelector('summary').focus()})):action('Manage',()=>{details.open=!details.open;if(details.open)details.querySelector('summary').focus()});
 if(integ.canvas?.lastError)canvasBtns.className='lh775-actions';
 connected.append(row('Canvas',health('Import assignments and manage a private calendar feed.',integ.canvas),canvasBtns),details);
 const googleCount=(state.events||[]).filter(e=>/google/i.test(e.source||'')).length;
 connected.append(row('Google Calendar',health('Import supported calendar data (.ics or .zip).',integ.googleCalendar,googleCount,'event'),action('Import',()=>pickCalendarSourceFile('Google Calendar'))));
 apple.textContent='Import';notion.textContent='Import';recipes.textContent='Import';
 const appleCount=(state.events||[]).filter(e=>/apple/i.test(e.source||'')).length;
 connected.append(
  row('Apple Calendar',health('Import a calendar file (.ics or .zip).',integ.appleCalendar,appleCount,'event'),apple),
  row('Notion',health('Import a workspace export or CSV file.',integ.notion),notion),
  row('Recipes',health('Import recipe collections from supported files.',integ.recipes),recipes)
 );
 const imports=group('Imports');imports.append(row('Import data','Preview and map CSV records before saving.',action('Import file',()=>lhSettingsActionV696('imports'),'primary')),row('Import history','Review previous imports and their results.',action('View history ›',()=>lhSettingsActionV696('historyV696'),'lh776-ghost')));
 body.replaceChildren(connected,imports);
}
function notifications(body){
 const daily=body.querySelector('#v529DailyBrief')||body.querySelector('#dailyBrief'),save=body.querySelector('#saveV529Notif')||body.querySelector('#saveNotif');if(!daily||!save)return;
 const brief=nativeField(body,'v529BriefTime','Briefing time')||nativeField(body,'briefingTime','Briefing time'),quietA=nativeField(body,'v529QuietStart','Quiet hours start')||nativeField(body,'quietStart','Quiet hours start'),quietB=nativeField(body,'v529QuietEnd','Quiet hours end')||nativeField(body,'quietEnd','Quiet hours end');
 const original=[...body.children],briefing=group('Enable briefing');daily.hidden=true;briefing.append(daily,toggle('Daily briefing','A summary of upcoming tasks and events.',daily.value==='on',v=>{daily.value=v?'on':'off';daily.dispatchEvent(new Event('change'))}),fields(brief));
 const reminders=group('Reminders & quiet hours'),delivery=group('Delivery & devices'),advanced=el('details','lh776-details');advanced.append(el('summary','','Advanced reminder rules and devices'));
 const manage=()=>{advanced.open=!advanced.open;if(advanced.open)advanced.querySelector('summary').focus()};
 reminders.append(row('Reminder rules','Choose when reminders are sent.',action('Manage ›',manage,'lh776-ghost')),fields(quietA,quietB),row('Notification appearance','Use the global theme or set an accent.',action('Manage ›',()=>window.LifeHubNotifications?.settings(),'lh776-ghost')));
 const enable=body.querySelector('#enableNotif')||body.querySelector('#connectPush');delivery.append(row('Browser notifications','Allow notifications on this device.',enable||action('Enable',()=>window.LifeHubNotifications?.settings())),row('Devices','Review registered notification devices.',action('Manage ›',manage,'lh776-ghost')));
 for(const n of original){if(n!==save)advanced.append(n)}delivery.append(advanced);body.replaceChildren(briefing,reminders,delivery);saveRow(body,save)
}
function dataOverview(body){
 const auto=body.querySelector('#cloudAuto'),sync=body.querySelector('#cloudSyncNow');if(!auto||!sync)return;
 const original=[...body.children],cloud=group('Cloud sync'),safe=cloudMeta.status==='synced'&&!cloudMeta.dirty,conflict=cloudMeta.status==='conflict';
 const syncing=!!(cloudManualInFlight||cloudReadInFlight||cloudSyncing);sync.textContent=conflict?'Review conflict':syncing?'Syncing…':'Sync now';sync.disabled=syncing&&!conflict;sync.setAttribute('aria-busy',String(sync.disabled));sync.classList.remove('primary');auto.hidden=true;
 sync.onclick=()=>{if(cloudMeta.status==='conflict')return window.LifeHubRecoveryV814.conflicts();return cloudManualSync()};
 const desc=conflict?'Both copies have changed. Review the versions before choosing.':cloudMeta.status==='syncing'?'Checking cloud revision and pending changes.':cloudMeta.status==='offline'?'Connect to the internet to sync.':cloudMeta.status==='setup'?'Cloud service setup is unavailable.':cloudMeta.status==='error'?'Sync failed. Retry or export a backup.':cloudMeta.lastSyncedAt?'Last synced '+fmtTimestamp(cloudMeta.lastSyncedAt):'Not yet synced.';
 const statusRow=row(safe?'All changes synced':cloudStatusLabel(),desc,sync);statusRow.querySelector('.lh776-row-copy').setAttribute('role','status');cloud.append(statusRow,auto,toggle('Automatic sync','Keep changes synchronized across devices.',auto.value==='on',v=>{auto.value=v?'on':'off';auto.dispatchEvent(new Event('change'))}));
 const detail=el('details','lh776-details');detail.append(el('summary','','Cloud status and device storage'));for(const n of original)detail.append(n);
 for(const id of ['useCloudCopy','useDeviceCopy','cloudDownload','cloudUpload'])detail.querySelector('#'+id)?.remove();
 const backups=group('Backups & recovery');backups.append(row('Export backup','Download a copy of your workspace.',action('Export',()=>exportBackup())),row('Restore backup','Validate and preview a backup before restoring.',action('Restore',()=>window.LifeHubRecoveryV814.restoreDialog())),row('Sync conflicts','Review conflicting versions when available.',action('View ›',()=>window.LifeHubRecoveryV814.conflicts(),'lh776-ghost')),row('Automatic backups','Verified recovery checkpoints and backup history.',action('Manage ›',()=>window.LifeHubRecoveryV814.history(),'lh776-ghost')),row('Recently deleted','Recover items removed intentionally.',action('View ›',()=>window.LifeHubRecoveryV814.deleted(),'lh776-ghost')));
 const maintenance=group('Maintenance');maintenance.append(row('App updates','Check for a newer version of Life Hub.',action('Check',()=>checkUpdate())),row('Storage','Review device cache and local storage.',action('Manage ›',()=>window.LifeHubRecoveryV814.storage(),'lh776-ghost')),row('Data health','Check records, relationships and settings.',action('Check',()=>window.LifeHubRecoveryV814.health())),el('p','lh776-caution','Never clear local data while changes are unsynced.'),detail);
 const reset=group('Reset workspace');reset.append(row('Start over','Destructive action. Export your data before proceeding.',action('Review reset',()=>window.LifeHubRecoveryV814.reset(),'danger')));
 body.replaceChildren(cloud,backups,maintenance,reset);
}
function enhance(){
 const root=document.querySelector('#main .lh744-fidelity'),body=root?.querySelector('#settingsBody');if(!root||!body)return;
 root.classList.add('lh775-settings');root.classList.toggle('lh775-studio',settingsTab==='appearance');
 const rail=root.querySelector('.lhSettingsCategoryNavV696');if(rail){for(const b of rail.querySelectorAll('button[data-lh-settings-group]')){b.querySelector('small')?.remove();b.setAttribute('aria-pressed',String(b.classList.contains('active')));const chevron=el('span','lh776-chevron','›');chevron.setAttribute('aria-hidden','true');b.append(chevron);b.onclick=()=>{mobileDetail=true;const g=LH_SETTINGS_GROUPS_V696.find(x=>x.id===b.dataset.lhSettingsGroup);if(g)lhSettingsActionV696(g.tabs[0][0])}}const caption=el('p','lh776-studio-caption','Customize themes, cards and layouts.');rail.append(caption)}
 if(settingsTab==='appearance'){root.querySelector('.ds775-ghost')?.addEventListener('click',()=>{mobileDetail=false},{capture:true});return;}
 const header=root.querySelector('.lh744-header'),main=root.querySelector('.lhSettingsMainV696');if(!header||!main)return;
 header.querySelector('.lh744-kicker')?.remove();header.querySelector('.lh744-heading p')?.remove();
 if(settingsTab==='time')general(body);
 if(settingsTab==='notifications')notifications(body);
 if(settingsTab==='integrations')connections(body);
 if(settingsTab==='cloud')dataOverview(body);
 for(const n of body.querySelectorAll('.lh744-lead,.lh744-preview,.lh744-illustrative-list'))n.remove();
 const heading=main.querySelector('.lhSettingsCategoryHeadingV696');if(heading){heading.querySelector('.lhSettingsEyebrowV696')?.remove()}
 for(const card of body.querySelectorAll('.surface.card')){const title=card.querySelector('.sectionTitle');if(settingsTab==='time'&&title?.textContent.includes('right day'))title.textContent='Time & region';}
 const mobileTop=el('div','lh776-mobile-top');mobileTop.append(el('strong','','Life Hub'),action('Search',()=>openGlobalSearch(),'lh776-ghost'));header.prepend(mobileTop);const back=action('‹ Settings',()=>{mobileDetail=false;root.classList.add('lh775-mobile-directory');root.querySelector('.lh744-heading h1')?.scrollIntoView({block:'start',behavior:'instant'})},'lh775-mobile-back lh776-ghost');main.prepend(back);root.classList.toggle('lh775-mobile-directory',!mobileDetail);header.querySelector('.lh743-search')?.addEventListener('click',e=>{if(e.target.closest('button'))mobileDetail=true},{capture:true});if(['integrations','cloud'].includes(settingsTab))main.querySelector('.lhSettingsSectionNavV696')?.setAttribute('hidden','');
}
renderSettings=function(){previous();enhance()};
const oldView=setView;setView=function(v){if(v==='settings'&&view!=='settings'){mobileDetail=false;if(narrow()){settingsTab='time';lhSettingsPreviousTabV696='time';lhSettingsCategoryV696='time'}}return oldView.apply(this,arguments)};
const previousCalendar=renderCalendar;renderCalendar=function(){const result=previousCalendar.apply(this,arguments);const tools=document.querySelector('#main .lhc-heading-actions');if(tools&&!tools.querySelector('[data-lh776-import]')){const b=action('Import calendar',()=>{const dialog=el('dialog','lh776-import-dialog');dialog.setAttribute('aria-label','Import calendar');dialog.append(el('h2','','Import calendar'),el('p','','Choose the source of your .ics or .zip file.'),action('Apple Calendar',()=>{dialog.close();pickAppleCalendarFile()}),action('Google Calendar',()=>{dialog.close();pickCalendarSourceFile('Google Calendar')}),action('Cancel',()=>dialog.close(),'lh776-ghost'));dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal()});b.dataset.lh776Import='1';tools.append(b)}return result};
document.documentElement.classList.toggle('lh775-reduced-motion',!!state.settings.reduceMotion);

/* Phase 7 (v823): Calendar ICS exceptions/unescaping and non-destructive integration health tracking. */
if(typeof unfoldICS==='function'&&typeof parseICSDateLine==='function'){
 const enhancedParseICS=function(text,source='Calendar'){
  const targetZone=getAppTimeZone(),blocks=unfoldICS(text).split('BEGIN:VEVENT').slice(1).map(x=>x.split('END:VEVENT')[0]),out=[];
  for(const b of blocks){
   const lines=b.split(/\r?\n/),get=(n)=>{const upper=n.toUpperCase(),l=lines.find(x=>x.split(':')[0].split(';')[0].trim().toUpperCase()===upper);return l?l.slice(l.indexOf(':')+1).replace(/\\n/gi,'\n').replace(/\\,/g,',').replace(/\\;/g,';'):''};
   const dtLine=lines.find(x=>/^DTSTART(?:[;:]|$)/i.test(x))||'',deLine=lines.find(x=>/^DTEND(?:[;:]|$)/i.test(x))||'',recId=get('RECURRENCE-ID'),rawUid=get('UID'),uniqueUid=rawUid?(recId?rawUid+'#'+recId:rawUid):'';
   const st=parseICSDateLine(dtLine,targetZone),en=parseICSDateLine(deLine,targetZone),title=get('SUMMARY');
   if(!title||!st.date)continue;
   out.push({id:'ics-'+(uniqueUid||uid()).replace(/[^a-z0-9]/gi,'-').toLowerCase(),uid:uniqueUid,recurrenceId:recId,title,date:st.date,start:st.time,end:en.time,allDay:st.allDay,location:get('LOCATION'),categories:get('CATEGORIES'),notes:get('DESCRIPTION'),link:(get('URL')||''),spaceId:source==='Canvas'?'school':'personal',source,originalStart:st.original,originalEnd:en.original,sourceTimeZone:st.sourceTimeZone,displayTimeZone:targetZone,startUtc:st.instantUtc,endUtc:en.instantUtc});
  }
  return out;
 };
 parseICS=enhancedParseICS;
 if(typeof window!=='undefined')window.LifeHubIntegrationsV823={parseICS:enhancedParseICS};
}
function trackIntegration(keyFn,fn,prefixPattern){
 return async function(){
  const rootObj=state?.settings?.integrations,prevAlert=typeof window!=='undefined'?window.alert:undefined;
  let captured='';
  if(typeof window!=='undefined'&&typeof prevAlert==='function'){window.alert=msg=>{if(prefixPattern.test(String(msg)))captured=String(msg);return prevAlert.apply(window,arguments)};}
  try{return await fn.apply(this,arguments);}
  finally{
   if(typeof window!=='undefined'&&prevAlert)window.alert=prevAlert;
   if(rootObj){
    const key=keyFn.apply(this,arguments);const cfg=(rootObj[key]??={});
    if(captured){cfg.lastError=captured.replace(prefixPattern,'').trim()||'Sync failed';cfg.lastErrorAt=new Date().toISOString();save?.();if(typeof view!=='undefined'&&view==='settings')renderSettings?.();}
    else if(cfg.lastError){cfg.lastError='';cfg.lastErrorAt='';save?.();if(typeof view!=='undefined'&&view==='settings')renderSettings?.();}
   }
  }
 };
}
if(typeof syncCanvasFeed==='function')syncCanvasFeed=trackIntegration(()=>'canvas',syncCanvasFeed,/^Canvas sync was unavailable\. You can still import the \.ics file manually\.\s*/i);
if(typeof handleCalendarFile==='function')handleCalendarFile=trackIntegration((_f,canvas,src)=>canvas?'canvas':src==='Apple Calendar'?'appleCalendar':'googleCalendar',handleCalendarFile,/^Import failed:\s*/i);
if(typeof handleRecipeFiles==='function')handleRecipeFiles=trackIntegration(()=>'recipes',handleRecipeFiles,/^Recipe import failed:\s*/i);
if(typeof handleNotionFiles==='function')handleNotionFiles=trackIntegration(()=>'notion',handleNotionFiles,/^Notion import failed:\s*/i);

window.LifeHubDirectCoverV775=function(ctx){
 const bridge=window.LifeHubCoverBridge;if(!bridge||!['home','space','course','recipe','book'].includes(ctx.kind))return;
 const original=bridge.read(ctx);let draft={...original},file=null,url=null,busy=false,changed=false;
 const dialog=el('dialog','lh775-cover-dialog'),heading=el('header','lh775-cover-head'),title=el('h2','','Change cover'),close=el('button','btn','Close');title.id='lh775-direct-cover-title';dialog.setAttribute('aria-labelledby',title.id);close.type='button';close.onclick=()=>dialog.close();heading.append(title,close);
 const grid=el('div','lh775-cover-grid'),controls=el('div','lh775-cover-fields'),preview=el('div','lh775-cover-preview'),media=el('div','lh775-cover-image'),label=el('h3','',ctx.label||'Card');preview.append(media,label);grid.append(controls,preview);
 const source=el('nav','lh775-cover-tabs'),panel=el('div','lh775-cover-panel');let mode=draft.gradient?'Gradient':draft.src?'Gallery':'Upload';
 const validColor=x=>/^#[0-9a-f]{6}$/i.test(x||'');
 const release=()=>{if(url)URL.revokeObjectURL(url);url=null;file=null};
 function paint(){media.style.backgroundImage=draft.gradient&&validColor(draft.gradient.a)&&validColor(draft.gradient.b)?'linear-gradient(135deg,'+draft.gradient.a+','+draft.gradient.b+')':draft.src?'linear-gradient(rgba(0,0,0,'+(Number(draft.overlay)||0)+'),rgba(0,0,0,'+(Number(draft.overlay)||0)+')),url('+JSON.stringify(draft.src)+')':'none';media.style.backgroundSize=draft.fit||'cover';media.style.backgroundPosition=draft.position||'center';window.LifeHubRefinementsV778.paint(media,draft);media.replaceChildren();if(draft.showText!==false&&(draft.src||draft.gradient))media.append(el('span','lh778-cover-overlay-label',ctx.label||'Card'))}
 function replace(next){release();draft={...draft,src:'',gradient:null,attachment:null,zoom:100,x:50,y:50,position:'center',...next};changed=true;paint()}
 const btn=(txt,fn,primary=false)=>{const b=el('button','btn'+(primary?' primary':''),txt);b.type='button';b.onclick=fn;return b};
 function show(){source.replaceChildren();panel.replaceChildren();for(const m of ['Upload','Image URL','Gallery',...(['home','space'].includes(ctx.kind)?['Gradient']:[])]){const b=btn(m,()=>{mode=m;show()});b.setAttribute('aria-pressed',String(mode===m));source.append(b)}
 if(mode==='Upload'){const input=el('input');input.type='file';input.accept='image/jpeg,image/png,image/webp,image/gif,image/avif';input.hidden=true;input.onchange=()=>{const f=input.files?.[0];if(!f)return;if(!/^image\/(jpeg|png|webp|gif|avif)$/.test(f.type)||f.size>10*1024*1024){toast('Choose a supported image under 10 MB');return}release();file=f;url=URL.createObjectURL(f);draft={...draft,src:url,gradient:null,attachment:null,zoom:100,x:50,y:50,position:'center'};changed=true;paint()};panel.append(el('strong','','Choose an image'),el('small','','JPG, PNG, WebP, GIF or AVIF · 10 MB max'),btn('Browse files',()=>input.click()),input)}
 else if(mode==='Image URL'){const input=el('input');input.type='url';input.placeholder='https://…';input.value=/^https:\/\//i.test(draft.src||'')?draft.src:'';input.setAttribute('aria-label','Image URL');panel.append(input,btn('Preview image',()=>{if(!/^https:\/\/[^\s"'<>]+$/i.test(input.value.trim()))return toast('Use a valid HTTPS image URL');replace({src:input.value.trim()})}))}
 else if(mode==='Gallery'){const gallery=el('div','lh775-cover-gallery');for(const g of bridge.gallery()){const b=btn(g.label,()=>replace({src:g.src}));b.style.backgroundImage='url('+JSON.stringify(g.src)+')';gallery.append(b)}panel.append(gallery)}
 else{const gallery=el('div','lh775-cover-gallery');for(const [name,a,b] of [['Linen','#EFE5D8','#A78D78'],['Sage','#DFE8DB','#859D8D'],['Stone','#E3E8EA','#839AA4']]){const item=btn(name,()=>replace({gradient:{a,b,angle:135,text:'dark'}}));item.style.backgroundImage='linear-gradient(135deg,'+a+','+b+')';gallery.append(item)}const a=el('input'),b=el('input');a.type=b.type='color';a.value=validColor(draft.gradient?.a)?draft.gradient.a:'#EFE5D8';b.value=validColor(draft.gradient?.b)?draft.gradient.b:'#A78D78';a.setAttribute('aria-label','Gradient start');b.setAttribute('aria-label','Gradient end');a.oninput=b.oninput=()=>replace({gradient:{a:a.value,b:b.value,angle:135,text:'dark'}});panel.append(gallery,a,b)}}
 const head=el('div','lh775-cover-head');head.append(el('h3','','Cover image'));window.LifeHubContextHelp?.attach(head,'covers');
 controls.append(head,source,panel);
 for(const [key,labelText,options] of [['fit','Image fit',[['cover','Fill'],['contain','Fit']]],['position','Position',['center','top','bottom','left','right','custom'].map(v=>[v,v])]]){const wrap=el('label','lh775-field'),sel=el('select');wrap.append(el('span','',labelText));for(const [v,t] of options){const o=el('option','',t);o.value=v;sel.append(o)}sel.value=draft[key]||options[0][0];if(key==='position')sel.dataset.lh778Position='1';sel.onchange=()=>{draft[key]=sel.value;changed=true;paint()};wrap.append(sel);controls.append(wrap)}
 const range=el('input');range.type='range';range.min=0;range.max=55;range.value=Math.round((draft.overlay||0)*100);const rangeLabel=el('label','lh775-field'),value=el('span','','Dark overlay · '+range.value+'%');range.oninput=()=>{draft.overlay=Number(range.value)/100;value.textContent='Dark overlay · '+range.value+'%';changed=true;paint()};rangeLabel.append(value,range);controls.append(rangeLabel,window.LifeHubCoverAdjustmentControls(()=>({...draft,ctx}),patch=>{Object.assign(draft,patch);changed=true;paint();const pos=controls.querySelector('[data-lh778-position]');if(pos)pos.value=draft.position||'center'}));
 const footer=el('footer','lh775-cover-head');const remove=btn('Remove cover',()=>{if(!confirm('Remove only the cover? Your record and attachments will remain saved.'))return;replace({src:'',zoom:100,x:50,y:50,showText:true});mode='Upload';show()});const actions=el('div','lh775-actions');const cancel=btn('Cancel',()=>dialog.close());const apply=btn('Apply Design',async()=>{if(busy)return;if(!changed){dialog.close();return}busy=true;apply.disabled=close.disabled=cancel.disabled=remove.disabled=true;try{let ready={...draft};if(file||/^data:image\//.test(ready.src||'')){const upload=file||new File([await(await fetch(ready.src)).blob()],'gallery-cover.jpg',{type:'image/jpeg'});ready.attachment=await bridge.upload(upload,ctx.kind==='space'?'space-cover':ctx.kind==='home'?'home-card':ctx.kind,ctx.id);ready.src=ready.attachment.url}if(ready.src&&!/^https:\/\//i.test(ready.src)&&!ready.src.startsWith('/api/files/download?key=')&&!ready.src.startsWith('/book_covers/'))throw Error('Invalid cover image');bridge.commit(ctx,ready);save();busy=false;dialog.close();render();toast('Cover saved')}catch(e){busy=false;apply.disabled=close.disabled=cancel.disabled=remove.disabled=false;toast('Could not save cover: '+e.message)}},true);actions.append(cancel,apply);footer.append(remove,actions);dialog.append(heading,grid,footer);
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});dialog.addEventListener('close',()=>{release();dialog.remove()});const active=document.activeElement;dialog.addEventListener('close',()=>{if(active?.isConnected)active.focus()});document.body.append(dialog);show();paint();dialog.showModal();close.focus()
};

if(typeof view!=='undefined'&&view==='settings')renderSettings();
})();
