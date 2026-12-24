'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm');
const M=require('../public/finance-model-v828.js');
const doc=(p)=>fs.readFileSync(path.join(__dirname,'../',p),'utf8');
const tx=(id,date,type,amount,category='Groceries',spaceId='personal')=>({id,date,type,amount,category,spaceId,merchant:'Shop',description:'Purchase'});
test('v828 Finance defaults contain no invented balances or transactions',()=>{
 const before={settings:{},tasks:[]};const f=M.read(before);
 assert.deepEqual(f.transactions,[]);assert.deepEqual(f.budgets,[]);assert.equal(before.financeV828,undefined);
 assert.equal(M.summary(f,M.monthBounds('2026-12')).income,0);
});
test('v828 calendar dates, month, week, and custom windows stay accurate',()=>{
 assert.equal(M.dateOK('2026-02-30'),false);
 assert.deepEqual(M.monthBounds('2027-02'),{start:'2027-02-01',end:'2027-02-28'});
 assert.deepEqual(M.weekBounds('2026-12-20'),{start:'2026-12-14',end:'2026-12-20'});
 assert.deepEqual(M.period('custom','2026-12-05','2026-12-10'),{start:'2026-12-05',end:'2026-12-10'});
 assert.throws(()=>M.period('custom','2026-12-10','2026-12-05'));
});
test('v828 money summary and tags exclude archived or voided transactions',()=>{
 const f=M.read({financeV828:{transactions:[
 tx('a','2026-12-06','income',2400,'Other','professional'),
 tx('b','2026-12-07','expense',100,'Groceries','kitchen'),
 tx('c','2026-12-08','expense',25,'Dining','personal'),
 {...tx('d','2026-12-09','expense',500),voided:true},
 tx('old','2026-11-08','expense',99)
 ]}});
 const s=M.summary(f,M.monthBounds('2026-12'));
 assert.equal(s.income,2400);assert.equal(s.expenses,125);assert.equal(s.available,2275);
 assert.equal(s.byCategory.Groceries,100);assert.equal(s.byCategory.Dining,25);
 assert.equal(s.transactions.length,3);
});
test('v828 category, monthly, weekly and custom budgets calculate real spending without duplicating totals',()=>{
 const f=M.read({financeV828:{transactions:[tx('a','2026-12-14','expense',35),tx('b','2026-12-20','expense',50),tx('c','2026-12-21','expense',90,'Utilities')]}});
 const week=M.budgetReport(f,{id:'week',period:'week',start:'2026-12-14',category:'Groceries',limit:100});
 assert.equal(week.spent,85);assert.equal(week.remaining,15);assert.equal(week.ratio,.85);
 const custom=M.budgetReport(f,{period:'custom',start:'2026-12-20',end:'2026-12-21',category:'All',limit:120});
 assert.equal(custom.spent,140);assert.equal(custom.remaining,-20);
 assert.equal(M.budgetReport(f,{period:'month',month:'2026-12',category:'Utilities',limit:150}).spent,90);
});
test('v828 savings contributions are distinct from spend and preserve withdrawal history',()=>{
 const f=M.read({financeV828:{goals:[{id:'emergency',target:1000}],contributions:[{id:'1',goalId:'emergency',type:'contribution',amount:300},{id:'2',goalId:'emergency',type:'withdrawal',amount:50}]}});
 assert.equal(M.goalSaved(f,'emergency'),250);
 assert.equal(M.summary(f,M.monthBounds('2026-12')).expenses,0);
});
test('v828 CSV quoted values, duplicates and invalid rows are reviewed, not silently imported',()=>{
 const original=[{date:'2026-12-02',type:'expense',amount:12.5,merchant:'Coffee Shop',description:'Drink',category:'Dining'}];
 const preview=M.previewCSV('Date,Amount,Type,Category,Merchant,Description,Space\n2026-12-02,12.50,expense,Dining,Coffee Shop,Drink,personal\n2026-12-03,-43.25,,Groceries,"Market, LLC","Weekly, groceries",kitchen\ninvalid,-2,expense,Other,Store,Invalid,personal\n2026-12-03,-43.25,,Groceries,"Market, LLC","Weekly, groceries",kitchen',original);
 assert.equal(preview.total,4);assert.equal(preview.staged.length,1);
 assert.equal(preview.staged[0].merchant,'Market, LLC');assert.equal(preview.staged[0].description,'Weekly, groceries');
 assert.equal(preview.staged[0].type,'expense');assert.equal(preview.staged[0].spaceId,'kitchen');
 assert.equal(preview.issues.length,3);
 assert.throws(()=>M.previewCSV('Name,Total\nAlice,2',[]),/Date and Amount/);
});
test('v828 recurring bill due date and subscription costs are stable',()=>{
 assert.equal(M.nextDue('2026-12-31','monthly'),'2027-01-31');
 assert.equal(M.nextDue('2026-12-31','weekly'),'2027-01-07');
 assert.equal(M.nextDue('2024-02-29','yearly'),'2025-03-01');
 const f=M.read({financeV828:{bills:[{id:'a',nextDue:'2026-12-21',amount:20,active:true},{id:'b',nextDue:'2027-03-01',amount:15}]}});
 assert.deepEqual(M.upcoming(f,'2026-12-19').map(x=>x.id),['a']);
});
test('v828 UI and native workspace are wired, preserve prior structure and use private receipts',()=>{
 const index=doc('public/index.html'),ui=doc('public/finance-v828.js'),sw=doc('public/sw.js'),css=doc('public/finance-v828.css');
 assert.match(index,/id:'finance',icon:'💰'/);
 assert.match(index,/if\(!s\.spaces\.some\(x=>x\.id==='finance'\)\)/);
 assert.match(index,/if\(id==='finance'\)\{window\.LifeHubFinanceV828\?\.render\(\)/);
 assert.match(index,/kind==='financeBill'/);
 assert.match(index,/finance-model-v828\.js\?v=828/);
 assert.match(sw,/finance-v828/);
 assert.match(ui,/\/api\/files\/upload/);
 assert.match(ui,/ownerKind','finance-receipt'/);
 assert.match(ui,/csvPreview=M\.previewCSV/);
 assert.match(ui,/Bill or subscription/);
 assert.match(ui,/function exportCSV/);
 assert.match(css,/@media\(max-width:650px\)/);
});
test('Finance snapshot uses real amounts, with matching comparison bars and recent activity',()=>{
 const ui=doc('public/finance-v828.js').replace('window.LifeHubFinanceV828={render,open,read,showTab:', 'window.LifeHubFinanceV828={landing,render,open,read,showTab:');
 const context={window:{LifeHubFinanceModelV828:M},todayISO:()=> '2026-12-20'};
 vm.runInNewContext(ui,context);
 const {landing}=context.window.LifeHubFinanceV828;
 const f=M.read({financeV828:{transactions:[tx('a','2026-12-05','income',400),tx('b','2026-12-09','expense',100),{...tx('c','2026-12-11','expense',50),merchant:'Archived shop',voided:true}]}});
 const html=landing(f);
 assert.match(html,/Net cash flow<\/span><strong>\$300\.00/);
 assert.match(html,/Income<\/span><strong>\$400\.00<\/strong><\/div><div class="lhf-bar"><span style="width:100%/);
 assert.match(html,/Expenses<\/span><strong>\$100\.00<\/strong><\/div><div class="lhf-bar"><span style="width:25%/);
 assert.match(html,/Recent activity/);
 assert.doesNotMatch(html,/Archived shop/);
});
