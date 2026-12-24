const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pub=path.join(__dirname,'../public');
const html=fs.readFileSync(path.join(pub,'index.html'),'utf8'),css=fs.readFileSync(path.join(pub,'today-refresh-v694.css'),'utf8'),sw=fs.readFileSync(path.join(pub,'sw.js'),'utf8');
const start=html.indexOf('renderToday=function redesignedToday()');
const end=html.indexOf('renderSettingsBody=function(){prevSettings()',start);
const body=html.slice(start,end);
test('Today uses actual schedules, tasks, tomorrow and active recurring records',()=>{
 assert.ok(start>0&&end>start);
 assert.match(body,/agendaFor\(date\)/);
 assert.match(body,/state\.tasks\.map/);
 assert.match(body,/state\.orgTasks\.map/);
 assert.match(body,/LifeHubRecurrence\.dueToday/);
 assert.match(body,/agendaFor\(localISO\(nextDate\)\)/);
});
test('Today retains editors, completion, calendar and inbox navigation',()=>{
 assert.match(body,/openEditor\('task',null,\{date\}\)/);
 assert.match(body,/openEditor\('event',null,\{date\}\)/);
 assert.match(body,/openAgendaItem\(b\.dataset\.lhTodayAgenda,b\.dataset\.id\)/);
 assert.match(body,/completeRoutine\(id\)/);
 assert.match(body,/item\.status='Done';save\(\);renderToday\(\)/);
 assert.match(body,/data-view="calendar"/);
 assert.match(body,/data-view="inbox"/);
});
test('Redesigned Today has distinct responsive cards and an offline asset',()=>{
 assert.match(body,/lhTodayHeroV694/);
 assert.match(body,/lhTodayStatsV694/);
 assert.match(body,/lhTodayColumnsV694/);
 assert.match(body,/lhTodayTaskRowV694/);
 assert.match(body,/lhTodayAgendaRowV694/);
 assert.match(css,/@media\(max-width:780px\)/);
 assert.match(html,/today-refresh-v694\.css\?v=694/);
 assert.match(sw,/today-refresh-v694\.css\?v=694/);
});
