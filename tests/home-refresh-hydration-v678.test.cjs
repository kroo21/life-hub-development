const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '../public/sw.js'), 'utf8');

test('first render is deferred until all homepage implementations are registered', () => {
  assert.match(html, /const lhInitialCloudSync=hydrateDeviceCache\(\)\.then\(\(\)=>cloudBootSync\(\)\)/);
  assert.match(html, /Promise\.race\(\[lhInitialCloudSync,fallback\]\)/);
  assert.match(html, /document\.body\.classList\.remove\('lhHomeBooting'\)/);
  assert.doesNotMatch(html, /applyAppearance\(\);bindStatic\(\);render\(\);initSW\(\)/);
});

test('legacy clean header becomes refreshed default without overwriting preferences', () => {
  assert.match(html, /function lhEffectiveHomeHeroMode\(header,appearance\)/);
  assert.match(html, /headerThemeChoiceVersion=682/);
  assert.match(html, /mainHome\.classList\.add\('lhHomeRefreshDefaultHero','lhHomeV683'\)/);
});

test('refresh stylesheet and service worker are versioned', () => {
  assert.match(html, /home-customize-v675\.css\?v=728/);
  assert.match(sw, /home-approved-v688/);
});
