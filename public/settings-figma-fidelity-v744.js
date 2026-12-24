/* Life Hub v744: faithful Settings layout. Presentation-only upgrade; original handlers and state remain authoritative. */
(function(){
  'use strict';
  if(typeof renderSettings!=='function' || typeof LH_SETTINGS_GROUPS_V696==='undefined') return;
  const previousRenderSettings=renderSettings;
  const create=(tag,cls,txt)=>{
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(txt!==undefined)n.textContent=txt;
    return n;
  };
  const move=(node,parent)=>{if(node&&parent)parent.appendChild(node);return node;};
  function title(card,heading,description){
    if(!card)return;
    const h=card.querySelector('.sectionTitle');
    if(h)h.textContent=heading;
    const eyebrow=card.querySelector('.eyebrow');
    if(eyebrow)eyebrow.textContent=description||'YOUR PREFERENCES';
  }
  function preview(kind){
    const box=create('div','lh744-preview');
    box.setAttribute('aria-hidden','true');
    const rail=create('div','lh744-preview-rail');
    for(let i=0;i<5;i++)rail.appendChild(create('i'));
    const page=create('div','lh744-preview-page');
    page.appendChild(create('strong','',kind==='today'?'Today':kind==='spaces'?'Spaces':'My Life Hub'));
    const grid=create('div','lh744-preview-grid');
    for(let i=0;i<6;i++){const cell=create('div');cell.appendChild(create('i'));grid.appendChild(cell);}
    page.appendChild(grid);box.append(rail,page);return box;
  }
  function prepareShell(shell){
    shell.classList.add('lh744-fidelity');
    const side=shell.querySelector('.lhSettingsSideV696');
    const main=shell.querySelector('.lhSettingsMainV696');
    if(!side||!main)return;
    const search=side.querySelector('.lh743-search');
    const categories=side.querySelector('.lhSettingsCategoryNavV696');
    const back=side.querySelector('#lhSettingsAllV696');
    const header=create('header','lh744-header');
    const heading=create('div','lh744-heading');
    heading.append(create('div','lh744-kicker','LIFE HUB'),create('h1','', 'Settings'),create('p','', 'Personalize your workspace.'));
    header.appendChild(heading);
    if(search)header.appendChild(search);
    shell.insertBefore(header,side);
    if(categories){shell.insertBefore(categories,main);categories.setAttribute('aria-label','Settings categories');}
    const detail=!!main.querySelector('#settingsBody');
    if(detail&&back){
      const crumb=create('div','lh744-breadcrumb');
      back.textContent='All settings';
      back.setAttribute('aria-label','Return to all Settings categories');
      crumb.appendChild(back);
      main.insertBefore(crumb,main.firstChild);
    }
    const subnav=main.querySelector('.lhSettingsSectionNavV696');
    if(subnav)main.insertBefore(subnav,main.querySelector('.lhSettingsDetailGridV696'));
    if(side.parentElement)side.remove();
    if(!detail)directory(main);
  }
  function directory(main){
    for(const card of main.querySelectorAll('.lhSettingsDirectoryRowV696')){
      const group=LH_SETTINGS_GROUPS_V696.find(g=>g.id===card.dataset.lhSettingsGroup);
      if(!group)continue;
      card.replaceChildren();
      const head=create('strong','lh744-directory-title',group.title);
      const items=create('span','lh744-directory-items');
      for(const item of group.tabs)items.append(create('span','',item[1]));
      const open=create('span','lh744-directory-open','Open');
      open.setAttribute('aria-hidden','true');
      card.append(head,items,open);
    }
  }
  function sectionCard(heading,description,cls){
    const card=create('section','surface card '+(cls||''));
    card.appendChild(create('h2','sectionTitle',heading));
    if(description)card.appendChild(create('p','small muted',description));
    return card;
  }
  function addThemePresets(card){
    if(!card||card.querySelector('.lh744-theme-presets'))return;
    const presets=[
      {name:'Signature',accent:'#a47466',bg:'#ffffff',paper:'#ffffff',ink:'#302b2a',colors:['#a47466','#d3b1a6','#f2e9e5']},
      {name:'Botanical',accent:'#718c74',bg:'#ffffff',paper:'#ffffff',ink:'#27372c',colors:['#718c74','#a6b9a3','#ebf1e8']},
      {name:'Lavender Mist',accent:'#936fa4',bg:'#ffffff',paper:'#ffffff',ink:'#302c38',colors:['#936fa4','#b9a4c6','#f0eaf4']}
    ];
    const group=create('div','lh744-theme-presets');
    for(const p of presets){
      const button=create('button','lh744-theme-preset');
      button.type='button';button.setAttribute('aria-label','Preview '+p.name+' theme');
      const mini=create('span','lh744-preset-mini');mini.style.setProperty('--lh744-preset-accent',p.colors[0]);mini.style.setProperty('--lh744-preset-soft',p.colors[2]);
      mini.append(create('i'),create('i'),create('i'),create('i'),create('i'),create('i'));
      const label=create('strong','',p.name),swatches=create('span','lh744-preset-dots');
      for(const color of p.colors){const dot=create('i');dot.style.backgroundColor=color;swatches.appendChild(dot);}
      button.append(mini,label,swatches);
      button.onclick=()=>{
        for(const [id,value] of [['accentColor',p.accent],['bgColor',p.bg],['paperColor',p.paper],['inkColor',p.ink]]){
          const el=document.getElementById(id);
          if(el){el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));}
        }
        for(const b of group.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));
      };
      group.appendChild(button);
    }
    const swatches=card.querySelector('.swatches');
    if(swatches){const adv=create('details','lh744-advanced-colors');adv.appendChild(create('summary','', 'Fine-tune individual colors'));while(swatches.nextSibling)adv.appendChild(swatches.nextSibling);adv.appendChild(swatches);card.appendChild(adv);}
    card.appendChild(group);
    const note=create('p','small muted lh744-preset-help','Choose a starting look, then save your appearance. You can customize every color.');
    card.appendChild(note);
  }
  function addCardStyles(card){
    if(!card||card.querySelector('.lh744-card-style-choices'))return;
    const select=card.querySelector('#cardStyle');
    if(!select)return;
    const row=create('div','lh744-card-style-choices');
    for(const [value,label] of [['flat','Flat'],['elevated','Elevated'],['soft','Soft']]){
      const button=create('button','lh744-card-choice');
      button.type='button';button.dataset.style=value;
      const sample=create('span','lh744-card-sample '+value);
      button.append(sample,create('strong','',label));
      button.onclick=()=>{select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));update();};
      row.appendChild(button);
    }
    function update(){for(const b of row.children)b.setAttribute('aria-pressed',String(b.dataset.style===select.value));}
    select.addEventListener('change',update);
    card.insertBefore(row,card.querySelector('.formgrid')||card.firstChild);
    update();
  }
  function appearance(body){
    // Universal Customize moves the original appearance .stack into a details element.
    // The controls must be found anywhere within the Settings body before moving them to the visible grid.
    const source=body.querySelector('.stack');
    if(!source)return;
    const identity=source.querySelector('#hubName')?.closest('.surface.card');
    const colors=source.querySelector('#accentColor')?.closest('.surface.card');
    const cardStyle=source.querySelector('#cardStyle')?.closest('.surface.card');
    const layout=source.querySelector('#contentWidth')?.closest('.surface.card');
    const typography=body.querySelector('.lh743-picker')?.closest('.surface.card');
    const studio=body.querySelector('#uc-global-open')?.closest('.surface.card');
    const live=source.querySelector('.lhSettingsAppearancePreviewV696');
    const actions=source.querySelector('.lhSettingsSaveV696');
    const save=source.querySelector('#saveAppearance');
    const grid=create('div','lh744-appearance-grid');
    if(studio){
      studio.classList.add('lh744-studio','lh744-full');
      title(studio,'Design Studio','Personalize your entire hub.');
      if(!studio.querySelector('.lh744-preview'))studio.appendChild(preview('home'));
      move(studio,grid);
    }else{
      const studioCard=sectionCard('Design Studio','Use the appearance tools below to personalize your hub.','lh744-full lh744-studio');
      studioCard.appendChild(preview('home'));grid.appendChild(studioCard);
    }
    if(typography){
      title(typography,'Typography','Choose a font. Preview updates as you select.');
      typography.classList.add('lh744-full','lh744-typography');
      const tileList=typography.querySelector('.lh743-font-grid');
      if(tileList)tileList.addEventListener('click',e=>{
        const button=e.target.closest('button[data-font]');
        const selector=document.getElementById('fontStyle');
        if(button&&selector)selector.value=button.dataset.font;
      });
      move(typography,grid);
    }
    if(colors){
      title(colors,'Theme presets','Preview a coordinated look.');
      colors.classList.add('lh744-theme');
      addThemePresets(colors);move(colors,grid);
    }
    if(cardStyle){
      title(cardStyle,'Card style','Shape, depth and outlines.');
      cardStyle.classList.add('lh744-card-styling');
      addCardStyles(cardStyle);move(cardStyle,grid);
    }
    if(identity){title(identity,'Workspace identity','Name and tagline.');move(identity,grid);}
    if(layout){title(layout,'Display & layout','Global density and width.');move(layout,grid);}
    const footer=create('div','lh744-full lh744-save-footer');
    if(actions)move(actions,footer);
    if(save)move(save,footer);
    grid.appendChild(footer);
    const extra=create('details','lh744-extra');
    extra.appendChild(create('summary','', 'More appearance controls'));
    if(live)extra.appendChild(live);
    while(source.firstChild)extra.appendChild(source.firstChild);
    body.replaceChildren(grid);
    if(extra.children.length>1)body.appendChild(extra);
  }
  function home(body){
    const details=body.querySelector('details.lhSettingsLegacyDetailsV696');
    const source=details?.querySelector('.stack');
    if(!source)return;
    const identity=source.querySelector('#homeName')?.closest('.surface.card');
    const sections=source.querySelector('.todayOrder')?.closest('.surface.card');
    const favorites=source.querySelector('[data-home-fav]')?.closest('.surface.card');
    const editor=body.querySelector('.lhSettingsSharedHomeV696 .surface.card');
    const grid=create('div','lh744-tab-grid');
    const lead=sectionCard('Your personal launchpad','Preview your Home page.','lh744-lead');
    lead.appendChild(preview('home'));
    grid.appendChild(lead);
    if(identity){title(identity,'Header & identity','Edit your greeting and header.');move(identity,grid);}
    if(sections){title(sections,'Choose what appears on Home','Arrange cards and featured Spaces.');move(sections,grid);}
    if(favorites){title(favorites,'Featured Spaces','Choose and arrange visible Spaces.');favorites.appendChild(preview('spaces'));move(favorites,grid);}
    if(editor){title(editor,'Layout editor','Use the existing visual editor to customize your Home.');editor.classList.add('lh744-full');move(editor,grid);}
    const extra=create('details','lh744-extra');extra.append(create('summary','', 'Additional Home options'));
    while(source.firstChild)extra.appendChild(source.firstChild);
    body.replaceChildren(grid);
    if(extra.children.length>1)body.appendChild(extra);
  }
  function today(body){
    const source=body.querySelector(':scope > .stack');
    if(!source)return;
    const grid=create('div','lh744-tab-grid');
    const lead=sectionCard('Today preview','Personalize your daily panels.','lh744-lead');
    lead.appendChild(preview('today'));grid.appendChild(lead);
    const cards=Array.from(source.children).filter(n=>n.classList?.contains('card'));
    if(cards[0]){title(cards[0],'Daily preferences','Task display and planning controls.');move(cards[0],grid);}
    if(cards[1]){title(cards[1],'Your daily panels','Order, visibility and size.');cards[1].classList.add('lh744-full');move(cards[1],grid);}
    while(source.firstChild)grid.appendChild(source.firstChild);
    body.replaceChildren(grid);
  }
  function addIllustrativePanel(titleText,subtitle,items){
    const card=sectionCard(titleText,subtitle);
    const list=create('div','lh744-illustrative-list');
    for(const item of items)list.appendChild(create('div','',item));
    card.appendChild(list);return card;
  }
  function enhanceSpaces(body){
    const source=body.querySelector(':scope > .stack');
    const gallery=body.querySelector('.lhSettingsGalleryV696');
    const grid=create('div','lh744-tab-grid');
    const lead=sectionCard('Manage Spaces','Gallery, covers, order and visibility.','lh744-full');
    const galleryItems=create('div','lh744-space-cards');
    const spaces=typeof state!=='undefined'&&Array.isArray(state.spaces)?state.spaces:[];
    for(const item of spaces.slice(0,9)){
      const box=create('div','lh744-space-card');
      box.appendChild(preview('spaces'));
      box.appendChild(create('strong','',item.name||'Space'));
      box.appendChild(create('small','',item.visible===false?'Hidden':'Visible'));
      galleryItems.appendChild(box);
    }
    if(!spaces.length)galleryItems.appendChild(create('p','small muted','No Spaces created yet.'));
    lead.appendChild(galleryItems);grid.appendChild(lead);
    if(gallery){title(gallery,'Gallery preview','Choose how your Spaces appear.');gallery.appendChild(preview('spaces'));move(gallery,grid);}
    if(source){for(const node of Array.from(source.children))grid.appendChild(node);}
    body.replaceChildren(grid);
  }
  function enhanceImports(body){
    const source=body.querySelector(':scope > .stack');
    const intro=body.querySelector('.lhSettingsImportIntroV696');
    const grid=create('div','lh744-tab-grid');
    const lead=sectionCard('Bring outside databases into Life Hub','Guided file and CSV import.','lh744-full');
    const steps=create('div','lh744-import-steps');
    for(const [i,name] of ['Choose file','Map fields','Review','Confirm'].entries()){
      const box=create('div');box.appendChild(create('strong','',String(i+1).padStart(2,'0')));box.appendChild(create('span','',name));steps.appendChild(box);
    }
    lead.appendChild(steps);grid.appendChild(lead);
    if(source)for(const child of Array.from(source.children))grid.appendChild(child);
    if(intro)intro.remove();
    grid.appendChild(addIllustrativePanel('What you see before confirming','Review before importing; no data changes until you confirm.',['Destination','Matching records','Likely duplicates']));
    body.replaceChildren(grid);
  }
  function enhanceNotifications(body){
    const source=body.querySelector(':scope > .stack');
    if(!source)return;
    const cards=Array.from(source.children).filter(n=>n.classList?.contains('card'));
    const grid=create('div','lh744-tab-grid');
    if(cards[0]){title(cards[0],'Reminders','Daily briefing and device alerts.');grid.appendChild(cards[0]);}
    grid.appendChild(addIllustrativePanel('Notification preview','Examples only, not live records.',['Daily briefing · Upcoming items','Reminder · Event starts soon','Task due · Today']));
    if(cards[1]){title(cards[1],'Device settings','Browser permission and app installation.');grid.appendChild(cards[1]);}
    const quiet=sectionCard('Quiet hours','Your configured quiet period.');
    const values=[...source.querySelectorAll('input[type=time]')].map(x=>x.value).filter(Boolean);
    quiet.appendChild(create('div','lh744-quiet-times',values.length>=2?values.slice(0,2).join('  —  '):'Manage quiet times using the fields on this page.'));
    quiet.appendChild(create('div','lh744-quiet-track'));
    grid.appendChild(quiet);
    for(const child of Array.from(source.children))grid.appendChild(child);
    body.replaceChildren(grid);
  }
  function enhanceCloud(body){
    const source=body.querySelector(':scope > .stack');
    if(!source)return;
    const grid=create('div','lh744-tab-grid');
    for(const child of Array.from(source.children))grid.appendChild(child);
    const first=grid.querySelector('.surface.card');
    if(first)title(first,'Your Life Hub on every device','Your current synchronization and connection information.');
    body.replaceChildren(grid);
  }
  function enhanceSimple(body,tab){
    const source=body.querySelector(':scope > .stack');
    if(!source)return;
    const grid=create('div','lh744-tab-grid');
    const map={
      navigationV696:['Where your hub opens','Choose your starting page and quick access links.'],
      time:['Time & region','Display formats and time zone.'],
      integrations:['Connected apps','Your available integrations and source connections.'],
      historyV696:['Import history','Review your past imported records.'],
      data:['Backup & maintenance','Secure exports and safe updates.'],
      restoreV696:['Restore & recovery','Safely restore saved information.']
    };
    if(!map[tab])return;
    for(const child of Array.from(source.children))grid.appendChild(child);
    const first=grid.querySelector('.surface.card');
    if(first)title(first,...map[tab]);
    if(tab==='restoreV696')grid.classList.add('lh744-restoration');
    body.replaceChildren(grid);
  }
  function general(body,tab){
    if(tab==='spaces'){enhanceSpaces(body);return;}
    if(tab==='imports'){enhanceImports(body);return;}
    if(tab==='notifications'){enhanceNotifications(body);return;}
    if(tab==='cloud'){enhanceCloud(body);return;}
    if(tab==='historyV696'){
      const card=body.querySelector(':scope > .surface.card');
      if(card){const grid=create('div','lh744-tab-grid');grid.appendChild(card);body.replaceChildren(grid);}
      return;
    }
    enhanceSimple(body,tab);
  }
  // Opening Settings through the global menu starts at the Figma overview, rather than an arbitrary previously selected panel.
  const previousSetView=setView;
  setView=function(next){
    if(next==='settings' && view!=='settings'){
      lhSettingsCategoryV696='overview';
      lhSettingsPreviousTabV696=settingsTab;
    }
    return previousSetView(next);
  };
  renderSettings=function(){
    previousRenderSettings();
    const shell=document.querySelector('#main .lhSettingsV696');
    if(!shell)return;
    prepareShell(shell);
    const body=shell.querySelector('#settingsBody');
    if(body){
      if(settingsTab==='appearance')appearance(body);
      else if(settingsTab==='home')home(body);
      else if(settingsTab==='todayV696')today(body);
      else general(body,settingsTab);
    }
  };
  if(typeof view!=='undefined'&&view==='settings')renderSettings();
})();
