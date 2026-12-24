'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(__dirname,'..','public');
const src=file=>fs.readFileSync(path.join(dir,file),'utf8');
const taskJS=src('task-editor-drawer.js'),universalJS=src('personal-universal-editor-v642.js');
const css=src('personal-connected-v642.css'),shell=src('index.html'),sw=src('sw.js');

class MockNode {
  constructor(tag='div',name='',id=''){
    this.tag=tag;this.name=name;this.id=id;this.children=[];this.parentNode=null;
    this.dataset={};this.className='';this.style={marginTop:'',setProperty(){}};
  }
  get classList(){
    const node=this;
    return {
      contains(c){return node.className.split(/\s+/).includes(c)},
      add(c){if(!this.contains(c))node.className=(node.className+' '+c).trim()},
      remove(c){node.className=node.className.split(/\s+/).filter(v=>v&&v!==c).join(' ')}
    };
  }
  appendChild(child){
    child.remove();this.children.push(child);child.parentNode=this;return child;
  }
  insertBefore(child,anchor){
    child.remove();const i=this.children.indexOf(anchor);
    if(i<0)throw Error('Anchor not found');
    this.children.splice(i,0,child);child.parentNode=this;return child;
  }
  remove(){
    if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(x=>x!==this);this.parentNode=null}
  }
  querySelector(selector){
    if(selector===':scope > .modal')return this.children.find(x=>x.classList.contains('modal'))||null;
    if(selector===':scope > .row.between')return this.children.find(x=>x.classList.contains('row')&&x.classList.contains('between'))||null;
    const m=selector.match(/^#(.+)$/);
    if(m)return this.find(n=>n.id===m[1]);
    if(selector.startsWith('.'))return this.find(n=>n.classList.contains(selector.slice(1)));
    return null;
  }
  find(predicate){
    for(const child of this.children){
      if(predicate(child))return child;
      const inside=child.find(predicate);if(inside)return inside;
    }
    return null;
  }
}
function taskHarness(){
 const root=new MockNode('div','overlay','editorBack');root.className='modalBack show lhh-task-editor';root.dataset.lhhDrawerKind='task';
 const modal=new MockNode('div','modal');modal.className='modal';root.appendChild(modal);
 const heading=new MockNode('div','heading');heading.className='row between lhh-editor-heading';modal.appendChild(heading);
 const subtitle=new MockNode('p','subtitle');subtitle.className='lhh-editor-subtitle';heading.appendChild(subtitle);
 const form=new MockNode('form','form','editorForm');modal.appendChild(form);
 const scroll=new MockNode('div','scroll');scroll.className='lhh-editor-scroll';form.appendChild(scroll);
 const fields=new MockNode('div','fields','editorFields');fields.className='lhh-editor-field-groups';scroll.appendChild(fields);
 const fileWrap=new MockNode('section','file wrapper');fileWrap.className='lhh-editor-attachments';scroll.appendChild(fileWrap);
 const files=new MockNode('div','attachments','editorAttachments');fileWrap.appendChild(files);
 const footer=new MockNode('div','footer');footer.className='row between lhh-editor-footer';form.appendChild(footer);
 const calls=[];
 const ctx={
   window:{},document:{getElementById:id=>id==='editorBack'?root:null,addEventListener(){},activeElement:{}},
   openEditor:(kind,id)=>{calls.push([kind,id,form.children.map(x=>x.name)])},
   state:{settings:{}},editorCtx:{obj:{}},console
 };
 vm.createContext(ctx);vm.runInContext(taskJS,ctx,{timeout:2500});
 return {root,form,fields,files,footer,heading,scroll,ctx,calls,api:ctx.window.LifeHubTaskEditorDrawer};
}
function contextHarness(){
 const ctx={window:{},openEditor(){},document:{getElementById(){return null},addEventListener(){}},state:{settings:{}},console};
 vm.createContext(ctx);vm.runInContext(universalJS,ctx,{timeout:2500});
 return ctx.window.LifeHubUniversalEditorV642;
}
test('Opening an organization after a task removes nested task scrolling wrappers before native form renders',()=>{
 const h=taskHarness();
 h.ctx.openEditor('org','senate');
 assert.deepEqual(h.form.children.map(x=>x.name),['fields','attachments','footer']);
 assert.deepEqual(Array.from(h.calls[0]),['org','senate',['fields','attachments','footer']]);
 assert.equal(h.fields.parentNode,h.form);
 assert.equal(h.files.parentNode,h.form);
 assert.equal(h.scroll.parentNode,null);
 assert.equal(h.fields.className,'formgrid');
 assert.equal(h.heading.querySelector('.lhh-editor-subtitle'),null);
 assert.equal(h.footer.classList.contains('lhh-editor-footer'),false);
 assert.equal(h.root.classList.contains('lhh-task-editor'),false);
 assert.equal(h.footer.style.marginTop,'16px');
});
test('Repeated reset is harmless, even after leaving the organization editor',()=>{
 const h=taskHarness();
 h.api.resetLayout();h.api.resetLayout();
 assert.deepEqual(h.form.children.map(x=>x.name),['fields','attachments','footer']);
 assert.equal(h.root.dataset.lhhDrawerKind,undefined);
});
test('Shared editor uses context-specific headings, not PERSONAL for organizations',()=>{
 const api=contextHarness();
 assert.equal(api.contextFor('org',{name:'HUSA Senate'}).name,'ORGANIZATIONS');
 assert.equal(api.contextFor('event',{orgId:'senate'}).name,'ORGANIZATIONS');
 assert.equal(api.contextFor('goal',{}).name,'PERSONAL');
 assert.equal(api.contextFor('opportunity',{}).name,'CAREER & WORK');
 assert.equal(api.contextFor('course',{}).name,'SCHOOL');
 assert.match(universalJS,/kind==='org'\?obj\.name/);
 assert.match(universalJS,/context\.name\+'/);
 assert.match(universalJS,/scroll\.appendChild\(fields\)/);
 assert.match(universalJS,/footer\.parentNode!==f/);
});
test('Organization edit form has only one scroll body and a separately pinned Save row',()=>{
 assert.match(css,/#editorBack\.lhp-universal-editor #editorForm>\.lhp-universal-scroll/);
 assert.match(css,/#editorBack\.lhp-universal-editor #editorForm>\.lhp-universal-footer/);
 assert.match(css,/overflow-y:auto!important/);
 assert.match(css,/flex:0 0 auto/);
 assert.match(css,/body:has\(#editorBack\.lhp-universal-editor\.show\)\{overflow:hidden\}/);
 assert.match(shell,/<form id="editorForm">/);
 assert.match(shell,/id="editorDelete"/);
 assert.match(shell,/\$\('#editorForm'\)\.onsubmit=saveEditor/);
});
test('v653 cache-busts the amended JavaScript and CSS, leaving saved records untouched',()=>{
 for(const asset of ['/task-editor-drawer.js?v=653','/personal-universal-editor-v642.js?v=720','/personal-connected-v642.css?v=653']){
   assert.ok(shell.includes(asset),asset);
   assert.ok(sw.includes(asset),asset);
 }
 assert.match(sw,/life-hub-organizations-illustrated-v663/);
 assert.match(universalJS,/const nativeOpen=openEditor/);
 assert.match(taskJS,/const previousOpenEditor=openEditor/);
 assert.match(universalJS,/originalSubmit\.call\(this,e\)/);
 assert.doesNotMatch(universalJS,/state\.orgs\s*=/);
});
