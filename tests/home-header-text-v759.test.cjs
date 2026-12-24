'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),js=read('public/home-header-modern-v755.js');
function harness(headerStyle){
 const nodes=Array.from({length:4},()=>({style:{setProperty(k,v){this[k]=v}}}));
 const hero={style:{setProperty(k,v){this[k]=v}},querySelectorAll:()=>nodes,classList:{add(){}},dataset:{}};
 const actions={closest:()=>hero};
 const state={settings:{home:{headerStyle},homeUi:{appearance:{headerThemeChoiceVersion:682}}}};
 const context={state,document:{querySelector:s=>s.includes('iosHomeTopActions')?actions:null,querySelectorAll:()=>[]},renderHome(){},URL,window:null};context.window=context;vm.runInNewContext(js,context);
 return {state,hero,nodes,studio:context.LifeHubHomeBannerStudio,context};
}
test('white default and explicit saved banner color apply independently of background',()=>{
 const h=harness({mode:'gradient',a:'#89945c',b:'#e3e4d5',height:240,align:'left'});for(const n of h.nodes)assert.equal(n.style.color,'#ffffff');
 h.studio.commit({...h.state.settings.home.headerStyle,textColor:'#123456'});h.context.renderHome();for(const n of h.nodes)assert.equal(n.style.color,'#123456');
});
test('banner draft is initialized with saved values and does not modify data without Apply Design',async()=>{
 const h=harness({mode:'gradient',a:'#89945c',b:'#e3e4d5',textColor:'#123456',height:240,align:'left'}),d=h.studio.createDraft();assert.equal(d.values().textColor,'#123456');assert.equal(d.values().a,'#89945c');assert.equal(await d.prepare(),null);d.reset();assert.equal(await d.prepare(),null);
});
test('both Design Studio surfaces use the shared inline draft and Apply Design; no standalone header modal or button',()=>{
 const u=read('public/universal-customize-v737.js'),ds=read('public/design-studio-v748.js'),html=read('public/index.html'),sw=read('public/sw.js');
 assert.ok(u.includes('Home Banner'));assert.ok(ds.includes('Headers'));for(const s of [u,ds])for(const token of ['createDraft(','banner.mount','banner?.prepare()','LifeHubHomeBannerStudio.commit(next)'])assert.ok(s.includes(token),token);
 assert.doesNotMatch(js,/openHeaderEditor|lh755-header-root|btn.textContent='Edit Header'/);
 for(const s of [html,sw])assert.ok(s.includes('/home-header-modern-v755.js?v=779'));
 assert.match(sw,/unified-banner-v760/);
});

test('inline fields update live preview, survive tab repaint, and commit only through Apply Design',async()=>{
 const h=harness({mode:'gradient',a:'#89945c',b:'#e3e4d5',height:240,align:'left'});
 const d=h.studio.createDraft(),fields=['mode','textColor','a','b','angle','height','align','image'].map(key=>({dataset:{headerField:key},events:{},addEventListener(k,fn){this.events[k]=fn}}));
 const preview={style:{}},error={},name={},photo={addEventListener(){}},show={dataset:{headerShow:'gradient'}};
 const host={innerHTML:'',querySelector:s=>s==='.lh760-banner-error'?error:s==='[data-header-file-name]'?name:s==='[data-header-photo]'?photo:preview,querySelectorAll:s=>s==='[data-header-field]'?fields:[show]};
 d.mountPreview(host);d.mount(host);
 const change=(key,value)=>{const f=fields.find(x=>x.dataset.headerField===key);f.value=value;f.events.input()};
 change('textColor','#123456');change('height','320');change('angle','0');change('align','center');
 assert.equal(preview.style.color,'#123456');assert.match(preview.style.background,/0deg/);assert.equal(preview.style.textAlign,'center');
 assert.equal(h.state.settings.home.headerStyle.textColor,undefined);
 d.mount(host);assert.equal(fields.find(x=>x.dataset.headerField==='textColor').value,'#123456');
 const next=await d.prepare();assert.equal(next.height,320);assert.equal(next.angle,0);assert.equal(next.a,'#89945c');assert.equal(next.textColor,'#123456');
 h.studio.commit(next);assert.equal(h.state.settings.home.headerStyle.textColor,'#123456');
 const nextDraft=h.studio.createDraft();assert.equal(nextDraft.values().height,320);assert.equal(await nextDraft.prepare(),null);
 d.dispose();nextDraft.dispose();
});
