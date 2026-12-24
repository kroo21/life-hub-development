/* v719 - direct editing of specialized Career and Organizations records.
   Reparents existing live inputs; original save, upload, validation and close handlers stay intact. */
(()=>{
'use strict';
const groups={
project:{tiles:['status','discipline','dates','owner'],cards:[['Project details','organization','emoji','color','link'],['Notes & decisions','notes']]},
guide:{tiles:['category','software','color'],cards:[['Purpose','purpose'],['Quality checks','checks'],['References & notes','link','notes']]},
task:{tiles:['date','workDate','status','priority'],cards:[['Assignment','projectId','assignedTo','time','minutes','link'],['Work details','notes','workLog']]},
opportunity:{tiles:['type','status','deadline','location'],cards:[['Position details','organization','contact','salary','link'],['Follow-ups & notes','notes']]},
milestone:{tiles:['area','status','targetDate','progress'],cards:[['Achievements & next steps','notes']]}
};
function section(title){const n=document.createElement('section');n.className='lh-v719-card';const h=document.createElement('h3');h.textContent=title;n.append(h);return n}
function arrangeCareer(root){
 if(!root||root.dataset.v719==='done')return;
 const form=root.querySelector('#lhcw-form'),source=form?.querySelector('.lhcw-form-grid'),body=form?.querySelector('.lhcw-editor-body');
 if(!form||!source||!body)return;
 const active=Object.keys(groups).find(k=>root.querySelector('.lhcw-editor-head small')?.textContent?.toLowerCase().includes('/ '+k));
 if(!active)return;
 root.dataset.v719='done';root.classList.add('lh-v719-career');const spec=groups[active];
 const map=new Map([...source.querySelectorAll('[data-cw-field]')].map(input=>[input.dataset.cwField,input.closest('.lhcw-field')]));
 const name=map.get('title')||map.get('name');
 if(name){name.classList.add('lh-v719-name');body.prepend(name);name.querySelector('input')?.setAttribute('aria-label','Record title')}
 const tiles=document.createElement('div');tiles.className='lh-v719-tiles';
 for(const key of spec.tiles){const field=map.get(key);if(field)tiles.append(field)}
 if(tiles.childElementCount)body.insertBefore(tiles,source);
 const grid=document.createElement('div');grid.className='lh-v719-columns';const columns=[document.createElement('div'),document.createElement('div')];columns.forEach(n=>{n.className='lh-v719-column';grid.append(n)});
 let i=0;
 for(const [title,...keys] of spec.cards){const card=section(title);for(const key of keys){const field=map.get(key);if(field)card.append(field)}if(card.childElementCount>1)columns[i++%2].append(card)}
 const extras=section('Additional details');
 while(source.firstElementChild)extras.append(source.firstElementChild);
 if(extras.childElementCount>1)columns[1].append(extras);
 source.replaceWith(grid);
 for(const old of [...body.querySelectorAll(':scope > .lhcw-form-section')]){
   const card=section(old.querySelector('h3')?.textContent||'Supporting information');old.classList.add('lh-v719-original-section');
   card.append(old);columns[i++%2].append(card);
 }
 // Put the summary before the new work area and keep native submit/footer untouched.
 form.querySelector('button[type=submit]')?.replaceChildren(document.createTextNode('Save Changes'));
 const header=root.querySelector('.lhcw-editor-head h2');if(header)header.textContent=active==='task'?'Task details':({project:'Project details',guide:'Guide details',opportunity:'Opportunity details',milestone:'Milestone details'})[active];
}
function arrangeInitiative(root){
 if(!root||root.dataset.v719==='done')return;
 const form=root.querySelector('#lhorg-initiative-form'),body=root.querySelector('.lhorg-drawer-body');if(!form||!body)return;
 root.dataset.v719='done';root.classList.add('lh-v719-initiative');
 const input=form.querySelector('[name=title]')?.closest('label');
 if(input){input.classList.add('lh-v719-name');form.prepend(input)}
 const summary=document.createElement('div');summary.className='lh-v719-tiles';
 const row=form.querySelector('.lhorg-form-two');
 if(row){while(row.firstElementChild)summary.append(row.firstElementChild);row.remove()}
 const date=form.querySelector('[name=targetDate]')?.closest('label');
 if(date)summary.append(date);
 if(summary.childElementCount)input?.after(summary);
 const cols=document.createElement('div');cols.className='lh-v719-columns';
 const a=document.createElement('div'),b=document.createElement('div');a.className=b.className='lh-v719-column';cols.append(a,b);
 for(const [key,heading,target] of [['description','Description',a],['notes','Notes & decisions',a],['link','Reference',b]]){
   const field=form.querySelector('[name='+key+']')?.closest('label');if(!field)continue;
   const card=section(heading);card.append(field);target.append(card);
 }
 form.append(cols);
 const btn=root.querySelector('[data-lhorg-action="save-initiative"]');if(btn)btn.textContent='Save Changes';
 const h=root.querySelector('#lhorg-overlay-title');if(h)h.textContent='Initiative details';
}
function scan(){arrangeCareer(document.getElementById('lhcw-drawer'));arrangeInitiative(document.getElementById('lhorg-overlay'))}
new MutationObserver(records=>{
 if(records.some(r=>r.addedNodes.length))scan()
}).observe(document.body,{childList:true,subtree:true});
scan();
})();
