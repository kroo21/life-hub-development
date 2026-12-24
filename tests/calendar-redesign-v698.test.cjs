(function calendarTests(){
"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const pub=path.resolve(__dirname,"../public");
const js=fs.readFileSync(path.join(pub,"calendar-redesign-v698.js"),"utf8");
const css=fs.readFileSync(path.join(pub,"calendar-redesign-v698.css"),"utf8");
const index=fs.readFileSync(path.join(pub,"index.html"),"utf8");
const sw=fs.readFileSync(path.join(pub,"sw.js"),"utf8");
const window={};vm.runInNewContext(js,{window});const cal=window.LifeHubCalendarV698;
const events=[
 {kind:"class",id:"c1",title:"Structural & design",time:"09:30",end:"10:30",source:"Classes",spaceId:"school",location:"Engineering Hall"},
 {kind:"event",id:"e1",title:"Committee check-in",time:"14:00",end:"15:00",source:"Life Hub",spaceId:"organizations",location:"Online"},
 {kind:"task",id:"t1",title:"Report due",time:"17:00",source:"Life Hub",spaceId:"school",due:true}
];
function context(extra={}){
 return {mode:"month",source:"All",cursor:new Date(2026,10,23),selectedDate:"2026-11-23",today:"2026-11-23",agenda:d=>d==="2026-11-23"?events:[],tasks:[{id:"t1",title:"Report due",date:"2026-11-23",status:"Not Started",_kind:"task"}],time:t=>t,banner:"",...extra};
}
test("Calendar integration is loaded before the legacy visual IIFE",()=>{
 assert.ok(index.includes('/calendar-redesign-v698.css?v=741'));
 assert.ok(index.indexOf('/calendar-redesign-v698.js?v=783')<index.indexOf('id="v522IntegratedUiBehavior"'));
 assert.match(index,/window\.LifeHubCalendarV698\.render\(\{/);
 assert.match(index,/modeChange:m=>/);
 assert.match(index,/dateChange:ds=>/);
 assert.match(index,/sourceChange:src=>/);
 assert.match(index,/complete:\(kind,id\)=>/);
 assert.match(index,/iosCalMode==='agenda'\?14/);
});
test("All four live-data modes render without sample event injection",()=>{
 for(const mode of ["month","day","week","agenda"]){
   const markup=cal.build(context({mode}));
   assert.match(markup,/class="lhCalV698"/);
   assert.match(markup,/Structural &amp; design/);
   assert.match(markup,/data-lhc-open-kind/);
   assert.ok(!markup.includes("Outreach planning"));
   assert.match(markup,/Tasks & deadlines/);
 }
});
test("Month uses a full six-week date grid with date accessibility",()=>{
 const m=cal.build(context());
 assert.equal((m.match(/role="gridcell"/g)||[]).length,42);
 assert.equal((m.match(/data-lhc-date=/g)||[]).length,42);
 assert.match(m,/aria-selected="true"/);
 assert.match(m,/lhc-mobile-dots/);
 assert.match(m,/lhc-source-school/);
});
test("Week uses all seven dates and preserves event opening",()=>{
 const m=cal.build(context({mode:"week"}));
 assert.equal((m.match(/class="lhc-week-column/g)||[]).length,7);
 assert.match(m,/data-lhc-mode="day"/);
 assert.match(m,/Committee check-in/);
});
test("Day preserves actual times and supports untimed deadlines",()=>{
 const m=cal.build(context({mode:"day",agenda:d=>d==="2026-11-23"?events.concat([{kind:"task",id:"t2",title:"Untimed item",due:true,source:"Life Hub"}]):[]}));
 assert.match(m,/class="lhc-hour-grid"/);
 assert.match(m,/lhc-time-block lhc-source-school/);
 assert.match(m,/lhc-all-day/);
 assert.match(m,/Untimed item/);
});
test("Agenda is chronological, 14 days, and includes stored event metadata",()=>{
 const m=cal.build(context({mode:"agenda",agenda:d=>d==="2026-11-23"?events:d==="2026-12-06"?[{kind:"event",id:"e2",title:"Last day item",source:"Google"}]:[]}));
 assert.match(m,/Nov 23/);
 assert.match(m,/Dec 6/);
 assert.match(m,/Last day item/);
 assert.match(m,/Structural &amp; design/);
});
test("No data writes or duplicate event listeners are required during rendering",()=>{
 let binds=0;
 const root={innerHTML:"",contains:()=>true,addEventListener:()=>{binds++;}};
 cal.render({...context(),root});
 assert.match(root.innerHTML,/data-lhc-mode="month"/);
 cal.render({...context({mode:"agenda"}),root});
 assert.equal(binds,2);
});
test("Calendar escape helper neutralizes HTML from imported event data",()=>{
 const m=cal.build(context({agenda:()=>[{kind:"event",id:'"</button>',title:'<img src=x onerror=alert(1)>',source:"Calendar"}]}));
 assert.doesNotMatch(m,/<img src=x/);
 assert.match(m,/&lt;img src=x/);
 assert.match(m,/&quot;&lt;\/button&gt;/);
});
test("CSS is scoped to Calendar and offline cache includes both assets",()=>{
 assert.match(css,/#main \.lhCalV698/);
 assert.doesNotMatch(css,/(^|\n)\s*\.iosHome\s*\{/);
 assert.doesNotMatch(css,/(^|\n)\s*body\s*\{/);
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(sw,/calendar-redesign-v698\.css\?v=741/);
 assert.match(sw,/calendar-redesign-v698\.js\?v=783/);
 assert.match(sw,/calendar-v698/);
});
})();
