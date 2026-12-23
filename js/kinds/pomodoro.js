import { shell, preludeJs, tx, appFootCss } from './common.js';

export const meta = {
  id: 'pomodoro',
  mark: '◐',
  title: { zh: '番茄专注', en: 'Focus Timer' },
  tagline: { zh: '一次只做一件事，二十五分钟刚刚好', en: 'One thing at a time, twenty-five minutes at a time' },
  color: '#dc2626',
  defaults: { stats: true, seed: true },
};

export function build(spec, ctx) {
  const lang = ctx.lang;
  const f = spec.features || {};
  const T = (z, e) => tx(lang, z, e);

  const strings = {
    focus: T('专注', 'Focus'),
    rest: T('休息', 'Break'),
    start: T('开始', 'Start'),
    pause: T('暂停', 'Pause'),
    reset: T('重置', 'Reset'),
    skip: T('跳过', 'Skip'),
    focusLabel: T('专注时间', 'Focus session'),
    restLabel: T('休息时间', 'Short break'),
    settings: T('时长设置', 'Durations'),
    workMin: T('专注（分钟）', 'Focus (min)'),
    shortMin: T('休息（分钟）', 'Break (min)'),
    todaySessions: T('今日专注次数', 'Sessions today'),
    todayMinutes: T('今日专注分钟', 'Minutes today'),
    allSessions: T('累计完成', 'All-time sessions'),
    doneToast: T('一个番茄完成，休息一下吧', 'Focus session complete — take a break'),
    restDoneToast: T('休息结束，准备开始下一个番茄', 'Break is over — ready for the next one'),
    tip: T('保持专注，直到计时结束', 'Stay with one thing until the timer ends'),
    sessionUnit: T('次', 'sessions'),
    minuteUnit: T('分钟', 'min'),
  };

  const body = `
<section class="timer-grid">
  <div class="card timer-card">
    <div class="mode-row"><span id="mode-pill" class="chip accent">${strings.focusLabel}</span><span id="session-hint" class="muted"></span></div>
    <div class="ring-wrap">
      <svg class="ring" viewBox="0 0 240 240" aria-hidden="true">
        <circle class="ring-bg" cx="120" cy="120" r="104"></circle>
        <circle id="ring" class="ring-fg" cx="120" cy="120" r="104"></circle>
      </svg>
      <div class="ring-center">
        <div id="time-label" class="time-label">25:00</div>
        <div id="mode-label" class="mode-label">${strings.focus}</div>
      </div>
    </div>
    <div class="controls">
      <button id="start-btn" class="btn primary big" type="button">${strings.start}</button>
      <button id="reset-btn" class="btn" type="button" disabled>${strings.reset}</button>
      <button id="skip-btn" class="btn ghost" type="button">${strings.skip}</button>
    </div>
    <p class="timer-tip">${strings.tip}</p>
  </div>

  <aside class="timer-side">
    <section class="card side-card">
      <h2>${strings.settings}</h2>
      <div class="duration-grid">
        <label class="field">${strings.workMin}
          <input id="set-work" class="input" type="number" min="1" max="120" value="25">
        </label>
        <label class="field">${strings.shortMin}
          <input id="set-short" class="input" type="number" min="1" max="60" value="5">
        </label>
      </div>
    </section>
    <section class="stat-stack" id="stats"></section>
  </aside>
</section>
`;

  const css = `
.timer-grid{display:grid;grid-template-columns:1.25fr .75fr;gap:14px;align-items:start}
.timer-card{padding:22px 22px 20px;display:flex;flex-direction:column;align-items:center;gap:16px}
.mode-row{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px}
.ring-wrap{position:relative;width:min(280px,70vw);aspect-ratio:1}
.ring{width:100%;height:100%;transform:rotate(-90deg)}
.ring circle{fill:none;stroke-width:10;stroke-linecap:round}
.ring-bg{stroke:color-mix(in srgb,var(--ink) 8%,transparent)}
.ring-fg{stroke:var(--accent);stroke-dasharray:653.45;stroke-dashoffset:0;transition:stroke-dashoffset .25s linear}
.ring-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
.time-label{font-family:var(--font-head);font-size:56px;font-weight:650;letter-spacing:-.02em;line-height:1;font-variant-numeric:tabular-nums}
.mode-label{font-size:12.5px;color:var(--ink-3);font-weight:600;letter-spacing:.06em}
.controls{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.btn.big{padding:11px 30px;border-radius:999px;font-size:14.5px}
.timer-tip{color:var(--ink-3);font-size:12px;margin:0}
.timer-side{display:flex;flex-direction:column;gap:12px}
.side-card{padding:16px 18px}
.side-card h2{font-size:15px;margin-bottom:12px}
.duration-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.stat-stack{display:flex;flex-direction:column;gap:10px}
.stat{padding:14px 16px}
.stat .k{font-size:12px;color:var(--ink-3);font-weight:600}
.stat .v{font-family:var(--font-head);font-size:24px;font-weight:680;margin-top:1px}
.stat .v small{font-size:12px;font-weight:500;color:var(--ink-3);font-family:var(--font-body)}
@media (max-width:760px){
  .timer-grid{grid-template-columns:1fr}
  .time-label{font-size:48px}
}
`;

  const js = `
${preludeJs(spec, Object.assign({}, ctx, { strings }), `const SEED = ${!!f.seed};
`)}
const CIRC = 2 * Math.PI * 104;
let data = loadData();
function makeSeed(){
  const now = Date.now();
  return {
    settings: { work: 25, short: 5 },
    sessions: [
      { id: uid(), minutes: 25, ts: now - 5400000 },
      { id: uid(), minutes: 25, ts: now - 2400000 }
    ]
  };
}
function ensureData(){
  if(!data || !data.settings) data = SEED ? makeSeed() : { settings: { work: 25, short: 5 }, sessions: [] };
  if(!data.settings.work || data.settings.work < 1) data.settings.work = 25;
  if(!data.settings.short || data.settings.short < 1) data.settings.short = 5;
  if(!Array.isArray(data.sessions)) data.sessions = [];
}
ensureData();

let mode = 'focus';
let running = false;
let remaining = data.settings.work * 60;
let endAt = 0;
let ticker = null;

function durationSec(){
  return (mode === 'focus' ? data.settings.work : data.settings.short) * 60;
}
function fmt(sec){
  const s = Math.max(0, Math.ceil(sec));
  return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
}
function renderTimer(){
  const total = durationSec();
  const frac = total > 0 ? Math.max(0, remaining / total) : 0;
  $('#time-label').textContent = fmt(remaining);
  $('#mode-label').textContent = mode === 'focus' ? STR.focus : STR.rest;
  const pill = $('#mode-pill');
  pill.textContent = mode === 'focus' ? STR.focusLabel : STR.restLabel;
  pill.className = 'chip ' + (mode === 'focus' ? 'accent' : 'ok');
  const ring = $('#ring');
  if(ring) ring.style.strokeDashoffset = String(CIRC * (1 - frac));
  const startBtn = $('#start-btn');
  startBtn.textContent = running ? STR.pause : STR.start;
  $('#reset-btn').disabled = running || remaining === total;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayCount = data.sessions.filter(function(s){ return s.ts >= todayStart.getTime(); }).length;
  $('#session-hint').textContent = (LANG === 'zh' ? '今日第 ' : 'Session ') + (todayCount + (running && mode === 'focus' ? 1 : 0)) + (LANG === 'zh' ? ' 个番茄' : '');
}
function renderSettings(){
  const w = $('#set-work');
  const s = $('#set-short');
  if(w) w.value = data.settings.work;
  if(s) s.value = data.settings.short;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const today = data.sessions.filter(function(x){ return x.ts >= todayStart.getTime(); });
  const todayMin = today.reduce(function(sum, x){ return sum + (Number(x.minutes) || 0); }, 0);
  const el = $('#stats');
  if(el){
    el.innerHTML =
      '<div class="card stat"><div class="k">' + esc(STR.todaySessions) + '</div><div class="v">' + today.length + ' <small>' + esc(STR.sessionUnit) + '</small></div></div>' +
      '<div class="card stat"><div class="k">' + esc(STR.todayMinutes) + '</div><div class="v">' + todayMin + ' <small>' + esc(STR.minuteUnit) + '</small></div></div>' +
      '<div class="card stat"><div class="k">' + esc(STR.allSessions) + '</div><div class="v">' + data.sessions.length + ' <small>' + esc(STR.sessionUnit) + '</small></div></div>';
  }
}
function render(){ renderTimer(); renderSettings(); }

function stopTicker(){
  if(ticker){ clearInterval(ticker); ticker = null; }
}
function beep(){
  try{
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if(!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  }catch(e){}
}
function switchMode(next){
  stopTicker();
  running = false;
  mode = next;
  remaining = durationSec();
  render();
}
function complete(){
  stopTicker();
  running = false;
  beep();
  if(mode === 'focus'){
    data.sessions.push({ id: uid(), minutes: data.settings.work, ts: Date.now() });
    saveData(data);
    showToast(STR.doneToast);
    mode = 'break';
  } else {
    showToast(STR.restDoneToast);
    mode = 'focus';
  }
  remaining = durationSec();
  render();
}
function startTimer(){
  if(running){ pauseTimer(); return; }
  if(remaining <= 0) remaining = durationSec();
  running = true;
  endAt = Date.now() + remaining * 1000;
  stopTicker();
  ticker = setInterval(function(){
    remaining = Math.max(0, (endAt - Date.now()) / 1000);
    if(remaining <= 0){ complete(); return; }
    renderTimer();
  }, 200);
  renderTimer();
}
function pauseTimer(){
  if(!running) return;
  remaining = Math.max(0, (endAt - Date.now()) / 1000);
  running = false;
  stopTicker();
  renderTimer();
}

$('#start-btn').addEventListener('click', startTimer);
$('#reset-btn').addEventListener('click', function(){
  stopTicker();
  running = false;
  remaining = durationSec();
  renderTimer();
});
$('#skip-btn').addEventListener('click', function(){
  switchMode(mode === 'focus' ? 'break' : 'focus');
});
function bindDuration(id, key){
  const el = $(id);
  if(!el) return;
  el.addEventListener('change', function(){
    let v = parseInt(el.value, 10);
    if(!Number.isFinite(v) || v < 1) v = key === 'work' ? 25 : 5;
    v = Math.min(v, key === 'work' ? 120 : 60);
    data.settings[key] = v;
    el.value = v;
    saveData(data);
    if(!running && mode === (key === 'work' ? 'focus' : 'break')){
      remaining = durationSec();
    }
    render();
  });
}
bindDuration('#set-work', 'work');
bindDuration('#set-short', 'short');

initChrome(function(){
  data = SEED ? makeSeed() : { settings: { work: 25, short: 5 }, sessions: [] };
  saveData(data);
  stopTicker();
  running = false;
  mode = 'focus';
  remaining = durationSec();
  render();
});
render();
`;

  return { body, css: css + appFootCss(), js };
}
