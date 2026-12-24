(function calendarCustomizeTests(){
  "use strict";
  const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
  const pub=path.resolve(__dirname,"../public");
  const read=p=>fs.readFileSync(path.join(pub,p),"utf8");
  const renderer=read("calendar-redesign-v698.js");
  const customize=read("calendar-customize-v699.js");
  const css=read("calendar-customize-v699.css");
  const index=read("index.html");
  const sw=read("sw.js");
  const window={};
  vm.runInNewContext(renderer+"\n"+customize,{window});
  const cal=window.LifeHubCalendarV698,setting=window.LifeHubCalendarCustomizeV699;
  const events=[
    {kind:"class",id:"c1",title:"Design lecture",time:"09:30",end:"10:30",source:"Classes",spaceId:"school"},
    {kind:"event",id:"o1",title:"Senate meeting",time:"14:00",end:"15:00",source:"Life Hub",spaceId:"organizations"},
    {kind:"task",id:"t1",title:"Report due",time:"17:00",source:"Life Hub",spaceId:"school",due:true}
  ];
  function ctx(prefs={},extra={}){
    return {mode:"month",source:"All",cursor:new Date(2026,10,23),today:"2026-11-23",selectedDate:"2026-11-23",
      preferences:setting.normalize(prefs),agenda:ds=>ds==="2026-11-23"?events:[],tasks:[],time:s=>s,
      banner:"",...extra};
  }
  test("default preferences preserve the Month/week view and original layout",()=>{
    const p=setting.normalize({});
    assert.equal(p.defaultView,"month");
    assert.equal(p.weekStart,"sunday");
    assert.equal(p.showWeekends,true);
    assert.equal(p.showTasks,true);
    assert.equal(p.showOverview,true);
    const m=cal.build(ctx());
    assert.equal((m.match(/role="gridcell"/g)||[]).length,42);
    assert.equal((m.match(/role="columnheader"/g)||[]).length,7);
    assert.match(m,/data-lhc-customize/);
  });
  test("invalid colors, settings and unknown keys are discarded",()=>{
    const p=setting.normalize({accent:"javascript:evil",school:"#01ACc0",weekStart:"someday",
      defaultView:"broken",density:"absurd",startHour:-4,endHour:90,showWeekends:"false",overrideHome:true});
    assert.equal(p.accent,"#505d68");
    assert.equal(p.school,"#01acc0");
    assert.equal(p.weekStart,"sunday");
    assert.equal(p.defaultView,"month");
    assert.equal(p.showWeekends,true);
    assert.equal(p.overrideHome,undefined);
    assert.equal(p.startHour,7);
    assert.equal(p.endHour,20);
  });
  test("each view remains functional under saved appearance preferences",()=>{
    const prefs={accent:"#445566",card:"#fff9fb",school:"#5489af",organizations:"#248f64",defaultView:"agenda"};
    for(const mode of ["month","week","day","agenda"]){
      const s=cal.build(ctx(prefs,{mode}));
      assert.match(s,/Design lecture/);
      assert.match(s,/Senate meeting/);
      assert.match(s,/data-lhc-customize/);
      assert.match(s,/data-lhc-open-kind/);
    }
  });
  test("Monday-first weeks reorder headers and dates correctly",()=>{
    const m=cal.build(ctx({weekStart:"monday"}));
    const headers=[...m.matchAll(/role="columnheader" class="lhc-week-label">([^<]+)/g)].map(x=>x[1]);
    assert.deepEqual([...headers],["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]);
    const w=cal.build(ctx({weekStart:"monday"},{mode:"week"}));
    const first=w.match(/class="lhc-week-date" data-lhc-date="(\d{4}-\d\d-\d\d)"/);
    assert.equal(first?.[1],"2026-11-23");
  });
  test("Weekend toggle changes only visible days, not stored events",()=>{
    const m=cal.build(ctx({showWeekends:false}));
    assert.equal((m.match(/role="gridcell"/g)||[]).length,30);
    assert.equal((m.match(/role="columnheader"/g)||[]).length,5);
    assert.ok(!m.includes('class="lhc-week-label">Sun'));
    const w=cal.build(ctx({showWeekends:false},{mode:"week"}));
    assert.equal((w.match(/class="lhc-week-column/g)||[]).length,5);
    assert.match(w,/Senate meeting/);
  });
  test("24-hour clock and configurable day hours retain actual events",()=>{
    const day=cal.build(ctx({timeFormat:"24",startHour:9,endHour:18},{mode:"day"}));
    assert.match(day,/09:00/);
    assert.match(day,/09:30/);
    assert.doesNotMatch(day,/>7 AM</);
    assert.match(day,/Design lecture/);
    const expanded=cal.build(ctx({timeFormat:"24",startHour:11,endHour:18},{mode:"day"}));
    assert.match(expanded,/09:00/);
  });
  test("Appearance updates are scoped and do not affect Home",()=>{
    const props={},states={},root={
      style:{setProperty:(key,value)=>{props[key]=value}},
      classList:{toggle:(name,value)=>{states[name]=value}},
      dataset:{lhcMode:"month"}
    };
    setting.applyRoot(root,setting.normalize({accent:"#123456",card:"#fffefe",showTasks:false,showOverview:false,
      showUpcoming:false,showSelectedDay:false,showWeekends:false,density:"compact",eventDisplay:"dots"}));
    assert.equal(props["--lhc-plum"],"#123456");
    assert.equal(props["--lhc-paper"],"#fffefe");
    assert.equal(props["--lhc-google"],"#6288ad");
    assert.equal(props["--lhc-canvas"],"#bd7589");
    assert.equal(states["lhc-hide-tasks"],true);
    assert.equal(states["lhc-hide-weekends"],true);
    assert.equal(states["lhc-no-side"],true);
    assert.equal(states["lhc-event-dots"],true);
    assert.match(css,/#main \.lhCalV698/);
    assert.doesNotMatch(css,/(^|\n)\s*\.iosHome/);
    assert.doesNotMatch(css,/(^|\n)\s*body\s*\{/);
  });
  test("Custom preference controls cover all exposed settings",()=>{
    for(const k of Object.keys(setting.DEFAULTS)){
      assert.ok(customize.includes(`name="${k}"`)||customize.includes("name=\"${key}\"")||customize.includes("name=\"${key}\""),"Control model missing "+k);
    }
    assert.match(customize,/data-lhc-custom-save/);
    assert.match(customize,/data-lhc-custom-reset/);
    assert.match(customize,/aria-modal="true"/);
    assert.match(customize,/Live preview/);
  });
  test("Persistence is opt-in and uses the existing cloud-sync save path",()=>{
    assert.match(index,/state\.settings\.calendarV699=calendarCustomize\.normalize\(newPrefs\)/);
    assert.match(index,/save\(\);renderCalendar\(\)/);
    assert.match(index,/calendarPrefs\.defaultView/);
    assert.match(index,/calendarPrefs\.defaultSource/);
    assert.match(index,/preferences:calendarPrefs/);
    assert.match(index,/calendarCustomize\?\.applyRoot/);
    assert.match(index,/calendar-customize-v699\.js\?v=771/);
    assert.match(index,/calendar-customize-v699\.css\?v=741/);
    assert.match(index,/calendar-redesign-v698\.js\?v=783/);
  });

  test("Calendar source colors include all external provider labels",()=>{
    const p=setting.normalize({canvas:"#123abc",google:"#765432",outlook:"#aa33bb",life:"#007766"});
    assert.equal(p.canvas,"#123abc");
    assert.equal(p.google,"#765432");
    assert.equal(p.outlook,"#aa33bb");
    assert.equal(p.life,"#007766");
    for(const name of ["canvas","google","outlook","life"]){
      assert.ok(customize.includes('colorField("'+name+'"'),"Missing "+name+" color picker");
      assert.ok(css.includes('.lhc-source-'+name+'{'),"Missing "+name+" source CSS binding");
    }
  });
  test("Offline service-worker precache refreshes all calendar assets",()=>{
    assert.match(sw,/calendar-redesign-v698\.js\?v=783/);
    assert.match(sw,/calendar-customize-v699\.js\?v=771/);
    assert.match(sw,/calendar-customize-v699\.css\?v=741/);
    assert.match(sw,/customize-v699/);
  });
})();
