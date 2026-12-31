import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = process.env.ATOMS_E2E_URL || 'http://127.0.0.1:8787/atoms-lab/';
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

const SERVER_PREVIEW_MARKER = 'ATOMS_SERVER_MOCK_PREVIEW';
const serverPreviewHtml = `<!doctype html>
<html><head><meta charset="utf-8"><style>body{font-family:system-ui;padding:24px}#server-marker{color:#e2542c}</style></head>
<body><div id="server-root"><h1 id="server-marker">` + SERVER_PREVIEW_MARKER + `</h1><p id="server-ready">booting</p></div>
<script>document.getElementById('server-ready').textContent = 'server-preview-ok';</script></body></html>`;

function serverMockFiles() {
  return [
    { path: 'index.html', content: '<!doctype html><html><head><link rel="stylesheet" href="styles.css"></head><body><div id="root"></div><script src="app.js"></script></body></html>' },
    { path: 'styles.css', content: 'body{margin:0}' },
    { path: 'app.js', content: 'const App = () => <div className="server-mock">' + SERVER_PREVIEW_MARKER + '</div>;' },
  ];
}

async function main() {
  let mockMode = 'ok';
  let mockDark = false;
  let serverMockMode = 'ok';
  let runtimeMode = false;
  let galleryMode = 'ok';
  const runtimeKV = new Map();
  const runtimeHits = new Map();
  let mockPort = 0;
  const serverTasks = new Map();
  let serverTaskSeq = 0;
  const galleryPreviewHtml = (id, title) => `<!doctype html>
<html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:system-ui;padding:24px}#gallery-marker{color:#e2542c}</style></head>
<body><h1 id="gallery-marker">GALLERY_PREVIEW_${id}</h1><p id="gallery-ready">booting</p>
<script>document.getElementById('gallery-ready').textContent = 'gallery-preview-ok';</script></body></html>`;
  const galleryApps = [
    {
      id: 'gal-1',
      prompt: '用 React 写一个 2048 游戏',
      lang: 'zh',
      app_type: 'react',
      files: [
        { path: 'index.html', content: '<!doctype html><html><body><div id="root"></div><script src="app.js"></script></body></html>' },
        { path: 'styles.css', content: 'body{margin:0}' },
        { path: 'app.js', content: 'const App = () => <h1>2048</h1>;' },
      ],
      preview_html: galleryPreviewHtml('gal-1', '2048'),
      validation: { verdict: 'pass', issues: [], duration_ms: 30 },
      meta: { model: 'opencode/hy4-flash', rounds: 3, tool_calls: 5, duration_ms: 2100 },
      created_at: new Date(Date.now() - 60000).toISOString(),
    },
    {
      id: 'gal-2',
      prompt: '做一个简单的任务清单应用',
      lang: 'zh',
      app_type: 'vanilla',
      files: [
        { path: 'index.html', content: '<!doctype html><html><body><h1>Todo</h1><script src="app.js"></script></body></html>' },
        { path: 'styles.css', content: 'body{margin:0}' },
        { path: 'app.js', content: 'console.log("todo");' },
      ],
      preview_html: galleryPreviewHtml('gal-2', 'Todo'),
      validation: { verdict: 'pass', issues: [], duration_ms: 12 },
      meta: { model: 'opencode/hy4-flash', rounds: 2, tool_calls: 4, duration_ms: 1500 },
      created_at: new Date(Date.now() - 120000).toISOString(),
    },
  ];
  const mockServer = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const urlPath = new URL(req.url, 'http://127.0.0.1').pathname;
      if (urlPath === '/atoms/runtime' && req.method === 'POST') {
        if (!runtimeMode) {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'sandbox unavailable' }));
          return;
        }
        let j = {};
        try { j = JSON.parse(body); } catch (e) {}
        const id = j.id || 'app_mock_1';
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: true, id, runtime_url: `http://127.0.0.1:${mockPort}/api/atoms/runtime/${id}/`, running: true }));
        return;
      }
      if (urlPath.startsWith('/api/atoms/runtime/')) {
        const parts = urlPath.slice('/api/atoms/runtime/'.length).split('/').filter(Boolean);
        const rid = parts[0] || '';
        const tail = parts.slice(1).join('/');
        if (tail !== '__atoms/kv') runtimeHits.set(rid, (runtimeHits.get(rid) || 0) + 1);
        if (tail === '__atoms/kv') {
          res.setHeader('Content-Type', 'application/json');
          if (req.method === 'GET') {
            res.end(JSON.stringify(Object.fromEntries(runtimeKV.get(rid) || new Map())));
          } else if (req.method === 'POST') {
            let j = {};
            try { j = JSON.parse(body); } catch (e) {}
            const store = runtimeKV.get(rid) || new Map();
            if (j.op === 'set') store.set(String(j.key), String(j.value));
            else if (j.op === 'remove') store.delete(String(j.key));
            else if (j.op === 'clear') store.clear();
            runtimeKV.set(rid, store);
            res.writeHead(204);
            res.end();
          } else { res.writeHead(405); res.end(); }
          return;
        }
        const kvBase = `http://127.0.0.1:${mockPort}/api/atoms/runtime/${encodeURIComponent(rid)}/__atoms/kv`;
        const html = `<!doctype html><html><head><meta charset="utf-8"><title>runtime-sandbox</title></head><body>
<h1 id="runtime-marker">RUNTIME_SANDBOX_${rid}</h1>
<script>
var store={};try{var r=new XMLHttpRequest();r.open('GET',${JSON.stringify(kvBase)},false);r.send();if(r.status===200)store=JSON.parse(r.responseText)||{};}catch(e){}
Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:function(k){return Object.prototype.hasOwnProperty.call(store,String(k))?store[String(k)]:null;},setItem:function(k,v){store[String(k)]=String(v);var r=new XMLHttpRequest();r.open('POST',${JSON.stringify(kvBase)},false);r.setRequestHeader('Content-Type','application/json');r.send(JSON.stringify({op:'set',key:String(k),value:String(v)}));},removeItem:function(k){delete store[String(k)];},clear:function(){store={};},key:function(i){return Object.keys(store)[i]||null;},get length(){return Object.keys(store).length;}}});
document.getElementById('runtime-marker').dataset.saved = localStorage.getItem('atoms_e2e') || '';
</script></body></html>`;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(html);
        return;
      }
      let parsedBody = null;
      try { parsedBody = JSON.parse(body); } catch (e) {}
      if (urlPath === '/atoms/generate' && req.method === 'POST') {
        if (serverMockMode === 'disabled') {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: { code: 'disabled', message: 'atoms mock disabled' } }));
          return;
        }
        if (serverMockMode === 'rate_limited') {
          res.writeHead(429, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: { code: 'rate_limited', message: 'atoms mock rate limited' } }));
          return;
        }
        const id = 'st_' + (++serverTaskSeq);
        serverTasks.set(id, { polls: 0, prompt: parsedBody && parsedBody.prompt, lang: parsedBody && parsedBody.lang });
        res.writeHead(202, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, task_id: id, status: 'queued' }));
        return;
      }
      if (urlPath.startsWith('/atoms/tasks/') && req.method === 'GET') {
        const id = decodeURIComponent(urlPath.slice('/atoms/tasks/'.length));
        const task = serverTasks.get(id);
        if (!task) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: { code: 'not_found', message: 'task not found' } }));
          return;
        }
        task.polls += 1;
        let payload;
        if (task.polls === 1) {
          payload = { ok: true, task_id: id, status: 'queued', stage: 'prepare', progress: { round: 0, max_rounds: 4, tool_calls: 0 } };
        } else if (task.polls === 2) {
          payload = { ok: true, task_id: id, status: 'running', stage: 'agent', progress: { round: 1, max_rounds: 4, tool_calls: 1 } };
        } else if (task.polls === 3) {
          payload = { ok: true, task_id: id, status: 'running', stage: 'build', progress: { round: 2, max_rounds: 4, tool_calls: 2 } };
        } else {
          payload = {
            ok: true, task_id: id, status: 'succeeded', stage: 'done',
            progress: { round: 2, max_rounds: 4, tool_calls: 2 },
            result: {
              summary: 'Built by mock atoms server',
              app_type: 'react',
              files: serverMockFiles(),
              preview_html: serverPreviewHtml,
              validation: { verdict: 'pass', issues: [], duration_ms: 42 },
              meta: { model: 'atoms-mock-1', rounds: 2, tool_calls: 2, duration_ms: 1500 },
            },
          };
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(payload));
        return;
      }
      if (urlPath === '/atoms/apps' && req.method === 'GET') {
        if (galleryMode === 'disabled') {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: { code: 'disabled', message: 'gallery disabled' } }));
          return;
        }
        const u = new URL(req.url, 'http://127.0.0.1');
        const limit = Math.min(50, Math.max(1, Number(u.searchParams.get('limit')) || 20));
        const offset = Math.max(0, Number(u.searchParams.get('offset')) || 0);
        const all = galleryApps.map((a) => ({
          id: a.id,
          prompt: a.prompt,
          app_type: a.app_type,
          created_at: a.created_at,
          model: a.meta.model,
          rounds: a.meta.rounds,
          tool_calls: a.meta.tool_calls,
          duration_ms: a.meta.duration_ms,
          preview_bytes: a.preview_html.length,
          verdict: a.validation.verdict,
        }));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, apps: all.slice(offset, offset + limit), total: all.length, limit, offset }));
        return;
      }
      if (urlPath.startsWith('/atoms/apps/') && req.method === 'GET') {
        if (galleryMode === 'disabled') {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: { code: 'disabled', message: 'gallery disabled' } }));
          return;
        }
        const id = decodeURIComponent(urlPath.slice('/atoms/apps/'.length));
        const app = galleryApps.find((a) => a.id === id);
        if (!app) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: { code: 'not_found', message: 'app not found' } }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, ...app }));
        return;
      }
      if (mockMode === 'error') {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'mock model subscription inactive' } }));
        return;
      }
      let parsed = null;
      try { parsed = JSON.parse(body); } catch (e) {}
      const msgs = (parsed && parsed.messages) || [];
      const userText = msgs.filter((m) => m.role === 'user').map((m) => m.content).join('\n');
      if (/暗色|dark/i.test(userText)) mockDark = true;
      else if (/浅色|light/i.test(userText)) mockDark = false;
      const toolResults = msgs.filter((m) => m.role === 'tool').map((m) => {
        try { return JSON.parse(m.content); } catch (e) { return {}; }
      });
      const wroteIndex = toolResults.some((r) => r && r.ok && r.path === 'index.html');
      const validated = toolResults.some((r) => r && typeof r.total === 'number');
      const hasTools = Array.isArray(parsed && parsed.tools) && parsed.tools.length > 0;
      let message;
      if (!hasTools) {
        const content = JSON.stringify({
          name: '任务清单',
          summary: 'Generated by mock model (' + (mockDark ? 'dark' : 'light') + ')',
          plan: ['Build the app', 'Validate output'],
          files: mockFiles(mockDark),
        });
        message = { role: 'assistant', content };
      } else if (!wroteIndex) {
        message = {
          role: 'assistant',
          content: '',
          tool_calls: mockFiles(mockDark).map((f, i) => ({
            id: 'call_w' + i + '_' + Date.now(),
            type: 'function',
            function: { name: 'write_file', arguments: JSON.stringify({ path: f.path, content: f.content }) },
          })),
        };
      } else if (!validated) {
        message = {
          role: 'assistant',
          content: '',
          tool_calls: [{
            id: 'call_v_' + Date.now(),
            type: 'function',
            function: { name: 'validate_app', arguments: '{}' },
          }],
        };
      } else {
        message = { role: 'assistant', content: 'Generated by mock model (' + (mockDark ? 'dark' : 'light') + ')' };
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message }] }));
    });
  });
  await new Promise((r) => mockServer.listen(0, '127.0.0.1', r));
  mockPort = mockServer.address().port;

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
        llm: { provider: 'custom', baseUrl: 'http://127.0.0.1:${mockPort}/v1', model: 'mock-model', apiKey: 'test-key' },
        server: { enabled: false, baseUrl: 'http://127.0.0.1:${mockPort}/atoms' }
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
      const stored = Object.keys(localStorage)
        .filter((k) => k.indexOf('atomslab:app:mock-e2e') >= 0)
        .map((k) => localStorage.getItem(k) || '')
        .join('');
      return { items: d.querySelectorAll('.item').length, stored, scoped: Object.keys(localStorage).some((k) => /^p:.+:atomslab:app:mock-e2e$/.test(k)) };
    })()`);
    check(added.items === 4 && added.stored.includes('E2E 新任务') && added.scoped, 'generated app CRUD + namespaced localStorage', added);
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
      return !document.querySelector('#share-view').hidden && f && f.srcdoc.length > 1000 && f.contentDocument.querySelectorAll('.item').length >= 3;
    })()`, 'share view loaded');
    const shareItems = await evalJs(`document.querySelector('#share-frame').contentDocument.querySelectorAll('.item').length`);
    check(shareItems === 3, 'shared app renders isolated default data (no workspace data leak)', shareItems);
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
    check(opencodePreset.base === 'https://api.roroll.fun/opencode' && opencodePreset.model === 'deepseek-v4.1-flash' && opencodePreset.presets >= 10, 'OpenCode preset fills base URL + model list', opencodePreset);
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

    console.log('10b) Server mode: configure mock atoms endpoint via Settings UI (no API key)');
    await evalJs(`document.querySelector('#settings-btn').click(); true`);
    await sleep(120);
    const modeUi = await evalJs(`({
      modeOptions: Array.from(document.querySelectorAll('#set-mode option')).map(o => o.value),
      byokHidden: document.querySelector('#byok-fields').hidden,
      serverHidden: document.querySelector('#server-fields').hidden,
      serverBase: document.querySelector('#set-server-base').value,
    })`);
    check(modeUi.modeOptions.includes('server') && modeUi.modeOptions.includes('byok'), 'generation mode options available', modeUi.modeOptions);
    await evalJs(`(() => {
      const sel = document.querySelector('#set-mode');
      sel.value = 'server';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      const base = document.querySelector('#set-server-base');
      base.value = 'http://127.0.0.1:${mockPort}/atoms';
      return true;
    })()`);
    await sleep(60);
    const modeToggled = await evalJs(`({
      byokHidden: document.querySelector('#byok-fields').hidden,
      serverHidden: document.querySelector('#server-fields').hidden,
      desc: document.querySelector('#set-mode-desc').textContent,
      key: document.querySelector('#set-key').value,
    })`);
    check(modeToggled.serverHidden === false && modeToggled.byokHidden === true, 'server mode shows endpoint, hides BYOK form', modeToggled);
    check(modeToggled.key === '', 'API key is empty — evaluator needs no key');
    await evalJs(`document.querySelector('#set-save').click(); true`);
    await sleep(150);
    const serverProvider = await evalJs(`({ label: document.querySelector('#provider-label').textContent, dot: document.querySelector('#provider-dot').className })`);
    check(/Server/i.test(serverProvider.label) && serverProvider.dot.includes('llm'), 'provider label shows server mode', serverProvider);

    console.log('10c) Server generation: no key, staged trace, self-contained preview_html, persistence');
    const projectsBeforeServer = await evalJs(`document.querySelectorAll('#project-list .project-item').length`);
    await evalJs(`document.querySelector('#brand-btn').click(); true`);
    await sleep(120);
    await evalJs(`document.querySelector('#home-templates [data-tpl="todo"]').click(); true`);
    await waitUntil(() => {
      const f = document.querySelector('#preview-frame');
      return document.querySelector('#ver-count') && document.querySelector('#ver-count').textContent === '1'
        && f && f.srcdoc.includes('ATOMS_SERVER_MOCK_PREVIEW')
        && f.contentDocument && f.contentDocument.querySelector('#server-marker');
    }, 'server generation done', 30000);
    const serverRun = await evalJs(`(() => {
      const f = document.querySelector('#preview-frame');
      const steps = Array.from(document.querySelectorAll('#messages .trace-step'));
      return {
        projects: document.querySelectorAll('#project-list .project-item').length,
        verCount: document.querySelector('#ver-count').textContent,
        badge: document.querySelector('#top-badge').textContent,
        steps: steps.length,
        doneSteps: steps.filter(s => s.classList.contains('done')).length,
        stepText: steps.map(s => s.textContent).join(' | '),
        srcdocHasMarker: f.srcdoc.includes('ATOMS_SERVER_MOCK_PREVIEW'),
        marker: f.contentDocument.querySelector('#server-marker').textContent,
        ready: f.contentDocument.querySelector('#server-ready').textContent,
        pid: location.hash.replace(/^#p=/, ''),
        stored: localStorage.getItem('atomslab.db.v1') || '',
      };
    })()`);
    check(serverRun.projects === projectsBeforeServer + 1, 'server generation creates project without API key', serverRun.projects);
    check(serverRun.verCount === '1' && /v1/.test(serverRun.badge) && serverRun.badge.includes('atoms-mock-1'), 'server version saved with server model meta', serverRun.badge);
    check(serverRun.steps >= 5 && serverRun.doneSteps >= 4 && /Server|Call model/.test(serverRun.stepText), 'trace progress steps rendered for server task', serverRun.steps);
    check(serverRun.srcdocHasMarker && serverRun.marker === 'ATOMS_SERVER_MOCK_PREVIEW', 'preview iframe uses server preview_html', { marker: serverRun.marker });
    check(serverRun.ready === 'server-preview-ok', 'preview_html inline script executed', serverRun.ready);
    check(serverRun.stored.includes('previewHtml') && serverRun.stored.includes('ATOMS_SERVER_MOCK_PREVIEW') && serverRun.stored.includes('atoms-mock-1'), 'previewHtml + validation/meta persisted', serverRun.stored.length);
    const serverPid = serverRun.pid;
    await shot('server-workspace.png');

    await cdp.send('Page.reload', {}, sid);
    await waitUntil(() => {
      const f = document.querySelector('#preview-frame');
      return document.querySelector('#ver-count') && document.querySelector('#ver-count').textContent === '1'
        && f && f.srcdoc.includes('ATOMS_SERVER_MOCK_PREVIEW')
        && f.contentDocument && f.contentDocument.querySelector('#server-marker');
    }, 'server project restored after reload', 20000);
    const restoredServer = await evalJs(`({
      projects: document.querySelectorAll('#project-list .project-item').length,
      verCount: document.querySelector('#ver-count').textContent,
      provider: document.querySelector('#provider-label').textContent,
      preview: document.querySelector('#preview-frame').contentDocument.querySelector('#server-marker').textContent,
    })`);
    check(restoredServer.verCount === '1' && restoredServer.preview === 'ATOMS_SERVER_MOCK_PREVIEW', 'server version + previewHtml restored after reload', restoredServer);
    check(restoredServer.projects === projectsBeforeServer + 1 && /Server/i.test(restoredServer.provider), 'server settings + projects persist', restoredServer);

    console.log('10c2) Regression: server polling does not rebuild conversation DOM or jump scrollTop');
    await evalJs(`(() => {
      const db = JSON.parse(localStorage.getItem('atomslab.db.v1') || '{"version":1,"projects":[]}');
      const now = Date.now();
      const msgs = [];
      for (let i = 0; i < 9; i += 1) {
        msgs.push({ id: 'jit-u-' + i, role: 'user', content: 'Jitter regression message ' + i + ': describe a small change to the app', createdAt: now - (20 - i) * 1000, meta: null });
        msgs.push({ id: 'jit-a-' + i, role: 'agent', content: 'Jitter regression reply ' + i + ' — completed message that must keep its DOM identity.', createdAt: now - (19 - i) * 1000, meta: { idx: i + 1, model: 'atoms-mock-1', steps: [{ label: 'Prepare request', detail: 'server', status: 'done' }] } });
      }
      db.projects.push({ id: 'jitter-proj', title: 'Jitter regression app', idea: 'jitter', lang: 'en', createdAt: now, updatedAt: now, activeVersionId: null, versions: [], messages: msgs, history: [] });
      localStorage.setItem('atomslab.db.v1', JSON.stringify(db));
      return true;
    })()`);
    await cdp.send('Page.navigate', { url: BASE + '?jitter=1#p=jitter-proj' }, sid);
    await waitUntil(() => {
      const wrap = document.querySelector('#messages');
      return wrap && wrap.querySelectorAll('.msg').length >= 18 && wrap.scrollHeight > wrap.clientHeight + 50;
    }, 'jitter seeded overflowing conversation', 20000);
    await evalJs(`(() => {
      const input = document.querySelector('#composer-input');
      input.value = 'add a footer line';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('#send-btn').click();
      return true;
    })()`);
    await waitUntil(() => !!document.querySelector('#messages [data-cancel-run]'), 'jitter server run started', 15000);
    await evalJs(`(() => {
      const wrap = document.querySelector('#messages');
      const w = {
        msgAdded: 0, msgRemoved: 0, fullRewrites: 0, completedNodeRebuilt: 0, runBlockReplaced: 0,
        stepAdded: 0, stepRemoved: 0, textClears: 0, completedTextMutations: 0,
        runningTextUpdates: 0, scrollTops: [], seq: 0,
      };
      window.__jitterWatch = w;
      const completed = new WeakSet();
      Array.from(wrap.children).forEach((n) => {
        if (n.classList && n.classList.contains('msg')) {
          n.__watchId = ++w.seq;
          if (!n.querySelector('[data-cancel-run]')) { n.__completed = 1; completed.add(n); }
        }
      });
      w.observer = new MutationObserver((records) => {
        for (const r of records) {
          const isMsg = (n) => n && n.nodeType === 1 && n.classList && n.classList.contains('msg');
          const isStep = (n) => n && n.nodeType === 1 && n.classList && n.classList.contains('trace-step');
          if (r.type === 'childList') {
            const rem = Array.from(r.removedNodes);
            const add = Array.from(r.addedNodes);
            if (r.target === wrap) {
              const rm = rem.filter(isMsg), am = add.filter(isMsg);
              w.msgRemoved += rm.length;
              w.msgAdded += am.length;
              if (rm.length >= 2) w.fullRewrites += 1;
              w.completedNodeRebuilt += rm.filter((n) => completed.has(n) || n.__completed).length;
              w.runBlockReplaced += rm.filter((n) => !completed.has(n) && !n.__completed).length;
              am.forEach((n) => {
                n.__watchId = ++w.seq;
                if (!n.querySelector('[data-cancel-run]')) { n.__completed = 1; completed.add(n); }
              });
            } else {
              w.stepRemoved += rem.filter(isStep).length;
              w.stepAdded += add.filter(isStep).length;
            }
          } else if (r.type === 'characterData') {
            const v = r.target.nodeValue || '';
            if (!v) w.textClears += 1;
            let p = r.target.parentElement;
            while (p && p !== wrap) {
              if (p.classList && p.classList.contains('trace-step')) { w.runningTextUpdates += 1; break; }
              if (p.__watchId || completed.has(p)) { w.completedTextMutations += 1; break; }
              p = p.parentElement;
            }
          }
        }
      });
      w.observer.observe(wrap, { childList: true, subtree: true, characterData: true });
      wrap.scrollTop = 0;
      w.scrollTops.push(wrap.scrollTop);
      w.sampler = setInterval(() => { w.scrollTops.push(wrap.scrollTop); }, 80);
      return true;
    })()`);
    await sleep(5800);
    const duringPoll = await evalJs(`(() => {
      const w = window.__jitterWatch;
      return {
        msgAdded: w.msgAdded, msgRemoved: w.msgRemoved, fullRewrites: w.fullRewrites,
        completedNodeRebuilt: w.completedNodeRebuilt, runBlockReplaced: w.runBlockReplaced,
        stepAdded: w.stepAdded, stepRemoved: w.stepRemoved,
        textClears: w.textClears, completedTextMutations: w.completedTextMutations,
        runningTextUpdates: w.runningTextUpdates, scrollSamples: w.scrollTops.length,
        scrollMin: Math.min.apply(null, w.scrollTops), scrollMax: Math.max.apply(null, w.scrollTops),
      };
    })()`);
    check(duringPoll.runningTextUpdates >= 2 && duringPoll.stepAdded >= 1, '1s timer and 2.5s server polls active during observation', duringPoll);
    check(duringPoll.msgAdded === 0 && duringPoll.msgRemoved === 0 && duringPoll.fullRewrites === 0 && duringPoll.completedNodeRebuilt === 0, 'polling keeps completed message nodes identical (no innerHTML rewrite)', duringPoll);
    check(duringPoll.stepRemoved === 0 && duringPoll.textClears === 0 && duringPoll.completedTextMutations === 0, 'polling does not recreate steps, clear text or rewrite completed text', duringPoll);
    check(duringPoll.scrollMax - duringPoll.scrollMin <= 2, 'scrollTop does not jump during polling after user scrolls up', duringPoll);
    await waitUntil(() => !document.querySelector('#messages [data-cancel-run]'), 'jitter server generation finished', 20000);
    await sleep(250);
    const afterRun = await evalJs(`(() => {
      const w = window.__jitterWatch;
      w.observer.disconnect();
      clearInterval(w.sampler);
      const agents = Array.from(document.querySelectorAll('#messages .msg.agent'));
      return {
        msgAdded: w.msgAdded, msgRemoved: w.msgRemoved, fullRewrites: w.fullRewrites,
        completedNodeRebuilt: w.completedNodeRebuilt, runBlockReplaced: w.runBlockReplaced,
        stepRemoved: w.stepRemoved,
        textClears: w.textClears, completedTextMutations: w.completedTextMutations,
        scrollSamples: w.scrollTops.length,
        scrollMin: Math.min.apply(null, w.scrollTops), scrollMax: Math.max.apply(null, w.scrollTops),
        verCount: document.querySelector('#ver-count') && document.querySelector('#ver-count').textContent,
        agentText: agents.length ? agents[agents.length - 1].querySelector('.agent-text').textContent : '',
      };
    })()`);
    check(afterRun.verCount === '1' && afterRun.agentText.includes('Built by mock atoms server'), 'jitter run completes with agent summary', { verCount: afterRun.verCount, agentText: afterRun.agentText.slice(0, 80) });
    check(afterRun.msgAdded === 1 && afterRun.runBlockReplaced === 1 && afterRun.fullRewrites === 0 && afterRun.completedNodeRebuilt === 0, 'only run block swapped for final agent message; no completed node rebuild', afterRun);
    check(afterRun.stepRemoved === 0 && afterRun.textClears === 0 && afterRun.completedTextMutations === 0, 'no step recreation or text clearing across whole run', afterRun);
    check(afterRun.scrollMax - afterRun.scrollMin <= 2, 'scrollTop stays where user left it across whole run', { min: afterRun.scrollMin, max: afterRun.scrollMax });
    const langBefore = await evalJs(`document.querySelector('#messages .trace summary').textContent`);
    await evalJs(`document.querySelector('#lang-btn').click(); true`);
    await sleep(150);
    const langAfter = await evalJs(`document.querySelector('#messages .trace summary').textContent`);
    await evalJs(`document.querySelector('#lang-btn').click(); true`);
    await sleep(120);
    check(langBefore !== langAfter && /智能体执行过程|Agent trace/.test(langAfter), 'locale toggle still redraws message traces', { langBefore, langAfter });

    console.log('10d) Server export & share paths');
    await evalJs(`(() => {
      window.__exportedHtml = null;
      const orig = URL.createObjectURL;
      window.__origCreateObjectURL = orig;
      URL.createObjectURL = function (blob) {
        try { blob.text().then((t) => { window.__exportedHtml = t; }); } catch (e) {}
        return orig.call(URL, blob);
      };
      return true;
    })()`);
    await evalJs(`document.querySelector('#export-btn').click(); true`);
    await waitUntil(() => typeof window.__exportedHtml === 'string' && window.__exportedHtml.includes('ATOMS_SERVER_MOCK_PREVIEW'), 'standalone export contains preview_html', 8000);
    await evalJs(`(() => { if (window.__origCreateObjectURL) URL.createObjectURL = window.__origCreateObjectURL; return true; })()`);
    const exportToast = await evalJs(`document.querySelector('#toast').textContent`);
    check(/Exported/i.test(exportToast), 'export toast shown', exportToast);

    await evalJs(`document.querySelector('#share-btn').click(); true`);
    await waitUntil(() => !!document.querySelector('#share-url-input') && document.querySelector('#share-url-input').value.includes('#share='), 'server share link generated', 10000);
    const serverShareUrl = await evalJs(`document.querySelector('#share-url-input').value`);
    check(serverShareUrl.includes('#share=') && serverShareUrl.length > 300, 'server share link built', serverShareUrl.length);
    await cdp.send('Page.navigate', { url: serverShareUrl }, sid);
    await waitUntilExpr(`(() => {
      const f = document.querySelector('#share-frame');
      return !document.querySelector('#share-view').hidden && f && f.srcdoc.includes('ATOMS_SERVER_MOCK_PREVIEW')
        && f.contentDocument && f.contentDocument.querySelector('#server-marker');
    })()`, 'server share view loads preview_html', 15000);
    const shareViewInfo = await evalJs(`({
      marker: document.querySelector('#share-frame').contentDocument.querySelector('#server-marker').textContent,
      degradedHidden: document.querySelector('#share-degraded').hidden,
      remixVisible: !document.querySelector('#share-remix-btn').hidden,
    })`);
    check(shareViewInfo.marker === 'ATOMS_SERVER_MOCK_PREVIEW' && shareViewInfo.degradedHidden && shareViewInfo.remixVisible, 'share view renders preview_html without degradation notice', shareViewInfo);
    await cdp.send('Page.navigate', { url: BASE + '#p=' + serverPid }, sid);
    await waitUntil(() => document.querySelector('#ver-count') && document.querySelector('#ver-count').textContent === '1', 'back to server project', 15000);

    console.log('10e) Server error codes show Chinese messages and do not pollute versions');
    const beforeServerErrors = await evalJs(`({ ver: document.querySelector('#ver-count').textContent, projects: document.querySelectorAll('#project-list .project-item').length, msgs: document.querySelectorAll('#messages .msg').length })`);
    serverMockMode = 'disabled';
    await evalJs(`(() => {
      const c = document.querySelector('#composer-input');
      c.value = 'trigger disabled';
      c.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('#send-btn').click();
      return true;
    })()`);
    await waitUntil(() => {
      const msgs = document.querySelectorAll('#messages .msg.agent');
      const last = msgs[msgs.length - 1];
      return last && /已关闭|关闭/.test(last.textContent) && last.querySelector('.trace-step.error');
    }, 'disabled error shown', 15000);
    const disabledInfo = await evalJs(`(() => {
      const last = Array.from(document.querySelectorAll('#messages .msg.agent')).pop();
      return { text: last.textContent, ver: document.querySelector('#ver-count').textContent, projects: document.querySelectorAll('#project-list .project-item').length };
    })()`);
    check(/关闭/.test(disabledInfo.text), 'disabled 404 mapped to Chinese message', disabledInfo.text.slice(0, 120));
    check(disabledInfo.ver === beforeServerErrors.ver && disabledInfo.projects === beforeServerErrors.projects, 'disabled error does not create version/project', { before: beforeServerErrors, after: disabledInfo });

    serverMockMode = 'rate_limited';
    await evalJs(`(() => {
      const c = document.querySelector('#composer-input');
      c.value = 'trigger rate limit';
      c.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('#send-btn').click();
      return true;
    })()`);
    await waitUntil(() => {
      const msgs = document.querySelectorAll('#messages .msg.agent');
      const last = msgs[msgs.length - 1];
      return last && /频繁/.test(last.textContent) && last.querySelector('.trace-step.error');
    }, 'rate limit error shown', 15000);
    const rateInfo = await evalJs(`(() => {
      const last = Array.from(document.querySelectorAll('#messages .msg.agent')).pop();
      return { text: last.textContent, ver: document.querySelector('#ver-count').textContent, projects: document.querySelectorAll('#project-list .project-item').length };
    })()`);
    check(/频繁/.test(rateInfo.text), 'rate_limited 429 mapped to Chinese message', rateInfo.text.slice(0, 120));
    check(rateInfo.ver === beforeServerErrors.ver && rateInfo.projects === beforeServerErrors.projects, 'rate_limited error does not pollute versions', { before: beforeServerErrors, after: rateInfo });
    serverMockMode = 'ok';

    console.log('10f) Oversized share degrades payload and shows receiver notice');
    await evalJs(`(() => {
      const db = JSON.parse(localStorage.getItem('atomslab.db.v1'));
      const p = db.projects.find((x) => x.id === '${serverPid}');
      const v = p.versions[p.versions.length - 1];
      let seed = 123456789;
      let rnd = '';
      for (let i = 0; i < 20000; i++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        rnd += String.fromCharCode(33 + (seed % 90));
      }
      v.previewHtml = '<!doctype html><html><body>' + rnd + '</body></html>';
      v.files = [
        { path: 'index.html', content: '<!doctype html><html><head><link rel="stylesheet" href="styles.css"></head><body><h1 id="degraded-app">Degraded preview</h1><script src="app.js"></script></body></html>' },
        { path: 'styles.css', content: 'body{font-family:system-ui}' },
        { path: 'app.js', content: 'document.title = "degraded";' },
      ];
      localStorage.setItem('atomslab.db.v1', JSON.stringify(db));
      return true;
    })()`);
    await cdp.send('Page.reload', {}, sid);
    await waitUntil(() => document.querySelector('#ver-count') && document.querySelector('#ver-count').textContent === '1', 'degraded project reloaded', 15000);
    await evalJs(`document.querySelector('#share-btn').click(); true`);
    await waitUntil(() => !!document.querySelector('#share-url-input') && document.querySelector('#share-url-input').value.includes('#share='), 'degraded share link generated', 10000);
    const degradedShareUrl = await evalJs(`document.querySelector('#share-url-input').value`);
    check(degradedShareUrl.length < 20000, 'oversized preview_html dropped from share URL', degradedShareUrl.length);
    await cdp.send('Page.navigate', { url: degradedShareUrl }, sid);
    await waitUntilExpr(`(() => {
      const note = document.querySelector('#share-degraded');
      return !document.querySelector('#share-view').hidden && note && !note.hidden && note.textContent.trim().length > 0;
    })()`, 'degraded share notice shown', 15000);
    const degradedView = await evalJs(`({
      note: document.querySelector('#share-degraded').textContent,
      srcdocLen: document.querySelector('#share-frame').srcdoc.length,
    })`);
    check(/inline runtime|内联运行时/i.test(degradedView.note), 'receiver sees degraded share notice', degradedView.note);
    await evalJs(`document.querySelector('#share-remix-btn').click(); true`);
    await waitUntil(() => document.querySelector('#share-view').hidden && !document.querySelector('#workspace').hidden, 'degraded remix created', 10000);
    const degradedRemix = await evalJs(`(() => {
      const last = Array.from(document.querySelectorAll('#messages .msg.agent')).pop();
      return { text: last ? last.textContent : '', ver: document.querySelector('#ver-count').textContent };
    })()`);
    check(/inline runtime|内联运行时/i.test(degradedRemix.text) && degradedRemix.ver === '1', 'remixed degraded app warns and creates version', degradedRemix);

    console.log('10g) Gallery: list, read-only preview, remix and disabled state');
    const projectsBeforeGallery = await evalJs(`document.querySelectorAll('#project-list .project-item').length`);
    await evalJs(`document.querySelector('#gallery-btn').click(); true`);
    await waitUntil(() => !document.querySelector('#gallery').hidden
      && document.querySelectorAll('#gallery-grid .gal-card').length === 2, 'gallery cards loaded', 15000);
    const galleryList = await evalJs(`({
      cards: document.querySelectorAll('#gallery-grid .gal-card').length,
      prompts: Array.from(document.querySelectorAll('#gallery-grid .gal-prompt')).map(x => x.textContent),
      types: Array.from(document.querySelectorAll('#gallery-grid .gal-type')).map(x => x.textContent),
      leaksPreview: document.querySelector('#gallery-grid').innerHTML.includes('preview_html'),
      hash: location.hash,
    })`);
    check(galleryList.cards === 2 && /2048/.test(galleryList.prompts.join(' ')) && /任务清单/.test(galleryList.prompts.join(' ')), 'gallery lists public apps', galleryList.prompts);
    check(galleryList.types.includes('react') && galleryList.types.includes('vanilla'), 'gallery shows app types', galleryList.types);
    check(!galleryList.leaksPreview, 'gallery cards do not include preview_html');
    await shot('gallery-list.png');

    await evalJs(`document.querySelector('#gallery-grid [data-gallery-app="gal-1"]').click(); true`);
    await waitUntilExpr(`(() => {
      const f = document.querySelector('#gallery-frame');
      return !document.querySelector('#gallery-detail').hidden && f && f.srcdoc.includes('GALLERY_PREVIEW_gal-1')
        && f.contentDocument && f.contentDocument.querySelector('#gallery-marker');
    })()`, 'gallery detail preview rendered', 15000);
    const galleryDetail = await evalJs(`({
      marker: document.querySelector('#gallery-frame').contentDocument.querySelector('#gallery-marker').textContent,
      ready: document.querySelector('#gallery-frame').contentDocument.querySelector('#gallery-ready').textContent,
      remixDisabled: document.querySelector('#gallery-remix-btn').disabled,
      title: document.querySelector('#gallery-detail-title').textContent,
    })`);
    check(galleryDetail.marker === 'GALLERY_PREVIEW_gal-1' && galleryDetail.ready === 'gallery-preview-ok', 'gallery detail renders preview_html in iframe', galleryDetail);
    check(galleryDetail.remixDisabled === false && /2048/.test(galleryDetail.title), 'gallery detail offers remix', galleryDetail.title);
    await shot('gallery-detail.png');

    await evalJs(`document.querySelector('#gallery-remix-btn').click(); true`);
    await waitUntil(() => document.querySelector('#gallery').hidden && !document.querySelector('#workspace').hidden
      && document.querySelector('#ver-count') && document.querySelector('#ver-count').textContent === '1', 'gallery remix imported', 15000);
    const galleryRemix = await evalJs(`(() => {
      const db = JSON.parse(localStorage.getItem('atomslab.db.v1') || '{}');
      const p = (db.projects || [])[0] || {};
      const stored = localStorage.getItem('atomslab.db.v1') || '';
      return {
        projects: document.querySelectorAll('#project-list .project-item').length,
        ver: document.querySelector('#ver-count').textContent,
        badge: document.querySelector('#top-badge').textContent,
        title: document.querySelector('#top-project-title').textContent,
        stored,
      };
    })()`);
    check(galleryRemix.projects === projectsBeforeGallery + 1, 'gallery remix creates a local project', galleryRemix.projects);
    check(galleryRemix.ver === '1' && galleryRemix.stored.includes('GALLERY_PREVIEW_gal-1'), 'gallery remix imports files and previewHtml', galleryRemix.badge);
    await shot('gallery-remixed.png');

    galleryMode = 'disabled';
    await evalJs(`(() => {
      document.querySelector('#lang-btn').click();
      document.querySelector('#gallery-btn').click();
      return true;
    })()`);
    await sleep(120);
    await evalJs(`document.querySelector('#gallery-refresh').click(); true`);
    await waitUntil(() => {
      const st = document.querySelector('#gallery-state');
      return st && !st.hidden && /关闭|disabled/i.test(st.textContent);
    }, 'gallery disabled state shown', 15000);
    const galleryDisabled = await evalJs(`({
      state: document.querySelector('#gallery-state').textContent,
      cards: document.querySelectorAll('#gallery-grid .gal-card').length,
    })`);
    check(/关闭/.test(galleryDisabled.state) && galleryDisabled.cards === 0, 'gallery disabled state uses Chinese copy and clears cards', galleryDisabled);
    galleryMode = 'ok';

    console.log('10h) Isolated per-app backend runtime sandbox');
    runtimeMode = true;
    await evalJs(`document.querySelector('#brand-btn').click(); true`);
    await sleep(120);
    await evalJs(`document.querySelector('#home-templates [data-tpl="todo"]').click(); true`);
    await waitUntil(() => {
      const f = document.querySelector('#preview-frame');
      return f && f.getAttribute('src') && f.getAttribute('src').includes('/api/atoms/runtime/');
    }, 'isolated runtime src set', 30000);
    const runtimeFrame = await evalJs(`(() => {
      const f = document.querySelector('#preview-frame');
      const s = f.getAttribute('sandbox') || '';
      return { src: f.getAttribute('src'), sandbox: s, srcdocLen: (f.getAttribute('srcdoc') || '').length };
    })()`);
    check(/\/api\/atoms\/runtime\//.test(runtimeFrame.src) && !/allow-same-origin/.test(runtimeFrame.sandbox) && runtimeFrame.srcdocLen === 0,
      'iframe uses isolated sandbox src without allow-same-origin', runtimeFrame);
    const runtimeUrlObj = new URL(runtimeFrame.src);
    const rid = runtimeUrlObj.pathname.split('/api/atoms/runtime/')[1].replace(/\/$/, '');
    check(!!rid && /^proj_/.test(rid) && !!runtimeUrlObj.searchParams.get('v'), 'runtime URL uses stable project id and version snapshot', runtimeFrame.src);
    const kvUrl = `http://127.0.0.1:${mockPort}/api/atoms/runtime/${rid}/__atoms/kv`;
    const setRes = await fetch(kvUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'set', key: 'atoms_e2e', value: 'persisted' }),
    });
    const kvRead = await (await fetch(kvUrl)).json();
    check(setRes.status === 204 && kvRead.atoms_e2e === 'persisted', 'sandbox KV persists per app', kvRead);
    check((runtimeHits.get(rid) || 0) > 0, 'isolated sandbox HTML served to iframe', runtimeHits.get(rid) || 0);
    check(await evalJs(`(() => JSON.parse(localStorage.getItem('atomslab.db.v1')).projects.some(p => p.versions.some(v => v.runtimeUrl)))()`),
      'runtime URL persisted with version');
    runtimeMode = false;

    console.log('11) Console errors');
    const realErrors = consoleErrors.filter((e) => !/favicon\.ico/.test(e) && !/status of (404|429|500|503)/.test(e));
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
