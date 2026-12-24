/* V859: final selected-label contrast repair for actual rendered workspace tabs.
   Mutation observer tracks navigation changes, not style mutations, to avoid loops. */
(()=>{'use strict';
 const selected='#main :is(.tabs,.schoolHubNav,.professionalTabsV522,.courseTabsV522,.bookFilters,.personalTabs) > :is(button.active,[role="tab"][aria-selected="true"]),#main :is([data-reading-tab],[data-personal-tab],[data-school-tab],[data-org-tab],[data-inbox-status],[data-inbox-filter],[data-inbox-tab],[data-content-view],[data-content-tab],[data-school-hub-tab],[data-organizations-tab],[data-professional-tab]):is(.active,[aria-selected="true"],[aria-pressed="true"])';
 function fix(){
  document.querySelectorAll(selected).forEach(button=>{
   if(button.dataset.lhWhiteLabelV859==='1')return;
   button.style.setProperty('color','#fff','important');
   button.style.setProperty('-webkit-text-fill-color','#fff','important');
   button.dataset.lhWhiteLabelV859='1';
   button.querySelectorAll('*').forEach(child=>{
    child.style.setProperty('color','#fff','important');
    child.style.setProperty('-webkit-text-fill-color','#fff','important');
   });
  });
  document.querySelectorAll('[data-lh-white-label-v859="1"]').forEach(button=>{
   if(button.matches(selected))return;
   button.style.removeProperty('color');
   button.style.removeProperty('-webkit-text-fill-color');
   button.removeAttribute('data-lh-white-label-v859');
   button.querySelectorAll('*').forEach(child=>{
    if(child.style.getPropertyValue('color')==='#fff'&&child.style.getPropertyPriority('color')==='important')child.style.removeProperty('color');
    if(child.style.getPropertyValue('-webkit-text-fill-color')==='#fff'&&child.style.getPropertyPriority('-webkit-text-fill-color')==='important')child.style.removeProperty('-webkit-text-fill-color');
   });
  });
 }
 let queued=false;
 function schedule(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;fix()})}
 function boot(){fix();new MutationObserver(schedule).observe(document.getElementById('main')||document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','aria-selected','aria-pressed']})}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
