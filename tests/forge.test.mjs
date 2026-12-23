import test from 'node:test';
import assert from 'node:assert/strict';
import * as forge from '../js/forge.js';

const EXPECTED = {
  todo: 'todo',
  notes: 'notes',
  habit: 'habit',
  pomodoro: 'pomodoro',
  kanban: 'kanban',
  expense: 'expense',
  quiz: 'quiz',
  landing: 'landing',
};

for (const lang of ['zh', 'en']) {
  test(`create + build every template (${lang})`, () => {
    for (const tpl of forge.TEMPLATES) {
      const prompt = tpl.prompt[lang];
      const spec = forge.analyzeCreate(prompt);
      assert.equal(spec.kind, EXPECTED[tpl.id], `template ${tpl.id} → kind`);
      assert.equal(spec.lang, lang);
      const out = forge.generateOfflineProject(spec, { projectId: 'test_' + tpl.id });
      assert.equal(out.files.length, 3);
      assert.deepEqual(out.files.map((f) => f.path), ['index.html', 'styles.css', 'app.js']);
      const v = forge.validateFiles(out.files);
      assert.ok(v.ok, `validation failed for ${tpl.id}/${lang}: ${JSON.stringify(v.checks)}`);
      const html = forge.combineFiles(out.files);
      assert.match(html, /^<!doctype html>/i);
      assert.match(html, /<style>/);
      assert.match(html, /<script>/);
      assert.ok(!/<script[^>]+src=/i.test(html), 'external script tag left in combined html');
      assert.ok(!/<link[^>]+stylesheet/i.test(html), 'external stylesheet left in combined html');
      assert.ok(html.includes(spec.title));
    }
  });
}

test('intent detection covers zh + en keywords', () => {
  const cases = [
    ['做一个待办清单', 'todo'],
    ['Build a todo app', 'todo'],
    ['做一个项目看板', 'kanban'],
    ['kanban board with drag and drop', 'kanban'],
    ['做一个番茄钟', 'pomodoro'],
    ['pomodoro timer', 'pomodoro'],
    ['habit tracker', 'habit'],
    ['习惯打卡', 'habit'],
    ['个人记账', 'expense'],
    ['expense tracker', 'expense'],
    ['笔记应用', 'notes'],
    ['notes app', 'notes'],
    ['闪卡测验', 'quiz'],
    ['flashcards', 'quiz'],
    ['SaaS 落地页', 'landing'],
    ['product landing page', 'landing'],
  ];
  for (const [prompt, kind] of cases) {
    assert.equal(forge.analyzeCreate(prompt).kind, kind, prompt);
  }
});

test('style, color, language and title parsing', () => {
  const s1 = forge.analyzeCreate('Build a playful todo app called Focus Board with blue accent');
  assert.equal(s1.kind, 'todo');
  assert.equal(s1.style, 'playful');
  assert.equal(s1.color, '#2563eb');
  assert.equal(s1.lang, 'en');
  assert.equal(s1.title, 'Focus Board');

  const s2 = forge.analyzeCreate('做一个暗色赛博风的任务清单，叫「今日行动」');
  assert.equal(s2.style, 'cyber');
  assert.equal(s2.preferDark, true);
  assert.equal(s2.lang, 'zh');
  assert.equal(s2.title, '今日行动');

  const s3 = forge.analyzeCreate('用玻璃拟态的优雅习惯追踪，主色用 #123456');
  assert.equal(s3.style, 'glass');
  assert.equal(s3.color, '#123456');
});

test('feature defaults and removals on create', () => {
  const s = forge.analyzeCreate('做一个极简任务清单，不要标签和截止日期，数据要空白的');
  assert.equal(s.kind, 'todo');
  assert.equal(s.features.tags, false);
  assert.equal(s.features.due, false);
  assert.equal(s.features.search, true);
  assert.equal(s.features.seed, false);
});

test('update parsing: features, style, color, title', () => {
  const base = forge.analyzeCreate('做一个极简任务清单');
  base.features.search = false;
  base.features.priority = false;

  const r1 = forge.analyzeUpdate('加上搜索和优先级', base);
  assert.equal(r1.understood, true);
  assert.equal(r1.spec.features.search, true);
  assert.equal(r1.spec.features.priority, true);
  assert.ok(r1.changes.length >= 2);

  const r2 = forge.analyzeUpdate('换成暗色主题', base);
  assert.equal(r2.understood, true);
  assert.equal(r2.spec.preferDark, true);
  assert.equal(r2.spec.style, 'dark');

  const r3 = forge.analyzeUpdate('试试蓝色', base);
  assert.equal(r3.understood, true);
  assert.equal(r3.spec.color, '#2563eb');

  const r4 = forge.analyzeUpdate('标题改为 My Tasks', base);
  assert.equal(r4.understood, true);
  assert.equal(r4.spec.title, 'My Tasks');
  assert.equal(r4.spec.kind, 'todo', 'title rename must not switch kind');

  const r5 = forge.analyzeUpdate('改成看板', base);
  assert.equal(r5.understood, true);
  assert.equal(r5.spec.kind, 'kanban');
  assert.equal(r5.spec.title, '项目看板');

  const r6 = forge.analyzeUpdate('去掉搜索', r1.spec);
  assert.equal(r6.spec.features.search, false);

  const r7 = forge.analyzeUpdate('switch to english', base);
  assert.equal(r7.spec.lang, 'en');
  assert.equal(r7.understood, true);
});

test('unrecognized update is reported honestly', () => {
  const base = forge.analyzeCreate('做一个任务清单');
  const r = forge.analyzeUpdate('make it spin backwards like a dj deck', base);
  assert.equal(r.understood, false);
  assert.equal(r.changes.length, 0);
});

test('generated app respects feature flags', () => {
  const spec = forge.analyzeCreate('做一个极简任务清单，不要搜索也不要统计');
  assert.equal(spec.features.search, false);
  assert.equal(spec.features.stats, false);
  const out = forge.generateOfflineProject(spec, { projectId: 'flags' });
  const html = out.files.find((f) => f.path === 'index.html').content;
  assert.ok(!html.includes('id="search"'));
  assert.ok(!html.includes('id="stats"'));
});

test('generated app preserves data across versions via stable storage key', () => {
  const base = forge.analyzeCreate('做一个任务清单');
  const a = forge.generateOfflineProject(base, { projectId: 'stable-id' });
  const nextSpec = forge.analyzeUpdate('试试杂志风', base).spec;
  const b = forge.generateOfflineProject(nextSpec, { projectId: 'stable-id' });
  const jsA = a.files.find((f) => f.path === 'app.js').content;
  const jsB = b.files.find((f) => f.path === 'app.js').content;
  assert.ok(jsA.includes('atomslab:app:stable-id'));
  assert.ok(jsB.includes('atomslab:app:stable-id'));
});

test('suggestions are recognized by the update parser', () => {
  for (const tpl of forge.TEMPLATES) {
    const spec = forge.analyzeCreate(tpl.prompt.zh);
    const chips = forge.suggestionsFor(spec);
    assert.ok(chips.length > 0);
    for (const chip of chips) {
      const r = forge.analyzeUpdate(chip.prompt, spec);
      assert.ok(r.understood, `chip "${chip.prompt}" for ${tpl.id} should be understood`);
    }
  }
});
