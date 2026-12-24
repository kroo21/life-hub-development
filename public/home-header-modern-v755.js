/* v755 — Restore direct Home header editing and retire expandable legacy UI.
   Presentation only: data, cloud sync, and modern task CRUD stay unchanged. */
(function installLifeHubV755(){
  'use strict';
  if(window.LifeHubV755 || typeof renderHome!=='function')return;
  window.LifeHubV755=true;

  // v711's legacy <details> are duplicates of the new task widgets. Do not
  // expose them beneath the updated interface or offer classic view shortcuts.
  function removeLegacyPanels(){
    // School decorative welcome banners must not be reinserted by downstream renderers.
    document.querySelectorAll('#schoolHubBody .v630-welcome,#schoolDetail .v630-welcome').forEach(el=>el.remove());
    document.querySelectorAll('#main details.lhh-classic,#main .v630-legacy-back').forEach(el=>el.remove());
    document.querySelectorAll('#main [data-v630-legacy]').forEach(el=>el.remove());
  }
  function afterRender(name){
    // Use named globals because these are the existing classic-script renderers.
    const original=window[name];
    if(typeof original!=='function')return;
    window[name]=function(){
      const result=original.apply(this,arguments);
      removeLegacyPanels();
      return result;
    };
  }
  // The course renderer runs inside renderSchool; its widget remains intact.
  ['renderSchoolDetail','renderSchoolHubView','renderSchool','renderToday',
   'renderProfessional','renderCustomSpace','renderOrganizations',
   'renderPersonal'].forEach(afterRender);

  const hex=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v:(/^#[0-9a-f]{6}$/i.test(state.settings?.appearance?.accent||'')?state.settings.appearance.accent:'#505D68');
  // Text color is a separate, explicit preference. Never infer it from the background.
  const headerTextColor=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v.toLowerCase():'#ffffff';
  const textShadow=v=>v==='#ffffff'?'0 1px 3px rgba(0,0,0,.48)':'none';
  function applyHeaderText(hero,value){
    const color=headerTextColor(value);
    hero.style.setProperty('--lh757-hero-text',color);
    for(const el of hero.querySelectorAll('.iosHomeTitle,.iosHomeGreeting,.sub,.lhApprovedHeroDateV688')){
      el.style.setProperty('color',color,'important');
      el.style.setProperty('-webkit-text-fill-color',color,'important');
      el.style.setProperty('text-shadow',textShadow(color),'important');
    }
  }
  const allowed=v=>/^https:\/\//i.test(v||'')||String(v||'').startsWith('/api/files/download?key=');
  // A single draft editor is embedded by both Design Studio entry points.
  // It never opens its own dialog, and never saves independently.
  function createDraft(onChange=()=>{}){
    const saved=state.settings?.home?.headerStyle||{};
    const active=Number(state.settings?.homeUi?.appearance?.headerThemeChoiceVersion||0)>=682;
    const original={...saved,mode:active&&['default','clean','solid','gradient','image'].includes(saved.mode)?saved.mode:'default',textColor:headerTextColor(saved.textColor),a:hex(saved.a),b:hex(saved.b||'#9caab4'),angle:Number.isFinite(Number(saved.angle))?Number(saved.angle):135,height:Number(saved.height)>=180?Number(saved.height):240,align:['left','center','right'].includes(saved.align)?saved.align:'left',image:saved.image||''};
    let draft={...original},file=null,url=null,dirty=false,previewNode=null;
    const liveBanner=document.querySelector('#main .iosHomeTop');
    const currentBannerStyle=liveBanner&&original.mode==='default'?getComputedStyle(liveBanner):null;
    const defaultBackground=currentBannerStyle&&(currentBannerStyle.backgroundImage==='none'?currentBannerStyle.backgroundColor:currentBannerStyle.backgroundImage);
    function clearFile(){if(url)URL.revokeObjectURL(url);url=null;file=null;}
    function dispose(){clearFile();previewNode=null;}
    function reset(){clearFile();draft={...original};dirty=false;}
    function background(p,src=p.image){
      return p.mode==='solid'?p.a:p.mode==='gradient'?'linear-gradient('+p.angle+'deg,'+p.a+','+p.b+')':p.mode==='image'&&src?'linear-gradient(rgba(0,0,0,.2),rgba(0,0,0,.28)),url('+JSON.stringify(src)+') center / cover':p.mode==='clean'?'#fffdfa':p.mode==='image'?'#394657':defaultBackground||'linear-gradient(112deg,#74b0b0 0%,#9bb9c0 42%,#ddd3df 100%)';
    }
    function paintPreview(node){
      if(!node)return;
      node.style.background=background(draft,url||(allowed(draft.image)?draft.image:''));
      node.style.color=headerTextColor(draft.textColor);
      node.style.textShadow=textShadow(headerTextColor(draft.textColor));
      node.style.minHeight=Math.max(120,Math.min(330,draft.height*.65))+'px';
      node.style.textAlign=draft.align;
    }
    function mountPreview(host,visual=false){
      host.innerHTML=visual?'<div class="lh760-banner-preview"><strong>Home</strong><b></b><span></span><small></small></div>':'<div class="lh760-banner-preview"><strong>Home</strong><b>Good morning</b><span>A calmer, more organized day starts here.</span><small>YOUR DAILY DASHBOARD</small></div>';
      if(visual){
        const preview=host.firstElementChild;
        for(const [target,source,fallback] of [['strong','.iosHomeTitle','Home'],['b','.iosHomeGreeting','Welcome'],['span','.sub',''],['small','.lhApprovedHeroDateV688','']]){
          const live=liveBanner?.querySelector(source);
          const text=target==='span'&&live?[...live.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent).join(''):live?.textContent;
          preview.querySelector(target).textContent=text?.trim()||fallback;
        }
      }
      previewNode=host.querySelector('.lh760-banner-preview');paintPreview(previewNode);
    }
    function mount(host,visual=false){
      const styles=[['default','Original'],['clean','Clean'],['solid','Solid'],['gradient','Gradient'],['image','Photo']];
      const stylePicker=visual?'<div class="lh760-style-picker" role="group" aria-label="Background style">'+styles.map(([mode,label])=>'<button type="button" data-header-mode="'+mode+'" aria-pressed="false"><span aria-hidden="true"></span>'+label+'</button>').join('')+'</div>':'<label>Background style<select data-header-field="mode"><option value="default">Original design</option><option value="clean">Clean white</option><option value="solid">Solid color</option><option value="gradient">Gradient</option><option value="image">Photo</option></select></label>';
      host.innerHTML=(visual?stylePicker:'')+'<div class="lh760-banner-fields">'+(visual?'':stylePicker)+
        '<label>Banner text color<input type="color" data-header-field="textColor"></label>'+
        '<label data-header-show="solid gradient">Background color<input type="color" data-header-field="a"></label>'+
        '<label data-header-show="gradient">End color<input type="color" data-header-field="b"></label>'+
        '<label data-header-show="gradient">Gradient direction (degrees)<input type="number" min="0" max="360" data-header-field="angle"></label>'+
        '<label>Header height (px)<input type="number" min="180" max="550" data-header-field="height"></label>'+
        '<label>Text alignment<select data-header-field="align"><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>'+
        '<label class="lh760-wide" data-header-show="image">Upload background photo (10 MB max)<input type="file" data-header-photo accept="image/jpeg,image/png,image/webp,image/gif,image/avif"><small data-header-file-name></small></label>'+
        '<label class="lh760-wide" data-header-show="image">Or use HTTPS photo URL<input type="url" data-header-field="image"></label>'+
        (visual?'':'<p class="lh760-wide lh760-banner-help">Banner changes are drafts until Apply Design. Background and text colors are independent.</p>')+'<p class="lh760-wide lh760-banner-error" role="alert" hidden></p></div>';
      const error=host.querySelector('.lh760-banner-error'),name=host.querySelector('[data-header-file-name]'),modeButtons=visual?host.querySelectorAll('[data-header-mode]'):[];
      function refresh(){
        host.querySelectorAll('[data-header-show]').forEach(el=>el.hidden=!el.dataset.headerShow.split(' ').includes(draft.mode));
        for(const button of modeButtons){
          const mode=button.dataset.headerMode;
          button.setAttribute('aria-pressed',String(mode===draft.mode));
          button.firstElementChild.style.background=background({...draft,mode},url||(allowed(draft.image)?draft.image:''));
        }
        name.textContent=file?file.name:'';paintPreview(previewNode);
      }
      for(const button of modeButtons)button.onclick=()=>{
        draft.mode=button.dataset.headerMode;dirty=true;error.hidden=true;refresh();onChange();
      };
      for(const el of host.querySelectorAll('[data-header-field]')){
        const key=el.dataset.headerField;el.value=draft[key]??'';
        const change=()=>{if(key==='image')clearFile();draft[key]=key==='height'?Math.max(180,Math.min(550,Number(el.value)||240)):key==='angle'?Math.max(0,Math.min(360,Number(el.value)||0)):el.value;dirty=true;error.hidden=true;refresh();onChange();};
        el.addEventListener('input',change);el.addEventListener('change',change);
      }
      host.querySelector('[data-header-photo]').addEventListener('change',e=>{
        const f=e.target.files?.[0];if(!f)return;
        if(!/^image\/(jpeg|png|webp|gif|avif)$/.test(f.type)||f.size>10*1024*1024){error.textContent='Choose a supported image smaller than 10 MB.';error.hidden=false;e.target.value='';return;}
        clearFile();file=f;url=URL.createObjectURL(f);dirty=true;error.hidden=true;refresh();onChange();
      });
      refresh();
    }
    async function prepare(){
      if(!dirty)return null;
      const next={...draft,textColor:headerTextColor(draft.textColor),a:hex(draft.a),b:hex(draft.b)};
      if(next.mode==='image'&&file){
        const form=new FormData();form.append('file',file,file.name);form.append('ownerKind','home-hero');form.append('ownerId','home');
        const result=await fetch('/api/files/upload',{method:'POST',body:form,cache:'no-store'});
        const payload=await result.json().catch(()=>({}));
        if(!result.ok||!payload.attachment?.key)throw Error(payload.error||'Photo upload failed');
        next.attachment=payload.attachment;next.image='/api/files/download?key='+encodeURIComponent(next.attachment.key);
        const probe=await fetch(next.image,{cache:'no-store'});if(!probe.ok)throw Error('Uploaded photo cannot be read back');
        if(probe.body)await probe.body.cancel().catch(()=>{});
      }else if(next.image!==original.image){delete next.attachment;}
      if(next.mode==='image'&&!allowed(next.image))throw Error('Upload a photo or enter a valid HTTPS photo URL.');
      return next;
    }
    return {mount,mountPreview,prepare,reset,dispose,values:()=>({...draft}),snapshot:()=>({draft:{...draft},file,dirty}),restore:s=>{clearFile();draft={...s.draft};dirty=!!s.dirty;file=s.file||null;if(file)url=URL.createObjectURL(file);paintPreview(previewNode);}};
  }
  function commitHeader(next){
    if(!next)return;
    state.settings.home??={};state.settings.homeUi??={};state.settings.homeUi.appearance??={};
    state.settings.home.headerStyle=next;
    state.settings.homeUi.appearance.explicitCleanHeader=next.mode==='clean';
    state.settings.homeUi.appearance.headerThemeChoiceVersion=682;
  }
  function applyHomeHeader(){
    const actions=document.querySelector('#main .iosHome.lhHomeV675 .iosHomeTopActions');
    if(!actions)return;
    // The earlier v690 hero renderer clamps the stored height to 205px.
    // Honor the saved user preference rather than silently limiting it.
    const hero=actions.closest('.iosHomeTop');
    const saved=state.settings?.home?.headerStyle||{};
    const chosen=Number(state.settings?.homeUi?.appearance?.headerThemeChoiceVersion||0)>=682&&saved.mode&&saved.mode!=='default';
    if(hero&&chosen){
      const a=hex(saved.a),b=hex(saved.b),angle=Number.isFinite(Number(saved.angle))?Math.max(0,Math.min(360,Number(saved.angle))):135;
      const src=String(saved.image||'');
      const background=saved.mode==='solid'?a:saved.mode==='gradient'?'linear-gradient('+angle+'deg,'+a+','+b+')':saved.mode==='image'&&allowed(src)?'linear-gradient(rgba(0,0,0,.2),rgba(0,0,0,.28)),url('+JSON.stringify(src)+') center / cover':'#fffdfa';
      hero.style.setProperty('background',background,'important');
      hero.style.setProperty('text-align',['left','center','right'].includes(saved.align)?saved.align:'left','important');
      hero.dataset.homeTheme=saved.mode;
      hero.classList.add('lh757-custom-hero');
    }
    if(hero)applyHeaderText(hero,saved.textColor);
    if(hero&&Number(state.settings?.homeUi?.appearance?.headerThemeChoiceVersion||0)>=682&&saved.mode&&Number.isFinite(Number(saved.height))){
      hero.style.setProperty('text-align',['left','center','right'].includes(saved.align)?saved.align:'left','important');
      hero.style.setProperty('min-height',Math.max(180,Math.min(550,Number(saved.height)))+'px','important');
      hero.style.setProperty('max-height','none','important');
      hero.style.setProperty('height','auto','important');
    }
  }
  const previousHome=renderHome;
  renderHome=function(){
    const result=previousHome.apply(this,arguments);
    applyHomeHeader();removeLegacyPanels();
    return result;
  };
  // Renderers above are synchronous. Observe independent UI refreshes, too.
  const main=document.querySelector('#main');
  if(main&&typeof MutationObserver!=='undefined'){
    let cleaning=false;
    const obs=new MutationObserver(()=>{
      if(cleaning)return;
      cleaning=true;removeLegacyPanels();applyHomeHeader();cleaning=false;
    });
    obs.observe(main,{childList:true,subtree:true});
  }
  removeLegacyPanels();applyHomeHeader();
  window.LifeHubHomeBannerStudio={createDraft,commit:commitHeader};
})();
