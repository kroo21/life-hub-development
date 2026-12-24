/* v751 Settings Figma navigation (frames 48:5267–48:5547). Reuses original button handlers and content. */
(function(){
'use strict';
if(typeof renderSettings!=='function')return;
const previous=renderSettings;
function enhance(){
 const root=document.querySelector('#main .lh744-fidelity');
 if(!root)return;
 root.classList.add('lh751-navigation');
 const categories=root.querySelector('.lhSettingsCategoryNavV696');
 if(!categories)return;
 categories.setAttribute('aria-label','Settings categories');
 categories.classList.add('lh751-primary-rail');
 const buttons=[...categories.querySelectorAll('button[data-lh-settings-group]')];
 const current=Math.max(0,buttons.findIndex(b=>b.classList.contains('active')));
 categories.style.setProperty('--lh751-index',String(current));
 categories.style.setProperty('--lh751-count',String(buttons.length));
 for(const b of buttons){
   b.setAttribute('aria-pressed',String(b.classList.contains('active')));
   const label=b.querySelector('strong');if(label)b.setAttribute('aria-label',label.textContent.trim());
   if(b.dataset.lh751Wired)return;
   b.dataset.lh751Wired='1';
   const existing=b.onclick;
   if(typeof existing==='function'){
    b.onclick=function(event){
      const next=buttons.indexOf(b);
      categories.style.setProperty('--lh751-index',String(next));
      if(document.startViewTransition){
        document.startViewTransition(()=>existing.call(b,event));
      }else existing.call(b,event);
    };
   }
 }
 const main=root.querySelector('.lhSettingsMainV696');
 if(!main)return;
 const sections=main.querySelector('.lhSettingsSectionNavV696');
 const hasMultiple=sections&&sections.querySelectorAll('button[data-lh-settings-tab]').length>1;
 if(sections){
   sections.classList.add('lh751-secondary-rail');
   sections.style.setProperty('--lh751-tabs',String(sections.querySelectorAll('button[data-lh-settings-tab]').length));
   sections.hidden=!hasMultiple;
   if(hasMultiple){
     sections.setAttribute('aria-label','Sections');
     const label=document.createElement('div');
     label.className='lh751-subnav-label';label.textContent='SECTIONS';
     sections.parentElement.insertBefore(label,sections);
     for(const b of sections.querySelectorAll('button')){
       b.setAttribute('aria-pressed',String(b.classList.contains('active')));
       b.setAttribute('aria-label',b.querySelector('strong')?.textContent.trim()||'Section');
     }
   }
 }
 const feature=main.querySelector('.lhSettingsFeatureV696');if(feature)feature.remove();
 const heading=main.querySelector('.lhSettingsCategoryHeadingV696');
 if(heading){
   // Design Studio already provides its full title; avoid duplicate "Appearance & Theme".
   if(settingsTab==='appearance')heading.remove();
   else heading.classList.add('lh751-section-heading');
 }
 const controls=main.querySelector('.lhSettingsControlsHeadingV696');if(controls)controls.remove();
 if(settingsTab==='appearance'){
   main.classList.add('lh751-appearance-main');
   const breadcrumb=main.querySelector('.lh744-breadcrumb');
   if(breadcrumb)breadcrumb.classList.add('lh751-breadcrumb');
 }
}
renderSettings=function(){
 // The navigation rail is already the Settings directory. Never show
 // the redundant category-card landing page, even via legacy All Settings.
 if(['home','todayV696','spaces','navigationV696'].includes(settingsTab)||lhSettingsCategoryV696==='pages'){
   settingsTab='appearance';lhSettingsPreviousTabV696='appearance';lhSettingsCategoryV696='appearance';
 }
 if(lhSettingsCategoryV696==='overview'){
   lhSettingsCategoryV696='time';
   settingsTab='time';
   lhSettingsPreviousTabV696='time';
 }
 previous();
 enhance();
 // A back link to the removed directory has no destination.
 const back=document.querySelector('#main .lh751-navigation .lh744-breadcrumb');
 if(back)back.remove();
};
if(typeof view!=='undefined'&&view==='settings')renderSettings();
})();