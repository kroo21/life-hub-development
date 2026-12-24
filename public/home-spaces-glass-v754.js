/* v754 — Real Home > My Spaces card renderer: apply liquid glass without changing saved colors, image covers, or click handlers. */
(function(){
'use strict';
if(typeof renderHome!=='function')return;
const before=renderHome;
function decorateHomeSpaces(){
 const home=document.querySelector('#main .iosHome.lhHomeV675');
 if(!home || typeof view==='undefined' || view!=='home')return;
 const tiles=home.querySelectorAll('.lhHomeFeatureSpaceV693[data-space-open]');
 for(const tile of tiles){
   const id=tile.dataset.spaceOpen;
   const sp=state.spaces.find(s=>s.id===id);
   if(!sp)continue;
   tile.classList.add('lh754-liquid-glass');
   const isPhoto=sp.coverMode==='photo'&&!!sp.coverUrl;
   tile.classList.toggle('lh754-glass-photo',isPhoto);
   tile.classList.toggle('lh754-glass-dark',isPhoto||(sp.coverMode==='gradient'&&sp.coverGradient?.text==='light'));
   // Keep the original cover element and its saved gradient / image intact.
   // Its existing inline cover styles continue to determine the artwork.
   const color=String(sp.color||state.settings.appearance?.accent||'#9d7358');
   if(/^#[0-9a-f]{6}$/i.test(color))tile.style.setProperty('--lh754-glass-accent',color);
   tile.setAttribute('data-home-glass','true');
 }
}
renderHome=function(){
 const result=before.apply(this,arguments);
 decorateHomeSpaces();
 return result;
};
if(typeof view!=='undefined'&&view==='home')decorateHomeSpaces();
})();