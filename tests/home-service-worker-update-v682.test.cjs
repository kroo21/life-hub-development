const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'../public/sw.js'),'utf8');
test('Home CSS loads in head before first script renders and advertises its actual version',()=>{
  const css=html.indexOf('/home-customize-v675.css?v=728');
  assert.ok(css>0 && css<html.indexOf('</head>'));
  assert.ok(css<html.indexOf('<body'));
  assert.match(html,/Home design v688/);
  assert.match(html,/data-lh-design-version="688"/);
});
test('service worker update activates without leaving a passive update-ready toast',()=>{
  assert.match(html,/register\('\.\/sw\.js',\{updateViaCache:'none'\}\)/);
  assert.match(html,/worker\.postMessage\(\{type:'SKIP_WAITING'\}\)/);
  assert.match(html,/controllerchange/);
  assert.match(html,/sessionStorage\.setItem\(reloadKey,'done'\)/);
  assert.match(html,/if\(cloudMeta\.dirty\)/);
  assert.doesNotMatch(html,/toast\('App update ready'\)/);
});
test('offline CSS and JS can never be replaced by cached HTML',()=>{
  assert.match(sw,/Promise\.allSettled\(ASSETS\.map/);
  assert.match(sw,/if\(documentRequest\)return\(await caches\.match\('\/index\.html'\)\)\|\|Response\.error\(\)/);
  assert.match(sw,/return Response\.error\(\)/);
  assert.match(sw,/fetch\(e\.request,\{cache:'no-store'\}\)/);
  assert.match(sw,/home-approved-v688/);
});
