/* v745 — Controls first, decoration second. Preserves the existing data model. */
(function(){
  'use strict';
  if(typeof renderSettings!=='function')return;
  const previous=renderSettings;
  const el=(tag,cls,text)=>{
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text!==undefined)n.textContent=text;
    return n;
  };
  const currentColor=(v,fallback)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:fallback;
  function heading(title,help){
    const h=el('div','lh745-section-heading');
    h.append(el('h2','',title),el('p','',help));return h;
  }
  function click(label,onClick,cls=''){
    const b=el('button','lh745-btn '+cls,label);
    b.type='button';b.onclick=onClick;return b;
  }
  function removeIllustrations(root){
    for(const p of root.querySelectorAll('.lh744-preview,.lh744-illustrative-list'))p.remove();
  }
  function addColors(body){
    const grid=body.querySelector('.lh744-appearance-grid');
    if(!grid)return;
    removeIllustrations(grid);
    grid.querySelector('.lh744-studio')?.classList.remove('lh744-full');
    const theme=grid.querySelector('.lh744-theme');
    // The old color picker was behind a disclosure. This is an actual global preference editor.
    const card=el('section','surface card lh745-color-card lh744-full');
    card.append(heading('Your colors','Change the blue, buttons, navigation highlights and backgrounds across your Life Hub.'));
    const presets=el('div','lh745-color-presets');
    const swatches=[
      ['Warm clay','#aa6d59'],['Sage','#587e66'],['Lavender','#8065ad'],
      ['Rose','#b65d7d'],['Ocean','#3776a3'],['Midnight','#34465d'],
      ['Gold','#a67b2a'],['Charcoal','#555555']
    ];
    const a=state.settings.appearance;
    const fields=[
      ['accent','Main highlight','Buttons, active tabs and selections',currentColor(a.accent,'#7663a8')],
      ['bg','Page background','The space behind your content',currentColor(a.bg,'#f6f3ee')],
      ['paper','Cards','Background inside your cards',currentColor(a.paper,'#fffdfa')],
      ['ink','Text','Headings and body text',currentColor(a.ink,'#211e1a')]
    ];
    const draft=Object.fromEntries(fields.map(([id,,,value])=>[id,value]));
    const controls=new Map();
    const live=el('div','lh745-live-sample');
    live.innerHTML='<div class="lh745-live-nav"><strong>My Life Hub</strong><span>Home</span><span>Today</span><span class="lh745-live-selected">Settings</span></div><div class="lh745-live-work"><strong>Your dashboard</strong><div class="lh745-live-content">Your colors, your workspace.<span>Tasks and cards look like this.</span><button type="button" tabindex="-1">Primary action</button></div></div>';
    live.querySelector('button').disabled=true;
    function draw(){
      live.style.setProperty('--lh745-a',draft.accent);
      live.style.setProperty('--lh745-bg',draft.bg);
      live.style.setProperty('--lh745-paper',draft.paper);
      live.style.setProperty('--lh745-ink',draft.ink);
      const r=parseInt(draft.accent.slice(1,3),16),g=parseInt(draft.accent.slice(3,5),16),b=parseInt(draft.accent.slice(5,7),16);
      live.style.setProperty('--lh745-on',(.2126*r+.7152*g+.0722*b)>155?'#161616':'#ffffff');
      for(const [key,control] of controls){control.color.value=draft[key];control.hex.value=draft[key];}
      for(const choice of presets.querySelectorAll('button'))choice.setAttribute('aria-pressed',String(choice.dataset.color.toLowerCase()===draft.accent.toLowerCase()));
    }
    for(const [name,color] of swatches){
      const b=el('button','lh745-preset');
      b.type='button';b.dataset.color=color;b.title=name;
      b.setAttribute('aria-label','Choose '+name);
      b.append(el('span','lh745-color-dot'),el('small','',name));
      b.querySelector('.lh745-color-dot').style.backgroundColor=color;
      b.onclick=()=>{draft.accent=color;draw();};presets.append(b);
    }
    card.append(el('div','lh745-field-label','Pick a highlight color'),presets);
    const matrix=el('div','lh745-color-matrix');
    for(const [key,label,description] of fields){
      const row=el('label','lh745-color-row');
      row.append(el('strong','',label),el('small','',description));
      const color=el('input','lh745-color-input');color.type='color';color.value=draft[key];
      color.setAttribute('aria-label',label);
      const hex=el('input','lh745-hex');hex.type='text';hex.value=draft[key];hex.maxLength=7;
      hex.setAttribute('aria-label',label+' hex value');
      color.addEventListener('input',()=>{draft[key]=color.value;hex.value=color.value;draw();});
      hex.addEventListener('change',()=>{const v=hex.value.trim();if(/^#[0-9a-f]{6}$/i.test(v)){draft[key]=v;draw();hex.setCustomValidity('');}else{hex.setCustomValidity('Use a 6-digit hex color like #3776a3');hex.reportValidity();}});
      const fieldsArea=el('span','lh745-color-inputs');fieldsArea.append(color,hex);row.append(fieldsArea);
      controls.set(key,{color,hex});
      matrix.append(row);
    }
    const actions=el('div','lh745-color-actions');
    const saveBtn=click('Save my colors',()=>{
      const a=state.settings.appearance;
      for(const k of Object.keys(draft))a[k]=draft[k];
      // Original native controls are kept in sync; other Settings remain unchanged.
      for(const [key,inputId] of [['accent','accentColor'],['bg','bgColor'],['paper','paperColor'],['ink','inkColor']]){
        const input=document.getElementById(inputId);
        if(input)input.value=draft[key];
      }
      save();applyAppearance();renderSettings();toast('Your Life Hub colors were saved');
    },'lh745-primary');
    const restore=click('Restore default colors',()=>{
      Object.assign(draft,{accent:'#7663a8',bg:'#f6f3ee',paper:'#fffdfa',ink:'#211e1a'});draw();
    },'lh745-secondary');
    actions.append(restore,saveBtn);
    card.append(matrix,live,actions);
    draw();
    // Put it first; changing a global accent should never require finding an Advanced disclosure.
    grid.insertBefore(card,grid.firstChild);
    if(theme){
      theme.querySelector('.lh744-theme-presets')?.addEventListener('click',event=>{if(!event.target.closest('button'))return;for(const [key,id] of [['accent','accentColor'],['bg','bgColor'],['paper','paperColor'],['ink','inkColor']]){const input=document.getElementById(id);if(input)draft[key]=input.value;}draw();});
      theme.classList.add('lh745-secondary-panel');
      theme.querySelector('.lh744-preset-help')?.replaceChildren(document.createTextNode('Optional coordinated presets. Use Save appearance to apply the choices above.'));
    }
    // Keep the legacy save button reachable for typography and layout preferences.
    const oldPreview=body.querySelector('.lhSettingsAppearancePreviewV696');
    if(oldPreview)oldPreview.remove();
    const extra=body.querySelector('.lh744-extra');
    if(extra && !extra.querySelector('.surface.card'))extra.remove();
  }
  function liveSpaces(body){
    const grid=body.querySelector('.lh744-tab-grid');
    if(!grid)return;
    grid.replaceChildren();
    const header=el('section','surface card lh744-full lh745-space-manager');
    header.append(heading('Manage your Spaces','Rename them, change their color, reorder the sidebar and hide anything you do not need.'));
    const buttons=el('div','lh745-space-toolbar');
    buttons.append(click('+ Add a Space',()=>openEditor('space',null), 'lh745-secondary'));
    const layout=state.settings.layout || (state.settings.layout={});
    const viewLabel=el('label','lh745-gallery-view','Spaces page layout');
    const select=el('select');select.setAttribute('aria-label','Spaces page layout');
    for(const [value,name] of [['grid','Cards'],['list','List']]){
      const option=el('option','',name);option.value=value;select.append(option);
    }
    select.value=layout.spaceLayout||'grid';
    viewLabel.append(select);buttons.append(viewLabel);header.append(buttons);
    const rows=el('div','lh745-space-rows');
    const list=[...(state.spaces||[])].sort((x,y)=>(x.order??99)-(y.order??99));
    for(const sp of list){
      const row=el('div','lh745-space-row');row.dataset.spaceId=sp.id;
      const colorWrap=el('label','lh745-space-color');
      const color=el('input');color.type='color';color.value=currentColor(sp.color,state.settings.appearance.accent||'#7663a8');color.setAttribute('aria-label',sp.name+' color');
      const symbol=el('span','',sp.icon||'◫');
      color.addEventListener('input',()=>{row.style.setProperty('--lh745-space-color',color.value);});
      colorWrap.append(color,symbol);row.style.setProperty('--lh745-space-color',color.value);
      const identity=el('label','lh745-space-identity');
      identity.appendChild(el('small','','Space name'));
      const name=el('input');name.type='text';name.value=sp.name||'';name.maxLength=80;
      name.setAttribute('aria-label','Rename '+(sp.name||'Space'));identity.append(name);
      const visibility=el('label','lh745-space-visibility');
      const checkbox=el('input');checkbox.type='checkbox';checkbox.checked=sp.visible!==false;
      checkbox.setAttribute('aria-label','Show '+sp.name);visibility.append(checkbox,el('span','','Visible'));
      const commands=el('div','lh745-space-commands');
      commands.append(
        click('↑',()=>shift(row,-1),'lh745-move'),
        click('↓',()=>shift(row,1),'lh745-move'),
        click('Edit details',()=>openEditor('space',sp.id),'lh745-edit')
      );
      commands.children[0].setAttribute('aria-label','Move '+sp.name+' up');
      commands.children[1].setAttribute('aria-label','Move '+sp.name+' down');
      row.append(colorWrap,identity,visibility,commands);
      rows.append(row);
    }
    function shift(row,d){
      const sibling=d<0?row.previousElementSibling:row.nextElementSibling;
      if(!sibling)return;
      if(d<0)rows.insertBefore(row,sibling);else rows.insertBefore(sibling,row);
      updateMoves();
    }
    function updateMoves(){
      const all=[...rows.children];
      all.forEach((r,i)=>{
        r.querySelectorAll('.lh745-move')[0].disabled=i===0;
        r.querySelectorAll('.lh745-move')[1].disabled=i===all.length-1;
      });
    }
    updateMoves();
    header.append(rows);
    const actions=el('div','lh745-space-actions');
    actions.append(el('p','', 'Changing a Space’s visibility will not delete its tasks, notes or other records.'));
    actions.append(click('Save Spaces',()=>{
      const order=[...rows.querySelectorAll('.lh745-space-row')];
      const mapping=new Map(state.spaces.map(x=>[x.id,x]));
      for(let i=0;i<order.length;i++){
        const row=order[i],space=mapping.get(row.dataset.spaceId);
        if(!space)continue;
        const n=row.querySelector('.lh745-space-identity input').value.trim();
        if(!n){row.querySelector('.lh745-space-identity input').focus();toast('Each Space needs a name');return;}
        space.name=n;space.color=row.querySelector('.lh745-space-color input').value;
        space.visible=row.querySelector('.lh745-space-visibility input').checked;
        space.order=i;
      }
      layout.spaceLayout=select.value;
      save();renderSettings();toast('Space preferences saved');
    },'lh745-primary'));
    header.append(actions);
    grid.append(header);
  }
  function usefulHome(body){
    const grid=body.querySelector('.lh744-tab-grid');if(!grid)return;
    for(const p of grid.querySelectorAll('.lh744-preview'))p.remove();
    grid.querySelector('.lh744-lead')?.remove();
    const note=el('section','lh745-page-toolbar lh744-full');
    note.append(el('p','', 'Customize what you actually see on Home. Reorder sections, choose favorites, and save your header below.'));
    note.append(click('Open Home editor',()=>{
      setView('home');
      if(typeof window.LifeHubOpenCustomizeHome==='function')window.LifeHubOpenCustomizeHome();
      else toast('Use Customize Home on your Home dashboard');
    },'lh745-primary'));
    grid.prepend(note);
  }
  function usefulToday(body){
    const grid=body.querySelector('.lh744-tab-grid');if(!grid)return;
    for(const p of grid.querySelectorAll('.lh744-preview'))p.remove();
    grid.querySelector('.lh744-lead')?.remove();
    const note=el('section','lh745-page-toolbar lh744-full');
    note.append(el('p','', 'Set your daily task limit, reorder actual Today panels, adjust sizes and save your changes.'));
    note.append(click('View Today',()=>setView('today'),'lh745-secondary'));
    grid.prepend(note);
  }
  renderSettings=function(){
    previous();
    const body=document.querySelector('#main .lh744-fidelity #settingsBody');
    if(!body)return;
    if(settingsTab==='appearance')addColors(body);
    else if(settingsTab==='spaces')liveSpaces(body);
    else if(settingsTab==='home')usefulHome(body);
    else if(settingsTab==='todayV696')usefulToday(body);
  };
  if(typeof view!=='undefined'&&view==='settings')renderSettings();
})();