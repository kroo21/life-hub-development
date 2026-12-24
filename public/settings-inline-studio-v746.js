/* v746 — show the real global Design Studio in Settings, keep typography compact. */
(function(){
 'use strict';
 if(typeof renderSettings!=='function')return;
 const previous=renderSettings;
 function enhance(){
   if(settingsTab!=='appearance')return;
   const body=document.querySelector('#main .lh744-fidelity #settingsBody');
   if(!body)return;
   const studio=body.querySelector('.lh744-studio');
   if(studio&&typeof window.LifeHubOpenInlineDesignStudio==='function'){
     studio.classList.add('lh746-studio-inline','lh744-full');
     const title=studio.querySelector('.sectionTitle');
     if(title)title.textContent='Design Studio';
     for(const btn of studio.querySelectorAll('#uc-global-open,button'))btn.remove();
     for(const image of studio.querySelectorAll('.lh744-preview'))image.remove();
     const desc=document.createElement('p');
     desc.className='lh746-description';
     desc.textContent='Customize your layout, color palette, cards, and page style here. Changes apply when you select Apply Design.';
     studio.append(desc);
     const mount=document.createElement('div');
     mount.id='lh746-inline-mount';
     studio.append(mount);
     window.LifeHubOpenInlineDesignStudio(mount);
   }
   const typography=body.querySelector('.lh744-typography');
   if(typography){
     typography.classList.add('lh746-typography');
     const preview=typography.querySelector('.lh743-font-preview');
     if(preview)preview.setAttribute('aria-label','Selected font preview');
   }
 }
 renderSettings=function(){
   const old=document.querySelector('#uc-overlay.uc-inline');
   if(old){
     // Close the obsolete editor before replacing the Settings DOM.
     const close=old.querySelector('[data-uc-action="cancel"]');
     if(close)close.click();
   }
   previous();
   enhance();
 };
 if(typeof view!=='undefined'&&view==='settings')renderSettings();
})();
