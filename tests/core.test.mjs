import test from 'node:test';
import assert from 'node:assert/strict';
import * as catalog from '../js/catalog.js';
import * as llm from '../js/llm.js';
import * as agent from '../js/agent.js';
import * as runtime from '../js/runtime.js';
import * as store from '../js/store.js';
import * as messages from '../js/messages.js';

test('template catalog has 8 bilingual starting prompts', () => {
  assert.equal(catalog.TEMPLATES.length, 8);
  assert.equal(new Set(catalog.TEMPLATES.map((x) => x.id)).size, 8);
  for (const tpl of catalog.TEMPLATES) {
    assert.ok(tpl.prompt.zh.includes('做') || tpl.prompt.zh.length > 10);
    assert.ok(tpl.prompt.en.length > 10);
    assert.ok(tpl.name.zh && tpl.name.en);
  }
});

test('no deterministic app generator remains', async () => {
  for (const f of ['js/forge.js', 'js/theme.js', 'js/kinds/todo.js']) {
    await assert.rejects(() => import('../' + f), /ERR_MODULE_NOT_FOUND/);
  }
});

test('OpenCode provider is configured', () => {
  const p = llm.PROVIDERS.opencode;
  assert.ok(p);
  assert.equal(p.baseUrl, 'https://api.roroll.fun/opencode');
  assert.equal(p.model, 'deepseek-v4.1-flash');
  assert.ok(p.models.includes('deepseek-v4.1-flash'));
  assert.ok(p.models.includes('kimi-k3'));
  assert.ok(p.models.includes('glm-5.3'));
  assert.ok(p.name.zh.includes('OpenCode'));
});

test('llmConfigured requires endpoint, model and key', () => {
  assert.equal(llm.llmConfigured({}), false);
  assert.equal(llm.llmConfigured({ llm: { baseUrl: 'https://x/v1', model: 'm', apiKey: '' } }), false);
  assert.equal(llm.llmConfigured({ llm: { baseUrl: 'https://x/v1', model: 'm', apiKey: 'k' } }), true);
});

function toolCall(id, name, args) {
  return { id, type: 'function', function: { name, arguments: JSON.stringify(args) } };
}

function goodFiles() {
  return [
    { path: 'index.html', content: '<!doctype html><html><head><link rel="stylesheet" href="styles.css"></head><body><script src="app.js"></script></body></html>' },
    { path: 'styles.css', content: 'body{color:#111}' },
    { path: 'app.js', content: 'document.title = "ok";' },
  ];
}

const testSettings = { llm: { provider: 'custom', baseUrl: 'http://127.0.0.1/v1', model: 'mock-model', apiKey: 'k' } };

test('buildInitialMessages carries workspace, trims history and appends current prompt', () => {
  const history = [];
  for (let i = 0; i < 16; i += 1) history.push({ role: i % 2 ? 'assistant' : 'user', content: 'turn ' + i });
  const msgs = agent.buildInitialMessages({
    history,
    files: [{ path: 'index.html', content: '<h1>Hello</h1>' }],
    prompt: 'add search',
    lang: 'zh',
  });
  assert.equal(msgs[0].role, 'system');
  assert.ok(msgs[0].content.includes('Chinese (Simplified)'));
  assert.ok(msgs[0].content.includes('--- FILE: index.html ---'));
  assert.ok(msgs[0].content.includes('<h1>Hello</h1>'));
  assert.equal(msgs.length, 1 + agent.MAX_HISTORY_MESSAGES + 1);
  assert.equal(msgs[1].content, 'turn 4');
  assert.equal(msgs[msgs.length - 2].content, 'turn 15');
  assert.equal(msgs[msgs.length - 1].role, 'user');
  assert.equal(msgs[msgs.length - 1].content, 'add search');

  const fresh = agent.buildInitialMessages({ history: [], files: [], prompt: 'Build a habit tracker', lang: 'en' });
  assert.ok(fresh[0].content.includes('Current workspace: empty'));
  assert.ok(fresh[0].content.includes('English'));
  assert.equal(fresh.length, 2);
});

test('executeTool enforces workspace whitelist and validates files', () => {
  const ws = agent.createWorkspace(goodFiles());
  assert.equal(agent.executeTool('write_file', JSON.stringify({ path: 'evil.js', content: 'x' }), ws).ok, false);
  assert.equal(agent.executeTool('write_file', '{bad json', ws).ok, false);
  assert.equal(agent.executeTool('write_file', JSON.stringify({ path: 'styles.css', content: 42 }), ws).ok, false);
  assert.equal(agent.executeTool('delete_file', JSON.stringify({ path: 'index.html' }), ws).ok, false);
  assert.equal(agent.executeTool('nope', '{}', ws).ok, false);
  const write = agent.executeTool('write_file', JSON.stringify({ path: 'styles.css', content: 'a{}' }), ws);
  assert.equal(write.ok, true);
  assert.equal(write.lines, 1);
  const validate = agent.executeTool('validate_app', '{}', ws);
  assert.equal(validate.ok, true);
  assert.equal(validate.total, 4);
  assert.equal(agent.executeTool('delete_file', JSON.stringify({ path: 'styles.css' }), ws).ok, true);
  assert.equal(agent.workspaceFiles(ws).some((f) => f.path === 'styles.css'), false);
});

test('runAgent loops through tool calls and returns workspace + updated history', async () => {
  const seen = [];
  const events = [];
  const replies = [
    { role: 'assistant', content: '', tool_calls: goodFiles().map((f, i) => toolCall('c' + i, 'write_file', f)) },
    { role: 'assistant', content: '', tool_calls: [toolCall('c3', 'validate_app', {})] },
    { role: 'assistant', content: 'Built the app.' },
  ];
  const res = await agent.runAgent({
    settings: testSettings,
    prompt: 'build a task list',
    files: [],
    history: [{ role: 'user', content: 'hello' }, { role: 'assistant', content: 'hi' }],
    lang: 'en',
    chat: async ({ messages, tools }) => {
      seen.push(messages.slice());
      assert.equal(tools.length, 3);
      return replies.shift();
    },
    onEvent: (e) => events.push(e),
  });
  assert.equal(res.rounds, 3);
  assert.equal(res.toolCalls, 4);
  assert.equal(res.summary, 'Built the app.');
  assert.equal(res.files.length, 3);
  assert.equal(res.files[0].path, 'index.html');
  assert.equal(res.history.length, 4);
  assert.equal(res.history[2].role, 'user');
  assert.equal(res.history[2].content, 'build a task list');
  assert.equal(res.history[3].content, 'Built the app.');
  assert.ok(seen[1].some((m) => m.role === 'tool'));
  assert.ok(seen[1].some((m) => m.role === 'assistant' && Array.isArray(m.tool_calls)));
  assert.equal(events.filter((e) => e.type === 'model-start').length, 3);
  assert.equal(events.filter((e) => e.type === 'tool-end').length, 4);
  assert.equal(events.filter((e) => e.type === 'tool-end').pop().result.ok, true);
});

test('runAgent feeds validation failures back and applies the fix', async () => {
  const brokenFiles = goodFiles().map((f, i) => i === 1 ? { ...f, content: 'body{color:red' } : f);
  const fixCss = [{ path: 'styles.css', content: 'body{color:red}' }];
  const replies = [
    { role: 'assistant', content: '', tool_calls: brokenFiles.map((f, i) => toolCall('a' + i, 'write_file', f)) },
    { role: 'assistant', content: '', tool_calls: [toolCall('v1', 'validate_app', {})] },
    { role: 'assistant', content: '', tool_calls: fixCss.map((f, i) => toolCall('b' + i, 'write_file', f)) },
    { role: 'assistant', content: '', tool_calls: [toolCall('v2', 'validate_app', {})] },
    { role: 'assistant', content: 'Fixed the CSS.' },
  ];
  const results = [];
  const res = await agent.runAgent({
    settings: testSettings,
    prompt: 'build',
    files: [],
    history: [],
    lang: 'en',
    chat: async () => replies.shift(),
    onEvent: (e) => { if (e.type === 'tool-end' && e.name === 'validate_app') results.push(e.result); },
  });
  assert.equal(res.rounds, 5);
  assert.equal(results.length, 2);
  assert.equal(results[0].ok, false);
  assert.equal(results[0].failed[0].id, 'css');
  assert.equal(results[1].ok, true);
  assert.equal(res.files.find((f) => f.path === 'styles.css').content, fixCss[0].content);
});

test('runAgent enforces maxRounds and requires index.html', async () => {
  await assert.rejects(() => agent.runAgent({
    settings: testSettings,
    prompt: 'x',
    files: [],
    history: [],
    lang: 'en',
    maxRounds: 2,
    chat: async () => ({ role: 'assistant', content: '', tool_calls: [toolCall('t', 'validate_app', {})] }),
  }), /did not finish within 2 rounds/);

  await assert.rejects(() => agent.runAgent({
    settings: testSettings,
    prompt: 'x',
    files: [],
    history: [],
    lang: 'en',
    chat: async () => ({ role: 'assistant', content: 'done' }),
  }), /without an index\.html/);
});

test('chatCompletion sends tools, auth and session headers and surfaces API errors', async () => {
  const prevFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url, init, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: '', tool_calls: [] } }] }), { status: 200 });
  };
  try {
    const msg = await llm.chatCompletion({
      settings: { llm: { baseUrl: 'https://api.roroll.fun/opencode', model: 'm', apiKey: 'k' } },
      messages: [{ role: 'user', content: 'hi' }],
      tools: agent.TOOLS,
    });
    assert.equal(captured.url, 'https://api.roroll.fun/opencode/chat/completions');
    assert.equal(captured.init.headers.Authorization, 'Bearer k');
    assert.ok(captured.init.headers['x-opencode-session']);
    assert.equal(captured.body.tools.length, 3);
    assert.equal(captured.body.tool_choice, 'auto');
    assert.deepEqual(msg.tool_calls, []);
  } finally {
    globalThis.fetch = prevFetch;
  }

  globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'bad key' } }), { status: 401 });
  try {
    await assert.rejects(() => llm.chatCompletion({
      settings: { llm: { baseUrl: 'https://x/v1', model: 'm', apiKey: 'k' } },
      messages: [],
    }), /Model API error \(401\): bad key/);
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test('validateFiles checks structure, CSS balance, JS syntax and external deps', () => {
  const good = [
    { path: 'index.html', content: '<!doctype html><html><head><link rel="stylesheet" href="styles.css"></head><body><script src="app.js"></script></body></html>' },
    { path: 'styles.css', content: 'body{color:#111}' },
    { path: 'app.js', content: 'document.title = "ok";' },
  ];
  assert.equal(catalog.validateFiles(good).ok, true);
  assert.equal(catalog.validateFiles(good).passed, 4);

  const badJs = good.map((f, i) => i === 2 ? { ...f, content: 'function broken( {' } : f);
  const v1 = catalog.validateFiles(badJs);
  assert.equal(v1.checks.find((c) => c.id === 'js').ok, false);

  const badCss = good.map((f, i) => i === 1 ? { ...f, content: 'body{color:red' } : f);
  assert.equal(catalog.validateFiles(badCss).checks.find((c) => c.id === 'css').ok, false);

  const external = good.map((f, i) => i === 0 ? { ...f, content: '<!doctype html><html><head><script src="https://cdn.example.com/a.js"></script></head><body></body></html>' } : f);
  assert.equal(catalog.validateFiles(external).checks.find((c) => c.id === 'offline').ok, false);
});

test('combineFiles inlines external stylesheet and script references', () => {
  const html = catalog.combineFiles([
    { path: 'index.html', content: '<!doctype html><html><head><link rel="stylesheet" href="./styles.css"></head><body><script src="./app.js"></script></body></html>' },
    { path: 'styles.css', content: 'body{color:red}' },
    { path: 'app.js', content: 'console.log("hi");' },
  ]);
  assert.ok(html.includes('<style>\nbody{color:red}\n</style>'));
  assert.ok(html.includes('<script>\nconsole.log("hi");\n</script>'));
  assert.ok(!/<(?:script|link)[^>]+(?:src|href)=/i.test(html));
});

test('generic edit suggestions are localized and non-empty', () => {
  for (const lang of ['zh', 'en']) {
    const chips = catalog.suggestionsFor(lang);
    assert.ok(chips.length >= 4);
    for (const c of chips) assert.ok(c.label && c.prompt);
  }
});

test('languageFromPrompt detects CJK', () => {
  assert.equal(catalog.languageFromPrompt('做一个任务清单'), 'zh');
  assert.equal(catalog.languageFromPrompt('Build a task manager'), 'en');
});

function makeMemoryStorage(limit) {
  const map = new Map();
  return {
    _map: map,
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) {
      const str = String(v);
      if (limit && str.length > limit) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      map.set(k, str);
    },
    removeItem(k) { map.delete(k); },
    clear() { map.clear(); },
  };
}

async function withMockFetch(handler, fn) {
  const prev = globalThis.fetch;
  globalThis.fetch = handler;
  try {
    return await fn();
  } finally {
    globalThis.fetch = prev;
  }
}

function withLocalStorage(storage, fn) {
  const prev = globalThis.localStorage;
  globalThis.localStorage = storage;
  const restore = () => {
    if (prev === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prev;
  };
  try {
    const out = fn();
    if (out && typeof out.then === 'function') return out.finally(restore);
    restore();
    return out;
  } catch (err) {
    restore();
    throw err;
  }
}

test('submitAtomsTask posts generate payload and parses 202 task', async () => {
  let captured;
  await withMockFetch(async (url, init) => {
    captured = { url, init, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ ok: true, task_id: 'task_123', status: 'queued' }), { status: 202 });
  }, async () => {
    const out = await llm.submitAtomsTask({
      baseUrl: 'http://127.0.0.1:9999/atoms/',
      prompt: 'build a todo app',
      lang: 'zh',
      files: goodFiles(),
      history: [{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'hello' }, { role: 'system', content: 'drop me' }],
    });
    assert.deepEqual(out, { taskId: 'task_123', status: 'queued' });
  });
  assert.equal(captured.url, 'http://127.0.0.1:9999/atoms/generate');
  assert.equal(captured.init.method, 'POST');
  assert.equal(captured.init.headers['Content-Type'], 'application/json');
  assert.equal(captured.body.prompt, 'build a todo app');
  assert.equal(captured.body.lang, 'zh');
  assert.equal(captured.body.files.length, 3);
  assert.equal(captured.body.history.length, 2);
  assert.equal(captured.body.history[0].role, 'user');
});

test('submitAtomsTask maps server error codes to readable Chinese messages', async () => {
  const cases = [
    [400, { ok: false, error: { code: 'prompt_too_long', message: 'too long' } }, 'prompt_too_long', /过长/],
    [413, { ok: false, error: { code: 'payload_too_large', message: 'too big' } }, 'payload_too_large', /过大/],
    [429, { ok: false, error: { code: 'rate_limited', message: 'slow' } }, 'rate_limited', /频繁/],
    [404, { ok: false, error: { code: 'disabled', message: 'off' } }, 'disabled', /已关闭/],
    [404, { ok: false, error: { code: 'not_found', message: 'gone' } }, 'not_found', /不存在/],
    [500, { ok: false, error: { code: 'busy', message: 'busy' } }, 'busy', /繁忙|正忙/],
    [400, { ok: false, error: { code: 'daily_limit', message: 'done' } }, 'daily_limit', /上限/],
    [500, { ok: false, error: { code: 'internal', message: 'boom' } }, 'internal', /内部错误/],
  ];
  for (const [status, body, code, re] of cases) {
    await withMockFetch(async () => new Response(JSON.stringify(body), { status }), async () => {
      await assert.rejects(() => llm.submitAtomsTask({ baseUrl: 'http://x/atoms', prompt: 'p', retryBaseMs: 1 }), (err) => {
        assert.equal(err.name, 'AtomsServerError');
        assert.equal(err.code, code);
        assert.equal(err.status, status);
        assert.match(err.message, re);
        return true;
      });
    });
  }
  await withMockFetch(async () => new Response('not json', { status: 503 }), async () => {
    await assert.rejects(() => llm.submitAtomsTask({ baseUrl: 'http://x/atoms', prompt: 'p', retryBaseMs: 1 }), (err) => {
      assert.equal(err.code, 'internal');
      return true;
    });
  });
  await withMockFetch(async () => { throw new TypeError('fetch failed'); }, async () => {
    await assert.rejects(() => llm.submitAtomsTask({ baseUrl: 'http://x/atoms', prompt: 'p', retryBaseMs: 1 }), (err) => {
      assert.equal(err.code, 'network');
      assert.match(err.message, /无法连接/);
      return true;
    });
  });
  assert.equal(llm.ATOMS_SERVER_BASE, 'https://api.roroll.fun/api/atoms');
  assert.match(llm.atomsErrorMessage('expired'), /过期/);
  assert.match(llm.atomsErrorMessage('timeout'), /超时/);
});

test('pollAtomsTask parses progress/result and expired status', async () => {
  const payload = {
    ok: true,
    task_id: 't9',
    status: 'running',
    stage: 'agent',
    progress: { round: 2, max_rounds: 8, tool_calls: 3 },
  };
  await withMockFetch(async () => new Response(JSON.stringify(payload), { status: 200 }), async () => {
    const task = await llm.pollAtomsTask({ baseUrl: 'http://x/atoms', taskId: 't9' });
    assert.equal(task.taskId, 't9');
    assert.equal(task.status, 'running');
    assert.equal(task.stage, 'agent');
    assert.equal(task.progress.round, 2);
    assert.equal(task.progress.tool_calls, 3);
  });
  await withMockFetch(async () => new Response(JSON.stringify({
    ok: true, task_id: 't9', status: 'succeeded', stage: 'done',
    result: { summary: 'ok', files: goodFiles(), preview_html: '<html></html>' },
  }), { status: 200 }), async () => {
    const task = await llm.pollAtomsTask({ baseUrl: 'http://x/atoms', taskId: 't9' });
    assert.equal(task.status, 'succeeded');
    assert.equal(task.result.summary, 'ok');
  });
  await withMockFetch(async () => new Response(JSON.stringify({
    ok: true, task_id: 't9', status: 'expired', stage: 'done', error: { code: 'expired', message: 'gone' },
  }), { status: 200 }), async () => {
    const task = await llm.pollAtomsTask({ baseUrl: 'http://x/atoms', taskId: 't9' });
    assert.equal(task.status, 'expired');
    assert.equal(task.error.code, 'expired');
  });
  await withMockFetch(async () => new Response(JSON.stringify({
    ok: false, error: { code: 'disabled', message: 'off' },
  }), { status: 404 }), async () => {
    await assert.rejects(() => llm.pollAtomsTask({ baseUrl: 'http://x/atoms', taskId: 't1' }), (err) => {
      assert.equal(err.code, 'disabled');
      return true;
    });
  });
});

test('pollAtomsTask backs off on transient 429 rate_limited and surfaces other 429 codes', async () => {
  let calls = 0;
  await withMockFetch(async () => {
    calls += 1;
    if (calls <= 2) {
      return new Response(JSON.stringify({ ok: false, error: { code: 'rate_limited', message: 'too many queries, please retry later' } }), { status: 429 });
    }
    return new Response(JSON.stringify({ ok: true, task_id: 't9', status: 'succeeded', stage: 'done', result: { summary: 'ok' } }), { status: 200 });
  }, async () => {
    const task = await llm.pollAtomsTask({ baseUrl: 'http://x/atoms', taskId: 't9', retryBaseMs: 1 });
    assert.equal(task.status, 'succeeded');
    assert.equal(calls, 3);
  });
  assert.equal(llm.ATOMS_POLL_INTERVAL_MS, 2500);
  calls = 0;
  await withMockFetch(async () => {
    calls += 1;
    return new Response(JSON.stringify({ ok: false, error: { code: 'daily_limit', message: 'done' } }), { status: 429 });
  }, async () => {
    await assert.rejects(() => llm.pollAtomsTask({ baseUrl: 'http://x/atoms', taskId: 't9', retryBaseMs: 1 }), (err) => {
      assert.equal(err.code, 'daily_limit');
      return true;
    });
  });
  assert.equal(calls, 1);
});

test('runAtomsTask polls until success, emits progress and supports timeout/abort', async () => {
  const polls = [
    { ok: true, task_id: 't1', status: 'queued', stage: 'prepare', progress: { round: 0, tool_calls: 0 } },
    { ok: true, task_id: 't1', status: 'running', stage: 'agent', progress: { round: 1, tool_calls: 2 } },
    { ok: true, task_id: 't1', status: 'succeeded', stage: 'done', progress: { round: 2, tool_calls: 4 }, result: { summary: 'done' } },
  ];
  const events = [];
  let gets = 0;
  await withMockFetch(async (url, init) => {
    if (init.method === 'POST') return new Response(JSON.stringify({ ok: true, task_id: 't1', status: 'queued' }), { status: 202 });
    gets += 1;
    return new Response(JSON.stringify(polls[Math.min(gets - 1, polls.length - 1)]), { status: 200 });
  }, async () => {
    const out = await llm.runAtomsTask({
      baseUrl: 'http://x/atoms', prompt: 'p', pollIntervalMs: 0, onEvent: (e) => events.push(e),
    });
    assert.equal(out.status, 'succeeded');
    assert.equal(out.result.summary, 'done');
  });
  assert.equal(gets, 3);
  assert.equal(events[0].type, 'submitted');
  assert.equal(events.filter((e) => e.type === 'progress').length, 3);

  await withMockFetch(async (url, init) => {
    if (init.method === 'POST') return new Response(JSON.stringify({ ok: true, task_id: 't2', status: 'queued' }), { status: 202 });
    return new Response(JSON.stringify({ ok: true, task_id: 't2', status: 'running', stage: 'agent', progress: {} }), { status: 200 });
  }, async () => {
    await assert.rejects(() => llm.runAtomsTask({
      baseUrl: 'http://x/atoms', prompt: 'p', pollIntervalMs: 20, overallTimeoutMs: 45,
    }), (err) => {
      assert.equal(err.code, 'timeout');
      assert.match(err.message, /超时/);
      return true;
    });
  });

  const ctrl = new AbortController();
  await withMockFetch(async (url, init) => {
    if (init.method === 'POST') return new Response(JSON.stringify({ ok: true, task_id: 't3', status: 'queued' }), { status: 202 });
    ctrl.abort();
    return new Response(JSON.stringify({ ok: true, task_id: 't3', status: 'running', stage: 'agent', progress: {} }), { status: 200 });
  }, async () => {
    await assert.rejects(() => llm.runAtomsTask({
      baseUrl: 'http://x/atoms', prompt: 'p', signal: ctrl.signal, pollIntervalMs: 10,
    }), (err) => {
      assert.equal(err.name, 'AbortError');
      return true;
    });
  });
});

test('runTask failure/expired maps to readable server errors', async () => {
  for (const item of [
    { status: 'failed', error: { code: 'rate_limited', message: 'limit' }, re: /频繁/, code: 'rate_limited' },
    { status: 'expired', error: { code: 'expired', message: 'expired' }, re: /过期/, code: 'expired' },
  ]) {
    await withMockFetch(async (url, init) => {
      if (init.method === 'POST') return new Response(JSON.stringify({ ok: true, task_id: 'tf', status: 'queued' }), { status: 202 });
      return new Response(JSON.stringify({ ok: true, task_id: 'tf', ...item }), { status: 200 });
    }, async () => {
      await assert.rejects(() => llm.runAtomsTask({ baseUrl: 'http://x/atoms', prompt: 'p', pollIntervalMs: 0 }), (err) => {
        assert.equal(err.code, item.code);
        assert.match(err.message, item.re);
        return true;
      });
    });
  }
});

test('runServerAgent maps progress to trace events and returns validated result', async () => {
  const events = [];
  const result = {
    summary: 'Built server app',
    app_type: 'react',
    files: [
      { path: 'evil.js', content: 'nope' },
      { path: 'index.html', content: '<!doctype html><html><body><div id="root"></div><script src="vendor/react.js"></script></body></html>' },
      { path: 'styles.css', content: 'body{margin:0}' },
      { path: 'app.js', content: 'const App = () => <div>Hi</div>;' },
    ],
    preview_html: '<!doctype html><html><body><div id="server-preview">ok</div></body></html>',
    validation: {
      verdict: 'fail',
      issues: [{ type: 'a11y', message: 'Missing label', severity: 'warn' }],
      duration_ms: 321,
    },
    meta: { model: 'atoms-mock', rounds: 2, tool_calls: 3, duration_ms: 777 },
  };
  let capturedArgs;
  const res = await agent.runServerAgent({
    settings: { server: { enabled: true, baseUrl: 'http://127.0.0.1:1234/atoms' } },
    prompt: 'build it',
    files: [],
    history: [{ role: 'user', content: 'old' }],
    lang: 'en',
    onEvent: (e) => events.push(e),
    runTask: async (args) => {
      capturedArgs = args;
      args.onEvent({ type: 'submitted', taskId: 'tx', status: 'queued', stage: 'prepare' });
      args.onEvent({ type: 'progress', taskId: 'tx', status: 'running', stage: 'agent', progress: { round: 1, tool_calls: 1 } });
      args.onEvent({ type: 'progress', taskId: 'tx', status: 'running', stage: 'agent', progress: { round: 2, tool_calls: 3 } });
      return { taskId: 'tx', status: 'succeeded', stage: 'done', progress: { round: 2, tool_calls: 3 }, result };
    },
  });
  assert.equal(capturedArgs.baseUrl, 'http://127.0.0.1:1234/atoms');
  assert.equal(events.filter((e) => e.type === 'model-start').length, 2);
  assert.equal(events.filter((e) => e.type === 'model-end').length, 2);
  assert.equal(events.filter((e) => e.type === 'tool-start').length, 3);
  assert.equal(events.filter((e) => e.type === 'tool-end').length, 3);
  assert.equal(res.summary, 'Built server app');
  assert.deepEqual(res.files.map((f) => f.path), ['index.html', 'styles.css', 'app.js']);
  assert.equal(res.files.some((f) => f.path === 'evil.js'), false);
  assert.equal(res.previewHtml, result.preview_html);
  assert.equal(res.validation.verdict, 'fail');
  assert.equal(res.validation.ok, false);
  assert.equal(res.validation.passed, 0);
  assert.equal(res.validation.total, 1);
  assert.equal(res.validation.duration_ms, 321);
  assert.equal(res.rounds, 2);
  assert.equal(res.toolCalls, 3);
  assert.equal(res.durationMs, 777);
  assert.equal(res.meta.model, 'atoms-mock');
  assert.equal(res.history.length, 3);
  assert.equal(res.history[1].content, 'build it');
  assert.equal(res.history[2].content, 'Built server app');

  // preview_html fallback to index.html when files are missing/invalid
  const fallback = await agent.runServerAgent({
    settings: { server: { baseUrl: 'http://x/atoms' } },
    prompt: 'p', files: [], history: [], lang: 'zh',
    runTask: async () => ({
      status: 'succeeded', stage: 'done', progress: {},
      result: { summary: 'ok', files: [{ path: '../evil.js', content: 'x' }], preview_html: '<!doctype html><html><body>preview</body></html>' },
    }),
  });
  assert.equal(fallback.files.length, 1);
  assert.equal(fallback.files[0].path, 'index.html');
  assert.ok(fallback.files[0].content.includes('preview'));
  assert.equal(fallback.validation.verdict, 'pass');

  // invalid files without preview_html -> readable invalid_result error
  await assert.rejects(() => agent.runServerAgent({
    settings: { server: { baseUrl: 'http://x/atoms' } },
    prompt: 'p', files: [], history: [], lang: 'en',
    runTask: async () => ({
      status: 'succeeded', stage: 'done', progress: {},
      result: { summary: 'ok', files: [{ path: 'evil.js', content: 'x' }] },
    }),
  }), (err) => {
    assert.equal(err.code, 'invalid_result');
    assert.match(err.message, /产物无效/);
    return true;
  });

  // final result-only response still emits model events
  const events2 = [];
  await agent.runServerAgent({
    settings: { server: { baseUrl: 'http://x/atoms' } },
    prompt: 'p', files: [], history: [], lang: 'en',
    onEvent: (e) => events2.push(e),
    runTask: async () => ({ status: 'succeeded', stage: 'done', progress: {}, result: { summary: 'ok', files: goodFiles(), preview_html: '<!doctype html><html><body>ok</body></html>' } }),
  });
  assert.equal(events2.filter((e) => e.type === 'model-start').length, 1);
  assert.equal(events2.filter((e) => e.type === 'model-end').length, 1);
});

test('previewHtmlFor prefers previewHtml then falls back to combined files', () => {
  const files = goodFiles();
  assert.equal(catalog.previewHtmlFor({ previewHtml: '<html>SERVER</html>', files }), '<html>SERVER</html>');
  const combined = catalog.previewHtmlFor({ previewHtml: '', files });
  assert.ok(combined.includes('<style>'));
  assert.ok(combined.includes('document.title = "ok"'));
  assert.equal(catalog.previewHtmlFor(files), combined);
});

test('validateFiles skips JS syntax check for server previews and allows vendor refs', () => {
  const jsx = [
    { path: 'index.html', content: '<!doctype html><html><head><link rel="stylesheet" href="styles.css"><script src="vendor/react.js"></script></head><body><div id="root"></div><script src="app.js"></script></body></html>' },
    { path: 'styles.css', content: 'body{margin:0}' },
    { path: 'app.js', content: 'function App(){ return <div className="x">Hi</div>; }' },
  ];
  const local = catalog.validateFiles(jsx);
  assert.equal(local.checks.find((c) => c.id === 'js').ok, false);
  const server = catalog.validateFiles(jsx, { previewHtml: '<!doctype html><html><body>built</body></html>' });
  assert.equal(server.checks.find((c) => c.id === 'js').ok, true);
  assert.equal(server.checks.find((c) => c.id === 'offline').ok, true);
  assert.equal(server.ok, true);
  assert.equal(server.total, 4);
  const asVersion = catalog.validateFiles({ files: jsx, previewHtml: '<!doctype html><html></html>', validation: { verdict: 'pass' } });
  assert.equal(asVersion.checks.find((c) => c.id === 'js').ok, true);
  const external = jsx.map((f, i) => i === 0 ? { ...f, content: f.content.replace('vendor/react.js', 'https://cdn.example.com/react.js') } : f);
  assert.equal(catalog.validateFiles(external, { previewHtml: '<!doctype html><html></html>' }).checks.find((c) => c.id === 'offline').ok, false);
});

test('store settings defaults server mode and preserves legacy byok data', () => {
  withLocalStorage(makeMemoryStorage(), () => {
    const defaults = store.loadSettings();
    assert.equal(defaults.server.enabled, true);
    assert.equal(defaults.server.baseUrl, llm.ATOMS_SERVER_BASE);
    assert.equal(defaults.llm.provider, 'opencode');
  });
  withLocalStorage(makeMemoryStorage(), () => {
    globalThis.localStorage.setItem('atomslab.settings.v1', JSON.stringify({
      theme: 'dark', uiLang: 'zh',
      llm: { provider: 'custom', baseUrl: 'http://x/v1', model: 'm', apiKey: 'k' },
    }));
    const s = store.loadSettings();
    assert.equal(s.server.enabled, true);
    assert.equal(s.server.baseUrl, llm.ATOMS_SERVER_BASE);
    assert.equal(s.llm.apiKey, 'k');
  });
  withLocalStorage(makeMemoryStorage(), () => {
    globalThis.localStorage.setItem('atomslab.settings.v1', JSON.stringify({
      theme: 'light', uiLang: 'en',
      llm: { provider: 'custom', baseUrl: 'http://x/v1', model: 'm', apiKey: 'k' },
      server: { enabled: false, baseUrl: 'http://127.0.0.1:9000/atoms' },
    }));
    const s = store.loadSettings();
    assert.equal(s.server.enabled, false);
    assert.equal(s.server.baseUrl, 'http://127.0.0.1:9000/atoms');
  });
});

test('store saves version metadata, exports/imports previewHtml and degrades oversized shares', async () => {
  await withLocalStorage(makeMemoryStorage(), async () => {
    const project = store.createProject('Server app', 'en');
    const validation = { verdict: 'pass', issues: [], duration_ms: 12 };
    const version = store.appendVersion(project, {
      prompt: 'p', summary: 's', files: goodFiles(),
      previewHtml: '<!doctype html><html><body>SERVER PREVIEW</body></html>',
      validation, meta: { model: 'atoms-mock', rounds: 2 },
    });
    assert.equal(version.previewHtml, '<!doctype html><html><body>SERVER PREVIEW</body></html>');
    assert.deepEqual(version.validation, validation);
    assert.deepEqual(version.meta, { model: 'atoms-mock', rounds: 2 });
    assert.equal(store.exportStandaloneHtml(version), version.previewHtml);
    assert.ok(store.exportStandaloneHtml({ files: goodFiles() }).includes('<style>'));

    const encoded = await store.encodeShare(project, version);
    const decoded = await store.decodeShare(encoded);
    assert.equal(decoded.previewHtml, version.previewHtml);
    assert.deepEqual(decoded.validation, validation);
    assert.equal(decoded.preview_degraded, false);
    const imported = store.validateImportedProject(decoded);
    assert.equal(imported.previewHtml, version.previewHtml);
    assert.deepEqual(imported.validation, validation);
    assert.equal(imported.preview_degraded, false);

    let seed = 123456789;
    let random = '';
    for (let i = 0; i < 40000; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      random += String.fromCharCode(33 + (seed % 90));
    }
    const huge = store.appendVersion(project, {
      prompt: 'huge', summary: 'huge', files: goodFiles(),
      previewHtml: '<!doctype html><html><body>' + random + '</body></html>',
      validation,
    });
    const degradedShare = await store.encodeShare(project, huge);
    const degradedDecoded = await store.decodeShare(degradedShare);
    assert.equal(degradedDecoded.preview_degraded, true);
    assert.equal(degradedDecoded.previewHtml, '');
    assert.equal(degradedDecoded.files.length, 3);
    assert.deepEqual(degradedDecoded.validation, validation);
    assert.equal(store.validateImportedProject(degradedDecoded).preview_degraded, true);
  });
});

test('store save degrades gracefully on quota: strips old previewHtml then trims old versions', async () => {
  const preview = '<!doctype html><html><body>' + 'P'.repeat(600) + '</body></html>';
  const mkDB = () => {
    const project = store.createProject('Quota', 'en');
    const realFiles = [{ path: 'index.html', content: '<!doctype html><html><body>tiny</body></html>' }];
    const v1 = store.appendVersion(project, { prompt: 'v1', files: realFiles, previewHtml: preview });
    const v2 = store.appendVersion(project, { prompt: 'v2', files: realFiles, previewHtml: preview });
    const v3 = store.appendVersion(project, { prompt: 'v3', files: realFiles, previewHtml: preview });
    return { db: { version: 1, projects: [project] }, project, v1, v2, v3 };
  };

  {
    const storage = makeMemoryStorage();
    const { db, v1, v3 } = mkDB();
    db.extra = 'X'.repeat(0);
    const full = JSON.stringify(db).length;
    storage._limit = full - 700;
    storage.setItem = function (k, v) {
      const str = String(v);
      if (str.length > (storage._limit || Infinity)) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      this._map.set(k, str);
    };
    withLocalStorage(storage, () => {
      const res = store.saveDBWithReport(db);
      assert.equal(res.ok, true);
      assert.equal(res.degraded, true);
      assert.ok(res.strippedPreview >= 1);
      assert.equal(res.trimmedVersions, 0);
    });
    assert.equal(v1.previewHtml, '');
    assert.equal(v3.previewHtml, preview);
    assert.equal(db.projects[0].versions.length, 3);
    assert.equal(db.projects[0].activeVersionId, v3.id);
    assert.ok(storage.getItem('atomslab.db.v1').includes('"idx":3'));
  }

  {
    const storage = makeMemoryStorage();
    const { db, project, v1, v2, v3 } = mkDB();
    const big = 'F'.repeat(2500);
    v1.files = [{ path: 'index.html', content: big }];
    v2.files = [{ path: 'index.html', content: big }];
    v3.files = [{ path: 'index.html', content: '<!doctype html><html><body>cur</body></html>' }];
    const activeOnlySize = JSON.stringify({ version: 1, projects: [{ ...project, versions: [v3] }] }).length;
    storage.setItem = function (k, v) {
      const str = String(v);
      if (str.length > activeOnlySize + 20) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      this._map.set(k, str);
    };
    withLocalStorage(storage, () => {
      const res = store.saveDBWithReport(db);
      assert.equal(res.ok, true);
      assert.equal(res.degraded, true);
      assert.ok(res.trimmedVersions >= 1);
    });
    assert.equal(project.versions.length, 1);
    assert.equal(project.versions[0].id, v3.id);
    assert.equal(project.activeVersionId, v3.id);
    assert.equal(project.versions[0].previewHtml, preview);
  }

  {
    const storage = makeMemoryStorage(10);
    const { db, v3 } = mkDB();
    withLocalStorage(storage, () => {
      let res;
      assert.doesNotThrow(() => { res = store.saveDBWithReport(db); });
      assert.equal(res.ok, false);
      assert.equal(res.degraded, true);
      assert.equal(db.projects[0].versions.some((v) => v.id === v3.id), true);
    });
  }
});


test('listAtomsApps paginates public gallery and maps disabled errors', async () => {
  let captured;
  await withMockFetch(async (url, init) => {
    captured = { url, init };
    return new Response(JSON.stringify({
      ok: true,
      apps: [
        { id: 'app-1', prompt: 'build a game', app_type: 'react', created_at: '2026-12-28T10:00:00Z', model: 'opencode/hy4-flash', rounds: 3, tool_calls: 4, duration_ms: 1200, preview_bytes: 4096, verdict: 'pass' },
      ],
      total: 3,
      limit: 2,
      offset: 2,
    }), { status: 200 });
  }, async () => {
    const out = await llm.listAtomsApps({ baseUrl: 'http://127.0.0.1:9/atoms/', limit: 2, offset: 2 });
    assert.equal(out.apps.length, 1);
    assert.equal(out.total, 3);
    assert.equal(out.limit, 2);
    assert.equal(out.offset, 2);
    assert.equal(out.apps[0].preview_bytes, 4096);
  });
  assert.equal(captured.url, 'http://127.0.0.1:9/atoms/apps?limit=2&offset=2');
  assert.equal(captured.init.method, 'GET');

  await withMockFetch(async () => new Response(JSON.stringify({ ok: false, error: { code: 'disabled', message: 'off' } }), { status: 404 }), async () => {
    await assert.rejects(() => llm.listAtomsApps({ baseUrl: 'http://x/atoms' }), (err) => {
      assert.equal(err.name, 'AtomsServerError');
      assert.equal(err.code, 'disabled');
      return true;
    });
  });
});

test('getAtomsApp fetches detail and accepts flat or nested payloads', async () => {
  const detail = {
    id: 'app-1',
    prompt: 'build a game',
    lang: 'zh',
    app_type: 'react',
    files: goodFiles(),
    preview_html: '<!doctype html><html><body>GALLERY_PREVIEW</body></html>',
    validation: { verdict: 'pass', issues: [], duration_ms: 12 },
    meta: { model: 'opencode/hy4-flash', rounds: 3, tool_calls: 4, duration_ms: 1200 },
    created_at: '2026-12-28T10:00:00Z',
  };
  let capturedUrl = '';
  await withMockFetch(async (url) => {
    capturedUrl = url;
    return new Response(JSON.stringify({ ok: true, ...detail }), { status: 200 });
  }, async () => {
    const out = await llm.getAtomsApp({ baseUrl: 'http://x/atoms', id: 'app-1' });
    assert.equal(out.id, 'app-1');
    assert.equal(out.preview_html.includes('GALLERY_PREVIEW'), true);
  });
  assert.equal(capturedUrl, 'http://x/atoms/apps/app-1');

  await withMockFetch(async () => new Response(JSON.stringify({ ok: false, error: { code: 'not_found', message: 'missing' } }), { status: 404 }), async () => {
    await assert.rejects(() => llm.getAtomsApp({ baseUrl: 'http://x/atoms', id: 'nope' }), (err) => {
      assert.equal(err.code, 'not_found');
      return true;
    });
  });
  await assert.rejects(() => llm.getAtomsApp({ baseUrl: 'http://x/atoms', id: '' }), (err) => {
    assert.equal(err.code, 'invalid_request');
    return true;
  });
});

test('publicAppToImport reuses share normalization, validates files and flags degraded preview', () => {
  const detail = {
    id: 'app-1',
    prompt: '做一个 2048 游戏',
    lang: 'zh',
    files: goodFiles(),
    preview_html: '<!doctype html><html><body>PREVIEW</body></html>',
    validation: { verdict: 'pass', issues: [], duration_ms: 5 },
    meta: { model: 'opencode/hy4-flash', rounds: 2, tool_calls: 3, duration_ms: 1000 },
  };
  const imported = store.publicAppToImport(detail);
  assert.ok(imported);
  assert.equal(imported.title, '做一个 2048 游戏');
  assert.equal(imported.spec.lang, 'zh');
  assert.equal(imported.spec.provider, 'atoms-gallery');
  assert.equal(imported.previewHtml, detail.preview_html);
  assert.equal(imported.preview_degraded, false);
  assert.equal(imported.files.length, 3);
  assert.equal(imported.meta.model, 'opencode/hy4-flash');

  const degraded = store.publicAppToImport({ ...detail, preview_html: '' });
  assert.ok(degraded);
  assert.equal(degraded.previewHtml, '');
  assert.equal(degraded.preview_degraded, true);
  assert.ok(catalog.previewHtmlFor({ files: degraded.files, previewHtml: degraded.previewHtml }).includes('<style>'));

  assert.equal(store.publicAppToImport({ ...detail, files: [{ path: 'other.txt', content: 'x' }] }), null);
  assert.equal(store.publicAppToImport(null), null);
  assert.throws(() => store.decodeShareObject({ v: 1, files: [] }), /Invalid share payload/);
});

test('message signatures stay stable across polling and change only on content or locale', () => {
  const user = { role: 'user', content: 'build a counter' };
  const agent = {
    role: 'agent',
    content: 'Done',
    meta: { idx: 1, model: 'atoms-server', steps: [{ label: 'Prepare', detail: 'server', status: 'done' }] },
  };
  const u1 = messages.messageSignature(user, 'zh');
  const a1 = messages.messageSignature(agent, 'zh');
  const row = messages.runHeaderSignature({ projectId: 'p1', steps: [] }, 'zh');
  assert.equal(messages.messageSignature(user, 'zh'), u1);
  assert.equal(messages.messageSignature(agent, 'zh'), a1);
  assert.equal(messages.runHeaderSignature({ projectId: 'p1', steps: [{ status: 'running' }] }, 'zh'), row);
  assert.notEqual(messages.messageSignature(user, 'en'), u1);
  assert.notEqual(messages.messageSignature(agent, 'en'), a1);
  assert.notEqual(messages.runHeaderSignature({ projectId: 'p1', steps: [] }, 'en'), row);
  assert.notEqual(messages.messageSignature({ ...agent, content: 'Updated' }, 'zh'), a1);
});

test('diffList patches only changed indices and appends/truncates without rebuilding siblings', () => {
  assert.deepEqual(messages.diffList(['a', 'b'], ['a', 'b']), []);
  assert.deepEqual(messages.diffList(['a', 'b'], ['a', 'B']), [{ type: 'replace', index: 1 }]);
  assert.deepEqual(messages.diffList(['a'], ['a', 'b', 'c']), [{ type: 'append', from: 1, to: 3 }]);
  assert.deepEqual(messages.diffList(['a', 'b', 'c'], ['a']), [{ type: 'truncate', from: 1 }]);
  const prev = ['u', 'r'];
  const next = ['u', 'r', 'a'];
  assert.deepEqual(messages.diffList(prev, next), [{ type: 'append', from: 2, to: 3 }]);
  assert.deepEqual(prev, ['u', 'r']);
});

test('step signatures and patches isolate elapsed-time updates to one running step', () => {
  const running = { label: 'Call model · round 1', detail: 'atoms-server · waiting 1s', status: 'running' };
  const ticked = { ...running, detail: 'atoms-server · waiting 2s' };
  const done = { ...running, detail: 'atoms-server · 2 tool call(s)', status: 'done' };
  assert.notEqual(messages.stepSignature(running), messages.stepSignature(ticked));
  assert.deepEqual(messages.diffList(['s0', messages.stepSignature(running), 's2'], ['s0', messages.stepSignature(ticked), 's2']), [
    { type: 'replace', index: 1 },
  ]);
  const p1 = messages.stepPatch(running);
  const p2 = messages.stepPatch(ticked);
  assert.equal(p1.className, p2.className);
  assert.equal(p1.icon, p2.icon);
  assert.equal(p1.label, p2.label);
  assert.equal(p1.detail, 'atoms-server · waiting 1s');
  assert.equal(p2.detail, 'atoms-server · waiting 2s');
  assert.equal(messages.stepPatch(done).icon, '✓');
  assert.equal(messages.stepPatch({ status: 'error' }).icon, '!');
  assert.equal(messages.stepPatch(null).className, 'trace-step pending');
});

test('runtime helpers build isolated sandbox URLs and detect opaque origins', () => {
  const base = 'https://api.roroll.fun/api/atoms';
  assert.equal(runtime.versionRuntimeUrl({ runtimeUrl: '/api/atoms/runtime/app_1/' }, base), 'https://api.roroll.fun/api/atoms/runtime/app_1/');
  assert.equal(runtime.versionRuntimeUrl({ runtimeId: 'app_2' }, base), 'https://api.roroll.fun/api/atoms/runtime/app_2/');
  assert.equal(runtime.versionRuntimeUrl({ meta: { runtime_id: 'app_3' } }, base), 'https://api.roroll.fun/api/atoms/runtime/app_3/');
  assert.equal(runtime.versionRuntimeUrl({ files: [] }, base), '');
  assert.equal(runtime.absoluteRuntimeUrl('https://other.example/r/', base), 'https://other.example/r/');
  assert.equal(runtime.isIsolatedSandbox(runtime.SANDBOX_RUNTIME), true);
  assert.equal(runtime.isIsolatedSandbox(runtime.SANDBOX_FALLBACK), false);
});

test('registerAtomsRuntime posts html/files to runtime endpoint', async () => {
  const prevFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url, init, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ ok: true, id: 'app_9', runtime_url: '/api/atoms/runtime/app_9/', running: true }), { status: 200 });
  };
  try {
    const res = await llm.registerAtomsRuntime({ baseUrl: 'https://api.roroll.fun/api/atoms', html: '<!doctype html><html></html>' });
    assert.equal(captured.url, 'https://api.roroll.fun/api/atoms/runtime');
    assert.equal(captured.body.html, '<!doctype html><html></html>');
    assert.equal(res.id, 'app_9');
    assert.equal(res.runtimeUrl, '/api/atoms/runtime/app_9/');
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test('appendVersion persists runtimeUrl and encodeShare carries it', async () => {
  const project = store.createProject('demo', 'zh');
  const v = store.appendVersion(project, {
    files: [{ path: 'index.html', content: '<!doctype html><html></html>' }],
    runtimeUrl: 'https://api.roroll.fun/api/atoms/runtime/app_1/',
    runtimeId: 'app_1',
  });
  assert.equal(v.runtimeUrl, 'https://api.roroll.fun/api/atoms/runtime/app_1/');
  assert.equal(v.runtimeId, 'app_1');
  const payload = await store.decodeShare(await store.encodeShare(project, v));
  assert.equal(payload.runtimeUrl, v.runtimeUrl);
  assert.equal(payload.runtimeId, 'app_1');
});

test('runtime helpers resolve versioned runtime URLs and stable project ids', () => {
  assert.equal(runtime.withRuntimeVersion('/api/atoms/runtime/proj_p1/', 'task-42'), '/api/atoms/runtime/proj_p1/?v=task-42');
  assert.equal(runtime.withRuntimeVersion('/api/atoms/runtime/proj_p1/?x=1', 'task-42'), '/api/atoms/runtime/proj_p1/?x=1&v=task-42');
  assert.equal(runtime.withRuntimeVersion('/api/atoms/runtime/proj_p1/?v=already', 'task-42'), '/api/atoms/runtime/proj_p1/?v=already');
  assert.equal(runtime.withRuntimeVersion('', 'task-42'), '');
  assert.equal(runtime.projectRuntimeId('p_abc-123'), 'proj_p_abc-123');
  assert.equal(runtime.projectRuntimeId('p/weird id'), 'proj_pweirdid');
  assert.equal(runtime.projectRuntimeId(''), 'proj_default');
});

test('namespacedPreviewHtml isolates localStorage keys for srcdoc fallback apps', () => {
  const html = '<!doctype html><html><head><title>t</title></head><body><script>localStorage.getItem("k")</script></body></html>';
  const out = runtime.namespacedPreviewHtml(html, 'p:proj1');
  assert.ok(out.indexOf('__atoms_ns_v1__') > 0);
  assert.ok(out.indexOf('"p:proj1:"') > 0);
  assert.ok(out.indexOf('__atoms_ns_v1__') < out.indexOf('<script>localStorage.getItem'));
  assert.equal(runtime.namespacedPreviewHtml(out, 'p:proj1'), out);
  assert.equal(runtime.namespacedPreviewHtml(html, ''), html);
  const noHead = runtime.namespacedPreviewHtml('<div>x</div>', 's:abc');
  assert.ok(noHead.startsWith('<script>/*__atoms_ns_v1__*/'));
});

test('registerAtomsRuntime forwards stable id and snapshot version', async () => {
  const prevFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ ok: true, id: 'proj_p_1', runtime_url: '/api/atoms/runtime/proj_p_1/', running: true }), { status: 200 });
  };
  try {
    const res = await llm.registerAtomsRuntime({
      baseUrl: 'https://api.roroll.fun/api/atoms',
      id: 'proj_p_1',
      version: 'task_9',
      html: '<!doctype html><html></html>',
    });
    assert.equal(captured.url, 'https://api.roroll.fun/api/atoms/runtime');
    assert.equal(captured.body.id, 'proj_p_1');
    assert.equal(captured.body.version, 'task_9');
    assert.equal(res.id, 'proj_p_1');
  } finally {
    globalThis.fetch = prevFetch;
  }
});
