import { shell, preludeJs, tx, appFootCss } from './common.js';

export const meta = {
  id: 'habit',
  mark: '◈',
  title: { zh: '习惯打卡', en: 'Habit Tracker' },
  tagline: { zh: '每天一小步，看得见的坚持', en: 'Small daily steps, visible streaks' },
  color: '#16a34a',
  defaults: { stats: true, seed: true },
};

export function build(spec, ctx) {
  const lang = ctx.lang;
  const f = spec.features || {};
  const T = (z, e) => tx(lang, z, e);

  const strings = {
    addPh: T('新增一个习惯，例如：喝八杯水', 'Add a habit, e.g. drink 8 glasses'),
    emojiPh: '🌱',
    add: T('添加', 'Add'),
    total: T('习惯总数', 'Habits'),
    today: T('今日完成', 'Done today'),
    best: T('最佳连续', 'Best streak'),
    streakUnit: T('天连续', 'day streak'),
    todayLabel: T('今天', 'Today'),
    deleteTitle: T('删除习惯', 'Delete habit'),
    deleteConfirm: T('确定删除这个习惯及其打卡记录吗？', 'Delete this habit and its history?'),
    seedName1: T('喝八杯水', 'Drink 8 glasses'),
    seedName2: T('阅读 20 分钟', 'Read 20 minutes'),
    seedName3: T('晚间拉伸', 'Evening stretch'),
    emptyTitle: T('还没有习惯', 'No habits yet'),
    emptySub: T('添加第一个想坚持的小习惯吧', 'Add the first habit you want to keep'),
    note: T('点击日期格子打卡或取消', 'Click a day cell to check in or undo'),
  };

  const body = `
<section class="hero-stats" id="stats"></section>

<section class="card composer-card">
  <form id="add-form" class="add-form" autocomplete="off">
    <input id="new-emoji" class="input emoji-input" value="🌱" maxlength="2" aria-label="${T('图标', 'Emoji')}">
    <input id="new-name" class="input" placeholder="${strings.addPh}" maxlength="40" aria-label="${strings.addPh}">
    <button type="submit" class="btn primary">+ ${strings.add}</button>
  </form>
</section>

<section class="card habits-card">
  <div class="habits-head">
    <span class="hh-name">${T('习惯', 'Habit')}</span>
    <div class="week-head" id="week-head"></div>
    <span></span>
  </div>
  <div id="habit-list" class="habit-list"></div>
  <div id="empty" class="empty" hidden>
    <strong>${strings.emptyTitle}</strong>
    <span>${strings.emptySub}</span>
  </div>
  <div class="habits-foot">${strings.note}</div>
</section>
`;

  const css = `
.hero-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}
.stat{padding:15px 17px}
.stat .k{font-size:12px;color:var(--ink-3);font-weight:600}
.stat .v{font-family:var(--font-head);font-size:26px;font-weight:680;margin-top:1px;line-height:1.15}
.composer-card{padding:12px;margin-bottom:16px}
.add-form{display:flex;gap:8px;flex-wrap:wrap}
.add-form .emoji-input{flex:0 0 64px;text-align:center;font-size:18px;padding:8px 6px}
.add-form .input:not(.emoji-input){flex:1 1 200px}
.habits-card{overflow-x:auto}
.habits-head,.habit-row{display:grid;grid-template-columns:minmax(160px,1fr) repeat(7,36px) 34px;gap:6px;align-items:center;min-width:480px}
.habits-head{padding:11px 16px;border-bottom:1px solid var(--line);font-size:11.5px;color:var(--ink-3);font-weight:600}
.week-head{display:contents}
.week-head span{text-align:center}
.habit-row{padding:11px 16px;border-bottom:1px solid var(--line)}
.habit-row:last-of-type{border-bottom:0}
.h-name{display:flex;align-items:center;gap:10px;min-width:0}
.h-emoji{width:34px;height:34px;flex:0 0 auto;border-radius:11px;background:var(--accent-tint);display:grid;place-items:center;font-size:17px}
.h-title{font-size:13.5px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.h-streak{font-size:11.5px;color:var(--ink-3);margin-top:1px}
.h-streak b{color:var(--accent);font-weight:650}
.day-cell{width:36px;height:36px;border-radius:10px;border:1px solid var(--line);background:transparent;display:grid;place-items:center;font-size:11px;color:var(--ink-3);padding:0;transition:.12s;margin:0 auto}
.day-cell:hover{border-color:var(--accent);color:var(--ink)}
.day-cell.on{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-weight:650}
.day-cell.today{border-width:1.5px;border-color:var(--accent)}
.day-cell.today.on{box-shadow:0 0 0 3px var(--accent-soft)}
.h-del{border:0;background:transparent;color:var(--ink-3);font-size:16px;line-height:1;opacity:.5;padding:4px;border-radius:8px}
.habit-row:hover .h-del{opacity:1;color:#d33f3f}
.habits-foot{padding:10px 16px;border-top:1px solid var(--line);font-size:12px;color:var(--ink-3)}
@media (max-width:640px){ .hero-stats{grid-template-columns:1fr 1fr} .stat:last-child{grid-column:1/-1} }
`;

  const js = `
${preludeJs(spec, Object.assign({}, ctx, { strings }), `const SEED = ${!!f.seed};
`)}
const WEEK_ZH = ['日','一','二','三','四','五','六'];
const WEEK_EN = ['S','M','T','W','T','F','S'];

function makeSeed(){
  const h = { habits: [] };
  function addHabit(name, emoji, offsets){
    const log = {};
    offsets.forEach(function(off){ log[isoDate(dayShift(-off))] = true; });
    h.habits.push({ id: uid(), name: name, emoji: emoji, log: log });
  }
  addHabit(STR.seedName1, '💧', [0, 1, 2, 3, 4]);
  addHabit(STR.seedName2, '📖', [1, 2, 4, 6]);
  addHabit(STR.seedName3, '🧘', [0]);
  return h;
}
let data = loadData();
function ensureData(){
  if(!data || !Array.isArray(data.habits)) data = SEED ? makeSeed() : { habits: [] };
}
ensureData();

function last7(){
  const out = [];
  for(let i = 6; i >= 0; i--){
    const d = dayShift(-i);
    out.push({ iso: isoDate(d), dow: d.getDay(), isToday: i === 0 });
  }
  return out;
}
function streakOf(habit){
  const log = habit.log || {};
  let cur = 0;
  let d = new Date();
  if(!log[isoDate(d)]) d.setDate(d.getDate() - 1);
  while(log[isoDate(d)]){ cur++; d.setDate(d.getDate() - 1); }
  let best = 0;
  const dates = Object.keys(log).filter(function(k){ return log[k]; }).sort();
  let run = 0, prev = null;
  dates.forEach(function(iso){
    if(prev){
      const p = new Date(prev + 'T00:00:00');
      p.setDate(p.getDate() + 1);
      if(isoDate(p) === iso) run++; else run = 1;
    } else run = 1;
    if(run > best) best = run;
    prev = iso;
  });
  return { cur: cur, best: Math.max(best, cur) };
}
function renderStats(){
  const el = $('#stats');
  if(!el) return;
  const total = data.habits.length;
  const todayIso = isoDate(new Date());
  const doneToday = data.habits.filter(function(h){ return h.log && h.log[todayIso]; }).length;
  let best = 0;
  data.habits.forEach(function(h){ const s = streakOf(h); if(s.best > best) best = s.best; });
  el.innerHTML =
    '<div class="card stat"><div class="k">' + esc(STR.total) + '</div><div class="v">' + total + '</div></div>' +
    '<div class="card stat"><div class="k">' + esc(STR.today) + '</div><div class="v">' + doneToday + ' / ' + total + '</div></div>' +
    '<div class="card stat"><div class="k">' + esc(STR.best) + '</div><div class="v">' + best + ' <span style="font-size:13px;font-weight:500;color:var(--ink-3)">' + esc(STR.streakUnit) + '</span></div></div>';
}
function renderWeekHead(){
  const el = $('#week-head');
  if(!el) return;
  const days = last7();
  el.innerHTML = days.map(function(d){
    const label = LANG === 'zh' ? '周' + WEEK_ZH[d.dow] : WEEK_EN[d.dow];
    return '<span>' + label + '</span>';
  }).join('');
}
function renderList(){
  const list = $('#habit-list');
  const days = last7();
  const empty = $('#empty');
  if(!data.habits.length){
    list.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  list.innerHTML = data.habits.map(function(h){
    const st = streakOf(h);
    const cells = days.map(function(d){
      const on = !!(h.log && h.log[d.iso]);
      return '<button type="button" class="day-cell' + (on ? ' on' : '') + (d.isToday ? ' today' : '') + '" data-act="toggle" data-date="' + d.iso + '" title="' + esc(d.iso) + '" aria-label="' + esc(d.iso) + '">' + (on ? '✓' : d.iso.slice(8)) + '</button>';
    }).join('');
    return '<div class="habit-row" data-id="' + h.id + '">' +
      '<div class="h-name"><div class="h-emoji">' + esc(h.emoji || '🎯') + '</div><div class="grow"><div class="h-title">' + esc(h.name) + '</div><div class="h-streak"><b>' + st.cur + '</b> ' + esc(STR.streakUnit) + '</div></div></div>' +
      cells +
      '<button type="button" class="h-del" data-act="delete" aria-label="' + esc(STR.deleteTitle) + '">×</button>' +
    '</div>';
  }).join('');
}
function render(){
  ensureData();
  renderStats();
  renderWeekHead();
  renderList();
}

$('#add-form').addEventListener('submit', function(e){
  e.preventDefault();
  const nameEl = $('#new-name');
  const name = nameEl.value.trim();
  if(!name){ nameEl.focus(); return; }
  const emoji = ($('#new-emoji').value || '').trim() || '🎯';
  data.habits.push({ id: uid(), name: name, emoji: emoji, log: {} });
  saveData(data);
  nameEl.value = '';
  $('#new-emoji').value = '🌱';
  render();
  nameEl.focus();
});
$('#habit-list').addEventListener('click', function(e){
  const row = e.target.closest('.habit-row');
  if(!row) return;
  const id = row.getAttribute('data-id');
  const habit = data.habits.find(function(h){ return h.id === id; });
  if(!habit) return;
  const act = e.target.closest('[data-act]');
  if(!act) return;
  if(act.getAttribute('data-act') === 'toggle'){
    const date = act.getAttribute('data-date');
    if(!habit.log) habit.log = {};
    if(habit.log[date]) delete habit.log[date]; else habit.log[date] = true;
    saveData(data);
    render();
  } else if(act.getAttribute('data-act') === 'delete'){
    if(!window.confirm(STR.deleteConfirm)) return;
    data.habits = data.habits.filter(function(h){ return h.id !== id; });
    saveData(data);
    render();
  }
});

initChrome(function(){
  data = SEED ? makeSeed() : { habits: [] };
  saveData(data);
  render();
});
render();
`;

  return { body, css: css + appFootCss(), js };
}
