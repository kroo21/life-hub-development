"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const base=path.join(__dirname,"..","public"),read=n=>fs.readFileSync(path.join(base,n),"utf8");
const js=read("organizations-v652.js"),css=read("organizations-v652.css"),html=read("index.html"),sw=read("sw.js");
function fixture(active=false){
 const state={orgs:[{id:"senate",name:"HUSA Senate",type:"Leadership",role:"Committee Chair",website:"https://example.edu",drive:"",group:"",notes:"Original notes"},{id:"nsbe",name:"NSBE",type:"Professional Organization",role:"President Emeritus"}],orgTasks:[{id:"t1",orgId:"senate",title:"Keep previous task",status:"In Progress",date:"2026-11-08",attachments:[{key:"original"}]},{id:"t2",orgId:"nsbe",title:"Completed record",status:"Done",date:"2026-10-30"}],events:[{id:"e1",orgId:"senate",title:"Original meeting",date:"2027-01-05",spaceId:"organizations",location:"Room 1"}],settings:{},opportunities:[{id:"other"}]};
 const host={classList:{add(){}},style:{setProperty(){}},dataset:{},innerHTML:"",onclick:null,onchange:null,onkeydown:null};
 const calls=[];let saves=0,gen=0;
 const ctx={window:{},state,view:active?"spaces":"home",selectedSpace:"organizations",orgId:null,orgTab:"overview",renderOrganizations(){},openEditor:(...args)=>calls.push(["editor",...args]),save:()=>{saves++},uid:()=>"new-"+(++gen),toast:()=>{},document:{getElementById:id=>id==="spaceBody"?host:null},Date,JSON,Object,Array,Map,Set,String,Number,Math,FormData,console};
 vm.createContext(ctx);vm.runInContext(js,ctx,{timeout:3500,filename:"organizations-v652.js"});
 return {state,host,ctx,calls,api:ctx.window.LifeHubOrganizationsV652,saves:()=>saves};
}
test("Organizations uses the Figma dashboard, linked task/event collections and existing organizations",()=>{
 const x=fixture(true);assert.match(x.host.innerHTML,/HUSA Senate/);assert.match(x.host.innerHTML,/NSBE/);
 assert.match(x.host.innerHTML,/Keep previous task/);assert.match(x.host.innerHTML,/Original meeting/);
 assert.match(x.host.innerHTML,/ORGANIZATIONS/);assert.match(x.host.innerHTML,/ACTIVE INITIATIVES/);
 assert.equal(x.state.orgTasks.length,2);assert.equal(x.state.events.length,1);assert.equal(x.saves(),0);
});
test("Opening organization shows Figma sections without duplicating meetings or tasks",()=>{
 const x=fixture(true);x.api.selectOrg("senate");
 assert.match(x.host.innerHTML,/Leadership details/);assert.match(x.host.innerHTML,/Current initiatives/);
 assert.match(x.host.innerHTML,/Keep previous task/);assert.match(x.host.innerHTML,/Original meeting/);
 assert.equal(x.api.forOrg("senate").length,1);assert.equal(x.api.meetingsFor("senate").length,1);
 assert.equal(x.saves(),0);
});
test("Initiative creation saves only new typed record and preserves original arrays and IDs",()=>{
 const x=fixture(false),before=JSON.stringify({orgs:x.state.orgs,orgTasks:x.state.orgTasks,events:x.state.events});
 const it=x.api.createInitiative({orgId:"senate",title:"Planning project",status:"Planning",progress:45});
 assert.equal(x.state.orgInitiatives.length,1);assert.equal(it.orgId,"senate");
 assert.equal(it.progress,45);assert.equal(x.saves(),1);
 assert.equal(JSON.stringify({orgs:x.state.orgs,orgTasks:x.state.orgTasks,events:x.state.events}),before);
 const changed=x.api.createInitiative({id:it.id,orgId:"senate",title:"Planning project revised",progress:200,status:"In Progress"});
 assert.equal(changed.id,it.id);assert.equal(x.state.orgInitiatives.length,1);assert.equal(changed.progress,100);
 assert.equal(x.saves(),2);
});
test("Reject invalid initiative links and organizations without modifying the account",()=>{
 const x=fixture(false);assert.throws(()=>x.api.createInitiative({orgId:"unknown",title:"Bad"}),/Choose a saved organization/);
 assert.throws(()=>x.api.createInitiative({orgId:"senate",title:" "}),/required/);
 assert.equal(x.state.orgInitiatives,undefined);assert.equal(x.saves(),0);
});
test("No Figma illustrative tasks or initiatives become live records",()=>{
 const x=fixture(true);assert.equal(x.state.orgInitiatives,undefined);
 assert.equal(x.state.orgTasks.length,2);assert.equal(x.state.orgs.length,2);
 assert.doesNotMatch(js,/Coordinate campus clean-up partners|Prepare committee meeting agenda|Campus and community engagement/);
 assert.match(js,/state\.orgTasks/);assert.match(js,/state\.events/);assert.match(js,/openEditor\("orgTask"/);
});
test("Display escapes saved text and only links HTTPS resources",()=>{
 const x=fixture(true);x.state.orgs[0].name="<script>unsafe</script>";x.state.orgs[0].website="javascript:alert(1)";
 x.api.render();assert.doesNotMatch(x.host.innerHTML,/<script>unsafe/);
 assert.match(x.host.innerHTML,/&lt;script&gt;/);
 assert.doesNotMatch(x.host.innerHTML,/href='javascript:/);
});
test("Tabs, original editors, and task status update stay connected",()=>{
 const x=fixture(true);x.api.setTab("tasks");
 assert.match(x.host.innerHTML,/My tasks/);
 x.host.onclick({target:{closest:()=>({dataset:{lhorgEditTask:"t1"}})}});
 assert.equal(x.calls[0][1],"orgTask");assert.equal(x.calls[0][2],"t1");
 x.host.onclick({target:{closest:()=>({dataset:{lhorgDone:"t1"}})}});
 assert.equal(x.state.orgTasks[0].status,"Done");assert.equal(x.saves(),1);
 x.host.onclick({target:{closest:()=>({dataset:{lhorgDone:"t1"}})}});
 assert.equal(x.state.orgTasks[0].status,"Not Started");
});
test("Mobile responsive styling is scoped to Organizations and drawers use separate backdrop",()=>{
 assert.match(css,/#spaceBody\.lhorg-root \.lhorg-shell/);assert.match(css,/#lhorg-overlay/);
 assert.match(css,/position:fixed;inset:0;z-index:200/);assert.match(css,/@media\(max-width:720px\)/);
 assert.doesNotMatch(css,/^\s*body\s*\{/m);
 assert.match(css,/\.lhorg-tabs/);assert.match(css,/\.lhorg-metrics/);
});
test("v652 assets load after existing Career systems and service worker precaches both",()=>{
 for(const file of ["/organizations-v652.css?v=652","/organizations-v652.js?v=652"]){assert.ok(html.includes(file),file);assert.ok(sw.includes(file),file)}
 assert.ok(html.indexOf("/organizations-v652.js?v=652")>html.indexOf("/career-work-v650.js?v=650"));
 assert.match(sw,/life-hub-organizations-illustrated-v663/);
});
