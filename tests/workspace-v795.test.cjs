const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const W=require('../public/workspace-v795.js');
const fixture=()=>({settings:{appearance:{hubName:'Original'},homeUi:{homeSpaceIds:['school']},home:{favoriteSpaces:['school']}},spaces:[{id:'school',name:'School',order:0,visible:true},{id:'professional',name:'Career & Work',order:1,visible:true},{id:'career',name:'Legacy',visible:true},{id:'personal',name:'Personal',visible:true},{id:'hidden',name:'Hidden',visible:false}],tasks:[{id:'t',spaceId:'school'}]});
test('Phase 2F drafts do not mutate records and restore hidden navigation independently of Home',()=>{
 const s=fixture(),before=JSON.stringify(s),original=W.read(s),draft=W.copy(original);
 assert.ok(!draft.spaces.career);draft.spaces.school.name='University';draft.spaces.school.nav=false;draft.spaces.school.home=true;draft.spaces.school.icon='book-open';
 draft.spaces.personal.home=true;draft.spaces.hidden.nav=true;draft.spaceOrder=W.move(draft.spaceOrder,'personal',0);draft.hiddenMain=['home','inbox','settings'];draft.sidebar='compact';
 assert.equal(JSON.stringify(s),before);W.commit(s,draft,original);
 assert.equal(s.spaces[0].name,'University');assert.equal(s.spaces[0].visible,true);assert.deepEqual(s.tasks,[{id:'t',spaceId:'school'}]);
 const after=W.read(JSON.parse(JSON.stringify(s)));assert.equal(after.spaces.school.nav,false);assert.equal(after.spaces.school.home,true);
 assert.equal(after.spaces.hidden.nav,true);assert.equal(after.spaces.hidden.home,false);assert.deepEqual(after.hiddenMain,['inbox']);assert.equal(after.spaceOrder[0],'personal');assert.equal(after.sidebar,'compact');assert.equal(after.navOrder.at(-1),'settings');
 const restore=W.copy(after);restore.spaces.school.nav=true;restore.spaces.school.home=false;W.commit(s,restore,after);assert.equal(W.read(s).spaces.school.nav,true);assert.equal(W.read(s).spaces.school.home,false);
});
test('Phase 2F respects concurrent new spaces and external Home changes',()=>{
 const s=fixture(),base=W.read(s),draft=W.copy(base);s.spaces.push({id:'new-space',name:'New Space'});s.settings.homeUi.homeSpaceIds=['personal'];draft.spaces.school.icon='star';W.commit(s,draft,base);assert.equal(W.read(s).spaces['new-space'].nav,true);assert.equal(W.read(s).spaces.personal.home,true);assert.equal(W.read(s).spaces.school.icon,'star');
});
test('Phase 2F complete icon catalog and validated logos',()=>{
 assert.equal(W.ICONS.length,20);assert.equal(new Set(W.ICONS.map(x=>x[0])).size,20);
 for(const [id] of W.ICONS){const svg=fs.readFileSync(path.join(__dirname,'../public/icons/workspace',id+'.svg'),'utf8');assert.match(svg,/<svg width="(?:24|16)" height="(?:24|16)"/);assert.match(svg,/stroke-width="1\.5"/);assert.ok(svg.length>100);}
 assert.ok(W.searchIcons('school').some(x=>x[0]==='book-open'));assert.equal(W.searchIcons('zzzz').length,0);
 assert.equal(W.safeLogo('javascript:alert(1)'),'');assert.equal(W.safeLogo('data:image/svg+xml,<svg/>'),'');assert.equal(W.safeLogo('https://example.com/logo.png'),'https://example.com/logo.png');assert.equal(W.safeLogo('data:image/png;base64,AAAA'),'data:image/png;base64,AAAA');
});
