import test from 'node:test';
import assert from 'node:assert/strict';
import * as catalog from '../js/catalog.js';
import * as llm from '../js/llm.js';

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

test('OpenCode / Volcano Engine Agent Plan provider is configured', () => {
  const p = llm.PROVIDERS.opencode;
  assert.ok(p);
  assert.equal(p.baseUrl, 'https://ark.cn-beijing.volces.com/api/plan/v3');
  assert.equal(p.model, 'deepseek-v4-1-flash');
  assert.ok(p.models.includes('deepseek-v4-1-flash'));
  assert.ok(p.models.includes('kimi-k3'));
  assert.ok(p.models.includes('glm-5.3'));
  assert.ok(p.name.zh.includes('OpenCode'));
});

test('llmConfigured requires endpoint, model and key', () => {
  assert.equal(llm.llmConfigured({}), false);
  assert.equal(llm.llmConfigured({ llm: { baseUrl: 'https://x/v1', model: 'm', apiKey: '' } }), false);
  assert.equal(llm.llmConfigured({ llm: { baseUrl: 'https://x/v1', model: 'm', apiKey: 'k' } }), true);
});

test('buildUserPrompt carries language and current files', () => {
  const prompt = llm.buildUserPrompt({
    prompt: 'add search',
    lang: 'zh',
    prevFiles: [{ path: 'index.html', content: '<h1>Hello</h1>' }],
    prevSummary: 'previous summary',
  });
  assert.ok(prompt.includes('add search'));
  assert.ok(prompt.includes('Chinese (Simplified)'));
  assert.ok(prompt.includes('--- FILE: index.html ---'));
  assert.ok(prompt.includes('<h1>Hello</h1>'));
  assert.ok(prompt.includes('previous summary'));

  const fresh = llm.buildUserPrompt({ prompt: 'Build a habit tracker', lang: 'en' });
  assert.ok(fresh.includes('Create a brand new app from scratch'));
  assert.ok(fresh.includes('English'));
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
