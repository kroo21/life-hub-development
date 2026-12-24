/* Phase 2A shared display formatting; no state writes. */
(function(root){
'use strict';
function formatDuration(value,{uppercase=false,showZero=false}={}){
 const n=Number(value);if(!Number.isFinite(n)||n<0)return '';
 const total=Math.round(n),h=Math.floor(total/60),m=total%60;
 const label=h?h+' hr'+(m?' '+m+' min':''):total||showZero?total+' min':'';
 return uppercase?label.toUpperCase():label;
}
const api={formatDuration};root.LifeHubDesignV771=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
