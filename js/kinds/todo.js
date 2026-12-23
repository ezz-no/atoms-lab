import { shell, preludeJs, tx, appFootCss } from './common.js';

export const meta = {
  id: 'todo',
  mark: '✓',
  title: { zh: '任务清单', en: 'Task Board' },
  tagline: { zh: '把要做的事，理得清清楚楚', en: 'Keep today’s work clear and calm' },
  color: '#e2542c',
  defaults: { search: true, priority: true, tags: true, due: true, stats: true, seed: true },
};

export function build(spec, ctx) {
  const lang = ctx.lang;
  const f = spec.features || {};
  const T = (z, e) => tx(lang, z, e);

  const strings = {
    add: T('添加任务', 'Add task'),
    addPh: T('接下来要做什么？', 'What needs doing?'),
    tagPh: T('标签', 'Tag'),
    all: T('全部', 'All'),
    active: T('进行中', 'Active'),
    done: T('已完成', 'Done'),
    searchPh: T('搜索任务…', 'Search tasks…'),
    total: T('全部任务', 'Total'),
    completed: T('已完成', 'Completed'),
    progress: T('完成进度', 'Progress'),
    clearDone: T('清除已完成', 'Clear completed'),
    emptyTitle: T('还没有任务', 'Nothing here yet'),
    emptySub: T('在上面添加第一个任务吧', 'Add your first task above'),
    noMatchTitle: T('没有匹配的任务', 'No matching tasks'),
    noMatchSub: T('换个关键词或筛选条件试试', 'Try another keyword or filter'),
    itemUnit: T('项任务', 'tasks'),
    count: T('项', 'items'),
    clearConfirm: T('确定要清除所有已完成任务吗？', 'Clear all completed tasks?'),
    dueSoon: T('已逾期', 'Overdue'),
    seed1: T('完成 Atoms Lab 笔试 Demo', 'Finish the Atoms Lab demo'),
    seed2: T('阅读产品文档并整理灵感', 'Read the docs and collect ideas'),
    seed3: T('给 README 补上架构说明', 'Write up the README architecture'),
    seedTag1: T('交付', 'Ship'),
    seedTag2: T('学习', 'Learn'),
    seedTag3: T('文档', 'Docs'),
    prioHigh: T('高', 'High'),
    prioMed: T('中', 'Med'),
    prioLow: T('低', 'Low'),
    dueLabel: T('截止', 'Due'),
    editHint: T('点击文字可编辑', 'Click text to edit'),
  };

  const body = `
${f.stats ? '<section class="hero-stats" id="stats"></section>' : ''}

<section class="card composer-card">
  <form id="add-form" class="add-form" autocomplete="off">
    <input id="new-text" class="input" placeholder="${T('接下来要做什么？', 'What needs doing?')}" maxlength="140" aria-label="${strings.add}">
    ${f.priority ? `<select id="new-priority" class="input priority-select" aria-label="${T('优先级', 'Priority')}">
      <option value="">${T('优先级', 'Priority')}</option>
      <option value="high">${T('高优先级', 'High priority')}</option>
      <option value="med">${T('中优先级', 'Medium')}</option>
      <option value="low">${T('低优先级', 'Low')}</option>
    </select>` : ''}
    ${f.tags ? `<input id="new-tag" class="input tag-input" placeholder="${strings.tagPh}" maxlength="18" aria-label="${strings.tagPh}">` : ''}
    ${f.due ? `<input id="new-due" class="input due-input" type="date" aria-label="${strings.dueLabel}">` : ''}
    <button type="submit" class="btn primary">+ ${strings.add}</button>
  </form>
</section>

<section class="toolbar">
  <div class="pill-tabs" id="filters" role="tablist">
    <button type="button" data-filter="all" class="on">${strings.all}</button>
    <button type="button" data-filter="active">${strings.active}</button>
    <button type="button" data-filter="done">${strings.done}</button>
  </div>
  ${f.search ? `<input id="search" class="input search-input" placeholder="${strings.searchPh}" aria-label="${strings.searchPh}">` : ''}
</section>

<section class="card list-card">
  <ul id="list" class="todo-list"></ul>
  <div id="empty" class="empty" hidden>
    <strong id="empty-title">${strings.emptyTitle}</strong>
    <span id="empty-sub">${strings.emptySub}</span>
  </div>
  <div class="list-foot">
    <span id="count-label"></span>
    <button id="clear-done" class="btn ghost sm" type="button">${strings.clearDone}</button>
  </div>
</section>
`;

  const css = `
.hero-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}
.stat{padding:15px 17px}
.stat .k{font-size:12px;color:var(--ink-3);font-weight:600}
.stat .v{font-family:var(--font-head);font-size:26px;font-weight:680;margin-top:1px;line-height:1.15}
.stat .bar{height:6px;border-radius:999px;background:color-mix(in srgb,var(--ink) 8%,transparent);margin-top:10px;overflow:hidden}
.stat .bar i{display:block;height:100%;background:var(--accent);border-radius:inherit;transition:width .3s}
.composer-card{padding:12px}
.add-form{display:flex;flex-wrap:wrap;gap:8px}
.add-form .input{flex:1 1 200px;min-width:0}
.add-form .priority-select{flex:0 0 108px}
.add-form .tag-input{flex:0 0 112px}
.add-form .due-input{flex:0 0 142px;padding:9px 10px}
.add-form .btn{flex:0 0 auto}
.toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:16px 0 10px;flex-wrap:wrap}
.search-input{max-width:220px;height:36px;padding:6px 13px;border-radius:999px}
.list-card{overflow:hidden}
.todo-list{list-style:none;margin:0;padding:0}
.todo-item{display:flex;align-items:flex-start;gap:11px;padding:12px 16px;border-bottom:1px solid var(--line)}
.todo-item:last-child{border-bottom:0}
.check{width:20px;height:20px;margin-top:1px;border-radius:7px;border:1.5px solid color-mix(in srgb,var(--ink) 28%,transparent);background:transparent;display:grid;place-items:center;flex:0 0 auto;padding:0;color:transparent;font-size:12px;transition:.15s}
.check:hover{border-color:var(--accent)}
.todo-item.done .check{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.todo-body{flex:1;min-width:0}
.todo-text{font-size:14px;line-height:1.5;word-break:break-word;cursor:text}
.todo-item.done .todo-text{text-decoration:line-through;color:var(--ink-3)}
.todo-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.todo-edit{width:100%;padding:4px 8px;border-radius:8px;font-size:14px}
.todo-del{border:0;background:transparent;color:var(--ink-3);padding:2px 6px;border-radius:8px;font-size:16px;line-height:1;opacity:.5}
.todo-item:hover .todo-del{opacity:1;color:#d33f3f}
.list-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 16px;border-top:1px solid var(--line);color:var(--ink-3);font-size:12.5px}
@media (max-width:640px){
  .hero-stats{grid-template-columns:1fr 1fr}
  .stat.progress{grid-column:1/-1}
  .add-form .input{flex:1 1 100%}
  .add-form .priority-select,.add-form .tag-input,.add-form .due-input{flex:1 1 46%}
  .add-form .btn{flex:1 1 100%}
  .search-input{max-width:none;width:100%}
}
`;

  const js = `
${preludeJs(spec, Object.assign({}, ctx, { strings }), `const HAS_PRIORITY = ${!!f.priority};
const HAS_TAGS = ${!!f.tags};
const HAS_DUE = ${!!f.due};
const HAS_STATS = ${!!f.stats};
const HAS_SEARCH = ${!!f.search};
const SEED = ${!!f.seed};
`)}
const PRIO = { high: STR.prioHigh, med: STR.prioMed, low: STR.prioLow };
let filter = 'all';
let query = '';
let data = loadData();

function makeSeed(){
  return { items: [
    { id: uid(), text: STR.seed1, done: true, priority: 'high', tag: STR.seedTag1, due: isoDate(dayShift(0)), createdAt: Date.now() - 30000 },
    { id: uid(), text: STR.seed2, done: false, priority: 'med', tag: STR.seedTag2, due: isoDate(dayShift(1)), createdAt: Date.now() - 20000 },
    { id: uid(), text: STR.seed3, done: false, priority: 'low', tag: STR.seedTag3, due: isoDate(dayShift(3)), createdAt: Date.now() - 10000 }
  ] };
}
function ensureData(){
  if(!data || !Array.isArray(data.items)) data = SEED ? makeSeed() : { items: [] };
}
ensureData();

function isOverdue(item){
  if(!item.due || item.done) return false;
  return item.due < isoDate(new Date());
}
function renderStats(){
  if(!HAS_STATS) return;
  const el = $('#stats');
  if(!el) return;
  const total = data.items.length;
  const done = data.items.filter(function(x){ return x.done; }).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  el.innerHTML =
    '<div class="card stat"><div class="k">' + esc(STR.total) + '</div><div class="v">' + total + '</div></div>' +
    '<div class="card stat"><div class="k">' + esc(STR.completed) + '</div><div class="v">' + done + '</div></div>' +
    '<div class="card stat progress"><div class="k">' + esc(STR.progress) + ' · ' + pct + '%</div><div class="v">' + pct + '%</div><div class="bar"><i style="width:' + pct + '%"></i></div></div>';
}
function visibleItems(){
  const q = query.trim().toLowerCase();
  return data.items.filter(function(it){
    if(filter === 'active' && it.done) return false;
    if(filter === 'done' && !it.done) return false;
    if(q){
      const hay = (it.text + ' ' + (it.tag || '')).toLowerCase();
      if(hay.indexOf(q) === -1) return false;
    }
    return true;
  });
}
function renderList(){
  const list = $('#list');
  const empty = $('#empty');
  const items = visibleItems();
  const hasAny = data.items.length > 0;
  if(!items.length){
    list.innerHTML = '';
    empty.hidden = false;
    $('#empty-title').textContent = hasAny ? STR.noMatchTitle : STR.emptyTitle;
    $('#empty-sub').textContent = hasAny ? STR.noMatchSub : STR.emptySub;
  } else {
    empty.hidden = true;
    list.innerHTML = items.map(function(it){
      let meta = '';
      if(HAS_PRIORITY && it.priority){
        const cls = it.priority === 'high' ? 'bad' : (it.priority === 'med' ? 'warn' : 'ok');
        meta += '<span class="chip ' + cls + '">' + esc(PRIO[it.priority] || it.priority) + '</span>';
      }
      if(HAS_TAGS && it.tag) meta += '<span class="chip"># ' + esc(it.tag) + '</span>';
      if(HAS_DUE && it.due){
        meta += '<span class="chip' + (isOverdue(it) ? ' bad' : '') + '">' + esc(STR.dueLabel) + ' ' + esc(shortDate(it.due)) + (isOverdue(it) ? ' · ' + esc(STR.dueSoon) : '') + '</span>';
      }
      return '<li class="todo-item' + (it.done ? ' done' : '') + '" data-id="' + it.id + '">' +
        '<button type="button" class="check" data-act="toggle" aria-label="toggle">✓</button>' +
        '<div class="todo-body">' +
          '<div class="todo-text" data-act="edit" title="' + esc(STR.editHint) + '">' + esc(it.text) + '</div>' +
          (meta ? '<div class="todo-meta">' + meta + '</div>' : '') +
        '</div>' +
        '<button type="button" class="todo-del" data-act="del" aria-label="delete">×</button>' +
      '</li>';
    }).join('');
  }
  const activeCount = data.items.filter(function(x){ return !x.done; }).length;
  $('#count-label').textContent = activeCount + ' ' + STR.itemUnit + ' · ' + (data.items.length - activeCount) + ' ' + esc(STR.done);
  const clearBtn = $('#clear-done');
  clearBtn.hidden = !data.items.some(function(x){ return x.done; });
}
function render(){
  ensureData();
  renderStats();
  renderList();
  $all('#filters button').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-filter') === filter); });
}
function commit(){ saveData(data); render(); }

$('#add-form').addEventListener('submit', function(e){
  e.preventDefault();
  const input = $('#new-text');
  const text = input.value.trim();
  if(!text){ input.focus(); return; }
  const item = { id: uid(), text: text, done: false, createdAt: Date.now() };
  if(HAS_PRIORITY){ const p = $('#new-priority'); item.priority = p ? p.value : ''; if(p) p.value = ''; }
  if(HAS_TAGS){ const t = $('#new-tag'); item.tag = t ? t.value.trim() : ''; if(t) t.value = ''; }
  if(HAS_DUE){ const d = $('#new-due'); item.due = d ? d.value : ''; if(d) d.value = ''; }
  data.items.unshift(item);
  input.value = '';
  commit();
  input.focus();
});

$('#list').addEventListener('click', function(e){
  const itemEl = e.target.closest('.todo-item');
  if(!itemEl) return;
  const id = itemEl.getAttribute('data-id');
  const item = data.items.find(function(x){ return x.id === id; });
  if(!item) return;
  const act = e.target.closest('[data-act]');
  if(!act) return;
  const action = act.getAttribute('data-act');
  if(action === 'toggle'){
    item.done = !item.done;
    commit();
  } else if(action === 'del'){
    data.items = data.items.filter(function(x){ return x.id !== id; });
    commit();
  } else if(action === 'edit'){
    if(itemEl.querySelector('.todo-edit')) return;
    const textEl = act;
    const input = document.createElement('input');
    input.className = 'input todo-edit';
    input.value = item.text;
    input.maxLength = 140;
    textEl.replaceWith(input);
    input.focus();
    input.select();
    let finished = false;
    function finish(save){
      if(finished) return;
      finished = true;
      if(save){
        const v = input.value.trim();
        if(v) item.text = v;
      }
      commit();
    }
    input.addEventListener('blur', function(){ finish(true); });
    input.addEventListener('keydown', function(ev){
      if(ev.key === 'Enter'){ ev.preventDefault(); finish(true); }
      if(ev.key === 'Escape'){ finish(false); }
    });
  }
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
$('#clear-done').addEventListener('click', function(){
  if(!data.items.some(function(x){ return x.done; })) return;
  if(!window.confirm(STR.clearConfirm)) return;
  data.items = data.items.filter(function(x){ return !x.done; });
  commit();
});

initChrome(function(){
  data = SEED ? makeSeed() : { items: [] };
  saveData(data);
  filter = 'all';
  query = '';
  if(HAS_SEARCH && $('#search')) $('#search').value = '';
  render();
});
render();
`;

  return {
    body,
    css: css + appFootCss(),
    js,
  };
}
