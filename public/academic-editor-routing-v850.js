/* Single academic editor entry point; creation retains native form. */
(function(){
'use strict';
const native=openEditor;
openEditor=function(kind,id=null,defaults={}){
 const drawer=window.LifeHubUnifiedDrawers;
 const task=kind==='task'&&id&&(state.tasks||[]).find(t=>String(t.id)===String(id));
 if(task&&drawer?.academic(task))return drawer.open('task:'+id,'school',{viewOnly:true});
 return native.apply(this,arguments);
};
})();
