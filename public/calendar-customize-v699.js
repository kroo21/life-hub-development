(function calendarCustomizeModule(){
  "use strict";
  if(window.LifeHubCalendarCustomizeV699)return;
  const DEFAULTS=Object.freeze({
    accent:"#505d68",background:"#f5f5f5",card:"#ffffff",
    school:"#505d68",organizations:"#64987b",work:"#6288ad",deadline:"#bf777b",
    canvas:"#bd7589",google:"#6288ad",outlook:"#4c7b9f",life:"#64987b",
    defaultView:"month",defaultSource:"All",weekStart:"sunday",
    density:"comfortable",eventDisplay:"titles",timeFormat:"12",
    startHour:7,endHour:20,showWeekends:true,showSourceFilters:true,
    showSelectedDay:true,showTasks:true,showUpcoming:true,showOverview:true
  });
  const PALETTES={
    lavender:{accent:"#826caa",background:"#f8f6f9",card:"#fffdfc"},
    sage:{accent:"#608c79",background:"#f4f8f5",card:"#ffffff"},
    sky:{accent:"#5f87ae",background:"#f4f7fa",card:"#ffffff"},
    rose:{accent:"#aa748b",background:"#faf6f8",card:"#fffefe"},
    warm:{accent:"#a58064",background:"#faf7f1",card:"#fffdfa"}
  };
  const HEX=/^#[0-9a-fA-F]{6}$/;
  const COLOR_KEYS=["accent","background","card","school","organizations","work","deadline","canvas","google","outlook","life"];
  const BOOL_KEYS=["showWeekends","showSourceFilters","showSelectedDay","showTasks","showUpcoming","showOverview"];
  const ENUMS={
    defaultView:["month","week","day","agenda"],
    defaultSource:["All","Classes","Canvas","Google","Apple","Outlook","Life Hub"],
    weekStart:["sunday","monday"],density:["comfortable","compact"],
    eventDisplay:["titles","dots"],timeFormat:["12","24"]
  };
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function normalize(raw){
    const o=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{},out={...DEFAULTS};
    for(const k of COLOR_KEYS)if(HEX.test(String(o[k]||"")))out[k]=String(o[k]).toLowerCase();
    for(const k of BOOL_KEYS)if(typeof o[k]==="boolean")out[k]=o[k];
    for(const [k,allowed] of Object.entries(ENUMS))if(allowed.includes(o[k]))out[k]=o[k];
    for(const k of ["startHour","endHour"])if(Number.isInteger(Number(o[k]))){
      const n=Number(o[k]);if(k==="startHour"&&n>=0&&n<=14)out[k]=n;
      if(k==="endHour"&&n>=15&&n<=24)out[k]=n;
    }
    if(out.endHour<=out.startHour)out.endHour=Math.min(24,out.startHour+6);
    return out;
  }
  const colorField=(key,label,group)=>`<label class="lhc-custom-color-field"><span>${escape(label)}</span><input type="color" name="${key}" data-lhc-custom-field value="${group[key]}" aria-label="${escape(label)} color"></label>`;
  const selectField=(key,label,choices,prefs)=>`<label class="lhc-custom-field"><span>${escape(label)}</span><select name="${key}" data-lhc-custom-field>${choices.map(([v,t])=>`<option value="${escape(v)}"${String(prefs[key])===v?" selected":""}>${escape(t)}</option>`).join("")}</select></label>`;
  const toggle=(key,label,help,prefs)=>`<label class="lhc-custom-toggle"><input type="checkbox" name="${key}" data-lhc-custom-field ${prefs[key]?"checked":""}><span><strong>${escape(label)}</strong><small>${escape(help)}</small></span></label>`;
  function markup(prefs){
    const sources=[["All","All sources"],["Classes","Classes"],["Canvas","Canvas"],["Google","Google"],["Apple","Apple Calendar"],["Outlook","Outlook"],["Life Hub","Life Hub"]];
    return `<div class="lhc-custom-backdrop" data-lhc-custom-close aria-hidden="true"></div>
      <section class="lhc-custom-panel" role="dialog" aria-modal="true" aria-labelledby="lhc-custom-title" aria-describedby="lhc-custom-description">
      <header class="lhc-custom-head">
        <div><span class="lhc-custom-eyebrow">YOUR CALENDAR, YOUR WAY</span><h2 id="lhc-custom-title">Customize Calendar</h2>
        <p id="lhc-custom-description">Make Calendar feel like yours. Only Calendar changes; your events and other spaces stay as they are.</p></div>
        <button type="button" class="lhc-custom-close" aria-label="Close customization" data-lhc-custom-close>×</button>
      </header>
      <div class="lhc-custom-body">
        <fieldset class="lhc-custom-section"><legend>Appearance</legend>
          <p>Start with a palette, then fine-tune the colors. Your choices preview on Calendar.</p>
          <div class="lhc-custom-presets">
            ${Object.keys(PALETTES).map(p=>`<button type="button" data-lhc-palette="${p}" class="lhc-custom-preset"><span class="lhc-palette-dot" style="background:${PALETTES[p].accent}"></span>${p[0].toUpperCase()+p.slice(1)}</button>`).join("")}
          </div>
          <div class="lhc-custom-colors">${colorField("accent","Accent",prefs)}${colorField("background","Page background",prefs)}${colorField("card","Card background",prefs)}</div>
          <div class="lhc-custom-grid">${selectField("density","Spacing",[["comfortable","Comfortable"],["compact","Compact"]],prefs)}
          ${selectField("eventDisplay","Month event style",[["titles","Event titles"],["dots","Color dots"]],prefs)}</div>
        </fieldset>
        <fieldset class="lhc-custom-section"><legend>Event colors</legend>
          <p>Choose a different indicator color for each part of your life.</p>
          <div class="lhc-custom-colors">${colorField("school","School",prefs)}${colorField("organizations","Organizations",prefs)}${colorField("work","Career & Work",prefs)}${colorField("deadline","Deadlines",prefs)}${colorField("canvas","Canvas",prefs)}${colorField("google","Google",prefs)}${colorField("outlook","Outlook",prefs)}${colorField("life","Life Hub",prefs)}</div>
        </fieldset>
        <fieldset class="lhc-custom-section"><legend>Calendar layout</legend>
          <div class="lhc-custom-grid">
            ${selectField("defaultView","Default view",[["month","Month"],["week","Week"],["day","Day"],["agenda","Agenda"]],prefs)}
            ${selectField("defaultSource","Default source filter",sources,prefs)}
            ${selectField("weekStart","Week starts on",[["sunday","Sunday"],["monday","Monday"]],prefs)}
            ${selectField("timeFormat","Time format",[["12","12-hour"],["24","24-hour"]],prefs)}
            ${selectField("startHour","Day view starts",Array.from({length:15},(_,i)=>[String(i),String(i).padStart(2,"0")+":00"]),prefs)}
            ${selectField("endHour","Day view ends",Array.from({length:10},(_,i)=>[String(i+15),String(i+15).padStart(2,"0")+":00"]),prefs)}
          </div>
          <div class="lhc-custom-toggle-group">
            ${toggle("showWeekends","Show weekends","Hide Saturday and Sunday in Month and Week views.",prefs)}
            ${toggle("showSourceFilters","Show source filters","Display the calendar-source buttons.",prefs)}
          </div>
        </fieldset>
        <fieldset class="lhc-custom-section"><legend>Sidebar cards</legend>
          <p>Show only the information that helps you plan.</p>
          <div class="lhc-custom-toggle-group">
            ${toggle("showOverview","Weekly/agenda summary","Show an overview in Week and Agenda modes.",prefs)}
            ${toggle("showSelectedDay","Selected day","Show the selected day's schedule.",prefs)}
            ${toggle("showTasks","Tasks & deadlines","Show actionable items for the selected date.",prefs)}
            ${toggle("showUpcoming","Upcoming events","Show what's coming next.",prefs)}
          </div>
        </fieldset>
      </div>
      <footer class="lhc-custom-footer"><span id="lhc-custom-message" role="status">Live preview · Changes are saved only when you select Save.</span>
        <div class="lhc-custom-footer-actions"><button type="button" data-lhc-custom-reset class="lhc-custom-text">Reset defaults</button>
        <button type="button" data-lhc-custom-close class="lhc-custom-outline">Cancel</button>
        <button type="button" data-lhc-custom-save class="lhc-custom-save">Save Calendar</button></div>
      </footer></section>`;
  }
  function applyRoot(root,raw){
    if(!root)return;
    const prefs=normalize(raw);
    for(const [name,color] of [
      ["--lhc-plum",prefs.accent],["--lhc-bg",prefs.background],["--lhc-paper",prefs.card],
      ["--lhc-school",prefs.school],["--lhc-org",prefs.organizations],["--lhc-work",prefs.work],["--lhc-deadline",prefs.deadline],
      ["--lhc-canvas",prefs.canvas],["--lhc-google",prefs.google],["--lhc-outlook",prefs.outlook],["--lhc-life",prefs.life]
    ])root.style.setProperty(name,color);
    const classes={
      "lhc-density-compact":prefs.density==="compact",
      "lhc-event-dots":prefs.eventDisplay==="dots",
      "lhc-hide-weekends":!prefs.showWeekends,
      "lhc-hide-sources":!prefs.showSourceFilters,
      "lhc-hide-selected":!prefs.showSelectedDay,
      "lhc-hide-tasks":!prefs.showTasks,
      "lhc-hide-upcoming":!prefs.showUpcoming,
      "lhc-hide-overview":!prefs.showOverview,
      "lhc-no-side":!prefs.showSelectedDay&&!prefs.showTasks&&!prefs.showUpcoming&&(root.dataset.lhcMode==="month"||!prefs.showOverview)
    };
    for(const [name,on] of Object.entries(classes))root.classList.toggle(name,on);
    root.dataset.lhcWeekStart=prefs.weekStart;
    root.dataset.lhcTimeFormat=prefs.timeFormat;
  }
  function values(form){
    const next={};
    for(const key of Object.keys(DEFAULTS)){
      const input=form.elements.namedItem(key);
      if(!input)continue;
      next[key]=input.type==="checkbox"?input.checked:input.type==="number"?Number(input.value):input.value;
    }
    return normalize(next);
  }
  function open({preferences,onSave}){
    const U=window.LifeHubUniversalCustomize;
    if(U){const p=normalize(preferences),cards=[['showSelectedDay','Selected Day'],['showTasks','Tasks'],['showUpcoming','Upcoming Events'],['showOverview','Overview']].map(([id,name])=>({id,name,essential:id==='showSelectedDay'})),base={order:cards.map(c=>c.id),hidden:cards.filter(c=>!p[c.id]).map(c=>c.id)};
    const fields=[['defaultView','Default view','Calendar opens in this view.',[['month','Month'],['week','Week'],['day','Day'],['agenda','Agenda']]],['weekStart','Week starts on','First day of the week.',[['sunday','Sunday'],['monday','Monday']]],['eventDisplay','Month event display','Show titles or dots.',[['titles','Titles'],['dots','Dots']]],['defaultSource','Default source','Initial calendar filter.',['All','Classes','Canvas','Google','Outlook','Life Hub']],['timeFormat','Time format','Clock display.',['12','24']],['startHour','Day starts at','Start of visible day.',Array.from({length:15},(_,i)=>String(i))],['endHour','Day ends at','End of visible day.',Array.from({length:10},(_,i)=>String(i+15))],['showWeekends','Show weekends','Keep weekends visible.','bool'],['showSourceFilters','Show source filters','Show filter controls.','bool']];
    return U.open({name:'Calendar',title:'Customize Calendar',values:U.pageValues('calendar',{...p,follow:false,bg:p.background,paper:p.card}),cards,layouts:{default:base,...(state.settings.universalCustomizeV737?.calendarLayouts||{})},defaultLayouts:{default:{order:cards.map(c=>c.id),hidden:[]}},layoutFields:[['density','Spacing','Calendar spacing.',['comfortable','compact']]],appearance:[['school','School events','Event indicator color.','color'],['organizations','Organization events','Event indicator color.','color'],['work','Work events','Event indicator color.','color'],['deadline','Deadlines','Event indicator color.','color'],['canvas','Canvas events','Event indicator color.','color'],['google','Google events','Event indicator color.','color'],['outlook','Outlook events','Event indicator color.','color'],['life','Life Hub events','Event indicator color.','color']],preferences:fields,onSave:(d,ls)=>{U.savePage('calendar',d);state.settings.universalCustomizeV737.calendarLayouts=ls;const t=U.pageTheme('calendar');onSave({...p,...d,accent:t.accent,background:t.bg,card:t.paper,...Object.fromEntries(cards.map(c=>[c.id,true]))});}});}

    document.getElementById("lhc-customize-overlay")?.remove();
    const before=document.activeElement,existing=normalize(preferences);
    const host=document.createElement("div");
    host.id="lhc-customize-overlay";
    host.innerHTML=markup(existing);
    document.body.appendChild(host);
    document.body.classList.add("lhc-customize-open");
    const panel=host.querySelector(".lhc-custom-panel");
    const getForm=()=>({elements:{namedItem:key=>host.querySelector(`[name="${key}"]`)}});
    const originalRoot=document.querySelector("#main .lhCalV698");
    let draft={...existing},closing=false;
    function preview(){
      draft=values(getForm());
      // Structural changes (weekends, week start, hour range, default view)
      // rebuild the calendar only after Save. Never place 7 dates into a
      // preview grid already switched to 5 columns.
      applyRoot(originalRoot,{...draft,showWeekends:existing.showWeekends});
      const status=host.querySelector("#lhc-custom-message");
      if(status)status.textContent="Colors, spacing and panels preview now. Calendar layout choices apply on Save.";
    }
    function close(saved=false){
      if(closing)return;
      closing=true;
      if(!saved)applyRoot(originalRoot,existing);
      document.removeEventListener("keydown",keyHandler,true);
      host.remove();
      document.body.classList.remove("lhc-customize-open");
      if(!saved&&before&&before.isConnected)before.focus();
    }
    function keyHandler(e){
      if(e.key==="Escape"){e.preventDefault();close();return;}
      if(e.key!=="Tab")return;
      const focusable=[...panel.querySelectorAll("button,input,select")].filter(el=>!el.disabled&&el.offsetParent!==null);
      if(!focusable.length)return;
      if(e.shiftKey&&document.activeElement===focusable[0]){e.preventDefault();focusable.at(-1).focus();}
      else if(!e.shiftKey&&document.activeElement===focusable.at(-1)){e.preventDefault();focusable[0].focus();}
    }
    document.addEventListener("keydown",keyHandler,true);
    host.addEventListener("input",e=>{if(e.target.matches("[data-lhc-custom-field]"))preview();});
    host.addEventListener("change",e=>{if(e.target.matches("[data-lhc-custom-field]"))preview();});
    host.addEventListener("click",e=>{
      if(e.target.closest("[data-lhc-custom-close]")){close();return;}
      const palette=e.target.closest("[data-lhc-palette]");
      if(palette){
        const vals=PALETTES[palette.dataset.lhcPalette];
        if(!vals)return;
        for(const [key,value] of Object.entries(vals)){
          const el=host.querySelector(`[name="${key}"]`);
          if(el)el.value=value;
        }
        preview();return;
      }
      if(e.target.closest("[data-lhc-custom-reset]")){
        for(const [key,value] of Object.entries(DEFAULTS)){
          const el=host.querySelector(`[name="${key}"]`);
          if(el){if(el.type==="checkbox")el.checked=value;else el.value=String(value);}
        }
        preview();return;
      }
      if(e.target.closest("[data-lhc-custom-save]")){
        const saveButton=host.querySelector("[data-lhc-custom-save]");
        saveButton.disabled=true;
        try{
          const next=values(getForm());
          if(typeof onSave!=="function")throw Error("Saving is unavailable.");
          onSave(next);close(true);
        }catch(err){
          const status=host.querySelector("#lhc-custom-message");
          if(status)status.textContent="Unable to save Calendar settings. "+String(err?.message||"Try again.");
          saveButton.disabled=false;
        }
      }
    });
    host.querySelector(".lhc-custom-close")?.focus();
  }
  window.LifeHubCalendarCustomizeV699={DEFAULTS,PALETTES,normalize,applyRoot,open};
})();
