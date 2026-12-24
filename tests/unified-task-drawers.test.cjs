'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const js=fs.readFileSync(path.join(__dirname,'..','public','unified-task-drawers.js'),'utf8');
const hybrid=fs.readFileSync(path.join(__dirname,'..','public','hybrid-task-system.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'..','public','unified-task-drawers.css'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'..','public','sw.js'),'utf8');

function fixture(){
  return {
    settings:{schoolFigma:{accent:'#588879',selection:'#426f62',courseCards:{c1:{bodyColor:'#dfeee5'}}}},
    courses:[{id:'c1',name:'Structural Design',code:'CIEG 433',coverA:'#e3eadf'}],
    orgs:[{id:'o1',name:'Campus Committee'}],
    tasks:[{id:'t1',spaceId:'personal',courseId:'',title:'Beam <calculations>',type:'Task',
      date:'2026-11-05',workDate:'2026-11-03',minutes:90,priority:'Must',status:'In Progress',source:'Manual',
      gradeCategory:'Homework',pointsPossible:100,pointsEarned:'',notes:'Review moment capacity & sketch',
      link:'https://canvas.example.edu/task',checklist:[{id:'s1',text:'Review equations',done:true},
        {id:'s2',text:'Submit PDF',done:false}],attachments:[{name:'Beam design worksheet.pdf',url:'https://example.edu/file.pdf'}]
    },{id:'t2',title:'Email advisor',spaceId:'personal',type:'Task',date:'',status:'Not Started'}],
    orgTasks:[{id:'org1',orgId:'o1',title:'Plan campus cleanup',date:'2026-11-08',status:'Not Started'}]
  };
}

class Element{
  constructor(tag,doc){
    this.tagName=tag;this.document=doc;this.children=[];this.parentNode=null;this.id='';
    this.classList={toggle(){},add(){},remove(){},contains(){return false}};this.className='';this.innerHTML='';this.attributes={};this.dataset={};this._events={};
    this.style={overflow:'',setProperty(name,value){this[name]=value}};
    this.isConnected=false;this.scrollTop=0;this.value='';this.checked=false;
  }
  setAttribute(key,value){this.attributes[key]=value;}
  addEventListener(name,handler){this._events[name]=handler;}
  remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(x=>x!==this);this.parentNode=null;}this.isConnected=false;}
  appendChild(child){this.children.push(child);child.parentNode=this;child.isConnected=true;return child;}
  focus(){this.document.activeElement=this;}
  getClientRects(){return [{width:20,height:20}]}
  querySelector(q){if(q==='#v638-detail-scroll')return this.document.scroll;
    if(q.startsWith('[data-v638-'))return this.document.control(q);
    return null;}
  querySelectorAll(q){if(q.startsWith('[data-v638-'))return this.document.controls(q);
    if(q.startsWith('button:not'))return [];
    return [];}
}
class FakeDocument{
  constructor(){
    this.body=new Element('body',this);
    this.body.style={overflow:'',setProperty(){}};
    this.activeElement=new Element('button',this);
    this.scroll={scrollTop:0};
    this._controls=new Map();this._events={};
  }
  createElement(tag){return new Element(tag,this);}
  getElementById(id){
    function walk(n){if(n.id===id)return n;for(const c of n.children){const x=walk(c);if(x)return x;}return null;}
    return walk(this.body);
  }
  querySelector(q){if(q.startsWith('#'))return this.getElementById(q.slice(1));return null;}
  addEventListener(type,handler){this._events[type]=handler;}
  removeEventListener(type){delete this._events[type];}
  control(q){if(!this._controls.has(q)){
      const el=new Element('button',this);this._controls.set(q,el);
    }return this._controls.get(q);
  }
  controls(q){return q.includes('data-v638-step')?this.steps||[]:(q.includes('data-v638-close')||q.includes('data-v638-edit'))?[this.control(q)]:q.includes('data-v638-course')?[]:[]}
}
function harness(){
  const state=fixture(),document=new FakeDocument(),calls=[];
  const bridge={
    getTask(key){const [source,id]=key.split(':');return (source==='orgTask'?state.orgTasks:state.tasks).find(t=>t.id===id)||null;},
    checklistItems(t){return Array.isArray(t.checklist)?t.checklist.map(x=>({...x})):[];},
    getDuration(t){return t.minutes+' min';},
    completeTask(key,done){calls.push(['complete',key,done]);},
    focusTask(t){calls.push(['focus',t.id,t._taskSource]);},
    openTaskCourse(id){calls.push(['course',id]);}
  };
  const win={LifeHubHybridTasks:bridge};
  const ctx={window:win,document,state,save:()=>calls.push(['save']),
    openEditor:(kind,id)=>calls.push(['edit',kind,id]),
    fmtDate:s=>s,attachmentHref:s=>s,
    safeUrl:s=>s,
  };
  vm.runInNewContext(js,ctx,{timeout:2000,filename:'unified-task-drawers.js'});
  return {api:win.LifeHubUnifiedDrawers,state,document,calls};
}

test('Unified v638 task details opens a real 510px Figma drawer without mutating saved data',()=>{
  const {api,state,document}=harness();const before=JSON.stringify(state);
  assert.equal(api.open('task:t1','flow',{viewOnly:true}),true);
  const overlay=document.getElementById('v638-details-backdrop');
  const panel=document.getElementById('v638-task-details');
  assert.ok(overlay);
  assert.equal(panel.attributes['aria-modal'],'true');
  assert.equal(panel.attributes.role,'dialog');
  assert.match(panel.innerHTML,/Beam &lt;calculations&gt;/);
  assert.match(panel.innerHTML,/Personal/i);
  assert.match(panel.innerHTML,/2026-11-05/);
  assert.match(panel.innerHTML,/2026-11-03/);
  assert.match(panel.innerHTML,/90 min/);
  assert.match(panel.innerHTML,/Must priority/);
  assert.match(panel.innerHTML,/Beam design worksheet.pdf/);
  assert.match(panel.innerHTML,/2 of 2 completed|1 of 2 completed/);
  assert.equal(JSON.stringify(state),before,'Opening a read-only drawer must not mutate tasks, grades or attachments');
  api.close();
  assert.equal(document.getElementById('v638-details-backdrop'),null);
});

test('Closing then editing uses the existing task editor and current task ID',()=>{
  const {api,document,calls}=harness();
  api.open('task:t1','flow',{viewOnly:true});
  document.control('[data-v638-edit]').onclick();
  assert.deepEqual(Array.from(calls[0]),['edit','task','t1']);
  assert.equal(api.isOpen(),false);
});
test('Organization task view calls existing orgTask editor',()=>{
  const {api,document,calls}=harness();
  api.open('orgTask:org1','organization',{viewOnly:true});
  assert.match(document.getElementById('v638-task-details').innerHTML,/ORGANIZATION TASK/);
  document.control('[data-v638-edit]').onclick();
  assert.deepEqual(Array.from(calls[0]),['edit','orgTask','org1']);
});
test('Focus and completion invoke original, cloud-synced hybrid handlers',()=>{
  const h=harness();h.api.open('task:t1','flow',{viewOnly:true});
  h.document.control('[data-v638-focus]').onclick();
  assert.deepEqual(Array.from(h.calls[0]),['focus','t1','task']);
  h.api.open('task:t1','flow',{viewOnly:true});h.document.control('[data-v638-complete]').onclick();
  assert.deepEqual(Array.from(h.calls[1]),['complete','task:t1',true]);
});
test('Checklist changes save only existing subtask state and never auto-complete a parent',()=>{
  const h=harness(),t=h.state.tasks[0];h.api.open('task:t1','flow',{viewOnly:true});
  const step=h.document.control('[data-v638-step]');
  step.dataset.v638Step='s2';step.checked=true;
  h.document.steps=[step];
  // Regenerate action bindings now that the mocked input exists.
  h.api.close();h.api.open('task:t1','flow',{viewOnly:true});
  step.onchange();
  assert.equal(t.checklist[1].done,true);
  assert.equal(t.status,'In Progress');
  assert.ok(h.calls.some(x=>x[0]==='save'));
});
test('Sidebar keeps list, group and density uncluttered but opens on task click',()=>{
  assert.match(hybrid,/data-v638-details/);
  assert.match(hybrid,/data-v638-row/);
  assert.match(hybrid,/LifeHubUnifiedDrawers\.open/);
  assert.match(hybrid,/data-lhh-expand=/);assert.match(hybrid,/inlineSubtasks\(t,page,prefs,items,done,key\)/);
  assert.doesNotMatch(hybrid,/class="lhh-inline"/);
  assert.match(hybrid,/getTask:liveTask,completeTask:setDone,focusTask:focusOn/);
  assert.match(hybrid,/data-lhh-settings/);
});
test('Figma details sidebar supports desktop/mobile, sticky actions, contrast and accessibility',()=>{
  assert.match(css,/width:min\(510px,100vw\)/);
  assert.match(css,/height:100dvh/);
  assert.match(css,/justify-content:flex-end/);
  assert.match(css,/\.v638-footer/);
  assert.match(css,/@media\(max-width:620px\)/);
  assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(js,/aria-labelledby/);
  assert.match(js,/event\.target===overlay/);
  assert.match(js,/e\.key==='Escape'/);
});
test('Task and user-controlled link/attachment data is escaped and safe targets are used',()=>{
  assert.match(js,/const esc=/);
  assert.match(js,/attachmentHref==='function'/);
  assert.match(js,/rel="noopener noreferrer"/);
  assert.match(js,/esc\(f\.name/);
});
test('Versioned v638 task assets load after the native v636 editor and are cached offline',()=>{
  assert.ok(html.indexOf('/hybrid-task-system.js?v=711')<html.indexOf('/task-editor-drawer.js?v=653'));
  assert.ok(html.indexOf('/task-editor-drawer.js?v=653')<html.indexOf('/unified-task-drawers.js?v=717'));
  assert.match(html,/unified-task-drawers\.css\?v=717/);
  assert.match(sw,/life-hub-organizations-illustrated-v663/);
  assert.match(sw,/unified-task-drawers\.js\?v=717/);
  assert.match(sw,/unified-task-drawers\.css\?v=717/);
});

test('Phase 3A opens ordinary tasks and organization tasks directly in the existing editable form',()=>{const {api,state,document,calls}=harness();const before=JSON.stringify(state);assert.equal(api.open('task:t1','flow'),true);assert.deepEqual(Array.from(calls[0]),['edit','task','t1']);assert.equal(document.getElementById('v638-details-backdrop'),null);assert.equal(api.open('orgTask:org1','organization'),true);assert.deepEqual(Array.from(calls[1]),['edit','orgTask','org1']);assert.equal(JSON.stringify(state),before);});

test('Academic drawer accent and status badges follow active theme instead of fixed beige/lavender',()=>{assert.match(js,/isHex\(c\?\.coverA\)\|\|bg\.accent/);assert.doesNotMatch(js,/#eee7f6/i);assert.doesNotMatch(css,/#e5edf8|#e3eee5/i);assert.match(css,/\.v712-academic \.v638-status\[data-status="Done"\]\{background:var\(--lh-soft/);});
