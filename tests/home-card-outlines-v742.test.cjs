const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../public',p),'utf8');
test('Home cards respect the existing outline width and card, page, global color hierarchy',()=>{
 const rule=read('home-approved-v688.css').match(/#main \.iosHome\.lhHomeV675 \.iosCard\[data-home-card\]\s*\{([^}]+)\}/);
 assert.ok(rule);
 assert.ok(rule[1].includes('border:var(--uc-width,1px) solid var(--uc-card-line,var(--uc-page-line,var(--uc-line,#E0E0E0)))!important'));
 assert.ok(!rule[1].includes('border:0'));
 assert.ok(rule[1].includes('border-radius:15px'));
});
test('Home outline overrides resolve existing card identifiers without changing records',()=>{
 const s=read('universal-customize-v737.js');
 assert.ok(s.includes("focus:'spaces',professionalFollowup:'upcoming',currentBook:'continue',quickActions:'quick'"));
 assert.ok(s.includes("p?.cardOutlines?.[key]"));
 assert.ok(s.includes("el.style.setProperty('--uc-card-line',c)"));
});
test('Home outline assets are refreshed together',()=>{
 for(const file of ['index.html','sw.js']){
  const s=read(file);
  assert.ok(s.includes('home-approved-v688.css?v=742'));
  assert.ok(s.includes('universal-customize-v737.js?v=765'));
 }
});
