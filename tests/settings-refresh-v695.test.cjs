
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../public');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const legacyCSS=fs.readFileSync(path.join(root,'settings-refresh-v695.css'),'utf8');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const start=html.indexOf('let lhSettingsCategoryV696='),end=html.indexOf('function renderSettingsBody(){',start),shell=html.slice(start,end);
test('Settings retains core editors and four functional groups and Design Studio after retiring duplicate page settings',()=>{
  for(const id of ['appearance','time','integrations','imports','cloud','notifications','data'])assert.ok(shell.includes("'"+id+"'"),id);
  for(const group of ['General','Notifications','Connections & Imports','Data & Sync','Design Studio'])assert.ok(shell.includes(group),group);
  assert.match(shell,/lhSettingsCategoryNavV696/);
  assert.match(shell,/lhSettingsDirectoryV696/);
});
test('legacy settings body still has the original data-bearing inputs and handlers',()=>{
  assert.match(shell,/renderSettingsBody\(\)/);
  assert.match(shell,/bindCommon\(\)/);
  for(const id of ['hubName','accentColor','homeName','canvasFeed','cloudSyncNow','exportBackup','resetApp'])assert.match(html,new RegExp('id="'+id+'"'));
  assert.match(html,/function lhHomeOpenPanel\(\)/);
});
test('v695 style retained as fallback while new styles are loaded and cached',()=>{
  assert.match(legacyCSS,/#main \.lhSettingsV695/);
  assert.match(html,/settings-refresh-v695\.css\?v=695/);
  assert.match(html,/settings-unified-v696\.css\?v=696/);
  assert.match(sw,/settings-refresh-v695\.css\?v=695/);
  assert.match(sw,/settings-unified-v696\.css\?v=696/);
});
