/* Spaces v736 — approved glass overview, existing Space pages and settings retained. */
(()=>{'use strict';
const M=window.LifeHubSpacesGlass;if(!M)return;
const old=renderSpaces;
const E=v=>esc(String(v??''));
function tile(t){
 const style='--sg-tint:'+t.tint+';--sg-second:'+t.second+';--sg-angle:'+t.angle+'deg;--sg-cover-position:'+t.position+';--sg-cover-fit:'+t.fit+';--sg-overlay:'+t.overlay;
 return '<div class="sg-tile-wrap"><button type="button" class="sg-tile'+(t.mode==='photo'?' sg-photo':'')+'" data-space-open="'+E(t.id)+'" style="'+E(style)+'" aria-label="'+E('Open '+t.name)+'">'+(t.photo?'<img class="sg-cover" src="'+E(t.photo)+'" alt="" loading="lazy">':'')+'<span class="sg-arrow" aria-hidden="true">↗</span><span class="sg-copy"><strong>'+E(t.name)+'</strong>'+(t.description?'<span>'+E(t.description)+'</span>':'')+'</span></button><button type="button" class="sg-change-cover" data-space-cover="'+E(t.id)+'" aria-label="'+E('Change cover for '+t.name)+'">Change cover</button></div>';
}
renderSpaces=function(){
 if(selectedSpace)return old();
 const main=document.getElementById('main');if(!main)return old();
 const appearance=window.LifeHubUniversalCustomize?.pageTheme('spaces')||state.settings.appearance||{};const l=state.settings.universalCustomizeV737?.spaceLayouts?.[window.LifeHubUniversalCustomize?.device()];let items=M.visible(state.spaces,appearance);if(l){const all=state.spaces.map(sp=>M.tile(sp,appearance));const ids=[...new Set([...(l.order||[]),...items.map(t=>t.id)])];items=ids.filter(id=>!(l.hidden||[]).includes(id)&&state.spaces.find(s=>s.id===id)?.visible!==false).map(id=>all.find(t=>t.id===id)).filter(Boolean);}
 main.innerHTML=(typeof banner==='function'?banner():'')+'<section id="lhSpacesGlassV736" class="'+(M.isDark(appearance.paper||appearance.bg)?'sg-dark':'')+'"><header class="sg-head topbar"><div><h1>Spaces</h1><p>Every part of your life has a home.</p></div><div class="actions"><button type="button" class="sg-customize btn" id="sgCustomize">Customize</button></div></header><div class="sg-grid'+(state.settings.layout?.spaceLayout==='list'?' sg-list':'')+'">'+items.map(tile).join('')+'</div>'+(items.length?'':'<p class="sg-empty">No visible spaces. Use Customize to show or add a Space.</p>')+'<button type="button" class="sg-add" id="sgAdd">+ New space</button></section>';
 main.querySelectorAll('[data-space-open]').forEach(b=>b.onclick=e=>{e.preventDefault();return window.openLifeHubSpace(b.dataset.spaceOpen)});
 main.querySelectorAll('[data-space-cover]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const sp=state.spaces.find(s=>String(s.id)===String(b.dataset.spaceCover));if(!sp)return;const open=window.LifeHubOpenCoverEditor;if(typeof open==='function')open({kind:'space',id:sp.id,label:sp.name});else toast('Cover editor is not available. Refresh Life Hub and try again.');});
 document.getElementById('sgCustomize').onclick=()=>window.LifeHubOpenSpacesStudio?.();
 document.getElementById('sgAdd').onclick=()=>openEditor('space');
};
if(view==='spaces'&&!selectedSpace)renderSpaces();
})();
