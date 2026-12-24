/* Life Hub v828 Finance Space — manual and CSV-based personal money management.
   Uses state.financeV828, the existing private Life Hub save/sync pipeline.
   No bank credentials, fabricated balances or automatic external debits. */
(function(){
'use strict';
const M=window.LifeHubFinanceModelV828;if(!M)return;
const money=M.moneyFmt,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>('fin-'+Date.now()+'-'+Math.random().toString(36).slice(2,9));
const nowDate=()=>typeof todayISO==='function'?todayISO():new Date().toISOString().slice(0,10);
let tab='overview',month=nowDate().slice(0,7),search='',typeFilter='all',categoryFilter='all',csvPreview=null;
const read=()=>M.read(state);
const commit=fn=>{const f=read();fn(f);state.financeV828=f;save();render()};
const button=(label,action,extra='',attrs='')=>'<button type="button" class="lhf-btn '+extra+'" data-fin="'+action+'" '+attrs+'>'+esc(label)+'</button>';
const choices=(arr,val)=>arr.map(x=>{const [id,name]=Array.isArray(x)?x:[x,x];return '<option value="'+esc(id)+'"'+(String(id)===String(val)?' selected':'')+'>'+esc(name)+'</option>'}).join('');
const field=(title,name,value='',type='text',attrs='')=>'<label class="lhf-field" data-field-kind="'+esc(name)+'"><span>'+esc(title)+'</span><input name="'+esc(name)+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
const select=(title,name,items,current)=>'<label class="lhf-field"><span>'+esc(title)+'</span><select name="'+esc(name)+'">'+choices(items,current)+'</select></label>';
const allCategories=()=>[...new Set([...M.categories,...read().categories,...read().transactions.map(t=>t.category).filter(Boolean)])];
const pickCategory=(value)=>select('Category','category',allCategories(),value);
const moneyCard=(name,value,detail)=>'<div class="lhf-metric"><span>'+esc(name)+'</span><strong>'+money(value)+'</strong><small>'+esc(detail||'')+'</small></div>';
const empty=(txt)=>'<p class="lhf-empty">'+esc(txt)+'</p>';
function monthMove(dir){const d=new Date(month+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+dir);month=d.toISOString().slice(0,7);render()}
function monthLabel(m){return new Date(m+'-01T12:00:00Z').toLocaleString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})}
const categoriesAmount=(by)=>Object.entries(by).sort((a,b)=>b[1]-a[1]);
const progress=(n,max)=>'<div class="lhf-bar"><span style="width:'+Math.min(100,Math.max(0,max?100*n/max:0))+'%"></span></div>';
function monthlySnapshot(summary,planned,available,savings){
 const scale=Math.max(summary.income,summary.expenses);
 const comparison=(label,value,kind)=>'<div class="lhf-compare-row" data-flow="'+kind+'"><div><span>'+label+'</span><strong>'+money(value)+'</strong></div>'+progress(value,scale)+'</div>';
 return '<section class="lhf-snapshot lhf-stats" aria-label="Monthly snapshot">'+
 '<div class="lhf-metric lhf-lead-metric"><div class="lhf-snapshot-copy"><span>'+ (planned?'Budget remaining':'Net cash flow')+'</span><strong>'+money(available)+'</strong><small>'+(planned?'Of '+money(planned)+' planned':'Income minus expenses')+'</small></div>'+
 '<svg class="lhf-snapshot-art" viewBox="0 0 280 180" fill="none" aria-hidden="true"><g stroke="currentColor"><ellipse cx="201" cy="93" rx="101" ry="77" transform="rotate(-26 201 93)"/><ellipse cx="201" cy="93" rx="81" ry="57" transform="rotate(-26 201 93)"/><ellipse cx="201" cy="93" rx="61" ry="37" transform="rotate(-26 201 93)"/><path d="M8 136h60l31-28 39 9 36-39 35 12 42-39m-20 0h20v20" stroke-width="2"/><circle cx="99" cy="108" r="4"/><circle cx="174" cy="78" r="4"/></g></svg></div>'+
 '<div class="lhf-flow-detail">'+[['Income',summary.income,'income'],['Expenses',summary.expenses,'expense']].map(([label,value,kind])=>'<div class="lhf-metric">'+comparison(label,value,kind)+'</div>').join('')+
 '<div class="lhf-metric lhf-saved-metric"><span>Savings contributions</span><strong>'+money(savings)+'</strong><small>Net transfers this month</small></div></div></section>';
}
function landing(f){
 const s=M.summary(f,M.monthBounds(month)),budgets=f.budgets.filter(b=>{if(b.archived)return false;try{return M.budgetReport(f,b).scope.start<=month+'-31'&&M.budgetReport(f,b).scope.end>=month+'-01'}catch{return false}}),planned=budgets.filter(b=>b.category==='All').reduce((x,b)=>x+Number(b.limit||0),0),actual=budgets.filter(b=>b.category==='All').reduce((x,b)=>x+M.budgetReport(f,b).spent,0),available=planned?planned-actual:s.available;
 const bills=M.upcoming(f,nowDate(),30).slice(0,5);
 const goalCards=s.goals.slice(0,3).map(g=>'<div class="lhf-goal-mini"><div><strong>'+esc(g.title)+'</strong><span>'+money(g.saved)+' of '+money(g.target)+'</span></div>'+progress(g.saved,Number(g.target))+'</div>').join('');
 const savings=f.contributions.filter(c=>c.date.startsWith(month)).reduce((v,c)=>v+(c.type==='withdrawal'?-1:1)*Number(c.amount||0),0);
 const recent=s.transactions.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);
 return monthlySnapshot(s,planned,available,savings)+
 '<div class="lhf-action-stack" role="group" aria-label="Quick finance actions">'+button('+ Add expense','new-transaction','','data-type="expense"')+button('+ Add income','new-transaction','','data-type="income"')+button('Log grocery purchase','grocery')+button('Import transactions CSV','import')+'</div>'+
 '<div class="lhf-columns"><section class="lhf-card"><div class="lhf-card-head"><h3>Spending by category</h3>'+button('View transactions','tab-transactions','link')+'</div>'+
 (categoriesAmount(s.byCategory).length?categoriesAmount(s.byCategory).slice(0,7).map(([category,spent])=>'<div class="lhf-spending"><div><strong>'+esc(category)+'</strong><span>'+money(spent)+'</span></div>'+progress(spent,s.expenses)+'</div>').join(''):empty('No expenses recorded for this month. Add a transaction to begin.'))+
 '</section><section class="lhf-card"><div class="lhf-card-head"><h3>Upcoming bills</h3>'+button('All bills','tab-bills','link')+'</div>'+
 (bills.length?bills.map(b=>'<div class="lhf-list-row"><div><strong>'+esc(b.title)+'</strong><small>'+esc(b.nextDue)+' · '+esc(b.kind||'Bill')+'</small></div><div><b>'+money(b.amount)+'</b>'+button('Mark paid','pay', 'subtle','data-id="'+esc(b.id)+'"')+'</div></div>').join(''):empty('No upcoming bills.'))+
 '</section><section class="lhf-card"><div class="lhf-card-head"><h3>Savings goals</h3>'+button('See goals','tab-savings','link')+'</div>'+(goalCards||empty('No savings goals yet.'))+'</section>'+
 '<section class="lhf-card"><div class="lhf-card-head"><h3>Recent activity</h3>'+button('All transactions','tab-transactions','link')+'</div>'+
 (recent.length?recent.map(t=>'<div class="lhf-list-row"><div><strong>'+esc(t.merchant||t.description||t.category||'Transaction')+'</strong><small>'+esc(t.date)+' · '+esc(t.category)+'</small></div><b>'+(t.type==='income'?'+':'−')+money(t.amount)+'</b></div>').join(''):empty('No transactions recorded for this month.'))+'</section></div>';
}
function transactions(f){
 const actual=f.transactions.filter(t=>!t.voided&&t.date.startsWith(month)&&(typeFilter==='all'||t.type===typeFilter)&&(categoryFilter==='all'||t.category===categoryFilter)&&(!search||[t.merchant,t.description,t.category,t.spaceId].join(' ').toLowerCase().includes(search.toLowerCase()))).sort((a,b)=>b.date.localeCompare(a.date));
 return '<div class="lhf-section-tools">'+button('+ Transaction','new-transaction','primary')+button('Import CSV','import')+button('Export CSV','export')+'</div>'+
 '<div class="lhf-filters"><input id="lhf-search" aria-label="Search transactions" placeholder="Search merchants or notes" value="'+esc(search)+'">'+
 '<select id="lhf-type" aria-label="Filter transaction type">'+choices([['all','All types'],['expense','Expenses'],['income','Income']],typeFilter)+'</select>'+
 '<select id="lhf-category" aria-label="Filter category">'+choices([['all','All categories'],...allCategories().map(x=>[x,x])],categoryFilter)+'</select></div>'+
 '<section class="lhf-card">'+(actual.length?actual.map(t=>'<div class="lhf-list-row"><div><strong>'+esc(t.merchant||t.description||t.category)+'</strong><small>'+esc(t.date)+' · '+esc(t.category)+' · '+esc(t.spaceId||'personal')+((t.receiptUrl||t.receiptAttachment)?' · Receipt attached':'')+'</small></div><div><b class="'+(t.type==='income'?'lhf-positive':'')+'">'+(t.type==='income'?'+':'−')+money(t.amount)+'</b>'+button('Edit','edit-transaction','subtle','data-id="'+esc(t.id)+'"')+button(t.receiptAttachment?'Receipt':'Attach','receipt','subtle','data-id="'+esc(t.id)+'"')+button('Archive','archive-transaction','subtle','data-id="'+esc(t.id)+'"')+'</div></div>').join(''):empty('No transactions match these filters.'))+'</section>';
}
function budgets(f){
 const reports=f.budgets.filter(b=>!b.archived).map(b=>{try{return M.budgetReport(f,b)}catch{return null}}).filter(Boolean);
 return '<div class="lhf-section-tools">'+button('+ New budget','new-budget','primary')+button('Copy previous month','duplicate-budget')+'</div>'+
 '<div class="lhf-card"><h3>Budget plans</h3><p class="lhf-help">Set category limits for monthly, weekly, or custom periods. Your spending totals come from recorded expenses.</p>'+
 (reports.length?reports.map(b=>'<div class="lhf-budget-row"><div class="lhf-budget-title"><strong>'+esc(b.title||b.category||'Budget')+'</strong><span>'+money(b.spent)+' / '+money(b.limit)+'</span></div><small>'+esc(b.category||'All')+' · '+esc(b.scope.start)+' to '+esc(b.scope.end)+'</small>'+progress(b.spent,b.limit)+
 '<div class="lhf-row-foot"><span class="'+(b.remaining<0?'lhf-warning':'')+'">'+(b.remaining>=0?money(b.remaining)+' remaining':money(-b.remaining)+' over limit')+(f.preferences.alerts!==false&&b.ratio>=.9?' · Budget alert':'')+'</span>'+button('Edit','edit-budget','subtle','data-id="'+esc(b.id)+'"')+button('Archive','archive-budget','subtle','data-id="'+esc(b.id)+'"')+'</div></div>').join(''):empty('You have no budget plans. Start with a monthly limit or a category budget.'))+'</div>';
}
function bills(f){
 const active=f.bills.slice().sort((a,b)=>String(a.nextDue||'9999').localeCompare(String(b.nextDue||'9999')));
 const subs=active.filter(b=>b.kind==='Subscription'&&b.active!==false);
 const annual=subs.reduce((s,b)=>s+(b.frequency==='yearly'?Number(b.amount):b.frequency==='weekly'?Number(b.amount)*52:Number(b.amount)*12),0);
 return '<div class="lhf-section-tools">'+button('+ Bill or subscription','new-bill','primary')+'</div>'+
 '<div class="lhf-stats two">'+moneyCard('Subscription cost / month',annual/12,'Annualized estimate')+moneyCard('Subscription cost / year',annual,'Active subscriptions')+'</div><section class="lhf-card"><h3>Bills & subscriptions</h3>'+
 (active.length?active.map(b=>'<div class="lhf-list-row"><div><strong>'+esc(b.title)+'</strong><small>'+esc(b.kind||'Bill')+' · '+esc(b.frequency||'monthly')+' · '+esc(b.nextDue||'No due date')+(b.active===false?' · Paused':'')+'</small></div><div><b>'+money(b.amount)+'</b><div class="lhf-inline">'+(b.active!==false?button('Paid','pay','primary','data-id="'+esc(b.id)+'"'):'')+button('Edit','edit-bill','subtle','data-id="'+esc(b.id)+'"')+'</div></div></div>').join(''):empty('Add recurring bills, rent, subscriptions or tuition payments.'))+'</section>'+
 '<section class="lhf-card"><h3>Payment history</h3>'+(f.transactions.filter(t=>t.billId&&!t.voided).slice().reverse().slice(0,15).map(t=>'<div class="lhf-list-row"><div><strong>'+esc(t.merchant||'Payment')+'</strong><small>'+esc(t.date)+'</small></div><div><b>'+money(t.amount)+'</b>'+button('Undo payment','undo-payment','subtle','data-id="'+esc(t.id)+'"')+'</div></div>').join('')||empty('Paid bills are recorded here.'))+'</section>';
}
function savings(f){
 return '<div class="lhf-section-tools">'+button('+ Savings goal','new-goal','primary')+'</div><div class="lhf-goal-grid">'+
 (f.goals.filter(g=>!g.archived).map(g=>{const amount=M.goalSaved(f,g.id),remaining=Math.max(0,Number(g.target)-amount);return '<section class="lhf-card"><div class="lhf-card-head"><h3>'+esc(g.title)+'</h3>'+button('Edit','edit-goal','subtle','data-id="'+esc(g.id)+'"')+button('Archive','archive-goal','subtle','data-id="'+esc(g.id)+'"')+'</div><strong class="lhf-goal-value">'+money(amount)+' <small>/ '+money(g.target)+'</small></strong>'+progress(amount,Number(g.target))+'<p class="lhf-help">'+money(remaining)+' left'+(g.targetDate?' · Goal '+esc(g.targetDate):'')+'</p><div class="lhf-inline">'+button('+ Contribution','contribute','primary','data-id="'+esc(g.id)+'"')+button('Withdrawal','withdraw','subtle','data-id="'+esc(g.id)+'"')+'</div></section>'}).join('')||empty('Create a savings goal and record contributions toward it.'))+'</div>'+
 '<section class="lhf-card"><h3>Contribution history</h3>'+(f.contributions.slice().reverse().slice(0,25).map(c=>'<div class="lhf-list-row"><div><strong>'+esc(f.goals.find(g=>g.id===c.goalId)?.title||'Goal')+'</strong><small>'+esc(c.date)+' · '+esc(c.note||c.type||'Contribution')+'</small></div><b>'+(c.type==='withdrawal'?'−':'+')+money(c.amount)+'</b></div>').join('')||empty('No contributions recorded.'))+'</section>';
}
function reports(f){
 const tr=M.trend(f,month,6);const all=f.transactions.filter(t=>!t.voided&&t.date.startsWith(month));const bySpace={};for(const t of all){const space=t.spaceId||'personal';(bySpace[space]??={income:0,expenses:0})[t.type==='income'?'income':'expenses']+=Number(t.amount)||0;}
 const max=Math.max(...tr.flatMap(t=>[t.income,t.expenses]),1);
 return '<section class="lhf-card"><h3>Six-month trend</h3><div class="lhf-report-grid">'+tr.map(t=>'<div class="lhf-report-month"><span>'+esc(monthLabel(t.month))+'</span><div class="lhf-compare-row" data-flow="income"><div><span>Income</span><b>'+money(t.income)+'</b></div>'+progress(t.income,max)+'</div><div class="lhf-compare-row" data-flow="expense"><div><span>Expenses</span><b>'+money(t.expenses)+'</b></div>'+progress(t.expenses,max)+'</div></div>').join('')+'</div></section>'+
 '<section class="lhf-card"><h3>By life area</h3><p class="lhf-help">Only manually labeled transactions are counted. Other Spaces are not automatically treated as financial accounts.</p>'+
 (Object.entries(bySpace).map(([space,totals])=>'<div class="lhf-list-row"><div><strong>'+esc(space)+'</strong></div><div><small>Income '+money(totals.income)+'</small><b>Spent '+money(totals.expenses)+'</b></div></div>').join('')||empty('No tagged transactions for this month.'))+'</section>';
}
function archive(f){
 const tx=f.transactions.filter(t=>t.voided),budgets=f.budgets.filter(b=>b.archived),goals=f.goals.filter(g=>g.archived);
 const group=(name,items,recordName,restoreType)=>'<section class="lhf-card"><h3>'+esc(name)+' · '+items.length+'</h3>'+
 (items.length?items.map(x=>'<div class="lhf-list-row"><div><strong>'+esc(x.title||x.merchant||x.description||x.category||'Record')+'</strong><small>'+esc(x.date||x.month||x.targetDate||'Saved record')+'</small></div><div><b>'+(x.amount!==undefined?money(x.amount):x.limit!==undefined?money(x.limit):x.target!==undefined?money(x.target):'')+'</b>'+button('Restore','restore-'+restoreType,'subtle','data-id="'+esc(x.id)+'"')+'</div></div>').join(''):empty('No archived '+recordName+'.'))+'</section>';
 return '<p class="lhf-help">Archived financial records remain in your private saved history and can be restored without recreating them.</p>'+
 group('Transactions',tx,'transactions','transaction')+group('Budgets',budgets,'budgets','budget')+group('Savings goals',goals,'savings goals','goal');
}
function settings(f){
 return '<section class="lhf-card"><h3>Financial preferences</h3><label class="lhf-toggle"><input id="lhf-alerts" type="checkbox" '+(f.preferences.alerts!==false?'checked':'')+'> Show budget warnings at 90% and above</label><p class="lhf-help">No bank connection. Finance uses your existing Life Hub private sync and manually entered or approved CSV data.</p></section>'+
 '<section class="lhf-card"><h3>Custom categories</h3><div class="lhf-inline"><input id="lhf-new-category" placeholder="e.g. Pet care" aria-label="New finance category">'+button('Add category','add-category','primary')+'</div><div class="lhf-chips">'+f.categories.map(c=>'<span>'+esc(c)+'</span>').join('')+'</div></section>'+
 '<section class="lhf-card"><div class="lhf-card-head"><h3>Recurring transaction templates</h3>'+button('+ Template','new-template','primary')+'</div><p class="lhf-help">Templates never automatically withdraw money. Use “Record due” to explicitly create a transaction.</p>'+
 (f.templates.map(t=>'<div class="lhf-list-row"><div><strong>'+esc(t.title)+'</strong><small>'+esc(t.frequency)+' · next '+esc(t.nextDue)+' · '+esc(t.type)+'</small></div><div><b>'+money(t.amount)+'</b>'+button('Record due','record-template','subtle','data-id="'+esc(t.id)+'"')+button('Edit','edit-template','subtle','data-id="'+esc(t.id)+'"')+'</div></div>').join('')||empty('No transaction templates.'))+'</section>';
}
function render(){
 if(typeof view==='undefined'||view!=='spaces'||typeof selectedSpace==='undefined'||selectedSpace!=='finance')return;
 const root=document.querySelector('#spaceBody');if(!root)return;const f=read();
 const header=root.parentElement.querySelector(':scope > .topbar');
 if(header&&!header.classList.contains('lhf-page-head')){
  header.classList.add('lhf-page-head','lh813-header');
  const heading=header.querySelector('h1'),actions=header.querySelector('.actions');
  if(heading)heading.textContent=state.spaces?.find(s=>s.id==='finance')?.name||'Finance';
  if(actions){
   actions.querySelector('[data-add-task=finance]')?.remove();
   actions.classList.add('lh813-actions');
   const back=root.parentElement.querySelector('#backSpaces');
   if(back){const oldRow=back.parentElement;actions.append(back);oldRow.remove();}
   const add=document.createElement('button');add.type='button';add.className='btn primary lh813-primary';add.textContent='+ Transaction';add.dataset.finHeaderAdd='';add.onclick=()=>formFor('transaction');actions.append(add);
  }
 }
 const monthly=['overview','transactions','budgets','reports'].includes(tab);
 root.classList.add('lhf-root');root.innerHTML='<nav class="lhf-tabs" aria-label="Finance sections">'+[['overview','Overview'],['transactions','Transactions'],['budgets','Budgets'],['bills','Bills & subscriptions'],['savings','Savings goals'],['reports','Reports'],['archive','Archive'],['settings','Settings']].map(([id,label])=>'<button type="button" data-fin="tab-'+id+'" aria-current="'+(tab===id?'page':'false')+'" class="'+(tab===id?'active':'')+'">'+esc(label)+'</button>').join('')+'</nav>'+
 (monthly?'<div class="lhf-heading"><h2>'+(tab==='overview'?'Monthly snapshot':tab==='transactions'?'Transaction history':tab==='budgets'?'Budget reference month':'Reporting period')+'</h2><div class="lhf-month"><button type="button" data-fin="month-prev" aria-label="Previous month">‹</button><span aria-live="polite">'+esc(monthLabel(month))+'</span><button type="button" data-fin="month-next" aria-label="Next month">›</button></div></div>':'')+
 (tab==='overview'?landing(f):tab==='transactions'?transactions(f):tab==='budgets'?budgets(f):tab==='bills'?bills(f):tab==='savings'?savings(f):tab==='reports'?reports(f):tab==='archive'?archive(f):settings(f));
 root.onclick=onClick;
 const q=root.querySelector('#lhf-search');if(q)q.oninput=e=>{search=e.target.value;const caret=e.target.selectionStart;render();const el=document.querySelector('#lhf-search');el?.focus();el?.setSelectionRange(caret,caret)};
 const tp=root.querySelector('#lhf-type');if(tp)tp.onchange=e=>{typeFilter=e.target.value;render()};
 const cp=root.querySelector('#lhf-category');if(cp)cp.onchange=e=>{categoryFilter=e.target.value;render()};
 const al=root.querySelector('#lhf-alerts');if(al)al.onchange=e=>commit(f=>{f.preferences.alerts=e.target.checked});
}
function dialog(title,fields,submit){
 document.getElementById('lhf-dialog')?.remove();
 const opener=document.activeElement,wrap=document.createElement('dialog');
 wrap.id='lhf-dialog';wrap.className='lhf-dialog';wrap.setAttribute('aria-labelledby','lhf-dialog-title');
 const tokens=getComputedStyle(document.querySelector('.lhf-root')||document.documentElement);
 for(const key of ['accent','ink','muted','panel','line']){const v=tokens.getPropertyValue('--lhf-'+key).trim();if(v)wrap.style.setProperty('--lhf-'+key,v)}
 wrap.innerHTML='<header><h2 id="lhf-dialog-title">'+esc(title)+'</h2><button type="button" class="btn" data-fin-close aria-label="Close">×</button></header><form id="lhf-form"><div class="lhf-form-body"><div class="lhf-form-grid">'+fields+'</div><p class="lhf-form-error" role="alert" hidden></p></div><footer><button type="button" class="btn" data-fin-close>Cancel</button><button type="submit" class="btn primary">Save</button></footer></form>';
 document.body.append(wrap);
 const form=wrap.querySelector('form'),saveButton=form.querySelector('[type=submit]'),closers=wrap.querySelectorAll('[data-fin-close]');
 closers.forEach(b=>b.onclick=()=>wrap.close());
 wrap.addEventListener('cancel',e=>{if(saveButton.disabled)e.preventDefault()});
 wrap.addEventListener('close',()=>{wrap.remove();if(opener?.isConnected)opener.focus();else document.querySelector('.lhf-tabs [aria-current=page]')?.focus()},{once:true});
 form.onsubmit=async e=>{
  e.preventDefault();if(saveButton.disabled)return;
  const box=wrap.querySelector('.lhf-form-error');
  box.hidden=true;saveButton.disabled=true;closers.forEach(b=>b.disabled=true);
  try{await submit(Object.fromEntries(new FormData(form)),form);wrap.close();}
  catch(err){box.textContent=String(err.message||err);box.hidden=false;box.scrollIntoView({block:'nearest'});}
  finally{saveButton.disabled=false;closers.forEach(b=>b.disabled=false);}
 };
 wrap.showModal();
 (form.querySelector('[data-field-kind=title] input,[data-field-kind=merchant] input')||form.querySelector('input,select,textarea'))?.focus();
}
function formFor(kind,id='',preset={}){
 const f=read(),arr=f[kind==='transaction'?'transactions':kind==='budget'?'budgets':kind==='bill'?'bills':kind==='goal'?'goals':'templates'],previous=arr.find(x=>String(x.id)===String(id))||{},obj={...preset,...previous};
 const label=kind==='transaction'?'Transaction':kind==='budget'?'Budget':kind==='bill'?'Bill or subscription':kind==='goal'?'Savings goal':'Recurring transaction';
 let fields='';
 if(kind==='transaction')fields=field('Merchant / source','merchant',obj.merchant||'')+field('Amount','amount',obj.amount??'','number','min="0.01" step="0.01" required')+select('Type','type',[['expense','Expense'],['income','Income']],obj.type||'expense')+field('Date','date',obj.date||nowDate(),'date','required')+pickCategory(obj.category||'Other')+select('Life area','spaceId',M.spaces,obj.spaceId||'personal')+field('Description','description',obj.description||'')+field('Receipt URL (optional)','receiptUrl',obj.receiptUrl||'','url');
 if(kind==='budget')fields=field('Budget name','title',obj.title||'','text','required')+select('Period','period',[['month','Monthly'],['week','Weekly'],['custom','Custom dates']],obj.period||'month')+field('Month (for monthly budgets)','month',obj.month||month,'month')+field('Start date (weekly or custom)','start',obj.start||nowDate(),'date')+field('End date (custom)','end',obj.end||'','date')+select('Category','category',[['All','All expenses'],...allCategories().map(x=>[x,x])],obj.category||'All')+field('Spending limit','limit',obj.limit??'','number','min="0" step="0.01" required');
 if(kind==='bill')fields=field('Bill / subscription','title',obj.title||'','text','required')+select('Kind','kind',['Bill','Subscription'],obj.kind||'Bill')+field('Amount','amount',obj.amount??'','number','min="0" step="0.01" required')+field('Next due date','nextDue',obj.nextDue||nowDate(),'date','required')+select('Repeat','frequency',['monthly','weekly','yearly'],obj.frequency||'monthly')+pickCategory(obj.category||'Utilities')+select('Life area','spaceId',M.spaces,obj.spaceId||'personal')+select('Status','active',[['true','Active'],['false','Paused']],obj.active===false?'false':'true');
 if(kind==='goal')fields=field('Goal name','title',obj.title||'','text','required')+field('Target amount','target',obj.target??'','number','min="0.01" step="0.01" required')+field('Target date (optional)','targetDate',obj.targetDate||'','date')+field('Notes','notes',obj.notes||'');
 if(kind==='template')fields=field('Template name','title',obj.title||'','text','required')+select('Type','type',[['expense','Expense'],['income','Income']],obj.type||'expense')+field('Amount','amount',obj.amount??'','number','min="0.01" step="0.01" required')+field('Next date','nextDue',obj.nextDue||nowDate(),'date','required')+select('Repeat','frequency',['monthly','weekly','yearly'],obj.frequency||'monthly')+pickCategory(obj.category||'Other')+select('Life area','spaceId',M.spaces,obj.spaceId||'personal');
 dialog((id?'Edit ':'Add ')+label,fields,v=>{
  commit(fin=>{
   const collection=fin[kind==='transaction'?'transactions':kind==='budget'?'budgets':kind==='bill'?'bills':kind==='goal'?'goals':'templates'];
   const current=collection.find(x=>String(x.id)===String(id));const record={...current,...v,id:current?.id||uid(),updatedAt:new Date().toISOString()};
   if(kind==='transaction'){if(!M.dateOK(v.date))throw Error('Enter a valid date');record.amount=M.money(v.amount);if(record.amount<=0)throw Error('Amount must exceed zero');if(v.receiptUrl&&!/^https:\/\//i.test(v.receiptUrl))throw Error('Receipt links must start with https://');}
   if(kind==='budget'){record.limit=M.money(v.limit);if(v.period==='month'){if(!M.isoMonth(v.month))throw Error('Select a valid month');record.start=v.month+'-01'}else if(v.period==='week'){if(!M.dateOK(v.start))throw Error('Select a valid start date');record.start=v.start}else if(!M.dateOK(v.start)||!M.dateOK(v.end)||v.start>v.end)throw Error('Choose valid custom dates');M.period(record.period,record.period==='month'?v.month:record.start,record.end);}
   if(kind==='bill'||kind==='template'){record.amount=M.money(v.amount);if(!M.dateOK(v.nextDue))throw Error('Choose a valid next date');if(kind==='bill')record.active=v.active==='true';}
   if(kind==='goal'){record.target=M.money(v.target);if(record.target<=0)throw Error('Target must exceed zero');if(v.targetDate&&!M.dateOK(v.targetDate))throw Error('Enter a valid target date');}
   if(current)Object.assign(current,record);else collection.push(record);
  });
 });
}
function contribute(id,withdrawal=false){
 const f=read(),goal=f.goals.find(x=>String(x.id)===String(id));if(!goal)return;
 dialog((withdrawal?'Withdraw from':'Contribute to')+' '+goal.title,field('Date','date',nowDate(),'date','required')+field('Amount','amount','','number','min="0.01" step="0.01" required')+field('Note','note',''),v=>commit(fin=>{if(!M.dateOK(v.date))throw Error('Invalid date');const amount=M.money(v.amount);if(!amount)throw Error('Enter an amount');if(withdrawal&&amount>M.goalSaved(fin,id))throw Error('Withdrawal exceeds recorded contributions');fin.contributions.push({id:uid(),goalId:id,date:v.date,amount,type:withdrawal?'withdrawal':'contribution',note:v.note||''})}));
}
function pay(id){
 if(!confirm('Record this bill as paid and advance its next due date?'))return;
 commit(fin=>{const b=fin.bills.find(x=>String(x.id)===String(id));if(!b||b.active===false)throw Error('Bill is not active');if(!M.dateOK(b.nextDue))throw Error('Invalid due date');const due=b.nextDue,key=b.id+'|'+due;if(fin.transactions.some(t=>t.billOccurrenceKey===key&&!t.voided))throw Error('This occurrence is already recorded');fin.transactions.push({id:uid(),date:nowDate(),type:'expense',amount:Number(b.amount),category:b.category||'Utilities',merchant:b.title,description:'Paid bill due '+due,spaceId:b.spaceId||'personal',billId:b.id,billOccurrenceKey:key,source:'bill'});b.lastPaid=nowDate();b.lastPaidDue=due;b.nextDue=M.nextDue(due,b.frequency);});
}
function undoPayment(id){
 if(!confirm('Undo this bill payment? The transaction will be retained as voided for history.'))return;
 commit(fin=>{const t=fin.transactions.find(x=>String(x.id)===String(id));if(!t||!t.billId||t.voided)return;t.voided=true;t.voidedAt=new Date().toISOString();const b=fin.bills.find(x=>x.id===t.billId);if(b&&b.lastPaidDue===t.billOccurrenceKey?.split('|')[1]){b.nextDue=b.lastPaidDue;b.lastPaid='';b.lastPaidDue='';}});
}
function duplicateBudget(){
 const prev=new Date(month+'-01T12:00:00Z');prev.setUTCMonth(prev.getUTCMonth()-1);const prior=prev.toISOString().slice(0,7);
 const source=read().budgets.filter(b=>!b.archived&&b.period==='month'&&b.month===prior);if(!source.length)return alert('No monthly budgets found for '+prior);
 if(!confirm('Copy '+source.length+' budget plans from '+prior+' to '+month+'?'))return;
 commit(fin=>{for(const b of source){if(fin.budgets.some(x=>!x.archived&&x.period==='month'&&x.month===month&&x.category===b.category))continue;fin.budgets.push({...b,id:uid(),month,start:month+'-01',title:b.title,updatedAt:new Date().toISOString()})}});
}
function templateRecord(id){
 commit(fin=>{const t=fin.templates.find(x=>String(x.id)===String(id));if(!t||!M.dateOK(t.nextDue))throw Error('No valid template due date');if(t.nextDue>nowDate())throw Error('Template is not due yet');const occurrence=t.id+'|'+t.nextDue;if(fin.transactions.some(x=>x.templateOccurrenceKey===occurrence&&!x.voided))throw Error('Already recorded');fin.transactions.push({id:uid(),date:t.nextDue,type:t.type,amount:Number(t.amount),merchant:t.title,description:'From recurring template',category:t.category||'Other',spaceId:t.spaceId||'personal',source:'template',templateOccurrenceKey:occurrence});t.nextDue=M.nextDue(t.nextDue,t.frequency);});
}
function importFile(){
 csvPreview=null;
 dialog('Import transactions from CSV','<div class="lhf-wide"><p class="lhf-help">Preview every valid row before importing. Existing exact matches and repeated CSV rows are flagged. Columns: Date, Amount, Type, Category, Merchant, Description, Space. Use negative amounts for expenses when Type is omitted.</p><input type="file" id="lhf-csv-file" accept=".csv,text/csv" required><div id="lhf-csv-review"></div></div>',async()=>{const res=csvPreview;if(!res)throw Error('Choose and preview a CSV first');commit(fin=>{for(const t of res.staged)fin.transactions.push({...t,id:uid(),importedAt:new Date().toISOString()});fin.imports.push({id:uid(),date:new Date().toISOString(),accepted:res.staged.length,skipped:res.issues.length})});csvPreview=null});
 const input=document.getElementById('lhf-csv-file');const review=document.getElementById('lhf-csv-review');
 input.onchange=async()=>{csvPreview=null;try{const file=input.files[0];if(!file)return;if(file.size>3000000)throw Error('Please import a CSV under 3 MB');csvPreview=M.previewCSV(await file.text(),read().transactions);review.textContent='Ready to import '+csvPreview.staged.length+' rows; '+csvPreview.issues.length+' duplicates or invalid rows skipped. '+csvPreview.issues.slice(0,5).map(x=>'Row '+x.row+': '+x.reason).join(' · ');}catch(e){review.textContent=e.message}};
}
function receipt(id){
 const t=read().transactions.find(x=>String(x.id)===String(id));if(!t)return;
 if(t.receiptAttachment?.url||t.receiptUrl){
  const href=String(t.receiptAttachment?.url||t.receiptUrl);
  if(href.startsWith('/api/files/download?key=')||/^https:\/\//i.test(href)){window.open(href,'_blank','noopener,noreferrer');return}
 }
 dialog('Add receipt','<div class="lhf-wide"><p class="lhf-help">Upload a receipt to private Life Hub file storage, or add an HTTPS receipt link from Edit transaction. Files up to 25 MB.</p><input type="file" id="lhf-receipt-file" aria-label="Receipt file" accept="image/jpeg,image/png,image/webp,application/pdf" required></div>',async(_values,form)=>{
   const file=form.querySelector('#lhf-receipt-file')?.files?.[0];
   if(!file||file.size>25*1024*1024)throw Error('Choose a receipt up to 25 MB');
   if(!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type))throw Error('Choose a PDF, JPEG, PNG or WebP receipt');
   const fd=new FormData();fd.append('file',file);fd.append('ownerKind','finance-receipt');fd.append('ownerId',id);
   const response=await fetch('/api/files/upload',{method:'POST',body:fd});
   if(response.status===401)throw Error('Sign in to upload this private receipt');
   const result=await response.json().catch(()=>({}));
   if(!response.ok||!result.attachment?.key)throw Error(result.error||'Receipt upload failed');
   commit(fin=>{const live=fin.transactions.find(x=>String(x.id)===String(id));if(!live)throw Error('Transaction no longer exists');live.receiptAttachment=result.attachment});
 });
}
function exportCSV(){
 const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const rows=[['Date','Type','Amount','Category','Merchant','Description','Space','Receipt URL'],...read().transactions.filter(t=>!t.voided).map(t=>[t.date,t.type,t.amount,t.category,t.merchant,t.description,t.spaceId,t.receiptUrl])];
 const blob=new Blob([rows.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='life-hub-finance-'+month+'.csv';document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
}
function onClick(e){
 const b=e.target.closest('[data-fin]');if(!b)return;const action=b.dataset.fin,id=b.dataset.id;
 if(action.startsWith('tab-')){tab=action.slice(4);render();document.querySelector('.lhf-tabs [aria-current=page]')?.focus({preventScroll:true});return}
 if(action==='month-prev'||action==='month-next'){monthMove(action==='month-prev'?-1:1);document.querySelector('[data-fin="'+action+'"]')?.focus({preventScroll:true});return}
 if(action==='new-transaction')return formFor('transaction','',{type:b.dataset.type||'expense'});
 if(action==='edit-transaction')return formFor('transaction',id);
 if(action==='new-budget'||action==='edit-budget')return formFor('budget',action==='edit-budget'?id:'');
 if(action==='new-bill'||action==='edit-bill')return formFor('bill',action==='edit-bill'?id:'');
 if(action==='new-goal'||action==='edit-goal')return formFor('goal',action==='edit-goal'?id:'');
 if(action==='new-template'||action==='edit-template')return formFor('template',action==='edit-template'?id:'');
 if(action==='grocery')return formFor('transaction','',{type:'expense',category:'Groceries',spaceId:'kitchen'});
 if(action==='pay')return pay(id);
 if(action==='receipt')return receipt(id);
 if(action.startsWith('restore-')){
  const type=action.slice('restore-'.length),collection=type==='transaction'?'transactions':type==='budget'?'budgets':type==='goal'?'goals':'';
  if(!collection)return;
  return commit(fin=>{const record=fin[collection].find(x=>String(x.id)===String(id));if(!record)return;if(type==='transaction'){record.voided=false;record.restoredAt=new Date().toISOString();}else record.archived=false;});
 }
 if(action==='archive-transaction'||action==='archive-budget'||action==='archive-goal'){
  const [key,label]=action==='archive-transaction'?['transactions','transaction']:action==='archive-budget'?['budgets','budget']:['goals','savings goal'];
  if(!confirm('Archive this '+label+'? Its history remains in your saved data.'))return;
  return commit(fin=>{const record=fin[key].find(x=>String(x.id)===String(id));if(!record)return;if(key==='transactions'){record.voided=true;record.voidedAt=new Date().toISOString();}else record.archived=true;});
 }
 if(action==='undo-payment')return undoPayment(id);
 if(action==='contribute'||action==='withdraw')return contribute(id,action==='withdraw');
 if(action==='duplicate-budget')return duplicateBudget();
 if(action==='record-template')return templateRecord(id);
 if(action==='import')return importFile();
 if(action==='export')return exportCSV();
 if(action==='add-category'){const v=document.getElementById('lhf-new-category')?.value.trim();if(!v||v.length>45)return alert('Enter a category name up to 45 characters');if(allCategories().some(x=>x.toLowerCase()===v.toLowerCase()))return alert('Category exists');return commit(fin=>fin.categories.push(v))}
}
function open(tabName){tab=tabName||'overview';if(!state.spaces.some(x=>x.id==='finance'))state.spaces.push({id:'finance',icon:'💰',name:'Finance',desc:'Budgets, expenses, bills and savings',color:'#788e80',visible:true,order:8});if(typeof window.openLifeHubSpace==='function')window.openLifeHubSpace('finance')}
window.LifeHubFinanceV828={render,open,read,showTab:t=>{tab=t;render()}};
})();
