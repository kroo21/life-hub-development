'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const js=fs.readFileSync(path.join(__dirname,'..','public','task-editor-drawer.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'..','public','task-editor-drawer.css'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'..','public','sw.js'),'utf8');
const core=fs.readFileSync(path.join(__dirname,'..','public','hybrid-task-system.js'),'utf8');
const base=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
function dom(){
  class Node{
    constructor(tag='div'){this.tag=tag;this.children=[];this.parent=null;this.dataset={};this.value='';this.className='';}
    appendChild(child){if(child.parent)child.parent.children=child.parent.children.filter(x=>x!==child);child.parent=this;this.children.push(child);return child;}
    querySelector(selector){
      if(selector==='[data-field]'&&this.dataset.field)return this;
      for(const node of this.children){const found=node.querySelector(selector);if(found)return found;}
      return null;
    }
    set textContent(v){this._text=String(v);}
    get textContent(){return this._text||'';}
  }
  return {Node,document:{createElement:tag=>new Node(tag),addEventListener(){},getElementById(){return null}}};
}
function harness(ctx={}){
  const d=dom(),window={};
  const calls=[];
  const context={window,document:d.document,openEditor:(kind,id,defaults)=>{calls.push({kind,id,defaults});},
    state:{settings:{}},editorCtx:null,...ctx};
  vm.runInNewContext(js,context,{timeout:2000});
  return {api:window.LifeHubTaskEditorDrawer,context,calls,...d};
}
test('Task editor enhancement parses and preserves other editor types',()=>{
  assert.doesNotThrow(()=>new Function(js));
  const {context,calls}=harness();
  assert.ok(context.window.LifeHubTaskEditorDrawer);
  context.openEditor('opportunity','opp1');
  assert.equal(calls.length,1);
  assert.equal(calls[0].kind,'opportunity');
});
test('Moving task inputs into Figma-like sections keeps every original field and value',()=>{
  const {api,Node}=harness();
  const fields=new Node('div');
  const keys=['title','spaceId','courseId','orgId','type','date','workDate','time','status',
    'priority','effort','minutes','semester','gradeCategory','pointsEarned','pointsPossible','link','notes'];
  keys.forEach((key,i)=>{
    const field=new Node('div'),input=new Node('input');input.dataset.field=key;input.value='saved-'+i;
    field.appendChild(input);fields.appendChild(field);
  });
  api.rebuildFields('task',fields);
  function collect(node){return [...(node.dataset.field?[node]:[]),...node.children.flatMap(collect)];}
  const result=collect(fields);
  assert.deepEqual(result.map(n=>n.dataset.field).sort(),keys.slice().sort());
  keys.forEach((key,i)=>assert.equal(result.find(n=>n.dataset.field===key).value,'saved-'+i));
  assert.equal(fields.querySelector('[data-field]').dataset.field,'title');
});
test('Organization task form fields are preserved when grouped',()=>{
  const {api,Node}=harness();
  const fields=new Node('div'),keys=['title','orgId','date','time','status','priority','notes','link'];
  for(const key of keys){const field=new Node('div'),input=new Node('input');input.dataset.field=key;field.appendChild(input);fields.appendChild(field);}
  api.rebuildFields('orgTask',fields);
  function gather(node){return [...(node.dataset.field?[node]:[]),...node.children.flatMap(gather)];}
  assert.deepEqual(gather(fields).map(x=>x.dataset.field).sort(),keys.sort());
});
test('Checklist edits are draft-only until the existing Save handler submits',()=>{
  const original=[{id:'one',text:'Review calculations',done:true},{id:'two',text:'Submit report',done:false}];
  const object={id:'task1',checklist:original};
  const {api}=harness({editorCtx:{obj:object}});
  const work=api.checklistDraft();
  assert.notEqual(work,original);
  assert.notEqual(work[0],original[0]);
  work[0].done=false;
  work.push({id:'three',text:'New step',done:false});
  assert.equal(original[0].done,true);
  assert.equal(original.length,2);
  assert.equal(api.checklistDraft().length,3);
  assert.equal(Object.keys(object).includes('__lhhChecklistDetached'),false);
});
test('Original app form continues to own Save, Cancel, Delete and Canvas protections',()=>{
  assert.match(base,/id="editorForm"/);
  assert.match(base,/id="editorFields"/);
  assert.match(base,/id="editorAttachments"/);
  assert.match(base,/id="editorDelete"/);
  assert.match(base,/\$\('#editorForm'\)\.onsubmit=saveEditor/);
  assert.match(base,/if\(kind==='task'&&obj\.source==='Canvas'\)/);
  assert.match(js,/previousOpenEditor\(kind,id,defaults\)/);
  assert.match(js,/fields\.querySelector\('\[data-field="title"\]'\)/);
  assert.match(js,/data-lhh-editor-check/);
  assert.match(js,/data-lhh-editor-remove/);
  assert.match(js,/data-lhh-editor-add/);
});
test('Right-side full-height desktop drawer and mobile full screen match Figma intent',()=>{
  assert.match(css,/#editorBack\.lhh-task-editor\.show\{/);
  assert.match(css,/justify-content:flex-end/);
  assert.match(css,/width:min\(510px,100vw\)/);
  assert.match(css,/height:100dvh/);
  assert.match(css,/\.lhh-editor-footer/);
  assert.match(css,/\.lhh-editor-scroll/);
  assert.match(css,/@media\(max-width:620px\)/);
  assert.match(css,/--lhh-editor-accent/);
});
test('The new code is loaded after the hybrid task system and offline-cached',()=>{
  const a=html.indexOf('/hybrid-task-system.js?v=771');
  const b=html.indexOf('/task-editor-drawer.js?v=653');
  assert.ok(a>=0&&b>a);
  assert.match(html,/task-editor-drawer\.css\?v=712/);
  assert.match(sw,/life-hub-organizations-illustrated-v663/);
  assert.match(sw,/task-editor-drawer\.js\?v=653/);
  assert.match(sw,/task-editor-drawer\.css\?v=712/);
  assert.match(core,/openEditor\(source==='orgTask'\?'orgTask':'task'/);
});
