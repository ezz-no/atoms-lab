import { escapeHtml } from '../util.js';
import { defaultThemeFor } from '../theme.js';

export function tx(lang, zh, en) {
  return lang === 'zh' ? zh : en;
}

export function shell(spec, ctx, { body, footer = '' }) {
  const lang = ctx.lang;
  const title = escapeHtml(ctx.title);
  const tagline = escapeHtml(ctx.tagline);
  const mark = ctx.mark || '◆';
  const defaultTheme = defaultThemeFor(spec);
  const inlineTheme = `(function(){try{var t=localStorage.getItem(${JSON.stringify(ctx.storageKey + ':theme')});if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;
  const resetTitle = tx(lang, '重置数据', 'Reset data');
  const themeTitle = tx(lang, '切换明暗主题', 'Toggle theme');
  return `<!doctype html>
<html lang="${lang === 'zh' ? 'zh-CN' : 'en'}" data-theme="${defaultTheme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${tagline}">
<script>${inlineTheme}</script>
<link rel="stylesheet" href="styles.css">
</head>
<body>
<div class="app-shell">
  <header class="topbar">
    <div class="brand">
      <div class="brand-mark">${mark}</div>
      <div>
        <h1>${title}</h1>
        <p>${tagline}</p>
      </div>
    </div>
    <div class="topbar-actions">
      <button id="data-reset-btn" class="icon-btn" type="button" title="${resetTitle}" aria-label="${resetTitle}">↺</button>
      <button id="theme-btn" class="icon-btn" type="button" title="${themeTitle}" aria-label="${themeTitle}">◐</button>
    </div>
  </header>
  <main>
${body}
  </main>
  <footer class="app-foot">
    ${footer}
    <span>${tx(lang, '由 Atoms Lab 生成', 'Built with Atoms Lab')}</span>
    <span class="dot">·</span>
    <span>${tx(lang, '数据保存在当前浏览器', 'Data saved in this browser')}</span>
  </footer>
</div>
<div id="toast" class="toast" role="status"></div>
<script src="app.js"></script>
</body>
</html>
`;
}

export function preludeJs(spec, ctx, extra = '') {
  const lang = ctx.lang;
  const defaultTheme = defaultThemeFor(spec);
  const strings = Object.assign({
    resetConfirm: tx(lang, '确定要清空当前数据并恢复初始状态吗？', 'Clear all data and restore the initial state?'),
    resetDone: tx(lang, '已重置数据', 'Data reset'),
    saved: tx(lang, '已保存', 'Saved'),
    deleted: tx(lang, '已删除', 'Deleted'),
    unknownDay: tx(lang, '—', '—'),
  }, ctx.strings || {});
  return `const STORAGE_KEY = ${JSON.stringify(ctx.storageKey)};
const DEFAULT_THEME = ${JSON.stringify(defaultTheme)};
const LANG = ${JSON.stringify(lang)};
const STR = ${JSON.stringify(strings)};

function loadData(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(raw) return JSON.parse(raw);
  }catch(e){}
  return null;
}
function saveData(data){
  try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); return true; }
  catch(e){ showToast('Storage is full'); return false; }
}
function uid(){ return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-10); }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
function $(sel, root){ return (root || document).querySelector(sel); }
function $all(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
let toastTimer = null;
function showToast(msg){
  const el = $('#toast');
  if(!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ el.classList.remove('show'); }, 1900);
}
function pad2(n){ return n < 10 ? '0' + n : '' + n; }
function isoDate(d){ d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function dayShift(n){ const d = new Date(); d.setDate(d.getDate() + n); return d; }
function shortDate(iso){
  if(!iso) return '—';
  const p = String(iso).split('-');
  if(p.length < 3) return iso;
  return LANG === 'zh' ? (parseInt(p[1],10) + '月' + parseInt(p[2],10) + '日') : (new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
}
function fmtNum(n){ return Number(n || 0).toLocaleString(LANG === 'zh' ? 'zh-CN' : 'en-US'); }
function initChrome(onReset){
  const html = document.documentElement;
  try{
    const savedTheme = localStorage.getItem(STORAGE_KEY + ':theme');
    if(savedTheme === 'light' || savedTheme === 'dark') html.setAttribute('data-theme', savedTheme);
    else html.setAttribute('data-theme', DEFAULT_THEME);
  }catch(e){ html.setAttribute('data-theme', DEFAULT_THEME); }
  const tbtn = $('#theme-btn');
  if(tbtn) tbtn.addEventListener('click', function(){
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    try{ localStorage.setItem(STORAGE_KEY + ':theme', next); }catch(e){}
  });
  const rbtn = $('#data-reset-btn');
  if(rbtn) rbtn.addEventListener('click', function(){
    if(!window.confirm(STR.resetConfirm)) return;
    try{ localStorage.removeItem(STORAGE_KEY); }catch(e){}
    if(typeof onReset === 'function') onReset(); else location.reload();
    showToast(STR.resetDone);
  });
}
${extra}`;
}

export function appFootCss() {
  return `
.app-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:7px;margin-top:34px;padding-top:18px;border-top:1px solid var(--line);color:var(--ink-3);font-size:12px}
.app-foot .dot{opacity:.5}
.topbar-actions{display:flex;gap:8px;align-items:center}
`;
}
