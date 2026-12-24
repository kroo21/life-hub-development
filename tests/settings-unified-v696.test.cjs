
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const base=path.join(__dirname,'../public');
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
const css=fs.readFileSync(path.join(base,'settings-unified-v696.css'),'utf8');
const sw=fs.readFileSync(path.join(base,'sw.js'),'utf8');
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)+a.length));
const shell=between('let lhSettingsCategoryV696=','function renderSettingsBody(){');
const restore=between('async function restoreBackup(file){','async function checkUpdate(){');
test('all inline scripts remain parsable after feature integration',()=>{
 const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(x=>x.trim());
 assert.ok(scripts.length>=4);
 scripts.forEach((source,i)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:'inline-script-'+i+'.js'})));
});
test('four-category, text-only Settings shell and full-width vertical overview are present',()=>{
 assert.match(shell,/lhSettingsCategoryV696='overview'/);
 assert.match(shell,/LH_SETTINGS_GROUPS_V696/);
 assert.match(shell,/lhSettingsCategoryNavV696/);
 assert.match(shell,/lhSettingsDirectoryRowV696/);
 assert.match(shell,/lhSettingsSectionNavV696/);
 assert.doesNotMatch(shell,/lhSettingsNavIconV695|lhSettingsHeroGraphicV695/);
 assert.match(html,/<nav class="nav" id="desktopNav">/);
 assert.match(css,/grid-template-columns:232px minmax\(0,1fr\)/);
 assert.match(css,/\.lhSettingsDirectoryV696\{display:grid/);
 assert.match(css,/\.lhSettingsCategoryNavV696\{display:grid/);
});
test('existing settings still use the real save, cloud, notification, import and editor controls',()=>{
 for(const id of ['saveAppearance','saveHomeIdentity','addSpace','saveTimeRegion','saveV529Notif','connectPush','importGenericCsv','cloudSyncNow','exportBackup','resetApp'])assert.match(html,new RegExp('id="'+id+'"'),id);
 assert.match(shell,/renderSettingsBody\(\);lhSettingsEnhanceLegacyV696/);
 assert.match(shell,/window\.LifeHubOpenCustomizeHome/);
 assert.match(shell,/state\.settings\.layout\.spaceLayout/);
 assert.doesNotMatch(shell,/FE Study Hub|lhSettingsFeV696|saveFeLink/);
});
test('Appearance previews theme changes without immediately saving preset selections',()=>{
 assert.match(html,/\$\$\('\[data-theme\]'\)\.forEach\(b=>b\.onclick=\(\)=>\{\$\('#accentColor'\)\.value=b\.dataset\.theme/);
 assert.match(shell,/lhSettingsAppearanceSampleV696/);
 assert.match(shell,/lhAppearanceResetV696/);
 assert.match(shell,/lhAppearanceCancelV696/);
});
test('Today layout settings are persisted and applied to the actual Today panels',()=>{
 assert.match(shell,/todayUiV696/);
 assert.match(shell,/data-lh-today-move/);
 assert.match(shell,/data-lh-today-visible/);
 assert.match(html,/lhTodayCustomGridV696/);
 assert.match(html,/section\.dataset\.size/);
 assert.match(html,/p\.tomorrowLimit/);
 assert.match(css,/\.lhTodayCustomGridV696/);
});
test('restoration validates version and checksum, previews selection and verifies a checkpoint before changing records',()=>{
 const recovery=fs.readFileSync(path.join(base,'recovery-v814.js'),'utf8');
 assert.match(restore,/LifeHubRecoveryV814\?\.restoreFile\(file\)/);
 assert.match(recovery,/validateBackupVersion/);
 assert.match(recovery,/Backup checksum mismatch/);
 assert.match(recovery,/function reviewRecovery/);
 assert.match(recovery,/M\.recover\(before,backup/);
 assert.match(recovery,/await verifiedCloudCheckpoint\('Before selective recovery'\)/);
 assert.match(recovery,/if\(!M\.eq\(state,before\)\)throw Error/);
 assert.ok(recovery.indexOf('state=plan.state')>recovery.indexOf("await verifiedCloudCheckpoint('Before selective recovery')"));
 assert.doesNotMatch(restore,/state=migrate/);
});
test('new styles are offline-cached and are responsive',()=>{
 assert.match(html,/settings-unified-v696\.css\?v=696/);
 assert.match(sw,/settings-unified-v696\.css\?v=696/);
 assert.match(sw,/settings-v696/);
 assert.match(css,/@media\(max-width:720px\)/);
 assert.match(css,/#lhRestoreDialogV696/);
});
