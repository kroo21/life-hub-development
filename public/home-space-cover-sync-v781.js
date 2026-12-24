/* Home and Spaces share one saved cover model; no writes to user data. */
(function(){
'use strict';
function sync(){
 if(typeof view==='undefined'||view!=='home')return;
 const M=window.LifeHubSpacesGlass,R=window.LifeHubRefinementsV778;
 if(!M)return;
 const appearance=window.LifeHubUniversalCustomize?.pageTheme('spaces')||state.settings.appearance||{};
 for(const node of document.querySelectorAll('#main .lhHomeFeatureSpaceV693[data-space-open]')){
  const sp=state.spaces.find(s=>String(s.id)===node.dataset.spaceOpen),media=node.querySelector('.lhHomeFeatureCoverV693');
  if(!sp||!media)continue;
  const t=M.tile(sp,appearance),v=state.settings.coverAdjustmentsV778?.['space:'+t.id]||{};
  const photo=!!t.photo, dark=M.isDark(appearance.paper||appearance.bg);
  node.classList.add('lh781-shared-cover');
  node.classList.toggle('lh781-photo',photo);
  node.classList.toggle('lh781-dark',dark);
  node.classList.toggle('lh781-hide-copy',v.showText===false);
  node.style.setProperty('--lh781-overlay',String(Math.max(.68,Number(v.overlay??t.overlay)||0)));
  media.style.setProperty('background-image',photo?'url('+JSON.stringify(t.photo)+')':'linear-gradient(22deg,rgba(255,255,255,'+(dark?.10:.40)+') 16%,transparent 34%,transparent 71%,rgba(255,255,255,.12) 88%),linear-gradient('+t.angle+'deg,rgba(255,255,255,'+(dark?.18:.78)+') 14%,color-mix(in srgb,'+t.second+' '+(dark?19:67)+'%,transparent) 41%,color-mix(in srgb,'+t.tint+' '+(dark?49:83)+'%,transparent) 86%)','important');
  media.style.setProperty('background-color','color-mix(in srgb,var(--paper) 65%,transparent)','important');
  media.style.setProperty('background-size','cover','important');
  media.style.setProperty('background-position','center','important');
  let img=media.querySelector('img');
  if(photo){
   if(!img){img=document.createElement('img');img.alt='';media.append(img);}
   if(img.getAttribute('src')!==t.photo)img.src=t.photo;
   img.style.objectFit=v.fit||t.fit;
   img.style.objectPosition=R?R.position({...v,position:v.position||t.position}):t.position;
   img.style.transform='scale('+(R?R.cover(v).zoom/100:1)+')';
   img.style.transformOrigin=img.style.objectPosition;
   media.style.setProperty('background-image','none','important');
  }else if(img)img.remove();
 }
}
const old=renderHome;renderHome=function(){const result=old.apply(this,arguments);sync();return result;};
let queued=false;const main=document.getElementById('main');
if(main)new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;sync()});}}).observe(main,{childList:true,subtree:true});
sync();
})();
