// Notification history is independent of the owner's revisioned Life Hub document.
export async function ensureNotificationCenter(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS lifehub_notification_center (
    notification_key TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL,
    item_kind TEXT, item_id TEXT, space_id TEXT NOT NULL, target TEXT NOT NULL,
    created_at TEXT NOT NULL, read_at TEXT, dismissed_at TEXT, snooze_until TEXT
  )`).run();
}
export async function recordNotification(db, n, at) {
  await db.prepare(`INSERT OR IGNORE INTO lifehub_notification_center
    (notification_key,title,body,item_kind,item_id,space_id,target,created_at)
    VALUES (?,?,?,?,?,?,?,?)`).bind(n.key,n.title,n.body||'',n.itemKind||'',n.itemId||'',n.spaceId||'calendar',n.data?.url||'/?notification=1&view=today',at).run();
}
export async function getNotificationCenter(db, days=30) {
  await ensureNotificationCenter(db);
  const cutoff=new Date(Date.now()-Math.max(1,Math.min(3650,days))*86400000).toISOString();
  const rows=(await db.prepare(`SELECT * FROM lifehub_notification_center
    WHERE dismissed_at IS NULL AND (created_at>=? OR snooze_until IS NOT NULL)
    ORDER BY created_at DESC LIMIT 500`).bind(cutoff).all()).results||[];
  return rows.map(x=>({key:x.notification_key,title:x.title,body:x.body,kind:x.item_kind,id:x.item_id,space:x.space_id,url:x.target,createdAt:x.created_at,readAt:x.read_at,snoozeUntil:x.snooze_until}));
}
export async function changeNotification(db, payload, now=new Date()) {
  await ensureNotificationCenter(db);
  const {action,key,until}=payload||{}, at=now.toISOString();
  if(action==='read-all'){
    await db.prepare('UPDATE lifehub_notification_center SET read_at=? WHERE read_at IS NULL AND dismissed_at IS NULL AND snooze_until IS NULL AND created_at<=?').bind(at,at).run();
    return true;
  }
  if(typeof key!=='string'||key.length>500)return false;
  if(action==='read'||action==='unread'){
    await db.prepare('UPDATE lifehub_notification_center SET read_at=? WHERE notification_key=? AND dismissed_at IS NULL').bind(action==='read'?at:null,key).run();
  }else if(action==='dismiss'){
    await db.prepare('UPDATE lifehub_notification_center SET dismissed_at=?,snooze_until=NULL WHERE notification_key=?').bind(at,key).run();
  }else if(action==='snooze'){
    const ms=Date.parse(until);
    if(!Number.isFinite(ms)||ms<=now.getTime()||ms>now.getTime()+30*86400000)return false;
    await db.prepare('UPDATE lifehub_notification_center SET snooze_until=? WHERE notification_key=? AND dismissed_at IS NULL').bind(new Date(ms).toISOString(),key).run();
  }else if(action==='unsnooze'){
    await db.prepare('UPDATE lifehub_notification_center SET snooze_until=NULL WHERE notification_key=? AND dismissed_at IS NULL').bind(key).run();
  }else return false;
  return true;
}
export async function dueSnoozes(db, now) {
  return (await db.prepare('SELECT * FROM lifehub_notification_center WHERE dismissed_at IS NULL AND snooze_until IS NOT NULL AND snooze_until<=? ORDER BY snooze_until LIMIT 100').bind(now.toISOString()).all()).results||[];
}
export async function finishSnooze(db,row,now,cancel=false) {
  await db.prepare('UPDATE lifehub_notification_center SET snooze_until=NULL, read_at=?, created_at=? WHERE notification_key=? AND snooze_until=?')
    .bind(cancel?now.toISOString():null,now.toISOString(),row.notification_key,row.snooze_until).run();
}
export const openTask=t=>!['done','complete','completed','finished','archived','closed','submitted','cancelled','canceled','rejected','declined','withdrawn','turned in','graded'].includes(String(t?.status||'').trim().toLowerCase());
export function isSchoolOpportunity(o) {
  const type=String(o?.type||'').trim().toLowerCase();
  if(['job','job application','internship','internship application'].includes(type))return false;
  return !!(o?.scholarshipArchived||o?.scholarshipEligibility||/scholarship/i.test(String(o?.name||o?.title||''))||/scholarship|fellowship|conference|academic program|student program/.test(type)||type==='opportunity');
}
export function actionableOpportunity(o) {
  if(!o||!openTask(o)||o.scholarshipArchived===true||o.todayCompletedAt||String(o.scholarshipEligibility||'').trim().toLowerCase()==='ineligible')return false;
  if(!isSchoolOpportunity(o))return true;
  return !/^(applied|submitted|finalist|interview|awarded|won|received|accepted|declined|rejected|withdrawn|closed|complete|completed|done|not selected)$/.test(String(o.status||'').trim().toLowerCase());
}
export function buildBriefing(state, kind, day, helpers, prefs={}) {
  const {dateAdd,courseOccursOn,timeZone}=helpers;
  const tasks=[...(state.tasks||[]),...(state.orgTasks||[])].filter(openTask);
  const opportunities=(state.opportunities||[]).filter(actionableOpportunity).filter(o=>o.deadline);
  const calendar=(ds)=>[
    ...(state.courses||[]).filter(c=>openTask(c)&&c.active!==false&&courseOccursOn(c,ds,timeZone)).map(c=>({title:c.name||c.code,time:c.schedule.start,type:'class'})),
    ...(state.events||[]).filter(e=>e.date===ds&&openTask(e)).map(e=>({title:e.title,time:e.start,type:'event'}))
  ].sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));
  const name=x=>String(x.title||x.name||'Untitled').slice(0,90);
  const due=ds=>[...tasks.filter(t=>t.date===ds),...opportunities.filter(o=>o.deadline===ds)];
  const overdue=tasks.filter(t=>t.date&&t.date<day);
  const tomorrow=dateAdd(day,1);
  const time=v=>{if(!/^\d\d:\d\d$/.test(v||''))return '';const [h,m]=v.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM');};
  const selected=k=>!Array.isArray(prefs.briefingContent)||prefs.briefingContent.includes(k);
  const lines=[];
  const limit=prefs.briefingDetail==='compact'?2:4;
  const list=(label,items)=>{if(items.length)lines.push(label+': '+items.slice(0,2).map(name).join('; ')+(items.length>2?' +'+(items.length-2)+' more':''));};
  let title='Good morning — here’s your day';
  if(kind==='morning'){
    if(selected('deadlines'))list('Due today',due(day));
    if(selected('overdue'))list('Overdue',overdue);
    const events=calendar(day).filter(e=>selected(e.type==='class'?'classes':'events'));
    if(events.length)lines.push(...events.slice(0,limit).map(e=>[time(e.time),name(e)].filter(Boolean).join(' · ')),...(events.length>limit?['+'+(events.length-limit)+' more events']:[]));
    if(selected('tomorrow'))list('Due tomorrow',due(tomorrow));
    if(selected('exams'))list('Upcoming exams',tasks.filter(t=>t.date>=day&&t.date<=dateAdd(day,7)&&/exam|midterm|final/i.test((t.type||'')+' '+(t.title||''))));
    if(selected('priority'))list('Priority',tasks.filter(t=>['Must','High'].includes(t.priority)&&(!t.date||t.date<=day)));
    if(selected('scholarships'))list('Scholarships',opportunities.filter(o=>isSchoolOpportunity(o)&&o.deadline>=day&&o.deadline<=dateAdd(day,7)));
  }else if(kind==='evening'){
    title='Your evening review';
    const done=[...(state.tasks||[]),...(state.orgTasks||[])].filter(t=>!openTask(t)&&String(t.completedAt||'').slice(0,10)===day);
    if(done.length)lines.push(done.length+' task'+(done.length===1?'':'s')+' completed today');
    list('Still outstanding',due(day));list('Due tomorrow',due(tomorrow));
    const next=calendar(tomorrow)[0];if(next)lines.push('Tomorrow: '+[time(next.time),name(next)].filter(Boolean).join(' · '));
  }else{
    title='Plan your upcoming week';
    const week=Array.from({length:7},(_,i)=>dateAdd(day,i+1));
    const weekday=ds=>new Date(ds+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'});
    const work=week.flatMap(ds=>due(ds).map(t=>({...t,title:weekday(ds)+' · '+name(t)})));
    list('Upcoming deadlines',work);
    const exams=week.flatMap(ds=>[...due(ds),...calendar(ds)].filter(x=>/exam|midterm|final/i.test((x.type||'')+' '+(x.title||''))).map(x=>({...x,title:weekday(ds)+' · '+name(x)})));
    list('Exams',exams);const busiest=week.map(ds=>({ds,n:calendar(ds).length+due(ds).length})).sort((a,b)=>b.n-a.n)[0];
    if(busiest.n)lines.push('Busiest: '+weekday(busiest.ds)+' · '+busiest.n+' scheduled item'+(busiest.n===1?'':'s'));
    if(overdue.length)lines.push(overdue.length+' overdue item'+(overdue.length===1?'':'s'));
  }
  return {title,body:lines.slice(0,prefs.briefingDetail==='compact'?3:7).join('\n').slice(0,600)||'No items in your selected briefing categories.'};
}
