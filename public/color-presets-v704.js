(function(){
"use strict";
if(window.LifeHubColorPresetsV704)return;
// Exact named palettes and hex values from the Calendar Customize panel.
const PALETTES=Object.freeze({
  lavender:Object.freeze({accent:"#826caa",background:"#f8f6f9",card:"#fffdfc"}),
  sage:Object.freeze({accent:"#608c79",background:"#f4f8f5",card:"#ffffff"}),
  sky:Object.freeze({accent:"#5f87ae",background:"#f4f7fa",card:"#ffffff"}),
  rose:Object.freeze({accent:"#aa748b",background:"#faf6f8",card:"#fffefe"}),
  warm:Object.freeze({accent:"#a58064",background:"#faf7f1",card:"#fffdfa"})
});
const has=x=>Object.prototype.hasOwnProperty.call(PALETTES,x);
function markup(accent){
  return '<p class="lh-color-presets-help">Start with a palette, then fine-tune your colors.</p><div class="lh-color-presets" role="group" aria-label="Color presets">'+Object.keys(PALETTES).map(k=>
    '<button type="button" data-lh-color-preset="'+k+'" class="lh-color-preset'+(String(accent||'').toLowerCase()===PALETTES[k].accent?' selected':'')+'" aria-pressed="'+(String(accent||'').toLowerCase()===PALETTES[k].accent)+'"><span class="lh-color-preset-dot" style="background:'+PALETTES[k].accent+'"></span>'+k.charAt(0).toUpperCase()+k.slice(1)+'</button>'
  ).join('')+'</div>';
}
function choose(name){return has(name)?{...PALETTES[name]}:null;}
function mark(root,accent){
  if(!root)return;
  for(const el of root.querySelectorAll('[data-lh-color-preset]')){
    const active=PALETTES[el.dataset.lhColorPreset]?.accent===String(accent||'').toLowerCase();
    el.classList.toggle('selected',!!active);
    el.setAttribute('aria-pressed',String(!!active));
  }
}
window.LifeHubColorPresetsV704=Object.freeze({palettes:PALETTES,markup,choose,mark});
})();
