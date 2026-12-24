/* v748 — One unified, real Design Studio following Figma 39:5059/5348/5456/5580/5675. */
(function(){
'use strict';
if(typeof renderSettings!=='function')return;
const previous=renderSettings;
const THEMES=[
 {id:'signature',name:'Signature',accent:'#9B705B',bg:'#F6F3EE',paper:'#FFFDFA',cardOutline:'#E2DBD2',ink:'#292521',supportingText:'#756F69'},
 {id:'botanical',name:'Botanical',accent:'#718C74',bg:'#F0F4EF',paper:'#FFFFFF',cardOutline:'#D6E0D5',ink:'#29372D',supportingText:'#69776D'},
 {id:'lavender',name:'Lavender Mist',accent:'#936FA4',bg:'#F4F0F7',paper:'#FFFFFF',cardOutline:'#E2D9E8',ink:'#30283A',supportingText:'#77707E'},
 {id:'coastal',name:'Coastal Blue',accent:'#447DA0',bg:'#EDF4F8',paper:'#FFFFFF',cardOutline:'#D4E3EA',ink:'#243C4B',supportingText:'#647C88'},
 {id:'rose',name:'Rose Quartz',accent:'#B47A8A',bg:'#FAF1F3',paper:'#FFFFFF',cardOutline:'#EAD8DF',ink:'#493039',supportingText:'#826D77'},
 {id:'sand',name:'Sandstone',accent:'#AC8559',bg:'#F8F4E9',paper:'#FFFEFA',cardOutline:'#E7DCC7',ink:'#403427',supportingText:'#807563'},
 {id:'midnight',name:'Midnight',accent:'#96A8D7',bg:'#171D2E',paper:'#263049',cardOutline:'#445071',ink:'#F3F5FC',supportingText:'#B9C2D3'},
 {id:'mono',name:'Minimal Mono',accent:'#555555',bg:'#F6F6F6',paper:'#FFFFFF',cardOutline:'#DDDDDD',ink:'#222222',supportingText:'#777777'}
];
const ROLES=[
 ['accent','Highlight Color','Buttons, links and selected controls.'],
 ['bg','Page Background','The area behind your cards.'],
 ['paper','Card Background','The surface inside your cards.'],
 ['cardOutline','Card Outline','The border surrounding cards.'],
 ['ink','Main Text','Titles, headings and task names.'],
 ['supportingText','Supporting Text','Dates, descriptions and smaller details.']
];
const FONTS=[
 ['mixed','Georgia + Inter','Editorial','Georgia,serif'],
 ['system','Inter','Clean','Inter,system-ui,sans-serif'],
 ['rounded','Trebuchet MS','Rounded','Trebuchet MS,sans-serif'],
 ['serif','Georgia','Classic','Georgia,serif'],
 ['dmsans','DM Sans','Minimal','DM Sans,system-ui,sans-serif'],
 ['playfair','Playfair Display','Elegant','Playfair Display,Georgia,serif'],
 ['plexmono','IBM Plex Mono','Technical','IBM Plex Mono,monospace']
];
const SWATCHES=['#9B705B','#B59AA7','#F0E2DF','#A7B59E','#C9D1B8','#D8BFA7','#9E6E4E','#FFFFFF','#555555','#447DA0','#936FA4','#292521'];
const TABS=['Themes','Colors','Typography','Cards','Layout','Headers','Navigation','Branding'];
const VALID=/^#[0-9a-fA-F]{6}$/;
const validColor=(v,f)=>VALID.test(v||'')?v:f;
const contrast=v=>{const c=validColor(v,'#9B705B').slice(1),r=parseInt(c.slice(0,2),16),g=parseInt(c.slice(2,4),16),b=parseInt(c.slice(4,6),16);return (.2126*r+.7152*g+.0722*b)>155?'#1d1b19':'#ffffff'};
const elem=(tag,cls,content)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e};
const button=(label,cls,click)=>{const e=elem('button',cls,label);e.type='button';e.onclick=click;return e};
const section=(title,desc)=>{const s=elem('section','ds748-section');s.append(elem('h3','',title));return s};
const optionRow=(label,items,current,onPick)=>{const wrap=elem('div','ds748-option');wrap.append(elem('strong','',label));const row=elem('div','ds748-option-row');for(const [value,name] of items){const b=button(name,'ds748-choice'+(value===current?' active':''),()=>onPick(value));b.setAttribute('aria-pressed',String(value===current));row.append(b)}wrap.append(row);return wrap;};
function cardDetails(label, openGroups, hint, ...children){
  const group=elem('details','ds816-disclosure');
  group.open=openGroups.has(label);
  const summary=elem('summary');
  summary.append(elem('span','',label));
  if(hint)summary.append(elem('span','ds816-summary-hint',hint));
  group.append(summary,...children);
  group.ontoggle=()=>{if(group.isConnected){if(group.open)openGroups.add(label);else openGroups.delete(label)}};
  return group;
}
function renderImageCardsShared({editor,page,imageDraft,selection,refresh,update,bridge,openGroups=new Set()}){
    const I=window.LifeHubImageCardsV790;
    const panel=elem('section','ds748-section lh793-image-editor');panel.setAttribute('aria-label','Image cards');editor.append(panel);
    if(!I){panel.append(elem('p','ds748-help','Image card tools could not load. Refresh the page to retry.'));return;}
    if(!I.supportsPage(page)){panel.append(elem('p','ds748-help','Standalone cards are not available in this view.'));return;}
    const list=imageDraft[page]??=[];const selected=list.find(c=>c.id===selection.id)||list[0];
    const chooser=elem('div','ds816-image-picker');
    const add=button('+ Add Image Card','ds748-secondary',()=>{const c=I.create();list.push(c);selection.id=c.id;refresh()});
    panel.append(chooser);
    if(!selected){chooser.append(add);return;}
    const picker=elem('select');picker.setAttribute('aria-label','Image card');for(const c of list){const o=elem('option','',c.heading||c.alt||'Image card '+(list.indexOf(c)+1));o.value=c.id;picker.append(o);}picker.value=selected.id;picker.onchange=()=>{selection.id=picker.value;refresh()};const pickLabel=elem('label','ds748-text-field');pickLabel.append(elem('span','','Image card'),picker);chooser.append(pickLabel,add);
    
    panel.append(optionRow('Edit image card',['Image','Text','Link','Style'].map(x=>[x,x]),selection.tab,v=>{selection.tab=v;refresh()}));
    let fields=panel;
    function field(name,key,type='text',opts=[]){const wrap=elem('label','ds748-text-field');wrap.append(elem('span','',name));const n=elem(type==='select'?'select':type==='textarea'?'textarea':'input');if(type==='select'){for(const [v,label] of opts){const o=elem('option','',label);o.value=v;n.append(o)}}else if(type!=='textarea')n.type=type;if(type==='checkbox')n.checked=!!selected[key];else n.value=selected[key]??'';n.onchange=()=>{selected[key]=type==='checkbox'?n.checked:n.value;update()};wrap.append(n);fields.append(wrap);return n;}
    function range(name,key,min,max){const n=field(name,key,'range');n.min=min;n.max=max;n.value=selected[key]??16;n.oninput=()=>{selected[key]=Number(n.value);update()};}
    if(selection.tab==='Image'){
      const url=field('HTTPS image URL','src','url');const urlField=url.closest('label');url.onchange=()=>{if(url.value&&!I.safeSrc(url.value)){toast('Enter a valid HTTPS image URL');url.value=selected.src;return}selected.src=url.value;update()};
      const file=elem('input');file.type='file';file.accept='image/jpeg,image/png,image/webp,image/gif,image/avif';file.onchange=async()=>{const f=file.files?.[0];if(!f)return;if(!/^image\/(jpeg|png|webp|gif|avif)$/.test(f.type)||f.size>10*1024*1024){toast('Choose a supported image under 10 MB');return}if(!bridge?.upload){toast('Image upload unavailable');return}file.disabled=true;try{const a=await bridge.upload(f,'home-card',selected.id);if(!I.safeSrc(a.url))throw Error('Invalid uploaded image URL');selected.src=a.url;url.value=a.url;update()}catch(err){toast('Upload failed: '+err.message)}finally{file.disabled=false}};const drop=elem('div','lh793-drop');drop.append(elem('strong','','Drop an image here'),elem('small','','JPG, PNG or WebP'),button('Browse files','lh793-browse',()=>file.click()),file);file.hidden=true;drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging')};drop.ondragleave=()=>drop.classList.remove('dragging');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('dragging');if(e.dataTransfer.files.length){file.files=e.dataTransfer.files;file.onchange()}};panel.insertBefore(drop,url.parentElement);
      panel.append(urlField);
      fields=elem('div','ds816-options');
      field('Image fit','fit','select',[['cover','Cover'],['contain','Contain'],['fill','Fill']]);range('Horizontal focal point','x',0,100);range('Vertical focal point','y',0,100);
      panel.append(cardDetails('Fit and focal point',openGroups,{cover:'Cover',contain:'Contain',fill:'Fill'}[selected.fit]||'Cover',fields));
      fields=elem('div','ds816-options');
      field('Alternative text / card name','alt');
      panel.append(cardDetails('Alternative text',openGroups,selected.alt?.trim()?selected.alt.trim().slice(0,22):'Add description',fields));
    }else if(selection.tab==='Text'){
      field('Heading','heading');field('Subtitle or quote','subtitle','textarea');field('Font','font','select',['inherit','Georgia','Arial','Verdana','Trebuchet MS','Playfair Display','DM Sans','IBM Plex Mono'].map(x=>[x,x]));range('Heading size','size',12,48);field('Text color','color','color');field('Text alignment','align','select',['left','center','right'].map(x=>[x,x]));field('Vertical position','vertical','select',[['start','Top'],['center','Middle'],['end','Bottom']]);
    }else if(selection.tab==='Link'){
      const kind=field('Link type','linkType','select',[['none','No link'],['internal','Life Hub page'],['external','External website']]);kind.onchange=()=>{selected.linkType=kind.value;selected.link='';refresh()};if(selected.linkType==='internal')field('Destination','link','select',[['','Choose page'],...(I.destinations||I.pages).map(x=>[x,I.pageNames?.[x]||x])]);else if(selected.linkType==='external'){const dest=field('HTTPS destination','link','url');dest.onchange=()=>{if(dest.value&&!I.safeLink(dest.value)){dest.setCustomValidity('Enter a valid HTTPS URL starting with https://');dest.reportValidity();toast('Enter a valid HTTPS destination URL');return}dest.setCustomValidity('');selected.link=dest.value;update()};}if(selected.linkType!=='none')field('Optional button label','buttonLabel');
    }else{range('Image opacity','opacity',0,100);range('Dark overlay','shade',0,80);range('Corner radius','radius',0,32);field('Show border','border','checkbox');field('Shadow','shadow','select',[['inherit','Follow theme'],['none','None'],['soft','Soft']]);}
    panel.append(cardDetails('Manage card',openGroups,'Duplicate or delete',button('Duplicate','ds748-secondary',()=>{const c=I.create({...selected,id:undefined});list.push(c);selection.id=c.id;refresh()}),button('Delete image card','ds748-secondary',()=>{if(!confirm('Delete this image card?'))return;imageDraft[page]=list.filter(c=>c.id!==selected.id);selection.id='';refresh()})));
  }

window.LifeHubRenderImageCards=renderImageCardsShared;
function mount(){
  const host=document.querySelector('#main .lh744-fidelity #settingsBody');
  if(!host||settingsTab!=='appearance')return;
  host.replaceChildren();
  host.className='ds748-host';
  const original=JSON.parse(JSON.stringify(state.settings.appearance||{}));
  const draft=JSON.parse(JSON.stringify(original));
  for(const r of ROLES)draft[r[0]]=validColor(draft[r[0]],THEMES[0][r[0]]);
  draft.font=draft.font||'mixed';draft.cardStyle=draft.cardStyle||'elevated';draft.radius=Number.isFinite(Number(draft.radius))?Number(draft.radius):20;
  draft.contentWidth=draft.contentWidth||'standard';draft.sidebarWidth=draft.sidebarWidth||'standard';draft.density=draft.density||'comfortable';
  draft.textSize=draft.textSize||'standard';
  draft.outlineWidth=draft.outlineWidth!=null&&Number.isFinite(Number(draft.outlineWidth))?Math.max(0,Math.min(5,Number(draft.outlineWidth))):1;
  let banner=window.LifeHubHomeBannerStudio?.createDraft(()=>recordHistory());
  const bridge=window.LifeHubCoverBridge, pending=new Map(),M=window.LifeHubRefinementsV778;
  let scope='global',scopes=M.draft(state.settings.cardAppearanceV778),scopeOriginal=M.copy(scopes);
  let coverPage='Home',coverId='',coverSource='gallery',device=matchMedia('(max-width:760px)').matches?'mobile':matchMedia('(max-width:1100px)').matches?'tablet':'desktop',showCover=false;
  const pageIds={Home:'home',Today:'today',Calendar:'calendar',Spaces:'spaces',School:'school',Kitchen:'kitchen',Reading:'reading',Personal:'personal',Organizations:'organizations','Career & Work':'professional',Content:'content',Inbox:'inbox'};
  const pages=['Home','Today','Calendar','Spaces','School','Kitchen','Reading','Personal','Organizations','Career & Work','Content','Inbox'];const headerKey=()=>coverPage==='Organizations'&&headerOrg?'org:'+headerOrg:'space:'+pageIds[coverPage];
  function targets(){
    const spaces=state.spaces||[];
    if(coverPage==='Home')return (bridge?.homeCards()||[]).map(([id,label])=>({kind:'home',id,label}));
    if(coverPage==='Spaces')return spaces.map(x=>({kind:'space',id:x.id,label:x.name}));
    if(coverPage==='Inbox')return [];
    const records=coverPage==='School'?state.courses:coverPage==='Kitchen'?state.recipes:coverPage==='Reading'?state.books:null;
    if(records)return records.map(x=>({kind:coverPage==='School'?'course':coverPage==='Kitchen'?'recipe':'book',id:x.id,label:x.name||x.title}));
    const ids=coverPage==='Content'?['content']:coverPage==='Personal'?['personal']:coverPage==='Organizations'?['organizations']:['professional','career','career-work'];
    return spaces.filter(x=>ids.includes(x.id)).map(x=>({kind:'space',id:x.id,label:x.name}));
  }
  function coverKey(ctx){return ctx.kind+':'+ctx.id}
  function record(ctx){return ((ctx.kind==='course'?state.courses:ctx.kind==='recipe'?state.recipes:state.books)||[]).find(x=>String(x.id)===String(ctx.id))}
  function readCover(ctx){
    if(bridge)return bridge.read(ctx);
    const x=record(ctx)||{},c=state.settings.schoolFigma?.courseCards?.[ctx.id]||{};
    return {src:ctx.kind==='course'?(c.photo??x.coverUrl??''):ctx.kind==='recipe'?(x.photo||x.imageUrl||x.coverUrl||''):(x.cover||''),fit:c.fit||'cover',position:c.position||'center',overlay:ctx.kind==='course'?Number(c.overlay??18)/100:0};
  }
  function selectedCover(){const list=targets();return list.find(x=>String(x.id)===String(coverId))||list[0]}
  function coverDraft(ctx){const key=coverKey(ctx);if(!pending.has(key))pending.set(key,{...readCover(ctx),ctx,changed:false});return pending.get(key)}
  function disposeCovers(){for(const d of pending.values())if(d.blob)URL.revokeObjectURL(d.blob);pending.clear()}
  function updateCover(d,patch){Object.assign(d,patch,{changed:true});drawPreview()}
  function drawCoverPreview(){drawPreview()}
  function renderCover(inline=false){
    if(!bridge)return;
    const s=section('Cover Image',inline?'Update cover art for this card.':'Choose a page and card.');s.classList.add('ds748-cover');
    function select(label,values,value,onChange){const wrap=elem('label','ds748-text-field');wrap.append(elem('span','',label));const input=elem('select');for(const [v,l] of values){const o=elem('option','',l);o.value=v;o.selected=String(v)===String(value);input.append(o)}input.onchange=()=>onChange(input.value);wrap.append(input);return wrap}
    if(!inline)s.append(select('Page or Space',pages.map(p=>[p,p]),coverPage,v=>{coverPage=v;coverId='';coverSource='upload';render()}));
    const ctx=selectedCover();if(!ctx){s.append(elem('p','ds748-help','No image-enabled cards in this section yet.'));editor.append(s);return}
    coverId=ctx.id;const d=coverDraft(ctx);
    if(!inline)s.append(select('Card',targets().map(x=>[x.id,x.label]),coverId,v=>{coverId=v;render()}));
    const sources=[['upload','Upload'],['url','Image URL'],['gallery','Gallery']];if(ctx.kind==='space'||ctx.kind==='home')sources.push(['gradient','Gradient']);if(!sources.some(x=>x[0]===coverSource))coverSource='gallery';
    s.append(optionRow('Image source',sources,coverSource,v=>{coverSource=v;render()}));
    const replace=patch=>{if(d.blob)URL.revokeObjectURL(d.blob);updateCover(d,{file:null,blob:null,gradient:null,attachment:null,zoom:100,x:50,y:50,position:'center',...patch})};
    if(coverSource==='upload'){
      const file=elem('input');file.type='file';file.accept='image/jpeg,image/png,image/webp,image/gif,image/avif';file.style.position='absolute';file.style.opacity='0';file.style.width='1px';file.tabIndex=-1;
      file.onchange=()=>{const f=file.files?.[0];if(!f)return;if(!/^image\/(jpeg|png|webp|gif|avif)$/.test(f.type)||f.size>10*1024*1024){toast('Choose a supported image under 10 MB');return}const blob=URL.createObjectURL(f);replace({src:blob,blob,file:f});file.value=''};
      s.append(button('Browse files','ds748-secondary',()=>file.click()),file,elem('p','ds748-help','JPG, PNG, WebP, GIF or AVIF · up to 10 MB'));
    }else if(coverSource==='url'){
      const input=elem('input');input.type='url';input.placeholder='https://…';input.value=/^https:\/\//i.test(d.src)?d.src:'';
      s.append(input,button('Preview image','ds748-secondary',()=>{if(!/^https:\/\/[^\s"'<>]+$/i.test(input.value.trim()))return toast('Use a valid HTTPS image URL');replace({src:input.value.trim()})}));
    }else if(coverSource==='gallery'){
      const grid=elem('div','ds748-cover-gallery');for(const g of bridge.gallery()){const b=button(g.label,'ds748-secondary',()=>replace({src:g.src}));b.style.backgroundImage='url('+JSON.stringify(g.src)+')';grid.append(b)}s.append(grid);
    }else if(coverSource==='gradient'){
      const a=elem('input'),b=elem('input');a.type=b.type='color';a.value=d.gradient?.a||draft.bg;b.value=d.gradient?.b||draft.accent;const change=()=>replace({src:'',gradient:{a:a.value,b:b.value,angle:135,text:'dark'}});a.oninput=b.oninput=change;const presets=elem('div','ds775-gradient-presets');for(const [name,x,y] of [['Linen','#EFE5D8','#A78D78'],['Sage','#DFE8DB','#859D8D'],['Stone','#E3E8EA','#839AA4']]){const pick=button(name,'ds748-secondary',()=>{a.value=x;b.value=y;change()});pick.style.backgroundImage='linear-gradient(135deg,'+x+','+y+')';presets.append(pick)}s.append(presets,a,b);
    }
    if(ctx.kind!=='sample'){
      s.append(optionRow('Image fit',[['cover','Fill card'],['contain','Show full image']],d.fit,v=>{updateCover(d,{fit:v});render()}),select('Position',['center','top','bottom','left','right','custom'].map(x=>[x,x]),d.position,v=>updateCover(d,{position:v})));
      const range=elem('input');range.type='range';range.min=0;range.max=55;range.value=Math.round(d.overlay*100);const label=elem('label','ds748-range','Dark overlay · '+range.value+'%');range.oninput=()=>{label.firstChild.nodeValue='Dark overlay · '+range.value+'%';updateCover(d,{overlay:Number(range.value)/100})};label.append(range);s.append(label);
      s.append(window.LifeHubCoverAdjustmentControls(()=>d,patch=>updateCover(d,patch),()=>render()));
    }
    s.append(button('Remove cover','ds748-secondary',()=>{if(!confirm('Remove this cover only? Your record and attachments will stay saved.'))return;replace({src:'',zoom:100,x:50,y:50,showText:true});render()}));editor.append(s);
  }
  async function prepareCovers(){
    const ready=[];
    for(const d of pending.values()){if(!d.changed)continue;const ctx=d.ctx;if(!targetsForExistence(ctx))throw Error('Selected card no longer exists');let src=d.src,attachment=d.attachment;
      if(d.file||/^data:image\//.test(src)){const file=d.file||new File([await(await fetch(src)).blob()],'gallery-cover.jpg',{type:'image/jpeg'});attachment=await bridge.upload(file,ctx.kind==='space'?'space-cover':ctx.kind==='home'?'home-card':ctx.kind,ctx.id);src=attachment.url;}
      if(src&&!/^https:\/\//i.test(src)&&!src.startsWith('/api/files/download?key=')&&!/^\/book_covers\//.test(src))throw Error('Invalid cover image');ready.push({...d,src,attachment});
    }return ready;
  }
  function targetsForExistence(ctx){return ctx.kind==='home'||(ctx.kind==='space'?(state.spaces||[]).some(x=>String(x.id)===String(ctx.id)):!!record(ctx))}
  function commitCovers(ready){for(const d of ready){const ctx=d.ctx;if(bridge){bridge.commit(ctx,d);continue}const x=record(ctx);
    if(ctx.kind==='recipe'){x.photo=d.src;x.imageUrl='';x.coverUrl='';}
    else if(ctx.kind==='book')x.cover=d.src;
    else{const school=state.settings.schoolFigma??={};const cards=school.courseCards??={};cards[ctx.id]={...cards[ctx.id],photo:d.src,mode:d.src?'photo':'gradient',fit:d.fit,position:d.position,overlay:Math.round(d.overlay*100)};x.coverUrl=d.src;}
  }}
  const W=window.LifeHubWorkspaceV795;
  const navigationOriginal=W.read(state);
  let navigation=W.copy(navigationOriginal);const workspaceLocal={edit:'',hidden:false,search:'',candidate:''};
  let tab='Themes',role='accent',feedback='',saving=false;let headerDraft=JSON.parse(JSON.stringify(state.settings.headersV803||{})),headerOrg='',headerGroup='Content';const requestedHeader=window.LifeHubHeadersV803?.take();if(requestedHeader){tab='Headers';const [kind,...rest]=requestedHeader.split(':'),id=rest.join(':');if(kind==='org'){coverPage='Organizations';headerOrg=id;}else coverPage=Object.keys(pageIds).find(k=>pageIds[k]===id)||'Home';}let visualLayouts={};let imageDraft=M.copy(state.settings.imageCardsV790||{}),imageSelected='',imageTab='Image',cardMode='page';
  const cardGroups=new Set();
  const history=[];let cursor=-1,restoring=false;
  function snapshot(){
    const covers=Array.from(pending).filter(([,d])=>d.changed).map(([key,d])=>{
      const {file,blob,...data}=d;return {key,data:M.copy({...data,src:file?'':data.src}),file:file||null};
    });
    return {headers:M.copy(headerDraft),imageCards:M.copy(imageDraft),visualLayouts:M.copy(visualLayouts),appearance:M.copy(draft),scopes:M.copy(scopes),navigation:W.copy(navigation),covers,banner:banner?.snapshot?.()||null};
  }
  function equal(a,b){
    if(!a||!b)return false;
    const plain=x=>JSON.stringify({...x,covers:x.covers.map(({key,data})=>({key,data})),banner:x.banner?{draft:x.banner.draft,dirty:x.banner.dirty}:null});
    return plain(a)===plain(b)&&a.covers.every((x,i)=>x.file===b.covers[i]?.file)&&a.banner?.file===b.banner?.file;
  }
  function recordHistory(){
    if(restoring||saving)return;
    const next=snapshot();if(equal(next,history[cursor]))return;
    history.splice(cursor+1);history.push(next);if(history.length>50)history.shift();cursor=history.length-1;
    if(bottom.isConnected)updateActions();
  }
  function restore(next){
    restoring=true;
    try{
      for(const k of Object.keys(draft))delete draft[k];Object.assign(draft,M.copy(next.appearance));
      headerDraft=M.copy(next.headers||{});imageDraft=M.copy(next.imageCards||{});visualLayouts=M.copy(next.visualLayouts||{});scopes=M.copy(next.scopes);navigation=W.copy(next.navigation);workspaceLocal.candidate='';disposeCovers();
      for(const entry of next.covers){const d=M.copy(entry.data);if(entry.file){d.file=entry.file;d.blob=URL.createObjectURL(entry.file);d.src=d.blob;}pending.set(entry.key,d);}
      if(next.banner)banner?.restore?.(next.banner);
      render();
    }finally{restoring=false;}
  }
  const initialSnapshot=snapshot();
  const outer=elem('div','ds748-shell');
  const lead=elem('div','ds775-topbar');
  const back=button('‹ Settings','ds775-ghost',()=>{if(saving)return;if(!confirm('Leave Design Studio? Unapplied changes will be discarded.'))return;banner?.dispose();disposeCovers();lhSettingsActionV696('time')});lead.append(back,elem('h1','','Design Studio'));
  const work=elem('div','ds748-workspace');
  const eyebrow=elem('div','ds748-eyebrow','PERSONALIZATION');
  const title=elem('h2','','Themes');
  const subtitle=elem('p','ds748-subtitle');
  const tabs=elem('nav','ds748-tabs');tabs.setAttribute('aria-label','Design Studio sections');
  const content=elem('div','ds748-content');
  const editor=elem('div','ds748-editor');
  const preview=elem('aside','ds748-preview');
  const bottom=elem('footer','ds748-actions');
  content.append(editor,preview);
  const toolbar=elem('div','ds775-toolbar'),pageControl=elem('select');pageControl.setAttribute('aria-label','Preview page');for(const p of pages){const o=elem('option','',p);o.value=p;pageControl.append(o)}pageControl.onchange=()=>{coverPage=pageControl.value;headerOrg='';coverId='';showCover=false;render()};const devices=elem('div','ds775-devices');for(const v of ['desktop','tablet','mobile']){const x=button(v[0].toUpperCase()+v.slice(1),'ds748-secondary',()=>{device=v;if(tab==='Headers')render();else drawPreview();for(const y of devices.children)y.setAttribute('aria-pressed',String(y===x))});x.setAttribute('aria-pressed',String(v===device));devices.append(x)}toolbar.append(tabs,pageControl,devices);work.append(toolbar,content);lead.append(bottom);outer.append(lead,work);host.append(outer);
  const sectionSelect=elem('select','ds816-section-select');
  sectionSelect.setAttribute('aria-label','Design Studio section');
  for(const name of TABS){const option=elem('option','',name);option.value=name;sectionSelect.append(option);}
  sectionSelect.onchange=()=>{if(!saving){tab=sectionSelect.value;render()}};
  toolbar.append(sectionSelect);
  const previewTools=elem('div','ds816-preview-tools');
  const deviceSelect=elem('select','ds816-device-select');
  deviceSelect.setAttribute('aria-label','Preview device');
  for(const [value,name] of [['desktop','Desktop'],['tablet','Tablet'],['mobile','Phone']]){
    const option=elem('option','',name);option.value=value;deviceSelect.append(option);
  }
  deviceSelect.onchange=()=>devices.children[['desktop','tablet','mobile'].indexOf(deviceSelect.value)]?.click();
  const drawPreview=()=>{
    content.classList.toggle('lh785-studio-layout',tab==='Layout');preview.replaceChildren();const heading=elem('div','ds775-preview-heading');heading.append(elem('strong','','Live preview'));
    if(tab==='Cards'){deviceSelect.value=device;previewTools.append(pageControl,devices,deviceSelect);heading.append(previewTools);}
    else{toolbar.append(pageControl,devices);heading.append(elem('span','',coverPage+' · '+device));}
    preview.append(heading);
    if(tab==='Layout'&&window.LifeHubVisualLayout){const L=window.LifeHubVisualLayout,page=L.aliases[coverPage],key=page+':'+device;L.editor(preview,{page,d:device,embedded:true,theme:{'--ds-bg':draft.bg,'--ds-paper':draft.paper,'--ds-ink':draft.ink,'--ds-muted':draft.supportingText,'--ds-line':draft.cardOutline,'--ds-accent':draft.accent,'--ds-on-accent':contrast(draft.accent)},images:imageDraft,initial:visualLayouts[key]||L.read(page,device),onAdd:()=>{tab='Cards';render();},onChange:(l,dirty)=>{if(dirty)visualLayouts[key]=l;else delete visualLayouts[key];recordHistory()}});recordHistory();return;}
    const stage=elem('div','ds748-stage ds775-stage');stage.dataset.device=device;
    const pageTheme=coverPage==='Home'?window.LifeHubUniversalCustomize?.pageTheme?.('home'):window.LifeHubUniversalCustomize?.pageTheme?.(pageIds[coverPage]);
    const pageOverride=state.settings.universalCustomizeV737?.pages?.[pageIds[coverPage]];const custom=pageOverride?.follow===false;
    const look=custom?{...draft,...Object.fromEntries(ROLES.map(([k])=>[k,pageOverride[k]||draft[k]]))}:draft;
    for(const [k,v] of Object.entries({'--ds-bg':look.bg,'--ds-paper':look.paper,'--ds-ink':look.ink,'--ds-muted':look.supportingText,'--ds-line':look.cardOutline,'--ds-accent':look.accent,'--ds-on-accent':contrast(look.accent),'--ds-radius':Math.max(0,Math.min(32,draft.radius))+'px','--ds-outline':Math.max(0,Math.min(5,Number(draft.outlineWidth)||0))+'px'}))stage.style.setProperty(k,v);
    stage.style.setProperty('--ds-side',draft.sidebarWidth==='compact'?'74px':draft.sidebarWidth==='wide'?'112px':'94px');
    stage.style.setProperty('--ds-padding',draft.density==='compact'?'10px':draft.density==='spacious'?'24px':'16px');
    const previewFont=window.LifeHubTypography?.fonts?.find(x=>x.id===draft.font);stage.style.setProperty('--ds-font',previewFont?.body||'Inter,system-ui,sans-serif');stage.style.setProperty('--ds-heading-font',previewFont?.heading||previewFont?.body||'Inter,system-ui,sans-serif');stage.dataset.shadow=draft.shadowStrength||'low';
    stage.style.setProperty('--ds-scale',draft.textSize==='large'?'1.14':draft.textSize==='small'?'.88':'1');stage.dataset.card=draft.cardStyle;
    const personalized=tab==='Navigation'||tab==='Branding';let workspacePreview;if(personalized)workspacePreview=W.preview(stage,navigation,draft,device);else if(tab!=='Cards'){const bar=elem('div','ds775-preview-nav');bar.append(elem('strong','',draft.hubName||'Life Hub'),elem('span','','Home    Today    Calendar    Spaces    Inbox'));stage.append(bar);}
    const area=elem('div','ds748-stage-area');area.append(elem('h4','',tab!=='Cards'&&coverPage==='Home'?'Good morning.':coverPage));
    if(tab!=='Cards')area.append(elem('p','',new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})));
    const hero=elem('div','ds775-hero');if(tab!=='Cards'||cardMode==='page')area.append(hero);
    if(coverPage==='Home'&&banner){banner.mountPreview(hero)}else if(tab==='Headers'&&window.LifeHubHeadersV803){hero.style.background='transparent';hero.innerHTML=window.LifeHubHeadersV803.html(headerKey(),null,headerDraft,device);hero.style.color=look.ink;hero.style.setProperty('--lh-ink',look.ink);hero.style.setProperty('--lh-soft','color-mix(in srgb,'+look.accent+' 12%,'+look.paper+')');hero.style.setProperty('--lh-accent',look.accent);hero.style.setProperty('--lh-line',look.cardOutline);}else{hero.append(elem('strong','',coverPage),elem('span','','Your workspace'))}
    const cards=elem('div','ds748-stage-grid');if(draft.contentWidth==='focused')cards.classList.add('focused');if(draft.contentWidth==='wide')cards.classList.add('wide');
    const list=targets();const entries=list.length?list:[{kind:'sample',id:'empty',label:'No image-enabled cards yet'}];
    for(const ctx of entries.slice(0,16)){
      const c=elem('div','ds748-stage-card');c.tabIndex=0;c.setAttribute('role','button');c.setAttribute('aria-label','Select '+ctx.label);
      const selected=cardMode==='page'&&String(ctx.id)===String(selectedCover()?.id);if(tab==='Cards'&&scope==='card'&&selected)c.classList.add('ds775-selected');if(ctx.kind!=='sample')c.setAttribute('aria-pressed',String(tab==='Cards'&&scope==='card'&&selected));
      if(ctx.kind!=='sample'&&bridge){M.style(c,M.resolve(look,scopes,pageIds[coverPage],ctx));const v=coverDraft(ctx);const media=elem('div','ds775-cover-art');if(v.gradient){const g=v.gradient;media.style.backgroundImage='linear-gradient(135deg,'+validColor(g.a,look.bg)+','+validColor(g.b,look.accent)+')'}else if(v.src){media.style.backgroundImage='linear-gradient(rgba(0,0,0,'+(Number(v.overlay)||0)+'),rgba(0,0,0,'+(Number(v.overlay)||0)+')),url('+JSON.stringify(v.src)+')';media.style.backgroundSize=v.fit||'cover';media.style.backgroundPosition=v.position||'center'}else media.style.backgroundImage='linear-gradient(135deg,var(--ds-paper),var(--ds-line))';media.dataset.kind=ctx.kind;M.paint(media,v);if(v.showText!==false&&(v.src||v.gradient))media.append(elem('span','lh778-cover-overlay-label',ctx.label));c.append(media)}
      c.append(elem('strong','',ctx.label||'Untitled'));
      if(ctx.kind==='home'&&ctx.id==='professionalFollowup'){const items=(state.tasks||[]).filter(x=>x.status!=='Done'&&x.status!=='Archived'&&x.date>=todayISO()).sort((x,y)=>x.date.localeCompare(y.date)).slice(0,3);for(const x of items)c.append(elem('small','',x.title+' · '+x.date));}
      else if(ctx.kind==='home'&&ctx.id==='focus'){const row=elem('div','ds775-space-tiles');for(const sp of (personalized?W.spaceItems(navigation,'home'):W.homeSpaces(state).slice(0,3))){const tile=elem('span','',sp.name);tile.style.borderTopColor=validColor((state.spaces||[]).find(x=>x.id===sp.id)?.color,look.accent);row.append(tile)}c.append(row)}
      else if(ctx.kind==='home'&&ctx.id==='calendar'){const date=new Date(),month=elem('div','ds775-calendar');for(const wd of ['S','M','T','W','T','F','S'])month.append(elem('small','',wd));for(let i=0;i<new Date(date.getFullYear(),date.getMonth(),1).getDay();i++)month.append(elem('small'));for(let i=1;i<=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();i++){const day=elem('small',i===date.getDate()?'active':'',String(i));month.append(day)}c.append(month)}
      else if(ctx.kind==='space'){const sp=(state.spaces||[]).find(x=>String(x.id)===String(ctx.id));if(sp?.desc)c.append(elem('small','',sp.desc))}
      else if(ctx.kind!=='sample'){const x=record(ctx);if(x?.description)c.append(elem('small','',String(x.description).slice(0,100)))}
      const select=()=>{if(ctx.kind==='sample'||saving)return;coverId=ctx.id;tab='Cards';cardMode='page';scope='card';showCover=false;render()};c.onclick=select;c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select()}};cards.append(c);
    }
    if(tab==='Cards'&&window.LifeHubImageCardsV790){const anchor=cards.firstChild;for(const c of window.LifeHubImageCardsV790.list(pageIds[coverPage],imageDraft)){const n=window.LifeHubImageCardsV790.node(c,true);n.classList.toggle('lh793-selected',cardMode==='image'&&c.id===imageSelected);n.tabIndex=0;n.setAttribute('role','button');n.setAttribute('aria-label','Select '+(c.heading||c.alt||'image card'));n.onclick=()=>{imageSelected=c.id;cardMode='image';render()};n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();n.click()}};if(cardMode==='image'&&c.id===imageSelected)cards.prepend(n);else cards.insertBefore(n,anchor)}}
    area.append(cards);stage.append(area);workspacePreview?.finish();preview.append(stage);
    if(tab==='Cards'&&cardMode==='page'&&selectedCover())preview.append(elem('p','ds748-preview-note','Selected: '+selectedCover().label+' · Select a card to edit.'));
    recordHistory();
  };
  function renderTabs(){
    sectionSelect.value=tab;
    tabs.replaceChildren();
    for(const name of TABS){const b=button(name,'ds748-tab'+(tab===name?' active':''),()=>{if(!saving){tab=name;render()}});b.setAttribute('aria-current',String(tab===name));b.dataset.lh795Tab=name;tabs.append(b);}
    pageControl.value=coverPage;title.textContent=tab;
    subtitle.textContent={Themes:'Choose a coordinated look. All presets live in one place.',Colors:'Fine-tune individual colors, including card outlines and supporting text.',Typography:'Choose from seven typefaces and adjust text size.',Cards:'Customize shape, outlines and shadows.',Layout:'Choose page width, sidebar width and content spacing.',Headers:'Customize the selected workspace header.',Navigation:'Choose what appears in your workspace.',Branding:'Give your workspace a personal identity.'}[tab];
  }
  function renderThemes(){
    const s=section('Choose a theme','Eight coordinated looks. Select a theme, then customize individual colors under Colors.');
    const grid=elem('div','ds748-themes');
    const saved=draft.savedPresets&&typeof draft.savedPresets==='object'?Object.entries(draft.savedPresets).filter(([name,v])=>name!=='__proto__'&&v&&typeof v==='object').slice(0,20).map(([name,v])=>({...THEMES[0],...v,name,id:'saved:'+name})):[];
    const options=[...THEMES,...saved];
    for(const t of options){
      const b=elem('button','ds748-theme'+(draft.preset===t.id?' active':''));b.type='button';b.setAttribute('aria-pressed',String(draft.preset===t.id));b.setAttribute('aria-label','Choose '+t.name+' theme');
      const mock=elem('div','ds748-theme-mini');
      mock.style.setProperty('--mini-accent',t.accent);mock.style.setProperty('--mini-bg',t.bg);mock.style.setProperty('--mini-paper',t.paper);mock.style.setProperty('--mini-line',t.cardOutline);
      const rail=elem('span','ds748-mini-rail');rail.append(elem('i'),elem('i'),elem('i'));
      const content=elem('span','ds748-mini-cards');for(let i=0;i<6;i++)content.append(elem('i'));
      mock.append(rail,content);
      const dots=elem('span','ds748-theme-dots');for(const c of [t.accent,t.paper,t.cardOutline]){const d=elem('i');d.style.backgroundColor=c;dots.append(d);}
      b.append(mock,elem('strong','',t.name),dots);
      b.onclick=()=>{for(const [key] of ROLES)draft[key]=validColor(t[key],draft[key]);draft.preset=t.id;render();};
      grid.append(b);
    }
    s.append(grid);editor.append(s);
    const identity=section('Workspace identity','Set the name and tagline shown in your hub.');identity.hidden=true;
    for(const [key,label] of [['hubName','Workspace name'],['tagline','Tagline']]){
      const wrap=elem('label','ds748-text-field');wrap.append(elem('span','',label));const input=elem('input');input.type='text';input.value=draft[key]||'';input.maxLength=key==='hubName'?80:180;input.oninput=()=>{draft[key]=input.value;drawPreview();};wrap.append(input);identity.append(wrap);
    }
    editor.append(identity);const my=section('My Themes');my.append(button('Save current theme','ds748-secondary',()=>{const name=prompt('Theme name');if(!name||!name.trim()||['__proto__','constructor','prototype'].includes(name.trim()))return;draft.savedPresets={...(draft.savedPresets||{}),[name.trim().slice(0,60)]:Object.fromEntries(ROLES.map(([k])=>[k,draft[k]]))};draft.preset='saved:'+name.trim().slice(0,60);render()}));editor.append(my);
  }
  function renderColors(){
    const s=section('Color roles','Choose one of six color roles. Each circle shows its current color.');
    const grid=elem('div','ds748-role-grid');
    for(const [key,label] of ROLES){
      const b=elem('button','ds748-role'+(role===key?' active':''));b.type='button';b.setAttribute('aria-pressed',String(role===key));
      const dot=elem('span','ds748-role-circle');dot.style.backgroundColor=draft[key];b.append(elem('strong','',label),dot);b.onclick=()=>{role=key;render()};grid.append(b);
    }
    s.append(grid);editor.append(s);
    const current=ROLES.find(x=>x[0]===role);
    const color=section('Choose a color · '+current[1],current[2]);
    const row=elem('div','ds748-swatch-row');
    for(const c of SWATCHES){const b=elem('button','ds748-swatch'+(c.toLowerCase()===draft[role].toLowerCase()?' active':''));b.type='button';b.title=c;b.setAttribute('aria-label','Use '+c);b.style.backgroundColor=c;b.onclick=()=>{draft[role]=c;draft.preset='custom';render()};row.append(b);}
    color.append(row);
    const fields=elem('div','ds748-color-fields');
    const input=elem('input');input.type='color';input.value=draft[role];input.setAttribute('aria-label','Custom '+current[1]+' color');
    const text=elem('input');text.type='text';text.value=draft[role];text.maxLength=7;text.setAttribute('aria-label',current[1]+' HEX color');
    input.oninput=()=>{draft[role]=input.value;draft.preset='custom';text.value=input.value;drawPreview();};
    input.onchange=()=>render();
    text.onchange=()=>{if(!VALID.test(text.value)){text.setCustomValidity('Enter a six-digit HEX color, such as #9B705B');text.reportValidity();return;}text.setCustomValidity('');draft[role]=text.value;draft.preset='custom';render();};
    fields.append(elem('label','','Custom color'),input,text);
    const reset=button('Reset Color','ds748-secondary',()=>{draft[role]=THEMES[0][role];draft.preset='custom';render()});
    color.append(fields,reset);editor.append(color);
  }
  function renderTypography(){
    const s=section('Choose a font','Seven familiar font styles. Select one to update the live preview.');
    const grid=elem('div','ds748-font-grid');
    for(const [id,name,desc,face] of FONTS){
      const b=elem('button','ds748-font'+(draft.font===id?' active':''));b.type='button';b.setAttribute('aria-pressed',String(draft.font===id));
      const sample=elem('span','ds748-aa','Aa');sample.style.fontFamily=face;
      b.append(sample,elem('span','ds748-font-label'));b.lastChild.append(elem('strong','',name),elem('small','',desc));
      b.onclick=()=>{draft.font=id;render()};grid.append(b);
    }
    s.append(grid);editor.append(s);
    editor.append(optionRow('Text size',[['small','Small'],['standard','Default'],['large','Large']],draft.textSize,v=>{draft.textSize=v;render()}));renderWorkspacePreferences();
  }
  function renderImageCards(){const selection={get id(){return imageSelected},set id(v){imageSelected=v},get tab(){return imageTab},set tab(v){imageTab=v}};renderImageCardsShared({editor,page:pageIds[coverPage],imageDraft,selection,refresh:render,update:()=>{drawPreview();updateActions()},bridge,openGroups:cardGroups});}
  function renderCards(){
    const mode=elem('div','ds816-card-mode');
    mode.setAttribute('role','group');
    mode.setAttribute('aria-label','Card type');
    for(const [id,name] of [['page','Page cards'],['image','Image cards']]){
      const choice=button(name,'ds748-choice',()=>{cardMode=id;render();editor.querySelector('[aria-pressed="true"]')?.focus()});
      choice.setAttribute('aria-pressed',String(cardMode===id));mode.append(choice);
    }
    editor.append(mode);
    if(cardMode==='image'){renderImageCards();return;}
    const s=section('Card appearance');const ctx=selectedCover(),page=pageIds[coverPage];
    if(scope==='card'&&!ctx)scope='page';
    const scopeLabel=elem('label','ds748-text-field');const scopeControl=elem('select');scopeControl.setAttribute('aria-label','Apply to');
    for(const [v,name] of [['global','Global'],['page','This page'],...(ctx?[['card','Selected card']]:[])]){
      const o=elem('option','',name);o.value=v;scopeControl.append(o);
    }
    scopeControl.value=scope;scopeControl.onchange=()=>{scope=scopeControl.value;showCover=false;render();editor.querySelector('[data-ds816-scope]')?.focus()};
    scopeControl.dataset.ds816Scope='';scopeLabel.append(elem('span','','Apply to'),scopeControl);s.append(scopeLabel);
    if(scope==='card'&&ctx){const wrap=elem('label','ds748-text-field');wrap.append(elem('span','','Card'));const sel=elem('select');for(const t of targets()){const opt=elem('option','',t.label);opt.value=t.id;sel.append(opt)}sel.value=ctx.id;sel.onchange=()=>{coverId=sel.value;render()};wrap.append(sel);s.append(wrap)}
    else s.append(elem('p','ds748-help',scope==='global'?'Workspace defaults. Pages and cards inherit these unless overridden.':'Only '+coverPage+' changes.'));
    const ov=scope==='global'?draft:scope==='page'?scopes.pages[page]:scopes.cards[M.key(ctx)];
    const effective=M.resolve(draft,scopes,scope==='global'?'':page,scope==='card'?ctx:null);
    const change=(k,v)=>{if(scope==='global')draft[k]=v;else M.patch(scopes,scope,page,ctx,{[k]:v});drawPreview()};
    editor.append(s);
    const settings=section(scope==='global'?'Default appearance':ov?'Custom appearance':'Inherited appearance');
    if(scope!=='global'&&!ov){settings.append(elem('p','ds748-help','Following '+(scope==='card'?coverPage:'global')+' appearance.'),button('Customize '+(scope==='card'?'this card':'this page'),'ds748-primary',()=>{M.patch(scopes,scope,page,ctx,{});render()}));}
    else{
      const radiusHint=(effective.radius??16)===0?'Sharp':(effective.radius??16)>=24?'Pill':'Rounded';
      const colorsHint=scope==='global'?'Default':ov?.paper?'Custom':'From page';
      const borderHint=scope==='global'?'Default':(ov?.outlineWidth!=null||ov?.shadowStrength!=null)?'Custom':'From page';
      const range=(name,key,min,max)=>{const wrap=elem('label','ds748-range'),line=elem('span'),out=elem('output','',String(effective[key]??(key==='radius'?16:1))+' px'),input=elem('input');line.append(elem('strong','',name),out);input.type='range';input.min=min;input.max=max;input.value=effective[key]??(key==='radius'?16:1);input.oninput=()=>{change(key,Number(input.value));out.textContent=input.value+' px'};wrap.append(line,input);return wrap};
      settings.append(cardDetails('Shape and size',cardGroups,radiusHint,range('Corner radius','radius',0,32)));const swatches=elem('div','ds748-swatch-row');for(const c of [draft.paper,'#E9DFD3','#DDE6D9','#DFE7EC','#F0DEDA']){const pick=button('','ds748-swatch'+(c===effective.paper?' active':''),()=>{change('paper',c);render()});pick.style.backgroundColor=c;pick.setAttribute('aria-label','Use '+c);swatches.append(pick)}const custom=elem('input');custom.type='color';custom.value=effective.paper||draft.paper;custom.setAttribute('aria-label','Custom card background');custom.oninput=()=>change('paper',custom.value);settings.append(cardDetails('Colors',cardGroups,colorsHint,swatches,custom));const label=elem('label','lh778-check');const ck=elem('input');ck.type='checkbox';ck.checked=(effective.outlineWidth??1)>0;ck.onchange=()=>{change('outlineWidth',ck.checked?1:0);render()};label.append(ck,document.createTextNode('Show card border'));settings.append(cardDetails('Borders and shadows',cardGroups,borderHint,label,range('Border width','outlineWidth',0,5),optionRow('Shadow',[['none','None'],['low','Soft'],['medium','Elevated']],effective.shadowStrength||'low',v=>{change('shadowStrength',v);render()})));
    }
    editor.append(settings);
    if(scope==='card'&&ctx){const cover=section('Cover image');cover.append(button(showCover?'Appearance':'Change cover','ds748-secondary',()=>{showCover=!showCover;render()}));editor.append(cover);if(showCover)renderCover(true);}
    if(scope!=='global')editor.append(button(scope==='card'?'Reset card to inherited':'Reset page to global','ds748-secondary',()=>{M.reset(scopes,scope,page,ctx);render()}));
  }
  function renderWorkspacePreferences(){
    const s=section('Workspace layout','Choose how wide your pages are and how much space separates content.');
    const rows=[
      ['Content width','contentWidth',[['focused','Narrow'],['standard','Standard'],['wide','Wide']]],
      ['Sidebar width','sidebarWidth',[['compact','Narrow'],['standard','Standard'],['wide','Wide']]],
      ['Content spacing','density',[['compact','Compact'],['comfortable','Comfortable'],['spacious','Spacious']]]
    ];
    for(const [label,key,options] of rows)s.append(optionRow(label,options,draft[key],v=>{draft[key]=v;render()}));
    editor.append(s);
    const nav=section('Navigation','Choose where Life Hub opens.');
    nav.append(optionRow('Starting page',[['home','Home'],['today','Today']],navigation.startView,v=>{navigation.startView=v;render()}));
    editor.append(nav);
  }
  
  function renderLayout(){const s=section('Layout');s.append(elem('p','ds748-help','Drag cards on the canvas, pull edges to resize, and drop cards into the hidden tray.'));editor.append(s);}
  function updateActions(){
    bottom.replaceChildren();
    bottom.append(elem('span','ds775-draft','Draft'));
    const actions=elem('div','ds748-action-group');
    const undo=button('Undo','ds748-secondary',()=>{if(!saving&&cursor>0)restore(history[--cursor])});
    const redo=button('Redo','ds748-secondary',()=>{if(!saving&&cursor<history.length-1)restore(history[++cursor])});
    undo.disabled=saving||cursor<=0;redo.disabled=saving||cursor>=history.length-1;
    actions.append(undo,redo,button('Reset','ds748-secondary',()=>{if(saving)return;restore(initialSnapshot);recordHistory()}));
    const apply=button('Apply Design','ds748-primary',async()=>{
      if(saving)return;saving=true;apply.disabled=true;
      let next,ready,preparedHeaders;try{next=await banner?.prepare();ready=await prepareCovers();preparedHeaders=await window.LifeHubHeadersV803?.prepare(headerDraft)||M.copy(headerDraft);}catch(err){saving=false;apply.disabled=false;toast('Unable to save design: '+err.message);return;}
      if(next)window.LifeHubHomeBannerStudio.commit(next);commitCovers(ready);disposeCovers();
      const updated={...draft,hubName:(draft.hubName||'').trim()||'My Life Hub',tagline:(draft.tagline||'').trim()};
      for(const [key] of ROLES)updated[key]=validColor(updated[key],THEMES[0][key]);
      Object.assign(state.settings.appearance,updated);state.settings.cardAppearanceV778=M.copy(scopes);
      state.settings.headersV803=preparedHeaders;state.settings.imageCardsV790=M.copy(imageDraft);W.commit(state,navigation,navigationOriginal);for(const [key,l] of Object.entries(visualLayouts)){const [page,d]=key.split(':');window.LifeHubVisualLayout?.commit(page,d,l);}
      // Reuse the app's existing save/sync and appearance application paths.
      save();applyAppearance();
      feedback='Design applied and saved.';
      toast('Design saved');
      banner?.dispose();saving=false;renderSettings();
    });
    if(tab==='Layout'||tab==='Cards')actions.append(button('Cancel','ds748-secondary',()=>{restore(initialSnapshot);recordHistory()}));actions.append(apply);bottom.append(actions);
    if(feedback)bottom.append(elem('span','ds748-feedback',feedback));
  }
  function render(){banner??=window.LifeHubHomeBannerStudio?.createDraft(()=>recordHistory());editor.replaceChildren();outer.classList.toggle('ds816-cards',tab==='Cards');renderTabs();if(tab==='Themes')renderThemes();else if(tab==='Colors')renderColors();else if(tab==='Typography')renderTypography();else if(tab==='Cards')renderCards();else if(tab==='Navigation'||tab==='Branding')W.renderPanel({editor,tab,draft,d:navigation,local:workspaceLocal,refresh:render,update:()=>{drawPreview();updateActions()}});else if(tab==='Headers'){const s=section('Space header','Customize the selected page. Changes remain drafts until Apply Design.');const controls=elem('div');s.append(controls);editor.append(s);if(coverPage==='Home'&&banner){drawPreview();banner.mount(controls);updateActions();return;}if(coverPage==='Organizations'){const l=elem('label','ds748-text-field');l.append(elem('span','','Organization scope'));const select=elem('select');for(const [id,name] of [['','All organizations'],...(state.orgs||[]).map(o=>[o.id,o.name])]){const o=elem('option','',name);o.value=id;select.append(o);}select.value=headerOrg;select.onchange=()=>{headerOrg=select.value;render()};l.append(select);s.insertBefore(l,controls);}controls.dataset.headerGroup=headerGroup;window.LifeHubHeadersV803?.controls(controls,headerDraft,headerKey(),device,()=>{drawPreview();recordHistory()},()=>{headerGroup=controls.dataset.headerGroup;render()});}else renderLayout();drawPreview();updateActions();}
  render();
}
renderSettings=function(){
  // Previous v746 overlay must not insert a second editor or duplicate controls.
  if(typeof window.LifeHubCloseInlineDesignStudio==='function')window.LifeHubCloseInlineDesignStudio();
  const opener=window.LifeHubOpenInlineDesignStudio;
  window.LifeHubOpenInlineDesignStudio=undefined;
  try{previous()}finally{window.LifeHubOpenInlineDesignStudio=opener}
  if(settingsTab==='appearance')mount();
};
if(typeof view!=='undefined'&&view==='settings')renderSettings();
})();
