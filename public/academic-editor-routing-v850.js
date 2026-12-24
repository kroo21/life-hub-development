/* Single academic editor entry point for both editing and creation. */
(function(){
'use strict';
const native=openEditor;
openEditor=function(kind,id=null,defaults={}){
 const drawer=window.LifeHubUnifiedDrawers;
 const task=kind==='task'&&id&&(state.tasks||[]).find(t=>String(t.id)===String(id));
 if(task&&drawer?.academic(task))return drawer.open('task:'+id,'school',{viewOnly:true});
 if(kind==='task'&&!id&&drawer?.academic(defaults||{}))return drawer.open('task:new','school',{defaults:defaults||{}});
 return native.apply(this,arguments);
};
})();
