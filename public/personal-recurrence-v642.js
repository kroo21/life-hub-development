/* Life Hub V6.4.2 — non-destructive recurrence engine.
 * Each occurrence is stored on its original Routine or Life Admin record.
 * Nothing is migrated or marked complete merely by reading a legacy record.
 */
(function(root){
  'use strict';
  const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
  const iso=d=>d.toISOString().slice(0,10);
  const utc=v=>new Date(v+'T12:00:00Z');
  const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
  const monthDays=(y,m)=>new Date(Date.UTC(y,m+1,0,12)).getUTCDate();
  const kinds=new Set(['routine','personalAdmin']);
  const SPEC={
    daily:[1,'day'],weekly:[1,'week'],biweekly:[2,'week'],monthly:[1,'month'],
    quarterly:[3,'month'],yearly:[1,'year'],annual:[1,'year'],
    'every day':[1,'day'],'every week':[1,'week'],'every month':[1,'month'],
    'every year':[1,'year'],'every 6 weeks':[6,'week'],
    'every 6 months':[6,'month'],'every six months':[6,'month'],
    'every 2 weeks':[2,'week'],'every 3 months':[3,'month']
  };
  function legacyRule(item,kind){
    if(!kinds.has(kind)||!item)return null;
    const label=String(kind==='routine'?item.frequency:item.recurrence||'').trim().toLowerCase();
    if(!label)return null;
    let spec=SPEC[label];
    if(!spec){
      const m=/^every\s+(\d{1,3})\s+(days?|weeks?|months?|years?)$/i.exec(label);
      if(m)spec=[Number(m[1]),m[2].replace(/s$/,'')];
    }
    if(!spec)return null;
    const date=kind==='routine'?item.nextDue:item.dueDate;
    if(!validDate(date))return null;
    return {enabled:true,interval:spec[0],unit:spec[1],method:'fixed',
      anchorDate:date,anchorDay:Number(date.slice(8)),showToday:kind==='routine'?item.showToday!==false:false,
      askDetails:kind==='personalAdmin',source:'legacy'};
  }
  function ruleFor(item,kind){
    if(!item||!kinds.has(kind))return null;
    const saved=item.recurrenceRule;
    if(saved&&typeof saved==='object'){
      if(saved.enabled===false)return null;
      const unit=String(saved.unit||'').toLowerCase();
      const interval=Number(saved.interval);
      if(!['day','week','month','year'].includes(unit)||!Number.isInteger(interval)||interval<1||interval>365)return null;
      const date=validDate(saved.anchorDate)?saved.anchorDate:kind==='routine'?item.nextDue:item.dueDate;
      if(!validDate(date))return null;
      const anchorDay=Math.min(31,Math.max(1,Number(saved.anchorDay)||Number(date.slice(8))));
      return {enabled:true,interval,unit,method:saved.method==='after'?'after':'fixed',anchorDate:date,
        anchorDay,showToday:saved.showToday!==false,
        askDetails:typeof saved.askDetails==='boolean'?saved.askDetails:kind==='personalAdmin',
        paused:saved.paused===true,source:'saved'};
    }
    return legacyRule(item,kind);
  }
  function unresolved(item,kind){
    if(!kinds.has(kind)||!item)return false;
    if(item.recurrenceRule&&item.recurrenceRule.enabled===false)return false;
    return !!String(kind==='routine'?item.frequency:item.recurrence||'').trim()&&!ruleFor(item,kind);
  }
  function scheduleDate(item,kind){return kind==='routine'?item?.nextDue:item?.dueDate}
  function advanceFrom(date,rule,anchorDate){
    if(!validDate(date)||!rule)throw Error('A valid scheduled date and repeat rule are required');
    const d=utc(date),anchor=validDate(anchorDate)?utc(anchorDate):d;
    const every=Number(rule.interval);
    if(rule.unit==='day'||rule.unit==='week'){d.setUTCDate(d.getUTCDate()+every*(rule.unit==='week'?7:1));return iso(d)}
    const mStep=every*(rule.unit==='year'?12:1);
    let year=d.getUTCFullYear(),month=d.getUTCMonth()+mStep;
    year+=Math.floor(month/12);month=((month%12)+12)%12;
    const targetDay=Math.min(monthDays(year,month),Number(rule.anchorDay)||anchor.getUTCDate());
    return iso(new Date(Date.UTC(year,month,targetDay,12)));
  }
  function nextDue(scheduledDate,completedDate,rule){
    if(!rule)throw Error('Cannot schedule an item without a verified recurrence rule');
    const base=rule.method==='after'?completedDate:scheduledDate;
    return advanceFrom(base,rule,rule.anchorDate);
  }
  function completedOnDay(item,kind,day){return (kind==='routine'&&item?.lastDone===day)||(Array.isArray(item?.occurrenceHistory)&&item.occurrenceHistory.some(e=>e.outcome==='completed'&&e.completedOn===day));}
  function apply(item,kind,outcome,opts={}){
    const rule=ruleFor(item,kind);
    if(!rule||rule.paused)throw Error('Review the repeat schedule before recording this occurrence');
    if(!['completed','skipped'].includes(outcome))throw Error('Unknown occurrence action');
    const due=scheduleDate(item,kind);
    const doneOn=opts.completedOn||today();
    if(!validDate(due)||!validDate(doneOn))throw Error('Invalid completion date');
    if(opts.attachments!==undefined&&!Array.isArray(opts.attachments))throw Error('Attachments must be a list');
    const history=Array.isArray(item.occurrenceHistory)?item.occurrenceHistory.slice():[];
    const snapshot={due,previousLastDone:item.lastDone||'',previousStatus:item.status||'',previousHistoryLength:history.length};
    const daily=kind==='routine'&&rule.unit==='day'&&rule.interval===1;
    if(outcome==='completed'&&daily&&completedOnDay(item,kind,doneOn))throw Error('Already checked in on this date');
    if(outcome==='completed'&&daily&&due>doneOn)throw Error('This habit is not due yet');
    let next=outcome==='skipped'?advanceFrom(due,{...rule,method:'fixed'},rule.anchorDate):nextDue(due,doneOn,rule);
    if(outcome==='completed'&&daily&&next<=doneOn)next=advanceFrom(doneOn,rule,rule.anchorDate);
    if(next===due)throw Error('Repeat interval did not advance');
    const entry={id:'occ-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),
      scheduledDate:due,completedOn:doneOn,completedAt:opts.completedAt||new Date().toISOString(),
      outcome,notes:String(opts.notes||''),attachments:opts.attachments||[],nextDue:next,snapshot};
    const record={...item,occurrenceHistory:[...history,entry]};
    if(kind==='routine'){record.nextDue=next;if(outcome==='completed')record.lastDone=doneOn}
    else{record.dueDate=next;record.status='Open'}
    // Preserve a stable anchor even if a short month clamps the visible due date.
    record.recurrenceRule={...rule,source:rule.source==='legacy'?'legacy-confirmed':rule.source};
    return {record,entry};
  }
  function undo(item,kind,id){
    const history=Array.isArray(item.occurrenceHistory)?item.occurrenceHistory:[];
    if(!history.length)throw Error('There is no completion to undo');
    const last=history[history.length-1];
    if(id&&id!==last.id)throw Error('Undo newer occurrences before undoing this one');
    if(!last.snapshot||!validDate(last.snapshot.due))throw Error('This older history entry cannot be safely undone');
    const record={...item,occurrenceHistory:history.slice(0,-1)};
    if(kind==='routine'){record.nextDue=last.snapshot.due;record.lastDone=last.snapshot.previousLastDone}
    else{record.dueDate=last.snapshot.due;record.status=last.snapshot.previousStatus||'Open'}
    return {record,entry:last};
  }
  function entries(item){return Array.isArray(item?.occurrenceHistory)?item.occurrenceHistory.slice().reverse():[]}
  function recent(state,now=today(),days=7){
    if(!validDate(now))throw Error('Invalid current date');
    const newest=Date.parse(now+'T23:59:59Z'),oldest=newest-(days*86400000);
    const rows=[];
    for(const kind of ['routine','personalAdmin']){
      const list=kind==='routine'?state.routines:state.personalAdmin;
      for(const item of Array.isArray(list)?list:[]){
        for(const entry of entries(item)){
          const d=Date.parse(String(entry.completedOn||entry.completedAt).slice(0,10)+'T12:00:00Z');
          if(entry.outcome==='completed'&&d>=oldest&&d<=newest)rows.push({kind,item,entry});
        }
      }
    }
    return rows.sort((a,b)=>String(b.entry.completedAt).localeCompare(String(a.entry.completedAt)));
  }
  function recurring(state){
    const out=[];
    for(const kind of ['routine','personalAdmin']){
      const list=kind==='routine'?state.routines:state.personalAdmin;
      for(const item of Array.isArray(list)?list:[]){
        const rule=ruleFor(item,kind);
        if(rule)out.push({kind,item,rule,due:scheduleDate(item,kind)});
      }
    }
    return out.sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
  }
  function onDay(state,date){
    return recurring(state).filter(x=>!x.rule.paused&&x.due===date)
      .map(x=>({kind:x.kind,id:x.item.id,title:x.item.title,time:'',spaceId:'personal',due:true}));
  }
  function dueToday(state,date=today()){
    return recurring(state).filter(x=>!x.rule.paused&&x.due&&x.due<=date&&x.rule.showToday!==false);
  }
  root.LifeHubRecurrence={legacyRule,ruleFor,unresolved,scheduleDate,advanceFrom,nextDue,apply,undo,entries,recent,recurring,onDay,dueToday,validDate,today,completedOnDay};
})(typeof window!=='undefined'?window:globalThis);
