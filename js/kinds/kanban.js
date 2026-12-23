import { shell, preludeJs, tx, appFootCss } from './common.js';

export const meta = {
  id: 'kanban',
  mark: '▦',
  title: { zh: '项目看板', en: 'Project Board' },
  tagline: { zh: '把进度摊开看，每一步都清楚', en: 'See the work move, one card at a time' },
  color: '#0e7490',
  defaults: { search: true, tags: true, stats: true, seed: true },
};

export function build(spec, ctx) {
  const lang = ctx.lang;
  const f = spec.features || {};
  const T = (z, e) => tx(lang, z, e);

  const strings = {
    colTodo: T('待办', 'To do'),
    colDoing: T('进行中', 'In progress'),
    colDone: T('已完成', 'Done'),
    addPh: T('添加卡片…', 'Add a card…'),
    tagPh: T('标签', 'Tag'),
    searchPh: T('搜索卡片…', 'Search cards…'),
    emptyCol: T('暂无卡片', 'No cards yet'),
    deleteTitle: T('删除卡片', 'Delete card'),
    noMatch: T('没有匹配的卡片', 'No matching cards'),
    seedT1: T('整理笔试提交文档', 'Write the submission doc'),
    seedT2: T('补充 README 架构图', 'Add README architecture diagram'),
    seedT3: T('打磨 Demo 交互细节', 'Polish the demo interactions'),
    seedT4: T('搭建项目脚手架', 'Set up the project scaffold'),
    seedT5: T('设计应用生成器', 'Design the app generator'),
    seedTag1: T('文档', 'Docs'),
    seedTag2: T('产品', 'Product'),
    seedTag3: T('工程', 'Eng'),
    moveHint: T('拖拽卡片或使用箭头移动', 'Drag cards or use the arrows'),
    cardUnit: T('张卡片', 'cards'),
  };

  const body = `
<section class="board-top">
  ${f.search ? `<input id="search" class="input search-input" placeholder="${strings.searchPh}" aria-label="${strings.searchPh}">` : ''}
  <span class="muted">${strings.moveHint}</span>
</section>
<section id="board" class="board"></section>
`;

  const css = `
.board-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap}
.search-input{max-width:240px;height:36px;padding:6px 13px;border-radius:999px}
.board{display:grid;grid-template-columns:repeat(3,minmax(230px,1fr));gap:12px;align-items:start;overflow-x:auto;padding-bottom:8px}
.k-column{background:color-mix(in srgb,var(--card) 55%,transparent);border:1px solid var(--line);border-radius:var(--radius);padding:10px;display:flex;flex-direction:column;gap:9px;min-height:300px;transition:.15s}
.k-column.drag-over{border-color:var(--accent);background:var(--accent-tint)}
.k-head{display:flex;align-items:center;justify-content:space-between;padding:2px 4px}
.k-head h2{font-size:13.5px;font-weight:650;display:flex;align-items:center;gap:7px}
.k-dot{width:8px;height:8px;border-radius:50%;background:var(--accent);opacity:.85}
.k-column:nth-child(2) .k-dot{background:#d97706}
.k-column:nth-child(3) .k-dot{background:#16a34a}
.k-count{font-size:11.5px;color:var(--ink-3);background:color-mix(in srgb,var(--ink) 7%,transparent);border-radius:999px;padding:1px 8px;font-weight:600}
.k-cards{display:flex;flex-direction:column;gap:8px;min-height:40px}
.kanban-card{background:var(--card);border:1px solid var(--line);border-radius:calc(var(--radius-sm) + 2px);padding:10px 11px;box-shadow:0 1px 2px rgba(0,0,0,.04);cursor:grab;transition:.12s}
.kanban-card:hover{border-color:color-mix(in srgb,var(--ink) 25%,transparent);box-shadow:0 4px 12px -8px rgba(0,0,0,.25)}
.kanban-card.dragging{opacity:.4}
.kc-text{font-size:13.5px;line-height:1.45;word-break:break-word}
.kc-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:7px}
.kc-tag{font-size:11px;font-weight:600;color:var(--accent);background:var(--accent-tint);border-radius:999px;padding:1px 8px}
.kc-actions{display:flex;gap:2px;margin-left:auto}
.kc-btn{border:0;background:transparent;color:var(--ink-3);width:22px;height:22px;border-radius:6px;font-size:13px;line-height:1;display:grid;place-items:center;padding:0}
.kc-btn:hover{background:var(--accent-tint);color:var(--ink)}
.kc-btn.del:hover{color:#d33f3f}
.k-add{display:flex;flex-direction:column;gap:6px;margin-top:auto}
.k-add .row{gap:6px}
.k-add .input{padding:7px 9px;font-size:12.5px}
.k-add .btn{padding:0 10px;height:32px}
.k-empty{padding:14px 6px;text-align:center;color:var(--ink-3);font-size:12px;border:1px dashed var(--line);border-radius:var(--radius-sm)}
@media (max-width:760px){
  .board{grid-template-columns:repeat(3,minmax(236px,1fr));padding-bottom:10px;scroll-snap-type:x mandatory}
  .k-column{scroll-snap-align:center}
}
`;

  const js = `
${preludeJs(spec, Object.assign({}, ctx, { strings }), `const HAS_SEARCH = ${!!f.search};
const HAS_TAGS = ${!!f.tags};
const SEED = ${!!f.seed};
`)}
let data = loadData();
let query = '';
let dragState = null;

function emptyBoard(){
  return { columns: [
    { id: 'todo', title: STR.colTodo, cards: [] },
    { id: 'doing', title: STR.colDoing, cards: [] },
    { id: 'done', title: STR.colDone, cards: [] }
  ] };
}
function makeSeed(){
  const b = emptyBoard();
  b.columns[0].cards = [
    { id: uid(), text: STR.seedT1, tag: STR.seedTag1 },
    { id: uid(), text: STR.seedT2, tag: STR.seedTag3 }
  ];
  b.columns[1].cards = [
    { id: uid(), text: STR.seedT3, tag: STR.seedTag2 }
  ];
  b.columns[2].cards = [
    { id: uid(), text: STR.seedT4, tag: STR.seedTag3 },
    { id: uid(), text: STR.seedT5, tag: STR.seedTag2 }
  ];
  return b;
}
function ensureData(){
  if(!data || !Array.isArray(data.columns) || data.columns.length !== 3){
    data = SEED ? makeSeed() : emptyBoard();
  }
}
ensureData();

function findCard(cardId){
  for(let c = 0; c < data.columns.length; c++){
    const col = data.columns[c];
    const idx = col.cards.findIndex(function(x){ return x.id === cardId; });
    if(idx !== -1) return { col: col, colIndex: c, idx: idx, card: col.cards[idx] };
  }
  return null;
}
function matches(text, tag){
  const q = query.trim().toLowerCase();
  if(!q) return true;
  return (String(text) + ' ' + String(tag || '')).toLowerCase().indexOf(q) !== -1;
}
function render(){
  ensureData();
  const board = $('#board');
  const q = query.trim();
  let anyMatch = !q;
  let html = '';
  data.columns.forEach(function(col, ci){
    const cards = col.cards.filter(function(cd){ return matches(cd.text, cd.tag); });
    if(cards.length) anyMatch = true;
    html += '<section class="k-column" data-col="' + col.id + '">' +
      '<div class="k-head"><h2><span class="k-dot"></span>' + esc(col.title) + '</h2><span class="k-count">' + cards.length + '</span></div>' +
      '<div class="k-cards">' +
      (cards.length ? cards.map(function(cd){
        return '<article class="kanban-card" draggable="true" data-id="' + cd.id + '" data-col="' + col.id + '">' +
          '<div class="kc-text">' + esc(cd.text) + '</div>' +
          '<div class="kc-foot">' +
            (HAS_TAGS && cd.tag ? '<span class="kc-tag"># ' + esc(cd.tag) + '</span>' : '<span></span>') +
            '<div class="kc-actions">' +
              (ci > 0 ? '<button type="button" class="kc-btn" data-act="left" title="←" aria-label="move left">←</button>' : '') +
              (ci < data.columns.length - 1 ? '<button type="button" class="kc-btn" data-act="right" title="→" aria-label="move right">→</button>' : '') +
              '<button type="button" class="kc-btn del" data-act="del" title="' + esc(STR.deleteTitle) + '" aria-label="' + esc(STR.deleteTitle) + '">×</button>' +
            '</div>' +
          '</div>' +
        '</article>';
      }).join('') : '<div class="k-empty">' + esc(q ? STR.noMatch : STR.emptyCol) + '</div>') +
      '</div>' +
      '<form class="k-add" data-col="' + col.id + '" autocomplete="off">' +
        '<input class="input k-add-text" placeholder="' + esc(STR.addPh) + '" maxlength="120" aria-label="' + esc(STR.addPh) + '">' +
        (HAS_TAGS ? '<div class="row"><input class="input k-add-tag" placeholder="' + esc(STR.tagPh) + '" maxlength="16" aria-label="' + esc(STR.tagPh) + '"><button type="submit" class="btn primary">+</button></div>'
                  : '<div class="row"><button type="submit" class="btn primary grow">+ ' + esc(STR.addPh) + '</button></div>') +
      '</form>' +
    '</section>';
  });
  board.innerHTML = html;
}

$('#board').addEventListener('submit', function(e){
  const form = e.target.closest('.k-add');
  if(!form) return;
  e.preventDefault();
  const colId = form.getAttribute('data-col');
  const col = data.columns.find(function(c){ return c.id === colId; });
  if(!col) return;
  const textEl = form.querySelector('.k-add-text');
  const tagEl = form.querySelector('.k-add-tag');
  const text = textEl.value.trim();
  if(!text){ textEl.focus(); return; }
  col.cards.push({ id: uid(), text: text, tag: tagEl ? tagEl.value.trim() : '' });
  saveData(data);
  render();
  const newInput = $('#board .k-add[data-col="' + colId + '"] .k-add-text');
  if(newInput) newInput.focus();
});
$('#board').addEventListener('click', function(e){
  const btn = e.target.closest('[data-act]');
  if(!btn) return;
  const cardEl = btn.closest('.kanban-card');
  if(!cardEl) return;
  const cardId = cardEl.getAttribute('data-id');
  const found = findCard(cardId);
  if(!found) return;
  const act = btn.getAttribute('data-act');
  if(act === 'del'){
    found.col.cards.splice(found.idx, 1);
  } else if(act === 'left' || act === 'right'){
    const targetIndex = found.colIndex + (act === 'left' ? -1 : 1);
    if(targetIndex < 0 || targetIndex >= data.columns.length) return;
    found.col.cards.splice(found.idx, 1);
    data.columns[targetIndex].cards.push(found.card);
  }
  saveData(data);
  render();
});
$('#board').addEventListener('dragstart', function(e){
  const card = e.target.closest('.kanban-card');
  if(!card) return;
  dragState = { id: card.getAttribute('data-id') };
  card.classList.add('dragging');
  try{ e.dataTransfer.setData('text/plain', dragState.id); e.dataTransfer.effectAllowed = 'move'; }catch(err){}
});
$('#board').addEventListener('dragend', function(e){
  const card = e.target.closest('.kanban-card');
  if(card) card.classList.remove('dragging');
  $all('.k-column').forEach(function(c){ c.classList.remove('drag-over'); });
});
$('#board').addEventListener('dragover', function(e){
  const col = e.target.closest('.k-column');
  if(!col || !dragState) return;
  e.preventDefault();
  col.classList.add('drag-over');
});
$('#board').addEventListener('dragleave', function(e){
  const col = e.target.closest('.k-column');
  if(col) col.classList.remove('drag-over');
});
$('#board').addEventListener('drop', function(e){
  const col = e.target.closest('.k-column');
  if(!col) return;
  e.preventDefault();
  col.classList.remove('drag-over');
  if(!dragState) return;
  const findResult = findCard(dragState.id);
  if(!findResult) return;
  const targetColId = col.getAttribute('data-col');
  const targetCol = data.columns.find(function(c){ return c.id === targetColId; });
  if(!targetCol) return;
  const card = findResult.card;
  findResult.col.cards.splice(findResult.idx, 1);
  const targetCardEl = e.target.closest('.kanban-card');
  if(targetCardEl && targetCardEl.getAttribute('data-id') !== card.id){
    const targetId = targetCardEl.getAttribute('data-id');
    const insertAt = targetCol.cards.findIndex(function(x){ return x.id === targetId; });
    if(insertAt === -1) targetCol.cards.push(card); else targetCol.cards.splice(insertAt, 0, card);
  } else {
    targetCol.cards.push(card);
  }
  dragState = null;
  saveData(data);
  render();
});
if(HAS_SEARCH){
  const s = $('#search');
  if(s) s.addEventListener('input', function(){ query = s.value; render(); });
}

initChrome(function(){
  data = SEED ? makeSeed() : emptyBoard();
  saveData(data);
  query = '';
  if(HAS_SEARCH && $('#search')) $('#search').value = '';
  render();
});
render();
`;

  return { body, css: css + appFootCss(), js };
}
