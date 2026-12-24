/* Spaces v736 — pure view model. No state writes or new records. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LifeHubSpacesGlass=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const hex=(v,fallback='#505d68')=>/^#[0-9a-f]{6}$/i.test(String(v||''))?String(v).toLowerCase():fallback;
const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))&&v!==''&&v!=null?Math.max(min,Math.min(max,Number(v))):fallback;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>'#'+rgb(a).map((v,i)=>Math.round(v*(1-t)+rgb(b)[i]*t).toString(16).padStart(2,'0')).join('');
const isDark=h=>{const c=rgb(hex(h,'#fffdfa')).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]<.25;};
function safeCover(raw){const s=String(raw||'').trim();if(!s||/[\x00-\x20"'()\\<>]/.test(s))return '';if(/^\/api\/files\/download\?key=[^#]+$/i.test(s))return s;try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?s:''}catch{return '';}}
function tile(sp,appearance={}){
 const accent=hex(appearance.accent),color=hex(sp.color,accent),g=sp.coverGradient||{};
 const gradient=sp.coverMode==='gradient'&&/^#[0-9a-f]{6}$/i.test(g.a||'')&&/^#[0-9a-f]{6}$/i.test(g.b||'');
 const photo=sp.coverMode==='photo'?safeCover(sp.coverUrl):'';
 const dark=isDark(appearance.paper||appearance.bg);
 return {id:String(sp.id),name:String(sp.name||'Space'),description:String(sp.desc||''),tint:gradient?hex(g.b):mix(color,'#ffffff',.35),second:gradient?hex(g.a):mix(color,'#ffffff',.72),angle:gradient?clamp(g.angle,0,360,135):151,photo,position:['center','top','bottom','left','right'].includes(sp.coverPosition)?sp.coverPosition:'center',fit:sp.coverFit==='contain'?'contain':'cover',overlay:clamp(sp.coverOverlay,0,.65,.06),dark,mode:photo?'photo':'glass'};
}
function visible(spaces,appearance){return (Array.isArray(spaces)?spaces:[]).filter(s=>s&&s.visible!==false).slice().sort((a,b)=>(a.order??99)-(b.order??99)).map(s=>tile(s,appearance));}
return {hex,mix,isDark,safeCover,tile,visible};
});
