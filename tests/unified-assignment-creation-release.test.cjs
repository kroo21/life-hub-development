'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const index=fs.readFileSync(path.join(root,'public/index.html'),'utf8');
const drawer=fs.readFileSync(path.join(root,'public/unified-task-drawers.js'),'utf8');
test('academic creation routes to shared assignment details, nonacademic tasks stay native',()=>{
 assert.match(index,/kind==='task'&&!id&&\(defaults\.spaceId==='school'\|\|defaults\.courseId\)&&window\.LifeHubUnifiedDrawers\?\.createAssignment/);
 assert.match(index,/return window\.LifeHubUnifiedDrawers\.createAssignment\(defaults\)/);
 assert.match(index,/openEditor\('task',null,\{spaceId:'school',courseId:c\.id,type:'Assignment'\}\)/);
});
test('new assignment drafts are not persisted before successful save and discarded on close',()=>{
 assert.match(drawer,/state\.tasks\.push\(draft\)/);
 assert.match(drawer,/current\.draftId=draft\.id/);
 assert.match(drawer,/if\(current\?\.draftId===id\)current\.draftId=null;save\(\)/);
 assert.match(drawer,/if\(current\?\.draftId\)\{const draftId=current\.draftId;state\.tasks=state\.tasks\.filter/);
 assert.match(drawer,/if\(!options\.force&&current\?\.dirty\?\.\(\)&&!confirm/);
});
test('new assignment uses same drawer and protects uncommitted attachment and focus actions',()=>{
 assert.match(drawer,/open\('task:'\+draft\.id,'school',\{viewOnly:true\}\)/);
 assert.match(drawer,/saveButton\.textContent='Create assignment'/);
 assert.match(drawer,/focusButton\.disabled=true/);
 assert.match(drawer,/attachButton\.disabled=true/);
 assert.match(drawer,/if\(!String\(next\.title\?\?live\.title\)\.trim\(\)\)return err/);
});
