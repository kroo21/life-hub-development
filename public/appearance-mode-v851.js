(function(){
 'use strict';
 const KEY='lifehub-appearance-mode';
 // Temporary launch gate: preserve saved preference and dark CSS for a later release.
 const LAUNCH_LIGHT_ONLY=true;
 const valid=new Set(['light','dark','system']);
 let mode='system';
 try{const saved=localStorage.getItem(KEY);if(valid.has(saved))mode=saved;}catch(_){}
 const mq=window.matchMedia?.('(prefers-color-scheme: dark)');
 function apply(){document.documentElement.dataset.lhAppearance=LAUNCH_LIGHT_ONLY?'light':(mode==='system'?(mq?.matches?'dark':'light'):mode);document.documentElement.dataset.lhAppearancePreference=LAUNCH_LIGHT_ONLY?'light':mode;const select=document.getElementById('lh-appearance-select');if(select)select.value=LAUNCH_LIGHT_ONLY?'light':mode;}
 function mount(){if(LAUNCH_LIGHT_ONLY)return;if(document.getElementById('lh-appearance-control'))return;const host=document.body;if(!host)return;const wrap=document.createElement('div');wrap.id='lh-appearance-control';const label=document.createElement('label');label.htmlFor='lh-appearance-select';label.textContent='Appearance';const select=document.createElement('select');select.id='lh-appearance-select';select.setAttribute('aria-label','Website appearance');for(const name of ['System','Light','Dark']){const option=document.createElement('option');option.value=name.toLowerCase();option.textContent=name;select.appendChild(option);}select.value=mode;select.addEventListener('change',()=>{mode=select.value;try{localStorage.setItem(KEY,mode);}catch(_){}apply();});wrap.append(label,select);host.appendChild(wrap);placeControl();}
 function placeControl(){const control=document.getElementById('lh-appearance-control');if(!control)return;const mobile=window.matchMedia('(max-width:720px)').matches;const main=document.querySelector('.main');if(mobile&&main){if(control.parentNode!==main)main.insertBefore(control,main.firstChild);}else if(!mobile&&control.parentNode!==document.body){document.body.appendChild(control);}}
 apply();mq?.addEventListener?.('change',apply);window.addEventListener('resize',placeControl);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
 const observer=new MutationObserver(()=>{if(!document.getElementById('lh-appearance-control'))mount();else placeControl();});observer.observe(document.body||document.documentElement,{childList:true,subtree:false});
 window.LifeHubAppearance={get:()=>LAUNCH_LIGHT_ONLY?'light':mode,set(value){if(!valid.has(value)||LAUNCH_LIGHT_ONLY)return false;mode=value;try{localStorage.setItem(KEY,mode);}catch(_){}apply();return true;}};
})();
