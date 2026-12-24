const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../public/today-planner-model-v734.js');
const d='2026-11-28',dateOf=t=>t.slice(0,10);
const s={tasks:[{id:'a',title:'Overdue',date:'2026-11-27',status:'Not Started'},{id:'b',title:'Due',date:d,time:'23:59',status:'Not Started'},{id:'c',title:'Work first',date:'2026-12-02',workDate:d,workStart:'13:10',workDuration:45,status:'Not Started'},{id:'d',date:'2026-12-02',status:'Not Started'},{id:'e',date:d,status:'Done',completedAt:d+'T14:00:00Z'},{id:'f',date:d,status:'Archived'},{id:'g',date:d,time:'08:00',status:'Not Started'}],orgTasks:[{id:'b',title:'Organization due',date:d,status:'Not Started'}],opportunities:[{id:'h',name:'Scholarship',deadline:d,status:'Saved'}],routines:[],personalAdmin:[]};
test('today separates overdue, due, planned, completed; ignores unrelated future records',()=>{const x=M.partition(s,d,600,dateOf);assert.deepEqual(x.overdue.map(t=>t.id),['a','g']);assert.equal(x.due.length,3);assert.deepEqual(x.planned.map(t=>t.id),['c']);assert.deepEqual(x.completed.map(t=>t.id),['e']);assert.equal(x.open.length,6);assert.equal(x.due.filter(t=>t.id==='b').length,2);});
test('planning does not change task deadlines and produces original task links',()=>{const before=JSON.stringify(s);const b=M.blocks(s,d);assert.equal(b.length,1);assert.equal(b[0].id,'c');assert.equal(b[0].kind,'task');assert.equal(b[0].time,'13:10');assert.equal(b[0].end,'13:55');assert.equal(b[0].due,false);assert.equal(JSON.stringify(s),before);});
test('current event takes precedence; past items never appear as next',()=>{const items=[{title:'Past',time:'08:00',end:'09:00'},{title:'Current',time:'09:30',end:'11:00'},{title:'Next',time:'12:00',end:'13:00'},{title:'Deadline',time:'10:30',due:true},{title:'Anytime'}];const x=M.schedule(items,600);assert.equal(x.next.title,'Current');assert.equal(x.past.length,1);assert.equal(x.future.length,1);assert.equal(x.anytime.length,1);assert.equal(M.schedule(items,840).next,null);});
test('overlapping blocks occupy separate lanes and later groups reset',()=>{const x=M.schedule([{title:'A',time:'09:00',end:'10:00'},{title:'B',time:'09:30',end:'11:00'},{title:'C',time:'12:00',end:'13:00'}],0);const z=M.lanes(x.timed);assert.equal(z[0].columns,2);assert.notEqual(z[0].lane,z[1].lane);assert.equal(z[2].columns,1);assert.deepEqual(M.gaps(x.timed,540,840),[{start:660,end:720},{start:780,end:840}]);});
test('validates calendar dates, time, duration and midnight bounds',()=>{assert.equal(M.validatePlan(d,'13:10',45),'');assert.equal(M.validatePlan(d,'',30),'');assert.ok(M.validatePlan('2026-02-30','09:00',30));assert.ok(M.validatePlan(d,'23:50',45));assert.ok(M.validatePlan(d,'25:00',45));assert.equal(M.addDays('2026-12-31',1),'2027-01-01');});
test('recurring occurrence completions are dated by actual completedOn',()=>{const data={routines:[{id:'r',title:'Read',occurrenceHistory:[{id:'old',outcome:'completed',completedOn:'2026-11-27'},{id:'new',outcome:'completed',completedOn:d}]}]};const x=M.partition(data,d,0,dateOf,[{kind:'routine',item:{id:'r',title:'Read'},due:d}]);assert.equal(x.routines.length,1);assert.equal(x.completed.length,1);assert.equal(x.completed[0].occurrenceId,'new');});

test('course colors use the same precedence as School task rails, across class, assignment and planned block',()=>{
 const st={settings:{schoolFigma:{courseCards:{a:{bodyColor:'#457890',primary:'#112233'},b:{primary:'#b03599'}}}},courses:[{id:'a',coverA:'#222222'},{id:'b',coverA:'#333333'},{id:'c',coverA:'#567890'}],tasks:[{id:'t',courseId:'a',spaceId:'school',workDate:d,workStart:'09:00',workDuration:30}],events:[{id:'e',color:'#fedcba'},{id:'linked',courseId:'b'}],spaces:[{id:'school',color:'#f0eae1'},{id:'personal',color:'#334455'}]};
 assert.equal(M.itemColor(st,{kind:'class',id:'a',spaceId:'school'}),'#457890');
 assert.equal(M.itemColor(st,{kind:'task',id:'t',spaceId:'school'}),'#457890');
 assert.equal(M.itemColor(st,M.blocks(st,d)[0]),'#457890');
 assert.equal(M.itemColor(st,{kind:'class',id:'b'},'global'),'#b03599');
 assert.equal(M.itemColor(st,{kind:'class',id:'c'}),'#567890');
 assert.equal(M.itemColor(st,{kind:'event',id:'e'}),'#fedcba');
 assert.equal(M.itemColor(st,{kind:'event',id:'linked'}),'#b03599');
 assert.equal(M.itemColor(st,{kind:'event',id:'unknown',spaceId:'personal'}),'#334455');
 assert.equal(M.itemColor(st,{kind:'event',id:'unknown',spaceId:'personal'},'global'),'var(--accent)');
});
test('saved order forms independent stacks and full-width widgets retain their place',()=>{
 assert.deepEqual(M.widgetBands(['next','stats','focus','timeline','priorities','progress','routines','tomorrow']),[{wide:'next'},{wide:'stats'},{columns:[['focus','priorities','routines'],['timeline','progress','tomorrow']]}]);
 assert.deepEqual(M.widgetBands(['focus','timeline','progress','tomorrow'],['timeline'],{progress:'large'}),[{columns:[['focus'],[]]},{wide:'progress'},{columns:[['tomorrow'],[]]}]);
});

test('pale course body falls back to a visible saved primary, including Senior Design-like white body',()=>{
 const st={settings:{schoolFigma:{courseCards:{s:{bodyColor:'#ffffff',primary:'#956b45'}}}},courses:[{id:'s'}]};
 assert.equal(M.itemColor(st,{kind:'class',id:'s'}),'#956b45');
});
test('opportunity completion is reversible and independent of its application stage',()=>{
 const o={id:'o',name:'Scholarship',deadline:d,status:'Preparing'},st={opportunities:[o]};
 M.setOpportunityChecked(o,true,d+'T12:00:00Z');assert.equal(o.status,'Preparing');assert.equal(M.deadlines(st).length,0);
 assert.equal(M.partition(st,d,0,x=>x.slice(0,10)).completed[0].id,'o');
 M.setOpportunityChecked(o,false);assert.equal(M.deadlines(st).length,1);assert.equal(o.status,'Preparing');
});

test('v799 preserves existing widget order and visibility, new widgets opt in only',()=>{const defaults=['next','focus',...M.optionalWidgets],old={order:['focus','next'],hidden:['next'],sizes:{focus:'large'},colors:{focus:'#abcdef'}};const migrated=M.migrateLayout(old,defaults,M.optionalWidgets);assert.deepEqual(migrated.order,['focus','next',...M.optionalWidgets]);assert.deepEqual(migrated.hidden,['next',...M.optionalWidgets]);assert.equal(migrated.sizes.focus,'large');assert.equal(migrated.colors.focus,'#abcdef');const enabled={...migrated,hidden:migrated.hidden.filter(x=>x!=='workload')};assert.ok(!M.migrateLayout(enabled,defaults,M.optionalWidgets).hidden.includes('workload'));assert.deepEqual(old.order,['focus','next']);});
test('v799 capacity uses union and distinguishes overlapping work from fixed events',()=>{const timed=M.schedule([{time:'09:00',end:'10:00',kind:'event',id:'e'},{time:'09:30',end:'11:00',kind:'task',id:'a',planned:true},{time:'10:30',end:'11:30',kind:'task',id:'b',planned:true}],0).timed;const c=M.capacity(timed,540,720);assert.deepEqual(c,{work:90,fixed:60,overlap:60,free:30,total:180,openings:[{start:690,end:720}]});assert.equal(M.conflicts(timed,'09:30',30,'task','a').length,1);assert.equal(M.conflicts(timed,'11:30',30,'task','a').length,0);});
test('v799 validates date-only estimates and planning hours',()=>{assert.ok(M.validatePlan(d,'',0));assert.ok(M.validatePlan(d,'',721));assert.equal(M.validatePlan(d,'',30),'');assert.deepEqual(M.planningWindow({start:'17:00',end:'09:00',min:10}),{start:540,end:1020,min:10});});
test('v799 recommendations never mutate or duplicate existing records',()=>{const st={tasks:[{id:'a',title:'Urgent',date:d,minutes:30,priority:'Must'},{id:'b',minutes:90},{id:'c',workDate:d,minutes:20},{id:'d',status:'Done',minutes:10}]};const before=JSON.stringify(st);assert.deepEqual(M.unscheduled(st).map(t=>t.id),['a','b']);assert.deepEqual(M.suggestions(st,d,[{start:600,end:660}]).map(t=>t.id),['a']);assert.equal(JSON.stringify(st),before);});
