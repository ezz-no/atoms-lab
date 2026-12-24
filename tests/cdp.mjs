import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = process.env.ATOMS_E2E_URL || 'http://' + '127.0.0.1' + ':8787/atoms-lab/';
const PORT = 9222 + Math.floor(Math.random() * 300);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = (e) => reject(new Error('ws error'));
    });
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method && this.handlers.has(msg.method)) {
        this.handlers.get(msg.method).forEach((fn) => fn(msg.params, msg.sessionId));
      }
    };
  }
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.ws.send(JSON.stringify(payload));
    });
  }
}

let failures = [];
const consoleErrors = [];
function check(cond, label, extra) {
  if (cond) console.log('  ✓ ' + label);
  else {
    console.log('  ✗ ' + label + (extra !== undefined ? ' → ' + JSON.stringify(extra) : ''));
    failures.push(label);
  }
}

function mockFiles(dark) {
  const palette = dark
    ? '--bg:#121418;--card:#1b1e24;--ink:#f1f3f7;--ink-2:#a9b1c0;--line:rgba(255,255,255,.14);--accent:#ff7a45;--accent-soft:rgba(255,122,69,.16);--accent-ink:#1c120d'
    : '--bg:#f7f5f0;--card:#fffdf9;--ink:#1c1a17;--ink-2:#5d5750;--line:rgba(28,26,23,.13);--accent:#e2542c;--accent-soft:rgba(226,84,44,.12);--accent-ink:#fff';
  const html = `<!doctype html>
<html lang="zh-CN" data-theme="${dark ? 'dark' : 'light'}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>任务清单</title><link rel="stylesheet" href="styles.css">
</head>
<body><div class="app-shell">
<header class="topbar"><div class="brand"><div class="mark">✓</div><div><h1>任务清单</h1><p>把要做的事，理得清清楚楚</p></div></div>
<button id="theme-btn" class="icon-btn" type="button" title="切换主题">◐</button></header>
<section class="stats" id="stats"></section>
<section class="card"><form id="add-form" class="add-form"><input id="new-text" class="input" placeholder="接下来要做什么？" maxlength="120"><button type="submit" class="btn primary">+ 添加任务</button></form></section>
<section class="card"><ul id="list" class="list"></ul></section>
<footer class="foot">由 Atoms Lab 生成 · 数据保存在当前浏览器</footer>
</div><script src="app.js"></script></body></html>`;
  const css = `:root{${palette};--radius:14px}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;font-size:15px;line-height:1.55}
.app-shell{max-width:880px;margin:0 auto;padding:28px 22px 60px}
.topbar{display:flex;align-items:center;justify-content:space-between;margin-bottom:24px}
.brand{display:flex;align-items:center;gap:12px}
.mark{width:40px;height:40px;border-radius:12px;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center;font-size:18px;font-weight:700}
h1{font-family:Georgia,"Songti SC",serif;font-size:25px;margin:0;letter-spacing:-.02em}
.brand p{margin:2px 0 0;color:var(--ink-2);font-size:13px}
.icon-btn{width:36px;height:36px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink-2);cursor:pointer}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}
.stat{padding:15px 17px}.stat .k{font-size:12px;color:var(--ink-3)}.stat .v{font-family:Georgia,serif;font-size:26px;font-weight:650;margin-top:2px}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:14px;margin-bottom:14px}
.add-form{display:flex;gap:8px}.input{flex:1;border:1px solid var(--line);border-radius:9px;padding:9px 12px;background:var(--bg);color:var(--ink);outline:none}
.input:focus{border-color:var(--accent)}
.btn{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:9px;padding:9px 14px;cursor:pointer;font-weight:600}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.list{list-style:none;margin:0;padding:0}
.item{display:flex;align-items:center;gap:10px;padding:11px 6px;border-bottom:1px solid var(--line)}
.item:last-child{border-bottom:0}
.check{width:20px;height:20px;border-radius:6px;border:1.5px solid var(--line);background:transparent;cursor:pointer;color:transparent}
.item.done .check{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.item.done .text{text-decoration:line-through;color:var(--ink-3)}
.text{flex:1}
.del{border:0;background:transparent;color:var(--ink-2);font-size:16px;cursor:pointer}
.foot{text-align:center;margin-top:28px;color:var(--ink-2);font-size:12px}
@media(max-width:600px){.stats{grid-template-columns:1fr 1fr}.stat:last-child{grid-column:1/-1}.add-form{flex-wrap:wrap}.add-form .btn{width:100%}}`;
  const js = `const KEY = 'atomslab:app:mock-e2e';
let items = null;
try { items = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
if (!Array.isArray(items)) items = [
  { id: 'a', text: '完成 Atoms Lab 笔试 Demo', done: true },
  { id: 'b', text: '阅读产品文档并整理灵感', done: false },
  { id: 'c', text: '给 README 补上架构说明', done: false }
];
function save() { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function render() {
  const done = items.filter(x => x.done).length;
  const pct = items.length ? Math.round(done / items.length * 100) : 0;
  document.querySelector('#stats').innerHTML =
    '<div class="card stat"><div class="k">全部任务</div><div class="v">' + items.length + '</div></div>' +
    '<div class="card stat"><div class="k">已完成</div><div class="v">' + done + '</div></div>' +
    '<div class="card stat"><div class="k">完成进度</div><div class="v">' + pct + '%</div></div>';
  document.querySelector('#list').innerHTML = items.map(x =>
    '<li class="item' + (x.done ? ' done' : '') + '" data-id="' + x.id + '">' +
    '<button class="check" data-act="toggle" type="button">✓</button>' +
    '<span class="text">' + esc(x.text) + '</span>' +
    '<button class="del" data-act="del" type="button">×</button></li>'
  ).join('');
}
document.querySelector('#add-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const input = document.querySelector('#new-text');
  const v = input.value.trim();
  if (!v) return;
  items.unshift({ id: 't' + Date.now(), text: v, done: false });
  input.value = '';
  save(); render();
});
document.querySelector('#list').addEventListener('click', function (e) {
  const li = e.target.closest('.item');
  if (!li) return;
  const item = items.find(x => x.id === li.getAttribute('data-id'));
  const act = e.target.getAttribute('data-act');
  if (act === 'toggle') item.done = !item.done;
  if (act === 'del') items = items.filter(x => x.id !== item.id);
  save(); render();
});
document.querySelector('#theme-btn').addEventListener('click', function () {
  const html = document.documentElement;
  html.setAttribute('data-theme', html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});
render();`;
  return [
    { path: 'index.html', content: html },
    { path: 'styles.css', content: css },
    { path: 'app.js', content: js },
  ];
}

async function main() {
  let mockMode = 'ok';
  let mockDark = false;
  const mockServer = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      if (mockMode === 'error') {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'mock model subscription inactive' } }));
        return;
      }
      let userText = '';
      try {
        const parsed = JSON.parse(body);
        userText = (parsed.messages || []).filter((m) => m.role === 'user').map((m) => m.content).join('\n');
      } catch (e) {}
      if (/暗色|dark/i.test(userText)) mockDark = true;
      else if (/浅色|light/i.test(userText)) mockDark = false;
      const content = JSON.stringify({
        name: '任务清单',
        summary: 'Generated by mock model (' + (mockDark ? 'dark' : 'light') + ')',
        plan: ['Build the app', 'Validate output'],
        files: mockFiles(mockDark),
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content } }] }));
    });
  });
  await new Promise((r) => mockServer.listen(0, '127.0.0.1', r));
  const mockPort = mockServer.address().port;

  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atoms-e2e-'));
  const proc = spawn(CHROME, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${userDir}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
    '--window-size=1440,920', 'about:blank',
  ], { stdio: 'ignore' });

  try {
    for (let i = 0; i < 60; i++) {
      try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch (e) { await sleep(150); }
    }
    const version = await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.json());
    const cdp = new CDP(version.webSocketDebuggerUrl);
    await cdp.ready;
    const target = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const attached = await cdp.send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
    const sid = attached.sessionId;
    await cdp.send('Runtime.enable', {}, sid);
    await cdp.send('Page.enable', {}, sid);
    await cdp.send('Log.enable', {}, sid);
    cdp.on('Runtime.exceptionThrown', (p) => {
      consoleErrors.push('exception: ' + (p.exceptionDetails && (p.exceptionDetails.text + ' ' + ((p.exceptionDetails.exception && p.exceptionDetails.exception.description) || ''))));
    });
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') consoleErrors.push('console.error: ' + p.args.map((a) => a.value || a.description || '').join(' '));
    });
    cdp.on('Log.entryAdded', (p) => {
      if (p.entry && p.entry.level === 'error') consoleErrors.push('log: ' + p.entry.text);
    });

    const evalJs = async (expression) => {
      const res = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sid);
      if (res.exceptionDetails) throw new Error('eval failed: ' + ((res.exceptionDetails.exception && res.exceptionDetails.exception.description) || res.exceptionDetails.text));
      return res.result.value;
    };
    const waitUntil = async (fn, label, timeout = 18000) => {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        try { if (await evalJs(`(${fn.toString()})()`)) return true; } catch (e) {}
        await sleep(120);
      }
      throw new Error('timeout waiting for ' + label + ' ' + JSON.stringify(await evalJs('({hash:location.hash,body:document.body.innerText.slice(0,180)})').catch(() => null)));
    };
    const waitUntilExpr = async (expr, label, timeout = 18000) => {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        try { if (await evalJs(expr)) return true; } catch (e) {}
        await sleep(120);
      }
      throw new Error('timeout waiting for ' + label);
    };
    const shotsDir = process.env.ATOMS_SHOTS_DIR || '';
    const shot = async (name) => {
      if (!shotsDir) return;
      const res = await cdp.send('Page.captureScreenshot', { format: 'png' }, sid);
      fs.writeFileSync(path.join(shotsDir, name), Buffer.from(res.data, 'base64'));
    };

    console.log('1) Load app and configure mock model');
    await cdp.send('Page.navigate', { url: BASE }, sid);
    await waitUntil(() => !!document.querySelector('#home-input'), 'page shell');
    await evalJs(`(() => {
      localStorage.setItem('atomslab.settings.v1', JSON.stringify({
        theme: 'light', uiLang: 'en',
        llm: { provider: 'custom', baseUrl: 'http://127.0.0.1:${mockPort}/v1', model: 'mock-model', apiKey: 'test-key' }
      }));
      return true;
    })()`);
    await cdp.send('Page.reload', {}, sid);
    await waitUntil(() => document.querySelectorAll('#home-templates .ht-card').length === 8, 'home JS ready', 20000);
    const home = await evalJs(`({
      hiddenHome: document.querySelector('#home').hidden,
      templates: document.querySelectorAll('#home-templates .ht-card').length,
      quick: document.querySelectorAll('#home-quick .quick-chip').length,
      sidebarTemplates: document.querySelectorAll('#template-list .template-item').length,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      provider: document.querySelector('#provider-label').textContent,
      h1: document.querySelector('#home h1').textContent.trim(),
    })`);
    check(!home.hiddenHome && home.templates === 8, 'home renders 8 templates', home.templates);
    check(home.quick === 4 && home.sidebarTemplates === 8, 'quick prompts + sidebar templates');
    check(home.overflowX <= 1, 'desktop home no horizontal overflow', home.overflowX);
    check(home.provider.includes('mock-model'), 'configured provider label shown', home.provider);
    await shot('home.png');

    console.log('2) Real model call → generated app');
    await evalJs(`document.querySelector('#home-templates [data-tpl="todo"]').click(); true`);
    await waitUntil(() => {
      const msgs = document.querySelector('#messages');
      return msgs && msgs.querySelectorAll('.msg.agent').length >= 1 && document.querySelector('#preview-frame').srcdoc.length > 1000;
    }, 'model generation done');
    const created = await evalJs(`({
      projects: document.querySelectorAll('#project-list .project-item').length,
      msgs: document.querySelectorAll('#messages .msg').length,
      badge: document.querySelector('#top-badge').textContent,
      shareHidden: document.querySelector('#share-btn').hidden,
      verCount: document.querySelector('#ver-count').textContent,
      steps: document.querySelectorAll('#messages .trace-step').length,
      pid: document.querySelector('#project-list .project-item').getAttribute('data-id'),
    })`);
    check(created.projects === 1 && created.msgs === 2, 'project + user/agent messages', created);
    check(created.verCount === '1' && /v1/.test(created.badge) && created.badge.includes('mock-model'), 'version 1 with model badge', created.badge);
    check(created.shareHidden === false, 'share button visible');
    check(created.steps >= 5, 'trace shows model call + file writes + validation', created.steps);

    console.log('3) Generated app interaction + localStorage persistence');
    const frameInfo = await evalJs(`(() => {
      const d = document.querySelector('#preview-frame').contentDocument;
      return { hasDoc: !!d, items: d.querySelectorAll('.item').length, theme: d.documentElement.getAttribute('data-theme'), form: !!d.querySelector('#add-form') };
    })()`);
    check(frameInfo.hasDoc && frameInfo.form && frameInfo.items === 3, 'model-generated app rendered', frameInfo);
    check(frameInfo.theme === 'light', 'initial theme light', frameInfo.theme);
    await shot('workspace.png');
    const pid = created.pid;
    const added = await evalJs(`(() => {
      const d = document.querySelector('#preview-frame').contentDocument;
      d.querySelector('#new-text').value = 'E2E 新任务';
      d.querySelector('#add-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      return { items: d.querySelectorAll('.item').length, stored: localStorage.getItem('atomslab:app:mock-e2e') || '' };
    })()`);
    check(added.items === 4 && added.stored.includes('E2E 新任务'), 'generated app CRUD + localStorage', added.items);
    await evalJs(`document.querySelector('#reload-btn').click(); true`);
    await sleep(350);
    check(await evalJs(`document.querySelector('#preview-frame').contentDocument.querySelectorAll('.item').length`) === 4, 'data survives preview reload');

    console.log('4) Iteration sends current files to the model');
    await evalJs(`(() => {
      const c = document.querySelector('#composer-input');
      c.value = '换成暗色主题';
      c.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('#send-btn').click();
      return true;
    })()`);
    await waitUntil(() => document.querySelector('#ver-count').textContent === '2' && document.querySelectorAll('#messages .msg.agent').length >= 2, 'iteration done');
    const updated = await evalJs(`(() => {
      const d = document.querySelector('#preview-frame').contentDocument;
      const last = Array.from(document.querySelectorAll('#messages .msg.agent')).pop();
      return {
        badge: document.querySelector('#top-badge').textContent,
        theme: d.documentElement.getAttribute('data-theme'),
        items: d.querySelectorAll('.item').length,
        agentText: last.querySelector('.agent-text').textContent,
      };
    })()`);
    check(/v2/.test(updated.badge), 'version advances to v2', updated.badge);
    check(updated.theme === 'dark', 'model-generated dark version rendered', updated.theme);
    check(updated.items === 4, 'generated app data preserved across model versions', updated.items);
    check(updated.agentText.includes('dark'), 'model summary shown', updated.agentText);

    console.log('5) Code & History tabs');
    await evalJs(`document.querySelector('.tab[data-tab="code"]').click(); true`);
    await sleep(100);
    const codeInfo = await evalJs(`({
      tabs: Array.from(document.querySelectorAll('.file-tab')).map(e => e.textContent),
      lines: document.querySelectorAll('#code-view .code-line').length,
      spans: document.querySelectorAll('#code-view .tok-tag, #code-view .tok-key, #code-view .tok-prop').length,
    })`);
    check(codeInfo.tabs.length === 3 && codeInfo.lines > 10 && codeInfo.spans > 5, 'code view with 3 files + highlighting', codeInfo);
    await shot('code.png');
    await evalJs(`document.querySelector('.tab[data-tab="history"]').click(); true`);
    await sleep(100);
    check(await evalJs(`document.querySelectorAll('.version-item').length`) === 2, 'history shows 2 versions');
    await evalJs(`document.querySelector('.version-item:not(.active) [data-version]').click(); true`);
    await sleep(220);
    const restored = await evalJs(`({ badge: document.querySelector('#top-badge').textContent, theme: document.querySelector('#preview-frame').contentDocument.documentElement.getAttribute('data-theme') })`);
    check(/v1/.test(restored.badge) && restored.theme === 'light', 'version rollback works', restored);

    console.log('6) Share link, share view, remix & reload persistence');
    await evalJs(`document.querySelector('#share-btn').click(); true`);
    await waitUntil(() => !!document.querySelector('#share-url-input') && document.querySelector('#share-url-input').value.includes('#share='), 'share link generated', 10000);
    const shareUrl = await evalJs(`document.querySelector('#share-url-input').value`);
    check(shareUrl.startsWith(BASE) && shareUrl.length > 400, 'serverless share link built', shareUrl.length);
    await evalJs(`document.querySelector('#modal-root [data-close]').click(); true`);
    await cdp.send('Page.navigate', { url: shareUrl }, sid);
    await waitUntilExpr(`(() => {
      const f = document.querySelector('#share-frame');
      return !document.querySelector('#share-view').hidden && f && f.srcdoc.length > 1000 && f.contentDocument.querySelectorAll('.item').length === 4;
    })()`, 'share view loaded');
    check(true, 'shared app renders with its data');
    await evalJs(`document.querySelector('#share-remix-btn').click(); true`);
    await waitUntil(() => document.querySelector('#share-view').hidden && !document.querySelector('#workspace').hidden, 'remix created');
    check(await evalJs(`document.querySelectorAll('#project-list .project-item').length`) === 2, 'remix creates second project');
    await cdp.send('Page.reload', {}, sid);
    await waitUntil(() => document.querySelectorAll('#project-list .project-item').length === 2, 'reload persistence');
    check(true, 'projects + versions persist across reload');

    console.log('7) Settings: OpenCode provider + language + theme');
    await evalJs(`document.querySelector('#settings-btn').click(); true`);
    await sleep(120);
    const settings = await evalJs(`({
      providers: Array.from(document.querySelectorAll('#set-provider option')).map(o => o.value),
      hasOpenCode: !!document.querySelector('#set-provider option[value="opencode"]'),
      hasDatalist: !!document.querySelector('#model-presets option'),
      hasKey: !!document.querySelector('#set-key'),
    })`);
    check(settings.hasOpenCode && settings.providers.includes('custom'), 'OpenCode + custom providers listed', settings.providers);
    check(settings.hasKey, 'API key field present');
    await evalJs(`(() => {
      const sel = document.querySelector('#set-provider');
      sel.value = 'opencode';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return { base: document.querySelector('#set-base').value, model: document.querySelector('#set-model').value };
    })()`);
    const opencodePreset = await evalJs(`({ base: document.querySelector('#set-base').value, model: document.querySelector('#set-model').value, presets: document.querySelectorAll('#model-presets option').length })`);
    const expectedBase = await evalJs(`window.__ATOMS_RELAY__ ? '/inference/go/openai/v1' : 'https://opencode.ai/inference/go/openai/v1'`);
    check(opencodePreset.base === expectedBase && opencodePreset.model === 'deepseek-v4.1-flash' && opencodePreset.presets >= 10, 'OpenCode preset fills base URL + model list', opencodePreset);
    await evalJs(`document.querySelector('#modal-root [data-close]').click(); true`);

    const beforeLang = await evalJs(`({ lang: document.documentElement.lang, newBtn: document.querySelector('#new-project-btn').textContent })`);
    await evalJs(`document.querySelector('#lang-btn').click(); true`);
    await sleep(150);
    const afterLang = await evalJs(`({ lang: document.documentElement.lang, newBtn: document.querySelector('#new-project-btn').textContent })`);
    check(afterLang.lang !== beforeLang.lang && afterLang.newBtn !== beforeLang.newBtn, 'UI language toggle works', { beforeLang, afterLang });
    await evalJs(`document.querySelector('#lang-btn').click(); true`);
    await sleep(120);
    await evalJs(`document.querySelector('#theme-btn').click(); true`);
    check(await evalJs(`document.documentElement.getAttribute('data-theme')`) === 'dark', 'UI dark theme works');
    await evalJs(`document.querySelector('#theme-btn').click(); true`);

    console.log('8) Mobile layout (390x844)');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, sid);
    await evalJs(`document.querySelector('#brand-btn').click(); true`);
    await sleep(180);
    const mobileHome = await evalJs(`({
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      menuVisible: getComputedStyle(document.querySelector('#menu-btn')).display !== 'none',
      cols: getComputedStyle(document.querySelector('#home-templates')).gridTemplateColumns.split(' ').length,
    })`);
    check(mobileHome.overflowX <= 1 && mobileHome.menuVisible && mobileHome.cols <= 2, 'mobile home responsive', mobileHome);
    await shot('mobile-home.png');
    await evalJs(`document.querySelector('#menu-btn').click(); true`);
    await sleep(650);
    await evalJs(`(() => { const items = Array.from(document.querySelectorAll('#project-list .project-item')); items[items.length-1].querySelector('.pi-body').click(); return true; })()`);
    await sleep(220);
    await evalJs(`document.querySelector('.mtab[data-mview="preview"]').click(); true`);
    await sleep(180);
    const mobileWs = await evalJs(`({
      stage: getComputedStyle(document.querySelector('.stage-pane')).display !== 'none',
      chat: getComputedStyle(document.querySelector('.chat-pane')).display !== 'none',
      frameWidth: document.querySelector('#browser-frame').getBoundingClientRect().width,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
    })`);
    check(mobileWs.stage && !mobileWs.chat && mobileWs.frameWidth <= 390 && mobileWs.overflowX <= 1, 'mobile preview tab responsive', mobileWs);
    await shot('mobile-preview.png');
    await cdp.send('Emulation.clearDeviceMetricsOverride', {}, sid);

    console.log('9) Model failure produces no version and no fallback');
    const verBeforeError = await evalJs(`document.querySelector('#ver-count').textContent`);
    mockMode = 'error';
    await evalJs(`(() => {
      const c = document.querySelector('#composer-input');
      c.value = 'add stats';
      c.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('#send-btn').click();
      return true;
    })()`);
    await waitUntil(() => {
      const msgs = document.querySelectorAll('#messages .msg.agent');
      const last = msgs[msgs.length - 1];
      return last && last.textContent.includes('mock model subscription inactive');
    }, 'model error surfaced');
    const errInfo = await evalJs(`(() => {
      const last = Array.from(document.querySelectorAll('#messages .msg.agent')).pop();
      return { verCount: document.querySelector('#ver-count').textContent, errorSteps: last.querySelectorAll('.trace-step.error').length, text: last.textContent.slice(0, 160) };
    })()`);
    check(errInfo.errorSteps >= 1 && errInfo.text.includes('subscription inactive'), 'model error shown in message + trace', errInfo);
    check(errInfo.verCount === verBeforeError, 'no fallback version created', { before: verBeforeError, after: errInfo.verCount });
    mockMode = 'ok';

    console.log('10) Without API key, no generation starts');
    await evalJs(`(() => {
      const s = JSON.parse(localStorage.getItem('atomslab.settings.v1'));
      s.llm.apiKey = '';
      localStorage.setItem('atomslab.settings.v1', JSON.stringify(s));
      return true;
    })()`);
    await cdp.send('Page.reload', {}, sid);
    await waitUntil(() => document.querySelectorAll('#home-templates .ht-card').length === 8, 'home ready after settings clear');
    const noKey = await evalJs(`({ label: document.querySelector('#provider-label').textContent, dot: document.querySelector('#provider-dot').className })`);
    check(noKey.label.includes('Model not configured') && noKey.dot.includes('warn'), 'provider shows not configured', noKey);
    await evalJs(`document.querySelector('#home-templates [data-tpl="todo"]').click(); true`);
    await sleep(200);
    const guard = await evalJs(`({ modal: !!document.querySelector('#set-save'), projects: document.querySelectorAll('#project-list .project-item').length })`);
    check(guard.modal && guard.projects === 2, 'opens Settings instead of generating without a key', guard);

    console.log('11) Console errors');
    const realErrors = consoleErrors.filter((e) => !/favicon\.ico/.test(e) && !/status of 500/.test(e));
    check(realErrors.length === 0, 'no unexpected console/runtime errors', realErrors.slice(0, 5));

    if (failures.length) {
      console.log('\nFAILED: ' + failures.length + ' check(s)\n' + failures.join('\n'));
      process.exitCode = 1;
    } else {
      console.log('\nALL E2E CHECKS PASSED');
    }
  } finally {
    try { mockServer.close(); } catch (e) {}
    try { proc.kill('SIGKILL'); } catch (e) {}
    try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
  }
}

main().catch((err) => {
  console.error('E2E fatal:', err);
  process.exitCode = 1;
});
