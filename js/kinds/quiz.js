import { shell, preludeJs, tx, appFootCss } from './common.js';

export const meta = {
  id: 'quiz',
  mark: '?',
  title: { zh: '闪卡测验', en: 'Flashcards' },
  tagline: { zh: '翻一翻，记得更牢', en: 'Flip, recall, remember' },
  color: '#7c5cff',
  defaults: { stats: true, seed: true },
};

export function build(spec, ctx) {
  const lang = ctx.lang;
  const f = spec.features || {};
  const T = (z, e) => tx(lang, z, e);

  const strings = {
    question: T('问题', 'Question'),
    answer: T('答案', 'Answer'),
    tapHint: T('点击卡片翻转', 'Click the card to flip'),
    prev: T('上一张', 'Previous'),
    next: T('下一张', 'Next'),
    review: T('需要复习', 'Review again'),
    known: T('已掌握', 'Got it'),
    shuffle: T('打乱顺序', 'Shuffle'),
    mastered: T('已掌握', 'Mastered'),
    total: T('卡片总数', 'Total cards'),
    remaining: T('待复习', 'To review'),
    cardOf: T('第', 'Card'),
    manage: T('管理卡片', 'Manage cards'),
    addQ: T('输入问题…', 'Question…'),
    addA: T('输入答案…', 'Answer…'),
    addBtn: T('添加卡片', 'Add card'),
    delConfirm: T('确定删除这张卡片吗？', 'Delete this card?'),
    emptyTitle: T('还没有卡片', 'No cards yet'),
    emptySub: T('在下面添加第一张闪卡吧', 'Add your first card below'),
    seedQ1: T('什么是 Atoms Lab？', 'What is Atoms Lab?'),
    seedA1: T('一个用自然语言描述想法、由智能体生成可运行网页应用的工具。', 'A tool that turns a plain-language idea into a working web app with an agent.'),
    seedQ2: T('生成应用里的数据保存在哪里？', 'Where does the generated app store its data?'),
    seedA2: T('浏览器本地存储（localStorage），刷新或重新打开都还在。', 'In the browser’s local storage — it survives reloads and reopening.'),
    seedQ3: T('如何修改已经生成的应用？', 'How do you change an app after it is generated?'),
    seedA3: T('直接说出修改要求，例如“加搜索”“换成暗色主题”，智能体会生成新版本。', 'Just describe the change — e.g. “add search” or “make it dark” — and a new version is created.'),
    seedQ4: T('为什么这个 Demo 不需要后端？', 'Why does this demo need no backend?'),
    seedA4: T('生成、版本记录与分享链接都在浏览器完成，所以可以直接托管在静态页面服务上。', 'Generation, version history and share links all run in the browser, so it can be hosted statically.'),
    seedQ5: T('版本记录有什么用？', 'What is version history for?'),
    seedA5: T('每次修改都会保存为一个版本，可以随时切回任意历史版本。', 'Every change is saved as a version you can switch back to at any time.'),
  };

  const body = `
<section class="hero-stats" id="stats"></section>

<section class="quiz-toolbar">
  <span id="card-counter" class="muted"></span>
  <button id="shuffle-btn" class="btn sm" type="button">⤮ ${strings.shuffle}</button>
</section>

<div id="quiz-empty" class="card empty" hidden>
  <strong>${strings.emptyTitle}</strong><span>${strings.emptySub}</span>
</div>

<section id="quiz-area">
  <div class="flash-stage">
    <div id="flashcard" class="flashcard card" role="button" tabindex="0" aria-label="${strings.tapHint}">
      <div class="flash-inner">
        <div class="face front">
          <span class="face-label">${strings.question}</span>
          <div id="q-text" class="face-text"></div>
          <span class="flip-hint">${strings.tapHint}</span>
        </div>
        <div class="face back">
          <span class="face-label">${strings.answer}</span>
          <div id="a-text" class="face-text"></div>
          <span class="flip-hint">${strings.tapHint}</span>
        </div>
      </div>
    </div>
  </div>
  <div class="quiz-controls">
    <button id="prev-btn" class="btn icon" type="button" aria-label="${strings.prev}" title="${strings.prev}">←</button>
    <button id="review-btn" class="btn" type="button">↺ ${strings.review}</button>
    <button id="known-btn" class="btn primary" type="button">✓ ${strings.known}</button>
    <button id="next-btn" class="btn icon" type="button" aria-label="${strings.next}" title="${strings.next}">→</button>
  </div>
</section>

<details class="card manage-card">
  <summary>${strings.manage} <span id="manage-count" class="muted"></span></summary>
  <form id="add-form" class="manage-form" autocomplete="off">
    <input id="new-q" class="input" placeholder="${strings.addQ}" maxlength="140" aria-label="${strings.addQ}">
    <input id="new-a" class="input" placeholder="${strings.addA}" maxlength="240" aria-label="${strings.addA}">
    <button type="submit" class="btn primary">+ ${strings.addBtn}</button>
  </form>
  <ul id="manage-list" class="manage-list"></ul>
</details>
`;

  const css = `
.hero-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}
.stat{padding:15px 17px}
.stat .k{font-size:12px;color:var(--ink-3);font-weight:600}
.stat .v{font-family:var(--font-head);font-size:26px;font-weight:680;margin-top:1px;line-height:1.15}
.quiz-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 2px 12px}
.flash-stage{perspective:1400px}
.flashcard{position:relative;width:100%;min-height:320px;cursor:pointer;outline:none;user-select:none}
.flashcard:focus-visible{box-shadow:0 0 0 3px var(--accent-soft)}
.flash-inner{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .5s cubic-bezier(.2,.7,.2,1)}
.flashcard.flipped .flash-inner{transform:rotateY(180deg)}
.face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:36px 30px;border-radius:var(--radius);background:var(--card);border:1px solid var(--line);box-shadow:var(--shadow)}
.face.back{transform:rotateY(180deg);background:color-mix(in srgb,var(--accent) 7%,var(--card))}
.face-label{font-size:11.5px;font-weight:700;letter-spacing:.1em;color:var(--accent);margin-bottom:14px}
.face-text{font-family:var(--font-head);font-size:clamp(18px,3vw,26px);line-height:1.4;font-weight:600;max-width:620px;word-break:break-word}
.face.back .face-text{font-family:var(--font-body);font-size:clamp(15px,2.2vw,19px);font-weight:500;line-height:1.65}
.flip-hint{position:absolute;bottom:16px;font-size:11.5px;color:var(--ink-3)}
.quiz-controls{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:14px;flex-wrap:wrap}
.quiz-controls .btn.icon{width:38px;height:38px;padding:0}
.manage-card{margin-top:18px;padding:0;overflow:hidden}
.manage-card summary{cursor:pointer;padding:13px 16px;font-size:13.5px;font-weight:650;list-style:none;display:flex;align-items:center;gap:8px}
.manage-card summary::-webkit-details-marker{display:none}
.manage-card summary::before{content:'▸';color:var(--ink-3);font-size:12px;transition:transform .15s}
.manage-card[open] summary::before{transform:rotate(90deg)}
.manage-form{display:grid;grid-template-columns:1fr 1.3fr auto;gap:8px;padding:12px 16px;border-top:1px solid var(--line)}
.manage-list{list-style:none;margin:0;padding:0 16px 10px}
.manage-item{display:flex;align-items:flex-start;gap:10px;padding:9px 0;border-top:1px solid var(--line);font-size:13px}
.manage-item .mi-q{font-weight:600}
.manage-item .mi-a{color:var(--ink-2);font-size:12.5px;margin-top:2px}
.manage-item .mi-del{border:0;background:transparent;color:var(--ink-3);font-size:16px;line-height:1;padding:2px 6px;border-radius:8px}
.manage-item .mi-del:hover{color:#d33f3f}
@media (max-width:640px){
  .hero-stats{grid-template-columns:1fr 1fr}
  .hero-stats .stat:last-child{grid-column:1/-1}
  .flashcard{min-height:280px}
  .manage-form{grid-template-columns:1fr}
  .quiz-controls .btn:not(.icon){flex:1 1 auto}
}
`;

  const js = `
${preludeJs(spec, Object.assign({}, ctx, { strings }), `const SEED = ${!!f.seed};
`)}
let data = loadData();
let idx = 0;
let flipped = false;

function makeSeed(){
  const c = function(q, a){ return { id: uid(), q: q, a: a, known: false }; };
  return { cards: [
    c(STR.seedQ1, STR.seedA1),
    c(STR.seedQ2, STR.seedA2),
    c(STR.seedQ3, STR.seedA3),
    c(STR.seedQ4, STR.seedA4),
    c(STR.seedQ5, STR.seedA5)
  ] };
}
function ensureData(){
  if(!data || !Array.isArray(data.cards)) data = SEED ? makeSeed() : { cards: [] };
}
ensureData();

function currentCard(){
  if(!data.cards.length) return null;
  if(idx >= data.cards.length) idx = 0;
  if(idx < 0) idx = data.cards.length - 1;
  return data.cards[idx];
}
function renderStats(){
  const el = $('#stats');
  if(!el) return;
  const total = data.cards.length;
  const known = data.cards.filter(function(c){ return c.known; }).length;
  const pct = total ? Math.round(known / total * 100) : 0;
  el.innerHTML =
    '<div class="card stat"><div class="k">' + esc(STR.mastered) + '</div><div class="v">' + known + ' / ' + total + '</div></div>' +
    '<div class="card stat"><div class="k">' + esc(STR.remaining) + '</div><div class="v">' + (total - known) + '</div></div>' +
    '<div class="card stat"><div class="k">' + esc(STR.total) + '</div><div class="v">' + pct + '%</div><div class="bar" style="height:6px;border-radius:99px;background:color-mix(in srgb,var(--ink) 8%,transparent);margin-top:9px;overflow:hidden"><i style="display:block;height:100%;width:' + pct + '%;background:var(--accent);border-radius:inherit"></i></div></div>';
}
function renderCard(){
  const card = currentCard();
  const area = $('#quiz-area');
  const empty = $('#quiz-empty');
  const counter = $('#card-counter');
  if(!card){
    area.hidden = true;
    empty.hidden = false;
    counter.textContent = '';
    return;
  }
  area.hidden = false;
  empty.hidden = true;
  $('#q-text').textContent = card.q;
  $('#a-text').textContent = card.a;
  const fc = $('#flashcard');
  fc.classList.toggle('flipped', flipped);
  counter.textContent = (LANG === 'zh' ? STR.cardOf + ' ' : STR.cardOf + ' ') + (idx + 1) + ' / ' + data.cards.length + ' · ' + (card.known ? '✓ ' + STR.mastered : STR.remaining);
  $('#manage-count').textContent = '(' + data.cards.length + ')';
}
function renderManage(){
  const list = $('#manage-list');
  if(!list) return;
  if(!data.cards.length){ list.innerHTML = ''; return; }
  list.innerHTML = data.cards.map(function(c, i){
    return '<li class="manage-item" data-id="' + c.id + '">' +
      '<div class="grow"><div class="mi-q">' + (i + 1) + '. ' + esc(c.q) + ' ' + (c.known ? '<span class="chip ok">✓</span>' : '') + '</div>' +
      '<div class="mi-a">' + esc(c.a) + '</div></div>' +
      '<button type="button" class="mi-del" data-del="' + c.id + '" aria-label="delete">×</button>' +
    '</li>';
  }).join('');
}
function render(){
  ensureData();
  renderStats();
  renderCard();
  renderManage();
}
function nextCard(delta){
  if(!data.cards.length) return;
  idx = (idx + delta + data.cards.length) % data.cards.length;
  flipped = false;
  renderCard();
}
function markAndNext(known){
  const card = currentCard();
  if(!card) return;
  card.known = known;
  saveData(data);
  const total = data.cards.length;
  let nextIdx = idx;
  for(let step = 1; step <= total; step++){
    const candidate = (idx + step) % total;
    if(!data.cards[candidate].known){ nextIdx = candidate; break; }
  }
  idx = nextIdx;
  flipped = false;
  render();
}

$('#flashcard').addEventListener('click', function(){
  if(!currentCard()) return;
  flipped = !flipped;
  $('#flashcard').classList.toggle('flipped', flipped);
});
$('#flashcard').addEventListener('keydown', function(e){
  if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); $('#flashcard').click(); }
  if(e.key === 'ArrowRight') nextCard(1);
  if(e.key === 'ArrowLeft') nextCard(-1);
});
$('#prev-btn').addEventListener('click', function(){ nextCard(-1); });
$('#next-btn').addEventListener('click', function(){ nextCard(1); });
$('#review-btn').addEventListener('click', function(){ markAndNext(false); });
$('#known-btn').addEventListener('click', function(){ markAndNext(true); });
$('#shuffle-btn').addEventListener('click', function(){
  for(let i = data.cards.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = data.cards[i]; data.cards[i] = data.cards[j]; data.cards[j] = tmp;
  }
  idx = 0;
  flipped = false;
  saveData(data);
  render();
  showToast(LANG === 'zh' ? '已打乱顺序' : 'Shuffled');
});
$('#add-form').addEventListener('submit', function(e){
  e.preventDefault();
  const qEl = $('#new-q');
  const aEl = $('#new-a');
  const q = qEl.value.trim();
  const a = aEl.value.trim();
  if(!q || !a){ (q ? aEl : qEl).focus(); return; }
  data.cards.push({ id: uid(), q: q, a: a, known: false });
  saveData(data);
  qEl.value = '';
  aEl.value = '';
  render();
  qEl.focus();
});
$('#manage-list').addEventListener('click', function(e){
  const btn = e.target.closest('[data-del]');
  if(!btn) return;
  if(!window.confirm(STR.delConfirm)) return;
  const id = btn.getAttribute('data-del');
  data.cards = data.cards.filter(function(c){ return c.id !== id; });
  if(idx >= data.cards.length) idx = 0;
  flipped = false;
  saveData(data);
  render();
});

initChrome(function(){
  data = SEED ? makeSeed() : { cards: [] };
  saveData(data);
  idx = 0; flipped = false;
  render();
});
render();
`;

  return { body, css: css + appFootCss(), js };
}
