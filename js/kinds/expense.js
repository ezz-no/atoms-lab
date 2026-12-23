import { shell, preludeJs, tx, appFootCss } from './common.js';

export const meta = {
  id: 'expense',
  mark: '¥',
  title: { zh: '个人记账', en: 'Budget Tracker' },
  tagline: { zh: '每一笔花销，都有迹可循', en: 'Every expense, clearly accounted for' },
  color: '#b45309',
  defaults: { search: true, tags: true, stats: true, seed: true },
};

export function build(spec, ctx) {
  const lang = ctx.lang;
  const f = spec.features || {};
  const T = (z, e) => tx(lang, z, e);

  const strings = {
    balance: T('结余', 'Balance'),
    income: T('收入', 'Income'),
    expense: T('支出', 'Expense'),
    addTitle: T('记一笔', 'Add a record'),
    typeExpense: T('支出', 'Expense'),
    typeIncome: T('收入', 'Income'),
    amountPh: T('金额', 'Amount'),
    notePh: T('备注', 'Note'),
    addBtn: T('记一笔', 'Add'),
    all: T('全部', 'All'),
    searchPh: T('搜索记录…', 'Search records…'),
    budgetTitle: T('本月预算', 'Monthly budget'),
    budgetUsed: T('已使用', 'used'),
    budgetLeft: T('剩余', 'left'),
    budgetOver: T('已超支', 'over'),
    insightTitle: T('支出分布', 'Spending by category'),
    noInsight: T('还没有支出记录', 'No spending yet'),
    emptyTitle: T('还没有记录', 'No records yet'),
    emptySub: T('在上面记下第一笔收支吧', 'Add your first record above'),
    noMatchTitle: T('没有匹配的记录', 'No matching records'),
    noMatchSub: T('换个关键词或筛选条件试试', 'Try another keyword or filter'),
    delConfirm: T('确定删除这条记录吗？', 'Delete this record?'),
    catFood: T('餐饮', 'Food'),
    catTransport: T('交通', 'Transport'),
    catShopping: T('购物', 'Shopping'),
    catHousing: T('居住', 'Housing'),
    catFun: T('娱乐', 'Fun'),
    catLearning: T('学习', 'Learning'),
    catOther: T('其他', 'Other'),
    catIncome: T('收入', 'Income'),
    seedSalary: T('月薪', 'Salary'),
    seedFood1: T('咖啡与午餐', 'Coffee & lunch'),
    seedTransport: T('地铁充值', 'Metro card'),
    seedShopping: T('新键盘', 'New keyboard'),
    seedHousing: T('房租', 'Rent'),
    seedFun: T('电影票', 'Movie tickets'),
    seedFood2: T('晚餐', 'Dinner'),
  };

  const body = `
<section class="hero-stats" id="summary"></section>

<section class="money-grid">
  <div class="money-main">
    <section class="card add-card">
      <div class="add-head"><h2>${strings.addTitle}</h2><div class="pill-tabs" id="type-tabs"><button type="button" data-type="expense" class="on">${strings.typeExpense}</button><button type="button" data-type="income">${strings.typeIncome}</button></div></div>
      <form id="add-form" class="add-grid" autocomplete="off">
        <input id="f-amount" class="input" type="number" min="0" step="0.01" placeholder="${strings.amountPh}" inputmode="decimal">
        <select id="f-cat" class="input">
          <option value="${strings.catFood}">${strings.catFood}</option>
          <option value="${strings.catTransport}">${strings.catTransport}</option>
          <option value="${strings.catShopping}">${strings.catShopping}</option>
          <option value="${strings.catHousing}">${strings.catHousing}</option>
          <option value="${strings.catFun}">${strings.catFun}</option>
          <option value="${strings.catLearning}">${strings.catLearning}</option>
          <option value="${strings.catOther}">${strings.catOther}</option>
        </select>
        <input id="f-note" class="input" placeholder="${strings.notePh}" maxlength="60">
        <input id="f-date" class="input" type="date">
        <button type="submit" class="btn primary">+ ${strings.addBtn}</button>
      </form>
    </section>

    <section class="card list-card">
      <div class="list-toolbar">
        <div class="pill-tabs" id="filters"><button type="button" data-filter="all" class="on">${strings.all}</button><button type="button" data-filter="expense">${strings.typeExpense}</button><button type="button" data-filter="income">${strings.typeIncome}</button></div>
        ${f.search ? `<input id="search" class="input search-input" placeholder="${strings.searchPh}" aria-label="${strings.searchPh}">` : ''}
      </div>
      <ul id="entry-list" class="entry-list"></ul>
      <div id="empty" class="empty" hidden><strong id="empty-title">${strings.emptyTitle}</strong><span id="empty-sub">${strings.emptySub}</span></div>
    </section>
  </div>

  <aside class="money-side">
    <section class="card insight-card">
      <h2>${strings.budgetTitle}</h2>
      <div class="budget-row">
        <span class="currency">${lang === 'zh' ? '¥' : '$'}</span>
        <input id="budget-input" class="input budget-input" type="number" min="0" step="100" aria-label="${strings.budgetTitle}">
      </div>
      <div class="budget-bar"><i id="budget-fill"></i></div>
      <div class="budget-meta"><span id="budget-text"></span><span id="budget-pct"></span></div>
    </section>
    <section class="card insight-card">
      <h2>${strings.insightTitle}</h2>
      <div id="cat-chart" class="cat-chart"></div>
    </section>
  </aside>
</section>
`;

  const css = `
.hero-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}
.stat{padding:15px 17px}
.stat .k{font-size:12px;color:var(--ink-3);font-weight:600}
.stat .v{font-family:var(--font-head);font-size:24px;font-weight:680;margin-top:2px;line-height:1.2;font-variant-numeric:tabular-nums}
.stat.income .v{color:#15803d}
.stat.expense .v{color:#b45309}
.money-grid{display:grid;grid-template-columns:1.35fr .65fr;gap:14px;align-items:start}
.money-main{display:flex;flex-direction:column;gap:14px;min-width:0}
.money-side{display:flex;flex-direction:column;gap:14px}
.add-card{padding:14px 16px}
.add-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;flex-wrap:wrap}
.add-head h2{font-size:15px}
.add-grid{display:grid;grid-template-columns:110px 1fr 1.2fr 145px auto;gap:8px}
.add-grid .input{padding:9px 10px}
.entry-list{list-style:none;margin:0;padding:0}
.entry{display:flex;align-items:center;gap:12px;padding:11px 16px;border-bottom:1px solid var(--line)}
.entry:last-child{border-bottom:0}
.entry-icon{width:36px;height:36px;flex:0 0 auto;border-radius:11px;background:var(--accent-tint);display:grid;place-items:center;font-size:15px}
.entry.income .entry-icon{background:color-mix(in srgb,#16a34a 14%,transparent)}
.entry-body{flex:1;min-width:0}
.entry-title{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.entry-sub{font-size:11.5px;color:var(--ink-3);margin-top:1px}
.entry-amount{font-size:14px;font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}
.entry.income .entry-amount{color:#15803d}
.entry-del{border:0;background:transparent;color:var(--ink-3);font-size:16px;line-height:1;padding:3px 5px;border-radius:8px;opacity:.45}
.entry:hover .entry-del{opacity:1;color:#d33f3f}
.list-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.search-input{max-width:190px;height:34px;padding:5px 12px;border-radius:999px}
.insight-card{padding:15px 16px}
.insight-card h2{font-size:14px;margin-bottom:10px}
.budget-row{display:flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:var(--radius-sm);padding:4px 10px}
.budget-row .currency{color:var(--ink-3);font-size:14px}
.budget-input{border:0 !important;box-shadow:none !important;background:transparent;padding:5px 2px;font-weight:650;font-size:15px}
.budget-bar{height:8px;border-radius:999px;background:color-mix(in srgb,var(--ink) 8%,transparent);margin-top:11px;overflow:hidden}
.budget-bar i{display:block;height:100%;width:0;background:var(--accent);border-radius:inherit;transition:width .3s}
.budget-bar.over i{background:#dc2626}
.budget-meta{display:flex;justify-content:space-between;gap:8px;margin-top:7px;font-size:12px;color:var(--ink-3)}
.cat-chart{display:flex;flex-direction:column;gap:10px}
.cat-row .cr-top{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;margin-bottom:4px}
.cat-row .cr-name{font-weight:600}
.cat-row .cr-val{color:var(--ink-2);font-variant-numeric:tabular-nums}
.cat-row .cr-bar{height:6px;border-radius:999px;background:color-mix(in srgb,var(--ink) 7%,transparent);overflow:hidden}
.cat-row .cr-bar i{display:block;height:100%;background:var(--accent);border-radius:inherit;opacity:.75}
@media (max-width:900px){
  .money-grid{grid-template-columns:1fr}
  .money-side{flex-direction:row;flex-wrap:wrap}
  .money-side .insight-card{flex:1 1 240px}
}
@media (max-width:640px){
  .hero-stats{grid-template-columns:1fr 1fr}
  .hero-stats .stat:first-child{grid-column:1/-1}
  .add-grid{grid-template-columns:1fr 1fr}
  .add-grid .input:first-child{grid-column:1/-1}
  .add-grid .btn{grid-column:1/-1}
  .add-grid #f-note{grid-column:1/-1}
  .search-input{max-width:none;width:100%}
  .money-side{flex-direction:column}
}
`;

  const js = `
${preludeJs(spec, Object.assign({}, ctx, { strings }), `const HAS_SEARCH = ${!!f.search};
const SEED = ${!!f.seed};
`)}
const CUR = LANG === 'zh' ? '¥' : '$';
const CATS = [STR.catFood, STR.catTransport, STR.catShopping, STR.catHousing, STR.catFun, STR.catLearning, STR.catOther];
const CAT_ICON = {};
CAT_ICON[STR.catFood] = '🍜'; CAT_ICON[STR.catTransport] = '🚇'; CAT_ICON[STR.catShopping] = '🛍️';
CAT_ICON[STR.catHousing] = '🏠'; CAT_ICON[STR.catFun] = '🎬'; CAT_ICON[STR.catLearning] = '📚'; CAT_ICON[STR.catOther] = '✦';

let data = loadData();
let addType = 'expense';
let filter = 'all';
let query = '';

function seedDate(daysBack){
  const d = new Date();
  d.setDate(Math.max(1, d.getDate() - daysBack));
  return isoDate(d);
}
function makeSeed(){
  const zh = LANG === 'zh';
  const entries = [
    { id: uid(), type: 'income', amount: zh ? 12000 : 4200, category: STR.catIncome, note: STR.seedSalary, date: seedDate(6) },
    { id: uid(), type: 'expense', amount: zh ? 45.5 : 18.5, category: STR.catFood, note: STR.seedFood1, date: seedDate(5) },
    { id: uid(), type: 'expense', amount: zh ? 12 : 6, category: STR.catTransport, note: STR.seedTransport, date: seedDate(4) },
    { id: uid(), type: 'expense', amount: zh ? 189 : 89, category: STR.catShopping, note: STR.seedShopping, date: seedDate(3) },
    { id: uid(), type: 'expense', amount: zh ? 3200 : 1650, category: STR.catHousing, note: STR.seedHousing, date: seedDate(2) },
    { id: uid(), type: 'expense', amount: zh ? 68 : 32, category: STR.catFun, note: STR.seedFun, date: seedDate(1) },
    { id: uid(), type: 'expense', amount: zh ? 32 : 16.5, category: STR.catFood, note: STR.seedFood2, date: seedDate(0) }
  ];
  return { entries: entries, budget: zh ? 6000 : 2200 };
}
function ensureData(){
  if(!data || !Array.isArray(data.entries)) data = SEED ? makeSeed() : { entries: [], budget: 0 };
  if(typeof data.budget !== 'number') data.budget = 0;
}
ensureData();

function money(n){
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return CUR + v.toLocaleString(LANG === 'zh' ? 'zh-CN' : 'en-US', { minimumFractionDigits: v % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 });
}
function monthStartIso(){ const d = new Date(); return isoDate(new Date(d.getFullYear(), d.getMonth(), 1)); }
function renderSummary(){
  const income = data.entries.filter(function(e){ return e.type === 'income'; }).reduce(function(s, e){ return s + Number(e.amount || 0); }, 0);
  const expense = data.entries.filter(function(e){ return e.type === 'expense'; }).reduce(function(s, e){ return s + Number(e.amount || 0); }, 0);
  const el = $('#summary');
  if(!el) return;
  el.innerHTML =
    '<div class="card stat"><div class="k">' + esc(STR.balance) + '</div><div class="v">' + esc(money(income - expense)) + '</div></div>' +
    '<div class="card stat income"><div class="k">' + esc(STR.income) + '</div><div class="v">' + esc(money(income)) + '</div></div>' +
    '<div class="card stat expense"><div class="k">' + esc(STR.expense) + '</div><div class="v">' + esc(money(expense)) + '</div></div>';
}
function renderList(){
  const list = $('#entry-list');
  const empty = $('#empty');
  const q = query.trim().toLowerCase();
  const items = data.entries.filter(function(e){
    if(filter !== 'all' && e.type !== filter) return false;
    if(q && (String(e.note) + ' ' + String(e.category)).toLowerCase().indexOf(q) === -1) return false;
    return true;
  }).sort(function(a, b){
    if(a.date === b.date) return 0;
    return a.date < b.date ? 1 : -1;
  });
  if(!items.length){
    list.innerHTML = '';
    empty.hidden = false;
    $('#empty-title').textContent = data.entries.length ? STR.noMatchTitle : STR.emptyTitle;
    $('#empty-sub').textContent = data.entries.length ? STR.noMatchSub : STR.emptySub;
    return;
  }
  empty.hidden = true;
  list.innerHTML = items.map(function(e){
    const icon = e.type === 'income' ? '＋' : (CAT_ICON[e.category] || '✦');
    return '<li class="entry ' + e.type + '" data-id="' + e.id + '">' +
      '<div class="entry-icon">' + icon + '</div>' +
      '<div class="entry-body"><div class="entry-title">' + esc(e.note || e.category) + '</div>' +
      '<div class="entry-sub">' + esc(e.category) + ' · ' + esc(shortDate(e.date)) + '</div></div>' +
      '<span class="entry-amount">' + (e.type === 'income' ? '+' : '−') + esc(money(e.amount)) + '</span>' +
      '<button type="button" class="entry-del" data-del="' + e.id + '" aria-label="delete">×</button>' +
    '</li>';
  }).join('');
}
function renderInsights(){
  const bInput = $('#budget-input');
  if(bInput && document.activeElement !== bInput) bInput.value = data.budget || '';
  const start = monthStartIso();
  const spentMonth = data.entries.filter(function(e){ return e.type === 'expense' && e.date >= start; }).reduce(function(s, e){ return s + Number(e.amount || 0); }, 0);
  const budget = Number(data.budget) || 0;
  const pct = budget > 0 ? Math.round(spentMonth / budget * 100) : 0;
  const bar = $('.budget-bar');
  if(bar) bar.classList.toggle('over', budget > 0 && spentMonth > budget);
  const fill = $('#budget-fill');
  if(fill) fill.style.width = Math.min(100, pct) + '%';
  const metaText = $('#budget-text');
  if(metaText){
    if(budget <= 0) metaText.textContent = LANG === 'zh' ? '设置本月预算' : 'Set a budget';
    else if(spentMonth <= budget) metaText.textContent = esc(STR.budgetUsed) + ' ' + money(spentMonth) + ' · ' + esc(STR.budgetLeft) + ' ' + money(budget - spentMonth);
    else metaText.textContent = esc(STR.budgetUsed) + ' ' + money(spentMonth) + ' · ' + esc(STR.budgetOver) + ' ' + money(spentMonth - budget);
  }
  const pctEl = $('#budget-pct');
  if(pctEl) pctEl.textContent = budget > 0 ? pct + '%' : '';

  const chart = $('#cat-chart');
  if(!chart) return;
  const byCat = {};
  let totalExpense = 0;
  data.entries.forEach(function(e){
    if(e.type !== 'expense') return;
    const c = e.category || STR.catOther;
    byCat[c] = (byCat[c] || 0) + Number(e.amount || 0);
    totalExpense += Number(e.amount || 0);
  });
  const catList = Object.keys(byCat).map(function(k){ return { name: k, val: byCat[k] }; }).sort(function(a, b){ return b.val - a.val; });
  if(!catList.length){
    chart.innerHTML = '<div class="empty" style="padding:18px 6px">' + esc(STR.noInsight) + '</div>';
    return;
  }
  chart.innerHTML = catList.slice(0, 6).map(function(c){
    const w = totalExpense > 0 ? Math.max(4, Math.round(c.val / totalExpense * 100)) : 0;
    return '<div class="cat-row"><div class="cr-top"><span class="cr-name">' + esc(CAT_ICON[c.name] || '') + ' ' + esc(c.name) + '</span>' +
      '<span class="cr-val">' + esc(money(c.val)) + ' · ' + (totalExpense > 0 ? Math.round(c.val / totalExpense * 100) : 0) + '%</span></div>' +
      '<div class="cr-bar"><i style="width:' + w + '%"></i></div></div>';
  }).join('');
}
function render(){
  ensureData();
  renderSummary();
  renderList();
  renderInsights();
  $all('#filters button').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-filter') === filter); });
  $all('#type-tabs button').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-type') === addType); });
}

$all('#type-tabs button').forEach(function(btn){
  btn.addEventListener('click', function(){
    addType = btn.getAttribute('data-type');
    $all('#type-tabs button').forEach(function(b){ b.classList.toggle('on', b === btn); });
  });
});
$('#add-form').addEventListener('submit', function(e){
  e.preventDefault();
  const amountEl = $('#f-amount');
  const amount = parseFloat(amountEl.value);
  if(!Number.isFinite(amount) || amount <= 0){ amountEl.focus(); return; }
  const cat = $('#f-cat').value;
  const note = $('#f-note').value.trim();
  const date = $('#f-date').value || isoDate(new Date());
  data.entries.unshift({
    id: uid(),
    type: addType,
    amount: Math.round(amount * 100) / 100,
    category: addType === 'income' ? STR.catIncome : cat,
    note: note || (addType === 'income' ? STR.catIncome : cat),
    date: date
  });
  saveData(data);
  amountEl.value = '';
  $('#f-note').value = '';
  render();
  amountEl.focus();
});
$('#entry-list').addEventListener('click', function(e){
  const btn = e.target.closest('[data-del]');
  if(!btn) return;
  const id = btn.getAttribute('data-del');
  if(!window.confirm(STR.delConfirm)) return;
  data.entries = data.entries.filter(function(x){ return x.id !== id; });
  saveData(data);
  render();
});
$all('#filters button').forEach(function(btn){
  btn.addEventListener('click', function(){
    filter = btn.getAttribute('data-filter');
    render();
  });
});
if(HAS_SEARCH){
  const s = $('#search');
  if(s) s.addEventListener('input', function(){ query = s.value; renderList(); });
}
const budgetEl = $('#budget-input');
if(budgetEl) budgetEl.addEventListener('input', function(){
  const v = parseFloat(budgetEl.value);
  data.budget = Number.isFinite(v) && v > 0 ? v : 0;
  saveData(data);
  renderInsights();
});

initChrome(function(){
  data = SEED ? makeSeed() : { entries: [], budget: 0 };
  saveData(data);
  filter = 'all'; query = ''; addType = 'expense';
  if(HAS_SEARCH && $('#search')) $('#search').value = '';
  render();
});
$('#f-date').value = isoDate(new Date());
render();
`;

  return { body, css: css + appFootCss(), js };
}
