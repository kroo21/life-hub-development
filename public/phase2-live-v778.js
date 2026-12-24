/* Apply saved Phase 2C overrides to real cards, not just Studio samples. */
(function(){
'use strict';const M=window.LifeHubRefinementsV778;if(!M||typeof state==='undefined')return;
const main=document.getElementById('main');
const stored=()=>state.settings.cardAppearanceV778||{};
const extras=()=>state.settings.coverAdjustmentsV778||{};
const bridge=window.LifeHubCoverBridge;
if(bridge){
 const read=bridge.read,commit=bridge.commit;
 const record=ctx=>({course:state.courses,recipe:state.recipes,book:state.books}[ctx.kind]||[]).find(x=>String(x.id)===String(ctx.id));
 bridge.read=ctx=>{let base;if(['space','home'].includes(ctx.kind))base=read(ctx);else{const x=record(ctx)||{},c=state.settings.schoolFigma?.courseCards?.[ctx.id]||{};base={src:ctx.kind==='course'?(c.photo??x.coverUrl??''):ctx.kind==='recipe'?(x.photo||x.imageUrl||x.coverUrl||''):(x.cover||''),fit:c.fit||'cover',position:c.position||'center',overlay:ctx.kind==='course'?Number(c.overlay??18)/100:0}}return {...base,...(extras()[M.key(ctx)]||{})}};
 bridge.commit=(ctx,v)=>{if(['home','space'].includes(ctx.kind)){commit(ctx,v)}else{const x=record(ctx);if(!x)throw Error('Card no longer exists');if(ctx.kind==='recipe'){x.photo=v.src;x.imageUrl='';x.coverUrl='';}else if(ctx.kind==='book'){x.cover=v.src}else{const school=state.settings.schoolFigma??={},cards=school.courseCards??={};cards[ctx.id]={...cards[ctx.id],photo:v.src,mode:v.src?'photo':'gradient',fit:v.fit,position:v.position,overlay:Math.round((Number(v.overlay)||0)*100)};x.coverUrl=v.src}}
 const all=state.settings.coverAdjustmentsV778??={};if(!v.src&&!v.gradient){delete all[M.key(ctx)]}else{all[M.key(ctx)]={...M.cover(v),position:v.position,fit:v.fit,overlay:Number(v.overlay)||0,...(v.attachment?{attachment:v.attachment}:{})}}};
}
function decorate(){
 if(!main)return;const page=view==='spaces'?(selectedSpace||'spaces'):view;
 const groups=[['[data-home-card]','home','homeCard','.iosCardCoverStrip'],['.sg-tile[data-space-open]','space','spaceOpen','.sg-cover'],['[data-v632-card]','course','v632Card','.v632-course-cover,.courseCoverV522'],['.courseGalleryCardV522[data-course]','course','course','.courseCoverV522'],['.lhk-recipe-card[data-lhk-recipe]','recipe','lhkRecipe','.lhk-photo'],['.recipeCard[data-recipe]','recipe','recipe','.recipePhoto'],['.bookCard[data-book]','book','book','.bookCover']];
 for(const [selector,kind,attr,mediaSelector] of groups){for(const node of main.querySelectorAll(selector)){
 const ctx={kind,id:node.dataset[attr]};const ov={...stored().pages?.[page],...stored().cards?.[M.key(ctx)]};M.style(node,ov);
 if(['recipe','book','course'].includes(kind)&&!(kind==='course'&&node.matches('[data-v632-card]'))&&!node.matches('button')&&!node.querySelector('[data-lh778-direct-cover]')){const button=document.createElement('button');button.type='button';button.className='btn lh778-direct-cover';button.dataset.lh778DirectCover='1';button.textContent='Change cover';button.onclick=e=>{e.preventDefault();e.stopPropagation();const record=({recipe:state.recipes,book:state.books,course:state.courses}[kind]||[]).find(x=>String(x.id)===String(ctx.id));window.LifeHubDirectCoverV775?.({...ctx,label:record?.name||record?.title||'Card'})};(node.querySelector('.v632-course-actions')||node).append(button)}
 const v=extras()[M.key(ctx)];if(!v)continue;const media=node.querySelector(mediaSelector);if(!media)continue;M.paint(media,v);const img=media.matches('img')?media:media.querySelector('img');if(img){img.style.objectFit=v.fit==='contain'?'contain':'cover';img.style.objectPosition=M.position(v);img.style.transform='scale('+M.cover(v).zoom/100+')';img.style.transformOrigin=M.position(v)==='center'?'50% 50%':M.position(v);}
 if(kind==='space'){node.classList.toggle('lh778-hide-space-overlay',v.showText===false);node.style.setProperty('--sg-overlay',String(v.overlay||0))}else if(!media.matches('img')){let label=media.querySelector('.lh778-cover-overlay-label');if(v.showText!==false&&!label){label=document.createElement('span');label.className='lh778-cover-overlay-label';const rec=({course:state.courses,recipe:state.recipes,book:state.books}[kind]||[]).find(x=>String(x.id)===String(ctx.id));label.textContent=rec?.name||rec?.title||node.querySelector('h2')?.textContent||'';if(label.textContent)media.append(label)}if(label)label.hidden=v.showText===false;if(img)img.style.filter='brightness('+Math.max(.45,1-(Number(v.overlay)||0))+')';}
 }}
}
window.LifeHubApplyCardRefinements=decorate;let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;decorate()})}
if(main)new MutationObserver(schedule).observe(main,{childList:true,subtree:true});const old=render;render=function(){const r=old.apply(this,arguments);decorate();return r};schedule();
})();
